// Aufgaben aus dem Kurs (inhalt/) mit den Apps gelöst und mit den dort angegebenen Ergebnissen verglichen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import * as A from '../apps/automaten/modell.js';
import * as L from '../apps/logik/modell.js';
import { liesJava } from '../apps/logik/lsim.js';
import { Netz } from '../apps/netz/modell.js';
import { ausFilius, ausZip } from '../apps/netz/fls.js';
import { fuehreAus as terminal } from '../apps/netz/terminal.js';
import * as D from '../apps/daten/modell.js';
const I = new URL('../../inhalt/', import.meta.url), datei = (p) => readFile(new URL(p, I)), text = (p) => readFile(new URL(p, I), 'utf8');
const rein = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const wasm = await readFile(new URL('../vendor/sqlite/sqlite.wasm', import.meta.url));

// ---------------------------------------------------------------- Automaten (LB 6)
const bau = (typ, start, ende, kanten, mehr = {}) => { const n = [...new Set([start, ...kanten.flatMap((k) => [k[0], k[1]])])]; return { typ, boden: '#', akz: 'end', ...mehr, zustaende: n.map((x, i) => ({ id: x, name: x, x: i * 100, y: 0, start: x === start, end: ende.includes(x), aus: '' })), kanten: kanten.map(([von, nach, t]) => ({ von, nach, text: t })) }; };
const nimmt = (a, ja, nein) => { for (const w of ja) assert.ok(A.akzeptiert(a, w), `${w || 'ε'} muss akzeptiert werden`); for (const w of nein) assert.ok(!A.akzeptiert(a, w), `${w || 'ε'} muss abgelehnt werden`); };
const gerade = bau('DEA', 'q0', ['q0'], [['q0', 'q1', 'a'], ['q0', 'q0', 'b'], ['q1', 'q0', 'a'], ['q1', 'q1', 'b']]);

