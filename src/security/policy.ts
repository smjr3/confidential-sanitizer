/** Maximum characters for the source text and the restore input. */
export const MAX_LENGTH = 300_000;
/** Replacement-list CSV limits, scaled with MAX_LENGTH (15x the original 20,000-character design). */
export const MAX_CSV_MB = 30;
export const MAX_CSV_BYTES = MAX_CSV_MB * 1024 * 1024;
export const MAX_CSV_ROWS = 75_000;
/** Upper bound on total pattern characters, so a pathological list cannot freeze the page. */
export const MAX_PATTERN_CHARS = 3_000_000;
/** Upper bound on trie steps per scan (worst case is text length x longest pattern); 100 per character is ample for real lists. */
export const MAX_SCAN_STEPS = 30_000_000;
/** Formats a limit for display, e.g. 300000 -> "300,000". */
export const formatLimit = (value: number): string => value.toLocaleString('ja-JP');
