import { describe, it, expect } from 'vitest';
import { detectRules } from '../src/detection/regex';
import { anonymize } from '../src/anonymize';
import { score } from './fixtures/rule-eval';
import { challengeCorpus, devCorpus, holdoutCorpus, negativeCorpus, trapCorpus } from './fixtures/rule-eval-corpus';

const found = (text: string) => detectRules(text).map(c => `${c.category}:${c.text}`);

describe('rule-only detection rate (no AI)', () => {
  // Before context rules: dev 4/48, holdout 2/26, challenge 1/29 were masked.
  it.each([
    ['dev', devCorpus, 0.95],
    ['holdout', holdoutCorpus, 0.9],
    ['challenge', challengeCorpus, 0.85],
  ] as const)('masks most annotated spans in the %s set', (_name, corpus, minimum) => {
    const result = score(corpus);
    expect(result.hit / result.gold).toBeGreaterThanOrEqual(minimum);
    expect(result.falsePositive).toBe(0);
  });
  it('adds nothing to ordinary business text', () => {
    expect(score(negativeCorpus).extra).toEqual([]);
    expect(score(trapCorpus).extra).toEqual(['FACILITY:東京支社', 'FACILITY:大阪支社']);
  });
});

describe('context rules', () => {
  it('finds names from honorifics, titles, full names and self-introductions', () => {
    expect(found('株式会社北辰テクノの高橋です。山本様、鈴木一郎さん、加藤課長、佐藤 健一')).toEqual([
      'ORG:株式会社北辰テクノ', 'PERSON:高橋', 'PERSON:山本', 'PERSON:鈴木一郎', 'PERSON:加藤', 'PERSON:佐藤 健一',
    ]);
    expect(found('青柳さんとエミリー・ブラウンさん、John Smith氏')).toEqual(['PERSON:青柳', 'PERSON:エミリー・ブラウン', 'PERSON:John Smith']);
  });
  it('finds organizations by legal form, affix and 御中', () => {
    expect(found('三和フーズ株式会社と（株）東邦エンジニアリング、丸星商事、Acme Corporation')).toEqual([
      'ORG:三和フーズ株式会社', 'ORG:（株）東邦エンジニアリング', 'ORG:丸星商事', 'ORG:Acme Corporation',
    ]);
    expect(found('株式会社グリーンリーフ 御中')).toEqual(['ORG:株式会社グリーンリーフ']);
  });
  it('reads labelled values up to the next label or note', () => {
    expect(found('作成者：木村 拓也　承認者：林 真理子')).toEqual(['PERSON:木村 拓也', 'PERSON:林 真理子']);
    expect(found('申請者 山口 翔太（社員番号 A102938）')).toEqual(['PERSON:山口 翔太', 'OTHER:A102938']);
    expect(found('会社名: 青葉システム開発\n住所：東京都港区芝浦3-4-1')).toEqual(['ORG:青葉システム開発', 'LOCATION:東京都港区芝浦3-4-1']);
  });
  it('keeps hiragana given names after a person label', () => {
    expect(found('氏名：田中みなみ')).toEqual(['PERSON:田中みなみ']);
    expect(found('氏名：山田 さくら')).toEqual(['PERSON:山田 さくら']);
  });
  it('finds credentials with a label or a known shape', () => {
    expect(found('パスワード: Xk9#mPq2vL')).toEqual(['OTHER:Xk9#mPq2vL']);
    expect(found('Password: Ab9(cdEF)xy')).toEqual(['OTHER:Ab9(cdEF)xy']);
    expect(found('key AKIAIOSFODNN7EXAMPLE')).toEqual(['OTHER:AKIAIOSFODNN7EXAMPLE']);
    expect(found('パスワードは定期的に変更してください。トークンはGitに入れない。Secret `NPM_TOKEN`')).toEqual([]);
  });
  it('masks every occurrence of a detected name, including the surname alone', () => {
    expect(anonymize('氏名：山口 翔太\n山口が対応します。', detectRules('氏名：山口 翔太\n山口が対応します。')))
      .toBe('氏名：<PERSON_01>\n<PERSON_02>が対応します。');
  });
  it('does not treat place names, generic words or 仕様 as names', () => {
    expect(found('千葉の工場と中野駅、根本から見直す仕様、皆さん、お客様、営業部長')).toEqual([]);
  });
  it('keeps long input fast', () => {
    const text = 'お世話になっております。株式会社北辰テクノの高橋です。佐藤 健一様にご確認ください。\n'.repeat(2000);
    const start = performance.now();
    detectRules(text);
    expect(performance.now() - start).toBeLessThan(3000);
  });
  it('strips repeated overlapping titles in linear time', () => {
    // 代表取締役社長 is one title or 代表取締役 + 社長; a repeated regex group backtracks exponentially.
    const start = performance.now();
    detectRules('代表取締役社長'.repeat(200) + '文');
    detectRules('株式会社A' + '代表取締役社長'.repeat(200) + '文');
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
