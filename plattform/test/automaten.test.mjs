import test from 'node:test';
import assert from 'node:assert/strict';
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
