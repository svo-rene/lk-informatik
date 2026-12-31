import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mischeDoks, klartext, leseDauer } from '../js/kern.js';
import { findeFremd, ersetzeFremd, sagFremd, zeichenName } from '../js/fremdzeichen.js';
import { liesDatei, dateiFehler, sicherungGrund } from '../js/dateien.js';
import { blockStelle, kopfUndText, chipPruefung, pruefInhalte } from '../js/doku.js';

const d = (id, zeit, text = id) => ({ id, zeit, text, titel: id });
const ids = (l) => l.map((x) => x.id + ':' + x.text).join(' ');

test('Mehrere Reiter: Dokumente eines anderen Reiters gehen beim Speichern nicht verloren', () => {
  // Dieser Reiter kennt a, der andere hat b angelegt; danach wird hier a geändert.
  const hier = [d('a', 30, 'a neu')], gespeichert = [d('b', 20), d('a', 10)];
  assert.equal(ids(mischeDoks(hier, gespeichert, new Set(['a']), 10)), 'b:b a:a neu');
});
test('Mehrere Reiter: Neueres gewinnt, das Dokument bleibt dasselbe Objekt', () => {
  const a = d('a', 10), l = mischeDoks([a], [d('a', 20, 'von dort')], new Set(['a']), 10);
  assert.equal(l[0], a); assert.equal(a.text, 'von dort');
});
test('Mehrere Reiter: anderswo Gelöschtes verschwindet, hier Gelöschtes bleibt gelöscht', () => {
  assert.equal(ids(mischeDoks([d('a', 1), d('b', 1)], [d('a', 1)], new Set(['a', 'b']), 5)), 'a:a');
  assert.equal(ids(mischeDoks([d('a', 1)], [d('a', 1), d('b', 1)], new Set(['a', 'b']), 5)), 'a:a');
  // seit dem letzten Abgleich weiterbearbeitet: bleibt trotz Löschen anderswo
  assert.equal(ids(mischeDoks([d('a', 9)], [], new Set(['a']), 5)), 'a:a');
  // gerade erst hier angelegt
  assert.equal(ids(mischeDoks([d('n', 1)], [], new Set(), 5)), 'n:n');
});
test('Zugeklappte Prüfung nennt die Zahl der Angaben in richtigem Deutsch', () => {
  assert.equal(chipPruefung('tabelle: Buch'), 'Prüfung mit 1 Angabe');
  assert.equal(chipPruefung('a: 1\nb: 2'), 'Prüfung mit 2 Angaben');
});
test('Geleerte Prüfblöcke werden nicht zugeklappt (sonst bleibt der Editor leer)', () => {
  const t = '```pruefen daten\n\n```\n\nText\n\n```pruefen daten\n```\n\n```app daten X\n{}\n```\n\n```pruefen netz\nping: a -> b\n```\n';
  const l = pruefInhalte(t);
  assert.deepEqual(l.map(([a, b]) => t.slice(a, b)), ['ping: a -> b']);
});
test('Neue Blöcke landen hinter einem Block, nicht darin', () => {
  const t = 'Text\n\n```tipp Tipp\nInhalt\n```\nSchluss';
  const zu = t.indexOf('\n```\n') + 4;
  for (const pos of [t.indexOf('```tipp'), t.indexOf('Inhalt') + 2, zu]) assert.equal(blockStelle(t, pos), zu);
  assert.equal(blockStelle(t, 1), 4);
  assert.equal(blockStelle(t, t.length), t.length);
  assert.equal(kopfUndText(t).text, t);
});

