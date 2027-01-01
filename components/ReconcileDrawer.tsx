"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ShieldAlert, X } from "lucide-react";
import { maskClientPii, scanClientPii } from "@/lib/pii";

const MAX_CHARS = 15000;

interface ReconcileDrawerProps {
  open: boolean;
  submitting: boolean;
  error: string | null;
  autoMaskPii: boolean;
  onClose: () => void;
  onSubmit: (replyText: string, maskPii: boolean) => void;
}

export function ReconcileDrawer({
  open,
  submitting,
  error,
  autoMaskPii,
  onClose,
  onSubmit,
}: ReconcileDrawerProps) {
  const [replyText, setReplyText] = useState("");
  const [masked, setMasked] = useState(false);

  useEffect(() => {
    if (open) {
      setReplyText("");
      setMasked(false);
    }
  }, [open]);

  const findings = useMemo(() => scanClientPii(replyText), [replyText]);
  const overLimit = replyText.length > MAX_CHARS;
  const canSubmit = replyText.trim().length > 0 && !overLimit && !submitting;

  if (!open) return null;

  function handleMask() {
    setReplyText(maskClientPii(replyText).masked);
    setMasked(true);
  }

  function handleSubmit() {
    if (!canSubmit) return;
    const applyMask = masked || (autoMaskPii && findings.length > 0);
    const payloadText =
      autoMaskPii && findings.length > 0 && !masked
        ? maskClientPii(replyText).masked
        : replyText;
    onSubmit(payloadText, applyMask);
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Add client reply">
      <button
        type="button"
        className="flex-1 bg-black/35"
        onClick={onClose}
        aria-label="Close drawer"
      />
      <div
        className="relative flex h-full w-full max-w-lg flex-col justify-between border-l p-6"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-hairline)",
          boxShadow: "var(--shadow-popover)",
        }}
      >
        <div className="flex flex-col gap-4 overflow-y-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                className="font-display text-[26px] leading-tight font-normal"
                style={{ color: "var(--text-primary)" }}
              >
                Add client reply
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Creates a new immutable revision comparing the reply against earlier messages to resolve To be confirmed gaps and detect contradictions.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost flex h-8 w-8 shrink-0 items-center justify-center"
              aria-label="Close"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex items-center justify-between text-[12px]">
            <label htmlFor="reconcile-textarea" className="font-medium" style={{ color: "var(--text-secondary)" }}>
              Follow-up client message
            </label>
            <span
              className="font-mono tabular-nums"
              style={{ color: overLimit ? "var(--contradiction-fg)" : "var(--text-muted)" }}
            >
              {replyText.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
            </span>
          </div>

          <textarea
            id="reconcile-textarea"
            rows={10}
            value={replyText}
            onChange={(e) => {
              setReplyText(e.target.value);
              setMasked(false);
            }}
            placeholder="Paste the client's follow-up email or WhatsApp reply..."
            className="w-full resize-y rounded-[12px] border p-4 text-[14px] leading-relaxed"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: overLimit ? "var(--contradiction-fg)" : "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          />

          {findings.length > 0 && (
            <div
              className="flex items-start justify-between gap-3 rounded-[10px] border p-3 text-[12px]"
              style={{
                backgroundColor: "var(--unclear-bg)",
                borderColor: "var(--unclear-border)",
                color: "var(--unclear-fg)",
              }}
            >
              <div className="flex items-start gap-2">
                <ShieldAlert size={15} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                <span>
                  {findings.length} PII item{findings.length === 1 ? "" : "s"} detected (
                  {findings.map((f) => f.placeholder).join(", ")}).
                </span>
              </div>
              <button
                type="button"
                onClick={handleMask}
                className="btn-secondary shrink-0 px-2.5 py-1 text-[12px] font-medium"
              >
                Mask
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-[10px] border p-3 text-[13px]"
              style={{
                backgroundColor: "var(--contradiction-bg)",
                borderColor: "var(--contradiction-border)",
                color: "var(--contradiction-fg)",
              }}
            >
              {error}
            </div>
          )}
        </div>

        <div
          className="mt-4 flex items-center justify-end gap-2 border-t pt-4"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <button type="button" onClick={onClose} className="btn-secondary h-10 px-4 text-[14px] font-medium">
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="btn-primary h-10 px-5 text-[14px] font-medium"
          >
            {submitting ? "Reconciling..." : "Reconcile reply"}
          </button>
        </div>
      </div>
    </div>
  );
}
