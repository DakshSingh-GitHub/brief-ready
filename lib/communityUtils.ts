import type { CommunityReply, ReactionCounts, ReplyTreeNode } from "@/lib/types";

export const USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9._-]{1,22}[a-z0-9])$/;

export const EMPTY_REACTION_COUNTS: ReactionCounts = {
  like: 0,
  insightful: 0,
  helpful: 0,
  agree: 0,
};

/**
 * Normalize a raw handle into a valid lowercase username (3–24 chars).
 */
export function normalizeUsername(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9._-]/g, "_")
    .replace(/[._-]{2,}/g, "_")
    .replace(/^[._-]+/, "")
    .replace(/[._-]+$/, "")
    .slice(0, 24)
    .replace(/[._-]+$/, "");

  if (cleaned.length === 0) return "member";
  if (cleaned.length < 3) return `${cleaned}000`.slice(0, 3);
  return cleaned;
}

/**
 * Derive the default username from an email address (local-part before "@").
 * Example: "xyz@gmail.com" -> "xyz".
 */
export function deriveBaseUsername(email: string | null | undefined, fallbackUid = ""): string {
  const trimmed = (email ?? "").trim();
  if (trimmed.includes("@")) {
    const localPart = trimmed.split("@")[0] ?? "";
    if (localPart.trim()) {
      return normalizeUsername(localPart);
    }
  }
  if (fallbackUid.trim()) {
    return normalizeUsername(`user_${fallbackUid.slice(0, 8)}`);
  }
  return "member";
}

export function validateUsername(raw: string): { valid: boolean; normalized: string; error?: string } {
  const normalized = raw.trim().toLowerCase().replace(/^@+/, "");
  if (normalized.length < 3) {
    return { valid: false, normalized, error: "Username must be at least 3 characters." };
  }
  if (normalized.length > 24) {
    return { valid: false, normalized, error: "Username must be 24 characters or fewer." };
  }
  if (!USERNAME_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "Use lowercase letters, numbers, dots, underscores, or hyphens (start/end with a letter or number).",
    };
  }
  return { valid: true, normalized };
}

/**
 * Build candidate unique usernames starting with the exact base username.
 */
export function buildUsernameCandidates(base: string, uid: string): string[] {
  const cleanBase = normalizeUsername(base);
  const candidates = [cleanBase];
  for (let i = 2; i <= 15; i += 1) {
    const suffix = String(i);
    const prefix = cleanBase.slice(0, 24 - suffix.length).replace(/[._-]+$/, "") || "user";
    candidates.push(`${prefix}${suffix}`);
  }
  const uidSuffix = uid.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 6) || "1";
  const prefix = cleanBase.slice(0, 23 - uidSuffix.length).replace(/[._-]+$/, "") || "user";
  candidates.push(`${prefix}_${uidSuffix}`);
  return Array.from(new Set(candidates)).map((c) => normalizeUsername(c));
}

export function getFollowId(followerUid: string, targetUid: string): string {
  return `${followerUid}_${targetUid}`;
}

export function getConversationId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join("__");
}

export function getSortedParticipants(uidA: string, uidB: string): [string, string] {
  const sorted = [uidA, uidB].sort();
  return [sorted[0], sorted[1]];
}

/**
 * Build a nested tree of replies from a flat list sorted chronologically.
 * Orphaned child replies (if a parent wasn't loaded) safely attach at root.
 */
export function buildReplyTree(replies: CommunityReply[]): ReplyTreeNode[] {
  const nodes = new Map<string, ReplyTreeNode>();
  const roots: ReplyTreeNode[] = [];

  for (const reply of replies) {
    nodes.set(reply.id, { ...reply, children: [] });
  }

  for (const reply of replies) {
    const node = nodes.get(reply.id);
    if (!node) continue;
    if (reply.parentReplyId && nodes.has(reply.parentReplyId)) {
      nodes.get(reply.parentReplyId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export function getInitials(name: string, fallback = "U"): string {
  const source = name.trim() || fallback.trim() || "U";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  const ms = date.getTime();
  if (Number.isNaN(ms)) return "";
  const diffSec = Math.floor((Date.now() - ms) / 1000);
  if (diffSec < 45) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function getProfileUrl(username: string): string {
  return `/user/${encodeURIComponent(username)}`;
}

/**
 * Safely normalize external profile URLs (allowing only http/https).
 */
export function safeExternalUrl(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function createEntryId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export type TextSegment =
  | { type: "text"; value: string }
  | { type: "link"; label: string; href: string };

const LINK_PATTERN = /\[([^\]\n]{1,120})\]\(((?:https?:\/\/|www\.)[^\s)]+)\)|((?:https?:\/\/|www\.)[^\s<]+)/gi;

/**
 * Split plain text into text and safe http/https link segments.
 * Supports both markdown links [label](url) and raw URLs.
 */
export function parseTextWithLinks(text: string): TextSegment[] {
  if (!text) return [];
  const segments: TextSegment[] = [];
  const pushText = (value: string) => {
    if (!value) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.type === "text") {
      prev.value += value;
    } else {
      segments.push({ type: "text", value });
    }
  };
  let lastIndex = 0;

  for (const match of text.matchAll(LINK_PATTERN)) {
    const start = match.index ?? 0;
    const rawMatch = match[0];

    if (start > lastIndex) {
      pushText(text.slice(lastIndex, start));
    }

    const mdLabel = match[1];
    const mdUrl = match[2];
    const bareUrl = match[3];

    if (mdLabel && mdUrl) {
      const safe = safeExternalUrl(mdUrl);
      if (safe) {
        segments.push({ type: "link", label: mdLabel.trim(), href: safe });
      } else {
        pushText(rawMatch);
      }
      lastIndex = start + rawMatch.length;
    } else if (bareUrl) {
      // Strip trailing punctuation that usually ends a sentence.
      let cleaned = bareUrl;
      let trailing = "";
      while (cleaned.length > 0 && /[.,!?;:)\]]$/.test(cleaned)) {
        if (cleaned.endsWith(")") && (cleaned.match(/\(/g)?.length ?? 0) >= (cleaned.match(/\)/g)?.length ?? 0)) {
          break;
        }
        trailing = cleaned.slice(-1) + trailing;
        cleaned = cleaned.slice(0, -1);
      }

      const safe = safeExternalUrl(cleaned);
      if (safe) {
        segments.push({ type: "link", label: cleaned, href: safe });
        if (trailing) pushText(trailing);
      } else {
        pushText(rawMatch);
      }
      lastIndex = start + rawMatch.length;
    }
  }

  if (lastIndex < text.length) {
    pushText(text.slice(lastIndex));
  }

  return segments;
}
