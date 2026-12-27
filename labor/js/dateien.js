// Speichern und Öffnen für alle Apps. Eigenes Format: eine JSON-Datei mit dem Stand der App und, wenn gewünscht, dem Dokument daneben.
// Jede App beschreibt ihre fremden Formate in apps/<name>/dateien.js:
//   formate(stand) → [{ titel, endung, name?, mach() → Text | Blob | Uint8Array }]
//   endungen       → Dateiendungen, die zu dieser App gehören
//   lies(datei, stand) → { stand, hinweise? } oder null, wenn die Datei doch nicht passt
//   kennt(json)    → Stand der App aus einem fremden oder älteren JSON, sonst null
import { h, dialog, dateiname, speichereDatei } from './kern.js';
import { APPS, KERN } from './apps.js';
import { drucke } from './bericht.js';

const geladen = {}, LADER = {
  /*[app-automaten*/ automaten: () => import('../apps/automaten/dateien.js'), /*]*/
  /*[app-netz*/ netz: () => import('../apps/netz/dateien.js'), /*]*/
  /*[app-python*/ python: () => import('../apps/python/dateien.js'), /*]*/
  /*[app-logik*/ logik: () => import('../apps/logik/dateien.js'), /*]*/
  /*[app-daten*/ daten: () => import('../apps/daten/dateien.js'), /*]*/
  /*[app-diagramme*/ diagramme: () => import('../apps/diagramme/dateien.js'), /*]*/
  /*[app-bloecke*/ bloecke: () => import('../apps/bloecke/dateien.js'), /*]*/
  /*[app-krypto*/ krypto: () => import('../apps/krypto/dateien.js'), /*]*/
  /*[app-web*/ web: () => import('../apps/web/dateien.js'), /*]*/
  /*[app-zahlen*/ zahlen: () => import('../apps/zahlen/dateien.js'), /*]*/
  /*[app-rechner*/ rechner: () => import('../apps/rechner/dateien.js'), /*]*/
  /*[app-ki*/ ki: () => import('../apps/ki/dateien.js'), /*]*/
};
export const formateVon = (app) => (geladen[app] ??= LADER[app]());
const endung = (n) => (n.match(/\.(\w+)$/)?.[1] ?? '').toLowerCase();

/** Inhalt einer eigenen Datei. dok: { id, titel, text, aufgabe? } oder null */
export const packe = (app, stand, dok) => ({ art: 'labor-datei', version: 1, app, stand, ...(dok ? { dokument: { titel: dok.titel, text: dok.text, ...(dok.aufgabe ? { aufgabe: dok.aufgabe } : {}) } } : {}) });

