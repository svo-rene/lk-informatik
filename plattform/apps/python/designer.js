// GUI-Designer: Steuerelemente (Widgets) auf ein Fenster ziehen, Eigenschaften einstellen, daraus wird tkinter-Quelltext.
import { h, knopf, melde, klemme, ziehbar, feldFehler } from '../../js/kern.js';

const TEILE = {
  Label: ['Beschriftung', 100, 30, { text: 'Text' }], Button: ['Knopf', 110, 34, { text: 'Knopf', methode: true }], Entry: ['Eingabefeld', 150, 28, {}], Text: ['Textfeld', 200, 90, {}],
  Checkbutton: ['Kontrollkästchen', 150, 28, { text: 'Auswahl', variable: 'BooleanVar' }], Radiobutton: ['Optionsfeld', 130, 28, { text: 'Option', gruppe: 'wahl', wert: 'A' }],
  Listbox: ['Liste', 140, 100, { werte: 'Eins\nZwei\nDrei' }], Combobox: ['Auswahlfeld', 140, 28, { werte: 'Eins\nZwei\nDrei', ttk: true }], Spinbox: ['Zahlenfeld', 80, 28, { von: 0, bis: 10 }],
  Scale: ['Schieberegler', 180, 44, { von: 0, bis: 100 }], Canvas: ['Zeichenfläche', 200, 140, { bg: '#ffffff' }], Progressbar: ['Fortschritt', 160, 22, { bis: 100, ttk: true }],
};
export const neuesGui = () => ({ klasse: 'Fenster', titel: 'Mein Fenster', b: 360, h: 260, bg: '#f0f0f0', datei: null, teile: [] });
const A = '        # GUI-Designer: Anfang (dieser Teil wird überschrieben)', E = '        # GUI-Designer: Ende';
const MA = '# GUI-Designer: Anfang', ME = '# GUI-Designer: Ende'; // daran sind die Zeilen zu erkennen, auch wenn jemand auf ihnen getippt hat
// Ereignis je Art: [Endung des Methodennamens, Bindung (leer: command=), Beschriftung des Felds]
const EREIGNIS = {
  Label: ['klick', '<Button-1>', 'beim Klick'], Button: ['klick', '', 'beim Klick'], Entry: ['enter', '<Return>', 'bei Enter'], Text: ['taste', '<KeyRelease>', 'bei Tastendruck'],
  Checkbutton: ['klick', '', 'beim Klick'], Radiobutton: ['klick', '', 'beim Klick'], Listbox: ['auswahl', '<<ListboxSelect>>', 'bei Auswahl'], Combobox: ['auswahl', '<<ComboboxSelected>>', 'bei Auswahl'],
  Spinbox: ['geaendert', '', 'bei Änderung'], Scale: ['geaendert', '', 'bei Änderung'], Canvas: ['klick', '<Button-1>', 'beim Klick'],
};
const q = (s) => JSON.stringify(String(s)).replace(/\\u007f/g, '');
const ident = (s) => /^[A-Za-zÄÖÜäöüß_][\wÄÖÜäöüß]*$/.test(s);
const Z = '[\\wÄÖÜäöüß]'; // Zeichen, die zu einem Namen gehören
// Schlüsselwörter und Namen, die das Fenster selbst braucht
const GESPERRT = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self tk ttk title geometry configure config mainloop destroy quit after bind pack grid place update master children __init__'.split(' '));
const standardName = (t) => `${t.name}_${EREIGNIS[t.art]?.[0] ?? 'klick'}`;
export const methodeVon = (t) => (EREIGNIS[t.art] && (TEILE[t.art][3].methode || t.methode) ? t.methode || standardName(t) : '');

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
    const m = methodeVon(t), bindung = EREIGNIS[t.art]?.[1]; if (m && !bindung) o.push(`command=self.${m}`);
    z.push(`        self.${t.name} = ${d[3].ttk ? 'ttk' : 'tk'}.${t.art}(${['self', ...o].join(', ')})`, `        self.${t.name}.place(x=${t.x}, y=${t.y}, width=${t.b}, height=${t.h})`);
    if (t.art === 'Listbox') for (const w of String(t.werte ?? '').split('\n').filter(Boolean)) z.push(`        self.${t.name}.insert(tk.END, ${q(w)})`);
    if (m && bindung) z.push(`        self.${t.name}.bind("${bindung}", self.${m})`);
  }
  return [...z, E].join('\n');
}
/** Zeilennummern der beiden Markierungszeilen (null: sie fehlen oder umschließen mehr als einen Teil von __init__).
 *  Zeilen zählen ab 0. */
