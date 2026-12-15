import json
import shutil
from pathlib import Path
from types import SimpleNamespace

import anthropic
import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.server import contact_html, create_app
from app.webhooks import N8nNotifier

SRC_DATA = Path(__file__).parent.parent / "data"


class FakeMessages:
    """Echoes the customer's message back; raises `fail` when it's set."""

    def __init__(self):
        self.calls = []
        self.fail = None

    def create(self, **kwargs):
        if self.fail:
            raise self.fail
        self.calls.append(kwargs)
        q = kwargs["messages"][-1]["content"].split("Customer message: ")[-1]
        return SimpleNamespace(stop_reason="end_turn", content=[SimpleNamespace(type="text", text=f"answer: {q}")])


class FakeTelegram:
    def __init__(self):
        self.sent = []
        self.webhooks = []

    def send_message(self, chat_id, text):
        self.sent.append((chat_id, text))

    def set_webhook(self, url, secret):
        self.webhooks.append((url, secret))
        return True


def copy_data(tmp_path):
    data = tmp_path / "data"
    shutil.copytree(SRC_DATA / "knowledge_base", data / "knowledge_base")
    shutil.copy(SRC_DATA / "orders.json", data / "orders.json")
    return data


def build(tmp_path, **overrides):
    fake, tg = FakeMessages(), FakeTelegram()
    params = dict(data_dir=copy_data(tmp_path), telegram_bot_token="123:abc", telegram_webhook_secret="s3cret",
                  max_messages_per_session=3, rate_limit_messages=100, daily_message_limit=0,
                  public_url="", fiverr_url="", upwork_url="")
    params.update(overrides)
    settings = Settings(**params)
    app = create_app(settings, client=SimpleNamespace(beta=SimpleNamespace(messages=fake)), telegram=tg)
    return SimpleNamespace(app=app, client=TestClient(app), fake=fake, tg=tg, data=settings.data_dir)


@pytest.fixture
def env(tmp_path):
    return build(tmp_path)


def chat(env, message, **kw):
    return env.client.post("/api/chat", json={"message": message, **kw})


def test_pages_health_and_favicon(env):
    assert env.client.get("/health").json() == {"ok": True}
    index = env.client.get("/")
    assert index.status_code == 200 and "TechNova" in index.text
    assert index.headers["x-content-type-options"] == "nosniff"
    cs = env.client.get("/case-study")
    assert cs.status_code == 200 and "fictional store" in cs.text and "{{CONTACT}}" not in cs.text
    fav = env.client.get("/favicon.ico")
    assert fav.status_code == 200 and fav.headers["content-type"].startswith("image/svg")


def test_case_study_contact_links(tmp_path):
    env = build(tmp_path, fiverr_url="https://www.fiverr.com/someone")
    cs = env.client.get("/case-study").text
    assert 'href="https://www.fiverr.com/someone"' in cs and "Upwork</a>" not in cs


def test_contact_html_rejects_non_https():
    assert contact_html("javascript:alert(1)", "") == "Get in touch."
    assert "Upwork" in contact_html("", "https://www.upwork.com/freelancers/x")


def test_chat_keeps_session_history(env):
    r1 = chat(env, "How much is delivery?").json()
    sid = r1["session_id"]
    assert r1["answer"] == "answer: How much is delivery?" and r1["handoff"] is False

    chat(env, "And to the regions?", session_id=sid)
    assert len(env.fake.calls[1]["messages"]) == 3  # previous user + assistant + new user

    log = (env.data / "logs" / "conversations.jsonl").read_text(encoding="utf-8").splitlines()
    assert json.loads(log[0])["channel"] == "web"


def test_bad_session_id_is_replaced(env):
    r = chat(env, "hi", session_id="../../etc").json()
    assert r["session_id"] != "../../etc" and len(r["session_id"]) == 32


def test_validation(env):
    assert chat(env, "").status_code == 422
    assert chat(env, "hi", lang="de").status_code == 422
    assert chat(env, "x" * 5000).status_code == 422


def test_session_message_limit(env):
    sid = "abcdefgh12"
    for _ in range(3):
        assert chat(env, "x", session_id=sid).status_code == 200
    r = chat(env, "x", session_id=sid, lang="ru")
    assert r.status_code == 429 and "лимит" in r.json()["detail"]


def test_rate_limit_per_ip(tmp_path):
    env = build(tmp_path, rate_limit_messages=2, max_messages_per_session=100)
    assert chat(env, "a").status_code == 200 and chat(env, "b").status_code == 200
    r = chat(env, "c")
    assert r.status_code == 429 and "quickly" in r.json()["detail"]