/** Dialog „Speichern“: Format, Dokument, Name. aktuell: siehe bericht.js, start: Endung des Formats, das zuerst gewählt ist */
export async function speichern(app, stand, dok, { aktuell, start } = {}) {
  const formate = [{ titel: 'Informatiklabor', endung: 'json', eigen: true, info: 'Alles bleibt erhalten und lässt sich hier wieder öffnen.' }, ...(window.claude ? [] : [{ titel: 'PDF', endung: 'pdf', druck: true, info: 'Zum Abgeben oder Ausdrucken, mit allen Einstellungen. Wähle im Druckfenster „Als PDF speichern“.' }]), ...(await (await formateVon(app)).formate(stand))]; let wahl = formate.find((f) => f.endung === start) ?? formate[0], selbst = false;
  const vorschlag = () => ((wahl.eigen || wahl.druck) && mit?.checked ? dok.titel : wahl.name ?? (dok?.titel || APPS[app].titel)), mit = dok && h('input', { type: 'checkbox', checked: true, onchange: () => frisch() });
  const name = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', oninput: () => { selbst = true; } }), nach = h('span', { class: 'endung' }), hinweis = h('p', { class: 'hilfe' });
  const frisch = () => { if (!selbst) name.value = dateiname(vorschlag()); nach.textContent = '.' + wahl.endung; const kann = wahl.eigen || wahl.druck; if (mit) { mit.disabled = !kann; mit.parentElement.classList.toggle('aus', !kann); hinweis.textContent = kann ? '' : 'Dieses Format kann kein Dokument enthalten. Es wird nur der Stand der App gespeichert.'; hinweis.hidden = kann; } else hinweis.hidden = true; };
  const inhalt = h('div', { class: 'speichern' }, h('fieldset', {}, h('legend', {}, 'Format'), formate.map((f, i) => h('label', { class: 'format' }, h('input', { type: 'radio', name: 'format', value: i, checked: f === wahl, onchange: () => { wahl = f; frisch(); } }), h('span', {}, h('b', {}, f.titel), h('code', {}, '.' + f.endung), f.info && h('small', {}, f.info))))),
    mit && h('label', { class: 'hakenzeile' }, mit, h('span', {}, `Dokument „${dok.titel}“ mitspeichern`)), hinweis, h('label', { class: 'feld' }, 'Dateiname', h('span', { class: 'mit-endung' }, name, nach)));
  frisch(); if (await dialog('Speichern', inhalt, [['nein', 'Abbrechen'], ['ja', 'Speichern']]) !== 'ja') return;
  if (wahl.druck) { await drucke({ app, stand, dok: mit?.checked ? dok : null, aktuell }, name.value.replace(/\.pdf$/i, '')); return; }
  const e = wahl.endung, fertig = dateiname(name.value.replace(new RegExp(`\\.${e}$`, 'i'), '')) + '.' + e;
  if (wahl.eigen) await speichereDatei(fertig, JSON.stringify(packe(app, stand, mit?.checked ? dok : null), null, 1), 'application/json');
  else { const d = await wahl.mach(); await speichereDatei(fertig, d instanceof Uint8Array ? new Blob([d], { type: 'application/octet-stream' }) : d, wahl.typ ?? 'text/plain'); }
}

/**
 * Eine Datei erkennen und lesen.
 * @returns {Promise<{ art: 'stand', app, stand, name, dokument?, hinweise? } | { art: 'dokument', text, name } | { art: 'sicherung', daten }>}
 */
export async function liesDatei(datei, { app: jetzt, stand: holeStand }) {
  const e = endung(datei.name), name = datei.name.replace(/\.\w+$/, '');
  if (['md', 'markdown'].includes(e)) return { art: 'dokument', text: await datei.text(), name };
  if (e === 'json') {
    let j; try { j = JSON.parse(await datei.text()); } catch { throw new Error('Die Datei ist beschädigt oder kein JSON.'); }
    if (j?.art === 'labor-sicherung') return { art: 'sicherung', daten: j };
    if (j?.art === 'labor-datei') { if (!KERN.includes(j.app) || typeof j.stand !== 'object') throw new Error('Diese Datei stammt aus einer App, die es hier nicht gibt.'); return { art: 'stand', app: j.app, stand: j.stand, name: j.dokument?.titel || name, dokument: j.dokument }; }
    for (const a of KERN) { const s = (await formateVon(a)).kennt?.(j); if (s) return { art: 'stand', app: a, stand: s, name }; }
  }
  if (e === 'json' && jetzt !== 'python') throw new Error('Diese JSON-Datei stammt nicht aus dem Labor.');
  // Zuerst die offene App: eine .csv oder .sql kann in Python eine Datendatei sein, in der Datenbank ein Skript.
  for (const a of [...new Set([jetzt, ...KERN])].filter((x) => KERN.includes(x))) { const f = await formateVon(a); if (!(f.endungen.includes(e) || (a === jetzt && f.auch?.includes(e)))) continue; const r = await f.lies(datei, await holeStand(a)); if (r) return { art: 'stand', app: a, name: r.name ?? datei.name, ...r }; }
  if (e === 'txt') return { art: 'dokument', text: await datei.text(), name };
  if (e === 'csv') throw new Error('Öffne zuerst Python oder Datenbank, dann lässt sich die CSV-Datei dort laden.');
  throw new Error(`Mit der Endung .${e || '?'} kann das Labor nichts anfangen.`);
}
