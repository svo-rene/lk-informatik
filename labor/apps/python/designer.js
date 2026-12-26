// GUI-Designer: Bausteine auf ein Fenster ziehen, Eigenschaften einstellen, daraus wird tkinter-Quelltext.
import { h, knopf, melde, klemme, ziehbar } from '../../js/kern.js';

const TEILE = {
  Label: ['Beschriftung', 100, 30, { text: 'Text' }], Button: ['Knopf', 110, 34, { text: 'Knopf', methode: true }], Entry: ['Eingabefeld', 150, 28, {}], Text: ['Textfeld', 200, 90, {}],
  Checkbutton: ['Kontrollkästchen', 150, 28, { text: 'Auswahl', variable: 'BooleanVar' }], Radiobutton: ['Optionsfeld', 130, 28, { text: 'Option', gruppe: 'wahl', wert: 'A' }],
  Listbox: ['Liste', 140, 100, { werte: 'Eins\nZwei\nDrei' }], Combobox: ['Auswahlfeld', 140, 28, { werte: 'Eins\nZwei\nDrei', ttk: true }], Spinbox: ['Zahlenfeld', 80, 28, { von: 0, bis: 10 }],
  Scale: ['Schieberegler', 180, 44, { von: 0, bis: 100 }], Canvas: ['Zeichenfläche', 200, 140, { bg: '#ffffff' }], Progressbar: ['Fortschritt', 160, 22, { bis: 100, ttk: true }],
};
export const neuesGui = () => ({ klasse: 'Fenster', titel: 'Mein Fenster', b: 360, h: 260, bg: '#f0f0f0', datei: null, teile: [] });
const A = '        # GUI-Designer: Anfang (dieser Teil wird überschrieben)', E = '        # GUI-Designer: Ende';
const q = (s) => JSON.stringify(String(s)).replace(/\\u007f/g, '');
const ident = (s) => /^[A-Za-zÄÖÜäöüß_][\wÄÖÜäöüß]*$/.test(s);
export const methodeVon = (t) => (TEILE[t.art][3].methode || t.methode ? t.methode || `${t.name}_klick` : '');

