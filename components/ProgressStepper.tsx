"use client";

import React from "react";
import { Check, Loader2 } from "lucide-react";

const STAGES = [
  "Pre-scanning PII & vague terms",
  "Classifying archetype & extracting claims",
  "Verifying exact quote offsets in Python",
  "Compiling Confirmed-Only brief & ranking questions",
];

export function ProgressStepper({ activeStage }: { activeStage: number }) {
  return (
    <section
      aria-live="polite"
      className="proof-panel p-6 sm:p-8"
    >
      <p className="font-mono text-[12px]" style={{ color: "var(--accent)" }}>
        Auditing request
      </p>
      <h2
        className="font-display mt-1 text-[26px] font-normal"
        style={{ color: "var(--text-primary)" }}
      >
        Running deterministic verification pipeline
      </h2>

      <ol className="mt-6 flex flex-col gap-3">
        {STAGES.map((label, idx) => {
          const done = idx < activeStage;
          const current = idx === activeStage;
          return (
            <li
              key={label}
              className="flex items-center gap-3 rounded-[12px] border px-4 py-3 text-[14px]"
              style={{
                backgroundColor: current
                  ? "var(--accent-soft)"
                  : done
                  ? "var(--confirmed-bg)"
                  : "var(--bg-canvas)",
                borderColor: current
                  ? "var(--accent)"
                  : done
                  ? "var(--confirmed-border)"
                  : "var(--border-hairline)",
                color: current
                  ? "var(--text-primary)"
                  : done
                  ? "var(--confirmed-fg)"
                  : "var(--text-muted)",
              }}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                {done ? (
                  <Check size={15} strokeWidth={1.75} />
                ) : current ? (
                  <Loader2 size={15} strokeWidth={1.75} className="animate-spin" />
                ) : (
                  <span className="font-mono text-[12px] tabular-nums">{idx + 1}</span>
                )}
              </span>
              <span className={current ? "font-medium" : ""}>{label}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
