import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as M from '../apps/daten/modell.js';
import * as D from '../apps/daten/dateien.js';
import { BEISPIELE } from '../apps/daten/beispiele.js';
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
test('Prüfen mit der falschen Datenbank sagt auf Deutsch, was fehlt', async () => {
  const r = await M.pruefe({ skript: 'CREATE TABLE A (x);', sql: 'SELECT x FROM A;' }, { ergebnis: 'SELECT Titel FROM Buecher' }, wasm);
  assert.equal(r.length, 1); assert.equal(r[0].ok, false); assert.match(r[0].text, /nicht prüfen\. Es gibt keine Tabelle Buecher/);
});

test('Fehlerstelle: nur die eine Zeile und das Wort, mit Tipp', async () => {
  const db = await auf({ skript: 'CREATE TABLE S (name TEXT, note INTEGER); CREATE TABLE K (fach TEXT);' });
  const stelle = (sql) => { const f = M.fuehreAus(db, sql).at(-1); return [sql.slice(0, f.fehlerAb).split('\n').length, sql.slice(f.fehlerAb, f.fehlerBis), M.erklaere(f.fehler, db, f.ort), f.rest]; };
  assert.deepEqual(stelle('SELECT name\nFROM S\nORDER B name;\nSELECT 1;'), [3, 'B', 'Syntaxfehler bei „B“. Nach ORDER muss BY stehen.', true]);
  assert.match(stelle('SELECT name\nFORM S')[2], /Meinst du FROM statt FORM/);
  assert.match(stelle('SELECT name,\nFROM S')[2], /Komma/);
  const [zeile, wort, text] = stelle('SELECT name\nFROM S\nWHERE nte = 1'); assert.deepEqual([zeile, wort], [3, 'nte']); assert.match(text, /keine Spalte nte/);
  assert.match(stelle('SELECT note FROM K')[2], /gehört sie zur Tabelle S|Sie gehört zur Tabelle S|Die Spalte note gehört zur Tabelle S/);
});

test('Beziehungen setzen und entfernen ohne Datenverlust', async () => {
  const db = await auf({ skript: `CREATE TABLE "Raum Liste" ("Nr" TEXT PRIMARY KEY);
    CREATE TABLE Plan (id INTEGER PRIMARY KEY AUTOINCREMENT, raum TEXT DEFAULT 'A1' CHECK (length(raum) = 2), lehrer TEXT UNIQUE);
    CREATE INDEX i_plan ON Plan (raum); CREATE VIEW v AS SELECT raum FROM Plan; CREATE TRIGGER t_plan AFTER DELETE ON Plan BEGIN SELECT 1; END;
    INSERT INTO "Raum Liste" VALUES ('A1'); INSERT INTO Plan (raum, lehrer) VALUES ('A1', 'x'), ('B9', 'y');` });
  const ziel = { tabelle: 'Raum Liste', spalte: 'Nr' }, sql = () => db.exec("SELECT sql FROM sqlite_master WHERE name = 'Plan'")[0].values[0][0];
  const vorher = sql();
  assert.throws(() => M.setzeBeziehung(db, 'Plan', 'raum', ziel), /Referentielle Integrität.*'B9'/s); assert.equal(sql(), vorher);
  db.run("UPDATE Plan SET raum = 'A1'"); M.setzeBeziehung(db, 'Plan', 'raum', ziel, 'CASCADE');
  assert.match(sql(), /ON DELETE CASCADE/); assert.match(sql(), /CHECK/); assert.match(sql(), /DEFAULT 'A1'/); assert.match(sql(), /UNIQUE/);
  assert.equal(db.exec("SELECT COUNT(*) FROM sqlite_master WHERE name IN ('i_plan', 'v', 't_plan')")[0].values[0][0], 3);
  assert.equal(db.exec('SELECT COUNT(*) FROM Plan')[0].values[0][0], 2);
  assert.equal(db.exec('PRAGMA foreign_keys')[0].values[0][0], 1);
  assert.match(M.folgen(db, 'Raum Liste', 1), /Plan/);
  M.setzeBeziehung(db, 'Plan', 'raum', null); assert.doesNotMatch(sql(), /REFERENCES/); assert.equal(db.exec('SELECT COUNT(*) FROM v')[0].values[0][0], 2);
});

test('Referentielle Integrität: verständliche Meldung, ON DELETE und NOT NULL beim Erstellen', async () => {
  const db = await auf({ skript: 'CREATE TABLE A (id INTEGER PRIMARY KEY); CREATE TABLE B (a INTEGER REFERENCES A); INSERT INTO A VALUES (1); INSERT INTO B VALUES (1);' });
  assert.match(M.fkGrund(db, 'A', { rowid: 1 }), /referentielle Integrität.*In B verweisen noch 1 Datensatz|referentielle Integrität.*In B verweist noch 1 Datensatz/);
  assert.match(M.fkGrund(db, 'B', { werte: { a: 9 } }), /In A gibt es keinen Datensatz mit id = 9/);
  const sql = M.createSql('N', [{ name: 'x', typ: 'INTEGER', pk: true, fk: 'A', nach: 'id', loeschen: 'CASCADE' }, { name: 'y', typ: 'INTEGER', pk: true }], M.struktur(db));
  assert.match(sql, /x INTEGER NOT NULL/); assert.match(sql, /y INTEGER NOT NULL/); assert.match(sql, /REFERENCES A \(id\) ON DELETE CASCADE/);
});

test('Filter mit Dezimalkomma, Prüfen nach Sortierspalte und mit Klartext', async () => {
  const skript = "CREATE TABLE P (n TEXT, w REAL); INSERT INTO P VALUES ('a', 1.5), ('b', 2.5), ('c', 2.5);", db = await auf({ skript });
  const { bed, p } = M.filterSql(M.struktur(db)[0].spalten, { w: '>2,0' });
  const s = db.prepare('SELECT COUNT(*) FROM P' + bed, p); s.step(); assert.equal(s.get()[0], 2); s.free();
  const e = { ergebnis: 'SELECT n, w FROM P ORDER BY w', reihenfolge: '2' }, pr = (sql) => M.pruefe({ skript, sql }, e, wasm).then((l) => l[0]);
  assert.equal((await pr('SELECT n, w FROM P ORDER BY w, n DESC')).ok, true); assert.equal((await pr('SELECT w, n FROM P ORDER BY w')).ok, true); assert.equal((await pr('SELECT n, w FROM P ORDER BY w DESC')).ok, false);
  assert.deepEqual(await M.pruefe({ skript, sql: '' }, { stimmt: 'SELECT COUNT(*) FROM P = 4 | Es sind vier Datensätze.' }, wasm), [{ ok: false, text: 'Noch nicht erfüllt: Es sind vier Datensätze. Gefunden: 3.' }]);
});

test('SQL-Skript nimmt die Abfragen mit und öffnet sich wieder', async () => {
  const { lies } = await import('../apps/daten/dateien.js');
  const db = await auf({ skript: 'CREATE TABLE P (n TEXT); INSERT INTO P VALUES (\'a\');' }), datei = (text) => ({ name: 'x.sql', text: async () => text });
  const text = M.alsSql(db, 'SELECT n FROM P;\nSELEC kaputt;\nDELETE FROM P;');
  const r = await lies(datei(text), {}); assert.match(r.stand.sql, /SELECT n FROM P;/); assert.doesNotMatch(r.stand.sql, /DELETE/);
  const neu = await auf(r.stand); assert.equal(neu.exec('SELECT n FROM P')[0].values[0][0], 'a');
  const nur = await lies(datei('SELECT 1;'), { name: 'Meine', db: 'xyz' }); assert.deepEqual([nur.stand.db, nur.stand.sql, nur.name], ['xyz', 'SELECT 1;', 'Meine']);
  await assert.rejects(lies(datei('CREATE TABLE a (x);\n\nCREATE TABLE a (y);'), {}), /Zeile 3/);
});

