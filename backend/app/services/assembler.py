"""Confirmed-Only brief assembler and weighted question priority scorer."""

from __future__ import annotations

from datetime import datetime, timezone

from app.data.loader import get_rubric
from app.models.schemas import (
    BriefField,
    ChecklistItem,
    ClarificationQuestion,
    ConfirmedItem,
    EditableBrief,
    ImpactExplanations,
    ImpactScores,
    PriorityTier,
    ProjectType,
    TBC_MARKER,
)


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def compute_priority_score(scores: ImpactScores) -> float:
    """Weighted deterministic priority formula.

    When technical complexity (X) is provided:
        0.25*S + 0.25*C + 0.20*T + 0.15*B + 0.15*X
    For legacy scores without complexity:
        0.35*S + 0.25*C + 0.20*T + 0.20*B
    """
    if scores.complexity is not None:
        return round(
            0.25 * scores.scope
            + 0.25 * scores.cost
            + 0.20 * scores.timeline
            + 0.15 * scores.blocker
            + 0.15 * scores.complexity,
            2,
        )
    return round(
        0.35 * scores.scope
        + 0.25 * scores.cost
        + 0.20 * scores.timeline
        + 0.20 * scores.blocker,
        2,
    )


def compute_priority_tier(score: float) -> PriorityTier:
    """Map numeric priority score (1–5) to a readable importance tier."""
    if score >= 4.0:
        return "critical"
    if score >= 3.2:
        return "high"
    if score >= 2.4:
        return "medium"
    return "low"


def _level_label(value: int) -> str:
    if value >= 4:
        return "High"
    if value == 3:
        return "Moderate"
    return "Low"


def build_fallback_explanations(
    scores: ImpactScores,
    why_it_matters: str = "",
) -> ImpactExplanations:
    """Build deterministic qualitative impact explanations without inventing figures."""
    complexity_val = scores.complexity if scores.complexity is not None else max(
        1, min(5, round((scores.scope + scores.blocker) / 2))
    )
    hint = f" ({why_it_matters.strip().rstrip('.')})" if why_it_matters.strip() else ""
    cost_note = (
        f"{_level_label(scores.cost)} cost risk: leaving this open can trigger rework or unbilled scope expansion{hint}."
    )
    timeline_note = (
        f"{_level_label(scores.timeline)} timeline risk: delays sign-off and can push delivery milestones back."
    )
    complexity_note = (
        f"{_level_label(complexity_val)} technical complexity risk: affects architecture, integrations, or implementation effort."
    )
    return ImpactExplanations(
        cost=cost_note,
        timeline=timeline_note,
        complexity=complexity_note,
    )


def rank_and_cap_questions(
    candidates: list[ClarificationQuestion], max_questions: int = 7
) -> list[ClarificationQuestion]:
    """Recompute scores & tiers deterministically, deduplicate, sort, and cap at max_questions."""
    deduped: list[ClarificationQuestion] = []
    seen_keys: set[str] = set()
    seen_texts: set[str] = set()

    for q in candidates:
        norm_text = " ".join(q.question_concise.lower().split())
        if q.rubric_key and q.rubric_key in seen_keys:
            continue
        if norm_text and norm_text in seen_texts:
            continue
        if q.rubric_key:
            seen_keys.add(q.rubric_key)
        if norm_text:
            seen_texts.add(norm_text)

        score = compute_priority_score(q.impact_scores)
        tier = compute_priority_tier(score)
        explanations = q.impact_explanations
        if explanations is None or not (
            explanations.cost.strip()
            and explanations.timeline.strip()
            and explanations.complexity.strip()
        ):
            fallback = build_fallback_explanations(q.impact_scores, q.why_it_matters)
            explanations = ImpactExplanations(
                cost=(explanations.cost.strip() if explanations else "") or fallback.cost,
                timeline=(explanations.timeline.strip() if explanations else "")
                or fallback.timeline,
                complexity=(explanations.complexity.strip() if explanations else "")
                or fallback.complexity,
            )

        deduped.append(
            q.model_copy(
                update={
                    "priority_score": score,
                    "priority_tier": tier,
                    "impact_explanations": explanations,
                }
            )
        )

    deduped.sort(
        key=lambda q: (
            -q.priority_score,
            -q.impact_scores.blocker,
            -q.impact_scores.scope,
            q.id,
        )
    )
    return deduped[:max_questions]


def assemble_confirmed_only_brief(
    project_type: ProjectType,
    confirmed: list[ConfirmedItem],
    existing_brief: EditableBrief | None = None,
    project_title: str | None = None,
) -> EditableBrief:
    """Compile an editable brief strictly from verified Confirmed items; gaps are TBC."""
    rubric = get_rubric(project_type)
    decisions = rubric["required_decisions"]

    by_rubric_key: dict[str, list[ConfirmedItem]] = {}
    unmapped_confirmed: list[ConfirmedItem] = []
    for item in confirmed:
        if item.rubric_key:
            by_rubric_key.setdefault(item.rubric_key, []).append(item)
        else:
            unmapped_confirmed.append(item)

    fields: list[BriefField] = []
    for dec in decisions:
        key = dec["key"]
        matched = by_rubric_key.get(key, [])
        if matched:
            value = "; ".join(m.statement for m in matched)
            fields.append(
                BriefField(
                    key=key,
                    label=dec["brief_slot"],
                    value=value,
                    is_tbc=False,
                    source_item_ids=[m.id for m in matched],
                )
            )
        else:
            fields.append(
                BriefField(
                    key=key,
                    label=dec["brief_slot"],
                    value=TBC_MARKER,
                    is_tbc=True,
                    source_item_ids=[],
                )
            )

    checklist: list[ChecklistItem] = []
    for idx, item in enumerate(confirmed, start=1):
        checklist.append(
            ChecklistItem(
                id=f"chk_c_{idx}",
                text=item.statement,
                status="confirmed",
                checked=False,
                source_item_id=item.id,
            )
        )

    for idx, dec in enumerate(decisions, start=1):
        if dec["key"] not in by_rubric_key:
            checklist.append(
                ChecklistItem(
                    id=f"chk_tbc_{idx}",
                    text=f"{dec['brief_slot']} — {TBC_MARKER}",
                    status="tbc",
                    checked=False,
                    source_item_id=None,
                )
            )

    resolved_title = project_title or (
        existing_brief.project_title if existing_brief else f"{rubric['display_name']} Brief"
    )
    notes = existing_brief.notes if existing_brief else ""

    # Include unmapped confirmed items as an extra confirmed summary field if present
    if unmapped_confirmed:
        fields.append(
            BriefField(
                key="additional_confirmed",
                label="Additional Confirmed Details",
                value="; ".join(m.statement for m in unmapped_confirmed),
                is_tbc=False,
                source_item_ids=[m.id for m in unmapped_confirmed],
            )
        )

    return EditableBrief(
        project_title=resolved_title,
        project_type=project_type,
        fields=fields,
        deliverables_checklist=checklist,
        notes=notes,
        updated_at=_utc_now(),
    )
