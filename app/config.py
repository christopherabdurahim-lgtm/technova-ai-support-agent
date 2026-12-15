"""All settings come from environment variables (see .env.example)."""

import os
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).parent.parent


def _env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


def _int(name: str, default: int) -> int:
    return int(_env(name) or default)


def _list(name: str) -> list[str]:
    return [x.strip() for x in _env(name).split(",") if x.strip()]


@dataclass
class Settings:
    data_dir: Path = field(default_factory=lambda: Path(_env("DATA_DIR") or ROOT / "data"))
    effort: str = field(default_factory=lambda: _env("AGENT_EFFORT", "low"))
    # Public URL of this service. Render sets RENDER_EXTERNAL_URL automatically.
    public_url: str = field(default_factory=lambda: (_env("PUBLIC_URL") or _env("RENDER_EXTERNAL_URL")).rstrip("/"))
    # n8n: every answer is POSTed here (skipped when empty)
    n8n_webhook_url: str = field(default_factory=lambda: _env("N8N_WEBHOOK_URL"))
    n8n_webhook_secret: str = field(default_factory=lambda: _env("N8N_WEBHOOK_SECRET"))
    # Telegram
    telegram_bot_token: str = field(default_factory=lambda: _env("TELEGRAM_BOT_TOKEN"))
    telegram_webhook_secret: str = field(default_factory=lambda: _env("TELEGRAM_WEBHOOK_SECRET"))
    # Contact links on the case study page (left out when empty)
    fiverr_url: str = field(default_factory=lambda: _env("FIVERR_URL"))
    upwork_url: str = field(default_factory=lambda: _env("UPWORK_URL"))
    # Domains allowed to embed the chat API from another site
    cors_origins: list[str] = field(default_factory=lambda: _list("CORS_ORIGINS"))
    # Abuse and cost limits (a public demo spends API money on every message)
    max_message_chars: int = 1000
    max_messages_per_session: int = field(default_factory=lambda: _int("MAX_MESSAGES_PER_SESSION", 30))
    rate_limit_messages: int = field(default_factory=lambda: _int("RATE_LIMIT_MESSAGES", 20))
    rate_limit_window_seconds: int = field(default_factory=lambda: _int("RATE_LIMIT_WINDOW_SECONDS", 600))
    daily_message_limit: int = field(default_factory=lambda: _int("DAILY_MESSAGE_LIMIT", 100))  # 0 = unlimited
    max_sessions: int = field(default_factory=lambda: _int("MAX_SESSIONS", 1000))
    session_ttl_seconds: int = 60 * 60
