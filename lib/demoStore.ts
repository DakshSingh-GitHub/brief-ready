import type { User } from "firebase/auth";
import {
  EMPTY_REACTION_COUNTS,
  getConversationId,
  getFollowId,
  getSortedParticipants,
  validateUsername,
} from "@/lib/communityUtils";
import { loadUserProfile, saveUserProfile as persistUserProfile } from "@/lib/profileStore";
import type {
  CertificationItem,
  CommunityPost,
  CommunityProfile,
  CommunityReply,
  ConversationRecord,
  DirectMessageRecord,
  EducationItem,
  FollowRecord,
  PostCategory,
  ProjectItem,
  ReactionCounts,
  ReactionType,
  SocialLinkItem,
  UserProfile,
  WorkExperienceItem,
} from "@/lib/types";
import type { AuthActor } from "@/lib/communityStore";

export const DEMO_MODE_KEY = "briefready_demo_mode";
const DEMO_DATA_KEY = "briefready_demo_community_v1";

export const DEMO_UID = "demo-judge";
export const DEMO_USERNAME = "demo_judge";
export const DEMO_EMAIL = "demo@briefready.app";
export const DEMO_DISPLAY_NAME = "Demo Judge";
export const DEMO_ROLE_CRAFT = "Hackathon Judge · Reviewer";

interface DemoReactionRecord {
  uid: string;
  username: string;
  type: ReactionType;
  createdAt: string;
}

interface DemoState {
  profiles: CommunityProfile[];
  posts: CommunityPost[];
  replies: Record<string, CommunityReply[]>;
  postReactions: Record<string, Record<string, DemoReactionRecord>>;
  replyLikes: Record<string, string[]>;
  follows: FollowRecord[];
  conversations: ConversationRecord[];
  messages: Record<string, DirectMessageRecord[]>;
}

const listeners = new Set<() => void>();
let cachedState: DemoState | null = null;

