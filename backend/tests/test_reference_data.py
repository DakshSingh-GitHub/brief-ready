"""Validation tests for curated rubrics, vague-term lexicon, and benchmark fixtures."""

import json
import re
from pathlib import Path

from app.data.loader import get_rubric, load_rubrics, load_vague_lexicon

FIXTURES_PATH = Path(__file__).parent / "fixtures" / "benchmark_inquiries.json"
EXPECTED_ARCHETYPES = {
    "marketing_site",
    "web_app_saas",
    "ecommerce",
    "ui_ux_design",
    "mobile_app",
    "general",
}


def test_rubrics_schema_and_archetype_coverage() -> None:
    rubrics = load_rubrics()
    assert set(rubrics.keys()) == EXPECTED_ARCHETYPES

    for key, rubric in rubrics.items():
        assert rubric["display_name"]
        assert rubric["description"]
        decisions = rubric["required_decisions"]
        assert 6 <= len(decisions) <= 8, f"{key} should have 6..8 decisions"
        for d in decisions:
            assert d["key"] and d["label"] and d["brief_slot"]
            assert d["description"] and d["why_it_matters"]
            assert set(d["default_questions"].keys()) == {"friendly", "concise", "formal"}
            scores = d["default_scores"]
            assert set(scores.keys()) == {"scope", "cost", "timeline", "blocker"}
            for v in scores.values():
                assert isinstance(v, int) and 1 <= v <= 5

    assert get_rubric("nonexistent_type") == rubrics["general"]


def test_vague_lexicon_size_regex_validity_and_canonical_terms() -> None:
    lexicon = load_vague_lexicon()
    assert 42 <= len(lexicon) <= 60

    for entry in lexicon:
        assert entry["term"]
        assert entry["ambiguity_type"]
        assert entry["what_client_may_mean"]
        assert entry["builder_risk"]
        assert entry["decision_to_clarify"]
        compiled = re.compile(entry["pattern"], re.IGNORECASE)
        assert compiled is not None

    canonical_samples = ["modern", "simple", "professional", "ASAP", "quickly", "user-friendly", "sleek"]
    for sample in canonical_samples:
        matched = any(re.search(e["pattern"], sample, re.IGNORECASE) for e in lexicon)
        assert matched, f"Expected canonical term '{sample}' to match lexicon"


def test_benchmark_fixtures_completeness() -> None:
    fixtures = json.loads(FIXTURES_PATH.read_text(encoding="utf-8"))
    assert len(fixtures) == 15

    all_tags: set[str] = set()
    archetypes: set[str] = set()
    by_id = {}
    for fx in fixtures:
        by_id[fx["id"]] = fx
        all_tags.update(fx["tags"])
        archetypes.add(fx["expected_project_type"])

    required_tags = {
        "short",
        "rambling",
        "contradictory",
        "hinglish",
        "prompt_injection",
        "non_project",
        "pii",
        "multi_turn",
    }
    assert required_tags.issubset(all_tags)
    assert EXPECTED_ARCHETYPES.issubset(archetypes)
    assert by_id["short_modern_website"]["raw_text"] == "Build a modern website quickly."
