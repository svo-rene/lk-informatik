import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../apps/rechner/modell.js';
import { BEISPIELE } from '../apps/rechner/beispiele.js';
const z = (q, m = 'klein', ein = []) => { const u = M.uebersetze(q, m); assert.deepEqual(u.fehler, [], q); return M.lauf(M.starte(u.speicher, m, ein)); }, aus = (p) => p.aus.map((x) => M.alsZahl(x, p.m)), f1 = (q, m = 'klein') => M.uebersetze(q, m).fehler[0]?.text ?? '';

test('Das Additionsprogramm aus dem Kurs: Bitmuster und Ablauf', () => {
  const u = M.uebersetze(BEISPIELE[0].stand.quelle, 'klein'); assert.deepEqual(u.speicher.slice(0, 5).map((x) => M.alsBits(x, 'klein')), ['001 01010', '011 01011', '010 01100', '111 00000', '000 00000']); assert.equal(M.alsBits(u.speicher[10], 'klein'), '000 00111');
  const p = z(BEISPIELE[0].stand.quelle); assert.deepEqual(p.protokoll.map((x) => [x.zyklus, x.bz, x.befehl, x.akku]), [[1, 0, 'LOAD 10', 7], [2, 1, 'ADD 11', 12], [3, 2, 'STORE 12', 12], [4, 3, 'OUT', 12], [5, 4, 'HLT', 12]]); assert.equal(p.speicher[12], 12); assert.equal(p.zyklus, 5);
});
test('Bitmuster direkt als Programm, Hin und Zurück', () => { const p = z('001 10100\n011 10100\n111 00000\n000 00000\n20: 21'); assert.deepEqual(aus(p), [42]); for (const m of ['klein', 'gross']) for (const [i, [n, mit]] of M.BEFEHLE[m].entries()) { const t = mit ? `${n} 17` : n, u = M.uebersetze(t, m); assert.deepEqual(u.fehler, []); assert.equal(M.entschluessle(u.speicher[0], m).text, t); void i; } assert.equal(M.entschluessle(M.uebersetze('ADD #7', 'gross').speicher[0], 'gross').text, 'ADD #7'); assert.equal(M.entschluessle(M.uebersetze('LOAD (9)', 'gross').speicher[0], 'gross').text, 'LOAD (9)'); });
test('Leas Programm: 100 verdreifacht läuft über', () => { const p = z('LOAD 20\nADD 20\nADD 20\nSTORE 21\nOUT\nHLT\n20: 100'); assert.equal(p.aus[0], 44); assert.equal(p.protokoll.filter((x) => x.sonst === 'Überlauf').length, 1); });
test('Alle Beispiele liefern das Richtige', () => { const soll = [[12], [5, 4, 3, 2, 1], [24], [30], [75], [12], [22]]; BEISPIELE.forEach((b, i) => assert.deepEqual(aus(z(b.stand.quelle, b.stand.modell, M.liesEingaben(b.stand.eingaben))), soll[i], b.titel)); });
test('Großer Rechner: jeder Rechenbefehl', () => { const r = (op, a, b) => aus(z(`LOAD a\n${op} b\nOUT\nHLT\na: ${a}\nb: ${b}`, 'gross'))[0]; for (const [op, a, b, e] of [['ADD', 1000, 234, 1234], ['SUB', 5, 9, -4], ['MUL', -12, 12, -144], ['DIV', -17, 5, -3], ['MOD', 17, 5, 2], ['AND', 12, 10, 8], ['OR', 12, 10, 14], ['XOR', 12, 10, 6], ['SHL', 3, 4, 48], ['SHR', 48, 4, 3], ['MUL', 300, 300, 24464]]) assert.equal(r(op, a, b), e, op); assert.deepEqual(aus(z('LOAD #5\nNOT\nOUT\nHLT', 'gross')), [-6]); assert.deepEqual(aus(z('LOAD #7\nSTORE (z)\nLOAD 50\nOUT\nHLT\nz: 50', 'gross')), [7]); assert.match(z('LOAD #1\nDIV 9\nHLT', 'gross').fehler, /Durch 0/); });
test('Fehler im Quelltext', () => { assert.match(f1('LOAD'), /fehlt die Adresse/); assert.match(f1('LOD 5'), /gibt es nicht/); assert.match(f1('LOAD 32'), /0 bis 31/); assert.match(f1('MUL 3'), /nur der große/); assert.match(f1('ADD #3'), /nur der große/); assert.match(f1('300'), /passt nicht in 8 Bit/); assert.match(f1('JMP los'), /Sprungmarke los gibt es nicht/); assert.match(f1('LOAD los'), /Namen los gibt es nicht/); assert.match(f1('los: OUT\nlos: HLT'), /gibt es schon/); assert.match(f1('0: OUT\n0: HLT'), /schon belegt/); assert.match(f1('OUT 3'), /keine Adresse/); assert.match(f1('STORE #3', 'gross'), /muss eine Zelle/); assert.match(f1('OUT\n'.repeat(33)), /passt nicht in 32/); });
test('Schritte, Warten, Endlosschleife, Lauf über das Ende hinaus', () => { let p = M.starte(M.uebersetze('IN\nOUT\nHLT', 'gross').speicher, 'gross'); M.befehl(p); assert.ok(p.wartet && !p.halt); p.ein.push(9); M.lauf(p); assert.deepEqual(aus(p), [9]); assert.ok(p.halt && !p.fehler); assert.match(z('los: JMP los').fehler, /kein Ende/); assert.match(z(Array(32).fill('OUT').join('\n')).fehler, /Fehlt HLT/); p = M.starte(M.uebersetze('LOAD 3\nHLT\n3: -5', 'klein').speicher, 'klein'); assert.deepEqual([0, 1, 2, 3].map(() => { M.schritt(p); return [p.phase, p.akku]; }), [[1, 0], [2, 0], [3, 0], [0, 251]]); });
test('Prüfen und Bericht', async () => {
  const q = BEISPIELE[2].stand; assert.ok(M.pruefe(q, { rechner: 'klein', befehle: 'JZ, SUB', test: 'zelle 11=5, zelle 12=3 -> 15\nzelle 11=9, zelle 12=0 -> 0', hoechstens: '20' }).every((x) => x.ok), JSON.stringify(M.pruefe(q, { test: 'zelle 11=5, zelle 12=3 -> 15' }))); assert.ok(M.pruefe(BEISPIELE[3].stand, { test: '5 2 -> 5\n2 5 -> 5\n-3 -8 -> -3' }).every((x) => x.ok)); assert.ok(!M.pruefe(BEISPIELE[3].stand, { test: '5 2 -> 2' })[0].ok); assert.ok(!M.pruefe({}, { ausgabe: '3' })[0].ok); assert.ok(M.pruefe(BEISPIELE[0].stand, { zelle: '12=12', ohne: 'JMP' }).every((x) => x.ok));
  const { bericht } = await import('../apps/rechner/bericht.js'); for (const b of BEISPIELE) { const t = bericht({ ...M.leer(), ...b.stand }); assert.ok(/Ausgabe/.test(t) && !/undefined|NaN/.test(t)); } assert.equal(bericht(M.leer()), '');
});
test('Übertrag (ohne Vorzeichen) und Überlauf (mit Vorzeichen) werden getrennt gemeldet', () => {
  const art = (a, op, b) => z(`LOAD 20\n${op} 21\nHLT\n20: ${a}\n21: ${b}`).protokoll[1].sonst; assert.deepEqual([art(254, 'ADD', 2), art(100, 'ADD', 100), art(200, 'ADD', 100), art(128, 'ADD', 128), art(2, 'SUB', 5), art(3, 'ADD', 4)], ['Übertrag', 'Überlauf', 'Übertrag', 'Übertrag, Überlauf', 'Übertrag', '']);
  const p = M.starte(M.uebersetze('LOAD 20\nADD 21\nHLT\n20: 254\n21: 2', 'klein').speicher, 'klein', [], 'ohne'); M.befehl(p); M.schritt(p); M.schritt(p); M.schritt(p); assert.match(p.text, /rechnet 254 \+ 2 = 0\. Übertrag: Ohne Vorzeichen ist das 254 \+ 2 = 256, außerhalb von 0 bis 255\.$/);
});
test('Die gewählte Anzeige gilt auch für Text und Ablauf', () => {
  const p = M.starte(M.uebersetze('LOAD 10\nOUT\nJN 0\nHLT\n10: 252', 'gross').speicher, 'gross', [], 'ohne'); M.lauf(p, 3); assert.equal(p.protokoll[1].sonst, 'Ausgabe: 252'); assert.equal(M.zeige(0x0102, 'gross', 'bin'), '00000001 00000010'); assert.equal(M.zeige(5, 'klein', 'bin'), '00000101');
});
test('Nach der Endlos-Warnung geht es mit Schritten weiter, der Ablauf behält die letzten 2000', () => {
  const p = z('los: JMP los'); assert.match(p.fehler, /kein Ende/); M.schritt(p); assert.equal(p.fehler, ''); assert.equal(p.protokoll.length, 2000); assert.equal(p.protokoll.at(-1).zyklus, p.zyklus - 1);
});
test('Eingaben: langes Minus zählt, zu große Werte halten mit Meldung an', () => {
  assert.deepEqual(M.liesEingaben('−4, 7'), [-4, 7]); assert.equal(M.eingabeFehler('5 -', 'gross'), ''); assert.match(M.eingabeFehler('abc', 'gross'), /keine ganze Zahl/); assert.match(M.eingabeFehler('70000', 'gross'), /70000 passt nicht in 16 Bit/);
  const p = z('IN\nOUT\nHLT', 'gross', [70000]); assert.match(p.fehler, /70000 passt nicht in 16 Bit/); assert.deepEqual(p.aus, []); assert.equal(p.gelesen, 1);
});
test('Acht bzw. sechzehn Nullen und Einsen sind ein Bitmuster', () => { assert.equal(M.uebersetze('10: 00000111', 'klein').speicher[10], 7); assert.equal(M.uebersetze('10: 101', 'klein').speicher[10], 101); assert.equal(M.uebersetze('10: 0000000000000111', 'gross').speicher[10], 7); assert.deepEqual(aus(z('00101010\n11100000\n10: 9')), [9]); });
test('Die .asm-Datei merkt sich den Rechner', async () => {
  const D = await import('../apps/rechner/dateien.js'), s = { modell: 'gross', quelle: 'LOAD 10\nADD 10\nOUT\nHLT\n10: 100\n' }, datei = D.formate(s)[0].mach(), neu = (await D.lies(new Blob([datei]), {})).stand;
  assert.equal(neu.modell, 'gross'); assert.equal(neu.quelle, s.quelle); assert.equal(D.formate(neu)[0].mach(), datei); assert.equal((await D.lies(new Blob(['OUT\nHLT']), {})).stand.modell, 'klein');
});
test('Fachbegriffe im Befehlszyklus: Dekodieren, Von-Neumann-Zyklus', () => {
  assert.deepEqual(M.PHASEN, ['Holen', 'Dekodieren', 'Ausführen', 'Zurückschreiben']);
  const p = M.starte(M.uebersetze('OUT\nHLT', 'klein').speicher, 'klein'); assert.match(p.text, /Von-Neumann-Zyklus/); M.schritt(p); M.schritt(p); assert.match(p.text, /^Dekodieren: OUT/);
});
test('Meldungen zum Quelltext nennen die wahre Ursache', () => {
  for (const [q, soll, m] of [['loop LOAD 10', /fehlt der Doppelpunkt: loop: LOAD 10/], ['zahl 5', /fehlt der Doppelpunkt: zahl: 5/], ['10 7', /Zellennummer fehlt der Doppelpunkt: 10: 7/], ['10 = 5', /Doppelpunkt: 10: 5/],
    ['# Start', /Kommentare beginnen hier mit ;/], ['-- Start', /mit ;/], ['REM Start', /mit ;/], ['LOAD 10 OUT HLT', /eigene Zeile/], ['OUT HLT', /eigene Zeile/], ['LOAD10', /Zwischen LOAD und 10 fehlt ein Leerzeichen/], ['LOAD: 10', /kein Doppelpunkt: LOAD 10/],
    ['ADD #', /Hinter # fehlt die Zahl/, 'gross'], ['ADD ( 5', /schließende Klammer fehlt/, 'gross'], ['ADD 5)', /öffnende Klammer fehlt/, 'gross'], ['ADD [5]', /runden Klammern/, 'gross'], ['LOAD „10“', /ohne Anführungszeichen/, 'gross'],
    ['mein-name: HLT', /steht „-“/], ['1a: HLT', /beginnt mit einer Ziffer/], ['mein name: HLT', /keine Leerzeichen/], ['LOD 5', /Meinst du LOAD\?/], ['STOER 5', /Meinst du STORE\?/], ['10: −5', /typografisches Minuszeichen/], ['LOAD\u200b 10', /unsichtbares Zeichen/], ['foo', /^Den Befehl foo gibt es nicht\.$/]])
    assert.match(f1(q, m ?? 'klein'), soll, q);
  assert.equal(M.uebersetze('LOAD 10 OUT HLT', 'klein').fehler.length, 1); assert.equal(M.uebersetze('LOAD: 10', 'klein').fehler.length, 1);
});
test('Richtige Schreibweisen bleiben ohne Meldung', () => {
  for (const [q, m] of [['load 10\nout\nhlt\n10: 3'], ['Start: IN\nJZ ende\nOUT\nJMP Start\nende: HLT', 'gross'], ['LOAD 10 ; Kommentar mit „Gänsefüßchen“ – und Strich\nHLT // noch einer'], ['0:LOAD 10\n1 : OUT\n2: HLT'], ['schleife:\n  OUT\n  JMP schleife'], ['10: DAT 5\n11: DAT -3\n12: ?'], ['LOAD\u00a010\nHLT'], ['ADD #3\nLOAD (20)\nHLT', 'gross'], ['lade: LOAD 10\nJMP lade'], ['a:5\nb: -7']])
    assert.deepEqual(M.uebersetze(q, m || 'klein').fehler, [], q);
});
const lauf = (q, m = 'klein', ein = []) => { const u = M.uebersetze(q, m); assert.deepEqual(u.fehler, [], q); return M.lauf(M.starte(u.speicher, m, ein, 'dez', u), 3000); };
test('Daten werden ausgeführt: Meldung nennt die Ursache, richtige Programme bleiben still', async () => {
  assert.match(lauf('10: 5\nLOAD 10\nOUT\nHLT').warnung, /beginnt immer bei Zelle 0.*ab Zelle 11/); assert.match(lauf('LOAD a\nOUT\na: 5\nb: 3').warnung, /Zelle 2 enthält deinen Wert 5.*Fehlt HLT vor den Daten/); assert.match(lauf('a: 5\nLOAD a\nOUT\nHLT').warnung, /Daten hinter HLT/);
  const fs = await import('node:fs'), loesung = JSON.parse(/"quelle":("(?:[^"\\]|\\.)*")/.exec(fs.readFileSync(new URL('../aufgaben/mini-rechner.md', import.meta.url), 'utf8'))?.[1] ?? '"0: LOAD 10\\n1: OUT\\n2: SUB 11\\n3: JZ 5\\n4: JMP 1\\n5: HLT\\n10: 3\\n11: 1"');
  const richtig = [...BEISPIELE.map((b) => [b.stand.quelle, b.stand.modell, M.liesEingaben(b.stand.eingaben)]), [loesung], ['00101010\n11100000\n10: 9'], ['001 01010\n011 01011\n111 00000\n10: 1\n11: 2'], ['LOAD 10\nOUT\nHLT\n10: 3'], ['JMP start\na: 4\nstart: LOAD a\nOUT\nHLT'], ['LOAD 20\nSTORE 2\nHLT\nHLT\n20: 96', 'klein'], ['schleife: IN\nJZ ende\nOUT\nJMP schleife\nende: HLT', 'gross', [3, 2, 1, 0]], ['LOAD 10\nschleife: OUT\nSUB 11\nJNZ schleife\nHLT\n10: 100\n11: 1', 'gross'], ['LOAD a\nschleife: SUB b\nSTORE a\nJN ende\nJMP schleife\nende: OUT\nHLT\na: 9\nb: 2', 'gross']];
  for (const [q, m, ein] of richtig) { const p = lauf(q, m ?? 'klein', ein ?? []); assert.equal(p.warnung, '', q); assert.equal(p.endlos, '', q); assert.equal(p.fehler, '', q); }
});
test('Endlosschleifen werden nur gemeldet, wenn sie nachweislich nie enden; Division durch 0 nennt die Zeile', () => {
  assert.match(lauf('anfang: JMP anfang').fehler, /kein Ende.*hört nie auf \(Zeile 1\)/); assert.match(lauf('LOAD 10\nschleife: OUT\nJMP schleife\n10: 3').endlos, /Zeile 2 bis 3/);
  assert.equal(lauf('schleife: IN\nOUT\nJMP schleife', 'gross', [1, 1, 1]).endlos, '');
  { const u = M.uebersetze('start: IN\nOUT\nJMP start', 'gross'), p = M.starte(u.speicher, 'gross', [1], 'dez', u); for (let i = 0; i < 5; i++) { M.lauf(p, p.zyklus + 100); p.ein = [1]; } assert.equal(p.endlos, ''); } assert.equal(lauf('LOAD 10\nschleife: SUB 11\nJNZ schleife\nHLT\n10: 200\n11: 1', 'gross').endlos, '');
  assert.match(lauf('LOAD 10\nDIV 11\nHLT\n10: 3\n11: 0', 'gross').fehler, /^Zeile 2: Durch 0/);
});
test('Wert ändern und Eingaben', () => {
  for (const [t, m, soll] of [['abc', 'klein', /„abc“ ist keine ganze Zahl\. Möglich ist −128 bis 255/], ['3,5', 'klein', /keine ganze Zahl/], ['', 'klein', /Gib eine Zahl ein/], ['256', 'klein', /256 passt nicht in 8 Bit/], ['-129', 'klein', /−129 passt nicht/]]) assert.match(M.zellwert(t, m).fehler, soll, t);
  for (const [t, m, w] of [['5', 'klein', 5], ['−1', 'klein', 255], ['00000111', 'klein', 7], ['255', 'klein', 255], ['-32768', 'gross', 32768]]) assert.deepEqual(M.zellwert(t, m), { wert: w }, t);
  assert.match(M.eingabeHinweis('1,5'), /zwei Eingaben: 1 und 5/); assert.match(M.eingabeHinweis('- 5'), /Ich lese 5, nicht −5/); assert.match(M.eingabeHinweis('3 - 5'), /nicht −5/);
  for (const t of ['', '5', '4, 7', '3 5', '-3 -8', '−4, 7', '1,2,3', '5; 6', '5 -', '-', '12, -4']) assert.equal(M.eingabeHinweis(t), '', t);
});
test('Gegenprobe: keine Folgefehler und kein falscher Rat', () => {
  const alle = (q, m = 'gross') => M.uebersetze(q, m).fehler.map((f) => f.text);
  // die Sprungmarke einer Zeile mit falschem Zeichen gibt es trotzdem
  assert.deepEqual(alle('a: LOAD 10 – x\nJMP a', 'klein').length, 1); assert.deepEqual(alle('summe: LOAD 10 – x\nSTORE summe', 'klein').length, 1);
  // zwei Zahlen hinter der Zellennummer: nicht „fehlt der Doppelpunkt: 5: 7“
  assert.match(f1('10: 5 7'), /nur eine Zahl/); assert.match(f1('10 5'), /fehlt der Doppelpunkt: 10: 5/);
  // Kommentar ohne Strichpunkt
  for (const q of ['LOAD 10 (Zahl)', 'LOAD 10 hole die Zahl', "LOAD 10 hol's", 'LOAD 10 Zahl in den Akku', 'ADD (z) Zahl\nz: 3']) assert.match(f1(q, 'gross'), /Hinter der Adresse steht noch .*Kommentare beginnen hier mit ;/, q);
  assert.match(f1('OUT die Zahl in der Liste'), /OUT braucht keine Adresse.*mit ;/); assert.match(f1('LOAD 10 OUT HLT'), /eigene Zeile/); assert.match(f1('LOAD 10 STORE 11'), /eigene Zeile/); assert.match(f1('LOAD 10 OUT 5'), /eigene Zeile/); assert.match(f1('load 10 out hlt'), /eigene Zeile/);
  // ein Befehlswort als Name, das auch benutzt wird: nur ein Fehler, und der stimmt
  for (const q of ['ADD add\nHLT\nadd: 5', 'LOAD not\nHLT\nnot: DAT 3', 'JMP in\nin: HLT', 'LOAD\u00a0add\nHLT\nadd: 5']) { const l = alle(q); assert.equal(l.length, 1, q); assert.match(l[0], /ist ein Befehl\. Nimm einen anderen Namen/, q); }
  assert.match(f1('LOAD: 10'), /kein Doppelpunkt: LOAD 10/); assert.match(f1('ADD: summe\nHLT\nsumme: 5'), /kein Doppelpunkt: ADD summe/); assert.match(f1('DAT 5 7'), /Hinter DAT steht höchstens eine ganze Zahl/);
  for (const q of ['ADD # 5', 'LOAD ( 10 )', 'DAT 5', 'DAT']) assert.deepEqual(alle(q), [], q);
});