test('Doppelter Strichpunkt und offener Kommentar sind kein Befehl', async () => {
  const db = await auf({ skript: 'CREATE TABLE P (n INTEGER);' });
  const r = M.fuehreAus(db, 'INSERT INTO P VALUES (1);;\n;\nSELECT n FROM P; /* offen');
  assert.deepEqual(r.map((x) => [x.sql.slice(0, 6), x.fehler]), [['INSERT', undefined], ['SELECT', undefined]]);
  assert.deepEqual(M.befehle(';;'), []);
  assert.equal(M.befehle('/* a */ CREATE TRIGGER g AFTER INSERT ON P BEGIN UPDATE P SET n = 1; END;\nSELECT 1;').length, 2);
});

test('Fehlerstelle: die richtige Zeile, auch wenn der Name mehrfach vorkommt', async () => {
  const db = await auf({ skript: 'CREATE TABLE S (s_id INTEGER, name TEXT); CREATE TABLE N (s_id INTEGER, fach TEXT); CREATE TABLE K (titel TEXT);' });
  const stelle = (sql) => { const f = M.fuehreAus(db, sql).at(-1); return [sql.slice(0, f.fehlerAb).split('\n').length, M.erklaere(f.fehler, db, f.ort)]; };
  assert.equal(stelle('CREATE TABLE x (\n  name TEXT,\n  name TEXT\n)')[0], 3);
  assert.equal(stelle("SELECT fach FROM N\nWHERE fach = 'titel'\n  AND titel = 'x'")[0], 3);
  assert.equal(stelle('SELECT N.s_id\nFROM N JOIN S ON N.s_id = S.s_id\nWHERE s_id = 1')[0], 3);
  assert.match(stelle('SELECT K.titel FROM N')[1], /^K hat die Spalte titel, ist hier aber nicht erreichbar/);
  assert.match(stelle('SELECT x.titel FROM N')[1], /Die Spalte titel gehört zur Tabelle K\. Prüfe auch, wofür x steht/);
  assert.match(stelle('SELECT s_id anz FROM N ORDER BY anz DESK')[1], /Meinst du DESC statt DESK/);
  assert.doesNotMatch(stelle('SELECT s_id anz FROM N ORDER BY anz ASD')[1], /AND statt anz/);
});

test('Neubau der Tabelle: rowid bleibt auch bei INTEGER PRIMARY KEY DESC', async () => {
  const db = await auf({ skript: 'CREATE TABLE P (id INTEGER PRIMARY KEY); INSERT INTO P VALUES (1); CREATE TABLE C (id INTEGER PRIMARY KEY DESC, p INTEGER); INSERT INTO C VALUES (10, 1), (7, 1); DELETE FROM C WHERE id = 10;' });
  M.setzeBeziehung(db, 'C', 'p', { tabelle: 'P', spalte: 'id' });
  assert.deepEqual(db.exec('SELECT _rowid_, id FROM C')[0].values, [[2, 7]]);
});

test('SQL-Skript: die Überschrift wächst beim Speichern und Öffnen nicht an', async () => {
  const { lies } = await import('../apps/daten/dateien.js');
  let stand = { skript: 'CREATE TABLE P (n TEXT);', sql: '-- Aufgabe 1\nSELECT n FROM P;' };
  for (let i = 0; i < 2; i++) { const text = M.alsSql(await auf(stand), stand.sql); stand = (await lies({ name: 'x.sql', text: async () => text }, {})).stand; }
  assert.equal(stand.sql, '-- Aufgabe 1\nSELECT n FROM P;');
});

test('Beziehungsbild: neue Tabelle liegt nicht unter einer alten, ON DELETE ist ganz zu sehen', async () => {
  const Z = await import('../apps/daten/zeichnen.js');
  const st = M.struktur(await auf({ skript: 'CREATE TABLE K (k_id INTEGER PRIMARY KEY); CREATE TABLE S (k INTEGER REFERENCES K ON DELETE CASCADE, name TEXT, x TEXT); CREATE TABLE R (nr INTEGER);' }));
  const k = Z.lege(st, { K: [20, 20], S: [20, 142] }), R = k.get('R');
  for (const o of [k.get('K'), k.get('S')]) assert.ok(!(o.x < R.x + R.b && R.x < o.x + o.b && o.y < R.y + R.h && R.y < o.y + o.h));
  const bild = Z.male(Z.lege(st.slice(0, 2), { K: [20, 20], S: [20, 142] }), st.slice(0, 2)), mitte = +bild.svg.match(/class="bei" x="([\d.]+)"/)[1];
  assert.ok(bild.b >= mitte + 30);
});

test('Referentielle Integrität: Die Meldung nennt nur Tabellen, die das Löschen wirklich sperren', async () => {
  const db = await auf({ skript: 'CREATE TABLE P (id INTEGER PRIMARY KEY); CREATE TABLE C (p REFERENCES P ON DELETE CASCADE); CREATE TABLE D (p REFERENCES P); INSERT INTO P VALUES (1); INSERT INTO C VALUES (1); INSERT INTO D VALUES (1);' });
  const meldung = (sql) => { const f = M.fuehreAus(db, sql).at(-1); return M.erklaere(f.fehler, db, f.ort); };
  assert.match(meldung('DELETE FROM P'), /In D verweisen noch Datensätze/);
  assert.match(meldung('DROP TABLE IF EXISTS P'), /P wird noch von C und D referenziert/);
});

test('Beziehung: Lässt sich die Tabelle nicht neu bauen, bleibt alles wie vorher', async () => {
  const db = await auf({ skript: 'CREATE TABLE P (id INTEGER PRIMARY KEY); CREATE TABLE C (p INTEGER, CHECK (C.p > 0)); INSERT INTO P VALUES (1); INSERT INTO C VALUES (1);' });
  assert.throws(() => M.setzeBeziehung(db, 'C', 'p', { tabelle: 'P', spalte: 'id' }), /ließ sich nicht ändern/);
  assert.deepEqual(db.exec('SELECT p FROM C')[0].values, [[1]]);
  assert.deepEqual(db.exec("SELECT name FROM sqlite_master ORDER BY name")[0].values.flat(), ['C', 'P']);
});

test('Unbekannte Spalte: Der Hinweis auf Anführungszeichen nur dort, wo ein Text gemeint sein kann', async () => {
  const db = await auf({ skript: 'CREATE TABLE S (name TEXT, ort TEXT, note INTEGER); CREATE TABLE K (fach TEXT);' });
  const meldung = (sql) => { const f = M.fuehreAus(db, sql).at(-1); return M.erklaere(f.fehler, db, f.ort); };
  for (const sql of ['SELECT nam FROM S', 'SELECT name, nam FROM S', 'SELECT COUNT(nam) FROM S', 'SELECT * FROM S WHERE nam = \'x\'', 'SELECT * FROM S WHERE note = 1 AND nam = \'x\'', 'SELECT * FROM S ORDER BY nam', 'SELECT * FROM S GROUP BY ort, nam', 'SELECT * FROM S WHERE name = UPPER(nam)', 'SELECT * FROM S a JOIN K b ON a.name = b.nam', 'UPDATE S SET nam = 1']) {
    assert.match(meldung(sql), /keine Spalte (b\.)?nam\./, sql);
    assert.doesNotMatch(meldung(sql), /Anführungszeichen/, sql);
  }
  assert.equal(meldung('SELECT nam FROM S'), 'Es gibt keine Spalte nam. Meinst du name?');
  for (const sql of ['SELECT * FROM S WHERE name = Anna', 'SELECT * FROM S WHERE name <> Anna', 'SELECT * FROM S WHERE name LIKE Anna', 'SELECT * FROM S WHERE name IN (\'Ben\', Anna)', 'SELECT * FROM S WHERE name IN (Anna)', 'SELECT * FROM S WHERE name BETWEEN \'A\' AND Anna', 'INSERT INTO S VALUES (Anna, \'x\', 1)', 'INSERT INTO S VALUES (\'Ben\', \'x\', 1), (\'Cem\', Anna, 2)', 'UPDATE S SET name = Anna', 'UPDATE S SET note = 1, ort = Anna']) assert.match(meldung(sql), /keine Spalte Anna\..*Texte stehen in einfachen Anführungszeichen: 'Text'\./, sql);
});

