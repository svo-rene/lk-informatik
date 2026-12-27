// Heruntergeladene Fassung: Marken, Sieb und Zusammenbau für viele Auswahlen. Node allein genügt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { schneide, sammle, namen, baue, aufgabentext, pfadZu, worte } from '../js/packen.js';
import { ALLGEMEIN, FUNKTIONEN, DIAGRAMMARTEN, BRAUCHT } from '../js/funktionen.js';

const WURZEL = new URL('../', import.meta.url), lager = new Map();
const lies = async (p, binaer) => { const k = p + (binaer ? '|b' : ''); if (!lager.has(k)) lager.set(k, binaer ? new Uint8Array(await readFile(new URL(p, WURZEL))) : await readFile(new URL(p, WURZEL), 'utf8')); return lager.get(k); };
const APPS = Object.keys(FUNKTIONEN), ALLE = [...ALLGEMEIN, ...Object.values(FUNKTIONEN).flat()].map(([n]) => n);
const auswahl = (o = {}) => ({ apps: APPS, funktionen: ALLE, arten: DIAGRAMMARTEN, aufgaben: false, dokumente: [], titel: 'Test', ...o });
const alles = (m) => [...m].filter(([p]) => !p.startsWith('vendor/')).map(([, t]) => t).join('\n');

/** Jeder benannte Import muss exportiert sein, jeder Aufruf M.x auch, und die Module müssen gültiges JavaScript sein. */
const erklaert = (t) => new Set([...t.matchAll(/^(?:export )?(?:const|let|class|function|async function) (\w+)/gm), ...t.matchAll(/^(?:export )?(?:const|let) .*$/gm)].flatMap((x) => (x[1] ? [x[1]] : [...x[0].matchAll(/, (\w+)(?= = (?:async )?(?:\([^()]*\)|\w+) =>)/g)].map((y) => y[1]))));
function pruefeModule(m) {
  // Was im Original oben im Modul erklärt oder geholt wird und hier fehlt, darf auch nicht mehr benutzt werden
  for (const [p, t] of m) if (!p.startsWith('vendor/')) { const roh = lager.get(p), hier = erklaert(t), w = worte(t).frei; for (const n of erklaert(roh)) if (n.length > 2) assert.ok(hier.has(n) || !w.has(n), `${p}: ${n} wird benutzt, fehlt aber`); const geholt = (x) => new Set([...x.matchAll(/import \{([^}]*)\} from/g)].flatMap((y) => y[1].split(',').map((z) => z.trim().split(' as ').pop()))), g = geholt(t); for (const n of geholt(roh)) assert.ok(!n || g.has(n) || !w.has(n), `${p}: ${n} wird nicht mehr geholt`); }
  const frei = new Map([...m].filter(([p]) => !p.startsWith('vendor/')).map(([p, t]) => [p, new Set([...t.matchAll(/^export (?:async )?(?:function|class|const|let) (\w+)/gm)].map((x) => x[1]).concat([...t.matchAll(/^export (?:const )?\{([^}]*)\}/gm)].flatMap((x) => x[1].split(',').map((y) => y.trim().split(' as ').pop())), [...t.matchAll(/^export const .*$/gm)].flatMap((x) => [...x[0].matchAll(/, (\w+) = /g)].map((y) => y[1]))))]));
  for (const [p, t] of m) {
    if (p.startsWith('vendor/')) continue;
    for (const [, l, ziel] of t.matchAll(/^import \{([^}]*)\} from '([^']+)'/gm)) { const q = pfadZu(p, ziel); if (frei.has(q)) for (const n of l.split(',').map((x) => x.trim().split(' as ')[0])) assert.ok(frei.get(q).has(n), `${p}: ${n} fehlt in ${q}`); }
    for (const [, l, ziel] of t.matchAll(/^import \* as (\w+) from '([^']+)'/gm)) { const q = pfadZu(p, ziel); if (frei.has(q)) for (const [, n] of t.matchAll(new RegExp(`(?<![\\w.])${l}\\.(\\w+)`, 'g'))) assert.ok(frei.get(q).has(n) || /^(R|a|b)$/.test(n), `${p}: ${l}.${n} fehlt in ${q}`); }
  }
}
function pruefeSyntax(sammlungen) {
  const ort = mkdtempSync(join(tmpdir(), 'packen-')), texte = new Set(sammlungen.flatMap((m) => [...m].filter(([p]) => !p.startsWith('vendor/')).map(([, t]) => t)));
  try { let i = 0; const zeilen = []; for (const t of texte) { const f = join(ort, `m${i++}.mjs`); writeFileSync(f, t); zeilen.push(f); }
    // Alle auf einmal durch den Parser: node --check nimmt nur eine Datei
    writeFileSync(join(ort, 'los.mjs'), `import vm from 'node:vm'; import { readFileSync } from 'node:fs'; for (const f of ${JSON.stringify(zeilen)}) { try { new vm.SourceTextModule(readFileSync(f, 'utf8'), { identifier: f }); } catch (e) { console.error(f, e.stack.split('\\n').slice(0, 4).join('\\n')); process.exitCode = 1; } }`);
    execFileSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', join(ort, 'los.mjs')], { stdio: 'pipe' });
  } catch (e) { assert.fail(String(e.stderr)); } finally { rmSync(ort, { recursive: true, force: true }); }
}

