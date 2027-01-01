// Rechnen für die App „Verschlüsseln“, ohne Oberfläche. Zahlen für RSA und Diffie-Hellman sind BigInt.
import { sha256 } from './hash.js';
import { findeFremd, sagFremd, zeichenName } from '../../js/fremdzeichen.js';

export const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const mod = (a, n) => ((a % n) + n) % n;
/** Großbuchstaben, Umlaute ausgeschrieben */
export const gross = (t) => String(t).toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ẞ|ß/g, 'SS').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const nurAbc = (t) => gross(t).replace(/[^A-Z]/g, '');
const nr = (c) => ABC.indexOf(c);
const aufzaehlen = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : l[0]);
/** Sagt, dass Ziffern bei Verfahren fehlen, die nur Buchstaben kennen, sonst '' */
export const ziffernWeg = (t, rat = '') => { const z = [...new Set(String(t).match(/\d/g) ?? [])]; return z.length ? `${z.length > 1 ? `Die Ziffern ${aufzaehlen(z)} wurden` : `Die Ziffer ${z[0]} wurde`} weggelassen: Hier gehen nur Buchstaben${rat}.` : ''; };
/** Was am Schlüsselwort nicht zählt, als Satz, sonst '' */
function wortHinweis(wort) { const w = String(wort), fremd = findeFremd(w, ['unsichtbar']); if (fremd) return sagFremd(fremd); const weg = [...new Set([...w.replace(/[\p{L}\p{M}\s]/gu, '')])]; return weg.length ? `Im Schlüsselwort zählen nur Buchstaben. Nicht beachtet: ${weg.map(zeichenName).join(', ')}. Benutzt wird ${nurAbc(w)}.` : ''; }
/** Warum das Schlüsselwort nicht geht */
const keinWort = (wort) => (String(wort).trim() ? `„${String(wort).trim()}“ enthält keine Buchstaben. Das Schlüsselwort besteht aus Buchstaben.` : 'Gib ein Schlüsselwort ein.');

export const leer = () => ({
  offen: 'caesar',
  caesar: { ent: false, text: '', schluessel: '3' }, vigenere: { ent: false, text: '', schluessel: '' }, ersetzung: { ent: false, text: '', schluessel: '' }, zaun: { ent: false, text: '', schluessel: '3' }, spalten: { ent: false, text: '', schluessel: '', fuell: true },
  xor: { ent: false, text: '', schluessel: '' }, aes: { ent: false, text: '7E', schluessel: 'A5', modus: 'ECB', iv: '3C' },
  rsa: { p: '3', q: '11', e: '3', ent: false, text: 'INFO', code: 'abc' }, dh: { p: '23', g: '5', a: '6', b: '15' },
  hash: { text: '', text2: '', salz: '' }, signatur: { text: '', p: '61', q: '53', e: '17', angekommen: '', signatur: '' },
  knacken: { text: '', art: 'caesar', schluessel: '', laenge: 3, tausch: {}, n: '143', e: '7' },
});
export const voll = (s) => { const l = leer(), n = { ...l, ...structuredClone(s ?? {}) }; for (const k of Object.keys(l)) if (typeof l[k] === 'object') n[k] = { ...l[k], ...n[k] }; return n; };

