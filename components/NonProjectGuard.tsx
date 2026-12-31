"use client";

import React from "react";
import { FileQuestion } from "lucide-react";

interface NonProjectGuardProps {
  reason: string;
  onReset: () => void;
}

export function NonProjectGuard({ reason, onReset }: NonProjectGuardProps) {
  return (
    <section className="proof-panel mx-auto max-w-xl p-8 text-center">
      <div
        className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[12px]"
        style={{ backgroundColor: "var(--unclear-bg)", color: "var(--unclear-fg)" }}
      >
        <FileQuestion size={20} strokeWidth={1.5} />
      </div>
      <h2
        className="font-display text-[28px] leading-tight font-normal"
        style={{ color: "var(--text-primary)" }}
      >
        Not a project request
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        {reason}
      </p>
      <p className="mt-2 text-[13px]" style={{ color: "var(--text-muted)" }}>
        BriefReady avoids fabricating a brief when the pasted text does not describe a client build, design, or digital scope.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="btn-primary mt-6 h-10 px-5 text-[14px] font-medium"
      >
        Paste another request
      </button>
    </section>
  );
}
