"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/lib/authContext";
import {
  deleteFeedbackItem,
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  isAdminUsername,
  subscribeFeedback,
  updateFeedbackStatus,
  type FeedbackCategory,
  type FeedbackRecord,
  type FeedbackStatus,
} from "@/lib/feedbackStore";
import { formatRelativeTime } from "@/lib/communityUtils";

export default function AdminPage() {
  const { user, profile, loading, isDemo } = useAuth();
  const isAuthorized = Boolean(!isDemo && user && isAdminUsername(profile?.username));

  const [items, setItems] = useState<FeedbackRecord[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | FeedbackStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | FeedbackCategory>("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthorized) return;
    const unsub = subscribeFeedback(
      (list) => {
        setItems(list);
        setLoadingFeedback(false);
        setDbError(null);
      },
      (err) => {
        setLoadingFeedback(false);
        const msg = err.message || "";
        if (msg.toLowerCase().includes("permission")) {
          setDbError(
            "Firestore denied read access to feedback. Deploy the updated firestore.rules and add an admins/{yourUid} document in Firestore Console."
          );
        } else {
          setDbError(msg || "Could not load feedback from Firestore.");
        }
      }
    );
    return () => unsub();
  }, [isAuthorized]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.message.toLowerCase().includes(q) ||
        item.authorUsername.toLowerCase().includes(q) ||
        item.authorDisplayName.toLowerCase().includes(q) ||
        (item.pagePath || "").toLowerCase().includes(q)
      );
    });
  }, [items, statusFilter, categoryFilter, query]);

  const stats = useMemo(() => {
    const total = items.length;
    const open = items.filter((i) => i.status === "open").length;
    const resolved = items.filter((i) => i.status === "resolved").length;
    const avg =
      total > 0
        ? (items.reduce((sum, i) => sum + (i.rating || 0), 0) / total).toFixed(1)
        : "—";
    return { total, open, resolved, avg };
  }, [items]);

  async function handleStatusChange(item: FeedbackRecord, nextStatus: FeedbackStatus) {
    setBusyId(item.id);
    setDbError(null);
    try {
      await updateFeedbackStatus(item.id, nextStatus, item.storage || "firestore");
      if (item.storage === "local") {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, status: nextStatus } : row
          )
        );
      }
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Could not update feedback status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: FeedbackRecord) {
    setBusyId(item.id);
    setDbError(null);
    try {
      await deleteFeedbackItem(item.id, item.storage || "firestore");
      if (item.storage === "local") {
        setItems((prev) => prev.filter((row) => row.id !== item.id));
      }
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Could not delete feedback.");
    } finally {
      setBusyId(null);
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `briefready-feedback-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-20">
        <div
          className="flex items-center gap-2.5 text-[14px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
          <span>Checking permissions...</span>
        </div>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-20">
        <div className="proof-panel w-full max-w-md p-8 text-center">
          <div
            className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[12px]"
            style={{ backgroundColor: "var(--contradiction-bg)", color: "var(--contradiction-fg)" }}
          >
            <Lock size={20} strokeWidth={1.6} />
          </div>
          <h1
            className="font-display text-[28px] leading-tight font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            Admin access restricted
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {!user
              ? "Sign in with an authorized administrator account to view this page."
              : isDemo
              ? "The admin dashboard is not available on demo accounts."
              : "Your current account does not have permission to access the admin dashboard."}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            {!user ? (
              <Link
                href="/login?next=%2Fadmin"
                className="btn-primary inline-flex h-10 items-center px-5 text-[14px] font-medium"
              >
                Sign in
              </Link>
            ) : (
              <Link
                href="/dashboard"
                className="btn-primary inline-flex h-10 items-center px-5 text-[14px] font-medium"
              >
                Go to Dashboard
              </Link>
            )}
            <Link
              href="/"
              className="btn-secondary inline-flex h-10 items-center px-5 text-[14px] font-medium"
            >
              Back home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div
            className="mb-3 inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 font-mono text-[11px]"
            style={{
              backgroundColor: "var(--accent-soft)",
              borderColor: "var(--border-hairline)",
              color: "var(--accent)",
            }}
          >
            <ShieldCheck size={13} strokeWidth={1.6} />
            <span>Admin Dashboard</span>
          </div>
          <h1
            className="font-display text-[36px] leading-tight font-normal tracking-[-0.015em]"
            style={{ color: "var(--text-primary)" }}
          >
            User feedback inbox
          </h1>
          <p className="mt-1.5 text-[14.5px]" style={{ color: "var(--text-secondary)" }}>
            Review, triage, and export feedback submitted through <code className="font-mono text-[13px]">/feedback</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportJson}
          disabled={filtered.length === 0}
          className="btn-secondary inline-flex h-10 items-center gap-2 px-4 text-[13.5px] font-medium disabled:opacity-50"
        >
          <Download size={15} strokeWidth={1.6} />
          <span>Export JSON</span>
        </button>
      </div>

      {/* Summary metrics */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total entries", value: String(stats.total) },
          { label: "Open", value: String(stats.open) },
          { label: "Resolved", value: String(stats.resolved) },
          { label: "Average rating", value: stats.avg === "—" ? "—" : `${stats.avg} / 5` },
        ].map((card) => (
          <div key={card.label} className="proof-card p-4">
            <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
              {card.label}
            </p>
            <p
              className="mt-1 font-display text-[28px] leading-none tabular-nums"
              style={{ color: "var(--text-primary)" }}
            >
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {dbError && (
        <div
          role="alert"
          className="mb-6 rounded-[12px] border px-4 py-3 text-[13px] leading-relaxed"
          style={{
            backgroundColor: "var(--unclear-bg)",
            borderColor: "var(--unclear-border)",
            color: "var(--unclear-fg)",
          }}
        >
          {dbError}
        </div>
      )}

      {/* Filter bar */}
      <div className="proof-panel mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            size={15}
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search feedback, @username, or route..."
            className="h-9 w-full rounded-[10px] border pr-3 pl-9 text-[13.5px]"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | FeedbackStatus)}
            className="h-9 rounded-[10px] border px-3 text-[13px]"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          >
            <option value="all">All statuses</option>
            {FEEDBACK_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as "all" | FeedbackCategory)}
            className="h-9 rounded-[10px] border px-3 text-[13px]"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          >
            <option value="all">All categories</option>
            {FEEDBACK_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Feedback list */}
      {loadingFeedback ? (
        <div className="proof-card flex items-center justify-center gap-2 p-12 text-[14px]" style={{ color: "var(--text-secondary)" }}>
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
          <span>Loading feedback...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="proof-card p-12 text-center">
          <p className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
            No feedback entries match your filters
          </p>
          <p className="mt-1 text-[13.5px]" style={{ color: "var(--text-muted)" }}>
            New submissions from <code className="font-mono">/feedback</code> will appear here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((item) => {
            const busy = busyId === item.id;
            const statusStyle =
              item.status === "resolved"
                ? {
                    backgroundColor: "var(--confirmed-bg)",
                    borderColor: "var(--confirmed-border)",
                    color: "var(--confirmed-fg)",
                  }
                : item.status === "reviewed"
                ? {
                    backgroundColor: "var(--accent-soft)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--accent)",
                  }
                : {
                    backgroundColor: "var(--unclear-bg)",
                    borderColor: "var(--unclear-border)",
                    color: "var(--unclear-fg)",
                  };

            return (
              <article key={item.id} className="proof-card flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-[6px] border px-2 py-0.5 text-[11.5px] font-medium capitalize"
                      style={statusStyle}
                    >
                      {item.status}
                    </span>
                    <span
                      className="rounded-[6px] border px-2 py-0.5 font-mono text-[11px]"
                      style={{
                        backgroundColor: "var(--bg-raised)",
                        borderColor: "var(--border-hairline)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {item.category}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 font-mono text-[12px]"
                      style={{ color: "var(--unclear-fg)" }}
                    >
                      <Star size={13} strokeWidth={1.6} fill="currentColor" />
                      {item.rating}/5
                    </span>
                    {item.storage === "local" && (
                      <span
                        className="rounded-[6px] border px-1.5 py-0.5 font-mono text-[10.5px]"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor: "var(--border-hairline)",
                          color: "var(--text-muted)",
                        }}
                      >
                        local
                      </span>
                    )}
                  </div>

                  <span className="font-mono text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>

                <p
                  className="whitespace-pre-wrap break-words text-[14.5px] leading-relaxed"
                  style={{ color: "var(--text-primary)" }}
                >
                  {item.message}
                </p>

                <div
                  className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  <div className="flex flex-wrap items-center gap-3 text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                    <span>
                      From{" "}
                      <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
                        {item.authorDisplayName || item.authorUsername}
                      </span>{" "}
                      <span className="font-mono">@{item.authorUsername}</span>
                    </span>
                    {item.pagePath && (
                      <span className="font-mono text-[12px]">on {item.pagePath}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Change status for feedback ${item.id}`}
                      disabled={busy}
                      value={item.status}
                      onChange={(e) =>
                        handleStatusChange(item, e.target.value as FeedbackStatus)
                      }
                      className="h-8 rounded-[8px] border px-2.5 text-[12.5px] disabled:opacity-50"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-hairline)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {FEEDBACK_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(item)}
                      aria-label="Delete feedback"
                      className="btn-ghost flex h-8 w-8 items-center justify-center rounded-[8px] disabled:opacity-50"
                      style={{ color: "var(--contradiction-fg)" }}
                    >
                      <Trash2 size={14} strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
