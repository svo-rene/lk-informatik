// PDF: Jede App schreibt alles auf, was man auf dem Bild nicht sieht, und verträgt leere und fremde Inhalte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tab, quelltext, zeichnung } from '../js/blatt.js';
const hole = async (app) => ({ ...await import(`../apps/${app}/bericht.js`), ...await import(`../apps/${app}/beispiele.js`) });
const wasm = readFileSync(new URL('../vendor/sqlite/sqlite.wasm', import.meta.url));
/** Kein vergessener Wert und keine fremden Marken im Text */
const sauber = (t, was) => { assert.doesNotMatch(t.replace(/<div class="b-code[\s\S]*?<\/div><\/div>/g, ''), /undefined|NaN|\[object|<script/, was); return t; };
const zeigt = (t, ...l) => { for (const x of l) assert.ok(t.includes(x), x); };

test('Bausteine: Text wird geschützt, leere Tabellen fallen weg', () => {
  assert.equal(tab(['a'], []), ''); assert.match(tab(['a'], [['<b>'], [0], ['']]), /&lt;b&gt;.*<td>0<\/td>.*<td>–<\/td>/);
  assert.match(quelltext('a\n\n  b\n\n'), /<i>3<\/i><span> {2}b<\/span><\/div><\/div>$/); assert.equal(zeichnung(''), '');
});
test('Automaten: alle Beispiele, Tabelle wie in der App', async () => {
  const { bericht, BEISPIELE } = await hole('automaten'), voll = (s) => ({ grammatik: '', gwort: '', regex: '', rworte: '', ...s });
  const l = BEISPIELE.map((b) => { const s = voll(b.stand); s.automat ??= { typ: 'DEA', zustaende: [], kanten: [], boden: '#', akz: 'ende', wort: '' }; return sauber(bericht(s), b.titel); });
  zeigt(l[0], 'Übergangstabelle', 'Endzustände', '<svg'); zeigt(l[2], 'Kellerboden', 'neue Spitze'); zeigt(l[3], 'schreibt', 'Richtung'); zeigt(l[5], 'Grammatik'); zeigt(l[6], 'Regulärer Ausdruck');
  const s = voll(structuredClone(BEISPIELE[0].stand)); s.automat.wort = 'ab'; s.worte = 'ab\nε\nba'; const t = bericht(s);
  zeigt(t, '<td>ab</td><td>akzeptiert</td>', '<td>ε</td><td>abgelehnt</td>', '<td>ba</td><td>abgelehnt</td>'); assert.equal(t.split('<td>ab</td>').length, 2);
});
test('Netzwerke: Adressen, Dienste, Firewall, Weiterleitung und Dateien', async () => {
  const { bericht, BEISPIELE } = await hole('netz'); for (const b of BEISPIELE) sauber(bericht({ plan: b.plan() }), b.titel);
  const plan = BEISPIELE[2].plan(), r = plan.knoten.find((k) => k.apps?.dns ?? k.eintraege), n = plan.knoten.find((k) => k.dhcp);
  r.apps.firewall = { aktiv: true }; r.firewall = { aktiv: true, standard: 'verwerfen', regeln: [{ quelle: '10.0.0.0', qmaske: '255.0.0.0', ziel: '', zmaske: '', protokoll: 'TCP', port: '80', aktion: 'annehmen' }] };
  r.dateien = { ...r.dateien, 'geheim.html': '<script>alert(1)</script>' };
  const t = sauber(bericht({ plan }).replace(/<span>[^<]*<\/span>/g, (x) => x), 'Dienste');
  zeigt(t, 'DHCP-Server eingeschaltet', 'DNS-Typ', '10.0.0.0 / 255.0.0.0', 'verwerfen', 'geheim.html', '&lt;script&gt;', 'über DHCP', n.nics[0].mac, 'verbunden mit'); assert.ok(!t.includes('<h2>Kabel'));
  zeigt(bericht({ plan: BEISPIELE[1].plan() }), 'Schnittstelle', 'Zielnetz', 'direkt'); zeigt(bericht({ plan: BEISPIELE[3].plan() }), 'Mail-Domain', 'Posteingang (POP3)');
  sauber(bericht({ plan: { knoten: [], kabel: [] } }), 'leer');
});
test('Logik: Tabelle und Formeln, Speicher ohne Formeln', async () => {
  const { bericht, BEISPIELE } = await hole('logik'), l = BEISPIELE.map((b) => sauber(bericht({ module: {}, norm: 'din', ...b.stand() }), b.titel));
  zeigt(l[0], 'Wahrheitstabelle', 'disjunktive Normalform', 'minimale DNF', 'XOR'); zeigt(l[3], 'merkt sich etwas'); assert.ok(!l[3].includes('Normalform'));
  assert.equal(bericht({ teile: [], draehte: [], module: {} }), '');
});
test('Datenbank: Abfragen mit Ergebnis, ändernde Befehle laufen nicht noch einmal', async () => {
  const { bericht, BEISPIELE } = await hole('daten'); for (const b of BEISPIELE) sauber(await bericht(b, null, wasm), b.name);
  const s = { name: 'T', skript: "CREATE TABLE P (n TEXT NOT NULL, w INTEGER); INSERT INTO P VALUES ('<a>', 3), ('b', NULL)", sql: "-- Frage 1\nSELECT n FROM P WHERE w > 1;\nDELETE FROM P;\nWITH x AS (SELECT 1) INSERT INTO P SELECT 'neu', 9;\nSELECT falsch FROM P" };
  const t = await bericht(s, null, wasm); zeigt(t, '-- Frage 1', '<td>&lt;a&gt;</td>', 'NOT NULL', 'NULL', 'DELETE FROM P;', 'Fehler:'); assert.ok(!t.slice(t.indexOf('Datenbank T')).includes('neu'));
  const viele = await bericht({ name: 'V', skript: `CREATE TABLE Z (i INTEGER); INSERT INTO Z VALUES ${Array.from({ length: 60 }, (_, i) => `(${i})`).join(',')}`, sql: 'SELECT * FROM Z' }, null, wasm); zeigt(viele, 'Gezeigt sind 40 von 60 Datensätzen.', 'Gezeigt sind 25 von 60 Datensätzen.');
});
test('Diagramme: jedes Blatt, dazu die Angaben der Projektpläne', async () => {
  const { bericht, BEISPIELE } = await hole('diagramme'), l = BEISPIELE.map((b) => ({ art: b.art, t: sauber(bericht({ blaetter: [b.blatt()] }), b.titel) })), von = (a) => l.find((x) => x.art === a).t;
  for (const x of l) zeigt(x.t, '<svg'); zeigt(von('gantt'), 'Vorgänge', 'Meilenstein'); zeigt(von('kanban'), 'zuständig', 'Endtermin'); zeigt(von('netzplan'), '<th>GP</th>');
  const n = BEISPIELE.find((b) => b.art === 'netzplan').blatt(); n.verdeckt = true; assert.ok(!bericht({ blaetter: [n] }).includes('<th>GP</th>')); assert.equal(bericht({ blaetter: [] }), '');
});
test('Python: alle Dateien, main.py zuerst, Ausgabe gekürzt', async () => {
  const { bericht } = await hole('python'), t = bericht({ dateien: { 'a.py': 'x = "<b>"', 'leer.py': ' ', 'daten.csv': 'a;b', 'main.py': 'import a' } }, { text: Array.from({ length: 400 }, (_, i) => `z${i}`).join('\n') });
  assert.ok(t.indexOf('main.py') < t.indexOf('a.py')); assert.ok(!t.includes('leer.py')); zeigt(t, '&lt;b&gt;', 'Letzter Lauf', 'Gezeigt sind 300 von 400 Zeilen.'); assert.equal(bericht({ dateien: { 'main.py': '' } }, {}), '');
});
test('Bilder schneiden nichts ab: Schleifen, Bögen und lange Namen liegen im Rahmen', async () => {
  const A = await import('../apps/automaten/zeichnen.js'), L = await import('../apps/logik/zeichnen.js');
  const z = (id, x, y, o = {}) => ({ id, name: id, x, y, ...o }), a = { typ: 'DEA', zustaende: [z('q0', 100, 100, { start: true }), z('q1', 300, 100), z('q2', 500, 100, { end: true })], kanten: [{ von: 'q0', nach: 'q0', text: 'a, b' }, { von: 'q2', nach: 'q0', text: 'b' }] }, k = A.kasten(a);
  for (const e of a.kanten) { const w = A.verlauf(a, e); assert.ok(w.tx > k[0] && w.tx < k[2] && w.ty - 18 > k[1] && w.ty + 9 < k[3], `${w.tx} ${w.ty} in ${k}`); }
  const s = L.kasten({ module: {}, teile: [{ id: 'a', art: 'schalter', x: 100, y: 0, name: 'Alarmanlage' }, { id: 'b', art: 'led', x: 200, y: 0, name: 'nicht Q' }] }); assert.ok(s[0] <= 0 && s[2] >= 305);
});
