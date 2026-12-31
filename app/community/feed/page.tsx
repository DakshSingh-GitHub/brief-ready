"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, Search, SquarePen } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { useCommunity } from "@/components/community/CommunityProvider";
import { PostCard } from "@/components/community/PostCard";
import { subscribePosts } from "@/lib/communityStore";
import {
  POST_CATEGORY_OPTIONS,
  type CommunityPost,
  type PostCategory,
} from "@/lib/types";

export default function CommunityFeedPage() {
  const { actor, followingSet, deactivatedUids, dbError } = useCommunity();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [scope, setScope] = useState<"all" | "following">("all");
  const [category, setCategory] = useState<"all" | PostCategory>("all");
  const [sortBy, setSortBy] = useState<"latest" | "popular">("latest");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const unsub = subscribePosts(
      (list) => {
        setPosts(list);
        setLoading(false);
        setFeedError(null);
      },
      (err) => {
        setLoading(false);
        const msg = err.message || "";
        if (msg.toLowerCase().includes("permission") || msg.toLowerCase().includes("insufficient")) {
          setFeedError(
            "Firestore rules are not allowing reads yet. Deploy firestore.rules to your Firebase project to activate the community feed."
          );
        } else {
          setFeedError(msg || "Could not load community posts.");
        }
      }
    );
    return () => unsub();
  }, []);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@/, "");
    const list = posts.filter((post) => {
      if (deactivatedUids.has(post.authorUid)) {
        return false;
      }
      if (scope === "following" && actor) {
        if (post.authorUid !== actor.uid && !followingSet.has(post.authorUid)) {
          return false;
        }
      }
      if (category !== "all" && post.category !== category) {
        return false;
      }
      if (q) {
        const hay = `${post.title ?? ""} ${post.content} ${post.authorDisplayName} ${post.authorUsername}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "popular") {
      return [...list].sort(
        (a, b) =>
          b.totalReactions - a.totalReactions ||
          b.repliesCount - a.repliesCount ||
          b.createdAt.localeCompare(a.createdAt)
      );
    }
    return list;
  }, [posts, scope, actor, followingSet, deactivatedUids, category, searchQuery, sortBy]);

  const errorBanner = feedError || dbError;

  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-6">
      <div>
        <h1
          className="font-display text-[34px] leading-tight font-normal tracking-[-0.015em]"
          style={{ color: "var(--text-primary)" }}
        >
          Community Feed
        </h1>
        <p className="mt-1.5 text-[15px]" style={{ color: "var(--text-secondary)" }}>
          Share scoping lessons, discuss client inquiries, react to posts, and join nested reply threads.
        </p>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border p-4 text-[13.5px] leading-relaxed"
          style={{
            backgroundColor: "var(--contradiction-bg)",
            borderColor: "var(--contradiction-border)",
            color: "var(--contradiction-fg)",
          }}
        >
          <AlertCircle size={17} strokeWidth={1.5} className="mt-0.5 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Filters & Search */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex rounded-[10px] border p-0.5"
            style={{
              backgroundColor: "var(--bg-raised)",
              borderColor: "var(--border-hairline)",
            }}
            role="tablist"
            aria-label="Feed scope"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scope === "all"}
              onClick={() => setScope("all")}
              className="rounded-[8px] px-3 py-1.5 text-[13px] font-medium transition-colors"
              style={{
                backgroundColor: scope === "all" ? "var(--bg-card)" : "transparent",
                color: scope === "all" ? "var(--text-primary)" : "var(--text-secondary)",
              }}
            >
              All posts
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scope === "following"}
              onClick={() => setScope("following")}
              disabled={!actor}
              title={!actor ? "Sign in to view posts from people you follow" : undefined}
              className="rounded-[8px] px-3 py-1.5 text-[13px] font-medium transition-colors disabled:opacity-45"
              style={{
                backgroundColor: scope === "following" ? "var(--bg-card)" : "transparent",
                color:
                  scope === "following" ? "var(--text-primary)" : "var(--text-secondary)",
              }}
            >
              Following
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search
                size={14}
                strokeWidth={1.5}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts or @username"
                aria-label="Search posts"
                className="h-9 w-52 rounded-[10px] border pr-3 pl-8 text-[13px] sm:w-64"
                style={{
                  backgroundColor: "var(--bg-card)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-primary)",
                }}
              />
            </div>

            <CustomSelect
              ariaLabel="Sort posts"
              value={sortBy}
              options={[
                { value: "latest", label: "Latest" },
                { value: "popular", label: "Most reacted" },
              ]}
              onChange={setSortBy}
              minWidthClass="min-w-[144px]"
              size="sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className="rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
            style={{
              backgroundColor: category === "all" ? "var(--accent-soft)" : "var(--bg-card)",
              borderColor: category === "all" ? "var(--accent)" : "var(--border-hairline)",
              color: category === "all" ? "var(--accent)" : "var(--text-secondary)",
            }}
          >
            All topics
          </button>
          {POST_CATEGORY_OPTIONS.map((opt) => {
            const active = category === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCategory(opt.value)}
                className="rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
                style={{
                  backgroundColor: active ? "var(--accent-soft)" : "var(--bg-card)",
                  borderColor: active ? "var(--accent)" : "var(--border-hairline)",
                  color: active ? "var(--accent)" : "var(--text-secondary)",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Post Stream */}
      {loading ? (
        <div
          className="proof-card flex items-center justify-center gap-2.5 py-16 text-[14px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
          <span>Loading community feed...</span>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="proof-card px-6 py-14 text-center">
          <h2
            className="font-display text-[22px] font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            {scope === "following"
              ? "No posts from people you follow yet"
              : searchQuery.trim() || category !== "all"
              ? "No matching posts found"
              : "Be the first to post"}
          </h2>
          <p className="mt-1.5 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            {scope === "following"
              ? "Follow members in the feed or on the Following page to see their updates here."
              : searchQuery.trim() || category !== "all"
              ? "Try clearing your search query or switching topic filters."
              : "Start a conversation with a brief review note, question, or tip."}
          </p>
          {scope === "all" && !searchQuery.trim() && category === "all" && (
            <Link
              href="/community/feed/post"
              className="btn-primary mt-5 inline-flex h-9 items-center gap-1.5 px-4 text-[13px] font-medium"
            >
              <SquarePen size={14} strokeWidth={1.6} />
              <span>Create Post</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
