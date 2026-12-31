import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../apps/automaten/modell.js';

const aut = (typ, z, k, mehr = {}) => ({ typ, zustaende: z.map((n) => ({ id: n.replace(/[>*]/g, ''), name: n.replace(/[>*]/g, ''), x: 0, y: 0, start: n.includes('>'), end: n.includes('*') })), kanten: k.map(([von, nach, text]) => ({ von, nach, text })), ...mehr });
const woerter = (al, n) => { let l = [''], out = ['']; for (let i = 0; i < n; i++) { l = l.flatMap((w) => al.map((c) => w + c)); out.push(...l); } return out; };

test('DEA und NEA', () => {
  const nea = aut('NEA', ['>q0', 'q1', '*q2'], [['q0', 'q0', 'a, b'], ['q0', 'q1', 'a'], ['q1', 'q2', 'b']]);
  for (const w of woerter(['a', 'b'], 7)) assert.equal(M.akzeptiert(nea, w), w.endsWith('ab'), w);
  const { automat: dea, tabelle } = M.neaZuDea(nea);
  assert.equal(tabelle.length, 3);
  assert.ok(M.vergleiche(nea, dea).gleich);
  assert.deepEqual(M.pruefeAufbau(dea), []);
});

test('Minimieren', () => {
  const a = aut('DEA', ['>q0', 'q1', 'q2', '*q3', '*q4'], [['q0', 'q1', 'a'], ['q0', 'q2', 'b'], ['q1', 'q3', 'a, b'], ['q2', 'q4', 'a, b'], ['q3', 'q3', 'a, b'], ['q4', 'q4', 'a, b']]);
  const m = M.minimiere(a);
  assert.equal(m.automat.zustaende.length, 3);
  assert.ok(M.vergleiche(a, m.automat).gleich);
});

test('Regulärer Ausdruck hin und zurück, verglichen mit RegExp', () => {
  for (const r of ['a*b', '(a|b)*abb', 'a(ba)*|b+', '(ab?)+', 'ε|a', '((a|b)(a|b))*', 'a|b*', '(a*b*)*a']) {
    const js = new RegExp(`^(?:${r.replaceAll('ε', '')})$`);
    const n = M.regexZuNea(r), k = M.regexZuNea(r, { kompakt: true }), zurueck = M.regexZuNea(M.zuRegex(n)), z2 = M.regexZuNea(M.zuRegex(M.minimiere(n).automat));
    for (const w of woerter(['a', 'b'], 6)) assert.equal(M.akzeptiert(n, w), js.test(w), `${r}: ${w}`);
    for (const x of [k, zurueck, z2]) assert.ok(M.vergleiche(n, x).gleich, r + ' / ' + M.zuRegex(n));
  }
  assert.throws(() => M.regexZuNea('(a'));
  assert.throws(() => M.regexZuNea('*a'));
});

test('Kellerautomat a^n b^n', () => {
  const k = aut('DKA', ['>q0', 'q1', '*q2'], [['q0', 'q0', 'a,#:A#; a,A:AA'], ['q0', 'q1', 'b,A:ε'], ['q1', 'q1', 'b,A:ε'], ['q1', 'q2', 'ε,#:#']], { boden: '#', akz: 'end' });
  for (const w of woerter(['a', 'b'], 8)) assert.equal(M.akzeptiert(k, w), /^a+b+$/.test(w) && w.length === 2 * w.lastIndexOf('a') + 2, w);
  assert.deepEqual(M.pruefeAufbau(k).filter((x) => x.art === 'fehler'), []);
});

test('Turingmaschine: Binärzahl plus 1', () => {
  const t = aut('TM', ['>q0', 'q1', '*q2'], [['q0', 'q0', '0:0,R; 1:1,R'], ['q0', 'q1', '_:_,L'], ['q1', 'q1', '1:0,L'], ['q1', 'q2', '0:1,N; _:1,N']]);
  for (let n = 0; n < 40; n++) assert.equal(M.simuliere(t, n.toString(2)).ausgabe, (n + 1).toString(2));
});

test('Mealy und Moore', () => {
  const m = aut('MEALY', ['>q0'], [['q0', 'q0', '0:1; 1:0']]);
  assert.equal(M.simuliere(m, '0110').ausgabe, '1001');
  const o = aut('MOORE', ['>g', 'u'], [['g', 'u', '1'], ['u', 'g', '1'], ['g', 'g', '0'], ['u', 'u', '0']]);
  o.zustaende[0].aus = '0'; o.zustaende[1].aus = '1';
  assert.equal(M.simuliere(o, '1101').ausgabe, '01001');
});

test('Grammatiken', () => {
  const g = M.lieseGrammatik('S -> aSb | ε');
  assert.equal(M.chomsky(g).typ, 2);
  for (const w of woerter(['a', 'b'], 6)) assert.equal(M.erzeugt(g, w), w === 'a'.repeat(w.length / 2) + 'b'.repeat(w.length / 2), w);
  assert.deepEqual(M.beispielwoerter(g, 3), ['', 'ab', 'aabb']);
  const e = M.lieseGrammatik('E -> E+T | T\nT -> T*F | F\nF -> (E) | x');
  assert.ok(M.erzeugt(e, 'x+x*(x+x)'));
  assert.ok(!M.erzeugt(e, 'x+*x'));
  const l = M.linksableitung(M.ableitungsbaum(e, 'x+x'));
  assert.equal(l.at(-1).map((s) => s.s).join(''), 'x+x');
  const cs = M.lieseGrammatik('S -> aBC | aSBC\nCB -> BC\naB -> ab\nbB -> bb\nbC -> bc\ncC -> cc');
  assert.equal(M.chomsky(cs).typ, 1);
  assert.ok(M.erzeugt(cs, 'aabbcc'));
  assert.ok(!M.erzeugt(cs, 'aabbc'));
  assert.equal(M.chomsky(M.lieseGrammatik('S -> Sa | b')).typ, 3);
});

test('CNF erhält die Sprache', () => {
  for (const t of ['S -> aSb | ε', 'E -> E+T | T\nT -> x | (E)', 'S -> AB | a\nA -> aA | ε\nB -> bB | A']) {
    const g = M.lieseGrammatik(t), c = M.lieseGrammatik(M.cnf(g).text);
    for (const w of woerter(g.t, g.t.length > 2 ? 4 : 6)) assert.equal(M.erzeugt(c, w), M.erzeugt(g, w), `${t}: ${w}\n${M.cnf(g).text}`);
    for (const r of c.regeln) assert.ok(r.rechts.length === 0 || (r.rechts.length === 1 && !r.rechts[0].nt) || (r.rechts.length === 2 && r.rechts.every((s) => s.nt)), M.cnf(g).text);
  }
});

