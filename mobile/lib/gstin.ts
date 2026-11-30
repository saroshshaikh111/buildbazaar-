// lib/gstin.js — GSTIN format + checksum check (no network). Shared by web and server.
// 15 chars: 2-digit state code, 10-char PAN, entity no., 'Z', check char.
const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function normalizeGstin(v: unknown) {
    return String(v || '').toUpperCase().replace(/\s+/g, '');
}

// Returns '' if valid, otherwise a short error message.
export function gstinError(v: unknown) {
    const g = normalizeGstin(v);
    if (!g) return '';
    if (g.length !== 15) return 'GST number must be 15 characters.';
    if (!PATTERN.test(g)) return 'This does not look like a GST number.';
    let sum = 0;
    for (let i = 0; i < 14; i++) {
        const p = CHARS.indexOf(g[i]) * (i % 2 ? 2 : 1);
        sum += Math.floor(p / 36) + (p % 36);
    }
    const check = CHARS[(36 - (sum % 36)) % 36];
    if (check !== g[14]) return 'GST number has a typo (check digit is wrong).';
    return '';
}
