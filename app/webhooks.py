"""Send every answer to an n8n webhook. Failures are logged and never block the customer's reply."""

import logging
import threading

import httpx

log = logging.getLogger(__name__)


class N8nNotifier:
    def __init__(self, url: str, secret: str = "", timeout: float = 5.0, background: bool = True):
        self.url = url
        self.headers = {"X-Webhook-Secret": secret} if secret else {}
        self.timeout = timeout
        self.background = background

    def _send(self, record: dict) -> None:
        try:
            httpx.post(self.url, json=record, headers=self.headers, timeout=self.timeout).raise_for_status()
        except httpx.HTTPError as e:
            log.warning("n8n webhook failed: %s", type(e).__name__)

    def __call__(self, record: dict) -> None:
        if self.background:
            threading.Thread(target=self._send, args=(record,), daemon=True).start()
        else:
            self._send(record)
