// Simulationen der Kursseite (inhalt/): das Skript der Seite läuft mit einer Attrappe statt eines Browsers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const seite = await readFile(new URL('../../inhalt/lb3-datenstrukturen/3-1-linkedlists/zeiger-werkstatt.html', import.meta.url), 'utf8');
const dijkstra = await readFile(new URL('../../inhalt/lb3-datenstrukturen/3-9-dijkstra/dijkstra-simulator.html', import.meta.url), 'utf8');
const skript = seite.slice(seite.indexOf('<script>') + 8, seite.lastIndexOf('</script>'));

/** Zeiger-Werkstatt starten, mit gegebener Breite der Zeichenfläche. */
function werkstatt(breite) {
  const teile = new Map(), element = () => {
    const attr = {}, horcher = {};
    return {
      style: {}, value: '', innerHTML: '', textContent: '', horcher,
      classList: { contains: () => false }, clientWidth: breite, clientHeight: 620,
      parentNode: { style: {}, getBoundingClientRect: () => ({ left: 0, width: breite }) },
      appendChild: (kind) => kind,
      addEventListener: (art, f) => { horcher[art] = f; },
      setAttribute: (k, v) => { attr[k] = String(v); }, getAttribute: (k) => attr[k] ?? null, removeAttribute: (k) => { delete attr[k]; },
      click() {}, remove() {},
    };
  };
  const $ = (id) => { if (!teile.has(id)) teile.set(id, element()); return teile.get(id); };
  $('zw-fStart').value = '6-8';
  const document = {
    getElementById: $, createElement: element, createElementNS: element, querySelector: () => null,
    body: element(), documentElement: { clientWidth: breite },
  };
  let datei = null;
  const URL = { createObjectURL: (b) => { datei = b; return 'blob:'; }, revokeObjectURL() {} };
  // liest eine „Datei“ ({ name, text }) sofort
  function FileReader() { this.readAsText = (f) => { this.result = f.text; this.onload(); }; }
  new Function('document', 'addEventListener', 'setTimeout', 'URL', 'FileReader', skript)(document, () => {}, () => {}, URL, FileReader);
  return {
    $: (id) => $('zw-' + id),
    uebung: (id) => $('zw-uebung').onchange.call({ value: id }),
    stand: async () => { $('zw-expJson').onclick(); return JSON.parse(await datei.text()); },
  };
}

test('Zeiger-Werkstatt: Klick auf die freie Fläche verkleinert die Felder nicht', () => {
  const w = werkstatt(416);
  w.uebung('suchbaum');               // der Baum wird verkleinert gezeichnet
  assert.ok(w.$('svg').getAttribute('viewBox'));
  w.$('modusF').onclick();
  assert.equal(w.$('svg').getAttribute('viewBox'), null);
  w.$('svg').horcher.pointerdown({ target: w.$('svg') });
  assert.equal(w.$('svg').getAttribute('viewBox'), null);
});

test('Zeiger-Werkstatt: neuer Knoten steht neben der umbrochenen Liste, nicht darunter', async () => {
  for (const breite of [324, 416]) {  // Handy und Schullaptop
    const w = werkstatt(breite);
    w.uebung('anfang');               // 3, 7, 9 in zwei Zeilen
    const vorher = (await w.stand()).nodes, unten = Math.max(...vorher.map((n) => n.y));
    assert.ok(unten > vorher[0].y, 'Liste ist umbrochen');
    w.$('neuNode').onclick();
    const neu = (await w.stand()).nodes.at(-1);
    assert.equal(neu.y, unten);
    assert.ok(vorher.every((n) => n.y !== neu.y || neu.x >= n.x + 140), 'kein Knoten wird verdeckt');
  }
});

