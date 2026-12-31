"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Link2, Plus, Save, Send, X } from "lucide-react";
import { useCommunity } from "@/components/community/CommunityProvider";
import { UserAvatar } from "@/components/community/UserAvatar";
import { createPost, updatePost } from "@/lib/communityStore";
import { safeExternalUrl } from "@/lib/communityUtils";
import {
  POST_CATEGORY_OPTIONS,
  type CommunityPost,
  type PostCategory,
} from "@/lib/types";

export function PostComposer({
  initialPost,
  onPosted,
  onCancel,
}: {
  initialPost?: CommunityPost | null;
  onPosted?: () => void;
  onCancel?: () => void;
}) {
  const { actor } = useCommunity();
  const isEditing = Boolean(initialPost);

  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [content, setContent] = useState(initialPost?.content ?? "");
  const [category, setCategory] = useState<PostCategory>(initialPost?.category ?? "general");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  function handleInsertLink() {
    const safe = safeExternalUrl(linkUrl);
    if (!safe) {
      setLinkError("Enter a valid http:// or https:// URL.");
      return;
    }
    const cleanLabel = linkLabel.trim().replace(/[\[\]]/g, "");
    const snippet = cleanLabel ? `[${cleanLabel}](${safe})` : safe;

    const el = textareaRef.current;
    if (el && typeof el.selectionStart === "number" && typeof el.selectionEnd === "number") {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const before = content.slice(0, start);
      const after = content.slice(end);
      const padBefore = before.length > 0 && !/\s$/.test(before) ? " " : "";
      const padAfter = after.length > 0 && !/^\s/.test(after) ? " " : "";
      const next = `${before}${padBefore}${snippet}${padAfter}${after}`.slice(0, 4000);
      setContent(next);
    } else {
      const sep = content.length > 0 && !/\s$/.test(content) ? " " : "";
      setContent(`${content}${sep}${snippet}`.slice(0, 4000));
    }

    setLinkUrl("");
    setLinkLabel("");
    setLinkError(null);
    setLinkOpen(false);
  }

  if (!actor) {
    return (
      <section className="proof-panel flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            className="font-display text-[22px] leading-snug font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            Share a post with the community
          </h2>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Sign in to publish posts, react, reply in nested threads, follow peers, and send direct messages.
          </p>
        </div>
        <Link
          href="/login?next=%2Fcommunity%2Ffeed%2Fpost"
          className="btn-primary inline-flex h-10 shrink-0 items-center justify-center px-5 text-[14px] font-medium"
        >
          Sign in to post
        </Link>
      </section>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!actor) return;
    const trimmed = content.trim();
    if (!trimmed) {
      setError("Write something before posting.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      if (initialPost) {
        await updatePost(initialPost.id, {
          title,
          content: trimmed,
          category,
        });
      } else {
        await createPost({
          author: actor,
          title,
          content: trimmed,
          category,
        });
        setTitle("");
        setContent("");
        setCategory("general");
      }
      onPosted?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEditing
          ? "Could not save post changes."
          : "Could not publish post."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="proof-panel flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <UserAvatar
          photoURL={actor.photoURL}
          name={actor.displayName}
          fallback={actor.username}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-medium"
          style={{
            backgroundColor: "var(--accent-soft)",
            color: "var(--accent)",
          }}
        />
        <div className="min-w-0">
          <p
            className="truncate text-[14px] font-medium"
            style={{ color: "var(--text-primary)" }}
          >
            {actor.displayName}
          </p>
          <p className="truncate font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
            {isEditing ? `Editing post as @${actor.username}` : `Posting as @${actor.username}`}
          </p>
        </div>
      </div>

      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={140}
        placeholder="Optional headline..."
        aria-label="Post headline"
        className="h-10 w-full rounded-[10px] border px-3 text-[14px] font-medium"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-hairline)",
          color: "var(--text-primary)",
        }}
      />

      <textarea
        ref={textareaRef}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={6}
        maxLength={4000}
        placeholder="Share a brief review takeaway, ask a scoping question, or start a discussion... (paste a URL or use Add link)"
        aria-label="Post content"
        className="w-full resize-y rounded-[10px] border p-3 text-[14px] leading-relaxed"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-hairline)",
          color: "var(--text-primary)",
        }}
      />

      {linkOpen ? (
        <div
          className="flex flex-col gap-2.5 rounded-[10px] border p-3 sm:flex-row sm:items-end"
          style={{
            backgroundColor: "var(--bg-raised)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="flex-1">
            <label
              htmlFor="post-link-url"
              className="mb-1 block text-[12px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Link URL
            </label>
            <input
              id="post-link-url"
              type="text"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                setLinkError(null);
              }}
              placeholder="https://example.com"
              className="h-9 w-full rounded-[8px] border px-3 font-mono text-[13px]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            />
          </div>
          <div className="flex-1">
            <label
              htmlFor="post-link-label"
              className="mb-1 block text-[12px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Label <span style={{ color: "var(--text-muted)" }}>(optional)</span>
            </label>
            <input
              id="post-link-label"
              type="text"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              maxLength={80}
              placeholder="Live demo or repo"
              className="h-9 w-full rounded-[8px] border px-3 text-[13px]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleInsertLink}
              className="btn-primary inline-flex h-9 items-center gap-1 px-3 text-[12.5px] font-medium"
            >
              <Plus size={14} strokeWidth={1.6} />
              <span>Insert</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLinkOpen(false);
                setLinkError(null);
              }}
              className="btn-ghost flex h-9 w-9 items-center justify-center"
              aria-label="Close link drawer"
            >
              <X size={15} strokeWidth={1.6} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setLinkOpen(true)}
            className="btn-ghost inline-flex h-8 items-center gap-1.5 px-2.5 text-[12.5px] font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            <Link2 size={14} strokeWidth={1.6} style={{ color: "var(--accent)" }} />
            <span>Add clickable link</span>
          </button>
        </div>
      )}

      {linkError && (
        <p className="text-[12.5px]" style={{ color: "var(--contradiction-fg)" }}>
          {linkError}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[10px] border px-3.5 py-2.5 text-[13px]"
          style={{
            backgroundColor: "var(--contradiction-bg)",
            borderColor: "var(--contradiction-border)",
            color: "var(--contradiction-fg)",
          }}
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Post category">
          {POST_CATEGORY_OPTIONS.map((opt) => {
            const active = category === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCategory(opt.value)}
                className="rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
                style={{
                  backgroundColor: active ? "var(--accent-soft)" : "var(--bg-raised)",
                  borderColor: active ? "var(--accent)" : "var(--border-hairline)",
                  color: active ? "var(--accent)" : "var(--text-secondary)",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className="font-mono text-[12px] tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            {content.length}/4000
          </span>
          {onCancel && (
            <button
              type="button"
              disabled={submitting}
              onClick={onCancel}
              className="btn-secondary h-9 px-3.5 text-[13px] font-medium"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={submitting || !content.trim()}
            className="btn-primary inline-flex h-9 items-center gap-1.5 px-4 text-[13px] font-medium"
          >
            {isEditing ? (
              <>
                <Save size={14} strokeWidth={1.5} />
                <span>{submitting ? "Saving..." : "Save changes"}</span>
              </>
            ) : (
              <>
                <Send size={14} strokeWidth={1.5} />
                <span>{submitting ? "Posting..." : "Post"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
