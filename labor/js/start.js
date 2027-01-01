// Startseite, Arbeitsfläche und alles, was gespeichert wird.
import { h, knopf, menue, schalterreihe, speicher, melde, meldeWeg, klartext, verzoegert, waehleDatei, speichereDatei, dialog, frage, klemme, mischeDoks } from './kern.js';
import { APPS, KERN, SIMULATIONEN, NAME, ladeApp } from './apps.js';
import { szene, zeichen } from './bilder.js';
import { macheDoku, kopfUndText } from './doku.js';
import { speichern } from './dateien.js';
import { drucke } from './bericht.js';
/*[oeffnen*/ import { liesDatei, dateiFehler, sicherungGrund } from './dateien.js'; /*]*/
import { PAKET, text } from './umgebung.js';

const start = document.querySelector('#start'), arbeit = document.querySelector('#arbeit');
const ui = { modus: 'beide', teil: 42, dok: null, app: 'automaten', ansicht: 'schreiben', stufe: 'alle', ...speicher.lies('ui', {}) };
if (!APPS[ui.app]) ui.app = KERN[0];
let doks = speicher.lies('doks', []);
let aufgaben = [], aufgabenFehlen = false;
const uiSichern = () => speicher.schreibe('ui', ui);
// Solange nicht gespeichert werden kann, steht das da.
let speicherWarnung = null;
function meldeSpeicher(ging) {
  if (ging) { speicherWarnung?.weg(); speicherWarnung = null; return; }
  speicherWarnung ??= melde(speicher.voll ? 'Nicht gespeichert: Der Speicher des Browsers ist voll. Sichere deine Arbeit mit „Alles sichern“ auf der Startseite und lösche dann alte Dokumente.' : 'Nicht gespeichert: Dieser Browser kann nichts dauerhaft speichern. Sichere deine Arbeit als Datei.', 'bleibt');
}
// Andere Reiter schreiben dieselbe Liste. Deshalb wird vor jedem Schreiben abgeglichen.
let bekannt = new Set(), abgeglichen = 0;
const merkeAbgleich = (l) => { bekannt = new Set(l.map((d) => d.id)); abgeglichen = Date.now(); };
function gleicheDoks() { const da = speicher.lies('doks', []); doks = mischeDoks(doks, da, bekannt, abgeglichen); merkeAbgleich(da); }
merkeAbgleich(doks);
const doksSichern = verzoegert(() => { gleicheDoks(); meldeSpeicher(speicher.schreibe('doks', doks)); merkeAbgleich(doks); }, 300);
const datum = (t) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) + ', ' + new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

