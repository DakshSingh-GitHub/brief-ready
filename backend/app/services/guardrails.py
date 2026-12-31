"""Input guardrails: length validation, PII detection/redaction, XML wrapping, vague scan."""

from __future__ import annotations

import re

from app.data.loader import load_vague_lexicon
from app.models.schemas import PIIFinding, PIIType, VagueTermHit

EMAIL_RE = re.compile(r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b")
API_KEY_RE = re.compile(
    r"\b(?:sk-[a-zA-Z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{16,})\b"
)
# Phone numbers: require at least 10 digits or clear international/formatted separators
PHONE_RE = re.compile(
    r"(?<!\w)(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]\d{3,5}(?:[\s.-]\d{2,4})?(?!\w)|(?<!\w)\+\d{10,14}(?!\w)"
)


def validate_input_text(raw_text: str, max_chars: int = 15000) -> str:
    """Validate pasted text without modifying internal spacing or line endings."""
    if not isinstance(raw_text, str) or not raw_text.strip():
        raise ValueError("Input message cannot be empty.")
    if len(raw_text) > max_chars:
        raise ValueError(f"Input message exceeds the {max_chars:,}-character limit.")
    return raw_text


def _mask_preview(value: str, pii_type: PIIType) -> str:
    if pii_type == "email" and "@" in value:
        local, domain = value.split("@", 1)
        return f"{local[:2]}***@{domain}"
    if pii_type == "api_key":
        return f"{value[:5]}...{value[-3:]}"
    return f"{value[:4]}***{value[-2:]}"


def scan_pii(text: str) -> list[PIIFinding]:
    """Detect emails, phone numbers, and API keys while avoiding currency/year false positives."""
    candidates: list[tuple[int, int, PIIType, str]] = []

    for match in EMAIL_RE.finditer(text):
        candidates.append((match.start(), match.end(), "email", match.group(0)))

    for match in API_KEY_RE.finditer(text):
        candidates.append((match.start(), match.end(), "api_key", match.group(0)))

    for match in PHONE_RE.finditer(text):
        raw = match.group(0)
        digits = re.sub(r"\D", "", raw)
        if 10 <= len(digits) <= 15:
            candidates.append((match.start(), match.end(), "phone", raw))

    # Remove overlapping matches preferring api_key > email > phone
    priority = {"api_key": 3, "email": 2, "phone": 1}
    candidates.sort(key=lambda item: (item[0], -priority[item[2]], -(item[1] - item[0])))

    accepted: list[tuple[int, int, PIIType, str]] = []
    last_end = -1
    for start, end, pii_type, raw in candidates:
        if start < last_end:
            continue
        accepted.append((start, end, pii_type, raw))
        last_end = end

    counters: dict[PIIType, int] = {"email": 0, "phone": 0, "api_key": 0}
    label_map: dict[PIIType, str] = {"email": "EMAIL", "phone": "PHONE", "api_key": "API_KEY"}
    findings: list[PIIFinding] = []
    for start, end, pii_type, raw in accepted:
        counters[pii_type] += 1
        placeholder = f"[{label_map[pii_type]}_{counters[pii_type]}]"
        findings.append(
            PIIFinding(
                pii_type=pii_type,
                start=start,
                end=end,
                placeholder=placeholder,
                preview=_mask_preview(raw, pii_type),
            )
        )
    return findings


def redact_pii(text: str) -> tuple[str, list[PIIFinding]]:
    """Replace detected PII spans with deterministic placeholders."""
    findings = scan_pii(text)
    if not findings:
        return text, []

    parts: list[str] = []
    cursor = 0
    for f in findings:
        parts.append(text[cursor : f.start])
        parts.append(f.placeholder)
        cursor = f.end
    parts.append(text[cursor:])
    return "".join(parts), findings


def wrap_untrusted_xml(text: str, tag: str = "untrusted_client_request") -> str:
    """Neutralize XML tag breakouts before wrapping untrusted client input (OWASP LLM01:2025)."""
    escaped = re.sub(
        rf"<\s*/?\s*{re.escape(tag)}\b[^>]*>",
        lambda m: m.group(0).replace("<", "&lt;").replace(">", "&gt;"),
        text,
        flags=re.IGNORECASE,
    )
    return f"<{tag}>\n{escaped}\n</{tag}>"


def scan_vague_terms(text: str, message_id: str) -> list[VagueTermHit]:
    """Deterministically locate vague-lexicon hits with exact raw character offsets."""
    lexicon = load_vague_lexicon()
    hits: list[VagueTermHit] = []
    seen_spans: set[tuple[int, int]] = set()

    for entry in lexicon:
        pattern = re.compile(entry["pattern"], re.IGNORECASE)
        for match in pattern.finditer(text):
            span = (match.start(), match.end())
            if span in seen_spans:
                continue
            seen_spans.add(span)
            hits.append(
                VagueTermHit(
                    term=entry["term"],
                    matched_text=text[match.start() : match.end()],
                    start=match.start(),
                    end=match.end(),
                    message_id=message_id,
                    ambiguity_type=entry["ambiguity_type"],
                    what_client_may_mean=entry["what_client_may_mean"],
                    builder_risk=entry["builder_risk"],
                    decision_to_clarify=entry["decision_to_clarify"],
                )
            )

    hits.sort(key=lambda h: (h.start, h.end))
    return hits
