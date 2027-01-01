// Seite „Labor herunterladen“: Labore und Funktionen auswählen, daraus eine HTML-Datei bauen.
import { h, knopf, melde, klartext, speicher, speichereDatei } from './kern.js';
import { APPS } from './apps.js';
import { zeichen } from './bilder.js';
import { ARTEN, GRUPPEN } from '../apps/diagramme/arten.js';
import { ALLGEMEIN, FUNKTIONEN, DIAGRAMMARTEN, BRAUCHT } from './funktionen.js';
import { baue, namen, weggelassen } from './packen.js';
import { text, adresse } from './umgebung.js';

const LABORE = Object.keys(FUNKTIONEN), ALLE = [...ALLGEMEIN, ...Object.values(FUNKTIONEN).flat()];
const TITEL = { apps: Object.fromEntries(LABORE.map((a) => [a, APPS[a].titel])), arten: Object.fromEntries(DIAGRAMMARTEN.map((a) => [a, ARTEN[a].titel])) };
const VORLAGEN = {
  alles: () => ({ titel: 'Informatiklabor', funktionen: ALLE.map(([n]) => n), aufgaben: true }),
  klausur: () => ({ titel: 'Klausur Informatik', funktionen: ALLE.filter(([, , weg]) => !weg).map(([n]) => n), aufgaben: false }),
};
const anfang = () => ({ apps: [...LABORE], arten: [...DIAGRAMMARTEN], dokumente: [], ...VORLAGEN.alles() });
let w = null;

const lies = async (pfad, binaer) => { if (!binaer) return text(pfad); const r = await fetch(adresse(pfad)); if (!r.ok) throw new Error('Eine Datei des Labors ließ sich nicht laden. Lade die Seite neu und versuche es noch einmal.'); return new Uint8Array(await r.arrayBuffer()); };

