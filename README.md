# BriefReady

**Zero-onboarding epistemic client brief reviewer & clarification engine for freelancers and small digital teams.**

BriefReady audits a single pasted client inquiry (email, WhatsApp DM, or lead note) without inventing deliverables, page counts, tech stacks, or timelines. Every displayed **Confirmed** or **Unclear** claim cites an exact verbatim quote verified deterministically in Python (`100%` displayed quote accuracy). Every unresolved decision stays explicitly marked **`To be confirmed`**, and the top 5–7 impact-ranked client questions are ready to copy for Email, WhatsApp, or Markdown.

---

## Live Demo & Quickstart

- **Frontend (Firebase Hosting):** https://brief-ready.web.app (project `vlyxir-96a0b`, hosting site `brief-ready`)
- **Backend API (FastAPI / Google Cloud Run):** https://briefready-api-wi3mk72uaa-ue.a.run.app (health check: https://briefready-api-wi3mk72uaa-ue.a.run.app/api/v1/health, region `us-east1`, Firebase Storage backend)
- **Firebase Auth reminder:** Add `localhost` and your production hosting domain under **Authentication → Settings → Authorized domains** in the Firebase Console.

### Run Locally

**1. Backend (Python 3.12+)**
```bash
cd backend
cp .env.example .env            # Add GEMINI_API_KEY (optional for mock tests)
python3.12 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

**2. Frontend (Node.js 20+)**
```bash
cp .env.example .env.local      # Set NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
npm install
npm run dev
```

**3. Docker Compose (both services)**
```bash
docker compose up --build
```

**4. Tests & Benchmark**
```bash
# Backend unit/integration suite (38 tests) + 15-fixture benchmark
backend/.venv/bin/pytest backend/tests -v
backend/.venv/bin/python backend/scripts/run_benchmark.py --mode mock
# Live Gemini benchmark (requires GEMINI_API_KEY in backend/.env)
backend/.venv/bin/python backend/scripts/run_benchmark.py --mode live

