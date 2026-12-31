"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { PipelineVisualScene, STAGE_TARGETS } from "@/components/PipelineVisualScene";

interface StageNarrative {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  modelPart: string;
  description: string;
  highlights: string[];
  codeRef: string;
}

const STAGES: StageNarrative[] = [
  {
    id: "overview",
    step: "00",
    title: "The BriefReady Pipeline",
    subtitle: "Scroll to follow one client message from raw paste to verified brief.",
    modelPart: "Walnut & Brass Datum Rail (Blender GLB · 341 Meshes · 7 Stages)",
    description:
      "General AI writers invent missing pages, timelines, and stacks to sound helpful. BriefReady splits responsibility cleanly: the LLM handles semantic extraction only, while deterministic Python owns guardrails, character offsets, quote verification, brief assembly, and scoring.",
    highlights: [
      "Zero fabricated deliverables or synthetic confidence percentages",
      "100% displayed quote accuracy enforced in Python",
      "Every unresolved decision stays literally To be confirmed",
    ],
    codeRef: "assets/blender/briefready_pipeline.blend",
  },
  {
    id: "intake",
    step: "01",
    title: "Intake & Pre-Scan",
    subtitle: "Raw emails, WhatsApp DMs, and Hinglish forwards preserved verbatim.",
    modelPart: "Stage 01 · Walnut Clipboard, Layered Parchment, Chat Bubbles & 15k Ruler",
    description:
      "Users paste up to 15,000 characters without stripping formatting, line breaks, or smart quotes. Keeping the exact original text makes every downstream quote highlight auditable character-for-character.",
    highlights: [
      "15,000-character cap with live counter (HTTP 422 overflow guard)",
      "3 curated sample inquiries for zero-friction walkthroughs",
      "Immutable MessageRecord stored as msg_001, msg_002, ...",
    ],
    codeRef: "components/IntakePanel.tsx · guardrails.py",
  },
  {
    id: "guardrails",
    step: "02",
    title: "Guardrails & PII Shield",
    subtitle: "Client-side redaction + XML prompt-injection defense.",
    modelPart: "Stage 02 · Ribbed Portal, < > XML Chevrons, Lock Bars & Rate Dial",
    description:
      "Before any text leaves the browser or enters the model prompt, regex scanners flag emails, phone numbers, and API keys without false-positiving currency or years. On the backend, closing-tag breakouts are neutralized inside XML delimiters.",
    highlights: [
      "Masks sensitive values as [EMAIL_1], [PHONE_1], [API_KEY_1]",
      "OWASP LLM01:2025 XML breakout escaping inside guardrails.py",
      "Sliding-window IP rate limiter (15 analyses/hour/IP)",
    ],
    codeRef: "lib/pii.ts · backend/app/services/guardrails.py",
  },
  {
    id: "rubrics",
    step: "03",
    title: "6-Archetype Rubric Deck",
    subtitle: "Domain-specific missing-decision checklists + vague-word lexicon.",
    modelPart: "Stage 03 · Brass-Rod Cradle & 6 Tabbed Rubric Cards (Active Lifted)",
    description:
      "Each inquiry is classified into one of six archetypes (Marketing Site, Web App/SaaS, E-Commerce, UI/UX Design, Mobile App, or General) with manual override. A curated 45-term lexicon scans for subjective, scope-hiding, temporal, and Hinglish urgency words.",
    highlights: [
      "6–8 high-impact decision keys per project archetype",
      "45-term lexicon backfills vague phrases missed by the model",
      "Manual override creates an immutable reclassified revision",
    ],
    codeRef: "backend/app/data/rubrics.json · vague_lexicon.json",
  },
  {
    id: "extractor",
    step: "04",
    title: "Schema-Locked Extraction Core",
    subtitle: "Semantic extraction only — zero tools, store=False.",
    modelPart: "Stage 04 · Triple-Ring Armillary, Glass Core & Tethered Schema Nodes",
    description:
      "BriefReady calls the official google-genai Interactions API (gemini-3.8-flash) with a strict Pydantic JSON schema, store=False, and zero tool or database privileges. Non-project inputs trigger a graceful guard instead of inventing a brief.",
    highlights: [
      "Explicit instruction: copy every quote verbatim from client text",
      "Non-project guard stops recipes, essays, or general chatter",
      "Paid-tier disclosure: inputs excluded from model training",
    ],
    codeRef: "backend/app/services/extractor.py",
  },
  {
    id: "verifier",
    step: "05",
    title: "Deterministic 3-Tier Quote Verifier",
    subtitle: "Three calibrated gates + a Quarantine Tray for unverified claims.",
    modelPart: "Stage 05 · Micrometer Arches (Exact/Normalized/Fuzzy) & Quarantine Bin",
    description:
      "Every extracted quote must pass Python verification against the raw message: Tier 1 exact substring, Tier 2 whitespace/smart-quote normalized regex mapped to raw offsets, or Tier 3 bounded fuzzy (>= 0.92). Anything failing all three tiers is quarantined and never displayed as verified.",
    highlights: [
      "Enforces invariant raw_text[start:end] == verified_quote",
      "Fast anchor-indexed lookup (< 250ms on 15,000-char text)",
      "Unicode-safe code-point slicing preserves Hinglish & emoji offsets",
    ],
    codeRef: "backend/app/services/verifier.py · lib/spanSlicer.ts",
  },
  {
    id: "assembler",
    step: "06",
    title: "Confirmed-Only Brief & Scorer",
    subtitle: "Programmatic To be confirmed slots + weighted Top 7 questions.",
    modelPart: "Stage 06 · Proof Clipboard & Brass-Capped S/C/T/B Priority Bars",
    description:
      "Python compiles the editable brief strictly from verified Confirmed items and writes the literal marker \"To be confirmed\" into every open rubric slot. Candidate questions are scored deterministically and capped at 7 to avoid client intake fatigue.",
    highlights: [
      "Formula: PriorityScore = 0.35·S + 0.25·C + 0.20·T + 0.20·B",
      "Editable brief fields and deliverables checklist with source links",
      "Zero synthetic confidence percentages anywhere in the schema",
    ],
    codeRef: "backend/app/services/assembler.py",
  },
  {
    id: "output",
    step: "07",
    title: "Multi-Turn Reconciliation & Output",
    subtitle: "Immutable v1 → v2+ diffs, Quote A/B conflicts, and ready-to-copy exports.",
    modelPart: "Stage 07 · v1/v2 Hardcover Folios, Contradiction Bridge & Export Keycaps",
    description:
      "Paste a client's follow-up reply to generate an immutable next version highlighting Resolved, Contradicted, and Still open items. Dual-quote contradiction bridges verify both spans across messages. Export manually with Friendly, Concise, or Formal tone plus your account signature.",
    highlights: [
      "One-click copy for Email, WhatsApp, or Markdown + Print/PDF view",
      "Firebase Storage (7-day expiry) + browser IndexedDB local history",
      "Ephemeral Mode writes zero cloud objects and zero local records",
    ],
    codeRef: "backend/app/services/reconciler.py · lib/formatters.ts",
  },
];

