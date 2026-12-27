// Startseite, Arbeitsfläche und alles, was gespeichert wird.
import { h, knopf, menue, schalterreihe, speicher, melde, verzoegert, waehleDatei, speichereDatei, dialog, frage, klemme } from './kern.js';
import { APPS, KERN, SIMULATIONEN, NAME, ladeApp } from './apps.js';
import { szene, zeichen } from './bilder.js';
import { macheDoku, kopfUndText } from './doku.js';
import { speichern } from './dateien.js';
import { drucke } from './bericht.js';
/*[oeffnen*/ import { liesDatei } from './dateien.js'; /*]*/
import { PAKET, text } from './umgebung.js';

const start = document.querySelector('#start'), arbeit = document.querySelector('#arbeit');
const ui = { modus: 'beide', teil: 42, dok: null, app: 'automaten', ansicht: 'schreiben', stufe: 'alle', ...speicher.lies('ui', {}) };
if (!APPS[ui.app]) ui.app = KERN[0];
let doks = speicher.lies('doks', []);
let aufgaben = [];
const uiSichern = () => speicher.schreibe('ui', ui);
let gewarnt = false;
const doksSichern = verzoegert(() => { if (!speicher.schreibe('doks', doks) && !gewarnt) { gewarnt = true; melde('Dieser Browser kann nichts dauerhaft speichern. Sichere dein Dokument als Datei.', 'schlecht'); } }, 300);
const datum = (t) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) + ', ' + new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