test('Dijkstra-Simulator: Der Code wird umbrochen und die aktive Zeile bleibt im Kasten sichtbar', () => {
  assert.match(dijkstra, /\.dsim-code pre \{[^}]*white-space: pre-wrap/);
  const teile = new Map(), ZEILE = 22;
  const element = () => {
    const horcher = {}, kinder = [];
    const e = {
      value: '', textContent: '', checked: false, className: '', scrollTop: 0, clientHeight: 0, horcher, kinder,
      style: { setProperty() {} }, firstChild: null,
      appendChild(k) { k.nr = kinder.push(k) - 1; return k; },
      addEventListener: (art, f) => { horcher[art] = f; }, setAttribute() {}, removeChild() {}, focus() {},
      getElementsByClassName: (c) => kinder.filter((k) => k.className === c),
      get offsetTop() { return this.nr * ZEILE; }, offsetHeight: ZEILE,
    };
    Object.defineProperty(e, 'innerHTML', { get: () => '', set: () => { kinder.length = 0; } });
    return e;
  };
  const $ = (id) => { if (!teile.has(id)) teile.set(id, element()); return teile.get(id); };
  $('dsim-beispiel').value = 'b2';
  const pre = $('dsim-code'); pre.clientHeight = 10 * ZEILE;
  const document = { getElementById: $, createElement: element, createElementNS: element, createTextNode: element, addEventListener() {} };
  new Function('document', dijkstra.slice(dijkstra.indexOf('<script>') + 8, dijkstra.lastIndexOf('</script>')))(document);
  const sichtbar = () => {
    const a = pre.getElementsByClassName('aktiv');
    assert.ok(a.length, 'eine Zeile ist markiert');
    assert.ok(a[0].offsetTop >= pre.scrollTop && a.at(-1).offsetTop + ZEILE <= pre.scrollTop + pre.clientHeight, `Zeilen ${a[0].nr + 1} bis ${a.at(-1).nr + 1} bei scrollTop ${pre.scrollTop}`);
  };
  sichtbar();
  let n = 0;
  while (!$('dsim-weiter').disabled) { $('dsim-weiter').horcher.click(); sichtbar(); n++; }
  assert.ok(n > 10, 'der Lauf geht über viele Schritte');
  assert.ok(pre.scrollTop > 0, 'gerollt wurde der Codekasten');
  while (!$('dsim-zurueck').disabled) { $('dsim-zurueck').horcher.click(); sichtbar(); }
});

test('Zeiger-Werkstatt: falscher Name, Dezimalkomma und kaputte Datei werden benannt', async () => {
  const w = werkstatt(600);
  w.uebung('frei');
  const knoten = async () => (await w.stand()).nodes.length, vorher = await knoten();
  w.$('varname').value = 'class'; w.$('neuVar').onclick();
  assert.match(w.$('meldung').textContent, /„class“ ist in Python ein reserviertes Wort/);
  assert.equal(w.$('varname').getAttribute('aria-invalid'), 'true');
  w.$('varname').value = 'neu'; w.$('wert').value = '2,5'; w.$('neuNode').onclick();
  assert.match(w.$('meldung').textContent, /Dezimalzahlen mit Punkt.*2\.5/);
  assert.equal(await knoten(), vorher, 'nichts angelegt');
  const lade = (text) => w.$('datei').onchange({ target: { files: [{ name: 'x.json', text }], value: '' } });
  for (const [text, grund] of [['', /ist leer/], ['Hallo', /kein lesbares JSON/], ['[1]', /keine Datei der Zeiger-Werkstatt/],
    ['{"format":"zeiger-werkstatt","nodes":[null],"zeiger":[],"verbindungen":[]}', /Abschnitt „nodes“/]]) {
    lade(text);
    assert.match(w.$('meldung').textContent, grund);
    assert.match(w.$('meldung').textContent, /„JSON speichern“/);
    assert.equal(await knoten(), vorher, 'der alte Stand bleibt');
  }
});

test('Zeiger-Werkstatt: eine zweite Node mit demselben Wert außerhalb der Liste zählt nicht', async () => {
  const w = werkstatt(600);
  const mitZweiter = async (uebung, wert, variable) => {   // neue Node neben die Liste legen und die Variable darauf setzen
    w.uebung(uebung);
    const s = await w.stand(), id = Math.max(...s.nodes.map((n) => n.id)) + 1;
    s.nodes.push({ id, typ: 'liste', x: 40, y: 300, felder: { data: wert } });
    s.verbindungen = s.verbindungen.filter((v) => v.von.name !== variable).concat({ von: { art: 'zeiger', name: variable }, nach: id });
    return { s, id };
  };
  const pruefe = (s) => {
    w.$('datei').onchange({ target: { files: [{ name: 'x.json', text: JSON.stringify(s) }], value: '' } });
    w.$('pruefen').onclick();
    return w.$('meldung').textContent;
  };
  const { s, id } = await mitZweiter('enqueue', 'C', '__tail');
  s.nodes.push({ id: id + 1, typ: 'liste', x: 400, y: 150, felder: { data: 'C' } });
  s.verbindungen.push({ von: { art: 'node', id: 2, feld: 'next' }, nach: id + 1 });
  assert.match(pruefe(s), /zweite Node mit "C", die nicht in der Schlange hängt/);
  s.verbindungen.find((v) => v.von.name === '__tail').nach = id + 1;
  assert.match(pruefe(s), /^Richtig/);
  assert.match(pruefe((await mitZweiter('durchlaufen', 16, 'current')).s), /nicht in der Liste hängt/);
});

