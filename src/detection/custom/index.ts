import { t } from '../../content/text';
import { MAX_LENGTH } from '../../security/policy';
import { detectionView } from '../regex';
import { CATEGORIES, candidate, type Candidate, type Category } from '../types';

/** 'term' is an exact phrase; 'regex' is a JavaScript regular expression matched like the built-in rules. */
export type CustomRuleKind = 'term' | 'regex';
export interface CustomRule { kind: CustomRuleKind; pattern: string; category: Category }

export const CUSTOM_RULES_FORMAT = 'confidential-sanitizer-rules-v1';
export const MAX_CUSTOM_RULES = 500;
export const MAX_PATTERN_LENGTH = 200;
export const MAX_RULES_FILE_BYTES = 512 * 1024;
const MAX_MATCHES = 20_000;

/** Returns an error message for an invalid rule, or null when the rule can be used. */
export function ruleError(rule: CustomRule): string | null {
  if (rule.kind !== 'term' && rule.kind !== 'regex') return t('custom.invalidKind');
  if (!CATEGORIES.includes(rule.category)) return t('custom.invalidCategory');
  if (typeof rule.pattern !== 'string' || !rule.pattern.trim()) return t('custom.empty');
  if (rule.pattern.length > MAX_PATTERN_LENGTH) return t('custom.tooLong', { max: MAX_PATTERN_LENGTH });
  if (rule.kind === 'term') return null;
  let re: RegExp;
  try { re = new RegExp(rule.pattern, 'g'); } catch { return t('custom.badRegex'); }
  if (re.test('')) return t('custom.emptyMatch');
  return null;
}

export function sameRule(a: CustomRule, b: CustomRule): boolean {
  return a.kind === b.kind && a.pattern === b.pattern;
}

/** Validated, compiled rules. Rules are only held in memory; persistence is an explicit file export. */
export class CustomRuleSet {
  readonly rules: readonly CustomRule[];
  private compiled: { rule: CustomRule; re?: RegExp }[];
  constructor(rules: readonly CustomRule[] = []) {
    if (rules.length > MAX_CUSTOM_RULES) throw new Error(t('custom.tooMany', { max: MAX_CUSTOM_RULES }));
    const unique: CustomRule[] = [];
    for (const rule of rules) {
      const error = ruleError(rule);
      if (error) throw new Error(t('custom.ruleInvalid', { pattern: String(rule.pattern).slice(0, 40), reason: error }));
      if (!unique.some(item => sameRule(item, rule))) unique.push({ kind: rule.kind, pattern: rule.pattern, category: rule.category });
    }
    this.rules = unique;
    this.compiled = unique.map(rule => ({ rule, re: rule.kind === 'regex' ? new RegExp(rule.pattern, 'g') : undefined }));
  }
  get size(): number { return this.rules.length; }
  with(rule: CustomRule): CustomRuleSet { return new CustomRuleSet([...this.rules, rule]); }
  without(index: number): CustomRuleSet { return new CustomRuleSet(this.rules.filter((_, i) => i !== index)); }

  find(text: string): Candidate[] {
    if (!this.compiled.length || !text) return [];
    if (text.length > MAX_LENGTH) throw new Error(t('import.textLarge', { max: MAX_LENGTH }));
    const view = detectionView(text);
    const found: Candidate[] = [];
    const push = (start: number, end: number, category: Category) => {
      if (found.length >= MAX_MATCHES) throw new Error(t('custom.tooManyMatches'));
      found.push(candidate(text, start, end, category, 'custom'));
    };
    for (const { rule, re } of this.compiled) {
      if (!re) {
        // Exact phrase, case and width sensitive, like the replacement list.
        for (let from = text.indexOf(rule.pattern); from >= 0; from = text.indexOf(rule.pattern, from + rule.pattern.length)) {
          push(from, from + rule.pattern.length, rule.category);
        }
        continue;
      }
      re.lastIndex = 0;
      for (const match of view.matchAll(re)) {
        if (!match[0]) continue;
        push(match.index, match.index + match[0].length, rule.category);
      }
    }
    return found;
  }
}

export function rulesToJson(rules: readonly CustomRule[]): string {
  return `${JSON.stringify({ format: CUSTOM_RULES_FORMAT, rules: rules.map(({ kind, pattern, category }) => ({ kind, pattern, category })) }, null, 2)}\n`;
}

export function parseRulesJson(text: string): CustomRule[] {
  let data: unknown;
  try { data = JSON.parse(text.replace(/^﻿/, '')); } catch { throw new Error(t('custom.fileInvalid')); }
  const body = data as { format?: unknown; rules?: unknown };
  if (!body || typeof body !== 'object' || body.format !== CUSTOM_RULES_FORMAT || !Array.isArray(body.rules)) throw new Error(t('custom.fileInvalid'));
  return body.rules.map(item => {
    const row = (item ?? {}) as Record<string, unknown>;
    return { kind: row.kind, pattern: row.pattern, category: row.category } as CustomRule;
  });
}
