// Digitale Schaltungen: Bauteile, Simulation, Wahrheitstabelle, Formeln (ohne Oberfläche, läuft auch in Node).
//
// Schaltung: { teile: [{ id, art, x, y, n, inv, name, farbe, an, takt, modul }], draehte: [{ von: [id, aus], nach: [id, ein] }], module: { Name: Schaltung } }
import { findeFremd, sagFremd } from '../../js/fremdzeichen.js';

const alle = (e) => e.every(Boolean), eins = (e) => e.some(Boolean), ungerade = (e) => e.filter(Boolean).length % 2 === 1;

/** art → { titel, gruppe, ein (Namen der Eingänge oder Anzahl veränderbar), aus, f(eingänge, speicher, teil) } */
export const ARTEN = {
  schalter: { titel: 'Schalter', gruppe: 'Ein/Aus', ein: [], aus: [''], f: (e, m, t) => [!!t.an] },
  taster: { titel: 'Taster', gruppe: 'Ein/Aus', ein: [], aus: [''], f: (e, m, t) => [!!t.an] },
  takt: { titel: 'Taktgeber', gruppe: 'Ein/Aus', ein: [], aus: [''], f: (e, m, t) => [!!t.an] },
  led: { titel: 'LED', gruppe: 'Ein/Aus', ein: [''], aus: [], f: () => [] },
  anzeige: { titel: 'Hex-Anzeige', gruppe: 'Ein/Aus', ein: ['8', '4', '2', '1'], aus: [], f: () => [] },
  segment: { titel: '7-Segment-Anzeige', gruppe: 'Ein/Aus', ein: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], aus: [], f: () => [] },
  eins: { titel: 'Konstante 1', gruppe: 'Ein/Aus', ein: [], aus: [''], f: () => [true] },
  null: { titel: 'Konstante 0', gruppe: 'Ein/Aus', ein: [], aus: [''], f: () => [false] },
  text: { titel: 'Beschriftung', gruppe: 'Ein/Aus', ein: [], aus: [], f: () => [] },
  and: { titel: 'UND', gruppe: 'Gatter', viele: true, aus: [''], zeichen: '&', f: (e) => [alle(e)] },
  or: { titel: 'ODER', gruppe: 'Gatter', viele: true, aus: [''], zeichen: '≥1', f: (e) => [eins(e)] },
  not: { titel: 'NICHT', gruppe: 'Gatter', ein: [''], aus: [''], neg: true, zeichen: '1', f: (e) => [!e[0]] },
  xor: { titel: 'XOR', gruppe: 'Gatter', viele: true, aus: [''], zeichen: '=1', f: (e) => [ungerade(e)] },
  nand: { titel: 'NAND', gruppe: 'Gatter', viele: true, aus: [''], neg: true, zeichen: '&', f: (e) => [!alle(e)] },
  nor: { titel: 'NOR', gruppe: 'Gatter', viele: true, aus: [''], neg: true, zeichen: '≥1', f: (e) => [!eins(e)] },
  xnor: { titel: 'XNOR', gruppe: 'Gatter', viele: true, aus: [''], neg: true, zeichen: '=1', f: (e) => [!ungerade(e)] },
  ha: { titel: 'Halbaddierer', gruppe: 'Bausteine', ein: ['A', 'B'], aus: ['S', 'Ü'], zeichen: 'HA', f: ([a, b]) => [a !== b, a && b] },
  va: { titel: 'Volladdierer', gruppe: 'Bausteine', ein: ['A', 'B', 'Ü'], aus: ['S', 'Ü'], zeichen: 'VA', f: (e) => [ungerade(e), e.filter(Boolean).length > 1] },
  rs: { titel: 'RS-Flipflop', gruppe: 'Bausteine', ein: ['S', 'R'], aus: ['Q', 'Q̅'], zeichen: 'RS', speicher: true, f: ([s, r], m) => { if (s && !r) m.q = true; if (r && !s) m.q = false; return [!!m.q, !m.q]; } },
  d: { titel: 'D-Flipflop', gruppe: 'Bausteine', ein: ['D', 'C'], aus: ['Q', 'Q̅'], zeichen: 'D', takt: 1, speicher: true, f: ([d, c], m) => { if (c && !m.c && !m.neu) m.q = d; m.c = c; return [!!m.q, !m.q]; } },
  jk: { titel: 'JK-Flipflop', gruppe: 'Bausteine', ein: ['J', 'C', 'K'], aus: ['Q', 'Q̅'], zeichen: 'JK', takt: 1, speicher: true, f: ([j, c, k], m) => { if (c && !m.c && !m.neu) m.q = j && k ? !m.q : j ? true : k ? false : !!m.q; m.c = c; return [!!m.q, !m.q]; } },
  t: { titel: 'T-Flipflop', gruppe: 'Bausteine', ein: ['T', 'C'], aus: ['Q', 'Q̅'], zeichen: 'T', takt: 1, speicher: true, f: ([t, c], m) => { if (c && !m.c && t && !m.neu) m.q = !m.q; m.c = c; return [!!m.q, !m.q]; } },
  dek: { titel: '7-Segment-Dekoder', gruppe: 'Bausteine', ein: ['8', '4', '2', '1'], aus: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], zeichen: 'BIN/7S', f: (e) => segmente(zahl(e)) },
  modul: { titel: 'Eigener Baustein', gruppe: 'Eigene' },
};
export const zahl = (e) => e.reduce((s, b) => s * 2 + (b ? 1 : 0), 0);
const SEG = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg', 'abcefg', 'cdefg', 'adef', 'bcdeg', 'adefg', 'aefg'];
export const segmente = (n) => [...'abcdefg'].map((c) => SEG[n].includes(c));

const oben = (l) => [...l].sort((a, b) => a.y - b.y || a.x - b.x);
export const eingabeTeile = (s) => oben(s.teile.filter((t) => ['schalter', 'taster', 'takt'].includes(t.art)));
export const ausgabeTeile = (s) => oben(s.teile.filter((t) => t.art === 'led'));
export function einNamen(t, s) {
  if (t.art === 'modul') return eingabeTeile(s.module?.[t.modul] ?? { teile: [] }).map((x) => x.name || '');
  const a = ARTEN[t.art];
  return a.viele ? Array(t.n ?? 2).fill('') : a.ein;
}
export function ausNamen(t, s) {
  return t.art === 'modul' ? ausgabeTeile(s.module?.[t.modul] ?? { teile: [] }).map((x) => x.name || '') : ARTEN[t.art].aus;
}

