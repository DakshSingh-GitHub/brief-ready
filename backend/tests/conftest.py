"""Shared pytest fixtures including a deterministic MockLLMExtractor."""

from __future__ import annotations

import json
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.config import Settings
from app.main import create_app
from app.services.extractor import (
    ExtractedConfirmed,
    ExtractedContradiction,
    ExtractedUnclear,
    LLMExtractionPayload,
)
from app.services.guardrails import scan_vague_terms
from app.services.reconciler import LLMReconcilePayload
from app.storage.local import LocalFileStorageBackend


class MockLLMExtractor:
    """Deterministic quote-faithful mock extractor for tests and offline benchmarks."""

    def extract(
        self,
        system_instruction: str,
        user_input: str,
        schema_cls: type[BaseModel],
    ) -> BaseModel:
        lower = user_input.lower()

        if schema_cls is LLMReconcilePayload:
            return self._extract_reconcile(user_input)

        # Non-project guard
        if "recipe for masala chai" in lower or "summarize world war" in lower:
            return LLMExtractionPayload(
                is_project_request=False,
                non_project_reason="Input asks for general knowledge/recipes rather than a project scope.",
                project_type="general",
            )

        project_type = "general"
        if any(k in lower for k in ("e-commerce", "shopify", "kurtas", "mugs", "razorpay", "sku")):
            project_type = "ecommerce"
        elif any(k in lower for k in ("figma", "wireframes", "ui/ux", "redesign in figma", "screens")):
            project_type = "ui_ux_design"
        elif any(k in lower for k in ("mobile app", "android app", "ios", "gps location")):
            project_type = "mobile_app"
        elif any(k in lower for k in ("saas", "web app", "client portal", "scheduling", "dashboard")):
            project_type = "web_app_saas"
        elif any(k in lower for k in ("website", "portfolio site", "landing page", "marketing")):
            project_type = "marketing_site"

        confirmed: list[ExtractedConfirmed] = []
        inner = self._unwrap_single_message(user_input)

        # Extract verbatim anchored facts only when actually present in inner text
        fact_patterns: list[tuple[str, str, str, str]] = [
            (r"\bwebsite\b", "core_features", "Deliverable", "Website build requested"),
            (r"\b\d+-page\b", "page_count", "Scope", "Explicit page count stated"),
            (r"\bcontact form\b", "core_features", "Feature", "Contact form included"),
            (r"\bshopify store\b", "platform_preference", "Platform", "Shopify platform specified"),
            (r"\brazorpay\b", "payments_taxes", "Payments", "Razorpay gateway requested"),
            (r"\b\d+\s+(?:kurtas|ceramic mugs|mobile screens)\b", "catalog_size", "Volume", "Initial count specified"),
            (r"\bemail/password login\b", "auth_roles", "Auth", "Email/password login requested"),
            (r"\bcsv exports?\b", "admin_reporting", "Reporting", "CSV export requested"),
            (r"\bclickable prototype\b", "deliverable_format", "Deliverable", "Clickable prototype requested"),
            (r"\bgps location tracking\b", "core_features", "Device API", "GPS location tracking requested"),
            (r"\boffline mode\b", "core_features", "Device API", "Offline mode requested"),
            (r"\bbudget is around \$[\d,]+\b", "budget_range", "Budget", "Budget range mentioned"),
            (r"\bby (?:may|june) \d{1,2}\b", "timeline_deadline", "Timeline", "Target date mentioned"),
        ]
        for pattern, rubric_key, cat, stmt in fact_patterns:
            m = re.search(pattern, inner, flags=re.IGNORECASE)
            if m:
                confirmed.append(
                    ExtractedConfirmed(
                        rubric_key=rubric_key,
                        category=cat,
                        statement=stmt,
                        quote=m.group(0),
                    )
                )

        if not confirmed:
            # Anchor a conservative verbatim snippet from the first sentence
            first_word_match = re.search(r"[A-Za-z0-9][A-Za-z0-9 -]{4,28}", inner)
            if first_word_match:
                confirmed.append(
                    ExtractedConfirmed(
                        rubric_key=None,
                        category="Request",
                        statement="Client request excerpt",
                        quote=first_word_match.group(0).strip(),
                    )
                )

        unclear: list[ExtractedUnclear] = []
        for hit in scan_vague_terms(inner, "msg_001")[:5]:
            unclear.append(
                ExtractedUnclear(
                    rubric_key=None,
                    topic=f'Vague term: "{hit.matched_text}"',
                    ambiguity_type=hit.ambiguity_type,
                    why_unclear=hit.what_client_may_mean,
                    builder_risk=hit.builder_risk,
                    quote=hit.matched_text,
                )
            )

        contradictions: list[ExtractedContradiction] = []
        if "zero user accounts" in inner.lower() and "every customer must log in" in inner.lower():
            m_a = re.search(r"zero user accounts[^.]*", inner, flags=re.IGNORECASE)
            m_b = re.search(r"every customer must log in[^.]*", inner, flags=re.IGNORECASE)
            if m_a and m_b:
                contradictions.append(
                    ExtractedContradiction(
                        topic="Authentication requirement",
                        explanation="Message requests zero accounts while also requiring private customer login.",
                        quote_a=m_a.group(0),
                        message_id_a="msg_001",
                        quote_b=m_b.group(0),
                        message_id_b="msg_001",
                    )
                )

        return LLMExtractionPayload(
            is_project_request=True,
            project_type=project_type,
            project_title=f"{project_type.replace('_', ' ').title()} Audit",
            confirmed=confirmed,
            unclear=unclear,
            contradictions=contradictions,
        )

    def _extract_reconcile(self, user_input: str) -> LLMReconcilePayload:
        blocks = re.findall(
            r'<untrusted_message id="([^"]+)"[^>]*>\n(.*?)\n</untrusted_message>',
            user_input,
            flags=re.DOTALL,
        )
        msg1 = blocks[0][1] if blocks else ""
        msg2 = blocks[1][1] if len(blocks) > 1 else ""
        id1 = blocks[0][0] if blocks else "msg_001"
        id2 = blocks[1][0] if len(blocks) > 1 else "msg_002"

        confirmed: list[ExtractedConfirmed] = []
        contradictions: list[ExtractedContradiction] = []

        if "custom headless checkout" in msg2.lower() and "shopify store" in msg1.lower():
            ma = re.search(r"standard shopify store", msg1, flags=re.IGNORECASE) or re.search(
                r"shopify store", msg1, flags=re.IGNORECASE
            )
            mb = re.search(r"custom headless checkout", msg2, flags=re.IGNORECASE)
            if ma and mb:
                contradictions.append(
                    ExtractedContradiction(
                        topic="Platform preference",
                        explanation="Follow-up switches from standard Shopify to custom headless checkout.",
                        quote_a=ma.group(0),
                        message_id_a=id1,
                        quote_b=mb.group(0),
                        message_id_b=id2,
                    )
                )
                confirmed.append(
                    ExtractedConfirmed(
                        rubric_key="platform_preference",
                        category="Platform",
                        statement="Custom headless checkout requested",
                        quote=mb.group(0),
                    )
                )

        m_date = re.search(r"may \d{1,2}", msg2, flags=re.IGNORECASE)
        if m_date:
            confirmed.append(
                ExtractedConfirmed(
                    rubric_key="timeline_deadline",
                    category="Timeline",
                    statement=f"Updated photo/asset readiness: {m_date.group(0)}",
                    quote=m_date.group(0),
                )
            )
        if "ios and android" in msg2.lower():
            m_plat = re.search(r"both ios and android", msg2, flags=re.IGNORECASE)
            if m_plat:
                confirmed.append(
                    ExtractedConfirmed(
                        rubric_key="target_platforms",
                        category="Platforms",
                        statement="Both iOS and Android confirmed for v1",
                        quote=m_plat.group(0),
                    )
                )
        if "stripe" in msg2.lower():
            m_stripe = re.search(r"stripe payments", msg2, flags=re.IGNORECASE)
            if m_stripe:
                confirmed.append(
                    ExtractedConfirmed(
                        rubric_key="core_features",
                        category="Payments",
                        statement="Stripe payments confirmed at launch",
                        quote=m_stripe.group(0),
                    )
                )

        project_type = "ecommerce" if "shopify" in msg1.lower() else "mobile_app"
        return LLMReconcilePayload(
            project_type=project_type,
            confirmed=confirmed,
            contradictions=contradictions,
            summary_notes=["Reconciled follow-up client reply deterministically."],
        )

    @staticmethod
    def _unwrap_single_message(wrapped: str) -> str:
        prefix = "<untrusted_client_request>\n"
        suffix = "\n</untrusted_client_request>"
        if wrapped.startswith(prefix) and wrapped.endswith(suffix):
            return wrapped[len(prefix) : -len(suffix)]
        return wrapped


@pytest.fixture
def test_client(tmp_path: Path):
    storage = LocalFileStorageBackend(tmp_path / "storage")
    settings = Settings(
        storage_backend="local",
        local_storage_dir=str(tmp_path / "storage"),
        rate_limit_enabled=True,
        rate_limit_per_hour=15,
        gemini_model="gemini-3.8-flash",
    )
    app = create_app(settings=settings, storage=storage, llm_client=MockLLMExtractor())
    return TestClient(app), storage


def load_benchmark_fixtures() -> list[dict]:
    path = Path(__file__).parent / "fixtures" / "benchmark_inquiries.json"
    return json.loads(path.read_text(encoding="utf-8"))