// ── Meldungen ──────────────────────────────────────────────────────────────
const schule = () => auf(BEISPIELE[0]);
/** Befehle mit Hinweisen ausführen → letzter Eintrag, dazu die markierte Stelle */
const eins = (db, sql) => { const e = M.fuehreAus(db, sql, 0, true).at(-1); return e.fehler ? { fehler: M.erklaere(e.fehler, db, e.ort), stelle: e.fehlerBis === null ? '' : sql.slice(e.fehlerAb, e.fehlerBis) } : { hinweis: e.hinweis?.text ?? '', stelle: e.hinweis ? sql.slice(e.hinweis.ab, e.hinweis.bis) : '' }; };

test('Hinweise: Der Befehl läuft, tut aber nicht das Gemeinte', async () => {
  for (const [sql, meldung, stelle] of [
    ['SELECT * FROM Schueler WHERE name = NULL', /IS NULL/, '= NULL'],
    ['DELETE FROM Schueler WHERE name != NULL', /IS NOT NULL/, '!= NULL'],
    ['SELECT * FROM Schueler JOIN Kursnote', /^Jeder Datensatz aus Schueler wurde mit jedem aus Kursnote.*5 · 10 = 50 Datensätze.*CROSS JOIN/, 'Kursnote'],
    ['SELECT * FROM Schueler, Kursnote', /JOIN-Bedingung/, 'Kursnote'],
    ['SELECT * FROM Schueler JOIN Kursnote ON Schueler.s_id = Schueler.s_id', /JOIN-Bedingung/, 'Kursnote'],
    ["UPDATE Schueler SET name = 'Neu' AND vorname = 'X' WHERE s_id = 1", /mit Komma, nicht mit AND/, 'AND'],
    ['SELECT vorname name FROM Schueler', /Fehlt zwischen vorname und name ein Komma/, 'name'],
    ['SELECT k_id, COUNT(*) FROM Kursnote', /GROUP BY fehlt/, 'k_id'],
    ["INSERT INTO Kursnote VALUES (2, 2, '1,7')", /Kursnote\.note.*Text '1,7'.*1\.7/, "'1,7'"],
    ["SELECT * FROM Schueler WHERE name = 'müller'", /Gespeichert ist 'Müller'/, "'müller'"],
    ["SELECT * FROM Schueler WHERE name LIKE 'M*'", /% .*_/, "'M*'"],
    ["SELECT * FROM Schueler WHERE name = 'M%'", /LIKE/, "'M%'"],
    ["SELECT 'name' FROM Schueler", /ohne Anführungszeichen/, "'name'"],
    ['SELECT name + vorname FROM Schueler', /\|\|/, '+'],
    ["SELECT * FROM Schueler WHERE vorname = 'Max' OR 'Anna'", /fehlt der Vergleich/, "OR 'Anna'"],
    ['SELECT * FROM Schueler WHERE 2 <= s_id <= 3', /BETWEEN/, '2 <= s_id <= 3'],
    ['UPDATE Kursnote SET note = 1.0', /Ohne WHERE wurden alle 10 /, 'UPDATE'],
    ["DELETE FROM Schueler WHERE name = 'Meier'", /nichts wurde gelöscht/, 'WHERE'],
    ['CREATE TABLE T (\n id INTEGER\n name TEXT\n)', /Fehlt vor name ein Komma/, 'name'],
    ['CREATE TABLE U (x INT AUTO_INCREMENT PRIMARY KEY)', /AUTOINCREMENT/, 'AUTO_INCREMENT'],
    ['CREATE TABLE U (n INTEGR)', /INTEGR/, 'INTEGR'],
    ['CREATE TABLE T (k INTEGER, FOREIGN KEY (k) REFERENCES Kurse(k_id))', /Meinst du Kurs\?/, 'REFERENCES Kurse'],
    ['CREATE TABLE T (k INTEGER REFERENCES Kurs(id))', /keine Spalte id.*k_id/, 'REFERENCES Kurs'],
    ['CREATE TABLE T (k TEXT REFERENCES Kurs(name))', /weder Primärschlüssel noch UNIQUE/, 'REFERENCES Kurs'],
  ]) {
    const db = await schule(), r = eins(db, sql); db.close();
    assert.equal(r.fehler, undefined, sql); assert.match(r.hinweis, meldung, sql); assert.equal(r.stelle, stelle, sql);
  }
});

test('Fehlermeldungen nennen die Ursache und markieren die Stelle', async () => {
  for (const [sql, meldung, stelle] of [
    ['SELECT *\nFROM Schueler\nWHERE name = „Müller“', /typografischen Anführungszeichen/, '„Müller“'],
    ['SELECT * FROM Kursnote WHERE note = 2,3', /mit Punkt: 2\.3 statt 2,3/, '2,3'],
    ['INSERT INTO Kursnote VALUES (1,3,2,0)', /2\.0/, '2,0'],
    ['SELECT * FROM Schueler WHERE s_id => 3', />=/, '=>'],
    ['SELECT * FROM Schueler WHERE s_id BETWEEN 1, 3', /BETWEEN 1 AND 3/, 'BETWEEN 1, 3'],
    ["SELECT * FROM Schueler WHERE vorname IN 'Max'", /in Klammern/, "'Max'"],
    ['SELECT * FROM Schueler ORDER BY name DSC', /Meinst du DESC/, 'DSC'],
    ['SELECT LEN(name) FROM Schueler', /LENGTH/, 'LEN'],
    ['SELECT ANZAHL(*) FROM Schueler', /COUNT/, 'ANZAHL'],
    ['SELECT name Schueler', /Vor Schueler fehlt FROM/, 'Schueler'],
    ['SELECT * Schueler', /fehlt FROM/, 'Schueler'],
    ['DELETE * FROM Kursnote', /kein \*/, '*'],
    ['DROP Schueler', /DROP TABLE Schueler/, 'Schueler'],
    ["INSERT INTO Schueler (s_id, name) (7,'x')", /VALUES/, '('],
    ["SELECT * FROM Schueler WHER name = 'x'", /Meinst du WHERE statt WHER/, 'WHER'],
    ["SELECT * FROM Schueler WO name = 'x'", /WHERE statt WO/, 'WO'],
    ['SELECT * FROM Schueler ORDERBY name', /ORDER BY statt ORDERBY/, 'ORDERBY'],
    ['SELECT * FROM Schueler WHERE name = 9a', /'9a'/, '9a'],
    ["SELECT * FROM Schueler WHERE name = 'O'Brien'", /'O''Brien'/, "'O'Brien"],
    ['CREATE TABLE Order (a INT)', /SQL-Wort/, 'Order'],
    ['SELECT * FROM Schueler # alle', /mit --/, '#'],
    ['SHOW TABLES', /„Struktur“/, 'SHOW TABLES'],
    ['SELECT TOP 3 * FROM Schueler', /LIMIT 3/, 'TOP 3'],
    ['SELECT COUNT(* FROM Schueler', /wird nicht geschlossen/, '('],
    ['SELECT * FROM Kursnote WHERE note > AVG(note)', /Unterabfrage/, 'AVG'],
    ['SELECT COUNT(name, vorname) FROM Schueler', /genau eine Spalte/, 'COUNT'],
    ['SELECT name FROM Schueler ORDER BY 7', /nur 1 Spalte/, '7'],
    ['SELECT * FROM Schueler WHERE s_id IN (SELECT s_id, note FROM Kursnote)', /nur eine Spalte/, 'SELECT'],
    ['SELECT * FROM Schueler JOIN Kursnote USING (id)', /Nimm ON/, 'id'],
    ['CREATE TABLE sqlite_test (a INT)', /reserviert/, 'sqlite_test'],
    ['COMMIT', /BEGIN fehlt/, ''],
    ['SELECT s_id FROM Schueler JOIN Kursnote ON Schueler.s_id = Kursnote.s_id', /Schueler\.s_id oder Kursnote\.s_id/, 's_id'],
    ['INSERT INTO Kurs (k_id, name) VALUES (7)', /2 Spalten gehören 2 Werte/, '(7)'],
    ['INSERT INTO Kursnote VALUES (9,1,2.0)', /k_id = 9 gibt es in Kurs nicht/, '(9,1,2.0)'],
    ["INSERT INTO Kurs VALUES\n(10,'a'),\n(1,'d')", /k_id = 1 gibt es in Kurs schon/, "(1,'d')"],
  ]) {
    const db = await schule(), r = eins(db, sql); db.close();
    assert.ok(r.fehler, sql); assert.match(r.fehler, meldung, sql); assert.equal(r.stelle, stelle, sql);
  }
});

