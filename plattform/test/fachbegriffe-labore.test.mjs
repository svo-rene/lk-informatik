// Fachbegriffe in GUI-Designer, Automaten, KI und Zahlen: so wie auf den Kursseiten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as A from '../apps/automaten/modell.js';
import * as K from '../apps/ki/modell.js';
import { genauigkeit } from '../apps/ki/zeichnen.js';
import { bericht } from '../apps/ki/bericht.js';
import { BEISPIELE } from '../apps/ki/beispiele.js';
import { inhalt } from '../apps/zahlen/zeichnen.js';

const quelle = (n) => readFileSync(new URL(`../apps/${n}`, import.meta.url), 'utf8');
const beispiel = (t) => structuredClone(BEISPIELE.find((x) => x.titel.includes(t)).stand);

test('GUI-Designer: Steuerelement statt Baustein', () => {
  const q = quelle('python/designer.js');
  assert.match(q, /Zieh Steuerelemente \(Widgets\) auf das Fenster/);
  assert.match(q, /auf ein Steuerelement springt zu seiner Ereignismethode/);
  // in keinem Text, den man sieht (Kommentare dürfen beim Bild vom Baustein bleiben)
  assert.doesNotMatch(q.replace(/\/\*\*.*?\*\/|\/\/.*$/gm, ''), /Baustein/);
});

test('Grammatik: Produktionsregeln', () => {
  assert.equal(A.grammatikGrund(A.lieseGrammatik('')), 'Schreibe zuerst Produktionsregeln.');
  assert.match(A.lieseGrammatik('G = ({S}, {a}, P, S)\nP = {S -> a}').fehler[0].text, /Schreibe nur die Produktionsregeln/);
  assert.match(A.pruefe({ grammatik: '' }, { bereich: 'grammatik', akzeptiert: 'a' }).at(-1).text, /noch keine Produktionsregeln.*in das Feld „Produktionsregeln“/);
  const q = quelle('automaten/ansicht.js');
  assert.match(q, /h\('h3', \{\}, 'Produktionsregeln'\)/); assert.match(q, /'aria-label': 'Produktionsregeln'/); assert.match(q, /Schreibe Produktionsregeln auf/);
});

test('Turingmaschine: Die Meldung zum leeren Feld passt zur Zeichentaste', () => {
  const tm = (text) => ({ typ: 'TM', zustaende: [{ id: 'a', name: 'q0', start: true }, { id: 'b', name: 'q1', end: true }], kanten: [{ von: 'a', nach: 'b', text }] });
  // ε bleibt beim Wechsel vom NEA stehen, ein leerer Teil entsteht beim Tippen
  for (const text of ['ε', 'ε:1,R', '1:ε,R', ':1,N', '1:,N']) assert.match(A.kantenFehler(tm(text))[0].text, /leere Feld schreibst du □(, nicht ε)?\. Drücke die Taste □ oder tippe _\.$/, text);
  assert.ok(A.kantenFehler(tm('ε:1,R'))[0].text.includes('nicht ε'));
  for (const text of ['_:1,N', '□:□,L', '1:_,R; 0:□,N']) assert.deepEqual(A.kantenFehler(tm(text)), [], text);
  // die Taste, von der die Meldung spricht, gibt es
  assert.match(quelle('automaten/ansicht.js'), /TM: \[\{ zeichen: M\.LEER/); assert.equal(A.LEER, '□');
});

test('KI: Zielgröße, Merkmale und Trennkriterium', () => {
  const q = quelle('ki/ansicht.js');
  for (const t of ['Zielgröße (wird vorhergesagt)', 'Merkmale (daraus wird gelernt)', 'Trennkriterium (beste Frage)']) assert.ok(q.includes(t), t);
  const s = beispiel('Mensa');
  assert.match(K.fehlt({ ...s, ziel: -1 }, 'baum'), /^Wähle eine Zielgröße/);
  assert.match(K.fehlt({ ...s, zeilen: s.zeilen.map((z) => [...z.slice(0, 4), 'ja']) }, 'baum'), /^Die Zielgröße braucht/);
  assert.match(K.fehlt({ ...s, ziel: 0, merkmale: [1] }, 'baum'), /^Die Zielgröße hat 10 verschiedene Werte/);
  assert.equal(K.pruefe(s, { ziel: 'Mensa' })[0].text, 'Die Zielgröße ist Mensa.');
  assert.equal(K.pruefe(s, { ziel: 'Stufe' })[0].text, 'Wähle Stufe als Zielgröße.');
  const faelle = K.pruefe(s, { verfahren: 'baum', fall: 'nein; Regen; Sek II -> ja\nnein; Regen; Sek II -> nein' }).map((x) => x.text);
  assert.equal(faelle[1], 'Für nein; Regen; Sek II wird ja vorhergesagt.');
  assert.equal(faelle[2], 'Für nein; Regen; Sek II wird ja vorhergesagt, erwartet ist nein.');
  const pdf = bericht(s);
  assert.match(pdf, /Zielgröße/); assert.match(pdf, /Trennkriterium/);
});

test('KI: Konfusionsmatrix und Verallgemeinerung', () => {
  const s = beispiel('Mensa'), html = genauigkeit(s, K.modellFuer(s));
  // zwei Kopfzeilen: „vorhergesagt“ steht einmal über den Klassen, sonst wird die Matrix breiter als das PDF-Blatt
  const kopf = html.match(/<table class="kr-liste ki-matrix">(<tr>.*?<\/tr><tr>.*?<\/tr>)/)[1].replace(/<(\/?)(t[rh])[^>]*>/g, '<$1$2>');
  assert.equal(kopf, '<tr><th>tatsächlich</th><th>vorhergesagt</th></tr><tr><th>ja</th><th>nein</th></tr>');
  assert.match(html, /colspan="2"[^>]*>vorhergesagt</);
  assert.match(html, /<tr><th scope="row">ja<\/th>/);
  assert.doesNotMatch(html, /wirklich|erkannt/);
  assert.match(html, /Ohne Testdaten weißt du nichts über die Verallgemeinerung/);
});

test('Zahlen: Bitmuster und Gleitkomma', () => {
  assert.match(inhalt.komplement({ zahl: '-7', bits: 8 }, true), /Dasselbe Bitmuster, zwei Zahlen/);
  const q = quelle('zahlen/ansicht.js');
  assert.match(q, /gleit: 'Der Exponent gibt an, wo das Komma steht\./);
  assert.match(q, /Dieses Bitmuster bedeutet/);
});
