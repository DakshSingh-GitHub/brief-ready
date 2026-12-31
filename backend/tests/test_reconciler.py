"""Tests for multi-turn reply reconciliation and contradiction verification."""

from pydantic import BaseModel

from app.models.schemas import (
    AnalysisVersion,
    ConfirmedItem,
    MessageRecord,
    MissingItem,
    VerifiedSpan,
)
from app.services.extractor import (
    ExtractedConfirmed,
    ExtractedContradiction,
    ExtractedMissing,
)
from app.services.reconciler import LLMReconcilePayload, ReplyReconciliationService


class _StubReconcileLLM:
    def __init__(self, payload: LLMReconcilePayload) -> None:
        self.payload = payload

    def extract(self, system_instruction: str, user_input: str, schema_cls: type[BaseModel]) -> BaseModel:
        return self.payload


def test_reconcile_resolves_tbc_and_verifies_cross_message_contradiction() -> None:
    msg1 = MessageRecord(
        message_id="msg_001",
        index=1,
        role="initial_request",
        raw_text="We want a standard Shopify store for 25 mugs, no subscriptions.",
        created_at="2026-12-30T18:00:00Z",
    )
    msg2 = MessageRecord(
        message_id="msg_002",
        index=2,
        role="client_reply",
        raw_text="Actually we want a custom headless checkout with monthly subscriptions. Launching May 20.",
        created_at="2026-12-30T18:10:00Z",
    )
    v1 = AnalysisVersion(
        version=1,
        created_at="2026-12-30T18:00:00Z",
        project_type="ecommerce",
        project_type_label="E-Commerce",
        confirmed=[
            ConfirmedItem(
                id="c_1",
                rubric_key="platform_preference",
                category="Platform",
                statement="Standard Shopify store",
                span=VerifiedSpan(
                    message_id="msg_001",
                    start=10,
                    end=32,
                    verified_quote="standard Shopify store",
                    match_tier="exact",
                ),
            )
        ],
        missing=[
            MissingItem(
                id="m_1",
                rubric_key="timeline_deadline",
                topic="Store launch deadline",
                why_missing_matters="Dates align KYC and launch.",
            ),
            MissingItem(
                id="m_2",
                rubric_key="payments_taxes",
                topic="Payment gateways",
                why_missing_matters="Checkout depends on gateway.",
            ),
        ],
    )

    payload = LLMReconcilePayload(
        project_type="ecommerce",
        confirmed=[
            ExtractedConfirmed(
                rubric_key="timeline_deadline",
                category="Timeline",
                statement="Target launch May 20",
                quote="Launching May 20",
            ),
            ExtractedConfirmed(
                rubric_key="platform_preference",
                category="Platform",
                statement="Custom headless checkout",
                quote="custom headless checkout",
            ),
        ],
        missing=[
            ExtractedMissing(
                rubric_key="payments_taxes",
                topic="Payment gateways",
                why_missing_matters="Still unstated.",
            )
        ],
        contradictions=[
            ExtractedContradiction(
                topic="Platform & checkout model",
                explanation="Client switched from standard Shopify to custom headless checkout.",
                quote_a="standard Shopify store",
                message_id_a="msg_001",
                quote_b="custom headless checkout",
                message_id_b="msg_002",
            )
        ],
    )

    v2 = ReplyReconciliationService(_StubReconcileLLM(payload)).reconcile([msg1, msg2], v1)
    assert v2.version == 2
    assert v2.diff is not None
    assert v2.diff.from_version == 1
    assert v2.diff.to_version == 2
    assert v2.diff.resolved_count == 1
    assert v2.diff.contradicted_count == 1
    assert v2.diff.still_open_count >= 1
    assert v2.contradictions[0].span_a.message_id == "msg_001"
    assert v2.contradictions[0].span_b.message_id == "msg_002"
    assert v2.contradictions[0].span_a.verified_quote == "standard Shopify store"
    assert v2.contradictions[0].span_b.verified_quote == "custom headless checkout"
    assert any(c.diff_status == "resolved" for c in v2.confirmed)
    assert any(c.diff_status == "contradicted" for c in v2.confirmed)


def test_reconcile_quarantines_hallucinated_contradiction_quote() -> None:
    msg1 = MessageRecord(
        message_id="msg_001",
        index=1,
        role="initial_request",
        raw_text="Simple landing page.",
        created_at="2026-12-30T18:00:00Z",
    )
    msg2 = MessageRecord(
        message_id="msg_002",
        index=2,
        role="client_reply",
        raw_text="Add a contact form too.",
        created_at="2026-12-30T18:05:00Z",
    )
    v1 = AnalysisVersion(
        version=1,
        created_at="2026-12-30T18:00:00Z",
        project_type="marketing_site",
        project_type_label="Marketing Site",
    )
    payload = LLMReconcilePayload(
        project_type="marketing_site",
        contradictions=[
            ExtractedContradiction(
                topic="Fake conflict",
                explanation="Should be quarantined",
                quote_a="Simple landing page.",
                message_id_a="msg_001",
                quote_b="Definitely not in any message anywhere",
                message_id_b="msg_002",
            )
        ],
    )
    v2 = ReplyReconciliationService(_StubReconcileLLM(payload)).reconcile([msg1, msg2], v1)
    assert v2.contradictions == []
    assert len(v2.quarantined) == 1
    assert v2.quarantined[0].item_type == "contradiction"
