"""Telegram bot: receives updates through a webhook and replies through the Bot API."""

import logging
from collections.abc import Callable
from dataclasses import dataclass

import httpx

from .i18n import normalize_lang, t

log = logging.getLogger(__name__)
API = "https://api.telegram.org/bot{token}/{method}"


class TelegramClient:
    def __init__(self, token: str):
        self.token = token

    def _post(self, method: str, payload: dict) -> bool:
        try:
            r = httpx.post(API.format(token=self.token, method=method), json=payload, timeout=10)
            r.raise_for_status()
            return True
        except httpx.HTTPError as e:
            # Log only the error type: the URL contains the bot token.
            log.warning("Telegram %s failed: %s", method, type(e).__name__)
            return False

    def send_message(self, chat_id: int, text: str) -> None:
        self._post("sendMessage", {"chat_id": chat_id, "text": text[:4096]})

    def set_webhook(self, url: str, secret: str) -> bool:
        return self._post("setWebhook", {
            "url": url, "secret_token": secret, "allowed_updates": ["message"], "drop_pending_updates": True,
        })


@dataclass
class Incoming:
    chat_id: int
    text: str | None  # None for stickers, photos, voice...
    lang: str


def parse_update(update: dict) -> Incoming | None:
    message = update.get("message") or update.get("edited_message")
    if not message or "chat" not in message:
        return None
    lang = normalize_lang((message.get("from") or {}).get("language_code"))
    return Incoming(chat_id=message["chat"]["id"], text=message.get("text"), lang=lang)


def handle_update(update: dict, ask: Callable[[str, str, str], str], reset: Callable[[str], None],
                  send: Callable[[int, str], None]) -> None:
    msg = parse_update(update)
    if msg is None:
        return
    key = f"tg-{msg.chat_id}"
    if msg.text is None:
        send(msg.chat_id, t("not_text", msg.lang))
    elif msg.text.strip().split("@")[0] in {"/start", "/reset", "/help"}:
        reset(key)
        send(msg.chat_id, t("welcome", msg.lang))
    else:
        send(msg.chat_id, ask(key, msg.text, msg.lang))
