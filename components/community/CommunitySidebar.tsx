"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  MessageCircle,
  Newspaper,
  SquarePen,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useCommunity } from "@/components/community/CommunityProvider";
import { UserAvatar } from "@/components/community/UserAvatar";
import { getProfileUrl } from "@/lib/communityUtils";

export function CommunitySidebar() {
  const pathname = usePathname();
  const { actor, following, followers, unreadCount } = useCommunity();
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const mobileOpen = mobileOpenPath === pathname;

  const navItems = [
    { href: "/community/feed", label: "Feed", icon: Newspaper, exact: true },
    {
      href: "/community/messages",
      label: "Messages",
      icon: MessageCircle,
      exact: false,
      count: actor ? unreadCount : undefined,
      highlightCount: unreadCount > 0,
    },
    {
      href: "/community/following",
      label: "Following",
      icon: UserCheck,
      exact: false,
      count: actor ? following.length : undefined,
      highlightCount: false,
    },
    {
      href: "/community/followers",
      label: "Followers",
      icon: Users,
      exact: false,
      count: actor ? followers.length : undefined,
      highlightCount: false,
    },
  ];

  function isActive(href: string, exact: boolean): boolean {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div>
        <p className="mb-2 px-3 font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
          Community
        </p>
        <Link
          href="/community/feed/post"
          className="btn-primary mb-3 flex h-9 w-full items-center justify-center gap-2 text-[13.5px] font-medium"
        >
          <SquarePen size={15} strokeWidth={1.6} />
          <span>Create Post</span>
        </Link>
        <nav className="flex flex-col gap-1" aria-label="Community navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex h-9 items-center justify-between rounded-[10px] border px-3 text-[14px] font-medium transition-colors"
                style={{
                  backgroundColor: active ? "var(--bg-raised)" : "transparent",
                  borderColor: active ? "var(--border-hairline)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    size={16}
                    strokeWidth={1.5}
                    style={{ color: active ? "var(--accent)" : "var(--text-muted)" }}
                  />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === "number" && (
                  <span
                    className={
                      item.highlightCount
                        ? "rounded-[6px] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums"
                        : "font-mono text-[11px] tabular-nums"
                    }
                    style={
                      item.highlightCount
                        ? {
                            backgroundColor: "var(--accent)",
                            color: "var(--accent-fg)",
                          }
                        : { color: "var(--text-muted)" }
                    }
                  >
                    {item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {actor ? (
        <div
          className="rounded-[12px] border p-3.5 text-[12px]"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <a
            href={getProfileUrl(actor.username)}
            className="flex items-center gap-2.5 rounded-[8px] transition-opacity hover:opacity-85"
          >
            <UserAvatar
              photoURL={actor.photoURL}
              name={actor.displayName}
              fallback={actor.username}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-medium"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            />
            <div className="min-w-0">
              <p
                className="truncate text-[13px] font-medium"
                style={{ color: "var(--text-primary)" }}
              >
                {actor.displayName}
              </p>
              <p className="truncate font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                @{actor.username}
              </p>
            </div>
          </a>
          <a
            href={getProfileUrl(actor.username)}
            className="btn-secondary mt-3 flex h-8 w-full items-center justify-center text-[12px] font-medium"
          >
            View & edit profile
          </a>
        </div>
      ) : (
        <div
          className="rounded-[12px] border p-3.5 text-[12px] leading-relaxed"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-muted)",
          }}
        >
          <p className="font-medium" style={{ color: "var(--text-secondary)" }}>
            Join the community
          </p>
          <p className="mt-1">
            Sign in to post updates, react, reply in threads, follow members, and send direct messages.
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(pathname || "/community/feed")}`}
            className="btn-primary mt-3 flex h-8 w-full items-center justify-center text-[12px] font-medium"
          >
            Sign in
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile drawer trigger */}
      <div
        className="no-print flex items-center justify-between border-b px-4 py-2 lg:hidden"
        style={{
          backgroundColor: "var(--bg-sidebar)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <span className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
          Community menu
        </span>
        <button
          type="button"
          onClick={() => setMobileOpenPath(pathname)}
          className="btn-secondary flex h-8 items-center gap-1.5 px-3 text-[13px]"
          aria-label="Open community menu"
        >
          <Menu size={15} strokeWidth={1.5} />
          <span>Menu</span>
        </button>
      </div>

      {/* Desktop persistent left sidebar */}
      <aside
        className="no-print hidden w-[248px] shrink-0 border-r lg:sticky lg:top-14 lg:block lg:h-[calc(100vh-3.5rem)] lg:self-start lg:overflow-y-auto"
        style={{
          backgroundColor: "var(--bg-sidebar)",
          borderColor: "var(--border-hairline)",
        }}
      >
        {sidebarBody}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            className="flex-1 bg-black/30"
            onClick={() => setMobileOpenPath(null)}
            aria-label="Close community menu"
          />
          <aside
            className="relative h-full w-64 border-l"
            style={{
              backgroundColor: "var(--bg-sidebar)",
              borderColor: "var(--border-hairline)",
            }}
          >
            <div
              className="flex h-12 items-center justify-between border-b px-4"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <span className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
                Community
              </span>
              <button
                type="button"
                onClick={() => setMobileOpenPath(null)}
                className="btn-ghost flex h-8 w-8 items-center justify-center"
                aria-label="Close menu"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
