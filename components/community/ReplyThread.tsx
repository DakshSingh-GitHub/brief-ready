"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  Heart,
  Loader2,
  Send,
  Trash2,
} from "lucide-react";
import { useCommunity } from "@/components/community/CommunityProvider";
import { UserAvatar } from "@/components/community/UserAvatar";
import {
  createReply,
  deleteReply,
  subscribePostReplies,
  subscribeReplyLike,
  toggleReplyLike,
} from "@/lib/communityStore";
import {
  buildReplyTree,
  formatRelativeTime,
  getProfileUrl,
} from "@/lib/communityUtils";
import type { CommunityReply, ReplyTreeNode } from "@/lib/types";

function countDescendants(node: ReplyTreeNode): number {
  let total = node.children.length;
  for (const child of node.children) {
    total += countDescendants(child);
  }
  return total;
}

function ReplyItem({
  postId,
  node,
  visualDepth,
  onRequireSignIn,
}: {
  postId: string;
  node: ReplyTreeNode;
  visualDepth: number;
  onRequireSignIn: () => void;
}) {
  const { actor, profileByUid, deactivatedUids } = useCommunity();
  const liveReplyAuthor = profileByUid.get(node.authorUid);
  const authorDeactivated = deactivatedUids.has(node.authorUid);
  const [likeState, setLikeState] = useState<{ key: string; liked: boolean }>({
    key: "",
    liked: false,
  });
  const [optimisticLike, setOptimisticLike] = useState<{
    liked: boolean;
    count: number;
  } | null>(null);
  const likeSeqRef = useRef(0);
  const likeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const hasChildren = node.children.length > 0;
  const isHidden = node.isDeleted || authorDeactivated;
  const descendantCount = hasChildren ? countDescendants(node) : 0;
  const isAuthor = Boolean(actor && actor.uid === node.authorUid);
  const likeKey = actor && !isHidden ? `${postId}:${node.id}:${actor.uid}` : "";
  const serverLiked = Boolean(likeKey && likeState.key === likeKey && likeState.liked);
  const liked = optimisticLike ? optimisticLike.liked : serverLiked;
  const displayedLikesCount = optimisticLike ? optimisticLike.count : node.likesCount;

  useEffect(() => {
    if (!actor || isHidden) return;
    const key = `${postId}:${node.id}:${actor.uid}`;
    return subscribeReplyLike(postId, node.id, actor.uid, (val) => {
      setLikeState({ key, liked: val });
    });
  }, [postId, node.id, isHidden, actor]);

  function handleLike() {
    if (!actor) {
      onRequireSignIn();
      return;
    }
    const prevLiked = optimisticLike ? optimisticLike.liked : serverLiked;
    const baseCount = optimisticLike ? optimisticLike.count : node.likesCount;
    const nextLiked = !prevLiked;
    const nextCount = nextLiked ? baseCount + 1 : Math.max(0, baseCount - 1);

    const seq = ++likeSeqRef.current;
    setOptimisticLike({ liked: nextLiked, count: nextCount });

    const currentActor = actor;
    likeQueueRef.current = likeQueueRef.current
      .then(() => toggleReplyLike(postId, node.id, currentActor))
      .then(() => {
        if (likeSeqRef.current === seq) {
          setOptimisticLike(null);
        }
      })
      .catch(() => {
        if (likeSeqRef.current === seq) {
          setOptimisticLike(null);
        }
      });
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!actor) {
      onRequireSignIn();
      return;
    }
    const trimmed = replyText.trim();
    if (!trimmed) return;
    setReplyError(null);
    setReplyBusy(true);
    try {
      await createReply({
        postId,
        author: actor,
        content: trimmed,
        parentReply: node as CommunityReply,
      });
      setReplyText("");
      setReplyOpen(false);
      setCollapsed(false);
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : "Could not send reply.");
    } finally {
      setReplyBusy(false);
    }
  }

  async function handleDelete() {
    setDeleteBusy(true);
    try {
      await deleteReply(postId, node.id, hasChildren);
      setConfirmDelete(false);
    } finally {
      setDeleteBusy(false);
    }
  }

  const nextDepth = Math.min(visualDepth + 1, 4);

  if (authorDeactivated && !hasChildren) {
    return null;
  }

  return (
    <div
      className={visualDepth > 0 ? "mt-2.5 border-l pl-3.5 sm:pl-4" : "mt-3"}
      style={visualDepth > 0 ? { borderColor: "var(--border-strong)" } : undefined}
    >
      <div
        className="rounded-[12px] border p-3 sm:p-3.5"
        style={{
          backgroundColor: visualDepth % 2 === 0 ? "var(--bg-canvas)" : "var(--bg-card)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {isHidden ? (
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-medium"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  color: "var(--text-secondary)",
                }}
              >
                –
              </span>
            ) : (
              <UserAvatar
                photoURL={liveReplyAuthor?.photoURL}
                name={node.authorDisplayName}
                fallback={node.authorUsername}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-medium"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  color: "var(--text-secondary)",
                }}
              />
            )}
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px]">
              {isHidden ? (
                <span className="truncate font-medium" style={{ color: "var(--text-primary)" }}>
                  {authorDeactivated ? "Unavailable" : "Deleted"}
                </span>
              ) : (
                <>
                  <a
                    href={getProfileUrl(node.authorUsername)}
                    className="truncate font-medium hover:underline"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {node.authorDisplayName}
                  </a>
                  <a
                    href={getProfileUrl(node.authorUsername)}
                    className="truncate font-mono text-[11px] hover:underline"
                    style={{ color: "var(--text-muted)" }}
                  >
                    @{node.authorUsername}
                  </a>
                </>
              )}
              {node.replyToUsername && !isHidden && (
                <a
                  href={getProfileUrl(node.replyToUsername)}
                  className="inline-flex items-center gap-0.5 text-[11px] hover:underline"
                  style={{ color: "var(--text-muted)" }}
                >
                  <CornerDownRight size={11} strokeWidth={1.5} />
                  <span>@{node.replyToUsername}</span>
                </a>
              )}
              <span style={{ color: "var(--text-muted)" }}>·</span>
              <span style={{ color: "var(--text-muted)" }}>
                {formatRelativeTime(node.createdAt)}
              </span>
            </div>
          </div>

          {hasChildren && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="btn-ghost flex shrink-0 items-center gap-1 px-1.5 py-0.5 text-[11px]"
              aria-expanded={!collapsed}
            >
              {collapsed ? (
                <>
                  <ChevronRight size={13} strokeWidth={1.5} />
                  <span>{descendantCount}</span>
                </>
              ) : (
                <ChevronDown size={13} strokeWidth={1.5} />
              )}
            </button>
          )}
        </div>

        <p
          className={
            isHidden
              ? "mt-2 text-[13px] italic"
              : "mt-2 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed"
          }
          style={{ color: isHidden ? "var(--text-muted)" : "var(--text-primary)" }}
        >
          {authorDeactivated
            ? "Content unavailable."
            : node.isDeleted
            ? "Reply deleted by author."
            : node.content}
        </p>

        {!isHidden && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLike}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[7px] border px-2 text-[11.5px] font-medium transition-transform duration-75 active:scale-[0.96]"
              style={{
                backgroundColor: liked ? "var(--accent-soft)" : "transparent",
                borderColor: liked ? "var(--accent)" : "var(--border-hairline)",
                color: liked ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              <Heart
                size={12}
                strokeWidth={1.5}
                fill={liked ? "currentColor" : "none"}
              />
              <span className="tabular-nums">{displayedLikesCount}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!actor) {
                  onRequireSignIn();
                  return;
                }
                setReplyOpen((open) => !open);
                setReplyError(null);
              }}
              className="btn-ghost inline-flex h-7 items-center gap-1 px-2 text-[11.5px] font-medium"
            >
              <CornerDownRight size={12} strokeWidth={1.5} />
              <span>Reply</span>
            </button>

            {isAuthor && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="btn-ghost inline-flex h-7 items-center gap-1 px-2 text-[11.5px]"
                style={{ color: "var(--text-muted)" }}
                aria-label="Delete reply"
              >
                <Trash2 size={12} strokeWidth={1.5} />
              </button>
            )}

            {isAuthor && confirmDelete && (
              <span className="inline-flex items-center gap-1.5 text-[11.5px]">
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={handleDelete}
                  className="rounded-[6px] border px-2 py-0.5 font-medium"
                  style={{
                    backgroundColor: "var(--contradiction-bg)",
                    borderColor: "var(--contradiction-border)",
                    color: "var(--contradiction-fg)",
                  }}
                >
                  {deleteBusy ? "Deleting..." : "Confirm delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="btn-ghost px-2 py-0.5"
                >
                  Cancel
                </button>
              </span>
            )}
          </div>
        )}

        {replyOpen && actor && (
          <form onSubmit={handleSendReply} className="mt-3 flex flex-col gap-2">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder={`Reply to @${node.authorUsername}...`}
              aria-label={`Reply to ${node.authorUsername}`}
              className="w-full rounded-[9px] border p-2.5 text-[13px] leading-relaxed"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
              autoFocus
            />
            {replyError && (
              <p className="text-[12px]" style={{ color: "var(--contradiction-fg)" }}>
                {replyError}
              </p>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReplyOpen(false);
                  setReplyText("");
                }}
                className="btn-ghost h-8 px-3 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={replyBusy || !replyText.trim()}
                className="btn-primary inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-medium"
              >
                <Send size={12} strokeWidth={1.5} />
                <span>{replyBusy ? "Sending..." : "Reply"}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {hasChildren && !collapsed && (
        <div>
          {node.children.map((child) => (
            <ReplyItem
              key={child.id}
              postId={postId}
              node={child}
              visualDepth={nextDepth}
              onRequireSignIn={onRequireSignIn}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ReplyThread({
  postId,
  onRequireSignIn,
}: {
  postId: string;
  onRequireSignIn: () => void;
}) {
  const { actor } = useCommunity();
  const [repliesState, setRepliesState] = useState<{
    postId: string;
    list: CommunityReply[];
  }>({ postId: "", list: [] });
  const [error, setError] = useState<string | null>(null);
  const [newReply, setNewReply] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loading = repliesState.postId !== postId && !error;
  const replies = useMemo(
    () => (repliesState.postId === postId ? repliesState.list : []),
    [repliesState, postId]
  );

  useEffect(() => {
    const unsub = subscribePostReplies(
      postId,
      (list) => {
        setRepliesState({ postId, list });
        setError(null);
      },
      (err) => {
        setError(err.message || "Could not load replies.");
      }
    );
    return () => unsub();
  }, [postId]);

  const tree = useMemo(() => buildReplyTree(replies), [replies]);

  async function handleTopReply(e: React.FormEvent) {
    e.preventDefault();
    if (!actor) {
      onRequireSignIn();
      return;
    }
    const trimmed = newReply.trim();
    if (!trimmed) return;
    setError(null);
    setSubmitting(true);
    try {
      await createReply({
        postId,
        author: actor,
        content: trimmed,
        parentReply: null,
      });
      setNewReply("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post reply.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="mt-4 border-t pt-4"
      style={{ borderColor: "var(--border-hairline)" }}
    >
      {actor ? (
        <form onSubmit={handleTopReply} className="flex flex-col gap-2">
          <div className="flex items-start gap-2.5">
            <UserAvatar
              photoURL={actor.photoURL}
              name={actor.displayName}
              fallback={actor.username}
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-medium"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            />
            <textarea
              value={newReply}
              onChange={(e) => setNewReply(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="Write a reply..."
              aria-label="Write a reply"
              className="w-full rounded-[10px] border p-2.5 text-[13.5px] leading-relaxed"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            />
          </div>
          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={submitting || !newReply.trim()}
              className="btn-primary inline-flex h-8 items-center gap-1.5 px-3.5 text-[12.5px] font-medium"
            >
              <Send size={12} strokeWidth={1.5} />
              <span>{submitting ? "Replying..." : "Post reply"}</span>
            </button>
          </div>
        </form>
      ) : (
        <div
          className="flex items-center justify-between rounded-[10px] border px-3.5 py-2.5 text-[13px]"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-secondary)",
          }}
        >
          <span>Sign in to reply to this thread.</span>
          <Link
            href="/login?next=%2Fcommunity%2Ffeed"
            className="font-medium hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Sign in
          </Link>
        </div>
      )}

      {error && (
        <p className="mt-2 text-[12.5px]" style={{ color: "var(--contradiction-fg)" }}>
          {error}
        </p>
      )}

      {loading ? (
        <div
          className="mt-3 flex items-center gap-2 text-[12.5px]"
          style={{ color: "var(--text-muted)" }}
        >
          <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
          <span>Loading replies...</span>
        </div>
      ) : tree.length === 0 ? (
        <p className="mt-3 text-[13px]" style={{ color: "var(--text-muted)" }}>
          No replies yet. Start the conversation above.
        </p>
      ) : (
        <div className="mt-2">
          {tree.map((node) => (
            <ReplyItem
              key={node.id}
              postId={postId}
              node={node}
              visualDepth={0}
              onRequireSignIn={onRequireSignIn}
            />
          ))}
        </div>
      )}
    </div>
  );
}
