export type ProjectType =
  | "marketing_site"
  | "web_app_saas"
  | "ecommerce"
  | "ui_ux_design"
  | "mobile_app"
  | "general";

export type MatchTier = "exact" | "normalized" | "fuzzy";
export type DiffStatus = "resolved" | "contradicted" | "still_open" | "added" | "unchanged";
export type QuestionTone = "friendly" | "concise" | "formal";
export type MessageRole = "initial_request" | "client_reply";
export type PIIType = "email" | "phone" | "api_key";
export type QuarantineItemType = "confirmed" | "unclear" | "contradiction";

export const TBC_MARKER = "To be confirmed";

export const PROJECT_TYPE_OPTIONS: Array<{ value: ProjectType; label: string }> = [
  { value: "marketing_site", label: "Marketing Site" },
  { value: "web_app_saas", label: "Web App / SaaS" },
  { value: "ecommerce", label: "E-Commerce" },
  { value: "ui_ux_design", label: "UI/UX Design" },
  { value: "mobile_app", label: "Mobile App" },
  { value: "general", label: "General Digital Project" },
];

export interface VerifiedSpan {
  message_id: string;
  start: number;
  end: number;
  verified_quote: string;
  match_tier: MatchTier;
}

export interface MessageRecord {
  message_id: string;
  index: number;
  role: MessageRole;
  raw_text: string;
  redacted: boolean;
  created_at: string;
}

export interface PIIFinding {
  pii_type: PIIType;
  start: number;
  end: number;
  placeholder: string;
  preview: string;
}

export interface VagueTermHit {
  term: string;
  matched_text: string;
  start: number;
  end: number;
  message_id: string;
  ambiguity_type: string;
  what_client_may_mean: string;
  builder_risk: string;
  decision_to_clarify: string;
}

export interface ConfirmedItem {
  id: string;
  rubric_key: string | null;
  category: string;
  statement: string;
  span: VerifiedSpan;
  diff_status?: DiffStatus | null;
}

export interface UnclearItem {
  id: string;
  rubric_key: string | null;
  topic: string;
  ambiguity_type: string;
  why_unclear: string;
  builder_risk: string;
  span: VerifiedSpan;
  diff_status?: DiffStatus | null;
}

export interface MissingItem {
  id: string;
  rubric_key: string;
  topic: string;
  why_missing_matters: string;
  diff_status?: DiffStatus | null;
}

export interface ContradictionItem {
  id: string;
  topic: string;
  explanation: string;
  span_a: VerifiedSpan;
  span_b: VerifiedSpan;
}

export interface QuarantinedItem {
  item_type: QuarantineItemType;
  statement_or_topic: string;
  attempted_quote: string;
  reason: string;
}

export type PriorityTier = "critical" | "high" | "medium" | "low";

export interface ImpactScores {
  scope: number;
  cost: number;
  timeline: number;
  blocker: number;
  complexity?: number | null;
}

export interface ImpactExplanations {
  cost: string;
  timeline: string;
  complexity: string;
}

export interface ClarificationQuestion {
  id: string;
  rubric_key: string | null;
  question_friendly: string;
  question_concise: string;
  question_formal: string;
  why_it_matters: string;
  impact_scores: ImpactScores;
  priority_score: number;
  priority_tier?: PriorityTier | null;
  impact_explanations?: ImpactExplanations | null;
  selected: boolean;
}

