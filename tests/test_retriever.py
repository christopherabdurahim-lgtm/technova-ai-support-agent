from pathlib import Path

import pytest

from app.knowledge import load_knowledge_base, split_markdown
from app.retriever import BM25Retriever, tokenize

KB_DIR = Path(__file__).parent.parent / "data" / "knowledge_base"


@pytest.fixture(scope="module")
def retriever():
    return BM25Retriever(load_knowledge_base(KB_DIR))


def test_split_markdown_by_sections():
    chunks = split_markdown("x.md", "# Doc\n\n## A\none\n\n## B\ntwo\n")
    assert [c.title for c in chunks] == ["Doc > A", "Doc > B"]
    assert chunks[1].text == "two"


def test_loader_reads_language_folders():
    sources = {c.source for c in load_knowledge_base(KB_DIR)}
    assert {"en/shipping.md", "uz/shipping.md"} <= sources


def test_tokenize_apostrophes_and_stems():
    assert tokenize("To‘lov") == tokenize("to'lov")
    assert tokenize("yetkazib")[0] == tokenize("yetkazish")[0]
    assert tokenize("delivery")[0] == tokenize("delivered")[0]


def test_tokenize_keeps_cyrillic():
    # Regression: the first tokenizer matched only [a-z], so Russian text produced no tokens at all.
    assert tokenize("Сколько стоит доставка?") == ["скольк", "стоит", "достав"]


@pytest.mark.parametrize(
    "question, expected_source",
    [
        # Regression: English questions used to find nothing in the Uzbek-only knowledge base.
        ("How long does delivery take?", "en/shipping.md"),
        ("Can I return opened earphones?", "en/returns.md"),
        ("Do you accept Payme?", "en/payment.md"),
        ("How long is the warranty?", "en/returns.md"),
        ("Yetkazib berish qancha vaqt oladi?", "uz/shipping.md"),
        ("Mahsulotni qaytarsam bo'ladimi?", "uz/returns.md"),
        ("Muddatli to'lov bormi?", "uz/payment.md"),
    ],
)
def test_top_hit_is_relevant(retriever, question, expected_source):
    hits = retriever.search(question)
    assert hits, f"no results: {question}"
    assert hits[0][0].source == expected_source


def test_unrelated_question_returns_nothing(retriever):
    assert retriever.search("xyzzy qwerty") == []
