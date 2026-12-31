"use client";

import React, { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import {
  TBC_MARKER,
  type ActiveHighlight,
  type AnalysisVersion,
  type EditableBrief,
} from "@/lib/types";

interface EditableBriefPaneProps {
  brief: EditableBrief;
  version: AnalysisVersion;
  saving: boolean;
  onSaveBrief: (next: EditableBrief) => void;
  onJumpToSpan: (h: ActiveHighlight) => void;
}

export function EditableBriefPane({
  brief,
  version,
  saving,
  onSaveBrief,
  onJumpToSpan,
}: EditableBriefPaneProps) {
  const [draft, setDraft] = useState<EditableBrief>(brief);
  const [newItemText, setNewItemText] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  function findSourceHighlight(sourceId: string): ActiveHighlight | null {
    const item = version.confirmed.find((c) => c.id === sourceId);
    if (!item) return null;
    return {
      message_id: item.span.message_id,
      start: item.span.start,
      end: item.span.end,
      kind: "confirmed",
      item_id: item.id,
    };
  }

  function handleSave() {
    onSaveBrief({ ...draft, updated_at: new Date().toISOString() });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  function handleAddChecklistItem() {
    const clean = newItemText.trim();
    if (!clean) return;
    setDraft((prev) => ({
      ...prev,
      deliverables_checklist: [
        ...prev.deliverables_checklist,
        {
          id: `chk_u_${Date.now()}`,
          text: clean,
          status: "confirmed",
          checked: false,
          source_item_id: null,
        },
      ],
    }));
    setNewItemText("");
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        className="rounded-[12px] border px-4 py-3 text-[13px]"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-hairline)",
          color: "var(--text-secondary)",
        }}
      >
        <strong>AI-assisted draft — Confirmed facts only.</strong> Unresolved fields stay explicitly marked{" "}
        <span className="font-mono text-[12px]">{TBC_MARKER}</span> until confirmed by the client.
      </div>

      {/* Project Title */}
      <div className="proof-card p-4">
        <label
          htmlFor="brief-title-input"
          className="mb-1.5 block text-[12px] font-medium"
          style={{ color: "var(--text-muted)" }}
        >
          Project title
        </label>
        <input
          id="brief-title-input"
          type="text"
          value={draft.project_title}
          onChange={(e) => setDraft((prev) => ({ ...prev, project_title: e.target.value }))}
          className="h-10 w-full rounded-[10px] border px-3 text-[15px] font-medium"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
          }}
        />
      </div>

      {/* Brief fields */}
      <div className="flex flex-col gap-3">
        {draft.fields.map((field, idx) => (
          <div
            key={field.key}
            className="rounded-[14px] border p-4"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: field.is_tbc ? "var(--border-strong)" : "var(--border-hairline)",
              borderStyle: field.is_tbc ? "dashed" : "solid",
            }}
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={`brief-field-${field.key}`}
                className="text-[13px] font-medium"
                style={{ color: "var(--text-primary)" }}
              >
                {field.label}
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                {field.source_item_ids.map((sid) => {
                  const target = findSourceHighlight(sid);
                  if (!target) return null;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => onJumpToSpan(target)}
                      className="rounded-[6px] px-2 py-0.5 font-mono text-[11px] hover:underline"
                      style={{
                        backgroundColor: "var(--confirmed-bg)",
                        color: "var(--confirmed-fg)",
                      }}
                    >
                      Source {target.start}–{target.end}
                    </button>
                  );
                })}
                {field.is_tbc && (
                  <span
                    className="rounded-[6px] px-2 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: "var(--unclear-bg)",
                      color: "var(--unclear-fg)",
                    }}
                  >
                    {TBC_MARKER}
                  </span>
                )}
              </div>
            </div>

            <textarea
              id={`brief-field-${field.key}`}
              rows={field.value.length > 90 ? 3 : 2}
              value={field.value}
              onChange={(e) => {
                const val = e.target.value;
                setDraft((prev) => {
                  const nextFields = [...prev.fields];
                  nextFields[idx] = {
                    ...nextFields[idx],
                    value: val,
                    is_tbc: val.trim().toLowerCase() === TBC_MARKER.toLowerCase() || !val.trim(),
                  };
                  return { ...prev, fields: nextFields };
                });
              }}
              className="w-full resize-y rounded-[10px] border p-2.5 text-[14px] leading-relaxed"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
                color: field.is_tbc ? "var(--text-muted)" : "var(--text-primary)",
              }}
            />
          </div>
        ))}
      </div>

      {/* Deliverables checklist */}
      <section className="proof-card p-4">
        <h3 className="mb-3 text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
          Deliverables checklist
        </h3>

        <ul className="flex flex-col gap-2">
          {draft.deliverables_checklist.map((item, idx) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 rounded-[10px] border px-3 py-2"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setDraft((prev) => {
                    const list = [...prev.deliverables_checklist];
                    list[idx] = { ...list[idx], checked };
                    return { ...prev, deliverables_checklist: list };
                  });
                }}
                aria-label={`Mark "${item.text}" complete`}
                className="h-4 w-4 shrink-0 rounded accent-[var(--accent)]"
              />
              <input
                type="text"
                value={item.text}
                onChange={(e) => {
                  const text = e.target.value;
                  setDraft((prev) => {
                    const list = [...prev.deliverables_checklist];
                    list[idx] = { ...list[idx], text };
                    return { ...prev, deliverables_checklist: list };
                  });
                }}
                className="min-w-0 flex-1 bg-transparent text-[14px] focus:outline-none"
                style={{
                  color: item.status === "tbc" ? "var(--text-muted)" : "var(--text-primary)",
                  textDecoration: item.checked ? "line-through" : "none",
                }}
              />
              <span
                className="shrink-0 rounded-[6px] px-1.5 py-0.5 font-mono text-[10px]"
                style={{
                  backgroundColor:
                    item.status === "confirmed" ? "var(--confirmed-bg)" : "var(--missing-bg)",
                  color:
                    item.status === "confirmed" ? "var(--confirmed-fg)" : "var(--missing-fg)",
                }}
              >
                {item.status === "confirmed" ? "Confirmed" : "TBC"}
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    deliverables_checklist: prev.deliverables_checklist.filter((_, i) => i !== idx),
                  }))
                }
                aria-label="Remove checklist item"
                className="btn-ghost flex h-7 w-7 shrink-0 items-center justify-center"
              >
                <Trash2 size={14} strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddChecklistItem();
              }
            }}
            placeholder="Add checklist item..."
            className="h-9 flex-1 rounded-[10px] border px-3 text-[13px]"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          />
          <button
            type="button"
            onClick={handleAddChecklistItem}
            className="btn-secondary inline-flex h-9 items-center gap-1 px-3 text-[13px] font-medium"
          >
            <Plus size={14} strokeWidth={1.5} />
            <span>Add</span>
          </button>
        </div>
      </section>

      {/* Notes */}
      <div className="proof-card p-4">
        <label
          htmlFor="brief-notes"
          className="mb-1.5 block text-[13px] font-medium"
          style={{ color: "var(--text-primary)" }}
        >
          Internal notes
        </label>
        <textarea
          id="brief-notes"
          rows={3}
          value={draft.notes}
          onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
          placeholder="Call reminders, internal trade-offs, or questions to raise later..."
          className="w-full rounded-[10px] border p-3 text-[14px]"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
          }}
        />
      </div>

      <div className="no-print flex items-center justify-between pt-1">
        <div>
          {savedNotice && (
            <span
              className="inline-flex items-center gap-1.5 text-[13px] font-medium"
              style={{ color: "var(--confirmed-fg)" }}
            >
              <Check size={15} strokeWidth={1.5} />
              Brief saved
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-primary h-10 px-5 text-[14px] font-medium"
        >
          {saving ? "Saving..." : "Save brief edits"}
        </button>
      </div>
    </div>
  );
}
