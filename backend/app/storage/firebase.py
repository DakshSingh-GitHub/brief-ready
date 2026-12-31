"""Firebase Storage (GCS) implementation of StorageBackend."""

from __future__ import annotations

import json
from typing import Any

from app.models.schemas import (
    AnalysisVersion,
    EditableBrief,
    MessageRecord,
    SessionMetadata,
)
from app.storage.base import (
    brief_key,
    message_key,
    metadata_key,
    session_prefix,
    validate_session_id,
    version_key,
)


class FirebaseStorageBackend:
    """Persists session artifacts as JSON objects in Firebase Storage."""

    def __init__(self, bucket_name: str, credentials_path: str | None = None) -> None:
        if not bucket_name:
            raise ValueError("FIREBASE_STORAGE_BUCKET is required when STORAGE_BACKEND=firebase")
        import firebase_admin
        from firebase_admin import credentials, storage

        if not firebase_admin._apps:
            if credentials_path:
                cred = credentials.Certificate(credentials_path)
                firebase_admin.initialize_app(cred, {"storageBucket": bucket_name})
            else:
                firebase_admin.initialize_app(options={"storageBucket": bucket_name})
        self._bucket: Any = storage.bucket(bucket_name)

    def _write_json(self, key: str, payload: dict) -> None:
        blob = self._bucket.blob(key)
        blob.upload_from_string(
            json.dumps(payload, indent=2, ensure_ascii=False),
            content_type="application/json",
        )

    def _read_json(self, key: str) -> dict | None:
        blob = self._bucket.blob(key)
        if not blob.exists():
            return None
        return json.loads(blob.download_as_text(encoding="utf-8"))

    def save_metadata(self, metadata: SessionMetadata) -> None:
        self._write_json(metadata_key(metadata.session_id), metadata.model_dump())

    def save_message(self, session_id: str, message: MessageRecord) -> None:
        self._write_json(message_key(session_id, message.message_id), message.model_dump())

    def save_version(self, session_id: str, version: AnalysisVersion) -> None:
        self._write_json(version_key(session_id, version.version), version.model_dump())

    def save_brief(self, session_id: str, brief: EditableBrief) -> None:
        self._write_json(brief_key(session_id), brief.model_dump())

    def save_session(
        self,
        metadata: SessionMetadata,
        messages: list[MessageRecord],
        versions: list[AnalysisVersion],
        brief: EditableBrief,
    ) -> None:
        sid = validate_session_id(metadata.session_id)
        self.save_metadata(metadata)
        for msg in messages:
            self.save_message(sid, msg)
        for ver in versions:
            self.save_version(sid, ver)
        self.save_brief(sid, brief)

    def load_session_parts(
        self, session_id: str
    ) -> tuple[SessionMetadata, list[MessageRecord], list[AnalysisVersion], EditableBrief] | None:
        sid = validate_session_id(session_id)
        meta_raw = self._read_json(metadata_key(sid))
        brief_raw = self._read_json(brief_key(sid))
        if meta_raw is None or brief_raw is None:
            return None

        msg_blobs = list(self._bucket.list_blobs(prefix=f"{session_prefix(sid)}/messages/"))
        messages = [
            MessageRecord.model_validate_json(b.download_as_text(encoding="utf-8"))
            for b in msg_blobs
            if b.name.endswith(".json")
        ]
        messages.sort(key=lambda m: m.index)

        ver_blobs = list(self._bucket.list_blobs(prefix=f"{session_prefix(sid)}/versions/"))
        versions = [
            AnalysisVersion.model_validate_json(b.download_as_text(encoding="utf-8"))
            for b in ver_blobs
            if b.name.endswith(".json")
        ]
        versions.sort(key=lambda v: v.version)

        if not messages or not versions:
            return None

        return (
            SessionMetadata.model_validate(meta_raw),
            messages,
            versions,
            EditableBrief.model_validate(brief_raw),
        )

    def list_session_objects(self, session_id: str) -> list[str]:
        sid = validate_session_id(session_id)
        blobs = self._bucket.list_blobs(prefix=f"{session_prefix(sid)}/")
        return sorted(b.name for b in blobs)

    def delete_session(self, session_id: str) -> int:
        sid = validate_session_id(session_id)
        blobs = list(self._bucket.list_blobs(prefix=f"{session_prefix(sid)}/"))
        for blob in blobs:
            blob.delete()
        return len(blobs)