function notify(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // Ignore individual subscriber errors.
    }
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function makeSeedState(): DemoState {
  const now = Date.now();
  const iso = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();

  const demoProfile: CommunityProfile = {
    uid: DEMO_UID,
    username: DEMO_USERNAME,
    displayName: DEMO_DISPLAY_NAME,
    bio: "Exploring BriefReady with a full demo account. Edit this profile, publish posts, reply in threads, follow members, or test the brief analyzer.",
    roleCraft: DEMO_ROLE_CRAFT,
    organization: "BriefReady Demo",
    location: "Remote",
    socialLinks: [
      {
        id: "demo_social_1",
        platform: "github",
        label: "GitHub",
        url: "https://github.com",
      },
    ],
    projects: [
      {
        id: "demo_proj_1",
        title: "Sample Agency Intake Audit",
        role: "Reviewer",
        organization: "BriefReady",
        description:
          "Tested the 3-tier quote verifier against an ambiguous SaaS MVP inquiry and reconciled a follow-up client email into a v2 diff.",
        techStack: "Next.js, FastAPI, Gemini",
      },
    ],
    workExperience: [
      {
        id: "demo_exp_1",
        title: "Hackathon Evaluator",
        company: "Demo Sandbox",
        location: "Remote",
        startDate: "2026",
        current: true,
        description: "Reviewing BriefReady workflows across Dashboard, Community, and Profile Showcase.",
      },
    ],
    education: [],
    certifications: [],
    createdAt: iso(1440),
    updatedAt: iso(120),
  };

  const rohanProfile: CommunityProfile = {
    uid: "demo-rohan",
    username: "rohan_verma",
    displayName: "Rohan Verma",
    bio: "Independent full-stack engineer helping SaaS founders turn rough briefs into scoped sprints.",
    roleCraft: "Full-Stack Engineer",
    organization: "Verma Studio",
    location: "Bengaluru, IN",
    socialLinks: [
      { id: "r_s1", platform: "github", label: "GitHub", url: "https://github.com" },
    ],
    projects: [
      {
        id: "r_p1",
        title: "ScopeGuard Playbook",
        role: "Author",
        description: "Reusable discovery checklists for marketing sites, SaaS apps, and ecommerce rebuilds.",
        techStack: "Markdown, Notion, TypeScript",
      },
    ],
    workExperience: [
      {
        id: "r_e1",
        title: "Principal Freelancer",
        company: "Verma Studio",
        startDate: "2022",
        current: true,
        description: "Scoped and shipped 30+ web products with zero unbilled surprises.",
      },
    ],
    education: [],
    certifications: [],
    createdAt: iso(10_000),
    updatedAt: iso(600),
  };

  const meeraProfile: CommunityProfile = {
    uid: "demo-meera",
    username: "meera_design",
    displayName: "Meera Nair",
    bio: "Product designer focused on clean handoffs, design systems, and unambiguous client sign-offs.",
    roleCraft: "UI/UX Designer",
    organization: "Northlight Design",
    location: "Mumbai, IN",
    socialLinks: [
      { id: "m_s1", platform: "dribbble", label: "Portfolio", url: "https://dribbble.com" },
    ],
    projects: [],
    workExperience: [
      {
        id: "m_e1",
        title: "Senior Product Designer",
        company: "Northlight Design",
        startDate: "2021",
        current: true,
        description: "Leading discovery workshops and Figma system architecture for B2B startups.",
      },
    ],
    education: [],
    certifications: [],
    createdAt: iso(8_000),
    updatedAt: iso(400),
  };

  const alexProfile: CommunityProfile = {
    uid: "demo-alex",
    username: "alex_builds",
    displayName: "Alex Rivera",
    bio: "Ecommerce developer specializing in fast Shopify storefronts and migration audits.",
    roleCraft: "Ecommerce Developer",
    organization: "Rivera Commerce",
    location: "Austin, TX",
    socialLinks: [],
    projects: [],
    workExperience: [],
    education: [],
    certifications: [],
    createdAt: iso(6_000),
    updatedAt: iso(300),
  };

  const posts: CommunityPost[] = [
    {
      id: "demo-post-1",
      authorUid: rohanProfile.uid,
      authorUsername: rohanProfile.username,
      authorDisplayName: rohanProfile.displayName,
      authorRoleCraft: rohanProfile.roleCraft,
      title: "Always ask who owns copy before quoting a marketing site",
      content:
        "Had a client say 'we have most of the content ready' and it turned out to be three bullet points in a WhatsApp chat. Flagging content ownership as To be confirmed saved us two weeks of unpaid copywriting wait time.",
      category: "scoping_tip",
      reactionCounts: { like: 4, insightful: 3, helpful: 5, agree: 2 },
      totalReactions: 14,
      repliesCount: 2,
      createdAt: iso(180),
      updatedAt: iso(150),
    },
    {
      id: "demo-post-2",
      authorUid: meeraProfile.uid,
      authorUsername: meeraProfile.username,
      authorDisplayName: meeraProfile.displayName,
      authorRoleCraft: meeraProfile.roleCraft,
      title: "How do you push back gently on 'make it feel modern and sleek'?",
      content:
        "When a founder writes vague visual adjectives in an initial email, I usually share 2 contrasting reference sites and ask them to pick which fits better. Curious how others handle this in discovery.",
      category: "question",
      reactionCounts: { like: 3, insightful: 2, helpful: 1, agree: 4 },
      totalReactions: 10,
      repliesCount: 1,
      createdAt: iso(420),
      updatedAt: iso(400),
    },
    {
      id: "demo-post-3",
      authorUid: alexProfile.uid,
      authorUsername: alexProfile.username,
      authorDisplayName: alexProfile.displayName,
      authorRoleCraft: alexProfile.roleCraft,
      title: "Caught a Quote A vs Quote B contradiction on launch timeline",
      content:
        "Initial inquiry asked for a 'flexible launch sometime in Q3.' The follow-up reply casually dropped 'we need checkout live before our June trade show.' Reconciling both messages side-by-side caught it immediately.",
      category: "brief_review",
      reactionCounts: { like: 6, insightful: 4, helpful: 2, agree: 1 },
      totalReactions: 13,
      repliesCount: 0,
      createdAt: iso(960),
      updatedAt: iso(960),
    },
  ];

  const replies: Record<string, CommunityReply[]> = {
    "demo-post-1": [
      {
        id: "demo-reply-1",
        postId: "demo-post-1",
        parentReplyId: null,
        rootReplyId: null,
        replyToUsername: null,
        depth: 0,
        authorUid: meeraProfile.uid,
        authorUsername: meeraProfile.username,
        authorDisplayName: meeraProfile.displayName,
        content: "100% agree. I put final copy & asset delivery as a hard milestone dependency before design sprint 1.",
        isDeleted: false,
        likesCount: 2,
        createdAt: iso(140),
        updatedAt: iso(140),
      },
      {
        id: "demo-reply-2",
        postId: "demo-post-1",
        parentReplyId: "demo-reply-1",
        rootReplyId: "demo-reply-1",
        replyToUsername: meeraProfile.username,
        depth: 1,
        authorUid: rohanProfile.uid,
        authorUsername: rohanProfile.username,
        authorDisplayName: rohanProfile.displayName,
        content: "Smart! Especially when legal or product marketing needs sign-off too.",
        isDeleted: false,
        likesCount: 1,
        createdAt: iso(120),
        updatedAt: iso(120),
      },
    ],
    "demo-post-2": [
      {
        id: "demo-reply-3",
        postId: "demo-post-2",
        parentReplyId: null,
        rootReplyId: null,
        replyToUsername: null,
        depth: 0,
        authorUid: alexProfile.uid,
        authorUsername: alexProfile.username,
        authorDisplayName: alexProfile.displayName,
        content: "Two contrasting references + asking 'what specifically feels right about this one?' gets concrete answers fast.",
        isDeleted: false,
        likesCount: 3,
        createdAt: iso(360),
        updatedAt: iso(360),
      },
    ],
  };

  const follows: FollowRecord[] = [
    {
      id: getFollowId(DEMO_UID, rohanProfile.uid),
      followerUid: DEMO_UID,
      targetUid: rohanProfile.uid,
      followerUsername: DEMO_USERNAME,
      targetUsername: rohanProfile.username,
      createdAt: iso(600),
    },
    {
      id: getFollowId(DEMO_UID, meeraProfile.uid),
      followerUid: DEMO_UID,
      targetUid: meeraProfile.uid,
      followerUsername: DEMO_USERNAME,
      targetUsername: meeraProfile.username,
      createdAt: iso(550),
    },
    {
      id: getFollowId(alexProfile.uid, DEMO_UID),
      followerUid: alexProfile.uid,
      targetUid: DEMO_UID,
      followerUsername: alexProfile.username,
      targetUsername: DEMO_USERNAME,
      createdAt: iso(300),
    },
  ];

  const dmParticipants = getSortedParticipants(DEMO_UID, rohanProfile.uid);
  const dmId = getConversationId(DEMO_UID, rohanProfile.uid);
  const conversations: ConversationRecord[] = [
    {
      id: dmId,
      participants: dmParticipants,
      participantMap: {
        [DEMO_UID]: { username: DEMO_USERNAME, displayName: DEMO_DISPLAY_NAME },
        [rohanProfile.uid]: {
          username: rohanProfile.username,
          displayName: rohanProfile.displayName,
        },
      },
      lastMessageText: "Welcome to BriefReady! Feel free to test replies, posts, and profile editing.",
      lastMessageSenderUid: rohanProfile.uid,
      lastMessageAt: iso(45),
      readAt: {},
      createdAt: iso(45),
      updatedAt: iso(45),
    },
  ];

  const messages: Record<string, DirectMessageRecord[]> = {
    [dmId]: [
      {
        id: "demo-msg-1",
        senderUid: rohanProfile.uid,
        senderUsername: rohanProfile.username,
        text: "Welcome to BriefReady! Feel free to test replies, posts, and profile editing.",
        createdAt: iso(45),
      },
    ],
  };

  return {
    profiles: [demoProfile, rohanProfile, meeraProfile, alexProfile],
    posts,
    replies,
    postReactions: {},
    replyLikes: {},
    follows,
    conversations,
    messages,
  };
}

