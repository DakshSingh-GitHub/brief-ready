"""Tests for Pydantic schemas and local session storage backend."""

from pathlib import Path

import pytest

from app.models.schemas import (
    AnalysisVersion,
    BriefField,
    ChecklistItem,
    EditableBrief,
    MessageRecord,
    SessionMetadata,
    TBC_MARKER,
)
from app.storage.base import validate_session_id
from app.storage.local import LocalFileStorageBackend


def _sample_session_parts(session_id: str = "sess_12345678"):
    ts = "2026-12-30T18:00:00Z"
    meta = SessionMetadata(
        session_id=session_id,
        created_at=ts,
        updated_at=ts,
        latest_version=1,
        message_count=1,
        project_type="marketing_site",
    )
    msg = MessageRecord(
        message_id="msg_00001",
        index=1,
        role="initial_request",
        raw_text="Build a modern website quickly.",
        created_at=ts,
    )
    ver = AnalysisVersion(
        version=1,
        created_at=ts,
        project_type="marketing_site",
        project_type_label="Marketing Site",
    )
    brief = EditableBrief(
        project_title="Website Build",
        project_type="marketing_site",
        fields=[BriefField(key="page_count", label="Page Count", value=TBC_MARKER, is_tbc=True)],
        deliverables_checklist=[ChecklistItem(id="chk_1", text="Website", status="confirmed")],
        updated_at=ts,
    )
    return meta, [msg], [ver], brief


def test_save_and_load_full_session_layout(tmp_path: Path) -> None:
    store = LocalFileStorageBackend(tmp_path)
    meta, msgs, vers, brief = _sample_session_parts()

    store.save_session(meta, msgs, vers, brief)
    objects = store.list_session_objects(meta.session_id)
    assert objects == [
        "sessions/sess_12345678/brief.json",
        "sessions/sess_12345678/messages/msg_00001.json",
        "sessions/sess_12345678/metadata.json",
        "sessions/sess_12345678/versions/v1.json",
    ]

    loaded = store.load_session_parts(meta.session_id)
    assert loaded is not None
    loaded_meta, loaded_msgs, loaded_vers, loaded_brief = loaded
    assert loaded_meta.session_id == meta.session_id
    assert loaded_msgs[0].raw_text == "Build a modern website quickly."
    assert loaded_vers[0].version == 1
    assert loaded_brief.fields[0].value == TBC_MARKER


def test_delete_session_removes_entire_prefix(tmp_path: Path) -> None:
    store = LocalFileStorageBackend(tmp_path)
    meta, msgs, vers, brief = _sample_session_parts()
    store.save_session(meta, msgs, vers, brief)

    deleted_count = store.delete_session(meta.session_id)
    assert deleted_count == 4
    assert store.list_session_objects(meta.session_id) == []
    assert store.load_session_parts(meta.session_id) is None
    assert store.delete_session(meta.session_id) == 0


def test_rejects_path_traversal_session_ids(tmp_path: Path) -> None:
    store = LocalFileStorageBackend(tmp_path)
    for bad_id in ["../escape", "short", "has spaces here", "a/b/c/d/e/f", "..\\win"]:
        with pytest.raises(ValueError):
            validate_session_id(bad_id)
        with pytest.raises(ValueError):
            store.load_session_parts(bad_id)
