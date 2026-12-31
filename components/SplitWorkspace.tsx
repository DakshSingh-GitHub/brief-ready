"use client";

import React, { useCallback, useMemo, useState } from "react";
import { AuditFindingsPane } from "@/components/AuditFindingsPane";
import { EditableBriefPane } from "@/components/EditableBriefPane";
import { MessageTranscriptPane } from "@/components/MessageTranscriptPane";
import { QuestionsPane } from "@/components/QuestionsPane";
import { WorkspaceHeaderBar } from "@/components/WorkspaceHeaderBar";
import { useKeyboardShortcuts } from "@/lib/useKeyboardShortcuts";
import type {
  ActiveHighlight,
  AnalysisVersion,
  EditableBrief,
  ProjectType,
  SessionResponse,
} from "@/lib/types";

type RightTab = "audit" | "brief" | "questions";

interface SplitWorkspaceProps {
  session: SessionResponse;
  activeVersion: AnalysisVersion;
  savingBrief: boolean;
  reclassifying: boolean;
  onNewAudit: () => void;
  onSelectVersion: (versionNumber: number) => void;
  onReclassify: (nextType: ProjectType) => void;
  onSaveBrief: (next: EditableBrief) => void;
  onOpenReconcile: () => void;
  onOpenDelete: () => void;
  onCloseOverlays: () => void;
}

export function SplitWorkspace({
  session,
  activeVersion,
  savingBrief,
  reclassifying,
  onNewAudit,
  onSelectVersion,
  onReclassify,
  onSaveBrief,
  onOpenReconcile,
  onOpenDelete,
  onCloseOverlays,
}: SplitWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<RightTab>("audit");
  const [activeHighlight, setActiveHighlight] = useState<ActiveHighlight | null>(null);

  const allHighlights = useMemo<ActiveHighlight[]>(() => {
    const list: ActiveHighlight[] = [];
    for (const c of activeVersion.confirmed) {
      list.push({
        message_id: c.span.message_id,
        start: c.span.start,
        end: c.span.end,
        kind: "confirmed",
        item_id: c.id,
      });
    }
    for (const u of activeVersion.unclear) {
      list.push({
        message_id: u.span.message_id,
        start: u.span.start,
        end: u.span.end,
        kind: "unclear",
        item_id: u.id,
      });
    }
    return list;
  }, [activeVersion]);

  const cycleHighlight = useCallback(
    (delta: 1 | -1) => {
      if (allHighlights.length === 0) return;
      const curIdx = activeHighlight
        ? allHighlights.findIndex(
            (h) =>
              h.message_id === activeHighlight.message_id &&
              h.start === activeHighlight.start &&
              h.end === activeHighlight.end
          )
        : -1;
      const nextIdx =
        curIdx === -1
          ? 0
          : (curIdx + delta + allHighlights.length) % allHighlights.length;
      setActiveHighlight(allHighlights[nextIdx]);
    },
    [activeHighlight, allHighlights]
  );

  useKeyboardShortcuts({
    enabled: true,
    onEscape: () => {
      setActiveHighlight(null);
      onCloseOverlays();
    },
    onPrevHighlight: () => cycleHighlight(-1),
    onNextHighlight: () => cycleHighlight(1),
    onSwitchTab: (tab) => setActiveTab(tab),
  });

  function handleSelectFromTranscript(h: ActiveHighlight) {
    setActiveHighlight(h);
    setActiveTab("audit");
  }

  return (
    <div className="flex flex-col gap-4">
      <WorkspaceHeaderBar
        session={session}
        activeVersion={activeVersion}
        reclassifying={reclassifying}
        onNewAudit={onNewAudit}
        onSelectVersion={onSelectVersion}
        onReclassify={onReclassify}
        onOpenReconcile={onOpenReconcile}
        onPrint={() => window.print()}
        onOpenDelete={onOpenDelete}
      />

      {/* Version Diff Banner */}
      {activeVersion.diff && (
        <div
          className="rounded-[12px] border px-4 py-3 text-[13px]"
          style={{
            backgroundColor: "var(--accent-soft)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
          }}
        >
          <p className="font-medium tabular-nums">
            Revision diff v{activeVersion.diff.from_version} → v{activeVersion.diff.to_version}:{" "}
            {activeVersion.diff.resolved_count} Resolved ·{" "}
            {activeVersion.diff.contradicted_count} Contradicted ·{" "}
            {activeVersion.diff.still_open_count} Still open
          </p>
        </div>
      )}

      {/* Print-only header */}
      <div className="hidden print-only mb-4 border-b pb-3">
        <h1 className="font-display text-[26px]">{session.brief.project_title}</h1>
        <p className="text-[12px]">
          {activeVersion.project_type_label} · Revision v{activeVersion.version} · {session.ai_disclosure.draft_notice}
        </p>
      </div>

      {/* Split-Pane Editorial Proof Desk */}
      <div className="grid items-start gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <MessageTranscriptPane
            messages={session.messages}
            version={activeVersion}
            activeHighlight={activeHighlight}
            onSelectHighlight={handleSelectFromTranscript}
          />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-7">
          {/* Right-pane tab switcher */}
          <div
            role="tablist"
            aria-label="Audit views"
            className="no-print flex items-center gap-1 rounded-[12px] border p-1"
            style={{
              backgroundColor: "var(--bg-sidebar)",
              borderColor: "var(--border-hairline)",
            }}
          >
            {(
              [
                { id: "audit", label: "Audit findings", keycap: "1" },
                { id: "brief", label: "Confirmed brief", keycap: "2" },
                { id: "questions", label: `Questions (${activeVersion.questions.length})`, keycap: "3" },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-[9px] px-3 py-2 text-[13px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? "var(--bg-card)" : "transparent",
                    color: active ? "var(--text-primary)" : "var(--text-secondary)",
                    boxShadow: active ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                  }}
                >
                  <span>{tab.label}</span>
                  <kbd
                    className="hidden rounded-[5px] px-1.5 py-0.5 font-mono text-[10px] sm:inline"
                    style={{ backgroundColor: "var(--bg-raised)", color: "var(--text-muted)" }}
                  >
                    {tab.keycap}
                  </kbd>
                </button>
              );
            })}
          </div>

          {activeTab === "audit" && (
            <AuditFindingsPane
              version={activeVersion}
              activeHighlight={activeHighlight}
              onSelectSpan={setActiveHighlight}
            />
          )}

          {activeTab === "brief" && (
            <EditableBriefPane
              key={`${activeVersion.version}-${session.brief.updated_at}`}
              brief={session.brief}
              version={activeVersion}
              saving={savingBrief}
              onSaveBrief={onSaveBrief}
              onJumpToSpan={(h) => setActiveHighlight(h)}
            />
          )}

          {activeTab === "questions" && (
            <QuestionsPane
              key={activeVersion.version}
              session={session}
              version={activeVersion}
            />
          )}
        </div>
      </div>

      {/* Inline AI Disclosure */}
      <p className="pt-2 text-[12px]" style={{ color: "var(--text-muted)" }}>
        {session.ai_disclosure.draft_notice} {session.ai_disclosure.retention_notice}
      </p>
    </div>
  );
}
