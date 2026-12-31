"use client";

import React, { useMemo, useState } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { maskClientPii, scanClientPii } from "@/lib/pii";
import { SAMPLE_INQUIRIES } from "@/lib/samples";
import { PROJECT_TYPE_OPTIONS, type ProjectType } from "@/lib/types";

const MAX_CHARS = 15000;

interface IntakePanelProps {
  text: string;
  onTextChange: (next: string) => void;
  projectTypeOverride: ProjectType | "auto";
  onProjectTypeChange: (next: ProjectType | "auto") => void;
  ephemeral: boolean;
  onEphemeralChange: (next: boolean) => void;
  autoMaskPii: boolean;
  submitting: boolean;
  error: string | null;
  onSubmit: (maskPiiApplied: boolean) => void;
}

export function IntakePanel({
  text,
  onTextChange,
  projectTypeOverride,
  onProjectTypeChange,
  ephemeral,
  onEphemeralChange,
  autoMaskPii,
  submitting,
  error,
  onSubmit,
}: IntakePanelProps) {
  const [maskedManually, setMaskedManually] = useState(false);

  const piiFindings = useMemo(() => scanClientPii(text), [text]);
  const charCount = text.length;
  const overLimit = charCount > MAX_CHARS;
  const canSubmit = text.trim().length > 0 && !overLimit && !submitting;

  function handleMaskNow() {
    const { masked } = maskClientPii(text);
    onTextChange(masked);
    setMaskedManually(true);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canSubmit) {
      e.preventDefault();
      onSubmit(maskedManually || (autoMaskPii && piiFindings.length > 0));
    }
  }

  function handleApplySample(sampleText: string, suggestedType: ProjectType) {
    onTextChange(sampleText);
    onProjectTypeChange(suggestedType);
    setMaskedManually(false);
  }

  return (
    <section className="proof-panel p-5 sm:p-7">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1
            className="font-display text-[32px] leading-tight font-normal tracking-[-0.015em]"
            style={{ color: "var(--text-primary)" }}
          >
            Analyze a client brief
          </h1>
          <p className="mt-1.5 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Paste a raw email, WhatsApp DM, or lead inquiry. BriefReady cites exact quotes without inventing scope.
          </p>
        </div>

        <span
          className="font-mono text-[12px] tabular-nums"
          style={{
            color: overLimit ? "var(--contradiction-fg)" : "var(--text-muted)",
          }}
        >
          {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
        </span>
      </div>

      {/* Pre-paste privacy notice */}
      <div
        className="mb-4 flex items-center gap-2 rounded-[10px] border px-3.5 py-2.5 text-[13px]"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-hairline)",
          color: "var(--text-secondary)",
        }}
      >
        <ShieldCheck size={16} strokeWidth={1.5} className="shrink-0" style={{ color: "var(--confirmed-fg)" }} />
        <span>
          Avoid pasting passwords or private contracts. Emails, phones, and API keys are flagged locally before analysis.
        </span>
      </div>

      {/* Sample pills */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
          Load sample:
        </span>
        {SAMPLE_INQUIRIES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => handleApplySample(s.text, s.suggestedType)}
            className="btn-secondary px-3 py-1 text-[12px] font-medium"
          >
            {s.label}
          </button>
        ))}
      </div>

      <label htmlFor="client-inquiry-input" className="sr-only">
        Pasted client inquiry
      </label>
      <textarea
        id="client-inquiry-input"
        rows={8}
        value={text}
        onChange={(e) => {
          onTextChange(e.target.value);
          setMaskedManually(false);
        }}
        onKeyDown={handleKeyDown}
        placeholder='Paste an inquiry, e.g. "Build a modern website quickly."'
        className="w-full resize-y rounded-[12px] border p-4 text-[15px] leading-[1.6]"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: overLimit ? "var(--contradiction-fg)" : "var(--border-hairline)",
          color: "var(--text-primary)",
        }}
      />

      {/* Live PII Warning Banner */}
      {piiFindings.length > 0 && (
        <div
          className="mt-3 flex flex-col justify-between gap-3 rounded-[12px] border px-4 py-3 text-[13px] sm:flex-row sm:items-center"
          style={{
            backgroundColor: "var(--unclear-bg)",
            borderColor: "var(--unclear-border)",
            color: "var(--unclear-fg)",
          }}
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">
                {piiFindings.length} sensitive item{piiFindings.length === 1 ? "" : "s"} detected locally (
                {piiFindings.map((f) => f.placeholder).join(", ")})
              </p>
              <p className="mt-0.5 text-[12px]">
                {autoMaskPii
                  ? "Auto-mask PII is enabled in Settings and will redact on submit."
                  : "Mask them now so raw contact details stay out of the API request."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleMaskNow}
            className="btn-secondary shrink-0 px-3 py-1.5 text-[12px] font-medium"
          >
            Mask PII now
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-[10px] border px-4 py-3 text-[13px]"
          style={{
            backgroundColor: "var(--contradiction-bg)",
            borderColor: "var(--contradiction-border)",
            color: "var(--contradiction-fg)",
          }}
        >
          {error}
        </div>
      )}

      {/* Controls row */}
      <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label
              htmlFor="archetype-select"
              className="text-[13px]"
              style={{ color: "var(--text-secondary)" }}
            >
              Project type
            </label>
            <CustomSelect
              id="archetype-select"
              value={projectTypeOverride}
              options={[
                { value: "auto", label: "Auto-detect" },
                ...PROJECT_TYPE_OPTIONS,
              ]}
              onChange={(val) => onProjectTypeChange(val as ProjectType | "auto")}
              minWidthClass="min-w-[172px]"
              size="sm"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            <input
              type="checkbox"
              checked={ephemeral}
              onChange={(e) => onEphemeralChange(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            <span>Ephemeral Mode (Do Not Save)</span>
          </label>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-[12px] sm:inline" style={{ color: "var(--text-muted)" }}>
            ⌘↵ to analyze
          </span>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => onSubmit(maskedManually || (autoMaskPii && piiFindings.length > 0))}
            className="btn-primary h-10 px-5 text-[14px] font-medium"
          >
            {submitting ? "Auditing..." : "Analyze request"}
          </button>
        </div>
      </div>
    </section>
  );
}
