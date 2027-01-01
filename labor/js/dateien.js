// Speichern und Öffnen für alle Apps. Eigenes Format: eine JSON-Datei mit dem Stand der App und, wenn gewünscht, dem Dokument daneben.
// Jede App beschreibt ihre fremden Formate in apps/<name>/dateien.js:
//   formate(stand) → [{ titel, endung, name?, mach() → Text | Blob | Uint8Array }]
//   endungen       → Dateiendungen, die zu dieser App gehören
//   lies(datei, stand) → { stand, hinweise? } oder null, wenn die Datei doch nicht passt
//   kennt(json)    → Stand der App aus einem fremden oder älteren JSON, sonst null
import { h, dialog, dateiname, speichereDatei, feldFehler, klartext } from './kern.js';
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

// Endungen, hinter denen Text stehen muss
const NUR_TEXT = ['py', 'txt', 'csv', 'tsv', 'md', 'markdown', 'json', 'sql', 'asm', 'html', 'htm', 'css', 'js', 'svg', 'ipynb'];
/** Warum sich die Datei gar nicht erst lesen lässt: leer oder in Wahrheit keine Textdatei. '' wenn nichts dagegen spricht. */
export async function dateiFehler(datei) {
  if (!datei.size) return 'Die Datei ist leer, es gibt nichts zu öffnen.';
  const e = endung(datei.name); if (!NUR_TEXT.includes(e)) return '';
  const b = new Uint8Array(await datei.slice(0, 4000).arrayBuffer()), anfang = String.fromCharCode(...b.subarray(0, 4));
  if ((b[0] === 0xff && b[1] === 0xfe) || (b[0] === 0xfe && b[1] === 0xff)) return 'Die Datei ist als UTF-16 („Unicode“) gespeichert. Speichere sie als UTF-8 und öffne sie noch einmal.';
  if (anfang === 'PK\x03\x04' && (e === 'csv' || e === 'tsv')) return `Das ist keine CSV-Datei, sondern zum Beispiel eine Excel-Tabelle, die nur auf .${e} umbenannt wurde. Speichere sie in der Tabellenkalkulation als „CSV UTF-8“.`;
  const steuer = b.reduce((n, x) => n + (x < 32 && x !== 9 && x !== 10 && x !== 12 && x !== 13 && x !== 27 ? 1 : 0), 0);
  if (anfang === 'PK\x03\x04' || anfang === '%PDF' || b.includes(0) || steuer > b.length / 20) return `Das ist keine Textdatei, obwohl sie auf .${e} endet. Vielleicht wurde eine andere Datei nur umbenannt.`;
  return '';
}
/** Was gegen diese Sicherung spricht, sonst '' */
export function sicherungGrund(j) {
  const ding = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  if (j?.art === 'labor-datei') return 'Das ist der gespeicherte Stand einer einzelnen App, keine Sicherung. Öffne die Datei mit „Datei öffnen“.';
  if (j?.art !== 'labor-sicherung') return 'Das ist keine Sicherung aus dem Informatiklabor. Sicherungen entstehen mit „Alles sichern“.';
  if (!Array.isArray(j.doks) || !j.doks.every((d) => ding(d) && typeof d.id === 'string' && typeof d.titel === 'string' && typeof d.text === 'string') || !ding(j.staende)) return 'Diese Sicherung ist unvollständig oder beschädigt. Es wurde nichts verändert.';
  return '';
}
const reihung = (l, wort) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${wort} ${l.at(-1)}` : l[0]);
/** Warum keine App diese Datei genommen hat, und was stattdessen geht. jetzt: die offene App oder null */
async function unbekannt(e, jetzt) {
  const alle = await Promise.all(KERN.map(async (a) => [a, await formateVon(a)])), m = Object.fromEntries(alle);
  if (!e) return 'Die Datei hat keine Endung (wie .py oder .json), daran erkennt das Labor, was darin steht. Gib ihr die passende Endung und öffne sie noch einmal.';
  // Die Datenbank liest CSV über ihren eigenen Importdialog, deshalb steht sie nicht in ihrer Liste
  const dort = ['ki', 'python', 'daten', ...KERN].filter((a, i, l) => l.indexOf(a) === i && m[a] && a !== jetzt && (m[a].endungen.includes(e) || m[a].auch?.includes(e) || (a === 'daten' && e === 'csv')));
  if (dort.length && e !== 'zip') return `Öffne zuerst ${reihung(dort.map((a) => APPS[a].titel), 'oder')}, dann lässt sich die ${e === 'csv' ? 'CSV-Datei' : `.${e}-Datei`} dort laden.`;
  if (['xlsx', 'xls', 'ods', 'numbers'].includes(e)) return `Tabellen aus Excel und ähnlichen Programmen (.${e}) öffnet das Labor nicht. Speichere die Tabelle dort als „CSV UTF-8“ und öffne die CSV-Datei.`;
  if (['docx', 'doc', 'odt', 'pages', 'rtf'].includes(e)) return `Textdokumente (.${e}) öffnet das Labor nicht. Speichere den Text dort als .txt und öffne diese Datei.`;
  if (e === 'pdf') return 'Eine .pdf-Datei lässt sich nicht wieder öffnen. Zum Weiterarbeiten brauchst du die Datei im Format „Informatiklabor“ (.json).';
  if (['zip', 'rar', '7z'].includes(e)) return `Entpacke das Archiv (.${e}) zuerst und öffne dann die Datei daraus.`;
  const geht = jetzt && m[jetzt] ? `„${APPS[jetzt].titel}“ öffnet ${reihung([...m[jetzt].endungen.map((x) => '.' + x), '.json'], 'und')}.` : `Es öffnet zum Beispiel ${reihung(['.json', ...KERN.map((a) => m[a].endungen[0]).filter(Boolean).map((x) => '.' + x)], 'und')}.`;
  return `Mit .${e}-Dateien kann das Labor nichts anfangen. ${geht}`;
}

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
  frisch(); if (await dialog('Speichern', inhalt, [['nein', 'Abbrechen'], ['ja', 'Speichern']], { pruefe: () => !feldFehler(name, name.value.trim() ? '' : 'Gib einen Namen für die Datei ein.') }) !== 'ja') return;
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
    const roh = await datei.text();
    let j; try { j = JSON.parse(roh); } catch (x) {
      // In Python ist auch eine fehlerhafte JSON-Datei eine Datendatei
      if (jetzt !== 'python') { const z = x.message.match(/line (\d+)/)?.[1] ?? (x.message.match(/position (\d+)/) && roh.slice(0, +x.message.match(/position (\d+)/)[1]).split('\n').length); throw new Error(`Die Datei ist beschädigt oder keine JSON-Datei${z ? ` (Fehler in Zeile ${z})` : ''}.`); }
    }
    if (j?.art === 'labor-sicherung') return { art: 'sicherung', daten: j };
    if (j?.art === 'labor-datei') {
      if (!KERN.includes(j.app)) throw new Error('Diese Datei gehört zu einer App, die es in dieser Fassung des Labors nicht gibt.');
      if (!j.stand || typeof j.stand !== 'object') throw new Error('Die Datei ist unvollständig: Der Stand der App fehlt.');
      return { art: 'stand', app: j.app, stand: j.stand, name: j.dokument?.titel || name, dokument: j.dokument };
    }
    if (j !== undefined) for (const a of KERN) {
      let s; try { s = (await formateVon(a)).kennt?.(j); } catch (x) { throw new Error(klartext(x, `Die Datei für „${APPS[a].titel}“ ist unvollständig oder beschädigt. Speichere sie im Ursprungsprogramm neu und öffne sie noch einmal.`)); }
      if (s) return { art: 'stand', app: a, stand: s, name };
    }
  }
  if (e === 'json' && jetzt !== 'python') throw new Error('Diese JSON-Datei stammt nicht aus dem Labor. Öffnen lassen sich .json-Dateien, die du hier mit „Speichern“ gesichert hast.');
  // Zuerst die offene App: eine .csv oder .sql kann in Python eine Datendatei sein, in der Datenbank ein Skript.
  // Nur eine gezippte Webseite (so speichert „Webseiten“ alle Dateien) gehört immer nach „Webseiten“.
  const web = e === 'zip' && KERN.includes('web') && (await formateVon('web')).istWebZip(await datei.arrayBuffer()) ? 'web' : null;
  for (const a of [...new Set([web, jetzt, ...KERN])].filter((x) => KERN.includes(x))) { const f = await formateVon(a); if (!(a === web || f.endungen.includes(e) || (a === jetzt && f.auch?.includes(e)))) continue; const r = await f.lies(datei, await holeStand(a)); if (r) return { art: 'stand', app: a, name: r.name ?? datei.name, ...r }; }
  if (e === 'txt') return { art: 'dokument', text: await datei.text(), name };
  throw new Error(await unbekannt(e, KERN.includes(jetzt) ? jetzt : null));
}
