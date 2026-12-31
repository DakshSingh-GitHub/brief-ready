"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MessageSquareHeart, Send, Star } from "lucide-react";
import { useAuth } from "@/lib/authContext";
import {
  FEEDBACK_CATEGORIES,
  submitFeedback,
  type FeedbackCategory,
} from "@/lib/feedbackStore";

export default function FeedbackPage() {
  const { user, profile, isDemo } = useAuth();

  const [category, setCategory] = useState<FeedbackCategory>("general");
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState<string>("");
  const [pagePath, setPagePath] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("from") || "";
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedStorage, setSubmittedStorage] = useState<"firestore" | "local" | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!message.trim()) {
      setError("Please share a few details before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitFeedback({
        authorUid: user?.uid || "guest",
        authorUsername:
          profile?.username || user?.email?.split("@")[0] || (isDemo ? "demo_judge" : "guest"),
        authorDisplayName:
          profile?.display_name || user?.displayName || (isDemo ? "Demo Judge" : "Guest visitor"),
        category,
        rating,
        message,
        pagePath,
      });
      setSubmittedStorage(result.storage);
      setMessage("");
      setRating(5);
      setCategory("general");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not submit your feedback. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8">
        <div
          className="mb-3 inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 font-mono text-[11px]"
          style={{
            backgroundColor: "var(--bg-raised)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-secondary)",
          }}
        >
          <MessageSquareHeart size={13} strokeWidth={1.6} style={{ color: "var(--accent)" }} />
          <span>Feedback</span>
        </div>
        <h1
          className="font-display text-[36px] leading-tight font-normal tracking-[-0.015em]"
          style={{ color: "var(--text-primary)" }}
        >
          Share feedback on BriefReady
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Report bugs, request features, or tell us how we can make brief reviews clearer.
        </p>
      </div>

      {(!user || isDemo) && (
        <div
          className="mb-6 rounded-[12px] border px-4 py-3 text-[13px] leading-relaxed"
          style={{
            backgroundColor: "var(--unclear-bg)",
            borderColor: "var(--unclear-border)",
            color: "var(--unclear-fg)",
          }}
        >
          {isDemo ? (
            <>
              You are in the <strong>Demo Account</strong>. Feedback submitted here is saved locally in your browser sandbox and is not sent to the live Firestore database.
            </>
          ) : (
            <>
              You are not signed in. Feedback submitted now will be saved locally in this browser.{" "}
              <Link href="/login?next=%2Ffeedback" className="font-medium underline">
                Sign in
              </Link>{" "}
              to send feedback directly to the BriefReady team.
            </>
          )}
        </div>
      )}

      {submittedStorage ? (
        <section className="proof-panel flex flex-col items-center gap-4 p-8 text-center">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full border"
            style={{
              backgroundColor: "var(--confirmed-bg)",
              borderColor: "var(--confirmed-border)",
              color: "var(--confirmed-fg)",
            }}
          >
            <CheckCircle2 size={24} strokeWidth={1.6} />
          </span>
          <div>
            <h2
              className="font-display text-[26px] font-normal"
              style={{ color: "var(--text-primary)" }}
            >
              Thanks for your feedback
            </h2>
            <p className="mt-2 max-w-md text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {submittedStorage === "firestore"
                ? "Your feedback has been sent to the BriefReady team and is ready for review."
                : "Your feedback was saved locally in this browser sandbox."}
            </p>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setSubmittedStorage(null)}
              className="btn-primary h-10 px-5 text-[14px] font-medium"
            >
              Send more feedback
            </button>
            <Link href={user ? "/dashboard" : "/"} className="btn-secondary inline-flex h-10 items-center px-5 text-[14px] font-medium">
              {user ? "Back to Dashboard" : "Back home"}
            </Link>
          </div>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="proof-panel flex flex-col gap-6 p-6 sm:p-7">
          {/* Category */}
          <div>
            <label className="mb-2.5 block text-[13.5px] font-medium" style={{ color: "var(--text-primary)" }}>
              Category
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {FEEDBACK_CATEGORIES.map((item) => {
                const active = category === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setCategory(item.value)}
                    className="rounded-[12px] border p-3.5 text-left transition-colors"
                    style={{
                      backgroundColor: active ? "var(--accent-soft)" : "var(--bg-canvas)",
                      borderColor: active ? "var(--accent)" : "var(--border-hairline)",
                    }}
                  >
                    <p
                      className="text-[14px] font-medium"
                      style={{ color: active ? "var(--accent)" : "var(--text-primary)" }}
                    >
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rating */}
          <div>
            <label className="mb-2 block text-[13.5px] font-medium" style={{ color: "var(--text-primary)" }}>
              Overall experience
            </label>
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((value) => {
                const filled = value <= rating;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value} out of 5 stars`}
                    onClick={() => setRating(value)}
                    className="flex h-10 w-10 items-center justify-center rounded-[10px] border transition-colors"
                    style={{
                      backgroundColor: filled ? "var(--unclear-bg)" : "var(--bg-canvas)",
                      borderColor: filled ? "var(--unclear-border)" : "var(--border-hairline)",
                      color: filled ? "var(--unclear-fg)" : "var(--text-muted)",
                    }}
                  >
                    <Star size={18} strokeWidth={1.6} fill={filled ? "currentColor" : "none"} />
                  </button>
                );
              })}
              <span className="ml-2 font-mono text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                {rating}/5
              </span>
            </div>
          </div>

          {/* Optional page path */}
          <div>
            <label
              htmlFor="feedback-page"
              className="mb-1.5 block text-[13.5px] font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              Page or route <span className="font-normal" style={{ color: "var(--text-muted)" }}>(optional)</span>
            </label>
            <input
              id="feedback-page"
              type="text"
              maxLength={200}
              value={pagePath}
              onChange={(e) => setPagePath(e.target.value)}
              placeholder="/dashboard/analyze"
              className="h-10 w-full rounded-[10px] border px-3 font-mono text-[13.5px]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          {/* Message */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="feedback-message"
                className="text-[13.5px] font-medium"
                style={{ color: "var(--text-primary)" }}
              >
                Your feedback
              </label>
              <span className="font-mono text-[11.5px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                {message.length}/3000
              </span>
            </div>
            <textarea
              id="feedback-message"
              required
              maxLength={3000}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what worked well, what felt confusing, or what you'd like to see next..."
              className="w-full resize-y rounded-[12px] border p-3.5 text-[14px] leading-relaxed"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[10px] border px-4 py-3 text-[13px]"
              style={{
                backgroundColor: "var(--contradiction-bg)",
                borderColor: "var(--contradiction-border)",
                color: "var(--contradiction-fg)",
              }}
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
              Submitting as{" "}
              <span className="font-mono">
                {profile?.username
                  ? `@${profile.username}`
                  : user?.email
                  ? user.email
                  : isDemo
                  ? "@demo_judge"
                  : "guest"}
              </span>
            </p>
            <button
              type="submit"
              disabled={submitting || !message.trim()}
              className="btn-primary inline-flex h-10 items-center gap-2 px-5 text-[14px] font-medium disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 size={15} strokeWidth={1.6} className="animate-spin" />
              ) : (
                <Send size={15} strokeWidth={1.6} />
              )}
              <span>{submitting ? "Submitting..." : "Submit feedback"}</span>
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
