import type {
  ClarificationQuestion,
  ImpactExplanations,
  PriorityTier,
  QuestionTone,
  SessionResponse,
} from "@/lib/types";

export function pickQuestionText(q: ClarificationQuestion, tone: QuestionTone): string {
  if (tone === "concise") return q.question_concise;
  if (tone === "formal") return q.question_formal;
  return q.question_friendly;
}

export function getComplexityScore(q: ClarificationQuestion): number {
  const raw = q.impact_scores.complexity;
  if (typeof raw === "number" && raw >= 1 && raw <= 5) return Math.round(raw);
  return Math.max(1, Math.min(5, Math.round((q.impact_scores.scope + q.impact_scores.blocker) / 2)));
}

export function getPriorityTier(q: ClarificationQuestion): PriorityTier {
  if (
    q.priority_tier === "critical" ||
    q.priority_tier === "high" ||
    q.priority_tier === "medium" ||
    q.priority_tier === "low"
  ) {
    return q.priority_tier;
  }
  if (q.priority_score >= 4.0) return "critical";
  if (q.priority_score >= 3.2) return "high";
  if (q.priority_score >= 2.4) return "medium";
  return "low";
}

function levelLabel(value: number): string {
  if (value >= 4) return "High";
  if (value === 3) return "Moderate";
  return "Low";
}

export function getImpactExplanations(q: ClarificationQuestion): ImpactExplanations {
  const provided = q.impact_explanations;
  const complexityVal = getComplexityScore(q);
  const hint = q.why_it_matters.trim().replace(/\.$/, "");
  const suffix = hint ? ` (${hint})` : "";
  return {
    cost:
      provided?.cost?.trim() ||
      `${levelLabel(q.impact_scores.cost)} cost risk: leaving this open can trigger rework or unbilled scope expansion${suffix}.`,
    timeline:
      provided?.timeline?.trim() ||
      `${levelLabel(q.impact_scores.timeline)} timeline risk: delays sign-off and can push delivery milestones back.`,
    complexity:
      provided?.complexity?.trim() ||
      `${levelLabel(complexityVal)} technical complexity risk: affects architecture, integrations, or implementation effort.`,
  };
}

function getSelectedQuestions(
  session: SessionResponse,
  selectedIds: Set<string>
): ClarificationQuestion[] {
  const latest = session.versions[session.versions.length - 1];
  if (!latest) return [];
  return latest.questions.filter((q) => selectedIds.has(q.id));
}

function appendSignature(body: string, signature?: string): string {
  const clean = signature?.trim();
  if (!clean) return body;
  return `${body}\n\n${clean}`;
}

export function formatEmailCopy(
  session: SessionResponse,
  tone: QuestionTone,
  selectedQuestionIds: Set<string>,
  signature?: string,
  includeImpactNotes = false
): string {
  const questions = getSelectedQuestions(session, selectedQuestionIds);
  const title = session.brief.project_title || "your project";
  const confirmedLines = session.brief.fields
    .filter((f) => !f.is_tbc)
    .map((f) => `- ${f.label}: ${f.value}`);

  const opening =
    tone === "formal"
      ? `Subject: Clarification questions for ${title}\n\nHello,\n\nThank you for sharing the details for ${title}. Before preparing a firm scope and timeline, could you please clarify the items below?`
      : tone === "concise"
      ? `Subject: Quick questions — ${title}\n\nHi,\n\nThanks for reaching out about ${title}. A few quick questions before I quote:`
      : `Subject: A few quick questions on ${title}\n\nHi there,\n\nThanks so much for sending over the details for ${title}. To make sure we quote accurately and avoid any surprises, could you clarify a few quick things?`;

  const confirmedBlock =
    confirmedLines.length > 0
      ? `\n\nWhat I have noted so far:\n${confirmedLines.join("\n")}`
      : "";

  const questionBlock =
    questions.length > 0
      ? `\n\nQuestions to confirm:\n${questions
          .map((q, idx) => {
            const base = `${idx + 1}. ${pickQuestionText(q, tone)}`;
            if (!includeImpactNotes) return base;
            const tier = getPriorityTier(q).toUpperCase();
            return `${base}\n   Why it matters (${tier}): ${q.why_it_matters}`;
          })
          .join("\n")}`
      : "";

  const closing =
    tone === "formal"
      ? "\n\nAny details left open will remain marked as To be confirmed until agreed. Once confirmed, I will send a finalized scope and estimate."
      : tone === "concise"
      ? "\n\nHappy to share a clear quote once these are confirmed."
      : "\n\nFeel free to reply inline — anything still open stays marked as To be confirmed until we lock it in together.";

  return appendSignature(`${opening}${confirmedBlock}${questionBlock}${closing}`, signature);
}