test('Filter, Zahlenfelder und CSV: verständliche Meldungen', () => {
  const sp = { name: 'note', typ: 'DECIMAL(2,1)' };
  assert.match(M.zahlFehler(sp, 'sehr gut'), /Zahlenspalte, „sehr gut“ ist keine Zahl/);
  for (const w of ['2', '1,7', '1.7', '-3', '', ' ']) assert.equal(M.zahlFehler(sp, w), '', w);
  assert.equal(M.zahlFehler({ name: 'n', typ: 'TEXT' }, 'sehr gut'), '');
  const spalten = [{ name: 'n', typ: 'TEXT' }, { name: 'z', typ: 'INTEGER' }];
  assert.deepEqual(M.filterSql(spalten, { n: "='Meyer'" }), M.filterSql(spalten, { n: '=Meyer' }));
  assert.deepEqual(M.filterSql(spalten, { n: '=„Meyer“' }), M.filterSql(spalten, { n: '=Meyer' }));
  assert.deepEqual(M.filterSql(spalten, { z: '≥2' }), M.filterSql(spalten, { z: '>=2' }));
  assert.match(M.filterSql(spalten, { n: 'NULL' }).bed, /IS NULL/);
  assert.throws(() => M.csvText(new Uint8Array([80, 75, 3, 4, 0, 0])), /CSV/);
  assert.equal(M.csvText(new TextEncoder().encode('a;b\n')), 'a;b\n');
  assert.equal(M.csvText(new Uint8Array([0xe4])), 'ä');
  assert.match(M.csvWarnungen('a;b\n1;2\n3\n', ';', true)[0], /^Zeile 3 hat nicht 2 Werte\.$/);
  assert.match(M.csvWarnungen('p\n1,50\n2\nk.A.\n', ';', true)[0], /„k\.A\.“ \(Zeile 4\)/);
  assert.match(M.csvWarnungen('a;b\n"x;1\n', ';', true)[0], /nicht geschlossen/);
  assert.deepEqual(M.csvWarnungen('name;tel;alter\nEva;+4935;12\nUdo;0351;13\n', ';', true), []);
});

test('CSV und Skriptdatei: Zeile nennen, nichts Leeres übernehmen, Waisen melden', async () => {
  const db = await schule();
  assert.throws(() => M.csvImport(db, 'Schueler', 's_id;name;vorname\n9;Neu;Ada\n1;Doppelt;Bo\n'), /Zeile 3 der Datei: s_id = 1 gibt es schon/);
  assert.throws(() => M.csvImport(db, 'Kursnote', 'k_id;s_id;note\n1;5;2.0\n9;1;2.0\n'), /Zeile 3 der Datei.*k_id = 9/s);
  db.close();
  const d = (name, inhalt) => ({ name, text: async () => inhalt }), lies = (name, inhalt) => D.lies(d(name, inhalt), { name: 'x', sql: '', db: '' });
  await assert.rejects(lies('leer.sql', '-- nur ein Kommentar\n'), /keine SQL-Befehle/);
  await assert.rejects(lies('bin.sql', 'a\0b'), /keine Textdatei/);
  await assert.rejects(lies('dump.sql', 'CREATE DATABASE s;\nUSE s;'), /Zeile 1:.*MySQL/s);
  assert.equal(await lies('notiz.txt', 'Meine Notizen\n\nHeute SQL gelernt.'), null);
  const r = await lies('waise.sql', 'CREATE TABLE A (id INTEGER PRIMARY KEY);\nCREATE TABLE B (a INTEGER REFERENCES A(id));\nINSERT INTO B VALUES (7);');
  assert.match(r.stand.hinweis, /1 Datensatz in B verweist auf einen Datensatz in A/);
  assert.equal((await lies('gut.sql', 'CREATE TABLE A (id INTEGER PRIMARY KEY);')).stand.hinweis, undefined);
});

test('Prüfen: passende Abfrage, Stelle, fast richtige Namen und Werte', async () => {
  const skript = 'CREATE TABLE P (n TEXT, w INTEGER); INSERT INTO P VALUES (\'a\', 3), (\'b\', 1), (\'c\', 2)';
  const p = (sql, spec) => M.pruefe({ skript, sql }, spec, wasm);
  const e = { ergebnis: 'SELECT n FROM P ORDER BY w', reihenfolge: 'ja' };
  assert.equal((await p('SELECT n FROM P ORDER BY w;\nSELECT COUNT(*) FROM P;', e))[0].ok, true);
  const sql = 'SELECT COUNT(*) FROM P;\nSELECT n FROM P;', [r] = await p(sql, e);
  assert.match(r.text, /Geprüft: Abfrage in Zeile 2.*ORDER BY/s); assert.equal(sql.slice(r.stelle.ab, r.stelle.bis), 'SELECT n FROM P;');
  assert.match((await p('UPDATE P SET w = 1', e))[0].text, /SELECT-Abfrage gefragt/);
  assert.match((await M.pruefe({ skript: 'CREATE TABLE Gruppe (a INT)', sql: '' }, { tabelle: 'Gruppen(a)', schluessel: 'Gruppen.a' }, wasm)).map((x) => x.text).join('|'), /^Die Tabelle Gruppen fehlt\. Du hast „Gruppe“: Achte auf die Schreibweise\.$/);
  assert.match((await M.pruefe({ skript: "CREATE TABLE L (v TEXT, z REAL); INSERT INTO L VALUES ('gia', 13.7)", sql: '' }, { stimmt: "SELECT z FROM L WHERE v = 'Gia' = 13.7 | Gia ist eingetragen." }, wasm))[0].text, /Gespeichert ist 'gia'/);
});

