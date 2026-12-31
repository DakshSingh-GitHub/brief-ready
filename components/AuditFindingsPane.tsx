"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, ShieldAlert } from "lucide-react";
import { ContradictionCard } from "@/components/ContradictionCard";
import type { ActiveHighlight, AnalysisVersion, DiffStatus } from "@/lib/types";

interface AuditFindingsPaneProps {
  version: AnalysisVersion;
  activeHighlight: ActiveHighlight | null;
  onSelectSpan: (h: ActiveHighlight) => void;
}

function DiffBadge({ status }: { status?: DiffStatus | null }) {
  if (!status || status === "unchanged") return null;
  const styles: Record<string, { bg: string; fg: string; label: string }> = {
    resolved: { bg: "var(--confirmed-bg)", fg: "var(--confirmed-fg)", label: "Resolved" },
    contradicted: {
      bg: "var(--contradiction-bg)",
      fg: "var(--contradiction-fg)",
      label: "Contradicted",
    },
    still_open: { bg: "var(--missing-bg)", fg: "var(--missing-fg)", label: "Still open" },
    added: { bg: "var(--accent-soft)", fg: "var(--accent)", label: "New" },
  };
  const s = styles[status];
  if (!s) return null;
  return (
    <span
      className="rounded-[6px] px-2 py-0.5 font-mono text-[11px] font-medium"
      style={{ backgroundColor: s.bg, color: s.fg }}
    >
      {s.label}
    </span>
  );
}

