"""Support agent: retrieves from the knowledge base, calls tools when needed, answers with Claude."""

import json
import uuid
from collections.abc import Callable
from dataclasses import dataclass, field

import anthropic

from .i18n import t
from .logger import ConversationLogger
from .retriever import BM25Retriever
from .tools import TOOL_DEFINITIONS, ToolExecutor, format_hits

MODEL = "claude-opus-5-5"
MAX_TOOL_ROUNDS = 5
# Chat answers are a few sentences; this caps the cost of a single public-demo request.
MAX_TOKENS = 4096

SYSTEM_PROMPT = """You are the customer support assistant of TechNova, an online electronics store in Tashkent, Uzbekistan.

How to answer:
- Answer general questions (shipping, returns, refunds, warranty, payment, support hours) only from the store's knowledge base: the <context> sent with each question, or the search_knowledge_base tool if the context doesn't cover it. Never invent prices, delivery times or policies.
- For a specific order, use get_order_status. It needs the order number and the last 4 digits of the phone number on the order; if either is missing, ask the customer for it. If the lookup fails, ask them to double-check the details and don't speculate about whether the order exists.
- Call create_handoff_ticket and give the customer the ticket number when: the answer isn't in the knowledge base, the customer complains or is upset, asks for a human, or has an order problem you can't solve.
- Reply in the language the customer writes in (English, Russian or Uzbek). Prices are in Uzbek som (UZS).
- Keep replies short and friendly: usually 2-4 sentences. Write plain text without Markdown (no asterisks, headings or bullet symbols), because the chat window shows text as is.
- Only help with TechNova store topics. Politely decline unrelated requests."""


@dataclass
class Answer:
    text: str
    sources: list[str]
    handoff: bool
    ticket_id: str | None = None
    tools_used: list[str] = field(default_factory=list)
    refused: bool = False


@dataclass
class SupportAgent:
    retriever: BM25Retriever
    tools: ToolExecutor
    logger: ConversationLogger | None = None
    on_answer: Callable[[dict], None] | None = None  # e.g. the n8n webhook
    channel: str = "cli"  # cli | web | telegram
    client: anthropic.Anthropic = field(default_factory=anthropic.Anthropic)
    model: str = MODEL
    effort: str = "low"  # "low" suits chat; raise to "medium" for harder support domains
    top_k: int = 3
    session_id: str = field(default_factory=lambda: uuid.uuid4().hex[:12])
    history: list[dict] = field(default_factory=list)

    def _call(self, messages: list[dict]):
        return self.client.beta.messages.create(
            model=self.model,
            max_tokens=MAX_TOKENS,
            system=SYSTEM_PROMPT,
            thinking={"type": "adaptive"},
            output_config={"effort": self.effort},
            # If the model declines, the API retries on a fallback model inside the same call.
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            # Cache the conversation prefix: each turn resends the whole history.
            cache_control={"type": "ephemeral"},
            tools=TOOL_DEFINITIONS,
            messages=messages,
        )

    def _forced_handoff(self, summary: str) -> str:
        result = self.tools.execute(
            "create_handoff_ticket", {"reason": "other", "summary": summary, "order_id": ""}, self.session_id,
        )
        return json.loads(result.content)["ticket_id"]

    def ask(self, question: str, lang: str = "en") -> Answer:
        """Answer one customer message. `lang` only picks the language of fixed fallback texts."""
        hits = self.retriever.search(question, top_k=self.top_k)
        sources = {c.source for c, _ in hits}
        user_content = f"<context>\n{format_hits(hits)}\n</context>\n\nCustomer message: {question}"

        # Messages of this turn. History is append-only, so the prompt cache and thinking blocks stay valid.
        turn: list[dict] = [{"role": "user", "content": user_content}]
        tools_used: list[str] = []
        ticket_id: str | None = None

        for _ in range(MAX_TOOL_ROUNDS):
            response = self._call(self.history + turn)

            if response.stop_reason == "refusal":
                # The whole fallback chain declined: hand off and keep this turn out of the history.
                ticket_id = self._forced_handoff(f"Model declined to answer. Message: {question[:300]}")
                return self._finish(question, Answer(
                    text=t("refused", lang, ticket_id=ticket_id), sources=sorted(sources), handoff=True,
                    ticket_id=ticket_id, tools_used=tools_used, refused=True,
                ))

            turn.append({"role": "assistant", "content": response.content})
            tool_calls = [b for b in response.content if b.type == "tool_use"]

            if response.stop_reason != "tool_use" and tool_calls:
                break  # a tool call cut off by max_tokens: an unanswered tool_use would corrupt the history

            if not tool_calls:
                self.history += turn
                text = "".join(b.text for b in response.content if b.type == "text").strip()
                return self._finish(question, Answer(
                    text=text, sources=sorted(sources), handoff=ticket_id is not None,
                    ticket_id=ticket_id, tools_used=tools_used,
                ))

            # All results go back in one user message (required for parallel tool calls).
            results = []
            for call in tool_calls:
                tools_used.append(call.name)
                result = self.tools.execute(call.name, dict(call.input), self.session_id)
                if call.name == "create_handoff_ticket" and not result.is_error:
                    ticket_id = json.loads(result.content)["ticket_id"]
                if call.name == "search_knowledge_base":
                    sources.update(s for s in _sources_in(result.content))
                results.append({
                    "type": "tool_result",
                    "tool_use_id": call.id,
                    "content": result.content,
                    "is_error": result.is_error,
                })
            turn.append({"role": "user", "content": results})

        # The tool loop didn't finish: keep this turn out of the history and hand off.
        ticket_id = ticket_id or self._forced_handoff(f"Agent could not finish the request. Message: {question[:300]}")
        return self._finish(question, Answer(
            text=t("failsafe", lang, ticket_id=ticket_id), sources=sorted(sources), handoff=True,
            ticket_id=ticket_id, tools_used=tools_used,
        ))

    def _finish(self, question: str, answer: Answer) -> Answer:
        record = {
            "session_id": self.session_id,
            "channel": self.channel,
            "question": question,
            "answer": answer.text,
            "sources": answer.sources,
            "tools_used": answer.tools_used,
            "handoff": answer.handoff,
            "ticket_id": answer.ticket_id,
            "refused": answer.refused,
        }
        if self.logger:
            self.logger.log(**record)
        if self.on_answer:
            self.on_answer(record)
        return answer

    def reset(self) -> None:
        self.history = []
        self.session_id = uuid.uuid4().hex[:12]


def _sources_in(formatted: str) -> list[str]:
    return [part.split('"', 1)[0] for part in formatted.split('<doc source="')[1:]]
