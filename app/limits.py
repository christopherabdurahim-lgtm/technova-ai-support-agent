"""Abuse and cost protection for a public demo.

A public chat page spends real API money on every message, so it needs two fences:
- RateLimiter: at most N messages per client (IP or Telegram chat) in a sliding window
- DailyBudget: at most M messages per UTC day across everyone

Both are in memory: they reset when the server restarts, which is fine for a single
instance. Several instances would share them through Redis instead.
"""

import threading
import time
from collections import deque
from collections.abc import Callable
from datetime import datetime, timezone


class RateLimiter:
    def __init__(self, max_events: int, window_seconds: float, clock: Callable[[], float] = time.monotonic):
        self.max_events = max_events
        self.window = window_seconds
        self.clock = clock
        self._events: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def allow(self, key: str) -> bool:
        now = self.clock()
        with self._lock:
            q = self._events.setdefault(key, deque())
            while q and now - q[0] > self.window:
                q.popleft()
            if len(q) >= self.max_events:
                return False
            q.append(now)
            if len(self._events) > 10_000:  # forget idle clients so memory stays bounded
                for k in [k for k, v in self._events.items() if not v or now - v[-1] > self.window]:
                    del self._events[k]
            return True


class DailyBudget:
    def __init__(self, max_per_day: int, today: Callable[[], str] | None = None):
        self.max_per_day = max_per_day
        self.today = today or (lambda: datetime.now(timezone.utc).date().isoformat())
        self._day = ""
        self._count = 0
        self._lock = threading.Lock()

    def take(self) -> bool:
        with self._lock:
            day = self.today()
            if day != self._day:
                self._day, self._count = day, 0
            if self.max_per_day and self._count >= self.max_per_day:
                return False
            self._count += 1
            return True

    def give_back(self) -> None:
        """Return a unit when the request failed before reaching the model."""
        with self._lock:
            self._count = max(0, self._count - 1)
