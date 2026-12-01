export function luhn(value: string): boolean {
  const digits = value.replace(/[ -]/g, '');
  if (!/^\d{13,19}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  for (let i = digits.length - 1, step = 0; i >= 0; i--, step++) {
    let n = Number(digits[i]);
    if (step % 2) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}
export function myNumber(value: string): boolean {
  const digits = value.replace(/[ -]/g, '');
  if (!/^\d{12}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 10; i >= 0; i--) sum += Number(digits[i]) * (2 + (10 - i) % 6);
  const remainder = sum % 11;
  return Number(digits[11]) === (remainder <= 1 ? 0 : 11 - remainder);
}
export function corporateId(value: string): boolean {
  const digits = value.replace(/[ -]/g, '');
  if (!/^\d{13}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 12; i >= 1; i--) sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 2);
  return Number(digits[0]) === 9 - (sum % 9);
}
export function ipv4(value: string): boolean {
  const parts = value.split('.');
  return parts.length === 4 && parts.every(p => /^\d{1,3}$/.test(p) && Number(p) <= 255 && (p.length === 1 || p[0] !== '0'));
}
/** IPv6 text form (RFC 4291 §2.2), with an optional /prefix. Rejects the bare unspecified address "::". */
export function ipv6(value: string): boolean {
  const [address, prefix, ...rest] = value.split('/');
  if (rest.length || (prefix !== undefined && !(/^\d{1,3}$/.test(prefix) && Number(prefix) <= 128))) return false;
  const halves = address.split('::');
  if (halves.length > 2 || address === '::') return false;
  const parts = halves.flatMap(h => h ? h.split(':') : []);
  const tail = parts.at(-1) ?? '';
  const v4 = tail.includes('.');
  if (v4 && !ipv4(tail)) return false;
  if (!parts.slice(0, v4 ? -1 : undefined).every(p => /^[0-9A-Fa-f]{1,4}$/.test(p))) return false;
  const groups = parts.length + (v4 ? 1 : 0);
  return halves.length === 2 ? groups <= 7 : groups === 8;
}
