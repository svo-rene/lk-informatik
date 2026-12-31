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

test('Verlangte Zahl als Ausgabe: nur als ganze Zahl („500“ ist nicht „50“)', async () => {
  const b = (t) => ({ ...neuesBlatt('struktogramm'), block: [an('preis ← 25.0'), an(t)] });
  assert.ok(await gut(b('Ausgabe: preis * 2'), { art: 'struktogramm', eingabe: '', ausgabe: '50' })); assert.ok(await gut(b('Ausgabe: "Preis: 50,00 Euro"'), { art: 'struktogramm', eingabe: '', ausgabe: '50' }));
  for (const t of ['Ausgabe: 500', 'Ausgabe: 150', 'Ausgabe: 0.50']) assert.ok(!(await gut(b(t), { art: 'struktogramm', eingabe: '', ausgabe: '50' })), t);
  assert.ok(M.zahlDa('Rest: -3', '-3') && M.zahlDa('0,4 kg', '0.4') && M.zahlDa('Text', 'Text') && !M.zahlDa('12', '1'));
});
test('SQL: Namen, die SQLite als Wort kennt, stehen in Anführungszeichen', async () => {
  const sql = M.relationenZuSql(M.relationenAusText('Set(Alter*, To, Limit, Add, All, Name)\nJoin(Nr*, ↑Alter)'));
  for (const w of ['"Set"', '"Alter"', '"To"', '"Limit"', '"Add"', '"All"', '"Join"']) assert.ok(sql.includes(w), w + '\n' + sql);
  assert.ok(!sql.includes('"Name"'));
  const D = await import('../apps/daten/modell.js'), { readFileSync } = await import('node:fs'), db = await D.oeffne({ skript: sql }, readFileSync(new URL('../vendor/sqlite/sqlite.wasm', import.meta.url)));
  assert.equal(D.struktur(db).length, 2);
});
test('Datentyp aus dem Namen: Wortteile und Telefonnummern bleiben Text', () => {
  const sql = M.relationenZuSql(M.relationenAusText('T(KundenNr*, Alter, Mindestalter, Anzahl, Baujahr, Artikel_id, Anrede, Halter, Verwaltername, Telefonnummer, PLZ, Hausnummer, Mengenrabattart)'));
  const typ = (n) => sql.match(new RegExp(`\\b"?${n}"? (\\w+)`))?.[1];
  for (const n of ['KundenNr', 'Alter', 'Mindestalter', 'Anzahl', 'Baujahr', 'Artikel_id']) assert.equal(typ(n), 'INTEGER', n + '\n' + sql);
  for (const n of ['Anrede', 'Halter', 'Verwaltername', 'Telefonnummer', 'PLZ', 'Hausnummer', 'Mengenrabattart']) assert.equal(typ(n), 'TEXT', n + '\n' + sql);
});
test('Relationen als Text: unverständliche Zeilen werden genannt', () => {
  assert.deepEqual(M.unklareZeilen('Kunde(Nr*, Name)\n\nOrt(OrtNr*, Name\nHaus(Nr*);\nWeg'), [3, 5]);
});
test('Klassen → Python: läuft auch, wenn eine Klasse erst weiter unten steht', async () => {
  const { stumm } = await import('../apps/python/lauf.js');
  const code = M.klassenZuPython(graph('klassen', 'x', [['klasse', 'Kurs', 0, 0, { attribute: '- leiter: Lehrer\n- static erster: Lehrer', methoden: '+ nimm(s: Schueler): Kurs\n+ alle(): list[Schueler]' }], ['klasse', 'Lehrer', 0, 200, { attribute: '- kurs: Kurs' }], ['klasse', 'Schueler', 300, 0, {}]], []));
  const r = await stumm(`${code}\nk = Kurs(Lehrer(None))\nprint("ok")`);
  assert.ok(!r.fehler, code + '\n' + r.aus); assert.match(r.aus, /ok/); assert.match(code, /def __init__\(self, kurs: Kurs\)/); assert.match(code, /def alle\(self\) -> "list\[Schueler\]":/);
});
test('Klassen → Python: Komma in eckigen Klammern trennt keinen Parameter', async () => {
  const { stumm } = await import('../apps/python/lauf.js');
  const code = M.klassenZuPython(graph('klassen', 'x', [['klasse', 'Lager', 0, 0, { methoden: '+ setze(bestand: dict[str, list[int]], n: int): dict[str, int]' }]], []));
  assert.match(code, /def setze\(self, bestand: dict\[str, list\[int\]\], n: int\) -> dict\[str, int\]:/, code); assert.ok(!(await stumm(code)).fehler, code);
});
test('Aus Python: Werte im Klassenrumpf werden statische Attribute', async () => {
  const k = M.klassenAusListe(await M.klassenAusPython('class Konto:\n    anzahl = 0\n    name: str\n\n    def __init__(self, name):\n        self.name = name\n        Konto.anzahl += 1\n')).knoten[0];
  assert.match(k.attribute, /\+ static anzahl: int/); assert.doesNotMatch(k.attribute, /static name/);
});
test('Aus Python: eine letzte Zeile nur aus Leerzeichen stört nicht', async () => {
  const code = 'class A:\n    def __init__(self):\n        self.x = 1\n\nfor i in range(3):\n    print(i)\n    ';
  for (const c of [code, code.replaceAll('\n', '\r\n'), code.replace(/    $/, '\t')]) {
    assert.deepEqual((await S.vonPython(c)).map((x) => x.titel), ['Hauptprogramm', 'A.__init__(self)']);
    assert.deepEqual((await M.klassenAusPython(c)).map((k) => k.name), ['A']);
  }
});
test('Netzplan: Dauer mit Einheit zählt, Unsinn und Kreise werden gemeldet', () => {
  const b = graph('netzplan', 'N', [['paket', 'A', 0, 0, { dauer: '3 Tage' }], ['paket', 'B', 200, 0, { dauer: 'zwei' }]], [[0, 1]]);
  assert.equal(M.rechneNetz(b).dauer, 3); assert.ok(M.hinweise(b).some((h) => /„B“ ist keine Zahl/.test(h.text)));
  b.kanten.push({ ...b.kanten[0], id: 'zurueck', von: b.kanten[0].nach, nach: b.kanten[0].von }); assert.ok(M.hinweise(b).some((h) => /Kreis/.test(h.text)));
});
test('Pfeil umdrehen: kein Kreis, im Baum kein zweiter Elternknoten', () => {
  const n = graph('netzplan', 'N', ['A', 'B', 'C'].map((t) => ['paket', t, 0, 0, { dauer: 1 }]), [[0, 1], [1, 2], [0, 2]]);
  assert.throws(() => M.dreheUm(n, n.kanten[2]), /Kreis/); assert.equal(n.kanten[2].von, n.knoten[0].id); M.dreheUm(n, n.kanten[0]); assert.equal(n.kanten[0].nach, n.knoten[0].id);
  const t = graph('baum', 'T', ['1', '2', '3'].map((x) => ['kreis', x]), [[0, 1], [1, 2]]); assert.throws(() => M.dreheUm(t, t.kanten[1]), /zwei Elternknoten/);
});
test('Suchbaum-Prüfung: mehr als eine Wurzel fällt auf', async () => {
  const t = graph('baum', 'T', ['2', '1', '3', '9'].map((x) => ['kreis', x]), [[0, 1], [0, 2]]); t.knoten[1].x = -50; t.knoten[2].x = 50;
  const r = await M.pruefe(stand(t), { art: 'baum', suchbaum: 'ja' }); assert.ok(r.some((x) => !x.ok && /2 Wurzeln/.test(x.text)), JSON.stringify(r));
});
test('Zählschleife: „in Schritten von 2“ wird verstanden', () => {
  for (const t of ['zähle i von 1 bis 10 in Schritten von 2', 'für i von 1 bis 10 in 2er-Schritten', 'für i von 1 bis 10 mit Schrittweite 2', 'für i = 1 bis 10 (Schritt 2)']) assert.match(S.alsPython({ titel: '', block: [{ a: 'zaehl', t, block: [] }] }), /for i in range\(1, (10 \+ 1|11), 2\):/, t);
});
test('Struktogramm mit Titel „Klasse.methode(self)“ wird wieder zur Funktion', () => {
  assert.match(S.alsPython({ titel: 'Konto.__init__(self, name)', block: [an('self.name ← name')] }), /def __init__\(self, name\):\n    self\.name = name/);
});
test('Sequenzdiagramm: Einfügen im gewählten Zweig, Balken bis zur letzten Antwort', async () => {
  const { einfuegeStelle } = await import('../apps/diagramme/sequenz.js'), r = [{ von: 'a' }, { block: 'alt' }, { von: 'a' }, { block: 'loop' }, { block: 'ende' }, { block: 'sonst' }, { von: 'b' }, { block: 'ende' }, { von: 'a' }];
  assert.deepEqual([undefined, 0, 1, 2, 3, 5, 7].map((k) => einfuegeStelle(r, k)), [9, 1, 5, 3, 4, 7, 8]);
  const { sequenzSvg } = await import('../apps/diagramme/sequenz.js'), b = BEISPIELE.find((x) => x.titel === 'Geld abheben').blatt(), z = sequenzSvg(b, DRUCK), balken = [...z.svg.matchAll(/<rect x="[\d.-]+" y="([\d.]+)" width="12" height="([\d.]+)"/g)].map((m) => [+m[1], +m[1] + +m[2]]);
  assert.deepEqual(balken, [[z.Y[1], z.Y[7]], [z.Y[2], z.Y[3]]]); // PIN-Prüfung bis zur Antwort im sonst-Zweig, Bank bis zum Ergebnis
});
test('Sequenzdiagramm: Die Antwort geht an den offenen Aufruf, auch im sonst-Zweig', async () => {
  const { aufrufZurAntwort } = await import('../apps/diagramme/sequenz.js'), r = (von, nach, art = 'sync') => ({ von, nach, art, text: '' });
  const rahmen = [r('a', 'b'), { block: 'alt' }, r('b', 'a', 'antwort'), { block: 'sonst' }, { block: 'ende' }];
  assert.equal(aufrufZurAntwort(rahmen, 4), rahmen[0]); assert.equal(aufrufZurAntwort(rahmen, 2), rahmen[0]);
  const kette = [r('a', 'b'), r('b', 'c'), r('c', 'b', 'antwort')];
  assert.equal(aufrufZurAntwort(kette, 2), kette[1]); assert.equal(aufrufZurAntwort(kette, 3), kette[0]);
  const lose = [r('a', 'b', 'async'), r('b', 'a', 'antwort')]; assert.equal(aufrufZurAntwort(lose, 2), lose[0]); assert.equal(aufrufZurAntwort([], 0), undefined);
});
test('Aus Python: range(1, n + 1) heißt „von 1 bis n“', async () => {
  for (const [c, soll] of [['for i in range(1, n + 1):\n    pass', 'zähle i von 1 bis n'], ['for i in range(len(l)+1):\n    pass', 'zähle i von 0 bis len(l)'], ['for i in range(1, f(n + 1)):\n    pass', 'zähle i von 1 bis (f(n + 1)) - 1']]) assert.equal((await S.vonPython(c))[0].block[0].t, soll, c);
});