test('6.7.3 DEA 1: Zustandsfolge und Entscheidung', () => {
  const a = bau('DEA', 'q0', ['q0'], [['q0', 'q2', '1'], ['q2', 'q0', '1'], ['q0', 'q1', '0'], ['q2', 'q1', '0'], ['q1', 'q2', '1'], ['q1', 'q1', '0']]);
  assert.equal(A.pruefeAufbau(a).length, 0); nimmt(a, ['01011', '', '11'], ['100111', '0']);
});
test('6.7.5 kein Teilwort 11: minimal mit drei Zuständen, wenn vollständig', () => {
  const n = A.neaZuDea(bau('NEA', 's', ['e'], [['s', 's', '0, 1'], ['s', 'm', '1'], ['m', 'e', '1'], ['e', 'e', '0, 1']])).automat ?? A.neaZuDea(bau('NEA', 's', ['e'], [['s', 's', '0, 1'], ['s', 'm', '1'], ['m', 'e', '1'], ['e', 'e', '0, 1']]));
  const m = A.minimiere(n).automat ?? A.minimiere(n); assert.equal(m.zustaende.length, 3);
});
test('6.7.7, 6.7.8 Anzahl der a', () => {
  nimmt(gerade, ['', 'aa', 'bab' + 'a', 'bb'], ['a', 'aba' + 'a']);
  nimmt(bau('DEA', 'r0', ['r0'], [['r0', 'r1', 'a'], ['r1', 'r2', 'a'], ['r2', 'r0', 'a'], ['r0', 'r0', 'b'], ['r1', 'r1', 'b'], ['r2', 'r2', 'b']]), ['', 'baaab'], ['a', 'abaaba']);
});
test('6.8.1 Fangzustand ergänzen', () => { const a = bau('DEA', 'q0', ['q1'], [['q0', 'q1', 'a'], ['q1', 'q1', 'a, b']]); assert.ok(A.vervollstaendige(a).ergaenzt >= 1); nimmt(a, ['a', 'ab', 'aaab'], ['', 'b', 'ba', 'bbb']); });
test('6.10 Potenzmengenkonstruktion: vorletztes Zeichen A', () => {
  const r = A.neaZuDea(bau('NEA', 'S0', ['S2'], [['S0', 'S0', 'A, B'], ['S0', 'S1', 'A'], ['S1', 'S2', 'A, B']])), a = r.automat ?? r;
  assert.equal(a.zustaende.length, 4); assert.equal(a.zustaende.filter((z) => z.end).length, 2); nimmt(a, ['AA', 'AB', 'BAA'], ['BA', 'ABBA']);
});
test('6.9.6 drittletztes Zeichen 1: der DEA braucht 8 Zustände', () => { const n = bau('NEA', 'a', ['d'], [['a', 'a', '0, 1'], ['a', 'b', '1'], ['b', 'c', '0, 1'], ['c', 'd', '0, 1']]); nimmt(n, ['0100', '111', '0110'], ['1001']); const d = A.neaZuDea(n), m = A.minimiere(d.automat ?? d); assert.equal((m.automat ?? m).zustaende.length, 8); });
test('6.9.8 ε-NEA auswerten: (ab)*|c', () => { const n = bau('NEA', 'q0', ['q1', 'q4'], [['q0', 'q1', 'ε'], ['q0', 'q3', 'ε'], ['q1', 'q2', 'a'], ['q2', 'q1', 'b'], ['q3', 'q4', 'c']]); nimmt(n, ['', 'abab', 'c'], ['abc']); assert.ok(A.vergleiche(n, A.regexZuNea('(ab)*|c')).gleich); });
test('6.9.5 und 6.9.9 Kellerautomaten', () => {
  nimmt(bau('DKA', 'q0', ['q2'], [['q0', 'q0', 'a,#:A#; a,A:AA'], ['q0', 'q1', 'b,A:ε'], ['q1', 'q1', 'b,A:ε'], ['q1', 'q2', 'ε,#:#']]), ['ab', 'aaabbb'], ['', 'aab', 'abb', 'ba']);
  nimmt(bau('DKA', 'q0', ['qf'], [['q0', 'q0', 'a,#:A#; a,A:AA; a,B:AB; b,#:B#; b,A:BA; b,B:BB'], ['q0', 'q1', 'c,#:#; c,A:A; c,B:B'], ['q1', 'q1', 'a,A:ε; b,B:ε'], ['q1', 'qf', 'ε,#:#']]), ['abcba', 'c'], ['abcab', 'abc']);
});
test('6.11 Automat und Grammatik', () => {
  const g = A.lieseGrammatik('S -> aS | bA\nA -> bA | b'), n = A.grammatikZuNea(g); assert.equal(A.chomsky(g).typ, 3); assert.ok(A.vergleiche(n.automat ?? n, A.regexZuNea('a*bbb*')).gleich);
  const abb = bau('DEA', 'S', ['A'], [['S', 'B', 'b'], ['S', 'A', 'a'], ['B', 'A', 'a'], ['A', 'B', 'b'], ['B', 'B', 'b'], ['A', 'A', 'a']]), t = A.automatZuGrammatik(abb), zurueck = A.grammatikZuNea(A.lieseGrammatik(t.text ?? t));
  assert.ok(A.vergleiche(zurueck.automat ?? zurueck, abb).gleich);
});
test('6.3.5 und 6.3.6 Grammatiken', () => {
  const g = A.lieseGrammatik('Raum -> Gebaeude "-" Etage Ziffer Ziffer\nGebaeude -> "A" | "B" | "C"\nEtage -> "0" | "1" | "2" | "3"\nZiffer -> "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"');
  assert.deepEqual(['B-305', 'A-41', 'D-112', 'C-099'].map((w) => !!A.erzeugt(g, w)), [true, false, false, true]);
  const e = A.lieseGrammatik('bezeichner = buchstabe, { buchstabe | ziffer } ;\nbuchstabe = "a" | "b" ;\nziffer = "0" | "1" ;');
  assert.deepEqual(['a', 'ab01', '0a', ''].map((w) => !!A.erzeugt(e, w)), [true, true, false, false]);
  const b = A.lieseGrammatik('ausweis   = buchstabe, [ "-" ], ziffer, { ziffer } ;\nbuchstabe = "A" | "B" ;\nziffer = "0" | "1" ;');
  assert.deepEqual(['A-01', 'B1', 'A-', 'A--1'].map((w) => !!A.erzeugt(b, w)), [true, true, false, false]);
  const l = A.lieseGrammatik('<liste> ::= "[" "]" | "[" <e> "]"\n<e> ::= "1" | "1" "," <e>'); assert.deepEqual(['[]', '[1,1]', '[1,]'].map((w) => !!A.erzeugt(l, w)), [true, true, false]);
  const k = A.lieseGrammatik("S' -> aB | ε\naB -> ab"); assert.equal(k.start, "S'"); assert.ok(A.erzeugt(k, 'ab'));
  assert.deepEqual(A.beispielwoerter(A.lieseGrammatik('S -> aSb | ε'), 3).map((w) => (w === A.EPS ? '' : w)), ['', 'ab', 'aabb']);
});