export function formatWhatsAppCopy(
  session: SessionResponse,
  tone: QuestionTone,
  selectedQuestionIds: Set<string>,
  signature?: string,
  includeImpactNotes = false
): string {
  const questions = getSelectedQuestions(session, selectedQuestionIds);
  const title = session.brief.project_title || "the project";

  const intro =
    tone === "formal"
      ? `Hello — following up on *${title}*. Could you confirm these points before I prepare the scope?`
      : tone === "concise"
      ? `Quick questions for *${title}* before I quote:`
      : `Hey! Thanks for sharing the details on *${title}*. Just a few quick questions so we scope this cleanly:`;

  const lines = questions.map((q, idx) => {
    const base = `${idx + 1}. ${pickQuestionText(q, tone)}`;
    if (!includeImpactNotes) return base;
    return `${base} _(affects: cost/timeline/complexity — ${q.why_it_matters})_`;
  });
  const body = `${intro}\n\n${lines.join("\n")}`;
  return appendSignature(body, signature);
}

export function formatMarkdownBrief(
  session: SessionResponse,
  tone: QuestionTone,
  selectedQuestionIds: Set<string>,
  includeImpactNotes = false
): string {
  const latest = session.versions[session.versions.length - 1];
  const questions = getSelectedQuestions(session, selectedQuestionIds);

  const fields = session.brief.fields.map(
    (f) => `- **${f.label}:** ${f.is_tbc ? "To be confirmed" : f.value}`
  );
  const checklist = session.brief.deliverables_checklist.map((item) => {
    const box = item.checked ? "x" : " ";
    const status = item.status === "tbc" ? " _(To be confirmed)_" : "";
    return `- [${box}] ${item.text}${status}`;
  });
  const questionLines = questions.map((q, idx) => {
    const tier = getPriorityTier(q);
    const base = `${idx + 1}. **[${tier.toUpperCase()}]** ${pickQuestionText(q, tone)} _(Priority ${q.priority_score.toFixed(2)})_`;
    if (!includeImpactNotes) return base;
    const exp = getImpactExplanations(q);
    return [
      base,
      `   - **Cost:** ${exp.cost}`,
      `   - **Timeline:** ${exp.timeline}`,
      `   - **Technical Complexity:** ${exp.complexity}`,
    ].join("\n");
  });

  const sections = [
    `# ${session.brief.project_title}`,
    "",
    `- **Project Type:** ${latest?.project_type_label ?? session.brief.project_type}`,
    `- **Revision:** v${latest?.version ?? 1}`,
    `- **Notice:** AI-assisted draft — verified quotes only; unresolved items marked To be confirmed.`,
    "",
    "## Confirmed-Only Brief",
    ...fields,
    "",
    "## Deliverables Checklist",
    ...checklist,
  ];

  if (session.brief.notes.trim()) {
    sections.push("", "## Notes", session.brief.notes.trim());
  }

  if (questionLines.length > 0) {
    sections.push("", "## Prioritized Clarification Questions", ...questionLines);
  }

  return sections.join("\n");
}