/** Laufende Schaltung: hält die Werte aller Ausgänge und die Zustände der Flipflops. */
export class Lauf {
  constructor(s) { this.werte = new Map(); this.speicher = new Map(); this.schwingt = false; this.unruhig = new Set(); this.setze(s); }

  /** Schaltung (nach einer Änderung) übernehmen; Werte und Speicher gleich gebliebener Teile bleiben erhalten. */
  setze(s) {
    this.s = s;
    this.teile = new Map(s.teile.map((t) => [t.id, t]));
    this.zufluss = new Map();
    this.abfluss = new Map();
    for (const d of s.draehte) {
      if (!this.teile.has(d.von[0]) || !this.teile.has(d.nach[0])) continue;
      if (!this.zufluss.has(d.nach[0])) this.zufluss.set(d.nach[0], []);
      this.zufluss.get(d.nach[0])[d.nach[1]] = d.von;
      if (!this.abfluss.has(d.von[0])) this.abfluss.set(d.von[0], new Set());
      this.abfluss.get(d.von[0]).add(d.nach[0]);
    }
    for (const id of this.werte.keys()) if (!this.teile.has(id)) { this.werte.delete(id); this.speicher.delete(id); }
    this.getaktet = new Set(s.teile.filter((t) => ARTEN[t.art]?.takt !== undefined || (t.art === 'modul' && merkt(s.module?.[t.modul], s.module ?? {}))).map((t) => t.id));
    // neue Flipflops: das Einschwingen beim Einbauen zählt nicht als Taktflanke
    const neu = s.teile.filter((t) => !this.speicher.has(t.id)).map((t) => { const m = { neu: true }; this.speicher.set(t.id, m); return m; });
    this.rechne(s.teile.map((t) => t.id));
    for (const m of neu) delete m.neu;
  }

  wert(id, n = 0) { return !!this.werte.get(id)?.[n]; }
  eingaenge(t) {
    const z = this.zufluss.get(t.id) ?? [];
    return einNamen(t, this.s).map((_, i) => (z[i] ? this.wert(...z[i]) : false) !== !!t.inv?.[i]);
  }

  /** Änderungen ausbreiten: erst die Gatter, eins nach dem anderen (so funktionieren auch rückgekoppelte), dann alle getakteten Teile
      gemeinsam. Sie lesen ihre Eingänge, bevor eines umschaltet, sonst liefe eine 1 mit einem Takt durch das ganze Schieberegister. */
  rechne(ids) {
    const q = [], getaktet = new Set(), drin = new Set(), dazu = (id) => { if (this.getaktet.has(id)) getaktet.add(id); else if (!drin.has(id)) { drin.add(id); q.push(id); } };
    let n = 0;
    const grenze = 400 + this.s.teile.length * 60, spaet = grenze - (this.s.teile.length * 4 + 40);
    // unruhig: was sich kurz vor der Grenze noch ändert, gehört zur Schwingung
    const setze = (id, neu) => { const alt = this.werte.get(id); this.werte.set(id, neu); if (!alt || alt.length !== neu.length || alt.some((x, i) => x !== neu[i])) { if (n > spaet) this.unruhig.add(id); for (const z of this.abfluss.get(id) ?? []) dazu(z); } };
    ids.forEach(dazu);
    this.schwingt = false; this.unruhig = new Set();
    while (q.length || getaktet.size) {
      if (++n > grenze) { this.schwingt = true; return; }
      if (q.length) { const id = q.shift(); drin.delete(id); const x = this.teile.get(id); if (x) setze(id, this.auswerten(x)); continue; }
      const l = [...getaktet].map((id) => this.teile.get(id)).filter(Boolean); getaktet.clear();
      l.map((x) => [x.id, this.auswerten(x)]).forEach((x) => setze(...x));
    }
  }

  auswerten(t) {
    const e = this.eingaenge(t);
    const m = this.speicher.get(t.id);
    if (t.art !== 'modul') return ARTEN[t.art].f(e, m, t).map(Boolean);
    const def = this.s.module?.[t.modul];
    if (!def) return [];
    if (!m.lauf || m.def !== def) { m.def = def; m.lauf = new Lauf(structuredClone({ ...def, module: this.s.module })); }
    const ein = eingabeTeile(m.lauf.s);
    ein.forEach((x, i) => { x.an = e[i]; });
    m.lauf.rechne(ein.map((x) => x.id));
    if (m.lauf.schwingt) { this.schwingt = true; this.unruhig.add(t.id); }
    return ausgabeTeile(m.lauf.s).map((x) => m.lauf.eingaenge(x)[0]);
  }
}

/** Kommt ein eigener Baustein (auch über Umwege) in sich selbst vor? */
export function enthaelt(module, name, gesucht) {
  return name === gesucht || !!module[name]?.teile.some((t) => t.art === 'modul' && enthaelt(module, t.modul, gesucht));
}
/** Warum sich die Fläche s nicht als Baustein name speichern lässt; leer, wenn nichts dagegen spricht */
export function bausteinHindernis(s, name) {
  if (!eingabeTeile(s).length || !ausgabeTeile(s).length) return 'Ein Baustein braucht mindestens einen Schalter (Eingang) und eine LED (Ausgang).';
  return s.teile.some((t) => t.art === 'modul' && enthaelt(s.module, t.modul, name)) ? 'Ein Baustein kann sich nicht selbst enthalten.' : '';
}

