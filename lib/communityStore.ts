import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Firestore,
  type Unsubscribe,
} from "firebase/firestore";
import {
  createDemoPost,
  createDemoReply,
  deleteDemoPost,
  deleteDemoReply,
  demoFollowUser,
  demoUnfollowUser,
  ensureDemoConversation,
  fetchAllDemoProfilesOnce,
  getDemoPostById,
  getDemoProfileByUsername,
  isDemoMode,
  markDemoConversationRead,
  sendDemoDirectMessage,
  subscribeDemoConversations,
  subscribeDemoFollowers,
  subscribeDemoFollowing,
  subscribeDemoMessages,
  subscribeDemoPostReaction,
  subscribeDemoPostReplies,
  subscribeDemoPosts,
  subscribeDemoProfiles,
  subscribeDemoReplyLike,
  toggleDemoPostReaction,
  toggleDemoReplyLike,
  updateDemoPortfolio,
  updateDemoPost,
  updateDemoProfile,
} from "@/lib/demoStore";
import { getFirebaseDb } from "@/lib/firebase";
import {
  buildUsernameCandidates,
  deriveBaseUsername,
  EMPTY_REACTION_COUNTS,
  getConversationId,
  getFollowId,
  getSortedParticipants,
  safeExternalUrl,
  validateUsername,
} from "@/lib/communityUtils";
import type {
  CertificationItem,
  CommunityPost,
  CommunityProfile,
  CommunityReply,
  ConversationParticipantInfo,
  ConversationRecord,
  DirectMessageRecord,
  EducationItem,
  FollowRecord,
  PostCategory,
  ProjectItem,
  ReactionCounts,
  ReactionType,
  SocialLinkItem,
  SocialPlatform,
  WorkExperienceItem,
} from "@/lib/types";

function requireDb(): Firestore {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Cloud Firestore is not configured in this build.");
  }
  return db;
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function toNullableIso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return toIso(value);
}

function parseReactionCounts(raw: unknown): ReactionCounts {
  const obj = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  return {
    like: typeof obj.like === "number" && obj.like >= 0 ? Math.floor(obj.like) : 0,
    insightful:
      typeof obj.insightful === "number" && obj.insightful >= 0
        ? Math.floor(obj.insightful)
        : 0,
    helpful:
      typeof obj.helpful === "number" && obj.helpful >= 0 ? Math.floor(obj.helpful) : 0,
    agree: typeof obj.agree === "number" && obj.agree >= 0 ? Math.floor(obj.agree) : 0,
  };
}

function parseSocialLinks(raw: unknown): SocialLinkItem[] {
  if (!Array.isArray(raw)) return [];
  const validPlatforms: SocialPlatform[] = [
    "github",
    "linkedin",
    "website",
    "x",
    "dribbble",
    "other",
  ];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .slice(0, 10)
    .map((item, idx) => ({
      id: typeof item.id === "string" && item.id ? item.id : `social_${idx}`,
      platform: validPlatforms.includes(item.platform as SocialPlatform)
        ? (item.platform as SocialPlatform)
        : "website",
      label: typeof item.label === "string" && item.label.trim() ? item.label : undefined,
      url: typeof item.url === "string" ? item.url : "",
    }))
    .filter((item) => item.url.trim().length > 0);
}

function parseProjects(raw: unknown): ProjectItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .slice(0, 50)
    .map((item, idx) => ({
      id: typeof item.id === "string" && item.id ? item.id : `proj_${idx}`,
      title: typeof item.title === "string" ? item.title : "",
      role: typeof item.role === "string" && item.role.trim() ? item.role : undefined,
      organization:
        typeof item.organization === "string" && item.organization.trim()
          ? item.organization
          : undefined,
      codeUrl:
        typeof item.codeUrl === "string" && item.codeUrl.trim() ? item.codeUrl : undefined,
      hostedUrl:
        typeof item.hostedUrl === "string" && item.hostedUrl.trim()
          ? item.hostedUrl
          : undefined,
      description: typeof item.description === "string" ? item.description : "",
      techStack:
        typeof item.techStack === "string" && item.techStack.trim()
          ? item.techStack
          : undefined,
    }))
    .filter((item) => item.title.trim().length > 0);
}

function parseWorkExperience(raw: unknown): WorkExperienceItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .slice(0, 50)
    .map((item, idx) => ({
      id: typeof item.id === "string" && item.id ? item.id : `exp_${idx}`,
      title: typeof item.title === "string" ? item.title : "",
      company: typeof item.company === "string" ? item.company : "",
      location:
        typeof item.location === "string" && item.location.trim()
          ? item.location
          : undefined,
      startDate: typeof item.startDate === "string" ? item.startDate : "",
      endDate:
        typeof item.endDate === "string" && item.endDate.trim() ? item.endDate : undefined,
      current: Boolean(item.current),
      description: typeof item.description === "string" ? item.description : "",
    }))
    .filter((item) => item.title.trim().length > 0 || item.company.trim().length > 0);
}