// Die Verwaltung der Stände steht in start.js zwischen zwei festen Zeilen. Sie läuft hier mit Attrappen statt Browser.
const quelle = readFileSync(new URL('../js/start.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const teil = quelle.slice(quelle.indexOf('// ---------------------------------------------------------------- Stände der Apps'), quelle.indexOf('function zeichneDoku()'));
const BLATT = (t) => '```app netz Netz\n{"t":"' + t + '"}\n```';
function labor({ platz = Infinity } = {}) {
  const lager = new Map(), fragen = [], antworten = [], ui = { dok: null, app: 'netz', modus: 'beide' };
  const groesse = (k, v) => [...lager].reduce((n, [x, w]) => n + (x === k ? 0 : w.length), v.length);
  const speicher = { lies: (k) => (lager.has(k) ? JSON.parse(lager.get(k)) : null), schreibe(k, v) { const s = JSON.stringify(v); if (groesse(k, s) > platz) return false; lager.set(k, s); return true; }, weg: (k) => lager.delete(k) };
  const umwelt = {
    speicher, ui, APPS: { netz: { titel: 'Netzwerke' }, daten: { titel: 'Datenbank' } }, ladeApp: async () => ({ leer: () => ({}), anfang: () => ({ t: 'Beispiel' }) }),
    dialog: async (titel) => { fragen.push(titel); return antworten.shift() ?? 'nein'; }, melde: () => {}, verzoegert: (f) => f,
    doks: [{ id: 'A', aufgabe: 'a' }, { id: 'B', aufgabe: 'b' }], aufgaben: [{ slug: 'a', app: 'netz' }, { slug: 'b', app: 'netz' }],
    schmal: () => false, setzeModus() {}, uiSichern() {}, zeigeArbeit: async () => {}, location: { hash: '#netz' }, history: { replaceState() {} },
  };
  const f = new Function(...Object.keys(umwelt), 'let laufend = null;\n' + teil + '\nreturn { bringeStand, standSetzen, vermerke, altVermerk, holeFremd, zeige: (l) => { laufend = l; } };')(...Object.values(umwelt));
  const aufgabe = (slug, neu = false) => f.bringeStand({ app: 'netz', slug }, BLATT('Start ' + slug), neu);
  /** Selbst etwas bauen, während der Stand zur Aufgabe slug (oder zu keiner) gehört */
  const baue = (slug, t) => { speicher.schreibe('stand.netz', { t }); f.vermerke('netz', slug, true); };
  return { ...f, speicher, fragen, antworten, ui, aufgabe, baue, stand: () => speicher.lies('stand.netz')?.t, abgelegt: (slug) => speicher.lies('arbeit.netz.' + slug)?.t };
}

test('Karte einer Aufgabe: aufgehobene Arbeit kommt zuerst zurück und geht beim Wechseln nicht verloren', async () => {
  const l = labor();
  await l.aufgabe('a'); l.baue('a', 'meins A');
  await l.aufgabe('b'); assert.equal(l.stand(), 'Start b'); assert.equal(l.abgelegt('a'), 'meins A');
  l.ui.dok = 'A'; // Blatt a neben dem Stand von b: „In der App öffnen“
  await l.standSetzen('netz', { t: 'Start a' }, 'Karte');
  assert.equal(l.stand(), 'meins A'); assert.equal(l.fragen.length, 0);
  await l.aufgabe('b'); await l.aufgabe('a');
  assert.equal(l.stand(), 'meins A');
});
test('„Meins behalten“ verdrängt keine aufgehobene Arbeit', async () => {
  const l = labor();
  await l.aufgabe('a'); l.baue('a', 'meins A');
  await l.aufgabe('b'); l.baue(null, 'frei gebaut');
  l.antworten.push('nein'); await l.aufgabe('a'); assert.equal(l.stand(), 'frei gebaut');
  l.antworten.push('ja'); await l.aufgabe('b');
  assert.equal(l.abgelegt('a'), 'meins A');
});
test('Alte Arbeit ohne Vermerk landet nicht bei einer nie geöffneten Aufgabe', async () => {
  const l = labor();
  l.speicher.schreibe('stand.netz', { t: 'aus Aufgabe a, alte Fassung' });
  l.antworten.push('nein'); await l.aufgabe('b', true); // b zum ersten Mal
  l.antworten.push('nein'); await l.aufgabe('a');
  assert.equal(l.stand(), 'aus Aufgabe a, alte Fassung');
  await l.aufgabe('b'); assert.equal(l.abgelegt('a'), 'aus Aufgabe a, alte Fassung'); assert.equal(l.abgelegt('b'), undefined);
});
test('Freie Arbeit dieser Fassung zählt nach „Meins behalten“ auch bei einer neuen Aufgabe', async () => {
  const l = labor();
  l.speicher.schreibe('stand.netz', { t: 'frei gebaut' }); l.speicher.schreibe('herkunft.netz', { slug: null, eigen: true, zeit: 5 });
  l.antworten.push('nein'); await l.aufgabe('b', true);
  await l.aufgabe('a', true); assert.equal(l.abgelegt('b'), 'frei gebaut'); assert.equal(l.stand(), 'Start a');
});
test('Zwei Reiter: Ist der andere schon weiter, übernimmt dieser die aufgehobene Fassung', async () => {
  const l = labor();
  let gezeigt = { t: 'alt' };
  l.zeige({ app: 'netz', slug: 'a', eigen: true, zeit: 1, voll: JSON.stringify(gezeigt), kern: JSON.stringify(gezeigt), da: true, ansicht: { holen: () => gezeigt, setzen: async (s) => { gezeigt = s; } } });
  l.speicher.schreibe('herkunft.netz', { slug: 'b', eigen: false, zeit: 2 });
  l.speicher.schreibe('arbeit.netz.a', { t: 'neuer' });
  await l.holeFremd();
  assert.equal(gezeigt.t, 'neuer');
});
test('Voller Speicher: Beim Aufheben wird zuerst Platz geschaffen', async () => {
  const l = labor({ platz: 700 }), gross = 'x'.repeat(400);
  await l.aufgabe('a'); l.baue('a', gross);
  await l.aufgabe('b');
  assert.equal(l.abgelegt('a'), gross); assert.equal(l.stand(), 'Start b');
});
test('Alter Stand der Datenbank-App: Das korrigierte Beispiel allein ist keine eigene Arbeit', () => {
  const beispiel = { name: 'Schule', sql: 'SELECT 1', skript: 'neu' }, m = { leer: () => ({}), anfang: () => beispiel };
  for (const [alt, eigen] of [[{ ...beispiel, skript: 'alt', bereich: 'sql' }, false], [{ ...beispiel, sql: 'SELECT 2' }, true], [{ name: 'Schule', sql: 'SELECT 1', db: 'AA==' }, true]]) {
    const l = labor(); l.speicher.schreibe('stand.daten', alt);
    assert.equal(l.altVermerk('daten', m).eigen, eigen);
  }
});

// ---------------------------------------------------------------- Fehlermeldungen
test('klartext: eigene deutsche Meldungen bleiben, englische Programmfehler nicht', () => {
  assert.equal(klartext(new Error('Die Datei ist leer.'), 'sonst'), 'Die Datei ist leer.');
  assert.equal(klartext('Gib einen Namen ein.'), 'Gib einen Namen ein.');
  for (const e of [new TypeError("Cannot read properties of undefined"), new RangeError('Offset is outside the bounds'), new SyntaxError('Unexpected token'), new DOMException('quota', 'QuotaExceededError'), {}, undefined])
    assert.equal(klartext(e, 'Die Datei ist beschädigt.'), 'Die Datei ist beschädigt.');
});
test('Kurzmeldungen: Lesezeit wächst mit dem Text und bleibt in Grenzen', () => {
  assert.equal(leseDauer('Kopiert.'), 4000);
  assert.equal(leseDauer('x'.repeat(100)), 8500);
  assert.equal(leseDauer('x'.repeat(1000)), 20000);
  assert.equal(leseDauer('Gelöscht.', true), 8000);
});
test('Fremde Zeichen: finden, benennen, ersetzen', () => {
  assert.equal(findeFremd('name = "a b" # c`d`'), null);
  const f = findeFremd('x = „Hallo“');
  assert.deepEqual([f.stelle, f.code, f.art, f.ersatz], [4, 'U+201E', 'anfuehrung', '"']);
  assert.equal(sagFremd(f), 'Das Zeichen „ ist ein typografisches Anführungszeichen. Tippe stattdessen " (Umschalt + 2).');
  assert.match(sagFremd(findeFremd('a\u00a0b')), /geschütztes Leerzeichen.*sieht es nicht/);
  assert.equal(findeFremd('3 × 4'), null); assert.equal(findeFremd('3 × 4', ['rechen']).ersatz, '*');
  assert.equal(ersetzeFremd('‚a‘ – b\u200bc\u00a0d ×'), "'a' - bc d ×");
  assert.deepEqual([zeichenName(' '), zeichenName('\u00a0'), zeichenName('a')], ['Leerzeichen', 'geschütztes Leerzeichen', '„a“']);
});

const datei = (inhalt, name) => new File([inhalt], name);
const oeffne = (inhalt, name, app = null) => liesDatei(datei(inhalt, name), { app, stand: async () => ({}) });
test('Dateien: leer, umbenannt oder kein Text wird gleich benannt', async () => {
  assert.match(await dateiFehler(datei('', 'a.py')), /leer/);
  assert.match(await dateiFehler(datei(new Uint8Array([0x50, 0x4b, 3, 4, 0, 0]), 'noten.csv')), /keine CSV-Datei.*umbenannt/);
  assert.match(await dateiFehler(datei(new Uint8Array([1, 0, 2, 0, 3]), 'prog.asm')), /keine Textdatei/);
  assert.match(await dateiFehler(datei(new Uint8Array([0xff, 0xfe, 65, 0]), 'a.csv')), /UTF-16/);
  assert.equal(await dateiFehler(datei(new Uint8Array([35, 32, 0xe4, 13, 10]), 'ansi.py')), ''); // Windows-1252 bleibt erlaubt
  assert.equal(await dateiFehler(datei(new Uint8Array([0, 1, 2]), 'bild.png')), '');
});
test('Dateien: unpassende Endungen sagen, was stattdessen geht', async () => {
  await assert.rejects(oeffne('x', 'ohne'), /keine Endung/);
  await assert.rejects(oeffne('x', 'noten.xlsx'), /CSV UTF-8/);
  await assert.rejects(oeffne('x', 'brief.docx'), /\.txt/);
  await assert.rejects(oeffne('x', 'a.circ', 'logik'), /„Logik“ öffnet \.lsim und \.json\./);
  await assert.rejects(oeffne('{\n"a": 1,\n}', 'k.json'), /Zeile 3/);
  await assert.rejects(oeffne('{"art":"labor-datei","app":"logik"}', 'f.json'), /Stand der App fehlt/);
});
test('Sicherung: unvollständige wird vor dem Wiederherstellen abgelehnt', () => {
  const gut = { art: 'labor-sicherung', doks: [{ id: 'a', titel: 'A', text: '' }], staende: {} };
  assert.equal(sicherungGrund(gut), '');
  assert.match(sicherungGrund({ art: 'labor-sicherung' }), /unvollständig.*nichts verändert/);
  assert.match(sicherungGrund({ ...gut, doks: [{ id: 'a' }] }), /unvollständig/);
  assert.match(sicherungGrund({ art: 'labor-datei', app: 'logik', stand: {} }), /einzelnen App/);
  assert.match(sicherungGrund(null), /keine Sicherung/);
});

test('Seite „Herunterladen“: alle Abschnitte der Startseite sind ausgeblendet, auch die Simulationen der Kursseite', () => {
  const lies = (n) => readFileSync(new URL('../' + n, import.meta.url), 'utf8');
  const weg = lies('css/apps.css').match(/\.packt :is\(([^)]*)\) \{ display: none; \}/)[1].split(', ');
  const abschnitte = [...lies('index.html').matchAll(/<section id="([\w-]+)"/g)].map((m) => m[1]).filter((x) => x !== 'packen');
  // #labore legt start.js an, wenn bauen.py Simulationen eingetragen hat
  assert.match(lies('js/start.js'), /id: 'labore'/);
  for (const id of [...abschnitte, 'labore']) assert.ok(weg.includes('#' + id), id);
});