const hatSpeicher = (s, module = s.module ?? {}) => s.teile.some((t) => ARTEN[t.art]?.speicher || (t.art === 'modul' && module[t.modul] && hatSpeicher(module[t.modul], module)));
/** Behält die Schaltung etwas über einen Takt hinaus, durch Flipflops oder durch Rückkopplung, auch tief in Bausteinen? */
const merkt = (s, module = s?.module ?? {}) => !!s && (hatSpeicher(s, module) || hatKreis(s) || s.teile.some((t) => t.art === 'modul' && merkt(module[t.modul], module)));
function hatKreis(s) {
  const farbe = new Map(), nach = new Map();
  for (const d of s.draehte) { if (!nach.has(d.von[0])) nach.set(d.von[0], []); nach.get(d.von[0]).push(d.nach[0]); }
  const geh = (id) => { if (farbe.get(id) === 1) return true; if (farbe.get(id) === 2) return false; farbe.set(id, 1); const k = (nach.get(id) ?? []).some(geh); farbe.set(id, 2); return k; };
  return s.teile.some((t) => geh(t.id));
}

/** Namen für Ein- und Ausgänge; fehlende werden ergänzt (A, B, C … und f, g … bzw. LED-Nummer). */
export function benannt(s) {
  const frei = (l, vorrat) => { const da = new Set(l.map((t) => t.name).filter(Boolean)); return l.map((t) => t.name || (() => { const n = vorrat.find((x) => !da.has(x)) ?? '?'; da.add(n); return n; })()); };
  const ein = eingabeTeile(s), aus = ausgabeTeile(s);
  return { ein, aus, einNamen: frei(ein, [...'ABCDEFGHIJKLMNOP']), ausNamen: frei(aus, aus.length === 1 ? ['f'] : [...'fghijklmnopqrstu']) };
}

/** Wahrheitstabelle. zeilen: [{ ein: bool[], aus: bool[], verboten?: bool[] }]
    Bei einer Schaltung mit Speicher wird jede Zeile aus allen erreichten Vorzuständen ausgewertet. aus[i] = null: Der Wert hängt davon ab, was vorher war. */
export function tabelle(s, max = 10) {
  const b = benannt(s);
  if (!b.ein.length || !b.aus.length) return { ...b, zeilen: [], fehler: 'Für eine Wahrheitstabelle brauchst du mindestens einen Schalter und eine LED.' };
  if (b.ein.length > max) return { ...b, zeilen: [], fehler: `Mit ${b.ein.length} Eingängen hätte die Tabelle ${2 ** b.ein.length} Zeilen, das ist zu viel (höchstens ${max} Eingänge).` };
  const speicher = merkt(s);
  const k = structuredClone(s), ein = eingabeTeile(k), aus = ausgabeTeile(k), zeilen = [], zahlen = 2 ** ein.length;
  const stelle = (l, n) => { ein.forEach((t, i) => { t.an = !!((n >> (ein.length - 1 - i)) & 1); }); l.rechne(ein.map((t) => t.id)); return l; };
  for (const t of ein) t.an = false; // der Anfang hängt nicht davon ab, wie die Schalter gerade stehen
  const start = new Lauf(k), lies = (l) => aus.map((t) => l.eingaenge(t)[0]);
  const vorher = speicher ? vorzustaende(start, ein.length, stelle) : null, verboten = speicher ? verbotene(k, aus) : null;
  for (let n = 0; n < zahlen; n++) {
    if (!speicher) { stelle(start, n); zeilen.push({ ein: ein.map((t) => t.an), aus: lies(start) }); continue; }
    let werte = null; const gesperrt = new Set(), wackelt = new Set();
    for (const z of vorher) { const l = stelle(klon(z), n), w = lies(l); werte = werte ? werte.map((x, i) => (x === w[i] ? x : null)) : w; for (const id of verboten(l)) gesperrt.add(id); if (l.schwingt) for (const id of l.unruhig) wackelt.add(id); if (werte.every((x) => x === null)) break; }
    const quelle = (t) => k.draehte.find((d) => d.nach[0] === t.id)?.von[0];
    const schwingt = aus.map((t) => wackelt.has(quelle(t)));
    zeilen.push({ ein: ein.map((t) => t.an), aus: werte, verboten: aus.map((t) => gesperrt.has(quelle(t))), ...(schwingt.some(Boolean) && { schwingt }) });
  }
  return { ...b, zeilen, speicher };
}

/** Kopie eines Laufs samt Flipflops und Bausteinen, zum Ausprobieren von hier aus */
const klon = (l) => Object.assign(Object.create(Lauf.prototype), l, { werte: new Map(l.werte), speicher: new Map([...l.speicher].map(([id, m]) => [id, { ...m, lauf: m.lauf && klon(m.lauf) }])) });
/** Zustände, die sich vom Anfang aus durch Schalten erreichen lassen (höchstens 64). Bei vielen Eingängen nur alle 1, alle 0 und je einer. */
function vorzustaende(start, n, stelle) {
  const voll = 2 ** n - 1, proben = n <= 4 ? Array.from({ length: voll + 1 }, (_, i) => voll - i) : [voll, 0, ...Array.from({ length: n }, (_, i) => [1 << i, voll ^ (1 << i)]).flat()];
  const bild = (l) => JSON.stringify([...l.werte, ...[...l.speicher].map(([id, m]) => [id, m.q, m.c, m.lauf && bild(m.lauf)])]);
  const l = [start], da = new Set([bild(start)]), grenze = n > 6 ? 8 : 64;
  for (let i = 0; i < l.length && l.length < grenze; i++) for (const p of proben) { const x = stelle(klon(l[i]), p), b = bild(x); if (!da.has(b) && l.length < grenze) { da.add(b); l.push(x); } }
  return l;
}
/** Verbotene Belegung eines RS-Speichers: S = R = 1 beim RS-Flipflop, beim Latch aus zwei NOR (NAND) beide Ausgänge 0 (1). Gibt die betroffenen Teile. */
function verbotene(s, aus) {
  const draht = (a, b) => s.draehte.some((d) => d.von[0] === a.id && d.nach[0] === b.id), rs = s.teile.filter((t) => t.art === 'rs');
  const paare = s.teile.flatMap((a, i) => (a.art === 'nor' || a.art === 'nand' ? s.teile.slice(i + 1).filter((b) => b.art === a.art && draht(a, b) && draht(b, a) && aus.some((x) => draht(a, x) || draht(b, x))).map((b) => [a, b]) : []));
  return (l) => [...rs.filter((t) => l.eingaenge(t).every(Boolean)), ...paare.filter(([a, b]) => l.wert(a.id) === (a.art === 'nand') && l.wert(b.id) === (a.art === 'nand')).flat()].map((t) => t.id);
}

