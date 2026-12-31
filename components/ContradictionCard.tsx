"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import type { ActiveHighlight, ContradictionItem } from "@/lib/types";

interface ContradictionCardProps {
  item: ContradictionItem;
  onSelectSpan: (h: ActiveHighlight) => void;
}

export function ContradictionCard({ item, onSelectSpan }: ContradictionCardProps) {
  return (
    <article
      className="rounded-[14px] border p-4"
      style={{
        backgroundColor: "var(--contradiction-bg)",
        borderColor: "var(--contradiction-border)",
      }}
    >
      <div className="flex items-center gap-2">
        <AlertTriangle size={15} strokeWidth={1.5} style={{ color: "var(--contradiction-fg)" }} />
        <h4 className="text-[14px] font-medium" style={{ color: "var(--contradiction-fg)" }}>
          {item.topic}
        </h4>
      </div>
      <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: "var(--text-primary)" }}>
        {item.explanation}
      </p>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() =>
            onSelectSpan({
              message_id: item.span_a.message_id,
              start: item.span_a.start,
              end: item.span_a.end,
              kind: "contradiction",
              item_id: item.id,
            })
          }
          className="quote-rule-contradiction rounded-[10px] border p-3 text-left transition-opacity hover:opacity-90"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <span className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
            <span>Quote A</span>
            <span>
              {item.span_a.message_id} · {item.span_a.start}–{item.span_a.end}
            </span>
          </span>
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-primary)" }}>
            &ldquo;{item.span_a.verified_quote}&rdquo;
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            onSelectSpan({
              message_id: item.span_b.message_id,
              start: item.span_b.start,
              end: item.span_b.end,
              kind: "contradiction",
              item_id: item.id,
            })
          }
          className="quote-rule-contradiction rounded-[10px] border p-3 text-left transition-opacity hover:opacity-90"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <span className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
            <span>Quote B</span>
            <span>
              {item.span_b.message_id} · {item.span_b.start}–{item.span_b.end}
            </span>
          </span>
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-primary)" }}>
            &ldquo;{item.span_b.verified_quote}&rdquo;
          </p>
        </button>
      </div>
    </article>
  );
}
