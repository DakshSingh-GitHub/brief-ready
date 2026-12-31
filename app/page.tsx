import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCheck, Layers, MessageSquareText, UserRound, Users } from "lucide-react";
import { AnnotatedProofPreview } from "@/components/AnnotatedProofPreview";
import { HomeAuthRedirect } from "@/components/HomeAuthRedirect";

const EVIDENCE_METRICS = [
  {
    value: "47%",
    label: "of unsuccessful projects fail due to inaccurate requirements management",
    source: "PMI, 2014",
  },
  {
    value: "52%",
    label: "of active projects experience scope creep during delivery",
    source: "PMI Pulse, 2018",
  },
  {
    value: "80% vs 10%",
    label: "marketers who believe they write clear briefs vs agencies who agree",
    source: "BetterBriefs & IPA",
  },
  {
    value: "$1K–$5K",
    label: "monthly unbilled work lost by 57% of U.S. digital agencies",
    source: "Ignition, 2025",
  },
];

const SOLUTION_PILLARS = [
  {
    icon: CheckCheck,
    title: "Deterministic 3-tier quote verification",
    body: "Python checks every LLM-extracted quote against exact raw message offsets (exact match, normalized regex, bounded fuzzy >= 0.92). Anything failing verification is quarantined and never shown as a fact.",
  },
  {
    icon: Layers,
    title: "Six archetype rubrics & priority scoring",
    body: "Classify requests into Marketing Site, Web App/SaaS, E-Commerce, UI/UX Design, Mobile App, or General with manual override. Gaps are surfaced from curated rubrics and ranked into 5–7 focused questions.",
  },
  {
    icon: MessageSquareText,
    title: "Reply reconciliation & local history",
    body: "Paste a follow-up client reply into the same session to resolve To be confirmed gaps, flag Quote A vs Quote B contradictions across immutable revisions, and keep saved audits in browser IndexedDB.",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Paste & pre-scan",
    body: "Paste an email, WhatsApp message, or try a sample. Detect emails, phones, and API keys locally before sending.",
  },
  {
    num: "02",
    title: "Classify & extract",
    body: "Select or auto-detect a project archetype and run schema-locked extraction with zero tool privileges and store=False.",
  },
  {
    num: "03",
    title: "Verify & assemble",
    body: "Python verifies every verbatim quote offset, compiles a Confirmed-Only brief, and marks every gap To be confirmed.",
  },
  {
    num: "04",
    title: "Edit & copy",
    body: "Click quotes to jump between panes, adjust the editable checklist, choose a tone, and copy for Email, WhatsApp, or Markdown.",
  },
  {
    num: "05",
    title: "Reconcile reply",
    body: "Paste the client's follow-up reply to generate an immutable v2+ diff highlighting resolved items and contradictions.",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-12 sm:px-6 lg:py-20">
      <HomeAuthRedirect />
      {/* Hero — asymmetric editorial split */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <p className="mb-4 font-mono text-[13px]" style={{ color: "var(--text-muted)" }}>
            Zero-onboarding epistemic brief reviewer
          </p>
          <h1
            className="font-display text-[40px] leading-[1.08] font-normal tracking-[-0.02em] sm:text-[54px]"
            style={{ color: "var(--text-primary)" }}
          >
            Audit vague client requests before you quote
          </h1>
          <p
            className="mt-5 max-w-[54ch] text-[17px] leading-[1.6]"
            style={{ color: "var(--text-secondary)" }}
          >
            BriefReady reviews informal emails and chat messages without inventing scope. Every confirmed claim cites an exact verified quote, unresolved decisions stay marked To be confirmed, and your top 5–7 client questions are ready to copy in minutes.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard"
              className="btn-primary inline-flex h-11 items-center gap-2 px-5 text-[15px] font-medium"
            >
              <span>Open Dashboard</span>
              <ArrowRight size={16} strokeWidth={1.5} />
            </Link>
            <Link
              href="/how-to-use"
              className="btn-secondary inline-flex h-11 items-center px-5 text-[15px] font-medium"
            >
              How to use
            </Link>
          </div>

          <p className="mt-5 text-[13px]" style={{ color: "var(--text-muted)" }}>
            Sign in with Google or email to access the dashboard, analyzer, and saved history.
          </p>
        </div>

        <div className="lg:col-span-6">
          <AnnotatedProofPreview />
        </div>
      </section>

      {/* Section 2 — Problem Statement */}
      <section className="mt-24 border-t pt-16" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="max-w-2xl">
          <h2
            className="font-display text-[32px] leading-[1.15] font-normal tracking-[-0.015em] sm:text-[38px]"
            style={{ color: "var(--text-primary)" }}
          >
            Informal requests hide expensive assumptions
          </h2>
          <p className="mt-4 text-[16px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
            Freelancers and small teams receive raw WhatsApp, Slack, and email notes without dedicated analysts to unpack them. General AI writers fill the blanks with plausible-sounding deliverables and timelines, turning sparse client wording into silent scope creep.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EVIDENCE_METRICS.map((item) => (
            <article key={item.value} className="proof-card flex flex-col justify-between p-6">
              <p
                className="font-display text-[34px] leading-none font-normal tabular-nums"
                style={{ color: "var(--accent)" }}
              >
                {item.value}
              </p>
              <p className="mt-4 text-[14px] leading-[1.55]" style={{ color: "var(--text-secondary)" }}>
                {item.label}
              </p>
              <p className="mt-3 font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                {item.source}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Section 3 — Proposed Solution */}
      <section className="mt-24 border-t pt-16" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="max-w-2xl">
          <h2
            className="font-display text-[32px] leading-[1.15] font-normal tracking-[-0.015em] sm:text-[38px]"
            style={{ color: "var(--text-primary)" }}
          >
            Built around epistemic restraint
          </h2>
          <p className="mt-4 text-[16px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
            The language model handles semantic extraction only. Deterministic Python owns character offsets, quote verification, brief assembly, and weighted question ranking.
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {SOLUTION_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article key={pillar.title} className="proof-card p-6">
                <div
                  className="mb-4 flex h-9 w-9 items-center justify-center rounded-[10px]"
                  style={{
                    backgroundColor: "var(--bg-raised)",
                    color: "var(--accent)",
                  }}
                >
                  <Icon size={18} strokeWidth={1.5} />
                </div>
                <h3
                  className="text-[17px] font-medium leading-snug"
                  style={{ color: "var(--text-primary)" }}
                >
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.6]" style={{ color: "var(--text-secondary)" }}>
                  {pillar.body}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 4 — How It Works */}
      <section className="mt-24 border-t pt-16" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <h2
              className="font-display text-[32px] leading-[1.15] font-normal tracking-[-0.015em] sm:text-[38px]"
              style={{ color: "var(--text-primary)" }}
            >
              From raw message to verified reply in five steps
            </h2>
          </div>
          <Link
            href="/dashboard/analyze"
            className="btn-primary inline-flex h-10 shrink-0 items-center gap-2 px-4 text-[14px] font-medium"
          >
            <span>Try an audit</span>
            <ArrowRight size={15} strokeWidth={1.5} />
          </Link>
        </div>

        <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {WORKFLOW_STEPS.map((step) => (
            <li key={step.num} className="proof-card flex flex-col p-5">
              <span
                className="font-mono text-[12px] tabular-nums"
                style={{ color: "var(--accent)" }}
              >
                {step.num}
              </span>
              <h3
                className="mt-3 text-[16px] font-medium leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                {step.title}
              </h3>
              <p className="mt-2 text-[14px] leading-[1.55]" style={{ color: "var(--text-secondary)" }}>
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Section 5 — Community & Profile Showcase */}
      <section className="mt-24 border-t pt-16" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="max-w-2xl">
          <h2
            className="font-display text-[32px] leading-[1.15] font-normal tracking-[-0.015em] sm:text-[38px]"
            style={{ color: "var(--text-primary)" }}
          >
            Built for sharing craft beyond the brief
          </h2>
          <p className="mt-4 text-[16px] leading-[1.65]" style={{ color: "var(--text-secondary)" }}>
            Connect with other builders and showcase verified work in one calm space alongside your audit workspace.
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <article className="proof-card flex flex-col justify-between gap-6 p-6">
            <div>
              <div
                className="mb-4 flex h-9 w-9 items-center justify-center rounded-[10px]"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  color: "var(--accent)",
                }}
              >
                <Users size={18} strokeWidth={1.5} />
              </div>
              <h3
                className="text-[18px] font-medium leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                Community
              </h3>
              <p className="mt-2.5 text-[14px] leading-[1.6]" style={{ color: "var(--text-secondary)" }}>
                Publish scoping lessons and brief review takeaways from a dedicated editor, edit your own posts, react instantly with Like, Insightful, Helpful, or Agree, join nested reply threads, follow members, and send private direct messages.
              </p>
            </div>
            <div>
              <Link
                href="/community/feed"
                className="inline-flex items-center gap-1.5 text-[14px] font-medium hover:underline"
                style={{ color: "var(--accent)" }}
              >
                <span>Explore Community</span>
                <ArrowRight size={14} strokeWidth={1.5} />
              </Link>
            </div>
          </article>

          <article className="proof-card flex flex-col justify-between gap-6 p-6">
            <div>
              <div
                className="mb-4 flex h-9 w-9 items-center justify-center rounded-[10px]"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  color: "var(--accent)",
                }}
              >
                <UserRound size={18} strokeWidth={1.5} />
              </div>
              <h3
                className="text-[18px] font-medium leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                Profile Showcase
              </h3>
              <p className="mt-2.5 text-[14px] leading-[1.6]" style={{ color: "var(--text-secondary)" }}>
                Every account receives a permanent <span className="font-mono text-[13px]">@username</span> portfolio synced with your Google avatar. Highlight projects with code and live links, work experience, education, qualifications &amp; certificates, and social accounts.
              </p>
            </div>
            <div>
              <Link
                href="/user"
                className="inline-flex items-center gap-1.5 text-[14px] font-medium hover:underline"
                style={{ color: "var(--accent)" }}
              >
                <span>Open your profile</span>
                <ArrowRight size={14} strokeWidth={1.5} />
              </Link>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
