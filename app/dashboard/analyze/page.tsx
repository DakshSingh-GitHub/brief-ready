"use client";

import React, { useEffect, useState } from "react";
import { DeleteSessionDialog } from "@/components/DeleteSessionDialog";
import { IntakePanel } from "@/components/IntakePanel";
import { NonProjectGuard } from "@/components/NonProjectGuard";
import { ProgressStepper } from "@/components/ProgressStepper";
import { ReconcileDrawer } from "@/components/ReconcileDrawer";
import { SplitWorkspace } from "@/components/SplitWorkspace";
import { notifyHistoryUpdated } from "@/components/DashboardSidebar";
import {
  analyzeInquiry,
  deleteSession,
  getSession,
  patchBrief,
  reclassifySession,
  reconcileReply,
} from "@/lib/api";
import {
  deleteAnalysisRecord,
  getAnalysisRecord,
  saveAnalysisRecord,
} from "@/lib/historyDb";
import { maskClientPii, scanClientPii } from "@/lib/pii";
import { SAMPLE_INQUIRIES } from "@/lib/samples";
import { useSettings } from "@/lib/settings";
import type { EditableBrief, ProjectType, SessionResponse } from "@/lib/types";

export default function AnalyzePage() {
  const { settings } = useSettings();

  const [inputText, setInputText] = useState("");
  const [projectTypeOverride, setProjectTypeOverride] = useState<ProjectType | "auto">("auto");
  const [ephemeralOverride, setEphemeralOverride] = useState<boolean | null>(null);
  const ephemeral = ephemeralOverride ?? settings.default_ephemeral;

  const [session, setSession] = useState<SessionResponse | null>(null);
  const [selectedVersionNum, setSelectedVersionNum] = useState<number>(1);

  const [analyzing, setAnalyzing] = useState(false);
  const [progressStage, setProgressStage] = useState(0);
  const [intakeError, setIntakeError] = useState<string | null>(null);

  const [savingBrief, setSavingBrief] = useState(false);
  const [reclassifying, setReclassifying] = useState(false);

  const [reconcileOpen, setReconcileOpen] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [reconcileError, setReconcileError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Static-export safe query-param loading via window.location.search
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sampleId = params.get("sample");
    const recordId = params.get("record");
    const sessionId = params.get("session");

    if (sampleId) {
      const sample = SAMPLE_INQUIRIES.find((s) => s.id === sampleId);
      if (sample) {
        queueMicrotask(() => {
          setInputText(sample.text);
          setProjectTypeOverride(sample.suggestedType);
        });
      }
      return;
    }

    if (recordId) {
      getAnalysisRecord(recordId)
        .then((rec) => {
          if (rec) {
            setSession(rec.session);
            setSelectedVersionNum(rec.session.metadata.latest_version);
          }
        })
        .catch(() => {});
      return;
    }

    if (sessionId) {
      getSession(sessionId)
        .then(async (loaded) => {
          setSession(loaded);
          setSelectedVersionNum(loaded.metadata.latest_version);
          await saveAnalysisRecord(loaded);
          notifyHistoryUpdated();
        })
        .catch((err) => {
          setIntakeError(err instanceof Error ? err.message : "Could not load session.");
        });
    }
  }, []);

  async function runAnalyze(maskPiiFlag: boolean) {
    setIntakeError(null);
    setAnalyzing(true);
    setProgressStage(0);

    const timer1 = setTimeout(() => setProgressStage(1), 280);
    const timer2 = setTimeout(() => setProgressStage(2), 750);
    const timer3 = setTimeout(() => setProgressStage(3), 1250);

    try {
      const hasPii = scanClientPii(inputText).length > 0;
      const shouldMask = maskPiiFlag || (settings.auto_mask_pii && hasPii);
      const rawTextToSend =
        settings.auto_mask_pii && hasPii ? maskClientPii(inputText).masked : inputText;

      const result = await analyzeInquiry({
        raw_text: rawTextToSend,
        project_type_override: projectTypeOverride === "auto" ? null : projectTypeOverride,
        mask_pii: shouldMask,
        ephemeral,
      });

      setSession(result);
      setSelectedVersionNum(result.metadata.latest_version);

      // IndexedDB helper automatically no-ops when result.ephemeral === true
      await saveAnalysisRecord(result);
      notifyHistoryUpdated();
    } catch (err) {
      setIntakeError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setAnalyzing(false);
    }
  }

  async function handleReclassify(nextType: ProjectType) {
    if (!session) return;
    setReclassifying(true);
    try {
      if (session.ephemeral) {
        const result = await analyzeInquiry({
          raw_text: session.messages[0].raw_text,
          project_type_override: nextType,
          mask_pii: false,
          ephemeral: true,
        });
        setSession(result);
        setSelectedVersionNum(result.metadata.latest_version);
      } else {
        const updated = await reclassifySession(session.session_id, {
          project_type: nextType,
        });
        setSession(updated);
        setSelectedVersionNum(updated.metadata.latest_version);
        await saveAnalysisRecord(updated);
        notifyHistoryUpdated();
      }
    } catch (err) {
      setIntakeError(err instanceof Error ? err.message : "Reclassification failed.");
    } finally {
      setReclassifying(false);
    }
  }

  async function handleSaveBrief(nextBrief: EditableBrief) {
    if (!session) return;
    setSavingBrief(true);
    try {
      if (session.ephemeral) {
        setSession({ ...session, brief: nextBrief });
        return;
      }
      const persisted = await patchBrief(session.session_id, {
        project_title: nextBrief.project_title,
        fields: nextBrief.fields,
        deliverables_checklist: nextBrief.deliverables_checklist,
        notes: nextBrief.notes,
      });
      const updatedSession: SessionResponse = {
        ...session,
        brief: persisted,
        metadata: { ...session.metadata, updated_at: persisted.updated_at },
      };
      setSession(updatedSession);
      await saveAnalysisRecord(updatedSession);
      notifyHistoryUpdated();
    } finally {
      setSavingBrief(false);
    }
  }

  async function handleReconcile(replyText: string, maskPii: boolean) {
    if (!session || session.ephemeral) return;
    setReconcileError(null);
    setReconciling(true);
    try {
      const updated = await reconcileReply(session.session_id, {
        reply_text: replyText,
        mask_pii: maskPii,
      });
      setSession(updated);
      setSelectedVersionNum(updated.metadata.latest_version);
      setReconcileOpen(false);
      await saveAnalysisRecord(updated);
      notifyHistoryUpdated();
    } catch (err) {
      setReconcileError(err instanceof Error ? err.message : "Reconciliation failed.");
    } finally {
      setReconciling(false);
    }
  }

  async function handleConfirmDelete() {
    if (!session) return;
    setDeleting(true);
    try {
      if (!session.ephemeral) {
        await deleteSession(session.session_id).catch(() => {});
        await deleteAnalysisRecord(session.session_id);
        notifyHistoryUpdated();
      }
      setDeleteOpen(false);
      handleNewAudit();
    } finally {
      setDeleting(false);
    }
  }

  function handleNewAudit() {
    setSession(null);
    setSelectedVersionNum(1);
    setInputText("");
    setIntakeError(null);
    if (typeof window !== "undefined") {
      window.history.replaceState({}, "", "/dashboard/analyze");
    }
  }

  const activeVersion =
    session?.versions.find((v) => v.version === selectedVersionNum) ??
    session?.versions[session.versions.length - 1] ??
    null;

  return (
    <div className="flex flex-col gap-5">
      {analyzing ? (
        <ProgressStepper activeStage={progressStage} />
      ) : !session ? (
        <IntakePanel
          text={inputText}
          onTextChange={setInputText}
          projectTypeOverride={projectTypeOverride}
          onProjectTypeChange={setProjectTypeOverride}
          ephemeral={ephemeral}
          onEphemeralChange={setEphemeralOverride}
          autoMaskPii={settings.auto_mask_pii}
          submitting={analyzing}
          error={intakeError}
          onSubmit={runAnalyze}
        />
      ) : activeVersion && !activeVersion.is_project_request ? (
        <NonProjectGuard
          reason={
            activeVersion.non_project_reason ||
            "This input does not describe a digital project request."
          }
          onReset={handleNewAudit}
        />
      ) : activeVersion ? (
        <>
          <SplitWorkspace
            session={session}
            activeVersion={activeVersion}
            savingBrief={savingBrief}
            reclassifying={reclassifying}
            onNewAudit={handleNewAudit}
            onSelectVersion={setSelectedVersionNum}
            onReclassify={handleReclassify}
            onSaveBrief={handleSaveBrief}
            onOpenReconcile={() => setReconcileOpen(true)}
            onOpenDelete={() => setDeleteOpen(true)}
            onCloseOverlays={() => {
              setReconcileOpen(false);
              setDeleteOpen(false);
            }}
          />

          <ReconcileDrawer
            open={reconcileOpen}
            submitting={reconciling}
            error={reconcileError}
            autoMaskPii={settings.auto_mask_pii}
            onClose={() => setReconcileOpen(false)}
            onSubmit={handleReconcile}
          />

          <DeleteSessionDialog
            open={deleteOpen}
            deleting={deleting}
            title={session.brief.project_title}
            onCancel={() => setDeleteOpen(false)}
            onConfirm={handleConfirmDelete}
          />
        </>
      ) : null}
    </div>
  );
}
