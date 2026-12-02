import { candidate, type Candidate, type Category } from '../types';
import { selectNonOverlapping } from '../overlap';
import { corporateId, ipv4, ipv6, luhn, myNumber } from '../validators';
import { detectContext } from '../context';

interface Rule { category: Category; pattern: RegExp; valid?: (value: string, context: string) => boolean; }
const H = '[0-9A-Fa-f]{1,4}';
const V4 = '(?:\\d{1,3}\\.){3}\\d{1,3}';
// Full or compressed IPv6 (optionally with an embedded IPv4 tail or a /prefix); group counts are checked by ipv6().
const IPV6 = new RegExp(
  `(?<![\\w.])(?<!(?<!\\w)${H}:|::)(?:(?:${H}:){6}${V4}|(?:${H}:){7}${H}|(?:${H}(?::${H}){0,6})?::(?:(?:${H}:){0,5}${V4}|${H}(?::${H}){0,6})?)(?:\\/\\d{1,3})?(?!\\w|\\.\\d|:[0-9A-Fa-f:])`,
  'g');
const rules: Rule[] = [
  { category: 'URL', pattern: /(?:https?|ftp|sftp|ssh|postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqps?|jdbc:[a-z]+):\/\/[^\s<>"'）]+/gi },
  { category: 'EMAIL', pattern: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi },
  { category: 'IP', pattern: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, valid: ipv4 },
  { category: 'IP', pattern: IPV6, valid: ipv6 },
  { category: 'MYNUMBER', pattern: /(?<!\d)(?:\d{12}|\d{4}[ -]\d{4}[ -]\d{4})(?!\d)/g, valid: myNumber },
  // T + 13 digits is the invoice registration number (適格請求書発行事業者登録番号).
  { category: 'CORPORATE_ID', pattern: /(?<!\d)(?:(?<![A-Za-z])T)?\d{13}(?!\d)/g, valid: value => corporateId(value.replace(/^T/,'')) },
  { category: 'CREDIT_CARD', pattern: /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g, valid: (value) => /^(?:3[47]|4|5[1-5]|6(?:011|5))/.test(value.replace(/[ -]/g,'')) && luhn(value) },
  { category: 'PHONE', pattern: /(?<![\d.])(?:0\d{1,4}[-‐‑]?\d{1,4}[-‐‑]?\d{4})(?!\d)/g, valid: (value) => { const n=value.replace(/\D/g,''); return n.length >= 10 && n.length <= 11 && n[0] === '0'; } },
  // 03(1234)5678 / 03（1234）5678
  { category: 'PHONE', pattern: /(?<![\d.])0\d{1,4}[(（]\d{1,4}[)）]\d{4}(?!\d)/g, valid: (value) => { const n=value.replace(/\D/g,''); return n.length >= 10 && n.length <= 11; } },
  // +81-90-1234-5678 / +81 3 1234 5678
  { category: 'PHONE', pattern: /\+81[- ]?\(?0?\d{1,4}\)?[- ]?\d{1,4}[- ]?\d{4}(?!\d)/g, valid: (value) => { const n=value.replace(/\D/g,'').replace(/^810?/,''); return n.length >= 9 && n.length <= 10; } },
  { category: 'POSTAL', pattern: /(?:〒\s*)?(?<!\d)\d{3}-\d{4}(?!\d)/g },
  { category: 'LOCATION', pattern: /(?:北海道|東京都|京都府|大阪府|[一-龥]{2,3}県)(?:[一-龥ぁ-んァ-ヶ\d０-９-]{2,30})(?:\d+(?:丁目|番地|番|号|-\d+)+)/g },
  { category: 'HOST', pattern: /\b[a-zA-Z][a-zA-Z0-9-]{1,62}(?:\.[a-zA-Z0-9-]{1,63})+\.(?:local|internal|corp)\b/g },
  { category: 'DOMAIN', pattern: /\b(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}\b/g },
  // Upper-case names such as DB_HOST or APP_ENV are configuration keys, not hosts.
  { category: 'HOST', pattern: /\b(?:srv|server|host|db|app|web|node)[-_][a-zA-Z0-9][a-zA-Z0-9_-]{1,40}\b/gi, valid: value => !/^[A-Z0-9_]+$/.test(value) },
];

// Rule additions live here; avoid collecting client-specific identifiers in source code.
const DASHES = /[\u2010-\u2015\u2212\u30FC\uFF70]/;
/**
 * Fold full-width alphanumerics and identifier symbols (＠．－＿％＋：／) to half-width,
 * keeping brackets and punctuation such as ）、！ as delimiters, and dash-like characters between digits to '-'.
 * Every replacement is one UTF-16 unit for one, so offsets stay identical and candidates keep the original surface text.
 */
export function detectionView(text: string): string {
  const folded = text.replace(/[０-９Ａ-Ｚａ-ｚ＠．－＿％＋：／]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  let out = '';
  for (let i = 0; i < folded.length; i++) {
    const c = folded[i];
    out += DASHES.test(c) && /\d/.test(folded[i-1] ?? '') && /\d/.test(folded[i+1] ?? '') ? '-' : c;
  }
  return out;
}
/** detectionView plus the ideographic space folded to a plain space; used by built-in rules only. */
export function ruleView(text: string): string {
  return detectionView(text).replace(/\u3000/g,' ');
}
export function detectRules(text: string, extraRules: Rule[] = []): Candidate[] {
  const found: Candidate[] = [];
  const view = ruleView(text);
  for (const rule of [...rules, ...extraRules]) {
    for (const match of view.matchAll(rule.pattern)) {
      const value = match[0];
      if (rule.valid && !rule.valid(value, view)) continue;
      found.push(candidate(text, match.index, match.index + value.length, rule.category, 'rule'));
    }
  }
  found.push(...detectContext(text, view));
  // A URL or email contains a domain; present only the most specific rule.
  return selectNonOverlapping(found.sort((a,b)=>(b.end-b.start)-(a.end-a.start)))
    .sort((a,b)=>a.start-b.start);
}
