import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const SECTIONS = [
  { id: "quickstart", label: "Quickstart" },
  { id: "preparing-messages", label: "Preparing messages & PII" },
  { id: "reading-audit", label: "Reading your audit" },
  { id: "editing-brief", label: "Confirmed-Only brief" },
  { id: "questions-copy", label: "Tone & copy exports" },
  { id: "reconciling", label: "Reconciling replies" },
  { id: "history-ephemeral", label: "History & Ephemeral Mode" },
  { id: "privacy-faq", label: "Privacy & FAQ" },
];

export default function HowToUsePage() {
  return (
    <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-10 sm:px-6 lg:py-14">
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Sticky TOC on desktop */}
        <aside className="lg:col-span-3 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          <div>
            <p className="mb-3 font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
              Documentation
            </p>
            <nav className="flex flex-col gap-1" aria-label="Page sections">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="btn-ghost px-3 py-1.5 text-[14px]"
                >
                  {s.label}
                </a>
              ))}
            </nav>

            <Link
              href="/dashboard/analyze"
              className="btn-primary mt-6 inline-flex h-10 items-center gap-2 px-4 text-[14px] font-medium"
            >
              <span>Open analyzer</span>
              <ArrowRight size={15} strokeWidth={1.5} />
            </Link>
          </div>
        </aside>

        {/* Main reading column */}
        <article className="max-w-3xl lg:col-span-9">
          <h1
            className="font-display text-[38px] leading-[1.12] font-normal tracking-[-0.015em] sm:text-[46px]"
            style={{ color: "var(--text-primary)" }}
          >
            How to use BriefReady
          </h1>
          <p className="mt-4 text-[17px] leading-[1.6]" style={{ color: "var(--text-secondary)" }}>
            BriefReady helps freelancers, designers, and small digital teams review informal client inquiries before quoting. Paste raw emails or chat threads and get verified quotes, explicit To be confirmed placeholders, and 5–7 ready-to-send questions.
          </p>

          <div className="mt-10 flex flex-col gap-8">
            <section id="quickstart" className="proof-card scroll-mt-24 p-6 sm:p-7">
              <h2 className="font-display text-[26px] font-normal" style={{ color: "var(--text-primary)" }}>
                1. Quickstart (3-minute workflow)
              </h2>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                <li>Open <Link href="/dashboard/analyze" className="underline" style={{ color: "var(--accent)" }}>/dashboard/analyze</Link> directly — no login required.</li>
                <li>Paste a raw client email or DM (up to 15,000 characters), or select one of the three curated sample inquiries.</li>
                <li>Review any PII warning banner and click <strong>Mask PII</strong> if emails, phones, or API keys are present.</li>
                <li>Select <strong>Analyze request</strong> (or press <kbd className="rounded-[6px] border px-1.5 py-0.5 font-mono text-[12px]" style={{ borderColor: "var(--border-strong)" }}>⌘↵</kbd>).</li>
                <li>Inspect Confirmed, Unclear, and Missing findings on the right while clicking quotes to highlight their exact source span in the transcript.</li>
                <li>Edit the Confirmed-Only brief and copy 5–7 prioritized questions for Email, WhatsApp, or Markdown.</li>
              </ol>
            </section>

            <section id="preparing-messages" className="proof-card scroll-mt-24 p-6 sm:p-7">
              <h2 className="font-display text-[26px] font-normal" style={{ color: "var(--text-primary)" }}>
                2. Preparing client messages & PII redaction
              </h2>
              <p className="mt-3 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                Keep the original wording intact so quote offsets remain exact — informal WhatsApp phrasing, Hinglish notes, and curly quotes are all supported. Before submitting, BriefReady scans locally for emails, phone numbers, and common API keys without flagging currency amounts like $5,000 or years like 2026. You can enable automatic masking inside <Link href="/settings" className="underline" style={{ color: "var(--accent)" }}>Settings</Link>.
              </p>
            </section>

            <section id="reading-audit" className="proof-card scroll-mt-24 p-6 sm:p-7">
              <h2 className="font-display text-[26px] font-normal" style={{ color: "var(--text-primary)" }}>
                3. Reading your audit & 3-tier quote verification
              </h2>
              <ul className="mt-3 space-y-2.5 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                <li><strong>Confirmed:</strong> Explicit, verifiable client statements linked to an exact character span in the pasted message.</li>
                <li><strong>Unclear:</strong> Subjective adjectives, scope-hiding nouns, temporal vagueness, or unverifiable quality claims flagged with builder risks.</li>
                <li><strong>Missing:</strong> High-impact decisions omitted from the inquiry compared against the selected project-type rubric (6–8 keys per archetype).</li>
                <li><strong>Quarantine gate:</strong> Any quote extracted by the model that cannot be verified across Python&rsquo;s 3-tier matcher (exact, normalized regex, fuzzy &gt;= 0.92) is quarantined and never displayed as verified.</li>
              </ul>
            </section>

            <section id="editing-brief" className="proof-card scroll-mt-24 p-6 sm:p-7">
              <h2 className="font-display text-[26px] font-normal" style={{ color: "var(--text-primary)" }}>
                4. Editing the Confirmed-Only brief & checklist
              </h2>
              <p className="mt-3 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                Every unresolved rubric slot is set programmatically in Python to the literal string <strong>To be confirmed</strong>. Adjust any field, edit the project title, check off deliverables, or add internal notes directly on the Brief tab. For deeper manual classification examples, see the <Link href="/dashboard/judgements" className="underline" style={{ color: "var(--accent)" }}>Judgements manual</Link>.
              </p>
            </section>

            <section id="questions-copy" className="proof-card scroll-mt-24 p-6 sm:p-7">
              <h2 className="font-display text-[26px] font-normal" style={{ color: "var(--text-primary)" }}>
                5. Choosing a tone & copying for Email, WhatsApp, or Markdown
              </h2>
              <p className="mt-3 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                Candidate questions are ranked deterministically using <code className="font-mono text-[13px]">0.35S + 0.25C + 0.20T + 0.20B</code> and capped at 7 items to avoid client form fatigue. Toggle between <strong>Friendly</strong>, <strong>Concise</strong>, and <strong>Formal</strong>. If you sign in and set a default signature in <Link href="/manage-account" className="underline" style={{ color: "var(--accent)" }}>Manage Account</Link>, it appends automatically to Email and WhatsApp exports.
              </p>
            </section>

            <section id="reconciling" className="proof-card scroll-mt-24 p-6 sm:p-7">
              <h2 className="font-display text-[26px] font-normal" style={{ color: "var(--text-primary)" }}>
                6. Reconciling follow-up client replies
              </h2>
              <p className="mt-3 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                When a client answers your questions, click <strong>Add Client Reply</strong> inside a saved session. BriefReady preserves <code className="font-mono text-[13px]">v1</code> immutably, appends the reply as a new message, creates <code className="font-mono text-[13px]">v2+</code> with Resolved, Contradicted, and Still Open badges, and pairs conflicting quotes side-by-side (Quote A vs Quote B).
              </p>
            </section>

            <section id="history-ephemeral" className="proof-card scroll-mt-24 p-6 sm:p-7">
              <h2 className="font-display text-[26px] font-normal" style={{ color: "var(--text-primary)" }}>
                7. Local IndexedDB history, Ephemeral Mode & deletion
              </h2>
              <p className="mt-3 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                Saved audits are stored both in backend session storage (with a 7-day automatic expiration policy) and locally in your browser&rsquo;s IndexedDB so you can revisit them on <Link href="/dashboard/history" className="underline" style={{ color: "var(--accent)" }}>/dashboard/history</Link>. Turning on <strong>Ephemeral Mode (&ldquo;Do Not Save&rdquo;)</strong> writes zero objects to cloud storage and zero records to IndexedDB. Clicking <strong>Delete Session</strong> permanently removes both.
              </p>
            </section>

            <section id="privacy-faq" className="proof-card scroll-mt-24 p-6 sm:p-7">
              <h2 className="font-display text-[26px] font-normal" style={{ color: "var(--text-primary)" }}>
                8. Privacy, AI disclosure & FAQ
              </h2>
              <div className="mt-4 space-y-4 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                <div>
                  <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                    Does BriefReady auto-send messages to clients?
                  </p>
                  <p className="mt-1">
                    No. Every output carries an AI-assisted draft notice and requires manual copy and review before you send anything.
                  </p>
                </div>
                <div>
                  <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                    Are pasted client messages used to train AI models?
                  </p>
                  <p className="mt-1">
                    The backend is designed for Gemini API Paid Tier with <code className="font-mono text-[13px]">store=False</code> and zero tool privileges, so inputs are excluded from model training.
                  </p>
                </div>
                <div>
                  <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                    Why are there no confidence percentages?
                  </p>
                  <p className="mt-1">
                    Synthetic model percentages create false precision. BriefReady replaces them with deterministic quote verification and explicit To be confirmed boundaries.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
