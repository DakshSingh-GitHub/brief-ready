import React from "react";
import Link from "next/link";

export function DisclosureFooter() {
  return (
    <footer
      className="no-print border-t"
      style={{
        backgroundColor: "var(--bg-canvas)",
        borderColor: "var(--border-hairline)",
      }}
    >
      <div className="mx-auto flex max-w-[1520px] flex-col gap-3 px-4 py-6 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-col gap-1">
          <p style={{ color: "var(--text-secondary)" }}>
            AI-assisted draft review. Every displayed quote is deterministically verified in Python; unresolved items remain marked To be confirmed.
          </p>
          <p style={{ color: "var(--text-muted)" }}>
            Gemini API Paid Tier — inputs excluded from model training. Saved cloud sessions auto-expire after 7 days; Ephemeral Mode saves nothing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 shrink-0" style={{ color: "var(--text-secondary)" }}>
          <Link href="/visuals" className="hover:underline">
            3D Visuals
          </Link>
          <Link href="/how-to-use" className="hover:underline">
            How to use
          </Link>
          <Link href="/dashboard/judgements" className="hover:underline">
            Judgements guide
          </Link>
          <Link href="/settings" className="hover:underline">
            Settings
          </Link>
          <span style={{ color: "var(--text-muted)" }}>Team NULL</span>
        </div>
      </div>
    </footer>
  );
}
