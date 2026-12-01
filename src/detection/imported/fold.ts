/**
 * Matching key for replacement lists: absorbs full-width/half-width and upper/lower case differences.
 * - Full-width ASCII (！-～) and the ideographic space fold to half-width ASCII.
 * - ASCII letters fold to lower case.
 * - Half-width katakana fold to full-width, joining a following ﾞ/ﾟ (ｶﾞ → ガ).
 * starts[k] is the offset in the source of folded unit k; starts[folded.length] is source.length,
 * so a match folded[a..b) maps back to source[starts[a]..starts[b]) and candidates keep the original surface text.
 */
export function foldForMatch(source: string): { folded: string; starts: number[] } {
  let folded = '';
  const starts: number[] = [];
  for (let i = 0; i < source.length;) {
    const code = source.charCodeAt(i);
    let out: string, width = 1;
    if (code >= 0xFF01 && code <= 0xFF5E) out = String.fromCharCode(code - 0xFEE0);
    else if (code === 0x3000) out = ' ';
    else if (code >= 0xFF61 && code <= 0xFF9F) {
      const mark = source.charCodeAt(i + 1);
      const joined = mark === 0xFF9E || mark === 0xFF9F ? source.slice(i, i + 2).normalize('NFKC') : '';
      if (joined.length === 1) { out = joined; width = 2; }
      else out = source[i].normalize('NFKC');
    } else out = source[i];
    if (out.length === 1) {
      const c = out.charCodeAt(0);
      if (c >= 0x41 && c <= 0x5A) out = String.fromCharCode(c + 32);
    }
    for (let k = 0; k < out.length; k++) { folded += out[k]; starts.push(i); }
    i += width;
  }
  starts.push(source.length);
  return { folded, starts };
}
