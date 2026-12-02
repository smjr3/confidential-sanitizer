import { describe, it, expect } from 'vitest';
import { realisticCorpus, realisticNegative } from './fixtures/realistic-corpus';
import { realisticHoldout, realisticHoldoutNegative } from './fixtures/realistic-holdout';
import { realisticHoldoutB } from './fixtures/realistic-holdout-b';
import { falsePositiveStress } from './fixtures/realistic-stress';
import { evaluate, parseMarked, type GoldResult } from './fixtures/realistic-eval';

// Rule-only detection (no AI) measured on fictional documents shaped like real ones.
// See docs/detection-eval.md. Raise the floors when rules improve.
// 2026-12-02 before fixes: corpus 60%, holdout 43%. After: corpus 91%, holdout 91%,
// holdout B (written after the fixes, never tuned on) 77%.
const RATE = { corpus: 0.90, holdout: 0.88, holdoutB: 0.75 };
const results = realisticCorpus.map(doc => ({ doc, ...evaluate(doc.text) }));
const gold: GoldResult[] = results.flatMap(r => r.gold);
const masked = (g: GoldResult) => g.outcome === 'exact' || g.outcome === 'covered';
const rate = (items: GoldResult[]) => items.filter(masked).length / items.length;

/** Change text outside the ⟦…⟧ marks only, so gold spans keep their meaning. */
const outside = (f: (s: string) => string) => (marked: string) =>
  marked.split(/(⟦[A-Z_]+:)/).map(part => part.startsWith('⟦') ? part : f(part)).join('');
const fullWidth = (s: string) => s.replace(/[0-9A-Za-z@.\-:]/g, c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0));
const variantRate = (transform: (marked: string) => string) =>
  rate(realisticCorpus.flatMap(doc => evaluate(transform(doc.text)).gold));

describe('realistic documents (rule-only, no AI)', () => {
  it('has a corpus large enough to mean something', () => {
    expect(realisticCorpus.length).toBeGreaterThanOrEqual(20);
    expect(gold.length).toBeGreaterThanOrEqual(200);
    for (const doc of realisticCorpus) expect(parseMarked(doc.text).text).not.toMatch(/[⟦⟧]/);
  });
  it('masks at least the measured share of spans', () => {
    expect(rate(gold)).toBeGreaterThanOrEqual(RATE.corpus);
  });
  it('generalizes to documents not used for tuning (holdout)', () => {
    const holdout = realisticHoldout.map(doc => evaluate(doc.text));
    expect(rate(holdout.flatMap(r => r.gold))).toBeGreaterThanOrEqual(RATE.holdout);
    expect(holdout.flatMap(r => r.falsePositive.map(c => c.text))).toEqual([]);
    expect(realisticHoldoutNegative.flatMap(text => evaluate(text).falsePositive.map(c => c.text))).toEqual([]);
  });
  it('keeps structured identifiers (e-mail, phone, IP, card, my number) near complete', () => {
    const structured = gold.filter(g => ['EMAIL','PHONE','IP','CREDIT_CARD','MYNUMBER'].includes(g.category));
    expect(rate(structured)).toBeGreaterThanOrEqual(0.94);
    expect(gold.filter(g => g.category === 'EMAIL').every(masked)).toBe(true);
  });
  it('generalizes to the second holdout written after the fixes', () => {
    const holdout = realisticHoldoutB.map(doc => evaluate(doc.text));
    expect(rate(holdout.flatMap(r => r.gold))).toBeGreaterThanOrEqual(RATE.holdoutB);
    expect(holdout.flatMap(r => r.falsePositive.map(c => c.text))).toEqual([]);
  });
  it('adds nothing to text written to trip the name rules', () => {
    expect(falsePositiveStress.flatMap(text => evaluate(text).falsePositive.map(c => `${c.category}:${c.text}`))).toEqual([]);
  });
  it('adds nothing to realistic text that names nobody', () => {
    expect(realisticNegative.flatMap(text => evaluate(text).falsePositive.map(c => c.text))).toEqual([]);
  });
  it('adds no false positives to annotated documents', () => {
    expect(results.flatMap(r => r.falsePositive.map(c => c.text))).toEqual([]);
  });
  it('splits a company and the person that follows it (サンプル商事 鈴木 一郎)', () => {
    const signature = evaluate('⟦ORG:株式会社サンプル商事⟧ ⟦PERSON:鈴木 一郎⟧');
    expect(signature.gold.map(g => g.outcome)).toEqual(['exact','exact']);
  });
  // Fixed 2026-12-02: the company value after a label used to take the surname, leaving 「一郎」 readable.
  it('splits a company and person after a label (取引先：サンプル商事 鈴木 一郎 様)', () => {
    const labelled = evaluate('取引先：⟦ORG:株式会社サンプル商事⟧ ⟦PERSON:鈴木 一郎⟧ 様');
    expect(labelled.gold.map(g => g.outcome)).toEqual(['exact','exact']);
  });
  it('gives the same result for CRLF line endings', () => {
    expect(variantRate(m => m.replace(/\n/g,'\r\n'))).toBe(rate(gold));
  });
  it('gives the same result for full-width alphanumerics and full-width spaces', () => {
    expect(variantRate(outside(fullWidth))).toBe(rate(gold));
    expect(variantRate(m => m.replace(/ /g,'　'))).toBe(rate(gold));
  });
});
