import type { NerEntity } from './index';

export interface Chunk { start: number; end: number; }
export const CHUNK_SIZE = 400;
export const CHUNK_OVERLAP = 100;

/**
 * Split text into windows of at most `size` characters that overlap by `overlap`
 * characters, so a name cut at one window edge is seen whole by the neighbour.
 * Window ends still prefer sentence or line breaks, as before.
 */
export function planChunks(text: string, size = CHUNK_SIZE, overlap = CHUNK_OVERLAP): Chunk[] {
  const chunks: Chunk[] = [];
  const minLength = Math.floor(size / 2);
  for (let start = 0; start < text.length;) {
    let end = Math.min(start + size, text.length);
    if (end < text.length) {
      const boundary = Math.max(text.lastIndexOf('。', end - 1), text.lastIndexOf('\n', end - 1));
      if (boundary + 1 > start + minLength) end = boundary + 1;
    }
    chunks.push({ start, end });
    if (end >= text.length) break;
    // end - start >= size / 2 > overlap keeps the scan moving forward.
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}

/**
 * Convert per-window entities to absolute offsets and reconcile the overlaps.
 * A detection touching an inner window edge may be cut, so it is dropped when a
 * detection from another window that does not touch an edge overlaps it. The
 * remaining same-label detections that overlap are joined, which also removes
 * duplicates seen by both windows of an overlap.
 */
export function mergeChunkEntities(chunks: Chunk[], perChunk: NerEntity[][]): Array<NerEntity & { offset: number }> {
  const textEnd = chunks.at(-1)?.end ?? 0;
  const all: Array<NerEntity & { cut: boolean }> = [];
  chunks.forEach((chunk, index) => {
    for (const item of perChunk[index] ?? []) {
      if (!Number.isInteger(item.start) || !Number.isInteger(item.end)) continue;
      const start = chunk.start + item.start!;
      const end = chunk.start + item.end!;
      const cut = (start === chunk.start && chunk.start > 0) || (end === chunk.end && chunk.end < textEnd);
      all.push({ ...item, start, end, cut });
    }
  });
  const whole = all.filter(item => !item.cut);
  const kept = all.filter(item => !item.cut || !whole.some(w => w.start! < item.end! && item.start! < w.end!));
  kept.sort((a, b) => a.start! - b.start! || b.end! - a.end!);
  const merged: NerEntity[] = [];
  for (const { cut: _cut, ...item } of kept) {
    const previous = [...merged].reverse().find(m => m.entity_group === item.entity_group);
    if (previous && item.start! < previous.end!) {
      previous.end = Math.max(previous.end!, item.end!);
      previous.score = Math.max(previous.score ?? 0, item.score ?? 0);
    } else merged.push(item);
  }
  return merged.map(item => ({ ...item, offset: 0 }));
}