// ---------------------------------------------------------------- Klassische Verfahren
/** Schlüssel eines Cäsar: Zahl oder Buchstabe (A = 0) */
export const caesarZahl = (k) => { const t = String(k).trim(); return /^[A-Za-z]$/.test(t) ? nr(t.toUpperCase()) : /^[-+]?\d+$/.test(t) ? mod(+t, 26) : null; };
export const caesar = (t, k, ent) => [...gross(t)].map((c) => (nr(c) < 0 ? c : ABC[mod(nr(c) + (ent ? -k : k), 26)])).join('');
export function vigenere(t, schluessel, ent) { const k = nurAbc(schluessel); if (!k) return gross(t); let i = 0; return [...gross(t)].map((c) => (nr(c) < 0 ? c : ABC[mod(nr(c) + (ent ? -1 : 1) * nr(k[i++ % k.length]), 26)])).join(''); }
/** Geheimalphabet: erst das Schlüsselwort ohne doppelte Buchstaben, dann der Rest */
export const alphabet = (wort) => [...new Set(nurAbc(wort) + ABC)].join('');
export const ersetze = (t, wort, ent) => { const g = alphabet(wort); return [...gross(t)].map((c) => (nr(c) < 0 ? c : ent ? ABC[g.indexOf(c)] : g[nr(c)])).join(''); };
/** Zickzack: für jede Stelle die Schiene */
export const schienen = (l, n) => Array.from({ length: l }, (_, i) => { if (n < 2) return 0; const m = 2 * n - 2, r = i % m; return r < n ? r : m - r; });
function umordnen(t, folge, ent) { if (!ent) return folge.map((i) => t[i]).join(''); const o = []; folge.forEach((i, k) => { o[i] = t[k]; }); return o.join(''); }
export const zaunFolge = (l, n) => { const s = schienen(l, n); return Array.from({ length: n }, (_, z) => s.flatMap((x, i) => (x === z ? [i] : []))).flat(); };
export const zaun = (t, n, ent) => { const x = nurAbc(t); return umordnen(x, zaunFolge(x.length, n), ent); };
/** Reihenfolge der Spalten: Wort nach Alphabet. Eine Zahl mit ein oder zwei Stellen heißt „so viele Spalten der Reihe nach“ (höchstens 20).
 *  Zahlen mit Leerzeichen oder Komma und Ziffernfolgen ab drei Stellen geben die Reihenfolge selbst an. */
export function spaltenOrdnung(schluessel) {
  const t = String(schluessel).trim(); if (/^\d{1,2}$/.test(t)) return +t <= 20 ? Array.from({ length: +t }, (_, i) => i) : [];
  const k = /^[\d\s,]+$/.test(t) ? (/[\s,]/.test(t) ? t.split(/[\s,]+/).filter(Boolean).map(Number) : [...t].map(Number)) : [...nurAbc(t)]; return k.map((c, i) => [c, i]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])).map((x) => x[1]);
}
export const spaltenText = (t, b, fuell) => { const x = nurAbc(t); return fuell && b ? x.padEnd(Math.ceil(x.length / b) * b, 'X') : x; };
export const spaltenFolge = (l, o) => o.flatMap((s) => { const r = []; for (let i = s; i < l; i += o.length) r.push(i); return r; });
export function spalten(t, schluessel, ent, fuell) { const o = spaltenOrdnung(schluessel); if (!o.length) return nurAbc(t); const x = ent ? nurAbc(t) : spaltenText(t, o.length, fuell); return umordnen(x, spaltenFolge(x.length, o), ent); }

// ---------------------------------------------------------------- XOR und Mini-AES
export const bytes = (t) => [...new TextEncoder().encode(t)];
export const hex = (b) => b.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ');
export function liesHex(t) { const x = String(t).replace(/[\s,;]+/g, ''); return /^([\da-f]{2})*$/i.test(x) ? x.match(/../g)?.map((y) => parseInt(y, 16)) ?? [] : null; }
export const bin = (x, n = 8) => x.toString(2).padStart(n, '0');
export const textAus = (b) => new TextDecoder().decode(new Uint8Array(b));
export const xor = (b, k) => (k.length ? b.map((x, i) => x ^ k[i % k.length]) : b);
/** S-Box wie im Kursthema 8.7 */
export const SBOX = [14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7];
const tausch = (x) => ((x & 15) << 4) | (x >> 4), ersetz = (x, s) => (s[x >> 4] << 4) | s[x & 15], INV = SBOX.map((_, i) => SBOX.indexOf(i));
/** Alle Zwischenschritte je Byte */
export function miniAes(b, k, { ent = false, modus = 'ECB', iv = 0 } = {}) {
  let vor = iv; return b.map((x) => {
    if (!ent) { const v = modus === 'CBC' ? vor : null, m = v === null ? x : x ^ v, s = ersetz(m, SBOX), p = tausch(s), c = p ^ k; vor = c; return { ein: x, vor: v, m, s, p, aus: c }; }
    const p = x ^ k, s = tausch(p), m = ersetz(s, INV), v = modus === 'CBC' ? vor : null; vor = x; return { ein: x, vor: v, m, s, p, aus: v === null ? m : m ^ v };
  });
}