// ---------------------------------------------------------------- Meldungen
const kl = (feld, z) => M.unklareMitglieder({ text: 'Hund', attribute: '', methoden: '', [feld]: z });

test('Klassendiagramm: unlesbare Zeilen werden genannt, gültiges UML nicht', async () => {
  assert.match(kl('attribute', 'String name')[0], /Der Typ steht hinten: name: String/);
  assert.match(kl('attribute', '- int alter')[0], /alter: int/);
  assert.match(kl('attribute', 'name String')[0], /Doppelpunkt: name: String/);
  assert.match(kl('attribute', 'bellen()')[0], /ist eine Methode/);
  assert.match(kl('methoden', 'void bellen()')[0], /bellen\(\): void/);
  assert.match(kl('methoden', 'bellen')[0], /Klammern: bellen\(\)/);
  for (const z of ['- name: String', '+ alter : int', '# preis: float = 1.5', 'name', '+ static anzahl: int = 0', 'bücher: Buch[0..*]', '- buecher [0..*]: Buch', '/ alter: int', '{readOnly} id: int', 'id: int {readOnly}', '-__wurzel: Knoten', '- karte: dict[str, int]', 'x: int | None', 'anzahl = 0', '...', '--', '«static» x', 'final PI: float = 3.14']) assert.deepEqual(kl('attribute', z), [], z);
  for (const z of ['+ getName(): String', 'ausleihen(s: Schueler): bool', '+ __init__(self, name)', '+ static neu(): Konto', '+ abstract flaeche(): float', '{abstract} flaeche()', '+ flaeche(): float {abstract}', 'bellen()', '+ add(a: int, b: int = 0): int', '+ rechne(f: Callable[[int], int])', '«constructor» Konto()']) assert.deepEqual(kl('methoden', z), [], z);
  for (const x of BEISPIELE.filter((x) => x.art === 'klassen')) for (const n of x.blatt().knoten.filter((n) => n.form === 'klasse')) assert.deepEqual(M.unklareMitglieder(n), [], x.titel);
  // Was die Prüfung gelten lässt, fehlt auch im Python-Gerüst nicht
  const py = M.klassenZuPython({ art: 'klassen', kanten: [], knoten: [{ id: '1', form: 'klasse', text: 'K', stereotyp: '', attribute: '- buecher [0..*]: Buch\n{readOnly} id: int\n/ alter: int\n- name: str;', methoden: '{abstract} flaeche(): float\n+ getName(): String;' }] });
  for (const w of ['__buecher', 'self.id', 'self.alter', '__name', '@abstractmethod', 'def flaeche', 'def getName']) assert.ok(py.includes(w), w);
});