export function bauplan(g) {
  const z = [A, `        self.title(${q(g.titel)})`, `        self.geometry("${g.b}x${g.h}")`]; if (g.bg !== '#f0f0f0') z.push(`        self.configure(bg=${q(g.bg)})`);
  for (const gr of new Set(g.teile.filter((t) => t.art === 'Radiobutton').map((t) => t.gruppe))) z.push(`        self.${gr} = tk.StringVar(value=${q(g.teile.find((t) => t.gruppe === gr).wert)})`);
  for (const t of g.teile) {
    const d = TEILE[t.art], o = [];
    if (d[3].text !== undefined) o.push(`text=${q(t.text)}`);
    if (t.art === 'Checkbutton') { z.push(`        self.${t.name}_an = tk.BooleanVar()`); o.push(`variable=self.${t.name}_an`); }
    if (t.art === 'Radiobutton') o.push(`variable=self.${t.gruppe}`, `value=${q(t.wert)}`);
    if (t.art === 'Combobox') o.push(`values=[${String(t.werte ?? '').split('\n').filter(Boolean).map(q).join(', ')}]`);
    if (t.art === 'Spinbox' || t.art === 'Scale') o.push(`from_=${+t.von || 0}`, `to=${+t.bis || 0}`); if (t.art === 'Scale') o.push('orient="horizontal"'); if (t.art === 'Progressbar') o.push(`maximum=${+t.bis || 100}`);
    if (!d[3].ttk) { if (t.groesse || t.fett) o.push(`font=("Arial", ${+t.groesse || 10}${t.fett ? ', "bold"' : ''})`); if (t.bg) o.push(`bg=${q(t.bg)}`); if (t.fg) o.push(`fg=${q(t.fg)}`); }
    if (t.links && ['Label', 'Checkbutton', 'Radiobutton'].includes(t.art)) o.push('anchor="w"');
    const m = methodeVon(t); if (m && t.art !== 'Combobox') o.push(`command=self.${m}`);
    z.push(`        self.${t.name} = ${d[3].ttk ? 'ttk' : 'tk'}.${t.art}(${['self', ...o].join(', ')})`, `        self.${t.name}.place(x=${t.x}, y=${t.y}, width=${t.b}, height=${t.h})`);
    if (t.art === 'Listbox') for (const w of String(t.werte ?? '').split('\n').filter(Boolean)) z.push(`        self.${t.name}.insert(tk.END, ${q(w)})`);
    if (m && t.art === 'Combobox') z.push(`        self.${t.name}.bind("<<ComboboxSelected>>", self.${m})`);
  }
  return [...z, E].join('\n');
}
/** Quelltext zum Entwurf. Eigene Zeilen außerhalb der Markierungen bleiben stehen, fehlende Methoden kommen dazu. */
export function guiCode(g, alt = '') {
  let code = alt;
  const a = code.indexOf(A), e = code.indexOf(E);
  if (a >= 0 && e > a) code = code.slice(0, a) + bauplan(g) + code.slice(e + E.length).replace(/^[^\n]*/, '');
  else code = `import tkinter as tk\n${g.teile.some((t) => TEILE[t.art][3].ttk) ? 'from tkinter import ttk\n' : ''}\n\nclass ${g.klasse}(tk.Tk):\n    def __init__(self):\n        super().__init__()\n${bauplan(g)}\n\n\n${g.klasse}().mainloop()\n`;
  if (g.teile.some((t) => TEILE[t.art][3].ttk) && !/^from tkinter import .*\bttk\b/m.test(code)) code = code.replace(/^import tkinter as tk\n/m, 'import tkinter as tk\nfrom tkinter import ttk\n');
  code = code.replace(new RegExp(`(class )\\w+(\\(tk\\.Tk\\):)`), `$1${g.klasse}$2`).replace(/^(\s*)\w+(\(\)\.mainloop\(\))/m, `$1${g.klasse}$2`);
  for (const t of g.teile) {
    const m = methodeVon(t); if (!m || new RegExp(`def ${m}\\b`).test(code)) continue;
    const neu = `    def ${m}(self${t.art === 'Scale' ? ', wert' : t.art === 'Combobox' ? ', ereignis' : ''}):\n        pass\n`;
    // ans Ende der Klasse: vor die erste nicht eingerückte Zeile nach dem Bauplan
    const start = code.indexOf(E) + E.length, m2 = /\n(?=[^\s#])/.exec(code.slice(start)), i = m2 ? start + m2.index : code.length;
    code = code.slice(0, i).trimEnd() + '\n\n' + neu + '\n\n' + code.slice(i).trimStart();
  }
  return code;
}
/** Namen überall ändern, wo er als self.name steht. */
export const benenneUm = (code, alt, neu) => code.replace(new RegExp(`\\bself\\.${alt}(?![\\w])`, 'g'), 'self.' + neu).replace(new RegExp(`\\b${alt}_klick\\b`, 'g'), neu + '_klick').replace(new RegExp(`\\bself\\.${alt}_an\\b`, 'g'), `self.${neu}_an`);

export function macheDesigner(el, { holen, geaendert, umbenannt, zumCode }) {
  let wahl = null, dampf = null;
  const palette = h('div', { class: 'palette' }), tisch = h('div', { class: 'tisch' }), seite = h('div', { class: 'seitenfeld' }), entwurf = h('div', { class: 'entwurf', tabindex: '0', 'aria-label': 'Fensterentwurf' }), titel = h('span');
  const griff = h('i', { class: 'zieher', title: 'Fenstergröße' }), rahmen = h('div', { class: 'tkfenster', style: 'overflow:visible;max-width:none' }, h('div', { class: 'titelzeile', onclick: () => { wahl = null; zeichne(); } }, titel), entwurf);
  tisch.append(rahmen); el.append(h('div', { class: 'gui' }, palette, tisch, seite));
  const g = () => holen(), r10 = (x) => Math.round(x / 10) * 10, teil = () => g().teile.find((t) => t.id === wahl);
  const fertig = () => { zeichne(); geaendert(); };
  /** Beim Antippen kommt das neue Teil an die erste freie Stelle, nicht auf ein anderes. */
  const freierPlatz = (s, b, h) => { for (let y = 20; y + h <= s.h; y += 10) for (let x = 20; x + b <= s.b; x += 10) if (s.teile.every((t) => x >= t.x + t.b + 10 || t.x >= x + b + 10 || y >= t.y + t.h + 10 || t.y >= y + h + 10)) return [x, y]; const y = Math.max(20, ...s.teile.map((t) => t.y + t.h + 10)); if (y + h > 700) return [20, 20]; s.h = Math.max(s.h, Math.ceil((y + h + 20) / 10) * 10); return [20, y]; }; // kein Platz mehr: das Fenster wächst nach unten
  function dazu(art, x, y) {
    const d = TEILE[art], s = g(), stamm = art.toLowerCase(); let n = 1; while (s.teile.some((t) => t.name === stamm + n)) n++;
    const { methode, ttk, variable, ...rest } = d[3], t = { id: Date.now().toString(36) + n, art, name: stamm + n, x: 0, y: 0, b: d[1], h: d[2], ...rest };
    const [fx, fy] = x === undefined ? freierPlatz(s, t.b, t.h) : [x, y]; t.x = klemme(r10(fx), 0, Math.max(0, s.b - t.b)); t.y = klemme(r10(fy), 0, Math.max(0, s.h - t.h)); s.teile.push(t); wahl = t.id; fertig();
  }
  for (const [art, d] of Object.entries(TEILE)) { const b = h('button', { type: 'button', title: art }, d[0]); ziehbar(b, { leiste: palette, ziel: entwurf, geist: () => `<div style="border:2px dashed #2a50d8;height:34px;background:#fff9"></div>`, ablegen: (e) => { const r = entwurf.getBoundingClientRect(); dazu(art, e.clientX - r.left - d[1] / 2, e.clientY - r.top - d[2] / 2); }, antippen: () => dazu(art) }); palette.append(b); }

  const schrift = (t) => `font:${t.fett ? 700 : 400} ${Math.round((+t.groesse || 10) * 4 / 3)}px Arial, sans-serif;`;
  function muster(t) {
    const st = `${schrift(t)}${t.bg ? `background:${t.bg};` : ''}${t.fg ? `color:${t.fg};` : ''}`, w = String(t.werte ?? '').split('\n'), mitte = `justify-content:${t.links ? 'flex-start' : 'center'};`;
    switch (t.art) {
      case 'Label': return h('div', { class: 'tk', style: st + mitte + 'white-space:pre;overflow:hidden' }, t.text);
      case 'Button': return h('button', { type: 'button', class: 'tk', tabindex: '-1', style: st + mitte }, t.text);
      case 'Checkbutton': case 'Radiobutton': return h('div', { class: 'tk', style: st + mitte }, h('input', { type: t.art === 'Checkbutton' ? 'checkbox' : 'radio', class: 'tk', tabindex: '-1', style: 'margin:0 6px 0 0;width:15px;height:15px' }), t.text);
      case 'Listbox': return h('div', { class: 'tk', style: st + 'display:block;background:' + (t.bg || '#fff') + ';border:1px solid #8b8b8b;overflow:hidden;padding:1px 5px' }, w.map((x) => h('div', {}, x)));
      case 'Combobox': return h('div', { class: 'tk', style: 'background:#fff;border:1px solid #8b8b8b;justify-content:flex-end;padding:0 6px' }, '▾');
      case 'Scale': return h('div', { class: 'tk', style: st }, h('input', { type: 'range', class: 'tk', tabindex: '-1', style: 'width:100%' }));
      case 'Progressbar': return h('div', { class: 'tk', style: 'background:linear-gradient(90deg,#06b025 40%,#e6e6e6 40%);border:1px solid #bcbcbc' });
      default: return h('div', { class: 'tk', style: st + `background:${t.bg || '#fff'};border:1px solid #8b8b8b;padding:0 5px` }, t.art === 'Spinbox' ? String(t.von) : '');
    }
  }
  function ziehe(e, bewege, ende = fertig) { e.preventDefault(); e.stopPropagation(); const x = e.clientX, y = e.clientY; const m = (k) => bewege(k.clientX - x, k.clientY - y), u = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); ende(); }; addEventListener('pointermove', m); addEventListener('pointerup', u); addEventListener('pointercancel', u); }
  griff.addEventListener('pointerdown', (e) => { const s = g(), b = s.b, hh = s.h; ziehe(e, (dx, dy) => { s.b = Math.max(120, r10(b + dx)); s.h = Math.max(80, r10(hh + dy)); entwurf.style.width = s.b + 'px'; entwurf.style.height = s.h + 'px'; }); });
  entwurf.addEventListener('pointerdown', (e) => { if (e.target === entwurf) { wahl = null; zeichne(); } });
  entwurf.addEventListener('keydown', (e) => { const t = teil(); if (!t) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const w = e.shiftKey ? 1 : 10; t.x = Math.max(0, t.x + d[0] * w); t.y = Math.max(0, t.y + d[1] * w); fertig(); entwurf.focus(); } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); loesche(); } });
  function loesche() { const s = g(); s.teile = s.teile.filter((t) => t.id !== wahl); wahl = null; fertig(); }
  function zeichne() {
    const s = g(); titel.textContent = s.titel; entwurf.style.cssText = `width:${s.b}px;height:${s.h}px;background-color:${s.bg}`;
    entwurf.replaceChildren(...s.teile.map((t) => {
      const hu = h('div', { class: 'huelle' + (t.id === wahl ? ' gewaehlt' : ''), style: `left:${t.x}px;top:${t.y}px;width:${t.b}px;height:${t.h}px` }, muster(t));
      hu.addEventListener('pointerdown', (e) => { if (e.target.classList.contains('zieher')) return; const neu = wahl !== t.id; wahl = t.id; const x = t.x, y = t.y; if (neu) { entwurf.querySelector('.gewaehlt')?.classList.remove('gewaehlt'); hu.classList.add('gewaehlt'); } let da = false; ziehe(e, (dx, dy) => { t.x = klemme(r10(x + dx), 0, s.b - 10); t.y = klemme(r10(y + dy), 0, s.h - 10); hu.style.left = t.x + 'px'; hu.style.top = t.y + 'px'; da = true; }, () => { if (da) fertig(); else zeichne(); entwurf.focus({ preventScroll: true }); }); });
      hu.addEventListener('dblclick', () => { if (methodeVon(t)) zumCode(methodeVon(t)); });
      if (t.id === wahl) { const z = h('i', { class: 'zieher' }); z.addEventListener('pointerdown', (e) => { const b = t.b, hh = t.h; ziehe(e, (dx, dy) => { t.b = Math.max(10, r10(b + dx)); t.h = Math.max(10, r10(hh + dy)); hu.style.width = t.b + 'px'; hu.style.height = t.h + 'px'; }); }); hu.append(z); }
      return hu;
    }), griff);
    zeichneSeite();
  }
  function zeichneSeite() {
    const s = g(), t = teil(), o = t ?? s;
    const feld = (l, k, mehr = {}) => { const i = h(mehr.mehrzeilig ? 'textarea' : 'input', { type: mehr.type ?? 'text', value: o[k] ?? mehr.leer ?? '', rows: 4, autocomplete: 'off', spellcheck: 'false' }); i.addEventListener(mehr.type === 'color' ? 'change' : 'input', () => { const v = mehr.type === 'number' ? +i.value || 0 : i.value; if (mehr.pruefe && !mehr.pruefe(v)) { i.setAttribute('aria-invalid', 'true'); return; } i.removeAttribute('aria-invalid'); const alt = o[k]; o[k] = v; mehr.danach?.(alt, v); clearTimeout(dampf); dampf = setTimeout(() => { malNur(); geaendert(); }, 250); }); return h('label', { class: 'feld' }, l, i); };
    const paar = (...l) => h('div', { style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px' }, l), zahl = (l, k) => feld(l, k, { type: 'number' }), haken = (l, k) => h('label', { class: 'haken', style: 'display:flex;gap:8px;align-items:center;min-height:36px' }, h('input', { type: 'checkbox', checked: !!o[k], onchange: (e) => { o[k] = e.target.checked; fertig(); } }), l);
    const farbe = (l, k, leer) => h('div', { class: 'farbfeld' }, feld(l, k, { type: 'color', leer }), o[k] && t && knopf('zu', 'Farbe entfernen', () => { delete o[k]; fertig(); }, { nurSymbol: true }));
    if (!t) { seite.replaceChildren(h('h3', {}, 'Fenster'), feld('Titel', 'titel'), paar(zahl('Breite', 'b'), zahl('Höhe', 'h')), feld('Hintergrund', 'bg', { type: 'color' }), feld('Name der Klasse', 'klasse', { pruefe: ident })); return; }
    const d = TEILE[t.art][3], bedient = ['Button', 'Checkbutton', 'Radiobutton', 'Scale', 'Spinbox', 'Combobox'].includes(t.art);
    seite.replaceChildren(h('h3', {}, TEILE[t.art][0], knopf('weg', 'Baustein löschen', loesche, { nurSymbol: true })),
      feld('Name', 'name', { pruefe: (v) => ident(v) && !s.teile.some((q2) => q2 !== t && q2.name === v), danach: (alt, neu) => umbenannt(alt, neu) }), ...(d.text !== undefined ? [feld('Text', 'text')] : []),
      ...(t.art === 'Radiobutton' ? [paar(feld('Gruppe', 'gruppe', { pruefe: ident }), feld('Wert', 'wert'))] : []), ...(d.werte !== undefined ? [feld('Einträge (je Zeile einer)', 'werte', { mehrzeilig: true })] : []),
      ...(d.von !== undefined ? [paar(zahl('Von', 'von'), zahl('Bis', 'bis'))] : t.art === 'Progressbar' ? [zahl('Höchstwert', 'bis')] : []), ...(bedient ? [feld(t.art === 'Button' ? 'Methode beim Klick' : 'Methode bei Änderung', 'methode', { leer: methodeVon(t), pruefe: (v) => !v || ident(v) }), methodeVon(t) ? knopf('code', 'Zur Methode', () => zumCode(methodeVon(t)), { klasse: 'still' }) : ''] : []),
      paar(zahl('x', 'x'), zahl('y', 'y'), zahl('Breite', 'b'), zahl('Höhe', 'h')),
      ...(d.ttk ? [] : [zahl('Schriftgröße', 'groesse'), haken('Fett', 'fett'), ...(['Label', 'Checkbutton', 'Radiobutton'].includes(t.art) ? [haken('Linksbündig', 'links')] : []), h('div', {}, farbe('Hintergrund', 'bg', '#f0f0f0'), farbe('Schrift', 'fg', '#000000'))]));
  }
  /** Entwurf neu zeichnen, ohne das Feld zu verlieren, in dem gerade getippt wird. */
  function malNur() { const f = seite.contains(document.activeElement); if (f) { const s = [...seite.childNodes]; zeichne(); seite.replaceChildren(...s); } else zeichne(); }
  if (!g().teile.length) melde('Zieh Bausteine auf das Fenster. Der Quelltext entsteht dabei von selbst.');
  zeichne();
  return { zeichne };
}
