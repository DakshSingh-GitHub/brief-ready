"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, UserRound } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { useAuth } from "@/lib/authContext";
import type { UserProfile } from "@/lib/types";

const ROLE_OPTIONS = [
  "Independent Freelancer",
  "Freelance Web Developer",
  "UI/UX Designer",
  "Small Agency Delivery Lead",
  "Startup Founder",
  "Product Consultant",
];

function ProfileForm({
  email,
  initialProfile,
  onSave,
}: {
  email: string;
  initialProfile: UserProfile | null;
  onSave: (next: Omit<UserProfile, "uid" | "email" | "updated_at">) => Promise<UserProfile>;
}) {
  const [displayName, setDisplayName] = useState(initialProfile?.display_name ?? "");
  const [bio, setBio] = useState(initialProfile?.bio ?? "");
  const [roleCraft, setRoleCraft] = useState(
    initialProfile?.role_craft || "Independent Freelancer"
  );
  const [signature, setSignature] = useState(initialProfile?.default_signature ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    setSaved(false);
    try {
      await onSave({
        display_name: displayName,
        bio: bio.slice(0, 280),
        role_craft: roleCraft,
        default_signature: signature,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="proof-panel flex flex-col gap-5 p-6 sm:p-8">
      {error && (
        <div
          role="alert"
          className="rounded-[10px] border px-4 py-3 text-[13px]"
          style={{
            backgroundColor: "var(--contradiction-bg)",
            borderColor: "var(--contradiction-border)",
            color: "var(--contradiction-fg)",
          }}
        >
          {error}
        </div>
      )}

      <div>
        <label
          htmlFor="acct-name"
          className="mb-1.5 block text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          Display name
        </label>
        <input
          id="acct-name"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Rohan Verma"
          className="h-10 w-full rounded-[10px] border px-3 text-[14px]"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
          }}
        />
      </div>

      <div>
        <label
          htmlFor="acct-email"
          className="mb-1.5 block text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          Email address
        </label>
        <input
          id="acct-email"
          type="email"
          disabled
          value={email}
          className="h-10 w-full rounded-[10px] border px-3 text-[14px] opacity-75"
          style={{
            backgroundColor: "var(--bg-raised)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-muted)",
          }}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="acct-bio"
            className="text-[13px] font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            Bio
          </label>
          <span className="font-mono text-[12px] tabular-nums" style={{ color: "var(--text-muted)" }}>
            {bio.length}/280
          </span>
        </div>
        <textarea
          id="acct-bio"
          rows={3}
          maxLength={280}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Short description of your practice or studio focus."
          className="w-full rounded-[10px] border p-3 text-[14px]"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
          }}
        />
      </div>

      <div>
        <label
          htmlFor="acct-role"
          className="mb-1.5 block text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          Primary role / craft
        </label>
        <CustomSelect
          id="acct-role"
          value={roleCraft}
          options={ROLE_OPTIONS.map((role) => ({ value: role, label: role }))}
          onChange={setRoleCraft}
          fullWidth
          size="md"
        />
      </div>

      <div>
        <label
          htmlFor="acct-sig"
          className="mb-1.5 block text-[13px] font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          Default copy sign-off / sender signature
        </label>
        <textarea
          id="acct-sig"
          rows={3}
          value={signature}
          onChange={(e) => setSignature(e.target.value)}
          placeholder={"Best regards,\nRohan Verma"}
          className="w-full rounded-[10px] border p-3 text-[14px]"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
          }}
        />
        <p className="mt-1.5 text-[12px]" style={{ color: "var(--text-muted)" }}>
          Automatically appended when you click Copy for Email or Copy for WhatsApp on /dashboard/analyze.
        </p>
      </div>

      <div className="flex items-center justify-between pt-2">
        <div>
          {saved && (
            <span
              className="inline-flex items-center gap-1.5 text-[13px] font-medium"
              style={{ color: "var(--confirmed-fg)" }}
            >
              <Check size={15} strokeWidth={1.5} />
              Saved
            </span>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="btn-primary h-10 px-5 text-[14px] font-medium"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}

export default function ManageAccountPage() {
  const { user, profile, loading, saveUserProfile } = useAuth();

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <div className="proof-card h-64" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div className="proof-panel w-full p-8 text-center">
          <div
            className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[12px]"
            style={{ backgroundColor: "var(--bg-raised)", color: "var(--accent)" }}
          >
            <UserRound size={20} strokeWidth={1.5} />
          </div>
          <h1
            className="font-display text-[28px] leading-tight font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            Sign in to manage your account
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Sign in with Firebase Auth to access your dashboard and customize your display name, role, and default client copy signature.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/login?next=%2Fmanage-account"
              className="btn-primary inline-flex h-10 items-center px-5 text-[14px] font-medium"
            >
              Go to Login
            </Link>
            <Link
              href="/"
              className="btn-secondary inline-flex h-10 items-center px-5 text-[14px] font-medium"
            >
              Back home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8">
        <h1
          className="font-display text-[36px] leading-tight font-normal"
          style={{ color: "var(--text-primary)" }}
        >
          Manage Account
        </h1>
        <p className="mt-2 text-[15px]" style={{ color: "var(--text-secondary)" }}>
          Update your profile details and sender signature used automatically in copied Email and WhatsApp replies.
        </p>
      </div>

      <ProfileForm
        key={`${user.uid}-${profile?.updated_at ?? "init"}`}
        email={user.email ?? ""}
        initialProfile={profile}
        onSave={saveUserProfile}
      />
    </main>
  );
}
