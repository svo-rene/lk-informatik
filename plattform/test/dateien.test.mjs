import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { machZip, liesZip } from '../js/zip.js';
import { packe, liesDatei, formateVon } from '../js/dateien.js';
import * as A from '../apps/automaten/modell.js';
import { BEISPIELE as AUTOMATEN } from '../apps/automaten/beispiele.js';
import { ausZip, ausFilius } from '../apps/netz/fls.js';
import { alsFilius } from '../apps/netz/fls-schreiben.js';
import { BEISPIELE as NETZE } from '../apps/netz/beispiele.js';

const datei = (inhalt, name) => new File([inhalt], name), text = (u) => new TextDecoder().decode(u);
const leer = { python: { dateien: { 'main.py': '' }, offen: 'main.py' }, netz: { plan: { knoten: [], kabel: [] } }, logik: { teile: [], draehte: [] }, daten: {}, automaten: {}, diagramme: {} };
const lies = (d, app = null, alt) => liesDatei(d, { app, stand: async (a) => alt ?? leer[a] });

test('ZIP schreiben und lesen, Umlaute im Namen', async () => {
  const z = liesZip(machZip({ 'main.py': 'print(1)', 'Ordner/Größe.txt': 'äöü', 'b.bin': new Uint8Array([0, 255, 7]) }));
  assert.deepEqual([...z.keys()], ['main.py', 'Ordner/Größe.txt', 'b.bin']);
  assert.equal(text(await z.get('Ordner/Größe.txt')()), 'äöü'); assert.deepEqual([...await z.get('b.bin')()], [0, 255, 7]);
  assert.throws(() => liesZip(new TextEncoder().encode('kein Archiv')));
});

test('Eigene Datei: Stand mit und ohne Dokument', async () => {
  const stand = { teile: [], draehte: [] }, dok = { id: 'x', titel: 'Notiz', text: '# Notiz', aufgabe: 'halbaddierer' };
  const mit = await lies(datei(JSON.stringify(packe('logik', stand, dok)), 'a.json')), ohne = await lies(datei(JSON.stringify(packe('logik', stand, null)), 'a.json'));
  assert.deepEqual([mit.app, mit.stand, mit.dokument], ['logik', stand, { titel: 'Notiz', text: '# Notiz', aufgabe: 'halbaddierer' }]);
  assert.equal(ohne.dokument, undefined);
  await assert.rejects(lies(datei(JSON.stringify({ art: 'labor-datei', app: 'gibtsnicht', stand: {} }), 'a.json')), /nicht gibt/);
});

test('Markdown, Sicherung, Unbekanntes und Beschädigtes', async () => {
  assert.deepEqual(await lies(datei('# T', 'n.md')), { art: 'dokument', text: '# T', name: 'n' });
  assert.equal((await lies(datei('{"art":"labor-sicherung","doks":[],"staende":{}}', 's.json'))).art, 'sicherung');
  await assert.rejects(lies(datei('x', 'brief.docx')), /\.docx/); await assert.rejects(lies(datei('{', 'k.json')), /beschädigt/); await assert.rejects(lies(datei('a;b', 'k.csv')), /Python oder Datenbank/);
});

const WORTE = (al, n) => { let w = [''], alle = ['']; for (let i = 0; i < n; i++) { w = w.flatMap((x) => al.map((c) => x + c)); alle.push(...w); } return alle; };
test('FLACI: jeder Automat bleibt nach Schreiben und Lesen derselbe', async () => {
  const nka = { typ: 'NKA', boden: '#', akz: 'end', wort: '', zustaende: [{ id: 'a', name: 'A', x: 100, y: 100, start: true }, { id: 'b', name: 'B', x: 300, y: 100, end: true }], kanten: [{ von: 'a', nach: 'a', text: 'a,#:A#; a,A:AA' }, { von: 'a', nach: 'b', text: 'ε,A:A' }] };
  for (const a of [nka, ...AUTOMATEN.map((b) => b.stand.automat).filter((x) => x?.zustaende?.length)]) {
    const j = JSON.parse(JSON.stringify(A.alsFlaci(a))), r = await lies(datei(JSON.stringify(j), 'x.json')), b = r.stand.automat;
    assert.equal(r.app, 'automaten'); assert.equal(b.typ, a.typ); assert.equal(b.zustaende.length, a.zustaende.length);
    for (const w of WORTE(j.automaton.Alphabet, 4).slice(0, 80)) assert.deepEqual([A.simuliere(b, w).ok, A.simuliere(b, w).ausgabe], [A.simuliere(a, w).ok, A.simuliere(a, w).ausgabe], a.typ + ' ' + w);
  }
});

test('FLACI: das leere Bandfeld ist das erste Zeichen des Bandalphabets', () => {
  const tm = AUTOMATEN.map((b) => b.stand.automat).find((x) => x?.typ === 'TM'), j = A.alsFlaci(tm);
  assert.equal(j.automaton.StackAlphabet[0], '$'); assert.ok(j.automaton.States.flatMap((s) => s.Transitions).flatMap((t) => t.Labels).every((l) => l[0] && l[1]));
});

test('FLACI: Grammatik mit Wortsymbolen, EPSILON und Auslassung', async () => {
  const r = await lies(datei(JSON.stringify({ name: 'G', grammar: {}, text: 'Start -> a Rest | EPSILON\nRest -> 0 ... 3' }), 'g.json')), g = r.stand.grammatik;
  assert.equal(r.stand.bereich, 'grammatik');
  for (const [w, ja] of [['', true], ['a2', true], ['a4', false], ['a', false]]) assert.equal(!!A.erzeugt(A.lieseGrammatik(g), w), ja, g + w);
  assert.match(A.grammatikFlaci(g).text, /^Start -> a Rest \| EPSILON/);
});

