"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, FileSearch, Scale } from "lucide-react";
import { listAnalysisRecords } from "@/lib/historyDb";
import { SAMPLE_INQUIRIES } from "@/lib/samples";
import type { LocalHistoryRecord } from "@/lib/types";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function DashboardOverviewPage() {
  const [records, setRecords] = useState<LocalHistoryRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    listAnalysisRecords()
      .then((rows) => {
        setRecords(rows);
        setLoaded(true);
      })
      .catch(() => {
        setRecords([]);
        setLoaded(true);
      });
  }, []);

  const stats = useMemo(() => {
    let verifiedClaims = 0;
    let openTbcFields = 0;
    for (const r of records) {
      verifiedClaims += r.confirmed_count;
      openTbcFields += r.session.brief.fields.filter((f) => f.is_tbc).length;
    }
    return {
      savedAudits: records.length,
      verifiedClaims,
      openTbcFields,
    };
  }, [records]);

  const recent = records.slice(0, 4);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1
          className="font-display text-[34px] leading-tight font-normal tracking-[-0.015em]"
          style={{ color: "var(--text-primary)" }}
        >
          Dashboard
        </h1>
        <p className="mt-1.5 text-[15px]" style={{ color: "var(--text-secondary)" }}>
          Start a new client brief audit, revisit local saved analyses, or open manual scoping references.
        </p>
      </div>

      {/* Primary Action Card + 3 Compact Local Stat Cards */}
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="proof-panel flex flex-col justify-between gap-6 p-6 lg:col-span-7">
          <div>
            <h2
              className="font-display text-[24px] leading-snug font-normal"
              style={{ color: "var(--text-primary)" }}
            >
              Analyze a client message
            </h2>
            <p className="mt-2 max-w-[54ch] text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Paste a raw email or WhatsApp DM to separate verified facts from vague phrasing and missing decisions, with every quote anchored to exact offsets.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <div>
              <Link
                href="/dashboard/analyze"
                className="btn-primary inline-flex h-10 items-center gap-2 px-5 text-[14px] font-medium"
              >
                <FileSearch size={16} strokeWidth={1.5} />
                <span>Start New Audit</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                Try a sample:
              </span>
              {SAMPLE_INQUIRIES.map((s) => (
                <Link
                  key={s.id}
                  href={`/dashboard/analyze?sample=${encodeURIComponent(s.id)}`}
                  className="btn-secondary px-3 py-1 text-[12px] font-medium"
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
          <div className="proof-card flex items-center justify-between px-5 py-4">
            <span className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
              Saved audits
            </span>
            <span
              className="font-display text-[28px] leading-none font-normal tabular-nums"
              style={{ color: "var(--text-primary)" }}
            >
              {stats.savedAudits}
            </span>
          </div>
          <div className="proof-card flex items-center justify-between px-5 py-4">
            <span className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
              Verified claims
            </span>
            <span
              className="font-display text-[28px] leading-none font-normal tabular-nums"
              style={{ color: "var(--confirmed-fg)" }}
            >
              {stats.verifiedClaims}
            </span>
          </div>
          <div className="proof-card flex items-center justify-between px-5 py-4">
            <span className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
              Open TBC fields
            </span>
            <span
              className="font-display text-[28px] leading-none font-normal tabular-nums"
              style={{ color: "var(--unclear-fg)" }}
            >
              {stats.openTbcFields}
            </span>
          </div>
        </div>
      </div>

      {/* Recent Audits (2/3) + Reference Cards (1/3) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="proof-card p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
              Recent audits
            </h2>
            <Link
              href="/dashboard/history"
              className="text-[13px] font-medium hover:underline"
              style={{ color: "var(--accent)" }}
            >
              View all
            </Link>
          </div>

          {!loaded ? (
            <div className="h-32 rounded-[12px]" style={{ backgroundColor: "var(--bg-canvas)" }} />
          ) : recent.length === 0 ? (
            <div
              className="rounded-[12px] border border-dashed p-8 text-center"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-strong)",
              }}
            >
              <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
                No saved audits in browser IndexedDB yet.
              </p>
              <Link
                href="/dashboard/analyze"
                className="btn-secondary mt-4 inline-flex h-9 items-center gap-1.5 px-4 text-[13px] font-medium"
              >
                <span>Run your first audit</span>
                <ArrowRight size={14} strokeWidth={1.5} />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {recent.map((item) => (
                <Link
                  key={item.record_id}
                  href={`/dashboard/analyze?record=${encodeURIComponent(item.record_id)}`}
                  className="flex flex-col justify-between gap-3 rounded-[12px] border p-4 transition-colors sm:flex-row sm:items-center"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-hairline)",
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="truncate text-[14px] font-medium"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {item.title}
                      </span>
                      <span
                        className="rounded-[6px] px-1.5 py-0.5 font-mono text-[11px] tabular-nums"
                        style={{
                          backgroundColor: "var(--bg-raised)",
                          color: "var(--text-muted)",
                        }}
                      >
                        v{item.latest_version}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px]" style={{ color: "var(--text-muted)" }}>
                      {item.project_type_label} · {formatShortDate(item.updated_at)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 font-mono text-[12px] tabular-nums">
                    <span
                      className="rounded-[6px] px-2 py-0.5"
                      style={{
                        backgroundColor: "var(--confirmed-bg)",
                        color: "var(--confirmed-fg)",
                      }}
                    >
                      {item.confirmed_count} conf
                    </span>
                    <span
                      className="rounded-[6px] px-2 py-0.5"
                      style={{
                        backgroundColor: "var(--unclear-bg)",
                        color: "var(--unclear-fg)",
                      }}
                    >
                      {item.unclear_count} uncl
                    </span>
                    <span
                      className="rounded-[6px] px-2 py-0.5"
                      style={{
                        backgroundColor: "var(--missing-bg)",
                        color: "var(--missing-fg)",
                      }}
                    >
                      {item.missing_count} miss
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-col gap-4 lg:col-span-4">
          <Link
            href="/dashboard/guide"
            className="proof-card flex flex-1 flex-col justify-between p-5 transition-colors"
          >
            <div>
              <div
                className="mb-3 flex h-9 w-9 items-center justify-center rounded-[10px]"
                style={{ backgroundColor: "var(--bg-raised)", color: "var(--accent)" }}
              >
                <BookOpen size={17} strokeWidth={1.5} />
              </div>
              <h3 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
                Usage Guide
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Workspace controls, PII redaction, Ephemeral Mode, reply reconciliation, and keyboard shortcuts.
              </p>
            </div>
            <span
              className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium"
              style={{ color: "var(--accent)" }}
            >
              Read guide <ArrowRight size={14} strokeWidth={1.5} />
            </span>
          </Link>

          <Link
            href="/dashboard/judgements"
            className="proof-card flex flex-1 flex-col justify-between p-5 transition-colors"
          >
            <div>
              <div
                className="mb-3 flex h-9 w-9 items-center justify-center rounded-[10px]"
                style={{ backgroundColor: "var(--bg-raised)", color: "var(--accent)" }}
              >
                <Scale size={17} strokeWidth={1.5} />
              </div>
              <h3 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
                Manual Classification Judgements
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Long-form manual for spotting vague-term traps, classifying facts vs gaps, and auditing scope drift.
              </p>
            </div>
            <span
              className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium"
              style={{ color: "var(--accent)" }}
            >
              Open manual <ArrowRight size={14} strokeWidth={1.5} />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
