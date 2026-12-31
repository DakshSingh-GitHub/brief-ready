"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, ExternalLink, Search, Trash2 } from "lucide-react";
import { notifyHistoryUpdated } from "@/components/DashboardSidebar";
import { deleteSession } from "@/lib/api";
import { deleteAnalysisRecord, listAnalysisRecords } from "@/lib/historyDb";
import { PROJECT_TYPE_OPTIONS, type LocalHistoryRecord, type ProjectType } from "@/lib/types";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryPage() {
  const [records, setRecords] = useState<LocalHistoryRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<ProjectType | "all">("all");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function refresh() {
    try {
      const rows = await listAnalysisRecords();
      setRecords(rows);
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (typeFilter !== "all" && r.project_type !== typeFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.message_preview.toLowerCase().includes(q) ||
        r.project_type_label.toLowerCase().includes(q)
      );
    });
  }, [records, query, typeFilter]);

  function handleExportJson(rec: LocalHistoryRecord) {
    const blob = new Blob([JSON.stringify(rec.session, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `briefready-${rec.session_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDelete(rec: LocalHistoryRecord) {
    await deleteSession(rec.session_id).catch(() => {});
    await deleteAnalysisRecord(rec.record_id);
    setConfirmId(null);
    notifyHistoryUpdated();
    await refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1
            className="font-display text-[34px] leading-tight font-normal tracking-[-0.015em]"
            style={{ color: "var(--text-primary)" }}
          >
            History
          </h1>
          <p className="mt-1.5 text-[15px]" style={{ color: "var(--text-secondary)" }}>
            Saved non-ephemeral audits stored locally in your browser&rsquo;s IndexedDB.
          </p>
        </div>
        <Link
          href="/dashboard/analyze"
          className="btn-primary inline-flex h-10 shrink-0 items-center px-4 text-[14px] font-medium"
        >
          New audit
        </Link>
      </div>

      {/* Search + archetype filter pills */}
      <div className="proof-card flex flex-col gap-3 p-4">
        <div className="relative">
          <Search
            size={15}
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved audits by title or client message..."
            className="h-10 w-full rounded-[10px] border pr-3 pl-9 text-[14px]"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTypeFilter("all")}
            aria-pressed={typeFilter === "all"}
            className="rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
            style={{
              backgroundColor: typeFilter === "all" ? "var(--accent-soft)" : "var(--bg-canvas)",
              borderColor: typeFilter === "all" ? "var(--accent)" : "var(--border-hairline)",
              color: typeFilter === "all" ? "var(--accent)" : "var(--text-secondary)",
            }}
          >
            All ({records.length})
          </button>
          {PROJECT_TYPE_OPTIONS.map((opt) => {
            const active = typeFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTypeFilter(opt.value)}
                aria-pressed={active}
                className="rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
                style={{
                  backgroundColor: active ? "var(--accent-soft)" : "var(--bg-canvas)",
                  borderColor: active ? "var(--accent)" : "var(--border-hairline)",
                  color: active ? "var(--accent)" : "var(--text-secondary)",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results list */}
      {!loaded ? (
        <div className="proof-card h-40" />
      ) : filtered.length === 0 ? (
        <div
          className="proof-card border-dashed p-10 text-center"
          style={{ borderColor: "var(--border-strong)" }}
        >
          <p className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
            {records.length === 0 ? "No saved audits yet" : "No audits match your filter"}
          </p>
          <p className="mt-1.5 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            {records.length === 0
              ? "Run a non-ephemeral analysis on /dashboard/analyze to save it here automatically."
              : "Try clearing the search query or selecting All project types."}
          </p>
          {records.length === 0 && (
            <Link
              href="/dashboard/analyze"
              className="btn-primary mt-5 inline-flex h-10 items-center px-5 text-[14px] font-medium"
            >
              Analyze a client brief
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((rec) => (
            <article key={rec.record_id} className="proof-card p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      className="text-[17px] font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {rec.title}
                    </h2>
                    <span
                      className="rounded-[6px] px-2 py-0.5 font-mono text-[11px] tabular-nums"
                      style={{
                        backgroundColor: "var(--bg-raised)",
                        color: "var(--text-muted)",
                      }}
                    >
                      v{rec.latest_version}
                    </span>
                    <span
                      className="rounded-[6px] px-2 py-0.5 text-[12px]"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {rec.project_type_label}
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {rec.message_preview}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[12px] tabular-nums">
                    <span
                      className="rounded-[6px] px-2 py-0.5"
                      style={{
                        backgroundColor: "var(--confirmed-bg)",
                        color: "var(--confirmed-fg)",
                      }}
                    >
                      {rec.confirmed_count} confirmed
                    </span>
                    <span
                      className="rounded-[6px] px-2 py-0.5"
                      style={{
                        backgroundColor: "var(--unclear-bg)",
                        color: "var(--unclear-fg)",
                      }}
                    >
                      {rec.unclear_count} unclear
                    </span>
                    <span
                      className="rounded-[6px] px-2 py-0.5"
                      style={{
                        backgroundColor: "var(--missing-bg)",
                        color: "var(--missing-fg)",
                      }}
                    >
                      {rec.missing_count} missing
                    </span>
                    <span className="ml-1 text-[12px]" style={{ color: "var(--text-muted)" }}>
                      {formatDate(rec.updated_at)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/analyze?record=${encodeURIComponent(rec.record_id)}`}
                    className="btn-primary inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium"
                  >
                    <ExternalLink size={14} strokeWidth={1.5} />
                    <span>Open</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleExportJson(rec)}
                    className="btn-secondary inline-flex h-9 items-center gap-1.5 px-3 text-[13px] font-medium"
                  >
                    <Download size={14} strokeWidth={1.5} />
                    <span>Export JSON</span>
                  </button>
                  {confirmId === rec.record_id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(rec)}
                        className="h-9 rounded-[10px] px-3 text-[13px] font-medium"
                        style={{
                          backgroundColor: "var(--contradiction-fg)",
                          color: "#ffffff",
                        }}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="btn-secondary h-9 px-2.5 text-[13px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(rec.record_id)}
                      className="btn-ghost inline-flex h-9 items-center gap-1.5 px-3 text-[13px] font-medium"
                      style={{ color: "var(--contradiction-fg)" }}
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
