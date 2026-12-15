"""Tools the agent can call: knowledge base search, order status and human handoff.

In a real deployment OrderStore is replaced by the store's API (Shopify, WooCommerce, ...)
behind the same `lookup()` method, and tickets go to the team through n8n.
"""

import json
import re
import threading
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from .retriever import BM25Retriever

TOOL_DEFINITIONS = [
    {
        "name": "search_knowledge_base",
        "description": (
            "Search the store's knowledge base (shipping, returns, refunds, warranty, payment, "
            "installments, support hours). The knowledge base is written in English and Uzbek, so "
            "write the query as short English keywords, e.g. 'delivery time regions'. Use it when the "
            "<context> sent with the question does not contain the answer."
        ),
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {"query": {"type": "string", "description": "Short English keywords"}},
            "required": ["query"],
            "additionalProperties": False,
        },
    },
    {
        "name": "get_order_status",
        "description": (
            "Look up an order. Needs the order number (e.g. TN-1002) and the last 4 digits of the "
            "phone number on the order. Ask the customer for both; never guess them."
        ),
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "order_id": {"type": "string", "description": "Order number, e.g. TN-1002"},
                "phone_last4": {"type": "string", "description": "Last 4 digits of the phone number"},
            },
            "required": ["order_id", "phone_last4"],
            "additionalProperties": False,
        },
    },
    {
        "name": "create_handoff_ticket",
        "description": (
            "Hand the conversation to a human operator. Use it when the answer is not in the "
            "knowledge base, when the customer complains or is upset, asks for a human, or has an "
            "order problem you cannot solve (delay, defect, refund)."
        ),
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "reason": {
                    "type": "string",
                    "enum": ["unknown_answer", "complaint", "human_requested", "order_issue", "other"],
                },
                "summary": {"type": "string", "description": "1-2 sentence summary for the operator, in English"},
                "order_id": {"type": "string", "description": "Order number if known, otherwise an empty string"},
            },
            "required": ["reason", "summary", "order_id"],
            "additionalProperties": False,
        },
    },
]

NOT_FOUND = "Order not found, or the phone number does not match."


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


class OrderStore:
    def __init__(self, path: str | Path):
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        self.orders = {o["order_id"].upper(): o for o in data}

    def lookup(self, order_id: str, phone_last4: str) -> dict:
        order_id = order_id.strip().upper()
        digits = re.sub(r"\D", "", phone_last4)
        order = self.orders.get(order_id)
        # Same answer for "no such order" and "wrong phone", so nobody can probe other people's orders.
        if order is None or len(digits) != 4 or not order["phone"].endswith(digits):
            raise LookupError(NOT_FOUND)
        return {k: v for k, v in order.items() if k != "phone"}  # the phone number never reaches the model


class TicketStore:
    def __init__(self, path: str | Path):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()

    def create(self, session_id: str, reason: str, summary: str, order_id: str | None) -> dict:
        ticket = {
            "ticket_id": "TK-" + uuid.uuid4().hex[:6].upper(),
            "created": _now(),
            "session_id": session_id,
            "reason": reason,
            "summary": summary,
            "order_id": order_id,
            "status": "open",
        }
        with self._lock, self.path.open("a", encoding="utf-8") as f:
            f.write(json.dumps(ticket, ensure_ascii=False) + "\n")
        return ticket


@dataclass
class ToolResult:
    content: str
    is_error: bool = False


def format_hits(hits) -> str:
    if not hits:
        return "No matching information in the knowledge base."
    return "\n".join(f'<doc source="{c.source}" title="{c.title}">\n{c.text}\n</doc>' for c, _ in hits)


class ToolExecutor:
    def __init__(self, orders: OrderStore, tickets: TicketStore, retriever: BM25Retriever | None = None):
        self.orders = orders
        self.tickets = tickets
        self.retriever = retriever

    def execute(self, name: str, args: dict, session_id: str) -> ToolResult:
        try:
            if name == "search_knowledge_base" and self.retriever is not None:
                return ToolResult(format_hits(self.retriever.search(str(args["query"]), top_k=4)))
            if name == "get_order_status":
                order = self.orders.lookup(str(args["order_id"]), str(args["phone_last4"]))
                return ToolResult(json.dumps(order, ensure_ascii=False))
            if name == "create_handoff_ticket":
                ticket = self.tickets.create(
                    session_id=session_id,
                    reason=str(args["reason"]),
                    summary=str(args["summary"])[:500],
                    order_id=str(args.get("order_id") or "").strip().upper() or None,
                )
                return ToolResult(json.dumps(
                    {"ticket_id": ticket["ticket_id"],
                     "next_step": "An operator will contact the customer within 15 minutes during support hours (09:00-21:00)."},
                ))
            return ToolResult(f"Unknown tool: {name}", is_error=True)
        except LookupError as e:
            return ToolResult(str(e), is_error=True)
        except (KeyError, TypeError) as e:
            return ToolResult(f"Invalid arguments: {e}", is_error=True)