// Jeder Hinweis beruht auf einem Muster. Bei richtigen Befehlen darf keiner erscheinen.
const RICHTIG = {
  'Schule: Kurse und Noten': [
    'SELECT * FROM Schueler WHERE name IS NULL',
    'SELECT * FROM Schueler WHERE name IS NOT NULL AND vorname = \'Anna\'',
    'UPDATE Schueler SET name = NULL WHERE s_id = 1',
    'UPDATE Schueler SET vorname = \'a\', name = NULL WHERE s_id = 1',
    'UPDATE Schueler SET name = vorname || \' \' || name',
    'UPDATE Schueler SET name = UPPER(name)',
    'UPDATE Kursnote SET note = note + 0.1',
    'UPDATE Kursnote SET note = 1 WHERE s_id = 1 AND k_id = 1',
    'UPDATE Kursnote SET note = note > 2 AND k_id = 1 WHERE s_id = 1',
    'DELETE FROM Kursnote WHERE s_id = 1',
    'SELECT coalesce(name, NULL) FROM Schueler',
    'INSERT INTO Schueler VALUES (9, NULL, NULL)',
    'INSERT INTO Schueler (s_id, name) VALUES (10, \'x\'), (11, \'y\')',
    'INSERT INTO Kursnote VALUES (3, 3, 1.3)',
    'INSERT INTO Kursnote VALUES (3, 1, \'2.0\')',
    'CREATE TABLE T (a INTEGER DEFAULT NULL, b INTEGER REFERENCES Kurs(k_id) ON DELETE SET NULL)',
    'SELECT * FROM Schueler CROSS JOIN Kurs',
    'SELECT * FROM Schueler s, Kursnote k WHERE s.s_id = k.s_id',
    'SELECT * FROM Schueler, Kurs, Kursnote WHERE Schueler.s_id = Kursnote.s_id AND Kurs.k_id = Kursnote.k_id',
    'SELECT * FROM Schueler, Kurs WHERE Schueler.s_id = 1 AND Kurs.k_id = 2',
    'SELECT * FROM Schueler JOIN Kursnote USING (s_id)',
    'SELECT * FROM Schueler NATURAL JOIN Kursnote NATURAL JOIN Kurs',
    'SELECT * FROM Schueler s JOIN Kursnote n ON s.s_id = n.s_id JOIN Kurs k ON n.k_id = k.k_id',
    'SELECT * FROM Schueler s LEFT JOIN Kursnote n ON n.s_id = s.s_id',
    'SELECT * FROM Schueler s LEFT OUTER JOIN Kursnote n ON (s.s_id = n.s_id AND n.note < 2)',
    'SELECT * FROM Schueler JOIN Kursnote ON Schueler.s_id = Kursnote.s_id WHERE Kursnote.note > 2 OR Schueler.name = \'x\'',
    'SELECT * FROM Schueler JOIN (SELECT s_id, AVG(note) AS d FROM Kursnote GROUP BY s_id) AS x ON x.s_id = Schueler.s_id',
    'SELECT * FROM Schueler, (SELECT MAX(note) AS m FROM Kursnote)',
    'SELECT * FROM Schueler a, Schueler b WHERE a.s_id < b.s_id',
    'SELECT * FROM Schueler s, Kursnote n WHERE s.s_id BETWEEN n.s_id AND n.s_id',
    'SELECT * FROM Schueler WHERE s_id IN (SELECT s_id FROM Kursnote)',
    'SELECT * FROM Schueler WHERE EXISTS (SELECT 1 FROM Kursnote WHERE Kursnote.s_id = Schueler.s_id)',
    'SELECT vorname AS name FROM Schueler',
    'SELECT vorname Rufname FROM Schueler',
    'SELECT s.name nachname FROM Schueler s',
    'SELECT name name, vorname AS vorname FROM Schueler',
    'SELECT DISTINCT name FROM Schueler',
    'SELECT COUNT(*) note FROM Kursnote',
    'SELECT name, vorname FROM Schueler ORDER BY name, vorname DESC',
    'SELECT \'Name:\', name FROM Schueler',
    'SELECT \'name\' AS titel, name FROM Schueler',
    'SELECT name, \'name\' FROM Schueler',
    'SELECT * FROM Kurs WHERE name = \'name\'',
    'SELECT \'name\' UNION SELECT name FROM Schueler',
    'SELECT * FROM Schueler WHERE \'a\' = \'a\'',
    'SELECT s_id + 1, note + k_id FROM Kursnote',
    'SELECT vorname || \' \' || name AS ganz FROM Schueler',
    'SELECT * FROM Schueler WHERE s_id = 1 OR s_id = 2',
    'SELECT * FROM Schueler WHERE s_id BETWEEN 1 AND 3',
    'SELECT * FROM Schueler WHERE name BETWEEN \'A\' AND \'M\'',
    'SELECT * FROM Schueler WHERE name LIKE \'A%\' OR name LIKE \'B%\'',
    'SELECT * FROM Schueler WHERE s_id >= 1 AND s_id <= 3',
    'SELECT * FROM Kursnote WHERE (note > 1) = (s_id > 1)',
    'SELECT * FROM Schueler WHERE vorname || name = \'LisaMüller\'',
    'SELECT * FROM Schueler WHERE name = \'Zorro\'',
    'SELECT * FROM Schueler WHERE name LIKE \'Z%\'',
    'SELECT * FROM Schueler WHERE name = \'müller\' OR name = \'Müller\'',
    'SELECT * FROM Schueler WHERE lower(name) = \'müller\'',
    'SELECT * FROM Schueler WHERE name = \'Müller\' AND s_id = 99',
    'SELECT k_id, COUNT(*) FROM Kursnote GROUP BY k_id',
    'SELECT s_id, AVG(note) FROM Kursnote GROUP BY s_id ORDER BY AVG(note)',
    'SELECT Schueler.name, Schueler.vorname, AVG(note) FROM Schueler JOIN Kursnote ON Schueler.s_id = Kursnote.s_id GROUP BY Schueler.s_id',
    'SELECT Schueler.name, AVG(note) FROM Schueler JOIN Kursnote USING (s_id) GROUP BY Kursnote.s_id',
    'SELECT Schueler.name, AVG(note) FROM Schueler NATURAL JOIN Kursnote GROUP BY s_id',
    'SELECT Kurs.name, COUNT(*) FROM Kurs, Kursnote WHERE Kurs.k_id = Kursnote.k_id GROUP BY Kursnote.k_id',
    'SELECT name, (SELECT COUNT(*) FROM Kursnote k WHERE k.s_id = s.s_id) FROM Schueler s',
    'SELECT MAX(note), MIN(note), COUNT(*), AVG(note) FROM Kursnote',
    'SELECT k_id, AVG(note) FROM Kursnote WHERE k_id = 1',
    'SELECT k_id, AVG(note) FROM Kursnote WHERE k_id = (SELECT k_id FROM Kurs WHERE name = \'Mathematik\')',
    'SELECT \'Gesamt\', COUNT(*) FROM Kursnote',
    'SELECT COUNT(*), date(\'now\') FROM Kursnote',
    'SELECT SUM(note * 1.0) / COUNT(*) FROM Kursnote',
    'SELECT name, COUNT(*) OVER () FROM Schueler',
    'SELECT CASE WHEN note < 2 THEN \'gut\' ELSE \'ok\' END AS g, COUNT(*) FROM Kursnote GROUP BY g',
    'SELECT CASE WHEN note < 2 THEN \'gut\' ELSE \'ok\' END, COUNT(*) FROM Kursnote GROUP BY 1',
    'SELECT SUBSTR(name, 1, 1), COUNT(*) FROM Schueler GROUP BY 1',
    'SELECT upper(name), COUNT(*) FROM Schueler GROUP BY name',
    'SELECT name, COUNT(*) FROM Schueler GROUP BY name HAVING COUNT(*) > 1',
    'SELECT s_id, max(note, 1) FROM Kursnote',
    'WITH d AS (SELECT s_id, AVG(note) AS a FROM Kursnote GROUP BY s_id) SELECT Schueler.name, d.a FROM Schueler JOIN d ON d.s_id = Schueler.s_id',
    'SELECT * FROM Schueler ORDER BY 2',
    'SELECT * FROM Schueler WHERE name = \'O\'\'Brien\'',
    'SELECT name FROM Schueler WHERE s_id = 1 UNION SELECT name FROM Kurs',
    'SELECT * FROM Schueler WHERE vorname IN (\'Max\', \'Anna\')',
  ],
  'Freizeitpark': [
    'SELECT attraction_name FROM attractions WHERE annual_visitors > 1000',
    'SELECT difficulty_level, COUNT(*) FROM attractions GROUP BY difficulty_level',
    'SELECT MIN(year_of_birth), MAX(year_of_birth) FROM visitors',
    'SELECT v.name, a.attraction_name FROM bookings b JOIN visitors v ON b.visitor_id = v.visitor_id JOIN attractions a ON b.attraction_id = a.attraction_id',
    'SELECT v.name, a.attraction_name FROM visitors v, attractions a, bookings b WHERE b.visitor_id = v.visitor_id AND b.attraction_id = a.attraction_id',
    'SELECT ticket_type, SUM(price), COUNT(*) FROM tickets GROUP BY ticket_type',
    'UPDATE attractions SET ticket_price = ticket_price * 1.1',
    'UPDATE shows SET budget = budget + 50 WHERE show_id = 1',
    'CREATE TABLE a2 (id INTEGER PRIMARY KEY AUTOINCREMENT, n VARCHAR(20) NOT NULL, x DECIMAL(2,1), y DATETIME, z BOOLEAN DEFAULT 1, u UNSIGNED BIG INT, d DOUBLE PRECISION, k NVARCHAR(50), l, m NUMERIC(10, 2), t TEXT UNIQUE, c CHARACTER(10), r REAL CHECK (r > 0), s CLOB, dd DATE, ts TIMESTAMP)',
    'CREATE TABLE "a3" ("id" integer primary key, "n" text)',
    'CREATE VIEW v AS SELECT attraction_name, ticket_price FROM attractions',
    'CREATE TABLE a4 AS SELECT attraction_name, ticket_price * 2 AS doppelt FROM attractions',
    'ALTER TABLE attractions ADD COLUMN eroeffnet DATE',
    'ALTER TABLE attractions ADD flaeche REAL',
    'CREATE TABLE t5 (id INTEGER CONSTRAINT pk PRIMARY KEY, a INTEGER NOT NULL, PRIMARY_ INTEGER)',
    'CREATE INDEX i ON attractions (attraction_name)',
    'SELECT * FROM attractions WHERE suitable_for_children = 1 AND difficulty_level = \'Leicht\'',
    'SELECT attraction_name, ticket_price FROM attractions ORDER BY ticket_price DESC LIMIT 3',
    'SELECT * FROM shows WHERE show_time LIKE \'2024-08-%\'',
    'SELECT location, COUNT(*) FROM shows GROUP BY location',
    'SELECT visitor_id, COUNT(*) FROM bookings GROUP BY visitor_id',
    'SELECT name, age FROM visitors WHERE age = (SELECT MAX(age) FROM visitors)',
    'SELECT name, MAX(age) - MIN(age) FROM visitors WHERE visitor_id = 1',
    'SELECT booking_type, COUNT(*) AS anzahl FROM bookings GROUP BY booking_type ORDER BY anzahl DESC',
  ],
  'Bibliothek': [
    'SELECT Titel, Erscheinungsjahr FROM Buecher',
    'SELECT Titel, Erscheinungsjahr FROM Buecher WHERE Erscheinungsjahr > 1900 ORDER BY Erscheinungsjahr',
    'SELECT COUNT(*) FROM Buecher',
    'SELECT Titel, Nachname FROM Buecher JOIN Autoren ON Buecher.AutorID = Autoren.AutorID',
    'SELECT Nutzer.Vorname, Nutzer.Nachname, COUNT(Ausleihen.AusleiheID) FROM Nutzer JOIN Ausleihen ON Ausleihen.NutzerID = Nutzer.NutzerID GROUP BY Nutzer.NutzerID',
    'SELECT Autoren.Nachname, COUNT(*) FROM Autoren JOIN Buecher USING (AutorID) GROUP BY Autoren.Nachname',
    'SELECT DISTINCT Vorname FROM Autoren WHERE Nachname LIKE \'%er\'',
    'SELECT Titel FROM Buecher WHERE AutorID = (SELECT AutorID FROM Autoren WHERE Nachname = \'Mann\')',
  ],
};
/** Alle Befehle von text gegen die Datenbank aus skript → Hinweise und Fehler */
const hinweiseVon = async (skript, text) => {
  const db = await auf({ skript }), out = [];
  for (const b of M.befehle(text)) { const r = M.fuehreAus(db, b.text, 0, true)[0]; if (r) out.push({ befehl: b.rein.replace(/\s+/g, ' '), hinweis: r.hinweis?.text, fehler: r.fehler && M.erklaere(r.fehler, db, r.ort) }); }
  db.close(); return out;
};

