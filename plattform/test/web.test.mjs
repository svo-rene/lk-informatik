import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../apps/web/modell.js';
import { BEISPIELE } from '../apps/web/beispiele.js';
import { bericht } from '../apps/web/bericht.js';

test('HTML zerlegen: Baum, Text und Auswahl', () => {
  const { baum, hinweise } = M.zerlege(M.VORLAGE); assert.deepEqual(hinweise, []); assert.equal(M.textVon(M.finde(baum, 'h1')[0]), 'Meine Seite'); assert.equal(M.finde(baum, 'body > p').length, 1); assert.equal(M.finde(baum, 'head > p').length, 0); assert.equal(M.finde(baum, 'link[rel=stylesheet][href="style.css"]').length, 1);
  const l = M.zerlege('<!DOCTYPE html><html lang=de><title>x</title><ul><li>a<li class="k eins">b</ul><table><tr><td>1<td>2<tr><td>3</table><p>a<p>b<div>c</div>').baum; assert.equal(M.finde(l, 'li').length, 2); assert.equal(M.finde(l, 'ul > li.eins').length, 1); assert.equal(M.finde(l, 'td').length, 3); assert.equal(M.finde(l, 'p div').length, 0); assert.equal(M.textVon(M.zerlege('a &lt; b &#8364; &uuml;').baum), 'a < b € ü');
});
test('HTML: Hinweise treffen die Fehler', () => {
  const h = (t) => M.zerlege('<!DOCTYPE html><html lang="de"><title>x</title><body>\n' + t).hinweise.map((x) => [x.zeile, x.text]);
  assert.deepEqual(h('<p>ok</p><br>'), []); assert.match(h('<h1>Titel')[0][1], /<h1> wird nicht geschlossen/); assert.match(h('<b><i>x</b></i>')[0][1], /<i> wird nicht geschlossen, bevor <\/b>/); assert.match(h('<img src="a.png">')[0][1], /alt/); assert.match(h('\n<blink>x</blink>')[0][1], /gibt es in HTML nicht/); assert.equal(h('\n<blink>x</blink>')[0][0], 3); assert.match(h('<center>x</center>')[0][1], /veraltet/); assert.match(h('<p id="a">1</p><p id="a">2</p>')[0][1], /nur einmal/); assert.match(h('<a href="x>y</a>')[0][1], /Anführungszeichen/); assert.match(h('x</p></em>').at(-1)[1], /zu keinem/);
  assert.ok(M.zerlege('<p>x</p>').hinweise.length >= 2); assert.deepEqual(h('<svg viewBox="0 0 1 1"><path d="M0 0"/><circle r="1"/></svg>'), []); assert.deepEqual(h('<!-- <h1> --><script>if (a < b) document.write("<b>")</script>'), []);
});
test('CSS lesen und Hinweise', () => {
  const c = M.liesCss('/* a { */ h1, .k { color: red; background: url(data:image/png;base64,AA==) }\n@media (max-width: 9px) { p { margin: 0 } }'); assert.deepEqual(c.hinweise, []); assert.equal(c.regeln[0].angaben.length, 2);
  const r = M.liesCss('h1 { color: red;\n font-size: 2em }\n@media (max-width: 9px) { p { margin: 0 } }'); assert.deepEqual(r.hinweise, []); assert.deepEqual(r.regeln.map((x) => [x.auswahl, x.angaben.length]), [['h1', 2], ['p', 1]]); assert.equal(r.regeln[0].angaben[1].zeile, 2);
  assert.match(M.liesCss('h1 { color: red\n margin: 0 }').hinweise[0].text, /Semikolon/); assert.match(M.liesCss('h1 { color: red;').hinweise[0].text, /schließende/); assert.match(M.liesCss('h1 { color red; }').hinweise[0].text, /keine Angabe/); assert.match(M.liesCss('h1 color: red; }').hinweise[0].text, /außerhalb/);
});
test('Seite zusammensetzen: Dateien, Bilder, Zeilen', () => {
  const d = { 'index.html': '<!DOCTYPE html>\n<html>\n<head>\n<link rel="stylesheet" href="style.css">\n<script src="s.js" defer></script>\n</head>\n<body>\n<img src="bild.png" alt="">\n<img src="weg.png" alt="">\n<script>\nfehler();\n</script>\n</body></html>', 'style.css': 'a {}\nb { background: url(bild.png) }', 's.js': 'eins();\nzwei();', 'bild.png': 'data:image/png;base64,AAAA' };
  const s = M.baueSeite(d, 'index.html', '<script>H</script>'), z = s.html.split('\n'), wo = (t) => s.wo(z.findIndex((x) => x.includes(t)) + 1); assert.ok(s.html.startsWith('<!DOCTYPE html><script>H</script>')); assert.deepEqual(wo('fehler();'), { datei: 'index.html', zeile: 11 }); assert.deepEqual(wo('zwei();'), { datei: 's.js', zeile: 2 }); assert.ok(s.html.indexOf('zwei()') > s.html.indexOf('fehler()')); assert.equal((s.html.match(/data:image\/png/g) ?? []).length, 2); assert.deepEqual(s.fehlt, [{ datei: 'weg.png', zeile: 9 }]);
});
test('Prüfen', () => {
  const s = { dateien: { 'index.html': M.VORLAGE.replace('<p>Hallo!</p>', '<p class="gross">Hallo!</p><ul><li>a</li><li>b</li></ul><a href="zwei.html">zur zweiten Seite</a>'), 'style.css': 'h1 { background-color: tomato; }\np, li { color: navy; }', 'zwei.html': M.VORLAGE } };
  assert.deepEqual(M.pruefe(s, { elemente: 'h1, 2 li, p.gross', stil: 'h1 background\np color=navy', verweis: 'zwei.html', titel: 'ja', text: 'hallo', datei: 'style.css' }).filter((x) => !x.ok), []); assert.deepEqual(M.pruefe(s, { elemente: '3 li, img[alt]', stil: 'h1 color\np color=red', verweis: 'drei.html', datei: 'script.js' }).map((x) => x.ok), [false, false, false, false, false, false]);
});
test('Beispiele sind fehlerfrei, Berichte vollständig', () => { for (const b of BEISPIELE) { assert.deepEqual(M.hinweise(b.dateien).map((x) => `${b.titel} ${x.datei} ${x.zeile}: ${x.text}`), []); const h = bericht({ dateien: b.dateien, offen: 'index.html' }, {}); assert.ok(h.length > 300 && !/undefined|\[object/.test(h.replace(/=== undefined/g, ''))); } });
