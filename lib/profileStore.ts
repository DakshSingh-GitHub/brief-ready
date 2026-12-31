import type { UserProfile } from "@/lib/types";

function profileKey(uid: string): string {
  return `briefready_profile_${uid}`;
}

export function loadUserProfile(
  uid: string,
  fallbackDisplayName: string,
  fallbackEmail: string
): UserProfile {
  const base: UserProfile = {
    uid,
    display_name: fallbackDisplayName || "",
    email: fallbackEmail || "",
    bio: "",
    role_craft: "Independent Freelancer",
    default_signature: "",
    updated_at: new Date().toISOString(),
  };

  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem(profileKey(uid));
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      ...base,
      ...parsed,
      uid,
      email: fallbackEmail || parsed.email || "",
      display_name: parsed.display_name ?? base.display_name,
    };
  } catch {
    return base;
  }
}

export function saveUserProfile(profile: UserProfile): UserProfile {
  const updated: UserProfile = {
    ...profile,
    updated_at: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(profileKey(updated.uid), JSON.stringify(updated));
  }
  return updated;
}
