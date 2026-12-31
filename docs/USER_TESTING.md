# BriefReady User Testing Protocol & Real Feedback Log

> **Integrity note:** This document contains a structured usability test protocol and a blank observation log template. Only record **real** human sessions, timestamps, and observations here. Do not invent participants, quotes, or survey percentages.

## Test Setup

- **Target participants:** Freelancers, freelance web developers, UI/UX designers, small agency leads, or student builders who regularly receive informal client project requests.
- **Session length:** 10–15 minutes (think-aloud observation; minimal facilitator prompting).
- **Environment:** Deployed Firebase Hosting URL (or local Next.js + FastAPI instance) with `/dashboard/analyze` ready in a clean browser tab.

## 4 Core Usability Scenarios

1. **Scenario 1 — Short Canonical Request (Zero-Friction Audit):**
   - Ask the participant to paste `"Build a modern website quickly."` on `/dashboard/analyze` without signing in.
   - Observe: Can they explain why `"website"` is Confirmed, `"modern"`/`"quickly"` are Unclear, and page count/assets are marked `To be confirmed`?
   - Observe: Do they discover click-to-highlight between transcript and right-pane cards?

2. **Scenario 2 — PII Detection & Ephemeral Mode:**
   - Give them a sample message containing an email address and phone number.
   - Ask them to protect client privacy before analyzing and avoid saving the audit.
   - Observe: Do they spot the PII warning banner, use **Mask PII now** (or Settings auto-mask), and toggle **Ephemeral Mode**?

3. **Scenario 3 — Brief Editing & Copy for Client:**
   - Ask them to update one brief field, check off a deliverable, pick a tone (`Friendly`/`Concise`/`Formal`), and copy the questions for WhatsApp or Email.
   - Observe: Is the tone toggle clear? Does the copied text feel natural to send without rewriting?

4. **Scenario 4 — Multi-Turn Reply Reconciliation:**
   - Provide a short follow-up client reply that confirms a launch date and contradicts the initial platform choice.
   - Ask them to click **Add client reply** and inspect the `v1 → v2` diff banner and Quote A vs Quote B card.
   - Observe: Can they tell which earlier statement conflicted with the new reply?

## Real Observation Log

| Date | Participant Role | Scenarios Completed | Time to First Copyable Reply | Key Friction / Confusion Observed | Follow-up Fix / Commit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| _TBD_ | _TBD_ | _TBD_ | _TBD_ | _Record real session notes only_ | _TBD_ |

## Aggregated Findings & Changes Made

- _No real participant sessions have been logged in this repository snapshot yet._
