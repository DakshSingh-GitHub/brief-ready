# BriefReady Architecture & Key Technical Decisions

## 1. System Overview

BriefReady is a standalone, zero-integration web application built around **strict epistemic restraint**: it audits informal pasted client project inquiries without inventing deliverables, timelines, or tech stacks.

```text
Next.js 16.5 Static Export (Firebase Hosting: out/)
  ├── 10 static routes (guest-first; optional Firebase Auth)
  ├── Browser IndexedDB (briefready_history_db — skipped in Ephemeral Mode)
  └── Local Settings & Profile stores (theme, tone, PII auto-mask, signature)
              │
              │ HTTPS REST JSON (/api/v1/*)
              ▼
FastAPI + Pydantic v2 Backend (Docker container, Python 3.12+)
  ├── Middleware: Sliding-window IP rate limiter (15 analyses/hour/IP)
  ├── Guardrails: 15,000-char cap, PII regex/mask, XML wrapper, 45-term vague scan
  ├── Extractor: google-genai Interactions API (store=False, zero tools, JSON schema)
  ├── Verifier: Deterministic 3-tier quote-offset matcher + quarantine gate
  ├── Assembler: Confirmed-Only brief compiler ("To be confirmed") + priority scorer
  └── Reconciler: Immutable v1 → v2+ diff engine + Quote A/B contradiction verification
              │
              ▼
Session Storage Backend
  ├── Production: Firebase Storage (sessions/{id}/... + 7-day lifecycle expiration)
  └── Dev/Tests: Local filesystem (.local_storage/sessions/{id}/...)
```

## 2. Main Technical Decisions & Trade-Offs

### Deterministic Python vs LLM Responsibility Split
- **Decision:** The LLM (`google-genai` Interactions API, `store=False`, zero tool privileges) performs semantic extraction only. Python owns input guardrails, character indexing, quote verification, brief assembly, `"To be confirmed"` insertion, and weighted priority scoring.
- **Why:** General-purpose LLM chats paraphrase quotes and hallucinate missing deliverables. Putting deterministic Python between the model output and the UI guarantees **100% displayed quote accuracy** and eliminates synthetic confidence percentages.

### Session JSON Object Storage + Client IndexedDB vs Relational/Vector DB
- **Decision:** Persist immutable session artifacts (`metadata.json`, `messages/{id}.json`, `versions/v{n}.json`, `brief.json`) in Firebase Storage with a 7-day lifecycle rule (`backend/infra/storage-lifecycle.json`), paired with browser IndexedDB (`lib/historyDb.ts`) for fast local history browsing and offline recall.
- **Why:** Zero database migrations, trivial prefix deletion (`DELETE /api/v1/sessions/{id}`), and strict Ephemeral Mode isolation (when `ephemeral: true`, zero objects are written to either cloud storage or IndexedDB).

### Next.js 16.5 Static Export + Guest-First Optional Firebase Auth
- **Decision:** Configure `output: "export"` and `images: { unoptimized: true }` (removing `cacheComponents` and `partialPrefetching`), using query parameters (`/dashboard/analyze?record=<id>`, `?sample=<id>`, `?session=<id>`) instead of dynamic `[id]` routes.
- **Why:** Deploys directly to classic Firebase Hosting with zero Node runtime overhead while allowing judges and first-time users to run full audits immediately without hitting a forced login wall. Optional Firebase Auth unlocks `/manage-account` and sender signature persistence.

### Security & OWASP LLM01:2025 Safeguards
- Hard `15,000`-character cap per message (`HTTP 422`).
- XML untrusted-input wrapping (`<untrusted_client_request>`) with breakout-tag escaping (`&lt;/untrusted_client_request&gt;`).
- Zero tools or database privileges exposed to the model; `store=False` enforced on every `interactions.create()` call.
- `GEMINI_MODEL` environment variable defaults to `gemini-3.8-flash` (passing `temperature=0.1` only for `gemini-3.8*` models and omitting it for `gemini-helium` / `gemini-4-*`).
- In-memory sliding-window IP rate limiter (`15` analyses/hour/IP returning `HTTP 429` + `Retry-After`).
- Client- and server-side regex PII detection and masking (`[EMAIL_1]`, `[PHONE_1]`, `[API_KEY_1]`) tuned to avoid false positives on currency (`$5,000`) and years (`2026`).

## 3. The Three Core Improvements Named & Delivered

### Improvement 1: Deterministic 3-Tier Quote Verification & Bidirectional Highlighting
- **Implementation:** `backend/app/services/verifier.py`, `lib/spanSlicer.ts`, `components/MessageTranscriptPane.tsx`, `components/AuditFindingsPane.tsx`.
- **Mechanism:**
  1. **Tier 1 (Exact):** `str.find()` against immutable raw message text.
  2. **Tier 2 (Normalized):** Whitespace/CRLF and 1-to-1 length-preserving smart-quote/dash regex mapped directly back to raw character offsets.
  3. **Tier 3 (Fuzzy >= 0.92):** Anchor-indexed sliding-window `SequenceMatcher` accepting only minor typos on quotes `>= 8` chars (fast `< 250ms` even on `15,000`-char inputs).
  4. **Quarantine Gate:** Claims failing all 3 tiers move to `quarantined` and are never rendered as verified.
- **UI Sync:** Unicode code-point slicing (`Array.from(rawText)`) guarantees multi-byte Hinglish and emoji offsets never split surrogate pairs. Clicking any highlight focuses the corresponding card, and vice versa.

### Improvement 2: Six-Archetype Decision Rubrics, Weighted Priority Scoring & Tone/Signature Formatting
- **Implementation:** `backend/app/data/rubrics.json`, `backend/app/data/vague_lexicon.json`, `backend/app/services/assembler.py`, `lib/formatters.ts`, `components/QuestionsPane.tsx`.
- **Mechanism:**
  - Six curated domain rubrics (`marketing_site`, `web_app_saas`, `ecommerce`, `ui_ux_design`, `mobile_app`, `general`), each with 6–8 high-impact decision keys and manual override via `POST /api/v1/sessions/{id}/reclassify`.
  - 45-term vague-word lexicon backfilling any subjective, scope-hiding, brand, temporal (including Hinglish `jaldi`), or unverifiable NFR phrases missed by the model.
  - Deterministic formula: `PriorityScore = round(0.35 * S + 0.25 * C + 0.20 * T + 0.20 * B, 2)`, deduplicated and capped at 7 questions.
  - Friendly / Concise / Formal tone toggle plus automatic appending of the user's `/manage-account` sender signature on Email and WhatsApp exports.

### Improvement 3: Multi-Turn Client Reply Reconciliation & Cross-Message Contradiction Detection
- **Implementation:** `backend/app/services/reconciler.py`, `components/ReconcileDrawer.tsx`, `components/ContradictionCard.tsx`.
- **Mechanism:**
  - Appends follow-up replies as immutable messages (`msg_002`, ...) and produces immutable revisions (`v2`, `v3`, ...) preserving `v1` untouched.
  - Independently verifies **both** `span_a` (earlier statement) and `span_b` (new conflicting statement) across session messages before surfacing side-by-side clickable Quote A vs Quote B contradiction cards.
  - Emits exact `resolved`, `contradicted`, `still_open`, `added`, and `unchanged` diff badges and updates the matching IndexedDB record via atomic upsert without duplication.

### Planned Refinements from Round 2 User Testing
*(Record real adjustments made after executing the usability protocol in `docs/USER_TESTING.md` here.)*