function getState(): DemoState {
  if (cachedState) return cachedState;
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(DEMO_DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (Array.isArray(parsed.profiles) && Array.isArray(parsed.posts)) {
          cachedState = parsed;
          return cachedState;
        }
      }
    } catch {
      // Fall back to fresh seed.
    }
  }
  cachedState = makeSeedState();
  saveState(cachedState);
  return cachedState;
}

function saveState(next: DemoState): void {
  cachedState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in demo mode.
    }
  }
  notify();
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/* ---------------- Demo Session Helpers ---------------- */

export function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DEMO_MODE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDemoMode(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      window.localStorage.setItem(DEMO_MODE_KEY, "1");
    } else {
      window.localStorage.removeItem(DEMO_MODE_KEY);
    }
  } catch {
    // Ignore storage errors.
  }
}

export function getDemoUser(): User {
  const demoProfile = getDemoUserProfile();
  return {
    uid: DEMO_UID,
    email: DEMO_EMAIL,
    displayName: demoProfile.display_name || DEMO_DISPLAY_NAME,
    photoURL: demoProfile.photoURL ?? null,
    emailVerified: true,
    isAnonymous: false,
    providerData: [],
    providerId: "demo",
  } as unknown as User;
}

export function getDemoUserProfile(): UserProfile {
  const state = getState();
  const community = state.profiles.find((p) => p.uid === DEMO_UID);
  const local = loadUserProfile(
    DEMO_UID,
    community?.displayName || DEMO_DISPLAY_NAME,
    DEMO_EMAIL,
    community?.photoURL || ""
  );
  return {
    ...local,
    uid: DEMO_UID,
    username: DEMO_USERNAME,
    email: DEMO_EMAIL,
    display_name: community?.displayName || local.display_name || DEMO_DISPLAY_NAME,
    bio: community?.bio ?? local.bio,
    role_craft: community?.roleCraft || local.role_craft || DEMO_ROLE_CRAFT,
    photoURL: community?.photoURL || local.photoURL,
  };
}

