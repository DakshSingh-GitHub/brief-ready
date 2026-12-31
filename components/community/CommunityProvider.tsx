"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/lib/authContext";
import {
  followUser,
  isConversationUnread,
  subscribeCommunityProfiles,
  subscribeConversations,
  subscribeFollowers,
  subscribeFollowing,
  unfollowUser,
  type AuthActor,
} from "@/lib/communityStore";
import { deriveBaseUsername } from "@/lib/communityUtils";
import type {
  CommunityProfile,
  ConversationRecord,
  FollowRecord,
} from "@/lib/types";

interface CommunityContextValue {
  actor: AuthActor | null;
  profiles: CommunityProfile[];
  profileByUid: Map<string, CommunityProfile>;
  deactivatedUids: Set<string>;
  following: FollowRecord[];
  followers: FollowRecord[];
  followingSet: Set<string>;
  followerSet: Set<string>;
  conversations: ConversationRecord[];
  unreadCount: number;
  loadingProfiles: boolean;
  dbError: string | null;
  toggleFollow: (target: { uid: string; username: string }) => Promise<void>;
}

const CommunityContext = createContext<CommunityContextValue | null>(null);

function friendlyFirestoreError(err: Error): string {
  const msg = err.message || "";
  if (msg.toLowerCase().includes("permission") || msg.toLowerCase().includes("insufficient")) {
    return "Firestore permissions are blocking community access. Deploy firestore.rules to your Firebase project to enable live community reads and writes.";
  }
  return msg || "Could not connect to Cloud Firestore.";
}

export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const { user, profile } = useAuth();
  const [allProfiles, setAllProfiles] = useState<CommunityProfile[]>([]);
  const [rawFollowing, setRawFollowing] = useState<FollowRecord[]>([]);
  const [rawFollowers, setRawFollowers] = useState<FollowRecord[]>([]);
  const [rawConversations, setRawConversations] = useState<ConversationRecord[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const actor = useMemo<AuthActor | null>(() => {
    if (!user) return null;
    const username = profile?.username || deriveBaseUsername(user.email, user.uid);
    const displayName =
      profile?.display_name || user.displayName || user.email?.split("@")[0] || username;
    return {
      uid: user.uid,
      username,
      displayName,
      photoURL: profile?.photoURL || user.photoURL || undefined,
      roleCraft: profile?.role_craft || "Independent Freelancer",
    };
  }, [user, profile]);

  useEffect(() => {
    const unsub = subscribeCommunityProfiles(
      (list) => {
        setAllProfiles(list);
        setLoadingProfiles(false);
        setDbError(null);
      },
      (err) => {
        setLoadingProfiles(false);
        setDbError(friendlyFirestoreError(err));
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      queueMicrotask(() => {
        setRawFollowing([]);
        setRawFollowers([]);
        setRawConversations([]);
      });
      return;
    }

    const unsubFollowing = subscribeFollowing(
      user.uid,
      setRawFollowing,
      (err) => setDbError(friendlyFirestoreError(err))
    );
    const unsubFollowers = subscribeFollowers(
      user.uid,
      setRawFollowers,
      (err) => setDbError(friendlyFirestoreError(err))
    );
    const unsubConvs = subscribeConversations(
      user.uid,
      setRawConversations,
      (err) => setDbError(friendlyFirestoreError(err))
    );

    return () => {
      unsubFollowing();
      unsubFollowers();
      unsubConvs();
    };
  }, [user]);

  const deactivatedUids = useMemo(() => {
    const set = new Set<string>();
    for (const p of allProfiles) {
      if (p.deactivated) set.add(p.uid);
    }
    return set;
  }, [allProfiles]);

  const profiles = useMemo(
    () => allProfiles.filter((p) => !p.deactivated),
    [allProfiles]
  );

  const following = useMemo(
    () => rawFollowing.filter((f) => !deactivatedUids.has(f.targetUid)),
    [rawFollowing, deactivatedUids]
  );

  const followers = useMemo(
    () => rawFollowers.filter((f) => !deactivatedUids.has(f.followerUid)),
    [rawFollowers, deactivatedUids]
  );

  const conversations = useMemo(() => {
    if (!user) return [];
    return rawConversations.filter((conv) => {
      const otherUid = conv.participants.find((id) => id !== user.uid);
      return !otherUid || !deactivatedUids.has(otherUid);
    });
  }, [rawConversations, user, deactivatedUids]);

  const profileByUid = useMemo(() => {
    const map = new Map<string, CommunityProfile>();
    for (const p of profiles) {
      map.set(p.uid, p);
    }
    return map;
  }, [profiles]);

  const followingSet = useMemo(
    () => new Set(following.map((f) => f.targetUid)),
    [following]
  );

  const followerSet = useMemo(
    () => new Set(followers.map((f) => f.followerUid)),
    [followers]
  );

  const unreadCount = useMemo(() => {
    if (!user) return 0;
    return conversations.reduce(
      (acc, conv) => acc + (isConversationUnread(conv, user.uid) ? 1 : 0),
      0
    );
  }, [conversations, user]);

  const toggleFollow = useCallback(
    async (target: { uid: string; username: string }) => {
      if (!actor) throw new Error("Sign in to follow members.");
      if (actor.uid === target.uid) return;
      if (followingSet.has(target.uid)) {
        await unfollowUser(actor.uid, target.uid);
      } else {
        await followUser(actor, target);
      }
    },
    [actor, followingSet]
  );

  const value = useMemo<CommunityContextValue>(
    () => ({
      actor,
      profiles,
      profileByUid,
      deactivatedUids,
      following,
      followers,
      followingSet,
      followerSet,
      conversations,
      unreadCount,
      loadingProfiles,
      dbError,
      toggleFollow,
    }),
    [
      actor,
      profiles,
      profileByUid,
      deactivatedUids,
      following,
      followers,
      followingSet,
      followerSet,
      conversations,
      unreadCount,
      loadingProfiles,
      dbError,
      toggleFollow,
    ]
  );

  return (
    <CommunityContext.Provider value={value}>{children}</CommunityContext.Provider>
  );
}

export function useCommunity(): CommunityContextValue {
  const ctx = useContext(CommunityContext);
  if (!ctx) {
    throw new Error("useCommunity must be used within a CommunityProvider.");
  }
  return ctx;
}