// ---------------------------------------------------------------- Formeln

/** Warum das Zeichen an der Stelle p in keine Formel gehört */
function zeichenFehler(s, p) {
  const rest = s.slice(p).trim(), c = [...rest][0], davor = [...s.slice(0, s.indexOf(c, p)).trim()].at(-1), teile = c.normalize('NFD');
  const fremd = findeFremd(c, ['unsichtbar']); if (fremd) return sagFremd(fremd);
  if (/[\u0304\u0305\u033f¯‾]/.test(teile)) { const x = /^\p{L}/u.test(teile) ? teile[0] : davor && /\p{L}/u.test(davor) ? davor : 'A'; return `Den Strich über dem Buchstaben verstehe ich nicht. Für NICHT ${x} schreib ¬${x}.`; }
  if (c === ',') return 'Das Komma verstehe ich nicht. Zwei Formeln trennst du mit ; oder mit einer neuen Zeile.';
  if (c === '\\') return `Das Zeichen \\ verstehe ich nicht. Für ODER schreib ∨, |, + oder oder.`;
  if (c === '/' && !rest.startsWith('/\\')) return 'Das Zeichen / verstehe ich nicht. Für UND schreib ∧ oder &, für NICHT ¬ oder !.';
  if ('•×∙⋅∗./'.includes(c)) return `Das Zeichen „${c}“ verstehe ich nicht. Für UND schreib ∧, &, * oder und.`;
  if ('-−–—'.includes(c)) return `Das Zeichen „${c}“ verstehe ich nicht. Für NICHT schreib ¬ oder !, zum Beispiel ¬A.`;
  if (c === '=') return 'Das Zeichen = steht nur vor der Formel, zum Beispiel f = A ∧ B. Für „genau dann, wenn“ schreib ↔.';
  return `Das Zeichen „${c}“ verstehe ich nicht. Erlaubt sind ∧ ∨ ¬ ⊕ → ↔, runde Klammern und die Wörter und, oder, nicht.`;
}
/** „AB“ ist ein Name, gemeint ist oft A ∧ B. Nur ein Hinweis, gebaut wird trotzdem. v: die Namen der Schalter. */
export function zusammengeschrieben(v) {
  const x = v.find((n) => /^(A[BCD]{1,3}|BC)$/.test(n) && new Set(n).size === n.length && v.every((o) => o === n || o.length === 1));
  return x ? `„${x}“ habe ich als einen einzigen Namen gelesen. Für ${[...x].join(' UND ')} schreib ${[...x].join(' ∧ ')}.` : '';
}

