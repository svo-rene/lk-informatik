import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../apps/diagramme/modell.js';
import * as S from '../apps/diagramme/struktogramm.js';
import { ARTEN, neuesBlatt } from '../apps/diagramme/arten.js';
import { BEISPIELE, erm, graph } from '../apps/diagramme/beispiele.js';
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
