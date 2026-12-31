"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, UserX } from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";
import { CommunityProvider, useCommunity } from "@/components/community/CommunityProvider";
import { ProfileShowcaseView } from "@/components/profile/ProfileShowcaseView";
import {
  subscribeFollowers,
  subscribeFollowing,
} from "@/lib/communityStore";
import { getProfileUrl } from "@/lib/communityUtils";
import type { FollowRecord } from "@/lib/types";

function extractRequestedUsername(): string | null {
  if (typeof window === "undefined") return null;
  const pathname = window.location.pathname;
  const match = pathname.match(/^\/user\/([^/?#]+)\/?$/i);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]).toLowerCase().replace(/^@+/, "");
    } catch {
      return match[1].toLowerCase().replace(/^@+/, "");
    }
  }
  const param = new URLSearchParams(window.location.search).get("u");
  if (param && param.trim()) {
    return param.trim().toLowerCase().replace(/^@+/, "");
  }
  return null;
}

function UserProfileContent() {
  const {
    actor,
    profiles,
    profileByUid,
    followingSet,
    followerSet,
    deactivatedUids,
    loadingProfiles,
    dbError,
    toggleFollow,
  } = useCommunity();
  const [requestedUsername] = useState<string | null>(() => extractRequestedUsername());
  const [targetFollowers, setTargetFollowers] = useState<FollowRecord[]>([]);
  const [targetFollowing, setTargetFollowing] = useState<FollowRecord[]>([]);

  // If user navigated to bare /user, redirect cleanly to their own /user/<username>.
  useEffect(() => {
    if (requestedUsername !== null || !actor || typeof window === "undefined") return;
    window.location.replace(getProfileUrl(actor.username));
  }, [requestedUsername, actor]);

  const targetProfile = useMemo(() => {
    if (!requestedUsername) {
      return actor ? profiles.find((p) => p.uid === actor.uid) ?? null : null;
    }
    return (
      profiles.find((p) => p.username.toLowerCase() === requestedUsername) ?? null
    );
  }, [profiles, requestedUsername, actor]);

  const targetUid = targetProfile?.uid;

  useEffect(() => {
    if (!targetUid) return;
    const unsubFollowers = subscribeFollowers(targetUid, setTargetFollowers);
    const unsubFollowing = subscribeFollowing(targetUid, setTargetFollowing);
    return () => {
      unsubFollowers();
      unsubFollowing();
    };
  }, [targetUid]);

  const activeFollowers = useMemo(
    () =>
      targetFollowers
        .filter((f) => !deactivatedUids.has(f.followerUid))
        .map((f) => {
          const p = profileByUid.get(f.followerUid);
          return {
            uid: f.followerUid,
            username: p?.username || f.followerUsername,
            displayName: p?.displayName || f.followerUsername,
            photoURL: p?.photoURL,
            roleCraft: p?.roleCraft,
            bio: p?.bio,
          };
        }),
    [targetFollowers, deactivatedUids, profileByUid]
  );
  const activeFollowing = useMemo(
    () =>
      targetFollowing
        .filter((f) => !deactivatedUids.has(f.targetUid))
        .map((f) => {
          const p = profileByUid.get(f.targetUid);
          return {
            uid: f.targetUid,
            username: p?.username || f.targetUsername,
            displayName: p?.displayName || f.targetUsername,
            photoURL: p?.photoURL,
            roleCraft: p?.roleCraft,
            bio: p?.bio,
          };
        }),
    [targetFollowing, deactivatedUids, profileByUid]
  );

  if (loadingProfiles || (requestedUsername === null && !targetProfile)) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div
          className="flex items-center gap-2.5 text-[14px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
          <span>Loading profile...</span>
        </div>
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div
          className="proof-panel p-8 text-[14px]"
          style={{ color: "var(--contradiction-fg)" }}
        >
          {dbError}
        </div>
      </div>
    );
  }

  if (!targetProfile) {
    return (
      <div className="mx-auto flex max-w-lg items-center justify-center px-4 py-20">
        <div className="proof-panel w-full p-8 text-center">
          <div
            className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: "var(--bg-raised)", color: "var(--text-muted)" }}
          >
            <UserX size={22} strokeWidth={1.5} />
          </div>
          <h1
            className="font-display text-[28px] leading-tight font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            Profile not found
          </h1>
          <p className="mt-2 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            No member exists with handle{" "}
            <span className="font-mono">@{requestedUsername || "unknown"}</span>.
          </p>
          <Link
            href="/community/feed"
            className="btn-primary mt-6 inline-flex h-10 items-center gap-2 px-5 text-[14px] font-medium"
          >
            <ArrowLeft size={15} strokeWidth={1.6} />
            <span>Back to community</span>
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = Boolean(actor && actor.uid === targetProfile.uid);
  const isFollowing = followingSet.has(targetProfile.uid);

  return (
    <ProfileShowcaseView
      profile={targetProfile}
      isOwner={isOwner}
      isFollowing={isFollowing}
      followersCount={activeFollowers.length}
      followingCount={activeFollowing.length}
      followersList={activeFollowers}
      followingList={activeFollowing}
      actorUid={actor?.uid}
      followingSet={followingSet}
      followerSet={followerSet}
      onToggleMemberFollow={toggleFollow}
      onToggleFollow={() =>
        toggleFollow({
          uid: targetProfile.uid,
          username: targetProfile.username,
        })
      }
    />
  );
}

export default function UserProfilePage() {
  return (
    <RequireAuth
      heading="Sign in to view member profiles"
      description="Member portfolios, projects, work experience, and credentials are available after signing in."
    >
      <CommunityProvider>
        <main className="flex-1">
          <UserProfileContent />
        </main>
      </CommunityProvider>
    </RequireAuth>
  );
}