/** Formel lesen. Baum: { op: 'v'|'k'|'not'|'and'|'or'|'xor'|'imp'|'aeq'|'nand'|'nor', … } */
export function liesFormel(text) {
  const t = [];
  const re = /\s*(<->|<=>|->|=>|&&|\|\||[()¬!~∧&*·∨|+⊕^→↔≡'’01]|NICHT\b|NOT\b|UND\b|AND\b|ODER\b|OR\b|XNOR\b|XOR\b|NAND\b|NOR\b|nicht\b|not\b|und\b|and\b|oder\b|or\b|xnor\b|xor\b|nand\b|nor\b|[A-Za-zÄÖÜäöü][A-Za-zÄÖÜäöü]*[0-9_]*)/gy;
  const s = text.trim();
  while (re.lastIndex < s.length) { const p = re.lastIndex, m = re.exec(s); if (!m) throw new Error(zeichenFehler(s, p)); t.push(m[1]); }
  let i = 0;
  const NAME = { '&&': 'and', '&': 'and', '*': 'and', '·': 'and', '∧': 'and', UND: 'and', AND: 'and', '||': 'or', '|': 'or', '+': 'or', '∨': 'or', ODER: 'or', OR: 'or', '⊕': 'xor', '^': 'xor', XOR: 'xor', XNOR: 'aeq', NAND: 'nand', NOR: 'nor', '->': 'imp', '=>': 'imp', '→': 'imp', '<->': 'aeq', '<=>': 'aeq', '↔': 'aeq', '≡': 'aeq', '¬': 'not', '!': 'not', '~': 'not', NICHT: 'not', NOT: 'not' };
  for (const n of Object.keys(NAME)) if (/^[A-Z]+$/.test(n)) NAME[n.toLowerCase()] = NAME[n];
  // und, oder, nicht … gelten in jeder Schreibung (Und, ODER, Nicht)
  const name = (x) => (x === undefined ? undefined : NAME[x] ?? (/^[a-z]+$/i.test(x) ? NAME[x.toLowerCase()] : undefined));
  const op = () => name(t[i]);
  const fehlt = () => (/^v$/i.test(t[i]) ? `Den Buchstaben ${t[i]} lese ich als Variable, nicht als ODER. Schreib +, | oder das Wort oder, oder tippe auf ∨.` : `Zwischen „${t[i - 1]}“ und „${t[i]}“ fehlt eine Verknüpfung.`);
  const stufen = [['aeq'], ['imp'], ['or', 'nor'], ['xor'], ['and', 'nand']];
  const stufe = (k) => {
    if (k === stufen.length) return einzeln();
    let l = stufe(k + 1);
    while (stufen[k].includes(op())) {
      const o = op(); i++;
      const r = o === 'imp' ? stufe(k) : stufe(k + 1);
      l = (o === 'and' || o === 'or' || o === 'xor') && l.op === o && !l.kl ? { op: o, x: [...l.x, r] } : { op: o, x: [l, r] };
    }
    return l;
  };
  const einzeln = () => {
    let r;
    if (op() === 'not') { i++; return { op: 'not', x: [einzeln()] }; }
    const c = t[i++];
    if (c === undefined) throw new Error(`Nach „${t.at(-1)}“ fehlt noch etwas.`);
    if (c === '(') { r = { ...stufe(0), kl: true }; if (t[i] !== ')') throw new Error(t[i] === undefined ? 'Eine Klammer ist nicht geschlossen.' : fehlt()); i++; } else if (c === '0' || c === '1') r = { op: 'k', w: c === '1' };
    else if (/^[A-Za-zÄÖÜäöü]/.test(c) && !name(c)) r = { op: 'v', n: c };
    else throw new Error(`Vor „${c}“ fehlt etwas.`);
    while (t[i] === "'" || t[i] === '’') { i++; r = { op: 'not', x: [r] }; }
    return r;
  };
  if (!t.length) throw new Error('Gib eine Formel ein, zum Beispiel A ∧ ¬B.');
  const b = stufe(0);
  if (i < t.length) throw new Error(t[i] === ')' ? 'Es gibt eine schließende Klammer zu viel.' : fehlt());
  return b;
}
export function variablen(b, m = new Set()) { if (b.op === 'v') m.add(b.n); for (const x of b.x ?? []) variablen(x, m); return [...m].sort(); }
export function werteAus(b, w) {
  const x = () => b.x.map((y) => werteAus(y, w));
  switch (b.op) {
    case 'v': return !!w[b.n];
    case 'k': return b.w;
    case 'not': return !x()[0];
    case 'and': return alle(x());
    case 'or': return eins(x());
    case 'xor': return ungerade(x());
    case 'nand': return !alle(x());
    case 'nor': return !eins(x());
    case 'imp': { const [a, c] = x(); return !a || c; }
    default: { const [a, c] = x(); return a === c; }
  }
}
const RANG = { aeq: 1, imp: 2, or: 3, nor: 3, xor: 4, and: 5, nand: 5, not: 6, v: 7, k: 7 }, SYM = { and: '∧', or: '∨', xor: '⊕', nand: 'NAND', nor: 'NOR', imp: '→', aeq: '↔' };
export function schreibeFormel(b) {
  if (b.op === 'v') return b.n;
  if (b.op === 'k') return b.w ? '1' : '0';
  const kl = (x, r) => (RANG[x.op] < r || (RANG[x.op] === r && b.op !== x.op) || (RANG[x.op] === r && ['nand', 'nor', 'imp'].includes(b.op)) ? `(${schreibeFormel(x)})` : schreibeFormel(x));
  if (b.op === 'not') return '¬' + kl(b.x[0], 6);
  return b.x.map((x) => kl(x, RANG[b.op])).join(` ${SYM[b.op]} `);
}

/** Formel zu jeder LED aus der Schaltung ablesen (nur Schaltnetze aus Gattern). */
export function formeln(s) {
  if (merkt(s)) throw new Error('Die Schaltung hat Rückkopplungen oder Flipflops. Eine Formel gibt es nur für Schaltnetze.');
  const b = benannt(s), zu = new Map(), name = new Map(b.ein.map((t, i) => [t.id, b.einNamen[i]])), nach = new Map(s.teile.map((t) => [t.id, t]));
  for (const d of s.draehte) zu.set(d.nach.join(':'), d.von);
  const eingang = (t, i) => { const v = zu.get(`${t.id}:${i}`), x = v ? baum(nach.get(v[0]), v[1]) : { op: 'k', w: false }; return t.inv?.[i] ? { op: 'not', x: [x] } : x; };
  const baum = (t, aus) => {
    if (name.has(t.id)) return { op: 'v', n: name.get(t.id) };
    if (t.art === 'eins' || t.art === 'null') return { op: 'k', w: t.art === 'eins' };
    const e = einNamen(t, s).map((_, i) => eingang(t, i));
    if (t.art === 'ha') return { op: aus ? 'and' : 'xor', x: e };
    if (t.art === 'va') return aus ? { op: 'or', x: [{ op: 'and', x: [e[0], e[1]] }, { op: 'and', x: [e[2], { op: 'xor', x: [e[0], e[1]] }] }] } : { op: 'xor', x: e };
    if (t.art === 'xnor') return { op: 'not', x: [{ op: 'xor', x: e }] };
    if (['nand', 'nor'].includes(t.art) && e.length > 2) return { op: 'not', x: [{ op: t.art === 'nand' ? 'and' : 'or', x: e }] };
    if (['and', 'or', 'not', 'xor', 'nand', 'nor'].includes(t.art)) return { op: t.art, x: e };
    throw new Error(`Für den Baustein „${t.modul ?? ARTEN[t.art].titel}“ kann ich keine Formel ablesen.`);
  };
  return b.aus.map((t, i) => ({ name: b.ausNamen[i], baum: eingang(t, 0) }));
}

/** Kanonische und minimale Form aus einer Tabellenspalte. */
export function normalformen(namen, werte) {
  const n = namen.length, bits = (z) => namen.map((_, i) => (z >> (n - 1 - i)) & 1);
  const einsen = werte.flatMap((w, i) => (w ? [i] : [])), nullen = werte.flatMap((w, i) => (w ? [] : [i]));
  const kl = (l, viele) => (viele && l.length > 1 ? `(${l.join(viele)})` : l.join(viele || ' ∧ '));
  const dnf = einsen.length ? einsen.map((z) => kl(bits(z).map((b, i) => (b ? '' : '¬') + namen[i]), ' ∧ ')).join(' ∨ ') : '0';
  const knf = nullen.length ? nullen.map((z) => kl(bits(z).map((b, i) => (b ? '¬' : '') + namen[i]), ' ∨ ')).join(' ∧ ') : '1';
  // Quine-McCluskey: Terme als [wert, maske der freien Stellen]
  let min = '0';
  if (einsen.length === 2 ** n) min = '1';
  else if (einsen.length) {
    let stufe = new Map(einsen.map((z) => [`${z},0`, [z, 0]])), prim = [];
    while (stufe.size) {
      const neu = new Map(), benutzt = new Set(), l = [...stufe.entries()];
      for (const [k, [z, m]] of l) for (let i = 0; i < n; i++) { const b = 1 << i; if (m & b || z & b) continue; const p = `${z | b},${m}`; if (stufe.has(p)) { benutzt.add(k); benutzt.add(p); neu.set(`${z},${m | b}`, [z, m | b]); } }
      for (const [k, v] of l) if (!benutzt.has(k)) prim.push(v);
      stufe = neu;
    }
    const deckt = ([z, m], e) => (e & ~m) === z, groesse = ([, m]) => m.toString(2).replaceAll('0', '').length;
    prim.sort((a, b) => groesse(b) - groesse(a));
    let beste = null;
    const probiere = (offen, wahl) => { // kleinste Überdeckung, bei gleicher Anzahl die mit den kürzeren Termen
      const kosten = wahl.length * 100 + wahl.reduce((s, p) => s + n - groesse(p), 0);
      if (beste && kosten >= beste.kosten) return;
      if (!offen.length) { beste = { kosten, wahl }; return; }
      const e = offen.reduce((a, b) => (prim.filter((p) => deckt(p, b)).length < prim.filter((p) => deckt(p, a)).length ? b : a));
      for (const p of prim) if (deckt(p, e)) probiere(offen.filter((x) => !deckt(p, x)), [...wahl, p]);
    };
    probiere(einsen, []);
    min = beste.wahl.sort((a, b) => b[0] - a[0]).map(([z, m]) => { const l = bits(z).flatMap((b, i) => ((m >> (n - 1 - i)) & 1 ? [] : [(b ? '' : '¬') + namen[i]])); return beste.wahl.length > 1 && l.length > 1 ? `(${l.join(' ∧ ')})` : l.join(' ∧ '); }).join(' ∨ ');
  }
  return { dnf, knf, min };
}

const nurNand = (b) => {
  const N = (...x) => ({ op: 'nand', x }), nicht = (x) => (x.op === 'nand' && x.x.length === 2 && x.x[0] === x.x[1] ? x.x[0] : N(x, x));
  const x = (b.x ?? []).map(nurNand);
  const zwei = (l, f) => l.reduce(f);
  switch (b.op) {
    case 'v': case 'k': return b;
    case 'not': return nicht(x[0]);
    case 'and': return zwei(x, (p, q) => nicht(N(p, q)));
    case 'or': return zwei(x, (p, q) => N(nicht(p), nicht(q)));
    case 'nand': return N(zwei(x.slice(0, -1), (p, q) => nicht(N(p, q))), x.at(-1));
    case 'nor': return nicht(zwei(x, (p, q) => N(nicht(p), nicht(q))));
    case 'imp': return N(x[0], nicht(x[1]));
    case 'xor': return zwei(x, (p, q) => { const m = N(p, q); return N(N(p, m), N(q, m)); });
    default: { const m = N(x[0], x[1]); return nicht(N(N(x[0], m), N(x[1], m))); }
  }
};

/** Schaltung aus Formeln bauen: „S = A ⊕ B; C = A ∧ B“ */
export function ausFormeln(text, { nand = false } = {}) {
  // Fehler nennen die Zeile, wenn mehr als eine dasteht
  const zeilen = String(text).split('\n'), viele = zeilen.filter((z) => z.trim()).length > 1;
  const teile = zeilen.flatMap((z, y) => { const l = z.split(';').map((x) => x.trim()).filter(Boolean); return l.map((x) => {
    const m = x.match(/^([A-Za-zÄÖÜäöü][\wÄÖÜäöü]*)\s*(?:\([^)]*\))?\s*=(?!>)\s*(.*)$/);
    try { if (m && !m[2]) throw new Error('Nach „=“ fehlt noch die Formel.'); return { name: m ? m[1] : null, baum: liesFormel(m ? m[2] : x) }; }
    catch (e) { const wo = [viele && `Zeile ${y + 1}`, l.length > 1 && `bei „${x}“`].filter(Boolean).join(', '); if (wo) e.message = `${wo[0].toUpperCase() + wo.slice(1)}: ${e.message}`; throw e; }
  }); });
  if (!teile.length) liesFormel('');
  teile.forEach((t, i) => { t.name ??= teile.length === 1 ? 'f' : 'f' + (i + 1); if (nand) t.baum = nurNand(t.baum); });
  const s = { teile: [], draehte: [], module: {} };
  const vars = [...new Set(teile.flatMap((t) => variablen(t.baum)))].sort();
  let n = 0;
  const neu = (art, mehr) => { const t = { id: 't' + n++, art, x: 0, y: 0, ...mehr }; s.teile.push(t); return t; };
  const da = new Map(), ebene = new Map();
  for (const v of vars) { const t = neu('schalter', { name: v }); da.set(v, t); ebene.set(t.id, 0); }
  const bau = (b) => {
    const k = schreibeFormel(b);
    if (da.has(k)) return da.get(k);
    if (b.op === 'k') { const t = neu(b.w ? 'eins' : 'null', {}); da.set(k, t); ebene.set(t.id, 0); return t; }
    if (b.op === 'imp') return bau({ op: 'or', x: [{ op: 'not', x: [b.x[0]] }, b.x[1]] });
    const x = b.x.map(bau), t = neu(b.op === 'aeq' ? 'xnor' : b.op, b.op === 'not' ? {} : { n: x.length });
    x.forEach((q, i) => s.draehte.push({ von: [q.id, 0], nach: [t.id, i] }));
    ebene.set(t.id, 1 + Math.max(...x.map((q) => ebene.get(q.id))));
    da.set(k, t);
    return t;
  };
  const enden = teile.map((t) => [bau(t.baum), t.name]);
  const tief = Math.max(0, ...ebene.values()) + 1;
  for (const [q, name] of enden) { const t = neu('led', { name }); s.draehte.push({ von: [q.id, 0], nach: [t.id, 0] }); ebene.set(t.id, tief); }
  ordne(s, ebene);
  return s;
}
/** Teile in Spalten setzen, jede Spalte nach dem Schwerpunkt der Vorgänger sortiert. */
function ordne(s, ebene) {
  const spalten = [];
  for (const t of s.teile) (spalten[ebene.get(t.id)] ??= []).push(t);
  const hoehe = (t) => (t.art === 'schalter' ? 60 : Math.max(60, 20 + 20 * (t.n ?? 1)) + 20);
  // Höhe des gezeichneten Gatters (wie form() in zeichnen.js) und Lage seines Ausgangs
  const dick = (t) => (t.n || t.art === 'not' ? Math.max(40, (t.n ?? 1) * 20) : 30), ausgang = (t) => t.y + dick(t) / 2, nach = (id) => s.teile.find((q) => q.id === id);
  spalten.forEach((sp, i) => {
    // Drähte, die diese Spalte überspringen, laufen auf der Höhe ihrer Quelle hindurch: Dort kommt nichts hin.
    const quer = s.draehte.filter((d) => ebene.get(d.von[0]) < i && ebene.get(d.nach[0]) > i).map((d) => ausgang(nach(d.von[0]))).sort((a, b) => a - b);
    if (i) for (const t of sp) { const v = s.draehte.filter((d) => d.nach[0] === t.id).map((d) => s.teile.find((q) => q.id === d.von[0])); t.y = v.reduce((a, q) => a + q.y, 0) / v.length; }
    sp.sort((a, b) => a.y - b.y);
    let y = 40;
    for (const t of sp) { t.x = 40 + i * 130; t.y = Math.max(y, i ? t.y : y); t.y = Math.round(t.y / 10) * 10; for (const q of quer) if (q > t.y - 8 && q < t.y + dick(t) + 8) t.y = Math.ceil((q + 10) / 10) * 10; y = t.y + hoehe(t); }
  });
}

/** LogicSim-Datei (schon durch liesJava gelesen) in eine Schaltung umsetzen. */
export function ausLogicSim(j) {
  const ART = { SWITCH: 'schalter', TASTER: 'taster', BUTTON: 'taster', CLK: 'takt', NOT: 'not', AND: 'and', OR: 'or', XOR: 'xor', NAND: 'nand', NOR: 'nor', EQU: 'xnor', XNOR: 'xnor', LED: 'led', TextLabel: 'text', DFF: 'd', DRFF: 'd', JKFF: 'jk', JKCFF: 'jk', TFF: 't', RSFF: 'rs', HADD: 'ha', FADD: 'va', LCD: 'anzeige', SevenSegment: 'segment' };
  const s = { teile: [], draehte: [], module: {} }, unbekannt = new Set(), quellen = [];
  const liste = (v) => (v?.elementData ?? []).slice(0, v?.elementCount);
  for (const g of liste(j.gates)) {
    const art = ART[g.$.split('.').pop()];
    if (!art) { unbekannt.add(g.$.split('.').pop()); continue; }
    const t = { id: 'l' + s.teile.length, art, x: g.x, y: g.y };
    if (art === 'text') t.name = g.text ?? '';
    if (ARTEN[art].viele) t.n = Math.max(2, g.numInput || 2);
    if (g.click !== undefined) t.an = !!g.click;
    s.teile.push(t);
    quellen.push([g, t]);
  }
  for (const [g, t] of quellen) liste(g.in).forEach((w, i) => {
    if (!w?.poly) return;
    const x = w.poly.xpoints[0], y = w.poly.ypoints[0];
    const q = quellen.filter(([a, b]) => ausNamen(b, s).length && y >= a.y - 5 && y <= a.y + Math.max(a.gateimageheight, 50) + 60).sort((a, b) => Math.hypot(a[0].x + 50 - x, a[0].y + 25 - y) - Math.hypot(b[0].x + 50 - x, b[0].y + 25 - y))[0];
    if (q && i < einNamen(t, s).length) s.draehte.push({ von: [q[1].id, ausNamen(q[1], s).length > 1 && y > q[0].y + 30 ? 1 : 0], nach: [t.id, i] });
  });
  // Beschriftungen direkt neben Schaltern und LEDs werden zu deren Namen
  for (const l of s.teile.filter((t) => t.art === 'text')) {
    const z = s.teile.filter((t) => ['schalter', 'taster', 'led'].includes(t.art) && !t.name).map((t) => [Math.hypot(t.x - l.x, t.y + 25 - l.y), t]).sort((a, b) => a[0] - b[0])[0];
    if (z && z[0] < 75 && l.name.length < 12) { z[1].name = l.name; l.weg = true; }
  }
  s.teile = s.teile.filter((t) => !t.weg);
  for (const t of s.teile) { t.x = Math.round(t.x * 1.15 / 10) * 10; t.y = Math.round(t.y / 10) * 10; }
  return { schaltung: s, unbekannt: [...unbekannt] };
}

/** Prüfblock: formel, gatter (erlaubte Arten), hoechstens (Anzahl Gatter), tabelle */
const aufzaehlen = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);
const doppelt = (l) => l.find((n, i) => l.indexOf(n) !== i);
/** „Zwei Schalter heißen A.“, sonst '' */
export const gleicheNamen = (t) => { const e = doppelt(t.einNamen), a = doppelt(t.ausNamen); return e ? `Zwei Schalter heißen ${e}.` : a ? `Zwei LEDs heißen ${a}.` : ''; };
/** Offene Eingänge eines Bauteils, die am Ergebnis etwas ändern. Ein drittes freies Bein am ODER (mit zwei Drähten) oder der
 *  freie Übertrag am Volladdierer tun das nicht: Dann wäre „ein Draht fehlt“ die falsche Spur. */