test('Filius: schreiben und lesen ändert nichts an Geräten, Kabeln und Adressen', async () => {
  const kern = (p) => ({ k: p.knoten.map((k) => [k.art, k.name, (k.nics ?? []).map((n) => [n.ip, n.maske]), k.gateway ?? '', k.dns ?? '', Object.keys(k.apps ?? {}).sort()]), n: p.kabel.length });
  // VLANs kennt das Format nicht, das prüft netz.test.mjs
  for (const b of NETZE.filter((x) => !x.plan().knoten.some((k) => k.vlan))) { const plan = b.plan(), r = ausFilius(await ausZip((await alsFilius(plan)).buffer, /konfiguration\.xml$/)); assert.deepEqual(kern(r.plan), kern(plan), b.titel); assert.deepEqual(r.hinweise, []); }
});

test('Filius: Originaldateien des Kurses öffnen sich', async () => {
  const o = new URL('../../inhalt/lb7-rechnernetze/material/', import.meta.url), l = fs.readdirSync(o).filter((n) => n.endsWith('.fls')); assert.ok(l.length);
  for (const n of l) { const r = await lies(datei(fs.readFileSync(new URL(n, o)), n)); assert.equal(r.app, 'netz'); assert.ok(r.stand.plan.knoten.length > 1, n); }
});

test('Python: .py dazu, alte Zeichensätze, alle Dateien als ZIP', async () => {
  const alt = { dateien: { 'main.py': 'import konto\n' }, offen: 'main.py' };
  const r = await lies(datei(new Uint8Array([35, 32, 0xe4, 13, 10]), 'mein konto.py'), 'python', alt);
  assert.deepEqual([r.stand.dateien, r.stand.offen], [{ 'main.py': 'import konto\n', 'mein_konto.py': '# ä\n' }, 'mein_konto.py']);
  assert.deepEqual(Object.keys((await lies(datei('x = 1', 'a.py'))).stand.dateien), ['a.py']);
  const f = (await formateVon('python')).formate(r.stand); assert.deepEqual(f.map((x) => x.endung), ['py', 'zip']); assert.equal(f[0].mach(), '# ä\n');
  assert.deepEqual((await lies(datei(f[1].mach(), 'p.zip'))).stand, { dateien: r.stand.dateien, offen: 'main.py' });
  await assert.rejects(lies(datei(machZip({ 'a.txt': 'x' }), 'p.zip')), /keine Python-Datei/);
});

test('ZIP geht an die App, zu der der Inhalt gehört, egal welche offen ist', async () => {
  const web = machZip({ 'index.html': '<h1>x</h1>', 'stil.css': 'h1 { color: red }' }), py = machZip({ 'main.py': 'print(1)\n' }), netz = await alsFilius(NETZE[0].plan());
  for (const app of [null, 'web', 'python', 'netz', 'daten']) {
    const oeffne = async (z) => (await lies(datei(z, 'p.zip'), app, app === 'web' ? { dateien: {} } : app === 'daten' ? {} : undefined)).app;
    assert.deepEqual([await oeffne(web), await oeffne(py), await oeffne(netz)], ['web', 'python', 'netz'], `offen: ${app}`);
  }
  // Ein Python-Projekt mit Webseite darin bleibt in der offenen App Webseiten, sonst in Python
  const beides = machZip({ 'index.html': 'x', 'a.py': 'print(1)\n' });
  assert.deepEqual([(await lies(datei(beides, 'p.zip'), 'web', { dateien: {} })).app, (await lies(datei(beides, 'p.zip'))).app], ['web', 'python']);
  await assert.rejects(lies(datei(machZip({ 'a.css': 'x' }), 'p.zip'), 'web', { dateien: {} }), /keine HTML-Datei/);
});

test('Python: eine CSV gehört nur dann nach Python, wenn Python offen ist', async () => {
  assert.equal((await lies(datei('a;b\n1;2', 'd.csv'), 'python')).stand.offen, 'd.csv');
});

test('Jupyter-Notebook: Text wird Dokument, Code wird Programm', async () => {
  const nb = { nbformat: 4, cells: [{ cell_type: 'markdown', source: ['# Meine **Queue**\n', 'Text'] }, { cell_type: 'code', source: ['%matplotlib inline\n', 'x = 1'] }, { cell_type: 'code', source: 'print(x)' }, { cell_type: 'code', source: [] }] };
  const r = await lies(datei(JSON.stringify(nb), '3-2_queue.ipynb'));
  assert.equal(r.app, 'python'); assert.equal(r.dokument.titel, 'Meine Queue'); assert.match(r.dokument.text, /```python\nprint\(x\)\n```/);
  assert.deepEqual(Object.values(r.stand.dateien), ['# %matplotlib inline\nx = 1\n\nprint(x)\n']); assert.match(r.stand.offen, /\.py$/);
  await assert.rejects(lies(datei('{"cells":[]}', 'a.ipynb')), /steht nichts/); await assert.rejects(lies(datei('{', 'a.ipynb')), /beschädigt/);
  await assert.rejects(lies(datei('{"x":1}', 'fremd.json')), /nicht aus dem Labor/);
});
