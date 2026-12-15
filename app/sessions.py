"""One agent per conversation (web chat session or Telegram chat).

Kept in memory: a server restart forgets conversations, which is fine for a demo or a
small shop. The store is capped so a flood of new sessions can't exhaust memory.
"""

import threading
import time
from collections import OrderedDict
from collections.abc import Callable
from dataclasses import dataclass, field

from .agent import SupportAgent


@dataclass
class Session:
    agent: SupportAgent
    lock: threading.Lock = field(default_factory=threading.Lock)
    last_seen: float = field(default_factory=time.monotonic)
    messages: int = 0


class SessionStore:
    def __init__(self, factory: Callable[[str], SupportAgent], ttl_seconds: int, max_sessions: int = 1000,
                 clock: Callable[[], float] = time.monotonic):
        self.factory = factory
        self.ttl = ttl_seconds
        self.max_sessions = max_sessions
        self.clock = clock
        self._sessions: OrderedDict[str, Session] = OrderedDict()  # least recently used first
        self._lock = threading.Lock()

    def get(self, key: str) -> Session:
        now = self.clock()
        with self._lock:
            # Drop expired sessions (oldest first; the dict is ordered by last use).
            while self._sessions and now - next(iter(self._sessions.values())).last_seen > self.ttl:
                self._sessions.popitem(last=False)
            session = self._sessions.get(key)
            if session is None:
                if len(self._sessions) >= self.max_sessions:
                    self._sessions.popitem(last=False)  # full: evict the least recently used
                session = self._sessions[key] = Session(agent=self.factory(key), last_seen=now)
            session.last_seen = now
            self._sessions.move_to_end(key)
            return session

    def reset(self, key: str) -> None:
        with self._lock:
            self._sessions.pop(key, None)

    def __len__(self) -> int:
        return len(self._sessions)