/* ---------------- Profiles ---------------- */

export function subscribeDemoProfiles(onData: (profiles: CommunityProfile[]) => void): () => void {
  const push = () => onData([...getState().profiles]);
  push();
  return subscribe(push);
}

export async function fetchAllDemoProfilesOnce(): Promise<CommunityProfile[]> {
  return [...getState().profiles];
}

export async function getDemoProfileByUsername(
  rawUsername: string
): Promise<CommunityProfile | null> {
  const check = validateUsername(rawUsername);
  if (!check.valid) return null;
  return getState().profiles.find((p) => p.username.toLowerCase() === check.normalized) ?? null;
}

export async function updateDemoProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  bio: string;
  roleCraft: string;
  organization?: string;
  location?: string;
}): Promise<CommunityProfile> {
  const state = getState();
  const nowIso = new Date().toISOString();
  let updated: CommunityProfile | null = null;
  const profiles = state.profiles.map((p) => {
    if (p.uid !== params.uid) return p;
    updated = {
      ...p,
      displayName: params.displayName.trim().slice(0, 80),
      bio: params.bio.trim().slice(0, 280),
      roleCraft: params.roleCraft.trim().slice(0, 80) || DEMO_ROLE_CRAFT,
      ...(params.organization !== undefined
        ? { organization: params.organization.trim().slice(0, 120) }
        : {}),
      ...(params.location !== undefined
        ? { location: params.location.trim().slice(0, 100) }
        : {}),
      updatedAt: nowIso,
    };
    return updated;
  });
  if (!updated) {
    throw new Error("Demo profile not found.");
  }
  saveState({ ...state, profiles });
  const saved = updated as CommunityProfile;
  persistUserProfile({
    uid: saved.uid,
    username: saved.username,
    email: params.email || DEMO_EMAIL,
    photoURL: saved.photoURL,
    display_name: saved.displayName,
    bio: saved.bio,
    role_craft: saved.roleCraft,
    default_signature: loadUserProfile(saved.uid, saved.displayName, DEMO_EMAIL).default_signature,
    updated_at: saved.updatedAt,
  });
  return saved;
}

