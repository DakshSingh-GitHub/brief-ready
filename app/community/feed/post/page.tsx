"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { useCommunity } from "@/components/community/CommunityProvider";
import { PostComposer } from "@/components/community/PostComposer";
import { getPostById } from "@/lib/communityStore";
import type { CommunityPost } from "@/lib/types";

function CreateOrEditPostInner({ editPostId }: { editPostId: string | null }) {
  const router = useRouter();
  const { actor } = useCommunity();

  const [loadedPost, setLoadedPost] = useState<CommunityPost | null>(null);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "ready" | "error">(
    editPostId ? "loading" : "idle"
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!editPostId || !actor) return;
    let cancelled = false;
    getPostById(editPostId)
      .then((post) => {
        if (cancelled) return;
        if (!post) {
          setLoadError("This post could not be found or was deleted.");
          setLoadState("error");
          return;
        }
        if (post.authorUid !== actor.uid) {
          setLoadError("You can only edit your own posts.");
          setLoadState("error");
          return;
        }
        setLoadedPost(post);
        setLoadState("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Could not load post.");
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [editPostId, actor]);

  const isEditing = Boolean(editPostId);

  return (
    <div className="mx-auto flex w-full max-w-[780px] flex-col gap-6">
      <div>
        <Link
          href="/community/feed"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline"
          style={{ color: "var(--text-secondary)" }}
        >
          <ArrowLeft size={14} strokeWidth={1.6} />
          <span>Back to feed</span>
        </Link>

        <h1
          className="font-display text-[34px] leading-tight font-normal tracking-[-0.015em]"
          style={{ color: "var(--text-primary)" }}
        >
          {isEditing ? "Edit Post" : "Create Post"}
        </h1>
        <p className="mt-1.5 text-[15px]" style={{ color: "var(--text-secondary)" }}>
          {isEditing
            ? "Update your headline, topic, or content and save your changes."
            : "Share a brief review takeaway, scoping tip, question, or showcase with the community."}
        </p>
      </div>

      {isEditing && loadState === "loading" ? (
        <div
          className="proof-panel flex items-center justify-center gap-2.5 py-16 text-[14px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
          <span>Loading post...</span>
        </div>
      ) : isEditing && loadState === "error" ? (
        <div
          role="alert"
          className="proof-panel flex flex-col items-start gap-3 p-6 text-[14px]"
          style={{ color: "var(--contradiction-fg)" }}
        >
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={16} strokeWidth={1.6} />
            <span>{loadError || "Could not edit this post."}</span>
          </div>
          <Link
            href="/community/feed"
            className="btn-secondary inline-flex h-9 items-center px-4 text-[13px] font-medium"
          >
            Return to feed
          </Link>
        </div>
      ) : (
        <PostComposer
          key={loadedPost?.id ?? "new"}
          initialPost={loadedPost}
          onPosted={() => router.push("/community/feed")}
          onCancel={() => router.push("/community/feed")}
        />
      )}
    </div>
  );
}

function CreateOrEditPostContent() {
  const searchParams = useSearchParams();
  const raw = searchParams.get("edit");
  const editPostId = raw && raw.trim() ? raw.trim() : null;
  return <CreateOrEditPostInner key={editPostId ?? "new"} editPostId={editPostId} />;
}

export default function CreateOrEditPostPage() {
  return (
    <Suspense
      fallback={
        <div
          className="proof-panel mx-auto flex w-full max-w-[780px] items-center justify-center gap-2.5 py-16 text-[14px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
          <span>Loading...</span>
        </div>
      }
    >
      <CreateOrEditPostContent />
    </Suspense>
  );
}
