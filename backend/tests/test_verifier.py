"""Tests for deterministic 3-tier quote-offset verifier."""

import time

from app.models.schemas import MessageRecord
from app.services.verifier import verify_quote_across_messages, verify_quote_in_text


def test_tier1_exact_match_preserves_invariant() -> None:
    raw = "Build a modern website quickly."
    span = verify_quote_in_text("modern website", raw, "msg_001")
    assert span is not None
    assert span.match_tier == "exact"
    assert raw[span.start : span.end] == span.verified_quote == "modern website"


def test_tier2_handles_crlf_and_multispace() -> None:
    raw = "We need a\r\n   clean   5-page   site."
    span = verify_quote_in_text("clean 5-page site", raw, "msg_001")
    assert span is not None
    assert span.match_tier == "normalized"
    assert raw[span.start : span.end] == span.verified_quote


def test_tier2_handles_smart_quotes_and_dashes() -> None:
    raw = "It’s a “modern” site — launch soon."
    span = verify_quote_in_text("It's a \"modern\" site - launch soon", raw, "msg_001")
    assert span is not None
    assert span.match_tier == "normalized"
    assert raw[span.start : span.end] == span.verified_quote


def test_tier3_fuzzy_accepts_minor_typo_above_threshold() -> None:
    raw = "We want monthly subscriptions and custom invoice exports for team admins."
    quote = "monthly subscriptions and custom invoice export for team admins."
    span = verify_quote_in_text(quote, raw, "msg_001")
    assert span is not None
    assert span.match_tier == "fuzzy"
    assert raw[span.start : span.end] == span.verified_quote


def test_hallucinated_or_paraphrased_quote_returns_none() -> None:
    raw = "Build a modern website quickly."
    assert verify_quote_in_text("Need a 10-page React portal by Friday", raw, "msg_001") is None
    assert verify_quote_in_text("a", raw, "msg_001") is None
    assert verify_quote_in_text("   ", raw, "msg_001") is None


def test_hinglish_and_emoji_exact_python_offsets() -> None:
    raw = "Bhai ek sleek website chahiye 🚀 with Razorpay & COD!"
    span = verify_quote_in_text("sleek website chahiye 🚀", raw, "msg_001")
    assert span is not None
    assert span.match_tier == "exact"
    assert raw[span.start : span.end] == "sleek website chahiye 🚀"


def test_multi_message_preferred_hint_and_fallback() -> None:
    msgs = [
        MessageRecord(
            message_id="msg_001",
            index=1,
            role="initial_request",
            raw_text="Simple Shopify store with 25 mugs.",
            created_at="2026-12-30T18:00:00Z",
        ),
        MessageRecord(
            message_id="msg_002",
            index=2,
            role="client_reply",
            raw_text="Actually make it a custom headless checkout.",
            created_at="2026-12-30T18:05:00Z",
        ),
    ]
    span = verify_quote_across_messages("custom headless checkout", msgs, preferred_message_id="msg_001")
    assert span is not None
    assert span.message_id == "msg_002"
    assert msgs[1].raw_text[span.start : span.end] == "custom headless checkout"


def test_15000_char_performance_under_250ms() -> None:
    filler = "Standard project context sentence without matching phrase. " * 250
    raw = filler[:14800] + " Target phrase with Razorpay checkout ready."
    start = time.perf_counter()
    span = verify_quote_in_text("Target phrase with Razorpay checkout ready.", raw, "msg_001")
    elapsed_ms = (time.perf_counter() - start) * 1000
    assert span is not None
    assert elapsed_ms < 250
