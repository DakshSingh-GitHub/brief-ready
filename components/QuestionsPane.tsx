"use client";

import React, { useState } from "react";
import { Check, Copy, Mail, MessageCircle, FileText } from "lucide-react";
import {
  formatEmailCopy,
  formatMarkdownBrief,
  formatWhatsAppCopy,
  pickQuestionText,
} from "@/lib/formatters";
import { useAuth } from "@/lib/authContext";
import { useSettings } from "@/lib/settings";
import type { AnalysisVersion, QuestionTone, SessionResponse } from "@/lib/types";

interface QuestionsPaneProps {
  session: SessionResponse;
  version: AnalysisVersion;
}

const TONES: Array<{ value: QuestionTone; label: string }> = [
  { value: "friendly", label: "Friendly" },
  { value: "concise", label: "Concise" },
  { value: "formal", label: "Formal" },
];

export function QuestionsPane({ session, version }: QuestionsPaneProps) {
  const { settings } = useSettings();
  const { profile } = useAuth();
  const [toneOverride, setToneOverride] = useState<QuestionTone | null>(null);
  const tone = toneOverride ?? settings.default_tone;
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(version.questions.filter((q) => q.selected).map((q) => q.id))
  );
  const [copiedKey, setCopiedKey] = useState<"email" | "whatsapp" | "markdown" | null>(null);

  function toggleQuestion(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleCopy(mode: "email" | "whatsapp" | "markdown") {
    const signature = profile?.default_signature || undefined;
    const text =
      mode === "email"
        ? formatEmailCopy(session, tone, selectedIds, signature)
        : mode === "whatsapp"
        ? formatWhatsAppCopy(session, tone, selectedIds, signature)
        : formatMarkdownBrief(session, tone, selectedIds);

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiedKey(mode);
    setTimeout(() => setCopiedKey(null), 2200);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Tone selector + copy bar */}
      <div className="proof-card flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
              Top {version.questions.length} prioritized questions
            </h3>
            <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
              Ranked via 0.35S + 0.25C + 0.20T + 0.20B (capped at 7 to avoid intake fatigue).
            </p>
          </div>

          <div
            role="group"
            aria-label="Message tone"
            className="flex items-center gap-1 rounded-[10px] border p-0.5"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-hairline)",
            }}
          >
            {TONES.map((t) => {
              const active = tone === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setToneOverride(t.value)}
                  aria-pressed={active}
                  className="rounded-[8px] px-3 py-1 text-[13px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? "var(--accent-soft)" : "transparent",
                    color: active ? "var(--accent)" : "var(--text-secondary)",
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy("email")}
            disabled={selectedIds.size === 0}
            className="btn-primary inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium"
          >
            {copiedKey === "email" ? (
              <Check size={14} strokeWidth={1.75} />
            ) : (
              <Mail size={14} strokeWidth={1.5} />
            )}
            <span>{copiedKey === "email" ? "Copied email" : "Copy for Email"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopy("whatsapp")}
            disabled={selectedIds.size === 0}
            className="btn-secondary inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium"
          >
            {copiedKey === "whatsapp" ? (
              <Check size={14} strokeWidth={1.75} />
            ) : (
              <MessageCircle size={14} strokeWidth={1.5} />
            )}
            <span>{copiedKey === "whatsapp" ? "Copied WhatsApp" : "Copy for WhatsApp"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopy("markdown")}
            className="btn-secondary inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium"
          >
            {copiedKey === "markdown" ? (
              <Check size={14} strokeWidth={1.75} />
            ) : (
              <FileText size={14} strokeWidth={1.5} />
            )}
            <span>{copiedKey === "markdown" ? "Copied Markdown" : "Copy Markdown Brief"}</span>
          </button>
        </div>

        {profile?.default_signature?.trim() ? (
          <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            Account signature will be appended to Email and WhatsApp copies.
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-[12px]" style={{ color: "var(--text-muted)" }}>
            <Copy size={12} strokeWidth={1.5} />
            Manual copy only — nothing is ever auto-sent.
          </p>
        )}
      </div>

      {/* Ranked question cards */}
      <ol className="flex flex-col gap-3">
        {version.questions.map((q, idx) => {
          const checked = selectedIds.has(q.id);
          return (
            <li
              key={q.id}
              className="proof-card p-4"
              style={{ opacity: checked ? 1 : 0.65 }}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleQuestion(q.id)}
                  aria-label={`Include question ${idx + 1}`}
                  className="mt-1 h-4 w-4 shrink-0 rounded accent-[var(--accent)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p
                      className="text-[15px] leading-snug font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {idx + 1}. {pickQuestionText(q, tone)}
                    </p>
                    <span
                      className="shrink-0 rounded-[6px] px-2 py-0.5 font-mono text-[12px] font-medium tabular-nums"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent)",
                      }}
                    >
                      {q.priority_score.toFixed(2)}
                    </span>
                  </div>

                  <p className="mt-2 text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {q.why_it_matters}
                  </p>

                  <div
                    className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <span className="rounded-[6px] px-1.5 py-0.5" style={{ backgroundColor: "var(--bg-raised)" }}>
                      S {q.impact_scores.scope}
                    </span>
                    <span className="rounded-[6px] px-1.5 py-0.5" style={{ backgroundColor: "var(--bg-raised)" }}>
                      C {q.impact_scores.cost}
                    </span>
                    <span className="rounded-[6px] px-1.5 py-0.5" style={{ backgroundColor: "var(--bg-raised)" }}>
                      T {q.impact_scores.timeline}
                    </span>
                    <span className="rounded-[6px] px-1.5 py-0.5" style={{ backgroundColor: "var(--bg-raised)" }}>
                      B {q.impact_scores.blocker}
                    </span>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