/** Skript einer Seite mit einer Attrappe starten, die jedes Element nur als Wertesack kennt. */
function starteSeite(html, werte = {}) {
  const teile = new Map(), element = () => {
    const horcher = {}, attr = {};
    return {
      value: '', textContent: '', innerHTML: '', className: '', checked: false, disabled: false, dataset: {}, style: { setProperty() {} }, horcher, getBoundingClientRect: () => ({ left: 0, top: 0, width: 600 }),
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, options: [],
      addEventListener: (art, f) => { horcher[art] = f; }, appendChild: (k) => k, querySelector: () => null, querySelectorAll: () => [],
      getElementsByClassName: () => [], removeChild() {}, focus() {},
      setAttribute: (k, v) => { attr[k] = String(v); }, getAttribute: (k) => attr[k] ?? null,
    };
  };
  const $ = (id) => { if (!teile.has(id)) teile.set(id, element()); return teile.get(id); };
  for (const [id, wert] of Object.entries(werte)) $(id).value = wert;
  const document = { getElementById: $, createElement: element, createElementNS: element, createTextNode: element, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
  new Function('document', 'window', html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>')))(document, { addEventListener() {} });
  return $;
}
const inhalt = (pfad) => readFile(new URL('../../inhalt/' + pfad, import.meta.url), 'utf8');

test('Dijkstra-Simulator: Bei einem Fehler im Kantenfeld wird nichts übernommen und die Stelle genannt', () => {
  const $ = starteSeite(dijkstra, { 'dsim-beispiel': 'b2' });
  const uebernimm = (t) => { $('dsim-kanten').value = t; $('dsim-uebernehmen').horcher.click(); return $('dsim-fehler').textContent; };
  assert.match(uebernimm('A-B (4), B-C'), /^Nichts übernommen\.\n„B-C“ \(Zeile 1\): Hinter der Kante fehlt das Gewicht/);
  assert.equal($('dsim-kanten').getAttribute('aria-invalid'), 'true');
  assert.match(uebernimm('A-B (4)\nA-B (7)'), /„A-B \(7\)“ \(Zeile 2\): Die Kante A–B steht schon mit Gewicht 4 da/);
  assert.match(uebernimm('A-B 4 km'), /keine Einheit/);
  assert.match(uebernimm(''), /Das Feld ist leer/);
  assert.equal(uebernimm('A-B (4), B-C (2)'), '');
});

test('Dijkstra-Simulator: erlaubte Schreibweisen bleiben erlaubt, die Meldung passt zum Fehler', () => {
  const $ = starteSeite(dijkstra, { 'dsim-beispiel': 'b2' });
  const uebernimm = (t) => { $('dsim-kanten').value = t; $('dsim-uebernehmen').horcher.click(); return $('dsim-fehler').textContent; };
  // dieselbe Kante zweimal (auch rückwärts), halbe Klammer, Komma zwischen zwei Ziffern vor der nächsten Kante
  for (const gut of ['A-B (4), B-A (4)', 'A-B (4)\nA-B (4)', 'A-B (4', 'A-B 4)', '1-2 5,2-3 4', 'A-B 5,3a-4 2']) assert.equal(uebernimm(gut), '', gut);
  for (const [falsch, grund] of [
    ['A-B (2,5)', /Gewichte nur als ganze Zahlen/], ['A-B vier', /als Zahl, z\. B\. 4 statt „vier“/], ['(4) A-B', /hinter der Kante: A-B \(4\)/],
    ['A-B (+4)', /ohne Pluszeichen/], ['A-B (4) (5)', /nur ein Gewicht/], ['A-B -', /Strich zu viel/], ['{A-B 4}', /ohne geschweifte Klammern/],
    ["{'A': {'B': 4}}", /Python-Dictionary/], ['x, y, z, w', /Und ein weiterer Eintrag\./],
  ]) assert.match(uebernimm(falsch), grund, falsch);
});

test('Sortierlabor: Ein früher Schritt zeigt keine Variablen, die erst später entstehen', async () => {
  const js = await inhalt('lb2-programmieren-algorithmen/sortierlabor.js');
  const spuren = new Function(js.slice(js.indexOf('/* ---------- kleine Helfer'), js.indexOf('/* ---------- Stil')) + 'return { spurMerge, spurQuick, spurQuickInPlace };')();
  const namen = (z) => z.vars.map((v) => v[0]);
  const merge = spuren.spurMerge([5, 2, 4, 1]);
  assert.deepEqual(namen(merge[0]), ['liste'], 'beim ersten Aufruf gibt es nur die Liste');
  assert.ok(merge.some((z) => namen(z).includes('rechts')), 'später kommen links und rechts dazu');
  for (const art of ['spurMerge', 'spurQuick', 'spurQuickInPlace']) {
    const spur = spuren[art]([5, 2, 4, 1]);
    assert.equal(new Set(spur.map((z) => z.vars)).size, spur.length, art + ': jeder Schritt hat seine eigene Variablenliste');
  }
});

test('Sortierlabor: unlesbare Einträge werden benannt', async () => {
  const js = await inhalt('lb2-programmieren-algorithmen/sortierlabor.js');
  const lies = new Function(js.slice(js.indexOf('function liesZahlen'), js.indexOf('function liesListe')) + 'return liesZahlen;')();
  assert.deepEqual(lies('[7, −3, 9]').liste, [7, -3, 9]);
  assert.match(lies('7, 3, a, 9').fehler, /^3\. Eintrag „a“ ist keine ganze Zahl/);
  assert.match(lies('5.000, 3').fehler, /ohne Punkt/);
  assert.match(lies('"7", "3"').fehler, /Anführungszeichen/);
  assert.match(lies('2,5').hinweis, /die zwei Zahlen 2 und 5/);
  assert.match(lies('2,5; 3,7').hinweis, /die zwei Zahlen 2 und 5/);
  assert.match(lies('-2,5').hinweis, /die zwei Zahlen -2 und 5/);
  // richtige Listen, auch ungleichmäßig getippt, bleiben ohne Hinweis
  for (const gut of ['7,3,9', '7, 3,9', '8,3 , 1', '7, 3, 9,', '7 3 9', '[7,3, 9]']) assert.equal(lies(gut).hinweis, '', gut);
});

test('Sortierlabor: merge mit richtigen Listen meldet nichts', async () => {
  const js = await inhalt('lb2-programmieren-algorithmen/sortierlabor.js');
  const teil = (von, bis) => js.slice(js.indexOf(von), js.indexOf(bis));
  const Labor = new Function(teil('function liesZahlen', 'function liesListe') + teil('function sortiertKopie', '/* ---------- Aufnahme')
    + 'function Labor() {}\n' + teil('Labor.prototype.uebernehmen', '// Verfahren oder Pivot gewechselt') + 'return Labor;')();
  const uebernimm = (links, rechts) => {
    const l = Object.assign(new Labor(), { verfahren: 'mergeteil', eingabeL: { value: links }, eingabeR: { value: rechts }, text: '', neu() {}, meckern(f, t) { this.text = t; }, sage(t) { this.text = t; } });
    l.uebernehmen();
    return l.text;
  };
  assert.equal(uebernimm('3,8', '2,5'), '');
  assert.equal(uebernimm('3, 8', '2, 5'), '');
  assert.match(uebernimm('8, 3', '2, 5'), /^merge braucht sortierte Listen\. links war nicht sortiert: aus 8, 3 wurde 3, 8\.$/);
});

test('Regelmaschine: widersprüchliche, wirkungslose und doppelte Regeln werden nicht aufgenommen', async () => {
  const $ = starteSeite(await inhalt('lb10-ki-projektmanagement/11-2-wissens-datenbasierte-ki/regelmaschine.html'));
  const dazu = (b1, b2, f) => { $('rm-b1').value = b1; $('rm-b2').value = b2; $('rm-f').value = String(f); $('rm-dazu').horcher.click(); return $('rm-dazu-info').textContent; };
  assert.match(dazu('kalt', 'nichtkalt', 0), /nie gleichzeitig wahr/);
  assert.match(dazu('nass', '-', 0), /steht schon in der Bedingung/);
  assert.match(dazu('regen', '-', 0), /gibt es schon als R1/);
  assert.match(dazu('wind30', '-', 0), /^Hinzugefügt als R8/);
  assert.match(dazu('wind30', 'wind30', 0), /gibt es schon als R8/);
});

test('Baum-Labor: Die Rückmeldung steht im angeklickten Knoten und widerspricht sich nicht', async () => {
  const $ = starteSeite(await inhalt('lb10-ki-projektmanagement/11-5-entscheidungsbaum/baum-labor.html'), { 'bl-daten': 'rad' });
  const waehle = (wahl) => {
    $('bl-daten').horcher.change();
    $('bl-wurzel').horcher.click({ target: { closest: () => ({ dataset: { wahl } }) } });
    return $('bl-wurzel').innerHTML.match(/<div class="klab-meldung"[^>]*>(.*?)<\/div>/)[1];
  };
  assert.match(waehle('0-0'), /Bodenfrost mit 2 Fehlern\. Regen hätte nur 0 Fehler/);
  const fertig = waehle('0-1');          // Regen trennt sofort vollständig
  assert.match(fertig, /Alle Blätter sind rein/);
  assert.doesNotMatch(fertig, /noch nicht rein/);
});