test('Struktogramm: nicht Übersetzbares wird gemeldet und als Kommentar ausgegeben', () => {
  const wenn = (t) => ({ a: 'wenn', t, ja: [], nein: [] }), eins = (e) => S.probleme([e]).map((p) => p.sag).join('\n');
  assert.match(eins(an('Ausgabe: Hallo Welt')), /Anführungszeichen/);
  assert.match(eins(an('x um 1 erhöhen')), /erhöhe x um 1/);
  assert.match(eins(an('Gib die Zahl ein')), /Eingabe: zahl/);
  assert.match(eins(an('Ausgabe: (x')), /Klammer \) fehlt/);
  assert.match(eins(wenn('Zahl ist größer als 5')), /Zeichen >\./);
  assert.match(eins({ a: 'solange', t: 'solange x kleiner gleich 3', block: [] }), /<=/);
  assert.equal(S.probleme([an('a b\nc d\ne f')]).length, 1, 'eine Meldung je Block');
  assert.equal(S.alsPython({ block: [an('Ausgabe: Hallo Welt')] }), '# Ausgabe: Hallo Welt\npass\n');
  const richtig = [...['Eingabe: zahl', 'Ausgabe: „gerade“', 'Ausgabe: "Hallo Welt"', 'getauscht ← falsch', 'n ← n div 2', 'erhöhe x um 1', 'Ausgabe: s / anzahl', 'Rückgabe z', 'gib x zurück', 'liste[i] ← liste[i+1]', 'Ausgabe: "Summe:", summe', 'Ausgabe: Leerzeile', 'Lies x ein', 'Eingabe: a, b', '# noch offen', 'preis = preis * 1,19', '', '-', '...', 'x ← ...', 'eingabe ← werte[0]', 'text ← """zwei\nZeilen"""'].map(an),
    ...['zahl mod 2 = 0?', 'x > 5 und y < 3', 'zahl ist gerade', 'a ≠ b oder nicht c', 'antwort = „ja“', 'zahl durch 3 teilbar', 'x in liste'].map(wenn),
    ...['wiederhole, solange getauscht = wahr', 'solange i < Länge(liste) und liste[i] ≠ x', 'endlos'].map((t) => ({ a: 'solange', t, block: [] })),
    ...['zähle i von 1 bis 10', 'für jedes e in liste', 'für jedes (i, j) in stellen', 'wiederhole 3 mal', 'für i von 10 abwärts bis 1'].map((t) => ({ a: 'zaehl', t, block: [] })),
    { a: 'bis', t: 'bis x = 0', block: [] }, { a: 'fall', t: 'note', faelle: [{ t: '1', block: [] }, { t: '2, 3', block: [] }, { t: '4 bis 6', block: [] }, { t: 'sonst', block: [] }] }];
  for (const e of richtig) assert.equal(eins(e), '', JSON.stringify(e.t));
  for (const x of BEISPIELE.filter((x) => x.art === 'struktogramm')) assert.deepEqual(S.probleme(x.blatt().block), [], x.titel);
});

