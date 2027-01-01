// ZIP-Archive lesen und schreiben, ohne Zusatzbibliothek. Geschrieben wird unverdichtet.
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** { 'ordner/name': Text oder Uint8Array } → Uint8Array */
export function machZip(dateien, zeit = new Date()) {
  const teile = [], zentral = [], enc = new TextEncoder(), uhr = (zeit.getHours() << 11) | (zeit.getMinutes() << 5) | (zeit.getSeconds() >> 1), tag = ((zeit.getFullYear() - 1980) << 9) | ((zeit.getMonth() + 1) << 5) | zeit.getDate(); let ab = 0;
  for (const [n, d] of Object.entries(dateien)) {
    const name = enc.encode(n), roh = typeof d === 'string' ? enc.encode(d) : d, k = new DataView(new ArrayBuffer(26)); [20, 0x0800, 0, uhr, tag].forEach((x, i) => k.setUint16(i * 2, x, true)); k.setUint32(10, crc(roh), true); k.setUint32(14, roh.length, true); k.setUint32(18, roh.length, true); k.setUint16(22, name.length, true);
    const kopf = new Uint8Array(k.buffer), mitte = new Uint8Array(46 + name.length), m = new DataView(mitte.buffer); m.setUint32(0, 0x02014b50, true); m.setUint16(4, 20, true); mitte.set(kopf, 6); m.setUint32(42, ab, true); mitte.set(name, 46); zentral.push(mitte);
    teile.push(Uint8Array.of(0x50, 0x4b, 3, 4), kopf, name, roh); ab += 30 + name.length + roh.length;
  }
  const laenge = zentral.reduce((s, z) => s + z.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, zentral.length, true); e.setUint16(10, zentral.length, true); e.setUint32(12, laenge, true); e.setUint32(16, ab, true);
  const aus = new Uint8Array(ab + laenge + 22); let p = 0; for (const t of [...teile, ...zentral, new Uint8Array(e.buffer)]) { aus.set(t, p); p += t.length; } return aus;
}
/** Archiv → Map: Name → Funktion, die den Inhalt als Uint8Array liefert */
export function liesZip(puffer) {
  const b = puffer instanceof Uint8Array ? puffer : new Uint8Array(puffer), v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Map(); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Das ist kein ZIP-Archiv oder es ist unvollständig.');
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const art = v.getUint16(p + 10, true), n = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), ab = v.getUint32(p + 42, true), name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl)).replaceAll('\\', '/');
    if (!name.endsWith('/')) out.set(name, async () => { const s = ab + 30 + v.getUint16(ab + 26, true) + v.getUint16(ab + 28, true), roh = b.slice(s, s + n); return art === 0 ? roh : new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); });
    p += 46 + nl + xl + cl;
  }
  return out;
}
