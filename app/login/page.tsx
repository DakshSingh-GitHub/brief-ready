"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { BriefReadyLogo } from "@/components/BriefReadyLogo";
import { useAuth } from "@/lib/authContext";

function getSafeNextPath(): string {
  if (typeof window === "undefined") return "/dashboard";
  const raw = new URLSearchParams(window.location.search).get("next") || "";
  if (
    raw.startsWith("/dashboard") ||
    raw.startsWith("/community") ||
    raw.startsWith("/user") ||
    raw.startsWith("/manage-account") ||
    raw.startsWith("/settings")
  ) {
    return raw;
  }
  return "/dashboard";
}

function mapFirebaseError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password") {
    return "Incorrect email or password. Please check and try again.";
  }
  if (code === "auth/user-not-found") {
    return "No account found with that email. Switch to Create account to register.";
  }
  if (code === "auth/email-already-in-use") {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (code === "auth/weak-password") {
    return "Please choose a password with at least 6 characters.";
  }
  if (code === "auth/unauthorized-domain") {
    return "This domain is not yet added to Firebase Auth Authorized Domains.";
  }
  if (code === "auth/popup-closed-by-user") {
    return "Sign-in window closed before completing authentication.";
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Authentication failed. Please try again.";
}

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, configured, signInWithEmail, signUpWithEmail, signInWithGoogle } =
    useAuth();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice] = useState<"deactivated" | "deleted" | null>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    if (params.get("deactivated") === "1") return "deactivated";
    if (params.get("deleted") === "1") return "deleted";
    return null;
  });

  useEffect(() => {
    if (!loading && user) {
      router.replace(getSafeNextPath());
    }
  }, [user, loading, router]);

  async function handleGoogle() {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.replace(getSafeNextPath());
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, displayName);
      }
      router.replace(getSafeNextPath());
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <div className="proof-panel w-full max-w-md p-6 sm:p-8">
        <div className="mb-6">
          <div className="mb-4 flex items-center gap-2.5">
            <BriefReadyLogo size={32} />
            <span className="font-display text-[22px] leading-none" style={{ color: "var(--text-primary)" }}>
              BriefReady
            </span>
          </div>
          <h1
            className="font-display text-[32px] leading-tight font-normal"
            style={{ color: "var(--text-primary)" }}
          >
            {mode === "signin" ? "Sign in to BriefReady" : "Create your account"}
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Sign in to access the BriefReady dashboard, brief analyzer, saved history, and your sender signature.
          </p>
        </div>

        {!configured && (
          <div
            className="mb-6 rounded-[12px] border p-4 text-[13px] leading-relaxed"
            style={{
              backgroundColor: "var(--unclear-bg)",
              borderColor: "var(--unclear-border)",
              color: "var(--unclear-fg)",
            }}
          >
            <p className="font-medium">Firebase Auth is not configured in this build</p>
            <p className="mt-1">
              Set <code className="font-mono text-[12px]">NEXT_PUBLIC_FIREBASE_API_KEY</code>,{" "}
              <code className="font-mono text-[12px]">AUTH_DOMAIN</code>,{" "}
              <code className="font-mono text-[12px]">PROJECT_ID</code>, and{" "}
              <code className="font-mono text-[12px]">APP_ID</code> to enable sign-in.
            </p>
          </div>
        )}

        {notice && (
          <div
            className="mb-4 rounded-[12px] border p-3.5 text-[13px] leading-relaxed"
            style={{
              backgroundColor:
                notice === "deactivated" ? "var(--unclear-bg)" : "var(--confirmed-bg)",
              borderColor:
                notice === "deactivated"
                  ? "var(--unclear-border)"
                  : "var(--confirmed-border)",
              color:
                notice === "deactivated" ? "var(--unclear-fg)" : "var(--confirmed-fg)",
            }}
          >
            {notice === "deactivated"
              ? "Your account has been deactivated and is hidden from everyone. Sign back in anytime to automatically reactivate it."
              : "Your account and records have been permanently deleted."}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-[12px] border p-3.5 text-[13px]"
            style={{
              backgroundColor: "var(--contradiction-bg)",
              borderColor: "var(--contradiction-border)",
              color: "var(--contradiction-fg)",
            }}
          >
            <AlertCircle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={!configured || submitting}
          className="btn-secondary flex h-11 w-full items-center justify-center gap-2.5 text-[14px] font-medium disabled:opacity-50"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.27-.96 2.35-2.04 3.07v2.55h3.3c1.93-1.78 3.05-4.4 3.05-7.5 0-.72-.06-1.41-.19-2.07z"
              opacity="0.9"
            />
            <path
              fill="currentColor"
              d="M12.17 21.5c2.75 0 5.06-.91 6.75-2.46l-3.3-2.55c-.91.61-2.08.97-3.45.97-2.66 0-4.91-1.79-5.71-4.21H3.06v2.64c1.68 3.34 5.14 5.61 9.11 5.61z"
              opacity="0.7"
            />
            <path
              fill="currentColor"
              d="M6.46 13.25a6.03 6.03 0 0 1 0-3.86V6.75H3.06a10.22 10.22 0 0 0 0 9.14l3.4-2.64z"
              opacity="0.55"
            />
            <path
              fill="currentColor"
              d="M12.17 5.18c1.5 0 2.84.51 3.9 1.52l2.92-2.92C17.22 2.13 14.92 1.14 12.17 1.14c-3.97 0-7.43 2.27-9.11 5.61l3.4 2.64c.8-2.42 3.05-4.21 5.71-4.21z"
              opacity="0.8"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1" style={{ backgroundColor: "var(--border-hairline)" }} />
          <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            or use email
          </span>
          <div className="h-px flex-1" style={{ backgroundColor: "var(--border-hairline)" }} />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === "signup" && (
            <div>
              <label
                htmlFor="login-name"
                className="mb-1.5 block text-[13px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Display name
              </label>
              <input
                id="login-name"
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
          )}

          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-[13px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@studio.example"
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
              htmlFor="login-password"
              className="mb-1.5 block text-[13px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="h-10 w-full rounded-[10px] border px-3 text-[14px]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={!configured || submitting}
            className="btn-primary mt-1 h-11 w-full text-[14px] font-medium"
          >
            {submitting
              ? "Please wait..."
              : mode === "signin"
              ? "Sign in"
              : "Create account"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-[13px]">
          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === "signin" ? "signup" : "signin"));
              setError(null);
            }}
            className="font-medium hover:underline"
            style={{ color: "var(--accent)" }}
          >
            {mode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in"}
          </button>

          <Link
            href="/"
            className="hover:underline"
            style={{ color: "var(--text-muted)" }}
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