function marken(zeilen) {
  // Stehen die Worte auch anderswo, gilt die Zeile, unter der der Titel gesetzt wird
  let a = zeilen.findIndex((z, i) => z.includes(MA) && zeilen.slice(i + 1).find((x) => x.trim())?.includes('self.title('));
  if (a < 0) a = zeilen.findIndex((z) => z.includes(MA));
  const e = a < 0 ? -1 : zeilen.findIndex((z, i) => i > a && z.includes(ME));
  // Liegt eine Klasse oder eine Methode dazwischen, wurde eine Markierungszeile verschoben
  return e < 0 || zeilen.slice(a + 1, e).some((z) => /^class\s|^(?: {0,4}|\t)(?:async\s+)?def\s/.test(z)) ? null : [a, e];
}
export const hatMarken = (code) => marken(code.split('\n')) !== null;
// Zum Vergleichen zählen Zeilenenden und Leerzeilen nicht
const glatt = (t) => t.split('\n').map((z) => z.trimEnd()).filter(Boolean).join('\n');
/** Der Teil zwischen den Markierungen, wie er im Quelltext steht (null: Markierungen fehlen). */
export const blockIn = (code) => { const z = code.split('\n'), m = marken(z); return m && glatt(z.slice(m[0], m[1] + 1).join('\n')); };
/** Und wie er zum Entwurf gehört. */
export const blockFuer = (g) => glatt(bauplan(g));

/** Zeilen, in denen eine neue Anweisung beginnt (nicht in Texten, Klammern oder nach „\“). Bei offener Klammer (Tippfehler) zählt jede Zeile. */
function anweisungszeilen(zeilen) {
  const frei = []; let q = '', tief = 0, fort = false;
  for (const z of zeilen) {
    frei.push(!q && !tief && !fort); fort = false;
    for (let i = 0; i < z.length; i++) {
      const c = z[i];
      if (q) { if (c === '\\') { fort = i === z.length - 1; i++; } else if (z.startsWith(q, i)) { i += q.length - 1; q = ''; } continue; }
      if (c === '#') break;
      if (c === '"' || c === "'") { q = z.startsWith(c.repeat(3), i) ? c.repeat(3) : c; i += q.length - 1; }
      else if ('([{'.includes(c)) tief++; else if (')]}'.includes(c)) tief--; else if (c === '\\' && i === z.length - 1) fort = true;
    }
    if (q.length === 1 && !fort) q = '';
  }
  return tief === 0 && !q ? frei : zeilen.map(() => true);
}
/** Der Designer schreibt mit Leerzeichen. Neben Tabulatoren am Zeilenanfang liefe das Programm nicht: je Tabulator vier. */
function ohneTabs(code) {
  const zeilen = code.split('\n'), frei = anweisungszeilen(zeilen);
  return zeilen.map((z, i) => (frei[i] ? z.replace(/^[ \t]+/, (w) => w.replace(/\t/g, '    ')) : z)).join('\n');
}
/** Zeile (ab 0), hinter der in __init__ weitergeschrieben wird: die letzte ab der Zeile „ab“, die noch dazugehört.
 *  Nie mitten in einem Text oder einer Klammer. */
