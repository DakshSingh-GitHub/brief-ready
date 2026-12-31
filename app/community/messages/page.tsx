"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Lock,
  MessageCircle,
  Search,
  Send,
} from "lucide-react";
import { useCommunity } from "@/components/community/CommunityProvider";
import { UserAvatar } from "@/components/community/UserAvatar";
import {
  ensureConversation,
  isConversationUnread,
  markConversationRead,
  sendDirectMessage,
  subscribeMessages,
} from "@/lib/communityStore";
import {
  formatRelativeTime,
  getConversationId,
  getProfileUrl,
} from "@/lib/communityUtils";
import type { CommunityProfile, ConversationRecord, DirectMessageRecord } from "@/lib/types";

interface TargetPeer {
  uid: string;
  username: string;
  displayName: string;
}

export default function CommunityMessagesPage() {
  const { actor, profiles, profileByUid, conversations, dbError } = useCommunity();
  const [manualPeer, setManualPeer] = useState<TargetPeer | null | undefined>(undefined);
  const [messagesState, setMessagesState] = useState<{
    dmId: string;
    list: DirectMessageRecord[];
  }>({ dmId: "", list: [] });
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const queryPeer = useMemo<TargetPeer | null>(() => {
    if (!actor || typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    const targetUid = params.get("uid");
    const targetUsername = params.get("to")?.toLowerCase().replace(/^@/, "");
    if (!targetUid && !targetUsername) return null;

    let found: CommunityProfile | undefined;
    if (targetUid) {
      found = profileByUid.get(targetUid);
    } else if (targetUsername) {
      found = profiles.find((p) => p.username.toLowerCase() === targetUsername);
    }

    if (found && found.uid !== actor.uid) {
      return {
        uid: found.uid,
        username: found.username,
        displayName: found.displayName || found.username,
      };
    }
    if (targetUid && targetUid !== actor.uid) {
      return {
        uid: targetUid,
        username: "member",
        displayName: "Member",
      };
    }
    return null;
  }, [actor, profiles, profileByUid]);

  const activePeer = manualPeer === undefined ? queryPeer : manualPeer;
  const activeDmId = actor && activePeer ? getConversationId(actor.uid, activePeer.uid) : null;
  const activeConversationExists = Boolean(
    activeDmId && conversations.some((conv) => conv.id === activeDmId)
  );
  const messages = useMemo(
    () =>
      activeDmId && activeConversationExists && messagesState.dmId === activeDmId
        ? messagesState.list
        : [],
    [activeDmId, activeConversationExists, messagesState]
  );
  const loadingMessages = Boolean(
    activeDmId && activeConversationExists && messagesState.dmId !== activeDmId && !error
  );

  // Subscribe to messages only once the conversation document exists.
  useEffect(() => {
    if (!actor || !activeDmId || !activeConversationExists) return;
    const unsub = subscribeMessages(
      activeDmId,
      (list) => {
        setError(null);
        setMessagesState({ dmId: activeDmId, list });
        markConversationRead(activeDmId, actor.uid);
      },
      (err) => {
        setError(err.message || "Could not load messages.");
      }
    );
    return () => unsub();
  }, [actor, activeDmId, activeConversationExists]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const getOtherParticipant = (conv: ConversationRecord): TargetPeer => {
    const otherUid = conv.participants.find((id) => id !== actor?.uid) ?? "";
    const live = profileByUid.get(otherUid);
    const fallback = conv.participantMap[otherUid];
    return {
      uid: otherUid,
      username: live?.username || fallback?.username || "member",
      displayName: live?.displayName || fallback?.displayName || live?.username || "Member",
    };
  };

  const directoryMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@/, "");
    if (!actor) return [];
    const existingUids = new Set(
      conversations.map((c) => c.participants.find((id) => id !== actor.uid) ?? "")
    );
    return profiles
      .filter((p) => {
        if (p.uid === actor.uid) return false;
        if (!q) return !existingUids.has(p.uid);
        return (
          p.username.toLowerCase().includes(q) ||
          p.displayName.toLowerCase().includes(q) ||
          p.roleCraft.toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [profiles, conversations, searchQuery, actor]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@/, "");
    if (!q) return conversations;
    return conversations.filter((conv) => {
      const other = getOtherParticipant(conv);
      return (
        other.username.toLowerCase().includes(q) ||
        other.displayName.toLowerCase().includes(q) ||
        conv.lastMessageText.toLowerCase().includes(q)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversations, searchQuery, profileByUid, actor]);

  async function selectPeer(peer: TargetPeer) {
    if (!actor) return;
    setError(null);
    setManualPeer(peer);
    const dmId = getConversationId(actor.uid, peer.uid);
    try {
      await ensureConversation(actor, peer);
      await markConversationRead(dmId, actor.uid);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open conversation.");
    }
  }

  async function handleSend(e?: React.FormEvent) {
    e?.preventDefault();
    if (!actor || !activePeer) return;
    const text = draft.trim();
    if (!text) return;
    setError(null);
    setSending(true);
    try {
      await sendDirectMessage({ actor, target: activePeer, text });
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send message.");
    } finally {
      setSending(false);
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
            Direct Messages
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Sign in to start private conversations with other BriefReady members by @username.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/login?next=%2Fcommunity%2Fmessages"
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
    <div className="flex flex-col gap-5">
      <div>
        <h1
          className="font-display text-[34px] leading-tight font-normal tracking-[-0.015em]"
          style={{ color: "var(--text-primary)" }}
        >
          Messages
        </h1>
        <p className="mt-1.5 text-[15px]" style={{ color: "var(--text-secondary)" }}>
          Private direct messages with any member in the community.
        </p>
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

      <div
        className="proof-panel grid min-h-[540px] overflow-hidden lg:h-[calc(100vh-14.5rem)] lg:grid-cols-12"
      >
        {/* Left: Inbox & Member Search */}
        <section
          className={`flex max-h-[70vh] min-h-0 flex-col border-b lg:col-span-4 lg:max-h-none lg:border-r lg:border-b-0 ${
            activePeer ? "hidden lg:flex" : "flex"
          }`}
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div
            className="border-b p-3.5"
            style={{ borderColor: "var(--border-hairline)" }}
          >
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
                placeholder="Search chats or @username"
                aria-label="Search conversations or members"
                className="h-9 w-full rounded-[10px] border pr-3 pl-8 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {filteredConversations.length > 0 && (
              <div className="mb-3">
                <p
                  className="px-2.5 py-1.5 font-mono text-[10.5px] uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  Conversations
                </p>
                <div className="flex flex-col gap-1">
                  {filteredConversations.map((conv) => {
                    const other = getOtherParticipant(conv);
                    const active = activeDmId === conv.id;
                    const unread = isConversationUnread(conv, actor.uid);
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => selectPeer(other)}
                        className="flex w-full items-center gap-2.5 rounded-[10px] border px-2.5 py-2.5 text-left transition-colors"
                        style={{
                          backgroundColor: active ? "var(--bg-raised)" : "transparent",
                          borderColor: active ? "var(--border-hairline)" : "transparent",
                        }}
                      >
                        <UserAvatar
                          photoURL={profileByUid.get(other.uid)?.photoURL}
                          name={other.displayName}
                          fallback={other.username}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-medium"
                          style={{
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent)",
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="truncate text-[13.5px] font-medium"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {other.displayName}
                            </span>
                            <span
                              className="shrink-0 text-[11px]"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {formatRelativeTime(conv.lastMessageAt || conv.updatedAt)}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <p
                              className="truncate text-[12px]"
                              style={{
                                color: unread ? "var(--text-primary)" : "var(--text-muted)",
                                fontWeight: unread ? 500 : 400,
                              }}
                            >
                              {conv.lastMessageText || `@${other.username}`}
                            </p>
                            {unread && (
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: "var(--accent)" }}
                                aria-label="Unread messages"
                              />
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {directoryMatches.length > 0 && (
              <div>
                <p
                  className="px-2.5 py-1.5 font-mono text-[10.5px] uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  Start a message
                </p>
                <div className="flex flex-col gap-1">
                  {directoryMatches.map((member) => (
                    <button
                      key={member.uid}
                      type="button"
                      onClick={() =>
                        selectPeer({
                          uid: member.uid,
                          username: member.username,
                          displayName: member.displayName || member.username,
                        })
                      }
                      className="btn-ghost flex w-full items-center gap-2.5 px-2.5 py-2 text-left"
                    >
                      <UserAvatar
                        photoURL={member.photoURL}
                        name={member.displayName}
                        fallback={member.username}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[10.5px] font-medium"
                        style={{
                          backgroundColor: "var(--bg-raised)",
                          color: "var(--text-secondary)",
                        }}
                      />
                      <div className="min-w-0">
                        <p
                          className="truncate text-[13px] font-medium"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {member.displayName || member.username}
                        </p>
                        <p
                          className="truncate font-mono text-[11px]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          @{member.username}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {filteredConversations.length === 0 && directoryMatches.length === 0 && (
              <div className="px-4 py-12 text-center text-[13px]" style={{ color: "var(--text-muted)" }}>
                No conversations or matching members yet.
              </div>
            )}
          </div>
        </section>

        {/* Right: Active Conversation Thread */}
        <section
          className={`flex max-h-[75vh] min-h-0 flex-col lg:col-span-8 lg:max-h-none ${
            activePeer ? "flex" : "hidden lg:flex"
          }`}
        >
          {!activePeer ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
              <div
                className="mb-2 flex h-11 w-11 items-center justify-center rounded-[12px]"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  color: "var(--accent)",
                }}
              >
                <MessageCircle size={20} strokeWidth={1.5} />
              </div>
              <h2
                className="font-display text-[22px] font-normal"
                style={{ color: "var(--text-primary)" }}
              >
                Select a conversation
              </h2>
              <p className="max-w-sm text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                Choose an existing thread on the left or search any member by @username to send a direct message.
              </p>
            </div>
          ) : (
            <>
              {/* Thread header */}
              <div
                className="flex items-center gap-3 border-b px-4 py-3"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setManualPeer(null);
                  }}
                  className="btn-ghost flex h-8 w-8 items-center justify-center lg:hidden"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={16} strokeWidth={1.5} />
                </button>
                <a
                  href={getProfileUrl(activePeer.username)}
                  className="flex min-w-0 items-center gap-3 hover:opacity-85"
                >
                  <UserAvatar
                    photoURL={profileByUid.get(activePeer.uid)?.photoURL}
                    name={activePeer.displayName}
                    fallback={activePeer.username}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-medium"
                    style={{
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent)",
                    }}
                  />
                  <div className="min-w-0">
                    <p
                      className="truncate text-[14.5px] font-medium hover:underline"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {activePeer.displayName}
                    </p>
                    <p
                      className="truncate font-mono text-[12px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      @{activePeer.username}
                    </p>
                  </div>
                </a>
              </div>

              {/* Message list */}
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                {loadingMessages ? (
                  <div
                    className="flex items-center justify-center gap-2 py-12 text-[13px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <Loader2 size={15} strokeWidth={1.5} className="animate-spin" />
                    <span>Loading messages...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <p
                    className="py-12 text-center text-[13.5px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    No messages yet. Say hello to @{activePeer.username}.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {messages.map((msg) => {
                      const mine = msg.senderUid === actor.uid;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                        >
                          <div
                            className="max-w-[78%] rounded-[14px] px-3.5 py-2.5 text-[14px] leading-relaxed"
                            style={{
                              backgroundColor: mine
                                ? "var(--accent)"
                                : "var(--bg-raised)",
                              color: mine ? "var(--accent-fg)" : "var(--text-primary)",
                            }}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                          </div>
                          <span
                            className="mt-1 px-1 text-[11px]"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {mine ? "You" : `@${msg.senderUsername}`} ·{" "}
                            {formatRelativeTime(msg.createdAt)}
                          </span>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="flex items-end gap-2 border-t p-3.5"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  rows={1}
                  maxLength={4000}
                  placeholder={`Message @${activePeer.username}...`}
                  aria-label={`Message ${activePeer.username}`}
                  className="max-h-32 min-h-[40px] flex-1 resize-y rounded-[10px] border px-3 py-2 text-[14px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--text-primary)",
                  }}
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="btn-primary inline-flex h-10 shrink-0 items-center gap-1.5 px-4 text-[13px] font-medium"
                >
                  <Send size={14} strokeWidth={1.5} />
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
