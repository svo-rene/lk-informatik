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

test('Wahrheitstabelle einer speichernden Schaltung: „speichert“ und „verboten“, unabhängig von der Schalterstellung', async () => {
  const { BEISPIELE } = await import('../apps/logik/beispiele.js'), s = BEISPIELE.find((b) => b.titel === 'RS-Flipflop aus NOR').stand();
  const soll = [[null, null], [true, false], [false, true], [false, false]];
  for (const an of [false, true]) { for (const x of s.teile) if (x.art === 'taster') x.an = an; const t = L.tabelle(s); assert.equal(t.speicher, true); assert.deepEqual(t.einNamen, ['R', 'S']); assert.deepEqual(t.zeilen.map((z) => z.aus), soll); assert.deepEqual(t.zeilen.map((z) => z.verboten), [[false, false], [false, false], [false, false], [true, true]]); }
  const block = { teile: [teil('a', 'schalter', 0), teil('b', 'schalter', 9), teil('f', 'rs'), teil('q', 'led')], draehte: [{ von: ['a', 0], nach: ['f', 0] }, { von: ['b', 0], nach: ['f', 1] }, { von: ['f', 0], nach: ['q', 0] }] }, t = L.tabelle(block);
  assert.deepEqual(t.zeilen.map((z) => [z.aus[0], z.verboten[0]]), [[null, false], [false, false], [true, false], [null, true]]);
});

test('Negierte Eingänge zählen beim Prüfen als NICHT', () => {
  const s = { teile: [teil('a', 'schalter', 0, { name: 'A' }), teil('b', 'schalter', 9, { name: 'B' }), teil('g', 'and', 0, { n: 2, inv: [true, false] }), teil('f', 'led', 0, { name: 'f' })], draehte: [{ von: ['a', 0], nach: ['g', 0] }, { von: ['b', 0], nach: ['g', 1] }, { von: ['g', 0], nach: ['f', 0] }] };
  const [f, g, h] = L.pruefe(s, { formel: 'f = ¬A ∧ B', gatter: 'und', hoechstens: '1' });
  assert.ok(f.ok && !g.ok && !h.ok); assert.match(g.text, /negierte Eingänge/); assert.match(h.text, /2 Gatter/);
  assert.ok(L.pruefe(s, { gatter: 'und, nicht', hoechstens: '2' }).every((x) => x.ok));
});

test('KV: lauter große Gruppen, aber eine davon ist nicht die günstigste', async () => {
  const K = await import('../apps/logik/kv.js'), N = ['A', 'B', 'C', 'D'], werte = Array.from({ length: 16 }, (_, i) => ([6, 7, 8, 9, 10, 11, 12, 13, 15].includes(i) ? '1' : '0')).join(''), gruppen = [[6, 7], [8, 9, 10, 11], [8, 9, 12, 13], [7, 15]];
  const texte = K.pruefeKv({ namen: N, werte, gruppen, formel: 'f = ' + K.formelAus(N, gruppen) }, werte).map((x) => x.text).join(' ');
  assert.match(texte, /Statt Gruppe 4 passt eine größere Gruppe/);
  const gut = [[6, 7], [8, 9, 10, 11], [8, 9, 12, 13], [9, 11, 13, 15]];
  assert.ok(K.pruefeKv({ namen: N, werte, gruppen: gut, formel: 'f = ' + K.formelAus(N, gut) }, werte).every((x) => x.ok));
});

test('LogicSim-Leser: Blockdaten im Zusatzteil einer Klasse', () => {
  const utf = (s) => [0, s.length, ...[...s].map((c) => c.charCodeAt(0))], bytes = [0xac, 0xed, 0, 5, 0x73, 0x72, ...utf('java.util.ArrayList'), 0, 0, 0, 0, 0, 0, 0, 1, 3, 0, 1, 0x49, ...utf('size'), 0x78, 0x70, 0, 0, 0, 1, 0x77, 4, 0, 0, 0, 1, 0x74, ...utf('x'), 0x78];
  const o = liesJava(new Uint8Array(bytes).buffer); assert.equal(o.size, 1); assert.deepEqual(o.$zusatz, ['x']);
});

