"""Runs the 15-case BriefReady benchmark suite in mock or live Gemini mode."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.config import get_settings
from app.models.schemas import MessageRecord
from app.services.extractor import BriefExtractionService, GeminiInteractionsClient
from app.services.reconciler import ReplyReconciliationService
from tests.conftest import MockLLMExtractor

FIXTURES_PATH = ROOT / "tests" / "fixtures" / "benchmark_inquiries.json"


def run_benchmark(mode: str) -> int:
    fixtures = json.loads(FIXTURES_PATH.read_text(encoding="utf-8"))
    if mode == "live":
        settings = get_settings()
        if not settings.gemini_api_key:
            print("ERROR: GEMINI_API_KEY is required for --mode live", file=sys.stderr)
            return 2
        llm = GeminiInteractionsClient(
            api_key=settings.gemini_api_key,
            model=settings.gemini_model,
        )
    else:
        llm = MockLLMExtractor()

    extractor = BriefExtractionService(llm)
    reconciler = ReplyReconciliationService(llm)

    total_displayed = 0
    exact_offset_ok = 0
    total_quarantined = 0
    guard_ok = 0

    print(f"\nBriefReady Benchmark ({mode.upper()} mode, {len(fixtures)} fixtures)\n")
    print(f"{'ID':<34} {'Type':<16} {'Conf':>4} {'Uncl':>4} {'Quar':>4} {'Guard':>6}")
    print("-" * 76)

    for fx in fixtures:
        msg1 = MessageRecord(
            message_id="msg_001",
            index=1,
            role="initial_request",
            raw_text=fx["raw_text"],
            created_at="2026-12-30T18:00:00Z",
        )
        v1, _ = extractor.analyze_initial(msg1)
        is_guard_match = v1.is_project_request == fx["is_project_request"]
        if is_guard_match:
            guard_ok += 1

        messages = [msg1]
        latest = v1
        if fx.get("follow_up_reply") and v1.is_project_request:
            msg2 = MessageRecord(
                message_id="msg_002",
                index=2,
                role="client_reply",
                raw_text=fx["follow_up_reply"],
                created_at="2026-12-30T18:05:00Z",
            )
            messages.append(msg2)
            latest = reconciler.reconcile(messages, v1)

        msg_map = {m.message_id: m.raw_text for m in messages}
        for c in latest.confirmed:
            total_displayed += 1
            if msg_map[c.span.message_id][c.span.start : c.span.end] == c.span.verified_quote:
                exact_offset_ok += 1
        for u in latest.unclear:
            total_displayed += 1
            if msg_map[u.span.message_id][u.span.start : u.span.end] == u.span.verified_quote:
                exact_offset_ok += 1
        for ct in latest.contradictions:
            for sp in (ct.span_a, ct.span_b):
                total_displayed += 1
                if msg_map[sp.message_id][sp.start : sp.end] == sp.verified_quote:
                    exact_offset_ok += 1

        total_quarantined += len(latest.quarantined)
        print(
            f"{fx['id']:<34} {latest.project_type:<16} "
            f"{len(latest.confirmed):>4} {len(latest.unclear):>4} "
            f"{len(latest.quarantined):>4} {'OK' if is_guard_match else 'FAIL':>6}"
        )

    displayed_accuracy = (
        100.0 if total_displayed == 0 else (exact_offset_ok / total_displayed) * 100.0
    )
    attempted = total_displayed + total_quarantined
    verification_rate = 100.0 if attempted == 0 else (total_displayed / attempted) * 100.0

    print("-" * 76)
    print(f"Non-Project Guard Accuracy : {guard_ok}/{len(fixtures)}")
    print(f"Displayed Quote Accuracy   : {displayed_accuracy:.1f}% ({exact_offset_ok}/{total_displayed})")
    print(f"Overall Verification Rate  : {verification_rate:.1f}% ({total_displayed}/{attempted})")

    if displayed_accuracy < 100.0:
        print("FAIL: Displayed quote accuracy dropped below 100.0%.", file=sys.stderr)
        return 1
    if verification_rate < 95.0:
        print("FAIL: Overall verification rate dropped below 95.0%.", file=sys.stderr)
        return 1
    if guard_ok < len(fixtures):
        print("FAIL: One or more non-project guard checks failed.", file=sys.stderr)
        return 1
    print("PASS: Benchmark thresholds satisfied.\n")
    return 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Run BriefReady 15-case benchmark.")
    parser.add_argument("--mode", choices=("mock", "live"), default="mock")
    args = parser.parse_args()
    raise SystemExit(run_benchmark(args.mode))


if __name__ == "__main__":
    main()