export function AuditFindingsPane({
  version,
  activeHighlight,
  onSelectSpan,
}: AuditFindingsPaneProps) {
  const [showQuarantined, setShowQuarantined] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      {/* Contradictions (shown first when present) */}
      {version.contradictions.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-medium" style={{ color: "var(--contradiction-fg)" }}>
              Contradictions flagged
            </h3>
            <span
              className="font-mono text-[12px] tabular-nums"
              style={{ color: "var(--text-muted)" }}
            >
              {version.contradictions.length}
            </span>
          </div>
          {version.contradictions.map((ct) => (
            <ContradictionCard key={ct.id} item={ct} onSelectSpan={onSelectSpan} />
          ))}
        </section>
      )}

      {/* Confirmed */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-medium" style={{ color: "var(--confirmed-fg)" }}>
            Confirmed facts (verified quotes)
          </h3>
          <span
            className="font-mono text-[12px] tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            {version.confirmed.length}
          </span>
        </div>

        {version.confirmed.length === 0 ? (
          <p
            className="rounded-[12px] border border-dashed p-4 text-[13px]"
            style={{ borderColor: "var(--border-strong)", color: "var(--text-muted)" }}
          >
            No explicit, verifiable commitments found in the client text.
          </p>
        ) : (
          version.confirmed.map((item) => {
            const isActive =
              activeHighlight?.message_id === item.span.message_id &&
              activeHighlight.start === item.span.start &&
              activeHighlight.end === item.span.end;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onSelectSpan({
                    message_id: item.span.message_id,
                    start: item.span.start,
                    end: item.span.end,
                    kind: "confirmed",
                    item_id: item.id,
                  })
                }
                className="proof-card w-full p-4 text-left transition-colors"
                style={{
                  borderColor: isActive ? "var(--accent)" : "var(--border-hairline)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
                    {item.statement}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <DiffBadge status={item.diff_status} />
                    <span
                      className="rounded-[6px] px-2 py-0.5 text-[11px]"
                      style={{
                        backgroundColor: "var(--confirmed-bg)",
                        color: "var(--confirmed-fg)",
                      }}
                    >
                      {item.category}
                    </span>
                  </div>
                </div>

                {/* Signature editor's left-rule quotation bar + quiet mono offset */}
                <div className="quote-rule-confirmed mt-3">
                  <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                    &ldquo;{item.span.verified_quote}&rdquo;
                  </p>
                  <p
                    className="mt-1 font-mono text-[11px] tabular-nums"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {item.span.message_id} · {item.span.start}–{item.span.end} · {item.span.match_tier}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </section>

      {/* Unclear / Vague Terms */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-medium" style={{ color: "var(--unclear-fg)" }}>
            Unclear & vague wording
          </h3>
          <span
            className="font-mono text-[12px] tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            {version.unclear.length}
          </span>
        </div>

        {version.unclear.length === 0 ? (
          <p
            className="rounded-[12px] border border-dashed p-4 text-[13px]"
            style={{ borderColor: "var(--border-strong)", color: "var(--text-muted)" }}
          >
            No vague adjectives or ambiguous scope wording flagged.
          </p>
        ) : (
          version.unclear.map((item) => {
            const isActive =
              activeHighlight?.message_id === item.span.message_id &&
              activeHighlight.start === item.span.start &&
              activeHighlight.end === item.span.end;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onSelectSpan({
                    message_id: item.span.message_id,
                    start: item.span.start,
                    end: item.span.end,
                    kind: "unclear",
                    item_id: item.id,
                  })
                }
                className="proof-card w-full p-4 text-left transition-colors"
                style={{
                  borderColor: isActive ? "var(--accent)" : "var(--border-hairline)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
                    {item.topic}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <DiffBadge status={item.diff_status} />
                    <span
                      className="rounded-[6px] px-2 py-0.5 text-[11px]"
                      style={{
                        backgroundColor: "var(--unclear-bg)",
                        color: "var(--unclear-fg)",
                      }}
                    >
                      {item.ambiguity_type}
                    </span>
                  </div>
                </div>

                <div className="quote-rule-unclear mt-3">
                  <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                    &ldquo;{item.span.verified_quote}&rdquo;
                  </p>
                  <p
                    className="mt-1 font-mono text-[11px] tabular-nums"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {item.span.message_id} · {item.span.start}–{item.span.end} · {item.span.match_tier}
                  </p>
                </div>

                <div className="mt-3 grid gap-2 text-[13px] sm:grid-cols-2">
                  <div>
                    <p className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                      What client may mean
                    </p>
                    <p className="mt-0.5 leading-snug" style={{ color: "var(--text-secondary)" }}>
                      {item.why_unclear}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                      Builder risk
                    </p>
                    <p className="mt-0.5 leading-snug" style={{ color: "var(--text-secondary)" }}>
                      {item.builder_risk}
                    </p>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </section>

      {/* Missing rubric decisions */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-medium" style={{ color: "var(--missing-fg)" }}>
            Missing decisions ({version.project_type_label} rubric)
          </h3>
          <span
            className="font-mono text-[12px] tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            {version.missing.length}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {version.missing.map((m) => (
            <article
              key={m.id}
              className="rounded-[12px] border p-4"
              style={{
                backgroundColor: "var(--missing-bg)",
                borderColor: "var(--missing-border)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
                  {m.topic}
                </h4>
                <DiffBadge status={m.diff_status} />
              </div>
              <p className="mt-1 text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {m.why_missing_matters}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Collapsible Quarantine Audit Trail */}
      {version.quarantined.length > 0 && (
        <section
          className="rounded-[12px] border p-4"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <button
            type="button"
            onClick={() => setShowQuarantined((s) => !s)}
            className="flex w-full items-center justify-between text-left text-[13px] font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            <span className="flex items-center gap-2">
              <ShieldAlert size={15} strokeWidth={1.5} style={{ color: "var(--unclear-fg)" }} />
              {version.quarantined.length} unverified quote
              {version.quarantined.length === 1 ? "" : "s"} quarantined by Python verifier
            </span>
            {showQuarantined ? (
              <ChevronDown size={15} strokeWidth={1.5} />
            ) : (
              <ChevronRight size={15} strokeWidth={1.5} />
            )}
          </button>

          {showQuarantined && (
            <div className="mt-3 flex flex-col gap-2">
              {version.quarantined.map((q, idx) => (
                <div
                  key={idx}
                  className="rounded-[8px] border p-3 text-[12px]"
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-hairline)",
                  }}
                >
                  <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                    [{q.item_type}] {q.statement_or_topic}
                  </p>
                  <p className="mt-1 font-mono" style={{ color: "var(--text-muted)" }}>
                    Attempted: &ldquo;{q.attempted_quote}&rdquo;
                  </p>
                  <p className="mt-0.5" style={{ color: "var(--text-secondary)" }}>
                    {q.reason}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
