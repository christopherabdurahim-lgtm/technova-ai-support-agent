"""Load the Markdown knowledge base and split it into chunks on '## ' headings.

Layout: one folder per language (`en/`, `uz/`, ...), one file per topic. Each `## ` section
becomes one retrievable chunk, so store owners can edit the bot's knowledge in plain text.
"""

from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Chunk:
    source: str   # path relative to the knowledge base, e.g. "en/shipping.md"
    title: str    # "Document title > Section title"
    text: str


def split_markdown(source: str, content: str) -> list[Chunk]:
    doc_title = ""
    section_title = ""
    lines: list[str] = []
    chunks: list[Chunk] = []

    def flush() -> None:
        body = "\n".join(lines).strip()
        if body:
            title = f"{doc_title} > {section_title}" if section_title else doc_title
            chunks.append(Chunk(source=source, title=title, text=body))
        lines.clear()

    for line in content.splitlines():
        if line.startswith("# "):
            flush()
            doc_title = line[2:].strip()
            section_title = ""
        elif line.startswith("## "):
            flush()
            section_title = line[3:].strip()
        else:
            lines.append(line)
    flush()
    return chunks


def load_knowledge_base(directory: str | Path) -> list[Chunk]:
    directory = Path(directory)
    chunks: list[Chunk] = []
    for path in sorted(directory.rglob("*.md")):
        source = path.relative_to(directory).as_posix()
        chunks.extend(split_markdown(source, path.read_text(encoding="utf-8")))
    if not chunks:
        raise ValueError(f"Knowledge base is empty: {directory}")
    return chunks
