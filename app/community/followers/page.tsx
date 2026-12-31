"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Lock, Search } from "lucide-react";
import { useCommunity } from "@/components/community/CommunityProvider";
import { MemberRowCard } from "@/components/community/MemberRowCard";

export default function CommunityFollowersPage() {
  const { actor, profileByUid, followers, followingSet, toggleFollow, dbError } =
    useCommunity();
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const followerItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@/, "");
    return followers
      .map((rec) => {
        const p = profileByUid.get(rec.followerUid);
        return {
          uid: rec.followerUid,
          username: p?.username || rec.followerUsername || "member",
          displayName: p?.displayName || rec.followerUsername || "Member",
          photoURL: p?.photoURL,
          roleCraft: p?.roleCraft,
          bio: p?.bio,
        };
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.username.toLowerCase().includes(q) ||
          item.displayName.toLowerCase().includes(q) ||
          (item.roleCraft ?? "").toLowerCase().includes(q)
        );
      });
  }, [followers, profileByUid, searchQuery]);

  async function handleToggleFollow(target: { uid: string; username: string }) {
    setError(null);
    try {
      await toggleFollow(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update follow state.");
    }
  }

  if (!actor) {
    return (
      <div className="mx-auto flex max-w-lg items-center justify-center py-16">
        <div className="proof-panel w-full p-8 text-center">
          <div
            className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[12px] font-medium"
            style={{
              backgroundColor: "var(--bg-raised)",
              color: "var(--text-secondary)",
            }}
          >
            <Lock size={13} strokeWidth={1.5} />
            Sign in required
          </div>
          <h1
            className="font-display text-[28px] leading-tight font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            Followers
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Sign in to see who follows you, follow them back, or send them a message.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/login?next=%2Fcommunity%2Ffollowers"
              className="btn-primary inline-flex h-10 items-center px-5 text-[14px] font-medium"
            >
              Sign in
            </Link>
            <Link
              href="/community/feed"
              className="btn-secondary inline-flex h-10 items-center px-5 text-[14px] font-medium"
            >
              Back to feed
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="font-display text-[34px] leading-tight font-normal tracking-[-0.015em]"
            style={{ color: "var(--text-primary)" }}
          >
            Followers
          </h1>
          <p className="mt-1.5 text-[15px]" style={{ color: "var(--text-secondary)" }}>
            {followers.length === 1
              ? "1 member follows you."
              : `${followers.length} members follow you.`}
          </p>
        </div>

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
            placeholder="Filter followers..."
            aria-label="Filter followers"
            className="h-9 w-56 rounded-[10px] border pr-3 pl-8 text-[13px]"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          />
        </div>
      </div>

      {(error || dbError) && (
        <div
          role="alert"
          className="rounded-[12px] border px-4 py-3 text-[13px]"
          style={{
            backgroundColor: "var(--contradiction-bg)",
            borderColor: "var(--contradiction-border)",
            color: "var(--contradiction-fg)",
          }}
        >
          {error || dbError}
        </div>
      )}

      {followerItems.length === 0 ? (
        <div className="proof-card px-6 py-14 text-center">
          <h2
            className="font-display text-[22px] font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            {searchQuery.trim()
              ? "No matching followers found"
              : "No followers yet"}
          </h2>
          <p className="mt-1.5 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            {searchQuery.trim()
              ? "Try clearing your filter query."
              : "Post helpful brief reviews and join discussions in the feed so members can follow you."}
          </p>
          {!searchQuery.trim() && (
            <Link
              href="/community/feed"
              className="btn-primary mt-5 inline-flex h-9 items-center px-4 text-[13px] font-medium"
            >
              Go to feed
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {followerItems.map((item) => (
            <MemberRowCard
              key={item.uid}
              uid={item.uid}
              username={item.username}
              displayName={item.displayName}
              photoURL={item.photoURL}
              roleCraft={item.roleCraft}
              bio={item.bio}
              isSelf={false}
              isFollowing={followingSet.has(item.uid)}
              followsYou={true}
              onToggleFollow={handleToggleFollow}
            />
          ))}
        </div>
      )}
    </div>
  );
}
