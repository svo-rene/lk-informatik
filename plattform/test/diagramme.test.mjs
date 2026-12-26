import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../apps/diagramme/modell.js';
import * as S from '../apps/diagramme/struktogramm.js';
import { ARTEN, neuesBlatt } from '../apps/diagramme/arten.js';
import * as P from '../apps/diagramme/planung.js';
import { BEISPIELE, erm, graph, gantt, kanban } from '../apps/diagramme/beispiele.js';
import { blattSvg, bildSvg } from '../apps/diagramme/zeichnen.js';
import { DRUCK } from '../apps/diagramme/formen.js';

const an = (t) => ({ a: 'anw', t }), stand = (b) => ({ offen: 0, blaetter: [b] });
const gut = async (b, spec) => { const r = await M.pruefe(stand(b), spec); return r.length > 0 && r.every((x) => x.ok); };

test('Jede Diagrammart lässt sich leer zeichnen, jedes Beispiel ohne Lücken', () => {
  for (const a of Object.keys(ARTEN)) assert.doesNotMatch(JSON.stringify(bildSvg(neuesBlatt(a), DRUCK, {})), /NaN|undefined/, a);
  for (const b of BEISPIELE) assert.doesNotMatch(JSON.stringify(blattSvg(b.blatt(), DRUCK, {})), /NaN|undefined/, b.titel);
  assert.deepEqual([...new Set(BEISPIELE.map((b) => b.art))].sort(), Object.keys(ARTEN).filter((a) => a !== 'frei' || BEISPIELE.some((b) => b.art === 'frei')).sort());
});
test('ER-Modell wird zu Relationen und SQL', () => {
  const b = erm('S', { Kunde: [0, 0, 'KNr*, Name'], Bestellung: [400, 0, 'BNr*, Datum'], Artikel: [800, 0, 'ANr*, Preis'] }, [['Kunde', '1', 'gibt auf', 'n', 'Bestellung', 200, 0], ['Bestellung', 'n', 'enthält', 'm', 'Artikel', 600, 0, 'Menge']]);
  const r = M.ermZuRelationen(b).blatt, t = M.relationenText(r);
  assert.match(t, /Kunde\(KNr\*?, Name\)/); assert.match(t, /Bestellung\(BNr\*?, Datum, ↑(Kunde_)?KNr\)/); assert.match(t, /↑(Bestellung_)?BNr\*?, ↑(Artikel_)?ANr\*?, Menge/);
  const sql = M.relationenZuSql(r); assert.equal(sql.match(/CREATE TABLE/g).length, 4); assert.equal(sql.match(/FOREIGN KEY|REFERENCES/g).length >= 3, true);
});
test('Falsche Kardinalität und fehlendes Attribut fallen auf', async () => {
  const mk = (k) => erm('S', { A: [0, 0, 'Nr*'], B: [400, 0, 'Id*'] }, [['A', '1', 'hat', k, 'B', 200, 0]]);
  assert.ok(await gut(mk('n'), { art: 'erm', beziehung: 'A 1 - n B' })); assert.ok(!(await gut(mk('1'), { art: 'erm', beziehung: 'A 1 - n B' }))); assert.ok(!(await gut(mk('n'), { art: 'erm', entitaet: 'A(Nr*, Name)' })));
});
test('Struktogramm und Python lassen sich hin und her übersetzen', async () => {
  const code = 'def fak(n):\n    f = 1\n    while n > 1:\n        f = f * n\n        n = n - 1\n    return f\n', b = await S.vonPython(code);
  const blatt = b.block ? b : b[0]; assert.match(S.alsPython(blatt), /def fak\(n\):\n    f = 1\n    while n > 1:\n        f = f \* n\n        n = n - 1\n    return f/);
});
test('Struktogramm: Zählschleife und fußgesteuerte Schleife rechnen richtig', async () => {
  const z = { ...neuesBlatt('struktogramm'), block: [an('s ← 0'), { a: 'zaehl', t: 'für i von 1 bis 4', block: [an('s ← s + i')] }, an('Ausgabe: s')] }, f = { ...neuesBlatt('struktogramm'), block: [an('n ← 0'), { a: 'bis', t: 'bis n >= 3', block: [an('n ← n + 1')] }, an('Ausgabe: n')] };
  assert.ok(await gut(z, { art: 'struktogramm', eingabe: '', ausgabe: '10', enthaelt: 'zaehlschleife' })); assert.ok(await gut(f, { art: 'struktogramm', eingabe: '', ausgabe: '3' }));
});
test('Programmablaufplan ohne Beschriftung wird erklärt statt ausgeführt', async () => {
  const p = graph('pap', 'P', [['grenze', 'Start'], ['verzweigung', '1 < 2?'], ['einaus', 'Ausgabe: 1'], ['grenze', 'Ende']], [[0, 1], [1, 2, ''], [1, 3, ''], [2, 3]]);
  const r = await M.pruefe(stand(p), { art: 'pap', eingabe: '', ausgabe: '1' }); assert.match(r[0].text, /ja und nein/);
});
test('Netzplan: Puffer, Dauer und kritischer Pfad', () => {
  const b = graph('netzplan', 'N', [1, 2, 1, 3, 2, 1].map((dauer, i) => ['paket', 'P' + (i + 1), i * 200, 0, { dauer }]), [[0, 1], [1, 3], [2, 3], [0, 4], [3, 5], [4, 5]]), r = M.rechneNetz(b);
  assert.equal(r.dauer, 7); assert.deepEqual(r.kritisch.map((n) => n.text), ['P1', 'P2', 'P4', 'P6']);
});
test('Klassen: static bleibt beim Weg über Python erhalten', () => {
  const b = graph('klassen', 'K', [['klasse', 'A', 0, 0, { attribute: '+ static anzahl: int\n- name: str', methoden: '+ los(): void' }]], []); assert.match(M.klassenZuPython(b), /class A:\n    anzahl/);
});
test('Gantt: Konflikt erkennen, nachrücken, Kreise ablehnen', () => {
  const b = gantt('G', [['A', 1, 3], ['B', 2, 2, [1]], ['Fertig', 3, 0, [2]], ['C', 1, 1, [3]]]); assert.equal(P.konflikte(b).length, 3); assert.equal(P.rueckeNach(b), 3);
  assert.deepEqual(b.vorgaenge.map((v) => v.start), [1, 4, 6, 6]); assert.equal(P.projektende(b), 6); assert.throws(() => P.haengeAn(b, b.vorgaenge[0], b.vorgaenge[3]), /Kreis/);
  P.loescheVorgang(b, 'v2'); assert.deepEqual(b.vorgaenge.map((v) => v.nach), [[], [], ['v3']]);
});
test('Gantt und Netzplan lassen sich ineinander überführen', () => {
  const g = gantt('G', [['A', 1, 3], ['B', 4, 5, [1]], ['C', 4, 2, [1]], ['D', 9, 1, [2, 3]]]), n = M.ganttZuNetz(g); assert.equal(M.rechneNetz(n).dauer, 9);
  const z = M.netzZuGantt(n); assert.deepEqual(z.vorgaenge.map((v) => [v.text, v.start, v.dauer]), [['A', 1, 3], ['B', 4, 5], ['C', 4, 2], ['D', 9, 1]]); assert.equal(P.konflikte(z).length, 0);
});
test('Gantt: Datum lesen', () => { assert.equal(P.liesDatum('3.5.2027'), '2027-05-03'); assert.equal(P.liesDatum('2027-05-03'), '2027-05-03'); assert.equal(P.liesDatum('31.2.2027'), null); assert.equal(P.schreibDatum('2027-05-03'), '3.5.2027'); });
test('Kanban: Person, Tags und Endtermin', async () => {
  const b = kanban('K', [['To Do', 0, [['a', '', '', { tags: ['Datenbank', 'Bug'], bis: '2020-02-03' }]]], ['Doing', 0, [['b', 'Ada, Ben', '', { tags: ['Bug'], bis: '2099-01-01' }]]], ['Fertig', 0, [['c', '', '', { bis: '2020-02-03' }]]]]);
  assert.deepEqual(P.alleTags(b), ['Bug', 'Datenbank']); assert.deepEqual(P.allePersonen(b), ['Ada', 'Ben']);
  assert.deepEqual(b.karten.map((k) => P.ueberfaellig(b, k)), [true, false, false]); assert.ok(!P.ueberfaellig(b, b.karten[0], '2020-02-03')); assert.deepEqual(M.hinweise(b).map((x) => x.text), ['„a“ ist überfällig, Endtermin war der 3.2.2020']);
  const s = M.bild?.(b) ?? ''; assert.ok(!/undefined|NaN/.test(s));
  assert.ok(await gut(b, { art: 'kanban', zugewiesen: 'Doing', termine: '3', tags: '2' })); assert.ok(!(await gut(b, { art: 'kanban', zugewiesen: 'To Do' }))); assert.ok(!(await gut(b, { art: 'kanban', tags: '3' })));
});
test('Kanban: Karten umlegen und WIP-Limit', async () => {
  const b = kanban('K', [['To Do', 0, ['a', 'b', 'c']], ['Doing', 1, ['d']]]), k = (t) => b.karten.find((x) => x.text === t), l = (s) => P.inSpalte(b, s).map((x) => x.text).join('');
  P.legeKarte(b, k('a'), 's1', 1); assert.equal(l('s1'), 'bac'); P.legeKarte(b, k('c'), 's2', 0); assert.equal(l('s2'), 'cd'); assert.equal(P.ueberfuellt(b)[0].titel, 'Doing'); assert.match(M.hinweise(b)[0].text, /2 Karten, das WIP-Limit ist 1/);
  assert.ok(!(await gut(b, { art: 'kanban', eingehalten: 'ja' }))); P.legeKarte(b, k('d'), 's1', 99); assert.equal(l('s1'), 'bad'); assert.ok(await gut(b, { art: 'kanban', eingehalten: 'ja', karte: 'd -> To Do', limit: 'Doing 1', karten: '4', verteilt: 'ja' }));
});

