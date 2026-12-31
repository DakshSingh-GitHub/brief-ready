"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Lock, Search } from "lucide-react";
import { useCommunity } from "@/components/community/CommunityProvider";
import { MemberRowCard } from "@/components/community/MemberRowCard";

export default function CommunityFollowingPage() {
  const {
    actor,
    profiles,
    profileByUid,
    following,
    followingSet,
    followerSet,
    toggleFollow,
    dbError,
  } = useCommunity();
  const [searchQuery, setSearchQuery] = useState("");
  const [discoverQuery, setDiscoverQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const followingItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@/, "");
    return following
      .map((rec) => {
        const p = profileByUid.get(rec.targetUid);
        return {
          uid: rec.targetUid,
          username: p?.username || rec.targetUsername || "member",
          displayName: p?.displayName || rec.targetUsername || "Member",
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
  }, [following, profileByUid, searchQuery]);

  const discoverItems = useMemo(() => {
    if (!actor) return [];
    const q = discoverQuery.trim().toLowerCase().replace(/^@/, "");
    return profiles
      .filter((p) => p.uid !== actor.uid && !followingSet.has(p.uid))
      .filter((p) => {
        if (!q) return true;
        return (
          p.username.toLowerCase().includes(q) ||
          p.displayName.toLowerCase().includes(q) ||
          p.roleCraft.toLowerCase().includes(q) ||
          p.bio.toLowerCase().includes(q)
        );
      })
      .slice(0, 30);
  }, [profiles, actor, followingSet, discoverQuery]);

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
            Following
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Sign in to follow members, curate your feed, and manage who you follow.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/login?next=%2Fcommunity%2Ffollowing"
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
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1
              className="font-display text-[34px] leading-tight font-normal tracking-[-0.015em]"
              style={{ color: "var(--text-primary)" }}
            >
              Following
            </h1>
            <p className="mt-1.5 text-[15px]" style={{ color: "var(--text-secondary)" }}>
              {following.length === 1
                ? "1 member you follow."
                : `${following.length} members you follow.`}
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
              placeholder="Filter following..."
              aria-label="Filter following"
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

        {followingItems.length === 0 ? (
          <div className="proof-card px-6 py-12 text-center">
            <h2
              className="font-display text-[21px] font-normal"
              style={{ color: "var(--text-primary)" }}
            >
              {searchQuery.trim()
                ? "No matches in your following list"
                : "You are not following anyone yet"}
            </h2>
            <p className="mt-1.5 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
              {searchQuery.trim()
                ? "Try clearing your filter query."
                : "Discover community members below to follow them and see their posts in your Following feed."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {followingItems.map((item) => (
              <MemberRowCard
                key={item.uid}
                uid={item.uid}
                username={item.username}
                displayName={item.displayName}
                photoURL={item.photoURL}
                roleCraft={item.roleCraft}
                bio={item.bio}
                isSelf={false}
                isFollowing={true}
                followsYou={followerSet.has(item.uid)}
                onToggleFollow={handleToggleFollow}
              />
            ))}
          </div>
        )}
      </section>

      <section
        className="flex flex-col gap-4 border-t pt-7"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              className="font-display text-[24px] leading-snug font-normal"
              style={{ color: "var(--text-primary)" }}
            >
              Discover members
            </h2>
            <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
              Find other members by name or @username to follow or message.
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
              value={discoverQuery}
              onChange={(e) => setDiscoverQuery(e.target.value)}
              placeholder="Search @username..."
              aria-label="Discover members"
              className="h-9 w-56 rounded-[10px] border pr-3 pl-8 text-[13px]"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            />
          </div>
        </div>

        {discoverItems.length === 0 ? (
          <div className="proof-card px-6 py-10 text-center text-[13.5px]" style={{ color: "var(--text-muted)" }}>
            {discoverQuery.trim()
              ? "No members matched your search."
              : "You are already following everyone currently registered."}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {discoverItems.map((member) => (
              <MemberRowCard
                key={member.uid}
                uid={member.uid}
                username={member.username}
                displayName={member.displayName}
                photoURL={member.photoURL}
                roleCraft={member.roleCraft}
                bio={member.bio}
                isSelf={false}
                isFollowing={false}
                followsYou={followerSet.has(member.uid)}
                onToggleFollow={handleToggleFollow}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
