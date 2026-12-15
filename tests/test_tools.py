import json
import threading
from pathlib import Path

import pytest

from app.knowledge import load_knowledge_base
from app.retriever import BM25Retriever
from app.tools import NOT_FOUND, TOOL_DEFINITIONS, OrderStore, TicketStore, ToolExecutor

DATA_DIR = Path(__file__).parent.parent / "data"


@pytest.fixture
def executor(tmp_path):
    retriever = BM25Retriever(load_knowledge_base(DATA_DIR / "knowledge_base"))
    return ToolExecutor(OrderStore(DATA_DIR / "orders.json"), TicketStore(tmp_path / "t.jsonl"), retriever)


def test_strict_schemas_are_closed():
    for tool in TOOL_DEFINITIONS:
        schema = tool["input_schema"]
        assert tool["strict"] is True
        assert schema["additionalProperties"] is False
        assert set(schema["required"]) == set(schema["properties"])


@pytest.mark.parametrize("order_id, last4", [("TN-1002", "0011"), ("tn-1002", "00-11"), (" TN-1002 ", "0011")])
def test_lookup_ok(executor, order_id, last4):
    r = executor.execute("get_order_status", {"order_id": order_id, "phone_last4": last4}, "s")
    assert not r.is_error
    data = json.loads(r.content)
    assert data["status"] == "shipped" and "phone" not in data


@pytest.mark.parametrize("order_id, last4",
                         [("TN-1002", "1234"), ("TN-9999", "0011"), ("TN-1002", "11"), ("TN-1002", "")])
def test_lookup_rejects_with_one_message(executor, order_id, last4):
    r = executor.execute("get_order_status", {"order_id": order_id, "phone_last4": last4}, "s")
    assert r.is_error and r.content == NOT_FOUND


def test_search_tool_returns_docs(executor):
    r = executor.execute("search_knowledge_base", {"query": "installments passport"}, "s")
    assert not r.is_error and 'source="en/payment.md"' in r.content


def test_search_tool_no_match(executor):
    r = executor.execute("search_knowledge_base", {"query": "xyzzy"}, "s")
    assert "No matching information" in r.content


def test_unknown_tool_and_bad_args(executor):
    assert executor.execute("delete_everything", {}, "s").is_error
    assert executor.execute("get_order_status", {"order_id": "TN-1002"}, "s").is_error


def test_ticket_empty_order_id_becomes_null(executor, tmp_path):
    r = executor.execute("create_handoff_ticket", {"reason": "other", "summary": "x", "order_id": ""}, "s1")
    assert not r.is_error
    saved = json.loads((tmp_path / "t.jsonl").read_text(encoding="utf-8"))
    assert saved["order_id"] is None and saved["session_id"] == "s1"


def test_concurrent_tickets_are_not_interleaved(tmp_path):
    store = TicketStore(tmp_path / "t.jsonl")
    threads = [threading.Thread(target=store.create, args=("s", "other", "x" * 2000, None)) for _ in range(20)]
    for th in threads:
        th.start()
    for th in threads:
        th.join()
    lines = (tmp_path / "t.jsonl").read_text(encoding="utf-8").splitlines()
    assert len(lines) == 20 and all(json.loads(line)["summary"] for line in lines)