test('Kein Hinweis bei richtigen Befehlen', async () => {
  let n = 0;
  for (const [name, liste] of Object.entries(RICHTIG)) {
    const b = BEISPIELE.find((x) => x.name === name);
    for (const sql of liste) for (const x of await hinweiseVon(b.skript, sql)) { n++; assert.equal(x.fehler, undefined, sql); assert.equal(x.hinweis, undefined, sql); }
  }
  assert.ok(n > 110, `nur ${n}`);
});

test('Kein Hinweis bei Musterlösungen, Beispielen und dem Material des Kurses', async () => {
  const beanstandet = [];
  // Aufgaben: Startskript, darauf jede Lösung aus „ergebnis:“
  const ordner = new URL('../aufgaben/', import.meta.url); let loesungen = 0;
  for (const f of readdirSync(ordner).filter((x) => x.endsWith('.md'))) {
    const t = readFileSync(new URL(f, ordner), 'utf8'), app = t.match(/^```app daten[^\n]*\n(\{[^]*?\})\n```/m); if (!app) continue;
    const { skript = '' } = JSON.parse(app[1]);
    for (const x of await hinweiseVon('', skript)) if (x.hinweis || x.fehler) beanstandet.push([f, x]);
    for (const [, sql] of t.matchAll(/^ergebnis: (.+)$/gm)) { loesungen++; for (const x of await hinweiseVon(skript, sql)) if (x.hinweis || x.fehler) beanstandet.push([f, x]); }
  }
  assert.ok(loesungen >= 8, `nur ${loesungen} Lösungen`);
  for (const b of BEISPIELE) for (const x of await hinweiseVon('', b.skript)) if (x.hinweis || x.fehler) beanstandet.push([b.name, x]);
  // Kursmaterial: die Skripte selbst und jeder SQL-Ausschnitt der Kursseiten, gegen die am besten passende Kursdatenbank
  const inhalt = new URL('../../inhalt/', import.meta.url), material = new URL('lb9-datenmanagement/material/', inhalt);
  const dbs = readdirSync(material).filter((x) => x.endsWith('.sql')).map((x) => readFileSync(new URL(x, material), 'utf8'));
  for (const s of dbs) for (const x of await hinweiseVon('', s)) if (x.hinweis || x.fehler) beanstandet.push(['material', x]);
  dbs.push(...BEISPIELE.map((b) => b.skript));
  const ent = (s) => s.replace(/<[^>]+>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&nbsp;', ' ').replaceAll('&amp;', '&');
  // Ausschnitt → was auf derselben Seite davor angelegt wurde (ein Fremdschlüssel braucht seine Zieltabelle)
  const ausschnitte = new Map();
  for (const f of readdirSync(new URL('lb9-datenmanagement/', inhalt), { recursive: true }).map((x) => x.replaceAll('\\', '/')).filter((x) => /\.(html|md)$/.test(x))) {
    const t = readFileSync(new URL(`lb9-datenmanagement/${f}`, inhalt), 'utf8'), angelegt = [];
    const stuecke = [...t.matchAll(/<(pre|code)\b[^>]*>([\s\S]*?)<\/\1>|```sql\n([\s\S]*?)```/g)].map((m) => (m[3] ?? ent(m[2])).trim()).filter((x) => /^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH)\b[\s\S]*\b(FROM|INTO|SET|TABLE|VIEW|SELECT)\b/i.test(x));
    for (const x of stuecke) { if (!ausschnitte.has(x)) ausschnitte.set(x, angelegt.join('\n')); if (/^CREATE TABLE\s+\w+\s*\(/i.test(x)) angelegt.push(x.replace(/;?\s*$/, ';')); }
  }
  let gelaufen = 0;
  for (const [s, davor] of ausschnitte) {
    let beste = null;
    for (const skript of [...dbs, davor]) {
      let out; try { out = await hinweiseVon(skript, s); } catch { continue; }
      const schlecht = 100 * out.filter((x) => x.fehler).length + out.filter((x) => x.hinweis).length;
      if (!beste || schlecht < beste.schlecht) beste = { out, schlecht };
      if (!schlecht) break;
    }
    for (const x of beste.out) if (!x.fehler) { gelaufen++; if (x.hinweis) beanstandet.push(['Kursseite', x]); }
  }
  assert.ok(gelaufen > 100, `nur ${gelaufen}`);
  // Stellen, an denen der Kurs den Fehler absichtlich zeigt
  const absicht = [/MIN\(n\.wert\) FROM schueler/i, /SELECT Vorname Notendurchschnitt/, /Vorname = 'L%'/, /SELECT Produkt, Datum, SUM\(Menge\)/, /^UPDATE Schueler SET name = 'Schulz';?$/];
  assert.deepEqual(beanstandet.filter(([wo, x]) => !(wo === 'Kursseite' && absicht.some((m) => m.test(x.befehl)))), []);
});

// Fehlalarme der Meldungen: eine falsche Ursache ist schlimmer als die allgemeine Meldung
test('Fehlermeldungen: keine falsche Ursache', async () => {
  const sql = async (befehl) => { const db = await schule(), r = eins(db, befehl); db.close(); return r; };
  // [Befehl, Meldung oder null (nur die allgemeine), was nicht dastehen darf]
  for (const [befehl, soll, nie] of [
    ['SELECT name AS n FORM Schueler', /FROM statt FORM/, /Leerzeichen/],
    ['SELECT name AS n VON Schueler', /FROM statt VON/, /Leerzeichen/],
    ['SELECT name AS v name FROM Schueler', /Syntaxfehler/, /Leerzeichen/],
    ['CREATE TABLE x a INT', /Syntaxfehler/, /Leerzeichen/],
    ['CREATE TABLE Mein Kurs (id INT)', /Mein_Kurs/, null],
    ['SELECT COUNT(*) AS Anzahl der Schüler FROM Schueler', /Anzahl_der_Schüler/, null],
    ['SELECT COUNT(*) AS Anzahl von Schuelern FROM Schueler', /Anzahl_von_Schuelern/, null],
    ["SELECT * FROM Schueler WHERE name='x'AND s_id=1 ORDER name", /BY stehen/, /doppelt/],
    ["SELECT * FROM Schueler WHERE name = 'x'and (s_id = 1", /nicht geschlossen/, /doppelt/],
    ["SELECT * FROM Schueler WHERE name = 'Meier AND vorname = 'Max'", /'Meier fehlt wohl das schließende/, /doppelt/],
    ["SELECT * FROM Schueler WHERE name = ''Meier''", /nur ein '/, /doppelt/],
    ["INSERT INTO Kurs VALUES (9, 'Rock'n'Roll')", /'Rock''n''Roll'/, null],
    ["INSERT INTO Kurs VALUES (9, 'Grimm's Märchen')", /'Grimm''s Märchen'/, null],
    ["SELECT 'O'Brien' AS x FROM Schueler", /'O''Brien'/, null],
    ['SELECT name, Schueler.vorname', /Hier fehlt FROM/, /Vor Schueler/],
    ['DELETE name FROM Schueler WHERE s_id = 1', /Zwischen DELETE und FROM steht nichts.*DELETE FROM Schueler/, /fehlt FROM/],
    ['SELECT * FROM Schueler WHERE EXISTS SELECT * FROM Kursnote', /EXISTS \(SELECT/, /Semikolon/],
    ['CREATE VIEW v\nSELECT * FROM Schueler', /fehlt AS/, /Semikolon/],
    ['SELECT * FROM Schueler WHERE s_id = CASE WHEN 1 THEN 2 END name', /Syntaxfehler/, /AND statt END/],
    ['SELECT name, vorname Land Stadt FROM Schueler', /Syntaxfehler/, /AND statt/],
    ['SELECT name Note Fach FROM Schueler', /Syntaxfehler/, /NOT statt/],
    ['CREATE TABLE a (id INTEGER PRIMARY KEY, Group TEXT)', /SQL-Wort/, /Komma zu viel/],
    ['CREATE TABLE a (id INT, Where TEXT)', /SQL-Wort/, /Komma zu viel/],
    ['SELECT name, order FROM Schueler', /Syntaxfehler/, /Komma zu viel/],
    ['SELECT name, FROM Schueler', /Komma zu viel/, null],
    ['CREATE VIEW v AS SELECT COUNT(*), FROM Schueler', /Komma zu viel/, null],
    ["SELECT * FROM Schueler WHERE name = 'van der Berg AND vorname = 'Max'", /'van der Berg fehlt wohl/, null],
    ['SELECT * FROM Schueler SORTIERT NACH name', /ORDER BY statt SORTIERT NACH/, null],
    ['SELECT * FROM Schueler gruppiert nach name', /GROUP BY statt gruppiert nach/, null],
    ['SELECT * FROM Schueler WHERE name IST NICHT NULL', /IS NOT statt IST NICHT/, null],
  ]) {
    const r = await sql(befehl);
    assert.ok(r.fehler, befehl); assert.match(r.fehler, soll, befehl); if (nie) assert.doesNotMatch(r.fehler, nie, befehl);
  }
});

test('Hinweise: kein Fehlalarm bei k.*, OR IGNORE, Sichten und beim Anhängen einer CSV', async () => {
  const db = await schule();
  // Die Namen der Kurse sind eindeutig: Jede Gruppe hat für k.* nur einen Wert
  for (const s of ['SELECT k.*, COUNT(*) FROM Kurs k JOIN Kursnote n ON n.k_id = k.k_id GROUP BY k.name', 'SELECT Kurs.*, COUNT(*) FROM Kurs JOIN Kursnote USING (k_id) GROUP BY Kurs.name']) assert.equal(eins(db, s).hinweis, '', s);
  assert.match(eins(db, 'SELECT *, COUNT(*) FROM Kursnote GROUP BY s_id').hinweis, /auch die Spalte k_id\. k_id steht nicht in GROUP BY/);
  assert.equal(eins(db, 'UPDATE OR IGNORE Kurs SET k_id = 2 WHERE k_id = 1').hinweis, '');
  eins(db, 'CREATE VIEW v AS SELECT * FROM Kurs'); eins(db, 'CREATE TRIGGER weg INSTEAD OF DELETE ON v BEGIN SELECT 1; END');
  assert.equal(eins(db, 'DELETE FROM v WHERE k_id = 1').hinweis, '');
  assert.match(eins(db, "SELECT * FROM Schueler WHERE name LIKE 'Müller '").hinweis, /Gespeichert ist 'Müller'\. Leerzeichen zählen, bei Umlauten/);
  db.close();
  const csv = 'p\n1,50\n2\nk.A.\n';
  assert.equal(M.csvWarnungen(csv, ';', true).length, 1);
  assert.deepEqual(M.csvWarnungen(csv, ';', true, false), [], 'vorhandene Tabelle: Ihr Datentyp steht schon fest');
  // MySQL nur behaupten, wenn es wirklich danach aussieht
  await assert.rejects(D.lies({ name: 'auto.sql', text: async () => "CREATE TABLE a (engine TEXT);\nSELECT 1 FROM a;\nUPDATE a SET engine = 'V8' WHER 1;" }, { name: 'x', sql: '', db: '' }), (e) => !/MySQL/.test(e.message));
});

/** Gescheiterter Befehl → [Quelltextzeile, markierte Stelle, Meldung] */
const gescheitert = (db, sql) => { const f = M.fuehreAus(db, sql).at(-1); assert.ok(f.fehler, sql); return [sql.slice(0, f.fehlerAb).split('\n').length, f.fehlerBis === null ? '' : sql.slice(f.fehlerAb, f.fehlerBis), M.erklaere(f.fehler, db, f.ort)]; };

test('Mehrzeiliges INSERT: NOT NULL und CHECK nennen und markieren die fehlerhafte Wertezeile, ohne Spuren', async () => {
  const db = await auf({ skript: 'CREATE TABLE K (k INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, note INTEGER CHECK (note > 0), u TEXT UNIQUE); CREATE TABLE log (k INTEGER); CREATE TRIGGER g AFTER INSERT ON K BEGIN INSERT INTO log VALUES (NEW.k); END;' });
  const stand = () => JSON.stringify(['SELECT * FROM K', 'SELECT * FROM log', 'SELECT * FROM sqlite_sequence'].map((s) => db.exec(s)[0]?.values ?? []));
  const leer = stand(), pflicht = 'K.name ist ein Pflichtfeld (NOT NULL) und darf nicht leer (NULL) bleiben.', check = 'Der Wert verletzt die CHECK-Bedingung note > 0 der Tabelle K.';
  for (const [sql, zeile, wort, text] of [
    ["INSERT INTO K (name, note) VALUES\n('a', 1),\n('b', 1),\n('c', 1),\n('d', 1),\n(NULL, 1),\n('f', 1);", 6, '(NULL, 1)', `${pflicht} Betroffen ist die Wertezeile (NULL, 1).`],
    ["INSERT INTO K (name, note) VALUES\n('a', 1),\n('b', 2),\n('c', -5),\n('d', -6);", 4, "('c', -5)", `${check} Betroffen ist die Wertezeile ('c', -5).`],
    ["INSERT INTO K (name, note) VALUES ('a', 1), ('b', 0);", 1, "('b', 0)", `${check} Betroffen ist die Wertezeile ('b', 0).`],
    ["INSERT OR ROLLBACK INTO K (name) VALUES\n('a'),\n(NULL)\nON CONFLICT DO NOTHING RETURNING k;", 3, '(NULL)', `${pflicht} Betroffen ist die Wertezeile (NULL).`],
    ["INSERT INTO K (name)\nVALUES (NULL);", 2, '(NULL)', pflicht],
    ['INSERT INTO K (note) VALUES (1), (2);', 1, '(note)', `${pflicht} Die Spalte name fehlt in der Spaltenliste.`],
    ["INSERT INTO K VALUES\n(7, 'a', 1, NULL),\n('x', 'b', 1, NULL);", 3, "('x', 'b', 1, NULL)", "Der Wert hat den falschen Datentyp. Eine Spalte INTEGER PRIMARY KEY nimmt nur ganze Zahlen auf. Betroffen ist die Wertezeile ('x', 'b', 1, NULL)."],
    ["INSERT INTO K (name, u) VALUES\n('a', 'x' || 'y'),\n('b', 'xy');", 3, "('b', 'xy')", "Den Wert in K.u gibt es schon, er muss eindeutig (UNIQUE) sein. Betroffen ist die Wertezeile ('b', 'xy')."],
  ]) {
    assert.deepEqual(gescheitert(db, sql), [zeile, wort, text], sql);
    assert.equal(stand(), leer, sql);
    assert.throws(() => db.run('COMMIT'), /no transaction/, sql);
  }
  // In einer eigenen Transaktion bleibt das vorher Eingefügte stehen
  assert.equal(gescheitert(db, "BEGIN;\nINSERT INTO K (name) VALUES ('z');\nINSERT INTO K (name) VALUES\n('a'),\n(NULL);")[0], 5);
  db.run('COMMIT');
  assert.deepEqual(db.exec('SELECT name FROM K')[0].values, [['z']]);
  // Auch in langen Listen
  assert.equal(gescheitert(db, `INSERT INTO K (name, note) VALUES\n${Array.from({ length: 900 }, (_, i) => (i === 776 ? "('x', -1)" : "('y', 1)")).join(',\n')};`)[0], 778);
});

test('Falsche Anzahl Werte: die richtige Wertezeile mit erwarteter und gefundener Anzahl', async () => {
  const db = await schule();
  for (const [sql, zeile, wort, text] of [
    ["INSERT INTO Kurs VALUES\n(10, 'a'),\n(11),\n(12, 'c')", 3, '(11)', 'Die Wertezeile (11) hat 1 Wert, erwartet sind 2 (k_id, name).'],
    ["INSERT INTO Kurs (k_id, name) VALUES\n(10),\n(11, 'b')", 2, '(10)', 'Die Wertezeile (10) hat 1 Wert, erwartet sind 2 (k_id, name).'],
    ["INSERT INTO Kurs (name) VALUES\n('a'),\n('b', 2)", 3, "('b', 2)", "Die Wertezeile ('b', 2) hat 2 Werte, erwartet ist 1 (name)."],
    ["INSERT INTO Kurs (k_id, name) VALUES\n(10, 'a', 1),\n(11, 'b', 2)", 2, "(10, 'a', 1)", 'Zu 2 Spalten gehören 2 Werte, angegeben sind 3. Das gilt für jede Wertezeile.'],
    ['INSERT INTO Kurs VALUES\n(10),\n(11)', 2, '(10)', 'Die Tabelle Kurs hat 2 Spalten, angegeben ist 1 Wert. Das gilt für jede Wertezeile.'],
    ['INSERT INTO Kurs (k_id, name)\nVALUES (10)', 2, '(10)', 'Zu 2 Spalten gehören 2 Werte, angegeben ist 1.'],
    ['INSERT INTO Kursnote VALUES\n(3, 3, 1.0),\n(3, 4, 2,5)', 3, '2,5', '2,5 sieht nach einer Kommazahl aus. In SQL schreibt man 2.5, denn das Komma trennt zwei Werte.'],
    ['SELECT * FROM (VALUES (1, 2),\n(3))', 2, '(3)', 'Die Wertezeile (3) hat 1 Wert, die erste hat 2. Alle brauchen gleich viele Werte.'],
    ['INSERT INTO Nichts VALUES (1),\n(2, 3)', 2, '(2, 3)', 'Die Wertezeile (2, 3) hat 2 Werte, die erste hat 1. Alle brauchen gleich viele Werte.'],
    ["INSERT INTO Kurs AS x (name) VALUES\n('a'),\n('b', 2)", 3, "('b', 2)", "Die Wertezeile ('b', 2) hat 2 Werte, erwartet ist 1 (name)."],
    ["UPDATE Kurs SET (k_id, name) = (1, 'a', 3)", 1, '', 'Zu 2 Spalten gehören 2 Werte, angegeben sind 3.'],
  ]) assert.deepEqual(gescheitert(db, sql), [zeile, wort, text], sql);
  db.close();
});

test('Eine Wertezeile wird nur beschuldigt, wenn sie sicher die Ursache ist', async () => {
  const skript = "CREATE TABLE K (k INTEGER PRIMARY KEY, name TEXT NOT NULL, u TEXT UNIQUE); CREATE TABLE P (n TEXT); CREATE TABLE L (n TEXT UNIQUE); INSERT INTO P VALUES ('z'); CREATE TRIGGER g AFTER INSERT ON P BEGIN INSERT INTO L VALUES (NEW.n); END; INSERT INTO L VALUES ('q');";
  const pflicht = 'K.name ist ein Pflichtfeld (NOT NULL) und darf nicht leer (NULL) bleiben.', doppelt = 'Den Wert in K.u gibt es schon, er muss eindeutig (UNIQUE) sein.';
  for (const [sql, erwartet] of [
    // Der Fehler kommt aus dem SELECT hinter den Wertezeilen
    ["INSERT INTO K (name) VALUES\n('a'),\n('b')\nUNION ALL SELECT NULL;", [1, '', pflicht]],
    // OR FAIL lässt die Datensätze davor stehen: In der Tabelle steht dann, was eben erst hineinkam
    ["INSERT OR FAIL INTO K (name, u) VALUES\n('a', 'p'),\n('b', 'q'),\n('c', 'p');", [1, '', doppelt]],
    // Der erste Datensatz wird wegen ON CONFLICT übergangen, erst der zweite scheitert
    ["INSERT INTO K (k, name, u) VALUES (1, 'a', 'x');\nINSERT INTO K (k, name, u) VALUES\n(1, 'b', 'x'),\n(2, 'c', 'x')\nON CONFLICT(k) DO NOTHING;", [4, "(2, 'c', 'x')", `${doppelt} Betroffen ist die Wertezeile (2, 'c', 'x').`]],
    // Doppelt ist der Wert in der Tabelle, in die der Trigger schreibt, nicht in P
    ["INSERT INTO P (n) VALUES\n('z'),\n('q');", [3, "('q')", "Den Wert in L.n gibt es schon, er muss eindeutig (UNIQUE) sein. Betroffen ist die Wertezeile ('q')."]],
  ]) {
    const db = await auf({ skript });
    assert.deepEqual(gescheitert(db, sql), erwartet, sql);
    db.close();
  }
});

test('Treffer und Änderungen heißen Datensatz, Zeile meint nur Quelltext und CSV-Datei', async () => {
  const skript = 'CREATE TABLE P (n TEXT, w INTEGER); INSERT INTO P VALUES (\'a\', 3), (\'b\', 1), (\'c\', 2)';
  const p = async (sql, spec) => (await M.pruefe({ skript, sql }, spec, wasm))[0].text, e = { ergebnis: 'SELECT n FROM P ORDER BY w', reihenfolge: 'ja' };
  assert.equal(await p('SELECT n FROM P ORDER BY w', e), 'Das Ergebnis stimmt (3 Datensätze).');
  assert.match(await p('SELECT n FROM P', e), /^Die Datensätze stimmen, aber die Reihenfolge noch nicht\./);
  assert.match(await p('SELECT n FROM P WHERE w = 1', e), /^Das Ergebnis stimmt noch nicht: 1 Datensatz statt 3\./);
  assert.equal(await p('SELECT n FROM P WHERE w = 1', { ergebnis: 'SELECT n FROM P WHERE w = 1' }), 'Das Ergebnis stimmt (1 Datensatz).');
  const { bericht } = await import('../apps/daten/bericht.js');
  const blatt = await bericht({ name: 'V', skript: `CREATE TABLE Z (i INTEGER); INSERT INTO Z VALUES ${Array.from({ length: 60 }, (_, i) => `(${i})`).join(',')}`, sql: 'SELECT * FROM Z' }, null, wasm);
  assert.ok(blatt.includes('Gezeigt sind 40 von 60 Datensätzen.'));
  // Die Ergebnisanzeige braucht den Browser: hier nur die Formulierungen im Quelltext
  assert.doesNotMatch(readFileSync(new URL('../apps/daten/ansicht.js', import.meta.url), 'utf8'), /'Zeilen?'|Zeilen betroffen|\d Zeilen/);
});