// ---------------------------------------------------------------- Zahlentheorie
export const zahl = (t) => (/^\s*\d{1,40}\s*$/.test(String(t)) ? BigInt(String(t).trim()) : null);
/** { fehler, feld } für das erste Feld, in dem keine Zahl steht */
function zahlFehler(z, felder) { const k = felder.find((x) => zahl(z[x]) === null); if (!k) return null; const t = String(z[k] ?? '').trim(); return { feld: k, fehler: !t ? `Gib für ${k} eine ganze Zahl ein.` : /^\d{41,}$/.test(t) ? `${k} hat mehr als 40 Stellen. So große Zahlen nimmt das Feld nicht an.` : `${k}: „${t}“ geht nicht. Hier gehört eine ganze Zahl ab 0 hin, nur aus Ziffern.` }; }
export function potenz(b, e, n) { let r = 1n % n; b %= n; for (; e > 0n; e >>= 1n) { if (e & 1n) r = r * b % n; b = b * b % n; } return r; }
export const ggT = (a, b) => (b ? ggT(b, a % b) : a);
export const istPrim = (n) => { if (n < 2n) return false; for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) { if (n === p) return true; if (n % p === 0n) return false; } let d = n - 1n, s = 0; while (!(d & 1n)) { d >>= 1n; s++; } for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) { let x = potenz(a, d, n); if (x === 1n || x === n - 1n) continue; let j = false; for (let i = 1; i < s && !j; i++) { x = x * x % n; j = x === n - 1n; } if (!j) return false; } return true; };
/** Erweiterter Euklid für e·d mod phi = 1: Zeilen { a, b, q, r, x, y } mit ggT = a·x + b·y */
export function euklid(phi, e) { const z = []; let a = phi, b = e; while (b) { z.push({ a, b, q: a / b, r: a % b }); [a, b] = [b, a % b]; } let x = 1n, y = 0n; const letzte = { a, b: 0n, q: null, r: null, x, y }; for (let i = z.length - 1; i >= 0; i--) { [x, y] = [y, x - z[i].q * y]; Object.assign(z[i], { x, y }); } return { zeilen: [...z, letzte], ggt: a, d: a === 1n ? ((y % phi) + phi) % phi : null }; }
/** Schlüssel aus p, q, e; fehler nennt den ersten Grund, warum es nicht geht */
export function rsaSchluessel({ p: P, q: Q, e: E }) {
  const p = zahl(P), q = zahl(Q), e = zahl(E); if (p === null || q === null) return zahlFehler({ p: P, q: Q }, ['p', 'q']); if (!istPrim(p)) return { p, q, feld: 'p', fehler: `p = ${p} ist keine Primzahl.` }; if (!istPrim(q)) return { p, q, feld: 'q', fehler: `q = ${q} ist keine Primzahl.` }; if (p === q) return { p, q, feld: 'q', fehler: 'p und q müssen verschieden sein.' };
  const n = p * q, phi = (p - 1n) * (q - 1n), r = { p, q, n, phi, e }; if (phi <= 2n) return { ...r, feld: p < q ? 'p' : 'q', fehler: `p und q sind zu klein: Zwischen 1 und φ(n) = ${phi} gibt es kein e. Nimm größere Primzahlen.` }; if (e === null) return { ...r, ...zahlFehler({ e: E }, ['e']) }; if (e <= 1n || e >= phi) return { ...r, feld: 'e', fehler: `e muss zwischen 1 und φ(n) = ${phi} liegen.` };
  const k = euklid(phi, e); if (k.ggt !== 1n) return { ...r, euklid: k, feld: 'e', fehler: `e = ${e} geht nicht: ggT(${e}, ${phi}) = ${k.ggt}, die Zahlen müssen aber teilerfremd sein.` }; return { ...r, euklid: k, d: k.d };
}
/** Fortgesetztes Quadrieren: Zeilen { exp, wert, dabei } */
export function quadrieren(b, e, n) { const z = []; let w = b % n, x = 1n; for (let r = e; r > 0n; r >>= 1n) { z.push({ exp: x, wert: w, dabei: !!(r & 1n) }); w = w * w % n; x *= 2n; } return z; }
export const alsZahlen = (t, code) => (code === 'ascii' ? [...t].map((c) => BigInt(c.codePointAt(0))) : [...nurAbc(t)].map((c) => BigInt(nr(c))));
const istZeichen = (x, code) => (code === 'ascii' ? (x > 31n && x < 0x10ffffn) || x === 9n || x === 10n || x === 13n : x < 26n);
export const ausZahlen = (z, code) => z.map((x) => (!istZeichen(x, code) ? '·' : code === 'ascii' ? String.fromCodePoint(Number(x)) : ABC[Number(x)])).join('');
/** Zahlen als Text, aber nur wenn jede für ein Zeichen steht. Sonst null, dann werden die Zahlen gezeigt. */
export const alsBuchstaben = (z, code) => (z.every((x) => istZeichen(x, code)) ? ausZahlen(z, code) : null);
export const liesZahlen = (t) => { const l = String(t).split(/[\s,;]+/).filter(Boolean); return l.every((x) => /^\d+$/.test(x)) ? l.map(BigInt) : null; };
/** Nennt das erste Stück eines Geheimtextes, das keine Zahl ist */
function keineZahlen(t) { const fremd = findeFremd(String(t), ['unsichtbar']); if (fremd) return sagFremd(fremd); const x = String(t).split(/[\s,;]+/).find((s) => s && !/^\d+$/.test(s)) ?? ''; return `„${x.length > 20 ? x.slice(0, 20) + '…' : x}“ ist keine Zahl. Ein RSA-Geheimtext besteht aus Zahlen mit Leerzeichen dazwischen, zum Beispiel 17 8 13.`; }
export function faktor(n, grenze = 3e6) { if (n % 2n === 0n) return { p: 2n, versuche: 1 }; let v = 1; if (n < 9007199254740991n) { const N = Number(n); for (let i = 3; i * i <= N; i += 2) { if (++v > grenze) return { versuche: v }; if (N % i === 0) return { p: BigInt(i), versuche: v }; } return { p: n, versuche: v }; } return { versuche: 0 }; }
export function diffie(z) {
  const [p, g, a, b] = ['p', 'g', 'a', 'b'].map((k) => zahl(z[k])); if ([p, g, a, b].includes(null)) return zahlFehler(z, ['p', 'g', 'a', 'b']); if (!istPrim(p)) return { p, feld: 'p', fehler: `p = ${p} ist keine Primzahl.` }; if (p < 3n) return { p, feld: 'p', fehler: `p = ${p} ist zu klein: Für g bleibt keine Zahl von 2 bis p − 1. Nimm mindestens 5.` }; if (g < 2n || g >= p) return { p, feld: 'g', fehler: `g muss zwischen 2 und ${p - 1n} liegen.` }; if (a < 1n || b < 1n) return { p, feld: a < 1n ? 'a' : 'b', fehler: 'Die geheimen Zahlen müssen mindestens 1 sein.' };
  const A = potenz(g, a, p), B = potenz(g, b, p); let potenzen = null; if (p <= 101n) { potenzen = []; for (let i = 1n; i < p; i++) potenzen.push(potenz(g, i, p)); }
  return { p, g, a, b, A, B, K: potenz(B, a, p), K2: potenz(A, b, p), potenzen, erzeuger: potenzen && new Set(potenzen).size === Number(p) - 1 };
}
/** Kurzer Hashwert, der in einen kleinen RSA-Modul passt: die ersten 6 Hexziffern von SHA-256 modulo n */
export const kurzHash = (t, n) => BigInt('0x' + sha256(t).slice(0, 6)) % n;

