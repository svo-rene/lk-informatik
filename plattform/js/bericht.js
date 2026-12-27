// „Als PDF“: Mitschrift und Arbeitsstand als Druckfassung. Der Browser macht daraus das PDF, es geht nichts an einen Server.
// Jede App beschreibt in apps/<name>/bericht.js, was hineingehört: bericht(stand, aktuell) → HTML-Text.
// aktuell: was nur auf dem Bildschirm steht, zum Beispiel die Ausgabe des letzten Programmlaufs (ansicht.aktuell()).
import { h, dateiname } from './kern.js';
import { APPS, NAME } from './apps.js';
import { druckText } from './doku.js';

const LADER = {
  /*[app-automaten*/ automaten: () => import('../apps/automaten/bericht.js'), /*]*/
  /*[app-netz*/ netz: () => import('../apps/netz/bericht.js'), /*]*/
  /*[app-python*/ python: () => import('../apps/python/bericht.js'), /*]*/
  /*[app-logik*/ logik: () => import('../apps/logik/bericht.js'), /*]*/
  /*[app-daten*/ daten: () => import('../apps/daten/bericht.js'), /*]*/
  /*[app-diagramme*/ diagramme: () => import('../apps/diagramme/bericht.js'), /*]*/
  /*[app-bloecke*/ bloecke: () => import('../apps/bloecke/bericht.js'), /*]*/
  /*[app-krypto*/ krypto: () => import('../apps/krypto/bericht.js'), /*]*/
  /*[app-web*/ web: () => import('../apps/web/bericht.js'), /*]*/
  /*[app-zahlen*/ zahlen: () => import('../apps/zahlen/bericht.js'), /*]*/
  /*[app-rechner*/ rechner: () => import('../apps/rechner/bericht.js'), /*]*/
  /*[app-ki*/ ki: () => import('../apps/ki/bericht.js'), /*]*/
};

/** Druckfassung bauen. app darf null sein (nur das Dokument), dok auch (nur die App). */
export async function macheBericht({ app, stand, dok, aktuell }) {
  const inhalt = app ? await (await LADER[app]()).bericht(stand, aktuell) : '', titel = dok?.titel || (app ? APPS[app].titel : NAME);
  const b = h('div', { id: 'druck' }, h('header', {}, h('h1', {}, titel), h('p', {}, [NAME, app && APPS[app].titel, new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(' · '))));
  if (dok?.text.trim()) b.append(await druckText(dok.text, { aufgabe: !!dok.aufgabe, titel }));
  if (app) b.append(h('div', { class: 'b-app', 'data-app': app, html: inhalt || '<p>In dieser App steht noch nichts.</p>' }));
  return b;
}

/** Bericht drucken. name wird im Druckfenster als Dateiname vorgeschlagen. */
export async function drucke(auftrag, name) {
  const b = await macheBericht(auftrag), titel = document.title;
  document.body.append(b); document.body.classList.add('druckt'); document.title = dateiname(name);
  await Promise.all([document.fonts?.ready, ...[...b.querySelectorAll('img')].map((i) => i.decode().catch(() => {})), ...[...b.querySelectorAll('iframe')].map((f) => new Promise((r) => { f.addEventListener('load', () => setTimeout(r, 150), { once: true }); setTimeout(r, 3000); }))]);
  // Auf dem iPad kehrt print() sofort zurück, das Blatt wird erst danach gelesen. Deshalb erst aufräumen, wenn wieder jemand etwas tut.
  const auf = () => { b.remove(); document.body.classList.remove('druckt'); document.title = titel; removeEventListener('pointerdown', auf, true); removeEventListener('keydown', auf, true); };
  window.print();
  addEventListener('pointerdown', auf, true); addEventListener('keydown', auf, true);
}
