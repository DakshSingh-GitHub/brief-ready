"use client";

import React from "react";
import {
  ArrowLeft,
  MessageSquarePlus,
  Printer,
  ShieldOff,
  Trash2,
} from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import {
  PROJECT_TYPE_OPTIONS,
  type AnalysisVersion,
  type ProjectType,
  type SessionResponse,
} from "@/lib/types";

interface WorkspaceHeaderBarProps {
  session: SessionResponse;
  activeVersion: AnalysisVersion;
  reclassifying: boolean;
  onNewAudit: () => void;
  onSelectVersion: (versionNumber: number) => void;
  onReclassify: (nextType: ProjectType) => void;
  onOpenReconcile: () => void;
  onPrint: () => void;
  onOpenDelete: () => void;
}

export function WorkspaceHeaderBar({
  session,
  activeVersion,
  reclassifying,
  onNewAudit,
  onSelectVersion,
  onReclassify,
  onOpenReconcile,
  onPrint,
  onOpenDelete,
}: WorkspaceHeaderBarProps) {
  return (
    <div
      className="no-print proof-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onNewAudit}
          className="btn-ghost inline-flex h-9 items-center gap-1.5 px-3 text-[13px] font-medium"
        >
          <ArrowLeft size={15} strokeWidth={1.5} />
          <span>New audit</span>
        </button>

        <div className="h-5 w-px" style={{ backgroundColor: "var(--border-hairline)" }} />

        <CustomSelect
          ariaLabel="Project type rubric"
          value={activeVersion.project_type}
          disabled={reclassifying}
          options={PROJECT_TYPE_OPTIONS}
          onChange={onReclassify}
          minWidthClass="min-w-[168px]"
          size="sm"
        />

        {/* Version switcher */}
        <div
          className="flex items-center gap-1 rounded-[10px] border p-0.5"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
          role="group"
          aria-label="Analysis versions"
        >
          {session.versions.map((v) => {
            const active = v.version === activeVersion.version;
            return (
              <button
                key={v.version}
                type="button"
                onClick={() => onSelectVersion(v.version)}
                aria-pressed={active}
                className="rounded-[8px] px-2.5 py-1 font-mono text-[12px] font-medium tabular-nums transition-colors"
                style={{
                  backgroundColor: active ? "var(--bg-card)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-muted)",
                  boxShadow: active ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                }}
              >
                v{v.version}
              </button>
            );
          })}
        </div>

        {session.ephemeral && (
          <span
            className="inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-[12px] font-medium"
            style={{
              backgroundColor: "var(--unclear-bg)",
              borderColor: "var(--unclear-border)",
              color: "var(--unclear-fg)",
            }}
          >
            <ShieldOff size={13} strokeWidth={1.5} />
            Ephemeral — Not Saved
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenReconcile}
          disabled={session.ephemeral}
          title={
            session.ephemeral
              ? "Disable Ephemeral Mode to reconcile multi-turn client replies"
              : "Paste a follow-up client reply"
          }
          className="btn-primary inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium"
        >
          <MessageSquarePlus size={15} strokeWidth={1.5} />
          <span>Add client reply</span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="btn-secondary inline-flex h-9 items-center gap-1.5 px-3 text-[13px] font-medium"
        >
          <Printer size={15} strokeWidth={1.5} />
          <span>Print / PDF</span>
        </button>

        {!session.ephemeral && (
          <button
            type="button"
            onClick={onOpenDelete}
            className="btn-ghost inline-flex h-9 items-center gap-1.5 px-3 text-[13px] font-medium"
            style={{ color: "var(--contradiction-fg)" }}
          >
            <Trash2 size={15} strokeWidth={1.5} />
            <span>Delete</span>
          </button>
        )}
      </div>
    </div>
  );
}
