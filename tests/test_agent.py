"""Agent tests with a scripted fake client: no API key, no cost."""

import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from app.agent import MAX_TOKENS, MAX_TOOL_ROUNDS, SupportAgent
from app.knowledge import load_knowledge_base
from app.logger import ConversationLogger
from app.retriever import BM25Retriever
from app.tools import OrderStore, TicketStore, ToolExecutor

DATA_DIR = Path(__file__).parent.parent / "data"


def text(s):
    return SimpleNamespace(type="text", text=s)


def tool(id_, name, input_):
    return SimpleNamespace(type="tool_use", id=id_, name=name, input=input_)


def reply(stop_reason, *blocks):
    return SimpleNamespace(stop_reason=stop_reason, content=[SimpleNamespace(type="thinking", thinking=""), *blocks])


class FakeMessages:
    def __init__(self, replies):
        self.replies = list(replies)
        self.calls = []

    def create(self, **kwargs):
        # Copy the list: the agent appends to its history after the call.
        self.calls.append({**kwargs, "messages": list(kwargs["messages"])})
        return self.replies.pop(0)


@pytest.fixture
def make_agent(tmp_path):
    def _make(*replies):
        fake = FakeMessages(replies)
        retriever = BM25Retriever(load_knowledge_base(DATA_DIR / "knowledge_base"))
        agent = SupportAgent(
            retriever=retriever,
            tools=ToolExecutor(OrderStore(DATA_DIR / "orders.json"), TicketStore(tmp_path / "tickets.jsonl"), retriever),
            logger=ConversationLogger(tmp_path / "log.jsonl"),
            client=SimpleNamespace(beta=SimpleNamespace(messages=fake)),
        )
        return agent, fake
    return _make


def read_jsonl(path):
    return [json.loads(line) for line in Path(path).read_text(encoding="utf-8").splitlines()]


def test_request_shape(make_agent):
    agent, fake = make_agent(reply("end_turn", text("1-2 business days in Tashkent.")))
    answer = agent.ask("How long does delivery take?")

    assert answer.text == "1-2 business days in Tashkent."
    assert "en/shipping.md" in answer.sources
    assert not answer.handoff and answer.tools_used == []

    call = fake.calls[0]
    assert call["model"] == "claude-opus-5-5"
    assert call["max_tokens"] == MAX_TOKENS
    assert call["thinking"] == {"type": "adaptive"}
    assert call["fallbacks"] == "default"
    assert call["cache_control"] == {"type": "ephemeral"}
    assert {t["name"] for t in call["tools"]} == {"search_knowledge_base", "get_order_status", "create_handoff_ticket"}
    assert "tool_choice" not in call  # forced tool_choice returns 400 on Opus 5.5
    sent = call["messages"][-1]["content"]
    assert "<context>" in sent and "1–2 business days" in sent


def test_order_lookup_tool_loop(make_agent):
    agent, fake = make_agent(
        reply("tool_use", tool("t1", "get_order_status", {"order_id": "tn-1002", "phone_last4": "0011"})),
        reply("end_turn", text("Your order has shipped and should arrive on December 17.")),
    )
    answer = agent.ask("Where is TN-1002? Phone ends 0011")

    assert answer.tools_used == ["get_order_status"]
    result = fake.calls[1]["messages"][-1]["content"][0]
    assert result["type"] == "tool_result" and result["tool_use_id"] == "t1" and not result["is_error"]
    payload = json.loads(result["content"])
    assert payload["status"] == "shipped" and "phone" not in payload
    assert [m["role"] for m in agent.history] == ["user", "assistant", "user", "assistant"]


def test_search_tool_for_other_languages(make_agent):
    # A Russian question finds nothing directly; the model searches in English.
    agent, fake = make_agent(
        reply("tool_use", tool("s1", "search_knowledge_base", {"query": "delivery cost regions"})),
        reply("end_turn", text("Доставка в регионы стоит 45 000 сум.")),
    )
    answer = agent.ask("Сколько стоит доставка в регионы?")
    result = fake.calls[1]["messages"][-1]["content"][0]
    assert "45,000 UZS" in result["content"]
    assert "en/shipping.md" in answer.sources


