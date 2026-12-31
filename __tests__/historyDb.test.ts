import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearAllAnalysisRecords,
  deleteAnalysisRecord,
  getAnalysisRecord,
  listAnalysisRecords,
  saveAnalysisRecord,
} from "@/lib/historyDb";
import type { SessionResponse } from "@/lib/types";

function makeSession(overrides: Partial<SessionResponse> = {}): SessionResponse {
  const sid = overrides.session_id ?? "sess_test0001";
  const ts = overrides.metadata?.updated_at ?? "2026-12-30T18:00:00Z";
  return {
    session_id: sid,
    ephemeral: false,
    metadata: {
      session_id: sid,
      created_at: ts,
      updated_at: ts,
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
        created_at: ts,
      },
    ],
    versions: [
      {
        version: 1,
        created_at: ts,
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
        questions: [],
        diff: null,
      },
    ],
    brief: {
      project_title: "Modern Website",
      project_type: "marketing_site",
      fields: [],
      deliverables_checklist: [],
      notes: "",
      updated_at: ts,
    },
    pii_findings: [],
    ai_disclosure: {
      draft_notice: "AI-assisted draft",
      provider_notice: "Gemini API Paid Tier",
      retention_notice: "7-day retention",
    },
    ...overrides,
  };
}

describe("IndexedDB local history store", () => {
  beforeEach(async () => {
    await clearAllAnalysisRecords();
  });

  it("saves and lists records sorted newest first", async () => {
    await saveAnalysisRecord(
      makeSession({
        session_id: "sess_older",
        metadata: { ...makeSession().metadata, session_id: "sess_older", updated_at: "2026-12-30T10:00:00Z" },
      })
    );
    await saveAnalysisRecord(
      makeSession({
        session_id: "sess_newer",
        metadata: { ...makeSession().metadata, session_id: "sess_newer", updated_at: "2026-12-30T18:00:00Z" },
      })
    );

    const list = await listAnalysisRecords();
    expect(list.map((r) => r.session_id)).toEqual(["sess_newer", "sess_older"]);
  });

  it("writes ZERO records when session is ephemeral", async () => {
    const saved = await saveAnalysisRecord(
      makeSession({ session_id: "sess_ephemeral", ephemeral: true })
    );
    expect(saved).toBeNull();
    expect(await listAnalysisRecords()).toEqual([]);
  });

  it("upserts existing record on reconciled v2 without creating duplicates", async () => {
    const v1 = makeSession({ session_id: "sess_reconcile" });
    await saveAnalysisRecord(v1);

    const v2 = makeSession({
      session_id: "sess_reconcile",
      metadata: {
        ...v1.metadata,
        latest_version: 2,
        message_count: 2,
        updated_at: "2026-12-30T19:00:00Z",
      },
      versions: [
        ...v1.versions,
        { ...v1.versions[0], version: 2, created_at: "2026-12-30T19:00:00Z" },
      ],
    });
    await saveAnalysisRecord(v2);

    const list = await listAnalysisRecords();
    expect(list).toHaveLength(1);
    expect(list[0].latest_version).toBe(2);
    expect((await getAnalysisRecord("sess_reconcile"))?.session.versions).toHaveLength(2);
  });

  it("deletes a single record and clears all records", async () => {
    await saveAnalysisRecord(makeSession({ session_id: "sess_one" }));
    await saveAnalysisRecord(makeSession({ session_id: "sess_two" }));
    await deleteAnalysisRecord("sess_one");
    expect((await listAnalysisRecords()).map((r) => r.session_id)).toEqual(["sess_two"]);

    await clearAllAnalysisRecords();
    expect(await listAnalysisRecords()).toEqual([]);
  });
});
