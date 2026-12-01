import { describe, expect, it } from 'vitest';
import { mergeChunkEntities, planChunks } from '../src/detection/ner/chunks';
import { mapNerEntities, type NerEntity } from '../src/detection/ner';

// Stub NER (no model): reports each known name that appears whole in the segment,
// and also a cut piece when a name is split by the segment edge, as a real model might.
function fakeNer(segment: string, names: string[]): NerEntity[] {
  const found: NerEntity[] = [];
  for (const name of names) {
    for (let at = segment.indexOf(name); at >= 0; at = segment.indexOf(name, at + 1))
      found.push({ entity_group: 'PER', start: at, end: at + name.length, score: .9 });
    for (let cut = 1; cut < name.length; cut++) {
      if (segment.startsWith(name.slice(cut))) found.push({ entity_group: 'PER', start: 0, end: name.length - cut, score: .5 });
      if (segment.endsWith(name.slice(0, cut))) found.push({ entity_group: 'PER', start: segment.length - cut, end: segment.length, score: .5 });
    }
  }
  return found;
}
function analyze(text: string, names: string[]) {
  const chunks = planChunks(text);
  const merged = mergeChunkEntities(chunks, chunks.map(c => fakeNer(text.slice(c.start, c.end), names)));
  return merged.flatMap(item => mapNerEntities(text, [item], item.offset));
}

describe('NER chunk overlap', () => {
  it('covers the whole text with bounded, overlapping, forward-moving windows', () => {
    const text = ('あ'.repeat(250) + '。\n').repeat(10);
    const chunks = planChunks(text);
    expect(chunks[0].start).toBe(0);
    expect(chunks.at(-1)!.end).toBe(text.length);
    for (const [i, c] of chunks.entries()) {
      expect(c.end - c.start).toBeLessThanOrEqual(400);
      if (i) { expect(c.start).toBeLessThan(chunks[i - 1].end); expect(c.start).toBeGreaterThan(chunks[i - 1].start); }
    }
    expect(planChunks('')).toEqual([]);
    expect(planChunks('短い文')).toEqual([{ start: 0, end: 3 }]);
  });

  it('finds a name split by the 400-character edge exactly once and whole', () => {
    for (const shift of [396, 398, 399, 400, 401]) {
      const text = 'あ'.repeat(shift) + '山田太郎' + 'い'.repeat(500);
      const found = analyze(text, ['山田太郎']);
      expect(found.map(c => [c.start, c.text])).toEqual([[shift, '山田太郎']]);
    }
  });

  it('keeps every repeated name once across many windows', () => {
    const text = Array.from({ length: 30 }, (_, i) => `${'う'.repeat(40 + i)}株式会社青空`).join('');
    const found = analyze(text, ['株式会社青空']);
    expect(found).toHaveLength(30);
    expect(new Set(found.map(c => c.start)).size).toBe(30);
    expect(found.every(c => c.text === '株式会社青空')).toBe(true);
  });

  it('joins overlapping pieces of the same label and keeps different labels apart', () => {
    const chunks = [{ start: 0, end: 10 }];
    const merged = mergeChunkEntities(chunks, [[
      { entity_group: 'PER', start: 2, end: 5, score: .4 },
      { entity_group: 'PER', start: 4, end: 7, score: .8 },
      { entity_group: 'ORG', start: 6, end: 9, score: .7 }
    ]]);
    expect(merged.map(e => [e.entity_group, e.start, e.end, e.score])).toEqual([['PER', 2, 7, .8], ['ORG', 6, 9, .7]]);
  });
});

describe('NER chunk overlap with long entities', () => {
  it('keeps the whole detection of an entity longer than half the overlap', () => {
    const name = '株式会社' + 'え'.repeat(66);
    for (const shift of [330, 360, 380, 395, 640 - 300]) {
      const text = 'あ'.repeat(shift) + name + 'い'.repeat(600);
      const found = analyze(text, [name]);
      expect(found.map(c => [c.start, c.end])).toEqual([[shift, shift + name.length]]);
    }
  });
});