test('Grammatik und Automat', () => {
  const g = M.lieseGrammatik('S -> aS | bA | b\nA -> aA | ε'), n = M.grammatikZuNea(g);
  for (const w of woerter(['a', 'b'], 6)) assert.equal(M.akzeptiert(n, w), M.erzeugt(g, w), w);
  const z = M.lieseGrammatik(M.automatZuGrammatik(n).text);
  for (const w of woerter(['a', 'b'], 6)) assert.equal(M.erzeugt(z, w), M.erzeugt(g, w), w);
  const k = M.grammatikZuKeller(M.lieseGrammatik('S -> (S)S | ε'));
  for (const w of ['', '()', '(())()', '((()))']) assert.ok(M.akzeptiert(k, w), w);
  for (const w of ['(', ')(', '(()']) assert.ok(!M.akzeptiert(k, w), w);
});

test('FLACI-Datei', () => {
  const a = M.ausFlaci({ name: 'x', type: 'DEA', automaton: { simulationInput: ['a'], Alphabet: ['a'], States: [{ ID: 1, Name: 'q0', x: 5, y: 6, Start: true, Final: false, Transitions: [{ Source: 1, Target: 2, Labels: ['a'] }] }, { ID: 2, Name: 'q1', x: 50, y: 6, Final: 'true', Transitions: [] }] } });
  assert.ok(M.akzeptiert(a, 'a'));
});

