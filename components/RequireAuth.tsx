"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { BriefReadyLogo } from "@/components/BriefReadyLogo";
import { useAuth } from "@/lib/authContext";

export function RequireAuth({
  children,
  heading = "Sign in to access your dashboard",
  description = "The BriefReady workspace, analyzer, and saved history are available only after signing in.",
}: {
  children: React.ReactNode;
  heading?: string;
  description?: string;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading || user) return;
    const search = typeof window !== "undefined" ? window.location.search : "";
    const target = `${pathname}${search}`;
    const nextParam = encodeURIComponent(target.startsWith("/") ? target : "/dashboard");
    router.replace(`/login?next=${nextParam}`);
  }, [loading, user, pathname, router]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-20">
        <div
          className="flex items-center gap-2.5 text-[14px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
          <span>Checking your session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-20">
        <div className="proof-panel w-full max-w-md p-8 text-center">
          <div className="mb-4 flex justify-center">
            <BriefReadyLogo size={36} />
          </div>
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
            {heading}
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {description}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href={`/login?next=${encodeURIComponent(pathname || "/dashboard")}`}
              className="btn-primary inline-flex h-10 items-center px-5 text-[14px] font-medium"
            >
              Sign in
            </Link>
            <Link
              href="/"
              className="btn-secondary inline-flex h-10 items-center px-5 text-[14px] font-medium"
            >
              Back home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
