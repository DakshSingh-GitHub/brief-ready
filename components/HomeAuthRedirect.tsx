"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/authContext";

let lastManualHomeClickAt = 0;

/**
 * Call when the user explicitly clicks the BriefReady logo+icon to visit "/".
 */
export function markManualHomeNavigation(): void {
  lastManualHomeClickAt = Date.now();
}

function isManualHomeNavigation(): boolean {
  return lastManualHomeClickAt > 0 && Date.now() - lastManualHomeClickAt < 3000;
}

export function HomeAuthRedirect() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user) return;
    if (isManualHomeNavigation()) return;
    router.replace("/dashboard");
  }, [loading, user, router]);

  return null;
}
