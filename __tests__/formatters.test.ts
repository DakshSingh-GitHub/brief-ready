import { describe, expect, it } from "vitest";
import { formatEmailCopy, formatMarkdownBrief, formatWhatsAppCopy } from "@/lib/formatters";
import type { SessionResponse } from "@/lib/types";
import { TBC_MARKER } from "@/lib/types";

const mockSession: SessionResponse = {
  session_id: "sess_abc12345",
  ephemeral: false,
  metadata: {
    session_id: "sess_abc12345",
    created_at: "2026-12-30T18:00:00Z",
    updated_at: "2026-12-30T18:00:00Z",
    latest_version: 1,
    message_count: 1,
    project_type: "marketing_site",
    ephemeral: false,
    pii_redacted: false,
  },
  messages: [
    {
      message_id: "msg_001",
      index: 1,
      role: "initial_request",
      raw_text: "Build a modern website quickly.",
      redacted: false,
      created_at: "2026-12-30T18:00:00Z",
    },
  ],
  versions: [
    {
      version: 1,
      created_at: "2026-12-30T18:00:00Z",
      is_project_request: true,
      non_project_reason: null,
      project_type: "marketing_site",
      project_type_label: "Marketing Site",
      project_type_overridden: false,
      confirmed: [],
      unclear: [],
      missing: [],
      contradictions: [],
      quarantined: [],
      vague_terms: [],
      questions: [
        {
          id: "q_1",
          rubric_key: "page_count",
          question_friendly: "Friendly page count?",
          question_concise: "Concise page count?",
          question_formal: "Formal page count.",
          why_it_matters: "Affects build scope.",
          impact_scores: { scope: 5, cost: 5, timeline: 4, blocker: 5 },
          priority_score: 4.8,
          selected: true,
        },
      ],
      diff: null,
    },
  ],
  brief: {
    project_title: "Northstar Site",
    project_type: "marketing_site",
    fields: [
      { key: "core_features", label: "Deliverable", value: "Website build", is_tbc: false, source_item_ids: ["c_1"] },
      { key: "page_count", label: "Page Count", value: TBC_MARKER, is_tbc: true, source_item_ids: [] },
    ],
    deliverables_checklist: [
      { id: "chk_1", text: "Website build", status: "confirmed", checked: false, source_item_id: "c_1" },
      { id: "chk_2", text: "Page Count — To be confirmed", status: "tbc", checked: false, source_item_id: null },
    ],
    notes: "",
    updated_at: "2026-12-30T18:00:00Z",
  },
  pii_findings: [],
  ai_disclosure: {
    draft_notice: "AI-assisted draft",
    provider_notice: "Gemini API Paid Tier",
    retention_notice: "7-day retention",
  },
};

describe("copy formatters", () => {
  const selected = new Set(["q_1"]);

  it("formats email with selected tone and appends signature", () => {
    const out = formatEmailCopy(mockSession, "formal", selected, "Best regards,\nRohan Verma");
    expect(out).toContain("Formal page count.");
    expect(out).toContain("Best regards,\nRohan Verma");
    expect(out).toContain("Deliverable: Website build");
  });

  it("formats WhatsApp copy concisely and appends signature", () => {
    const out = formatWhatsAppCopy(mockSession, "concise", selected, "— Rohan");
    expect(out).toContain("Concise page count?");
    expect(out).toContain("*Northstar Site*");
    expect(out).toContain("— Rohan");
  });

  it("formats markdown brief with literal To be confirmed marker", () => {
    const out = formatMarkdownBrief(mockSession, "friendly", selected);
    expect(out).toContain("## Confirmed-Only Brief");
    expect(out).toContain(`**Page Count:** ${TBC_MARKER}`);
    expect(out).toContain("Friendly page count?");
    expect(out).toContain("**[CRITICAL]**");
  });

  it("includes cost, timeline, and technical complexity notes when enabled", () => {
    const emailOut = formatEmailCopy(mockSession, "friendly", selected, undefined, true);
    expect(emailOut).toContain("Why it matters (CRITICAL): Affects build scope.");

    const mdOut = formatMarkdownBrief(mockSession, "friendly", selected, true);
    expect(mdOut).toContain("**Cost:**");
    expect(mdOut).toContain("**Timeline:**");
    expect(mdOut).toContain("**Technical Complexity:**");
  });
});
