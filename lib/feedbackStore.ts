import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase";
import { isDemoMode } from "@/lib/demoStore";

export type FeedbackCategory = "bug" | "feature" | "ux" | "general";
export type FeedbackStatus = "open" | "reviewed" | "resolved";

export const FEEDBACK_CATEGORIES: Array<{
  value: FeedbackCategory;
  label: string;
  description: string;
}> = [
  { value: "bug", label: "Bug report", description: "Something broken or behaving unexpectedly" },
  { value: "feature", label: "Feature request", description: "An idea or workflow you want added" },
  { value: "ux", label: "UX / Design", description: "Layout, clarity, or usability feedback" },
  { value: "general", label: "General", description: "Anything else on your mind" },
];

export const FEEDBACK_STATUSES: Array<{ value: FeedbackStatus; label: string }> = [
  { value: "open", label: "Open" },
  { value: "reviewed", label: "Reviewed" },
  { value: "resolved", label: "Resolved" },
];

export interface FeedbackRecord {
  id: string;
  authorUid: string;
  authorUsername: string;
  authorDisplayName: string;
  category: FeedbackCategory;
  rating: number;
  message: string;
  pagePath?: string;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt: string;
  storage?: "firestore" | "local";
}

const LOCAL_FEEDBACK_KEY = "briefready_local_feedback_v1";

function normalizeHandle(raw: string | undefined | null): string {
  return (raw ?? "").trim().toLowerCase().replace(/^@+/, "");
}

/**
 * Reads the configured admin username from NEXT_PUBLIC_ADMIN_USERNAME.
 * Never hardcode an admin username in source code.
 */
export function getConfiguredAdminUsername(): string {
  return normalizeHandle(process.env.NEXT_PUBLIC_ADMIN_USERNAME);
}

export function isAdminUsername(username: string | undefined | null): boolean {
  const configured = getConfiguredAdminUsername();
  if (!configured) return false;
  return normalizeHandle(username) === configured;
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function loadLocalFeedback(): FeedbackRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_FEEDBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FeedbackRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalFeedback(items: FeedbackRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors.
  }
}

export async function submitFeedback(params: {
  authorUid: string;
  authorUsername: string;
  authorDisplayName: string;
  category: FeedbackCategory;
  rating: number;
  message: string;
  pagePath?: string;
}): Promise<{ id: string; storage: "firestore" | "local" }> {
  const message = params.message.trim().slice(0, 3000);
  if (!message) {
    throw new Error("Please write your feedback before submitting.");
  }
  const rating = Math.min(5, Math.max(1, Math.round(params.rating)));
  const pagePath = params.pagePath?.trim().slice(0, 200) || undefined;
  const nowIso = new Date().toISOString();

  const auth = getFirebaseAuth();
  const db = getFirebaseDb();
  const canUseFirestore = Boolean(db && auth?.currentUser && !isDemoMode());

  if (canUseFirestore && db && auth?.currentUser) {
    const ref = await addDoc(collection(db, "feedback"), {
      authorUid: auth.currentUser.uid,
      authorUsername: params.authorUsername.slice(0, 32),
      authorDisplayName: params.authorDisplayName.slice(0, 80),
      category: params.category,
      rating,
      message,
      ...(pagePath ? { pagePath } : {}),
      status: "open",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: ref.id, storage: "firestore" };
  }

  const localItem: FeedbackRecord = {
    id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    authorUid: params.authorUid,
    authorUsername: params.authorUsername.slice(0, 32),
    authorDisplayName: params.authorDisplayName.slice(0, 80),
    category: params.category,
    rating,
    message,
    pagePath,
    status: "open",
    createdAt: nowIso,
    updatedAt: nowIso,
    storage: "local",
  };
  const existing = loadLocalFeedback();
  saveLocalFeedback([localItem, ...existing]);
  return { id: localItem.id, storage: "local" };
}

export function subscribeFeedback(
  onData: (items: FeedbackRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) {
    onData(loadLocalFeedback());
    return () => {};
  }

  const q = query(collection(db, "feedback"), orderBy("createdAt", "desc"), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const remote: FeedbackRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorUid: String(data.authorUid ?? ""),
          authorUsername: String(data.authorUsername ?? ""),
          authorDisplayName: String(data.authorDisplayName ?? ""),
          category: (data.category as FeedbackCategory) || "general",
          rating: typeof data.rating === "number" ? data.rating : 5,
          message: String(data.message ?? ""),
          pagePath: typeof data.pagePath === "string" ? data.pagePath : undefined,
          status: (data.status as FeedbackStatus) || "open",
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
          storage: "firestore",
        };
      });
      const local = loadLocalFeedback();
      const merged = [...remote, ...local].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      onData(merged);
    },
    (err) => {
      onData(loadLocalFeedback());
      onError?.(err);
    }
  );
}

export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus,
  storage: "firestore" | "local" = "firestore"
): Promise<void> {
  if (storage === "local") {
    const items = loadLocalFeedback().map((item) =>
      item.id === id ? { ...item, status, updatedAt: new Date().toISOString() } : item
    );
    saveLocalFeedback(items);
    return;
  }
  const db = getFirebaseDb();
  if (!db) throw new Error("Cloud Firestore is not configured.");
  await updateDoc(doc(db, "feedback", id), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteFeedbackItem(
  id: string,
  storage: "firestore" | "local" = "firestore"
): Promise<void> {
  if (storage === "local") {
    const items = loadLocalFeedback().filter((item) => item.id !== id);
    saveLocalFeedback(items);
    return;
  }
  const db = getFirebaseDb();
  if (!db) throw new Error("Cloud Firestore is not configured.");
  await deleteDoc(doc(db, "feedback", id));
}