def test_daily_budget(tmp_path):
    env = build(tmp_path, daily_message_limit=2)
    chat(env, "a"), chat(env, "b")
    r = chat(env, "c", lang="uz")
    assert r.status_code == 429 and "ertaga" in r.json()["detail"]


def test_api_error_is_friendly_and_not_counted(env):
    env.fake.fail = anthropic.APIConnectionError(request=httpx.Request("POST", "https://api.anthropic.com/v1/messages"))
    sid = "failsess01"
    for _ in range(5):  # more than the session limit: failures don't use it up
        r = chat(env, "hello", session_id=sid)
        assert r.status_code == 503 and "technical problem" in r.json()["detail"]
    env.fake.fail = None
    assert chat(env, "hello", session_id=sid).status_code == 200


def test_missing_credentials_is_friendly(env):
    env.fake.fail = TypeError("Could not resolve authentication method")
    r = chat(env, "hello")
    assert r.status_code == 503 and "authentication" not in r.text


def test_client_is_created_lazily(tmp_path, monkeypatch):
    def broken_client():
        raise RuntimeError("no credentials")

    monkeypatch.setattr(anthropic, "Anthropic", broken_client)
    app = create_app(Settings(data_dir=copy_data(tmp_path), telegram_bot_token=""))
    client = TestClient(app)
    assert client.get("/health").status_code == 200  # starts without a working client
    r = client.post("/api/chat", json={"message": "hi"})
    assert r.status_code == 503 and "technical problem" in r.json()["detail"]


def test_reset_starts_new_history(env):
    sid = "resetsess1"
    chat(env, "a", session_id=sid)
    env.client.post("/api/reset", json={"session_id": sid})
    chat(env, "b", session_id=sid)
    assert len(env.fake.calls[1]["messages"]) == 1


def test_telegram_requires_secret(env):
    update = {"message": {"chat": {"id": 42}, "text": "hi"}}
    assert env.client.post("/telegram/webhook", json=update).status_code == 403
    assert env.client.post("/telegram/webhook", json=update,
                           headers={"X-Telegram-Bot-Api-Secret-Token": "wrong"}).status_code == 403
    assert env.tg.sent == []


def test_telegram_flow_uses_user_language(env):
    h = {"X-Telegram-Bot-Api-Secret-Token": "s3cret"}

    def post(**message):
        env.client.post("/telegram/webhook", json={"message": {"chat": {"id": 42}, **message}}, headers=h)

    post(text="/start", **{"from": {"language_code": "ru"}})
    post(text="Payment methods?")
    post(sticker={}, **{"from": {"language_code": "uz"}})
    env.client.post("/telegram/webhook", json={"callback_query": {}}, headers=h)  # ignored

    assert [c for c, _ in env.tg.sent] == [42, 42, 42]
    assert "Здравствуйте" in env.tg.sent[0][1]
    assert env.tg.sent[1][1] == "answer: Payment methods?"
    assert "matnli" in env.tg.sent[2][1]


def test_telegram_webhook_registered_on_startup(tmp_path):
    env = build(tmp_path, public_url="https://demo.example.com")
    with TestClient(env.app):
        pass
    assert env.tg.webhooks == [("https://demo.example.com/telegram/webhook", "s3cret")]


def test_telegram_route_absent_without_token(tmp_path):
    env = build(tmp_path, telegram_bot_token="")
    assert env.client.post("/telegram/webhook", json={}).status_code in (404, 405)


def test_n8n_notifier_posts_with_secret(monkeypatch):
    seen = {}

    def fake_post(url, json, headers, timeout):
        seen.update(url=url, json=json, headers=headers)
        return httpx.Response(200, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx, "post", fake_post)
    N8nNotifier("https://n8n.example/webhook/x", "k", background=False)({"answer": "ok"})
    assert seen["headers"] == {"X-Webhook-Secret": "k"} and seen["json"] == {"answer": "ok"}


def test_n8n_failure_does_not_raise(monkeypatch):
    def boom(*a, **k):
        raise httpx.ConnectError("down")

    monkeypatch.setattr(httpx, "post", boom)
    N8nNotifier("https://n8n.example/webhook/x", background=False)({"answer": "ok"})


def test_n8n_workflow_is_consistent():
    wf = json.loads((Path(__file__).parent.parent / "n8n" / "support-agent-workflow.json").read_text(encoding="utf-8"))
    names = {n["name"] for n in wf["nodes"]}
    for src, conn in wf["connections"].items():
        assert src in names
        for branch in conn["main"]:
            for target in branch:
                assert target["node"] in names