export function endeVonInit(code, ab) {
  const zeilen = code.split('\n'), frei = anweisungszeilen(zeilen); let j = ab;
  for (let k = ab + 1; k < zeilen.length; k++) { if (!frei[k] || /^ {8}\s*\S/.test(zeilen[k])) j = k; else if (/^ {0,7}[^\s#]/.test(zeilen[k])) break; }
  return j;
}
/** Was jemand in den Rest einer Markierungszeile hineingeschrieben hat (soll: wie der Rest gehört). */
function dazugetippt(rest, soll) {
  const i = rest.indexOf(soll); if (i >= 0) return (rest.slice(0, i) + ' ' + rest.slice(i + soll.length)).trim();
  let k = 0; for (const c of soll) if (c === rest[k]) k++;
  if (k === rest.length) return ''; // nur etwas gelöscht
  let a = 0; while (a < soll.length && rest[a] === soll[a]) a++;
  let b = 0; while (b < soll.length - a && rest[rest.length - 1 - b] === soll[soll.length - 1 - b]) b++;
  return a + b >= soll.length ? rest.slice(a, rest.length - b).trim() : '# ' + rest.trim();
}
/** Nichts darf flacher stehen als die Zeilen von __init__, sonst endet die Methode dort. Eingerücktes darunter rückt mit. */
function eingerueckt(zeilen) {
  const frei = anweisungszeilen(zeilen); let kopf = null, plus = 0;
  return zeilen.map((z, i) => {
    if (!frei[i] || !z.trim()) return z;
    const t = z.replace(/^\s+/, (w) => w.replace(/\t/g, '    ')), n = t.search(/\S/);
    if (t[n] === '#') return ' '.repeat(Math.max(plus, 8 - n)) + t;
    if (kopf === null || n <= kopf) { plus = Math.max(0, 8 - n); kopf = plus && /:\s*(#.*)?$/.test(t) ? n : null; }
    return ' '.repeat(plus) + t;
  });
}
/** Woran eine von Hand geänderte Zeile des Designers wiederzuerkennen ist: „self.button1 =“, „self.button1.place“ … */
const zeilenanfang = (z) => z.match(/^ {8}self\.[\wÄÖÜäöüß]+(\.[\wÄÖÜäöüß]+)?(?= *[=(])/)?.[0];
/** Ein Kopf („for …:“) ohne eingerückten Rumpf darunter. */
const ohneRumpf = (t, folge) => /^\s*(for|if|elif|else|while|def|class|with|try|except|finally|async)\b[^#]*:\s*(#.*)?$/.test(t) && !((folge.find((x) => x.trim())?.search(/\S/) ?? 0) > 8);
/** Was zwischen den Markierungszeilen und auf ihnen nicht vom Designer stammt. frueher: sein Teil, wie er ihn zuletzt
 *  geschrieben hat; neu: wie er ihn jetzt schreibt. eigen: Zeilen, die erhalten bleiben müssen (hinter den Block),
 *  davor: Zeilen, die vor dem Block bleiben müssen (super().__init__()).
 *  geaendert: Eine Zeile des Designers wurde von Hand geändert oder gelöscht, sie wird überschrieben. */
export function vonHandIm(code, frueher, neu) {
  const z = ohneTabs(code).split('\n').map((x) => x.trimEnd()), m = marken(z);
  if (!m) return { eigen: [], geaendert: false };
  const [a, e] = m, soll = new Set(neu.split('\n')), rest = frueher.split('\n').filter((x) => x.trim() && !x.includes(MA) && !x.includes(ME));
  const nimm = (i) => i >= 0 && rest.splice(i, 1).length > 0, innen = z.slice(a + 1, e), frei = anweisungszeilen(innen), anweisungen = [];
  innen.forEach((x, i) => (frei[i] || !i ? anweisungen.push([x]) : anweisungen.at(-1).push(x)));
  // Zeilen des Designers, die an eine Markierungszeile herangerutscht sind, schreibt er selbst
  const ohneSeine = (t) => {
    let kurz = t.trimEnd(), s;
    while ((s = rest.find((x) => kurz.endsWith(x.trim()) && !/[:=([{,+*\/.-]$/.test(kurz.slice(0, -x.trim().length).trimEnd())))) { kurz = kurz.slice(0, -s.trim().length).trimEnd(); nimm(rest.indexOf(s)); }
    return kurz;
  };
  // Was auf den Markierungszeilen dazugekommen ist: [davor, dahinter]
  const aufZeile = (x, marke, danach) => {
    const i = x.indexOf(marke), vor = ohneSeine(x.slice(0, i)), hinter = ohneSeine(dazugetippt(x.slice(i + marke.length), danach));
    const neuDa = (t) => (t.trim() && !(nimm(rest.indexOf(t)) || soll.has(t)) ? t : '');
    return [neuDa(vor.search(/\S/) >= 8 || /^\s*(def|class)\s/.test(vor) ? vor : '        ' + vor.trim()), neuDa('        ' + hinter)];
  };
  // Erst die unveränderten Zeilen zuordnen, dann die von Hand geänderten
  const offen = anweisungen.filter((s) => s.join('').trim() && !(s.length === 1 && nimm(rest.indexOf(s[0]))));
  const [vorA, nachA] = aufZeile(z[a], MA, A.trim().slice(MA.length)), [vorE, nachE] = aufZeile(z[e], ME, '');
  const davor = vorA ? [vorA] : [], ohneSuper = !z.slice(0, a + 1).some((x) => x.includes('super().__init__('));
  let geaendert = false;
  /** Steht die Anweisung unter einem eigenen Kopf („if …:“), gehört ihre Einrückung dahin. */
  const unterKopf = (s) => { const vor = anweisungen.slice(0, anweisungen.indexOf(s)).findLast((x) => x.join('').trim())?.at(-1) ?? ''; return /:\s*(#.*)?$/.test(vor) && vor.search(/\S/) < s[0].search(/\S/); };
  const block = offen.filter((s) => {
    const verrutscht = s.length === 1 && !unterKopf(s) ? rest.findIndex((x) => x.trim() === s[0].trim()) : -1;
    if (verrutscht >= 0) { nimm(verrutscht); geaendert = true; return false; } // nur ein- oder ausgerückt: seine Zeile
    const k = zeilenanfang(s[0]), i = k ? rest.findIndex((x) => zeilenanfang(x) === k) : -1;
    if (ohneSuper && /^\s*super\(\)\.__init__\(/.test(s[0])) { davor.push(...eingerueckt(s)); return false; } // ohne das zuerst liefe nichts
    if (s.length === 1 && soll.has(s[0])) { nimm(i); return false; } // so schreibt er die Zeile gleich selbst
    if (!nimm(i)) return true;
    geaendert = true; return false;
  }).flat();
  // Ein Kopf, der auf einer Markierungszeile stand und keinen Rumpf hat, bleibt ein Kommentar
  const heil = (t, folge) => (ohneRumpf(t, folge) ? '        # ' + t.trim() : t), nach = z.slice(e + 1);
  const hinten = [vorE, nachE && heil(nachE, nach)].filter(Boolean);
  const eigen = eingerueckt([...(nachA ? [heil(nachA, [...block, ...hinten, ...nach])] : []), ...block, ...hinten]);
  return { eigen, geaendert: geaendert || rest.some((x) => soll.has(x)), ...(davor.length && { davor }) };
}
/** Die Klasse, in der der Bauplan steht: Name, ihre letzte Zeile und ihre Methoden (Name → Zeile). Zeilen zählen ab 0. */
export function fensterklasse(code) {
  const zeilen = code.split('\n'), frei = anweisungszeilen(zeilen), a = zeilen.findIndex((z) => z.includes(MA));
  let k = a; while (k >= 0 && !(frei[k] && /^class\s/.test(zeilen[k]))) k--;
  if (k < 0) return null;
  const methoden = new Map(); let ende = a;
  for (let i = k + 1; i < zeilen.length; i++) {
    const z = zeilen[i];
    if (i > a && frei[i] && /^[^\s#]/.test(z)) break;
    if (z.trim() && (!frei[i] || /^\s/.test(z))) ende = Math.max(ende, i);
    const m = frei[i] && z.match(/^(?: {4}|\t)(?:async\s+)?def\s+([^\s(]+)\s*\(/); if (m) methoden.set(m[1], i);
  }
  return { name: zeilen[k].match(/^class\s+([^\s(:]+)/)[1], start: k, ende, methoden };
}
/** Zeile für Zeile ersetzen, nur nicht in anderen Klassen: Dort meint „self“ ein anderes Objekt. */
function ausserAndererKlassen(code, f) {
  const zeilen = code.split('\n'), frei = anweisungszeilen(zeilen), k = fensterklasse(code)?.start;
  let fremd = false;
  return zeilen.map((z, i) => { if (k !== undefined && frei[i] && /^[^\s#]/.test(z)) fremd = i !== k && /^class\s/.test(z); return fremd ? z : f(z); }).join('\n');
}
/** Steht self.name auch außerhalb der Markierungen, also im eigenen Programm? */
export const ruftSelbst = (code, name) => { const z = code.split('\n'), m = marken(z); return !!m && new RegExp(`(?<!${Z})self\\.${name}(?!${Z})`).test([...z.slice(0, m[0]), ...z.slice(m[1])].join('\n')); };
/** def-Zeile und alle self.alt umbenennen, wenn es die alte Methode gibt und die neue noch nicht. */
export function benenneMethode(code, alt, neu) {
  const m = fensterklasse(code)?.methoden;
  if (!m?.has(alt) || m.has(neu)) return code;
  const zeilen = code.split('\n'); zeilen[m.get(alt)] = zeilen[m.get(alt)].replace(new RegExp(`(def\\s+)${alt}(?!${Z})`), `$1${neu}`);
  return ausserAndererKlassen(zeilen.join('\n'), (z) => z.replace(new RegExp(`(?<!${Z})self\\.${alt}(?!${Z})`, 'g'), 'self.' + neu));
}
/** Quelltext zum Entwurf. Eigene Zeilen außerhalb der Markierungen bleiben stehen, fehlende Methoden kommen dazu.
 *  Eigener Code ohne die Markierungen bleibt unverändert. Was zwischen oder auf den Markierungszeilen nicht vom Designer
 *  stammt, steht danach hinter dem Block. frueher: der Teil, den er zuletzt geschrieben hat. */
export function guiCode(g, alt = '', frueher) {
  if (alt.trim() && !hatMarken(alt)) return alt;
  const ttk = g.teile.some((t) => TEILE[t.art][3].ttk);
  let code = hatMarken(alt) ? ohneTabs(alt) : alt;
  const vorher = code.split('\n'), m = marken(vorher), block = bauplan(g);
  if (m) { const r = vonHandIm(code, frueher ?? block, block); code = [...vorher.slice(0, m[0]), ...(r.davor ?? []), block, ...r.eigen, ...vorher.slice(m[1] + 1)].join('\n'); }
  else code =`import tkinter as tk\n${ttk ? 'from tkinter import ttk\n' : ''}\n\nclass ${g.klasse}(tk.Tk):\n    def __init__(self):\n        super().__init__()\n${bauplan(g)}\n\n\n${g.klasse}().mainloop()\n`;
  if (ttk && !/^[ \t]*(from tkinter import .*\bttk\b|import tkinter\.ttk as ttk)/m.test(code)) code = /^import tkinter as tk\r?\n/m.test(code) ? code.replace(/^(import tkinter as tk\r?\n)/m, '$1from tkinter import ttk\n') : 'from tkinter import ttk\n' + code;
  const war = fensterklasse(code)?.name;
  if (war && war !== g.klasse) code = code.replace(new RegExp(`(?<!${Z}|\\.)${war}(?=\\s*\\()`, 'g'), g.klasse);
  for (const t of g.teile) {
    const m = methodeVon(t), k = m && fensterklasse(code); if (!k || k.methoden.has(m)) continue;
    const zeilen = code.split('\n'), rest = zeilen.slice(k.ende + 1).join('\n').replace(/^\s*\n/, ''); // ans Ende der Klasse
    code = `${zeilen.slice(0, k.ende + 1).join('\n')}\n\n    def ${m}(self${t.art === 'Scale' ? ', wert' : EREIGNIS[t.art][1] ? ', ereignis' : ''}):\n        pass\n${rest.trim() ? '\n\n' + rest : ''}`;
  }
  return code;
}
/** Namen überall ändern, wo er als self.name steht, samt seiner Ereignismethode. */
export const benenneUm = (code, alt, neu, endung = 'klick') => ausserAndererKlassen(code, (z) => z.replace(new RegExp(`(?<!${Z})self\\.${alt}(?!${Z})`, 'g'), 'self.' + neu)
  .replace(new RegExp(`(?<!${Z})${alt}_(klick|${endung})(?!${Z})`, 'g'), `${neu}_$1`).replace(new RegExp(`(?<!${Z})self\\.${alt}_an(?!${Z})`, 'g'), `self.${neu}_an`));

/** Nach dem zweiten Tipp meldet der Browser noch einen Klick, und der träfe schon die Code-Ansicht. */
function verschlucke(k) {
  if (k.pointerType === 'mouse') return;
  const weg = (e) => { e.stopPropagation(); e.preventDefault(); aus(); }, aus = () => { removeEventListener('click', weg, true); clearTimeout(uhr); }, uhr = setTimeout(aus, 400);
  addEventListener('click', weg, true);
}

/** geaendert(aendere): Quelltext neu erzeugen, vorher aendere(code) anwenden. zumCode(name, trotzdem) gibt true zurück, wenn
 *  gesprungen wurde, und 'eigen', wenn dafür selbst Geändertes zwischen den Markierungen überschrieben würde. */
export function macheDesigner(el, { holen, geaendert, quelltext, zumCode, neuZeichnen }) {
  let wahl = null, dampf = null, offen = null, letzter = null;
  const palette = h('div', { class: 'palette' }), tisch = h('div', { class: 'tisch' }), seite = h('div', { class: 'seitenfeld' }), entwurf = h('div', { class: 'entwurf', tabindex: '0', 'aria-label': 'Fensterentwurf' }), titel = h('span');
  const griff = h('i', { class: 'zieher', title: 'Fenstergröße' }), rahmen = h('div', { class: 'tkfenster', style: 'overflow:visible;max-width:none' }, h('div', { class: 'titelzeile', onclick: () => { abschliessen(); wahl = null; zeichne(); } }, titel), entwurf);
  tisch.append(rahmen); el.append(h('div', { class: 'gui' }, palette, tisch, seite));
  const g = () => holen(), r10 = (x) => Math.round(x / 10) * 10, teil = () => g().teile.find((t) => t.id === wahl);
  const fertig = () => { zeichne(); return geaendert(); };
  /** Beim Antippen kommt das neue Teil an die erste freie Stelle, nicht auf ein anderes. */
  const freierPlatz = (s, b, h) => { for (let y = 20; y + h <= s.h; y += 10) for (let x = 20; x + b <= s.b; x += 10) if (s.teile.every((t) => x >= t.x + t.b + 10 || t.x >= x + b + 10 || y >= t.y + t.h + 10 || t.y >= y + h + 10)) return [x, y]; const y = Math.max(20, ...s.teile.map((t) => t.y + t.h + 10)); if (y + h > 700) return [20, 20]; s.h = Math.max(s.h, Math.ceil((y + h + 20) / 10) * 10); return [20, y]; }; // kein Platz mehr: das Fenster wächst nach unten
  const freierName = (art) => { let n = 1; while (g().teile.some((t) => t.name === art.toLowerCase() + n)) n++; return art.toLowerCase() + n; };
  /** Nach dem Tippen kurz warten, dann Entwurf und Quelltext nachziehen. */
  const sofort = () => { clearTimeout(dampf); const f = offen; offen = null; f?.(); };
  const spaeter = () => { offen = () => { auffrischen(); geaendert(); }; clearTimeout(dampf); dampf = setTimeout(sofort, 250); };
  /** Ein angefangenes Feld der Seitenleiste zuerst übernehmen, bevor sie neu gebaut wird. */
  const abschliessen = () => { if (seite.contains(document.activeElement)) document.activeElement.blur(); sofort(); };
  function dazu(art, x, y) {
    abschliessen();
    const d = TEILE[art], s = g(), name = freierName(art);
    const { methode, ttk, variable, ...rest } = d[3], t = { id: Date.now().toString(36) + name, art, name, x: 0, y: 0, b: d[1], h: d[2], ...rest };
    if (art === 'Radiobutton') { const belegt = s.teile.filter((q2) => q2.art === art && q2.gruppe === t.gruppe).map((q2) => q2.wert); let i = 65; while (belegt.includes(String.fromCharCode(i))) i++; t.wert = String.fromCharCode(i); t.text = 'Option ' + t.wert; } // je Gruppe A, B, C …
    const [fx, fy] = x === undefined ? freierPlatz(s, t.b, t.h) : [x, y]; t.x = klemme(r10(fx), 0, Math.max(0, s.b - t.b)); t.y = klemme(r10(fy), 0, Math.max(0, s.h - t.h)); s.teile.push(t); wahl = t.id; fertig();
  }
  for (const [art, d] of Object.entries(TEILE)) { const b = h('button', { type: 'button' }, h('b', {}, art), h('small', {}, d[0])); ziehbar(b, { leiste: palette, ziel: entwurf, geist: () => `<div style="border:2px dashed #2a50d8;height:34px;background:#fff9"></div>`, ablegen: (e) => { const r = entwurf.getBoundingClientRect(); dazu(art, e.clientX - r.left - d[1] / 2, e.clientY - r.top - d[2] / 2); }, antippen: () => dazu(art) }); palette.append(b); }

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
  function ziehe(e, bewege, ende = fertig) { e.preventDefault(); e.stopPropagation(); const x = e.clientX, y = e.clientY; const m = (k) => bewege(k.clientX - x, k.clientY - y), u = (k) => { removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); ende(k); }; addEventListener('pointermove', m); addEventListener('pointerup', u); addEventListener('pointercancel', u); }
  /** Zweimal kurz nacheinander dasselbe angetippt? Selbst erkannt, gilt so für Maus und Finger. */
  const doppelt = (was, k) => { if (k?.type !== 'pointerup') return false; const ja = letzter?.was === was && k.timeStamp - letzter.zeit < 500; letzter = ja ? null : { was, zeit: k.timeStamp }; if (ja) verschlucke(k); return ja; };
  /** Wie in VB6: in die Ereignismethode springen, die dabei bei Bedarf entsteht. */
  function springe(t, trotzdem = false) {
    if (t && !g().teile.includes(t)) return;
    if (!t || !EREIGNIS[t.art]) { zumCode('__init__', trotzdem); return; }
    const neu = !methodeVon(t); if (neu) t.methode = standardName(t);
    const name = methodeVon(t), ging = zumCode(name, trotzdem);
    if (ging !== true && neu) delete t.methode;
    // Von Hand Geändertes nie ungefragt überschreiben
    if (ging === 'eigen') melde(`Zwischen den Markierungszeilen hast du selbst etwas geändert. Für ${name} müsste der Designer diesen Teil neu schreiben.`, 'schlecht', ['Trotzdem anlegen', () => springe(t, true)]);
  }
  griff.addEventListener('pointerdown', (e) => { abschliessen(); const s = g(), b = s.b, hh = s.h; ziehe(e, (dx, dy) => { s.b = Math.max(120, r10(b + dx)); s.h = Math.max(80, r10(hh + dy)); entwurf.style.width = s.b + 'px'; entwurf.style.height = s.h + 'px'; }, () => { if (s.b !== b || s.h !== hh) fertig(); }); });
  entwurf.addEventListener('pointerdown', (e) => { if (e.target !== entwurf || e.button > 0) return; abschliessen(); wahl = null; zeichne(); entwurf.focus({ preventScroll: true }); ziehe(e, () => {}, (k) => { if (doppelt('', k)) springe(); }); });
  entwurf.addEventListener('keydown', (e) => { const t = teil(); if (!t) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const w = e.shiftKey ? 1 : 10; t.x = Math.max(0, t.x + d[0] * w); t.y = Math.max(0, t.y + d[1] * w); fertig(); entwurf.focus(); } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); loesche(); } if (e.key === 'Enter') { e.preventDefault(); springe(t); } });
  function loesche() {
    const s = g(), i = s.teile.findIndex((t) => t.id === wahl); if (i < 0) return;
    const [t] = s.teile.splice(i, 1); wahl = null; const hinweis = fertig();
    melde(`${t.name} gelöscht.${typeof hinweis === 'string' ? ' ' + hinweis : ''}`, '', ['Rückgängig', () => { if (g() !== s) return; if (s.teile.some((q2) => q2.name === t.name)) t.name = freierName(t.art); s.teile.splice(i, 0, t); geaendert(); neuZeichnen(); }]);
  }
  /** Größengriff des gewählten Bausteins */
  function griffVon(t, hu) {
    const z = h('i', { class: 'zieher' });
    // Ohne Ziehen ändert sich nichts; der zweite Klick eines Doppelklicks kann gut hier landen
    z.addEventListener('pointerdown', (e) => { abschliessen(); const b = t.b, hh = t.h; ziehe(e, (dx, dy) => { t.b = Math.max(10, r10(b + dx)); t.h = Math.max(10, r10(hh + dy)); hu.style.width = t.b + 'px'; hu.style.height = t.h + 'px'; }, (k) => { if (t.b !== b || t.h !== hh) fertig(); else if (doppelt(t.id, k)) springe(t); }); });
    return z;
  }
  const ort = (t) => `left:${t.x}px;top:${t.y}px;width:${t.b}px;height:${t.h}px`;
  const fensterAussehen = () => { const s = g(); titel.textContent = s.titel; entwurf.style.cssText = `width:${s.b}px;height:${s.h}px;background-color:${s.bg}`; };
  /** Fenster und gewählten Baustein neu zeichnen, ohne die Elemente auszutauschen (die hat gerade vielleicht jemand in der Hand). */
  function auffrischen() {
    fensterAussehen(); const t = teil(), hu = entwurf.querySelector('.huelle.gewaehlt');
    if (t && hu) { hu.style.cssText = ort(t); hu.firstChild.replaceWith(muster(t)); }
  }
  function zeichne() { zeichneEntwurf(); zeichneSeite(); }
  function zeichneEntwurf() {
    const s = g(); fensterAussehen();
    entwurf.replaceChildren(...s.teile.map((t) => {
      const hu = h('div', { class: 'huelle' + (t.id === wahl ? ' gewaehlt' : ''), style: ort(t) }, muster(t));
      hu.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || e.target.classList.contains('zieher')) return;
        abschliessen(); wahl = t.id; entwurf.querySelector('.gewaehlt')?.classList.remove('gewaehlt'); hu.classList.add('gewaehlt');
        const x = t.x, y = t.y, schwelle = e.pointerType === 'mouse' ? 4 : 10; let da = false; // ein zitternder Finger zieht noch nicht
        ziehe(e, (dx, dy) => { if (!da && Math.hypot(dx, dy) < schwelle) return; da = true; t.x = klemme(r10(x + dx), 0, s.b - 10); t.y = klemme(r10(y + dy), 0, s.h - 10); hu.style.left = t.x + 'px'; hu.style.top = t.y + 'px'; }, (k) => {
          if (da) { letzter = null; fertig(); entwurf.focus({ preventScroll: true }); return; }
          // nicht neu aufbauen: der zweite Klick muss denselben Baustein treffen
          entwurf.querySelector('.huelle > .zieher')?.remove(); hu.append(griffVon(t, hu)); zeichneSeite(); entwurf.focus({ preventScroll: true }); if (doppelt(t.id, k)) springe(t);
        });
      });
      if (t.id === wahl) hu.append(griffVon(t, hu));
      return hu;
    }), griff);
  }
  /** Warum ein Name nicht geht (leer: er geht). */
  const nichtErlaubt = (v) => (!ident(v) ? 'Ein Name besteht aus Buchstaben, Ziffern und _ und beginnt nicht mit einer Ziffer.' : GESPERRT.has(v) ? `„${v}“ ist in Python oder tkinter schon vergeben. Nimm einen anderen Namen.` : '');
  const ablehnen = (feld, grund) => feldFehler(feld, grund);
  // Name, Methode und Klasse erst beim Verlassen übernehmen, damit keine halben Wörter im Quelltext landen.
  // Dabei nichts neu aufbauen: oft ist genau dann ein Knopf der Seitenleiste angeklickt.
  function namensfeld(l, wert, uebernimm, mehr = {}) {
    const i = h('input', { type: 'text', value: wert, autocomplete: 'off', spellcheck: 'false', ...mehr });
    i.addEventListener('change', () => { const v = uebernimm(i.value.trim(), i); if (v !== undefined) i.value = v; });
    return h('label', { class: 'feld' }, l, i);
  }
  function umbenennen(t, neu, feld) {
    const s = g(), alt = t.name, endung = EREIGNIS[t.art]?.[0], code = quelltext(), m0 = fensterklasse(code)?.methoden, steht = (n) => new RegExp(`(?<!${Z})self\\.${n}(?!${Z})`).test(code); if (neu === alt) return alt;
    // auch die mitgenannten Namen (name_klick, name_an) dürfen nicht mit eigenen zusammenfallen
    const schon = steht(neu) || m0?.has(neu) || (t.art === 'Checkbutton' && steht(neu + '_an')) || ['klick', endung].some((e) => m0?.has(`${alt}_${e}`) && m0.has(`${neu}_${e}`));
    if (ablehnen(feld, nichtErlaubt(neu) || (s.teile.some((q2) => q2 !== t && q2.name === neu) ? `Den Namen „${neu}“ hat schon ein anderes Steuerelement.` : schon ? `„${neu}“ steht schon im Quelltext. Nimm einen anderen Namen.` : ''))) return undefined;
    for (const w of s.teile) if (w.methode === `${alt}_klick` || w.methode === `${alt}_${endung}`) w.methode = neu + w.methode.slice(alt.length);
    t.name = neu; geaendert((c) => benenneUm(c, alt, neu, endung));
    const m = seite.querySelector('[data-methode]'); if (m) { m.value = methodeVon(t); m.placeholder = standardName(t); }
    return neu;
  }
  function methodeSetzen(t, neu, feld) {
    const s = g(), alt = methodeVon(t), code = quelltext(), attribut = () => !fensterklasse(code)?.methoden.has(neu) && new RegExp(`(?<!${Z})self\\.${neu}\\s*[-+*/]?=(?!=)`).test(code);
    if (ablehnen(feld, neu && (nichtErlaubt(neu) || (s.teile.some((w) => w.name === neu) ? `So heißt schon ein Steuerelement.` : attribut() ? `„${neu}“ ist in deinem Programm schon ein Attribut. Nimm einen anderen Namen.` : '')))) return undefined;
    // Eine eigene Methode, die das Programm auch selbst aufruft, war nur angeschlossen: Sie behält ihren Namen
    const angeschlossen = alt !== standardName(t) && ruftSelbst(code, alt);
    if (neu) t.methode = neu; else delete t.methode;
    const jetzt = methodeVon(t), allein = !s.teile.some((w) => w !== t && methodeVon(w) === alt);
    geaendert(alt && jetzt && alt !== jetzt && allein && !angeschlossen ? (c) => benenneMethode(c, alt, jetzt) : undefined); // eigener Code zieht mit um
    return jetzt;
  }
  function zeichneSeite() {
    const s = g(), t = teil(), o = t ?? s;
    const feld = (l, k, mehr = {}) => { const i = h(mehr.mehrzeilig ? 'textarea' : 'input', { type: mehr.type ?? 'text', value: o[k] ?? mehr.leer ?? '', rows: 4, autocomplete: 'off', spellcheck: 'false' }); i.addEventListener(mehr.type === 'color' ? 'change' : 'input', () => { if (mehr.pruefe && ablehnen(i, mehr.pruefe(i.value))) return; o[k] = mehr.type === 'number' ? +i.value || 0 : i.value; if (mehr.type === 'color') { fertig(); return; } spaeter(); }); return h('label', { class: 'feld' }, l, i); };
    const paar = (...l) => h('div', { style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px' }, l), zahl = (l, k) => feld(l, k, { type: 'number' }), haken = (l, k) => h('label', { class: 'haken', style: 'display:flex;gap:8px;align-items:center;min-height:36px' }, h('input', { type: 'checkbox', checked: !!o[k], onchange: (e) => { o[k] = e.target.checked; fertig(); } }), l);
    const farbe = (l, k, leer) => h('div', { class: 'farbfeld' }, feld(l, k, { type: 'color', leer }), o[k] && t && knopf('zu', 'Farbe entfernen', () => { delete o[k]; fertig(); }, { nurSymbol: true }));
    if (!t) { seite.replaceChildren(h('h3', {}, 'Fenster'), feld('Titel', 'titel'), paar(zahl('Breite', 'b'), zahl('Höhe', 'h')), feld('Hintergrund', 'bg', { type: 'color' }),
      namensfeld('Name der Klasse', s.klasse, (v, i) => { const code = quelltext(); if (ablehnen(i, nichtErlaubt(v) || (v !== fensterklasse(code)?.name && new RegExp(`^class\\s+${v}(?!${Z})`, 'm').test(code) ? `Eine Klasse „${v}“ gibt es schon in deinem Programm.` : ''))) return undefined; s.klasse = v; geaendert(); return v; }), h('p', { class: 'hilfe' }, 'Doppelklick oder Doppeltipp auf das Fenster springt zu __init__.')); return; }
    const d = TEILE[t.art][3], ereignis = EREIGNIS[t.art]?.[2], deutsch = TEILE[t.art][0];
    seite.replaceChildren(h('h3', {}, `${t.art} (${deutsch})`, knopf('weg', 'Steuerelement löschen', loesche, { nurSymbol: true })),
      namensfeld('Name', t.name, (v, i) => umbenennen(t, v, i)), ...(d.text !== undefined ? [feld('Text', 'text')] : []),
      ...(t.art === 'Radiobutton' ? [paar(feld('Gruppe', 'gruppe', { pruefe: (v) => nichtErlaubt(v) || (s.teile.some((q2) => q2.name === v) ? `So heißt schon ein Steuerelement. Die Gruppe braucht einen eigenen Namen.` : '') }), feld('Wert', 'wert'))] : []), ...(d.werte !== undefined ? [feld('Einträge (je Zeile einer)', 'werte', { mehrzeilig: true })] : []),
      ...(d.von !== undefined ? [paar(zahl('Von', 'von'), zahl('Bis', 'bis'))] : t.art === 'Progressbar' ? [zahl('Höchstwert', 'bis')] : []),
      ...(ereignis ? [namensfeld(`Ereignismethode ${ereignis}`, methodeVon(t), (v, i) => methodeSetzen(t, v, i), { placeholder: standardName(t), 'data-methode': '' }), knopf('code', 'Zur Ereignismethode', () => springe(t), { klasse: 'still' }), h('p', { class: 'hilfe' }, 'Oder Doppelklick bzw. Doppeltipp auf das Steuerelement.')] : []),
      paar(zahl('x', 'x'), zahl('y', 'y'), zahl('Breite', 'b'), zahl('Höhe', 'h')),
      ...(d.ttk ? [] : [zahl('Schriftgröße', 'groesse'), haken('Fett', 'fett'), ...(['Label', 'Checkbutton', 'Radiobutton'].includes(t.art) ? [haken('Linksbündig', 'links')] : []), h('div', {}, farbe('Hintergrund', 'bg', '#f0f0f0'), farbe('Schrift', 'fg', '#000000'))]));
  }
  if (!g().teile.length) melde(`Zieh Steuerelemente (Widgets) auf das Fenster, der Quelltext entsteht von selbst. ${globalThis.matchMedia?.('(pointer: coarse)').matches ? 'Doppeltipp' : 'Doppelklick'} auf ein Steuerelement springt zu seiner Ereignismethode.`);
  zeichne();
  return { zeichne, abschliessen };
}
