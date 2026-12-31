import React from "react";
import Link from "next/link";

const SHORTCUTS = [
  { key: "⌘↵ / Ctrl↵", action: "Submit pasted client inquiry on Analyze" },
  { key: "1", action: "Switch right pane to Audit findings tab" },
  { key: "2", action: "Switch right pane to Confirmed brief tab" },
  { key: "3", action: "Switch right pane to Questions tab" },
  { key: "[", action: "Cycle to previous verified highlight span" },
  { key: "]", action: "Cycle to next verified highlight span" },
  { key: "Esc", action: "Clear active highlight or close open drawer/modal" },
];

export default function DashboardGuidePage() {
  return (
    <div className="max-w-3xl">
      <h1
        className="font-display text-[34px] leading-tight font-normal tracking-[-0.015em]"
        style={{ color: "var(--text-primary)" }}
      >
        Workspace Guide
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        Practical walkthrough of every control inside the BriefReady dashboard.
      </p>

      <div className="mt-8 flex flex-col gap-5">
        <section className="proof-card p-6">
          <h2 className="font-display text-[22px] font-normal" style={{ color: "var(--text-primary)" }}>
            1. Pasting, limits & PII redaction
          </h2>
          <p className="mt-2 text-[14px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
            Each pasted message accepts up to 15,000 characters while preserving internal whitespace, line breaks, smart quotes, and Hinglish wording verbatim. Emails, phone numbers, and API keys are flagged immediately in-browser; click <strong>Mask PII now</strong> to replace them with placeholders (<code className="font-mono text-[12px]">[EMAIL_1]</code>, <code className="font-mono text-[12px]">[PHONE_1]</code>, <code className="font-mono text-[12px]">[API_KEY_1]</code>), or enable automatic masking in <Link href="/settings" className="underline" style={{ color: "var(--accent)" }}>Settings</Link>.
          </p>
        </section>

        <section className="proof-card p-6">
          <h2 className="font-display text-[22px] font-normal" style={{ color: "var(--text-primary)" }}>
            2. Ephemeral Mode vs Saved History
          </h2>
          <p className="mt-2 text-[14px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
            Normal audits save to backend session storage (7-day automatic expiry) and upsert locally in your browser&rsquo;s IndexedDB so they appear on <Link href="/dashboard/history" className="underline" style={{ color: "var(--accent)" }}>History</Link>. Enabling <strong>Ephemeral Mode (&ldquo;Do Not Save&rdquo;)</strong> writes zero objects to cloud storage and zero records to IndexedDB. You can still edit the brief in memory, switch tones, and copy outputs.
          </p>
        </section>

        <section className="proof-card p-6">
          <h2 className="font-display text-[22px] font-normal" style={{ color: "var(--text-primary)" }}>
            3. Bidirectional quote highlighting
          </h2>
          <p className="mt-2 text-[14px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
            Every Confirmed, Unclear, or Contradiction item carries a verified Python span (<code className="font-mono text-[12px]">msg_001 · 8–14 · exact</code>). Click any quote card on the right to scroll and focus that exact phrase in the immutable left-pane transcript, or click a highlighted word in the transcript to focus it on the right.
          </p>
        </section>

        <section className="proof-card p-6">
          <h2 className="font-display text-[22px] font-normal" style={{ color: "var(--text-primary)" }}>
            4. Confirmed-Only brief & deliverables checklist
          </h2>
          <p className="mt-2 text-[14px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
            On the <strong>Confirmed brief</strong> tab, every unresolved rubric slot is set programmatically to <code className="font-mono text-[12px]">To be confirmed</code>. Update titles, inline values, checklist items, and internal notes, then click <strong>Save brief edits</strong>. Source buttons jump directly back to the exact supporting quote.
          </p>
        </section>

        <section className="proof-card p-6">
          <h2 className="font-display text-[22px] font-normal" style={{ color: "var(--text-primary)" }}>
            5. Ranking, tone & account signatures
          </h2>
          <p className="mt-2 text-[14px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
            Questions are capped at 7 items and ranked using <code className="font-mono text-[12px]">0.35 * Scope + 0.25 * Cost + 0.20 * Timeline + 0.20 * Blocker</code>. Toggle between <strong>Friendly</strong>, <strong>Concise</strong>, and <strong>Formal</strong>. When signed in, your default signature from <Link href="/manage-account" className="underline" style={{ color: "var(--accent)" }}>Manage Account</Link> is appended automatically to Email and WhatsApp copies.
          </p>
        </section>

        <section className="proof-card p-6">
          <h2 className="font-display text-[22px] font-normal" style={{ color: "var(--text-primary)" }}>
            6. Multi-turn client reply reconciliation
          </h2>
          <p className="mt-2 text-[14px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
            In a saved session, click <strong>Add client reply</strong> to paste a follow-up answer. BriefReady keeps <code className="font-mono text-[12px]">v1</code> immutable and creates <code className="font-mono text-[12px]">v2+</code> with Resolved, Contradicted, and Still open diff badges plus side-by-side Quote A vs Quote B cards for conflicting statements.
          </p>
        </section>

        <section className="proof-card p-6">
          <h2 className="font-display text-[22px] font-normal" style={{ color: "var(--text-primary)" }}>
            Keyboard shortcuts
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}>
                  <th className="py-2 pr-4 font-medium">Key</th>
                  <th className="py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {SHORTCUTS.map((s) => (
                  <tr
                    key={s.key}
                    className="border-b last:border-b-0"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    <td className="py-2.5 pr-4">
                      <kbd
                        className="rounded-[6px] border px-2 py-0.5 font-mono text-[12px]"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor: "var(--border-strong)",
                          color: "var(--text-primary)",
                        }}
                      >
                        {s.key}
                      </kbd>
                    </td>
                    <td className="py-2.5" style={{ color: "var(--text-secondary)" }}>
                      {s.action}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
