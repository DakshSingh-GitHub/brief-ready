"""Storage backend protocol and session path validation helpers."""

from __future__ import annotations

import re
from typing import Protocol

from app.config import Settings
from app.models.schemas import (
    AnalysisVersion,
    EditableBrief,
    MessageRecord,
    SessionMetadata,
    SessionResponse,
)

SESSION_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{8,64}$")
MESSAGE_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{3,64}$")


def validate_session_id(session_id: str) -> str:
    """Validate session_id to prevent path traversal or invalid object keys."""
    if not isinstance(session_id, str) or not SESSION_ID_RE.fullmatch(session_id):
        raise ValueError(f"Invalid session_id: {session_id!r}")
    return session_id


def session_prefix(session_id: str) -> str:
    return f"sessions/{validate_session_id(session_id)}"


def metadata_key(session_id: str) -> str:
    return f"{session_prefix(session_id)}/metadata.json"


def message_key(session_id: str, message_id: str) -> str:
    if not MESSAGE_ID_RE.fullmatch(message_id):
        raise ValueError(f"Invalid message_id: {message_id!r}")
    return f"{session_prefix(session_id)}/messages/{message_id}.json"


def version_key(session_id: str, version: int) -> str:
    if version < 1:
        raise ValueError("Version must be >= 1")
    return f"{session_prefix(session_id)}/versions/v{version}.json"


def brief_key(session_id: str) -> str:
    return f"{session_prefix(session_id)}/brief.json"


class StorageBackend(Protocol):
    """Abstract object storage contract for BriefReady session artifacts."""

    def save_session(
        self,
        metadata: SessionMetadata,
        messages: list[MessageRecord],
        versions: list[AnalysisVersion],
        brief: EditableBrief,
    ) -> None: ...

    def load_session_parts(
        self, session_id: str
    ) -> tuple[SessionMetadata, list[MessageRecord], list[AnalysisVersion], EditableBrief] | None: ...

    def save_message(self, session_id: str, message: MessageRecord) -> None: ...

    def save_version(self, session_id: str, version: AnalysisVersion) -> None: ...

    def save_brief(self, session_id: str, brief: EditableBrief) -> None: ...

    def save_metadata(self, metadata: SessionMetadata) -> None: ...

    def delete_session(self, session_id: str) -> int: ...

    def list_session_objects(self, session_id: str) -> list[str]: ...


def get_storage_backend(settings: Settings) -> StorageBackend:
    """Instantiate the configured storage backend."""
    if settings.storage_backend == "firebase":
        from app.storage.firebase import FirebaseStorageBackend

        return FirebaseStorageBackend(
            bucket_name=settings.firebase_storage_bucket,
            credentials_path=settings.firebase_credentials_path or None,
        )
    from app.storage.local import LocalFileStorageBackend

    return LocalFileStorageBackend(root_dir=settings.local_storage_dir)


def _unused_import_guard(_: SessionResponse | None = None) -> None:
    return None
