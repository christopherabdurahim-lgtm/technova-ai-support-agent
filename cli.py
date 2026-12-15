"""Chat with the agent in the terminal.

    python cli.py                 # needs ANTHROPIC_API_KEY or `ant auth login`
    python cli.py --search-only   # test retrieval without calling the API
"""

import argparse
from pathlib import Path

import anthropic

from app.knowledge import load_knowledge_base
from app.retriever import BM25Retriever

DATA_DIR = Path(__file__).parent / "data"


def main() -> None:
    parser = argparse.ArgumentParser(description="TechNova support agent (CLI)")
    parser.add_argument("--search-only", action="store_true", help="show retrieval results without calling Claude")
    parser.add_argument("--effort", default="low", choices=["low", "medium", "high"])
    args = parser.parse_args()

    retriever = BM25Retriever(load_knowledge_base(DATA_DIR / "knowledge_base"))
    agent = None
    if not args.search_only:
        from app.agent import SupportAgent
        from app.logger import ConversationLogger
        from app.tools import OrderStore, TicketStore, ToolExecutor

        tools = ToolExecutor(OrderStore(DATA_DIR / "orders.json"), TicketStore(DATA_DIR / "tickets.jsonl"), retriever)
        logger = ConversationLogger(DATA_DIR / "logs" / "conversations.jsonl")
        agent = SupportAgent(retriever=retriever, tools=tools, logger=logger, effort=args.effort)

    print("TechNova assistant. Type 'exit' to quit, 'reset' to start over.\n")
    while True:
        try:
            question = input("You: ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not question:
            continue
        if question.lower() in {"exit", "quit"}:
            break
        if question.lower() == "reset" and agent:
            agent.reset()
            print("(conversation cleared)\n")
            continue

        if agent is None:
            for chunk, score in retriever.search(question):
                print(f"  {score:5.2f}  {chunk.source} | {chunk.title}")
            print()
            continue

        try:
            answer = agent.ask(question)
        except anthropic.AuthenticationError:
            print("Error: the API key is missing or invalid. See 'Run locally' in README.md.")
            break
        except anthropic.RateLimitError:
            print("Error: rate limited, try again in a moment.\n")
            continue
        except anthropic.APIStatusError as e:
            print(f"API error ({e.status_code}): {e.message}\n")
            continue
        except anthropic.APIConnectionError:
            print("Error: cannot reach the API. Check your internet connection.\n")
            continue

        print(f"Bot: {answer.text}")
        meta = f"sources: {', '.join(answer.sources) or '-'}"
        if answer.tools_used:
            meta += f" | tools: {', '.join(answer.tools_used)}"
        if answer.handoff:
            meta += f" | HANDED OFF ({answer.ticket_id})"
        print(f"     ({meta})\n")


if __name__ == "__main__":
    main()
