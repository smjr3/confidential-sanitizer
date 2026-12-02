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

describe('boundary, notation and credential fixes (2026-12-02)', () => {
  it('splits a company and the person after an organization label', () => {
    expect(found('取引先：株式会社サンプル商事 鈴木 一郎 様')).toEqual(['ORG:株式会社サンプル商事', 'PERSON:鈴木 一郎']);
    expect(found('委託先：ブルーバードシステムズ株式会社 藤堂様')).toEqual(['ORG:ブルーバードシステムズ株式会社', 'PERSON:藤堂']);
    expect(found('会社名: Acme Trading')).toEqual(['ORG:Acme Trading']);
  });
  it('skips a department in front of a labelled name', () => {
    expect(found('報告者：情報システム部 村井 聡')).toEqual(['PERSON:村井 聡']);
    expect(found('担当者：システム部 宇佐美 直')).toEqual(['PERSON:宇佐美 直']);
  });
  it('keeps hiragana words at the start of company names', () => {
    expect(found('有限会社まるやま酒店（丸山社長）')).toEqual(['ORG:有限会社まるやま酒店', 'PERSON:丸山']);
    expect(found('みずなみ銀行 渋谷支店、ひまわり信用組合向け')).toEqual(['ORG:みずなみ銀行', 'FACILITY:渋谷支店', 'ORG:ひまわり信用組合']);
    expect(found('株式会社とは何か')).toEqual([]);
  });
  it('reads full-width letters, digits and spaces like half-width ones', () => {
    expect(found('Ｓａｍｐｌｅ Ｓｈｏｊｉ株式会社')).toEqual(['ORG:Ｓａｍｐｌｅ Ｓｈｏｊｉ株式会社']);
    expect(found('Ｎｏｒｔｈｗｉｎｄ Ｔｒａｄｅｒｓ Ｉｎｃ．')).toEqual(['ORG:Ｎｏｒｔｈｗｉｎｄ Ｔｒａｄｅｒｓ Ｉｎｃ．']);
    expect(found('カード 4111　1111　1111　1111')).toEqual(['CREDIT_CARD:4111　1111　1111　1111']);
    expect(found('トークン：ｘｏｘｂ－１２３４５６７８９０－ａｂｃｄｅｆｇｈｉｊ')).toEqual(['OTHER:ｘｏｘｂ－１２３４５６７８９０－ａｂｃｄｅｆｇｈｉｊ']);
  });
  it('finds phone numbers with parentheses or a country code', () => {
    expect(found('TEL 03(6789)1234 / ０３（３２１０）９８７６ / +81-90-2222-3333 / +81 3 1234 5678')).toEqual([
      'PHONE:03(6789)1234', 'PHONE:０３（３２１０）９８７６', 'PHONE:+81-90-2222-3333', 'PHONE:+81 3 1234 5678',
    ]);
  });
  it('finds account names, passwords and IDs in chat and .env style', () => {
    expect(found('user: test_admin / pass: Hanami#2026')).toEqual(['OTHER:test_admin', 'OTHER:Hanami#2026']);
    expect(found('DB_USER=minerva_app\nADMIN_PASSWORD=Zx8-Lm4q')).toEqual(['OTHER:minerva_app', 'OTHER:Zx8-Lm4q']);
    expect(found('運転免許証番号：301234567890 基礎年金番号：1234-567890')).toEqual(['OTHER:301234567890', 'OTHER:1234-567890']);
    expect(found('生年月日：1988年4月12日')).toEqual(['OTHER:1988年4月12日']);
    expect(found('普通 7654321')).toEqual(['OTHER:7654321']);
    expect(found('postgres://app:secret@10.0.5.21:5432/db')).toEqual(['URL:postgres://app:secret@10.0.5.21:5432/db']);
  });
  it('finds the invoice registration number', () => {
    expect(found('登録番号：T6012345678901')).toEqual(['CORPORATE_ID:T6012345678901']);
  });
  it('does not treat upper-case configuration keys as host names', () => {
    expect(found('DB_HOST=localhost\nAPP_ENV=production\nDB_HOST_PORT=5432')).toEqual([]);
    expect(found('db-prod-02 と srv_web01')).toEqual(['HOST:db-prod-02', 'HOST:srv_web01']);
  });
});