export async function updateDemoPortfolio(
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
  const state = getState();
  const nowIso = new Date().toISOString();
  let nextDemo: CommunityProfile | null = null;

  const profiles = state.profiles.map((p) => {
    if (p.uid !== uid) return p;
    const merged: CommunityProfile = {
      ...p,
      ...(patch.displayName !== undefined
        ? { displayName: patch.displayName.trim().slice(0, 80) }
        : {}),
      ...(patch.bio !== undefined ? { bio: patch.bio.trim().slice(0, 280) } : {}),
      ...(patch.roleCraft !== undefined
        ? { roleCraft: patch.roleCraft.trim().slice(0, 80) || "Independent Freelancer" }
        : {}),
      ...(patch.organization !== undefined
        ? { organization: patch.organization.trim().slice(0, 120) }
        : {}),
      ...(patch.location !== undefined
        ? { location: patch.location.trim().slice(0, 100) }
        : {}),
      ...(patch.socialLinks !== undefined ? { socialLinks: patch.socialLinks.slice(0, 10) } : {}),
      ...(patch.projects !== undefined ? { projects: patch.projects.slice(0, 50) } : {}),
      ...(patch.workExperience !== undefined
        ? { workExperience: patch.workExperience.slice(0, 50) }
        : {}),
      ...(patch.education !== undefined ? { education: patch.education.slice(0, 30) } : {}),
      ...(patch.certifications !== undefined
        ? { certifications: patch.certifications.slice(0, 50) }
        : {}),
      updatedAt: nowIso,
    };
    if (uid === DEMO_UID) nextDemo = merged;
    return merged;
  });

  // Also reflect updated display name on existing conversations owned by the demo user.
  const conversations = nextDemo
    ? state.conversations.map((c) => {
        if (!c.participantMap[uid]) return c;
        return {
          ...c,
          participantMap: {
            ...c.participantMap,
            [uid]: {
              ...c.participantMap[uid],
              displayName: nextDemo!.displayName || nextDemo!.username,
            },
          },
        };
      })
    : state.conversations;

  saveState({ ...state, profiles, conversations });

  if (nextDemo) {
    const saved = nextDemo as CommunityProfile;
    const prevLocal = loadUserProfile(saved.uid, saved.displayName, DEMO_EMAIL);
    persistUserProfile({
      ...prevLocal,
      uid: saved.uid,
      username: saved.username,
      email: DEMO_EMAIL,
      display_name: saved.displayName,
      bio: saved.bio,
      role_craft: saved.roleCraft,
      updated_at: nowIso,
    });
  }
}

/* ---------------- Posts ---------------- */

export function subscribeDemoPosts(onData: (posts: CommunityPost[]) => void): () => void {
  const push = () => {
    const sorted = [...getState().posts].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    onData(sorted);
  };
  push();
  return subscribe(push);
}

export async function getDemoPostById(postId: string): Promise<CommunityPost | null> {
  return getState().posts.find((p) => p.id === postId) ?? null;
}

