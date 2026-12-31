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
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as firebaseUpdateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { loadUserProfile, saveUserProfile as persistUserProfile } from "@/lib/profileStore";
import type { UserProfile } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  saveUserProfile: (next: Omit<UserProfile, "uid" | "email" | "updated_at">) => Promise<UserProfile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      queueMicrotask(() => setLoading(false));
      return;
    }
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setProfile(
          loadUserProfile(
            nextUser.uid,
            nextUser.displayName ?? "",
            nextUser.email ?? ""
          )
        );
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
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
      const auth = getFirebaseAuth();
      if (auth?.currentUser && next.display_name.trim() !== (user.displayName ?? "")) {
        await firebaseUpdateProfile(auth.currentUser, {
          displayName: next.display_name.trim(),
        });
      }
      const saved = persistUserProfile({
        uid: user.uid,
        email: user.email ?? "",
        display_name: next.display_name.trim(),
        bio: next.bio,
        role_craft: next.role_craft,
        default_signature: next.default_signature,
        updated_at: new Date().toISOString(),
      });
      setProfile(saved);
      return saved;
    },
    [user]
  );

  const logout = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    await signOut(auth);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      configured: isFirebaseConfigured,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      updateDisplayName,
      saveUserProfile,
      logout,
    }),
    [
      user,
      profile,
      loading,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      updateDisplayName,
      saveUserProfile,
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
