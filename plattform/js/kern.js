// Gemeinsame Helfer: Elemente bauen, Symbole, Dialoge, Speichern, Dateien.
import { PAKET } from './umgebung.js';

export function h(tag, attrs, ...kinder) {
  const e = document.createElement(tag);
  setze(e, attrs);
  e.append(...kinder.flat(9).filter((k) => k !== null && k !== undefined && k !== false));
  return e;
}
export function setze(e, attrs) {
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k in e && ['value', 'checked', 'disabled', 'selected', 'hidden'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  return e;
}
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const klemme = (x, a, b) => Math.min(b, Math.max(a, x));

const I = {
  start: 'M4 11l8-7 8 7M6 10v10h12V10', play: 'M7 4l13 8-13 8z!', stopp: 'M6 6h12v12H6z!', pause: 'M7 5h4v14H7zM13 5h4v14h-4z!', weiter: 'M9 5l7 7-7 7', vor: 'M6 5l9 7-9 7zM17 5v14', zurueck2: 'M15 5l-7 7 7 7', fett: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z', zurueck: 'M18 5l-9 7 9 7zM7 5v14', wuerfel: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01', zauber: 'M5 19L15 9M13 7l4 4M18 3v4M16 5h4M7 4v3M5.500 5.500h3M19 14v3M17.500 15.500h3',
  hinein: 'M12 3v11M8 10l4 4 4-4M5 20h14', hinaus: 'M12 14V3M8 7l4-4 4 4M5 20h14', drueber: 'M4 14a8 8 0 0 1 15-2M20 6v6h-6M12 20h.01', kaefer: 'M8 9a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0zM4 8l4 2M20 8l-4 2M3 14h5M16 14h5M5 20l3-3M19 20l-3-3M9 5l1 1M15 5l-1 1',
  weg: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', zu: 'M6 6l12 12M18 6L6 18', haken: 'M5 13l5 5L20 7',
  undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6', oeffnen: 'M3 19V6h6l2 2h8v3M3 19l3-8h16l-3 8z', laden: 'M12 4v11M8 11l4 4 4-4M5 20h14', stift: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', auge: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  drucken: 'M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z', teilen: 'M3 5h18v14H3zM12 5v14', nurlinks: 'M3 5h18v14H3zM15 5v14M6 9h5M6 12h5M6 15h3', nurrechts: 'M3 5h18v14H3zM9 5v14', anlegen: 'M12 3v9M8 8l4 4 4-4M4 14v6h16v-6', zahnrad: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
  ordnen: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4', hoch: 'M12 20V5M6 11l6-6 6 6', runter: 'M12 4v15M6 13l6 6 6-6', tausch: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4', lupe: 'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15 15l5 5',
  zeiger: 'M6 3l12 9-6 1 4 7-3 1-3-7-4 4z', kabel: 'M4 8h4v4H4zM16 12h4v4h-4zM8 10h3c4 0 1 4 5 4', text: 'M5 6h14M12 6v13', einpassen: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', liste: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', liste1: 'M10 6h10M10 12h10M10 18h10M4 5l1-1v4M4 11h2l-2 3h2', kasten: 'M4 5h16v14H4zM8 12l3 3 5-6', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', code: 'M8 7l-5 5 5 5M16 7l5 5-5 5', tabelle: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14', bild: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', doku: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', pfeil: 'M5 12h14M13 6l6 6-6 6', kopie: 'M8 8h11v12H8zM16 8V4H5v12h3', anfang: 'M6 5v14M19 5L9 12l10 7z', menue: 'M4 7h16M4 12h16M4 17h16', frage: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18h.01',
};
/** Symbol als SVG. Ein ! am Ende des Pfads heißt: gefüllt. */
export function sym(name) {
  const p = I[name] ?? '', voll = p.endsWith('!');
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'sym' + (voll ? ' voll' : '')); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<path d="${voll ? p.slice(0, -1) : p}"/>`;
  return s;
}
/** Knopf mit Symbol und/oder Text. */
export function knopf(symbol, text, onclick, { klasse = '', titel, nurSymbol = false, ...attrs } = {}) {
  return h('button', { type: 'button', class: `kn ${nurSymbol ? 'rund' : ''} ${klasse}`, title: titel ?? (nurSymbol ? text : null), 'aria-label': nurSymbol ? text : null, onclick, ...attrs }, symbol && sym(symbol), !nurSymbol && text && h('span', {}, text));
}
/** Auswahl mit genau einem gedrückten Knopf. setze(wert) ändert sie von außen. */
export function schalterreihe(eintraege, wert, beiWahl, { klasse = '', name } = {}) {
  const box = h('div', { class: 'reihe-wahl ' + klasse, role: 'group', 'aria-label': name });
  box.setze = (w) => { for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.w === String(w))); };
  for (const [w, text, symbol] of eintraege) box.append(h('button', { type: 'button', 'data-w': w, title: symbol ? text : null, 'aria-label': text, onclick: () => { box.setze(w); beiWahl(w); } }, symbol && sym(symbol), h('span', {}, text)));
  box.setze(wert);
  return box;
}

// ---------------------------------------------------------------- Fehlermeldungen
/** Nur eigene, deutsche Fehlertexte weiterreichen. TypeError, RangeError und Co. sind englische Programmfehler, dann gilt sonst. */
export function klartext(e, sonst = '') {
  if (typeof e === 'string') return e || sonst;
  const fremd = e instanceof TypeError || e instanceof RangeError || e instanceof SyntaxError || e instanceof ReferenceError || (typeof DOMException === 'function' && e instanceof DOMException);
  return !fremd && e?.message ? e.message : sonst;
}
let feldNr = 0;
/**
 * Bleibende Fehlermeldung direkt unter einem Eingabefeld, das dabei rot markiert wird. Leerer Text nimmt beides weg.
 * Sie verschwindet auch, sobald im Feld weitergetippt wird und niemand sie dabei erneuert.
 * nach: Element, hinter das die Meldung kommt (sonst hinter das Feld oder seine Beschriftung). bleibt: Tippen nimmt sie nicht weg.
 * Ergebnis: true, wenn jetzt ein Fehler dasteht.
 */
export function feldFehler(feld, text, { nach, bleibt = false } = {}) {
  let f = feld.fehlerStand;
  if (!text) { f?.weg(); return false; }
  if (!f) {
    const el = h('small', { class: 'feldfehler', role: 'alert', id: 'feldfehler-' + ++feldNr });
    // Erst nach allen anderen, die auf die Eingabe hören: Haben sie die Meldung erneuert, bleibt sie.
    const tippt = () => { if (f.bleibt) return; f.alt = true; setTimeout(() => { if (f.alt) f.weg(); }); };
    const weg = () => {
      el.remove(); feld.removeEventListener('input', tippt, true); feld.removeAttribute('aria-invalid');
      const rest = (feld.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== el.id).join(' ');
      if (rest) feld.setAttribute('aria-describedby', rest); else feld.removeAttribute('aria-describedby');
      if (feld.fehlerStand === f) delete feld.fehlerStand;
    };
    f = feld.fehlerStand = { el, weg };
    feld.addEventListener('input', tippt, true);
    feld.setAttribute('aria-describedby', [feld.getAttribute('aria-describedby'), el.id].filter(Boolean).join(' '));
    el.textContent = text;
    (nach ?? feld.closest('label') ?? feld).after(el);
    el.scrollIntoView?.({ block: 'nearest' });
  }
  f.alt = false; f.bleibt = bleibt;
  feld.setAttribute('aria-invalid', 'true');
  if (f.el.textContent !== text) f.el.textContent = text;
  return true;
}

// ---------------------------------------------------------------- Dialoge
/** pruefe(wert, dialog) → false: Der Dialog bleibt offen (dann am besten feldFehler setzen). Abbrechen ('nein') und ✕ gehen immer. */
export function dialog(titel, inhalt, knoepfe = [['ok', 'OK']], { breit = false, pruefe } = {}) {
  return new Promise((fertig) => {
    const d = h('dialog', { class: breit ? 'breit' : '' });
    let erg = null;
    const waehle = (w) => { if (pruefe && w !== 'nein' && pruefe(w, d) === false) { d.querySelector('[aria-invalid=true]')?.focus(); return; } erg = w; d.close(); };
    const f = h('form', { method: 'dialog', onsubmit: (e) => { e.preventDefault(); waehle(e.submitter?.value ?? knoepfe.at(-1)[0]); } },
      h('header', {}, h('h2', {}, titel), knopf('zu', 'Schließen', () => d.close(), { nurSymbol: true })),
      h('div', { class: 'dialog-inhalt' }, typeof inhalt === 'function' ? inhalt(waehle) : typeof inhalt === 'string' ? h('p', {}, inhalt) : inhalt),
      knoepfe.length ? h('footer', {}, knoepfe.map(([w, t], i) => h('button', { type: 'submit', value: w, class: 'kn ' + (i === knoepfe.length - 1 ? 'haupt' : '') }, t))) : null);
    d.append(f);
    document.body.append(d);
    // Kurzmeldungen, die im Dialog standen, sollen ihn überleben
    d.addEventListener('close', () => { const m = d.querySelector(':scope > .meldungen'); if (m) document.body.append(m); d.remove(); fertig(erg); });
    d.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && knoepfe.length) { e.preventDefault(); waehle(knoepfe.at(-1)[0]); } e.stopPropagation(); });
    d.showModal();
    (f.querySelector('[autofocus]') ?? f.querySelector('.dialog-inhalt input, .dialog-inhalt textarea') ?? f.querySelector('footer .haupt'))?.focus();
  });
}
export const frage = async (titel, text, ja = 'Ja') => (await dialog(titel, text, [['nein', 'Abbrechen'], ['ja', ja]])) === 'ja';
/** pruefe(wert) → Fehlertext oder ''. Solange es einen Text gibt, steht er unter dem Feld und der Dialog bleibt offen. */
export async function eingabe(titel, beschriftung, wert = '', { ok = 'OK', hilfe = '', pruefe } = {}) {
  const i = h('input', { type: 'text', value: wert, id: 'dlg-ein', autocomplete: 'off', spellcheck: 'false' });
  setTimeout(() => i.select());
  return (await dialog(titel, h('div', {}, h('label', { class: 'feld' }, beschriftung, i), hilfe && h('p', { class: 'hilfe' }, hilfe)), [['nein', 'Abbrechen'], ['ja', ok]], { pruefe: pruefe && (() => !feldFehler(i, pruefe(i.value))) })) === 'ja' ? i.value : null;
}
/** Aufklappmenü an einem Knopf. eintraege: [symbol, text, aktion, mehr] | '-' | { titel } */
export function menue(anker, eintraege) {
  const m = h('div', { class: 'menue', popover: 'auto', role: 'menu' }, eintraege.filter(Boolean).map((e) => (e === '-' ? h('hr') : e.titel ? h('div', { class: 'titel' }, e.titel) : h('button', { type: 'button', role: 'menuitem', ...e[3], onclick: () => { m.hidePopover?.(); m.remove(); e[2](); } }, e[0] && (e[0].nodeType ? e[0] : sym(e[0])), e[1]))));
  document.body.append(m);
  if (m.showPopover) { m.showPopover(); m.addEventListener('toggle', (e) => { if (e.newState === 'closed') m.remove(); }); } else setTimeout(() => document.addEventListener('pointerdown', (e) => { if (!m.contains(e.target)) m.remove(); }, { once: true }));
  const r = anker.x === undefined || anker.getBoundingClientRect ? anker.getBoundingClientRect() : { left: anker.x, right: anker.x, top: anker.y, bottom: anker.y };
  m.style.left = klemme(r.left, 8, document.documentElement.clientWidth - m.offsetWidth - 8) + 'px';
  m.style.top = (r.bottom + 4 + m.offsetHeight > innerHeight - 8 ? Math.max(8, r.top - m.offsetHeight - 4) : r.bottom + 4) + 'px';
  m.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- Kurzmeldungen
/** So lange steht eine Meldung, die kein Fehler ist: je länger der Text, desto länger. */
export const leseDauer = (text, mitKnopf) => klemme(1500 + 70 * String(text).length, mitKnopf ? 8000 : 4000, 20000);
let meldungen = null, unterkante = null;
/** nicht über Ergebnissen am unteren Rand der App, auch wenn sie erst danach erscheinen */
function legeMeldungen() {
  if (!meldungen?.isConnected) return;
  const unten = [...document.querySelectorAll('.buehne .unten, .buehne .diagramm-hinweis, .buehne .shell')];
  const oben = Math.min(innerHeight, ...unten.map((e) => e.getBoundingClientRect()).filter((b) => b.height > 8 && b.height < 220 && b.bottom > innerHeight - 90).map((b) => b.top));
  meldungen.style.bottom = oben < innerHeight ? innerHeight - oben + 10 + 'px' : '';
  unterkante ??= new ResizeObserver(legeMeldungen);
  for (const e of unten) unterkante.observe(e);
}
/**
 * Kurzmeldung unten im Fenster. art: '' Hinweis, 'gut' Erfolg, 'schlecht' Fehler, 'bleibt' Zustand (etwa „nicht gespeichert“).
 * Fehler und Zustände bleiben, bis man sie schließt. Ein Fehler löst den vorigen ab, ein Erfolg erledigt ihn; ein Hinweis lässt ihn stehen.
 * aktion: [Beschriftung, Funktion]. Ergebnis: { weg() }
 */
export function melde(text, art = '', aktion = null) {
  const platz = [...document.querySelectorAll('dialog[open]')].pop() ?? document.body; // über einem offenen Dialog läge sie sonst verdeckt
  meldungen ??= h('div', { class: 'meldungen' });
  if (meldungen.parentNode !== platz) platz.append(meldungen);
  const fehler = art === 'schlecht', bleibt = fehler || art === 'bleibt';
  for (const x of [...meldungen.children]) if (x.art !== 'bleibt' && (x.art !== 'schlecht' || fehler || art === 'gut')) x.weg();
  let uhr = 0;
  const weg = () => { clearTimeout(uhr); m.remove(); legeMeldungen(); };
  const m = h('div', { class: 'meldung ' + art, role: bleibt ? 'alert' : 'status' }, h('span', {}, text),
    aktion && h('button', { type: 'button', onclick: () => { weg(); aktion[1](); } }, aktion[0]),
    bleibt && h('button', { type: 'button', class: 'zu', 'aria-label': 'Meldung schließen', title: 'Schließen', onclick: weg }, '×'));
  Object.assign(m, { art, seit: Date.now(), weg });
  meldungen.append(m);
  legeMeldungen();
  if (bleibt) return m;
  // Wer darauf zeigt oder mit der Tastatur darin ist, liest noch
  const halt = () => clearTimeout(uhr), laeuft = () => { halt(); uhr = setTimeout(weg, leseDauer(text, !!aktion)); };
  for (const [n, f] of [['pointerenter', halt], ['focusin', halt], ['pointerleave', laeuft], ['focusout', laeuft]]) m.addEventListener(n, f);
  laeuft();
  return m;
}
/** Fehlermeldungen wegnehmen, weil die Sache behoben ist. nurAlte: nur solche, die schon eine Sekunde stehen (Wechsel der Ansicht). */
export function meldeWeg(nurAlte = false) {
  for (const x of [...(meldungen?.children ?? [])]) if (x.art === 'schlecht' && (!nurAlte || Date.now() - x.seit > 1000)) x.weg();
}

// ---------------------------------------------------------------- Speicher im Browser
const P = PAKET ? `labor-${PAKET.id}.` : 'labor.'; // jede heruntergeladene Fassung hat ihren eigenen Speicher
const notfall = new Map();
export const speicher = {
  lies(k, sonst = null) { if (notfall.has(k)) return notfall.get(k); try { const s = localStorage.getItem(P + k); return s === null ? notfall.get(k) ?? sonst : JSON.parse(s); } catch { return notfall.get(k) ?? sonst; } },
  voll: false, // warum schreibe() zuletzt false lieferte: Speicher voll oder gar kein Speicher
  schreibe(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); notfall.delete(k); return true; } catch (e) { notfall.set(k, v); speicher.voll = /quota/i.test(e?.name) || e?.code === 22; return false; } },
  weg(k) { notfall.delete(k); try { localStorage.removeItem(P + k); } catch { /* egal */ } },
  /** Alle Schlüssel, die so anfangen, ohne diesen Anfang */
  namen(anfang) { const l = new Set([...notfall.keys()].filter((k) => k.startsWith(anfang))); try { for (const k of Object.keys(localStorage)) if (k.startsWith(P + anfang)) l.add(k.slice(P.length)); } catch { /* egal */ } return [...l].map((k) => k.slice(anfang.length)); },
  /** f läuft, wenn ein anderer Reiter k geändert hat */
  beiFremd(k, f) { addEventListener('storage', (e) => { if (e.key === P + k || e.key === null) f(); }); },
};
/** Zwei Stände derselben Dokumentliste zusammenführen (mehrere Reiter): Die neuere Fassung gewinnt, anderswo Gelöschtes verschwindet,
 *  hier Neues oder seit „seit“ Geändertes bleibt. bekannt: ids, die beim letzten Abgleich gespeichert waren. */
export function mischeDoks(hier, gespeichert, bekannt, seit) {
  const da = new Set(gespeichert.map((d) => d.id)), l = hier.filter((d) => da.has(d.id) || !bekannt.has(d.id) || d.zeit > seit);
  for (const d of gespeichert) { const mein = l.find((x) => x.id === d.id); if (mein) { if (d.zeit > mein.zeit) Object.assign(mein, d); } else if (!bekannt.has(d.id)) l.unshift(d); }
  return l;
}
export function verzoegert(f, ms = 400) {
  let t = null;
  const g = () => { clearTimeout(t); t = setTimeout(() => { t = null; f(); }, ms); };
  g.jetzt = () => { if (t !== null) { clearTimeout(t); t = null; f(); } };
  return g;
}

// ---------------------------------------------------------------- Dateien
export async function speichereDatei(name, inhalt, typ = 'text/plain') {
  const blob = inhalt instanceof Blob ? inhalt : new Blob([inhalt], { type: typ + ';charset=utf-8' });
  if (window.claude?.use) { // Vorschau in einem abgeschotteten Rahmen: Herunterladen geht nur über dessen Dienst
    try { const d = await window.claude.use('downloads'); if (d) { await d.save({ filename: name, data: blob }); return; } } catch { melde('Der Download wurde nicht ausgeführt.', 'schlecht'); return; }
  }
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
/** Ohne Endungen lässt sich alles wählen. Das iPad sperrt sonst Dateien, deren Endung es nicht kennt (.fls, .lsim). */
export function waehleDatei(endungen) {
  return new Promise((r) => { const i = h('input', { type: 'file', accept: endungen || null, hidden: true, onchange: () => { r(i.files[0] ?? null); i.remove(); }, oncancel: () => { r(null); i.remove(); } }); document.body.append(i); i.click(); });
}
export const dateiname = (s) => (s || 'Datei').normalize('NFC').replace(/[^\p{L}\p{N}_ .-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'Datei';

/** Schlüssel-Wert-Zeilen („akzeptiert: a, b“) lesen. */
export function liesAngaben(text) {
  const o = {};
  for (const z of text.split('\n')) { const m = z.match(/^\s*([A-Za-zÄÖÜäöü-]+)\s*:\s?(.*)$/); if (m) { const k = m[1].toLowerCase().replace('-', '').replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue'); o[k] = k in o ? o[k] + '\n' + m[2] : m[2]; } }
  return o;
}

/** Rückgängig/Wiederholen über Schnappschüsse. */
export function verlauf(holen, setzen, beiAenderung = () => {}) {
  let vorher = [], nachher = [], stand = JSON.stringify(holen());
  const v = {
    merke() { const n = JSON.stringify(holen()); if (n === stand) return; vorher.push(stand); if (vorher.length > 100) vorher.shift(); stand = n; nachher = []; beiAenderung(v); },
    undo() { if (!vorher.length) return; nachher.push(stand); stand = vorher.pop(); setzen(JSON.parse(stand)); beiAenderung(v); },
    redo() { if (!nachher.length) return; vorher.push(stand); stand = nachher.pop(); setzen(JSON.parse(stand)); beiAenderung(v); },
    neu() { vorher = []; nachher = []; stand = JSON.stringify(holen()); beiAenderung(v); },
    get kannUndo() { return vorher.length > 0; }, get kannRedo() { return nachher.length > 0; },
  };
  return v;
}

/** Zeichenfläche mit Verschieben und Zoom (Maus, Rad, zwei Finger). Koordinaten über punkt(event). */
export function flaeche(svg, { beiZoom = () => {}, min = 0.3, max = 2.5 } = {}) {
  // Rahmen für den Tastaturfokus nur bei Bedienung mit der Tastatur
  svg.addEventListener('pointerdown', () => svg.classList.add('maus'), true); svg.addEventListener('keydown', () => svg.classList.remove('maus'), true);
  const s = { x: 0, y: 0, z: 1 };
  const finger = new Map();
  let griff = null;
  const gilt = () => { const w = svg.clientWidth || 600, k = svg.clientHeight || 400; svg.setAttribute('viewBox', `${s.x} ${s.y} ${w / s.z} ${k / s.z}`); beiZoom(s); };
  const zoome = (f, cx, cy) => { const r = svg.getBoundingClientRect(), px = (cx ?? r.left + r.width / 2) - r.left, py = (cy ?? r.top + r.height / 2) - r.top, z = klemme(s.z * f, min, max); s.x += px / s.z - px / z; s.y += py / s.z - py / z; s.z = z; gilt(); };
  svg.addEventListener('wheel', (e) => { e.preventDefault(); if (e.ctrlKey || e.metaKey || !e.deltaX && Math.abs(e.deltaY) >= 50) zoome(Math.exp(-klemme(e.deltaY, -100, 100) * (e.ctrlKey ? 0.01 : 0.002)), e.clientX, e.clientY); else { s.x += e.deltaX / s.z; s.y += e.deltaY / s.z; gilt(); } }, { passive: false });
  svg.addEventListener('pointerdown', (e) => { finger.set(e.pointerId, [e.clientX, e.clientY]); if (finger.size === 2) { const [a, b] = [...finger.values()]; griff = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; svg.dispatchEvent(new CustomEvent('zweifinger')); } }, true);
  window.addEventListener('pointermove', (e) => { if (!finger.has(e.pointerId)) return; finger.set(e.pointerId, [e.clientX, e.clientY]); if (finger.size === 2 && griff) { const [a, b] = [...finger.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; s.x -= (m[0] - griff.m[0]) / s.z; s.y -= (m[1] - griff.m[1]) / s.z; zoome(d / griff.d, m[0], m[1]); griff = { d, m }; } });
  for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, (e) => { finger.delete(e.pointerId); if (finger.size < 2) griff = null; });
  let wartet = null; // Ausschnitt, der gezeigt werden sollte, solange die Fläche noch keine Größe hatte
  /** Alles sichtbar machen: kasten = [x0, y0, x1, y1] */
  function passe(k, rand = 40, zmax = 1.15) { const w = svg.clientWidth, hh = svg.clientHeight; if (!w || !hh || !k) { if (k) wartet = [k, rand, zmax]; gilt(); return; } wartet = null; s.z = klemme(Math.min(w / (k[2] - k[0] + 2 * rand), hh / (k[3] - k[1] + 2 * rand)), min, zmax); s.x = (k[0] + k[2]) / 2 - w / s.z / 2; s.y = (k[1] + k[3]) / 2 - hh / s.z / 2; gilt(); }
  new ResizeObserver(() => { if (wartet && svg.clientWidth && svg.clientHeight) passe(...wartet); else gilt(); }).observe(svg);
  return {
    s, gilt, zoome,
    get zweiFinger() { return finger.size > 1; },
    punkt(e) { const r = svg.getBoundingClientRect(); return { x: s.x + (e.clientX - r.left) / s.z, y: s.y + (e.clientY - r.top) / s.z }; },
    schiebe(dx, dy) { s.x -= dx / s.z; s.y -= dy / s.z; gilt(); },
    passe,
  };
}

/** Liegt die angetippte Stelle unter der Leiste zur Auswahl, rückt die Zeichnung so weit, dass sie wieder frei ist. */
export function freiRuecken(f, leiste, clientY) {
  requestAnimationFrame(() => {
    if (leiste.hidden) return;
    const r = leiste.getBoundingClientRect(); if (!r.height) return;
    if (leiste.parentElement.classList.contains('plan')) { if (clientY > r.top - 12) f.schiebe(0, r.top - 24 - clientY); } // im Zeitplan steht die Leiste unten
    else if (clientY < r.bottom + 12) f.schiebe(0, r.bottom + 24 - clientY);
  });
}

/** Der gewählte Reiter bleibt zu sehen, auch neben dem festen „+“ am rechten Rand und wenn die Leiste schmaler wird. */
const reiterLeisten = new WeakSet();
export function zeigeReiter(leiste) {
  if (!reiterLeisten.has(leiste)) { reiterLeisten.add(leiste); new ResizeObserver(() => zeigeReiter(leiste)).observe(leiste); }
  requestAnimationFrame(() => {
    const t = leiste.querySelector('[aria-selected=true]'); if (!t) return;
    const r = leiste.getBoundingClientRect(), x = t.getBoundingClientRect(), ueber = x.right - (r.right - leiste.lastElementChild.offsetWidth);
    if (ueber > 0) leiste.scrollLeft += Math.min(ueber, x.left - r.left); else if (x.left < r.left) leiste.scrollLeft -= r.left - x.left;
  });
}

/** Teil aus einer Leiste auf eine Zeichenfläche ziehen oder antippen. */
export function ziehbar(b, { leiste, ziel, geist, ablegen, antippen, ueber }) {
  b.addEventListener('click', (e) => { if (e.detail === 0) antippen(); }); // Tastatur
  b.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    let g = null; const x0 = e.clientX, y0 = e.clientY, quer = getComputedStyle(leiste).flexDirection === 'row';
    const bewege = (m) => {
      if (!g && Math.hypot(m.clientX - x0, m.clientY - y0) > 8) { g = h('div', { style: 'position:fixed;z-index:50;pointer-events:none;width:70px;opacity:.8', html: geist() }); document.body.append(g); }
      if (!g) return;
      g.style.left = m.clientX - 35 + 'px'; g.style.top = m.clientY - 25 + 'px'; ueber?.(m);
      const r = leiste.getBoundingClientRect();
      if (m.pointerType !== 'mouse' && m.clientX < r.right && m.clientY < r.bottom) { if (quer) leiste.scrollLeft -= m.movementX; else leiste.scrollTop -= m.movementY; }
    };
    const ende = (m) => {
      removeEventListener('pointermove', bewege); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); g?.remove(); if (g) ueber?.(null);
      if (m.type === 'pointercancel') return;
      if (!g) { antippen(); return; }
      const r = ziel.getBoundingClientRect();
      if (m.clientX > r.left && m.clientX < r.right && m.clientY > r.top && m.clientY < r.bottom) ablegen(m);
    };
    addEventListener('pointermove', bewege); addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
  });
}

/** Für alle Editoren: Diktat und Bildschirmtastatur setzen mehrere Zeilen auf einmal ein. CodeMirror verliert dabei in langen Texten einen Umbruch, deshalb hier von Hand. */
export const mehrzeilig = (E) => E.EditorView.domEventHandlers({ beforeinput(e, v) { if (!/^insert/.test(e.inputType) || !e.data?.includes('\n') || v.state.readOnly) return false; e.preventDefault(); v.dispatch(v.state.replaceSelection(e.data), { scrollIntoView: true, userEvent: 'input' }); return true; } });

// ---------------------------------------------------------------- Bildschirmtasten für Sonderzeichen
let benutzt = 0; // Reihenfolge, in der Felder benutzt wurden
const merkeFeld = (e) => { e.target.benutzt = ++benutzt; };
/**
 * Kleine Knöpfe, die ein Zeichen an der Einfügemarke in das zuletzt benutzte Textfeld schreiben.
 * @param zeichen z. B. ['ε', { zeichen: '→', titel: 'Pfeil', ersatz: '->' }]; ersatz ist die Schreibweise zum Tippen
 * @param bereich das Textfeld selbst oder das Element, in dem die zugehörigen Felder stehen (auch später erzeugte)
 * @param felder  CSS-Selektor: welche Felder darin dazugehören
 */
export function zeichenleiste(zeichen, bereich, { felder = 'textarea, input[type=text], input:not([type])', name = 'Sonderzeichen' } = {}) {
  document.addEventListener('focusin', merkeFeld, true);
  const ziel = () => {
    if (bereich.matches(felder)) return bereich;
    const jetzt = document.activeElement, da = [...bereich.querySelectorAll(felder)].filter((f) => f.getClientRects().length && !f.disabled && !f.readOnly);
    return da.includes(jetzt) ? jetzt : da.sort((a, b) => (b.benutzt ?? 0) - (a.benutzt ?? 0))[0];
  };
  const schreibe = (z) => {
    const f = ziel(); if (!f || f.disabled || f.readOnly) return;
    f.focus({ preventScroll: true });
    f.setRangeText(z, f.selectionStart, f.selectionEnd, 'end');
    // Von selbst kommt für Eingesetztes kein „change“, beim Verlassen des Felds wird es nachgeholt.
    if (!f.holtNach) { const ab = () => { f.holtNach = false; f.removeEventListener('change', ab); f.removeEventListener('blur', nach); }, nach = () => { ab(); f.dispatchEvent(new Event('change', { bubbles: true })); }; f.holtNach = true; f.addEventListener('change', ab); f.addEventListener('blur', nach); }
    f.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const halte = (e) => e.preventDefault(); // Fokus und Einfügemarke bleiben im Feld
  return h('div', { class: 'zeichenleiste', role: 'group', 'aria-label': name }, zeichen.map((x) => {
    const { zeichen: z, titel = z, ersatz } = typeof x === 'string' ? { zeichen: x } : x, sagt = ersatz ? `${titel} (auch tippen: ${ersatz})` : titel;
    return h('button', { type: 'button', title: sagt, 'aria-label': sagt, onpointerdown: halte, onmousedown: halte, onclick: () => schreibe(z) }, z);
  }));
}

// ---------------------------------------------------------------- Werkbank: links die Auswahl, rechts ein Blatt
/** gruppen: [[Überschrift, [[wert, Titel], …]], …]. Auf schmalen Flächen wird aus der Liste ein Auswahlfeld. */
export function werkbank(gruppen, wert, beiWahl, name) {
  const wahl = h('select', { 'aria-label': name, onchange: () => zeige(wahl.value) }, gruppen.map(([g, l]) => h('optgroup', { label: g }, l.map(([w, t]) => h('option', { value: w }, t))))), blatt = h('div', { class: 'wb-blatt' });
  const liste = h('nav', { class: 'wb-liste', 'aria-label': name }, gruppen.map(([g, l]) => [h('h3', {}, g), ...l.map(([w, t]) => h('button', { type: 'button', 'data-w': w, onclick: () => zeige(w) }, t))]));
  const setze = (w) => { wahl.value = w; for (const b of liste.querySelectorAll('button')) b.setAttribute('aria-current', String(b.dataset.w === w)); }, zeige = (w) => { setze(w); blatt.scrollTop = 0; beiWahl(w); };
  setze(wert); return { wahl, blatt, setze, haus: h('div', { class: 'wb' }, liste, blatt) };
}
/** Kopieren mit Rückmeldung */
export async function kopiere(t) {
  try { await navigator.clipboard.writeText(t); melde('Kopiert.'); return; } catch { /* dann auf die alte Art */ }
  const f = h('textarea', { value: t }); document.body.append(f); f.select(); const ging = document.execCommand('copy'); f.remove();
  melde(ging ? 'Kopiert.' : 'Der Browser erlaubt das Kopieren hier nicht. Markiere den Text und drücke Strg+C.', ging ? '' : 'schlecht');
}
