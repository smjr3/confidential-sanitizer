import { detectRules } from '../../src/detection/regex';
import type { Candidate } from '../../src/detection/types';

export interface Gold { start: number; end: number; category: string; text: string }
export function parseGold(marked: string): { text: string; gold: Gold[] } {
  const gold: Gold[] = [];
  let text = '';
  let cursor = 0;
  for (const match of marked.matchAll(/⟦([A-Z_]+):([^⟧]+)⟧/g)) {
    text += marked.slice(cursor, match.index);
    gold.push({ start: text.length, end: text.length + match[2].length, category: match[1], text: match[2] });
    text += match[2];
    cursor = match.index + match[0].length;
  }
  return { text: text + marked.slice(cursor), gold };
}
const covered = (g: Gold, found: Candidate[]) => {
  for (let i = g.start; i < g.end; i++) if (!found.some(c => c.start <= i && i < c.end)) return false;
  return true;
};
export interface Score { gold: number; hit: number; sameCategory: number; candidates: number; falsePositive: number; missed: string[]; extra: string[] }
export function score(corpus: string[], detect: (text: string) => Candidate[] = detectRules): Score {
  const result: Score = { gold: 0, hit: 0, sameCategory: 0, candidates: 0, falsePositive: 0, missed: [], extra: [] };
  for (const marked of corpus) {
    const { text, gold } = parseGold(marked);
    const found = detect(text);
    result.gold += gold.length;
    result.candidates += found.length;
    for (const g of gold) {
      if (!covered(g, found)) { result.missed.push(`${g.category}:${g.text}`); continue; }
      result.hit++;
      if (found.some(c => c.start < g.end && g.start < c.end && c.category === g.category)) result.sameCategory++;
    }
    for (const c of found) if (!gold.some(g => c.start < g.end && g.start < c.end)) { result.falsePositive++; result.extra.push(`${c.category}:${c.text}`); }
  }
  return result;
}
