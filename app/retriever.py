"""Dependency-free BM25 search over the knowledge base.

Words are cut to their first STEM_LEN characters: a crude stemmer that works for
Uzbek suffixes (yetkaz-ib / yetkaz-ish), English (deliver-y / deliver-ed) and Russian
(достав-ка / достав-ки) alike. For a small store's knowledge base this is enough;
a larger one can swap in vector search behind the same `search()` interface.
"""

import math
import re
from collections import Counter

from .knowledge import Chunk

STEM_LEN = 6
_APOSTROPHES = str.maketrans({"‘": "'", "’": "'", "`": "'", "ʻ": "'", "ʼ": "'"})
_TOKEN_RE = re.compile(r"[^\W_]+(?:'[^\W_]+)*")  # any letters/digits, keeps o'zbek-style apostrophes


def tokenize(text: str) -> list[str]:
    text = text.lower().translate(_APOSTROPHES)
    return [tok[:STEM_LEN] for tok in _TOKEN_RE.findall(text) if len(tok) >= 2]


class BM25Retriever:
    def __init__(self, chunks: list[Chunk], k1: float = 1.5, b: float = 0.75):
        self.chunks = chunks
        self.k1 = k1
        self.b = b
        self.docs = [Counter(tokenize(c.title + " " + c.text)) for c in chunks]
        self.doc_len = [sum(d.values()) for d in self.docs]
        self.avg_len = sum(self.doc_len) / len(self.docs)
        df: Counter[str] = Counter()
        for d in self.docs:
            df.update(d.keys())
        n = len(self.docs)
        self.idf = {t: math.log(1 + (n - f + 0.5) / (f + 0.5)) for t, f in df.items()}

    def score(self, query_tokens: list[str], i: int) -> float:
        doc, length = self.docs[i], self.doc_len[i]
        s = 0.0
        for t in query_tokens:
            tf = doc.get(t, 0)
            if tf:
                denom = tf + self.k1 * (1 - self.b + self.b * length / self.avg_len)
                s += self.idf[t] * tf * (self.k1 + 1) / denom
        return s

    def search(self, query: str, top_k: int = 3) -> list[tuple[Chunk, float]]:
        q = tokenize(query)
        scored = [(self.chunks[i], self.score(q, i)) for i in range(len(self.chunks))]
        scored = [x for x in scored if x[1] > 0]
        scored.sort(key=lambda x: x[1], reverse=True)
        return scored[:top_k]
