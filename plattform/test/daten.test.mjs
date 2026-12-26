import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../apps/daten/modell.js';
const wasm = readFileSync(new URL('../vendor/sqlite/sqlite.wasm', import.meta.url));
const auf = (s) => M.oeffne(s, wasm);

test('Skript zerlegen: Kommentare, Texte mit Semikolon, Trigger', () => {
  const b = M.befehle("-- a; b\nINSERT INTO t VALUES ('x;y');\n/* ; */ SELECT 1;\nCREATE TRIGGER g AFTER INSERT ON t BEGIN UPDATE t SET a = 1; END;\n-- Ende");
  assert.deepEqual(b.map((x) => x.rein.split(' ')[0]), ['INSERT', 'SELECT', 'CREATE']);
});
test('Struktur, Fremdschlüssel werden geprüft, Fehler auf Deutsch', async () => {
  const db = await auf({ skript: 'CREATE TABLE A (id INTEGER PRIMARY KEY, n TEXT NOT NULL UNIQUE); CREATE TABLE B (x INTEGER, a INTEGER REFERENCES A, PRIMARY KEY (x, a));' });
  const [a, b] = M.struktur(db);
  assert.equal(a.spalten[1].u, true); assert.equal(b.spalten.filter((s) => s.pk).length, 2); assert.equal(M.zielspalte(b.fk[0], [a, b]), 'id');
  const f = M.fuehreAus(db, 'INSERT INTO A VALUES (1, \'q\'); INSERT INTO B VALUES (1, 99); SELECT 1');
  assert.equal(f.length, 2); assert.match(M.erklaere(f[1].fehler, db), /Fremdschlüssel/);
  assert.match(M.erklaere(M.fuehreAus(db, 'SELECT m FROM A')[0].fehler, db), /keine Spalte m/);
  assert.equal(M.erklaere(M.fuehreAus(db, 'SELECT * FROM AA')[0].fehler, db), 'Es gibt keine Tabelle AA. Meinst du A?');
});
test('CSV: Trennzeichen, Typen, in vorhandene Tabelle', async () => {
  const db = await auf({});
  assert.equal(M.csvImport(db, 'Verkauf', 'Produkt;Verkäufe\r\n"Cola; kalt";120\r\nWasser;95\r\n'), 2);
  assert.equal(db.exec('SELECT SUM("Verkäufe"), MAX(Produkt) FROM Verkauf')[0].values[0][0], 215);
  assert.equal(M.csvImport(db, 'verkauf', 'Verkäufe,Produkt\n7,Tee\n'), 1);
  assert.throws(() => M.csvImport(db, 'Verkauf', 'a;b\n1;2\n'), /keine Spalte a/);
  assert.equal(M.csvTyp(['01', '02']), 'TEXT'); assert.equal(M.csvTyp(['1', '2.5', '']), 'REAL');
});
test('Sichern und wieder öffnen: Datei und Skript', async () => {
  const s = 'CREATE TABLE "Order" (id INTEGER PRIMARY KEY, t TEXT); INSERT INTO "Order" VALUES (1, \'It\'\'s\'), (2, NULL);', db = await auf({ skript: s });
  const db2 = await auf({ db: M.zuBase64(db.export()) }), db3 = await auf({ skript: M.alsSql(db2) });
  assert.deepEqual(db3.exec('SELECT * FROM "Order"')[0].values, [[1, "It's"], [2, null]]);
});
test('CREATE aus dem Dialog', async () => {
  const db = await auf({ skript: 'CREATE TABLE G (gid INTEGER PRIMARY KEY)' }), sql = M.createSql('Mitglied', [{ name: 'id', typ: 'INTEGER', pk: true, ai: true }, { name: 'Vor name', typ: 'TEXT', nn: true }, { name: 'g', typ: 'INTEGER', fk: 'G' }], M.struktur(db));
  db.exec(sql); assert.equal(M.struktur(db)[1].spalten.length, 3); assert.match(sql, /REFERENCES G \(gid\)/);
});
test('Prüfen: Ergebnis, Reihenfolge, Struktur', async () => {
  const skript = 'CREATE TABLE P (n TEXT, w INTEGER); INSERT INTO P VALUES (\'a\', 3), (\'b\', 1), (\'c\', 2)', p = (sql, spec) => M.pruefe({ skript, sql }, spec, wasm).then((l) => l.map((x) => x.ok));
  const e = { ergebnis: 'SELECT n FROM P ORDER BY w' };
  assert.deepEqual(await p('SELECT n FROM P', e), [true]); assert.deepEqual(await p('SELECT n FROM P', { ...e, reihenfolge: 'ja' }), [false]); assert.deepEqual(await p('SELECT n FROM P ORDER BY w', { ...e, reihenfolge: 'ja' }), [true]);
  assert.deepEqual(await p('SELECT n, w FROM P', e), [false]); assert.deepEqual(await p('', e), [false]); assert.deepEqual(await p('SELECT n FROM P WHERE w > 1', e), [false]);
  assert.deepEqual(await p('', { tabelle: 'P(n, w)\nQ', stimmt: 'SELECT COUNT(*) FROM P = 3' }), [true, false, true]);
});

test('CSV: Kopfzeile erkennen, Name neben vorhandener Tabelle', () => {
  const k = (t) => M.hatKopf(M.liesCsv(t));
  assert.equal(k('Krause,Stefanie,74343\nBrandt,Mandy,68199\n'), false); assert.equal(k('Name;Alter\nEva;12\n'), true); assert.equal(k('Land;2020;2021\nA;1;2\n'), true); assert.equal(k('1,5;2\n3;4\n'), false);
  const st = [{ name: 'Schueler', spalten: [{ name: 's_id' }, { name: 'Name' }] }];
  assert.equal(M.freierName(st, 'schueler', ['name']), 'schueler'); assert.equal(M.freierName(st, 'schueler', ['Name', 'Alter']), 'schueler_2'); assert.equal(M.freierName(st, 'neu', ['x']), 'neu'); assert.equal(M.freierName(st, 'schueler', false), 'schueler_2');
});

test('CSV: Kommazahlen, Telefonnummern, lange Kennungen, Umbruch im Feld', async () => {
  const db = await auf({}); M.csvImport(db, 't', 'Preis;Tel;Kennung;Text\n3,50;+49123;12345678901234567890;"zwei\nZeilen"\n2;0351;2;x\n');
  assert.deepEqual(db.exec('SELECT * FROM t')[0].values, [[3.5, '+49123', '12345678901234567890', 'zwei\nZeilen'], [2, '0351', '2', 'x']]);
  assert.equal(M.csvTyp(['1,2'], ','), 'TEXT'); assert.equal(M.csvTrenner('a,b\n"x\ny",2\n'), ',');
});
