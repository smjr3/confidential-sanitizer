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
 * Convert per-window entities to absolute offsets and drop duplicates from the
 * overlaps. Each window owns the span up to the middle of its overlap with the
 * next window; an entity is kept only by the window that owns its start. An
 * entity cut by a window edge therefore always starts in the neighbour's span,
 * where the neighbour sees it whole. Overlapping same-label leftovers are joined.
 */
export function mergeChunkEntities(chunks: Chunk[], perChunk: NerEntity[][]): Array<NerEntity & { offset: number }> {
  const kept: NerEntity[] = [];
  chunks.forEach((chunk, index) => {
    const ownFrom = index === 0 ? chunk.start : Math.floor((chunk.start + chunks[index - 1].end) / 2);
    const next = chunks[index + 1];
    const ownTo = next ? Math.floor((next.start + chunk.end) / 2) : chunk.end;
    for (const item of perChunk[index] ?? []) {
      if (!Number.isInteger(item.start) || !Number.isInteger(item.end)) continue;
      const start = chunk.start + item.start!;
      const end = chunk.start + item.end!;
      if (start < ownFrom || start >= ownTo) continue;
      kept.push({ ...item, start, end });
    }
  });
  kept.sort((a, b) => a.start! - b.start! || b.end! - a.end!);
  const merged: NerEntity[] = [];
  for (const item of kept) {
    const previous = merged.at(-1);
    if (previous && previous.entity_group === item.entity_group && item.start! < previous.end!) {
      previous.end = Math.max(previous.end!, item.end!);
      previous.score = Math.max(previous.score ?? 0, item.score ?? 0);
    } else merged.push({ ...item });
  }
  return merged.map(item => ({ ...item, offset: 0 }));
}
