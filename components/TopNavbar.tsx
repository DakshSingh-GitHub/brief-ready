"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MessageSquareHeart,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  UserRound,
  Users,
} from "lucide-react";
import { BriefReadyLogo } from "@/components/BriefReadyLogo";
import {
  COVER_SESSION_KEY,
  COVER_STATE_EVENT,
  SHOW_COVER_EVENT,
} from "@/components/CoverGate";
import { UserAvatar } from "@/components/community/UserAvatar";
import { useAuth } from "@/lib/authContext";
import { isAdminUsername } from "@/lib/feedbackStore";
import { useSettings } from "@/lib/settings";

export function TopNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, loading, isDemo, enterDemoMode, logout } = useAuth();
  const { resolvedTheme, updateSetting } = useSettings();
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const [coverVisible, setCoverVisible] = useState<boolean>(false);
  const menuOpen = menuOpenPath === pathname;
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    queueMicrotask(() => {
      if (pathname === "/") {
        const entered = window.sessionStorage.getItem(COVER_SESSION_KEY) === "1";
        setCoverVisible(!entered);
      } else {
        setCoverVisible(false);
      }
    });
    function onCoverState(e: Event) {
      const detail = (e as CustomEvent<{ visible?: boolean }>).detail;
      if (typeof detail?.visible === "boolean") {
        setCoverVisible(detail.visible);
      }
    }
    window.addEventListener(COVER_STATE_EVENT, onCoverState);
    return () => window.removeEventListener(COVER_STATE_EVENT, onCoverState);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenPath(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpenPath(null);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const displayName =
    profile?.display_name || user?.displayName || user?.email?.split("@")[0] || "Account";
  const isAdmin = Boolean(!isDemo && user && isAdminUsername(profile?.username));

  function handleToggleTheme() {
    updateSetting("theme", resolvedTheme === "dark" ? "light" : "dark");
  }

  function handleBackToCover() {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(COVER_SESSION_KEY);
      if (pathname === "/") {
        window.dispatchEvent(new CustomEvent(SHOW_COVER_EVENT));
        return;
      }
    }
    router.push("/");
  }

  function handleDemoAccount() {
    enterDemoMode();
    if (pathname === "/" || pathname === "/login") {
      router.push("/dashboard");
    }
  }

  async function handleLogout() {
    setMenuOpenPath(null);
    await logout();
    router.push("/");
  }

  const isCoverLight = coverVisible && resolvedTheme !== "dark";
  const isCoverDark = coverVisible && resolvedTheme === "dark";

  return (
    <header
      className="no-print sticky top-0 z-40 border-b transition-colors duration-300"
      style={{
        backgroundColor: isCoverLight
          ? "#FF550E"
          : isCoverDark
          ? "#0D0C0B"
          : "var(--bg-canvas)",
        borderColor: isCoverLight
          ? "rgba(255, 255, 255, 0.2)"
          : isCoverDark
          ? "rgba(255, 255, 255, 0.1)"
          : "var(--border-hairline)",
      }}
    >
      <div className="mx-auto flex h-14 max-w-[1520px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            {pathname === "/" && !coverVisible && (
              <button
                type="button"
                onClick={handleBackToCover}
                className="btn-ghost inline-flex h-8 w-8 items-center justify-center"
                aria-label="Back to cover page"
                title="Back to cover page"
              >
                <ArrowLeft size={16} strokeWidth={1.75} />
              </button>
            )}
            <Link
              href="/"
              className="flex items-center gap-2.5 text-[17px] font-medium tracking-[-0.015em]"
              style={{ color: coverVisible ? "#FFFFFF" : "var(--text-primary)" }}
            >
              <BriefReadyLogo size={26} />
              <span className="font-display text-[20px] leading-none">BriefReady</span>
            </Link>
          </div>

          <nav className="hidden items-center gap-1 sm:flex" aria-label="Primary navigation">
            {user && (
              <>
                <Link
                  href="/dashboard"
                  className="rounded-[10px] px-3 py-1.5 text-[14px] font-medium transition-colors"
                  style={{
                    backgroundColor:
                      pathname === "/dashboard" || pathname.startsWith("/dashboard/")
                        ? coverVisible
                          ? "rgba(255, 255, 255, 0.16)"
                          : "var(--bg-raised)"
                        : "transparent",
                    color: coverVisible
                      ? "rgba(255, 255, 255, 0.92)"
                      : pathname === "/dashboard" || pathname.startsWith("/dashboard/")
                      ? "var(--text-primary)"
                      : "var(--text-secondary)",
                  }}
                >
                  Dashboard
                </Link>
                <Link
                  href="/community/feed"
                  className="rounded-[10px] px-3 py-1.5 text-[14px] font-medium transition-colors"
                  style={{
                    backgroundColor:
                      pathname === "/community" || pathname.startsWith("/community/")
                        ? coverVisible
                          ? "rgba(255, 255, 255, 0.16)"
                          : "var(--bg-raised)"
                        : "transparent",
                    color: coverVisible
                      ? "rgba(255, 255, 255, 0.92)"
                      : pathname === "/community" || pathname.startsWith("/community/")
                      ? "var(--text-primary)"
                      : "var(--text-secondary)",
                  }}
                >
                  Community
                </Link>
              </>
            )}
            <Link
              href="/how-to-use"
              className="rounded-[10px] px-3 py-1.5 text-[14px] font-medium transition-colors"
              style={{
                backgroundColor:
                  pathname === "/how-to-use"
                    ? coverVisible
                      ? "rgba(255, 255, 255, 0.16)"
                      : "var(--bg-raised)"
                    : "transparent",
                color: coverVisible
                  ? "rgba(255, 255, 255, 0.92)"
                  : pathname === "/how-to-use"
                  ? "var(--text-primary)"
                  : "var(--text-secondary)",
              }}
            >
              How to use
            </Link>
            <Link
              href="/visuals"
              className="rounded-[10px] px-3 py-1.5 text-[14px] font-medium transition-colors"
              style={{
                backgroundColor:
                  pathname === "/visuals"
                    ? coverVisible
                      ? "rgba(255, 255, 255, 0.16)"
                      : "var(--bg-raised)"
                    : "transparent",
                color: coverVisible
                  ? "rgba(255, 255, 255, 0.92)"
                  : pathname === "/visuals"
                  ? "var(--text-primary)"
                  : "var(--text-secondary)",
              }}
            >
              3D Visuals
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/settings"
            className="btn-ghost flex h-9 w-9 items-center justify-center sm:hidden"
            aria-label="Settings"
          >
            <Settings size={16} strokeWidth={1.5} />
          </Link>

          {loading ? (
            <div
              className="h-9 w-20 rounded-[10px]"
              style={{ backgroundColor: "var(--bg-raised)" }}
              aria-hidden="true"
            />
          ) : user ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleTheme}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border transition-colors"
                style={
                  coverVisible
                    ? {
                        backgroundColor:
                          resolvedTheme === "dark"
                            ? "rgba(255, 255, 255, 0.08)"
                            : "rgba(255, 255, 255, 0.16)",
                        borderColor:
                          resolvedTheme === "dark"
                            ? "rgba(255, 255, 255, 0.16)"
                            : "rgba(255, 255, 255, 0.28)",
                        color: "#FFFFFF",
                      }
                    : {
                        backgroundColor: "var(--bg-card)",
                        borderColor: "var(--border-hairline)",
                        color: "var(--text-primary)",
                      }
                }
                aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                title={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              >
                {resolvedTheme === "dark" ? (
                  <Sun size={16} strokeWidth={1.5} />
                ) : (
                  <Moon size={16} strokeWidth={1.5} />
                )}
              </button>
              <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpenPath((prev) => (prev === pathname ? null : pathname))}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex h-9 items-center gap-2 rounded-[10px] border px-2.5 text-[14px] font-medium transition-colors"
                style={
                  coverVisible
                    ? {
                        backgroundColor:
                          resolvedTheme === "dark"
                            ? "rgba(255, 255, 255, 0.08)"
                            : "rgba(255, 255, 255, 0.16)",
                        borderColor:
                          resolvedTheme === "dark"
                            ? "rgba(255, 255, 255, 0.16)"
                            : "rgba(255, 255, 255, 0.28)",
                        color: "#FFFFFF",
                      }
                    : {
                        backgroundColor: "var(--bg-card)",
                        borderColor: "var(--border-hairline)",
                        color: "var(--text-primary)",
                      }
                }
              >
                <UserAvatar
                  photoURL={profile?.photoURL || user.photoURL}
                  name={displayName}
                  fallback={user.email ?? ""}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-medium"
                  style={
                    coverVisible
                      ? {
                          backgroundColor: "rgba(255, 255, 255, 0.24)",
                          color: "#FFFFFF",
                        }
                      : {
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--accent)",
                        }
                  }
                />
                <span className="hidden max-w-[140px] truncate sm:inline">{displayName}</span>
                <ChevronDown
                  size={15}
                  strokeWidth={1.5}
                  style={{
                    color: coverVisible ? "rgba(255, 255, 255, 0.85)" : "var(--text-muted)",
                  }}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className={`absolute right-0 mt-2 w-56 rounded-[14px] border p-1.5 ${
                    coverVisible ? "backdrop-blur-xl" : ""
                  }`}
                  style={
                    coverVisible
                      ? {
                          backgroundColor:
                            resolvedTheme === "dark"
                              ? "rgba(20, 17, 14, 0.94)"
                              : "rgba(232, 82, 16, 0.92)",
                          borderColor:
                            resolvedTheme === "dark"
                              ? "rgba(255, 255, 255, 0.14)"
                              : "rgba(255, 255, 255, 0.30)",
                          boxShadow:
                            resolvedTheme === "dark"
                              ? "0 16px 40px rgba(0, 0, 0, 0.50)"
                              : "0 16px 40px rgba(150, 48, 8, 0.28)",
                          color: "#FFFFFF",
                        }
                      : {
                          backgroundColor: "var(--bg-card)",
                          borderColor: "var(--border-hairline)",
                          boxShadow: "var(--shadow-popover)",
                        }
                  }
                >
                  <div
                    className="mb-1 border-b px-3 py-2"
                    style={{
                      borderColor: coverVisible
                        ? "rgba(255, 255, 255, 0.18)"
                        : "var(--border-hairline)",
                    }}
                  >
                    <p
                      className="truncate text-[13px] font-medium"
                      style={{ color: coverVisible ? "#FFFFFF" : "var(--text-primary)" }}
                    >
                      {displayName}
                    </p>
                    <p
                      className="truncate text-[12px]"
                      style={{
                        color: coverVisible ? "rgba(255, 255, 255, 0.78)" : "var(--text-muted)",
                      }}
                    >
                      {profile?.username ? `@${profile.username}` : user.email}
                    </p>
                    {isDemo && (
                      <span
                        className="mt-1.5 inline-flex items-center rounded-[6px] border px-1.5 py-0.5 font-mono text-[10px] font-medium"
                        style={
                          coverVisible
                            ? {
                                backgroundColor: "rgba(255, 255, 255, 0.16)",
                                borderColor: "rgba(255, 255, 255, 0.28)",
                                color: "#FFFFFF",
                              }
                            : {
                                backgroundColor: "var(--accent-soft)",
                                borderColor: "var(--border-hairline)",
                                color: "var(--accent)",
                              }
                        }
                      >
                        Demo account
                      </span>
                    )}
                  </div>

                  {profile?.username && (
                    <a
                      role="menuitem"
                      href={`/user/${encodeURIComponent(profile.username)}`}
                      onClick={() => setMenuOpenPath(null)}
                      className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] transition-colors ${
                        coverVisible ? "text-white hover:bg-white/15" : "btn-ghost"
                      }`}
                    >
                      <UserRound size={16} strokeWidth={1.5} />
                      <span>My Profile</span>
                    </a>
                  )}
                  <Link
                    role="menuitem"
                    href="/manage-account"
                    onClick={() => setMenuOpenPath(null)}
                    className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] transition-colors ${
                      coverVisible ? "text-white hover:bg-white/15" : "btn-ghost"
                    }`}
                  >
                    <Settings size={16} strokeWidth={1.5} />
                    <span>Manage Account</span>
                  </Link>
                  <Link
                    role="menuitem"
                    href="/community/feed"
                    onClick={() => setMenuOpenPath(null)}
                    className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] transition-colors ${
                      coverVisible ? "text-white hover:bg-white/15" : "btn-ghost"
                    }`}
                  >
                    <Users size={16} strokeWidth={1.5} />
                    <span>Community</span>
                  </Link>
                  <Link
                    role="menuitem"
                    href="/settings"
                    onClick={() => setMenuOpenPath(null)}
                    className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] transition-colors ${
                      coverVisible ? "text-white hover:bg-white/15" : "btn-ghost"
                    }`}
                  >
                    <Settings size={16} strokeWidth={1.5} />
                    <span>General Settings</span>
                  </Link>
                  <Link
                    role="menuitem"
                    href="/dashboard"
                    onClick={() => setMenuOpenPath(null)}
                    className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] transition-colors ${
                      coverVisible ? "text-white hover:bg-white/15" : "btn-ghost"
                    }`}
                  >
                    <LayoutDashboard size={16} strokeWidth={1.5} />
                    <span>Dashboard</span>
                  </Link>
                  <Link
                    role="menuitem"
                    href="/feedback"
                    onClick={() => setMenuOpenPath(null)}
                    className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] transition-colors ${
                      coverVisible ? "text-white hover:bg-white/15" : "btn-ghost"
                    }`}
                  >
                    <MessageSquareHeart size={16} strokeWidth={1.5} />
                    <span>Feedback</span>
                  </Link>
                  {isAdmin && (
                    <Link
                      role="menuitem"
                      href="/admin"
                      onClick={() => setMenuOpenPath(null)}
                      className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[14px] transition-colors ${
                        coverVisible ? "text-white hover:bg-white/15" : "btn-ghost"
                      }`}
                    >
                      <ShieldCheck size={16} strokeWidth={1.5} />
                      <span>Admin</span>
                    </Link>
                  )}

                  <div
                    className="my-1 border-t"
                    style={{
                      borderColor: coverVisible
                        ? "rgba(255, 255, 255, 0.18)"
                        : "var(--border-hairline)",
                    }}
                  />
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleLogout}
                    className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-[14px] transition-colors ${
                      coverVisible ? "text-white hover:bg-white/15" : "btn-ghost"
                    }`}
                    style={
                      coverVisible
                        ? { color: resolvedTheme === "dark" ? "#FCA5A5" : "#FFF1EC" }
                        : { color: "var(--contradiction-fg)" }
                    }
                  >
                    <LogOut size={16} strokeWidth={1.5} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                className="btn-ghost hidden h-9 items-center gap-1.5 px-3 text-[14px] sm:inline-flex"
                style={coverVisible ? { color: "rgba(255, 255, 255, 0.92)" } : undefined}
              >
                <Settings size={15} strokeWidth={1.5} />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                onClick={handleToggleTheme}
                className="btn-secondary inline-flex h-9 w-9 items-center justify-center"
                style={
                  coverVisible
                    ? {
                        backgroundColor: "rgba(255, 255, 255, 0.14)",
                        borderColor: "rgba(255, 255, 255, 0.28)",
                        color: "#FFFFFF",
                      }
                    : undefined
                }
                aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                title={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              >
                {resolvedTheme === "dark" ? (
                  <Sun size={16} strokeWidth={1.5} />
                ) : (
                  <Moon size={16} strokeWidth={1.5} />
                )}
              </button>
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-[10px] border px-4 text-[14px] font-medium transition-colors"
                style={{
                  backgroundColor: coverVisible
                    ? "rgba(255, 255, 255, 0.14)"
                    : "var(--bg-card)",
                  borderColor: coverVisible
                    ? "rgba(255, 255, 255, 0.28)"
                    : "var(--border-hairline)",
                  color: coverVisible ? "#FFFFFF" : "var(--text-primary)",
                }}
              >
                Login
              </Link>
              <button
                type="button"
                onClick={handleDemoAccount}
                className="btn-primary inline-flex h-9 items-center rounded-[10px] px-4 text-[14px] font-medium"
              >
                Demo Account
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