export default function VisualsPage() {
  const sectionRefs = useRef<Array<HTMLElement | null>>([]);
  const [stageProgress, setStageProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    function updateFromScroll() {
      const midY = window.innerHeight * 0.48;
      const centers = sectionRefs.current.map((el) => {
        if (!el) return 0;
        const rect = el.getBoundingClientRect();
        return rect.top + rect.height * 0.5;
      });
      if (centers.length < 2) return;

      if (midY <= centers[0]) {
        setStageProgress(0);
        setActiveIndex(0);
        return;
      }
      const lastIdx = centers.length - 1;
      if (midY >= centers[lastIdx]) {
        setStageProgress(lastIdx);
        setActiveIndex(lastIdx);
        return;
      }
      for (let i = 0; i < lastIdx; i++) {
        const c0 = centers[i];
        const c1 = centers[i + 1];
        if (midY >= c0 && midY <= c1) {
          const frac = (midY - c0) / Math.max(1, c1 - c0);
          const progress = i + frac;
          setStageProgress(progress);
          setActiveIndex(Math.round(progress));
          return;
        }
      }
    }

    updateFromScroll();
    window.addEventListener("scroll", updateFromScroll, { passive: true });
    window.addEventListener("resize", updateFromScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateFromScroll);
      window.removeEventListener("resize", updateFromScroll);
    };
  }, []);

  function jumpToStage(idx: number) {
    setResetSignal((n) => n + 1);
    const el = sectionRefs.current[idx];
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      {/* Dedicated LEFT 62% stationary 3D model column — ZERO overlap with text */}
      <div
        className="sticky top-14 z-10 h-[44vh] w-full shrink-0 border-b lg:h-[calc(100vh-3.5rem)] lg:w-[62%] lg:self-start lg:border-r lg:border-b-0"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <PipelineVisualScene
          stageProgress={stageProgress}
          activeIndex={activeIndex}
          resetSignal={resetSignal}
        />

        {/* Bottom stage scrubber strictly inside the 3D viewport column */}
        <div className="no-print pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3 sm:p-4">
          <div
            className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-[12px] border p-1"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-hairline)",
              boxShadow: "var(--shadow-soft)",
            }}
            role="tablist"
            aria-label="Pipeline stages"
          >
            {STAGES.map((stage, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => jumpToStage(idx)}
                  className="shrink-0 rounded-[8px] px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? "var(--accent-soft)" : "transparent",
                    color: active ? "var(--accent)" : "var(--text-secondary)",
                  }}
                >
                  {stage.step} {stage.id === "overview" ? "Overview" : stage.id.charAt(0).toUpperCase() + stage.id.slice(1)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dedicated RIGHT 38% scrolling editorial narrative column */}
      <div className="w-full px-4 py-6 sm:px-6 lg:w-[38%] lg:px-8 lg:py-0">
        {STAGES.map((stage, idx) => (
          <section
            key={stage.id}
            id={`stage-${stage.id}`}
            ref={(el) => {
              sectionRefs.current[idx] = el;
            }}
            className="flex items-center py-6 lg:min-h-[calc(100vh-3.5rem)] lg:py-12"
          >
            <article className="proof-panel w-full p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-[6px] px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--accent)",
                  }}
                >
                  Stage {stage.step} / {String(STAGE_TARGETS.length - 1).padStart(2, "0")}
                </span>
                <span
                  className="truncate font-mono text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {stage.codeRef.split("·")[0].trim()}
                </span>
              </div>

              <h1
                className="font-display mt-3 text-[28px] leading-[1.15] font-normal tracking-[-0.015em] sm:text-[32px]"
                style={{ color: "var(--text-primary)" }}
              >
                {stage.title}
              </h1>
              <p className="mt-1.5 text-[14px] font-medium" style={{ color: "var(--accent)" }}>
                {stage.subtitle}
              </p>

              <p
                className="mt-3 text-[14px] leading-[1.65]"
                style={{ color: "var(--text-secondary)" }}
              >
                {stage.description}
              </p>

              <div
                className="quote-rule mt-4 text-[12px]"
                style={{ color: "var(--text-muted)" }}
              >
                <p className="font-medium" style={{ color: "var(--text-secondary)" }}>
                  3D component
                </p>
                <p className="mt-0.5">{stage.modelPart}</p>
              </div>

              <ul
                className="mt-4 space-y-1.5 text-[13px] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {stage.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: "var(--accent)" }}
                      aria-hidden="true"
                    />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {idx < STAGES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => jumpToStage(idx + 1)}
                    className="btn-secondary inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium"
                  >
                    <span>Next: {STAGES[idx + 1].title}</span>
                    <ArrowDown size={14} strokeWidth={1.5} />
                  </button>
                ) : (
                  <Link
                    href="/login?next=%2Fdashboard%2Fanalyze"
                    className="btn-primary inline-flex h-9 items-center gap-1.5 px-4 text-[13px] font-medium"
                  >
                    <span>Try the live analyzer</span>
                    <ArrowRight size={14} strokeWidth={1.5} />
                  </Link>
                )}
              </div>
            </article>
          </section>
        ))}
      </div>
    </div>
  );
}
