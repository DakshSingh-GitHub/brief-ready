"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, EyeOff, Loader2, Trash2, UserRound } from "lucide-react";
import { useAuth } from "@/lib/authContext";

export default function ManageAccountPage() {
  const router = useRouter();
  const { user, profile, loading, isDemo, deactivateAccount, deleteAccount } = useAuth();

  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [deactivateError, setDeactivateError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const hasPasswordProvider = Boolean(
    user?.providerData.some((p) => p.providerId === "password")
  );
  const isGoogleProvider = Boolean(
    user?.providerData.some((p) => p.providerId === "google.com")
  );

  async function handleDeactivate() {
    if (isDemo) return;
    setDeactivateError(null);
    setDeactivating(true);
    try {
      await deactivateAccount();
      router.replace("/login?deactivated=1");
    } catch (err) {
      setDeactivateError(
        err instanceof Error ? err.message : "Could not deactivate account."
      );
      setDeactivating(false);
    }
  }

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    if (isDemo) return;
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteError('Type "DELETE" exactly to confirm permanent account deletion.');
      return;
    }
    if (hasPasswordProvider && !password) {
      setDeleteError("Enter your password to verify your identity.");
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      await deleteAccount(hasPasswordProvider ? password : undefined);
      router.replace("/login?deleted=1");
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        setDeleteError("Incorrect password. Please try again.");
      } else if (code === "auth/popup-closed-by-user") {
        setDeleteError("Google verification window was closed before confirming.");
      } else {
        setDeleteError(
          err instanceof Error ? err.message : "Could not delete account."
        );
      }
      setDeleting(false);
    }
  }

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
            Sign in to deactivate or permanently delete your BriefReady account.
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
          Signed in as{" "}
          <span className="font-mono text-[13.5px]" style={{ color: "var(--text-primary)" }}>
            {profile?.username ? `@${profile.username}` : user.email}
          </span>
          . Deactivate your account temporarily or permanently delete all of your records.
        </p>
        {profile?.username && (
          <a
            href={`/user/${encodeURIComponent(profile.username)}`}
            className="mt-2 inline-block text-[13px] font-medium hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Looking to edit your profile, bio, or projects? Go to /user/{profile.username} →
          </a>
        )}
        {isDemo && (
          <div className="mt-4">
            <span
              role="status"
              className="inline-flex items-center gap-2 rounded-[10px] border px-3.5 py-2 text-[13px] font-medium"
              style={{
                backgroundColor: "var(--unclear-bg)",
                borderColor: "var(--unclear-border)",
                color: "var(--unclear-fg)",
              }}
            >
              <AlertTriangle size={15} strokeWidth={1.6} />
              <span>Deactivate / Delete not available on demo accounts</span>
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-6">
        {/* Deactivate Account */}
        <section className="proof-panel flex flex-col gap-4 p-6 sm:p-7">
          <div className="flex items-start gap-3.5">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border"
              style={{
                backgroundColor: "var(--unclear-bg)",
                borderColor: "var(--unclear-border)",
                color: "var(--unclear-fg)",
              }}
            >
              <EyeOff size={18} strokeWidth={1.6} />
            </span>
            <div className="min-w-0">
              <h2
                className="font-display text-[24px] leading-snug font-normal"
                style={{ color: "var(--text-primary)" }}
              >
                Deactivate account
              </h2>
              <p className="mt-1 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Temporarily hide your account from everyone. Your profile, posts, replies, follows, and direct messages will no longer be visible anywhere in BriefReady, while your records stay saved. Log back in anytime to automatically reactivate your account.
              </p>
            </div>
          </div>

          {deactivateError && (
            <div
              role="alert"
              className="rounded-[10px] border px-4 py-3 text-[13px]"
              style={{
                backgroundColor: "var(--contradiction-bg)",
                borderColor: "var(--contradiction-border)",
                color: "var(--contradiction-fg)",
              }}
            >
              {deactivateError}
            </div>
          )}

          {!deactivateOpen ? (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={isDemo}
                title={isDemo ? "Deactivate / Delete not available on demo accounts" : undefined}
                onClick={() => {
                  if (isDemo) return;
                  setDeactivateOpen(true);
                  setDeleteOpen(false);
                  setDeactivateError(null);
                }}
                className="btn-secondary inline-flex h-10 items-center gap-2 px-5 text-[14px] font-medium disabled:cursor-not-allowed disabled:opacity-50"
              >
                <EyeOff size={15} strokeWidth={1.6} />
                <span>Deactivate account</span>
              </button>
            </div>
          ) : (
            <div
              className="rounded-[12px] border p-4"
              style={{
                backgroundColor: "var(--unclear-bg)",
                borderColor: "var(--unclear-border)",
              }}
            >
              <p className="text-[13.5px] font-medium" style={{ color: "var(--unclear-fg)" }}>
                You will be signed out immediately and hidden across the entire community. Signing back in will restore everything.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={deactivating}
                  onClick={() => setDeactivateOpen(false)}
                  className="btn-secondary h-9 px-4 text-[13px] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deactivating}
                  onClick={handleDeactivate}
                  className="btn-primary inline-flex h-9 items-center gap-2 px-4 text-[13px] font-medium"
                >
                  {deactivating && <Loader2 size={14} strokeWidth={1.6} className="animate-spin" />}
                  <span>{deactivating ? "Deactivating..." : "Confirm deactivate"}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Delete Account */}
        <section
          className="proof-panel flex flex-col gap-4 border p-6 sm:p-7"
          style={{ borderColor: "var(--contradiction-border)" }}
        >
          <div className="flex items-start gap-3.5">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border"
              style={{
                backgroundColor: "var(--contradiction-bg)",
                borderColor: "var(--contradiction-border)",
                color: "var(--contradiction-fg)",
              }}
            >
              <Trash2 size={18} strokeWidth={1.6} />
            </span>
            <div className="min-w-0">
              <h2
                className="font-display text-[24px] leading-snug font-normal"
                style={{ color: "var(--contradiction-fg)" }}
              >
                Delete account
              </h2>
              <p className="mt-1 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Permanently erase your account record, profile, portfolio entries, reserved username, posts, follow relationships, direct message threads, and login credentials. This action cannot be undone.
              </p>
            </div>
          </div>

          {!deleteOpen ? (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={isDemo}
                title={isDemo ? "Deactivate / Delete not available on demo accounts" : undefined}
                onClick={() => {
                  if (isDemo) return;
                  setDeleteOpen(true);
                  setDeactivateOpen(false);
                  setDeleteError(null);
                  setConfirmText("");
                  setPassword("");
                }}
                className="inline-flex h-10 items-center gap-2 rounded-[10px] border px-5 text-[14px] font-medium transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:opacity-50"
                style={{
                  backgroundColor: "var(--contradiction-bg)",
                  borderColor: "var(--contradiction-border)",
                  color: "var(--contradiction-fg)",
                }}
              >
                <Trash2 size={15} strokeWidth={1.6} />
                <span>Delete account</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleDelete}
              className="flex flex-col gap-4 rounded-[12px] border p-4"
              style={{
                backgroundColor: "var(--contradiction-bg)",
                borderColor: "var(--contradiction-border)",
              }}
            >
              <div
                className="flex items-start gap-2 text-[13.5px] font-medium"
                style={{ color: "var(--contradiction-fg)" }}
              >
                <AlertTriangle size={16} strokeWidth={1.6} className="mt-0.5 shrink-0" />
                <span>
                  This permanently deletes all records for{" "}
                  <span className="font-mono">{user.email}</span>. There is no recovery.
                </span>
              </div>

              <div>
                <label
                  htmlFor="delete-confirm"
                  className="mb-1.5 block text-[13px] font-medium"
                  style={{ color: "var(--text-primary)" }}
                >
                  Type <span className="font-mono font-semibold">DELETE</span> to confirm
                </label>
                <input
                  id="delete-confirm"
                  type="text"
                  autoComplete="off"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="h-10 w-full rounded-[10px] border px-3 font-mono text-[14px]"
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              {hasPasswordProvider && (
                <div>
                  <label
                    htmlFor="delete-password"
                    className="mb-1.5 block text-[13px] font-medium"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Current password
                  </label>
                  <input
                    id="delete-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-10 w-full rounded-[10px] border px-3 text-[14px]"
                    style={{
                      backgroundColor: "var(--bg-card)",
                      borderColor: "var(--border-hairline)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              )}

              {!hasPasswordProvider && isGoogleProvider && (
                <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                  You will be prompted to verify with your Google account before deletion completes.
                </p>
              )}

              {deleteError && (
                <p role="alert" className="text-[13px] font-medium" style={{ color: "var(--contradiction-fg)" }}>
                  {deleteError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setDeleteOpen(false);
                    setConfirmText("");
                    setPassword("");
                    setDeleteError(null);
                  }}
                  className="btn-secondary h-9 px-4 text-[13px] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || confirmText.trim().toUpperCase() !== "DELETE"}
                  className="inline-flex h-9 items-center gap-2 rounded-[10px] border px-4 text-[13px] font-medium disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--contradiction-fg)",
                    borderColor: "var(--contradiction-fg)",
                    color: "var(--bg-card)",
                  }}
                >
                  {deleting && <Loader2 size={14} strokeWidth={1.6} className="animate-spin" />}
                  <span>{deleting ? "Deleting account..." : "Permanently delete"}</span>
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
