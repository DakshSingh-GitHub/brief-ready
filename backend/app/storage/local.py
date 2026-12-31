"""Local filesystem implementation of StorageBackend for zero-config dev/testing."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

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


class LocalFileStorageBackend:
    """Persists session JSON objects under a local directory tree."""

    def __init__(self, root_dir: str | Path = ".local_storage") -> None:
        self.root = Path(root_dir).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def _resolve_key(self, key: str) -> Path:
        target = (self.root / key).resolve()
        if not str(target).startswith(str(self.root)):
            raise ValueError(f"Resolved storage path escapes root: {key!r}")
        return target

    def _write_json(self, key: str, payload: dict) -> None:
        path = self._resolve_key(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")

    def _read_json(self, key: str) -> dict | None:
        path = self._resolve_key(key)
        if not path.exists():
            return None
        return json.loads(path.read_text(encoding="utf-8"))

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

        msg_dir = self._resolve_key(f"{session_prefix(sid)}/messages")
        messages: list[MessageRecord] = []
        if msg_dir.exists():
            for path in sorted(msg_dir.glob("*.json")):
                messages.append(MessageRecord.model_validate_json(path.read_text(encoding="utf-8")))
        messages.sort(key=lambda m: m.index)

        ver_dir = self._resolve_key(f"{session_prefix(sid)}/versions")
        versions: list[AnalysisVersion] = []
        if ver_dir.exists():
            for path in sorted(ver_dir.glob("v*.json")):
                versions.append(AnalysisVersion.model_validate_json(path.read_text(encoding="utf-8")))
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
        sdir = self._resolve_key(session_prefix(sid))
        if not sdir.exists():
            return []
        return sorted(
            str(p.relative_to(self.root)).replace("\\", "/")
            for p in sdir.rglob("*")
            if p.is_file()
        )

    def delete_session(self, session_id: str) -> int:
        sid = validate_session_id(session_id)
        sdir = self._resolve_key(session_prefix(sid))
        if not sdir.exists():
            return 0
        count = sum(1 for p in sdir.rglob("*") if p.is_file())
        shutil.rmtree(sdir)
        return count