function parseEducation(raw: unknown): EducationItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .slice(0, 30)
    .map((item, idx) => ({
      id: typeof item.id === "string" && item.id ? item.id : `edu_${idx}`,
      institution: typeof item.institution === "string" ? item.institution : "",
      degree: typeof item.degree === "string" ? item.degree : "",
      fieldOfStudy:
        typeof item.fieldOfStudy === "string" && item.fieldOfStudy.trim()
          ? item.fieldOfStudy
          : undefined,
      startDate: typeof item.startDate === "string" ? item.startDate : "",
      endDate:
        typeof item.endDate === "string" && item.endDate.trim() ? item.endDate : undefined,
      grade: typeof item.grade === "string" && item.grade.trim() ? item.grade : undefined,
      description:
        typeof item.description === "string" && item.description.trim()
          ? item.description
          : undefined,
    }))
    .filter((item) => item.institution.trim().length > 0 || item.degree.trim().length > 0);
}

function parseCertifications(raw: unknown): CertificationItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
    .slice(0, 50)
    .map((item, idx) => ({
      id: typeof item.id === "string" && item.id ? item.id : `cert_${idx}`,
      name: typeof item.name === "string" ? item.name : "",
      issuer: typeof item.issuer === "string" ? item.issuer : "",
      issueDate:
        typeof item.issueDate === "string" && item.issueDate.trim()
          ? item.issueDate
          : undefined,
      expiryDate:
        typeof item.expiryDate === "string" && item.expiryDate.trim()
          ? item.expiryDate
          : undefined,
      credentialId:
        typeof item.credentialId === "string" && item.credentialId.trim()
          ? item.credentialId
          : undefined,
      credentialUrl:
        typeof item.credentialUrl === "string" && item.credentialUrl.trim()
          ? item.credentialUrl
          : undefined,
      description:
        typeof item.description === "string" && item.description.trim()
          ? item.description
          : undefined,
    }))
    .filter((item) => item.name.trim().length > 0);
}

