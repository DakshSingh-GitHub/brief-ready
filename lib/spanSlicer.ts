export type HighlightKind = "confirmed" | "unclear" | "contradiction";

export interface SpanDescriptor {
  start: number;
  end: number;
  kind: HighlightKind;
  item_id: string;
}

export interface TextSegment {
  text: string;
  start: number;
  end: number;
  highlight: SpanDescriptor | null;
}

const KIND_PRIORITY: Record<HighlightKind, number> = {
  contradiction: 3,
  unclear: 2,
  confirmed: 1,
};

/**
 * Slices text using Unicode code-point indices matching Python `str[start:end]`
 * so Hinglish, curly quotes, and multi-byte emoji never split surrogate pairs.
 */
export function buildTextSegments(rawText: string, spans: SpanDescriptor[]): TextSegment[] {
  if (!rawText) return [];

  const chars = Array.from(rawText);
  const total = chars.length;

  const valid = spans
    .filter((s) => s.start >= 0 && s.end > s.start && s.start < total)
    .map((s) => ({ ...s, end: Math.min(s.end, total) }))
    .sort((a, b) => {
      if (a.start !== b.start) return a.start - b.start;
      if (KIND_PRIORITY[a.kind] !== KIND_PRIORITY[b.kind]) {
        return KIND_PRIORITY[b.kind] - KIND_PRIORITY[a.kind];
      }
      return b.end - b.start - (a.end - a.start);
    });

  // Resolve overlaps deterministically by keeping highest-priority span
  const nonOverlapping: SpanDescriptor[] = [];
  for (const s of valid) {
    const overlaps = nonOverlapping.some((kept) => !(s.end <= kept.start || s.start >= kept.end));
    if (!overlaps) {
      nonOverlapping.push(s);
      continue;
    }
    // If current span has strictly higher priority than every overlapping span, replace them
    const conflicts = nonOverlapping.filter((kept) => !(s.end <= kept.start || s.start >= kept.end));
    if (conflicts.every((c) => KIND_PRIORITY[s.kind] > KIND_PRIORITY[c.kind])) {
      for (const c of conflicts) {
        const idx = nonOverlapping.indexOf(c);
        if (idx !== -1) nonOverlapping.splice(idx, 1);
      }
      nonOverlapping.push(s);
    }
  }

  nonOverlapping.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const sp of nonOverlapping) {
    if (sp.start > cursor) {
      segments.push({
        text: chars.slice(cursor, sp.start).join(""),
        start: cursor,
        end: sp.start,
        highlight: null,
      });
    }
    segments.push({
      text: chars.slice(sp.start, sp.end).join(""),
      start: sp.start,
      end: sp.end,
      highlight: sp,
    });
    cursor = sp.end;
  }

  if (cursor < total) {
    segments.push({
      text: chars.slice(cursor, total).join(""),
      start: cursor,
      end: total,
      highlight: null,
    });
  }

  return segments;
}
