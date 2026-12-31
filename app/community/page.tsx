"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function CommunityIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/community/feed");
  }, [router]);

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
      <div
        className="flex items-center gap-2 text-[14px]"
        style={{ color: "var(--text-secondary)" }}
      >
        <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
        <span>Opening community feed...</span>
      </div>
      <Link
        href="/community/feed"
        className="text-[13px] font-medium hover:underline"
        style={{ color: "var(--accent)" }}
      >
        Continue to /community/feed
      </Link>
    </div>
  );
}
