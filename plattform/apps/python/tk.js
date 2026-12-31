// Fenster, Bausteine und Canvas von tkinter auf der Seite. Python (tk-py.js) schickt Aufträge, hier entstehen Elemente;
// Klicks und Tasten gehen als Liste von Ereignissen zurück.
import { h, dialog, eingabe, menue } from '../../js/kern.js';
import { packen, packWunsch, gitter, gitterWunsch, platzieren } from './tk-layout.js';
import { abstand, farbwort } from './hinweise.js';

const NS = 'http://www.w3.org/2000/svg', GRAU = '#f0f0f0', FEINHEIT = 13;
const BEHAELTER = new Set(['fenster', 'frame', 'labelframe', 'canvas', 'notebook']);
const zahl = (x, sonst = 0) => { const n = parseFloat(x); return Number.isFinite(n) ? n : sonst; };
const TASTE = { ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', Enter: 'Return', ' ': 'space', Escape: 'Escape', Backspace: 'BackSpace', Delete: 'Delete', Tab: 'Tab', Shift: 'Shift_L', Control: 'Control_L', Alt: 'Alt_L', PageUp: 'Prior', PageDown: 'Next', '.': 'period', ',': 'comma', '+': 'plus', '-': 'minus', '*': 'asterisk', '/': 'slash', '#': 'numbersign', 'ä': 'adiaeresis', 'ö': 'odiaeresis', 'ü': 'udiaeresis', 'ß': 'ssharp' };
const ARTEN = (f) => {
  if (!f.startsWith('<')) return 'KeyPress';
  if (f.startsWith('<<')) return '';
  const t = f.slice(1, -1).split('-').filter((x) => !/^(Control|Shift|Alt|Double|Triple|B[123]|Button1|Any|Command|Mod1|Lock)$/.test(x)), n = t[0] ?? 'KeyPress';
  if (/^[123]$/.test(n) || n === 'Button' || n === 'ButtonPress') return 'ButtonPress';
  return ['ButtonRelease', 'Motion', 'Enter', 'Leave', 'FocusIn', 'FocusOut', 'Configure', 'MouseWheel', 'KeyRelease'].includes(n) ? n : 'KeyPress';
};

/** Schriftangabe von Tk → CSS. */
export function schrift(f) {
  if (!f) return `${FEINHEIT}px var(--schrift)`;
  let t = Array.isArray(f) ? f : String(f).match(/^\{([^}]*)\}\s*(.*)$/)?.slice(1).flatMap((x, i) => (i ? x.split(/\s+/) : [x])) ?? String(f).trim().split(/\s+(?=-?\d)|(?<=\d)\s+/);
  const [fam, g = 10, ...stil] = t, st = stil.flat().join(' '), px = zahl(g, 10) < 0 ? -zahl(g) : Math.round(zahl(g, 10) * 4 / 3);
  const familie = /courier|mono|consolas|fixed/i.test(fam) ? 'var(--code)' : /times|georgia|serif$/i.test(fam) && !/sans/i.test(fam) ? 'Georgia, serif' : `"${String(fam).replace(/["\\;]/g, '')}", var(--schrift)`;
  return `${/italic/.test(st) ? 'italic ' : ''}${/bold/.test(st) ? '700 ' : ''}${px}px/1.3 ${familie}`;
}
/** Tk-Farbe → CSS (Tk kennt mehr Namen als der Browser). */
export const farbe = (f, sonst = '') => { if (f === undefined || f === null || f === '') return sonst; const s = String(f).trim().toLowerCase().replace(/grey/g, 'gray'); const m = s.match(/^gray(\d{1,3})$/); if (m) { const v = Math.round(+m[1] * 2.55); return `rgb(${v},${v},${v})`; } if (/^#([0-9a-f]{3}){3,4}$/.test(s)) { const n = (s.length - 1) / 3; return '#' + [0, 1, 2].map((i) => s.slice(1 + i * n, 3 + i * n)).join(''); } const n = s.replace(/\s+/g, ''); if (n === 'systembuttonface') return GRAU; if (n === 'agua') return 'aqua'; if (/^[a-z]+[1-4]$/.test(n) && typeof CSS !== 'undefined' && CSS.supports('color', n.slice(0, -1))) return `color-mix(in srgb, ${n.slice(0, -1)} ${[0, 100, 93, 80, 55][+n.at(-1)]}%, black)`; return n; };
const RAHMEN = { raised: 'outset', sunken: 'inset', ridge: 'ridge', groove: 'groove', solid: 'solid' };

// Namen, die Tk kennt, der Browser aber nicht
const NUR_TK = /^(#|system|(navyblue|lightgoldenrod|lightslateblue|violetred|debianred)[1-4]?$)/;
/** Hinweis zu einer Farbe, die nichts bewirkt, sonst '' */
export function farbHinweis(f) {
  if (f === undefined || f === null || f === '') return '';
  const t = String(f), de = farbwort(t);
  if (de) return `Die Farbe „${t}“ gibt es nicht, Farbnamen sind englisch: "${de}".`;
  if (typeof CSS === 'undefined' || NUR_TK.test(t.toLowerCase().replace(/\s+/g, '')) || CSS.supports('color', farbe(t))) return '';
  return `Die Farbe „${t}“ kennt das Labor nicht. Farbnamen sind englisch ("red", "lightblue"), oder nimm einen Code wie "#ff0000".`;
}
// Namen, die es gibt (Auswahl). Bekannte Namen werden nie beanstandet, vorgeschlagen werden nur die gebräuchlichen:
// Es gibt sehr viele Tastennamen (eacute, oslash …), wer alles Unbekannte oder Ähnliche meldete, träfe richtige.
const EREIGNISSE = 'KeyPress KeyRelease Button ButtonPress ButtonRelease Motion Enter Leave FocusIn FocusOut Configure Destroy MouseWheel Return Escape BackSpace space Delete Insert Home Down Left Right Prior Next Shift_L Shift_R Control_L Control_R'.split(' ');
const BEKANNT = new Set([...EREIGNISSE, ...('Key Map Unmap Expose Visibility Activate Deactivate Property Reparent Gravity Colormap Circulate CirculateRequest MapRequest ResizeRequest Create ConfigureRequest '
  + 'Tab Up End Alt_L Alt_R Meta_L Meta_R Super_L Super_R Win_L Win_R Caps_Lock Num_Lock Scroll_Lock Pause Print Menu Help Break Sys_Req '
  + 'plus minus period comma question exclam quotedbl numbersign dollar percent ampersand apostrophe quoteright quoteleft parenleft parenright asterisk slash colon semicolon less equal greater at bracketleft backslash bracketright asciicircum underscore grave braceleft bar braceright asciitilde section degree mu ssharp adiaeresis odiaeresis udiaeresis Adiaeresis Odiaeresis Udiaeresis EuroSign currency acute').split(' ')]);
const FALSCH = new Map(Object.entries({ return: 'Return', enter: 'Return', esc: 'Escape', escape: 'Escape', up: 'Up', down: 'Down', left: 'Left', right: 'Right', backspace: 'BackSpace', delete: 'Delete', tab: 'Tab', Space: 'space', Backspace: 'BackSpace', Esc: 'Escape', click: 'Button-1', Click: 'Button-1', PageUp: 'Prior', PageDown: 'Next' }));
const VORSATZ = /^(Control|Shift|Alt|Double|Triple|Quadruple|Any|Lock|Meta|M[1-5]?|Mod[1-5]|B[1-5]|Button[1-5]|Command|Option|Extended)$/, VORSATZ_FALSCH = new Map(Object.entries({ control: 'Control', ctrl: 'Control', strg: 'Control', shift: 'Shift', alt: 'Alt', double: 'Double', triple: 'Triple', mouse: 'Button', maus: 'Button' }));
const ARTEN_TIPP = ['Button', 'ButtonPress', 'ButtonRelease', 'KeyPress', 'KeyRelease', 'Key', 'Motion'];
/** Hinweis zu einem bind(), das nie auslöst, sonst '' */
export function folgeHinweis(folge) {
  const m = String(folge).match(/^<([^<>]+)>$/); if (!m) return '';
  const teile = m[1].split('-'), n = teile.at(-1);
  // davor stehen Zusatztasten und die Art des Ereignisses
  for (const [i, t] of teile.slice(0, -1).entries()) {
    if (t.length < 2 || VORSATZ.test(t) || BEKANNT.has(t)) continue;
    const nah = VORSATZ_FALSCH.get(t.toLowerCase()) ?? ARTEN_TIPP.find((x) => x.length > 3 && abstand(t.toLowerCase(), x.toLowerCase()) <= 1);
    if (nah) return `Das Ereignis <${m[1]}> gibt es nicht, deshalb passiert nichts. Meintest du <${teile.with(i, nah).join('-')}>?`;
  }
  if (n.length < 2 || BEKANNT.has(n)) return '';
  const knopf = n.match(/^Button([1-5])$/)?.[1], fern = n.length >= 5 ? 2 : 1;
  const nah = knopf ? `Button-${knopf}` : FALSCH.get(n) ?? EREIGNISSE.find((x) => x.length > 3 && abstand(n.toLowerCase(), x.toLowerCase()) <= fern);
  return nah ? `Das Ereignis <${m[1]}> gibt es nicht, deshalb passiert nichts. Meintest du <${m[1].slice(0, -n.length)}${nah}>?` : '';
}

export function macheTk(buehne, { bilder = {}, hinweis = () => {}, fehler = () => {} } = {}) {
  const alle = new Map(), vars = new Map(), timer = new Map(), global = new Set();
  let schlange = [], wartet = null, runner = null, schmutzig = false, zuletztGemalt = 0, schleife = false, hatteFenster = false, aktiv = false;
  const gesagt = new Set(), sag = (t) => { if (t && !gesagt.has(t)) { gesagt.add(t); hinweis('Hinweis: ' + t); } }; // jeden Hinweis nur einmal

  // ---------------------------------------------------------------- Ereignisse zum Programm
  function melde(e) {
    if (!aktiv) return;
    const l = schlange.at(-1);
    if (e.art === 'Motion' && l?.art === 'Motion' && l.id === e.id) schlange[schlange.length - 1] = e; else schlange.push(e);
    liefere();
  }
  function liefere() { if (!wartet || !schlange.length) return; const c = wartet, q = JSON.stringify(schlange); wartet = null; schlange = []; c.resume(q); }
  const fensterVon = (w) => { while (w && w.art !== 'fenster') w = alle.get(w.eltern); return w; };
  const hoertZu = (w, art) => w.binden.has(art) || global.has(art) || fensterVon(w)?.binden.has(art);
  function ereignis(w, art, e, mehr = {}) {
    if (art !== 'FocusIn' && !hoertZu(w, art)) return false;
    const el = w.inhalt ?? w.el, r = el.getBoundingClientRect(), f = fensterVon(w)?.inhalt.getBoundingClientRect() ?? r, k = fensterVon(w)?.faktor ?? 1; // verkleinerte Fenster: in Fensterpunkte zurückrechnen
    const ev = { a: 'ereignis', id: w.id, art, ...mehr };
    if (e?.clientX !== undefined) Object.assign(ev, { x: Math.round((e.clientX - r.left) / k), y: Math.round((e.clientY - r.top) / k), x_root: Math.round((e.clientX - f.left) / k), y_root: Math.round((e.clientY - f.top) / k) });
    if (e) Object.assign(ev, { strg: e.ctrlKey || e.metaKey, shift: e.shiftKey, alt: e.altKey });
    const d = w.art === 'canvas' && e?.target?.closest?.('[data-nr]'); if (d) ev.ding = +d.dataset.nr;
    melde(ev);
    return true;
  }
  function taste(w, e, art) {
    const keysym = TASTE[e.key] ?? (/^F\d+$/.test(e.key) || e.key.length === 1 ? e.key : e.key), zeichen = e.key.length === 1 ? e.key : e.key === 'Enter' ? '\r' : '';
    const da = ereignis(w, art, e, { keysym, char: zeichen, keycode: e.keyCode });
    if (da && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && /^(Arrow|Page| |Tab|Home|End)/.test(e.key)) e.preventDefault();
  }
  function maus(w) {
    const knopf = (e) => ({ 0: 1, 1: 2, 2: 3 }[e.button] ?? 1);
    let gedrueckt = 0;
    w.el.addEventListener('pointerdown', (e) => { e.stopPropagation(); gedrueckt = knopf(e); if (hoertZu(w, 'Motion') || hoertZu(w, 'ButtonRelease')) { try { if (w.art === 'canvas' || w.art === 'frame' || w.art === 'label') w.el.setPointerCapture(e.pointerId); } catch { /* egal */ } } ereignis(w, 'ButtonPress', e, { num: gedrueckt, mal: e.detail || 1 }); if (!w.fokus) fensterVon(w)?.inhalt.focus({ preventScroll: true }); });
    w.el.addEventListener('dblclick', (e) => { e.stopPropagation(); ereignis(w, 'ButtonPress', e, { num: 1, mal: 2 }); });
    w.el.addEventListener('pointerup', (e) => { e.stopPropagation(); ereignis(w, 'ButtonRelease', e, { num: knopf(e) }); gedrueckt = 0; });
    w.el.addEventListener('pointermove', (e) => { e.stopPropagation(); ereignis(w, 'Motion', e, { num: e.buttons ? gedrueckt : 0 }); });
    w.el.addEventListener('pointerenter', (e) => ereignis(w, 'Enter', e)); w.el.addEventListener('pointerleave', (e) => ereignis(w, 'Leave', e));
    w.el.addEventListener('wheel', (e) => { if (ereignis(w, 'MouseWheel', e, { delta: -Math.sign(e.deltaY) * 120 })) { e.preventDefault(); e.stopPropagation(); } }, { passive: false });
    w.el.addEventListener('contextmenu', (e) => { if (hoertZu(w, 'ButtonPress')) e.preventDefault(); });
  }

  // ---------------------------------------------------------------- Bausteine
  const wertVon = (v) => (v && typeof v === 'object' && 'var' in v ? vars.get(v.var) ?? v.wert : v);
  const textVon = (w) => String(wertVon(w.opt.textvariable) ?? w.opt.text ?? '');
  function neu({ id, art, eltern }) {
    const w = { id, art, eltern, opt: {}, kinder: [], layout: null, binden: new Set(), spalten: {}, zeilen: {} };
    alle.set(id, w);
    alle.get(eltern)?.kinder.push(w);
    const e = (tag, attr) => h(tag, { ...attr, class: 'tk' });
    const eingegeben = (wert, mehr) => { const v = w.opt.textvariable ?? w.opt.variable; if (v?.var) { vars.set(v.var, wert); frische(v.var, w); } melde({ a: 'wert', id, wert, ...mehr }); };
    switch (art) {
      case 'fenster': {
        w.titel = h('span', {}, 'tk'); w.menue = h('div', { class: 'tkmenue', hidden: true }); w.inhalt = h('div', { class: 'tk-flaeche', tabindex: '-1', style: `outline:none;background:${GRAU}` });
        w.el = h('div', { class: 'tkfenster', role: 'group' }, h('div', { class: 'titelzeile' }, w.titel, h('button', { type: 'button', 'aria-label': 'Fenster schließen', onclick: () => melde({ a: 'zu', id }) }, '×')), w.menue, w.inhalt);
        // F5 bis F8 gehen auch an die Seite: Starten und Schritte beim Debuggen
        const weiter = (k) => { if (!/^F[5-8]$/.test(k.key)) k.stopPropagation(); };
        w.el.addEventListener('keydown', (k) => { const z = alle.get(+k.target.closest('[data-tk]')?.dataset.tk) ?? w; taste(z, k, 'KeyPress'); weiter(k); }); w.el.addEventListener('keyup', (k) => { taste(alle.get(+k.target.closest('[data-tk]')?.dataset.tk) ?? w, k, 'KeyRelease'); weiter(k); });
        w.fokus = w.inhalt; buehne.append(w.el); hatteFenster = true; requestAnimationFrame(() => w.inhalt.focus({ preventScroll: true })); break;
      }
      case 'frame': w.el = w.inhalt = e('div'); break;
      case 'labelframe': w.titel = h('span', { style: `position:absolute;left:8px;top:-1px;padding:0 4px;background:${GRAU};line-height:16px;z-index:1` }); w.el = w.inhalt = e('div'); w.el.append(h('i', { style: 'position:absolute;inset:8px 0 0;border:1px solid #bbb;pointer-events:none' }), w.titel); break;
      case 'notebook': w.reiter = h('div', { style: 'position:absolute;inset:0 0 auto;height:28px;display:flex;gap:2px' }); w.el = w.inhalt = e('div'); w.el.append(w.reiter); w.seiten = []; w.offen = 0; break;
      case 'label': w.el = e('div'); break;
      case 'button': w.el = e('button', { type: 'button', onclick: () => melde({ a: 'wert', id }) }); w.fokus = w.el; break;
      case 'check': case 'radio': {
        w.ein = h('input', { type: art === 'check' ? 'checkbox' : 'radio', class: 'tk', style: 'margin:0 5px 0 0;width:15px;height:15px;flex:none' }); w.text = h('span');
        w.ein.addEventListener(art === 'radio' ? 'click' : 'change', () => { if (art === 'radio' && w.opt.variable?.var) { vars.set(w.opt.variable.var, w.opt.value); frische(w.opt.variable.var); } melde({ a: 'wert', id, an: w.ein.checked }); });
        w.el = h('label', { class: 'tk', style: 'display:flex;align-items:center;justify-content:center' }, w.ein, w.text); w.fokus = w.ein; break;
      }
      case 'entry': case 'spin': case 'combo': {
        w.ein = w.el = e('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' });
        if (art === 'combo') { const l = h('select', { class: 'tk', tabindex: '-1', 'aria-label': 'Auswahl', style: 'position:absolute;inset:0 0 0 auto;width:22px;padding:0;opacity:0;cursor:pointer' }); l.addEventListener('change', () => { w.ein.value = l.value; w.eigen = l.value; eingegeben(l.value, { gewaehlt: true }); l.selectedIndex = -1; }); w.liste = l; w.ein = h('input', { type: 'text', class: 'tk', autocomplete: 'off', spellcheck: 'false', style: 'position:absolute;inset:0;width:100%;height:100%;padding-right:22px' }); w.el = h('div', { class: 'tk' }, w.ein, h('i', { style: 'position:absolute;right:7px;top:calc(50% - 5px);width:7px;height:7px;border:solid #444;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);pointer-events:none' }), l); }
        if (art === 'spin') { w.ein = h('input', { type: 'text', class: 'tk', autocomplete: 'off', style: 'position:absolute;inset:0;width:100%;height:100%;padding-right:20px' }); const dreh = (r) => { const o = w.opt; let v; if (o.values?.length) { const i = o.values.map(String).indexOf(w.ein.value); v = String(o.values[Math.max(0, Math.min(o.values.length - 1, i - r))]); } else { const s = zahl(o.increment, 1), st = String(o.increment ?? 1).split('.')[1]?.length ?? 0; v = Math.max(zahl(o.from_), Math.min(zahl(o.to, 100), zahl(w.ein.value) + r * s)).toFixed(st); } w.ein.value = v; w.eigen = v; eingegeben(v, { gewaehlt: true }); }; w.el = h('div', { class: 'tk' }, w.ein, ...[1, -1].map((r) => h('button', { type: 'button', tabindex: '-1', 'aria-label': r > 0 ? 'mehr' : 'weniger', style: `position:absolute;right:1px;width:17px;height:calc(50% - 1px);padding:0;font-size:8px;line-height:1;${r > 0 ? 'top:1px' : 'bottom:1px'}`, onclick: () => dreh(r) }, r > 0 ? '▲' : '▼'))); }
        w.ein.addEventListener('input', () => { w.eigen = w.ein.value; eingegeben(w.ein.value, { cursor: w.ein.selectionStart }); });
        for (const n of ['keyup', 'pointerup']) w.ein.addEventListener(n, () => { if (w.cursor !== w.ein.selectionStart) { w.cursor = w.ein.selectionStart; } });
        w.fokus = w.ein; break;
      }
      case 'text': w.el = w.ein = e('textarea', { spellcheck: 'false', style: 'resize:none' }); w.ein.addEventListener('input', () => { w.eigen = w.ein.value; melde({ a: 'wert', id, wert: w.ein.value, cursor: w.ein.selectionStart }); }); w.fokus = w.ein; break;
      case 'scale': w.kopf = h('span', { style: 'display:block;text-align:left' }); w.zahl = h('output', { style: 'display:block;text-align:center;line-height:16px' }); w.ein = h('input', { type: 'range', class: 'tk', style: 'width:100%;margin:0;flex:1;min-height:0;padding:0' }); w.el = h('div', { class: 'tk', style: 'display:flex;flex-direction:column' }, w.kopf, w.zahl, w.ein); w.ein.addEventListener('input', () => { w.zahl.value = w.ein.value; eingegeben(+w.ein.value); }); w.fokus = w.ein; break;
      case 'listbox': w.el = e('div', { role: 'listbox', tabindex: '0', style: 'overflow:auto;background:#fff;border:1px solid #8b8b8b;cursor:default' }); w.zeilen = []; w.wahl = []; w.fokus = w.el;
        w.el.addEventListener('click', (k) => { const z = k.target.closest('[data-i]'); if (!z) return; waehle(w, +z.dataset.i, k); });
        w.el.addEventListener('keydown', (k) => { const d = { ArrowDown: 1, ArrowUp: -1 }[k.key]; if (!d || !w.zeilen.length) return; k.preventDefault(); waehle(w, Math.max(0, Math.min(w.zeilen.length - 1, (w.wahl[0] ?? -1) + d)), {}); }); break;
      case 'canvas': w.el = e('div', { style: 'overflow:hidden' }); w.svg = document.createElementNS(NS, 'svg'); w.svg.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;user-select:none;-webkit-user-select:none'); w.el.style.touchAction = 'none'; w.el.append(w.svg); w.inhalt = w.el; w.dinge = new Map(); break;
      case 'progress': w.balken = h('i', { style: 'position:absolute;inset:0 auto 0 0;background:#06b025' }); w.el = e('div', { role: 'progressbar', style: 'background:#e6e6e6;border:1px solid #bcbcbc;overflow:hidden' }); w.el.append(w.balken); break;
      case 'separator': w.el = e('div', { style: 'background:#a0a0a0' }); break;
      case 'scrollbar': w.el = e('div', { style: 'background:#e8e8e8', 'aria-hidden': 'true' }); break; // rollen können die Bausteine selbst
      case 'menu': w.el = null; w.eintraege = []; return;
      case 'tree': w.tab = h('table', { style: 'border-collapse:collapse;width:100%;font:inherit' }); w.el = e('div', { style: 'overflow:auto;background:#fff;border:1px solid #8b8b8b' }); w.el.append(w.tab); w.daten = { zeilen: [], koepfe: {}, breiten: {}, wahl: [] };
        w.tab.addEventListener('click', (k) => { const kopf = k.target.closest('th')?.dataset.k; if (kopf) { melde({ a: 'wert', id, kopf }); return; } if (k.target.closest('b')) { melde({ a: 'wert', id, auf: k.target.closest('tr').dataset.i }); return; } const z = k.target.closest('tr')?.dataset.i; if (z) { w.daten.wahl = k.ctrlKey || k.metaKey ? [...w.daten.wahl, z] : [z]; baum(w); melde({ a: 'wert', id, wahl: w.daten.wahl }); } }); break;
      default: w.el = e('div');
    }
    if (art !== 'fenster') { w.el.style.position = 'absolute'; w.el.style.display ||= ''; w.el.hidden = true; if (BEHAELTER.has(art) && art !== 'canvas') w.el.style.background = GRAU; (alle.get(eltern)?.inhalt ?? buehne).append(w.el); }
    w.el.dataset.tk = id; maus(w);
    (w.fokus ?? w.el).addEventListener('focus', (x) => ereignis(w, 'FocusIn', x)); (w.fokus ?? w.el).addEventListener('blur', (x) => ereignis(w, 'FocusOut', x));
    unruhe();
  }
  function waehle(w, i, k) {
    const m = w.opt.selectmode ?? 'browse';
    if (m === 'multiple' || m === 'extended' && (k.ctrlKey || k.metaKey)) w.wahl = w.wahl.includes(i) ? w.wahl.filter((x) => x !== i) : [...w.wahl, i].sort((a, b) => a - b); else if (m === 'extended' && k.shiftKey && w.wahl.length) { const [a, b] = [w.wahl[0], i].sort((p, q) => p - q); w.wahl = Array.from({ length: b - a + 1 }, (_, j) => a + j); } else w.wahl = [i];
    liste(w); w.el.children[i]?.scrollIntoView({ block: 'nearest' }); melde({ a: 'wert', id: w.id, wahl: w.wahl });
  }
  function liste(w) { w.el.replaceChildren(...w.zeilen.map((t, i) => h('div', { role: 'option', 'aria-selected': String(w.wahl.includes(i)), 'data-i': i, style: 'padding:0 5px;white-space:pre;line-height:1.35;min-height:1.35em' + (w.wahl.includes(i) ? `;background:${farbe(w.opt.selectbackground, '#0a64c8')};color:${farbe(w.opt.selectforeground, '#fff')}` : '') }, t))); }
  function baum(w) {
    const d = w.daten, s = w.opt.columns ?? [], sp = typeof s === 'string' ? s.split(/\s+/).filter(Boolean) : s, show = [w.opt.show ?? 'tree headings'].flat().join(' '), mitBaum = show.includes('tree'), alleSp = [...(mitBaum ? ['#0'] : []), ...sp];
    w.tab.replaceChildren(...(show.includes('headings') ? [h('tr', {}, alleSp.map((c) => h('th', { 'data-k': c, style: `position:sticky;top:0;background:#eee;border:1px solid #ccc;font-weight:400;padding:2px 6px;min-width:${d.breiten[c] ?? 60}px` }, d.koepfe[c] ?? (c === '#0' ? '' : c))))] : []),
      ...d.zeilen.map(([i, tiefe, text, werte, auf, kinder]) => h('tr', { 'data-i': i, style: d.wahl.includes(i) ? 'background:#0a64c8;color:#fff' : '' }, mitBaum && h('td', { style: `padding:1px 6px 1px ${6 + tiefe * 18}px;white-space:pre` }, h(kinder ? 'b' : 'span', { style: 'display:inline-block;width:14px;cursor:pointer' }, kinder ? (auf ? '▾' : '▸') : ''), text), sp.map((_, j) => h('td', { style: 'padding:1px 6px;white-space:pre' }, werte[j] ?? '')))));
  }
  /** Bild laut Name: „datei.png“ oder „datei.png|breite“. */
  const bildVon = (n) => { const [name, b] = String(n ?? '').split('|'), q = bilder[name.replace(/^\.\//, '')] ?? (name.startsWith('data:') ? { url: name, width: 100, height: 100 } : null); if (!q) return null; const w = b ? +b : q.width; return { url: q.url, width: w, height: Math.round(q.height * w / q.width) }; };

  function setze({ id, opt }) {
    const w = alle.get(id); if (!w) return;
    Object.assign(w.opt, opt);
    for (const v of [opt.textvariable, opt.variable]) if (v?.var && !vars.has(v.var)) vars.set(v.var, v.wert);
    male(w, opt); unruhe();
  }
  function male(w, o) {
    w.wunsch = null;
    const p = w.opt, s = (w.art === 'fenster' ? w.inhalt : w.el)?.style;
    if (w.art === 'menu') return;
    if (w.art === 'fenster') {
      if ('titel' in o) { w.titel.textContent = o.titel; w.el.setAttribute('aria-label', o.titel); }
      if ('versteckt' in o) w.el.hidden = !!o.versteckt;
      if ('menu' in o) menueleiste(w);
    }
    const ziel = ['entry', 'spin', 'combo', 'text'].includes(w.art) ? w.ein.style : s;
    for (const k of ['background', 'foreground', 'activebackground', 'activeforeground', 'highlightbackground', 'selectcolor', 'selectbackground', 'selectforeground', 'insertbackground']) if (k in o) sag(farbHinweis(p[k]));
    if ('background' in o) { ziel.background = farbe(p.background, GRAU); if (w.art === 'labelframe') w.titel.style.background = farbe(p.background, GRAU); }
    if ('foreground' in o) ziel.color = farbe(p.foreground);
    if ('font' in o) { ziel.font = schrift(p.font); if (w.art === 'text' || w.art === 'listbox') s.font = schrift(p.font); }
    if ('cursor' in o) s.cursor = { hand2: 'pointer', hand1: 'pointer', cross: 'crosshair', crosshair: 'crosshair', watch: 'wait', xterm: 'text', arrow: 'default', fleur: 'move' }[p.cursor] ?? '';
    if ('relief' in o || 'borderwidth' in o) { const bw = zahl(p.borderwidth, p.relief ? 2 : 0), r = RAHMEN[p.relief]; if (p.relief === 'flat' || 'borderwidth' in p && !bw) ziel.border = '0'; else if (r) ziel.border = `${Math.max(1, bw)}px ${r} ${r === 'solid' ? '#000' : '#ccc'}`; }
    if ('anchor' in o || 'justify' in o || 'compound' in o || 'wraplength' in o) ausrichten(w);
    if ('state' in o) for (const e of [w.ein, w.liste, w.art === 'button' ? w.el : null]) if (e) { if (p.state === 'readonly') { e.readOnly = true; e.disabled = false; } else { e.disabled = p.state === 'disabled'; e.readOnly = false; } }
    switch (w.art) {
      case 'label': case 'button': {
        const b = p.image?.bild && bildVon(p.image.bild), t = textVon(w); w.el.replaceChildren();
        if (b) w.el.append(h('img', { src: b.url, alt: t, width: b.width, height: b.height, style: 'display:block', draggable: 'false' }));
        if (!b || p.compound && p.compound !== 'none') w.el.append(t);
        ausrichten(w); break;
      }
      case 'labelframe': w.titel.textContent = p.text ?? ''; break;
      case 'check': w.text.textContent = textVon(w); w.ein.checked = String(wertVon(p.variable)) === String(p.onvalue); break;
      case 'radio': w.text.textContent = textVon(w); w.ein.checked = String(wertVon(p.variable)) === String(p.value); break;
      case 'entry': case 'spin': case 'combo': if (p.textvariable) { const t = String(wertVon(p.textvariable) ?? ''); if (w.ein.value !== t) w.ein.value = t; } if ('show' in o) w.ein.type = p.show ? 'password' : 'text'; if (w.liste && 'values' in o) { w.liste.replaceChildren(...(p.values ?? []).map((v) => h('option', {}, String(v)))); w.liste.selectedIndex = -1; } break;
      case 'text': w.el.style.whiteSpace = p.wrap === 'none' ? 'pre' : 'pre-wrap'; break;
      case 'scale': { const a = zahl(p.from_), b = zahl(p.to, 100), quer = p.orient !== 'vertical'; w.ein.min = Math.min(a, b); w.ein.max = Math.max(a, b); w.ein.step = zahl(p.resolution) || 'any'; w.ein.style.direction = a > b === quer ? 'rtl' : 'ltr'; w.ein.style.writingMode = quer ? '' : 'vertical-lr'; w.el.style.flexDirection = quer ? 'column' : 'row'; w.kopf.textContent = p.label ?? ''; w.kopf.hidden = !p.label; w.zahl.hidden = !zahl(p.showvalue); if (p.variable) w.ein.value = wertVon(p.variable) || 0; w.zahl.value = w.ein.value; break; }
      case 'progress': { const a = 100 * zahl(p.variable ? wertVon(p.variable) : p.value) / zahl(p.maximum, 100); if (p.orient === 'vertical') w.balken.style.inset = `${100 - a}% 0 0 0`; else w.balken.style.width = a + '%'; break; }
      case 'tree': baum(w); break;
    }
  }
  function ausrichten(w) {
    if (!['label', 'button', 'check', 'radio'].includes(w.art)) return;
    const p = w.opt, a = String(p.anchor ?? 'center'), s = w.el.style, l = a === 'center' ? '' : a;
    s.display = w.el.hidden ? '' : 'flex'; s.alignItems = l.includes('n') ? 'flex-start' : l.includes('s') ? 'flex-end' : 'center'; s.justifyContent = l.includes('w') ? 'flex-start' : l.includes('e') ? 'flex-end' : 'center';
    s.textAlign = p.justify ?? 'center'; s.whiteSpace = zahl(p.wraplength) ? 'pre-wrap' : 'pre'; s.flexDirection = { top: 'column', bottom: 'column-reverse', right: 'row-reverse' }[p.compound] ?? 'row'; s.gap = p.compound ? '4px' : '';
  }
  function frische(id, ausser) { for (const w of alle.values()) if (w !== ausser && (w.opt.textvariable?.var === id || w.opt.variable?.var === id)) male(w, {}); unruhe(); }

  // ---------------------------------------------------------------- Größen und Anordnung
  function unruhe() { if (schmutzig) return; schmutzig = true; requestAnimationFrame(() => { if (schmutzig) ordne(); }); }
  const kinderMit = (w, art) => w.kinder.filter((k) => k.layout?.art === art && k.el);
  const innen = (w) => { const p = w.opt, d = [p.padding ?? 0].flat().map((x) => zahl(x)), px = zahl(p.padx) + (d[0] ?? 0), py = zahl(p.pady) + (d[1] ?? d[0] ?? 0), r = w.art === 'fenster' ? 0 : zahl(p.borderwidth); return w.art === 'labelframe' ? [px + 3, py + 18, px + 3, py + 4] : w.art === 'notebook' ? [2, 30, 2, 2] : [px + r, py + r, px + r, py + r]; };
  function wunsch(w) {
    if (BEHAELTER.has(w.art)) {
      for (const k of w.kinder) if (k.el && k.art !== 'fenster') [k.b, k.h] = wunsch(k);
      if (w.art === 'canvas') return [zahl(w.opt.width, 378), zahl(w.opt.height, 265)];
      const i = innen(w), pk = kinderMit(w, 'pack'), gk = kinderMit(w, 'grid'); let g = [0, 0];
      if (w.art === 'notebook') { const l = w.seiten.map((s) => alle.get(s[0])).filter(Boolean); g = [Math.max(100, ...l.map((k) => k.b)), Math.max(40, ...l.map((k) => k.h))]; } else if (pk.length) g = packWunsch(pk); else if (gk.length) g = gitterWunsch(gk, w.spalten, w.zeilen);
      const fest = w.fest || !pk.length && !gk.length && w.art !== 'notebook', B = zahl(w.opt.width), H = zahl(w.opt.height);
      return [fest ? B || (w.art === 'fenster' ? 200 : i[0] + i[2]) : g[0] + i[0] + i[2], fest ? H || (w.art === 'fenster' ? 200 : i[1] + i[3]) : g[1] + i[1] + i[3]];
    }
    if (w.wunsch) return w.wunsch;
    const p = w.opt, s = w.el.style, ein = (w.ein ?? w.el), ze = parseFloat(getComputedStyle(ein).fontSize) || FEINHEIT, ch = ze * 0.58, zh = ze * 1.35; let g;
    switch (w.art) {
      case 'entry': case 'spin': case 'combo': g = [zahl(p.width, 20) * ch + 10 + (w.art === 'entry' ? 0 : 20), zh + 7]; break;
      case 'text': g = [zahl(p.width, 80) * ch + 12, zahl(p.height, 24) * zh + 8]; break;
      case 'listbox': g = [(zahl(p.width, 20) || 20) * ch + 12, zahl(p.height, 10) * zh + 4]; break;
      case 'scale': { const l = zahl(p.length, 100), q = 20 + (zahl(p.showvalue) ? 17 : 0) + (p.label ? 17 : 0); g = p.orient === 'vertical' ? [zahl(p.showvalue) ? 52 : 22, l] : [l, q]; break; }
      case 'progress': { const l = zahl(p.length, 100); g = p.orient === 'vertical' ? [20, l] : [l, 20]; break; }
      case 'separator': g = [2, 2]; break;
      case 'scrollbar': g = p.orient === 'horizontal' ? [30, 14] : [14, 30]; break;
      case 'tree': { const b = w.daten.breiten, c = [p.columns ?? []].flat(); g = [c.reduce((a, x) => a + (b[x] ?? 100), 0) + (String([p.show].flat().join(' ')).includes('tree') ? b['#0'] ?? 120 : 0) + 4, (zahl(p.height, 10) + 1) * 22]; break; }
      default: {
        const alt = [s.width, s.height, w.el.hidden]; w.el.hidden = false; ausrichten(w); s.padding = w.art === 'button' ? `${zahl(p.pady, 3)}px ${zahl(p.padx, 8)}px` : `${zahl(p.pady, 2)}px ${zahl(p.padx, 3)}px`;
        s.width = zahl(p.wraplength) ? `min(max-content, ${zahl(p.wraplength)}px)` : 'max-content'; s.height = 'auto';
        g = [Math.ceil(w.el.offsetWidth) + 1, w.el.offsetHeight];
        const bild = !!p.image?.bild, r = w.el.offsetWidth - w.el.clientWidth;
        if (zahl(p.width) > 0) g[0] = bild ? zahl(p.width) + r : zahl(p.width) * ch + 2 * zahl(p.padx, w.art === 'button' ? 8 : 3) + r; if (zahl(p.height) > 0) g[1] = bild ? zahl(p.height) + r : zahl(p.height) * zh + 2 * zahl(p.pady, 3) + r;
        [s.width, s.height, w.el.hidden] = alt;
      }
    }
    return (w.wunsch = g.map(Math.ceil));
  }
  function verteile(w, b, hh) {
    const i = innen(w), B = b - i[0] - i[2], H = hh - i[1] - i[3], pk = kinderMit(w, 'pack'), gk = kinderMit(w, 'grid');
    if (pk.length) packen(pk, B, H);
    if (gk.length) gitter(gk, B, H, w.spalten, w.zeilen);
    for (const k of kinderMit(w, 'place')) platzieren(k, b - (w.art === 'canvas' ? 0 : 0), hh);
    if (w.art === 'notebook') w.seiten.forEach(([id], j) => { const k = alle.get(id); if (k) Object.assign(k, { x: 0, y: 0, w: B, hh: H, sichtbar: j === w.offen, layout: { art: 'notebook' } }); });
    for (const k of w.kinder) {
      if (!k.el || k.art === 'fenster') continue;
      const da = !!k.layout && k.sichtbar !== false; k.el.hidden = !da; if (!da) { if (k.el.style.display === 'flex' && k.art !== 'scale') k.el.style.display = 'none'; continue; }
      const ab = k.layout.art === 'place' ? [0, 0] : i, s = k.el.style; if (s.display === 'none') s.display = ''; if (['label', 'button', 'check', 'radio'].includes(k.art)) s.display = 'flex';
      const n = [Math.round(k.w), Math.round(k.hh)], neu = k.gross?.[0] !== n[0] || k.gross?.[1] !== n[1];
      s.left = Math.round(k.x + ab[0]) + 'px'; s.top = Math.round(k.y + ab[1]) + 'px'; s.width = n[0] + 'px'; s.height = n[1] + 'px'; k.gross = n;
      if (BEHAELTER.has(k.art)) verteile(k, ...n);
      if (neu) ereignis(k, 'Configure', null, { width: n[0], height: n[1] });
    }
  }
  function ordne() {
    schmutzig = false; zuletztGemalt = performance.now();
    for (const w of alle.values()) if (w.art === 'fenster') {
      const g = wunsch(w), b = Math.max(zahl(w.opt.breite) || g[0], zahl(w.opt.minbreite)), hh = Math.max(zahl(w.opt.hoehe) || g[1], zahl(w.opt.minhoehe));
      w.inhalt.style.width = b + 'px'; w.inhalt.style.height = hh + 'px'; w.el.style.maxWidth = 'none'; const neu = w.gross?.[0] !== b || w.gross?.[1] !== hh; w.gross = [b, hh]; verteile(w, b, hh); passeEin(w); if (neu) ereignis(w, 'Configure', null, { width: b, height: hh });
    }
  }
  /** Ein Fenster, das breiter als die Bühne ist, wird verkleinert gezeigt, statt abgeschnitten zu werden. */
  function passeEin(w) {
    const platz = buehne.clientWidth - 20, breit = w.el.offsetWidth, k = platz > 100 && breit > platz ? platz / breit : 1;
    w.faktor = k;
    Object.assign(w.el.style, k < 1 ? { transform: `scale(${k})`, transformOrigin: '0 0', justifySelf: 'start', marginRight: `${(k - 1) * breit}px`, marginBottom: `${(k - 1) * w.el.offsetHeight + 12}px` } : { transform: '', justifySelf: '', marginRight: '', marginBottom: '' });
  }
  const breiteWacht = typeof ResizeObserver === 'function' ? new ResizeObserver(() => unruhe()) : null;

  // ---------------------------------------------------------------- Menüs
  function punkte(m) { return m.eintraege.map((e, nr) => { if (e.typ === 'separator') return '-'; const u = e.menu?.widget && alle.get(e.menu.widget), an = e.variable && String(wertVon(e.variable)) === String(e.typ === 'radiobutton' ? e.value ?? e.label : e.onvalue ?? 1); return [an ? 'haken' : null, String(e.label ?? '') + (e.accelerator ? `   ${e.accelerator}` : '') + (u ? ' …' : ''), () => { if (u) menue(m.anker, punkte(Object.assign(u, { anker: m.anker }))); else melde({ a: 'wert', id: m.id, nr }); }, { disabled: e.state === 'disabled' }]; }); }
  function menueleiste(w) {
    const m = alle.get(w.opt.menu?.widget); w.menue.hidden = !m; if (!m) return; m.fenster = w;
    w.menue.replaceChildren(...m.eintraege.map((e, nr) => { const b = h('button', { type: 'button', onclick: () => { const u = e.menu?.widget && alle.get(e.menu.widget); if (u) { u.anker = b; menue(b, punkte(u)); } else melde({ a: 'wert', id: m.id, nr }); } }, String(e.label ?? '')); return b; }));
  }

  // ---------------------------------------------------------------- Canvas
  function ding(w, d) {
    sag(farbHinweis(d.opt.fill)); sag(farbHinweis(d.opt.outline));
    const o = d.opt, p = d.p, s = (t, a) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) if (v !== undefined && v !== null) e.setAttribute(k, v); return e; };
    const strich = (f, sonst) => { const c = farbe(f, sonst); return { stroke: c || 'none', 'stroke-width': c ? zahl(o.width, 1) : 0, 'stroke-dasharray': o.dash ? [o.dash].flat().join(' ') : null }; }, fuell = farbe(o.fill) || 'none';
    const [x1, y1, x2, y2] = [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])];
    const weich = (zu) => { const q = []; for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1]]); if (!o.smooth || q.length < 3) return 'M' + q.map((a) => a.join(' ')).join('L') + (zu ? 'Z' : ''); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (zu) { const l = q.length; let t = 'M' + m(q[l - 1], q[0]).join(' '); for (let i = 0; i < l; i++) t += `Q${q[i].join(' ')} ${m(q[i], q[(i + 1) % l]).join(' ')}`; return t; } let t = 'M' + q[0].join(' '); for (let i = 1; i < q.length - 1; i++) t += `Q${q[i].join(' ')} ${(i === q.length - 2 ? q[i + 1] : m(q[i], q[i + 1])).join(' ')}`; return t; };
    let e;
    switch (d.art) {
      case 'rectangle': e = s('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, fill: fuell, ...strich(o.outline, 'outline' in o ? '' : '#000') }); break;
      case 'oval': e = s('ellipse', { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, rx: (x2 - x1) / 2, ry: (y2 - y1) / 2, fill: fuell, ...strich(o.outline, 'outline' in o ? '' : '#000') }); break;
      case 'polygon': e = s('path', { d: weich(true), fill: 'fill' in o ? fuell : '#000', ...strich(o.outline, '') }); break;
      case 'line': {
        const st = strich(o.fill, '#000'); e = s('g', {}); e.append(s('path', { d: weich(false), fill: 'none', ...st, 'stroke-linecap': { round: 'round', projecting: 'square' }[o.capstyle] ?? 'butt', 'stroke-linejoin': o.joinstyle ?? 'round' }), s('path', { d: weich(false), fill: 'none', stroke: 'transparent', 'stroke-width': 8 }));
        const spitze = (x, y, vx, vy) => { const l = Math.hypot(x - vx, y - vy) || 1, a = (x - vx) / l, b = (y - vy) / l, g = 9 + zahl(o.width, 1) * 1.5, k = g * 0.42; e.append(s('path', { d: `M${x} ${y}L${x - g * a - k * b} ${y - g * b + k * a}L${x - g * a + k * b} ${y - g * b - k * a}Z`, fill: st.stroke })); }, n = p.length;
        if (o.arrow === 'last' || o.arrow === 'both') spitze(p[n - 2], p[n - 1], p[n - 4], p[n - 3]); if (o.arrow === 'first' || o.arrow === 'both') spitze(p[0], p[1], p[2], p[3]); break;
      }
      case 'arc': { const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, rx = (x2 - x1) / 2, ry = (y2 - y1) / 2, a = zahl(o.start) * Math.PI / 180, w2 = Math.max(-359.99, Math.min(359.99, zahl(o.extent, 90))), b = a + w2 * Math.PI / 180, q = (t) => `${cx + rx * Math.cos(t)} ${cy - ry * Math.sin(t)}`, bogen = `${q(a)}A${rx} ${ry} 0 ${Math.abs(w2) > 180 ? 1 : 0} ${w2 > 0 ? 0 : 1} ${q(b)}`; e = s('path', { d: o.style === 'arc' ? 'M' + bogen : o.style === 'chord' ? `M${bogen}Z` : `M${cx} ${cy}L${bogen}Z`, fill: o.style === 'arc' ? 'none' : fuell, ...strich(o.outline, 'outline' in o ? '' : '#000') }); break; }
      case 'text': { const an = o.anchor ?? 'center', l = an === 'center' ? '' : String(an), z = String(o.text ?? '').split('\n'); e = s('text', { x: p[0], y: p[1], fill: farbe(o.fill, '#000'), 'text-anchor': l.includes('w') ? 'start' : l.includes('e') ? 'end' : 'middle', style: `font:${schrift(o.font)};white-space:pre;cursor:default` }); const start = l.includes('n') ? 1 : l.includes('s') ? -(z.length - 1) * 1.3 - 0.25 : 0.35 - (z.length - 1) * 0.65; z.forEach((t, i) => { const ts = s('tspan', { x: p[0], dy: i ? '1.3em' : start + 'em' }); ts.textContent = t; e.append(ts); }); break; }
      case 'image': { const b = bildVon(o.image?.bild); if (!b) { e = s('g', {}); break; } const l = o.anchor && o.anchor !== 'center' ? String(o.anchor) : ''; e = s('image', { href: b.url, width: b.width, height: b.height, x: p[0] - (l.includes('w') ? 0 : l.includes('e') ? b.width : b.width / 2), y: p[1] - (l.includes('n') ? 0 : l.includes('s') ? b.height : b.height / 2) }); break; }
      default: e = s('g', {});
    }
    e.dataset.nr = d.nr; if (o.state === 'hidden') e.style.display = 'none'; if (o.angle) e.setAttribute('transform', `rotate(${-o.angle} ${p[0]} ${p[1]})`);
    const alt = w.dinge.get(d.nr); if (alt) alt.replaceWith(e); else w.svg.append(e); w.dinge.set(d.nr, e);
  }

  // ---------------------------------------------------------------- Aufträge
  const auftrag = {
    neu, setze,
    ordne({ id, art, opt }) { const w = alle.get(id); if (!w) return; const e = alle.get(w.eltern); w.layout = art ? { art, opt } : null; if (e) { e.kinder = e.kinder.filter((k) => k !== w); const vor = opt.before?.widget ?? opt.after?.widget, i = vor ? e.kinder.findIndex((k) => k.id === vor) : -1; if (i >= 0) e.kinder.splice(i + (opt.after ? 1 : 0), 0, w); else e.kinder.push(w); } unruhe(); },
    weg({ id }) { const w = alle.get(id); if (!w) return; const e = alle.get(w.eltern); if (e) e.kinder = e.kinder.filter((k) => k !== w); w.el?.remove(); alle.delete(id); unruhe(); },
    bind({ id, folge }) { sag(folgeHinweis(folge)); const a = ARTEN(String(folge)); if (a) (id ? alle.get(id)?.binden : global)?.add(a); },
    var({ id, wert }) { vars.set(id, wert); frische(id); },
    wert({ id, wert }) { const w = alle.get(id); if (!w?.ein) return; w.ein.value = wert; if (w.zahl) w.zahl.value = w.ein.value; if (w.art === 'text') w.ein.scrollTop = w.ein.scrollHeight; },
    markiere({ id }) { alle.get(id)?.ein?.select?.(); }, zeige({ id }) { const e = alle.get(id)?.ein; if (e) e.scrollTop = e.scrollHeight; },
    fokus({ id }) { const w = alle.get(id); if (w) requestAnimationFrame(() => requestAnimationFrame(() => (w.fokus ?? w.el).focus({ preventScroll: true }))); },
    vorn({ id }) { const w = alle.get(id); if (!w) return; if (w.art === 'fenster') buehne.append(w.el); else w.el.parentNode.append(w.el); }, hinten({ id }) { const w = alle.get(id); w?.el.parentNode.prepend(w.el); },
    nach({ id, ms }) { timer.set(id, setTimeout(() => { timer.delete(id); melde({ a: 'timer', id }); }, ms)); },
    liste({ id, zeilen, wahl }) { const w = alle.get(id); if (w) { w.zeilen = zeilen; w.wahl = wahl; liste(w); } },
    menue({ id, eintraege }) { const m = alle.get(id); if (!m) return; m.eintraege = eintraege; for (const e of eintraege) if (e.variable?.var && !vars.has(e.variable.var)) vars.set(e.variable.var, e.variable.wert); if (m.fenster) menueleiste(m.fenster); },
    popup({ id, x, y }) { const m = alle.get(id), w = fensterVon(m), f = w?.inhalt.getBoundingClientRect(); if (m && f) { m.anker = { x: f.left + x * (w.faktor ?? 1), y: f.top + y * (w.faktor ?? 1) }; menue(m.anker, punkte(m)); } },
    spur({ id, art, nr, opt }) { const w = alle.get(id); if (!w) return; if (art === 'fest') w.fest = opt.an; else w[art][nr] = { ...w[art][nr], ...opt }; unruhe(); },
    seiten({ id, seiten }) { const w = alle.get(id); w.seiten = seiten; this.seite({ id, nr: w.offen, still: true }); },
    seite({ id, nr, still }) { const w = alle.get(id); w.offen = nr; w.reiter.replaceChildren(...w.seiten.map(([, t], i) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === nr), style: `border:1px solid #bbb;border-bottom:0;border-radius:3px 3px 0 0;padding:3px 10px;background:${i === nr ? '#fff' : '#ddd'}`, onclick: () => this.seite({ id, nr: i }) }, t))); if (!still) melde({ a: 'wert', id, nr }); unruhe(); },
    baum({ id, ...d }) { const w = alle.get(id); w.daten = d; w.wunsch = null; baum(w); unruhe(); },
    ding(d) { const w = alle.get(d.id); if (w) ding(w, d); }, dingweg({ id, nr }) { const w = alle.get(id); w?.dinge.get(nr)?.remove(); w?.dinge.delete(nr); },
    dingvorn({ id, nr, vorn }) { const w = alle.get(id), e = w?.dinge.get(nr); if (e) { if (vorn) w.svg.append(e); else w.svg.prepend(e); } },
    schleife() { schleife = true; },
    fehler(d) { fehler(d.fehler); },
  };
  function frageSeite(d) {
    if (d.bild !== undefined) return bildVon(d.bild);
    if (schmutzig) ordne();
    if (d.ding !== undefined) { const b = alle.get(d.groesse)?.dinge.get(d.ding)?.getBBox?.(); return b ? { width: b.width, height: b.height } : null; }
    const w = alle.get(d.groesse ?? d.lage); if (!w) return { width: 1, height: 1 };
    return d.lage !== undefined ? { width: Math.round(w.x ?? 0), height: Math.round(w.y ?? 0) } : { width: w.gross?.[0] ?? 1, height: w.gross?.[1] ?? 1 };
  }
  // Tasten auch dann annehmen, wenn gerade nichts den Fokus hat
  const freieTaste = (art) => (e) => { if (!aktiv || document.activeElement !== document.body) return; const f = [...alle.values()].filter((w) => w.art === 'fenster').at(-1); if (f) taste(f, e, art); };
  const ab = freieTaste('KeyPress'), auf = freieTaste('KeyRelease');

  return {
    name: 'tkinter',
    host: { forms(op, d) { if (op === 'image') return frageSeite(d); if (op.startsWith('tk-')) auftrag[op.slice(3)]?.(d); return null; } },
    waits: {
      'forms-event'(wait, ctx) {
        if (wait.poll) { const los = () => { const q = JSON.stringify(schlange); schlange = []; ctx.resume(q); }; if (performance.now() - zuletztGemalt < 14) los(); else { let t = 0; const einmal = () => { if (t === null) return; clearTimeout(t); t = null; zuletztGemalt = performance.now(); los(); }; t = setTimeout(einmal, 60); requestAnimationFrame(() => setTimeout(einmal)); ctx.onCancel(() => { clearTimeout(t); t = null; }); } return; }
        wait.running = true; wartet = ctx; ctx.onCancel(() => { if (wartet === ctx) wartet = null; }); liefere();
      },
      'forms-dialog'(wait, ctx) {
        const art = wait.dialog.replace('tk-', ''), K = { janein: [['nein', 'Nein'], ['ja', 'Ja']], okabbruch: [['nein', 'Abbrechen'], ['ja', 'OK']], nochmal: [['nein', 'Abbrechen'], ['ja', 'Wiederholen']], janeinabbruch: [['', 'Abbrechen'], ['nein', 'Nein'], ['ja', 'Ja']] };
        let weg = false; const v = art === 'text' ? eingabe(wait.title || ' ', wait.text, String(wait.initial ?? '')) : dialog(wait.title || ' ', h('p', { style: 'white-space:pre-wrap' }, wait.text), K[art] ?? [['ok', 'OK']]);
        const d = [...document.querySelectorAll('dialog')].at(-1); ctx.onCancel(() => { weg = true; d?.close(); }); v.then((e) => { if (!weg) ctx.resume(e ?? null); });
      },
    },
    start(c) { runner = c.runner; aktiv = true; document.addEventListener('keydown', ab); document.addEventListener('keyup', auf); breiteWacht?.observe(buehne); },
    end(s) {
      aktiv = false; breiteWacht?.disconnect(); wartet = null; schlange = []; for (const t of timer.values()) clearTimeout(t); timer.clear(); document.removeEventListener('keydown', ab); document.removeEventListener('keyup', auf);
      if (s === 'done' && hatteFenster && !schleife) hinweis('Das Fenster ist sofort wieder zu, weil am Ende mainloop() fehlt.');
      for (const w of alle.values()) if (w.art === 'fenster') w.el.remove(); alle.clear(); void runner;
    },
  };
}
