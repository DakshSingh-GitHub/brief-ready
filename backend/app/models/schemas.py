"""Pydantic v2 domain, LLM, storage, and REST API schemas for BriefReady."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

ProjectType = Literal[
    "marketing_site",
    "web_app_saas",
    "ecommerce",
    "ui_ux_design",
    "mobile_app",
    "general",
]
MatchTier = Literal["exact", "normalized", "fuzzy"]
DiffStatus = Literal["resolved", "contradicted", "still_open", "added", "unchanged"]
QuestionTone = Literal["friendly", "concise", "formal"]
MessageRole = Literal["initial_request", "client_reply"]
PIIType = Literal["email", "phone", "api_key"]
QuarantineItemType = Literal["confirmed", "unclear", "contradiction"]

TBC_MARKER = "To be confirmed"


class VerifiedSpan(BaseModel):
    """Exact character span verified against raw message text in Python."""

    message_id: str
    start: int = Field(ge=0)
    end: int = Field(ge=0)
    verified_quote: str
    match_tier: MatchTier


class MessageRecord(BaseModel):
    """Immutable pasted message preserved under a session."""

    message_id: str
    index: int = Field(ge=1)
    role: MessageRole
    raw_text: str
    redacted: bool = False
    created_at: str


class PIIFinding(BaseModel):
    """Detected PII span inside pasted client text."""

    pii_type: PIIType
    start: int = Field(ge=0)
    end: int = Field(ge=0)
    placeholder: str
    preview: str


class VagueTermHit(BaseModel):
    """Lexicon-detected vague wording anchored to exact character offsets."""

    term: str
    matched_text: str
    start: int = Field(ge=0)
    end: int = Field(ge=0)
    message_id: str
    ambiguity_type: str
    what_client_may_mean: str
    builder_risk: str
    decision_to_clarify: str


class ConfirmedItem(BaseModel):
    """Explicit client statement backed by a verified verbatim span."""

    id: str
    rubric_key: str | None = None
    category: str
    statement: str
    span: VerifiedSpan
    diff_status: DiffStatus | None = None


class UnclearItem(BaseModel):
    """Ambiguous statement backed by a verified verbatim span."""

    id: str
    rubric_key: str | None = None
    topic: str
    ambiguity_type: str
    why_unclear: str
    builder_risk: str
    span: VerifiedSpan
    diff_status: DiffStatus | None = None


class MissingItem(BaseModel):
    """Unstated high-impact decision required by the project archetype rubric."""

    id: str
    rubric_key: str
    topic: str
    why_missing_matters: str
    diff_status: DiffStatus | None = None


class ContradictionItem(BaseModel):
    """Cross- or intra-message conflict with two independently verified spans."""

    id: str
    topic: str
    explanation: str
    span_a: VerifiedSpan
    span_b: VerifiedSpan


class QuarantinedItem(BaseModel):
    """Extracted item rejected by deterministic quote verification."""

    item_type: QuarantineItemType
    statement_or_topic: str
    attempted_quote: str
    reason: str


PriorityTier = Literal["critical", "high", "medium", "low"]


class ImpactScores(BaseModel):
    """Bounded 1–5 ratings used by deterministic priority scoring."""

    scope: int = Field(ge=1, le=5)
    cost: int = Field(ge=1, le=5)
    timeline: int = Field(ge=1, le=5)
    blocker: int = Field(ge=1, le=5)
    complexity: int | None = Field(default=None, ge=1, le=5)


class ImpactExplanations(BaseModel):
    """Qualitative risk explanations for leaving a requirement unresolved."""

    cost: str = ""
    timeline: str = ""
    complexity: str = ""


class ClarificationQuestion(BaseModel):
    """Impact-prioritized client question with three tone variants."""

    id: str
    rubric_key: str | None = None
    question_friendly: str
    question_concise: str
    question_formal: str
    why_it_matters: str
    impact_scores: ImpactScores
    priority_score: float = Field(ge=1.0, le=5.0)
    priority_tier: PriorityTier | None = None
    impact_explanations: ImpactExplanations | None = None
    selected: bool = True


class BriefField(BaseModel):
    """Structured brief slot strictly populated from Confirmed items or TBC."""

    key: str
    label: str
    value: str
    is_tbc: bool
    source_item_ids: list[str] = Field(default_factory=list)


class ChecklistItem(BaseModel):
    """Deliverables checklist entry derived strictly from Confirmed items or TBC."""

    id: str
    text: str
    status: Literal["confirmed", "tbc"]
    checked: bool = False
    source_item_id: str | None = None


class EditableBrief(BaseModel):
    """User-editable Confirmed-Only project brief and deliverables checklist."""

    project_title: str
    project_type: ProjectType
    fields: list[BriefField]
    deliverables_checklist: list[ChecklistItem]
    notes: str = ""
    updated_at: str


class VersionDiffSummary(BaseModel):
    """Immutable diff summary comparing consecutive analysis versions."""

    from_version: int = Field(ge=1)
    to_version: int = Field(ge=2)
    resolved_count: int = Field(ge=0)
    contradicted_count: int = Field(ge=0)
    still_open_count: int = Field(ge=0)
    added_count: int = Field(ge=0)
    summary_notes: list[str] = Field(default_factory=list)


class AnalysisVersion(BaseModel):
    """Immutable snapshot of a single epistemic analysis revision."""

    version: int = Field(ge=1)
    created_at: str
    is_project_request: bool = True
    non_project_reason: str | None = None
    project_type: ProjectType
    project_type_label: str
    project_type_overridden: bool = False
    confirmed: list[ConfirmedItem] = Field(default_factory=list)
    unclear: list[UnclearItem] = Field(default_factory=list)
    missing: list[MissingItem] = Field(default_factory=list)
    contradictions: list[ContradictionItem] = Field(default_factory=list)
    quarantined: list[QuarantinedItem] = Field(default_factory=list)
    vague_terms: list[VagueTermHit] = Field(default_factory=list)
    questions: list[ClarificationQuestion] = Field(default_factory=list)
    diff: VersionDiffSummary | None = None


class AIDisclosure(BaseModel):
    """Responsible-design notices returned with every analysis response."""

    draft_notice: str
    provider_notice: str
    retention_notice: str


class SessionMetadata(BaseModel):
    """Session header metadata persisted at sessions/{id}/metadata.json."""

    session_id: str
    created_at: str
    updated_at: str
    latest_version: int = Field(ge=1)
    message_count: int = Field(ge=1)
    project_type: ProjectType
    ephemeral: bool = False
    pii_redacted: bool = False


class SessionResponse(BaseModel):
    """Full session payload returned by analyze, get, reconcile, and reclassify."""

    session_id: str
    ephemeral: bool = False
    metadata: SessionMetadata
    messages: list[MessageRecord]
    versions: list[AnalysisVersion]
    brief: EditableBrief
    pii_findings: list[PIIFinding] = Field(default_factory=list)
    ai_disclosure: AIDisclosure


class AnalyzeRequest(BaseModel):
    """Initial client inquiry submission."""

    raw_text: str
    project_type_override: ProjectType | None = None
    mask_pii: bool = False
    ephemeral: bool = False


class PatchBriefRequest(BaseModel):
    """Update payload for the editable Confirmed-Only brief."""

    project_title: str | None = None
    fields: list[BriefField] | None = None
    deliverables_checklist: list[ChecklistItem] | None = None
    notes: str | None = None


class ReconcileRequest(BaseModel):
    """Follow-up client reply payload for multi-turn reconciliation."""

    reply_text: str
    mask_pii: bool = False


class ReclassifyRequest(BaseModel):
    """Manual project-type rubric override payload."""

    project_type: ProjectType


class DeleteSessionResponse(BaseModel):
    """Confirmation returned after permanent session deletion."""

    session_id: str
    deleted: bool
    deleted_objects: int = Field(ge=0)
