"""FastAPI server: chat API, Telegram webhook, chat page and case study page.

Run locally:  uvicorn app.server:app --env-file .env --reload
"""

import hmac
import html
import logging
import os
import re
import uuid
from collections.abc import Callable
from contextlib import asynccontextmanager
from typing import Literal

import anthropic
from fastapi import BackgroundTasks, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, Response
from pydantic import BaseModel, Field

from .agent import Answer, SupportAgent
from .config import ROOT, Settings
from .i18n import t
from .knowledge import load_knowledge_base
from .limits import DailyBudget, RateLimiter
from .logger import ConversationLogger
from .retriever import BM25Retriever
from .sessions import SessionStore
from .telegram import TelegramClient, handle_update
from .tools import OrderStore, TicketStore, ToolExecutor
from .webhooks import N8nNotifier

log = logging.getLogger(__name__)
SESSION_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")
STATIC = ROOT / "static"
FAVICON = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
    '<rect width="64" height="64" rx="14" fill="#2f5bea"/>'
    '<path d="M16 22h32a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H30l-9 7v-7h-5a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4z" fill="#fff"/>'
    '</svg>'
)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    session_id: str | None = None
    lang: Literal["en", "ru", "uz"] = "en"


class ChatResponse(BaseModel):
    session_id: str
    answer: str
    handoff: bool
    ticket_id: str | None = None


class ResetRequest(BaseModel):
    session_id: str


class ChatError(Exception):
    def __init__(self, status: int, text: str):
        self.status, self.text = status, text


def contact_html(fiverr_url: str, upwork_url: str) -> str:
    links = [f'<a href="{html.escape(url)}">{name}</a>'
             for name, url in (("Fiverr", fiverr_url), ("Upwork", upwork_url)) if url.startswith("https://")]
    if not links:
        return "Get in touch."
    return f"Message me on {' or '.join(links)}."