// ---------------------------------------------------------------- Dokumente
const neueId = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
function neuesDok(titel, text, mehr = {}) { const d = { id: neueId(), titel, text, zeit: Date.now(), ...mehr }; doks.unshift(d); doksSichern(); return d; }
function loescheDok(d) {
  const i = doks.indexOf(d);
  if (i < 0) return; // inzwischen in einem anderen Reiter gelöscht
  doks.splice(i, 1); doksSichern();
  if (ui.dok === d.id) { ui.dok = null; uiSichern(); }
  zeichneListen(); if (!arbeit.hidden) zeichneDoku();
  melde(`„${d.titel}“ gelöscht.`, '', ['Rückgängig', () => { doks.splice(i, 0, d); doksSichern(); zeichneListen(); if (!arbeit.hidden) zeichneDoku(); }]);
}
/** Eine beliebige Datei öffnen: eigene Datei, Sicherung, Markdown oder das Format einer App */
async function oeffneDatei(f) {
  f ??= await waehleDatei(''); if (!f) return;
  meldeWeg(); // ein neuer Versuch
  try {
    const grund = await dateiFehler(f); if (grund) throw new Error(grund);
    if (laufend?.ansicht.nimmDatei?.(f)) return;
    const r = await liesDatei(f, { app: arbeit.hidden ? null : ui.app, stand: standHolen });
    if (r.art === 'sicherung') { const g = sicherungGrund(r.daten); if (g) throw new Error(g); if (await frage('Sicherung wiederherstellen?', 'Der Stand der Apps wird durch den aus der Sicherung ersetzt. Deine Dokumente bleiben erhalten.', 'Wiederherstellen')) wiederherstellen(r.daten); return; }
    if (r.art === 'dokument') { const { kopf, text } = kopfUndText(r.text); oeffneDok(neuesDok(kopf.titel ?? text.match(/^#\s+(.+)$/m)?.[1] ?? r.name, text)); return; }
    if (r.dokument) { const { titel, text, aufgabe } = r.dokument, d = doks.find((x) => x.titel === titel && x.text === text) ?? neuesDok(titel || r.name, String(text ?? ''), aufgabe ? { aufgabe } : {}); Object.assign(ui, { dok: d.id, ansicht: text?.trim() ? 'lesen' : 'schreiben', modus: ui.modus === 'app' && !schmal() ? 'beide' : ui.modus }); uiSichern(); if (!arbeit.hidden) { setzeModus(); zeichneDoku(); } }
    else if (arbeit.hidden) { Object.assign(ui, { dok: null, modus: schmal() ? 'app' : ui.modus === 'notizen' ? 'beide' : ui.modus }); uiSichern(); }
    await standSetzen(r.app, r.stand, r.name, { datei: true });
    if (r.hinweise?.length) dialog(`Aus ${f.name} übernommen`, h('div', {}, h('p', {}, 'Nicht alles gibt es hier auch:'), h('ul', {}, r.hinweise.map((x) => h('li', {}, x)))));
  } catch (e) { console.error(e); await nichtGeoeffnet(f, klartext(e, 'Die Datei ist beschädigt oder unvollständig. Speichere sie im Ursprungsprogramm neu und öffne sie noch einmal.')); }
}
/** Nennt der Grund eine Zeile, wird sie gezeigt: In der App kann man sie ja nicht ansehen. */
async function nichtGeoeffnet(f, grund) {
  const satz = `„${f.name}“ ließ sich nicht öffnen.`, n = +(grund.match(/^Zeile (\d+):/)?.[1] ?? 0);
  const zeilen = n ? (await f.text().catch(() => '')).trimEnd().split(/\r?\n/) : [];
  if (!n || n > zeilen.length) { melde(`${satz} ${grund}`, 'schlecht'); return; }
  const stelle = [n - 1, n, n + 1].filter((i) => i >= 1 && i <= zeilen.length).map((i) => h(i === n ? 'mark' : 'span', {}, `${i}   ${zeilen[i - 1]}`));
  await dialog('Datei nicht geöffnet', h('div', {}, h('p', {}, satz), h('p', {}, grund), h('div', { class: 'fehlerstelle mono' }, stelle)));
}
const dateiSpeichern = async (e, start) => {
  const app = ui.app, dok = doks.find((d) => d.id === ui.dok) ?? null, da = laufend?.app === app ? laufend.ansicht : null;
  if (APPS[app].extern) { if (start === 'pdf' && dok) await drucke({ app: null, dok }, dok.titel); else melde('Eine Simulation hat keinen Stand zum Speichern.'); return; }
  try { await speichern(app, structuredClone(da ? da.alles?.() ?? da.holen() : await standHolen(app)), dok, { aktuell: da?.aktuell?.(), start }); } catch (x) { console.error(x); melde(`Speichern ging nicht. ${klartext(x, 'Versuch ein anderes Format, „Informatiklabor“ geht immer.')}`, 'schlecht'); }
};
// Dateien lassen sich auch ins Fenster ziehen
const mitDateien = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
addEventListener('dragover', (e) => { if (mitDateien(e)) { e.preventDefault(); e.stopPropagation(); /*[oeffnen*/ document.body.classList.add('ablegen'); /*]*/ } }, true);
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('ablegen'); });
addEventListener('drop', (e) => { document.body.classList.remove('ablegen'); if (mitDateien(e)) { e.preventDefault(); e.stopPropagation(); /*[oeffnen*/ if (e.dataTransfer.files[0]) oeffneDatei(e.dataTransfer.files[0]); /*]*/ } }, true);
const aufgabeText = async (slug) => kopfUndText(await text(`aufgaben/${slug}.md`)).text;
async function oeffneAufgabe(slug) {
  const a = aufgaben.find((x) => x.slug === slug);
  if (!a) { melde(aufgabenFehlen ? 'Die Aufgaben ließen sich nicht laden. Prüfe die Internetverbindung und lade die Seite neu.' : 'Diese Aufgabe gibt es nicht. Vielleicht ist der Link unvollständig.', 'schlecht'); location.hash = ''; return; }
  let d = doks.find((x) => x.aufgabe === slug);
  const neu = !d;
  if (neu) {
    // Die Adresse wird wieder frei, damit ein zweiter Klick es noch einmal versucht.
    try { d = neuesDok(a.titel, await aufgabeText(slug), { aufgabe: slug }); } catch (e) { melde(`Das Aufgabenblatt ließ sich nicht laden. ${klartext(e, 'Prüfe die Internetverbindung und versuche es noch einmal.')}`, 'schlecht'); history.replaceState(null, '', location.href.split('#')[0]); return; }
  }
  try { await bringeStand(a, await aufgabeText(slug).catch(() => d.text), neu); } catch (e) { console.error(e); melde(`Der Startstand der Aufgabe ließ sich nicht öffnen. ${klartext(e, 'Er ist fehlerhaft. Das Aufgabenblatt kannst du trotzdem lesen.')}`, 'schlecht'); }
  ui.zuletzt = { ...ui.zuletzt, [a.app]: d.id };
  Object.assign(ui, { dok: d.id, app: a.app, ansicht: 'lesen', modus: ui.modus === 'app' ? (schmal() ? 'notizen' : 'beide') : ui.modus });
  uiSichern();
  history.replaceState(null, '', '#' + a.app);
  await zeigeArbeit();
}
const schmal = () => matchMedia('(max-width: 820px)').matches;

// ---------------------------------------------------------------- Startseite
document.querySelector('#kacheln').append(...KERN.map((k) => { const a = APPS[k]; const e = h('a', { class: 'kachel', href: '#' + k, style: `--k:${a.k};--ki:${a.ki}` }, h('div', {}, h('h2', {}, a.titel), h('p', {}, PAKET ? a.kurz : a.text))); e.insertAdjacentHTML('beforeend', szene[k]()); return e; }));
document.querySelector('#kacheln').classList.toggle('viele', KERN.length > 4);
if (SIMULATIONEN.length) {
  const karte = (s) => h('a', { class: 'sim', href: '#' + s.slug }, h('img', { src: s.bild, alt: '', loading: 'lazy', width: 800, height: 500 }), h('b', {}, s.titel), h('span', {}, s.text)), teil = (t, l) => [h('div', { class: 'band-kopf' }, h('h2', {}, t)), h('div', { class: 'sims' }, l.map(karte))];
  document.querySelector('#aufgaben').before(h('section', { class: 'band', id: 'labore' }, teil('Simulationen', SIMULATIONEN)));
  document.querySelector('.kopf nav:last-of-type').prepend(h('a', { href: '#labore' }, 'Simulationen'));
}
document.querySelector('.fuss').append(h('p', {}, 'Die Apps sind eigenständig für dieses Labor geschrieben. Vorbilder sind ', ...[['FLACI', 'https://flaci.com'], ['Filius', 'https://www.lernsoftware-filius.de'], ['Thonny', 'https://thonny.org'], ['GuiPy', 'https://guipy.de'], ['LogicSim', 'https://activityworkshop.net/software/logicsim/'], ['DB Browser for SQLite', 'https://sqlitebrowser.org']].flatMap(([t, u], i, l) => [i ? (i === l.length - 1 ? ' und ' : ', ') : '', PAKET ? t : h('a', { href: u, target: '_blank', rel: 'noopener' }, t)]), '. Mit diesen Projekten besteht keine Verbindung.'));
if (PAKET) {
  document.querySelector('.marke').append(h('span', {}, PAKET.titel)); document.querySelector('.kopf a[href="#dokumente"]').hidden = false;
  document.querySelector('.fuss').prepend(h('p', {}, h('b', {}, `Heruntergeladene Fassung „${PAKET.titel}“ vom ${PAKET.datum}.`), PAKET.ohne.length ? ` Nicht enthalten: ${PAKET.ohne.join(', ')}.` : ' Alle Funktionen sind enthalten.'));
}
/*[packen*/
const packenSeite = document.querySelector('#herunterladen');
packenSeite.append(h('div', { class: 'band-kopf' }, h('h2', {}, 'Labor herunterladen'), knopf('laden', 'Auswählen und herunterladen', () => { location.hash = 'herunterladen'; }, { klasse: 'haupt' })), h('p', { class: 'hilfe' }, 'Eine einzelne HTML-Datei, die ohne Internet läuft. Für Klausuren lassen sich Labore und einzelne Funktionen weglassen.'));
/*]*/
document.querySelector('.fuss').append(h('p', {}, 'Alles läuft im Browser. Dokumente und Arbeitsstände bleiben auf diesem Gerät, es gibt kein Konto und keinen Server, der etwas mitliest. Auf gemeinsam genutzten Rechnern am Ende der Stunde sichern und löschen.'));
const aufgabeEl = (a) => h('a', { class: 'aufgabe', 'data-app': a.app, href: '#aufgabe-' + a.slug }, h('i', { html: zeichen(a.app) }), h('b', {}, a.titel), h('span', {}, [a.stufe, a.thema, doks.some((d) => d.aufgabe === a.slug) && 'angefangen'].filter(Boolean).join(', ')));
const passt = (a) => ui.stufe === 'alle' || !a.stufe || (ui.stufe === '1' ? /klasse/i : /kurs/i).test(a.stufe);
const stufenwahl = (neu) => schalterreihe([['alle', 'Alle'], ['1', 'Sek I'], ['2', 'Sek II']], ui.stufe, (w) => { ui.stufe = w; uiSichern(); neu(); }, { name: 'Stufe' });
function dokZeile(d, oeffne) { return h('div', { class: 'dokument' }, h('button', { type: 'button', onclick: oeffne }, d.titel, h('small', {}, datum(d.zeit))), knopf('weg', `„${d.titel}“ löschen`, () => loescheDok(d), { nurSymbol: true })); }
const oeffneDok = (d) => { if (aufgaben.some((a) => a.slug === d.aufgabe) && doks.find((x) => x.aufgabe === d.aufgabe) === d) { location.hash = 'aufgabe-' + d.aufgabe; return; } Object.assign(ui, { dok: d.id, modus: ui.modus === 'app' ? 'beide' : ui.modus, ansicht: d.text.trim() ? 'lesen' : 'schreiben' }); uiSichern(); if (location.hash === '#' + ui.app) zeigeArbeit(); else location.hash = ui.app; };
function zeichneListen() {
  for (const e of [document.querySelector('#aufgaben'), document.querySelector('.kopf a[href="#aufgaben"]')]) e.hidden = !aufgaben.length;
  document.querySelector('#aufgaben').replaceChildren(h('div', { class: 'band-kopf' }, h('h2', {}, aufgaben.some((a) => a.stufe) ? 'Übungsaufgaben' : 'Aufgaben'), aufgaben.some((a) => a.stufe) && stufenwahl(zeichneListen)), h('div', { class: 'aufgaben' }, aufgaben.filter(passt).map(aufgabeEl)));
  document.querySelector('#dokumente').replaceChildren(
    h('div', { class: 'band-kopf' }, h('h2', {}, 'Meine Dokumente'), h('div', {}, knopf('plus', 'Neues Dokument', () => oeffneDok(neuesDok('Notizen', '')), { klasse: 'haupt' }), /*[oeffnen*/ knopf('oeffnen', 'Datei öffnen', () => oeffneDatei()), /*]*/ knopf('laden', 'Alles sichern', sichern))),
    h('div', { class: 'dokumente' }, doks.map((d) => dokZeile(d, () => oeffneDok(d)))),
    ...(doks.length ? [] : [h('p', { class: 'hilfe' }, 'Noch nichts da. Wenn du eine Aufgabe öffnest oder etwas aufschreibst, findest du es hier wieder.')]));
}
function wiederherstellen(j) {
  doks = [...j.doks, ...doks.filter((d) => !j.doks.some((x) => x.id === d.id))]; doksSichern.jetzt(); let ging = speicher.schreibe('doks', doks); merkeAbgleich(doks);
  const lege = (k, s) => { ging = speicher.schreibe(k, s) && ging; };
  schliesseApp(true);
  for (const [a, s] of Object.entries(j.staende)) if (s && KERN.includes(a)) { lege('stand.' + a, s); lege('herkunft.' + a, j.herkunft?.[a] ?? { slug: null, eigen: true, zeit: Date.now() }); }
  for (const [k, s] of Object.entries(j.arbeit ?? {})) lege('arbeit.' + k, s);
  if (arbeit.hidden) zeichneListen(); else zeigeArbeit();
  if (ging) melde('Wiederhergestellt.', 'gut');
  else melde(`Wiederhergestellt, aber ${speicher.voll ? 'der Speicher des Browsers ist voll' : 'dieser Browser kann nichts dauerhaft speichern'}: Nach dem Schließen der Seite ist ein Teil davon wieder weg. Behalte die Sicherungsdatei.`, 'schlecht');
}
/** Alles in eine Datei packen oder daraus wiederherstellen */
async function sichern() {
  sofortSichern();
  const w = await dialog('Sichern und wiederherstellen', 'Die Sicherung enthält alle Dokumente und den Stand aller Apps. Damit kannst du an einem anderen Rechner weiterarbeiten.', [['alles', 'Alles löschen'], /*[oeffnen*/ ['her', 'Sicherung öffnen'], /*]*/ ['weg', 'Sicherung speichern']]);
  const je = (vor, namen) => Object.fromEntries(namen.map((k) => [k, speicher.lies(vor + k)]));
  if (w === 'weg') await speichereDatei(`${NAME}-${new Date().toLocaleDateString('sv')}.json`, JSON.stringify({ art: 'labor-sicherung', doks, staende: je('stand.', KERN), herkunft: je('herkunft.', KERN), arbeit: je('arbeit.', speicher.namen('arbeit.')) }), 'application/json');
  /*[oeffnen*/ if (w === 'her') {
    const f = await waehleDatei('.json');
    if (!f) return;
    let j; try { j = JSON.parse(await f.text()); } catch { melde(`„${f.name}“ ist beschädigt oder keine Sicherung. Wähle die .json-Datei, die du mit „Sicherung speichern“ erzeugt hast.`, 'schlecht'); return; }
    const grund = sicherungGrund(j); if (grund) { melde(grund, 'schlecht'); return; }
    wiederherstellen(j);
  } /*]*/
  if (w === 'alles' && await frage('Wirklich alles löschen?', 'Alle Dokumente und Arbeitsstände in diesem Browser werden gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen')) {
    doks = []; speicher.weg('doks'); merkeAbgleich(doks); for (const a of Object.keys(APPS)) { speicher.weg('stand.' + a); speicher.weg('herkunft.' + a); speicher.weg('vorher.' + a); }
    for (const k of speicher.namen('arbeit.')) speicher.weg('arbeit.' + k);
    ui.dok = null; uiSichern(); schliesseApp(true); zeichneListen(); melde('Alles gelöscht.');
  }
}

// ---------------------------------------------------------------- Arbeitsfläche
let doku = null, laufend = null; // laufend: { app, ansicht, voll/kern: zuletzt gespeicherter Stand, da: steht im Speicher, slug/eigen/zeit: wie herkunft }
const teilEl = h('div', { class: 'teiler' });
const dokuEl = h('section', { class: 'doku', 'aria-label': 'Dokument' }), buehne = h('section', { class: 'buehne', 'aria-label': 'App' });
const griff = h('button', { class: 'griff', type: 'button', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'Breite ändern' });
teilEl.append(dokuEl, griff, buehne);
const setzeTeil = (p) => { ui.teil = klemme(p, 18, 75); teilEl.style.setProperty('--teil', ui.teil + '%'); griff.setAttribute('aria-valuenow', Math.round(ui.teil)); };
griff.addEventListener('pointerdown', (e) => {
  griff.setPointerCapture(e.pointerId);
  const zieh = (x) => setzeTeil((x.clientX / innerWidth) * 100);
  griff.addEventListener('pointermove', zieh);
  griff.addEventListener('pointerup', () => { griff.removeEventListener('pointermove', zieh); uiSichern(); }, { once: true });
});
griff.addEventListener('keydown', (e) => { const d = { ArrowLeft: -3, ArrowRight: 3 }[e.key]; if (d) { setzeTeil(ui.teil + d); uiSichern(); e.preventDefault(); } });
griff.addEventListener('dblclick', () => { setzeTeil(42); uiSichern(); });
const modi = schalterreihe([['notizen', 'Dokument', 'nurlinks'], ['beide', 'Geteilt', 'teilen'], ['app', 'App', 'nurrechts']], ui.modus, (m) => { ui.modus = m; uiSichern(); setzeModus(); }, { name: 'Aufteilung' });
const appwahl = knopf(null, '', () => menue(appwahl, KERN.map((k) => [h('i', { class: 'appzeichen', 'data-app': k, html: zeichen(k) }), APPS[k].titel, () => { location.hash = k; }, k === ui.app ? { 'aria-current': 'page' } : {}])), { klasse: 'still appwahl', titel: 'App wechseln' });
const kopf = h('header', { class: 'arbeit-kopf' }, h('a', { class: 'kn still', href: '#start', title: 'Zur Startseite' }), h('nav', { class: 'apps', 'aria-label': 'Apps' }, KERN.map((k) => h('a', { href: '#' + k, 'data-w': k }, APPS[k].titel)), h('a', { class: 'extern', hidden: true })), appwahl, modi);
kopf.firstChild.append(knopf('start', '', null).firstChild, h('span', { class: 'unsichtbar' }, 'Startseite'));
arbeit.append(kopf, teilEl);
/** Passen nicht alle Apps nebeneinander, steht dort ein Menü. */
function kopfPasst() { kopf.classList.remove('eng'); const l = kopf.querySelector('.apps'); kopf.classList.toggle('eng', l.scrollWidth > l.clientWidth + 1 || kopf.scrollWidth > kopf.clientWidth); appwahl.lastChild.textContent = APPS[ui.app].titel; }
new ResizeObserver(kopfPasst).observe(kopf);

function setzeModus() {
  if (schmal() && ui.modus === 'beide') ui.modus = ui.dok ? 'notizen' : 'app';
  arbeit.dataset.modus = ui.modus; modi.setze(ui.modus);
}
// ---------------------------------------------------------------- Stände der Apps
// Zu jedem Stand wird vermerkt, zu welcher Aufgabe er gehört und ob daran selbst gearbeitet wurde (herkunft.<app>).
// Wechselt die Aufgabe, liegt die eigene Arbeit an der vorigen unter arbeit.<app>.<aufgabe>.
/** Woran man Änderungen erkennt: alles außer dem gerade gewählten Reiter; die Reihenfolge der Schlüssel ist egal. */
const inhalt = (s) => JSON.stringify({ ...s, bereich: undefined, offen: undefined }, (k, v) => (v?.constructor === Object ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, v[x]])) : v));
const merke = (l) => { const s = l.ansicht.holen(); l.voll = JSON.stringify(s); l.kern = inhalt(s); };
/** Ältere Stände ohne Vermerk: Eigenes ist, was vom Anfang der App abweicht. */
function altVermerk(app, m) {
  let h = speicher.lies('herkunft.' + app); const da = speicher.lies('stand.' + app);
  // Das Beispiel der Datenbank-App wurde seither korrigiert. Solange keine Daten geändert sind (db), zählen dort nur Name und Abfrage.
  const zaehlt = (s) => inhalt(app === 'daten' && !da.db ? { ...s, skript: undefined } : s);
  if (!h && da) speicher.schreibe('herkunft.' + app, h = { slug: null, eigen: zaehlt(da) !== zaehlt({ ...m.leer(), ...m.anfang?.() }), zeit: 0 });
  return h;
}
function vermerke(app, slug, eigen) {
  const zeit = Date.now(); speicher.schreibe('herkunft.' + app, { slug, eigen, zeit });
  if (laufend?.app === app) Object.assign(laufend, { slug, eigen, zeit });
}
/** Den gespeicherten Stand bei seiner Aufgabe aufheben (oder dort vergessen, wenn nichts daran gemacht wurde). false: Der Speicher ist voll. */
function raeume(app) {
  const h = speicher.lies('herkunft.' + app), da = speicher.lies('stand.' + app), k = `arbeit.${app}.${h?.slug}`;
  if (!h?.slug || !da) return true;
  if (!h.eigen) { speicher.weg(k); return true; }
  if (speicher.schreibe(k, da)) return true;
  speicher.weg('stand.' + app); // Platz schaffen: der Stand wird gleich ohnehin ersetzt
  if (speicher.schreibe(k, da)) return true;
  speicher.schreibe('stand.' + app, da);
  melde('Der Speicher des Browsers ist voll. Dein Stand zur vorigen Aufgabe bleibt nur, bis du die Seite schließt.', 'schlecht');
  return false;
}
/** Arbeit an einer anderen Aufgabe wird bei dieser aufgehoben; sonst wird gefragt, bevor Eigenes verschwindet. */
async function darfErsetzen(app, slug, neu, fragen = true) {
  const h = speicher.lies('herkunft.' + app);
  if (h?.slug && h.slug !== slug) { if (raeume(app)) return true; fragen = true; }
  if (!fragen || !h?.eigen || inhalt(await standHolen(app)) === inhalt(neu)) return true;
  return await dialog('Deine Arbeit ersetzen?', `In „${APPS[app].titel}“ steht noch etwas, das du selbst gebaut oder geschrieben hast. Willst du beides behalten, speichere deins vorher über „Datei“.`, [['ja', 'Ersetzen'], ['nein', 'Meins behalten']]) === 'ja';
}
/** Einen Stand in eine App legen, offen oder nicht */
async function lege(app, stand, slug, eigen) {
  const l = laufend?.app === app ? laufend : null;
  if (l) { l.voll = undefined; try { await l.ansicht.setzen(structuredClone(stand)); } finally { if (laufend === l) { merke(l); l.da = true; } } }
  speicher.schreibe('stand.' + app, stand);
  vermerke(app, slug, eigen);
}
/** Jede Aufgabe hat ihren eigenen Stand: den der vorigen aufheben, den eigenen wiederholen, sonst den Startstand legen. */
async function bringeStand(a, blatt, neu) {
  const { app, slug } = a, mod = await ladeApp(app);
  if (laufend?.app === app) schreibeStand();
  if (altVermerk(app, mod)?.slug === slug && speicher.lies('stand.' + app)) return;
  const m = blatt.match(new RegExp('^```app ' + app + '[^\\n]*\\n(\\{.*\\})\\r?$', 'm'));
  if (!m) return;
  const meins = speicher.lies(`arbeit.${app}.${slug}`), stand = meins ?? { ...mod.leer(), ...JSON.parse(m[1]) };
  if (await darfErsetzen(app, slug, stand)) await lege(app, stand, slug, !!meins);
  // Behalten: zählt jetzt als Stand dieser Aufgabe. Aber nicht, wenn er zu einer anderen gehört oder Aufgehobenes verdrängen würde.
  // Und nicht, wenn er noch aus der früheren Fassung stammt (zeit 0) und das Blatt gerade erst entsteht: Aus dieser Aufgabe ist er dann nicht.
  else if (!meins) { const h = speicher.lies('herkunft.' + app); if (!h?.slug && !(neu && h?.zeit === 0)) vermerke(app, slug, true); }
}
let zuGross = null, zuGrossMeldung = null; // App, deren Stand nicht mehr in den Browserspeicher passt
function schreibeStand() {
  const { app, ansicht, voll: zuletzt } = laufend;
  if (APPS[app].extern || zuletzt === undefined) return;
  const s = ansicht.holen(), voll = JSON.stringify(s);
  // Ohne Änderung wird nicht zurückgeschrieben, sonst überschreibt ein alter Reiter den neueren Stand.
  if (voll === zuletzt && laufend.da) return;
  let h = speicher.lies('herkunft.' + app);
  const kern = inhalt(s), anders = kern !== laufend.kern;
  if (!anders && h?.zeit > laufend.zeit) return; // hier wurde nur ein Bereich gewechselt, ein anderer Reiter ist weiter
  if (h?.slug && h.slug !== laufend.slug) { raeume(app); h = null; } // ein anderer Reiter hat hier inzwischen eine andere Aufgabe geöffnet
  const ging = speicher.schreibe('stand.' + app, s);
  vermerke(app, laufend.slug, laufend.eigen || !!h?.eigen || anders);
  if (ging) { Object.assign(laufend, { voll, kern, da: true }); if (zuGross === app) { zuGross = null; zuGrossMeldung?.weg(); } return; }
  if (zuGross !== app) { zuGross = app; zuGrossMeldung = melde(`${speicher.voll ? 'Für diese App ist im Speicher des Browsers nicht genug Platz' : 'Dieser Browser kann nichts dauerhaft speichern'}. Beim Schließen der Seite geht dein Stand verloren: Speichere ihn über „Datei“.`, 'schlecht'); }
}
/** Hat ein anderer Reiter an derselben Aufgabe weitergearbeitet und hier ist nichts offen, gilt dessen Stand. */
async function holeFremd() {
  const l = laufend; if (!l || l.voll === undefined || inhalt(l.ansicht.holen()) !== l.kern) return;
  const h = speicher.lies('herkunft.' + l.app);
  if (!(h?.zeit > l.zeit)) return;
  // Ist der andere Reiter schon bei einer anderen Aufgabe, liegt der neueste Stand zu dieser bei den aufgehobenen.
  const dort = h.slug === l.slug, stand = dort ? speicher.lies('stand.' + l.app) : l.slug && speicher.lies(`arbeit.${l.app}.${l.slug}`);
  if (!stand) return;
  Object.assign(l, dort ? { zeit: h.zeit, eigen: h.eigen } : { eigen: true });
  if (inhalt(stand) === l.kern) return;
  l.voll = undefined;
  try { await l.ansicht.setzen(stand); } finally { if (laufend === l) merke(l); }
}
const standSichern = verzoegert(() => { if (laufend) schreibeStand(); }, 500);
const sofortSichern = () => { standSichern.jetzt(); doksSichern.jetzt(); };
function schliesseApp(verwerfen) { if (!laufend) return; if (!verwerfen) schreibeStand(); laufend.ansicht.weg(); laufend = null; buehne.replaceChildren(); }
async function standHolen(app) { if (laufend?.app === app) return laufend.ansicht.holen(); return speicher.lies('stand.' + app) ?? (await ladeApp(app)).leer(); }
/** Einen Stand in seiner App öffnen; der bisherige lässt sich zurückholen. datei: selbst gewählt, also ohne Rückfrage */
async function standSetzen(app, stand, name, { datei = false } = {}) {
  const m = await ladeApp(app), voll = { ...m.leer(), ...structuredClone(stand) };
  if (laufend?.app === app) schreibeStand();
  altVermerk(app, m);
  const d = doks.find((x) => x.id === ui.dok), slug = aufgaben.find((a) => a.slug === d?.aufgabe && a.app === app)?.slug ?? null;
  // Ist zu dieser Aufgabe eigene Arbeit aufgehoben, während in der App etwas anderes steht, kommt sie zuerst zurück.
  // Sonst würde sie beim nächsten Wechsel überschrieben, ohne dass man sie noch einmal gesehen hat.
  const meins = slug && speicher.lies('herkunft.' + app)?.slug !== slug && speicher.lies(`arbeit.${app}.${slug}`);
  let ja = !meins || await darfErsetzen(app, slug, meins);
  if (meins && ja) await lege(app, meins, slug, true);
  const nurMeins = meins && !datei; // von einer Karte aus: erst zeigen, der nächste Klick ersetzt mit Rückfrage
  const her = speicher.lies('herkunft.' + app), alt = structuredClone(await standHolen(app));
  if (ja && !nurMeins) { ja = await darfErsetzen(app, slug, voll, !datei); if (ja) await lege(app, voll, slug, datei); }
  if (ui.modus === 'notizen') { ui.modus = schmal() ? 'app' : 'beide'; setzeModus(); }
  if (ui.app !== app || laufend?.app !== app) { ui.app = app; uiSichern(); if (location.hash !== '#' + app) { history.replaceState(null, '', '#' + app); } await zeigeArbeit(); }
  if (!ja) return;
  if (nurMeins) melde('Zuerst ist dein eigener Stand zu dieser Aufgabe wieder da.', '', [`„${name}“ öffnen`, () => standSetzen(app, stand, name)]);
  else melde(`„${name}“ geöffnet.`, '', JSON.stringify(alt) === JSON.stringify(voll) ? null : ['Vorherigen Stand zurückholen', () => lege(app, alt, her?.slug ?? null, !!her?.eigen)]);
}