def test_wrong_phone_returns_error_without_leaking(make_agent):
    agent, fake = make_agent(
        reply("tool_use", tool("t1", "get_order_status", {"order_id": "TN-1002", "phone_last4": "9999"})),
        reply("end_turn", text("The details don't match, please check them.")),
    )
    agent.ask("TN-1002? ends 9999")
    result = fake.calls[1]["messages"][-1]["content"][0]
    assert result["is_error"] and "Laptop" not in result["content"]


def test_handoff_tool_creates_ticket_and_log(make_agent, tmp_path):
    agent, _ = make_agent(
        reply("tool_use", tool("t1", "create_handoff_ticket",
                               {"reason": "complaint", "summary": "Earbuds arrived broken", "order_id": "tn-1001"})),
        reply("end_turn", text("Sorry about that! An operator will contact you.")),
    )
    answer = agent.ask("My earbuds arrived broken!")

    assert answer.handoff and answer.ticket_id.startswith("TK-")
    tickets = read_jsonl(tmp_path / "tickets.jsonl")
    assert tickets[0]["order_id"] == "TN-1001" and tickets[0]["session_id"] == agent.session_id
    log = read_jsonl(tmp_path / "log.jsonl")
    assert log[0]["ticket_id"] == answer.ticket_id and log[0]["handoff"] is True


def test_parallel_tool_results_in_one_message(make_agent):
    agent, fake = make_agent(
        reply("tool_use",
              tool("a", "get_order_status", {"order_id": "TN-1001", "phone_last4": "4567"}),
              tool("b", "get_order_status", {"order_id": "TN-1003", "phone_last4": "0022"})),
        reply("end_turn", text("Both orders...")),
    )
    agent.ask("TN-1001 (4567) and TN-1003 (0022)?")
    results = fake.calls[1]["messages"][-1]["content"]
    assert [r["tool_use_id"] for r in results] == ["a", "b"]


def test_history_is_append_only(make_agent):
    agent, fake = make_agent(reply("end_turn", text("Answer 1")), reply("end_turn", text("Answer 2")))
    agent.ask("How much is delivery?")
    first_history = list(agent.history)
    agent.ask("And to the regions?")

    assert fake.calls[1]["messages"][: len(first_history)] == first_history
    assert len(agent.history) == 4


@pytest.mark.parametrize("lang, word", [("en", "operator"), ("ru", "оператору"), ("uz", "operatorga")])
def test_refusal_is_handed_off_in_ui_language(make_agent, tmp_path, lang, word):
    agent, _ = make_agent(reply("refusal"))
    answer = agent.ask("Something", lang=lang)
    assert answer.refused and answer.handoff and answer.ticket_id
    assert word in answer.text and answer.ticket_id in answer.text
    assert agent.history == []
    assert len(read_jsonl(tmp_path / "tickets.jsonl")) == 1


def test_endless_tool_loop_is_capped(make_agent):
    loop = [reply("tool_use", tool(f"t{i}", "get_order_status", {"order_id": "TN-1", "phone_last4": "0000"}))
            for i in range(MAX_TOOL_ROUNDS)]
    agent, fake = make_agent(*loop)
    answer = agent.ask("my order?")
    assert len(fake.calls) == MAX_TOOL_ROUNDS
    assert answer.handoff and answer.ticket_id
    assert agent.history == []  # no unanswered tool_use left in the history


def test_truncated_tool_call_is_not_saved(make_agent):
    agent, _ = make_agent(reply("max_tokens", tool("t1", "get_order_status", {"order_id": "TN-1002"})))
    answer = agent.ask("TN-1002?")
    assert answer.handoff
    assert agent.history == []
