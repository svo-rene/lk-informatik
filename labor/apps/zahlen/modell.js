// Zahlen, Zeichen, Bilder und Größen als Bits, ohne Oberfläche. Gerechnet wird mit BigInt und Brüchen, damit nichts gerundet wird.
import { findeFremd, sagFremd, zeichenName } from '../../js/fremdzeichen.js';
export const TITEL = { umrechnen: 'Umrechnen', komplement: 'Zweierkomplement', fest: 'Festkommazahl', gleit: 'Gleitkommazahl', rechnen: 'Rechnen mit Bits', zeichen: 'Zeichen', bild: 'Pixelbild', farbe: 'Farben', einheiten: 'Einheiten', groesse: 'Dateigröße', ueben: 'Üben' };
export const leer = () => ({ offen: 'umrechnen', umrechnen: { text: '0', von: 10, nach: 2 }, komplement: { zahl: '-7', bits: 8 }, fest: { zahl: '123,45', ganz: 8, nach: 8 }, gleit: { zahl: '6,5', art: 16 }, rechnen: { a: '00000101', b: '00000011', op: '+', bits: 8 }, zeichen: { text: '', richtung: 'text', codes: '', als: 16 }, bild: { b: 8, h: 8, tiefe: 1, pixel: '0'.repeat(64) }, farbe: { r: 191, g: 220, b: 79 }, einheiten: { wert: '5', von: 'MB', nach: 'KB' }, groesse: { art: 'bild', b: '1920', h: '1080', tiefe: '24', rate: '44100', bits: '16', kanaele: '2', sek: '180', tempo: '16', einheit: 'Mbit' }, ueben: { art: 'dezbin', schwer: 1, richtig: 0, versuche: 0 } });
export const voll = (s) => { const l = leer(), n = { ...l, ...structuredClone(s ?? {}) }; for (const k of Object.keys(l)) if (typeof l[k] === 'object') n[k] = { ...l[k], ...n[k] }; return n; };
export const NAMEN = { 2: 'Binärzahl', 8: 'Oktalzahl', 10: 'Dezimalzahl', 16: 'Hexadezimalzahl' };
const ZIFFERN = '0123456789ABCDEF', hoch = (n) => 1n << BigInt(n);
/** Was eingegeben wurde, in Anführungszeichen für eine Meldung */
export const zitat = (t) => { const x = String(t).trim(); return `„${x.length > 30 ? x.slice(0, 30) + '…' : x}“`; };
export const inBasis = (z, b) => (z < 0n ? '-' : '') + (z < 0n ? -z : z).toString(b).toUpperCase();
export const gruppiert = (t, n = 4) => { const v = /^[-−]/.test(t) ? t[0] : ''; return v + t.slice(v.length).replace(new RegExp(`\\B(?=(.{${n}})+$)`, 'g'), ' '); };
export const dez = (z) => String(z).replace(/\B(?=(\d{3})+(?!\d))/g, (m, _g, i, g) => (g.replace(/^-/, '').length > 4 ? '\u202f' : '')).replace('.', ',').replace('-', '−');
const ohneVorsatz = (x, b) => (b === 16 ? x.replace(/^(0X|#)/, '') : b === 2 ? x.replace(/^0B/, '') : x);
/** Sieht aus wie ein Tastaturzeichen, ist aber keines (Gedankenstrich, Zeichen ohne Breite): als Satz, sonst ''. Das lange Minus − wird gelesen. */
export const fremdHinweis = (t) => { const f = findeFremd(String(t).replace(/[−\s]/g, ''), ['unsichtbar', 'satz']); return f ? sagFremd(f) : ''; };
/** Ganze Zahl in einer Basis lesen; Leerzeichen, die Vorsätze 0b, 0x, # und in Dezimalzahlen Tausenderpunkte (1.234.567) sind erlaubt */
export function lies(t, b) { let x = String(t).replace(/[\s_\u202f]+/g, '').replace('−', '-').toUpperCase(); const neg = x.startsWith('-'); if (neg || x.startsWith('+')) x = x.slice(1); if (b === 10 && /^[1-9]\d{0,2}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, ''); x = ohneVorsatz(x, b); if (!x || x.length > 70 || [...x].some((c) => !ZIFFERN.slice(0, b).includes(c))) return null; let z = 0n; for (const c of x) z = z * BigInt(b) + BigInt(ZIFFERN.indexOf(c)); return neg ? -z : z; }
/** Teilen mit Rest: [{ zahl, durch, rest }] */
export const divisionen = (z, b) => { const l = []; do { l.push({ zahl: z, durch: z / BigInt(b), rest: ZIFFERN[Number(z % BigInt(b))] }); z /= BigInt(b); } while (z > 0n); return l; };
export const stellenwerte = (t, b) => { const x = ohneVorsatz(String(t).replace(/[\s_]+/g, '').toUpperCase(), b); return [...x].map((c, i) => ({ ziffer: c, hoch: x.length - 1 - i, wert: BigInt(b) ** BigInt(x.length - 1 - i), summe: BigInt(ZIFFERN.indexOf(c)) * BigInt(b) ** BigInt(x.length - 1 - i) })); };

// ---------------------------------------------------------------- Zweierkomplement
export const grenzen = (n) => ({ min: -hoch(n - 1), max: hoch(n - 1) - 1n, ohne: hoch(n) - 1n });
export const muster = (z, n) => BigInt.asUintN(n, z).toString(2).padStart(n, '0'), mitVorzeichen = (t) => BigInt.asIntN(t.length, BigInt('0b' + t)), ohneVorzeichen = (t) => BigInt('0b' + t), umgekehrt = (t) => [...t].map((c) => (c === '1' ? '0' : '1')).join('');
export function komplement({ zahl, bits }) { const z = lies(zahl, 10), g = grenzen(bits); if (z === null) return { g, feld: 'zahl', fehler: String(zahl).trim() ? fremdHinweis(zahl) || `${zitat(zahl)} ist keine ganze Zahl.` : 'Gib eine ganze Zahl ein.' }; if (z < g.min || z > g.max) return { g, feld: 'zahl', fehler: `${dez(z)} passt nicht in ${bits} Bit. Möglich sind ${dez(g.min)} bis ${dez(g.max)}.` }; const m = muster(z, bits), betrag = (z < 0n ? -z : z).toString(2).padStart(bits, '0'); return { g, z, m, betrag, invers: umgekehrt(betrag), ohne: ohneVorzeichen(m) }; }

// ---------------------------------------------------------------- Brüche: { z, n } mit n > 0
const ggT = (a, b) => (b ? ggT(b, a % b) : a), bruch = (z, n) => { const g = ggT(z < 0n ? -z : z, n) || 1n; return { z: z / g, n: n / g }; };
/** Kommazahl lesen. Ein Punkt gilt als Komma (1.125). Als Tausendertrennung vor dreistelligen Gruppen zählt er nur, wenn auch ein
 *  Komma dasteht (1.920,5) oder wenn große Zahlen zu erwarten sind (tausender, bei Größen: 7.000 Byte). */
export function liesKomma(t, tausender = false) { const r = String(t).replace(/[\s\u202f]/g, '').replace('−', '-').replace(/^\+(?=[\d.,])/, ''), x = (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(r) && (tausender || r.includes(',')) ? r.replace(/\./g, '') : r).replace('.', ','), m = /^(-?)(\d{0,40})(?:,(\d{0,160}))?$/.exec(x); if (!m || !(m[2] || m[3])) return null; const n = 10n ** BigInt((m[3] ?? '').length); return bruch((m[1] ? -1n : 1n) * BigInt((m[2] || '0') + (m[3] ?? '')), n); }
/** Dezimalschreibweise; endet sie nicht, wird nach stellen abgeschnitten und … angehängt */
export function alsKomma({ z, n }, stellen = 30) { const v = z < 0n ? '−' : ''; if (z < 0n) z = -z; let r = z % n, t = ''; while (r && t.length < stellen) { r *= 10n; t += r / n; r %= n; } return v + dez(z / n) + (t ? ',' + t : '') + (r ? '…' : ''); }
/** „1.000“ ist bei Kommazahlen 1: Dann sagt die App, wie sie es gelesen hat */
export const punktHinweis = (t) => { const m = /^\s*([-−+]?[1-9]\d{0,2})\.000\s*$/.exec(String(t)); return m ? `Der Punkt ist hier das Komma: Ich habe ${String(t).trim()} als ${m[1].replace('+', '')} gelesen. Tausender bitte ohne Punkt schreiben.` : ''; };
const keineKomma = (zahl, beispiel) => ({ feld: 'zahl', fehler: String(zahl).trim() ? fremdHinweis(zahl) || `${zitat(zahl)} ist keine Zahl. Schreib zum Beispiel ${beispiel}.` : `Gib eine Zahl ein, zum Beispiel ${beispiel}.` });
export function festkomma({ zahl, ganz, nach }) {
  const w = liesKomma(zahl); if (!w) return keineKomma(zahl, '20,8125'); if (w.z < 0n) return { feld: 'zahl', fehler: 'Hier geht es ohne Vorzeichen. Gib eine Zahl ab 0 ein.' }; const g = w.z / w.n; if (g >= hoch(ganz)) return { w, feld: 'zahl', fehler: `${dez(g)} braucht ${g.toString(2).length} Bit vor dem Komma, eingestellt sind ${ganz}.` };
  const schritte = []; let r = w.z % w.n, bits = ''; const gesehen = new Map(); let periode = null; for (let i = 0; i < 64 && (i < nach || !periode); i++) { if (r && gesehen.has(r) && !periode) { periode = [gesehen.get(r), i]; } gesehen.set(r, i); const d = r * 2n, b = d / w.n; if (i < nach) { schritte.push({ rest: bruch(r, w.n), doppelt: bruch(d, w.n), bit: String(b) }); bits += b; } r = d % w.n; if (!r) { periode ??= 'endlich'; if (i + 1 >= nach) break; } }
  const gespeichert = bruch(g * hoch(nach) + BigInt('0b0' + bits.padEnd(nach, '0')), hoch(nach)), ab = bruch(w.z * gespeichert.n - gespeichert.z * w.n, w.n * gespeichert.n); return { w, g, vor: g.toString(2).padStart(ganz, '0'), bits: bits.padEnd(nach, '0'), schritte, gespeichert, abweichung: ab, exakt: !ab.z, periode: Array.isArray(periode) ? periode : null, max: bruch(hoch(ganz + nach) - 1n, hoch(nach)), abstand: bruch(1n, hoch(nach)) };
}
export const GLEIT = { 8: { e: 3, m: 4, name: '8 Bit, zum Üben' }, 16: { e: 5, m: 10, name: '16 Bit, halbe Genauigkeit' }, 32: { e: 8, m: 23, name: '32 Bit, float' } };
/** Binär geschrieben, nach dem Komma abgeschnitten; sehr viele führende Nullen werden gezählt statt geschrieben */
function binaerText({ z, n }) { let r = z % n, nullen = 0, t = ''; const g = z / n; if (!g && r) while (r * 2n < n) { r *= 2n; nullen++; } const viele = nullen > 20; for (let i = 0; r && i < (viele ? 24 : 28 - nullen); i++) { r *= 2n; t += r / n; r %= n; } return g.toString(2) + (t ? ',' + (viele ? `(${nullen} Nullen)` : '0'.repeat(nullen)) + t : '') + (r ? '…' : ''); }
/** IEEE 754 mit Runden zur nächsten geraden Zahl */
export function gleitkomma({ zahl, art }) {
  const f = GLEIT[art], bias = 2 ** (f.e - 1) - 1, w = liesKomma(zahl); if (!w) return { f, bias, ...keineKomma(zahl, '−6,5') }; const vz = String(zahl).trim().startsWith('-') || String(zahl).trim().startsWith('−') ? '1' : '0', z = w.z < 0n ? -w.z : w.z; if (!z) return { f, bias, w, vz, exp: '0'.repeat(f.e), man: '0'.repeat(f.m), null: true };
  let e = z.toString(2).length - w.n.toString(2).length; const gt = (k) => (k >= 0 ? z >= w.n * hoch(k) : z * hoch(-k) >= w.n); if (!gt(e)) e--; const min = 1 - bias, unter = e < min, ex = unter ? min : e, s = f.m - ex; let oben = s >= 0 ? z * hoch(s) : z, unten = s >= 0 ? w.n : w.n * hoch(-s), q = oben / unten; const r = oben % unten; if (r * 2n > unten || (r * 2n === unten && q & 1n)) q++; let E = ex; if (q >= hoch(f.m + 1)) { q >>= 1n; E++; }
  if (E > bias) return { f, bias, w, feld: 'zahl', fehler: `Diese Zahl ist zu groß für ${art} Bit.` }; const normal = q >= hoch(f.m), exp = normal ? E + bias : 0, voll2 = q.toString(2).padStart(f.m + 1, '0'), k = f.m - E, gesp = k >= 0 ? bruch(q, hoch(k)) : { z: q * hoch(-k), n: 1n }; if (vz === '1') gesp.z = -gesp.z;
  const ab = bruch(w.z * gesp.n - gesp.z * w.n, w.n * gesp.n); return { f, bias, w, vz, e: E, exp: exp.toString(2).padStart(f.e, '0'), expZahl: exp, man: voll2.slice(1), normal, gespeichert: gesp, abweichung: ab, exakt: !ab.z, binaer: binaerText({ z, n: w.n }) };
}
/** Wert eines Bitmusters */
export function ausGleit(t, art) { const f = GLEIT[art], bias = 2 ** (f.e - 1) - 1, e = Number(ohneVorzeichen(t.slice(1, 1 + f.e))), m = ohneVorzeichen(t.slice(1 + f.e)); if (e === 2 ** f.e - 1) return m ? 'keine Zahl (NaN)' : t[0] === '1' ? '−∞' : '∞'; const q = e ? m + hoch(f.m) : m, k = f.m - ((e || 1) - bias), b = k >= 0 ? bruch(q, hoch(k)) : { z: q * hoch(-k), n: 1n }; if (t[0] === '1') b.z = -b.z; return b; }

// ---------------------------------------------------------------- Rechnen
export const OPS = { '+': 'Addieren', '-': 'Subtrahieren', '*': 'Multiplizieren', '<<': 'Nach links schieben', '>>': 'Nach rechts schieben', und: 'UND', oder: 'ODER', xor: 'XOR' };
export const addiere = (a, b, ein = 0) => { const n = a.length, u = Array(n + 1).fill(0), s = []; u[n] = ein; for (let i = n - 1; i >= 0; i--) { const x = +a[i] + +b[i] + u[i + 1]; s[i] = x & 1; u[i] = x >> 1; } return { summe: s.join(''), uebertrag: u, raus: u[0], ueberlauf: u[0] !== u[1] }; };
export function rechneBits({ a: A, b: B, op, bits: n }) {
  const schieb = op === '<<' || op === '>>', p = (t, w) => { const x = String(t).replace(/\s/g, ''), fremd = findeFremd(x, ['unsichtbar']), falsch = x.match(/[^01]/)?.[0]; return !x ? { f: `${w} fehlt.` } : fremd ? { f: `${w}: ${sagFremd(fremd)}` } : falsch ? { f: `${w} darf nur aus 0 und 1 bestehen, ${zeichenName(falsch)} geht nicht.` } : x.replace(/^0+(?=.)/, '').length > n ? { f: `${w} hat mehr als ${n} Stellen.` } : { x: x.replace(/^0+(?=.)/, '').padStart(n, '0') }; }, a = p(A, 'Die erste Zahl'); if (a.f) return { fehler: a.f, feld: 'a' };
  if (schieb) { const k = lies(B, 10); if (k === null || k < 0n || k > BigInt(n)) return { feld: 'b', fehler: `Gib an, um wie viele Stellen geschoben wird, 0 bis ${n}.` }; const i = Number(k), e = op === '<<' ? a.x.slice(i) + '0'.repeat(i) : '0'.repeat(i) + a.x.slice(0, n - i), weg = op === '<<' ? a.x.slice(0, i) : a.x.slice(n - i); return { a: a.x, k: i, e, weg, verlust: /1/.test(weg) }; }
  const b = p(B, 'Die zweite Zahl'); if (b.f) return { fehler: b.f, feld: 'b' }; const r = { a: a.x, b: b.x };
  if (op === '+') { const s = addiere(a.x, b.x); return { ...r, ...s, e: s.summe }; }
  if (op === '-') { const inv = umgekehrt(b.x), kom = muster(-ohneVorzeichen(b.x), n), s = addiere(a.x, kom); return { ...r, inv, kom, ...s, e: s.summe }; }
  if (op === '*') { const kurz = (t) => t.replace(/^0+(?=.)/, ''), x = kurz(a.x), y = kurz(b.x), l = x.length + y.length, zeilen = [...y].map((c, i) => ({ c, t: (c === '1' ? x : '0'.repeat(x.length)) + '0'.repeat(y.length - 1 - i) })), g = (ohneVorzeichen(x) * ohneVorzeichen(y)).toString(2); return { ...r, x, y, breite: Math.max(l, g.length), zeilen, ganz: g, e: g.padStart(n, '0').slice(-n), verlust: g.length > n }; }
  const f = { und: (u, v) => u & v, oder: (u, v) => u | v, xor: (u, v) => u ^ v }[op]; return { ...r, e: [...a.x].map((c, i) => f(+c, +b.x[i])).join('') };
}

// ---------------------------------------------------------------- Zeichen
export const utf8 = (c) => [...new TextEncoder().encode(c)];
/** Ohne Trennzeichen gehören 8 Bit oder 2 Hexziffern zu einem Byte. Geht das nicht auf, kommt diese Länge zurück, sonst 0 */
const restByte = (x, b) => { const n = b === 2 ? 8 : 2; return b !== 10 && !/[\s,;]/.test(x) && x.length > n && x.length % n ? n : 0; };
// Ohne Trennzeichen darf der Vorsatz (0x, #, 0b) nicht mit zerschnitten werden
const einBlock = (x, b) => (b !== 10 && !/[\s,;]/.test(x) ? ohneVorsatz(x.toUpperCase(), b) : x);
export const liesBytes = (t, b) => { const x = einBlock(String(t).trim(), b); if (!x) return []; if (restByte(x, b)) return null; let l = x.split(/[\s,;]+/); if (l.length === 1 && b !== 10) { const n = b === 2 ? 8 : 2; if (x.length > n) l = x.match(new RegExp(`.{1,${n}}`, 'g')); } const z = l.map((y) => lies(y, b)); return z.some((y) => y === null || y < 0n || y > 255n) ? null : z.map(Number); };
/** null, wenn die Bytes kein gültiges UTF-8 sind */
export const alsText = (l) => { try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(new Uint8Array(l)); } catch { return null; } }, alsLatin = (l) => new TextDecoder('windows-1252').decode(new Uint8Array(l));
const ZIFFER_NAME = { 2: ['Binärziffer', 'Erlaubt sind 0 und 1.'], 16: ['Hexadezimalziffer', 'Erlaubt sind 0 bis 9 und A bis F.'] };
/** Der erste Block, der kein Byte ist, beim Namen genannt, sonst null */
function blockFehler(roh, b) {
  const fremd = findeFremd(roh, ['unsichtbar']); if (fremd) return sagFremd(fremd);
  const o = roh.replace(/_/g, ''), kern = ohneVorsatz(o.toUpperCase(), b), i = [...kern].findIndex((c) => !ZIFFERN.slice(0, b).includes(c));
  if (!kern) return `Nach ${zitat(roh)} fehlt noch die Zahl.`;
  if (i < 0) return null;
  const c = o[o.length - kern.length + i];
  if (b === 10) return /^-\d+$/.test(o) ? `${zitat(roh)}: Ein Byte ist eine Zahl von 0 bis 255, ein Minus gibt es hier nicht.` : /^[0-9A-F]+$/.test(kern) ? `${zitat(roh)} ist keine Dezimalzahl. Für A bis F oben „Hexadezimalzahlen“ wählen.` : `In ${zitat(roh)} steht ${zeichenName(c)}. Das gehört nicht in eine Zahl von 0 bis 255.`;
  return /[\p{L}\p{N}]/u.test(c) ? `${zitat(roh)}: ${c} ist keine ${ZIFFER_NAME[b][0]}. ${ZIFFER_NAME[b][1]}` : `In ${zitat(roh)} steht ${zeichenName(c)}. Das gehört nicht hinein, trenne die Bytes nur mit Leerzeichen.`;
}
/** Warum sich die eingegebenen Bytes nicht als Text lesen lassen, sonst null */
export function bytesFehler(t, b) {
  const x = String(t).trim(), bloecke = x.split(/[\s,;]+/).filter(Boolean); for (const y of bloecke) { const f = blockFehler(y, b); if (f) return f; }
  const n = restByte(einBlock(x, b), b); if (n) return `Ohne Leerzeichen gehören immer ${n} Zeichen zu einem Byte, hier sind es ${einBlock(x, b).length}.`;
  if (x && !bloecke.length) return 'Hier stehen noch keine Bytes, nur Trennzeichen.';
  const rand = /^[,;]|[,;]$/.exec(x); if (rand) return `${rand.index ? 'Hinter dem letzten' : 'Vor dem ersten'} Byte steht noch ein ${rand[0] === ',' ? 'Komma' : 'Strichpunkt'}. Lösch ${rand[0] === ',' ? 'es' : 'ihn'}.`;
  const l = liesBytes(t, b); if (!l) { const gross = bloecke.find((y) => lies(y, b) > 255n); return gross ? `${zitat(gross)} ist zu groß für ein Byte. Höchstens ${{ 2: '11111111', 10: '255', 16: 'FF' }[b]} geht, trenne die Bytes mit Leerzeichen.` : 'Diese Bytes kann ich nicht lesen. Trenne sie mit Leerzeichen.'; }
  return alsText(l) === null ? 'Diese Bytes sind kein gültiges UTF-8 (ü ist zum Beispiel C3 BC).' : null;
}
export const zeichenInfo = (t) => [...String(t)].map((c) => { const p = c.codePointAt(0), b = utf8(c); return { c, p, u: 'U+' + p.toString(16).toUpperCase().padStart(4, '0'), b, bits: p.toString(2), muster: b.length > 1 ? b.map((x, i) => { const k = i ? 2 : b.length + 1; return [x.toString(2).padStart(8, '0').slice(0, k), x.toString(2).padStart(8, '0').slice(k)]; }) : [['', b[0].toString(2).padStart(8, '0')]] }; });
export const STEUER = { 0: 'NUL', 7: 'Signalton', 8: 'Rückschritt', 9: 'Tabulator', 10: 'Zeilenumbruch', 13: 'Wagenrücklauf', 27: 'Escape', 32: 'Leerzeichen', 127: 'Löschen' };

// ---------------------------------------------------------------- Bilder
export const PALETTEN = { 1: ['#ffffff', '#000000'], 2: ['#000000', '#555555', '#aaaaaa', '#ffffff'], 3: ['#000000', '#0000ff', '#00ff00', '#00ffff', '#ff0000', '#ff00ff', '#ffff00', '#ffffff'] };
export const bildBits = (s) => Array.from({ length: s.h }, (_, y) => [...s.pixel.slice(y * s.b, (y + 1) * s.b)].map((c) => (+c).toString(2).padStart(s.tiefe, '0')));
export const lauflaengen = (z) => { const l = []; for (const c of z) if (l.length && l.at(-1)[1] === c) l.at(-1)[0]++; else l.push([1, c]); return l; };
export function groesseAendern(s, b, h) { const p = Array.from({ length: h }, (_, y) => Array.from({ length: b }, (_u, x) => (x < s.b && y < s.h ? s.pixel[y * s.b + x] : s.tiefe === 1 ? '0' : String(2 ** s.tiefe - 1))).join('')).join(''); return { ...s, b, h, pixel: p }; }
/** Andere Farbtiefe, so ähnlich wie möglich */
export function tiefeAendern(s, t) { const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), z = PALETTEN[t].map(rgb), karte = PALETTEN[s.tiefe].map((c) => { const q = rgb(c); return String(z.map((r, i) => [r.reduce((n, x, j) => n + (x - q[j]) ** 2, 0), i]).sort((x, y) => x[0] - y[0] || x[1] - y[1])[0][1]); }); return { ...s, tiefe: t, pixel: [...s.pixel].map((c) => karte[+c]).join('') }; }
/** Warum sich der Text im Bitfeld nicht als Bild lesen lässt, mit Zeile und Stelle, sonst '' */
export function bildFehler(t, s) {
  const roh = String(t).split('\n');
  for (const [y, z] of roh.entries()) {
    const i = z.search(/[^01\s]/); if (i < 0) continue;
    const c = z[i], wo = `Zeile ${y + 1}, Zeichen ${i + 1}: `, fremd = findeFremd(c, ['unsichtbar']);
    if (fremd) return wo + sagFremd(fremd);
    return wo + (/[oO]/.test(c) ? `${c} ist ein Buchstabe und keine Null. Hier geht nur 0 oder 1.` : /\p{L}/u.test(c) ? `${c} ist ein Buchstabe, hier geht nur 0 oder 1.` : `${zeichenName(c)} gehört nicht hinein, hier geht nur 0 oder 1.`);
  }
  const zeilen = roh.map((z) => z.replace(/\s/g, '')).filter(Boolean); if (!zeilen.length) return 'Hier stehen noch keine Bits. Schreib für jede Zeile des Bildes eine Zeile aus 0 und 1.';
  if (bildAus(t, s)) return ''; const b = zeilen.length > 1 ? Math.max(...zeilen.map((z) => Math.ceil(z.length / s.tiefe))) : s.b, h = zeilen.length > 1 ? zeilen.length : Math.ceil(zeilen[0].length / s.tiefe / b); return `Das Bild wäre ${b} mal ${h} Pixel groß. Höchstens 32 mal 32 Pixel gehen.`;
}
/** Bits als Bild lesen. Zeilenumbrüche geben die Breite vor, sonst bleibt sie. */
export function bildAus(t, s) { const zeilen = String(t).split('\n').map((z) => z.replace(/\s/g, '')).filter(Boolean); if (!zeilen.length || zeilen.some((z) => /[^01]/.test(z))) return null; const b = zeilen.length > 1 ? Math.max(...zeilen.map((z) => Math.ceil(z.length / s.tiefe))) : s.b, alles = zeilen.length > 1 ? zeilen.map((z) => z.padEnd(b * s.tiefe, '0')).join('') : zeilen[0], h = Math.ceil(alles.length / s.tiefe / b); if (b < 1 || b > 32 || h < 1 || h > 32) return null; return { ...s, b, h, pixel: Array.from({ length: b * h }, (_, i) => String(parseInt(alles.slice(i * s.tiefe, (i + 1) * s.tiefe).padEnd(s.tiefe, '0') || '0', 2))).join('') }; }
export const hexFarbe = ({ r, g, b }) => '#' + [r, g, b].map((x) => (+x).toString(16).toUpperCase().padStart(2, '0')).join('');

// ---------------------------------------------------------------- Einheiten: Faktor in Bit
const V = ['k', 'M', 'G', 'T'];
export const EINHEITEN = { Bit: [1n, 'Bit'], Byte: [8n, 'Byte'], ...Object.fromEntries(V.map((v, i) => [v === 'k' ? 'KB' : v + 'B', [8n * 1000n ** BigInt(i + 1), `${['Kilo', 'Mega', 'Giga', 'Tera'][i]}byte`]])), ...Object.fromEntries(['Ki', 'Mi', 'Gi', 'Ti'].map((v, i) => [v + 'B', [8n * 1024n ** BigInt(i + 1), `${['Kibi', 'Mebi', 'Gibi', 'Tebi'][i]}byte`]])), ...Object.fromEntries(V.map((v, i) => [v + 'bit', [1000n ** BigInt(i + 1), `${['Kilo', 'Mega', 'Giga', 'Tera'][i]}bit`]])) };
export const anzeige = (e) => (e === 'KB' ? 'kB' : e);
export function wandle(wert, von, nach) { const w = typeof wert === 'object' ? wert : liesKomma(wert, true); if (!w || w.z < 0n) return null; return bruch(w.z * EINHEITEN[von][0], w.n * EINHEITEN[nach][0]); }
export const passend = (bits, binaer = false) => { const l = binaer ? ['TiB', 'GiB', 'MiB', 'KiB', 'Byte'] : ['TB', 'GB', 'MB', 'KB', 'Byte']; return l.find((e) => bits >= EINHEITEN[e][0]) ?? 'Bit'; };
export const rund = (b, stellen = 2) => { const f = 10n ** BigInt(stellen), q = (b.z * f * 2n + b.n) / (b.n * 2n), t = alsKomma(bruch(q, f)), genau = q * b.n === b.z * f; return { t, genau }; };
export const GROESSEN = { b: 'Breite', h: 'Höhe', tiefe: 'Farbtiefe', rate: 'Abtastrate', bits: 'Abtasttiefe', kanaele: 'Kanäle', sek: 'Sekunden' };
const ohneEinheitHinweis = (t) => (/[a-zäöü]/i.test(t) ? ' Schreib nur die Zahl, ohne Einheit.' : '');
export function dateigroesse(s) {
  const k = s.art === 'bild' ? ['b', 'h', 'tiefe'] : ['rate', 'bits', 'kanaele', 'sek'], z = [];
  for (const x of k) { const roh = String(s[x] ?? '').trim(), w = lies(roh, 10); if (w === null || w < 0n) return { feld: x, fehler: !roh ? `${GROESSEN[x]}: Hier fehlt noch eine Zahl.` : w < 0n ? `${GROESSEN[x]}: Die Zahl darf nicht negativ sein.` : fremdHinweis(roh) ? `${GROESSEN[x]}: ${fremdHinweis(roh)}` : `${GROESSEN[x]}: ${zitat(roh)} ist keine ganze Zahl.${ohneEinheitHinweis(roh)}` }; z.push(w); }
  const bits = z.reduce((a, b) => a * b, 1n), roh = String(s.tempo ?? '').trim(), t = liesKomma(roh, true), zeit = t && t.z > 0n ? bruch(bits * t.n, t.z * EINHEITEN[s.einheit][0]) : null;
  const tempoFehler = !roh || zeit ? '' : t ? 'Datenrate: Sie muss größer als 0 sein.' : `Datenrate: ${fremdHinweis(roh) || `${zitat(roh)} ist keine Zahl.${ohneEinheitHinweis(roh) && ' Die Einheit wählst du daneben aus.'}`}`;
  return { z, bits, zeit, tempoFehler };
}
export const dauer = (b) => { const s = Number(b.z) / Number(b.n), t = (x) => String(x).replace('.', ','); return s < 0.001 ? 'unter 1 Millisekunde' : s < 1 ? `${t(Math.round(s * 1e4) / 10)} Millisekunden` : s < 120 ? `${t(Math.round(s * 100) / 100)} Sekunden` : s < 7200 ? `${t(Math.round(s / 6) / 10)} Minuten` : `${t(Math.round(s / 360) / 10)} Stunden`; };

// ---------------------------------------------------------------- Üben
export const UEBUNGEN = { dezbin: 'Dezimal in binär', bindez: 'Binär in dezimal', binhex: 'Binär in hexadezimal', hexbin: 'Hexadezimal in binär', dezhex: 'Dezimal in hexadezimal', negbin: 'Negative Zahl als Zweierkomplement', binneg: 'Zweierkomplement lesen', plus: 'Binär addieren', einheit: 'Einheiten umrechnen' };
const SO_SCHREIBEN = { 2: 'Schreib die Antwort als Binärzahl, nur mit 0 und 1.', 10: 'Schreib die Antwort als ganze Zahl, nur mit Ziffern.', 16: 'Schreib die Antwort hexadezimal, mit 0 bis 9 und A bis F.' };
// Die gefragte Einheit darf hinter der Zahl stehen: „7000 Byte“. B ist Byte, b wäre Bit.
const DAHINTER = { Byte: /([\d\s])\s*(?:[Bb]ytes?|B)$/, Bit: /([\d\s])\s*[Bb]its?$/, KB: /([\d\s])\s*(?:kB|KB|[Kk]ilobytes?)$/, MB: /([\d\s])\s*(?:MB|[Mm]egabytes?)$/, KiB: /([\d\s])\s*(?:KiB|[Kk]ibibytes?)$/, Mbit: /([\d\s])\s*(?:M[Bb]it|[Mm]egabits?)$/ };
/** Ergebnis: { frage, loesung, ok(text), hinweis(text) }. hinweis sagt, warum sich die Antwort nicht lesen lässt ('' wenn doch): Sie zählt dann nicht als Versuch. */
export function uebung(art, schwer, zufall = Math.random) {
  const bis = [16, 64, 256][schwer - 1], z = 2 + Math.floor(zufall() * (bis - 2)), n = [4, 8, 8][schwer - 1], x = BigInt(z), b = x.toString(2), hx = x.toString(16).toUpperCase(), neg = -1n - BigInt(Math.floor(zufall() * 2 ** (n - 1)));
  const ist = (basis, w, rein = (t) => t, sonst = () => SO_SCHREIBEN[basis]) => ({ ok: (t) => lies(rein(t), basis) === w, hinweis: (t) => (lies(rein(t), basis) === null ? sonst(rein(t)) : '') });
  if (art === 'dezbin') return { frage: `Schreibe ${z} als Binärzahl.`, loesung: b, ...ist(2, x) }; if (art === 'bindez') return { frage: `Welche Dezimalzahl ist ${gruppiert(b)}?`, loesung: String(z), ...ist(10, x) }; if (art === 'binhex') return { frage: `Schreibe ${gruppiert(b)} hexadezimal.`, loesung: hx, ...ist(16, x) }; if (art === 'hexbin') return { frage: `Schreibe die Hexadezimalzahl ${hx} binär.`, loesung: b, ...ist(2, x) }; if (art === 'dezhex') return { frage: `Schreibe ${z} hexadezimal.`, loesung: hx, ...ist(16, x) };
  if (art === 'negbin') { const m = muster(neg, n); return { frage: `Schreibe ${dez(neg)} im Zweierkomplement mit ${n} Bit.`, loesung: m, ok: (t) => t.replace(/\s/g, '') === m, hinweis: (t) => (/^[01\s]+$/.test(t) ? '' : SO_SCHREIBEN[2]) }; } if (art === 'binneg') return { frage: `Welche Zahl ist ${gruppiert(muster(neg, n))} im Zweierkomplement mit ${n} Bit?`, loesung: String(neg), ...ist(10, neg) };
  if (art === 'plus') { const y = BigInt(1 + Math.floor(zufall() * (bis - 1))); return { frage: `Rechne binär: ${gruppiert(b)} + ${gruppiert(y.toString(2))}`, loesung: (x + y).toString(2), ...ist(2, x + y) }; }
  const p = [['KB', 'Byte'], ['MB', 'KB'], ['GB', 'MB'], ['KiB', 'Byte'], ['MiB', 'KiB'], ['Byte', 'Bit'], ['MB', 'Mbit']].slice(0, [3, 6, 7][schwer - 1]), [v, a] = p[Math.floor(zufall() * p.length)], w = 1 + Math.floor(zufall() * 9), e = wandle(String(w), v, a); return { frage: `Wie viele ${EINHEITEN[a][1]} sind ${w} ${anzeige(v)}?`, loesung: String(e.z), ...ist(10, e.z, (t) => String(t).trim().replace(DAHINTER[a], '$1'), (t) => (/[a-zäöü]/i.test(t) ? `Gefragt sind ${EINHEITEN[a][1]}. Schreib nur die Zahl, ohne Einheit.` : SO_SCHREIBEN[10])) };
}

// ---------------------------------------------------------------- Prüfen
export function ergebnis(s, a = s.offen) {
  const z = s[a]; switch (a) {
    case 'umrechnen': { const x = lies(z.text, z.von); return x === null ? '' : inBasis(x, z.nach); } case 'komplement': return komplement(z).m ?? ''; case 'fest': { const r = festkomma(z); return r.fehler ? '' : `${r.vor.replace(/^0+(?=.)/, '')},${r.bits}`; } case 'gleit': { const r = gleitkomma(z); return r.fehler ? '' : `${r.vz} ${r.exp} ${r.man}`; }
    case 'rechnen': return rechneBits(z).e ?? ''; case 'zeichen': { if (z.richtung === 'text') return utf8(z.text).map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' '); const l = liesBytes(z.codes, z.als); return l ? alsText(l) ?? '' : ''; } case 'bild': return bildBits(z).map((x) => x.join('')).join('\n'); case 'farbe': return hexFarbe(z);
    case 'einheiten': { const w = wandle(z.wert, z.von, z.nach); return w ? alsKomma(w) : ''; } case 'groesse': { const r = dateigroesse(z); return r.fehler ? '' : String(r.bits / 8n); } default: return ''; }
}
/** In welchen Zeilen noch Pixel nicht stimmen. Nur die Zeilennummern, nicht die Lösung. */
function pixelFehler(ist, soll) {
  const n = ist[0]?.length ?? 0; if (!n || soll.length !== n * ist.length) return 'Das Bild stimmt noch nicht.';
  const falsch = ist.flatMap((x, y) => (x === soll.slice(y * n, (y + 1) * n) ? [] : [y + 1])); return falsch.length === 1 ? `In Zeile ${falsch[0]} stimmt noch mindestens ein Pixel nicht.` : falsch.length > 3 ? `In ${falsch.length} Zeilen stimmen noch Pixel nicht. Fang mit Zeile ${falsch[0]} an.` : `In den Zeilen ${falsch.slice(0, -1).join(', ')} und ${falsch.at(-1)} stimmen noch Pixel nicht.`;
}
export function pruefe(s0, spec) {
  const s = voll(s0), a = spec.bereich ?? s.offen, z = s[a], out = [], ja = (ok, g, b) => out.push({ ok: !!ok, text: ok ? g : b }), eng = (t) => String(t ?? '').replace(/[\s\u202f]/g, '').replace('−', '-').replace(/^\+/, '').toUpperCase(); if (!z || !TITEL[a]) return [{ ok: false, text: `Den Bereich „${a}“ gibt es nicht.` }]; const wo = TITEL[a];
  if (spec.zahl !== undefined) ja(eng(z.text ?? z.zahl ?? z.wert).replace(/^0+(?=.)/, '') === eng(spec.zahl).replace(/^0+(?=.)/, ''), `${wo}: ${spec.zahl} ist eingegeben.`, `Gib bei „${wo}“ ${spec.zahl} ein.`);
  if (spec.von) ja(String(z.von) === spec.von, `Umgerechnet wird aus ${NAMEN[spec.von] ? `der ${NAMEN[spec.von]}` : anzeige(spec.von)}.`, `Stelle links ${NAMEN[spec.von] ?? anzeige(spec.von)} ein.`); if (spec.nach) ja(String(z.nach) === spec.nach, `Umgerechnet wird in ${NAMEN[spec.nach] ? `eine ${NAMEN[spec.nach]}` : anzeige(spec.nach)}.`, `Stelle rechts ${NAMEN[spec.nach] ?? anzeige(spec.nach)} ein.`);
  if (spec.bits) ja(String(z.bits ?? z.art) === spec.bits, `Es wird mit ${spec.bits} Bit gerechnet.`, `Stelle ${spec.bits} Bit ein.`); if (spec.a) ja(eng(z.a).replace(/^0+(?=.)/, '') === eng(spec.a).replace(/^0+(?=.)/, ''), 'Die erste Zahl stimmt.', 'Die erste Zahl stimmt noch nicht.'); if (spec.b) ja(eng(z.b).replace(/^0+(?=.)/, '') === eng(spec.b).replace(/^0+(?=.)/, ''), 'Die zweite Zahl stimmt.', 'Die zweite Zahl stimmt noch nicht.'); if (spec.op) ja(z.op === spec.op, `${OPS[spec.op]} ist eingestellt.`, `Wähle „${OPS[spec.op]}“.`);
  if (spec.text !== undefined) ja(a === 'zeichen' && (z.richtung === 'text' ? z.text : ergebnis(s, a)).trim() === spec.text, 'Der Text stimmt.', 'Der Text stimmt noch nicht.');
  if (spec.ergebnis !== undefined) ja(eng(ergebnis(s, a)) === eng(spec.ergebnis), 'Das Ergebnis stimmt.', 'Das Ergebnis stimmt noch nicht.');
  if (a === 'bild') { if (spec.breite) ja(z.b === +spec.breite, `Das Bild ist ${spec.breite} Pixel breit.`, `Das Bild soll ${spec.breite} Pixel breit sein.`); if (spec.hoehe) ja(z.h === +spec.hoehe, `Das Bild ist ${spec.hoehe} Pixel hoch.`, `Das Bild soll ${spec.hoehe} Pixel hoch sein.`); if (spec.tiefe) ja(z.tiefe === +spec.tiefe, `Jeder Pixel hat ${spec.tiefe} Bit.`, `Stelle ${2 ** +spec.tiefe} Farben ein.`); if (spec.pixel) { const soll = spec.pixel.replace(/[\s/]/g, ''), ist = bildBits(z).map((x) => x.join('')); ja(ist.join('') === soll, 'Das Bild stimmt.', pixelFehler(ist, soll)); } if (spec.gemalt) { const f = [...z.pixel].filter((c) => c !== (z.tiefe === 1 ? '0' : String(2 ** z.tiefe - 1))).length; ja(f >= +spec.gemalt, 'Dein Bild ist gemalt.', `Male mindestens ${spec.gemalt} Pixel aus.`); } if (spec.farben) { const n = new Set(z.pixel).size; ja(n >= +spec.farben, `Du benutzt ${n} Farben.`, `Benutze mindestens ${spec.farben} verschiedene Farben.`); } }
  if (spec.richtig) ja(s.ueben.richtig >= +spec.richtig, `${s.ueben.richtig} Übungen richtig gelöst.`, `Löse unter „Üben“ noch ${+spec.richtig - s.ueben.richtig} Aufgaben richtig.`); if (!out.length) ja(ergebnis(s, a), 'Es gibt ein Ergebnis.', 'Es gibt noch kein Ergebnis.'); return out;
}
