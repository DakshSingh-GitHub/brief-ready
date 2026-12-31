"""Complete 7-endpoint REST API router for BriefReady."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request, status

from app.config import Settings
from app.data.loader import get_rubric
from app.models.schemas import (
    AIDisclosure,
    AnalysisVersion,
    AnalyzeRequest,
    DeleteSessionResponse,
    EditableBrief,
    MessageRecord,
    PatchBriefRequest,
    ReclassifyRequest,
    ReconcileRequest,
    SessionMetadata,
    SessionResponse,
)
from app.services.assembler import (
    assemble_confirmed_only_brief,
    rank_and_cap_questions,
)
from app.services.extractor import BriefExtractionService, _backfill_missing_and_questions
from app.services.guardrails import redact_pii, scan_pii, validate_input_text
from app.services.reconciler import ReplyReconciliationService
from app.storage.base import validate_session_id

router = APIRouter(prefix="/api/v1")


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _build_disclosure(settings: Settings, ephemeral: bool) -> AIDisclosure:
    retention = (
        "Ephemeral mode active: zero objects were written to cloud storage or local history."
        if ephemeral
        else "Saved sessions are kept in session storage with a 7-day automatic expiration policy and can be permanently deleted at any time."
    )
    return AIDisclosure(
        draft_notice="AI-assisted draft — review verified quotes and edit before sending manually.",
        provider_notice=f"{settings.gemini_tier_label} ({settings.gemini_model}) — inputs excluded from model training.",
        retention_notice=retention,
    )


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _ensure_session_id(session_id: str) -> str:
    try:
        return validate_session_id(session_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@router.get("/health")
async def health_check(request: Request) -> dict[str, str]:
    """Readiness probe reporting active model and storage backend."""
    settings: Settings = request.app.state.settings
    return {
        "status": "ok",
        "model": settings.gemini_model,
        "storage_backend": settings.storage_backend,
        "version": "1.0.0",
    }


@router.post("/analyze", response_model=SessionResponse)
async def analyze_inquiry(payload: AnalyzeRequest, request: Request) -> SessionResponse:
    """Audit an initial pasted client inquiry; persist only if ephemeral=False."""
    settings: Settings = request.app.state.settings
    if settings.rate_limit_enabled:
        allowed, retry_after = request.app.state.rate_limiter.check(_client_ip(request))
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded ({settings.rate_limit_per_hour} analyses/hour). Retry in {retry_after}s.",
                headers={"Retry-After": str(retry_after)},
            )

    try:
        validated_text = validate_input_text(payload.raw_text, max_chars=settings.max_input_chars)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc

    if payload.mask_pii:
        processed_text, pii_findings = redact_pii(validated_text)
        pii_redacted = bool(pii_findings)
    else:
        processed_text = validated_text
        pii_findings = scan_pii(validated_text)
        pii_redacted = False

    session_id = f"sess_{uuid.uuid4().hex[:16]}"
    now = _utc_now()
    message = MessageRecord(
        message_id="msg_001",
        index=1,
        role="initial_request",
        raw_text=processed_text,
        redacted=pii_redacted,
        created_at=now,
    )

    try:
        llm_client = request.app.state.get_llm_client()
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    extractor = BriefExtractionService(llm_client)
    version_v1, project_title = extractor.analyze_initial(
        message=message,
        project_type_override=payload.project_type_override,
    )

    brief = assemble_confirmed_only_brief(
        project_type=version_v1.project_type,
        confirmed=version_v1.confirmed,
        project_title=project_title,
    )
    metadata = SessionMetadata(
        session_id=session_id,
        created_at=now,
        updated_at=now,
        latest_version=1,
        message_count=1,
        project_type=version_v1.project_type,
        ephemeral=payload.ephemeral,
        pii_redacted=pii_redacted,
    )

    if not payload.ephemeral:
        request.app.state.storage.save_session(
            metadata=metadata,
            messages=[message],
            versions=[version_v1],
            brief=brief,
        )

    return SessionResponse(
        session_id=session_id,
        ephemeral=payload.ephemeral,
        metadata=metadata,
        messages=[message],
        versions=[version_v1],
        brief=brief,
        pii_findings=pii_findings,
        ai_disclosure=_build_disclosure(settings, payload.ephemeral),
    )


@router.get("/sessions/{session_id}", response_model=SessionResponse)
async def get_session(session_id: str, request: Request) -> SessionResponse:
    """Load a persisted session with all immutable messages and versions."""
    sid = _ensure_session_id(session_id)
    settings: Settings = request.app.state.settings
    loaded = request.app.state.storage.load_session_parts(sid)
    if loaded is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    metadata, messages, versions, brief = loaded
    return SessionResponse(
        session_id=sid,
        ephemeral=False,
        metadata=metadata,
        messages=messages,
        versions=versions,
        brief=brief,
        pii_findings=[],
        ai_disclosure=_build_disclosure(settings, False),
    )


@router.patch("/sessions/{session_id}/brief", response_model=EditableBrief)
async def patch_brief(
    session_id: str, payload: PatchBriefRequest, request: Request
) -> EditableBrief:
    """Persist user edits to the Confirmed-Only brief and deliverables checklist."""
    sid = _ensure_session_id(session_id)
    storage = request.app.state.storage
    loaded = storage.load_session_parts(sid)
    if loaded is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    metadata, _messages, _versions, brief = loaded

    now = _utc_now()
    updated_brief = brief.model_copy(
        update={
            "project_title": payload.project_title
            if payload.project_title is not None
            else brief.project_title,
            "fields": payload.fields if payload.fields is not None else brief.fields,
            "deliverables_checklist": payload.deliverables_checklist
            if payload.deliverables_checklist is not None
            else brief.deliverables_checklist,
            "notes": payload.notes if payload.notes is not None else brief.notes,
            "updated_at": now,
        }
    )
    updated_meta = metadata.model_copy(update={"updated_at": now})
    storage.save_brief(sid, updated_brief)
    storage.save_metadata(updated_meta)
    return updated_brief


@router.post("/sessions/{session_id}/reconcile", response_model=SessionResponse)
async def reconcile_reply(
    session_id: str, payload: ReconcileRequest, request: Request
) -> SessionResponse:
    """Append a follow-up client reply and create an immutable next version."""
    sid = _ensure_session_id(session_id)
    settings: Settings = request.app.state.settings
    storage = request.app.state.storage
    loaded = storage.load_session_parts(sid)
    if loaded is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    metadata, messages, versions, brief = loaded

    try:
        validated_reply = validate_input_text(
            payload.reply_text, max_chars=settings.max_input_chars
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc

    if payload.mask_pii:
        processed_text, pii_findings = redact_pii(validated_reply)
        pii_redacted = bool(pii_findings)
    else:
        processed_text = validated_reply
        pii_findings = scan_pii(validated_reply)
        pii_redacted = False

    next_index = len(messages) + 1
    now = _utc_now()
    new_msg = MessageRecord(
        message_id=f"msg_{next_index:03d}",
        index=next_index,
        role="client_reply",
        raw_text=processed_text,
        redacted=pii_redacted,
        created_at=now,
    )
    all_messages = [*messages, new_msg]

    try:
        llm_client = request.app.state.get_llm_client()
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    reconciler = ReplyReconciliationService(llm_client)
    new_version = reconciler.reconcile(all_messages, versions[-1])
    updated_brief = assemble_confirmed_only_brief(
        project_type=new_version.project_type,
        confirmed=new_version.confirmed,
        existing_brief=brief,
    )
    updated_meta = metadata.model_copy(
        update={
            "updated_at": now,
            "latest_version": new_version.version,
            "message_count": len(all_messages),
            "project_type": new_version.project_type,
            "pii_redacted": metadata.pii_redacted or pii_redacted,
        }
    )

    storage.save_message(sid, new_msg)
    storage.save_version(sid, new_version)
    storage.save_brief(sid, updated_brief)
    storage.save_metadata(updated_meta)

    return SessionResponse(
        session_id=sid,
        ephemeral=False,
        metadata=updated_meta,
        messages=all_messages,
        versions=[*versions, new_version],
        brief=updated_brief,
        pii_findings=pii_findings,
        ai_disclosure=_build_disclosure(settings, False),
    )


@router.post("/sessions/{session_id}/reclassify", response_model=SessionResponse)
async def reclassify_session(
    session_id: str, payload: ReclassifyRequest, request: Request
) -> SessionResponse:
    """Apply a manual project-type rubric override as an immutable new version."""
    sid = _ensure_session_id(session_id)
    settings: Settings = request.app.state.settings
    storage = request.app.state.storage
    loaded = storage.load_session_parts(sid)
    if loaded is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    metadata, messages, versions, brief = loaded

    prev = versions[-1]
    rubric = get_rubric(payload.project_type)
    missing, questions = _backfill_missing_and_questions(
        payload.project_type, prev.confirmed, [], []
    )
    # Preserve any still-relevant confirmed items, apply new rubric gaps & questions
    now = _utc_now()
    new_version = AnalysisVersion(
        version=prev.version + 1,
        created_at=now,
        is_project_request=prev.is_project_request,
        non_project_reason=prev.non_project_reason,
        project_type=payload.project_type,
        project_type_label=rubric["display_name"],
        project_type_overridden=True,
        confirmed=prev.confirmed,
        unclear=prev.unclear,
        missing=missing,
        contradictions=prev.contradictions,
        quarantined=prev.quarantined,
        vague_terms=prev.vague_terms,
        questions=rank_and_cap_questions(questions, max_questions=7),
        diff=None,
    )
    updated_brief = assemble_confirmed_only_brief(
        project_type=payload.project_type,
        confirmed=prev.confirmed,
        existing_brief=brief,
    )
    updated_meta = metadata.model_copy(
        update={
            "updated_at": now,
            "latest_version": new_version.version,
            "project_type": payload.project_type,
        }
    )

    storage.save_version(sid, new_version)
    storage.save_brief(sid, updated_brief)
    storage.save_metadata(updated_meta)

    return SessionResponse(
        session_id=sid,
        ephemeral=False,
        metadata=updated_meta,
        messages=messages,
        versions=[*versions, new_version],
        brief=updated_brief,
        pii_findings=[],
        ai_disclosure=_build_disclosure(settings, False),
    )


@router.delete("/sessions/{session_id}", response_model=DeleteSessionResponse)
async def delete_session(session_id: str, request: Request) -> DeleteSessionResponse:
    """Permanently delete all session objects under sessions/{id}/."""
    sid = _ensure_session_id(session_id)
    storage = request.app.state.storage
    existing = storage.list_session_objects(sid)
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    deleted_count = storage.delete_session(sid)
    return DeleteSessionResponse(
        session_id=sid,
        deleted=True,
        deleted_objects=deleted_count,
    )