// ---------------------------------------------------------------- Knacken
export const DEUTSCH = { A: 6.51, B: 1.89, C: 3.06, D: 5.08, E: 17.4, F: 1.66, G: 3.01, H: 4.76, I: 7.55, J: 0.27, K: 1.21, L: 3.44, M: 2.53, N: 9.78, O: 2.51, P: 0.79, Q: 0.02, R: 7.0, S: 7.58, T: 6.15, U: 4.35, V: 0.67, W: 1.89, X: 0.03, Y: 0.04, Z: 1.13 };
export const zaehle = (t) => { const z = Object.fromEntries([...ABC].map((c) => [c, 0])); for (const c of nurAbc(t)) z[c]++; return z; };
/** Je kleiner, desto ähnlicher der deutschen Sprache */
export const abstand = (t) => { const z = zaehle(t), l = nurAbc(t).length || 1; let s = 0; for (const c of ABC) { const soll = DEUTSCH[c] * l / 100; s += (z[c] - soll) ** 2 / soll; } return s / l; };
export const besteVerschiebung = (t) => [...ABC].map((_, k) => [abstand(caesar(t, k, true)), k]).sort((a, b) => a[0] - b[0])[0][1];
export const koinzidenz = (t) => { const z = Object.values(zaehle(t)), l = z.reduce((a, b) => a + b, 0); return l < 2 ? 0 : z.reduce((a, b) => a + b * (b - 1), 0) / (l * (l - 1)); };
export const gruppen = (t, n) => { const x = nurAbc(t); return Array.from({ length: n }, (_, g) => [...x].filter((_c, i) => i % n === g).join('')); };
/** Wiederholte Folgen ab drei Buchstaben mit Positionen (ab 1) und Abständen */
export function kasiski(t) {
  const x = nurAbc(t), l = []; for (let n = Math.min(12, x.length >> 1); n >= 3; n--) { const da = new Map(); for (let i = 0; i + n <= x.length; i++) { const f = x.slice(i, i + n); da.set(f, [...(da.get(f) ?? []), i]); } for (const [folge, wo] of da) if (wo.length > 1 && !l.some((k) => k.folge.includes(folge) && k.wo.length >= wo.length)) l.push({ folge, wo, abstaende: wo.slice(1).map((p, i) => p - wo[i]) }); }
  const alle = l.flatMap((k) => k.abstaende), teiler = Array.from({ length: 15 }, (_, i) => i + 2).map((n) => ({ n, treffer: alle.filter((a) => a % n === 0).length, koinz: gruppen(x, n).reduce((s, g) => s + koinzidenz(g), 0) / n }));
  const gut = teiler.filter((k) => k.koinz > 0.062), vorschlag = x.length < 20 ? null : (gut.sort((a, b) => a.n - b.n)[0] ?? [...teiler].sort((a, b) => b.koinz - a.koinz)[0]).n;
  return { folgen: l.sort((a, b) => b.folge.length - a.folge.length || b.wo.length - a.wo.length), teiler, anzahl: alle.length, vorschlag };
}
export const vorschlagSchluessel = (t, n) => gruppen(t, n).map((g) => ABC[besteVerschiebung(g)]).join('');
export const mitTausch = (t, z) => [...gross(t)].map((c) => (nr(c) < 0 ? c : z[c] ? z[c].toLowerCase() : c)).join('');