export async function createDemoPost(params: {
  author: AuthActor;
  title?: string;
  content: string;
  category: PostCategory;
}): Promise<string> {
  const state = getState();
  const id = makeId("demo-post");
  const nowIso = new Date().toISOString();
  const post: CommunityPost = {
    id,
    authorUid: params.author.uid,
    authorUsername: params.author.username,
    authorDisplayName: params.author.displayName,
    authorRoleCraft: params.author.roleCraft,
    title: params.title?.trim().slice(0, 140) || undefined,
    content: params.content.trim().slice(0, 4000),
    category: params.category,
    reactionCounts: { ...EMPTY_REACTION_COUNTS },
    totalReactions: 0,
    repliesCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  saveState({ ...state, posts: [post, ...state.posts] });
  return id;
}

export async function updateDemoPost(
  postId: string,
  params: { title?: string; content: string; category: PostCategory }
): Promise<void> {
  const state = getState();
  const nowIso = new Date().toISOString();
  const posts = state.posts.map((p) =>
    p.id === postId
      ? {
          ...p,
          title: params.title?.trim().slice(0, 140) || undefined,
          content: params.content.trim().slice(0, 4000),
          category: params.category,
          updatedAt: nowIso,
        }
      : p
  );
  saveState({ ...state, posts });
}

export async function deleteDemoPost(postId: string): Promise<void> {
  const state = getState();
  const nextReplies = { ...state.replies };
  delete nextReplies[postId];
  const nextReactions = { ...state.postReactions };
  delete nextReactions[postId];
  saveState({
    ...state,
    posts: state.posts.filter((p) => p.id !== postId),
    replies: nextReplies,
    postReactions: nextReactions,
  });
}

/* ---------------- Post Reactions ---------------- */

export function subscribeDemoPostReaction(
  postId: string,
  uid: string | undefined,
  onData: (reaction: ReactionType | null) => void
): () => void {
  const push = () => {
    if (!uid) {
      onData(null);
      return;
    }
    const existing = getState().postReactions[postId]?.[uid];
    onData(existing ? existing.type : null);
  };
  push();
  return subscribe(push);
}

export async function toggleDemoPostReaction(
  postId: string,
  actor: AuthActor,
  type: ReactionType
): Promise<ReactionType | null> {
  const state = getState();
  const postReactions = { ...state.postReactions };
  const map = { ...(postReactions[postId] ?? {}) };
  const prev = map[actor.uid];
  let nextType: ReactionType | null = type;

  const posts = state.posts.map((p) => {
    if (p.id !== postId) return p;
    const counts: ReactionCounts = { ...p.reactionCounts };
    if (prev) {
      counts[prev.type] = Math.max(0, counts[prev.type] - 1);
      if (prev.type === type) {
        delete map[actor.uid];
        nextType = null;
      } else {
        counts[type] += 1;
        map[actor.uid] = {
          uid: actor.uid,
          username: actor.username,
          type,
          createdAt: new Date().toISOString(),
        };
      }
    } else {
      counts[type] += 1;
      map[actor.uid] = {
        uid: actor.uid,
        username: actor.username,
        type,
        createdAt: new Date().toISOString(),
      };
    }
    const totalReactions = counts.like + counts.insightful + counts.helpful + counts.agree;
    return { ...p, reactionCounts: counts, totalReactions, updatedAt: new Date().toISOString() };
  });

  postReactions[postId] = map;
  saveState({ ...state, posts, postReactions });
  return nextType;
}

/* ---------------- Replies ---------------- */

export function subscribeDemoPostReplies(
  postId: string,
  onData: (replies: CommunityReply[]) => void
): () => void {
  const push = () => {
    const list = [...(getState().replies[postId] ?? [])].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );
    onData(list);
  };
  push();
  return subscribe(push);
}

