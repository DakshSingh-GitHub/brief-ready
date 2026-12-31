"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as firebaseUpdateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import {
  deactivateCommunityAccount,
  deleteCommunityAccountData,
  ensureCommunityProfile,
  updateCommunityProfile,
} from "@/lib/communityStore";
import { deriveBaseUsername } from "@/lib/communityUtils";
import {
  getDemoUser,
  getDemoUserProfile,
  isDemoMode,
  setDemoMode,
  updateDemoProfile,
} from "@/lib/demoStore";
import { loadUserProfile, saveUserProfile as persistUserProfile } from "@/lib/profileStore";
import type { UserProfile } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  isDemo: boolean;
  enterDemoMode: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  saveUserProfile: (next: Omit<UserProfile, "uid" | "email" | "updated_at">) => Promise<UserProfile>;
  deactivateAccount: () => Promise<void>;
  deleteAccount: (password?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isDemo, setIsDemo] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      queueMicrotask(() => {
        if (isDemoMode()) {
          setIsDemo(true);
          setUser(getDemoUser());
          setProfile(getDemoUserProfile());
        }
        setLoading(false);
      });
      return;
    }
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      if (nextUser) {
        setDemoMode(false);
        setIsDemo(false);
        setUser(nextUser);
        const local = loadUserProfile(
          nextUser.uid,
          nextUser.displayName ?? "",
          nextUser.email ?? "",
          nextUser.photoURL ?? ""
        );
        setProfile(local);
        setLoading(false);

        // Ensure a unique community username exists in Firestore (defaults to email local-part)
        // and sync the user's Google/Gmail profile photoURL.
        ensureCommunityProfile({
          uid: nextUser.uid,
          email: nextUser.email ?? "",
          displayName: local.display_name || nextUser.displayName || "",
          photoURL: nextUser.photoURL ?? "",
          bio: local.bio,
          roleCraft: local.role_craft,
        })
          .then((remote) => {
            if (cancelled) return;
            const merged = persistUserProfile({
              uid: nextUser.uid,
              email: nextUser.email ?? "",
              username: remote.username,
              display_name: remote.displayName || local.display_name,
              photoURL: remote.photoURL || nextUser.photoURL || local.photoURL,
              bio: remote.bio || local.bio,
              role_craft: remote.roleCraft || local.role_craft,
              default_signature: local.default_signature,
              updated_at: remote.updatedAt,
            });
            setProfile(merged);
          })
          .catch(() => {
            // Keep local profile fallback (e.g. offline or Firestore rules not yet deployed).
          });
      } else if (isDemoMode()) {
        setIsDemo(true);
        setUser(getDemoUser());
        setProfile(getDemoUserProfile());
        setLoading(false);
      } else {
        setIsDemo(false);
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const enterDemoMode = useCallback(() => {
    setDemoMode(true);
    setIsDemo(true);
    setUser(getDemoUser());
    setProfile(getDemoUserProfile());
    setLoading(false);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error("Firebase Authentication is not configured.");
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const auth = getFirebaseAuth();
      if (!auth) throw new Error("Firebase Authentication is not configured.");
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName?.trim()) {
        await firebaseUpdateProfile(cred.user, { displayName: displayName.trim() });
      }
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error("Firebase Authentication is not configured.");
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const updateDisplayName = useCallback(async (displayName: string) => {
    const auth = getFirebaseAuth();
    if (!auth || !auth.currentUser) throw new Error("Not signed in.");
    await firebaseUpdateProfile(auth.currentUser, { displayName: displayName.trim() });
  }, []);

  const saveUserProfile = useCallback(
    async (next: Omit<UserProfile, "uid" | "email" | "updated_at">) => {
      if (!user) throw new Error("Sign in to edit your account profile.");
      if (isDemo) {
        const trimmedName = next.display_name.trim();
        const remote = await updateDemoProfile({
          uid: user.uid,
          email: user.email ?? "",
          displayName: trimmedName,
          bio: next.bio,
          roleCraft: next.role_craft,
        });
        const saved = persistUserProfile({
          uid: user.uid,
          username: remote.username,
          email: user.email ?? "",
          photoURL: profile?.photoURL || user.photoURL || undefined,
          display_name: trimmedName,
          bio: next.bio,
          role_craft: next.role_craft,
          default_signature: next.default_signature,
          updated_at: remote.updatedAt,
        });
        setProfile(saved);
        setUser(getDemoUser());
        return saved;
      }
      const auth = getFirebaseAuth();
      const trimmedName = next.display_name.trim();
      // Usernames are permanent after initial provisioning.
      const lockedUsername = profile?.username || deriveBaseUsername(user.email, user.uid);

      let finalUsername = lockedUsername;
      let updatedAt = new Date().toISOString();
      try {
        const remote = await updateCommunityProfile({
          uid: user.uid,
          email: user.email ?? "",
          displayName: trimmedName,
          bio: next.bio,
          roleCraft: next.role_craft,
        });
        finalUsername = remote.username;
        updatedAt = remote.updatedAt;
      } catch {
        // Preserve local save if Firestore is temporarily unavailable.
      }

      if (auth?.currentUser && trimmedName !== (user.displayName ?? "")) {
        await firebaseUpdateProfile(auth.currentUser, {
          displayName: trimmedName,
        });
      }
      const saved = persistUserProfile({
        uid: user.uid,
        username: finalUsername,
        email: user.email ?? "",
        photoURL: profile?.photoURL || user.photoURL || undefined,
        display_name: trimmedName,
        bio: next.bio,
        role_craft: next.role_craft,
        default_signature: next.default_signature,
        updated_at: updatedAt,
      });
      setProfile(saved);
      return saved;
    },
    [user, isDemo, profile?.username, profile?.photoURL]
  );

  const deactivateAccount = useCallback(async () => {
    if (isDemo) {
      throw new Error("Deactivate / Delete not available on demo accounts");
    }
    const auth = getFirebaseAuth();
    if (!auth || !auth.currentUser) throw new Error("Not signed in.");
    await deactivateCommunityAccount(auth.currentUser.uid);
    await signOut(auth);
  }, [isDemo]);

  const deleteAccount = useCallback(
    async (password?: string) => {
      if (isDemo) {
        throw new Error("Deactivate / Delete not available on demo accounts");
      }
      const auth = getFirebaseAuth();
      const currentUser = auth?.currentUser;
      if (!auth || !currentUser) throw new Error("Not signed in.");

      const providerIds = currentUser.providerData.map((p) => p.providerId);
      if (providerIds.includes("password")) {
        if (!currentUser.email) {
          throw new Error("Could not determine account email for verification.");
        }
        if (!password) {
          throw new Error("Please enter your password to confirm account deletion.");
        }
        const credential = EmailAuthProvider.credential(currentUser.email, password);
        await reauthenticateWithCredential(currentUser, credential);
      } else if (providerIds.includes("google.com")) {
        const provider = new GoogleAuthProvider();
        await reauthenticateWithPopup(currentUser, provider);
      }

      const uid = currentUser.uid;
      const username = profile?.username;
      await deleteCommunityAccountData(uid, username);

      if (typeof window !== "undefined") {
        window.localStorage.removeItem(`briefready_profile_${uid}`);
      }

      await deleteUser(currentUser);
      setUser(null);
      setProfile(null);
    },
    [isDemo, profile?.username]
  );

  const logout = useCallback(async () => {
    if (isDemo || isDemoMode()) {
      setDemoMode(false);
      setIsDemo(false);
      setUser(null);
      setProfile(null);
      return;
    }
    const auth = getFirebaseAuth();
    if (!auth) return;
    await signOut(auth);
  }, [isDemo]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      configured: isFirebaseConfigured,
      isDemo,
      enterDemoMode,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      updateDisplayName,
      saveUserProfile,
      deactivateAccount,
      deleteAccount,
      logout,
    }),
    [
      user,
      profile,
      loading,
      isDemo,
      enterDemoMode,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      updateDisplayName,
      saveUserProfile,
      deactivateAccount,
      deleteAccount,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider.");
  return ctx;
}
