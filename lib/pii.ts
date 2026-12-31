import type { PIIFinding, PIIType } from "@/lib/types";

const EMAIL_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
const API_KEY_RE =
  /\b(?:sk-[a-zA-Z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{16,})\b/g;
const PHONE_RE =
  /(?<!\w)(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]\d{3,5}(?:[\s.-]\d{2,4})?(?!\w)|(?<!\w)\+\d{10,14}(?!\w)/g;

const PRIORITY: Record<PIIType, number> = {
  api_key: 3,
  email: 2,
  phone: 1,
};

const LABEL_MAP: Record<PIIType, string> = {
  email: "EMAIL",
  phone: "PHONE",
  api_key: "API_KEY",
};

function buildPreview(value: string, type: PIIType): string {
  if (type === "email" && value.includes("@")) {
    const [local, domain] = value.split("@");
    return `${local.slice(0, 2)}***@${domain}`;
  }
  if (type === "api_key") {
    return `${value.slice(0, 5)}...${value.slice(-3)}`;
  }
  return `${value.slice(0, 4)}***${value.slice(-2)}`;
}

export function scanClientPii(text: string): PIIFinding[] {
  const candidates: Array<{ start: number; end: number; pii_type: PIIType; raw: string }> = [];

  for (const m of text.matchAll(EMAIL_RE)) {
    if (m.index === undefined) continue;
    candidates.push({ start: m.index, end: m.index + m[0].length, pii_type: "email", raw: m[0] });
  }
  for (const m of text.matchAll(API_KEY_RE)) {
    if (m.index === undefined) continue;
    candidates.push({ start: m.index, end: m.index + m[0].length, pii_type: "api_key", raw: m[0] });
  }
  for (const m of text.matchAll(PHONE_RE)) {
    if (m.index === undefined) continue;
    const digits = m[0].replace(/\D/g, "");
    if (digits.length >= 10 && digits.length <= 15) {
      candidates.push({ start: m.index, end: m.index + m[0].length, pii_type: "phone", raw: m[0] });
    }
  }

  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (PRIORITY[a.pii_type] !== PRIORITY[b.pii_type]) {
      return PRIORITY[b.pii_type] - PRIORITY[a.pii_type];
    }
    return b.end - b.start - (a.end - a.start);
  });

  const accepted: typeof candidates = [];
  let lastEnd = -1;
  for (const c of candidates) {
    if (c.start < lastEnd) continue;
    accepted.push(c);
    lastEnd = c.end;
  }

  const counters: Record<PIIType, number> = { email: 0, phone: 0, api_key: 0 };
  return accepted.map((item) => {
    counters[item.pii_type] += 1;
    return {
      pii_type: item.pii_type,
      start: item.start,
      end: item.end,
      placeholder: `[${LABEL_MAP[item.pii_type]}_${counters[item.pii_type]}]`,
      preview: buildPreview(item.raw, item.pii_type),
    };
  });
}

export function maskClientPii(text: string): { masked: string; findings: PIIFinding[] } {
  const findings = scanClientPii(text);
  if (findings.length === 0) return { masked: text, findings: [] };

  let cursor = 0;
  const parts: string[] = [];
  for (const f of findings) {
    parts.push(text.slice(cursor, f.start));
    parts.push(f.placeholder);
    cursor = f.end;
  }
  parts.push(text.slice(cursor));
  return { masked: parts.join(""), findings };
}