// ---------------------------------------------------------------- Dokumente
const neueId = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
function neuesDok(titel, text, mehr = {}) { const d = { id: neueId(), titel, text, zeit: Date.now(), ...mehr }; doks.unshift(d); doksSichern(); return d; }
function loescheDok(d) {
  const i = doks.indexOf(d);
  doks.splice(i, 1); doksSichern();
  if (ui.dok === d.id) { ui.dok = null; uiSichern(); }
  zeichneListen(); if (!arbeit.hidden) zeichneDoku();
  melde(`„${d.titel}“ gelöscht.`, '', ['Rückgängig', () => { doks.splice(i, 0, d); doksSichern(); zeichneListen(); if (!arbeit.hidden) zeichneDoku(); }]);
}
/** Eine beliebige Datei öffnen: eigene Datei, Sicherung, Markdown oder das Format einer App */
async function oeffneDatei(f) {
  f ??= await waehleDatei(''); if (!f) return;
  try {
    if (laufend?.ansicht.nimmDatei?.(f)) return;
    const r = await liesDatei(f, { app: arbeit.hidden ? null : ui.app, stand: standHolen });
    if (r.art === 'sicherung') { if (await frage('Sicherung wiederherstellen?', 'Der Stand der Apps wird durch den aus der Sicherung ersetzt. Deine Dokumente bleiben erhalten.', 'Wiederherstellen')) wiederherstellen(r.daten); return; }
    if (r.art === 'dokument') { const { kopf, text } = kopfUndText(r.text); oeffneDok(neuesDok(kopf.titel ?? text.match(/^#\s+(.+)$/m)?.[1] ?? r.name, text)); return; }
    if (r.dokument) { const { titel, text, aufgabe } = r.dokument, d = doks.find((x) => x.titel === titel && x.text === text) ?? neuesDok(titel || r.name, String(text ?? ''), aufgabe ? { aufgabe } : {}); Object.assign(ui, { dok: d.id, ansicht: text?.trim() ? 'lesen' : 'schreiben', modus: ui.modus === 'app' && !schmal() ? 'beide' : ui.modus }); uiSichern(); if (!arbeit.hidden) { setzeModus(); zeichneDoku(); } }
    else if (arbeit.hidden) { Object.assign(ui, { dok: null, modus: schmal() ? 'app' : ui.modus === 'notizen' ? 'beide' : ui.modus }); uiSichern(); }
    await standSetzen(r.app, r.stand, r.name);
    if (r.hinweise?.length) dialog(`Aus ${f.name} übernommen`, h('div', {}, h('p', {}, 'Nicht alles gibt es hier auch:'), h('ul', {}, r.hinweise.map((x) => h('li', {}, x)))));
  } catch (e) { console.error(e); melde(`„${f.name}“ ließ sich nicht öffnen. ${e.message}`, 'schlecht'); }
}
const dateiSpeichern = async (e, start) => {
  const app = ui.app, dok = doks.find((d) => d.id === ui.dok) ?? null, da = laufend?.app === app ? laufend.ansicht : null;
  if (APPS[app].extern) { if (start === 'pdf' && dok) await drucke({ app: null, dok }, dok.titel); else melde('Eine Simulation hat keinen Stand zum Speichern.'); return; }
  try { await speichern(app, structuredClone(da ? da.alles?.() ?? da.holen() : await standHolen(app)), dok, { aktuell: da?.aktuell?.(), start }); } catch (x) { console.error(x); melde(`Speichern ging nicht. ${x.message}`, 'schlecht'); }
};
// Dateien lassen sich auch ins Fenster ziehen
const mitDateien = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
addEventListener('dragover', (e) => { if (mitDateien(e)) { e.preventDefault(); e.stopPropagation(); /*[oeffnen*/ document.body.classList.add('ablegen'); /*]*/ } }, true);
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('ablegen'); });
addEventListener('drop', (e) => { document.body.classList.remove('ablegen'); if (mitDateien(e)) { e.preventDefault(); e.stopPropagation(); /*[oeffnen*/ if (e.dataTransfer.files[0]) oeffneDatei(e.dataTransfer.files[0]); /*]*/ } }, true);
const aufgabeText = async (slug) => kopfUndText(await text(`aufgaben/${slug}.md`)).text;
async function oeffneAufgabe(slug) {
  const a = aufgaben.find((x) => x.slug === slug);
  if (!a) { melde('Diese Aufgabe gibt es nicht.', 'schlecht'); location.hash = ''; return; }
  let d = doks.find((x) => x.aufgabe === slug);
  if (!d) {
    try { d = neuesDok(a.titel, await aufgabeText(slug), { aufgabe: slug }); } catch (e) { melde(e.message, 'schlecht'); return; }
    // Wer in dieser App noch nichts gemacht hat, bekommt den Startstand der Aufgabe gleich dazu.
    const m = d.text.match(new RegExp('^```app ' + a.app + '[^\\n]*\\n(\\{.*\\})$', 'm'));
    if (m && !speicher.lies('stand.' + a.app)) { schliesseApp(); speicher.schreibe('stand.' + a.app, { ...(await ladeApp(a.app)).leer(), ...JSON.parse(m[1]) }); }
  }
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
const oeffneDok = (d) => { Object.assign(ui, { dok: d.id, modus: ui.modus === 'app' ? 'beide' : ui.modus, ansicht: d.text.trim() ? 'lesen' : 'schreiben' }); uiSichern(); if (location.hash === '#' + ui.app) zeigeArbeit(); else location.hash = ui.app; };
function zeichneListen() {
  for (const e of [document.querySelector('#aufgaben'), document.querySelector('.kopf a[href="#aufgaben"]')]) e.hidden = !aufgaben.length;
  document.querySelector('#aufgaben').replaceChildren(h('div', { class: 'band-kopf' }, h('h2', {}, aufgaben.some((a) => a.stufe) ? 'Übungsaufgaben' : 'Aufgaben'), aufgaben.some((a) => a.stufe) && stufenwahl(zeichneListen)), h('div', { class: 'aufgaben' }, aufgaben.filter(passt).map(aufgabeEl)));
  document.querySelector('#dokumente').replaceChildren(
    h('div', { class: 'band-kopf' }, h('h2', {}, 'Meine Dokumente'), h('div', {}, knopf('plus', 'Neues Dokument', () => oeffneDok(neuesDok('Notizen', '')), { klasse: 'haupt' }), /*[oeffnen*/ knopf('oeffnen', 'Datei öffnen', () => oeffneDatei()), /*]*/ knopf('laden', 'Alles sichern', sichern))),
    h('div', { class: 'dokumente' }, doks.map((d) => dokZeile(d, () => oeffneDok(d)))),
    doks.length ? null : h('p', { class: 'hilfe' }, 'Noch nichts da. Wenn du eine Aufgabe öffnest oder etwas aufschreibst, findest du es hier wieder.'));
}
function wiederherstellen(j) {
  doks = [...j.doks, ...doks.filter((d) => !j.doks.some((x) => x.id === d.id))]; doksSichern.jetzt(); speicher.schreibe('doks', doks);
  for (const [a, s] of Object.entries(j.staende)) if (s && KERN.includes(a)) speicher.schreibe('stand.' + a, s);
  schliesseApp(true); if (arbeit.hidden) zeichneListen(); else zeigeArbeit(); melde('Wiederhergestellt.');
}
/** Alles in eine Datei packen oder daraus wiederherstellen */
async function sichern() {
  sofortSichern();
  const w = await dialog('Sichern und wiederherstellen', 'Die Sicherung enthält alle Dokumente und den Stand aller Apps. Damit kannst du an einem anderen Rechner weiterarbeiten.', [['alles', 'Alles löschen'], /*[oeffnen*/ ['her', 'Sicherung öffnen'], /*]*/ ['weg', 'Sicherung speichern']]);
  if (w === 'weg') await speichereDatei(`${NAME}-${new Date().toLocaleDateString('sv')}.json`, JSON.stringify({ art: 'labor-sicherung', doks, staende: Object.fromEntries(KERN.map((a) => [a, speicher.lies('stand.' + a)])) }), 'application/json');
  /*[oeffnen*/ if (w === 'her') {
    const f = await waehleDatei('.json');
    if (!f) return;
    try { const j = JSON.parse(await f.text()); if (j.art !== 'labor-sicherung') throw 0; wiederherstellen(j); } catch { melde('Das ist keine Sicherung aus dem Informatiklabor.', 'schlecht'); }
  } /*]*/
  if (w === 'alles' && await frage('Wirklich alles löschen?', 'Alle Dokumente und Arbeitsstände in diesem Browser werden gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen')) {
    doks = []; speicher.weg('doks'); for (const a of Object.keys(APPS)) { speicher.weg('stand.' + a); speicher.weg('vorher.' + a); }
    ui.dok = null; uiSichern(); schliesseApp(true); zeichneListen(); melde('Alles gelöscht.');
  }
}

// ---------------------------------------------------------------- Arbeitsfläche
let doku = null, laufend = null; // laufend: { app, ansicht }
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
let zuGross = null; // App, deren Stand nicht mehr in den Browserspeicher passt
function schreibeStand() {
  const app = laufend.app;
  if (APPS[app].extern) return;
  if (speicher.schreibe('stand.' + app, laufend.ansicht.holen())) { if (zuGross === app) zuGross = null; return; }
  if (zuGross !== app) { zuGross = app; melde('Zu groß für den Speicher des Browsers. Beim Schließen der Seite geht das verloren, speichere es über „Datei“.', 'schlecht'); }
}
const standSichern = verzoegert(() => { if (laufend) schreibeStand(); }, 500);
const sofortSichern = () => { standSichern.jetzt(); doksSichern.jetzt(); };
function schliesseApp(verwerfen) { if (!laufend) return; if (!verwerfen) schreibeStand(); laufend.ansicht.weg(); laufend = null; buehne.replaceChildren(); }
async function standHolen(app) { if (laufend?.app === app) return laufend.ansicht.holen(); return speicher.lies('stand.' + app) ?? (await ladeApp(app)).leer(); }
/** Einen Stand in seiner App öffnen; der bisherige lässt sich zurückholen. */
async function standSetzen(app, stand, name) {
  const m = await ladeApp(app), alt = await standHolen(app), voll = { ...m.leer(), ...structuredClone(stand) };
  if (laufend?.app === app) laufend.ansicht.setzen(voll);
  speicher.schreibe('stand.' + app, voll);
  if (ui.modus === 'notizen') { ui.modus = schmal() ? 'app' : 'beide'; setzeModus(); }
  if (ui.app !== app || laufend?.app !== app) { ui.app = app; uiSichern(); if (location.hash !== '#' + app) { history.replaceState(null, '', '#' + app); } await zeigeArbeit(); }
  melde(`„${name}“ geöffnet.`, '', JSON.stringify(alt) === JSON.stringify(voll) ? null : ['Vorherigen Stand zurückholen', () => { speicher.schreibe('stand.' + app, alt); if (laufend?.app === app) laufend.ansicht.setzen(alt); }]);
}

function zeichneDoku() {
  doku?.weg(); doku = null;
  const d = doks.find((x) => x.id === ui.dok);
  if (!d) {
    const hier = aufgaben.filter((a) => (a.app === ui.app || !a.stufe) && passt(a)), andere = doks;
    const auf = (x) => { ui.dok = x.id; ui.ansicht = x.text.trim() ? 'lesen' : 'schreiben'; uiSichern(); zeichneDoku(); };
    dokuEl.replaceChildren(h('div', { class: 'wahl-blatt' },
      h('section', {}, h('h2', {}, 'Selbst schreiben'), h('div', { class: 'knopfreihe' }, knopf('plus', 'Neues Dokument', () => { auf(neuesDok('Notizen', '')); setTimeout(() => document.querySelector('#arbeit .cm-content')?.focus(), 60); }, { klasse: 'haupt' }), /*[oeffnen*/ knopf('oeffnen', 'Datei öffnen', () => oeffneDatei()) /*]*/), h('div', { class: andere.length ? 'dokumente' : '' }, andere.slice(0, 8).map((x) => dokZeile(x, () => auf(x))))),
      APPS[ui.app].extern || !aufgaben.length ? null : h('section', {}, h('div', { class: 'band-kopf' }, h('h2', { style: 'margin:0' }, `Aufgaben: ${APPS[ui.app].titel}`), hier.some((a) => a.stufe) && stufenwahl(zeichneDoku)), h('div', {}, hier.map(aufgabeEl)), hier.length || !aufgaben.length ? null : h('p', { class: 'hilfe' }, 'Für diese Stufe gibt es hier noch keine Aufgabe.'))));
    return;
  }
  doku = macheDoku(dokuEl, d, ui.ansicht, {
    aendern: (t) => { d.text = t; d.zeit = Date.now(); doksSichern(); }, titelAendern: (t) => { d.titel = t; doksSichern(); },
    schliessen: () => { ui.dok = null; delete ui.zuletzt?.[ui.app]; uiSichern(); zeichneDoku(); }, app: () => ui.app, standHolen, standSetzen, dateiSpeichern, alsPdf: () => dateiSpeichern(null, 'pdf'), ansicht: (m) => { ui.ansicht = m; uiSichern(); }, loeschen: () => loescheDok(d),
    zuruecksetzen: d.aufgabe && (async () => { try { d.text = await aufgabeText(d.aufgabe); doksSichern(); zeichneDoku(); } catch (e) { melde(e.message, 'schlecht'); } }),
  });
}
/** Beim Wechsel in eine andere App bleibt eine Aufgabe nur stehen, wenn sie dort auch gebraucht wird; zurück in ihrer App ist sie wieder da. Eigene Notizen bleiben immer. */
function wechsleDok(neu) {
  if (neu === ui.app && !arbeit.hidden || APPS[neu].extern) return;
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
  schliesseApp();
  buehne.replaceChildren(h('p', { class: 'laedt' }, 'Wird geladen …'));
  try {
    const app = ui.app, m = await ladeApp(app);
    if (ich !== gang) return;
    buehne.replaceChildren();
    const ansicht = m.mount(buehne, { geaendert: standSichern, sichern: sofortSichern, oeffne: standSetzen, hole: standHolen, /*[oeffnen*/ dateiOeffnen: () => oeffneDatei(), /*]*/ dateiSpeichern, hat: (a) => !!APPS[a] });
    laufend = { app, ansicht };
    let stand = speicher.lies('stand.' + app);
    try { ansicht.setzen({ ...m.leer(), ...(stand ?? m.anfang?.() ?? {}) }); } catch (e) { console.error(e); ansicht.setzen(m.leer()); melde('Der gespeicherte Stand ließ sich nicht öffnen.', 'schlecht'); }
  } catch (e) { console.error(e); buehne.replaceChildren(h('p', { class: 'laedt' }, `${APPS[ui.app].titel} konnte nicht geladen werden: ${e.message}`)); }
}
function zeigeStart(ziel) {
  gang++;
  schliesseApp(); doku?.weg(); doku = null; doksSichern.jetzt();
  arbeit.hidden = true; start.hidden = false; document.body.classList.remove('arbeitet'); document.title = NAME;
  zeichneListen();
  if (ziel) document.getElementById(ziel)?.scrollIntoView();
}
function route() {
  const z = location.hash.slice(1);
  start.classList.toggle('packt', z === 'herunterladen');
  /*[packen*/ if (z === 'herunterladen') { zeigeStart(); import('./herunterladen.js').then((m) => m.zeige(document.querySelector('#packen'), doks)).catch((e) => melde(e.message, 'schlecht')); scrollTo(0, 0); return; } /*]*/
  if (APPS[z]) { wechsleDok(z); ui.app = z; uiSichern(); zeigeArbeit(); } else if (z.startsWith('aufgabe-')) oeffneAufgabe(z.slice(8)); else zeigeStart(z);
}
addEventListener('hashchange', route);
addEventListener('pagehide', sofortSichern);
addEventListener('visibilitychange', () => { if (document.hidden) sofortSichern(); });
matchMedia('(max-width: 820px)').addEventListener('change', setzeModus);
zeichneListen();
text('aufgaben/liste.json').then(JSON.parse).then((l) => { aufgaben = l.filter((a) => APPS[a.app]); zeichneListen(); }).catch(() => {}).finally(route);
