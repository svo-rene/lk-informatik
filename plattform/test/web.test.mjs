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
  assert.match(M.liesCss('h1 { color: red\n margin: 0 }').hinweise[0].text, /Semikolon/); assert.match(M.liesCss('h1 { color: red;').hinweise[0].text, /schließende/); assert.match(M.liesCss('h1 { color red; }').hinweise[0].text, /keine Deklaration/); assert.match(M.liesCss('h1 color: red; }').hinweise[0].text, /außerhalb/);
});
test('CSS: // als Kommentar und eine } zu viel', () => {
  const k = M.liesCss('h1 {\n  // Farbe\n  color: red;\n  margin: 0;\n}'); assert.deepEqual(k.hinweise.map((x) => [x.zeile, /Mit \/\//.test(x.text)]), [[2, true]]); assert.deepEqual(k.regeln[0].angaben.map((a) => a.name), ['margin']); assert.deepEqual(M.liesCss('a { background: url(//x/a.png) }\np::after { content: "//"; }').hinweise, []);
  const z = M.liesCss('h1 { color: red; }} p { color: blue; }\nb { margin: 0; }'); assert.deepEqual(z.hinweise.map((x) => x.text), ['Hier ist eine geschweifte Klammer zu viel.']); assert.deepEqual(z.regeln.map((r) => r.auswahl), ['h1', 'b']);
});
test('Hinweise: Internetadressen, zerstörte Links, doppelte Meldungen, Zeile am Dateiende', () => {
  const d = { 'index.html': '<!DOCTYPE html>\n<html lang="de"><head><title>a</title></head><body><h1>x<h1>\n<a href="t.html>T</a> <p class="x">y</p>\n<img src="https://example.org/a.png" alt="a">\n</body></html>', 'style.css': 'body { background: url("//example.org/b.png"); }' }, l = M.hinweise(d);
  assert.ok(!l.some((x) => /führt zu|gibt es nicht/.test(x.text))); assert.equal(l.filter((x) => /<h1> wird nicht geschlossen/.test(x.text)).length, 1); assert.ok(!l.some((x) => /Internet/.test(x.text))); assert.deepEqual(M.nichtGezeigt(d).map((x) => [x.datei, /^Bilder aus dem Internet/.test(x.text)]), [['style.css', true]]);
  assert.deepEqual(M.nichtGezeigt({ 'index.html': '<img src="https://example.org/a.png" alt=""><script src="//x.de/a.js"></script>' }).map((x) => x.text.slice(0, 6)), ['Bilder', 'Dateie']);
  const s = M.baueSeite({ 'index.html': '<script src="s.js"></script>', 's.js': 'function a() {\n  b(\n}\n' }, 'index.html'), z = s.html.split('\n'); assert.deepEqual(s.wo(z.findIndex((x) => x.startsWith('</script>')) + 1), { datei: 's.js', zeile: 3 });
});
test('CSS: Klammern in Anführungszeichen gehören zum Wert', () => {
  const c = M.liesCss('@media screen { p::after { content: "}"; } }\np::before { content: \'{\'; }\nh1 { color: red; }');
  assert.deepEqual(c.hinweise, []); assert.deepEqual(c.regeln.map((r) => r.auswahl), ['p::after', 'p::before', 'h1']);
});
test('Prüfen: Link auch mit ./ und Sprungmarke', () => {
  for (const href of ['index.html', './index.html', 'index.html#oben', './index.html#oben']) assert.ok(M.pruefe({ dateien: { 'index.html': `<a href="${href}">Start</a>` } }, { verweis: 'index.html' })[0].ok, href);
  assert.ok(!M.pruefe({ dateien: { 'index.html': '<a href="seite/index.html">Start</a>' } }, { verweis: 'index.html' })[0].ok);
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

const hinweise = (body, css = '', js = '', kopf = '<title>t</title>', gibt = null) => M.hinweise({ 'index.html': `<!DOCTYPE html>\n<html lang="de">\n<head>${kopf}</head>\n<body>\n${body}\n</body></html>`, 'style.css': css, 'script.js': js, 'bild.png': 'data:image/png;base64,AA==', 'seite.html': '' }, gibt).map((x) => x.text);
const GIBT = (n, v) => v === 'inherit' || ({ color: /^(red|blue|#[\da-f]{3}|#[\da-f]{6})$/i, width: /^(0|auto|[\d.]+(px|%))$/, 'font-size': /^[\d.]+(px|em)$/, 'text-align': /^(center|left)$/ }[n]?.test(v) ?? false);
test('HTML-Tippfehler werden benannt, ohne Folgemeldungen', () => {
  for (const [t, soll] of [['<p class=„rot“>a</p>', /bei <p> gerade Anführungszeichen.*„ “/], ['<img src=„bild.png“ alt=„Ein Hund“>', /gerade Anführungszeichen/], ['<a href=‚seite.html‘>x</a>', /‚ ‘/], ['<a href="seite.html“>x</a>', /gerade Anführungszeichen/], ['<a href=„seite.html">x</a>', /gerade Anführungszeichen/],
    ['<a herf="seite.html">x</a>', /herf nicht. Meinst du href/], ['<img scr="bild.png" alt="x">', /Meinst du src/], ['<button onklick="a()">x</button>', /Meinst du onclick/], ['<p klasse="a">x</p>', /Meinst du class/], ['<img alt="x">', /fehlt src/], ['<überschrift>Hallo</überschrift>', /Überschriften heißen <h1> bis <h6>/], ['< p>Hallo</p>', /Zwischen < und p/], ['<h1>x</ h1>', /Zwischen <\/ und h1/], ['<p\u00a0class="a">x</p>', /geschütztes Leerzeichen/], ['<p>a<b und c>d</p>', /Kleiner-Zeichen.*&lt;/]]) { const l = hinweise(t); assert.equal(l.length, 1, `${t}: ${l.join(' | ')}`); assert.match(l[0], soll, t); }
  assert.match(hinweise('', '', '', '<title>t</title><link href="style.css">')[0], /fehlt rel="stylesheet"/); assert.match(hinweise('', '', '', '<title>t</title><link ref="stylesheet" href="style.css">')[0], /Meinst du rel/);
});
test('CSS-Fehler nennen die Ursache, eine Meldung je Fehler', () => {
  for (const [c, soll] of [['/* abc\nh1 { color: red; }', /nicht mit \*\/ beendet/], ['h1 { color: red; /* abc }', /nicht mit \*\/ beendet/], ['h1 { font-family: "Arial; }', /Bei "Arial fehlt das schließende/], ['h1 { color: rot; }', /CSS-Werte sind englisch/], ['h1 { width: 200; }', /Einheit, zum Beispiel 200px/], ['h1 { width: 200 px; }', /kein Leerzeichen: 200px/], ['h1 { font-size: 1,5em; }', /mit Punkt: 1\.5em/], ['h1 { color: ff0000; }', /das Zeichen #/], ['h1 { color: "red"; }', /ohne Anführungszeichen/],
    ['h1 { color: red\n font-size: 2em; }', /Semikolon/], ['h1 { color: red;\np { color: blue; }', /schließende geschweifte/], ['h1 { color: red }; p { color: blue; }', /Nach } gehört kein Semikolon/], ['h1 { font-family: „Arial“; }', /gerade Anführungszeichen/]]) { const l = hinweise('', c, '', '<title>t</title>', GIBT).filter((x) => !/Eigenschaft font-family/.test(x)); assert.equal(l.length, 1, `${c}: ${l.join(' | ')}`); assert.match(l[0], soll, c); }
});
test('JavaScript: stumme Fehler', () => {
  for (const [c, soll] of [['el.innerHtml = "x";', /Meinst du innerHTML/], ['b.onClick = los;\nfunction los() {}', /Meinst du onclick/], ['if (x = "a") {}', /einzelnes =/], ['if (x > 5); {\n}', /Semikolon/], ['for (let i = 0; i < 3; i++);\n{ a(i); }', /Nach for/], ['if (a) { b(); }\nwhile (i < 3); {\n  i++;\n}', /Nach while/]]) { assert.equal(M.jsHinweise(c).length, 1, c); assert.match(M.jsHinweise(c)[0].text, soll, c); }
  assert.match(hinweise('<script>\nif (a = 1) {}\n</script>')[0], /einzelnes =/);
});
test('JavaScript-Fehler werden auf Deutsch erklärt', () => {
  for (const [m, zeile, soll] of [['ReferenceError: consol is not defined', 'consol.log(1)', /Meinst du console/], ['TypeError: document.getElementByID is not a function', '', /Meinst du getElementById/], ["TypeError: Cannot set properties of null (setting 'textContent')", '', /steht null/], ['SyntaxError: missing ) after argument list', 'console.log("a"', /Klammer \)/], ['SyntaxError: Unexpected number', 'let preis = 1,5;', /mit Punkt/], ["SyntaxError: Unexpected identifier 'x'", 'if x > 1:', /Doppelpunkt ist Python/], ["SyntaxError: Unexpected identifier 'f'", 'def f():', /def ist Python/], ['TypeError: Assignment to constant variable.', 'a = 2', /const/], ['SyntaxError: Invalid or unexpected token', 'let s = „Hallo“;', /typografisches Anführungszeichen/], ["SyntaxError: Expected property name or '}' in JSON at position 1", '', /kein gültiges JSON/], ["SyntaxError: Unexpected token '{'", 'x = {{', /Mit „\{“ rechnet/]]) assert.match(M.erklaereJs(m, zeile), soll, m);
  assert.equal(M.erklaereJs('Error: eigene Meldung'), ''); assert.doesNotMatch(M.erklaereJs("ReferenceError: punkte is not defined"), /Meinst du/);
});
test('Richtiges bleibt ohne Hinweis', () => {
  for (const t of ['<p>5 &lt; 7 und a < b > c</p>', '<p title="Er sagte „Hallo“ – laut">„Zitat“ …</p>', '<img src="bild.png" alt="‚Hund‘\u00a0– süß">', '<a href="seite.html" data-titel="a" aria-label="b" onClick="f()">x</a>', '<video controls autoplay muted loop playsinline></video>', '<input type="checkbox" checked disabled required autofocus>', '<div contenteditable hidden></div>', '<img id="b" alt="">', '<img alt="" class="c">', '<my-element klasse="x" titel="y"></my-element>', '<svg viewBox="0 0 9 9"><rect width="9" height="9" rx="1"/></svg>', '<!-- <p class=„x“> <überschrift> < p> --><p>x</p>', '<script>let s = "<überschrift> < p> class=„a“"; if (1 < 2) {}</script>', '<p>x<br>y H<sub>2</sub>O Wort<em>x</em></p>', '<p>Ist a<b>fett</b>?</p>', '<p>Überschrift < p> als Text</p>', '<textarea placeholder="<ü>"></textarea>', '<a href="seite.html" title="\'x\'">y</a>']) assert.deepEqual(hinweise(t), [], t);
  assert.deepEqual(hinweise('', '', '', '<title>t</title><link rel="icon" href="bild.png"><link rel="preload" href="style.css" as="style"><link rel="Stylesheet" href="style.css?v=2">'), []);
  assert.deepEqual(hinweise('<img alt="x">', '', 'document.querySelector("img").src = "bild.png";'), []);
  for (const c of ["/* it's – „ok“ */\nh1 { color: red; }", 'a::before { content: "/* { „" } b { content: \'\\\'\' }', '.a\\\'b { color: red }', 'h1 { background: url(data:image/png;base64,AA==); }\n@import url("a.css");', '@media (max-width: 9px) { h1 { color: red; } }', 'h1 { color: red; & em { color: blue; } }', 'h1 {\n  color: red;\n  .x:hover { color: blue; }\n  width: 2px\n}', '@font-face { font-family: "A B"; src: url(a.woff) }']) assert.deepEqual(M.liesCss(c).hinweise.filter((x) => !/Nach }/.test(x.text)), [], c);
  for (const c of ['const r = /["\']/g, s = "if (x = 1) el.innerHtml = 2"; // b.onClick = 1', 'while ((m = re.exec(s))) {}\nif (a == 1 || b === 2 || c != 3 || d <= 4 || e >= 5) {}', 'do { i++; } while (i < 3);\n{ let x = 1; }', 'const o = { onClick: f };\no.onClick = g;', 'this.onClick = f;\nthis.onClick();', 'for (;;) { break; }', 'if (x) { a(); } else { b(); }', 'if (x) return;\n{ y(); }', 'const t = `if (x = 1); { ${a} }`;', 'el.innerHTML = "a"; el.onclick = f; el.textContent += "b";', 'if (f(a, (b)) > (c)) {\n  d();\n}', 'x = a / 2 / b; if (x > 1) { y = "//"; }']) assert.deepEqual(M.jsHinweise(c), [], c);
});
test('Vorschau antwortet nicht: bei alert, prompt, confirm wird kein Fehler im Programm behauptet', () => {
  assert.match(M.haengtText({ 'script.js': 'while (true) {}' }), /^Die Seite reagiert nicht, vielleicht eine Schleife ohne Ende/);
  for (const js of ['const n = prompt("Name?");', 'alert("x")', 'if (confirm ("ok?")) {}']) assert.match(M.haengtText({ 'index.html': '<p></p>', 'script.js': js }), /Wartet ein Fenster/);
  const fort = M.haengtText({ 'script.js': 'location.href = "mehr.html"; alert("x")' }, true); assert.match(fort, /an eine andere Adresse geschickt/); assert.doesNotMatch(fort, /Schleife/);
});
