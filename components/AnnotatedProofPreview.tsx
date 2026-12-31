"use client";

import React, { useState } from "react";
import { CheckCircle2, HelpCircle, MinusCircle } from "lucide-react";

type FocusKey = "modern" | "website" | "quickly" | null;

const CALLOUTS: Record<
  Exclude<FocusKey, null>,
  { label: string; kind: string; offset: string; note: string; ruleClass: string; color: string }
> = {
  modern: {
    label: "Unclear — Visual direction",
    kind: "Subjective / Lexical",
    offset: "msg_1 · 8–14",
    note: "Ask for 2–3 reference sites, brand kit status, and motion expectations.",
    ruleClass: "quote-rule-unclear",
    color: "var(--unclear-fg)",
  },
  website: {
    label: "Confirmed — Deliverable type",
    kind: "Verified verbatim span",
    offset: "msg_1 · 15–22",
    note: "Included in Confirmed-Only brief. Page count and features stay To be confirmed.",
    ruleClass: "quote-rule-confirmed",
    color: "var(--confirmed-fg)",
  },
  quickly: {
    label: "Unclear — Delivery timeline",
    kind: "Temporal vagueness",
    offset: "msg_1 · 23–30",
    note: "Clarify exact launch date, timezone, and any fixed demo or event deadline.",
    ruleClass: "quote-rule-unclear",
    color: "var(--unclear-fg)",
  },
};

export function AnnotatedProofPreview() {
  const [active, setActive] = useState<FocusKey>("modern");
  const current = active ? CALLOUTS[active] : CALLOUTS.modern;

  return (
    <div className="proof-panel p-5 sm:p-6">
      <div
        className="mb-4 flex items-center justify-between border-b pb-3"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <span className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
          Annotated proof sheet
        </span>
        <span
          className="rounded-[6px] px-2 py-0.5 font-mono text-[11px] tabular-nums"
          style={{ backgroundColor: "var(--bg-raised)", color: "var(--text-muted)" }}
        >
          msg_1 · 31 chars
        </span>
      </div>

      {/* Original client quote rendered with tactile pastel marks */}
      <div
        className="rounded-[12px] border p-4 sm:p-5"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <p className="mb-2 text-[12px]" style={{ color: "var(--text-muted)" }}>
          Original client message (immutable)
        </p>
        <p className="font-display text-[24px] leading-snug sm:text-[26px]" style={{ color: "var(--text-primary)" }}>
          &ldquo;Build a{" "}
          <button
            type="button"
            onClick={() => setActive("modern")}
            className={`mark-unclear cursor-pointer transition-opacity ${
              active === "modern" ? "mark-active" : "opacity-90 hover:opacity-100"
            }`}
          >
            modern
          </button>{" "}
          <button
            type="button"
            onClick={() => setActive("website")}
            className={`mark-confirmed cursor-pointer transition-opacity ${
              active === "website" ? "mark-active" : "opacity-90 hover:opacity-100"
            }`}
          >
            website
          </button>{" "}
          <button
            type="button"
            onClick={() => setActive("quickly")}
            className={`mark-unclear cursor-pointer transition-opacity ${
              active === "quickly" ? "mark-active" : "opacity-90 hover:opacity-100"
            }`}
          >
            quickly
          </button>
          .&rdquo;
        </p>
        <p className="mt-3 text-[12px]" style={{ color: "var(--text-muted)" }}>
          Select any highlighted word to inspect its margin callout.
        </p>
      </div>

      {/* Active signature left-rule margin callout */}
      <div
        className={`mt-4 rounded-[12px] border p-4 ${current.ruleClass}`}
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[14px] font-medium" style={{ color: current.color }}>
            {current.label}
          </span>
          <span
            className="rounded-[6px] px-2 py-0.5 font-mono text-[11px] tabular-nums"
            style={{ backgroundColor: "var(--bg-raised)", color: "var(--text-muted)" }}
          >
            {current.offset}
          </span>
        </div>
        <p className="mt-1 text-[13px]" style={{ color: "var(--text-muted)" }}>
          {current.kind}
        </p>
        <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {current.note}
        </p>
      </div>

      {/* Summary rows showing Confirmed / Unclear / Missing separation */}
      <div className="mt-4 grid gap-2">
        <div
          className="flex items-center justify-between rounded-[10px] px-3 py-2 text-[13px]"
          style={{ backgroundColor: "var(--confirmed-bg)", color: "var(--confirmed-fg)" }}
        >
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 size={15} strokeWidth={1.5} />
            Website build
          </span>
          <span className="font-mono text-[11px] tabular-nums">Confirmed</span>
        </div>
        <div
          className="flex items-center justify-between rounded-[10px] px-3 py-2 text-[13px]"
          style={{ backgroundColor: "var(--unclear-bg)", color: "var(--unclear-fg)" }}
        >
          <span className="flex items-center gap-2 font-medium">
            <HelpCircle size={15} strokeWidth={1.5} />
            &ldquo;modern&rdquo;, &ldquo;quickly&rdquo;
          </span>
          <span className="font-mono text-[11px] tabular-nums">Unclear</span>
        </div>
        <div
          className="flex items-center justify-between rounded-[10px] px-3 py-2 text-[13px]"
          style={{ backgroundColor: "var(--missing-bg)", color: "var(--missing-fg)" }}
        >
          <span className="flex items-center gap-2 font-medium">
            <MinusCircle size={15} strokeWidth={1.5} />
            Page count, content owner
          </span>
          <span className="font-mono text-[11px] tabular-nums">To be confirmed</span>
        </div>
      </div>
    </div>
  );
}