def create_app(settings: Settings | None = None, client: anthropic.Anthropic | None = None,
               telegram: TelegramClient | None = None) -> FastAPI:
    settings = settings or Settings()
    data = settings.data_dir
    retriever = BM25Retriever(load_knowledge_base(data / "knowledge_base"))
    tools = ToolExecutor(OrderStore(data / "orders.json"), TicketStore(data / "tickets.jsonl"), retriever)
    logger = ConversationLogger(data / "logs" / "conversations.jsonl")
    notifier = N8nNotifier(settings.n8n_webhook_url, settings.n8n_webhook_secret) if settings.n8n_webhook_url else None
    rate_limiter = RateLimiter(settings.rate_limit_messages, settings.rate_limit_window_seconds)
    budget = DailyBudget(settings.daily_message_limit)
    if client is None and not os.environ.get("ANTHROPIC_API_KEY"):
        log.warning("ANTHROPIC_API_KEY is not set: the chat will answer with the 'technical problem' message")

    # The Claude client is created on the first chat message, not at startup, so the server
    # always starts (and passes the host's health check) even when credentials are missing.
    clients: list[anthropic.Anthropic] = [client] if client else []

    def get_client() -> anthropic.Anthropic:
        if not clients:
            clients.append(anthropic.Anthropic())
        return clients[0]

    def make_agent(key: str) -> SupportAgent:
        return SupportAgent(
            retriever=retriever, tools=tools, logger=logger, on_answer=notifier, client=get_client(),
            effort=settings.effort, session_id=key, channel="telegram" if key.startswith("tg-") else "web",
        )

    sessions = SessionStore(make_agent, settings.session_ttl_seconds, settings.max_sessions)

    def ask(key: str, message: str, lang: str, client_key: str) -> Answer:
        message = message.strip()[: settings.max_message_chars]
        if not rate_limiter.allow(client_key):
            raise ChatError(429, t("rate_limit", lang))
        try:
            session = sessions.get(key)
        except Exception as e:  # e.g. the Claude client can't be created
            log.exception("Could not start a conversation (is ANTHROPIC_API_KEY set?)")
            raise ChatError(503, t("busy", lang)) from e
        with session.lock:  # messages of one conversation are handled in order
            if session.messages >= settings.max_messages_per_session:
                raise ChatError(429, t("session_limit", lang))
            if not budget.take():
                raise ChatError(429, t("daily_limit", lang))
            session.messages += 1
            try:
                return session.agent.ask(message, lang)
            except Exception as e:
                # Failed requests don't count against the customer's limits.
                session.messages -= 1
                budget.give_back()
                if isinstance(e, anthropic.RateLimitError):
                    log.warning("Claude API rate limit")
                elif isinstance(e, (anthropic.APIStatusError, anthropic.APIConnectionError)):
                    log.error("Claude API error: %s", type(e).__name__)
                else:
                    # e.g. the SDK raises TypeError when no API key is configured at all
                    log.exception("Agent error (is ANTHROPIC_API_KEY set?)")
                raise ChatError(503, t("busy", lang)) from e

    tg = None
    if settings.telegram_bot_token:
        tg = telegram or TelegramClient(settings.telegram_bot_token)

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        if tg and settings.public_url and settings.telegram_webhook_secret:
            ok = tg.set_webhook(f"{settings.public_url}/telegram/webhook", settings.telegram_webhook_secret)
            log.info("Telegram webhook registration: %s", "ok" if ok else "failed")
        yield

    app = FastAPI(title="TechNova Support Agent", lifespan=lifespan, docs_url=None, redoc_url=None)
    if settings.cors_origins:
        app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["POST"],
                           allow_headers=["Content-Type"])

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    @app.get("/", include_in_schema=False)
    def index():
        return FileResponse(STATIC / "index.html")

    case_study_html = (STATIC / "case-study.html").read_text(encoding="utf-8").replace(
        "{{CONTACT}}", contact_html(settings.fiverr_url, settings.upwork_url))

    @app.get("/case-study", include_in_schema=False)
    def case_study():
        return HTMLResponse(case_study_html)

    @app.get("/favicon.svg", include_in_schema=False)
    @app.get("/favicon.ico", include_in_schema=False)
    def favicon():
        return Response(FAVICON, media_type="image/svg+xml", headers={"Cache-Control": "public, max-age=86400"})

    @app.get("/health")
    def health():
        return {"ok": True}

    @app.post("/api/chat", response_model=ChatResponse)
    def chat(req: ChatRequest, request: Request):
        sid = req.session_id if req.session_id and SESSION_RE.match(req.session_id) else uuid.uuid4().hex
        client_ip = request.client.host if request.client else "unknown"
        try:
            answer = ask(f"web-{sid}", req.message, req.lang, f"ip-{client_ip}")
        except ChatError as e:
            raise HTTPException(e.status, e.text)
        return ChatResponse(session_id=sid, answer=answer.text, handoff=answer.handoff, ticket_id=answer.ticket_id)

    @app.post("/api/reset")
    def reset(req: ResetRequest):
        sessions.reset(f"web-{req.session_id}")
        return {"ok": True}

    if tg:
        def tg_ask(key: str, text: str, lang: str) -> str:
            try:
                return ask(key, text, lang, key).text
            except ChatError as e:
                return e.text

        @app.post("/telegram/webhook", include_in_schema=False)
        def telegram_webhook(update: dict, background: BackgroundTasks,
                             x_telegram_bot_api_secret_token: str = Header(default="")):
            if not settings.telegram_webhook_secret or not hmac.compare_digest(
                    x_telegram_bot_api_secret_token, settings.telegram_webhook_secret):
                raise HTTPException(403)
            # Telegram expects a fast 200, so the reply is sent in the background.
            background.add_task(handle_update, update, tg_ask, sessions.reset, tg.send_message)
            return {"ok": True}

    return app


def __getattr__(name: str):
    # `uvicorn app.server:app` resolves this lazily, so importing the module (e.g. in tests) needs no API key.
    if name == "app":
        return create_app()
    raise AttributeError(name)