function mapProfile(id: string, data: DocumentData): CommunityProfile {
  const photoURL =
    typeof data.photoURL === "string" ? safeExternalUrl(data.photoURL) ?? undefined : undefined;
  return {
    uid: id,
    username: typeof data.username === "string" ? data.username : "member",
    displayName: typeof data.displayName === "string" ? data.displayName : "",
    photoURL,
    bio: typeof data.bio === "string" ? data.bio : "",
    roleCraft:
      typeof data.roleCraft === "string" ? data.roleCraft : "Independent Freelancer",
    organization:
      typeof data.organization === "string" && data.organization.trim()
        ? data.organization
        : undefined,
    location:
      typeof data.location === "string" && data.location.trim()
        ? data.location
        : undefined,
    socialLinks: parseSocialLinks(data.socialLinks),
    projects: parseProjects(data.projects),
    workExperience: parseWorkExperience(data.workExperience),
    education: parseEducation(data.education),
    certifications: parseCertifications(data.certifications),
    deactivated: Boolean(data.deactivated),
    deactivatedAt: toNullableIso(data.deactivatedAt) ?? undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapPost(id: string, data: DocumentData): CommunityPost {
  const counts = parseReactionCounts(data.reactionCounts);
  const sum = counts.like + counts.insightful + counts.helpful + counts.agree;
  return {
    id,
    authorUid: String(data.authorUid ?? ""),
    authorUsername: String(data.authorUsername ?? "member"),
    authorDisplayName: String(data.authorDisplayName ?? "Member"),
    authorRoleCraft:
      typeof data.authorRoleCraft === "string" ? data.authorRoleCraft : undefined,
    title: typeof data.title === "string" && data.title.trim() ? data.title : undefined,
    content: String(data.content ?? ""),
    category: (typeof data.category === "string"
      ? data.category
      : "general") as PostCategory,
    reactionCounts: counts,
    totalReactions: typeof data.totalReactions === "number" ? data.totalReactions : sum,
    repliesCount: typeof data.repliesCount === "number" ? Math.max(0, data.repliesCount) : 0,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapReply(id: string, data: DocumentData): CommunityReply {
  return {
    id,
    postId: String(data.postId ?? ""),
    parentReplyId: typeof data.parentReplyId === "string" ? data.parentReplyId : null,
    rootReplyId: typeof data.rootReplyId === "string" ? data.rootReplyId : null,
    replyToUsername:
      typeof data.replyToUsername === "string" ? data.replyToUsername : null,
    depth: typeof data.depth === "number" ? Math.max(0, data.depth) : 0,
    authorUid: String(data.authorUid ?? ""),
    authorUsername: String(data.authorUsername ?? "member"),
    authorDisplayName: String(data.authorDisplayName ?? "Member"),
    content: String(data.content ?? ""),
    isDeleted: Boolean(data.isDeleted),
    likesCount: typeof data.likesCount === "number" ? Math.max(0, data.likesCount) : 0,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapFollow(id: string, data: DocumentData): FollowRecord {
  return {
    id,
    followerUid: String(data.followerUid ?? ""),
    targetUid: String(data.targetUid ?? ""),
    followerUsername: String(data.followerUsername ?? ""),
    targetUsername: String(data.targetUsername ?? ""),
    createdAt: toIso(data.createdAt),
  };
}

function mapConversation(id: string, data: DocumentData): ConversationRecord {
  const rawParticipants = Array.isArray(data.participants) ? data.participants : ["", ""];
  const rawMap = (
    typeof data.participantMap === "object" && data.participantMap !== null
      ? data.participantMap
      : {}
  ) as Record<string, Partial<ConversationParticipantInfo>>;
  const participantMap: Record<string, ConversationParticipantInfo> = {};
  for (const [uid, info] of Object.entries(rawMap)) {
    participantMap[uid] = {
      username: typeof info?.username === "string" ? info.username : "member",
      displayName: typeof info?.displayName === "string" ? info.displayName : "Member",
    };
  }
  const rawReadAt = (
    typeof data.readAt === "object" && data.readAt !== null ? data.readAt : {}
  ) as Record<string, unknown>;
  const readAt: Record<string, string> = {};
  for (const [uid, ts] of Object.entries(rawReadAt)) {
    if (ts) readAt[uid] = toIso(ts);
  }
  return {
    id,
    participants: [String(rawParticipants[0] ?? ""), String(rawParticipants[1] ?? "")],
    participantMap,
    lastMessageText: typeof data.lastMessageText === "string" ? data.lastMessageText : "",
    lastMessageSenderUid:
      typeof data.lastMessageSenderUid === "string" ? data.lastMessageSenderUid : "",
    lastMessageAt: toNullableIso(data.lastMessageAt),
    readAt,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function mapMessage(id: string, data: DocumentData): DirectMessageRecord {
  return {
    id,
    senderUid: String(data.senderUid ?? ""),
    senderUsername: String(data.senderUsername ?? "member"),
    text: String(data.text ?? ""),
    createdAt: toIso(data.createdAt),
  };
}

export interface AuthActor {
  uid: string;
  username: string;
  displayName: string;
  photoURL?: string;
  roleCraft?: string;
}

/* ---------------- Profiles & Unique Usernames ---------------- */

export async function ensureCommunityProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  bio?: string;
  roleCraft?: string;
}): Promise<CommunityProfile> {
  const db = requireDb();
  const profileRef = doc(db, "profiles", params.uid);
  const safePhoto = safeExternalUrl(params.photoURL)?.slice(0, 500);

  const existingSnap = await getDoc(profileRef);
  if (existingSnap.exists()) {
    const existingData = existingSnap.data();
    const existingPhoto =
      typeof existingData.photoURL === "string" ? existingData.photoURL : "";
    const wasDeactivated = Boolean(existingData.deactivated);
    const patch: Record<string, unknown> = {};
    if (safePhoto && safePhoto !== existingPhoto) {
      patch.photoURL = safePhoto;
    }
    // Logging back in automatically reactivates a deactivated account.
    if (wasDeactivated) {
      patch.deactivated = false;
      patch.deactivatedAt = null;
    }
    if (Object.keys(patch).length > 0) {
      patch.updatedAt = serverTimestamp();
      try {
        await updateDoc(profileRef, patch);
        return mapProfile(existingSnap.id, {
          ...existingData,
          ...(patch.photoURL ? { photoURL: patch.photoURL } : {}),
          ...(wasDeactivated ? { deactivated: false, deactivatedAt: null } : {}),
        });
      } catch {
        // Ignore if rules are still updating; keep existing profile snapshot.
      }
    }
    return mapProfile(existingSnap.id, existingData);
  }

  const base = deriveBaseUsername(params.email, params.uid);
  const candidates = buildUsernameCandidates(base, params.uid);

  const claimedUsername = await runTransaction(db, async (tx) => {
    const freshProfile = await tx.get(profileRef);
    if (freshProfile.exists()) {
      return String(freshProfile.data().username ?? base);
    }

    let chosen: string | null = null;
    for (const candidate of candidates) {
      const unameRef = doc(db, "usernames", candidate);
      const unameSnap = await tx.get(unameRef);
      if (!unameSnap.exists() || unameSnap.data().uid === params.uid) {
        chosen = candidate;
        tx.set(unameRef, {
          uid: params.uid,
          username: candidate,
          createdAt: serverTimestamp(),
        });
        break;
      }
    }

    if (!chosen) {
      throw new Error("Could not reserve a unique username automatically. Please choose one in Manage Account.");
    }

    const fallbackName =
      params.displayName.trim() ||
      (params.email.includes("@") ? params.email.split("@")[0] : "") ||
      chosen;

    const newDoc: Record<string, unknown> = {
      uid: params.uid,
      username: chosen,
      displayName: fallbackName.slice(0, 80),
      bio: (params.bio ?? "").slice(0, 280),
      roleCraft: (params.roleCraft || "Independent Freelancer").slice(0, 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safePhoto) {
      newDoc.photoURL = safePhoto;
    }
    tx.set(profileRef, newDoc);
    return chosen;
  });

  const finalSnap = await getDoc(profileRef);
  if (finalSnap.exists()) {
    return mapProfile(finalSnap.id, finalSnap.data());
  }
  const now = new Date().toISOString();
  return {
    uid: params.uid,
    username: claimedUsername,
    displayName: params.displayName || claimedUsername,
    photoURL: safePhoto,
    bio: params.bio ?? "",
    roleCraft: params.roleCraft || "Independent Freelancer",
    socialLinks: [],
    projects: [],
    workExperience: [],
    education: [],
    certifications: [],
    createdAt: now,
    updatedAt: now,
  };
}

export async function isUsernameAvailable(
  rawUsername: string,
  currentUid?: string
): Promise<{ available: boolean; normalized: string; error?: string }> {
  const check = validateUsername(rawUsername);
  if (!check.valid) {
    return { available: false, normalized: check.normalized, error: check.error };
  }
  const db = requireDb();
  const snap = await getDoc(doc(db, "usernames", check.normalized));
  if (!snap.exists()) {
    return { available: true, normalized: check.normalized };
  }
  if (currentUid && snap.data().uid === currentUid) {
    return { available: true, normalized: check.normalized };
  }
  return {
    available: false,
    normalized: check.normalized,
    error: `@${check.normalized} is already taken.`,
  };
}

export async function updateCommunityProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  bio: string;
  roleCraft: string;
  organization?: string;
  location?: string;
}): Promise<CommunityProfile> {
  if (isDemoMode()) return updateDemoProfile(params);
  const db = requireDb();
  const profileRef = doc(db, "profiles", params.uid);

  await runTransaction(db, async (tx) => {
    const profileSnap = await tx.get(profileRef);
    if (profileSnap.exists()) {
      // Username is strictly immutable after creation.
      const patch: Record<string, unknown> = {
        displayName: params.displayName.trim().slice(0, 80),
        bio: params.bio.slice(0, 280),
        roleCraft: (params.roleCraft || "Independent Freelancer").slice(0, 80),
        updatedAt: serverTimestamp(),
      };
      if (params.organization !== undefined) {
        patch.organization = params.organization.trim().slice(0, 120);
      }
      if (params.location !== undefined) {
        patch.location = params.location.trim().slice(0, 100);
      }
      tx.update(profileRef, patch);
    } else {
      const initialUsername = deriveBaseUsername(params.email, params.uid);
      tx.set(doc(db, "usernames", initialUsername), {
        uid: params.uid,
        username: initialUsername,
        createdAt: serverTimestamp(),
      });
      tx.set(profileRef, {
        uid: params.uid,
        username: initialUsername,
        displayName: params.displayName.trim().slice(0, 80) || initialUsername,
        bio: params.bio.slice(0, 280),
        roleCraft: (params.roleCraft || "Independent Freelancer").slice(0, 80),
        organization: (params.organization ?? "").trim().slice(0, 120),
        location: (params.location ?? "").trim().slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  });

  const saved = await getDoc(profileRef);
  if (!saved.exists()) {
    throw new Error("Could not load updated profile.");
  }
  return mapProfile(saved.id, saved.data());
}

function stripUndefinedFields<T extends object>(items: T[]): Array<Record<string, unknown>> {
  return items.map((item) => {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(item)) {
      if (value !== undefined) {
        clean[key] = value;
      }
    }
    return clean;
  });
}

export async function updateCommunityPortfolio(
  uid: string,
  patch: Partial<{
    displayName: string;
    bio: string;
    roleCraft: string;
    organization: string;
    location: string;
    socialLinks: SocialLinkItem[];
    projects: ProjectItem[];
    workExperience: WorkExperienceItem[];
    education: EducationItem[];
    certifications: CertificationItem[];
  }>
): Promise<void> {
  if (isDemoMode()) return updateDemoPortfolio(uid, patch);
  const db = requireDb();
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.displayName !== undefined) {
    payload.displayName = patch.displayName.trim().slice(0, 80);
  }
  if (patch.bio !== undefined) {
    payload.bio = patch.bio.slice(0, 280);
  }
  if (patch.roleCraft !== undefined) {
    payload.roleCraft = (patch.roleCraft || "Independent Freelancer").slice(0, 80);
  }
  if (patch.organization !== undefined) {
    payload.organization = patch.organization.trim().slice(0, 120);
  }
  if (patch.location !== undefined) {
    payload.location = patch.location.trim().slice(0, 100);
  }
  if (patch.socialLinks !== undefined) {
    payload.socialLinks = stripUndefinedFields(patch.socialLinks.slice(0, 10));
  }
  if (patch.projects !== undefined) {
    payload.projects = stripUndefinedFields(patch.projects.slice(0, 50));
  }
  if (patch.workExperience !== undefined) {
    payload.workExperience = stripUndefinedFields(patch.workExperience.slice(0, 50));
  }
  if (patch.education !== undefined) {
    payload.education = stripUndefinedFields(patch.education.slice(0, 30));
  }
  if (patch.certifications !== undefined) {
    payload.certifications = stripUndefinedFields(patch.certifications.slice(0, 50));
  }
  await updateDoc(doc(db, "profiles", uid), payload);
}

export function subscribeCommunityProfiles(
  onData: (profiles: CommunityProfile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isDemoMode()) return subscribeDemoProfiles(onData);
  const db = getFirebaseDb();
  if (!db) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, "profiles"), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapProfile(d.id, d.data()));
      list.sort((a, b) => a.username.localeCompare(b.username));
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export async function getCommunityProfileByUsername(
  rawUsername: string
): Promise<CommunityProfile | null> {
  if (isDemoMode()) return getDemoProfileByUsername(rawUsername);
  const db = getFirebaseDb();
  if (!db) return null;
  const check = validateUsername(rawUsername);
  if (!check.valid) return null;
  const unameSnap = await getDoc(doc(db, "usernames", check.normalized));
  if (!unameSnap.exists()) return null;
  const uid = String(unameSnap.data().uid ?? "");
  if (!uid) return null;
  const profileSnap = await getDoc(doc(db, "profiles", uid));
  if (!profileSnap.exists()) return null;
  return mapProfile(profileSnap.id, profileSnap.data());
}

/* ---------------- Posts & Reactions ---------------- */

export function subscribePosts(
  onData: (posts: CommunityPost[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isDemoMode()) return subscribeDemoPosts(onData);
  const db = getFirebaseDb();
  if (!db) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapPost(d.id, d.data())));
    },
    (err) => onError?.(err)
  );
}

export async function createPost(params: {
  author: AuthActor;
  title?: string;
  content: string;
  category: PostCategory;
}): Promise<string> {
  if (isDemoMode()) return createDemoPost(params);
  const db = requireDb();
  const content = params.content.trim();
  if (!content) throw new Error("Post content cannot be empty.");
  if (content.length > 4000) throw new Error("Post content must be 4000 characters or fewer.");

  const postRef = doc(collection(db, "posts"));
  await setDoc(postRef, {
    authorUid: params.author.uid,
    authorUsername: params.author.username,
    authorDisplayName: (params.author.displayName || params.author.username).slice(0, 80),
    authorRoleCraft: (params.author.roleCraft || "Independent Freelancer").slice(0, 80),
    title: (params.title ?? "").trim().slice(0, 140),
    content,
    category: params.category,
    reactionCounts: { ...EMPTY_REACTION_COUNTS },
    totalReactions: 0,
    repliesCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return postRef.id;
}

export async function getPostById(postId: string): Promise<CommunityPost | null> {
  if (isDemoMode()) return getDemoPostById(postId);
  const db = getFirebaseDb();
  if (!db || !postId) return null;
  const snap = await getDoc(doc(db, "posts", postId));
  if (!snap.exists()) return null;
  return mapPost(snap.id, snap.data());
}

export async function updatePost(
  postId: string,
  params: {
    title?: string;
    content: string;
    category: PostCategory;
  }
): Promise<void> {
  if (isDemoMode()) return updateDemoPost(postId, params);
  const db = requireDb();
  const content = params.content.trim();
  if (!content) throw new Error("Post content cannot be empty.");
  if (content.length > 4000) throw new Error("Post content must be 4000 characters or fewer.");

  await updateDoc(doc(db, "posts", postId), {
    title: (params.title ?? "").trim().slice(0, 140),
    content,
    category: params.category,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePost(postId: string): Promise<void> {
  if (isDemoMode()) return deleteDemoPost(postId);
  const db = requireDb();
  await deleteDoc(doc(db, "posts", postId));
}

export function subscribePostReaction(
  postId: string,
  uid: string | undefined,
  onData: (reaction: ReactionType | null) => void
): Unsubscribe {
  if (isDemoMode()) return subscribeDemoPostReaction(postId, uid, onData);
  const db = getFirebaseDb();
  if (!db || !uid) {
    onData(null);
    return () => {};
  }
  const reactionRef = doc(db, "posts", postId, "reactions", uid);
  return onSnapshot(
    reactionRef,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const type = snap.data().type as ReactionType;
      onData(type ?? null);
    },
    () => onData(null)
  );
}

export async function togglePostReaction(
  postId: string,
  actor: AuthActor,
  type: ReactionType
): Promise<ReactionType | null> {
  if (isDemoMode()) return toggleDemoPostReaction(postId, actor, type);
  const db = requireDb();
  const postRef = doc(db, "posts", postId);
  const reactionRef = doc(db, "posts", postId, "reactions", actor.uid);

  return runTransaction(db, async (tx) => {
    const [postSnap, reactionSnap] = await Promise.all([
      tx.get(postRef),
      tx.get(reactionRef),
    ]);
    if (!postSnap.exists()) {
      throw new Error("This post is no longer available.");
    }

    const counts = parseReactionCounts(postSnap.data().reactionCounts);
    const prevType = reactionSnap.exists()
      ? (reactionSnap.data().type as ReactionType)
      : null;

    let nextType: ReactionType | null = type;
    if (prevType === type) {
      // Toggle off
      counts[type] = Math.max(0, counts[type] - 1);
      tx.delete(reactionRef);
      nextType = null;
    } else {
      if (prevType && prevType in counts) {
        counts[prevType] = Math.max(0, counts[prevType] - 1);
      }
      counts[type] = counts[type] + 1;
      tx.set(reactionRef, {
        uid: actor.uid,
        username: actor.username,
        type,
        createdAt: serverTimestamp(),
      });
    }

    const totalReactions = counts.like + counts.insightful + counts.helpful + counts.agree;
    tx.update(postRef, {
      reactionCounts: counts,
      totalReactions,
      updatedAt: serverTimestamp(),
    });
    return nextType;
  });
}

/* ---------------- Nested Replies ---------------- */

export function subscribePostReplies(
  postId: string,
  onData: (replies: CommunityReply[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isDemoMode()) return subscribeDemoPostReplies(postId, onData);
  const db = getFirebaseDb();
  if (!db) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, "posts", postId, "replies"),
    orderBy("createdAt", "asc"),
    limit(400)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapReply(d.id, d.data())));
    },
    (err) => onError?.(err)
  );
}

export async function createReply(params: {
  postId: string;
  author: AuthActor;
  content: string;
  parentReply?: CommunityReply | null;
}): Promise<string> {
  if (isDemoMode()) return createDemoReply(params);
  const db = requireDb();
  const content = params.content.trim();
  if (!content) throw new Error("Reply cannot be empty.");
  if (content.length > 2000) throw new Error("Reply must be 2000 characters or fewer.");

  const postRef = doc(db, "posts", params.postId);
  const replyRef = doc(collection(db, "posts", params.postId, "replies"));
  const parent = params.parentReply ?? null;
  const depth = parent ? Math.min(parent.depth + 1, 20) : 0;
  const rootReplyId = parent ? parent.rootReplyId ?? parent.id : null;

  await runTransaction(db, async (tx) => {
    const postSnap = await tx.get(postRef);
    if (!postSnap.exists()) {
      throw new Error("This post is no longer available.");
    }
    const currentReplies =
      typeof postSnap.data().repliesCount === "number"
        ? Math.max(0, Math.floor(postSnap.data().repliesCount))
        : 0;

    tx.set(replyRef, {
      postId: params.postId,
      parentReplyId: parent ? parent.id : null,
      rootReplyId,
      replyToUsername: parent ? parent.authorUsername : null,
      depth,
      authorUid: params.author.uid,
      authorUsername: params.author.username,
      authorDisplayName: (params.author.displayName || params.author.username).slice(0, 80),
      content,
      isDeleted: false,
      likesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    tx.update(postRef, {
      repliesCount: currentReplies + 1,
      updatedAt: serverTimestamp(),
    });
  });

  return replyRef.id;
}

export async function deleteReply(
  postId: string,
  replyId: string,
  hasChildren: boolean
): Promise<void> {
  if (isDemoMode()) return deleteDemoReply(postId, replyId, hasChildren);
  const db = requireDb();
  const postRef = doc(db, "posts", postId);
  const replyRef = doc(db, "posts", postId, "replies", replyId);

  if (hasChildren) {
    await updateDoc(replyRef, {
      content: "",
      isDeleted: true,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  await runTransaction(db, async (tx) => {
    const [postSnap, replySnap] = await Promise.all([
      tx.get(postRef),
      tx.get(replyRef),
    ]);
    if (!replySnap.exists()) return;
    tx.delete(replyRef);
    if (postSnap.exists()) {
      const currentReplies =
        typeof postSnap.data().repliesCount === "number"
          ? Math.max(0, Math.floor(postSnap.data().repliesCount))
          : 0;
      tx.update(postRef, {
        repliesCount: Math.max(0, currentReplies - 1),
        updatedAt: serverTimestamp(),
      });
    }
  });
}

export function subscribeReplyLike(
  postId: string,
  replyId: string,
  uid: string | undefined,
  onData: (liked: boolean) => void
): Unsubscribe {
  if (isDemoMode()) return subscribeDemoReplyLike(postId, replyId, uid, onData);
  const db = getFirebaseDb();
  if (!db || !uid) {
    onData(false);
    return () => {};
  }
  const likeRef = doc(db, "posts", postId, "replies", replyId, "likes", uid);
  return onSnapshot(
    likeRef,
    (snap) => onData(snap.exists()),
    () => onData(false)
  );
}

export async function toggleReplyLike(
  postId: string,
  replyId: string,
  actor: AuthActor
): Promise<boolean> {
  if (isDemoMode()) return toggleDemoReplyLike(postId, replyId, actor);
  const db = requireDb();
  const replyRef = doc(db, "posts", postId, "replies", replyId);
  const likeRef = doc(db, "posts", postId, "replies", replyId, "likes", actor.uid);

  return runTransaction(db, async (tx) => {
    const [replySnap, likeSnap] = await Promise.all([
      tx.get(replyRef),
      tx.get(likeRef),
    ]);
    if (!replySnap.exists()) {
      throw new Error("Reply no longer exists.");
    }
    const current =
      typeof replySnap.data().likesCount === "number"
        ? Math.max(0, Math.floor(replySnap.data().likesCount))
        : 0;

    if (likeSnap.exists()) {
      tx.delete(likeRef);
      tx.update(replyRef, {
        likesCount: Math.max(0, current - 1),
        updatedAt: serverTimestamp(),
      });
      return false;
    }
    tx.set(likeRef, {
      uid: actor.uid,
      username: actor.username,
      createdAt: serverTimestamp(),
    });
    tx.update(replyRef, {
      likesCount: current + 1,
      updatedAt: serverTimestamp(),
    });
    return true;
  });
}

/* ---------------- Follows ---------------- */

export function subscribeFollowing(
  uid: string | undefined,
  onData: (records: FollowRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isDemoMode()) return subscribeDemoFollowing(uid, onData);
  const db = getFirebaseDb();
  if (!db || !uid) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, "follows"), where("followerUid", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapFollow(d.id, d.data()));
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export function subscribeFollowers(
  uid: string | undefined,
  onData: (records: FollowRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isDemoMode()) return subscribeDemoFollowers(uid, onData);
  const db = getFirebaseDb();
  if (!db || !uid) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, "follows"), where("targetUid", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapFollow(d.id, d.data()));
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export async function followUser(
  follower: AuthActor,
  target: { uid: string; username: string }
): Promise<void> {
  if (follower.uid === target.uid) {
    throw new Error("You cannot follow yourself.");
  }
  if (isDemoMode()) return demoFollowUser(follower, target);
  const db = requireDb();
  const id = getFollowId(follower.uid, target.uid);
  await setDoc(doc(db, "follows", id), {
    followerUid: follower.uid,
    targetUid: target.uid,
    followerUsername: follower.username,
    targetUsername: target.username,
    createdAt: serverTimestamp(),
  });
}

export async function unfollowUser(followerUid: string, targetUid: string): Promise<void> {
  if (isDemoMode()) return demoUnfollowUser(followerUid, targetUid);
  const db = requireDb();
  await deleteDoc(doc(db, "follows", getFollowId(followerUid, targetUid)));
}

/* ---------------- Direct Messages ---------------- */

export function subscribeConversations(
  uid: string | undefined,
  onData: (conversations: ConversationRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isDemoMode()) return subscribeDemoConversations(uid, onData);
  const db = getFirebaseDb();
  if (!db || !uid) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, "conversations"),
    where("participants", "array-contains", uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapConversation(d.id, d.data()));
      list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export async function ensureConversation(
  actor: AuthActor,
  target: { uid: string; username: string; displayName: string }
): Promise<string> {
  if (actor.uid === target.uid) {
    throw new Error("You cannot start a direct message with yourself.");
  }
  if (isDemoMode()) return ensureDemoConversation(actor, target);
  const db = requireDb();
  const dmId = getConversationId(actor.uid, target.uid);
  const convRef = doc(db, "conversations", dmId);
  const snap = await getDoc(convRef);
  if (snap.exists()) return dmId;

  const participants = getSortedParticipants(actor.uid, target.uid);
  await setDoc(convRef, {
    participants,
    participantMap: {
      [actor.uid]: {
        username: actor.username,
        displayName: actor.displayName || actor.username,
      },
      [target.uid]: {
        username: target.username,
        displayName: target.displayName || target.username,
      },
    },
    lastMessageText: "",
    lastMessageSenderUid: "",
    lastMessageAt: null,
    readAt: {
      [actor.uid]: serverTimestamp(),
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return dmId;
}

export function subscribeMessages(
  dmId: string | null,
  onData: (messages: DirectMessageRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isDemoMode()) return subscribeDemoMessages(dmId, onData);
  const db = getFirebaseDb();
  if (!db || !dmId) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, "conversations", dmId, "messages"),
    orderBy("createdAt", "asc"),
    limit(500)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapMessage(d.id, d.data())));
    },
    (err) => onError?.(err)
  );
}

export async function sendDirectMessage(params: {
  actor: AuthActor;
  target: { uid: string; username: string; displayName: string };
  text: string;
}): Promise<string> {
  if (isDemoMode()) return sendDemoDirectMessage(params);
  const db = requireDb();
  const text = params.text.trim();
  if (!text) throw new Error("Message cannot be empty.");
  if (text.length > 4000) throw new Error("Message must be 4000 characters or fewer.");

  const dmId = await ensureConversation(params.actor, params.target);
  const convRef = doc(db, "conversations", dmId);
  const msgRef = doc(collection(db, "conversations", dmId, "messages"));

  const batch = writeBatch(db);
  batch.set(msgRef, {
    senderUid: params.actor.uid,
    senderUsername: params.actor.username,
    text,
    createdAt: serverTimestamp(),
  });
  batch.update(convRef, {
    [`participantMap.${params.actor.uid}`]: {
      username: params.actor.username,
      displayName: params.actor.displayName || params.actor.username,
    },
    [`participantMap.${params.target.uid}`]: {
      username: params.target.username,
      displayName: params.target.displayName || params.target.username,
    },
    lastMessageText: text.slice(0, 500),
    lastMessageSenderUid: params.actor.uid,
    lastMessageAt: serverTimestamp(),
    [`readAt.${params.actor.uid}`]: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  return msgRef.id;
}

export async function markConversationRead(dmId: string, uid: string): Promise<void> {
  if (isDemoMode()) return markDemoConversationRead(dmId, uid);
  const db = getFirebaseDb();
  if (!db || !dmId || !uid) return;
  try {
    await updateDoc(doc(db, "conversations", dmId), {
      [`readAt.${uid}`]: serverTimestamp(),
    });
  } catch {
    // Non-critical read receipt update
  }
}

export function isConversationUnread(conv: ConversationRecord, uid: string): boolean {
  if (!conv.lastMessageAt) return false;
  if (conv.lastMessageSenderUid === uid) return false;
  const readIso = conv.readAt[uid];
  if (!readIso) return true;
  return conv.lastMessageAt > readIso;
}

export async function fetchAllProfilesOnce(): Promise<CommunityProfile[]> {
  if (isDemoMode()) return fetchAllDemoProfilesOnce();
  const db = getFirebaseDb();
  if (!db) return [];
  const snap = await getDocs(query(collection(db, "profiles"), limit(200)));
  return snap.docs.map((d) => mapProfile(d.id, d.data()));
}

/* ---------------- Account Deactivation & Deletion ---------------- */

export async function deactivateCommunityAccount(uid: string): Promise<void> {
  const db = requireDb();
  const profileRef = doc(db, "profiles", uid);
  const snap = await getDoc(profileRef);
  if (!snap.exists()) return;
  await updateDoc(profileRef, {
    deactivated: true,
    deactivatedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCommunityAccountData(
  uid: string,
  knownUsername?: string
): Promise<void> {
  const db = requireDb();

  // 1. Delete posts authored by this user (and their subcollection docs best-effort).
  const postsSnap = await getDocs(
    query(collection(db, "posts"), where("authorUid", "==", uid))
  );
  for (const postDoc of postsSnap.docs) {
    try {
      const reactionsSnap = await getDocs(
        collection(db, "posts", postDoc.id, "reactions")
      );
      for (const rDoc of reactionsSnap.docs) {
        if (rDoc.id === uid) {
          await deleteDoc(rDoc.ref).catch(() => {});
        }
      }
      const repliesSnap = await getDocs(
        collection(db, "posts", postDoc.id, "replies")
      );
      for (const repDoc of repliesSnap.docs) {
        if (repDoc.data().authorUid === uid) {
          await deleteDoc(repDoc.ref).catch(() => {});
        }
      }
    } catch {
      // Proceed to deleting the post document.
    }
    await deleteDoc(postDoc.ref);
  }

  // 2. Delete outgoing and incoming follow records.
  const [outgoingSnap, incomingSnap] = await Promise.all([
    getDocs(query(collection(db, "follows"), where("followerUid", "==", uid))),
    getDocs(query(collection(db, "follows"), where("targetUid", "==", uid))),
  ]);
  const followBatch = writeBatch(db);
  for (const fDoc of [...outgoingSnap.docs, ...incomingSnap.docs]) {
    followBatch.delete(fDoc.ref);
  }
  await followBatch.commit();

  // 3. Delete DM conversations involving this user (and messages sent by them).
  const convSnap = await getDocs(
    query(collection(db, "conversations"), where("participants", "array-contains", uid))
  );
  for (const convDoc of convSnap.docs) {
    try {
      const msgSnap = await getDocs(
        collection(db, "conversations", convDoc.id, "messages")
      );
      for (const msgDoc of msgSnap.docs) {
        if (msgDoc.data().senderUid === uid) {
          await deleteDoc(msgDoc.ref).catch(() => {});
        }
      }
    } catch {
      // Proceed to deleting conversation record.
    }
    await deleteDoc(convDoc.ref);
  }

  // 4. Read profile to ensure we delete the exact reserved username doc.
  const profileRef = doc(db, "profiles", uid);
  const profileSnap = await getDoc(profileRef);
  const profileUsername = profileSnap.exists()
    ? String(profileSnap.data().username ?? knownUsername ?? "")
    : knownUsername ?? "";

  if (profileUsername) {
    await deleteDoc(doc(db, "usernames", profileUsername)).catch(() => {});
  }

  if (profileSnap.exists()) {
    await deleteDoc(profileRef);
  }
}