function fehlendeEingaenge(t, s) {
  const alle = einNamen(t, s).map((_, i) => i), offen = alle.filter((i) => !s.draehte.some((d) => d.nach[0] === t.id && d.nach[1] === i));
  const neutral = (i) => (ARTEN[t.art].viele ? alle.length - offen.length > 1 && !!t.inv?.[i] === ['and', 'nand'].includes(t.art) : t.art === 'va' && i === 2 && !t.inv?.[i]);
  return offen.filter((i) => !neutral(i));
}
/** Gatter und LEDs, denen ein Draht am Eingang fehlt, als Satz mit der ersten Stelle, sonst null */
export function offeneEingaenge(s) {
  const offen = s.teile.filter((t) => (ARTEN[t.art]?.gruppe === 'Gatter' || ['led', 'ha', 'va', 'modul'].includes(t.art)) && fehlendeEingaenge(t, s).length);
  if (!offen.length) return null;
  const t = offen[0], als = (i) => (t.inv?.[i] ? 1 : 0), i = fehlendeEingaenge(t, s)[0];
  const satz = t.art === 'led' ? `Bei der LED${t.name ? ' ' + t.name : ''} fehlt der Draht.` : `${t.art === 'modul' ? `Am Baustein ${t.modul}` : ARTEN[t.art].gruppe === 'Gatter' ? `Am ${ARTEN[t.art].titel}-Gatter` : `Am ${ARTEN[t.art].titel}`} ist ein Eingang nicht verbunden (er zählt als ${als(i)}).`;
  return { stelle: t.id, text: offen.length > 1 ? `${satz} Es gibt noch ${offen.length === 2 ? 'ein weiteres Bauteil' : `${offen.length - 1} weitere Bauteile`} mit offenem Eingang.` : satz };
}
export function pruefe(s, spec) {
  const out = [], sag = (ok, text) => out.push({ ok, text });
  const t = tabelle(s);
  const soll = (spec.formel ?? '').split(';').map((x) => x.trim()).filter(Boolean).map((f) => { const m = f.match(/^(\S+)\s*=(?!>)\s*(.+)$/), b = liesFormel(m ? m[2] : f); return { name: m?.[1], b, v: variablen(b) }; });
  if (t.fehler) {
    // Ohne Schalter oder LED: sagen, was die Aufgabe braucht
    if (soll.length && (!t.ein.length || !t.aus.length)) {
      const ein = [...new Set(soll.flatMap((f) => f.v))].sort(), aus = soll.map((f) => f.name ?? 'f');
      const schalter = ein.length === 1 ? `dem Schalter ${ein[0]}` : `den Schaltern ${aufzaehlen(ein)}`, leds = aus.length === 1 ? `der LED ${aus[0]}` : `den LEDs ${aufzaehlen(aus)}`;
      return [{ ok: false, text: !t.ein.length && !t.aus.length ? `Baue zuerst die Schaltung mit ${schalter} und ${leds}.` : !t.ein.length ? `Es fehlen noch Schalter: Die Schaltung braucht ${ein.length === 1 ? `den Schalter ${ein[0]}` : `die Schalter ${aufzaehlen(ein)}`}.` : `Es fehlt noch eine LED: Die Schaltung braucht ${aus.length === 1 ? `die LED ${aus[0]}` : `die LEDs ${aufzaehlen(aus)}`}.` }];
    }
    return [{ ok: false, text: t.fehler }];
  }
  const eDoppelt = doppelt(t.einNamen), aDoppelt = doppelt(t.ausNamen);
  if (soll.some((f) => f.v.includes(eDoppelt))) return [{ ok: false, text: `Zwei Schalter heißen ${eDoppelt}. Gib jedem einen eigenen Namen.` }];
  if (aDoppelt && soll.some((f) => f.name === aDoppelt)) return [{ ok: false, text: `Zwei LEDs heißen ${aDoppelt}. Gib jeder einen eigenen Namen.` }];
  let daneben = false;
  for (const { name, b, v } of soll) {
    const i = name && t.aus.length > 1 ? t.ausNamen.indexOf(name) : 0;
    if (i < 0) { sag(false, `Es fehlt eine LED mit dem Namen ${name}. Deine LEDs heißen ${aufzaehlen(t.ausNamen)}.`); continue; }
    const fehlt = v.filter((x) => !t.einNamen.includes(x));
    if (fehlt.length) { const nurGross = fehlt.every((x) => t.einNamen.some((n) => n.toLowerCase() === x.toLowerCase())); sag(false, `${fehlt.length === 1 ? `Es fehlt ein Schalter mit dem Namen ${fehlt[0]}.` : `Es fehlen Schalter mit den Namen ${aufzaehlen(fehlt)}.`} ${t.einNamen.length === 1 ? 'Dein Schalter heißt' : 'Deine Schalter heißen'} ${aufzaehlen(t.einNamen)}.${nurGross ? ' Groß und klein zählt.' : ''}`); continue; }
    const werte = (z) => t.einNamen.map((n, k) => `${n}=${+z.ein[k]}`).join(', '), wackel = t.zeilen.find((z) => z.schwingt?.[i]);
    if (wackel) { daneben = true; sag(false, `Bei ${werte(wackel)} schwingt die Schaltung: ${t.ausNamen[i]} kippt ständig zwischen 0 und 1, weil ein Gatter-Ausgang auf seinen eigenen Eingang zurückführt.`); continue; }
    const falsch = t.zeilen.filter((z) => z.aus[i] !== werteAus(b, Object.fromEntries(t.einNamen.map((n, k) => [n, z.ein[k]]))));
    daneben ||= falsch.length > 0;
    sag(!falsch.length, falsch.length ? `${t.ausNamen[i]}: ${falsch.length} von ${t.zeilen.length} Zeilen stimmen noch nicht, zum Beispiel ${werte(falsch[0])}.${falsch[0].aus[i] === null ? ' Dort hängt der Ausgang davon ab, was vorher war.' : ''}` : `${t.ausNamen[i]} stimmt in allen ${t.zeilen.length} Zeilen.`);
  }
  // Stimmt etwas nicht, ist ein vergessener Draht die wahrscheinlichste Ursache: zuerst nennen
  const offen = daneben && offeneEingaenge(s);
  if (offen) out.unshift({ ok: false, text: offen.text, stelle: offen.stelle });
  // Ein negierter Eingang ist ein NICHT-Gatter, das nur anders gezeichnet ist
  const gatter = s.teile.filter((x) => ARTEN[x.art].gruppe !== 'Ein/Aus'), negiert = gatter.reduce((a, x) => a + einNamen(x, s).filter((_, i) => x.inv?.[i]).length, 0);
  if (spec.gatter) { const ok = spec.gatter.toLowerCase().split(/[,\s]+/), n = { und: 'and', oder: 'or', nicht: 'not' }, erlaubt = ok.map((x) => n[x] ?? x), f = [...new Set(gatter.filter((x) => !erlaubt.includes(x.art)).map((x) => x.modul ?? ARTEN[x.art].titel))]; if (negiert && !erlaubt.includes('not')) f.push('negierte Eingänge (jeder zählt als NICHT)'); sag(!f.length, f.length ? `Nicht erlaubt: ${f.join(', ')}.` : 'Nur erlaubte Gatter verwendet.'); }
  if (spec.hoechstens) sag(gatter.length + negiert <= +spec.hoechstens, `${gatter.length + negiert} Gatter (höchstens ${spec.hoechstens})${negiert ? ', negierte Eingänge zählen als NICHT' : ''}.`);
  return out;
}