export function zeige(platz, doks) {
  if (!w) { w = { ...anfang(), ...speicher.lies('packen', {}) }; const nur = (l, da) => l.filter((x) => da.includes(x)); w.apps = nur(w.apps, LABORE); w.arten = nur(w.arten, DIAGRAMMARTEN); }
  w.dokumente = w.dokumente.filter((id) => doks.some((d) => d.id === id));
  const setze = (liste, name, an) => { w[liste] = an ? [...new Set([...w[liste], name])] : w[liste].filter((x) => x !== name); frisch(); };
  const haken = []; // [Eingabefeld, istAn, istErlaubt]
  const kasten = (titel, istAn, aendere, erlaubt = () => true) => { const i = h('input', { type: 'checkbox', onchange: () => aendere(i.checked) }); haken.push([i, istAn, erlaubt]); return h('label', { class: 'wahlzeile' }, i, h('span', {}, titel)); };
  const funktion = ([n, titel]) => kasten(titel, () => w.funktionen.includes(n), (an) => setze('funktionen', n, an), () => !BRAUCHT[n] || BRAUCHT[n].some((a) => w.arten.includes(a)));
  const vorlage = (v) => () => { Object.assign(w, VORLAGEN[v]()); name.value = w.titel; frisch(); };
  const name = h('input', { type: 'text', maxlength: 60, value: w.titel, oninput: () => { w.titel = name.value; merke(); } });
  const vAlles = h('button', { type: 'button', onclick: vorlage('alles') }, 'Alles'), vKlausur = h('button', { type: 'button', onclick: vorlage('klausur') }, 'Klausur');
  const labor = (a) => { const teil = h('div', { class: 'wahlen' }, FUNKTIONEN[a].map(funktion)), arten = a === 'diagramme' && h('div', { class: 'artenwahl' }, h('div', { class: 'artenkopf' }, h('h4', {}, 'Diagrammarten'), h('span', {}, knopf(null, 'Alle', () => { w.arten = [...DIAGRAMMARTEN]; frisch(); }, { klasse: 'still' }), knopf(null, 'Keine', () => { w.arten = []; frisch(); }, { klasse: 'still' }))), h('div', { class: 'artengruppen' }, GRUPPEN.map((g) => h('div', {}, h('h5', {}, g), DIAGRAMMARTEN.filter((x) => ARTEN[x].gruppe === g).map((x) => kasten(ARTEN[x].titel, () => w.arten.includes(x), (an) => setze('arten', x, an)))))));
    const i = h('input', { type: 'checkbox', onchange: () => setze('apps', a, i.checked) }); haken.push([i, () => w.apps.includes(a)]);
    const el = h('section', { class: 'laborwahl' + (arten ? ' breit' : ''), 'data-app': a }, h('label', { class: 'laborkopf' }, i, h('i', { html: zeichen(a) }), h('b', {}, APPS[a].titel)), teil, arten); el.frisch = () => { const an = w.apps.includes(a); el.classList.toggle('aus', !an); for (const x of el.querySelectorAll('.wahlen, .artenwahl')) x.hidden = !an; }; return el; };
  const labore = LABORE.map(labor), fehlt = h('p', { class: 'hilfe' }), los = knopf('laden', 'HTML-Datei herunterladen', lade, { klasse: 'haupt' });
  const dokliste = doks.length ? doks.map((d) => kasten(d.titel, () => w.dokumente.includes(d.id), (an) => setze('dokumente', d.id, an))) : h('p', { class: 'hilfe' }, 'Schreib das Aufgabenblatt als Dokument im Labor, dann kannst du es hier mitgeben.');
  const merke = () => speicher.schreibe('packen', w);
  const passt = (v) => { const s = VORLAGEN[v](); return s.aufgaben === w.aufgaben && s.funktionen.length === w.funktionen.length && s.funktionen.every((x) => w.funktionen.includes(x)); };
  function frisch() {
    for (const [i, an, erlaubt] of haken) { i.checked = an(); i.disabled = !!erlaubt && !erlaubt(); if (i.disabled) i.checked = false; }
    for (const l of labore) l.frisch(); vAlles.setAttribute('aria-pressed', String(passt('alles'))); vKlausur.setAttribute('aria-pressed', String(passt('klausur')));
    const problem = !w.apps.length ? 'Wähle mindestens ein Labor.' : w.apps.includes('diagramme') && !w.arten.length ? 'Wähle mindestens eine Diagrammart oder nimm „Diagramme“ heraus.' : '';
    los.disabled = !!problem; fehlt.classList.toggle('feldfehler', !!problem); const n = problem ? 0 : weggelassen(w, TITEL).length;
    fehlt.textContent = problem || `${w.apps.length === LABORE.length ? 'Alle Labore' : w.apps.length === 1 ? 'Ein Labor' : `${w.apps.length} Labore`}, ${n ? `${n} ${n === 1 ? 'Punkt' : 'Punkte'} abgewählt` : 'nichts abgewählt'}`; merke();
  }
  async function lade() {
    const beschriftung = los.lastChild; los.disabled = true; beschriftung.textContent = 'Wird gebaut …'; const titel = w.titel.trim() || 'Informatiklabor';
    try {
      const seite = await baue({ ...w, titel, funktionen: [...namen(w)], dokumente: w.dokumente.map((id) => doks.find((d) => d.id === id)).map((d) => ({ titel: d.titel, text: d.text })) }, lies, TITEL);
      await speichereDatei(titel.replace(/[^\wÄÖÜäöüß.-]+/g, '-').replace(/^-+|-+$/g, '') + '.html', seite, 'text/html'); melde(`Fertig, ${(new Blob([seite]).size / 1048576).toFixed(1).replace('.', ',')} MB. Öffne die Datei vor der Klausur einmal zur Probe.`, 'gut');
    } catch (e) { console.error(e); melde(`Das Herunterladen hat nicht geklappt: ${klartext(e, 'Prüfe die Internetverbindung und versuche es noch einmal.')}`, 'schlecht'); } finally { beschriftung.textContent = 'HTML-Datei herunterladen'; frisch(); }
  }
  platz.replaceChildren(
    h('a', { class: 'zurueck', href: '#start' }, 'Zurück zur Übersicht'), h('h2', {}, 'Labor herunterladen'),
    h('p', { class: 'einleitung' }, 'Du bekommst eine HTML-Datei, die sich mit einem Doppelklick im Browser öffnet und ohne Internet läuft. Was du hier abwählst, wird nicht in die Datei geschrieben und lässt sich dort auch nicht wieder einschalten.'),
    h('div', { class: 'packkopf' }, h('div', { class: 'feld' }, 'Vorlage', h('div', { class: 'reihe-wahl', role: 'group', 'aria-label': 'Vorlage' }, vAlles, vKlausur)), h('label', { class: 'feld' }, 'Name', name)),
    h('div', { class: 'laborwahlen' }, labore),
    h('div', { class: 'packrest' }, h('section', {}, h('h3', {}, 'Überall'), ALLGEMEIN.map(funktion)), h('section', {}, h('h3', {}, 'Aufgaben'), kasten('Übungsaufgaben des Labors', () => w.aufgaben, (an) => { w.aufgaben = an; frisch(); }), h('h4', {}, 'Meine Dokumente als Aufgabenblatt'), dokliste),
      h('section', {}, h('h3', {}, 'Gut zu wissen'), h('ul', {}, h('li', {}, 'Die Datei braucht einen Rechner mit Chrome, Edge, Firefox oder Safari. Auf dem iPad zeigt die App „Dateien“ sie nur als Vorschau, dort läuft sie nicht.'), h('li', {}, 'In der Datei steht unten, was fehlt und wann sie erstellt wurde. So siehst du in der Klausur, ob die richtige Fassung offen ist.'), h('li', {}, 'Andere Programme und Internetseiten sperrt die Datei nicht. Dafür braucht der Rechner einen Prüfungsmodus.'), h('li', {}, 'Die Simulationen der Kursseite sind nicht dabei.')))),
    h('div', { class: 'packfuss' }, fehlt, los));
  frisch();
}
