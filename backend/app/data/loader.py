"""Loaders for curated project-type rubrics and the vague-term lexicon."""

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent


@lru_cache(maxsize=1)
def load_rubrics() -> dict[str, dict[str, Any]]:
    """Load the 6 curated project-type decision rubrics."""
    rubrics_path = DATA_DIR / "rubrics.json"
    return json.loads(rubrics_path.read_text(encoding="utf-8"))


def get_rubric(project_type: str) -> dict[str, Any]:
    """Return rubric for a project archetype, falling back to 'general'."""
    rubrics = load_rubrics()
    return rubrics.get(project_type, rubrics["general"])


@lru_cache(maxsize=1)
def load_vague_lexicon() -> list[dict[str, str]]:
    """Load the curated vague-term lexicon."""
    lexicon_path = DATA_DIR / "vague_lexicon.json"
    return json.loads(lexicon_path.read_text(encoding="utf-8"))
