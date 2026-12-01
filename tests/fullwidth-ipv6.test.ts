import { describe, it, expect } from 'vitest';
import { detectRules, detectionView } from '../src/detection/regex';
import { ipv6 } from '../src/detection/validators';
import { anonymize } from '../src/anonymize';
import { mappingRows } from '../src/anonymize/report';

const found = (text: string, category: string) => detectRules(text).filter(c => c.category === category).map(c => c.text);

describe('full-width digits and dashes', () => {
  it.each([
    ['PHONE', '０９０‐１２３４‐５６７８'],
    ['PHONE', '０３－１２３４－５６７８'],
    ['PHONE', '０９０ー１２３４ー５６７８'],
    ['PHONE', '090−1234−5678'],
    ['POSTAL', '１００－０００１'],
    ['IP', '１９２．１６８．０．１'],
    ['EMAIL', 'ｔｅｓｔ＠ｅｘａｍｐｌｅ．ｃｏｍ'],
    ['MYNUMBER', '１２３４５６７８９０１８'],
  ] as const)('detects %s written as %s and keeps the original surface text', (category, value) => {
    const text = `連絡先：${value}。`;
    const hit = detectRules(text).find(c => c.category === category);
    expect(hit?.text).toBe(value);
    expect(text.slice(hit!.start, hit!.end)).toBe(value);
  });
  it('keeps offsets identical and leaves non-digit long vowels alone', () => {
    const text = 'コーヒー ０９０ー１２３４ー５６７８ ＡＢＣ';
    const view = detectionView(text);
    expect(view.length).toBe(text.length);
    expect(view).toBe('コーヒー 090-1234-5678 ABC');
  });
  it('keeps full-width brackets as URL delimiters', () => {
    const text = '参照（https://example.com）を確認。電話０９０‐１２３４‐５６７８';
    expect(found(text, 'URL')).toEqual(['https://example.com']);
    expect(found(text, 'PHONE')).toEqual(['０９０‐１２３４‐５６７８']);
  });
  it('restores the full-width original from the mapping', () => {
    const text = '電話は０９０‐１２３４‐５６７８です';
    const out = anonymize(text, detectRules(text));
    expect(out).toBe('電話は<PHONE_01>です');
    const rows = mappingRows(detectRules(text));
    expect(rows.map(r => r.original)).toContain('０９０‐１２３４‐５６７８');
  });
});

describe('IPv6', () => {
  it.each([
    '2001:db8::1', 'fe80::1ff:fe23:4567:890a', '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
    '::1', '::ffff:192.168.0.1', '2001:db8::/32', 'FE80::ABCD',
  ])('detects %s', value => {
    expect(found(`アドレス ${value} を使用`, 'IP')).toEqual([value]);
  });
  it('detects after a label colon and before sentence punctuation', () => {
    expect(found('IPv6:2001:db8::10。', 'IP')).toEqual(['2001:db8::10']);
    expect(found('IP：２００１：ｄｂ８：：１', 'IP')).toEqual(['２００１：ｄｂ８：：１']);
  });
  it.each(['12:30:45', '00:1a:2b:3c:4d:5e', 'std::cout', '1:2:3:4:5:6:7:8:9', '2001:db8::1::2'])('ignores %s', value => {
    expect(found(`値 ${value} です`, 'IP')).toEqual([]);
  });
  it('validates group counts and prefixes', () => {
    expect(ipv6('1:2:3:4:5:6:7:8')).toBe(true);
    expect(ipv6('1:2:3:4:5:6:7')).toBe(false);
    expect(ipv6('1:2:3:4:5:6:7::')).toBe(true);
    expect(ipv6('::')).toBe(false);
    expect(ipv6('2001:db8::/129')).toBe(false);
    expect(ipv6('::ffff:999.0.0.1')).toBe(false);
  });
  it('keeps IPv4 detection unchanged', () => {
    expect(found('10.20.1.10', 'IP')).toEqual(['10.20.1.10']);
  });
});
