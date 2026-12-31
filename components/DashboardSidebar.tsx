"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FileSearch,
  History,
  LayoutDashboard,
  Menu,
  Scale,
  X,
} from "lucide-react";
import { listAnalysisRecords } from "@/lib/historyDb";

export const HISTORY_UPDATED_EVENT = "briefready:history-updated";

export function notifyHistoryUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(HISTORY_UPDATED_EVENT));
  }
}

export function DashboardSidebar() {
  const pathname = usePathname();
  const [historyCount, setHistoryCount] = useState<number>(0);
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const mobileOpen = mobileOpenPath === pathname;

  useEffect(() => {
    const refresh = () => {
      listAnalysisRecords()
        .then((rows) => setHistoryCount(rows.length))
        .catch(() => setHistoryCount(0));
    };
    refresh();
    window.addEventListener(HISTORY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(HISTORY_UPDATED_EVENT, refresh);
  }, [pathname]);

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/analyze", label: "Analyze", icon: FileSearch, exact: false },
    {
      href: "/dashboard/history",
      label: "History",
      icon: History,
      exact: false,
      count: historyCount,
    },
    { href: "/dashboard/guide", label: "Guide", icon: BookOpen, exact: false },
    { href: "/dashboard/judgements", label: "Judgements", icon: Scale, exact: false },
  ];

  function isActive(href: string, exact: boolean): boolean {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div>
        <p className="mb-2 px-3 font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
          Workspace
        </p>
        <nav className="flex flex-col gap-1" aria-label="Dashboard navigation">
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
                    className="font-mono text-[11px] tabular-nums"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div
        className="rounded-[12px] border p-3.5 text-[12px] leading-relaxed"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-hairline)",
          color: "var(--text-muted)",
        }}
      >
        <p className="font-medium" style={{ color: "var(--text-secondary)" }}>
          Local & private
        </p>
        <p className="mt-1">
          Non-ephemeral audits stay in browser IndexedDB. Use Ephemeral Mode to save nothing.
        </p>
      </div>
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
          Dashboard menu
        </span>
        <button
          type="button"
          onClick={() => setMobileOpenPath(pathname)}
          className="btn-secondary flex h-8 items-center gap-1.5 px-3 text-[13px]"
          aria-label="Open dashboard menu"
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
            aria-label="Close dashboard menu"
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
                Workspace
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
