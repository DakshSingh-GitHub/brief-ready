"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageCircle, UserCheck, UserPlus } from "lucide-react";
import { UserAvatar } from "@/components/community/UserAvatar";
import { getProfileUrl } from "@/lib/communityUtils";

interface MemberRowCardProps {
  uid: string;
  username: string;
  displayName: string;
  photoURL?: string;
  roleCraft?: string;
  bio?: string;
  isSelf: boolean;
  isFollowing: boolean;
  followsYou?: boolean;
  onToggleFollow: (target: { uid: string; username: string }) => Promise<void>;
}

export function MemberRowCard({
  uid,
  username,
  displayName,
  photoURL,
  roleCraft,
  bio,
  isSelf,
  isFollowing,
  followsYou = false,
  onToggleFollow,
}: MemberRowCardProps) {
  const [busy, setBusy] = useState(false);

  async function handleFollow() {
    setBusy(true);
    try {
      await onToggleFollow({ uid, username });
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="proof-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <a
          href={getProfileUrl(username)}
          className="shrink-0 transition-opacity hover:opacity-85"
          aria-label={`View @${username}'s profile`}
        >
          <UserAvatar
            photoURL={photoURL}
            name={displayName}
            fallback={username}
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
              href={getProfileUrl(username)}
              className="truncate text-[15px] font-medium hover:underline"
              style={{ color: "var(--text-primary)" }}
            >
              {displayName || username}
            </a>
            <a
              href={getProfileUrl(username)}
              className="truncate font-mono text-[12px] hover:underline"
              style={{ color: "var(--text-muted)" }}
            >
              @{username}
            </a>
            {followsYou && (
              <span
                className="rounded-[6px] px-1.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  color: "var(--text-secondary)",
                }}
              >
                Follows you
              </span>
            )}
          </div>
          {roleCraft && (
            <p className="mt-0.5 text-[12px]" style={{ color: "var(--text-secondary)" }}>
              {roleCraft}
            </p>
          )}
          {bio && (
            <p
              className="mt-1 line-clamp-2 text-[13px] leading-relaxed"
              style={{ color: "var(--text-muted)" }}
            >
              {bio}
            </p>
          )}
        </div>
      </div>

      {!isSelf && (
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          <Link
            href={`/community/messages?uid=${encodeURIComponent(uid)}`}
            className="btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-medium"
          >
            <MessageCircle size={13} strokeWidth={1.5} />
            <span>Message</span>
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={handleFollow}
            className={
              isFollowing
                ? "btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-medium"
                : "btn-primary inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-medium"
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
                <span>{followsYou ? "Follow back" : "Follow"}</span>
              </>
            )}
          </button>
        </div>
      )}
    </article>
  );
}