function zeichneDoku() {
  doku?.weg(); doku = null;
  const d = doks.find((x) => x.id === ui.dok);
  if (!d) {
    const hier = aufgaben.filter((a) => (a.app === ui.app || !a.stufe) && passt(a)), andere = doks;
    dokuEl.replaceChildren(h('div', { class: 'wahl-blatt' },
      h('section', {}, h('h2', {}, 'Selbst schreiben'), h('div', { class: 'knopfreihe' }, knopf('plus', 'Neues Dokument', () => { oeffneDok(neuesDok('Notizen', '')); setTimeout(() => document.querySelector('#arbeit .cm-content')?.focus(), 60); }, { klasse: 'haupt' }), /*[oeffnen*/ knopf('oeffnen', 'Datei öffnen', () => oeffneDatei()) /*]*/), h('div', { class: andere.length ? 'dokumente' : '' }, andere.slice(0, 8).map((x) => dokZeile(x, () => oeffneDok(x))))),
      APPS[ui.app].extern || !aufgaben.length ? null : h('section', {}, h('div', { class: 'band-kopf' }, h('h2', { style: 'margin:0' }, `Aufgaben: ${APPS[ui.app].titel}`), hier.some((a) => a.stufe) && stufenwahl(zeichneDoku)), h('div', {}, hier.map(aufgabeEl)), hier.length || !aufgaben.length ? null : h('p', { class: 'hilfe' }, 'Für diese Stufe gibt es hier noch keine Aufgabe.'))));
    return;
  }
  doku = macheDoku(dokuEl, d, ui.ansicht, {
    aendern: (t) => { d.text = t; d.zeit = Date.now(); doksSichern(); }, titelAendern: (t) => { d.titel = t; d.zeit = Date.now(); doksSichern(); }, aufgabe: !!d.aufgabe,
    fremd: (app) => aufgaben.some((a) => a.slug === d.aufgabe && a.app === app) && speicher.lies('herkunft.' + app)?.slug !== d.aufgabe,
    schliessen: () => { ui.dok = null; delete ui.zuletzt?.[ui.app]; uiSichern(); zeichneDoku(); }, app: () => ui.app, standHolen, standSetzen, dateiSpeichern, alsPdf: () => dateiSpeichern(null, 'pdf'), ansicht: (m) => { ui.ansicht = m; uiSichern(); }, loeschen: () => loescheDok(d),
    zuruecksetzen: d.aufgabe && (async () => { try { d.text = await aufgabeText(d.aufgabe); doksSichern(); zeichneDoku(); } catch (e) { melde(`Zurücksetzen ging nicht, das Blatt bleibt, wie es ist. ${klartext(e, 'Prüfe die Internetverbindung.')}`, 'schlecht'); } }),
    zeigeStelle,
  });
}
/** „Stelle zeigen“ nach dem Prüfen: die App nach vorn holen und ihr die Stelle geben, die ihre Prüfung genannt hat */
async function zeigeStelle(app, stelle) {
  if (ui.modus === 'notizen') { ui.modus = schmal() ? 'app' : 'beide'; setzeModus(); }
  if (ui.app !== app || laufend?.app !== app) { ui.app = app; uiSichern(); history.replaceState(null, '', '#' + app); await zeigeArbeit(); }
  laufend?.ansicht.zeigeStelle?.(stelle);
}
/** Beim Wechsel in eine andere App bleibt eine Aufgabe nur stehen, wenn sie dort auch gebraucht wird; zurück in ihrer App ist sie wieder da. Eigene Notizen bleiben immer. */
function wechsleDok(neu) {
  if (neu === ui.app && !arbeit.hidden) return;
  // Eine Simulation hat keinen Stand: Sie soll zu sehen sein, nicht das Blatt von vorhin.
  if (APPS[neu].extern) { if (schmal()) ui.modus = 'app'; else if (ui.modus === 'notizen') ui.modus = 'beide'; return; }
  const d = doks.find((x) => x.id === ui.dok), zuhause = aufgaben.find((a) => a.slug === d?.aufgabe)?.app;
  if (d && (!zuhause || zuhause === neu || new RegExp('^```(?:app|pruefen) ' + neu + '\\b', 'm').test(d.text))) return;
  if (d) ui.zuletzt = { ...ui.zuletzt, [zuhause]: d.id };
  const da = doks.find((x) => x.id === ui.zuletzt?.[neu]);
  ui.dok = da?.id ?? null;
  if (da) ui.ansicht = 'lesen'; else if (d && schmal()) ui.modus = 'app';
}
let gang = 0;
async function zeigeArbeit() {
  const ich = ++gang;
  start.hidden = true; arbeit.hidden = false; document.body.classList.add('arbeitet');
  setzeTeil(ui.teil); setzeModus();
  document.title = `${APPS[ui.app].titel} – ${NAME}`;
  for (const e of [kopf, buehne]) e.dataset.app = ui.app;
  const ex = kopf.querySelector('.extern'), fremd = !!APPS[ui.app].extern; ex.hidden = !fremd; ex.dataset.w = fremd ? ui.app : ''; if (fremd) { ex.href = '#' + ui.app; ex.textContent = APPS[ui.app].titel; }
  for (const a of kopf.querySelectorAll('.apps a')) if (a.dataset.w === ui.app) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  kopfPasst();
  zeichneDoku();
  if (laufend?.app === ui.app) return;
  meldeWeg(true); // Fehler aus der vorigen App gehören nicht hierher
  schliesseApp();
  buehne.replaceChildren(h('p', { class: 'laedt' }, 'Wird geladen …'));
  try {
    const app = ui.app, m = await ladeApp(app);
    if (ich !== gang) return;
    buehne.replaceChildren();
    const ansicht = m.mount(buehne, { geaendert: standSichern, sichern: sofortSichern, oeffne: standSetzen, hole: standHolen, /*[oeffnen*/ dateiOeffnen: () => oeffneDatei(), /*]*/ dateiSpeichern, hat: (a) => !!APPS[a] });
    const her = altVermerk(app, m), stand = speicher.lies('stand.' + app), l = laufend = { app, ansicht, slug: her?.slug ?? null, eigen: !!her?.eigen, zeit: her?.zeit ?? 0, da: !!stand };
    try { await ansicht.setzen({ ...m.leer(), ...(stand ?? m.anfang?.() ?? {}) }); } catch (e) { console.error(e); l.da = false; await ansicht.setzen(m.leer()); melde('Der zuletzt gespeicherte Stand ließ sich nicht öffnen, die App beginnt leer. Hast du ihn über „Datei“ gespeichert, kannst du ihn von dort wieder öffnen.', 'schlecht'); }
    if (laufend === l) merke(l);
  } catch (e) {
    console.error(e);
    const netz = /import|fetch|module|load/i.test(e?.message);
    buehne.replaceChildren(h('div', { class: 'laedt' }, h('p', { role: 'alert' }, `„${APPS[ui.app].titel}“ ließ sich nicht ${netz ? 'laden. Prüfe die Internetverbindung' : 'öffnen. Dabei ist ein Fehler aufgetreten'} und lade die Seite neu.`), knopf(null, 'Neu laden', () => location.reload(), { klasse: 'haupt' })));
  }
}
function zeigeStart(ziel) {
  gang++;
  meldeWeg(true); schliesseApp(); doku?.weg(); doku = null; doksSichern.jetzt();
  arbeit.hidden = true; start.hidden = false; document.body.classList.remove('arbeitet'); document.title = NAME;
  zeichneListen();
  if (ziel) document.getElementById(ziel)?.scrollIntoView();
}
function route() {
  // Abgetippte Adressen: Großschreibung und Schrägstrich am Ende schaden nicht
  let z = location.hash.slice(1).replace(/\/+$/, '');
  if (!APPS[z] && (APPS[z.toLowerCase()] || /^aufgabe-/i.test(z))) z = z.toLowerCase();
  start.classList.toggle('packt', z === 'herunterladen');
  /*[packen*/ if (z === 'herunterladen') { zeigeStart(); import('./herunterladen.js').then((m) => m.zeige(document.querySelector('#packen'), doks)).catch((e) => melde(`Die Seite zum Herunterladen ließ sich nicht laden. ${klartext(e, 'Prüfe die Internetverbindung und lade die Seite neu.')}`, 'schlecht')); scrollTo(0, 0); return; } /*]*/
  if (APPS[z]) { wechsleDok(z); ui.app = z; uiSichern(); zeigeArbeit(); } else if (z.startsWith('aufgabe-')) oeffneAufgabe(z.slice(8)); else {
    if (z && !document.getElementById(z)) melde('Diese Adresse gibt es hier nicht. Du bist auf der Startseite.', 'schlecht');
    zeigeStart(z);
  }
}
addEventListener('hashchange', route);
addEventListener('pagehide', sofortSichern);
addEventListener('visibilitychange', () => { if (document.hidden) sofortSichern(); else holeFremd().catch((e) => console.error(e)); });
addEventListener('focus', () => holeFremd().catch((e) => console.error(e)));
// Mehrere Reiter („Im Labor lösen“ öffnet jedes Mal einen neuen): fremde Änderungen übernehmen statt überschreiben.
speicher.beiFremd('doks', () => {
  const offen = doks.find((x) => x.id === ui.dok), titel = offen?.titel, text = offen?.text;
  gleicheDoks();
  const d = doks.find((x) => x.id === ui.dok);
  if (arbeit.hidden) zeichneListen(); else if (!d || d !== offen || d.titel !== titel) zeichneDoku(); else if (d.text !== text) doku?.setzeText(d.text);
});
matchMedia('(max-width: 820px)').addEventListener('change', setzeModus);
zeichneListen();
text('aufgaben/liste.json').then(JSON.parse).then((l) => { aufgaben = l.filter((a) => APPS[a.app]); zeichneListen(); }).catch((e) => { console.error(e); aufgabenFehlen = true; }).finally(route);
