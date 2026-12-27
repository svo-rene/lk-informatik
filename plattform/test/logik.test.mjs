import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../apps/logik/modell.js';
import { liesJava } from '../apps/logik/lsim.js';

const belegungen = (v) => Array.from({ length: 2 ** v.length }, (_, n) => Object.fromEntries(v.map((x, i) => [x, !!((n >> (v.length - 1 - i)) & 1)])));
const FORMELN = ['A ∧ ¬B', '(A | B) & C', 'A XOR B XOR C', 'A -> B', 'A <-> (B + C)', "A' * B + A*B'", 'NOT (A AND B) OR C', 'A NAND B', '¬(A ∨ B ∨ C ∨ D)', '¬¬A', 'A ∧ 1 ∨ 0'];

test('Formel → Schaltung → Tabelle → Formel', () => {
  for (const f of FORMELN) for (const nand of [false, true]) {
    const b = L.liesFormel(f), v = L.variablen(b), s = L.ausFormeln(f, { nand }), t = L.tabelle(s);
    const soll = belegungen(v).map((w) => L.werteAus(b, w));
    assert.deepEqual(t.zeilen.map((z) => z.aus[0]), soll, f);
    if (nand) assert.ok(s.teile.every((x) => ['nand', 'schalter', 'led', 'eins', 'null'].includes(x.art)), f);
    const z = L.liesFormel(L.schreibeFormel(L.formeln(s)[0].baum));
    assert.deepEqual(belegungen(v).map((w) => L.werteAus(z, w)), soll, f + ' zurück: ' + L.schreibeFormel(z));
  }
});

test('Normalformen und Minimieren', () => {
  for (let n = 0; n < 256; n++) {
    const w = Array.from({ length: 8 }, (_, i) => !!((n >> i) & 1)), v = ['A', 'B', 'C'], nf = L.normalformen(v, w);
    for (const k of ['dnf', 'knf', 'min']) assert.deepEqual(belegungen(v).map((x) => L.werteAus(L.liesFormel(nf[k]), x)), w, `${n} ${k} ${nf[k]}`);
  }
  assert.equal(L.normalformen(['A', 'B'], [false, true, true, true]).min, 'A ∨ B');
});

test('Fehlermeldungen beim Lesen', () => {
  for (const f of ['', 'A ∧', '(A', 'A)', 'A B', '∧ A', 'A # B']) assert.throws(() => L.liesFormel(f), Error, f);
});

const teil = (id, art, y = 0, m = {}) => ({ id, art, x: 0, y, ...m });
test('RS-Latch aus NOR-Gattern speichert', () => {
  const s = { teile: [teil('R', 'schalter', 0), teil('S', 'schalter', 9), teil('g', 'nor', 0, { n: 2 }), teil('h', 'nor', 9, { n: 2 })], draehte: [{ von: ['R', 0], nach: ['g', 0] }, { von: ['h', 0], nach: ['g', 1] }, { von: ['g', 0], nach: ['h', 0] }, { von: ['S', 0], nach: ['h', 1] }] };
  const l = new L.Lauf(s), setze = (id, an) => { l.teile.get(id).an = an; l.rechne([id]); };
  setze('R', true); setze('R', false); assert.equal(l.wert('g'), false);
  setze('S', true); setze('S', false); assert.equal(l.wert('g'), true);
  setze('R', true); setze('R', false); assert.equal(l.wert('g'), false);
  assert.equal(l.schwingt, false);
  const o = new L.Lauf({ teile: [teil('n', 'not')], draehte: [{ von: ['n', 0], nach: ['n', 0] }] });
  assert.equal(o.schwingt, true);
});

test('Zähler aus T-Flipflops, eigener Baustein', () => {
  const s = { teile: [teil('c', 'schalter'), teil('e', 'eins'), teil('t0', 't'), teil('t1', 't')], draehte: [{ von: ['e', 0], nach: ['t0', 0] }, { von: ['e', 0], nach: ['t1', 0] }, { von: ['c', 0], nach: ['t0', 1] }, { von: ['t0', 1], nach: ['t1', 1] }] };
  const l = new L.Lauf(s), seh = [];
  for (let i = 0; i < 5; i++) { for (const an of [true, false]) { l.teile.get('c').an = an; l.rechne(['c']); } seh.push(L.zahl([l.wert('t1'), l.wert('t0')])); }
  assert.deepEqual(seh, [1, 2, 3, 0, 1]);
  const ha = L.ausFormeln('S = A ⊕ B; C = A ∧ B'), m = { teile: [teil('a', 'schalter', 0, { name: 'A' }), teil('b', 'schalter', 5, { name: 'B' }), teil('m', 'modul', 0, { modul: 'HA' }), teil('x', 'led', 0, { name: 'S' }), teil('y', 'led', 9, { name: 'C' })], draehte: [{ von: ['a', 0], nach: ['m', 0] }, { von: ['b', 0], nach: ['m', 1] }, { von: ['m', 0], nach: ['x', 0] }, { von: ['m', 1], nach: ['y', 0] }], module: { HA: ha } };
  assert.ok(L.pruefe(m, { formel: 'S = A ⊕ B; C = A ∧ B' }).every((x) => x.ok));
  assert.ok(!L.pruefe(m, { formel: 'S = A ∨ B' })[0].ok);
});

