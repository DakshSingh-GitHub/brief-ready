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
  { id: "demo-account", label: "Demo account limitations" },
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
                <li>Click <strong>Demo Account</strong> in the top navbar (or sign in) to unlock the workspace, then open <Link href="/dashboard/analyze" className="underline" style={{ color: "var(--accent)" }}>/dashboard/analyze</Link>.</li>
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

            <section id="demo-account" className="proof-card scroll-mt-24 p-6 sm:p-7">
              <h2 className="font-display text-[26px] font-normal" style={{ color: "var(--text-primary)" }}>
                9. Demo Account: what&rsquo;s included &amp; what&rsquo;s not available
              </h2>
              <p className="mt-3 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                The <strong>Demo Account</strong> (<code className="font-mono text-[13px]">@demo_judge</code>) lets judges and visitors test the full BriefReady interface without creating an account. To keep real user data safe and avoid writing test entries to production, the demo runs in an isolated local browser sandbox.
              </p>

              <div className="mt-4 space-y-3 text-[15px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
                <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                  Available in the demo account
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>Full access to the <strong>Dashboard</strong>, brief analyzer, reply reconciliation, and local IndexedDB history.</li>
                  <li>Interactive <strong>Community</strong> sandbox (pre-seeded posts, nested replies, reactions, following, and direct messages).</li>
                  <li>Editable demo profile showcase (display name, bio, role, social links, projects, experience, education, and certifications) persisted in your browser&rsquo;s <code className="font-mono text-[13px]">localStorage</code>.</li>
                </ul>
              </div>

              <div
                className="mt-5 rounded-[12px] border p-4 sm:p-5"
                style={{
                  backgroundColor: "var(--unclear-bg)",
                  borderColor: "var(--unclear-border)",
                }}
              >
                <p className="text-[15px] font-medium" style={{ color: "var(--unclear-fg)" }}>
                  Not available in the demo account
                </p>
                <ul className="mt-2.5 list-disc space-y-2 pl-5 text-[14.5px] leading-[1.6]" style={{ color: "var(--text-secondary)" }}>
                  <li>
                    <strong>Live database access (Cloud Firestore):</strong> Demo sessions do not authenticate with Firebase or read/write the production Firestore database. All community posts, replies, reactions, follows, messages, and profile edits stay strictly in your browser&rsquo;s <code className="font-mono text-[12.5px]">localStorage</code> and are not visible to real users.
                  </li>
                  <li>
                    <strong>Account deactivation &amp; deletion:</strong> Controls on <Link href="/manage-account" className="underline" style={{ color: "var(--accent)" }}>/manage-account</Link> are disabled with the notice <em>&ldquo;Deactivate / Delete not available on demo accounts&rdquo;</em>.
                  </li>
                  <li>
                    <strong>Real authentication &amp; account sync:</strong> Google Sign-In, email/password authentication, password verification, cross-device profile syncing, and importing a real Google/Gmail avatar are unavailable.
                  </li>
                  <li>
                    <strong>Real member directory &amp; live messaging:</strong> You cannot discover, follow, or send direct messages to real registered BriefReady members — only the pre-seeded demo profiles inside the sandbox.
                  </li>
                  <li>
                    <strong>Persistent cloud identity:</strong> Demo changes are tied only to the current browser and device; clearing browser site data resets the demo sandbox to its initial seed state.
                  </li>
                </ul>
              </div>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
