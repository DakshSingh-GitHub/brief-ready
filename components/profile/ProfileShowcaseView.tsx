"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  Building2,
  FolderKanban,
  Globe,
  GraduationCap,
  Link2,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import {
  CertificationModal,
  EducationModal,
  ExperienceModal,
  ProfileBasicsModal,
  ProjectModal,
  SocialLinkModal,
} from "@/components/profile/ProfileEditorModal";
import { MemberRowCard } from "@/components/community/MemberRowCard";
import { UserAvatar } from "@/components/community/UserAvatar";
import { updateCommunityPortfolio } from "@/lib/communityStore";
import { safeExternalUrl } from "@/lib/communityUtils";
import type {
  CertificationItem,
  CommunityProfile,
  EducationItem,
  ProjectItem,
  SocialLinkItem,
  SocialPlatform,
  WorkExperienceItem,
} from "@/lib/types";

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  const props = { size: 17, strokeWidth: 1.6 };
  switch (platform) {
    case "github":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 .5C5.73.5.75 5.48.75 11.75c0 4.98 3.23 9.2 7.71 10.69.56.1.77-.24.77-.54 0-.27-.01-1.15-.02-2.09-3.14.68-3.8-1.33-3.8-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1.01 1.72 2.64 1.22 3.28.94.1-.73.39-1.22.71-1.5-2.5-.29-5.13-1.25-5.13-5.57 0-1.23.44-2.24 1.16-3.03-.12-.29-.5-1.44.11-3 0 0 .95-.3 3.1 1.16a10.8 10.8 0 0 1 5.65 0c2.15-1.46 3.1-1.16 3.1-1.16.61 1.56.23 2.71.11 3 .72.79 1.16 1.8 1.16 3.03 0 4.33-2.64 5.28-5.15 5.56.41.35.77 1.04.77 2.1 0 1.52-.01 2.74-.01 3.11 0 .3.2.65.78.54 4.47-1.49 7.7-5.71 7.7-10.69C23.25 5.48 18.27.5 12 .5z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3V9zm7 0h3.8v1.7h.05c.53-1 1.82-2.05 3.75-2.05 4.01 0 4.75 2.64 4.75 6.07V21h-4v-5.55c0-1.32-.02-3.03-1.85-3.03-1.85 0-2.13 1.44-2.13 2.93V21h-4V9z" />
        </svg>
      );
    case "website":
    case "dribbble":
      return <Globe {...props} />;
    case "x":
      return (
        <span className="font-mono text-[14px] leading-none font-semibold">𝕏</span>
      );
    default:
      return <Link2 {...props} />;
  }
}

function ExpandableDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > 210;
  if (!text.trim()) return null;
  return (
    <div className="mt-2">
      <p
        className={`whitespace-pre-wrap break-words text-[14px] leading-relaxed ${
          !expanded && long ? "line-clamp-3" : ""
        }`}
        style={{ color: "var(--text-secondary)" }}
      >
        {text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 text-[13px] font-medium hover:underline"
          style={{ color: "var(--accent)" }}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}

function EntryTile({ icon }: { icon: React.ReactNode }) {
  return (
    <span
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border"
      style={{
        backgroundColor: "var(--accent-soft)",
        borderColor: "var(--border-hairline)",
        color: "var(--accent)",
      }}
    >
      {icon}
    </span>
  );
}

function SectionHeader({
  title,
  count,
  canEdit,
  onAdd,
}: {
  title: string;
  count: number;
  canEdit: boolean;
  onAdd?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-baseline gap-2.5">
        <h2
          className="font-display text-[26px] leading-tight font-normal tracking-[-0.015em]"
          style={{ color: "var(--text-primary)" }}
        >
          {title}
        </h2>
        <span
          className="font-mono text-[12px] tabular-nums"
          style={{ color: "var(--text-muted)" }}
        >
          {count}
        </span>
      </div>
      {canEdit && onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="btn-secondary inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium"
        >
          <Plus size={15} strokeWidth={1.6} />
          <span>Add</span>
        </button>
      )}
    </div>
  );
}