export async function createDemoReply(params: {
  postId: string;
  author: AuthActor;
  content: string;
  parentReply?: CommunityReply | null;
}): Promise<string> {
  const state = getState();
  const id = makeId("demo-reply");
  const nowIso = new Date().toISOString();
  const parent = params.parentReply ?? null;
  const reply: CommunityReply = {
    id,
    postId: params.postId,
    parentReplyId: parent ? parent.id : null,
    rootReplyId: parent ? parent.rootReplyId || parent.id : null,
    replyToUsername: parent ? parent.authorUsername : null,
    depth: parent ? Math.min(20, parent.depth + 1) : 0,
    authorUid: params.author.uid,
    authorUsername: params.author.username,
    authorDisplayName: params.author.displayName,
    content: params.content.trim().slice(0, 2000),
    isDeleted: false,
    likesCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const nextReplies = {
    ...state.replies,
    [params.postId]: [...(state.replies[params.postId] ?? []), reply],
  };
  const posts = state.posts.map((p) =>
    p.id === params.postId ? { ...p, repliesCount: p.repliesCount + 1, updatedAt: nowIso } : p
  );
  saveState({ ...state, replies: nextReplies, posts });
  return id;
}

export async function deleteDemoReply(
  postId: string,
  replyId: string,
  hasChildren: boolean
): Promise<void> {
  const state = getState();
  const current = state.replies[postId] ?? [];
  const nowIso = new Date().toISOString();
  let nextList: CommunityReply[];
  let delta = 0;

  if (hasChildren) {
    nextList = current.map((r) =>
      r.id === replyId ? { ...r, content: "", isDeleted: true, updatedAt: nowIso } : r
    );
  } else {
    nextList = current.filter((r) => r.id !== replyId);
    delta = nextList.length < current.length ? -1 : 0;
  }

  const posts = delta
    ? state.posts.map((p) =>
        p.id === postId
          ? { ...p, repliesCount: Math.max(0, p.repliesCount + delta), updatedAt: nowIso }
          : p
      )
    : state.posts;

  saveState({
    ...state,
    replies: { ...state.replies, [postId]: nextList },
    posts,
  });
}

export function subscribeDemoReplyLike(
  postId: string,
  replyId: string,
  uid: string | undefined,
  onData: (liked: boolean) => void
): () => void {
  const push = () => {
    if (!uid) {
      onData(false);
      return;
    }
    const key = `${postId}::${replyId}`;
    onData((getState().replyLikes[key] ?? []).includes(uid));
  };
  push();
  return subscribe(push);
}

export async function toggleDemoReplyLike(
  postId: string,
  replyId: string,
  actor: AuthActor
): Promise<boolean> {
  const state = getState();
  const key = `${postId}::${replyId}`;
  const currentLikes = state.replyLikes[key] ?? [];
  const alreadyLiked = currentLikes.includes(actor.uid);
  const nextLikes = alreadyLiked
    ? currentLikes.filter((id) => id !== actor.uid)
    : [...currentLikes, actor.uid];

  const list = (state.replies[postId] ?? []).map((r) =>
    r.id === replyId
      ? {
          ...r,
          likesCount: Math.max(0, r.likesCount + (alreadyLiked ? -1 : 1)),
          updatedAt: new Date().toISOString(),
        }
      : r
  );

  saveState({
    ...state,
    replyLikes: { ...state.replyLikes, [key]: nextLikes },
    replies: { ...state.replies, [postId]: list },
  });
  return !alreadyLiked;
}

/* ---------------- Follows ---------------- */

export function subscribeDemoFollowing(
  uid: string | undefined,
  onData: (records: FollowRecord[]) => void
): () => void {
  const push = () => {
    if (!uid) {
      onData([]);
      return;
    }
    onData(getState().follows.filter((f) => f.followerUid === uid));
  };
  push();
  return subscribe(push);
}

export function subscribeDemoFollowers(
  uid: string | undefined,
  onData: (records: FollowRecord[]) => void
): () => void {
  const push = () => {
    if (!uid) {
      onData([]);
      return;
    }
    onData(getState().follows.filter((f) => f.targetUid === uid));
  };
  push();
  return subscribe(push);
}

export async function demoFollowUser(
  follower: AuthActor,
  target: { uid: string; username: string }
): Promise<void> {
  const state = getState();
  const id = getFollowId(follower.uid, target.uid);
  if (state.follows.some((f) => f.id === id)) return;
  const record: FollowRecord = {
    id,
    followerUid: follower.uid,
    targetUid: target.uid,
    followerUsername: follower.username,
    targetUsername: target.username,
    createdAt: new Date().toISOString(),
  };
  saveState({ ...state, follows: [record, ...state.follows] });
}

export async function demoUnfollowUser(followerUid: string, targetUid: string): Promise<void> {
  const state = getState();
  const id = getFollowId(followerUid, targetUid);
  saveState({ ...state, follows: state.follows.filter((f) => f.id !== id) });
}

/* ---------------- Direct Messages ---------------- */

export function subscribeDemoConversations(
  uid: string | undefined,
  onData: (conversations: ConversationRecord[]) => void
): () => void {
  const push = () => {
    if (!uid) {
      onData([]);
      return;
    }
    const list = getState()
      .conversations.filter((c) => c.participants.includes(uid))
      .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    onData(list);
  };
  push();
  return subscribe(push);
}

export async function ensureDemoConversation(
  actor: AuthActor,
  target: { uid: string; username: string; displayName: string }
): Promise<string> {
  const state = getState();
  const dmId = getConversationId(actor.uid, target.uid);
  if (state.conversations.some((c) => c.id === dmId)) return dmId;
  const nowIso = new Date().toISOString();
  const conv: ConversationRecord = {
    id: dmId,
    participants: getSortedParticipants(actor.uid, target.uid),
    participantMap: {
      [actor.uid]: { username: actor.username, displayName: actor.displayName },
      [target.uid]: { username: target.username, displayName: target.displayName },
    },
    lastMessageText: "",
    lastMessageSenderUid: "",
    lastMessageAt: null,
    readAt: { [actor.uid]: nowIso },
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  saveState({ ...state, conversations: [conv, ...state.conversations] });
  return dmId;
}

export function subscribeDemoMessages(
  dmId: string | null,
  onData: (messages: DirectMessageRecord[]) => void
): () => void {
  const push = () => {
    if (!dmId) {
      onData([]);
      return;
    }
    const list = [...(getState().messages[dmId] ?? [])].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );
    onData(list);
  };
  push();
  return subscribe(push);
}

export async function sendDemoDirectMessage(params: {
  actor: AuthActor;
  target: { uid: string; username: string; displayName: string };
  text: string;
}): Promise<string> {
  const text = params.text.trim();
  if (!text) throw new Error("Message cannot be empty.");
  const dmId = await ensureDemoConversation(params.actor, params.target);
  const state = getState();
  const nowIso = new Date().toISOString();
  const msgId = makeId("demo-msg");
  const msg: DirectMessageRecord = {
    id: msgId,
    senderUid: params.actor.uid,
    senderUsername: params.actor.username,
    text: text.slice(0, 4000),
    createdAt: nowIso,
  };
  const nextMessages = {
    ...state.messages,
    [dmId]: [...(state.messages[dmId] ?? []), msg],
  };
  const conversations = state.conversations.map((c) =>
    c.id === dmId
      ? {
          ...c,
          lastMessageText: msg.text.slice(0, 500),
          lastMessageSenderUid: params.actor.uid,
          lastMessageAt: nowIso,
          readAt: { ...c.readAt, [params.actor.uid]: nowIso },
          updatedAt: nowIso,
        }
      : c
  );
  saveState({ ...state, messages: nextMessages, conversations });
  return dmId;
}

export async function markDemoConversationRead(dmId: string, uid: string): Promise<void> {
  const state = getState();
  const nowIso = new Date().toISOString();
  const conversations = state.conversations.map((c) =>
    c.id === dmId ? { ...c, readAt: { ...c.readAt, [uid]: nowIso } } : c
  );
  saveState({ ...state, conversations });
}
