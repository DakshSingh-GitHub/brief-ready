"use client";

import React, { useEffect, useState } from "react";
import { Lock, X } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { createEntryId, safeExternalUrl } from "@/lib/communityUtils";
import type {
  CertificationItem,
  CommunityProfile,
  EducationItem,
  ProjectItem,
  SocialLinkItem,
  SocialPlatform,
  WorkExperienceItem,
} from "@/lib/types";

const SOCIAL_OPTIONS: Array<{ value: SocialPlatform; label: string }> = [
  { value: "linkedin", label: "LinkedIn" },
  { value: "github", label: "GitHub" },
  { value: "website", label: "Portfolio / Website" },
  { value: "x", label: "X / Twitter" },
  { value: "dribbble", label: "Dribbble" },
  { value: "other", label: "Other link" },
];

const ROLE_OPTIONS = [
  "Independent Freelancer",
  "Freelance Web Developer",
  "UI/UX Designer",
  "Small Agency Delivery Lead",
  "Startup Founder",
  "Product Consultant",
];
const CUSTOM_ROLE_VALUE = "Custom";
const ROLE_SELECT_OPTIONS = [
  ...ROLE_OPTIONS.map((r) => ({ value: r, label: r })),
  { value: CUSTOM_ROLE_VALUE, label: "Custom" },
];

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <button
        type="button"
        className="absolute inset-0"
        aria-label="Close modal"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="proof-panel relative z-10 flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <h2
            className="font-display text-[22px] leading-none font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost flex h-8 w-8 items-center justify-center"
            aria-label="Close dialog"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

const inputClass =
  "h-10 w-full rounded-[10px] border px-3 text-[14px]";
const inputStyle: React.CSSProperties = {
  backgroundColor: "var(--bg-canvas)",
  borderColor: "var(--border-hairline)",
  color: "var(--text-primary)",
};
const labelClass = "mb-1.5 block text-[13px] font-medium";
const labelStyle: React.CSSProperties = { color: "var(--text-secondary)" };