test('Struktogramm prüfen: Meldung nennt den Block statt einer Zeilennummer', async () => {
  const b = (...block) => stand({ ...neuesBlatt('struktogramm'), titel: 'T', block }), spec = { art: 'struktogramm', eingabe: '3', ausgabe: '6' };
  const kaputt = await M.pruefe(b(an('Zahl eingeben'), an('Ausgabe: x * 2')), spec);
  assert.equal(kaputt.filter((x) => !x.ok).length, 1); assert.match(kaputt[0].text, /„Zahl eingeben“ kann ich nicht übersetzen. Schreib: Eingabe: zahl/);
  const laufzeit = (await M.pruefe(b(an('Eingabe: x'), an('Ausgabe: y * 2')), spec)).find((x) => !x.ok);
  assert.match(laufzeit.text, /^Im Block „Ausgabe: y \* 2“/); assert.doesNotMatch(laufzeit.text, /Zeile \d/);
  assert.ok((await M.pruefe(b(an('Eingabe: x'), an('Ausgabe: x * 2')), spec)).every((x) => x.ok));
});

test('EBNF: die Meldung nennt das störende Zeichen, gültige Regeln bleiben still', async () => {
  const { liesEbnf, ebnfHinweise } = await import('../apps/diagramme/syntax.js');
  const sagt = (t) => { try { liesEbnf(t); return ''; } catch (e) { return e.message; } };
  for (const [t, soll] of [['A = "a" | "b") ;', /„\)“ ist zu viel/], ['A = "a" ;;', /„;“ ist zu viel/], ['Zahl -> Ziffer ;', /Statt -> schreib =/], ['(* Kommentar', /nicht mit \*\) beendet/], ['Z = "0" | ... | "9" ;', /zähle alle Zeichen auf/], ['Z = „0“ | „1“ ;', /gerade Anführungszeichen "0"/], ['A = "x" ;\nB = "1 ;\nC = "2" ;', /Zeile 2: Das Anführungszeichen wird nicht geschlossen/], ['A = "a" + ;', /gehört nicht zur EBNF/], ['Kleine Zahl = "1" ;', /Leerzeichen/], ['A = ("a" ;', /fehlt „\)“/]]) assert.match(sagt(t), soll, t);
  for (const t of [...BEISPIELE.filter((x) => x.art === 'syntax').map((x) => x.blatt().text), 'ausweis = buchstabe, [ "-" ], ziffer, { ziffer } ;', '<zahl> ::= <ziffer> | <zahl><ziffer>', 'A = "->" | "..." | "(*" | \'„\' | "oder" ;', 'A = "a" (* Kommentar *) | "b" ; (* noch\neiner *)', 'A = B\nB = "x"', 'A → "x"', 'E-Mail = Name "@" Name "." Name ;', 'A = ;', '']) { assert.equal(sagt(t), '', t); assert.deepEqual(ebnfHinweise(t), [], t); }
  assert.match(ebnfHinweise('A = "a" oder "b" ;')[0].text, /Zeichen \|/);
  assert.match(ebnfHinweise('Z = 0 | 1 ;')[0].text, /Anführungszeichen: "0"/);
});
test('Struktogramm: Rat führt zum Ziel, die genannte Schreibweise wird dann verstanden', () => {
  const sag = (t) => S.probleme([{ a: 'anw', t }])[0]?.sag ?? '';
  for (const [t, rat] of [['x ← a ÷ b', /schreibst du \//], ['x ← 7 : 2', /schreibst du \//], ['x ← x+1; y ← 2', /eigenen Baustein/], ['tausche a und b', /a, b ← b, a/], ['füge x an liste an', /liste\.append\(x\)/], ['füge zahl zu der Liste werte hinzu', /werte\.append\(zahl\)/], ['n ← Länge von liste', /len\(liste\)/], ['verlasse die Schleife', /abbrechen/]]) assert.match(sag(t), rat, t);
  for (const t of ['x ← a / b', 'x ← a div b', 'a, b ← b, a', 'liste.append(x)', 'n ← len(liste)', 'abbrechen', 'Ausgabe: "7:2; ja"', 'x ← a[1:3]']) assert.equal(sag(t), '', t);
  assert.match(sag('with open("a.txt") as datei'), /keinen Baustein/); assert.match(sag('bei ValueError: Ausgabe: "nein"'), /keinen Baustein/);
});
test('EBNF: ein „-“ ohne Anführungszeichen zeichnet weiter wie bisher und bekommt einen Hinweis', async () => {
  const E = await import('../apps/diagramme/syntax.js');
  assert.equal(E.liesEbnf('A = "a" - "b" ;').length, 1); assert.match(E.ebnfHinweise('A = - ;')[0].text, /Als Zeichen schreib "-"/);
  assert.deepEqual(E.ebnfHinweise('Ganze-Zahl = "-" Ziffer ;\nZiffer = "0" ;'), []);
});
test('Klassen: genannt wird nur die Zeile, die das Fehlende erklärt', async () => {
  const stand = (attribute, methoden) => ({ offen: 0, blaetter: [{ art: 'klassen', name: 'x', knoten: [{ id: 'k', form: 'klasse', text: 'Hund', attribute, methoden }], kanten: [] }] });
  const pr = async (a, m) => (await M.pruefe(stand(a, m), { art: 'klassen', klasse: 'Hund(name, alter; bellen)' })).filter((x) => !x.ok).map((x) => x.text).join(' | ');
  assert.equal(await pr('name: str\nalter: int\nString x', 'x()'), 'Hund: Es fehlt noch 1 Methode.');
  assert.match(await pr('String name\nalter: int', ''), /Der Typ steht hinten: name: String/);
  assert.match(await pr('name: str', 'alter: int'), /„alter: int“ ist ein Attribut und gehört in das obere Feld/);
  assert.match(await pr('name: str\nalter: int\nbellen()', ''), /„bellen\(\)“ ist eine Methode und gehört in das untere Feld/);
  for (const z of ['<<static>> anzahl: int', '- hunde: Hund[0..*]']) assert.deepEqual(M.unklareMitglieder({ text: 'K', attribute: z, methoden: '+ <<create>> K(a: int)' }), [], z);
});
