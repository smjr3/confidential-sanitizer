import { detectRules } from '../../src/detection/regex';
import type { Candidate } from '../../src/detection/types';

export interface Span { start: number; end: number; category: string; text: string }
/** Parse ⟦CATEGORY:text⟧ marks; MAYBE spans are returned separately. */
export function parseMarked(marked: string): { text: string; gold: Span[]; maybe: Span[] } {
  const gold: Span[] = [], maybe: Span[] = [];
  let text = '', cursor = 0;
  for (const m of marked.matchAll(/⟦([A-Z_]+):([^⟧]+)⟧/g)) {
    text += marked.slice(cursor, m.index);
    const span = { start: text.length, end: text.length + m[2].length, category: m[1], text: m[2] };
    (m[1] === 'MAYBE' ? maybe : gold).push(span);
    text += m[2];
    cursor = m.index + m[0].length;
  }
  return { text: text + marked.slice(cursor), gold, maybe };
}

export type Outcome = 'exact' | 'covered' | 'partial' | 'missed';
export interface GoldResult extends Span { outcome: Outcome; categoryOk: boolean; merged: boolean }
export interface DocResult { gold: GoldResult[]; falsePositive: Candidate[] }

const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end;

/**
 * exact: one candidate with the same span. covered: every character is masked but the
 * boundaries differ (often a candidate joined with a neighbour). partial: some characters
 * stay readable. merged: the covering candidate also swallows another gold span, so two
 * entities share one placeholder.
 */
export function evaluate(marked: string, detect: (text: string) => Candidate[] = detectRules): DocResult {
  const { text, gold, maybe } = parseMarked(marked);
  const found = detect(text);
  const results = gold.map((g): GoldResult => {
    const hits = found.filter(c => overlaps(c, g));
    let masked = 0;
    for (let i = g.start; i < g.end; i++) if (found.some(c => c.start <= i && i < c.end)) masked++;
    const outcome: Outcome = hits.some(c => c.start === g.start && c.end === g.end) ? 'exact'
      : masked === g.end - g.start ? 'covered' : masked > 0 ? 'partial' : 'missed';
    const merged = hits.some(c => gold.some(o => o !== g && overlaps(c, o)));
    return { ...g, outcome, categoryOk: hits.some(c => c.category === g.category), merged };
  });
  const falsePositive = found.filter(c => !gold.some(g => overlaps(c, g)) && !maybe.some(g => overlaps(c, g)));
  return { gold: results, falsePositive };
}
