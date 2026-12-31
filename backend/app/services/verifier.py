"""Deterministic 3-tier quote-offset verifier and quarantine gate."""

from __future__ import annotations

import difflib
import re

from app.models.schemas import MessageRecord, VerifiedSpan

PUNCT_MAP = str.maketrans(
    {
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2013": "-",
        "\u2014": "-",
    }
)


def _normalize_punct_preserving_len(text: str) -> str:
    return text.translate(PUNCT_MAP)


def _normalized_regex(quote: str) -> re.Pattern[str] | None:
    tokens = quote.strip().split()
    if not tokens:
        return None
    pattern = r"\s+".join(re.escape(tok) for tok in tokens)
    return re.compile(pattern)


def _tier2_match(quote: str, raw_text: str) -> tuple[int, int] | None:
    regex = _normalized_regex(quote)
    if regex is None:
        return None

    # First try exact case against raw text
    m = regex.search(raw_text)
    if m:
        return m.start(), m.end()

    # Case-insensitive against raw text
    m = re.search(regex.pattern, raw_text, flags=re.IGNORECASE)
    if m:
        return m.start(), m.end()

    # 1-to-1 punctuation normalized map (preserves raw character offsets exactly)
    norm_raw = _normalize_punct_preserving_len(raw_text)
    norm_quote = _normalize_punct_preserving_len(quote)
    norm_regex = _normalized_regex(norm_quote)
    if norm_regex is not None:
        m = re.search(norm_regex.pattern, norm_raw, flags=re.IGNORECASE)
        if m:
            return m.start(), m.end()
    return None


def _trim_span(raw_text: str, start: int, end: int) -> tuple[int, int]:
    while start < end and raw_text[start].isspace():
        start += 1
    while end > start and raw_text[end - 1].isspace():
        end -= 1
    return start, end


def _tier3_fuzzy_match(
    quote: str, raw_text: str, threshold: float = 0.92
) -> tuple[int, int] | None:
    q = quote.strip()
    if len(q) < 8:
        return None

    q_lower = _normalize_punct_preserving_len(q).lower()
    raw_lower = _normalize_punct_preserving_len(raw_text).lower()
    q_len = len(q_lower)

    # Locate candidate start indices using 4-char anchors (fast on 15k-char text)
    anchor_len = 4
    anchors = {
        q_lower[i : i + anchor_len]
        for i in (0, max(0, q_len // 3), max(0, (2 * q_len) // 3), max(0, q_len - anchor_len))
        if len(q_lower[i : i + anchor_len].strip()) >= 2
    }

    candidate_starts: set[int] = set()
    for offset_idx, anchor in enumerate(anchors):
        pos = raw_lower.find(anchor)
        hits = 0
        while pos != -1 and hits < 25:
            # Align window start loosely around the anchor
            base_pos = max(0, pos - (0 if offset_idx == 0 else q_len // 2))
            candidate_starts.add(max(0, pos))
            candidate_starts.add(base_pos)
            pos = raw_lower.find(anchor, pos + 1)
            hits += 1

    # Also test word-boundary positions near exact anchor matches
    best_ratio = 0.0
    best_span: tuple[int, int] | None = None
    max_candidates = sorted(candidate_starts)[:60]
    min_w = max(8, int(q_len * 0.85))
    max_w = min(len(raw_text), int(q_len * 1.15) + 4)

    for start in max_candidates:
        # Snap to nearest word start at or before start within 8 chars
        adj_start = start
        if adj_start > 0 and not raw_text[adj_start - 1].isspace() and raw_text[adj_start].isalnum():
            back = max(0, adj_start - 10)
            ws = max(raw_text.rfind(" ", back, adj_start), raw_text.rfind("\n", back, adj_start))
            if ws != -1:
                adj_start = ws + 1

        end_default = min(len(raw_text), adj_start + q_len)
        window_ends = {end_default}
        for delta in (-2, -1, 1, 2):
            we = end_default + delta
            if adj_start + min_w <= we <= adj_start + max_w and we <= len(raw_text):
                window_ends.add(we)

        # Also check exact word-end near default length
        if end_default < len(raw_text):
            next_space = raw_text.find(" ", end_default)
            if next_space != -1 and next_space - adj_start <= max_w:
                window_ends.add(next_space)

        for end in window_ends:
            if end <= adj_start:
                continue
            s_trim, e_trim = _trim_span(raw_text, adj_start, end)
            if e_trim - s_trim < 8:
                continue
            ratio = difflib.SequenceMatcher(None, q_lower, raw_lower[s_trim:e_trim]).ratio()
            if ratio > best_ratio:
                best_ratio = ratio
                best_span = (s_trim, e_trim)

    if best_span is not None and best_ratio >= threshold:
        return best_span
    return None


def verify_quote_in_text(
    quote: str,
    raw_text: str,
    message_id: str,
    fuzzy_threshold: float = 0.92,
) -> VerifiedSpan | None:
    """Verify a quote against raw_text via 3 deterministic tiers or return None."""
    if not quote or len("".join(quote.split())) < 2:
        return None

    # Tier 1: Exact substring lookup
    idx = raw_text.find(quote)
    if idx != -1:
        end = idx + len(quote)
        return VerifiedSpan(
            message_id=message_id,
            start=idx,
            end=end,
            verified_quote=raw_text[idx:end],
            match_tier="exact",
        )

    # Tier 2: Whitespace & smart-quote normalized regex mapped to raw offsets
    tier2 = _tier2_match(quote, raw_text)
    if tier2 is not None:
        start, end = tier2
        return VerifiedSpan(
            message_id=message_id,
            start=start,
            end=end,
            verified_quote=raw_text[start:end],
            match_tier="normalized",
        )

    # Tier 3: Bounded fuzzy match >= threshold
    tier3 = _tier3_fuzzy_match(quote, raw_text, threshold=fuzzy_threshold)
    if tier3 is not None:
        start, end = tier3
        return VerifiedSpan(
            message_id=message_id,
            start=start,
            end=end,
            verified_quote=raw_text[start:end],
            match_tier="fuzzy",
        )

    return None


def verify_quote_across_messages(
    quote: str,
    messages: list[MessageRecord],
    preferred_message_id: str | None = None,
    fuzzy_threshold: float = 0.92,
) -> VerifiedSpan | None:
    """Try preferred message first, then fall back across all messages in order."""
    ordered: list[MessageRecord] = []
    if preferred_message_id:
        ordered.extend(m for m in messages if m.message_id == preferred_message_id)
    ordered.extend(m for m in messages if m.message_id != preferred_message_id)

    for msg in ordered:
        span = verify_quote_in_text(
            quote=quote,
            raw_text=msg.raw_text,
            message_id=msg.message_id,
            fuzzy_threshold=fuzzy_threshold,
        )
        if span is not None:
            return span
    return None
