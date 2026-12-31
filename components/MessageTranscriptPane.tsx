"use client";

import React, { useEffect, useRef } from "react";
import { buildTextSegments, type SpanDescriptor } from "@/lib/spanSlicer";
import type { ActiveHighlight, AnalysisVersion, MessageRecord } from "@/lib/types";

interface MessageTranscriptPaneProps {
  messages: MessageRecord[];
  version: AnalysisVersion;
  activeHighlight: ActiveHighlight | null;
  onSelectHighlight: (h: ActiveHighlight) => void;
}

export function MessageTranscriptPane({
  messages,
  version,
  activeHighlight,
  onSelectHighlight,
}: MessageTranscriptPaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeHighlight || !containerRef.current) return;
    const selector = `[data-span-key="${activeHighlight.message_id}:${activeHighlight.start}:${activeHighlight.end}"]`;
    const el = containerRef.current.querySelector<HTMLElement>(selector);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeHighlight]);

  function spansForMessage(messageId: string): SpanDescriptor[] {
    const spans: SpanDescriptor[] = [];
    for (const c of version.confirmed) {
      if (c.span.message_id === messageId) {
        spans.push({
          start: c.span.start,
          end: c.span.end,
          kind: "confirmed",
          item_id: c.id,
        });
      }
    }
    for (const u of version.unclear) {
      if (u.span.message_id === messageId) {
        spans.push({
          start: u.span.start,
          end: u.span.end,
          kind: "unclear",
          item_id: u.id,
        });
      }
    }
    for (const ct of version.contradictions) {
      if (ct.span_a.message_id === messageId) {
        spans.push({
          start: ct.span_a.start,
          end: ct.span_a.end,
          kind: "contradiction",
          item_id: ct.id,
        });
      }
      if (ct.span_b.message_id === messageId) {
        spans.push({
          start: ct.span_b.start,
          end: ct.span_b.end,
          kind: "contradiction",
          item_id: ct.id,
        });
      }
    }
    return spans;
  }

  return (
    <section
      ref={containerRef}
      className="proof-panel flex flex-col gap-4 p-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto"
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div>
          <h2 className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
            Immutable client transcript
          </h2>
          <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            Click any highlighted phrase to focus its audit card.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span
            className="rounded-[6px] px-2 py-0.5 font-medium"
            style={{ backgroundColor: "var(--confirmed-bg)", color: "var(--confirmed-fg)" }}
          >
            Confirmed
          </span>
          <span
            className="rounded-[6px] px-2 py-0.5 font-medium"
            style={{ backgroundColor: "var(--unclear-bg)", color: "var(--unclear-fg)" }}
          >
            Unclear
          </span>
          {version.contradictions.length > 0 && (
            <span
              className="rounded-[6px] px-2 py-0.5 font-medium"
              style={{
                backgroundColor: "var(--contradiction-bg)",
                color: "var(--contradiction-fg)",
              }}
            >
              Conflict
            </span>
          )}
        </div>
      </div>

      {messages.map((msg) => {
        const segments = buildTextSegments(msg.raw_text, spansForMessage(msg.message_id));
        const roleLabel =
          msg.role === "initial_request" ? "Initial request" : "Client reply";

        return (
          <article
            key={msg.message_id}
            className="rounded-[12px] border p-4"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-hairline)",
            }}
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>
                Message {msg.index} — {roleLabel}
                {msg.redacted ? " (PII masked)" : ""}
              </span>
              <span
                className="font-mono text-[11px] tabular-nums"
                style={{ color: "var(--text-muted)" }}
              >
                {msg.message_id}
              </span>
            </div>

            <p
              className="whitespace-pre-wrap text-[15px] leading-[1.7]"
              style={{ color: "var(--text-primary)" }}
            >
              {segments.map((seg, idx) => {
                if (!seg.highlight) {
                  return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
                }
                const sp = seg.highlight;
                const isActive =
                  activeHighlight?.message_id === msg.message_id &&
                  activeHighlight.start === sp.start &&
                  activeHighlight.end === sp.end;
                const markClass =
                  sp.kind === "confirmed"
                    ? "mark-confirmed"
                    : sp.kind === "unclear"
                    ? "mark-unclear"
                    : "mark-contradiction";

                return (
                  <button
                    key={idx}
                    type="button"
                    data-span-key={`${msg.message_id}:${sp.start}:${sp.end}`}
                    onClick={() =>
                      onSelectHighlight({
                        message_id: msg.message_id,
                        start: sp.start,
                        end: sp.end,
                        kind: sp.kind,
                        item_id: sp.item_id,
                      })
                    }
                    className={`${markClass} cursor-pointer text-left ${
                      isActive ? "mark-active" : ""
                    }`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </p>
          </article>
        );
      })}
    </section>
  );
}