// ---------------------------------------------------------------- Ergebnis eines Verfahrens und Prüfen
export const TITEL = { caesar: 'Cäsar', vigenere: 'Vigenère', ersetzung: 'Schlüsselwort-Alphabet', zaun: 'Gartenzaun', spalten: 'Spaltentransposition', xor: 'XOR und One-Time-Pad', aes: 'Mini-AES', rsa: 'RSA', dh: 'Diffie-Hellman', hash: 'Hashwerte', signatur: 'Digitale Signatur', knacken: 'Knacken' };
/** { ergebnis, fehler? } für alles, was Text in Text verwandelt */
export function rechne(art, z) {
  const text = z.text ?? '';
  switch (art) {
    case 'caesar': { const k = caesarZahl(z.schluessel), t = String(z.schluessel).trim(); return k === null ? { feld: 'schluessel', fehler: `${t ? `„${t}“ geht nicht: ` : ''}Der Schlüssel ist eine Zahl von 0 bis 25 oder ein Buchstabe.` } : { ergebnis: caesar(text, k, z.ent), k }; }
    case 'vigenere': return nurAbc(z.schluessel) ? { ergebnis: vigenere(text, z.schluessel, z.ent), hinweis: wortHinweis(z.schluessel) } : { feld: 'schluessel', fehler: keinWort(z.schluessel) };
    case 'ersetzung': return nurAbc(z.schluessel) ? { ergebnis: ersetze(text, z.schluessel, z.ent), hinweis: wortHinweis(z.schluessel) } : { feld: 'schluessel', fehler: keinWort(z.schluessel) };
    case 'zaun': { const n = +z.schluessel; return Number.isInteger(n) && n > 1 && n < 21 ? { ergebnis: zaun(text, n, z.ent), n, hinweis: ziffernWeg(text) } : { feld: 'schluessel', fehler: 'Die Zahl der Zeilen liegt zwischen 2 und 20.' }; }
    case 'spalten': { const t = String(z.schluessel).trim(), feld = 'schluessel', zahlen = /^[\d\s,]+$/.test(t); if (/^\d{1,2}$/.test(t) && (+t < 2 || +t > 20)) return { feld, fehler: 'Es können 2 bis 20 Spalten sein. Eine Reihenfolge schreibst du mit Leerzeichen, zum Beispiel 2 1.' }; if (spaltenOrdnung(t).length > 1) return { ergebnis: spalten(text, t, z.ent, z.fuell), hinweis: [ziffernWeg(text), zahlen ? '' : wortHinweis(t)].filter(Boolean).join(' ') }; return { feld, fehler: !t ? 'Gib ein Schlüsselwort oder die Anzahl der Spalten ein.' : zahlen ? 'Eine Reihenfolge braucht mindestens 2 Spalten, zum Beispiel 2 1.' : nurAbc(t) ? 'Ein Schlüsselwort braucht mindestens 2 Buchstaben, sonst gibt es nichts zu vertauschen.' : /\d/.test(t) ? 'Eine Reihenfolge schreibst du mit Leerzeichen oder Komma, zum Beispiel 3 1 2.' : keinWort(t) }; }
    case 'xor': { const k = z.hex ? liesHex(z.schluessel) : bytes(z.schluessel); if (!k) return { feld: 'schluessel', fehler: 'Der Schlüssel besteht aus Hexadezimalzahlen mit je zwei Ziffern, zum Beispiel 4A 0F.' }; if (!k.length) return { feld: 'schluessel', fehler: 'Gib einen Schlüssel ein.' }; const b = z.ent ? liesHex(text) : bytes(text); if (!b) return { feld: 'text', fehler: 'Der Geheimtext besteht aus Hexadezimalzahlen mit je zwei Ziffern, zum Beispiel 1B 0F.' }; const e = xor(b, k); return { b, k, e, ergebnis: z.ent ? textAus(e) : hex(e) }; }
    case 'aes': { const b = liesHex(text), k = liesHex(z.schluessel), iv = z.modus === 'CBC' ? liesHex(z.iv) : [0]; if (!b) return { feld: 'text', fehler: 'Gib Bytes als Hexadezimalzahlen mit je zwei Ziffern ein, zum Beispiel 7E 7E 41.' }; if (k?.length !== 1) return { feld: 'schluessel', fehler: 'Der Schlüssel ist genau ein Byte, zum Beispiel A5.' }; if (iv?.length !== 1) return { feld: 'iv', fehler: 'Der Initialisierungsvektor ist genau ein Byte, zum Beispiel 3C.' }; const l = miniAes(b, k[0], { ent: z.ent, modus: z.modus, iv: iv[0] }); return { l, k: k[0], iv: iv[0], ergebnis: hex(l.map((x) => x.aus)) }; }
    case 'rsa': { const s = rsaSchluessel(z); if (s.fehler) return s; const m = z.ent ? liesZahlen(text) : /^[\d\s,;]+$/.test(text) && z.code !== 'ascii' ? liesZahlen(text) : alsZahlen(text, z.code); if (!m) return { ...s, feld: 'text', fehler2: keineZahlen(text) }; const gross_ = m.find((x) => x >= s.n); if (gross_ !== undefined) return { ...s, feld: 'text', fehler2: z.ent ? `${gross_} ist nicht kleiner als n = ${s.n}. So eine Zahl entsteht beim Verschlüsseln mit diesem Schlüssel nicht: Prüfe den Geheimtext, p und q.` : `n = ${s.n} ist zu klein: Jede Zahl der Nachricht muss kleiner als n sein. Nimm größere Primzahlen.` }; const x = z.ent ? s.d : s.e, c = m.map((y) => potenz(y, x, s.n)); return { ...s, m, x, c, ergebnis: c.join(' '), klar: z.ent && !z.zahlen ? alsBuchstaben(c, z.code) : null, hinweis: !z.ent && z.code !== 'ascii' && !/^[\d\s,;]+$/.test(text) ? ziffernWeg(text, ' (sonst ASCII wählen)') : '' }; }
    case 'dh': { const d = diffie(z); return d.fehler ? d : { ...d, ergebnis: String(d.K) }; }
    case 'hash': return { ergebnis: sha256(z.salz + z.text), zweiter: sha256(z.salz + z.text2) };
    case 'signatur': { const s = rsaSchluessel(z); if (s.fehler) return s; const h = kurzHash(z.text, s.n), sig = potenz(h, s.d, s.n), an = zahl(z.signatur), h2 = kurzHash(z.angekommen, s.n), t = String(z.signatur ?? '').trim();
      // Geprüft wird nur, was eine Signatur sein kann: eine Zahl kleiner als n
      const sigFehler = !t ? '' : an === null ? `„${t}“ ist keine Zahl. Die Signatur ist eine Zahl kleiner als n = ${s.n}.` : an >= s.n ? `${an} ist zu groß: Die Signatur ist eine Zahl kleiner als n = ${s.n}.` : '', auf = an === null || sigFehler ? null : potenz(an, s.e, s.n);
      return { ...s, h, sig, h2, auf, sigFehler, feld: sigFehler ? 'signatur' : undefined, gueltig: auf !== null && auf === h2, ergebnis: String(sig) }; }
    case 'knacken': { const t = z.text; if (z.art === 'rsa') return knackeRsa(z); if (z.art === 'caesar') { const k = caesarZahl(z.schluessel); return { ergebnis: k === null ? '' : caesar(t, k, true) }; } if (z.art === 'ersetzung') return { ergebnis: mitTausch(t, z.tausch) }; return { ergebnis: nurAbc(z.schluessel) ? vigenere(t, z.schluessel, true) : '' }; }
    default: return { fehler: 'Dieses Verfahren gibt es nicht.' };
  }
}
/** RSA ohne privaten Schlüssel: n zerlegen, d ausrechnen, entschlüsseln */
function knackeRsa(z) {
  const n = zahl(z.n), e = zahl(z.e), c = liesZahlen(z.text), falsch = ['n', 'e'].find((k) => String(z[k] ?? '').trim() && zahl(z[k]) === null); if (falsch) return zahlFehler(z, [falsch]); if (n === null || n < 6n || e === null) return { feld: n === null || n < 6n ? 'n' : 'e', fehler: 'Gib n und e aus dem öffentlichen Schlüssel ein.' }; if (n > 10n ** 13n) return { feld: 'n', fehler: 'Diese Zahl ist zu groß für den Browser. Bis 13 Stellen klappt es.' };
  const f = faktor(n); if (!f.p || f.p === n) return { fehler: `${n} ist eine Primzahl oder lässt sich hier nicht zerlegen.` }; const q = n / f.p; if (!istPrim(q) || q === f.p) return { fehler: `${n} ist kein Produkt aus zwei verschiedenen Primzahlen.` }; const phi = (f.p - 1n) * (q - 1n), d = euklid(phi, e).d; if (!d) return { fehler: `e = ${e} passt nicht zu diesem n.` };
  // Ohne Schlüssel weiß niemand, ob Zahlen oder Buchstaben gemeint waren: Ergebnis sind die Zahlen, Buchstaben nur zusätzlich
  const m = (c ?? []).map((x) => potenz(x, d, n));
  return { n, e, p: f.p, q, versuche: f.versuche, phi, d, ergebnis: m.join(' '), buchstaben: m.length ? alsBuchstaben(m, 'abc') : null, ...(c ? {} : { feld: 'text', fehler2: keineZahlen(z.text) }) };
}
export function pruefe(s0, spec) {
  const s = voll(s0), art = spec.verfahren ?? s.offen, z = s[art], out = [], ja = (ok, g, b) => out.push({ ok, text: ok ? g : b }); if (!z || !TITEL[art]) return [{ ok: false, text: `Das Verfahren „${art}“ gibt es nicht.` }];
  const r = rechne(art, z), wo = TITEL[art]; if (r.fehler && !['p', 'q', 'n', 'phi', 'e'].some((k) => k in spec)) return [{ ok: false, text: `${wo}: ${r.fehler}` }];
  const eng = (t) => nurAbc(t) || String(t ?? '').replace(/\s+/g, '').toUpperCase();
  if (spec.richtung) ja(z.ent === /^ent/i.test(spec.richtung), `Es wird ${spec.richtung}t.`.replace('elnt', 'elt'), `Stelle „${/^ent/i.test(spec.richtung) ? 'Entschlüsseln' : 'Verschlüsseln'}“ ein.`);
  if (spec.eingabe !== undefined) ja(eng(z.text) === eng(spec.eingabe), 'Der eingegebene Text stimmt.', art === 'knacken' ? 'Füge den ganzen Geheimtext ein.' : `Bei ${wo} steht noch nicht der verlangte Text.`);
  if (spec.schluessel !== undefined) { const k = (t) => (art === 'caesar' || (art === 'knacken' && z.art === 'caesar') ? String(caesarZahl(t)) : eng(t)); ja(k(z.schluessel) === k(spec.schluessel), 'Der Schlüssel stimmt.', art === 'knacken' ? 'Der Schlüssel stimmt noch nicht.' : `Der Schlüssel bei ${wo} ist noch ein anderer.`); }
  for (const k of ['p', 'q', 'e', 'g', 'a', 'b']) if (spec[k] !== undefined) ja(String(z[k]).trim() === spec[k], `${k} = ${spec[k]} ist eingestellt.`, `Stelle ${k} = ${spec[k]} ein.`);
  for (const k of ['n', 'phi', 'd', 'A', 'B', 'K']) { const w = spec[k.length === 1 && k === k.toUpperCase() ? 'zahl' + k.toLowerCase() : k]; if (w !== undefined) ja(String(r[k]) === w, `${k === 'phi' ? 'φ(n)' : k} = ${w} stimmt.`, `${k === 'phi' ? 'φ(n)' : k} soll ${w} sein${r[k] === undefined ? '' : `, ist aber ${r[k]}`}.`); }
  if (spec.ergebnis !== undefined) { const ist = r.klar ?? r.buchstaben ?? r.ergebnis; ja(eng(ist) === eng(spec.ergebnis) || eng(r.ergebnis) === eng(spec.ergebnis), 'Das Ergebnis stimmt.', 'Das Ergebnis stimmt noch nicht.'); }
  if (spec.gueltig !== undefined && r.sigFehler) ja(false, '', r.sigFehler); else if (spec.gueltig !== undefined) ja(!!r.gueltig === (spec.gueltig === 'ja'), spec.gueltig === 'ja' ? 'Die Signatur ist gültig.' : 'Die Fälschung fällt auf: Die Signatur ist ungültig.', spec.gueltig === 'ja' ? 'Die Signatur ist noch nicht gültig.' : 'Die Signatur gilt noch. Ändere die angekommene Nachricht.');
  if (spec.verschieden !== undefined) ja(!!z.text && !!z.text2 && z.text !== z.text2, 'Du vergleichst zwei verschiedene Texte.', 'Gib zwei verschiedene Texte ein.');
  if (spec.mindestlaenge) ja(nurAbc(z.text).length >= +spec.mindestlaenge, 'Der Text ist lang genug.', `Schreib einen Text mit mindestens ${spec.mindestlaenge} Buchstaben.`);
  if (!out.length) ja(!!r.ergebnis, 'Es gibt ein Ergebnis.', 'Es gibt noch kein Ergebnis.');
  return out;
}