export interface BriefField {
  key: string;
  label: string;
  value: string;
  is_tbc: boolean;
  source_item_ids: string[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  status: "confirmed" | "tbc";
  checked: boolean;
  source_item_id: string | null;
}

export interface EditableBrief {
  project_title: string;
  project_type: ProjectType;
  fields: BriefField[];
  deliverables_checklist: ChecklistItem[];
  notes: string;
  updated_at: string;
}

export interface VersionDiffSummary {
  from_version: number;
  to_version: number;
  resolved_count: number;
  contradicted_count: number;
  still_open_count: number;
  added_count: number;
  summary_notes: string[];
}

export interface AnalysisVersion {
  version: number;
  created_at: string;
  is_project_request: boolean;
  non_project_reason: string | null;
  project_type: ProjectType;
  project_type_label: string;
  project_type_overridden: boolean;
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  contradictions: ContradictionItem[];
  quarantined: QuarantinedItem[];
  vague_terms: VagueTermHit[];
  questions: ClarificationQuestion[];
  diff: VersionDiffSummary | null;
}

export interface AIDisclosure {
  draft_notice: string;
  provider_notice: string;
  retention_notice: string;
}

export interface SessionMetadata {
  session_id: string;
  created_at: string;
  updated_at: string;
  latest_version: number;
  message_count: number;
  project_type: ProjectType;
  ephemeral: boolean;
  pii_redacted: boolean;
}

export interface SessionResponse {
  session_id: string;
  ephemeral: boolean;
  metadata: SessionMetadata;
  messages: MessageRecord[];
  versions: AnalysisVersion[];
  brief: EditableBrief;
  pii_findings: PIIFinding[];
  ai_disclosure: AIDisclosure;
}

export interface AnalyzeRequest {
  raw_text: string;
  project_type_override?: ProjectType | null;
  mask_pii?: boolean;
  ephemeral?: boolean;
}

export interface PatchBriefRequest {
  project_title?: string;
  fields?: BriefField[];
  deliverables_checklist?: ChecklistItem[];
  notes?: string;
}

export interface ReconcileRequest {
  reply_text: string;
  mask_pii?: boolean;
}

export interface ReclassifyRequest {
  project_type: ProjectType;
}

export interface DeleteSessionResponse {
  session_id: string;
  deleted: boolean;
  deleted_objects: number;
}

/* Client-side persistence, settings & profile types */

export interface LocalHistoryRecord {
  record_id: string;
  session_id: string;
  title: string;
  project_type: ProjectType;
  project_type_label: string;
  message_preview: string;
  confirmed_count: number;
  unclear_count: number;
  missing_count: number;
  latest_version: number;
  created_at: string;
  updated_at: string;
  session: SessionResponse;
}

export interface AppSettings {
  theme: "light" | "dark" | "system";
  default_tone: QuestionTone;
  auto_mask_pii: boolean;
  default_ephemeral: boolean;
}

export interface UserProfile {
  uid: string;
  username?: string;
  display_name: string;
  email: string;
  photoURL?: string;
  bio: string;
  role_craft: string;
  default_signature: string;
  updated_at: string;
}

export interface ActiveHighlight {
  message_id: string;
  start: number;
  end: number;
  kind: "confirmed" | "unclear" | "contradiction";
  item_id?: string;
}

/* Community types */

export type ReactionType = "like" | "insightful" | "helpful" | "agree";

export type PostCategory =
  | "general"
  | "brief_review"
  | "scoping_tip"
  | "question"
  | "showcase";

export const POST_CATEGORY_OPTIONS: Array<{ value: PostCategory; label: string }> = [
  { value: "general", label: "General" },
  { value: "brief_review", label: "Brief Review" },
  { value: "scoping_tip", label: "Scoping Tip" },
  { value: "question", label: "Question" },
  { value: "showcase", label: "Showcase" },
];

export const REACTION_OPTIONS: Array<{ type: ReactionType; label: string }> = [
  { type: "like", label: "Like" },
  { type: "insightful", label: "Insightful" },
  { type: "helpful", label: "Helpful" },
  { type: "agree", label: "Agree" },
];

export type SocialPlatform =
  | "github"
  | "linkedin"
  | "website"
  | "x"
  | "dribbble"
  | "other";

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  label?: string;
  url: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  role?: string;
  organization?: string;
  codeUrl?: string;
  hostedUrl?: string;
  description: string;
  techStack?: string;
}

export interface WorkExperienceItem {
  id: string;
  title: string;
  company: string;
  location?: string;
  startDate: string;
  endDate?: string;
  current?: boolean;
  description: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  startDate: string;
  endDate?: string;
  grade?: string;
  description?: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  issueDate?: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  description?: string;
}

export interface CommunityProfile {
  uid: string;
  username: string;
  displayName: string;
  photoURL?: string;
  bio: string;
  roleCraft: string;
  organization?: string;
  location?: string;
  socialLinks: SocialLinkItem[];
  projects: ProjectItem[];
  workExperience: WorkExperienceItem[];
  education: EducationItem[];
  certifications: CertificationItem[];
  deactivated?: boolean;
  deactivatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReactionCounts {
  like: number;
  insightful: number;
  helpful: number;
  agree: number;
}

export interface CommunityPost {
  id: string;
  authorUid: string;
  authorUsername: string;
  authorDisplayName: string;
  authorRoleCraft?: string;
  title?: string;
  content: string;
  category: PostCategory;
  reactionCounts: ReactionCounts;
  totalReactions: number;
  repliesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityReply {
  id: string;
  postId: string;
  parentReplyId: string | null;
  rootReplyId: string | null;
  replyToUsername: string | null;
  depth: number;
  authorUid: string;
  authorUsername: string;
  authorDisplayName: string;
  content: string;
  isDeleted: boolean;
  likesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReplyTreeNode extends CommunityReply {
  children: ReplyTreeNode[];
}

export interface FollowRecord {
  id: string;
  followerUid: string;
  targetUid: string;
  followerUsername: string;
  targetUsername: string;
  createdAt: string;
}

export interface ConversationParticipantInfo {
  username: string;
  displayName: string;
}

export interface ConversationRecord {
  id: string;
  participants: [string, string];
  participantMap: Record<string, ConversationParticipantInfo>;
  lastMessageText: string;
  lastMessageSenderUid: string;
  lastMessageAt: string | null;
  readAt: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface DirectMessageRecord {
  id: string;
  senderUid: string;
  senderUsername: string;
  text: string;
  createdAt: string;
}