# Frontend TypeScript, lint, Vitest (12 tests), and 10-route static export build
npx tsc --noEmit && npm run lint && npm test && npm run build
```

---

## Plan-vs-Build Traceability Matrix

| Round 1 Planned Feature | Tier | Status | Key Implementation Paths |
| :--- | :--- | :--- | :--- |
| Single-paste input (15k cap) + 3 curated samples | Must | Delivered | `components/IntakePanel.tsx`, `lib/samples.ts`, `backend/app/services/guardrails.py` |
| Split-pane immutable transcript & bidirectional quote sync | Must | Delivered | `components/SplitWorkspace.tsx`, `components/MessageTranscriptPane.tsx`, `lib/spanSlicer.ts` |
| Confirmed / Unclear / Missing classification + vague-term flags | Must | Delivered | `backend/app/services/extractor.py`, `backend/app/data/vague_lexicon.json`, `components/AuditFindingsPane.tsx` |
| Deterministic 3-tier quote-offset verifier + quarantine gate | Must | Delivered | `backend/app/services/verifier.py`, `backend/tests/test_verifier.py` |
| 6 project-type rubrics + manual override (`/reclassify`) | Must | Delivered | `backend/app/data/rubrics.json`, `backend/app/api/routes.py` |
| Confirmed-Only editable brief & checklist (`To be confirmed`) | Must | Delivered | `backend/app/services/assembler.py`, `components/EditableBriefPane.tsx` |
| Weighted Top 5–7 ranked questions (`0.35S+0.25C+0.20T+0.20B`) | Must | Delivered | `backend/app/services/assembler.py`, `components/QuestionsPane.tsx` |
| One-click Copy (Email, WhatsApp, Markdown) | Must | Delivered | `lib/formatters.ts`, `components/QuestionsPane.tsx` |
| Privacy notice, AI disclosure, Delete Session, 7-day lifecycle | Must | Delivered | `components/DisclosureFooter.tsx`, `components/DeleteSessionDialog.tsx`, `backend/infra/storage-lifecycle.json` |
| Multi-turn `"Add client reply"` reconciliation (`v1 → v2+` diffs) | Should | Delivered | `backend/app/services/reconciler.py`, `components/ReconcileDrawer.tsx` |
| Cross-message Quote A vs Quote B contradiction cards | Should | Delivered | `components/ContradictionCard.tsx`, `backend/tests/test_reconciler.py` |
| Print/PDF-friendly view (`@media print`) | Should | Delivered | `app/globals.css`, `components/SplitWorkspace.tsx` |
| 15-case benchmark fixture suite | Should | Delivered | `backend/tests/fixtures/benchmark_inquiries.json`, `backend/scripts/run_benchmark.py` |
| Tone toggle (Friendly / Concise / Formal) | Could | Delivered | `components/QuestionsPane.tsx`, `lib/formatters.ts` |
| Client-side PII detection & one-click masking | Could | Delivered | `lib/pii.ts`, `components/IntakePanel.tsx` |
| Keyboard shortcuts (`[` `]` `1` `2` `3` `Esc` `⌘↵`) | Could | Delivered | `lib/useKeyboardShortcuts.ts`, `app/dashboard/guide/page.tsx` |
| Multi-route dashboard + client IndexedDB history | Enhanced | Delivered | `app/dashboard/page.tsx`, `app/dashboard/history/page.tsx`, `lib/historyDb.ts` |
| Guest-first + optional Firebase Auth + Manage Account signature | Enhanced | Delivered | `app/login/page.tsx`, `app/manage-account/page.tsx`, `lib/authContext.tsx` |
| Functional Light/Dark/System theme & behavior settings | Enhanced | Delivered | `app/settings/page.tsx`, `lib/settings.ts` |
| In-app docs (`/how-to-use`, `/dashboard/guide`, `/dashboard/judgements`) | Enhanced | Delivered | `app/how-to-use/page.tsx`, `app/dashboard/guide/page.tsx`, `app/dashboard/judgements/page.tsx` |

---

## The Three Named Improvements

See full engineering rationale and trade-offs in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md):

1. **Deterministic 3-Tier Quote Verification & Bidirectional Highlighting** — exact, whitespace/smart-quote normalized, and bounded fuzzy (`>= 0.92`) Python verifier with quarantine gate and Unicode-safe highlight sync.
2. **6-Archetype Rubrics + Weighted Priority Scoring & Tone/Signature Formatting** — curated domain rubrics, 45-term vague-word lexicon backfill, deterministic priority formula capped at 7 questions, and sender signature support.
3. **Multi-Turn Client Reply Reconciliation & Quote-A/Quote-B Contradiction Detection** — immutable `v1 → v2+` version diffs, independently verified dual-quote conflict cards, and atomic IndexedDB upserts.

---

## Disclosures: APIs, AI Models, Libraries, Templates & Services

- **Starter Boilerplate:** Initial Next.js project scaffold created with `create-next-app` (Next.js `16.5.3`, React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3`).
- **Frontend Libraries:** `lucide-react` (icons), `firebase` (optional Web Auth SDK), `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `fake-indexeddb`, `jsdom`.
- **Fonts:** Google Fonts via `next/font/google` — `Newsreader`, `Instrument Sans`, `Geist Mono`.
- **UI Design Methodology:** Warm editorial non-SaaS direction guided by the `unslop` methodology by Damir Sokolovsky (`@heydamir`, CC BY 4.0).
- **Backend Libraries:** FastAPI, Uvicorn, Pydantic v2, `pydantic-settings`, `google-genai`, `firebase-admin`, `pytest`, `httpx`.
- **AI Model & API:** Google Gemini API Paid Tier via official `google-genai` Interactions API (`GEMINI_MODEL`, default `gemini-3.8-flash`, `store=False`, zero tool privileges, inputs excluded from training).
- **Cloud / Hosting Infrastructure:** Firebase Hosting (static export `out/`), Firebase Auth (optional Email/Password + Google Sign-In), Firebase Storage (7-day lifecycle policy), Docker.
- **Internal Reference Data:** Original curated 6 project-type rubrics (`backend/app/data/rubrics.json`), 45-term vague-word lexicon (`backend/app/data/vague_lexicon.json`), 3 sample inquiries (`lib/samples.ts`), and 15 synthetic benchmark test fixtures (`backend/tests/fixtures/benchmark_inquiries.json`).
- **Research Citations:** Published sources cited on the landing page (PMI 2014/2018, BetterBriefs & IPA, Ignition 2025) match the references documented in `BriefReady_Round1_Submission_Plan.pdf`.
- **AI-Assisted Development:** Parts of code scaffolding, test suites, and documentation were authored with AI coding-assistant support and verified locally via automated tests, type checks, lint rules, and static export builds.

---

## Team NULL

- **Institution:** Newton School of Technology, Rishihood University, Sonipat
- **Project:** BriefReady — Zero-Onboarding Epistemic Client Brief Reviewer & Clarification Engine

| Member | Role | GitHub | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **Daksh Singh** | Team Lead, Developer | [`DakshSingh-GitHub`](https://github.com/DakshSingh-GitHub) | System architecture, FastAPI backend pipeline (guardrails, 3-tier verifier, assembler, extractor, reconciler), Next.js multi-route frontend, IndexedDB/Auth/settings integration, testing, Docker & Firebase deployment configuration. |
| **Ananyanandinii KT** | Research and Development | [`Ananyanandinii`](https://github.com/Ananyanandinii) | Problem validation & industry evidence synthesis, vague-term taxonomy & archetype decision rubric research, usability test protocol design, and manual classification documentation review. |

---

## Known Limitations & Future Roadmap

- Real human usability testing sessions are documented as a blank protocol template in [docs/USER_TESTING.md](docs/USER_TESTING.md) until live interviews are conducted.
- The IP rate limiter is in-memory per container instance; multi-replica deployments should move rate limiting to a shared store (e.g., Redis/Cloud Armor).
- Live Gemini extraction quality depends on configuring a valid `GEMINI_API_KEY` on the backend; offline tests and mock benchmarks validate deterministic verification logic independently.
- **Future roadmap:** Run and log Round 2 participant testing sessions, tune vague-lexicon false positives from real transcripts, add optional PDF transcript export improvements, and support shared team session links.