export interface FollowListMember {
  uid: string;
  username: string;
  displayName: string;
  photoURL?: string;
  roleCraft?: string;
  bio?: string;
}

export function ProfileShowcaseView({
  profile,
  isOwner,
  isFollowing,
  followersCount,
  followingCount,
  followersList = [],
  followingList = [],
  actorUid,
  followingSet,
  followerSet,
  onToggleMemberFollow,
  onToggleFollow,
  onRefresh,
}: {
  profile: CommunityProfile;
  isOwner: boolean;
  isFollowing: boolean;
  followersCount: number;
  followingCount: number;
  followersList?: FollowListMember[];
  followingList?: FollowListMember[];
  actorUid?: string;
  followingSet?: Set<string>;
  followerSet?: Set<string>;
  onToggleMemberFollow?: (target: { uid: string; username: string }) => Promise<void>;
  onToggleFollow: () => Promise<void>;
  onRefresh?: () => void;
}) {
  const [followBusy, setFollowBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [connectionsModal, setConnectionsModal] = useState<"followers" | "following" | null>(null);

  useEffect(() => {
    if (!connectionsModal) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setConnectionsModal(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [connectionsModal]);

  const [editBasicsOpen, setEditBasicsOpen] = useState(false);
  const [socialModal, setSocialModal] = useState<{ open: boolean; item: SocialLinkItem | null }>({
    open: false,
    item: null,
  });
  const [editingSocials, setEditingSocials] = useState(false);
  const [projectModal, setProjectModal] = useState<{ open: boolean; item: ProjectItem | null }>({
    open: false,
    item: null,
  });
  const [expModal, setExpModal] = useState<{ open: boolean; item: WorkExperienceItem | null }>({
    open: false,
    item: null,
  });
  const [eduModal, setEduModal] = useState<{ open: boolean; item: EducationItem | null }>({
    open: false,
    item: null,
  });
  const [certModal, setCertModal] = useState<{ open: boolean; item: CertificationItem | null }>({
    open: false,
    item: null,
  });

  async function handleFollowClick() {
    setActionError(null);
    setFollowBusy(true);
    try {
      await onToggleFollow();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update follow state.");
    } finally {
      setFollowBusy(false);
    }
  }

  async function saveBasics(patch: {
    displayName: string;
    roleCraft: string;
    organization: string;
    location: string;
    bio: string;
  }) {
    await updateCommunityPortfolio(profile.uid, patch);
    onRefresh?.();
  }

  async function upsertSocial(item: SocialLinkItem) {
    const exists = profile.socialLinks.some((s) => s.id === item.id);
    const next = exists
      ? profile.socialLinks.map((s) => (s.id === item.id ? item : s))
      : [...profile.socialLinks, item];
    await updateCommunityPortfolio(profile.uid, { socialLinks: next });
  }

  async function removeSocial(id: string) {
    const next = profile.socialLinks.filter((s) => s.id !== id);
    await updateCommunityPortfolio(profile.uid, { socialLinks: next });
    if (next.length === 0) setEditingSocials(false);
  }

  async function upsertProject(item: ProjectItem) {
    const exists = profile.projects.some((p) => p.id === item.id);
    const next = exists
      ? profile.projects.map((p) => (p.id === item.id ? item : p))
      : [item, ...profile.projects];
    await updateCommunityPortfolio(profile.uid, { projects: next });
  }

  async function removeProject(id: string) {
    await updateCommunityPortfolio(profile.uid, {
      projects: profile.projects.filter((p) => p.id !== id),
    });
  }

  async function upsertExperience(item: WorkExperienceItem) {
    const exists = profile.workExperience.some((e) => e.id === item.id);
    const next = exists
      ? profile.workExperience.map((e) => (e.id === item.id ? item : e))
      : [item, ...profile.workExperience];
    await updateCommunityPortfolio(profile.uid, { workExperience: next });
  }

  async function removeExperience(id: string) {
    await updateCommunityPortfolio(profile.uid, {
      workExperience: profile.workExperience.filter((e) => e.id !== id),
    });
  }

  async function upsertEducation(item: EducationItem) {
    const exists = profile.education.some((e) => e.id === item.id);
    const next = exists
      ? profile.education.map((e) => (e.id === item.id ? item : e))
      : [item, ...profile.education];
    await updateCommunityPortfolio(profile.uid, { education: next });
  }

  async function removeEducation(id: string) {
    await updateCommunityPortfolio(profile.uid, {
      education: profile.education.filter((e) => e.id !== id),
    });
  }

  async function upsertCert(item: CertificationItem) {
    const exists = profile.certifications.some((c) => c.id === item.id);
    const next = exists
      ? profile.certifications.map((c) => (c.id === item.id ? item : c))
      : [item, ...profile.certifications];
    await updateCommunityPortfolio(profile.uid, { certifications: next });
  }

  async function removeCert(id: string) {
    await updateCommunityPortfolio(profile.uid, {
      certifications: profile.certifications.filter((c) => c.id !== id),
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-8 sm:px-6 lg:py-10">
      {actionError && (
        <div
          role="alert"
          className="mb-6 rounded-[12px] border px-4 py-3 text-[13px]"
          style={{
            backgroundColor: "var(--contradiction-bg)",
            borderColor: "var(--contradiction-border)",
            color: "var(--contradiction-fg)",
          }}
        >
          {actionError}
        </div>
      )}

      {/* Two-column editorial portfolio layout matching the reference design language */}
      <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-14">
        {/* LEFT COLUMN: Identity, Follow/Edit CTA, Social Accounts, Highlights */}
        <aside className="flex w-full shrink-0 flex-col gap-6 lg:sticky lg:top-20 lg:w-[320px] xl:w-[344px]">
          <div className="flex items-center gap-4">
            <UserAvatar
              photoURL={profile.photoURL}
              name={profile.displayName}
              fallback={profile.username}
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 font-display text-[28px] font-medium"
              style={{
                backgroundColor: "var(--accent-soft)",
                borderColor: "var(--accent)",
                color: "var(--accent)",
              }}
            />
            <div className="min-w-0">
              <h1
                className="font-display truncate text-[28px] leading-tight font-normal"
                style={{ color: "var(--text-primary)" }}
              >
                {profile.displayName || profile.username}
              </h1>
              <p
                className="mt-0.5 truncate font-mono text-[13px]"
                style={{ color: "var(--text-muted)" }}
              >
                @{profile.username}
              </p>
              <div
                className="mt-1.5 flex items-center gap-3 text-[13px] font-medium tabular-nums"
                style={{ color: "var(--text-primary)" }}
              >
                <button
                  type="button"
                  onClick={() => setConnectionsModal("followers")}
                  className="cursor-pointer transition-opacity hover:underline hover:opacity-85"
                >
                  {followersCount}{" "}
                  <span className="font-normal" style={{ color: "var(--text-secondary)" }}>
                    {followersCount === 1 ? "Follower" : "Followers"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setConnectionsModal("following")}
                  className="cursor-pointer transition-opacity hover:underline hover:opacity-85"
                >
                  {followingCount}{" "}
                  <span className="font-normal" style={{ color: "var(--text-secondary)" }}>
                    Following
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Organization / Role / Location */}
          <div className="flex flex-col gap-1.5 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Building2 size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
                <span>{profile.organization || profile.roleCraft}</span>
              </span>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => setEditBasicsOpen(true)}
                  className="btn-ghost flex h-7 w-7 items-center justify-center"
                  aria-label="Edit profile details"
                >
                  <Pencil size={14} strokeWidth={1.5} />
                </button>
              )}
            </div>
            {profile.organization && profile.roleCraft && (
              <p className="pl-6 text-[13px]" style={{ color: "var(--text-muted)" }}>
                {profile.roleCraft}
              </p>
            )}
            {profile.location && (
              <span className="flex items-center gap-2 text-[13px]" style={{ color: "var(--text-muted)" }}>
                <MapPin size={14} strokeWidth={1.5} />
                <span>{profile.location}</span>
              </span>
            )}
          </div>

          {profile.bio ? (
            <p
              className="whitespace-pre-wrap text-[14px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {profile.bio}
            </p>
          ) : isOwner ? (
            <p className="text-[13.5px] italic" style={{ color: "var(--text-muted)" }}>
              Add a short bio introducing your work and focus.
            </p>
          ) : null}

          {/* Primary Action Button(s) */}
          {isOwner ? (
            <button
              type="button"
              onClick={() => setEditBasicsOpen(true)}
              className="btn-secondary flex h-10 w-full items-center justify-center text-[14px] font-medium"
            >
              Edit Profile
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={followBusy}
                onClick={handleFollowClick}
                className={
                  isFollowing
                    ? "btn-secondary flex h-10 flex-1 items-center justify-center gap-2 text-[14px] font-medium"
                    : "btn-primary flex h-10 flex-1 items-center justify-center gap-2 text-[14px] font-medium"
                }
              >
                {isFollowing ? (
                  <>
                    <UserCheck size={15} strokeWidth={1.6} />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={15} strokeWidth={1.6} />
                    <span>Follow</span>
                  </>
                )}
              </button>
              <Link
                href={`/community/messages?uid=${encodeURIComponent(profile.uid)}`}
                className="btn-secondary flex h-10 items-center justify-center gap-1.5 px-4 text-[14px] font-medium"
              >
                <MessageCircle size={15} strokeWidth={1.6} />
                <span>Message</span>
              </Link>
            </div>
          )}

          {/* Social Accounts */}
          <div
            className="border-t pt-5"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>
                Social Accounts
              </h2>
              {isOwner && (
                <div className="flex items-center gap-1.5">
                  {profile.socialLinks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setEditingSocials((v) => !v)}
                      className="btn-ghost inline-flex h-8 items-center gap-1 px-2.5 text-[12px] font-medium"
                    >
                      {editingSocials ? (
                        <span>Done</span>
                      ) : (
                        <>
                          <Pencil size={12} strokeWidth={1.6} />
                          <span>Edit</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSocialModal({ open: true, item: null })}
                    className="btn-secondary inline-flex h-8 items-center gap-1 px-2.5 text-[12px] font-medium"
                  >
                    <Plus size={13} strokeWidth={1.6} />
                    <span>Add</span>
                  </button>
                </div>
              )}
            </div>

            {profile.socialLinks.length === 0 ? (
              <p className="mt-2.5 text-[13px]" style={{ color: "var(--text-muted)" }}>
                No social links added yet.
              </p>
            ) : isOwner && editingSocials ? (
              <div className="mt-3 flex flex-col gap-2">
                {profile.socialLinks.map((soc) => (
                  <div
                    key={soc.id}
                    className="flex items-center justify-between gap-2 rounded-[10px] border px-2.5 py-2"
                    style={{
                      backgroundColor: "var(--bg-card)",
                      borderColor: "var(--border-hairline)",
                    }}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px]"
                        style={{
                          backgroundColor: "var(--bg-raised)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <SocialIcon platform={soc.platform} />
                      </span>
                      <div className="min-w-0">
                        <p
                          className="truncate text-[12.5px] font-medium capitalize"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {soc.label || soc.platform}
                        </p>
                        <p
                          className="truncate font-mono text-[11px]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {soc.url.replace(/^https?:\/\//i, "")}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSocialModal({ open: true, item: soc })}
                        className="btn-ghost flex h-7 w-7 items-center justify-center"
                        aria-label={`Edit ${soc.label || soc.platform}`}
                      >
                        <Pencil size={13} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSocial(soc.id)}
                        className="btn-ghost flex h-7 w-7 items-center justify-center"
                        style={{ color: "var(--contradiction-fg)" }}
                        aria-label={`Delete ${soc.label || soc.platform}`}
                      >
                        <Trash2 size={13} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {profile.socialLinks.map((soc) => {
                  const href = safeExternalUrl(soc.url);
                  if (!href) return null;
                  return (
                    <div key={soc.id} className="group relative inline-flex items-center">
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={soc.label || soc.platform}
                        aria-label={soc.label || soc.platform}
                        className="flex h-9 w-9 items-center justify-center rounded-[10px] border transition-colors hover:opacity-85"
                        style={{
                          backgroundColor: "var(--bg-card)",
                          borderColor: "var(--border-hairline)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <SocialIcon platform={soc.platform} />
                      </a>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => setSocialModal({ open: true, item: soc })}
                          aria-label={`Edit ${soc.label || soc.platform}`}
                          className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full border opacity-0 transition-opacity group-hover:opacity-100"
                          style={{
                            backgroundColor: "var(--bg-card)",
                            borderColor: "var(--border-strong)",
                            color: "var(--text-primary)",
                          }}
                        >
                          <Pencil size={9} strokeWidth={2} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Highlights / Portfolio Summary Cards */}
          <div
            className="border-t pt-5"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <h2 className="mb-3 text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>
              Highlights
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: "Projects", count: profile.projects.length, icon: <FolderKanban size={15} strokeWidth={1.5} /> },
                { label: "Experience", count: profile.workExperience.length, icon: <Briefcase size={15} strokeWidth={1.5} /> },
                { label: "Education", count: profile.education.length, icon: <GraduationCap size={15} strokeWidth={1.5} /> },
                { label: "Certificates", count: profile.certifications.length, icon: <Award size={15} strokeWidth={1.5} /> },
              ].map((stat) => (
                <div key={stat.label} className="proof-card flex flex-col gap-1 p-3.5">
                  <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {stat.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <span style={{ color: "var(--accent)" }}>{stat.icon}</span>
                    <span
                      className="font-display text-[22px] leading-none font-normal tabular-nums"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {stat.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: Projects, Work Experience, Education, Qualifications & Certificates */}
        <div className="flex min-w-0 flex-1 flex-col gap-10">
          {/* 1. PROJECTS */}
          <section className="flex flex-col gap-4">
            <SectionHeader
              title="Projects"
              count={profile.projects.length}
              canEdit={isOwner}
              onAdd={() => setProjectModal({ open: true, item: null })}
            />
            {profile.projects.length === 0 ? (
              <div className="proof-card px-5 py-8 text-center text-[14px]" style={{ color: "var(--text-muted)" }}>
                {isOwner
                  ? "Showcase projects you have built or scoped by clicking + Add above."
                  : "No projects listed yet."}
              </div>
            ) : (
              <div className="flex flex-col divide-y" style={{ borderColor: "var(--border-hairline)" }}>
                {profile.projects.map((proj) => {
                  const codeHref = safeExternalUrl(proj.codeUrl);
                  const liveHref = safeExternalUrl(proj.hostedUrl);
                  return (
                    <article
                      key={proj.id}
                      className="flex items-start gap-4 py-5 first:pt-2"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      <EntryTile icon={<FolderKanban size={18} strokeWidth={1.6} />} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3
                              className="text-[16px] font-semibold leading-snug"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {proj.title}
                            </h3>
                            {(proj.role || proj.organization) && (
                              <p className="mt-0.5 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                                {[proj.role, proj.organization].filter(Boolean).join(", ")}
                              </p>
                            )}
                          </div>
                          {isOwner && (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setProjectModal({ open: true, item: proj })}
                                className="btn-ghost flex h-7 w-7 items-center justify-center"
                                aria-label={`Edit ${proj.title}`}
                              >
                                <Pencil size={13} strokeWidth={1.5} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeProject(proj.id)}
                                className="btn-ghost flex h-7 w-7 items-center justify-center"
                                style={{ color: "var(--text-muted)" }}
                                aria-label={`Delete ${proj.title}`}
                              >
                                <Trash2 size={13} strokeWidth={1.5} />
                              </button>
                            </div>
                          )}
                        </div>

                        {(codeHref || liveHref) && (
                          <div className="mt-2 flex flex-wrap items-center gap-4">
                            {codeHref && (
                              <a
                                href={codeHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[13px] font-medium hover:underline"
                                style={{ color: "var(--accent)" }}
                              >
                                <span>Code URL</span>
                                <Link2 size={13} strokeWidth={1.6} />
                              </a>
                            )}
                            {liveHref && (
                              <a
                                href={liveHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[13px] font-medium hover:underline"
                                style={{ color: "var(--accent)" }}
                              >
                                <span>Hosted URL</span>
                                <Link2 size={13} strokeWidth={1.6} />
                              </a>
                            )}
                          </div>
                        )}

                        <ExpandableDescription text={proj.description} />
                        {proj.techStack && (
                          <p className="mt-2 font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                            Stack: {proj.techStack}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2. WORK EXPERIENCE */}
          <section
            className="flex flex-col gap-4 border-t pt-8"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <SectionHeader
              title="Work Experience"
              count={profile.workExperience.length}
              canEdit={isOwner}
              onAdd={() => setExpModal({ open: true, item: null })}
            />
            {profile.workExperience.length === 0 ? (
              <div className="proof-card px-5 py-8 text-center text-[14px]" style={{ color: "var(--text-muted)" }}>
                {isOwner
                  ? "Add your roles, freelance work, and internships."
                  : "No work experience listed yet."}
              </div>
            ) : (
              <div className="flex flex-col divide-y" style={{ borderColor: "var(--border-hairline)" }}>
                {profile.workExperience.map((exp) => {
                  const dateRange = [exp.startDate, exp.current ? "Present" : exp.endDate]
                    .filter(Boolean)
                    .join(" – ");
                  return (
                    <article
                      key={exp.id}
                      className="flex items-start gap-4 py-5 first:pt-2"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      <EntryTile icon={<Briefcase size={18} strokeWidth={1.6} />} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3
                              className="text-[16px] font-semibold leading-snug"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {exp.title}
                            </h3>
                            <p className="mt-0.5 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                              {[exp.company, exp.location].filter(Boolean).join(" · ")}
                            </p>
                            {dateRange && (
                              <p className="mt-0.5 font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                                {dateRange}
                              </p>
                            )}
                          </div>
                          {isOwner && (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setExpModal({ open: true, item: exp })}
                                className="btn-ghost flex h-7 w-7 items-center justify-center"
                                aria-label={`Edit ${exp.title}`}
                              >
                                <Pencil size={13} strokeWidth={1.5} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeExperience(exp.id)}
                                className="btn-ghost flex h-7 w-7 items-center justify-center"
                                style={{ color: "var(--text-muted)" }}
                                aria-label={`Delete ${exp.title}`}
                              >
                                <Trash2 size={13} strokeWidth={1.5} />
                              </button>
                            </div>
                          )}
                        </div>
                        <ExpandableDescription text={exp.description} />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. EDUCATION */}
          <section
            className="flex flex-col gap-4 border-t pt-8"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <SectionHeader
              title="Education"
              count={profile.education.length}
              canEdit={isOwner}
              onAdd={() => setEduModal({ open: true, item: null })}
            />
            {profile.education.length === 0 ? (
              <div className="proof-card px-5 py-8 text-center text-[14px]" style={{ color: "var(--text-muted)" }}>
                {isOwner
                  ? "Add your degrees, programs, and academic background."
                  : "No education listed yet."}
              </div>
            ) : (
              <div className="flex flex-col divide-y" style={{ borderColor: "var(--border-hairline)" }}>
                {profile.education.map((edu) => {
                  const dateRange = [edu.startDate, edu.endDate].filter(Boolean).join(" – ");
                  return (
                    <article
                      key={edu.id}
                      className="flex items-start gap-4 py-5 first:pt-2"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      <EntryTile icon={<GraduationCap size={18} strokeWidth={1.6} />} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3
                              className="text-[16px] font-semibold leading-snug"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {edu.institution}
                            </h3>
                            <p className="mt-0.5 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                              {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(" · ")}
                            </p>
                            {(dateRange || edu.grade) && (
                              <p className="mt-0.5 font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                                {[dateRange, edu.grade].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </div>
                          {isOwner && (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEduModal({ open: true, item: edu })}
                                className="btn-ghost flex h-7 w-7 items-center justify-center"
                                aria-label={`Edit ${edu.institution}`}
                              >
                                <Pencil size={13} strokeWidth={1.5} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeEducation(edu.id)}
                                className="btn-ghost flex h-7 w-7 items-center justify-center"
                                style={{ color: "var(--text-muted)" }}
                                aria-label={`Delete ${edu.institution}`}
                              >
                                <Trash2 size={13} strokeWidth={1.5} />
                              </button>
                            </div>
                          )}
                        </div>
                        {edu.description && <ExpandableDescription text={edu.description} />}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* 4. QUALIFICATIONS & CERTIFICATES */}
          <section
            className="flex flex-col gap-4 border-t pt-8"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <SectionHeader
              title="Qualifications & Certificates"
              count={profile.certifications.length}
              canEdit={isOwner}
              onAdd={() => setCertModal({ open: true, item: null })}
            />
            {profile.certifications.length === 0 ? (
              <div className="proof-card px-5 py-8 text-center text-[14px]" style={{ color: "var(--text-muted)" }}>
                {isOwner
                  ? "Add licenses, certifications, awards, or qualifications."
                  : "No qualifications or certificates listed yet."}
              </div>
            ) : (
              <div className="flex flex-col divide-y" style={{ borderColor: "var(--border-hairline)" }}>
                {profile.certifications.map((cert) => {
                  const verifyHref = safeExternalUrl(cert.credentialUrl);
                  const dateLabel = [
                    cert.issueDate ? `Issued ${cert.issueDate}` : "",
                    cert.expiryDate ? `Expires ${cert.expiryDate}` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <article
                      key={cert.id}
                      className="flex items-start gap-4 py-5 first:pt-2"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      <EntryTile icon={<Award size={18} strokeWidth={1.6} />} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3
                              className="text-[16px] font-semibold leading-snug"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {cert.name}
                            </h3>
                            <p className="mt-0.5 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                              {cert.issuer}
                            </p>
                            {(dateLabel || cert.credentialId) && (
                              <p className="mt-0.5 font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                                {[dateLabel, cert.credentialId ? `ID: ${cert.credentialId}` : ""]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            )}
                          </div>
                          {isOwner && (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setCertModal({ open: true, item: cert })}
                                className="btn-ghost flex h-7 w-7 items-center justify-center"
                                aria-label={`Edit ${cert.name}`}
                              >
                                <Pencil size={13} strokeWidth={1.5} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeCert(cert.id)}
                                className="btn-ghost flex h-7 w-7 items-center justify-center"
                                style={{ color: "var(--text-muted)" }}
                                aria-label={`Delete ${cert.name}`}
                              >
                                <Trash2 size={13} strokeWidth={1.5} />
                              </button>
                            </div>
                          )}
                        </div>
                        {verifyHref && (
                          <div className="mt-2">
                            <a
                              href={verifyHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[13px] font-medium hover:underline"
                              style={{ color: "var(--accent)" }}
                            >
                              <span>Verify credential</span>
                              <Link2 size={13} strokeWidth={1.6} />
                            </a>
                          </div>
                        )}
                        {cert.description && <ExpandableDescription text={cert.description} />}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Followers / Following modal */}
      {connectionsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={connectionsModal === "followers" ? "Followers" : "Following"}
          onClick={() => setConnectionsModal(null)}
        >
          <div
            className="proof-panel flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden"
            style={{ backgroundColor: "var(--bg-card)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-5 py-3.5"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div className="flex items-center gap-1" role="tablist" aria-label="Connections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={connectionsModal === "followers"}
                  onClick={() => setConnectionsModal("followers")}
                  className="rounded-[8px] px-3 py-1.5 text-[14px] font-medium transition-colors"
                  style={{
                    backgroundColor:
                      connectionsModal === "followers" ? "var(--bg-raised)" : "transparent",
                    color:
                      connectionsModal === "followers"
                        ? "var(--text-primary)"
                        : "var(--text-secondary)",
                  }}
                >
                  Followers ({followersCount})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={connectionsModal === "following"}
                  onClick={() => setConnectionsModal("following")}
                  className="rounded-[8px] px-3 py-1.5 text-[14px] font-medium transition-colors"
                  style={{
                    backgroundColor:
                      connectionsModal === "following" ? "var(--bg-raised)" : "transparent",
                    color:
                      connectionsModal === "following"
                        ? "var(--text-primary)"
                        : "var(--text-secondary)",
                  }}
                >
                  Following ({followingCount})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setConnectionsModal(null)}
                aria-label="Close modal"
                className="btn-ghost flex h-8 w-8 items-center justify-center"
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
              {(connectionsModal === "followers" ? followersList : followingList).length === 0 ? (
                <p
                  className="py-10 text-center text-[14px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {connectionsModal === "followers"
                    ? "No followers yet."
                    : "Not following anyone yet."}
                </p>
              ) : (
                (connectionsModal === "followers" ? followersList : followingList).map((member) => (
                  <MemberRowCard
                    key={member.uid}
                    uid={member.uid}
                    username={member.username}
                    displayName={member.displayName}
                    photoURL={member.photoURL}
                    roleCraft={member.roleCraft}
                    bio={member.bio}
                    isSelf={Boolean(actorUid && actorUid === member.uid)}
                    isFollowing={Boolean(followingSet?.has(member.uid))}
                    followsYou={Boolean(followerSet?.has(member.uid))}
                    onToggleFollow={onToggleMemberFollow ?? (async () => {})}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {editBasicsOpen && (
        <ProfileBasicsModal
          profile={profile}
          onSave={saveBasics}
          onClose={() => setEditBasicsOpen(false)}
        />
      )}
      {socialModal.open && (
        <SocialLinkModal
          initial={socialModal.item}
          onSave={upsertSocial}
          onDelete={removeSocial}
          onClose={() => setSocialModal({ open: false, item: null })}
        />
      )}
      {projectModal.open && (
        <ProjectModal
          initial={projectModal.item}
          onSave={upsertProject}
          onClose={() => setProjectModal({ open: false, item: null })}
        />
      )}
      {expModal.open && (
        <ExperienceModal
          initial={expModal.item}
          onSave={upsertExperience}
          onClose={() => setExpModal({ open: false, item: null })}
        />
      )}
      {eduModal.open && (
        <EducationModal
          initial={eduModal.item}
          onSave={upsertEducation}
          onClose={() => setEduModal({ open: false, item: null })}
        />
      )}
      {certModal.open && (
        <CertificationModal
          initial={certModal.item}
          onSave={upsertCert}
          onClose={() => setCertModal({ open: false, item: null })}
        />
      )}
    </div>
  );
}