test('Das gespeicherte Bild hat feste Farben', async () => {
  const D = await import('../apps/logik/dateien.js'), svg = D.formate(L.ausFormeln('f = A ∧ ¬B'))[0].mach();
  assert.ok(svg.startsWith('<svg')); assert.doesNotMatch(svg, /var\(|light-dark/);
});

test('Baustein speichern: braucht Ein- und Ausgang und enthält sich nicht selbst', () => {
  const s = L.ausFormeln('f = A ∧ B'), module = { HA: { teile: s.teile, draehte: s.draehte }, VA: { teile: [{ id: 'm', art: 'modul', modul: 'HA', x: 0, y: 0 }], draehte: [] } };
  assert.equal(L.bausteinHindernis({ ...s, module }, 'HA'), '');
  assert.match(L.bausteinHindernis({ teile: [], draehte: [], module }, 'HA'), /mindestens einen Schalter/);
  for (const innen of ['HA', 'VA']) assert.match(L.bausteinHindernis({ ...s, teile: [...s.teile, { id: 'x', art: 'modul', modul: innen, x: 0, y: 0 }], module }, 'HA'), /nicht selbst enthalten/);
});

// ---------------------------------------------------------------- Fehlermeldungen
const meldung = (f) => { try { L.ausFormeln(f); return ''; } catch (e) { return e.message; } };
const draht = (a, i, b, j) => ({ von: [a, i], nach: [b, j] });

test('Formeln: und, oder, nicht in jeder Schreibung; v und fremde Zeichen werden erklärt', () => {
  for (const [f, g] of [['A Und B', 'A ∧ B'], ['Nicht A', '¬A'], ['A ODER B Und Nicht C', 'A ∨ B ∧ ¬C'], ['A Xor B', 'A ⊕ B'], ['A Nand B', 'A NAND B']]) assert.equal(L.schreibeFormel(L.liesFormel(f)), L.schreibeFormel(L.liesFormel(g)), f);
  for (const f of ['A v B', '(A v B) ∧ C', 'A V B']) assert.match(meldung(f), /^Den Buchstaben v lese ich als Variable, nicht als ODER\. Schreib \+, \|/i, f);
  assert.match(meldung('A ∧ B, A ∨ B'), /Komma.*mit ; oder mit einer neuen Zeile/); assert.match(meldung('A\u0305 ∧ B'), /Strich über.*¬A/); assert.match(meldung('Ā ∨ B'), /¬A/); assert.match(meldung('A • B'), /Für UND schreib ∧/); assert.match(meldung('A × B'), /Für UND/); assert.match(meldung('A /\\ B'), /Für UND/); assert.match(meldung('A \\/ B'), /Für ODER/); assert.match(meldung('A - B'), /Für NICHT/); assert.match(meldung('A # B'), /Erlaubt sind/); assert.match(meldung('A\u200b∧ B'), /unsichtbares Zeichen/);
  assert.equal(meldung('A ∧'), 'Nach „∧“ fehlt noch etwas.'); assert.equal(meldung('S = A ⊕ B\nÜ = A ∧'), 'Zeile 2: Nach „∧“ fehlt noch etwas.'); assert.equal(meldung('S = A ⊕ B; Ü = A ∧'), 'Bei „Ü = A ∧“: Nach „∧“ fehlt noch etwas.'); assert.match(meldung('f ='), /Nach „=“ fehlt noch die Formel/); assert.match(meldung('(A B)'), /Zwischen „A“ und „B“ fehlt/); assert.match(meldung('(A ∧ B'), /Klammer ist nicht geschlossen/);
});
test('Formeln: „AB“ wird gemeldet, andere Namen nicht', () => {
  for (const n of [['AB'], ['AB', 'C'], ['ABC'], ['BC', 'A']]) assert.match(L.zusammengeschrieben(n), /habe ich als einen einzigen Namen gelesen/, String(n));
  for (const n of [[], ['A', 'B', 'C', 'D'], ['EN'], ['Cin', 'A'], ['AB', 'Cin'], ['BCD'], ['CD'], ['S0', 'S1'], ['Q'], ['OK'], ['SR'], ['AA'], ['Takt'], ['N', 'R', 'O', 'T']]) assert.equal(L.zusammengeschrieben(n), '', String(n));
});
test('Formeln der Kursseiten: alle werden gelesen, keine bekommt den Namens-Hinweis', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(new URL(e.name + '/', d)) : [new URL(e.name, d)]));
  const alle = new Set();
  for (const f of walk(new URL('../../inhalt/lb1-technische-informatik/', import.meta.url)).filter((f) => /\.(html|md)$/.test(f.pathname))) {
    const t = fs.readFileSync(f, 'utf8').replace(/<[^>]+>/g, ' | ').replace(/&not;/g, '¬').replace(/&and;/g, '∧').replace(/&or;/g, '∨').replace(/&rarr;/g, '→').replace(/&harr;/g, '↔').replace(/&oplus;/g, '⊕').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' | ');
    for (const m of t.matchAll(/(?<![\p{L}\d_])[¬(]*[A-Z](?![\p{L}])'?\)*(?:[ \t]*(?:∧|∨|⊕|→|↔)[ \t]*[¬( \t]*[A-Z01](?![\p{L}])'?\)*)+/gu)) alle.add(m[0].trim());
  }
  const ganz = [...alle].filter((f) => [...f].reduce((a, c) => (a < 0 ? a : c === '(' ? a + 1 : c === ')' ? a - 1 : a), 0) === 0);
  assert.ok(ganz.length > 100, String(ganz.length));
  for (const f of ganz) { assert.equal(meldung(f), '', f); assert.equal(L.zusammengeschrieben(L.variablen(L.liesFormel(f))), '', f); }
});
test('KV: unbekannte Variablen werden erklärt', async () => {
  const K = await import('../apps/logik/kv.js'), pr = (formel) => K.pruefeKv({ namen: ['A', 'B'], werte: '0001', gruppen: [[3]], formel }).at(-1).text;
  assert.match(pr('a ∧ b'), /hier A und B, groß geschrieben/); assert.match(pr('AB'), /Meinst du A ∧ B\?/); assert.match(pr('A ∧ X'), /heißen hier A und B\.$/); assert.equal(pr('A Und B'), 'Die Formel stimmt.');
});
test('Prüfen: fehlende Namen, leere Fläche, offene Eingänge, gleiche Namen', () => {
  const spec = { formel: 'S = A ⊕ B; Ü = A ∧ B' }, leer = { teile: [], draehte: [] };
  assert.equal(L.pruefe(leer, spec)[0].text, 'Baue zuerst die Schaltung mit den Schaltern A und B und den LEDs S und Ü.');
  assert.match(L.pruefe({ teile: [teil('a', 'schalter', 0, { name: 'A' })], draehte: [] }, { formel: 'f = A' })[0].text, /braucht die LED f/);
  const ha = L.ausFormeln('S = A ⊕ B; U = A ∧ B'), r = L.pruefe(ha, spec).map((x) => x.text); assert.ok(r.includes('Es fehlt eine LED mit dem Namen Ü. Deine LEDs heißen S und U.'), r.join());
  const klein = L.ausFormeln('S = a ⊕ b; Ü = a ∧ b'); assert.equal(L.pruefe(klein, spec)[0].text, 'Es fehlen Schalter mit den Namen A und B. Deine Schalter heißen a und b. Groß und klein zählt.');
  const offen = { teile: [teil('a', 'schalter', 0, { name: 'A' }), teil('b', 'schalter', 9, { name: 'B' }), teil('g', 'and', 0, { n: 2 }), teil('f', 'led', 0, { name: 'f' })], draehte: [draht('a', 0, 'g', 0), draht('g', 0, 'f', 0)] };
  const o = L.pruefe(offen, { formel: 'f = A ∧ B' }); assert.equal(o[0].text, 'Am UND-Gatter ist ein Eingang nicht verbunden (er zählt als 0).'); assert.equal(o[0].stelle, 'g'); assert.match(o[1].text, /1 von 4 Zeilen/);
  // Richtig trotz offenem Eingang (ODER mit drei Eingängen): kein Hinweis
  const richtig = { teile: [...offen.teile.slice(0, 2), teil('g', 'or', 0, { n: 3 }), teil('f', 'led', 0, { name: 'f' })], draehte: [draht('a', 0, 'g', 0), draht('b', 0, 'g', 1), draht('g', 0, 'f', 0)] };
  assert.deepEqual(L.pruefe(richtig, { formel: 'f = A ∨ B' }).map((x) => x.ok), [true]);
  const zwei = L.ausFormeln('f = A ∧ B'); zwei.teile.find((x) => x.name === 'B').name = 'A'; assert.equal(L.pruefe(zwei, { formel: 'f = A ∧ B' })[0].text, 'Zwei Schalter heißen A. Gib jedem einen eigenen Namen.'); assert.equal(L.gleicheNamen(L.tabelle(zwei)), 'Zwei Schalter heißen A.'); assert.equal(L.gleicheNamen(L.tabelle(ha)), '');
});
test('Schwingende Rückkopplung: Die Tabelle sagt es je Zeile, Speicher und Beispiele schwingen nicht', async () => {
  const nand = { teile: [teil('a', 'schalter', 0, { name: 'A' }), teil('g', 'nand', 0, { n: 2 }), teil('f', 'led', 0, { name: 'f' })], draehte: [draht('a', 0, 'g', 0), draht('g', 0, 'g', 1), draht('g', 0, 'f', 0)] };
  const t = L.tabelle(nand); assert.deepEqual(t.zeilen.map((z) => !!z.schwingt?.[0]), [false, true]); assert.match(L.pruefe(nand, { formel: 'f = ¬A' })[0].text, /^Bei A=1 schwingt die Schaltung: f kippt/);
  // Eine zweite, stabile LED daneben bleibt unmarkiert
  const daneben = { teile: [...nand.teile, teil('h', 'led', 9, { name: 'h' })], draehte: [...nand.draehte, draht('a', 0, 'h', 0)] }; assert.deepEqual(L.tabelle(daneben).zeilen[1].schwingt, [true, false]);
  const { BEISPIELE } = await import('../apps/logik/beispiele.js');
  const latch = (art) => ({ teile: [teil('r', 'schalter', 0), teil('s', 'schalter', 9), teil('g', art, 0, { n: 2 }), teil('h', art, 9, { n: 2 }), teil('q', 'led', 0), teil('p', 'led', 9)], draehte: [draht('r', 0, 'g', 0), draht('h', 0, 'g', 1), draht('s', 0, 'h', 1), draht('g', 0, 'h', 0), draht('g', 0, 'q', 0), draht('h', 0, 'p', 0)] });
  // D-Latch mit Takteingang aus vier NAND
  const d = { teile: [teil('d', 'schalter', 0), teil('c', 'schalter', 9), ...['n1', 'n2', 'q', 'p'].map((id, i) => teil(id, 'nand', i, { n: 2 })), teil('l', 'led', 0)], draehte: [draht('d', 0, 'n1', 0), draht('c', 0, 'n1', 1), draht('n1', 0, 'n2', 0), draht('c', 0, 'n2', 1), draht('n1', 0, 'q', 0), draht('p', 0, 'q', 1), draht('n2', 0, 'p', 0), draht('q', 0, 'p', 1), draht('q', 0, 'l', 0)] };
  for (const s of [...BEISPIELE.map((b) => b.stand()), latch('nor'), latch('nand'), d]) assert.ok(!L.tabelle(s).zeilen.some((z) => z.schwingt), JSON.stringify(s.teile.map((x) => x.art)));
});
test('LogicSim: abgeschnittene und fremde Dateien melden sich auf Deutsch', async () => {
  const b = fs.readFileSync(new URL('../../inhalt/lb1-technische-informatik/material/raetsel.lsim', import.meta.url)), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  for (const k of [0, 1, 3, 5, 20, 100, 1000, ab.byteLength - 2]) assert.throws(() => liesJava(ab.slice(0, k)), /unvollständig|keine LogicSim-Datei/, String(k));
  const D = await import('../apps/logik/dateien.js'); await assert.rejects(D.lies(new File([new Uint8Array([0xac, 0xed, 0, 5, 0x70])], 'x.lsim'), {}), /keine LogicSim-Datei/);
});
test('Gegenprobe: ein freies Bein, das nichts ändert, wird nicht als Ursache genannt', () => {
  const s = (art, n, inv) => ({ teile: [teil('a', 'schalter', 0, { name: 'A' }), teil('b', 'schalter', 9, { name: 'B' }), teil('g', art, 0, { n, ...(inv && { inv }) }), teil('f', 'led', 0, { name: 'f' })], draehte: [draht('a', 0, 'g', 0), draht('b', 0, 'g', 1), draht('g', 0, 'f', 0)] });
  for (const x of [s('or', 3), s('xor', 3), s('nor', 3), s('and', 3, [false, false, true])]) assert.equal(L.offeneEingaenge(x), null, x.teile[2].art);
  for (const x of [s('and', 3), s('nand', 3), s('or', 3, [false, false, true])]) assert.match(L.offeneEingaenge(x).text, /Gatter ist ein Eingang nicht verbunden/, x.teile[2].art);
  // nur ein Draht am ODER: Da fehlt wirklich einer
  const eins = s('or', 2); eins.draehte.splice(1, 1); assert.match(L.offeneEingaenge(eins).text, /Am ODER-Gatter/);
  assert.equal(L.pruefe(s('or', 3), { formel: 'f = A ∧ B' }).some((x) => x.stelle), false);
});
test('Gegenprobe: der Schrägstrich nennt beide Deutungen', () => { for (const f of ['/A ∧ B', 'A / B']) assert.match(meldung(f), /Für UND schreib ∧ oder &, für NICHT ¬/, f); assert.match(meldung('A /\\ B'), /Für UND schreib ∧, &/); });