// ---------------------------------------------------------------- Logik (LB 1)
const spalte = (s, n = 0) => L.tabelle(s).zeilen.map((z) => +z.aus[n]).join('');
test('3.2 Schaltungsanalyse', () => {
  assert.equal(spalte(L.ausFormeln('f = (¬A ∧ B) ∨ (A ∧ ¬B)')), '0110');
  assert.equal(spalte(L.ausFormeln('f = (A ∨ B) ∧ ¬(B ∨ C)')), '00001000');
  assert.equal(spalte(L.ausFormeln('f = (¬A ∧ B) ∨ (A ∧ C)')), '00110101');
});
test('3.3, 3.6, 3.7, 3.8 Synthese', () => {
  assert.equal(spalte(L.ausFormeln('f = G ∨ (S ∧ T)')), '00011111');
  const v = L.ausFormeln('S = A ⊕ B ⊕ C; Ü = (A ∧ B) ∨ ((A ⊕ B) ∧ C)'), t = L.tabelle(v), iS = t.ausNamen.indexOf('S'), iU = t.ausNamen.indexOf('Ü');
  for (const z of t.zeilen) assert.equal(2 * z.aus[iU] + +z.aus[iS], z.ein.filter(Boolean).length);
});
test('raetsel.lsim aus LogicSim öffnen', async () => {
  const s = L.ausLogicSim(liesJava(rein(await datei('lb1-technische-informatik/material/raetsel.lsim')))), plan = s.schaltung; assert.ok(plan.teile.length > 3); const t = L.tabelle(plan); assert.ok(!t.fehler, t.fehler); assert.ok(t.zeilen.length >= 2);
});

// ---------------------------------------------------------------- Netze (LB 7)
const fls = async (n) => { const b = await datei(`lb7-rechnernetze/material/${n}.fls`), r = ausFilius(await ausZip(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), /konfiguration\.xml$/)); return r.plan; };
async function laufend(plan) { const n = new Netz(plan); n.start(); await n.laeuft(n.schlaf(300 * n.hopZeit)); return n; }
const zeile = async (n, g, z) => { let t = ''; await n.laeuft(terminal(n, g, z, (x) => { t += x + '\n'; })); return t; };
test('7.13.1 Einzelnetz, dann zwei Netze mit Vermittlungsrechner', async () => {
  const plan = await fls('ip-adressen'); let n = await laufend(structuredClone(plan)); assert.ok((await n.laeuft(n.ping(n.nachName('192.168.0.10'), '192.168.0.11'))).ok);
  const p = structuredClone(plan); p.knoten.find((k) => k.nics?.[0]?.ip === '192.168.0.11').nics[0].ip = '192.168.1.20'; n = await laufend(p); assert.ok(!(await n.laeuft(n.ping(n.nachName('192.168.0.10'), '192.168.1.20'))).ok);
  const g = await fls('gateway'); n = await laufend(structuredClone(g)); assert.ok((await n.laeuft(n.ping(n.nachName('192.168.0.10'), '192.168.1.20'))).ok);
  const f = structuredClone(g); f.knoten.find((k) => k.nics?.length === 1 && k.nics[0].ip === '192.168.0.10').gateway = '192.168.1.1'; n = await laufend(f); assert.ok(!(await n.laeuft(n.ping(n.nachName('192.168.0.10'), '192.168.1.20'))).ok);
});
test('7.15.1 DHCP: vier Nachrichten, zweites Notebook', async () => {
  const p = await fls('dhcp'), n = await laufend(p), nb = p.knoten.filter((k) => k.dhcp); assert.ok(nb.length >= 2);
  const g = n.nachName(nb[0].name); assert.equal(g.dhcpStatus, 'ok'); const c = await zeile(n, g, 'ipconfig'); assert.match(c, /192\.168\.0\.\d+/);
});
test('7.16.1 DNS und Web: gdp.de', async () => {
  const p = await fls('dns_web'), n = await laufend(p), g = p.knoten.filter((k) => k.dhcp).map((k) => n.nachName(k.name)); assert.ok(g.length);
  for (const x of g) { const r = await n.laeuft(n.hole(x, 'gdp.de')); assert.equal(r.status, 200, `${x.name}: ${r.fehler}`); }
});
test('netz_fehlersuche.fls und client-server.fls öffnen', async () => { for (const d of ['netz_fehlersuche', 'client-server']) assert.ok((await fls(d)).knoten.length > 1); });

