"use client";

import React, { useEffect } from "react";
import { Trash2 } from "lucide-react";

interface DeleteSessionDialogProps {
  open: boolean;
  deleting: boolean;
  title: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteSessionDialog({
  open,
  deleting,
  title,
  onCancel,
  onConfirm,
}: DeleteSessionDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onCancel}
        aria-label="Cancel deletion"
      />
      <div
        className="proof-panel relative z-10 w-full max-w-md p-6"
        style={{ boxShadow: "var(--shadow-popover)" }}
      >
        <div
          className="mb-3 flex h-10 w-10 items-center justify-center rounded-[10px]"
          style={{
            backgroundColor: "var(--contradiction-bg)",
            color: "var(--contradiction-fg)",
          }}
        >
          <Trash2 size={18} strokeWidth={1.5} />
        </div>
        <h2
          id="delete-dialog-title"
          className="font-display text-[24px] leading-tight font-normal"
          style={{ color: "var(--text-primary)" }}
        >
          Delete session permanently
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          This removes all stored messages, versions, and the editable brief for{" "}
          <strong>{title}</strong> from backend storage and your browser IndexedDB history.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="btn-secondary h-9 px-4 text-[13px] font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex h-9 items-center rounded-[10px] px-4 text-[13px] font-medium disabled:opacity-60"
            style={{
              backgroundColor: "var(--contradiction-fg)",
              color: "#ffffff",
            }}
          >
            {deleting ? "Deleting..." : "Delete permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}