test('Zeichnung: jede hat eigene Pfeilspitzen', async () => {
  const { inhalt } = await import('../apps/automaten/zeichnen.js'), a = aut('DEA', ['>*q0'], [['q0', 'q0', 'a']]), ids = (s) => [...s.matchAll(/id="(pf\w+)"/g)].map((m) => m[1]), s = [inhalt(a), inhalt(a, { kanten: [0] })];
  assert.equal(new Set(s.flatMap(ids)).size, 4); for (const x of s) for (const [, id] of x.matchAll(/url\(#(\w+)\)/g)) assert.ok(ids(x).includes(id));
});

// Punkte entlang eines gezeichneten Pfads (Gerade, Q- oder C-Bogen), gelesen aus dem SVG selbst
const entlang = (d, n = 120) => { const z = d.match(/-?\d+(\.\d+)?/g).map(Number), p = []; for (let i = 0; i < z.length; i += 2) p.push([z[i], z[i + 1]]); const misch = (l, t) => (l.length === 1 ? l[0] : misch(l.slice(1).map((x, i) => [l[i][0] + (x[0] - l[i][0]) * t, l[i][1] + (x[1] - l[i][1]) * t]), t)); return Array.from({ length: n + 1 }, (_, i) => misch(p, i / n)); };
const abstand = (P, Q) => Math.min(...P.flatMap((p) => Q.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
const ueberdeckt = (f, g) => f[0] < g[2] && g[0] < f[2] && f[1] < g[3] && g[1] < f[3];

test('Zeichnung: Übergänge weichen fremden Zuständen, Schleifen und Beschriftungen aus', async () => {
  const { inhalt, linien, kasten, automatBild } = await import('../apps/automaten/zeichnen.js'), { BEISPIELE } = await import('../apps/automaten/beispiele.js');
  // Voreingestelltes DEA-Beispiel als NEA, dazu ein Übergang q0 → q2: Er lief durch die Schlinge von q1.
  const a = structuredClone(BEISPIELE[0].stand.automat); a.typ = 'NEA'; a.kanten.push({ von: 'a', nach: 'c', text: 'a' });
  const l = linien(a), pfad = [...inhalt(a).matchAll(/<g data-k="(\d+)"><path d="([^"]+)"/g)].map((m) => entlang(m[2])), neu = a.kanten.length - 1, schlinge = a.kanten.findIndex((k) => k.von === 'b' && k.nach === 'b');
  assert.ok(abstand(pfad[neu], pfad[schlinge]) > 15, `zu nah an der Schlinge: ${abstand(pfad[neu], pfad[schlinge])}`);
  assert.ok(!ueberdeckt(l[neu].feld, l[schlinge].feld));
  assert.ok(pfad[schlinge].every(([x, y]) => !(x > l[neu].feld[0] - 5 && x < l[neu].feld[2] + 5 && y > l[neu].feld[1] - 5 && y < l[neu].feld[3] + 5)), 'Beschriftung an der fremden Schlinge');
  a.kanten.forEach((k, i) => { if (k.von !== k.nach) for (const z of a.zustaende) if (z.id !== k.von && z.id !== k.nach) assert.ok(abstand(pfad[i], [[z.x, z.y]]) > 27 + 6, `${k.von}→${k.nach} durch ${z.name}`); });
  // Am Bildschirm, im Bild und im PDF dieselben Linien, und der Rahmen schneidet keinen Bogen ab
  const bild = automatBild(a), k = kasten(a);
  for (const w of l) assert.ok(bild.includes(`d="${w.d}"`));
  assert.ok(pfad.flat().every(([x, y]) => x > k[0] && x < k[2] && y > k[1] && y < k[3]));
  // Wo nichts im Weg ist, bleibt alles wie gewohnt: gerade Linie, hin und zurück der flache Bogen
  const b = linien(BEISPIELE[0].stand.automat);
  assert.match(b[1].d, /L/); assert.match(b[3].d, /Q425 114 /); assert.match(b[4].d, /Q425 226 /);
});

test('Zeichnung: Beschriftungen liegen nicht aufeinander, beim Ziehen großer Automaten wird nur grob gerechnet', async () => {
  const { linien } = await import('../apps/automaten/zeichnen.js'), z = (id, x, y) => ({ id, name: id, x, y });
  const x = linien({ typ: 'NEA', zustaende: [z('q0', 200, 100), z('q1', 420, 100), z('q2', 420, 320), z('q3', 200, 320)], kanten: [{ von: 'q0', nach: 'q2', text: 'a' }, { von: 'q1', nach: 'q3', text: 'b' }] });
  assert.ok(!ueberdeckt(x[0].feld, x[1].feld), 'beide Beschriftungen im Kreuzungspunkt');
  const gross = M.neaZuDea(M.regexZuNea('(0|1)*1(0|1)(0|1)(0|1)(0|1)(0|1)')).automat;
  assert.ok(gross.kanten.length > 40 && linien(gross, true).some((w, i) => w.d !== linien(gross)[i].d));
});

test('Kellerautomat aus einer Grammatik nimmt genau die Wörter der Grammatik an', () => {
  const kel = (t) => M.grammatikZuKeller(M.lieseGrammatik(t)), a = kel('E -> E+T | T\nT -> T*F | F\nF -> (E) | a');
  for (const w of ['a', 'a+a*a', 'a*(a+a*a)+a', '((a))']) assert.ok(M.akzeptiert(a.automat ?? a, w), w);
  for (const w of ['', 'a+*a', '(a', 'a)', 'aa']) assert.ok(!M.akzeptiert(a.automat ?? a, w), w);
  const g = 'S -> SS | ε | SbS', b = kel(g); for (const w of ['', 'b', 'bbb', 'bbbbb']) assert.ok(M.akzeptiert(b.automat ?? b, w), w);
  const m = kel('S -> ASS | ε | BA\nA -> ε | Sb\nB -> S'); assert.ok(M.akzeptiert(m.automat ?? m, 'bbb'));
});
test('Kürzeste Wörter fehlen auch bei mehrdeutigen Grammatiken nicht', () => {
  const l = M.beispielwoerter(M.lieseGrammatik('S -> ASS | ε | BA\nA -> ε | Sb\nB -> S'), 5); assert.deepEqual([...(l.woerter ?? l)].slice(0, 5), ['', 'b', 'bb', 'bbb', 'bbbb']);
});

test('Vollständig heißt: für jedes Zeichen aus der Aufgabe ein Übergang', () => {
  const spec = { vollstaendig: 'ja', akzeptiert: 'ε, 11', abgelehnt: '0' }, text = (k) => M.pruefe({ automat: aut('DEA', ['>*a', 'b'], k) }, spec)[0];
  assert.deepEqual(text([]), { ok: false, text: '4 Übergänge fehlen noch.' });
  assert.deepEqual(text([['a', 'b', '0, 1'], ['b', 'a', '1']]), { ok: false, text: 'Ein Übergang fehlt noch.' });
  assert.equal(text([['a', 'b', '0, 1'], ['b', 'a', '0, 1']]).ok, true);
});

test('ε, eps und EPSILON bedeuten überall das leere Wort', () => {
  for (const w of ['ε', 'eps', 'epsilon', ' EPSILON ', 'εε']) assert.equal(M.wortAus(w), '', w);
  assert.equal(M.wortAus('aεb'), 'ab'); assert.equal(M.wortAus('steps'), 'steps');
  for (const e of ['ε', 'eps', 'EPSILON']) {
    const g = M.lieseGrammatik(`S -> aSb | ${e}`);
    assert.ok(M.erzeugt(g, '') && M.erzeugt(g, 'aabb'), e); assert.deepEqual(g.t, ['a', 'b'], e);
    const n = M.regexZuNea(`${e}|a`); assert.ok(M.akzeptiert(n, '') && M.akzeptiert(n, 'a'), e);
  }
});

test('Regulärer Ausdruck: Anzahlen, Anker, ∅ und nicht unterstützte Zeichen', () => {
  const passt = (r, ja, nein) => { const n = M.regexZuNea(r); for (const w of ja) assert.ok(M.akzeptiert(n, w), `${r}: ${w}`); for (const w of nein) assert.ok(!M.akzeptiert(n, w), `${r}: ${w}`); };
  passt('a{2,3}', ['aa', 'aaa'], ['a', 'aaaa', 'a{2,3}']); passt('(ab){2}', ['abab'], ['ab']); passt('^ab$', ['ab'], ['^ab$']); passt('a∅|b', ['b'], ['a', 'a∅', '']);
  for (const r of ['a.', '\\d+', '[^a]', 'a^b']) assert.throws(() => M.regexZuNea(r), undefined, r);
});

test('BNF mit ::= behält Klammern und Komma als Zeichen, EBNF bleibt EBNF', () => {
  const b = M.lieseGrammatik('<S> ::= (<S>) | x,x');
  assert.equal(b.ebnf, false); assert.ok(M.erzeugt(b, '((x,x))')); assert.ok(!M.erzeugt(b, 'xx'));
  for (const t of ['<S> ::= a {b}', 'S = a, {b};']) { const g = M.lieseGrammatik(t); assert.equal(g.ebnf, true, t); assert.ok(M.erzeugt(g, 'abbb'), t); }
});

test('Grammatik aus Automat und Kellerautomat aus Grammatik verwechseln keine Zeichen', () => {
  const a = aut('DEA', ['>q0', '*q1'], [['q0', 'q1', 'A'], ['q1', 'q0', 'B']]), g = M.lieseGrammatik(M.automatZuGrammatik(a).text);
  for (const w of woerter(['A', 'B'], 5)) assert.equal(M.erzeugt(g, w), M.akzeptiert(a, w), w);
  assert.throws(() => M.automatZuGrammatik(aut('DEA', ['>q0', '*q1'], [['q0', 'q0', 'a']])), /leer/);
  const k = M.grammatikZuKeller(M.lieseGrammatik('S -> "S"S | x'));
  for (const w of ['x', 'Sx', 'SSx']) assert.ok(M.akzeptiert(k, w), w);
  for (const w of ['S', 'xx', '']) assert.ok(!M.akzeptiert(k, w), w);
});

test('Beschriftungen und Fehler beim Kellerautomaten', () => {
  assert.equal(M.marken('MEALY', 'a:1, b:0').length, 2);
  assert.deepEqual(M.marken('MEALY', 'a:G,R').map((x) => x.aus), ['G,R']);
  assert.ok(M.marken('DKA', 'ab,#:#')[0].fehler); assert.ok(M.marken('DKA', 'a,#:A#, b,A:ε')[0].fehler);
  const fehler = (text) => M.pruefeAufbau(aut('DKA', ['>*q'], [['q', 'q', text]], { boden: '#' })).map((x) => x.text).join(' ');
  for (const t of ['a,ε:A; a,#:ε', 'a,A#:ε; a,A:ε', 'ε,ε:ε; a,#:#']) assert.match(fehler(t), /Nicht deterministisch/, t);
  assert.doesNotMatch(fehler('a,A:ε; a,#:A#'), /Nicht deterministisch/);
  assert.match(fehler('a,Z0:AZ0'), /Kellerstartsymbol #/);
});

test('Minimieren meldet entfernte und ergänzte Zustände, Umwandlungen behalten Namen', () => {
  const m = M.minimiere(aut('DEA', ['>*q0', 'q1', 'weg'], [['q0', 'q1', 'a'], ['q1', 'q0', 'a'], ['q1', 'q1', 'b']]));
  assert.deepEqual(m.entfernt, ['weg']); assert.equal(m.ergaenzt, 1);
  assert.ok(M.vervollstaendige(aut('DEA', ['>*q0'], [['q0', 'q0', 'a']]), ['b']).automat.zustaende.some((z) => z.name === '⊥'));
  const n = M.ohneEps(aut('NEA', ['>start', '*ziel'], [['start', 'ziel', 'ε, a']]));
  assert.deepEqual(n.zustaende.map((z) => z.name), ['start', 'ziel']);
});

test('Kurzes Ergebnis und kürzeste Wörter', () => {
  const tm = aut('TM', ['>q0', '*q1'], [['q0', 'q1', '1:1,R']]);
  assert.match(M.kurzErgebnis(tm, M.simuliere(tm, '1')), /^akzeptiert/);
  assert.match(M.kurzErgebnis(tm, M.simuliere(tm, '0')), /^verworfen/);
  const me = aut('MEALY', ['>q0'], [['q0', 'q0', 'a:1']]);
  assert.equal(M.kurzErgebnis(me, M.simuliere(me, 'ab')), 'Ausgabe 1, dann kein Übergang für „b“');
  assert.deepEqual(M.kuerzesteWoerter(M.regexZuNea('(a|b)*'), 4), ['', 'a', 'b', 'aa']);
  assert.deepEqual(M.kuerzesteWoerter(M.regexZuNea('∅')), []);
});

test("Der Strich an S' ist kein Anführungszeichen", () => {
  const worte = (t, n = 4) => M.beispielwoerter(M.lieseGrammatik(t), n);
  for (const t of ["S -> aS' | bS'\nS' -> c", "S -> aS'|bS'\nS' -> c", "S ::= aS' | bS'\nS' ::= c"]) {
    assert.deepEqual(M.lieseGrammatik(t).nt, ['S', "S'"], t);
    assert.deepEqual(worte(t), ['ac', 'bc'], t);
  }
  assert.deepEqual(worte("S -> S'S' | a\nS' -> b"), ['a', 'bb']);
  assert.deepEqual(worte("S -> aS' | 'b'\nS' -> b"), ['b', 'ab']);
  assert.deepEqual(worte("S -> S''a | b\nS'' -> S", 3), ['b', 'ba', 'baa']);
  // Zeichen in Anführungszeichen bleiben Zeichen, auch direkt hinter einem Nichtterminal ohne eigene Regel für E'
  assert.deepEqual(worte("E -> E'+'T | T\nT -> 'a'", 2), ['a', 'a+a']);
  assert.deepEqual(worte("S -> A'b'C\nA -> a\nC -> c"), ['abc']);
  assert.deepEqual(worte("S -> 'A'S | 'b'", 2), ['b', 'Ab']);
});

test('Aufgabenprüfung lehnt falsche Automaten ab, auch wenn die Beispielwörter passen', () => {
  const spec = (datei) => Object.fromEntries(readFileSync(new URL(`../aufgaben/${datei}.md`, import.meta.url), 'utf8').match(/```pruefen automaten\r?\n([\s\S]*?)```/)[1].trim().split(/\r?\n/).map((z) => z.split(/:\s*(.*)/).slice(0, 2)));
  const falsch = aut('DEA', ['>a', 'b', 'c', '*d'], [['a', 'b', '1'], ['a', 'c', '2'], ['a', 'a', '3'], ['b', 'a', '1, 3'], ['b', 'c', '2'], ['c', 'a', '1, 2'], ['c', 'd', '3'], ['d', 'a', '1, 2, 3']]);
  assert.deepEqual(M.pruefe({ automat: falsch }, spec('zahlenschloss')).filter((x) => !x.ok).map((x) => /wird abgelehnt|wird akzeptiert/.test(x.text)), [true]);
  assert.match(M.pruefe({ automat: aut('DEA', ['>*q'], [['q', 'q', 'a, b']]) }, spec('kellerautomat'))[0].text, /DKA oder NKA/);
});

// ---------------------------------------------------------------- Meldungen

const texte = (t) => M.lieseGrammatik(t).fehler.map((f) => f.text);
const soll = (ist, muster, name) => assert.match([].concat(ist).join(' | '), muster, name);

test('Grammatik: die Meldung nennt Zeile und wahre Ursache', () => {
  for (const [t, m] of [
    ['S --> aS | b', /^Zeile 1: „-->“ ist hier kein Pfeil/], ['S := aS | b', /„:=“ ist hier kein Pfeil/], ['S ⇒ a', /„⇒“ ist hier/], ['S –> a', /„–>“ ist hier/], ['S —> a', /„—>“ ist hier/],
    ['S -> aSb, ab', /Zeile 1: .*nicht mit Komma/], ['S -> aSb oder eps', /„oder“ wird als die Zeichen/], ['S -> a; A -> b', /zwei Pfeile/],
    ['G = ({S}, {a, b}, P, S)\nP = {S -> aSb | ab}', /^Zeile 1: Schreibe nur die Produktionsregeln/], ['S -> aSb | ab\nA aa', /^Zeile 2: Der Pfeil fehlt/],
    ['Raum -> Gebaeude "-" Etage\nGebaeude -> "A"\nEtgae -> "0"', /Zeile 1: Für „Etage“ gibt es keine Regel. Links steht „Etgae“/], ['Satz -> Subjekt Praedikat', /Für „Subjekt“ gibt es keine Regel/],
    ['S -> aSb | ab\nN = {S}\nT = {a, b}', /Die Mengen N und T erkennt das Labor selbst/], ['S -> aS', /Aus S entsteht nie ein fertiges Wort/], ['S -> aA\nA -> aA', /Aus S und A entsteht nie/], ['S -> a\nB -> b', /^Zeile 2: B wird vom Startsymbol S aus nie erreicht/],
  ]) soll(texte(t), m, t);
  // Deutsche Anführungszeichen wirken wie gerade
  assert.deepEqual(M.kuerzesteWoerter(M.grammatikZuNea(M.lieseGrammatik('S -> „a“ S | „b“')), 2), ['b', 'ab']);
  const g = M.lieseGrammatik('S -> aSb | ab');
  soll(M.wortGrund(g, 'aabb '), /Leerzeichen \(Stelle 5\) kommt in keiner Regel vor/);
  soll(M.wortGrund(g, 'AB'), /„A“ \(Stelle 1\).*Groß- und Kleinschreibung/);
  assert.equal(M.wortGrund(g, 'aab'), null);
});

test('Grammatik: Umwandeln und Prüfen übergehen keine kaputte Zeile', () => {
  for (const [t, m] of [['', /Schreibe zuerst Produktionsregeln/], ['S aSb', /Behebe zuerst: Zeile 1: Der Pfeil fehlt/], ['S -> aS | b\nA aa', /Behebe zuerst: Zeile 2/]])
    for (const f of [M.grammatikZuNea, M.grammatikZuKeller, M.cnf]) assert.throws(() => f(M.lieseGrammatik(t)), m, t);
  assert.throws(() => M.grammatikZuNea(M.lieseGrammatik('S -> Sa | b')), /linkslinear.*rechtslinear/);
  const r = M.pruefe({ grammatik: 'S -> aSb | ab\nA aa' }, { bereich: 'grammatik', akzeptiert: 'ab' });
  assert.deepEqual(r.map((x) => [x.ok, x.stelle]), [[false, { bereich: 'grammatik', zeile: 2 }]]);
  soll(M.pruefe({ grammatik: 'Raum Gebaeude "-" Etage' }, { bereich: 'grammatik', akzeptiert: 'B-3' })[0].text, /Der Pfeil fehlt/);
});

test('Komma, Semikolon und Leerzeichen bleiben als Zeichen erhalten', () => {
  const a = M.regexZuNea('[0-9]+,[0-9][0-9]');
  assert.ok(M.akzeptiert(a, '3,50') && !M.akzeptiert(a, '350'));
  for (const [r, w] of [['a,b', 'a,b'], ['a;b', 'a;b'], ['a[ ]b', 'a b'], ['a\\ b', 'a b']]) assert.ok(M.akzeptiert(M.regexZuNea(r), w) && M.akzeptiert(M.regexZuNea(r, { kompakt: true }), w), r);
  assert.ok(M.akzeptiert(M.grammatikZuNea(M.lieseGrammatik('S -> a","b')), 'a,b'));
  // auch über eine FLACI-Datei hin und zurück
  const b = M.ausFlaci(JSON.parse(JSON.stringify(M.alsFlaci(M.regexZuNea('a,b;c[ ]d')))));
  assert.ok(M.akzeptiert(b, 'a,b;c d') && !M.kantenFehler(b).length);
  assert.throws(() => M.grammatikZuKeller(M.lieseGrammatik('S -> a","b')), /bedeutet in den Übergängen/);
});

test('Regulärer Ausdruck: Stelle und Grund, leeres Feld ist kein Ausdruck', () => {
  for (const [r, m, stelle] of [['((a|b)*abb', /Klammer \( an Stelle 1 wird nicht geschlossen/, 0], ['(c|d)e(f|g)*(h', /an Stelle 13/, 12], ['a)', /Stelle 2/, 1], ['[abc', /Stelle 1/, 0], ['a]', /„]“ hat keine öffnende Klammer/, 1], ['a}', /„}“ hat keine öffnende/, 1], ['[z-a]+', /verkehrt herum, schreibe \[a-z\]/, 1], ['[9-0]', /\[0-9\]/, 1], ['[]', /enthält kein Zeichen/, 0]])
    assert.throws(() => M.regexZuNea(r), (e) => m.test(e.message) && e.stelle === stelle, r);
  for (const x of [M.pruefe({ regex: '' }, { bereich: 'regex', aequivalent: '(a|b)*', akzeptiert: 'ab' }), M.pruefe({ regex: '  ' }, { bereich: 'regex', abgelehnt: 'a' })]) assert.deepEqual(x.map((z) => [z.ok, z.text]), [[false, M.KEIN_AUSDRUCK]]);
  soll(M.regexHinweise('[A, B, C]-[0-9]'), /schreibe \[ABC\] statt \[A, B, C\]/);
  soll(M.regexHinweise('a b', ['a b']), /Leerzeichen im Ausdruck werden überlesen/);
});

test('Automat: kein Urteil über kaputte Eingaben', () => {
  const zwei = (typ, t) => aut(typ, ['>q0', 'q1*'], [['q0', 'q1', t]]);
  for (const [typ, t, m] of [
    ['DEA', 'ab', /Übergang q0 → q1: „ab“ ist mehr als ein Zeichen/], ['TM', '0:1,R, 1:0,R', /mit Semikolon: 0:1,R; 1:0,R/], ['TM', '1:0,S', /R, L oder N, nicht S/], ['TM', '1:0,H', /nicht H/], ['TM', ' :1,N', /_/],
    ['MOORE', 'a:1', /Ausgabe.*am Zustand/], ['DEA', 'a:1', /Mealy/], ['MEALY', 'a:1 b:0', /Semikolon: a:1; b:0/], ['DKA', 'a,#:A #', /Leerzeichen/],
    ['DEA', 'lambda', /eps/], ['DEA', 'leer', /eps/], ['DEA', '{a,b}', /Mengenklammern/], ['DEA', '„a“', /ohne Anführungszeichen/],
  ]) { const r = M.simuliere(zwei(typ, t), 'a'); assert.ok(r.gesperrt, `${typ} ${t}`); soll(r.grund, m, `${typ} ${t}`); assert.equal(M.kurzErgebnis(zwei(typ, t), r), 'nicht geprüft'); }
  assert.deepEqual(M.pruefeAufbau(zwei('DEA', '{a,b}')).filter((x) => x.art === 'fehler').map((x) => x.k), [[0]], 'eine Meldung je Beschriftung, mit Kante');
  for (const a of [aut('DEA', [], []), aut('DEA', ['q0*'], [['q0', 'q0', 'a']])]) assert.ok(M.simuliere(a, 'a').gesperrt);
  soll(M.simuliere(aut('DEA', ['q0*'], []), '').grund, /Haken bei „Start“/);
  soll(M.simuliere(zwei('DEA', 'a'), 'a,a').grund, /„,“ \(Stelle 2\) steht an keinem Übergang. Eingabezeichen deines Automaten: a\./);
  soll(M.simuliere(zwei('DEA', 'a'), 'a ').grund, /Leerzeichen \(Stelle 2\)/);
  soll(M.simuliere(aut('NEA', ['>q0', 'q1', 'q2', 'f*'], [['q0', 'q1', 'a'], ['q0', 'q2', 'a']]), 'a').grund, /weder q1 noch q2 ist Endzustand/);
  const anbn = aut('DKA', ['>q0', 'q1', 'q2*'], [['q0', 'q0', 'a,#:A#; a,A:AA'], ['q0', 'q1', 'b,A:ε'], ['q1', 'q1', 'b,A:ε'], ['q1', 'q2', 'ε,#:#']], { boden: '#', akz: 'end' });
  soll(M.simuliere(anbn, 'aab').grund, /du stehst in q1 \(kein Endzustand\), im Keller liegt A#/);
  soll(M.simuliere(anbn, 'abb').grund, /passt keine Regel zur Eingabe „b“ mit oberstem Kellerzeichen #/);
  assert.deepEqual(M.wortZeilen('a, aa, aaa\nb', ['a', 'b']), ['a', 'aa', 'aaa', 'b']);
  assert.deepEqual(M.wortZeilen('a,b', ['a', 'b', ',']), ['a,b']);
  soll(M.nichtVergleichbar(aut('DEA', ['q0*'], [])), /noch keinen Startzustand/);
  soll(M.nichtVergleichbar(aut('DKA', ['>q0*'], [])), /eingestellt ist DKA/);
  soll(M.nichtVergleichbar(zwei('DEA', 'ab')), /Behebe zuerst/);
});

test('Prüfen: Abbruch beim Mealy-Automaten, jedes Gegenbeispiel nur einmal, kaputte FLACI-Datei', () => {
  soll(M.pruefe({ automat: aut('MEALY', ['>q0'], [['q0', 'q0', 'a:1']]) }, { ausgabe: 'ab=10' })[0].text, /Eingabe ab: .*„b“.*Ausgabe bis dahin: 1/);
  const r = M.pruefe({ automat: aut('DEA', ['>q0'], [['q0', 'q0', '0,1']]) }, { aequivalent: '(0|1)*1', akzeptiert: '1' });
  assert.equal(r.filter((x) => !x.ok).length, 1);
  assert.throws(() => M.ausFlaci({ type: 'DEA', automaton: { States: [null] } }), /FLACI-Datei ist unvollständig oder beschädigt/);
});

test('Richtige Eingaben bleiben ohne Meldung: Grammatiken', () => {
  const ziffern = '"0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"';
  for (const t of [
    'S → aS | bS | a | b', 'S → aSb | ab', 'S → AB\nAB → BA\nA → a\nB → b', 'S → aSbS | ε', 'S → aA\nA → bB\nB → c', 'S → aS | a\naS → Sa', 'S → aS | SS | ε', 'SS → S\nS → a | b', 'S → aSb | bSa | ε', 'S → Sa | Sb | a | b',
    'S → XaXaX\nX → bX | ε', 'S → aSBC | aBC\nCB → BC\naB → ab\nbB → bb\nbC → bc\ncC → cc', 'S → 0S | 1S | 0', 'S → aSc | B\nB → bB | b', 'S → aA | bB\nA → aA | a\nB → bB | b',
    'S → aA | bB | ε\nA → aA | ε\nB → bB | a', 'S → aA | a | bB\nA → aA | a\nB → bB | a', 'S → aS | ε', "S' → aS | a | ε\nS → aS | a", 'S → aS | bA\nA → bA | b', 'S → 0S | 1S | 1A\nA → 0 | 1',
    `Molkerei → "DE" Betriebsnummer Europa\nBetriebsnummer → Ziffer Ziffer Ziffer\nEuropa → "EC" | "EG"\nZiffer → ${ziffern}`, `Uhrzeit → Ziffer Ziffer ":" Ziffer Ziffer\nZiffer  → ${ziffern}`,
    `Raum -> Gebaeude "-" Etage Ziffer Ziffer\nGebaeude -> "A"|"B"|"C"\nEtage -> "0"|"1"|"2"|"3"\nZiffer -> ${ziffern}`,
    '<zahl> ::= <ziffer> | <zahl><ziffer>\n<ziffer> ::= 0|1', '<liste> ::= "[" "]" | "[" <elemente> "]"\n<elemente> ::= <zahl> | <zahl> "," <elemente>\n<zahl> ::= "1" | "2"',
    '<ganzzahl> ::= <vorzeichen> <zahl> | <zahl>\n<vorzeichen> ::= "+" | "-"\n<zahl> ::= <ziffer> | <ziffer> <zahl>\n<ziffer> ::= "0" | "1"',
    'bezeichner = buchstabe, { buchstabe | ziffer } ;\nbuchstabe = "a" | "b" ;\nziffer = "0" | "1" ;', 'ausweis   = buchstabe, [ "-" ], ziffer, { ziffer } ;\nbuchstabe = "A" | "B" ;\nziffer = "0" | "1" ;',
    'E -> E+T | T\nT -> T*F | F\nF -> (E) | a', 'E -> E+T | T\nT -> T*F | F\nF -> (E) | x', 'S -> aSb | ε', 'S -> aSb | eps', 'S->aSb|epsilon', 'S -> aBC | aSBC\nCB -> BC\naB -> ab\nbB -> bb\nbC -> bc\ncC -> cc', 'S -> Sa | b',
    'S -> aS | bA | b\nA -> aA | ε', 'S -> (S)S | ε', '<S> ::= (<S>) | x,x', '<S> ::= a {b}', 'S = a, {b};', 'S -> "S"S | x', "S' -> aB | ε\naB -> ab", 'S -> ASS | ε | BA\nA -> ε | Sb\nB -> S', "E -> E'+'T | T\nT -> a", "S -> aS' | bS'\nS' -> c", 'S -> S1 S2\nS1 -> a\nS2 -> b',
    '# Kommentar\nS -> a  # noch einer\n(* und\n hier *)\nS -> b', 'S -> a\n | b\n | c', 'Satz -> Subjekt " " Verb\nSubjekt -> "Hund" | "Katze"\nVerb -> "bellt" | "miaut"', 'Vergleich -> Zahl ">=" Zahl | Zahl "=>" Zahl\nZahl -> 1', 'S -> a=b', 'S -> x:=y', 'Zuweisung -> Name := Zahl\nName -> x\nZahl -> 1',
    'F -> p | q | -F | (F ∧ F) | (F -> F)', 'T -> T -> T | a', 'B -> x | x,B', 'Liste -> x, Liste | x', 'Menge -> {Elemente} | {}\nElemente -> a, Elemente | a', 'S -> a, S | a', 'S -> ,S | ;', 'S -> a | b.', 'S -> aXb\nX -> aXb | c', "S -> 'a' S 'b' | 'ab'", 'S -> „a“ S | b',
    'Zahl -> Ziffer Zahl | Ziffer\nZiffer -> 0 | 1', 'Zahl = Ziffer, {Ziffer};\nZiffer = "0" | "1";', 'P = { "a" };', 'G = ( "a" | "b" ), "c";', 'T = { N } ;\nN = "n" ;', 'S -> aT | b\nT = { c }', 'S -> aAb | ab\nA -> aAb | ab', 'S -> 0S"0" | 1S"1" | 0 | 1 | ε', 'S -> if B then S | a\nB -> b', 'S -> a S a | b S b | c', 'E -> E oder T | T\nT -> T und F | F\nF -> nicht F | x', 'E -> E oder E | x', 'E -> E oder T | x\nT -> y', 'Frage -> Teil oder Teil\nTeil -> ja | nein', 'Wort -> Vokal Konsonant\nVokal -> a | e\nKonsonant -> b | d', 'Start -> a Ende\nEnde -> b',
  ]) assert.deepEqual(texte(t), [], t);
});

test('Richtige Eingaben bleiben ohne Meldung: Ausdrücke, Automaten, Aufgaben', async () => {
  for (const r of ['(A|B|C)-[0-3][0-9][0-9]', '[A-C]-[0-3][0-9][0-9]', '[0-9]{5}', '[0-9][0-9][0-9][0-9][0-9]', '([01][0-9]|2[0-3]):[0-5][0-9]', '(0|10)*(1|ε)', '(11|(0|10)(0|10)*11)*', '(1|2|3)*123', '(0|1)*1(0|1)(0|1)', '(a|b)*abb', 'a+b?c*', '[a-zA-Z_][a-zA-Z0-9_]*', '[0-9]+,[0-9][0-9]', '[+-]?[0-9]+', '[,.;]', '[\\]\\[]', '\\{[0-9]*\\}', 'a{2,4}', '(ja|nein|eps)', 'DE[0-9]{3}(EC|EG)', '[ab ]+', '[^]'.replace('^', 'x')]) {
    assert.doesNotThrow(() => M.regexZuNea(r), r); assert.deepEqual(M.regexHinweise(r, ['abb', 'A-101']), [], r);
  }
  assert.deepEqual(M.regexHinweise('[a,b]+', ['a,b']), [], 'gewolltes Komma');
  const { BEISPIELE } = await import('../apps/automaten/beispiele.js');
  for (const { titel, stand } of BEISPIELE) {
    if (stand.bereich === 'grammatik') assert.deepEqual(texte(stand.grammatik), [], titel);
    else if (stand.bereich === 'regex') assert.deepEqual(M.regexHinweise(stand.regex, stand.rworte.split('\n')), [], titel);
    else { const a = stand.automat; assert.deepEqual(M.pruefeAufbau(a).filter((x) => x.art === 'fehler'), [], titel); assert.ok(!M.simuliere(a, a.wort).gesperrt, titel); }
  }
  const spec = (datei, i = 0) => Object.fromEntries([...readFileSync(new URL(`../aufgaben/${datei}.md`, import.meta.url), 'utf8').matchAll(/```pruefen automaten\r?\n([\s\S]*?)```/g)][i][1].trim().split(/\r?\n/).map((z) => z.split(/:\s*(.*)/).slice(0, 2)));
  const dea = (z, k) => ({ automat: aut('DEA', z, k) });
  const loesungen = [
    ['dea-nachbauen', 0, dea(['>q0*', 'q1', 'q2'], [['q0', 'q1', '0'], ['q0', 'q2', '1'], ['q1', 'q1', '0'], ['q1', 'q2', '1'], ['q2', 'q1', '0'], ['q2', 'q0', '1']])],
    ['teilwort-11', 0, dea(['>a*', 'b*', 'f'], [['a', 'a', '0'], ['a', 'b', '1'], ['b', 'a', '0'], ['b', 'f', '1'], ['f', 'f', '0, 1']])],
    ['kellerautomat', 0, { automat: aut('DKA', ['>q0', 'q1', 'q2*'], [['q0', 'q0', 'a,#:A#; a,A:AA'], ['q0', 'q1', 'b,A:ε'], ['q1', 'q1', 'b,A:ε'], ['q1', 'q2', 'ε,#:#']], { boden: '#', akz: 'end' }) }],
    ['raumnummern', 0, { grammatik: `Raum -> Gebaeude "-" Etage Ziffer Ziffer\nGebaeude -> "A" | "B" | "C"\nEtage -> "0" | "1" | "2" | "3"\nZiffer -> "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"` }],
    ['raumnummern', 1, { regex: '(A|B|C)-[0-3][0-9][0-9]' }],
    ['eingaben-pruefen', 0, { regex: '[0-9][0-9][0-9][0-9][0-9]' }], ['eingaben-pruefen', 1, { regex: '([01][0-9]|2[0-3]):[0-5][0-9]' }],
  ];
  for (const [datei, i, stand] of loesungen) assert.deepEqual(M.pruefe(stand, spec(datei, i)).filter((x) => !x.ok || x.art === 'hinweis'), [], `${datei} ${i + 1}`);
});

test('Gegenprobe: Leerzeichen beim Bereich, Minus als Rechenzeichen, Mengenzeile, TM-Beschriftungen', () => {
  const trifft = (r, al) => [...al].filter((w) => M.akzeptiert(M.regexZuNea(r), w)).join('');
  // Leerzeichen rund um das Minus ändern den Bereich nicht
  for (const [r, al, w] of [['[0 - 9]', '059- a', '059'], ['[0- 9]', '059- ', '059'], ['[0 -9]', '059- ', '059'], ['[a - c x - z]', 'abcxz- d', 'abcxz '], ['[ - ]', '- a', '- '], ['[A-Z -.]', 'AZ -.!a', 'AZ -.']]) assert.equal(trifft(r, al), w, r);
  // Bei [+-*] ist das Minus gemeint: Der Rat muss zu einem Ausdruck führen, der alle Zeichen annimmt
  for (const r of ['[+-*]', '[+ - * /]', '[0-9][+-*/]']) assert.throws(() => M.regexZuNea(r), (e) => /das Minus selbst/.test(e.message) && !/verkehrt herum/.test(e.message) && [...'+-*'].every((c) => M.akzeptiert(M.regexZuNea(e.message.match(/: (\[[^\]]*\])$/)[1]), c)), r);
  // Eine Mengenzeile neben richtigen Regeln sperrt nichts
  const t = 'S -> aSb | ab\nN = {S}\nT = {a, b}';
  assert.deepEqual(M.lieseGrammatik(t).fehler.map((f) => [f.zeile, !!f.hinweis]), [[2, true], [3, true]]);
  assert.ok(M.akzeptiert(M.grammatikZuKeller(M.lieseGrammatik(t)), 'aabb'));
  assert.deepEqual(M.pruefe({ grammatik: t }, { bereich: 'grammatik', akzeptiert: 'ab, aabb', abgelehnt: 'a' }).filter((x) => !x.ok), []);
  // TM: wahre Ursache statt „genau ein Zeichen“
  for (const [b, m] of [['1:0:R', /Komma: 1:0,R/], ['1:0 R', /Komma: 1:0,R/], ['1:0,R,q1', /Nach der Richtung steht noch „,q1“/], ['1:0,RL', /nicht RL/]]) soll(M.marken('TM', b)[0].fehler, m, b);
  soll(M.marken('DEA', 'lambda')[0].fehler, /nur beim NEA/);
  // derselbe Übergang zweimal ist kein Widerspruch
  for (const [typ, l] of [['TM', '1:0,R; 1:0,R'], ['MEALY', 'a:1; a:1'], ['MOORE', 'a, a']]) assert.ok(!M.simuliere(aut(typ, ['>q0'], [['q0', 'q0', l]]), typ === 'TM' ? '1' : 'a').gesperrt, typ);
  for (const [typ, l] of [['TM', '1:0,R; 1:1,R'], ['MEALY', 'a:1; a:0']]) assert.ok(M.simuliere(aut(typ, ['>q0'], [['q0', 'q0', l]]), typ === 'TM' ? '1' : 'a').gesperrt, typ);
});

test('Gegenprobe: FLACI speichert auch mit einem noch leeren Pfeil und mit Mengenzeile', async () => {
  const { formate } = await import('../apps/automaten/dateien.js');
  const [automat, grammatik] = formate({ automat: aut('DEA', ['>q0*'], [['q0', 'q0', 'a'], ['q0', 'q0', '']]), grammatik: 'S -> a\nN = {S}' });
  assert.equal(JSON.parse(automat.mach()).automaton.States.length, 1);
  assert.equal(JSON.parse(grammatik.mach()).text, 'S -> a');
  assert.throws(() => formate({ automat: aut('DEA', ['>q0*'], [['q0', 'q0', 'ab']]), grammatik: '' })[0].mach(), /mehr als ein Zeichen/);
});

test('Gegenprobe: Hinweis zum Kellerstartsymbol nur, wenn deshalb eine Regel nie passt', () => {
  const hinweise = (t) => M.pruefeAufbau(aut('NKA', ['>q0*'], [['q0', 'q0', t]], { boden: '#' })).map((x) => x.text).filter((x) => /Kellerstartsymbol/.test(x));
  for (const t of ['a,ε:A; b,A:ε', 'a,ε:A', 'a,#:A#; a,A:AA', '']) assert.deepEqual(hinweise(t), [], t);
  for (const t of ['a,Z:AZ; a,A:AA; b,A:ε', 'a,ε:A; b,B:ε']) assert.equal(hinweise(t).length, 1, t);
});

test('Gegenprobe: Mealy, vergessenes Semikolon erkannt, Ausgabe als Text bleibt erlaubt', () => {
  for (const t of ['a:1 b:0', 'a:1 b:0 c:1', 'a/1 b/0', 'a:ε b:1']) soll(M.marken('MEALY', t)[0].fehler, /Semikolon/, t);
  for (const t of ['1:Fach A: leer', '1:Ticket A: OK', '1:G,R', '1:€/Stk', '1:Danke schön', 'a:1; b:0', 'a:1, b:0']) assert.deepEqual(M.marken('MEALY', t).filter((m) => m.fehler), [], t);
});

test('Gegenprobe: derselbe Übergang zweimal ist auch in der Prüfliste nicht „nicht deterministisch“', async () => {
  const fehler = (a) => M.pruefeAufbau(a).filter((x) => x.art === 'fehler').map((x) => x.text);
  const faelle = [['DEA', 'a, a'], ['DEA', 'a, b, a'], ['MEALY', 'a:1; a:1'], ['MOORE', 'a, a'], ['TM', '1:0,R; 1:0,R'], ['DKA', 'a,#:A#; a,#:A#']];
  for (const [typ, l] of faelle) assert.deepEqual(fehler(aut(typ, ['>*q0'], [['q0', 'q0', l]])), [], `${typ} ${l}`);
  // Zwei Pfeile mit demselben Zeichen zu demselben Zustand zählen ebenfalls als einer, verschiedene Ziele weiter nicht.
  assert.deepEqual(fehler(aut('DEA', ['>*q0'], [['q0', 'q0', 'a'], ['q0', 'q0', 'a']])), []);
  assert.match(fehler(aut('DEA', ['>*q0', 'q1'], [['q0', 'q0', 'a'], ['q0', 'q1', 'a']]))[0], /Nicht deterministisch/);
  assert.match(fehler(aut('MEALY', ['>q0'], [['q0', 'q0', 'a:1; a:0']]))[0], /Nicht deterministisch/);
  assert.match(fehler(aut('DKA', ['>q0'], [['q0', 'q0', 'a,#:A#; a,#:ε']]))[0], /Nicht deterministisch/);
});
