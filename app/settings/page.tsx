"use client";

import React, { useEffect, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { clearAllAnalysisRecords, listAnalysisRecords } from "@/lib/historyDb";
import { useSettings } from "@/lib/settings";
import type { AppSettings, QuestionTone } from "@/lib/types";

const THEME_OPTIONS: Array<{ value: AppSettings["theme"]; label: string; desc: string }> = [
  { value: "light", label: "Light", desc: "Warm cotton paper" },
  { value: "dark", label: "Dark", desc: "Warm charcoal desk" },
  { value: "system", label: "System", desc: "Follow OS preference" },
];

const TONE_OPTIONS: Array<{ value: QuestionTone; label: string; desc: string }> = [
  { value: "friendly", label: "Friendly", desc: "Warm and approachable" },
  { value: "concise", label: "Concise", desc: "Short for chat or DMs" },
  { value: "formal", label: "Formal", desc: "Polite for procurement" },
];

export default function SettingsPage() {
  const { settings, updateSetting, resetSettings } = useSettings();
  const [recordCount, setRecordCount] = useState<number>(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    listAnalysisRecords()
      .then((records) => setRecordCount(records.length))
      .catch(() => setRecordCount(0));
  }, []);

  async function handleClearHistory() {
    await clearAllAnalysisRecords();
    setRecordCount(0);
    setConfirmClear(false);
    setStatusMessage("Local IndexedDB history cleared.");
    setTimeout(() => setStatusMessage(null), 3000);
  }

  function handleReset() {
    resetSettings();
    setStatusMessage("Settings reset to defaults.");
    setTimeout(() => setStatusMessage(null), 3000);
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8">
        <h1
          className="font-display text-[36px] leading-tight font-normal"
          style={{ color: "var(--text-primary)" }}
        >
          General Settings
        </h1>
        <p className="mt-2 text-[15px]" style={{ color: "var(--text-secondary)" }}>
          Every preference below saves locally in your browser and immediately controls how the analysis workspace behaves.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="mb-6 rounded-[12px] border px-4 py-3 text-[13px] font-medium"
          style={{
            backgroundColor: "var(--confirmed-bg)",
            borderColor: "var(--confirmed-border)",
            color: "var(--confirmed-fg)",
          }}
        >
          {statusMessage}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {/* 1. Appearance */}
        <section className="proof-card p-6">
          <h2 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
            Appearance
          </h2>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Switch between warm cotton light mode, warm charcoal dark mode, or follow your system preference.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map((opt) => {
              const active = settings.theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateSetting("theme", opt.value)}
                  aria-pressed={active}
                  className="rounded-[12px] border p-3 text-left transition-colors"
                  style={{
                    backgroundColor: active ? "var(--accent-soft)" : "var(--bg-canvas)",
                    borderColor: active ? "var(--accent)" : "var(--border-hairline)",
                  }}
                >
                  <span
                    className="block text-[14px] font-medium"
                    style={{ color: active ? "var(--accent)" : "var(--text-primary)" }}
                  >
                    {opt.label}
                  </span>
                  <span className="mt-0.5 block text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Default client question tone */}
        <section className="proof-card p-6">
          <h2 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
            Default client question tone
          </h2>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Sets the default tone selected on the Questions tab and used for Email, WhatsApp, and Markdown copy exports.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {TONE_OPTIONS.map((opt) => {
              const active = settings.default_tone === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateSetting("default_tone", opt.value)}
                  aria-pressed={active}
                  className="rounded-[12px] border p-3 text-left transition-colors"
                  style={{
                    backgroundColor: active ? "var(--accent-soft)" : "var(--bg-canvas)",
                    borderColor: active ? "var(--accent)" : "var(--border-hairline)",
                  }}
                >
                  <span
                    className="block text-[14px] font-medium"
                    style={{ color: active ? "var(--accent)" : "var(--text-primary)" }}
                  >
                    {opt.label}
                  </span>
                  <span className="mt-0.5 block text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Auto-Mask PII */}
        <section className="proof-card flex items-start justify-between gap-4 p-6">
          <div>
            <h2 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
              Auto-mask detected PII before analysis
            </h2>
            <p className="mt-1 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Automatically replaces detected emails, phone numbers, and API keys with{" "}
              <code className="font-mono text-[12px]">[EMAIL_1]</code>,{" "}
              <code className="font-mono text-[12px]">[PHONE_1]</code>, and{" "}
              <code className="font-mono text-[12px]">[API_KEY_1]</code> before submitting text to the backend API.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.auto_mask_pii}
            onClick={() => updateSetting("auto_mask_pii", !settings.auto_mask_pii)}
            className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors"
            style={{
              backgroundColor: settings.auto_mask_pii ? "var(--accent)" : "var(--bg-raised)",
              borderColor: settings.auto_mask_pii ? "var(--accent)" : "var(--border-strong)",
            }}
          >
            <span
              className="inline-block h-5 w-5 rounded-full transition-transform"
              style={{
                backgroundColor: settings.auto_mask_pii ? "var(--accent-fg)" : "var(--bg-card)",
                transform: settings.auto_mask_pii ? "translateX(22px)" : "translateX(3px)",
              }}
            />
          </button>
        </section>

        {/* 4. Default Ephemeral Mode */}
        <section className="proof-card flex items-start justify-between gap-4 p-6">
          <div>
            <h2 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
              Default Ephemeral Mode (&ldquo;Do Not Save&rdquo;)
            </h2>
            <p className="mt-1 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              When turned on, every new audit skips both backend cloud storage and browser IndexedDB history.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.default_ephemeral}
            onClick={() => updateSetting("default_ephemeral", !settings.default_ephemeral)}
            className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors"
            style={{
              backgroundColor: settings.default_ephemeral ? "var(--accent)" : "var(--bg-raised)",
              borderColor: settings.default_ephemeral ? "var(--accent)" : "var(--border-strong)",
            }}
          >
            <span
              className="inline-block h-5 w-5 rounded-full transition-transform"
              style={{
                backgroundColor: settings.default_ephemeral
                  ? "var(--accent-fg)"
                  : "var(--bg-card)",
                transform: settings.default_ephemeral ? "translateX(22px)" : "translateX(3px)",
              }}
            />
          </button>
        </section>

        {/* 5. Local Data & Reset */}
        <section className="proof-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[16px] font-medium" style={{ color: "var(--text-primary)" }}>
                Local data & reset
              </h2>
              <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
                Currently storing{" "}
                <span className="font-mono font-medium tabular-nums">{recordCount}</span> saved{" "}
                {recordCount === 1 ? "audit" : "audits"} in browser IndexedDB.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3.5 text-[13px] font-medium"
                    style={{
                      backgroundColor: "var(--contradiction-fg)",
                      color: "#ffffff",
                    }}
                  >
                    Confirm clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="btn-secondary h-9 px-3.5 text-[13px] font-medium"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  disabled={recordCount === 0}
                  className="btn-secondary inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium disabled:opacity-50"
                >
                  <Trash2 size={14} strokeWidth={1.5} />
                  <span>Clear local history</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium"
              >
                <RotateCcw size={14} strokeWidth={1.5} />
                <span>Reset defaults</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
