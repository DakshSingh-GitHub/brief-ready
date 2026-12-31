import type { LocalHistoryRecord, SessionResponse } from "@/lib/types";

const DB_NAME = "briefready_history_db";
const DB_VERSION = 1;
const STORE_NAME = "analyses";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable in this environment."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "record_id" });
        store.createIndex("updated_at", "updated_at", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB."));
  });
}

function buildRecord(session: SessionResponse): LocalHistoryRecord {
  const latest = session.versions[session.versions.length - 1];
  const firstMsg = session.messages[0]?.raw_text ?? "";
  const preview =
    firstMsg.length > 160 ? `${firstMsg.slice(0, 157).trimEnd()}…` : firstMsg;

  return {
    record_id: session.session_id,
    session_id: session.session_id,
    title: session.brief.project_title || "Untitled Brief",
    project_type: latest?.project_type ?? session.brief.project_type,
    project_type_label: latest?.project_type_label ?? session.brief.project_type,
    message_preview: preview,
    confirmed_count: latest?.confirmed.length ?? 0,
    unclear_count: latest?.unclear.length ?? 0,
    missing_count: latest?.missing.length ?? 0,
    latest_version: latest?.version ?? session.metadata.latest_version,
    created_at: session.metadata.created_at,
    updated_at: session.metadata.updated_at || session.brief.updated_at,
    session,
  };
}

export async function saveAnalysisRecord(
  session: SessionResponse
): Promise<LocalHistoryRecord | null> {
  // Ephemeral Mode invariant: write ZERO records to client IndexedDB
  if (session.ephemeral) {
    return null;
  }
  const record = buildRecord(session);
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(record); // upsert keyed by session_id prevents duplicate entries on reconcile
    tx.oncomplete = () => {
      db.close();
      resolve(record);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to save record to IndexedDB."));
    };
  });
}

export async function listAnalysisRecords(): Promise<LocalHistoryRecord[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const records = (req.result as LocalHistoryRecord[]) ?? [];
      records.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      db.close();
      resolve(records);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error("Failed to list IndexedDB records."));
    };
  });
}

export async function getAnalysisRecord(
  recordId: string
): Promise<LocalHistoryRecord | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(recordId);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as LocalHistoryRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error("Failed to read IndexedDB record."));
    };
  });
}

export async function deleteAnalysisRecord(recordId: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(recordId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to delete IndexedDB record."));
    };
  });
}

export async function clearAllAnalysisRecords(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to clear IndexedDB history."));
    };
  });
}
