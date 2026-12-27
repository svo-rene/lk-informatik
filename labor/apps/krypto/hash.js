// SHA-256 nach FIPS 180-4, selbst gerechnet: crypto.subtle gibt es in der heruntergeladenen Datei nicht überall.
const prim = []; for (let n = 2; prim.length < 64; n++) if (prim.every((p) => n % p)) prim.push(n);
const nach = (x) => ((x - Math.floor(x)) * 2 ** 32) >>> 0, K = prim.map((p) => nach(Math.cbrt(p))), H0 = prim.slice(0, 8).map((p) => nach(Math.sqrt(p)));
const dreh = (x, n) => (x >>> n) | (x << (32 - n));
export function sha256(text) {
  const b = typeof text === 'string' ? new TextEncoder().encode(text) : text, l = b.length, voll = new Uint8Array(((l + 72) >> 6) << 6), d = new DataView(voll.buffer), w = new Uint32Array(64); let h = [...H0];
  voll.set(b); voll[l] = 0x80; d.setUint32(voll.length - 8, Math.floor(l / 2 ** 29)); d.setUint32(voll.length - 4, l << 3);
  for (let o = 0; o < voll.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = d.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (dreh(x, 7) ^ dreh(x, 18) ^ (x >>> 3)) + w[i - 7] + (dreh(y, 17) ^ dreh(y, 19) ^ (y >>> 10)); }
    let [a, B, c, e, f, g, j, k] = [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7]];
    for (let i = 0; i < 64; i++) { const t1 = (k + (dreh(f, 6) ^ dreh(f, 11) ^ dreh(f, 25)) + ((f & g) ^ (~f & j)) + K[i] + w[i]) | 0, t2 = ((dreh(a, 2) ^ dreh(a, 13) ^ dreh(a, 22)) + ((a & B) ^ (a & c) ^ (B & c))) | 0; k = j; j = g; g = f; f = (e + t1) | 0; e = c; c = B; B = a; a = (t1 + t2) | 0; }
    h = [a, B, c, e, f, g, j, k].map((x, i) => (x + h[i]) >>> 0);
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