test('LogicSim-Datei aus dem Kurs', () => {
  const b = fs.readFileSync(new URL('../../inhalt/lb1-technische-informatik/material/raetsel.lsim', import.meta.url));
  const { schaltung: s, unbekannt } = L.ausLogicSim(liesJava(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)));
  assert.deepEqual(unbekannt, []);
  assert.equal(s.draehte.length, 9);
  const t = L.tabelle(s);
  assert.deepEqual([t.einNamen, t.ausNamen], [['A', 'B'], ['f']]);
  assert.deepEqual(t.zeilen.map((z) => +z.aus[0]), [1, 0, 0, 1]); // (A ∧ B) ∨ (¬A ∧ ¬B)
});
test('Gemeinsamer Takt: Schieberegister und Zähler schalten gleichzeitig, auch aus eigenen Bausteinen', () => {
  const g = (id, a, b) => ({ id, art: 'nand', n: 2, a, b }), T = (l) => l.map(({ a, b, ...t }) => ({ x: 0, y: 0, ...t }));
  // D-Flipflop nur aus NAND-Gattern (Master-Slave) als Baustein
  const nand = [g('n1', 'D', 'ci'), g('n2', 'n1', 'ci'), g('m1', 'n1', 'm2'), g('m2', 'n2', 'm1'), g('n3', 'm1', 'C'), g('n4', 'm2', 'C'), g('q', 'n3', 'p'), g('p', 'n4', 'q'), g('ci', 'C', 'C')];
  const baustein = { teile: T([{ id: 'D', art: 'schalter', name: 'D', y: 0 }, { id: 'C', art: 'schalter', name: 'C', y: 50 }, ...nand, { id: 'L', art: 'led', name: 'Q' }]).map((t) => (t.id === 'C' ? { ...t, y: 50 } : t)), draehte: [...nand.flatMap((n) => [{ von: [n.a, 0], nach: [n.id, 0] }, { von: [n.b, 0], nach: [n.id, 1] }]), { von: ['q', 0], nach: ['L', 0] }] };
  for (const [art, extra] of [['d', {}], ['modul', { modul: 'FF' }]]) for (const um of [false, true]) {
    const s = { module: { FF: baustein }, teile: T([{ id: 'x', art: 'schalter' }, { id: 'c', art: 'schalter' }, ...[0, 1, 2].map((i) => ({ id: 'f' + i, art, ...extra }))]), draehte: [0, 1, 2].flatMap((i) => [{ von: i ? ['f' + (i - 1), 0] : ['x', 0], nach: ['f' + i, 0] }, { von: ['c', 0], nach: ['f' + i, 1] }]) }; if (um) { s.teile.reverse(); s.draehte.reverse(); }
    const l = new L.Lauf(s), setze = (id, an) => { s.teile.find((t) => t.id === id).an = an; l.rechne([id]); }; for (const i of [0, 1, 2]) { setze('c', true); setze('c', false); } let soll = [0, 0, 0];
    for (const x of [1, 0, 1, 1, 0, 0]) { setze('x', !!x); setze('c', true); setze('c', false); soll = [x, soll[0], soll[1]]; assert.deepEqual([0, 1, 2].map((i) => +l.wert('f' + i)), soll, art + um); }
  }
});

test('KV-Diagramm: Anordnung wie im Kurs, Gruppen über den Rand, kleinste Lösung', async () => {
  const K = await import('../apps/logik/kv.js'); assert.deepEqual([0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => K.nummer(4, r, c))), [[12, 14, 6, 4], [13, 15, 7, 5], [9, 11, 3, 1], [8, 10, 2, 0]]); assert.deepEqual([0, 1].map((r) => [0, 1, 2, 3].map((c) => K.nummer(3, r, c))), [[6, 7, 3, 2], [4, 5, 1, 0]]);
  const w = (n, l) => Array.from({ length: 2 ** n }, (_, i) => (l.includes(i) ? '1' : '0')).join(''), a = w(4, [0, 4, 5, 7, 8, 10, 11, 12, 13, 15]), N = ['A', 'B', 'C', 'D'], g = K.loese(4, a); assert.deepEqual(K.formelAus(N, g).split(' ∨ ').sort(), ['(A ∧ ¬B ∧ C)', '(B ∧ D)', '(¬C ∧ ¬D)'].sort()); assert.equal(K.term(N, K.alsGruppe([0, 4, 8, 12])), '¬C ∧ ¬D'); assert.equal(K.alsGruppe([0, 1, 2]), null); assert.equal(K.alsGruppe([0, 3]), null);
  const kv = { namen: N, werte: a, gruppen: g, formel: 'f = (¬C ∧ ¬D) ∨ (B ∧ D) ∨ (A ∧ ¬B ∧ C)' }; assert.ok(K.pruefeKv(kv, a).every((x) => x.ok)); assert.match(K.pruefeKv({ ...kv, gruppen: [[0, 4], [8, 12], g[1], g[2]] }, a).map((x) => x.text).join(), /größer/); assert.match(K.pruefeKv({ ...kv, formel: 'B ∧ D' }, a).at(-1).text, /passt nicht/); assert.match(K.pruefeKv({ ...kv, werte: ' '.repeat(16) }, a)[0].text, /zuerst/); assert.ok(K.pruefeAufgabe({ kv }, { kv: '(¬C ∧ ¬D) ∨ (B ∧ D) ∨ (A ∧ ¬B ∧ C)' }).every((x) => x.ok));
  for (let i = 0; i < 256; i++) { const x = i.toString(2).padStart(8, '0'), l = K.loese(3, x), f = K.formelAus(['A', 'B', 'C'], l), r = K.pruefeKv({ namen: ['A', 'B', 'C'], werte: x, gruppen: l, formel: f }, x); assert.ok(r.every((y) => y.ok), x + f + JSON.stringify(r)); const m = L.normalformen(['A', 'B', 'C'], [...x].map((c) => c === '1')).min; assert.equal((m.match(/[ABC]/g) ?? []).length, (f.match(/[ABC]/g) ?? []).length); } assert.equal(K.loese(2, '1-01').length, 2); assert.ok(K.kvBild(kv).includes('kv-gruppe'));
});