export function ProfileBasicsModal({
  profile,
  onSave,
  onClose,
}: {
  profile: CommunityProfile;
  onSave: (patch: {
    displayName: string;
    roleCraft: string;
    organization: string;
    location: string;
    bio: string;
  }) => Promise<void>;
  onClose: () => void;
}) {
  const initialRoleRaw = profile.roleCraft?.trim() || "Independent Freelancer";
  const initialIsPreset = ROLE_OPTIONS.includes(initialRoleRaw);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [roleChoice, setRoleChoice] = useState<string>(
    initialIsPreset ? initialRoleRaw : CUSTOM_ROLE_VALUE
  );
  const [customRole, setCustomRole] = useState<string>(
    initialIsPreset ? "" : initialRoleRaw
  );
  const [organization, setOrganization] = useState(profile.organization ?? "");
  const [location, setLocation] = useState(profile.location ?? "");
  const [bio, setBio] = useState(profile.bio);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const resolvedRole =
      roleChoice === CUSTOM_ROLE_VALUE ? customRole.trim() : roleChoice;
    if (roleChoice === CUSTOM_ROLE_VALUE && !resolvedRole) {
      setError("Please specify your custom role.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSave({
        displayName: displayName.trim() || profile.username,
        roleCraft: resolvedRole.slice(0, 80),
        organization: organization.trim(),
        location: location.trim(),
        bio: bio.slice(0, 280),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell title="Edit profile" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <p className="text-[13px]" style={{ color: "var(--contradiction-fg)" }}>
            {error}
          </p>
        )}
        <div>
          <label className={labelClass} style={labelStyle}>
            <span className="inline-flex items-center gap-1.5">
              <Lock size={12} strokeWidth={1.5} />
              Username (permanent)
            </span>
          </label>
          <input
            type="text"
            disabled
            value={`@${profile.username}`}
            className="h-10 w-full rounded-[10px] border px-3 font-mono text-[14px] opacity-80"
            style={{
              backgroundColor: "var(--bg-raised)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-muted)",
            }}
          />
        </div>
        <div>
          <label htmlFor="pf-name" className={labelClass} style={labelStyle}>
            Display name
          </label>
          <input
            id="pf-name"
            type="text"
            maxLength={80}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor="pf-role" className={labelClass} style={labelStyle}>
            Primary role / craft
          </label>
          <CustomSelect
            id="pf-role"
            value={roleChoice}
            options={ROLE_SELECT_OPTIONS}
            onChange={(next) => {
              setRoleChoice(next);
              setError(null);
            }}
            fullWidth
            size="md"
          />
          {roleChoice === CUSTOM_ROLE_VALUE && (
            <div className="mt-3">
              <label htmlFor="pf-role-custom" className={labelClass} style={labelStyle}>
                Please specify
              </label>
              <input
                id="pf-role-custom"
                type="text"
                required
                maxLength={80}
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="e.g. Full-Stack AI Engineer"
                className={inputClass}
                style={inputStyle}
                autoFocus
              />
            </div>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="pf-org" className={labelClass} style={labelStyle}>
              Company / University
            </label>
            <input
              id="pf-org"
              type="text"
              maxLength={120}
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Independent studio"
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="pf-loc" className={labelClass} style={labelStyle}>
              Location
            </label>
            <input
              id="pf-loc"
              type="text"
              maxLength={100}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Bengaluru, India"
              className={inputClass}
              style={inputStyle}
            />
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="pf-bio" className="text-[13px] font-medium" style={labelStyle}>
              Bio
            </label>
            <span className="font-mono text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
              {bio.length}/280
            </span>
          </div>
          <textarea
            id="pf-bio"
            rows={3}
            maxLength={280}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="A short introduction about your work and focus."
            className="w-full rounded-[10px] border p-3 text-[14px]"
            style={inputStyle}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary h-9 px-4 text-[13px]">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn-primary h-9 px-5 text-[13px] font-medium">
            {busy ? "Saving..." : "Save profile"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function SocialLinkModal({
  initial,
  onSave,
  onDelete,
  onClose,
}: {
  initial?: SocialLinkItem | null;
  onSave: (item: SocialLinkItem) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onClose: () => void;
}) {
  const [platform, setPlatform] = useState<SocialPlatform>(initial?.platform ?? "linkedin");
  const [label, setLabel] = useState(initial?.label ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const safeUrl = safeExternalUrl(url);
    if (!safeUrl) {
      setError("Please enter a valid http(s) URL.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSave({
        id: initial?.id ?? createEntryId("social"),
        platform,
        label: label.trim() || undefined,
        url: safeUrl,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : initial
          ? "Could not update social link."
          : "Could not add social link."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!initial || !onDelete) return;
    setError(null);
    setBusy(true);
    try {
      await onDelete(initial.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete social link.");
      setBusy(false);
    }
  }

  return (
    <ModalShell title={initial ? "Edit social link" : "Add social link"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <p className="text-[13px]" style={{ color: "var(--contradiction-fg)" }}>
            {error}
          </p>
        )}
        <div>
          <label htmlFor="soc-platform" className={labelClass} style={labelStyle}>
            Platform
          </label>
          <CustomSelect
            id="soc-platform"
            value={platform}
            options={SOCIAL_OPTIONS}
            onChange={setPlatform}
            fullWidth
            size="md"
          />
        </div>
        <div>
          <label htmlFor="soc-url" className={labelClass} style={labelStyle}>
            URL
          </label>
          <input
            id="soc-url"
            type="text"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/yourhandle"
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor="soc-label" className={labelClass} style={labelStyle}>
            Custom label (optional)
          </label>
          <input
            id="soc-label"
            type="text"
            maxLength={40}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="My Portfolio"
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div className="flex items-center justify-between gap-2 pt-2">
          <div>
            {initial && onDelete && (
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="btn-ghost h-9 px-3 text-[13px] font-medium"
                style={{ color: "var(--contradiction-fg)" }}
              >
                Delete
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn-secondary h-9 px-4 text-[13px]">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-primary h-9 px-5 text-[13px] font-medium">
              {busy ? "Saving..." : initial ? "Save changes" : "Add link"}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

export function ProjectModal({
  initial,
  onSave,
  onClose,
}: {
  initial?: ProjectItem | null;
  onSave: (item: ProjectItem) => Promise<void>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [role, setRole] = useState(initial?.role ?? "");
  const [organization, setOrganization] = useState(initial?.organization ?? "");
  const [codeUrl, setCodeUrl] = useState(initial?.codeUrl ?? "");
  const [hostedUrl, setHostedUrl] = useState(initial?.hostedUrl ?? "");
  const [techStack, setTechStack] = useState(initial?.techStack ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Project title is required.");
      return;
    }
    const cleanCode = codeUrl.trim() ? safeExternalUrl(codeUrl) : undefined;
    const cleanHosted = hostedUrl.trim() ? safeExternalUrl(hostedUrl) : undefined;
    if (codeUrl.trim() && !cleanCode) {
      setError("Code URL must be a valid http(s) link.");
      return;
    }
    if (hostedUrl.trim() && !cleanHosted) {
      setError("Hosted URL must be a valid http(s) link.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSave({
        id: initial?.id ?? createEntryId("proj"),
        title: title.trim(),
        role: role.trim() || undefined,
        organization: organization.trim() || undefined,
        codeUrl: cleanCode ?? undefined,
        hostedUrl: cleanHosted ?? undefined,
        techStack: techStack.trim() || undefined,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save project.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell title={initial ? "Edit project" : "Add project"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <p className="text-[13px]" style={{ color: "var(--contradiction-fg)" }}>
            {error}
          </p>
        )}
        <div>
          <label htmlFor="prj-title" className={labelClass} style={labelStyle}>
            Project title *
          </label>
          <input
            id="prj-title"
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Client Brief Reviewer"
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="prj-role" className={labelClass} style={labelStyle}>
              Your role
            </label>
            <input
              id="prj-role"
              type="text"
              maxLength={80}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Lead Developer"
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="prj-org" className={labelClass} style={labelStyle}>
              Team / Context
            </label>
            <input
              id="prj-org"
              type="text"
              maxLength={100}
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Freelance / Hackathon"
              className={inputClass}
              style={inputStyle}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="prj-code" className={labelClass} style={labelStyle}>
              Code URL
            </label>
            <input
              id="prj-code"
              type="text"
              value={codeUrl}
              onChange={(e) => setCodeUrl(e.target.value)}
              placeholder="https://github.com/..."
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="prj-live" className={labelClass} style={labelStyle}>
              Hosted / Live URL
            </label>
            <input
              id="prj-live"
              type="text"
              value={hostedUrl}
              onChange={(e) => setHostedUrl(e.target.value)}
              placeholder="https://..."
              className={inputClass}
              style={inputStyle}
            />
          </div>
        </div>
        <div>
          <label htmlFor="prj-stack" className={labelClass} style={labelStyle}>
            Tech stack / tools
          </label>
          <input
            id="prj-stack"
            type="text"
            maxLength={180}
            value={techStack}
            onChange={(e) => setTechStack(e.target.value)}
            placeholder="Next.js, TypeScript, Firebase, FastAPI"
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor="prj-desc" className={labelClass} style={labelStyle}>
            Description
          </label>
          <textarea
            id="prj-desc"
            rows={4}
            maxLength={1200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What you built, key decisions, and outcomes."
            className="w-full rounded-[10px] border p-3 text-[14px]"
            style={inputStyle}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary h-9 px-4 text-[13px]">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn-primary h-9 px-5 text-[13px] font-medium">
            {busy ? "Saving..." : initial ? "Save changes" : "Add project"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ExperienceModal({
  initial,
  onSave,
  onClose,
}: {
  initial?: WorkExperienceItem | null;
  onSave: (item: WorkExperienceItem) => Promise<void>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [company, setCompany] = useState(initial?.company ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [startDate, setStartDate] = useState(initial?.startDate ?? "");
  const [endDate, setEndDate] = useState(initial?.endDate ?? "");
  const [current, setCurrent] = useState(Boolean(initial?.current));
  const [description, setDescription] = useState(initial?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !company.trim()) {
      setError("Role title and company are required.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSave({
        id: initial?.id ?? createEntryId("exp"),
        title: title.trim(),
        company: company.trim(),
        location: location.trim() || undefined,
        startDate: startDate.trim(),
        endDate: current ? undefined : endDate.trim() || undefined,
        current,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save experience.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell title={initial ? "Edit work experience" : "Add work experience"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <p className="text-[13px]" style={{ color: "var(--contradiction-fg)" }}>
            {error}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-title" className={labelClass} style={labelStyle}>
              Role title *
            </label>
            <input
              id="exp-title"
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Product Engineer"
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="exp-company" className={labelClass} style={labelStyle}>
              Company / Client *
            </label>
            <input
              id="exp-company"
              type="text"
              required
              maxLength={100}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Studio Name"
              className={inputClass}
              style={inputStyle}
            />
          </div>
        </div>
        <div>
          <label htmlFor="exp-loc" className={labelClass} style={labelStyle}>
            Location
          </label>
          <input
            id="exp-loc"
            type="text"
            maxLength={100}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Remote / City"
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-start" className={labelClass} style={labelStyle}>
              Start date
            </label>
            <input
              id="exp-start"
              type="text"
              maxLength={40}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="Jan 2025"
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="exp-end" className={labelClass} style={labelStyle}>
              End date
            </label>
            <input
              id="exp-end"
              type="text"
              disabled={current}
              maxLength={40}
              value={current ? "Present" : endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="Dec 2026"
              className={`${inputClass} disabled:opacity-60`}
              style={inputStyle}
            />
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-[13px]" style={labelStyle}>
          <input
            type="checkbox"
            checked={current}
            onChange={(e) => setCurrent(e.target.checked)}
          />
          <span>I currently work here</span>
        </label>
        <div>
          <label htmlFor="exp-desc" className={labelClass} style={labelStyle}>
            Description
          </label>
          <textarea
            id="exp-desc"
            rows={4}
            maxLength={1200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Responsibilities, deliverables, and impact."
            className="w-full rounded-[10px] border p-3 text-[14px]"
            style={inputStyle}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary h-9 px-4 text-[13px]">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn-primary h-9 px-5 text-[13px] font-medium">
            {busy ? "Saving..." : initial ? "Save changes" : "Add experience"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function EducationModal({
  initial,
  onSave,
  onClose,
}: {
  initial?: EducationItem | null;
  onSave: (item: EducationItem) => Promise<void>;
  onClose: () => void;
}) {
  const [institution, setInstitution] = useState(initial?.institution ?? "");
  const [degree, setDegree] = useState(initial?.degree ?? "");
  const [fieldOfStudy, setFieldOfStudy] = useState(initial?.fieldOfStudy ?? "");
  const [startDate, setStartDate] = useState(initial?.startDate ?? "");
  const [endDate, setEndDate] = useState(initial?.endDate ?? "");
  const [grade, setGrade] = useState(initial?.grade ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!institution.trim() || !degree.trim()) {
      setError("Institution and degree are required.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSave({
        id: initial?.id ?? createEntryId("edu"),
        institution: institution.trim(),
        degree: degree.trim(),
        fieldOfStudy: fieldOfStudy.trim() || undefined,
        startDate: startDate.trim(),
        endDate: endDate.trim() || undefined,
        grade: grade.trim() || undefined,
        description: description.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save education.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell title={initial ? "Edit education" : "Add education"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <p className="text-[13px]" style={{ color: "var(--contradiction-fg)" }}>
            {error}
          </p>
        )}
        <div>
          <label htmlFor="edu-inst" className={labelClass} style={labelStyle}>
            Institution *
          </label>
          <input
            id="edu-inst"
            type="text"
            required
            maxLength={140}
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            placeholder="University or College"
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="edu-deg" className={labelClass} style={labelStyle}>
              Degree / Qualification *
            </label>
            <input
              id="edu-deg"
              type="text"
              required
              maxLength={100}
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="B.Tech / M.Des / Diploma"
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="edu-field" className={labelClass} style={labelStyle}>
              Field of study
            </label>
            <input
              id="edu-field"
              type="text"
              maxLength={100}
              value={fieldOfStudy}
              onChange={(e) => setFieldOfStudy(e.target.value)}
              placeholder="Computer Science"
              className={inputClass}
              style={inputStyle}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="edu-start" className={labelClass} style={labelStyle}>
              Start
            </label>
            <input
              id="edu-start"
              type="text"
              maxLength={30}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="2022"
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="edu-end" className={labelClass} style={labelStyle}>
              End / Expected
            </label>
            <input
              id="edu-end"
              type="text"
              maxLength={30}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="2026"
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="edu-grade" className={labelClass} style={labelStyle}>
              Grade / Honors
            </label>
            <input
              id="edu-grade"
              type="text"
              maxLength={40}
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="8.9 CGPA"
              className={inputClass}
              style={inputStyle}
            />
          </div>
        </div>
        <div>
          <label htmlFor="edu-desc" className={labelClass} style={labelStyle}>
            Notes / coursework (optional)
          </label>
          <textarea
            id="edu-desc"
            rows={3}
            maxLength={800}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Societies, capstone projects, or notable achievements."
            className="w-full rounded-[10px] border p-3 text-[14px]"
            style={inputStyle}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary h-9 px-4 text-[13px]">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn-primary h-9 px-5 text-[13px] font-medium">
            {busy ? "Saving..." : initial ? "Save changes" : "Add education"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function CertificationModal({
  initial,
  onSave,
  onClose,
}: {
  initial?: CertificationItem | null;
  onSave: (item: CertificationItem) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [issuer, setIssuer] = useState(initial?.issuer ?? "");
  const [issueDate, setIssueDate] = useState(initial?.issueDate ?? "");
  const [expiryDate, setExpiryDate] = useState(initial?.expiryDate ?? "");
  const [credentialId, setCredentialId] = useState(initial?.credentialId ?? "");
  const [credentialUrl, setCredentialUrl] = useState(initial?.credentialUrl ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !issuer.trim()) {
      setError("Certificate or qualification name and issuer are required.");
      return;
    }
    const cleanUrl = credentialUrl.trim() ? safeExternalUrl(credentialUrl) : undefined;
    if (credentialUrl.trim() && !cleanUrl) {
      setError("Credential URL must be a valid http(s) link.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSave({
        id: initial?.id ?? createEntryId("cert"),
        name: name.trim(),
        issuer: issuer.trim(),
        issueDate: issueDate.trim() || undefined,
        expiryDate: expiryDate.trim() || undefined,
        credentialId: credentialId.trim() || undefined,
        credentialUrl: cleanUrl ?? undefined,
        description: description.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save qualification.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell
      title={initial ? "Edit qualification / certificate" : "Add qualification / certificate"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <p className="text-[13px]" style={{ color: "var(--contradiction-fg)" }}>
            {error}
          </p>
        )}
        <div>
          <label htmlFor="cert-name" className={labelClass} style={labelStyle}>
            Certificate / qualification name *
          </label>
          <input
            id="cert-name"
            type="text"
            required
            maxLength={140}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Google Cloud Professional Architect"
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor="cert-issuer" className={labelClass} style={labelStyle}>
            Issuing organization *
          </label>
          <input
            id="cert-issuer"
            type="text"
            required
            maxLength={120}
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            placeholder="Google Cloud / Coursera / AWS"
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="cert-issue" className={labelClass} style={labelStyle}>
              Issued
            </label>
            <input
              id="cert-issue"
              type="text"
              maxLength={40}
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              placeholder="Mar 2026"
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="cert-exp" className={labelClass} style={labelStyle}>
              Expires (optional)
            </label>
            <input
              id="cert-exp"
              type="text"
              maxLength={40}
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              placeholder="Mar 2029"
              className={inputClass}
              style={inputStyle}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="cert-id" className={labelClass} style={labelStyle}>
              Credential ID (optional)
            </label>
            <input
              id="cert-id"
              type="text"
              maxLength={80}
              value={credentialId}
              onChange={(e) => setCredentialId(e.target.value)}
              placeholder="ABC-12345"
              className={inputClass}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="cert-url" className={labelClass} style={labelStyle}>
              Verification URL
            </label>
            <input
              id="cert-url"
              type="text"
              value={credentialUrl}
              onChange={(e) => setCredentialUrl(e.target.value)}
              placeholder="https://verify.example/..."
              className={inputClass}
              style={inputStyle}
            />
          </div>
        </div>
        <div>
          <label htmlFor="cert-desc" className={labelClass} style={labelStyle}>
            Notes (optional)
          </label>
          <textarea
            id="cert-desc"
            rows={3}
            maxLength={600}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Key skills or topics covered."
            className="w-full rounded-[10px] border p-3 text-[14px]"
            style={inputStyle}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary h-9 px-4 text-[13px]">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn-primary h-9 px-5 text-[13px] font-medium">
            {busy ? "Saving..." : initial ? "Save changes" : "Add certificate"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