// ---------------------------------------------------------------- Datenbanken (LB 9)
const db = async (n) => D.oeffne({ skript: await text(`lb9-datenmanagement/material/${n}.sql`) }, wasm);
const frag = (d, sql) => { const r = D.fuehreAus(d, sql).at(-1); assert.ok(!r.fehler, r.fehler); return r.zeilen; };
test('1.20 Freizeitpark: Ergebnisse wie auf der Seite', async () => {
  const d = await db('freizeitpark'), eins = (s) => frag(d, s).map((z) => z[0]);
  assert.deepEqual(eins('SELECT attraction_id FROM attractions WHERE suitable_for_children = 1'), [1, 2, 3, 4]);
  assert.deepEqual(eins("SELECT show_name FROM shows WHERE show_time LIKE '2024-08%'"), ['Feuerwerk Show', 'Zaubershow', 'Akrobatik-Show', 'Parade', 'Comedy Show']);
  assert.deepEqual(eins('SELECT attraction_name FROM attractions WHERE annual_visitors > 1000'), ['Achterbahn', 'Wasserpark', 'Freefall Tower']);
  assert.deepEqual(eins("SELECT COUNT(DISTINCT visitor_id) FROM tickets WHERE ticket_type = 'VIP'"), [2]);
  assert.deepEqual(frag(d, 'SELECT MIN(year_of_birth), MAX(year_of_birth) FROM visitors'), [[1993, 2009]]);
  assert.deepEqual(eins('SELECT MAX(price) FROM tickets'), [50]); assert.deepEqual(eins('SELECT AVG(daily_visitors) FROM shows'), [230]);
  assert.deepEqual(eins("SELECT SUM(price) FROM tickets WHERE ticket_type = 'VIP'"), [100]);
  assert.deepEqual(frag(d, 'SELECT difficulty_level, COUNT(*) FROM attractions GROUP BY difficulty_level'), [['Leicht', 2], ['Mittel', 2], ['Schwer', 1]]);
  assert.deepEqual(frag(d, 'SELECT name, attraction_name FROM bookings JOIN visitors USING (visitor_id) JOIN attractions USING (attraction_id)').length, 5);
  assert.deepEqual(eins('SELECT show_name FROM shows JOIN bookings USING (show_id) GROUP BY show_name ORDER BY show_name'), ['Akrobatik-Show', 'Comedy Show', 'Feuerwerk Show', 'Parade', 'Zaubershow']);
});
test('1.11.1 Sportverein anlegen, 1.8 Einfügen und Ändern', async () => {
  const d = await D.oeffne({}, wasm); frag2(d, 'CREATE TABLE Trainingsgruppen (TrainingsgruppeID INTEGER PRIMARY KEY, Bezeichnung TEXT, Trainer TEXT); CREATE TABLE Mitglieder (MitgliedID INTEGER PRIMARY KEY, Name TEXT, TrainingsgruppeID INTEGER, FOREIGN KEY (TrainingsgruppeID) REFERENCES Trainingsgruppen (TrainingsgruppeID)); INSERT INTO Trainingsgruppen VALUES (1, \'A\', \'B\')');
  assert.match(D.erklaere(D.fuehreAus(d, "INSERT INTO Mitglieder VALUES (1, 'X', 99)")[0].fehler, d), /Fremdschlüssel/);
  const k = await db('kurs'); frag2(k, "INSERT INTO Kurs VALUES (6, 'Informatik'); UPDATE Schueler SET name = 'Schulz' WHERE s_id = 3"); assert.deepEqual(frag(k, 'SELECT name FROM Schueler WHERE s_id = 3'), [['Schulz']]);
});
function frag2(d, sql) { for (const r of D.fuehreAus(d, sql)) assert.ok(!r.fehler, r.fehler); }
test('3.7 CSV-Dateien importieren und auswerten', async () => {
  const d = await D.oeffne({}, wasm); D.csvImport(d, 'Messwerte', await text('lb9-datenmanagement/notebooks/messwerte.csv')); const alle = frag(d, 'SELECT COUNT(*) FROM Messwerte')[0][0]; assert.ok(alle > 2);
  const s = await db('onlineshop_start'); D.csvImport(s, 'Bestellposition', await text('lb9-datenmanagement/material/bestellpositionen.csv')); assert.ok(frag(s, 'SELECT COUNT(*) FROM Bestellposition')[0][0] > 0);
});
test('Alle SQL-Skripte und die Bankraub-Datenbank öffnen', async () => {
  for (const f of (await readdir(new URL('lb9-datenmanagement/material/', I))).filter((x) => x.endsWith('.sql'))) { const d = await D.oeffne({}, wasm), r = D.fuehreAus(d, await text('lb9-datenmanagement/material/' + f)).find((x) => x.fehler); assert.ok(!r, `${f}: ${r?.fehler}`); assert.ok(D.struktur(d).length, f); }
  const b = await D.oeffne({ db: D.zuBase64(new Uint8Array(await datei('lb9-datenmanagement/material/05_SQL_Bankraub.sqlite'))) }, wasm); assert.ok(D.struktur(b).length > 1);
});