test('Marken: schneiden, oder, verschachtelt', () => {
  const q = 'a/*[x*/b/*[y|z*/c/*]*/d/*]*/e';
  assert.equal(schneide(q, new Set(['x', 'z'])), 'abcde'); assert.equal(schneide(q, new Set(['x'])), 'abde'); assert.equal(schneide(q, new Set(['y'])), 'ae');
  assert.throws(() => schneide('/*[x*/', new Set())); assert.throws(() => schneide('/*]*/', new Set()));
});
test('Jede Marke im Quelltext steht im Verzeichnis und umgekehrt', async () => {
  const da = new Set(['packen', ...ALLE, ...APPS.map((a) => 'app-' + a), ...DIAGRAMMARTEN.map((a) => 'art-' + a)]), gefunden = new Set();
  const dateien = (await readdir(WURZEL, { recursive: true })).map((f) => f.replaceAll('\\', '/')).filter((f) => /^(js|apps)\/.*\.js$/.test(f) && !['js/packen.js', 'js/funktionen.js'].includes(f));
  for (const f of dateien) for (const [, l] of (await lies(f)).matchAll(/\/\*\[([\w|-]+)\*\//g)) for (const n of l.split('|')) { assert.ok(da.has(n), `${f}: ${n}`); gefunden.add(n); }
  assert.deepEqual([...da].filter((n) => !gefunden.has(n) && n !== 'loesungen'), []);
  for (const n of Object.keys(BRAUCHT)) assert.ok(ALLE.includes(n));
});
test('Jede Funktion, jedes Labor und jede Diagrammart lässt sich einzeln weglassen und einzeln mitnehmen', async () => {
  const wahlen = [auswahl(), auswahl({ funktionen: [] }), ...ALLE.map((n) => auswahl({ funktionen: ALLE.filter((x) => x !== n) })), ...ALLE.map((n) => auswahl({ funktionen: [n] })), ...APPS.map((a) => auswahl({ apps: [a] })), ...APPS.map((a) => auswahl({ apps: [a], funktionen: [] })), ...DIAGRAMMARTEN.map((a) => auswahl({ apps: ['diagramme'], arten: [a] })), ...DIAGRAMMARTEN.map((a) => auswahl({ arten: DIAGRAMMARTEN.filter((x) => x !== a) }))];
  const l = []; for (const w of wahlen) { const m = await sammle(namen(w), lies); pruefeModule(m); l.push(m); }
  pruefeSyntax(l);
});
test('Weggelassenes steht wirklich nicht mehr in der Datei', async () => {
  const ohne = async (n, o = {}) => alles(await sammle(namen(auswahl({ funktionen: ALLE.filter((x) => ![n].flat().includes(x)), ...o })), lies));
  for (const [n, weg] of [
    ['g-klpy', ['klassenZuPython', 'Python-Gerüst']], ['g-stpy', ['alsPython', 'function leseSchleife(']], ['g-erm', ['ermZuRelationen']], [['g-sql'], ['relationenZuSql']], [['g-baum', 'beispiele'], ['fuegeInSuchbaum']], ['g-pyst', ['vonPython']], ['g-pykl', ['klassenAusListe']],
    [['a-wandel', 'a-ableiten', 'pruefen'], ['neaZuDea', 'zuRegex(', 'grammatikZuKeller', 'function cnf', 'Potenzmenge', 'function vergleiche']], ['a-gram', ['function grammatikTeile']], ['a-regex', ['function regexTeile']], [['a-hinweise', 'a-wandel', 'pruefen'], ['function pruefeAufbau']], [['a-sim', 'pruefen', 'a-regex'], ['function simuliere']],
    ['l-tab', ["'Wahrheitstabelle'"]], [['l-formel'], ['function normalformen', 'function formeln']], [['l-bauen', 'beispiele', 'pruefen'], ['function ausFormeln']], ['p-ablauf', ['function struktogramm(']], ['p-klassen', ['function klassendiagramm(']], ['p-gui', ['macheDesigner']], ['pruefen', ['Prüfen ging nicht']], ['oeffnen', ['liesJava', 'ausFilius', 'function liesDatei', 'csvImport']],
    ['b-python', ['bloeckeAlsPython']], ['b-strukto', ['bloeckeStruktogramm']], ['n-austausch', ['function zeigeAustausch']], ['d-bild', ['function zeichneBild']], [['k-schritte'], ['euklidTafel']], [['k-knacken', 'pruefen', 'beispiele'], ['function knackRsa']], ['z-gleit', ['function gleit(']], ['z-rechnen', ['function bitRechnung(']], ['z-weg', ['Immer wieder durch']], ['i-rechnung', ['function nachbarTabelle']], [['l-kv', 'l-kvpruef', 'pruefen'], ['function kvBild', 'function alsGruppe']], ['n-vlan', ['function vlanFelder']], ['d-bauen', ['tabelleBauen', 'function createSql']],
  ]) { const t = await ohne(n); for (const w of weg) assert.ok(!t.includes(w), `ohne ${n} steht „${w}“ noch in der Datei`); }
  const t = alles(await sammle(namen(auswahl()), lies)); assert.ok(!t.includes('herunterladen.js')); assert.ok(!/\/\*\[/.test(t));
});
test('Nur gewählte Labore kommen mit', async () => {
  const m = await sammle(namen(auswahl({ apps: ['logik'] })), lies);
  assert.ok([...m.keys()].every((p) => !/^apps\/(?!logik)/.test(p)), [...m.keys()].join()); assert.ok(![...m.keys()].some((p) => /natter|sqlite/.test(p)));
});
test('Prüfangaben und Lösungen verschwinden aus dem Aufgabentext', () => {
  const t = 'A\n\n```pruefen logik\nformel: f = a\n```\n\n```loesung\ngeheim\n```\n\n```python\nx\n```\n';
  assert.equal(aufgabentext(t, new Set(['pruefen', 'loesungen'])), t); const r = aufgabentext(t, new Set()); assert.ok(!/formel|geheim/.test(r)); assert.ok(r.includes('```python'));
});
test('Die fertige Datei ist in sich geschlossen', async () => {
  const titel = { apps: Object.fromEntries(APPS.map((a) => [a, a])), arten: Object.fromEntries(DIAGRAMMARTEN.map((a) => [a, a])) };
  const h = await baue(auswahl({ apps: ['automaten', 'daten'], aufgaben: true, funktionen: ALLE.filter((n) => n !== 'pruefen'), dokumente: [{ titel: 'Klausur </script>', text: '# Klausur\n</script><!--\n```app daten X\n{}\n```' }], titel: 'Klausur "1"' }), lies, titel);
  const paket = JSON.parse(h.match(/id="paket">([\s\S]*?)<\/script>/)[1]);
  assert.equal(JSON.parse(paket.texte['aufgaben/liste.json'])[0].app, 'daten'); assert.ok(paket.texte['aufgaben/eigen-1.md'].includes('</script><!--')); assert.ok(paket.ohne.includes('Aufgaben automatisch prüfen'));
  assert.ok(!/(src|href)="(?!data:|#)/.test(h.replace(/id="paket">[\s\S]*?<\/script>/, ''))); assert.ok(!/url\(\.\./.test(h)); assert.ok(paket.dateien['vendor/sqlite/sqlite.wasm'].startsWith('data:application/wasm'));
  for (const [p, t] of Object.entries(paket.module)) for (const [, z] of t.matchAll(/from ['"](labor\/[^'"]+)['"]/g)) assert.ok(paket.module[z.slice(6)], `${p}: ${z}`);
});
test('Jeder Helfer aus kern.js, der gerufen wird, ist auch importiert', async () => {
  const helfer = [...(await lies('js/kern.js')).matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map((m) => m[1]).filter((n) => n !== 'setze'), dateien = [...(await readdir(new URL('js/', WURZEL))).map((d) => 'js/' + d), ...(await Promise.all(APPS.map(async (a) => (await readdir(new URL(`apps/${a}/`, WURZEL))).map((d) => `apps/${a}/${d}`)))).flat()].filter((d) => d.endsWith('.js') && d !== 'js/kern.js' && !d.endsWith('-py.js'));
  for (const d of dateien) { const t = await lies(d), frei = worte(t).frei; for (const n of helfer) if (frei.has(n) && new RegExp(`(?<![\\w.'"])${n}\\(`).test(t)) assert.ok(new RegExp(`import \\{[^}]*\\b${n}\\b[^}]*\\}|(?:const|let|function|,) ${n}\\b(?: =|\\()`).test(t), `${d}: ${n} fehlt im Import`); }
});