test('Python → Struktogramm → Python bleibt dasselbe Programm', async () => {
  const hin = async (c) => S.alsPython((await S.vonPython(c))[0]).trim();
  for (const [c, soll] of [['if x > 3: y = 1', 'if x > 3:\n    y = 1'], ['a = 1; b = 2', 'a = 1\nb = 2'], ['l = [3,5]'], ['x = max(3,5)'], ['l = sorted(l, reverse=True)'], ["print(x, end='')", 'print(x, end="")'], ["print(a, b, sep='-', end=' ')"], ['print("a, b = 3,5 ist nicht =")'], ['x *= y + 1', 'x = x * (y + 1)'], ['x -= 2', 'x = x - 2'], ['a, b = b, a'], ['a = b = 0'], ['x = a ^ 3'], ['x = float(input("Preis: "))', 'x = float(input("x: "))'], ['l[l[0]] = 2'], ['for i in (1,2,3):\n    print(i)'], ['if a != 3 and not (b <= 2):\n    a = 0']]) assert.equal((await hin(c)).replace(/, /g, ','), (soll ?? c).replace(/, /g, ','), c);
  assert.equal(S.ausdruck('x = 3,5'), 'x == 3.5'); assert.equal(S.ausdruck('x mod 2 = 0 und y ≠ 1'), 'x % 2 == 0 and y != 1');
});
test('SQL: Fremdschlüssel zeigen auf die richtige Tabelle, auch aus Text', () => {
  const sql = M.relationenZuSql(M.relationenAusText('Artikel(Artikel_id*, Preis)\nSchüler(ID*, Name, ↑Artikel_id, ↑Pate_Schüler_ID)\nHat(↑Artikel_id*, ↑Artikel_id_2*, Menge)\nTeil(↑Artikel_id*, Nr*)\nLager(LagerNr*, ↑Artikel_id, ↑Nr)'));
  for (const z of ['FOREIGN KEY (Artikel_id) REFERENCES Artikel (Artikel_id)', 'FOREIGN KEY (Pate_Schüler_ID) REFERENCES Schüler (ID)', 'FOREIGN KEY (Artikel_id_2) REFERENCES Artikel (Artikel_id)', 'FOREIGN KEY (Artikel_id, Nr) REFERENCES Teil (Artikel_id, Nr)']) assert.ok(sql.includes(z), z + '\n' + sql);
  const alt = erm('x', { Kunde: [0, 0, 'ID*, Name'], Ort: [300, 0, 'ID*, Name'] }, [['Kunde', 'n', 'wohnt', '1', 'Ort', 150, 0]]), r = M.ermZuRelationen(alt).blatt; assert.deepEqual(M.relationenAusText(M.relationenText(r), r).kanten.length, r.kanten.length);
});
test('Klassen → Python: Listen der Oberklasse und Beziehungen', () => {
  const c = M.klassenZuPython(graph('klassen', 'x', [['klasse', 'Lager', 0, 0, { attribute: '- name: string\n- teile: list', methoden: '+ leeren(): void' }], ['klasse', 'Halle', 0, 200, { attribute: '- plan: Plan\n- nr: int' }], ['klasse', 'Plan', 300, 200, {}]], [[1, 0, '', { art: 'vererbung' }], [1, 2, '', { art: 'gerichtet' }]]));
  assert.match(c, /super\(\)\.__init__\(name\)/); assert.ok(!/self\.plan = None/.test(c), c); assert.match(c, /def leeren\(self\) -> None/);
});
test('Netzplan nennt jeden kritischen Pfad für sich', () => {
  const b = graph('netzplan', 'x', [['paket', 'A', 0, 0, { dauer: 2 }], ['paket', 'B', 0, 0, { dauer: 2 }], ['paket', 'C', 0, 0, { dauer: 3 }], ['paket', 'D', 0, 0, { dauer: 3 }]], [[0, 2], [1, 3]]);
  assert.match(M.hinweise(b).find((h) => h.art === 'info').text, /2 kritische Pfade: A → C · B → D/);
});
test('Syntaxdiagramm: Wiederholungen stehen in Laufrichtung', async () => {
  const { syntaxSvg } = await import('../apps/diagramme/syntax.js'), folge = (t) => [...syntaxSvg({ text: t }, DRUCK).svg.matchAll(/<text[^>]*x="([\d.-]+)"[^>]*>(?:<tspan[^>]*>)?([^<]+)/g)].map((m) => [+m[1], m[2]]).filter(([, w]) => w !== 'A').sort((p, q) => p[0] - q[0]).map(([, w]) => w).join('');
  assert.equal(folge('A = "1" "2" ;'), '12'); assert.equal(folge('A = "0" { "1" "2" "3" } ;'), '0321'); assert.equal(folge('A = { "1" { "2" "3" } } ;'), '231');
});
