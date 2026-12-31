"use client";

import React, { useMemo, useState } from "react";
import { Check, Clock, Copy, Cpu, DollarSign, FileText, Mail, MessageCircle } from "lucide-react";
import {
  formatEmailCopy,
  formatMarkdownBrief,
  formatWhatsAppCopy,
  getComplexityScore,
  getImpactExplanations,
  getPriorityTier,
  pickQuestionText,
} from "@/lib/formatters";
import { useAuth } from "@/lib/authContext";
import { useSettings } from "@/lib/settings";
import type { AnalysisVersion, PriorityTier, QuestionTone, SessionResponse } from "@/lib/types";

interface QuestionsPaneProps {
  session: SessionResponse;
  version: AnalysisVersion;
}

type SortKey = "priority" | "cost" | "timeline" | "complexity";

const TONES: Array<{ value: QuestionTone; label: string }> = [
  { value: "friendly", label: "Friendly" },
  { value: "concise", label: "Concise" },
  { value: "formal", label: "Formal" },
];

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "priority", label: "Overall priority" },
  { value: "cost", label: "Cost impact" },
  { value: "timeline", label: "Timeline impact" },
  { value: "complexity", label: "Complexity" },
];

function tierStyle(tier: PriorityTier): React.CSSProperties {
  if (tier === "critical") {
    return {
      backgroundColor: "var(--contradiction-bg)",
      borderColor: "var(--contradiction-border)",
      color: "var(--contradiction-fg)",
    };
  }
  if (tier === "high") {
    return {
      backgroundColor: "var(--unclear-bg)",
      borderColor: "var(--unclear-border)",
      color: "var(--unclear-fg)",
    };
  }
  if (tier === "medium") {
    return {
      backgroundColor: "var(--accent-soft)",
      borderColor: "var(--border-hairline)",
      color: "var(--accent)",
    };
  }
  return {
    backgroundColor: "var(--bg-raised)",
    borderColor: "var(--border-hairline)",
    color: "var(--text-secondary)",
  };
}

function SeverityBar({ value }: { value: number }) {
  const clamped = Math.max(1, Math.min(5, Math.round(value)));
  const activeColor =
    clamped >= 4
      ? "var(--contradiction-fg)"
      : clamped === 3
      ? "var(--unclear-fg)"
      : "var(--confirmed-fg)";
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          className="h-1.5 w-3 rounded-[2px]"
          style={{
            backgroundColor: step <= clamped ? activeColor : "var(--bg-raised)",
          }}
        />
      ))}
    </span>
  );
}

export function QuestionsPane({ session, version }: QuestionsPaneProps) {
  const { settings } = useSettings();
  const { profile } = useAuth();
  const [toneOverride, setToneOverride] = useState<QuestionTone | null>(null);
  const tone = toneOverride ?? settings.default_tone;
  const [sortBy, setSortBy] = useState<SortKey>("priority");
  const [includeImpactNotes, setIncludeImpactNotes] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(version.questions.filter((q) => q.selected).map((q) => q.id))
  );
  const [copiedKey, setCopiedKey] = useState<"email" | "whatsapp" | "markdown" | null>(null);

  const sortedQuestions = useMemo(() => {
    const list = [...version.questions];
    list.sort((a, b) => {
      if (sortBy === "cost") {
        return b.impact_scores.cost - a.impact_scores.cost || b.priority_score - a.priority_score;
      }
      if (sortBy === "timeline") {
        return (
          b.impact_scores.timeline - a.impact_scores.timeline ||
          b.priority_score - a.priority_score
        );
      }
      if (sortBy === "complexity") {
        return (
          getComplexityScore(b) - getComplexityScore(a) || b.priority_score - a.priority_score
        );
      }
      return b.priority_score - a.priority_score;
    });
    return list;
  }, [version.questions, sortBy]);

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
        ? formatEmailCopy(session, tone, selectedIds, signature, includeImpactNotes)
        : mode === "whatsapp"
        ? formatWhatsAppCopy(session, tone, selectedIds, signature, includeImpactNotes)
        : formatMarkdownBrief(session, tone, selectedIds, includeImpactNotes);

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
      {/* Tone selector + sort + copy bar */}
      <div className="proof-card flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
              Top {version.questions.length} prioritized questions
            </h3>
            <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
              Ranked by scope, cost, timeline, blocker, and technical complexity (capped at 7).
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

        {/* Sort pills + include impact notes toggle */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sort questions by">
            <span className="mr-1 font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
              Sort:
            </span>
            {SORT_OPTIONS.map((opt) => {
              const active = sortBy === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSortBy(opt.value)}
                  aria-pressed={active}
                  className="rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? "var(--bg-raised)" : "transparent",
                    borderColor: active ? "var(--border-strong)" : "var(--border-hairline)",
                    color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
            <input
              type="checkbox"
              checked={includeImpactNotes}
              onChange={(e) => setIncludeImpactNotes(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[var(--accent)]"
            />
            <span>Include impact notes when copying</span>
          </label>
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
        {sortedQuestions.map((q, idx) => {
          const checked = selectedIds.has(q.id);
          const tier = getPriorityTier(q);
          const complexityScore = getComplexityScore(q);
          const explanations = getImpactExplanations(q);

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
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className="rounded-[6px] border px-2 py-0.5 text-[11px] font-medium capitalize"
                        style={tierStyle(tier)}
                      >
                        {tier}
                      </span>
                      <span
                        className="rounded-[6px] px-2 py-0.5 font-mono text-[12px] font-medium tabular-nums"
                        style={{
                          backgroundColor: "var(--bg-raised)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {q.priority_score.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Cost / Timeline / Technical Complexity breakdown */}
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <div
                      className="rounded-[10px] border p-2.5"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-hairline)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1 text-[11.5px] font-medium"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <DollarSign size={12} strokeWidth={1.6} style={{ color: "var(--accent)" }} />
                          Cost
                        </span>
                        <SeverityBar value={q.impact_scores.cost} />
                      </div>
                      <p className="mt-1.5 text-[12px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                        {explanations.cost}
                      </p>
                    </div>

                    <div
                      className="rounded-[10px] border p-2.5"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-hairline)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1 text-[11.5px] font-medium"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <Clock size={12} strokeWidth={1.6} style={{ color: "var(--accent)" }} />
                          Timeline
                        </span>
                        <SeverityBar value={q.impact_scores.timeline} />
                      </div>
                      <p className="mt-1.5 text-[12px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                        {explanations.timeline}
                      </p>
                    </div>

                    <div
                      className="rounded-[10px] border p-2.5"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-hairline)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1 text-[11.5px] font-medium"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <Cpu size={12} strokeWidth={1.6} style={{ color: "var(--accent)" }} />
                          Complexity
                        </span>
                        <SeverityBar value={complexityScore} />
                      </div>
                      <p className="mt-1.5 text-[12px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                        {explanations.complexity}
                      </p>
                    </div>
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
