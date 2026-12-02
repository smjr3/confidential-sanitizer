import { describe, it, expect } from 'vitest';
import { realisticCorpus, realisticNegative } from './fixtures/realistic-corpus';
import { evaluate, parseMarked, type GoldResult } from './fixtures/realistic-eval';

// Rule-only detection (no AI) measured on fictional documents shaped like real ones.
// Numbers measured 2026-12-02 on main; see docs/detection-eval.md. Raise the floors when rules improve.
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
    expect(rate(gold)).toBeGreaterThanOrEqual(0.58);
  });
  it('keeps structured identifiers (e-mail, phone, IP, card, my number) near complete', () => {
    const structured = gold.filter(g => ['EMAIL','PHONE','IP','CREDIT_CARD','MYNUMBER'].includes(g.category));
    expect(rate(structured)).toBeGreaterThanOrEqual(0.94);
    expect(gold.filter(g => g.category === 'EMAIL').every(masked)).toBe(true);
  });
  it('adds nothing to realistic text that names nobody', () => {
    expect(realisticNegative.flatMap(text => evaluate(text).falsePositive.map(c => c.text))).toEqual([]);
  });
  it('only flags the known false positives in annotated documents', () => {
    // .env keys DB_HOST / DB_USER / DB_PASSWORD match the "db_" host-name rule (known gap).
    expect(results.flatMap(r => r.falsePositive.map(c => c.text)).sort()).toEqual(['DB_HOST','DB_PASSWORD','DB_USER']);
  });
  it('splits a company and the person that follows it (サンプル商事 鈴木 一郎)', () => {
    const signature = evaluate('⟦ORG:株式会社サンプル商事⟧ ⟦PERSON:鈴木 一郎⟧');
    expect(signature.gold.map(g => g.outcome)).toEqual(['exact','exact']);
  });
  // Known gap: after a label the company value takes one more word, so 「株式会社サンプル商事 鈴木」
  // becomes one candidate and 「一郎」 stays readable. Flip to it() when fixed.
  it.fails('splits a company and person after a label (取引先：サンプル商事 鈴木 一郎 様)', () => {
    const labelled = evaluate('取引先：⟦ORG:株式会社サンプル商事⟧ ⟦PERSON:鈴木 一郎⟧ 様');
    expect(labelled.gold.map(g => g.outcome)).toEqual(['exact','exact']);
  });
  it('gives the same result for CRLF line endings', () => {
    expect(variantRate(m => m.replace(/\n/g,'\r\n'))).toBe(rate(gold));
  });
  it('records the known drop for full-width alphanumerics and full-width spaces', () => {
    // Known gaps: full-width English company names, credentials and spaced numbers are missed.
    expect(variantRate(outside(fullWidth))).toBeGreaterThanOrEqual(0.55);
    expect(variantRate(m => m.replace(/ /g,'　'))).toBeGreaterThanOrEqual(0.56);
  });
});
