"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  Lightbulb,
  MessageCircle,
  MessageSquare,
  Pencil,
  Sparkles,
  ThumbsUp,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useCommunity } from "@/components/community/CommunityProvider";
import { ReplyThread } from "@/components/community/ReplyThread";
import { UserAvatar } from "@/components/community/UserAvatar";
import {
  deletePost,
  subscribePostReaction,
  togglePostReaction,
} from "@/lib/communityStore";
import { formatRelativeTime, getProfileUrl, parseTextWithLinks } from "@/lib/communityUtils";
import {
  POST_CATEGORY_OPTIONS,
  REACTION_OPTIONS,
  type CommunityPost,
  type ReactionType,
} from "@/lib/types";

const CATEGORY_LABEL_MAP = new Map(
  POST_CATEGORY_OPTIONS.map((opt) => [opt.value, opt.label])
);

function ReactionIcon({ type, active }: { type: ReactionType; active: boolean }) {
  const props = { size: 14, strokeWidth: 1.5 };
  switch (type) {
    case "like":
      return <Heart {...props} fill={active ? "currentColor" : "none"} />;
    case "insightful":
      return <Lightbulb {...props} />;
    case "helpful":
      return <Sparkles {...props} />;
    case "agree":
      return <ThumbsUp {...props} />;
  }
}

