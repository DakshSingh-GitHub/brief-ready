"""Tests for Confirmed-Only brief assembler and weighted priority scorer."""

from app.models.schemas import (
    ClarificationQuestion,
    ConfirmedItem,
    EditableBrief,
    ImpactScores,
    TBC_MARKER,
    VerifiedSpan,
)
from app.services.assembler import (
    assemble_confirmed_only_brief,
    compute_priority_score,
    compute_priority_tier,
    rank_and_cap_questions,
)


def test_compute_priority_score_formula() -> None:
    scores = ImpactScores(scope=5, cost=4, timeline=3, blocker=2)
    assert compute_priority_score(scores) == 3.75


def test_compute_priority_score_with_complexity_and_tier() -> None:
    scores = ImpactScores(scope=5, cost=4, timeline=3, blocker=2, complexity=4)
    # 0.25*5 + 0.25*4 + 0.20*3 + 0.15*2 + 0.15*4 = 3.75
    assert compute_priority_score(scores) == 3.75
    assert compute_priority_tier(4.2) == "critical"
    assert compute_priority_tier(3.5) == "high"
    assert compute_priority_tier(2.6) == "medium"
    assert compute_priority_tier(2.0) == "low"


def test_rank_and_cap_questions_recomputes_scores_and_caps_at_7() -> None:
    candidates = [
        ClarificationQuestion(
            id=f"q_{i}",
            rubric_key=f"key_{i}",
            question_friendly=f"Friendly {i}?",
            question_concise=f"Concise {i}?",
            question_formal=f"Formal {i}.",
            why_it_matters="Matters.",
            impact_scores=ImpactScores(
                scope=min(5, 1 + (i % 5)),
                cost=min(5, 1 + ((i + 1) % 5)),
                timeline=min(5, 1 + ((i + 2) % 5)),
                blocker=min(5, 1 + ((i + 3) % 5)),
            ),
            priority_score=1.0,  # bogus pre-filled score must be overridden
        )
        for i in range(10)
    ]
    ranked = rank_and_cap_questions(candidates, max_questions=7)
    assert len(ranked) == 7
    scores = [q.priority_score for q in ranked]
    assert scores == sorted(scores, reverse=True)
    assert all(
        q.priority_score == compute_priority_score(q.impact_scores) for q in ranked
    )
    assert all(q.priority_tier == compute_priority_tier(q.priority_score) for q in ranked)
    assert all(
        q.impact_explanations is not None
        and q.impact_explanations.cost
        and q.impact_explanations.timeline
        and q.impact_explanations.complexity
        for q in ranked
    )


def test_assemble_confirmed_only_brief_marks_gaps_as_tbc() -> None:
    confirmed = [
        ConfirmedItem(
            id="c_1",
            rubric_key="core_features",
            category="Deliverable",
            statement="Website build requested",
            span=VerifiedSpan(
                message_id="msg_001",
                start=15,
                end=22,
                verified_quote="website",
                match_tier="exact",
            ),
        )
    ]
    brief = assemble_confirmed_only_brief("marketing_site", confirmed)
    assert brief.project_type == "marketing_site"
    by_key = {f.key: f for f in brief.fields}
    assert by_key["core_features"].is_tbc is False
    assert "Website build requested" in by_key["core_features"].value

    assert by_key["page_count"].is_tbc is True
    assert by_key["page_count"].value == TBC_MARKER
    assert by_key["content_ownership"].value == TBC_MARKER
    assert by_key["timeline_deadline"].value == TBC_MARKER

    assert any(c.status == "confirmed" for c in brief.deliverables_checklist)
    assert any(c.status == "tbc" and TBC_MARKER in c.text for c in brief.deliverables_checklist)


def test_assemble_preserves_existing_user_notes() -> None:
    prev = EditableBrief(
        project_title="Northstar Advisory Site",
        project_type="marketing_site",
        fields=[],
        deliverables_checklist=[],
        notes="Client prefers Tuesday check-ins.",
        updated_at="2026-12-30T18:00:00Z",
    )
    updated = assemble_confirmed_only_brief("marketing_site", [], existing_brief=prev)
    assert updated.notes == "Client prefers Tuesday check-ins."
    assert updated.project_title == "Northstar Advisory Site"