export function PostCard({ post }: { post: CommunityPost }) {
  const router = useRouter();
  const { actor, followingSet, profileByUid, toggleFollow } = useCommunity();
  const [reactionState, setReactionState] = useState<{
    key: string;
    type: ReactionType | null;
  }>({ key: "", type: null });
  const [optimistic, setOptimistic] = useState<{
    reaction: ReactionType | null;
    counts: CommunityPost["reactionCounts"];
  } | null>(null);
  const reactSeqRef = useRef(0);
  const reactQueueRef = useRef<Promise<void>>(Promise.resolve());
  const [followBusy, setFollowBusy] = useState(false);
  const [repliesOpen, setRepliesOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const isAuthor = Boolean(actor && actor.uid === post.authorUid);
  const isFollowing = followingSet.has(post.authorUid);
  const reactionKey = actor ? `${post.id}:${actor.uid}` : "";
  const serverReaction =
    reactionKey && reactionState.key === reactionKey ? reactionState.type : null;
  const myReaction = optimistic ? optimistic.reaction : serverReaction;
  const displayedCounts = optimistic ? optimistic.counts : post.reactionCounts;

  const liveAuthor = profileByUid.get(post.authorUid);
  const authorDisplayName = liveAuthor?.displayName || post.authorDisplayName;
  const authorUsername = liveAuthor?.username || post.authorUsername;
  const authorRoleCraft = liveAuthor?.roleCraft || post.authorRoleCraft;

  useEffect(() => {
    if (!actor) return;
    const key = `${post.id}:${actor.uid}`;
    return subscribePostReaction(post.id, actor.uid, (type) => {
      setReactionState({ key, type });
    });
  }, [post.id, actor]);

  function redirectToLogin() {
    router.push(`/login?next=${encodeURIComponent("/community/feed")}`);
  }

  function handleReact(type: ReactionType) {
    if (!actor) {
      redirectToLogin();
      return;
    }
    setActionError(null);

    const prevReaction = optimistic ? optimistic.reaction : serverReaction;
    const baseCounts = optimistic ? optimistic.counts : post.reactionCounts;
    const nextReaction: ReactionType | null = prevReaction === type ? null : type;
    const nextCounts = { ...baseCounts };

    if (prevReaction === type) {
      nextCounts[type] = Math.max(0, (nextCounts[type] ?? 0) - 1);
    } else {
      if (prevReaction) {
        nextCounts[prevReaction] = Math.max(0, (nextCounts[prevReaction] ?? 0) - 1);
      }
      nextCounts[type] = (nextCounts[type] ?? 0) + 1;
    }

    // Immediate 0ms optimistic UI update
    const seq = ++reactSeqRef.current;
    setOptimistic({ reaction: nextReaction, counts: nextCounts });

    // Serialize rapid clicks against Firestore transaction
    const currentActor = actor;
    reactQueueRef.current = reactQueueRef.current
      .then(() => togglePostReaction(post.id, currentActor, type))
      .then(() => {
        if (reactSeqRef.current === seq) {
          setOptimistic(null);
        }
      })
      .catch((err) => {
        if (reactSeqRef.current === seq) {
          setOptimistic(null);
          setActionError(err instanceof Error ? err.message : "Could not update reaction.");
        }
      });
  }

  async function handleFollow() {
    if (!actor) {
      redirectToLogin();
      return;
    }
    setActionError(null);
    setFollowBusy(true);
    try {
      await toggleFollow({ uid: post.authorUid, username: authorUsername });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update follow state.");
    } finally {
      setFollowBusy(false);
    }
  }

  async function handleDelete() {
    setActionError(null);
    setDeleteBusy(true);
    try {
      await deletePost(post.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not delete post.");
      setDeleteBusy(false);
    }
  }

  const categoryLabel = CATEGORY_LABEL_MAP.get(post.category) ?? "General";

  return (
    <article className="proof-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <a
            href={getProfileUrl(authorUsername)}
            className="shrink-0 transition-opacity hover:opacity-85"
            aria-label={`View @${authorUsername}'s profile`}
          >
            <UserAvatar
              photoURL={liveAuthor?.photoURL}
              name={authorDisplayName}
              fallback={authorUsername}
              className="flex h-10 w-10 items-center justify-center rounded-full font-mono text-[12px] font-medium"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            />
          </a>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <a
                href={getProfileUrl(authorUsername)}
                className="truncate text-[14.5px] font-medium hover:underline"
                style={{ color: "var(--text-primary)" }}
              >
                {authorDisplayName}
              </a>
              <a
                href={getProfileUrl(authorUsername)}
                className="truncate font-mono text-[12px] hover:underline"
                style={{ color: "var(--text-muted)" }}
              >
                @{authorUsername}
              </a>
              <span style={{ color: "var(--text-muted)" }}>·</span>
              <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                {formatRelativeTime(post.createdAt)}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              {authorRoleCraft && (
                <span className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                  {authorRoleCraft}
                </span>
              )}
              <span
                className="rounded-[6px] border px-2 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                {categoryLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isAuthor && (
            <>
              <Link
                href={
                  actor
                    ? `/community/messages?uid=${encodeURIComponent(post.authorUid)}`
                    : `/login?next=${encodeURIComponent(
                        `/community/messages?uid=${post.authorUid}`
                      )}`
                }
                className="btn-ghost inline-flex h-8 items-center gap-1 px-2.5 text-[12px] font-medium"
                aria-label={`Message @${authorUsername}`}
              >
                <MessageCircle size={13} strokeWidth={1.5} />
                <span className="hidden sm:inline">DM</span>
              </Link>
              <button
                type="button"
                disabled={followBusy}
                onClick={handleFollow}
                className={
                  isFollowing
                    ? "btn-secondary inline-flex h-8 items-center gap-1 px-2.5 text-[12px] font-medium"
                    : "btn-secondary inline-flex h-8 items-center gap-1 px-2.5 text-[12px] font-medium"
                }
                style={
                  isFollowing
                    ? {
                        backgroundColor: "var(--accent-soft)",
                        borderColor: "var(--accent)",
                        color: "var(--accent)",
                      }
                    : undefined
                }
              >
                {isFollowing ? (
                  <>
                    <UserCheck size={13} strokeWidth={1.5} />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={13} strokeWidth={1.5} />
                    <span>Follow</span>
                  </>
                )}
              </button>
            </>
          )}

          {isAuthor && !confirmDelete && (
            <>
              <Link
                href={`/community/feed/post?edit=${encodeURIComponent(post.id)}`}
                className="btn-ghost inline-flex h-8 w-8 items-center justify-center"
                style={{ color: "var(--text-muted)" }}
                aria-label="Edit post"
              >
                <Pencil size={14} strokeWidth={1.5} />
              </Link>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="btn-ghost inline-flex h-8 w-8 items-center justify-center"
                style={{ color: "var(--text-muted)" }}
                aria-label="Delete post"
              >
                <Trash2 size={14} strokeWidth={1.5} />
              </button>
            </>
          )}

          {isAuthor && confirmDelete && (
            <div className="flex items-center gap-1.5 text-[12px]">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={handleDelete}
                className="rounded-[8px] border px-2.5 py-1 font-medium"
                style={{
                  backgroundColor: "var(--contradiction-bg)",
                  borderColor: "var(--contradiction-border)",
                  color: "var(--contradiction-fg)",
                }}
              >
                {deleteBusy ? "Deleting..." : "Delete"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="btn-ghost px-2 py-1"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {post.title && (
        <h2
          className="font-display mt-4 text-[22px] leading-snug font-normal"
          style={{ color: "var(--text-primary)" }}
        >
          {post.title}
        </h2>
      )}

      <p
        className="mt-2.5 whitespace-pre-wrap break-words text-[14.5px] leading-relaxed"
        style={{ color: "var(--text-primary)" }}
      >
        {parseTextWithLinks(post.content).map((seg, idx) =>
          seg.type === "link" ? (
            <a
              key={`${post.id}-link-${idx}`}
              href={seg.href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-1 underline-offset-2 transition-opacity hover:opacity-75"
              style={{ color: "var(--accent)" }}
            >
              {seg.label}
            </a>
          ) : (
            <React.Fragment key={`${post.id}-text-${idx}`}>{seg.value}</React.Fragment>
          )
        )}
      </p>

      {actionError && (
        <p className="mt-3 text-[12.5px]" style={{ color: "var(--contradiction-fg)" }}>
          {actionError}
        </p>
      )}

      <div
        className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Post reactions">
          {REACTION_OPTIONS.map((opt) => {
            const active = myReaction === opt.type;
            const count = displayedCounts[opt.type] ?? 0;
            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => handleReact(opt.type)}
                aria-pressed={active}
                title={opt.label}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[9px] border px-2.5 text-[12px] font-medium transition-transform duration-75 active:scale-[0.96]"
                style={{
                  backgroundColor: active ? "var(--accent-soft)" : "var(--bg-canvas)",
                  borderColor: active ? "var(--accent)" : "var(--border-hairline)",
                  color: active ? "var(--accent)" : "var(--text-secondary)",
                }}
              >
                <ReactionIcon type={opt.type} active={active} />
                <span className="hidden sm:inline">{opt.label}</span>
                {count > 0 && <span className="tabular-nums">{count}</span>}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setRepliesOpen((open) => !open)}
          aria-expanded={repliesOpen}
          className="btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-medium"
          style={
            repliesOpen
              ? {
                  backgroundColor: "var(--bg-raised)",
                  borderColor: "var(--border-strong)",
                }
              : undefined
          }
        >
          <MessageSquare size={13} strokeWidth={1.5} />
          <span className="tabular-nums">
            {post.repliesCount} {post.repliesCount === 1 ? "Reply" : "Replies"}
          </span>
        </button>
      </div>

      {repliesOpen && (
        <ReplyThread postId={post.id} onRequireSignIn={redirectToLogin} />
      )}
    </article>
  );
}
