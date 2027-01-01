// Oberfläche der Python-Umgebung: Editor, Debugger, Konsole, Shell, Bühne, GUI-Designer und Diagramme.
import * as E from '../../vendor/editor.js';
import { h, knopf, menue, melde, eingabe, frage, esc, schalterreihe, speicher, mehrzeilig, zeigeReiter } from '../../js/kern.js';
import * as L from './lauf.js';
import { nurCode, stille, ohneAusgabe, sauber } from './hinweise.js';
import { macheTk } from './tk.js';
/*[p-gui*/ import { macheDesigner, neuesGui, guiCode, hatMarken, fensterklasse, blockIn, blockFuer, vonHandIm, endeVonInit } from './designer.js'; /*]*/
/*[p-ablauf*/ import { struktogramm } from './diagramme.js'; /*]*/
/*[p-klassen*/ import { klassendiagramm } from './diagramme.js'; /*]*/
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/
/*[p-vervoll*/ import { vorschlaege } from './vorschlaege.js'; /*]*/

const leer = () => ({ dateien: { 'main.py': '' }, offen: 'main.py' });
const vonBeispiel = ([, d, gui]) => { const s = { dateien: { ...d }, offen: 'main.py' }; /*[p-gui*/ if (gui) { s.gui = structuredClone(gui); s.dateien['main.py'] = guiCode(s.gui); } /*]*/ return s; };
export default { leer, /*[beispiele*/ anfang: () => vonBeispiel(BEISPIELE[1]), /*]*/ bild: (s) => `<pre class="codebild">${esc((s.dateien?.[s.offen] ?? s.dateien?.['main.py'] ?? '').split('\n').slice(0, 24).join('\n'))}</pre>`, /*[pruefen*/ pruefe: async (s, spec) => (await L.pruefe({ ...leer(), ...s }, spec)).map(({ wo, ...r }) => (wo ? { ...r, stelle: wo } : r)), /*]*/ mount };

const T = E.tags, FARBEN = E.HighlightStyle.define([
  { tag: [T.keyword, T.operatorKeyword, T.controlKeyword, T.definitionKeyword, T.moduleKeyword], color: 'light-dark(#8a1fa8, #e39bff)', fontWeight: '600' }, { tag: [T.string, T.special(T.string)], color: 'light-dark(#0a6b34, #86e0a5)' }, { tag: [T.number, T.bool, T.null], color: 'light-dark(#b04a00, #ffb37a)' },
  { tag: T.comment, color: 'light-dark(#66707e, #97a1b0)', fontStyle: 'italic' }, { tag: [T.function(T.definition(T.variableName)), T.definition(T.className), T.className], color: 'light-dark(#1b45c8, #9db6ff)', fontWeight: '600' }, { tag: [T.function(T.variableName), T.standard(T.variableName)], color: 'light-dark(#1b45c8, #9db6ff)' }, { tag: T.self, color: 'light-dark(#8a1fa8, #e39bff)' },
]);
const punktUm = E.StateEffect.define(), zeigeZeile = E.StateEffect.define();
class Punkt extends E.GutterMarker { toDOM() { return h('i'); } }
const PUNKT = new Punkt();
const punktFeld = E.StateField.define({ create: () => E.RangeSet.empty, update(s, tr) { s = s.map(tr.changes); for (const e of tr.effects) if (e.is(punktUm)) { let da = false; s.between(e.value, e.value, () => { da = true; }); s = da ? s.update({ filter: (a) => a !== e.value }) : s.update({ add: [PUNKT.range(e.value)] }); } return s; } });
/** Eine Stelle hinter dem letzten Zeichen (dort fehlt etwas) */
class Luecke extends E.WidgetType { toDOM() { return h('span', { class: 'cm-fehlerstelle cm-luecke', 'aria-hidden': 'true' }, '\u00a0'); } }
function zeichen(doc, { zeile, klasse, spalte }) {
  if (!(zeile > 0 && zeile <= doc.lines)) return E.Decoration.none;
  const l = doc.line(zeile), l0 = [E.Decoration.line({ class: klasse }).range(l.from)], a = l.from + (spalte ?? 0) - 1;
  if (spalte > 0 && a < l.to) l0.push(E.Decoration.mark({ class: 'cm-fehlerstelle' }).range(a, a + 1));
  else if (spalte > 0) l0.push(E.Decoration.widget({ widget: new Luecke(), side: 1 }).range(l.to));
  return E.Decoration.set(l0, true);
}
const zeilenFeld = E.StateField.define({ create: () => E.Decoration.none, update(d, tr) { d = tr.docChanged ? E.Decoration.none : d; for (const e of tr.effects) if (e.is(zeigeZeile)) d = e.value ? zeichen(tr.state.doc, e.value) : E.Decoration.none; return d; }, provide: (f) => E.EditorView.decorations.from(f) });

function mount(el, ctx) {
  let s = leer(), runner = null, zustand = 'idle', modus = 'code', designer = null, module = [], vorher = new Map(), still = false, zeigeVars = speicher.lies('python.vars', false), gestellt = 0;
  let imEditor = null; // Datei, deren Stand gerade im Editor liegt
  let auto = null; // wurde beim Fehler oder Anhalten die Datei gewechselt: { haupt: gestartetes Programm, zu: gezeigte Datei }
  /*[p-gui*/ const erzeugt = new Set(); let zuletzt = ''; // Teile zwischen den Markierungen, wie der Designer sie selbst geschrieben hat /*]*/
  const staende = new Map();
  const start = knopf('play', 'Start', () => (laeuft() ? stoppe() : lauf(false)), { titel: 'Programm starten (F5)' }), debug = knopf('kaefer', 'Debug', () => lauf(true), { klasse: 'still knapp', titel: 'Debug: schrittweise ausführen (Strg+F5)' });
  const schritte = h('span', { hidden: true, style: 'display:contents' }, knopf('drueber', 'Schritt darüber (F6)', () => runner.step('over'), { nurSymbol: true }), knopf('hinein', 'Schritt hinein (F7)', () => runner.step('into'), { nurSymbol: true }), knopf('hinaus', 'Schritt heraus', () => runner.step('out'), { nurSymbol: true }), knopf('vor', 'Weiter bis zum nächsten Haltepunkt (F8)', () => runner.continue(), { nurSymbol: true }));
  const varKn = knopf('tabelle', 'Variablen', () => { zeigeVars = !zeigeVars; speicher.schreibe('python.vars', zeigeVars); variablen(); zeigeUnten(); }, { klasse: 'still knapp', titel: 'Variablen zeigen' });
  const sicht = schalterreihe([['code', 'Code'], /*[p-gui*/ ['gui', 'GUI'], /*]*/ /*[p-ablauf*/ ['ablauf', 'Struktogramm'], /*]*/ /*[p-klassen*/ ['klassen', 'Klassen'] /*]*/], 'code', (m) => zeigeModus(m), { name: 'Ansicht' });
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [['plus', 'Neue Datei', neueDatei], /*[oeffnen*/ ['oeffnen', 'Öffnen', ctx.dateiOeffnen], /*]*/ ['laden', 'Speichern', ctx.dateiSpeichern], /*[app-daten*/ ...(L.istDatenbank(s.dateien[s.offen]) ? [['tabelle', 'In der Datenbank-App öffnen', () => { const n = s.offen, db = s.dateien[n].split(',')[1]; ctx.oeffne('daten', { name: n.split('/').at(-1).replace(/\.\w+$/, ''), sql: '', db }, n); }]] : []), /*]*/ '-', ['stift', 'Umbenennen', umbenennen], ['weg', 'Datei löschen', loeschen, { disabled: Object.keys(s.dateien).length < 2 }], /*[beispiele*/ { titel: 'Beispiele' }, ...BEISPIELE.filter((b) => /*[p-gui*/ true || /*]*/ !b[2]).map((b) => [null, b[0], () => { const alt = structuredClone(api.holen()); api.setzen(vonBeispiel(b)); ctx.geaendert(); if (b[2]) { sicht.setze('gui'); zeigeModus('gui'); } melde(`„${b[0]}“ geöffnet.`, '', ['Rückgängig', () => { api.setzen(alt); ctx.geaendert(); }]); }]) /*]*/]), { klasse: 'still weit', titel: 'Datei' });
  const reiter = h('div', { class: 'dateireiter', role: 'tablist' }), edPlatz = h('div', { class: 'py-editor' }), ersatz = h('div', { hidden: true, style: 'flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column' });
  const buehne = h('div', { class: 'py-buehne', hidden: true }), konsPlatz = h('div', { class: 'konsolenplatz' }), vars = h('div', { class: 'py-vars', hidden: true });
  const shellEin = h('input', { type: 'text', 'aria-label': 'Python-Shell', placeholder: 'Ausdruck auswerten', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), shell = h('form', { class: 'shell' }, h('span', { 'aria-hidden': 'true' }, '>>>'), shellEin);
  const laeuftNoch = h('div', { class: 'py-laeuft', role: 'status', hidden: true }, 'Das Programm läuft noch. Endet es nicht von selbst (Endlosschleife?), brich mit „Stopp“ ab.');
  const links = h('div', { class: 'py-links' }, reiter, edPlatz), rechts = h('div', { class: 'py-rechts' }, buehne, h('div', { class: 'py-aus' }, konsPlatz, laeuftNoch, vars, shell)), mitte = h('div', { class: 'py-mitte' }, links, rechts);
  el.append(h('div', { class: 'app' }, h('div', { class: 'leiste' }, start, /*[p-debug*/ debug, schritte, varKn, /*]*/ h('hr'), sicht, datei), mitte, ersatz));

  // ---------------------------------------------------------------- Editor
  /*[p-vervoll*/
  const taste = (name) => E.completionKeymap.find((k) => k.key === name).run;
  const uebernimm = (v) => taste('Enter')(v) || (taste('ArrowDown')(v) && taste('Enter')(v));
  /*]*/
  /** Einrückungen mit Tabulatoren in Leerzeichen umwandeln, so breit, wie der Editor sie zeigt (Strg+Z holt es zurück) */
  function wandleTabs() {
    const changes = [];
    for (let i = 1; i <= editor.state.doc.lines; i++) {
      const l = editor.state.doc.line(i), ein = l.text.match(/^[ \t]*/)[0]; if (!ein.includes('\t')) continue;
      let breite = 0; for (const c of ein) breite += c === '\t' ? 4 - breite % 4 : 1;
      changes.push({ from: l.from, to: l.from + ein.length, insert: ' '.repeat(breite) });
    }
    if (!changes.length) return;
    editor.dispatch({ changes, userEvent: 'input' });
    melde('Die Einrückung besteht jetzt nur noch aus Leerzeichen. Drücke „Start“.');
  }
  const readonly = new E.Compartment();
  const editor = new E.EditorView({ parent: edPlatz });
  const erweiterungen = [
    mehrzeilig(E), punktFeld, zeilenFeld, readonly.of([]), E.lineNumbers(), E.history(), E.drawSelection(), E.indentOnInput(), E.bracketMatching(), E.closeBrackets(), /*[p-vervoll*/ E.autocompletion({ activateOnTyping: true, selectOnOpen: false, override: [vorschlaege] }), /*]*/ E.EditorView.clipboardInputFilter.of((t, st) => { const { from, to } = st.selection.main; return /\.py$/.test(imEditor ?? '') ? sauber(t, st.sliceDoc(0, from), st.sliceDoc(to)) : t; }), E.highlightActiveLine(), E.highlightActiveLineGutter(), E.highlightSelectionMatches(), E.indentUnit.of('    '), E.EditorState.tabSize.of(4), E.python(), E.syntaxHighlighting(FARBEN),
    /*[p-debug*/ E.gutter({ class: 'cm-haltepunkt', markers: (v) => v.state.field(punktFeld), initialSpacer: () => PUNKT, domEventHandlers: { mousedown(v, z) { v.dispatch({ effects: punktUm.of(z.from) }); punkteMerken(); return true; } } }), /*]*/
    E.keymap.of([...E.closeBracketsKeymap, ...E.defaultKeymap, ...E.searchKeymap, ...E.historyKeymap, /*[p-vervoll*/ ...E.completionKeymap, { key: 'Tab', run: uebernimm }, /*]*/ E.indentWithTab]),
    E.EditorView.contentAttributes.of({ 'aria-label': 'Quelltext', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
    E.EditorView.updateListener.of((u) => { if (u.docChanged && !still && imEditor !== null) { s.dateien[imEditor] = u.state.doc.toString(); punkteMerken(); ctx.geaendert(); } }),
  ];
  const neuerStand = (n) => { const doc = s.dateien[n] ?? ''; let st = E.EditorState.create({ doc, extensions: erweiterungen }); for (const z of s.haltepunkte?.[n] ?? []) if (z <= st.doc.lines) st = st.update({ effects: punktUm.of(st.doc.line(z).from) }).state; return st; };
  function punkteMerken(n = imEditor, st = editor.state) { if (n === null) return; const l = []; st.field(punktFeld).between(0, st.doc.length, (a) => { l.push(st.doc.lineAt(a).number); }); const alt = JSON.stringify(s.haltepunkte?.[n] ?? []); if (JSON.stringify(l) !== alt) { (s.haltepunkte ??= {})[n] = l; if (!l.length) delete s.haltepunkte[n]; ctx.geaendert(); runner?.setBreakpoints(s.haltepunkte); } }
  function oeffne(n, zeile = 0, klasse = 'fehlerzeile', spalte = 0) {
    if (imEditor !== null && s.dateien[imEditor] !== undefined) staende.set(imEditor, editor.state);
    s.offen = n; const datenbank = L.istDatenbank(s.dateien[n]), bild = datenbank || !L.istText(s.dateien[n]);
    if (!bild && (!staende.has(n) || staende.get(n).doc.toString() !== s.dateien[n])) staende.set(n, neuerStand(n));
    still = true; editor.setState(bild ? E.EditorState.create({ doc: datenbank ? `SQLite-Datenbank ${n}` /*[app-daten*/ + '\nAnsehen: „Datei“, „In der Datenbank-App öffnen“' /*]*/ : 'Bilddatei', extensions: [E.EditorState.readOnly.of(true)] }) : staende.get(n)); still = false; imEditor = bild ? null : n;
    if (zeile) { editor.dispatch({ effects: [zeigeZeile.of({ zeile, klasse, spalte }), E.EditorView.scrollIntoView(editor.state.doc.line(Math.min(zeile, editor.state.doc.lines)).from, { y: 'nearest', yMargin: 60 })] }); }
    zeichneReiter();
  }
  const markiere = (zeile, klasse) => { try { editor.dispatch({ effects: zeigeZeile.of(zeile ? { zeile, klasse } : null) }); } catch { /* Bilddatei */ } };
  function zeichneReiter() { reiter.replaceChildren(...Object.keys(s.dateien).map((n) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(n === s.offen), onclick: () => { auto = null; oeffne(n); ctx.geaendert(); } }, n)), h('button', { type: 'button', 'aria-label': 'Neue Datei', onclick: neueDatei }, '+')); zeigeReiter(reiter); }

  // ---------------------------------------------------------------- Dateien
  const nameFehler = (n, alt) => (!n ? 'Gib einen Dateinamen ein.' : /\s/.test(n) ? `Keine Leerzeichen im Dateinamen, nimm ${n.replace(/\s+/g, '_')}.` : !/^[\wÄÖÜäöüß./-]+$/.test(n) ? 'Im Dateinamen gehen nur Buchstaben, Ziffern, Punkt, Unterstrich und Bindestrich.' : n !== alt && n in s.dateien ? 'Diese Datei gibt es schon.' : '');
  async function neueDatei() { const voll = (v) => { const t = v.trim(); return t && !t.includes('.') ? t + '.py' : t; }; const v = await eingabe('Neue Datei', 'Name', 'modul.py', { hilfe: 'Zum Beispiel konto.py für eine Klasse oder daten.csv für Daten.', pruefe: (w) => nameFehler(voll(w)) }); if (v === null) return; const n = voll(v); s.dateien[n] = ''; sicht.setze('code'); zeigeModus('code'); oeffne(n); ctx.geaendert(); editor.focus(); }
  async function umbenennen() { const alt = s.offen, voll = (v) => { const t = v.trim(); return t && /\.py$/.test(alt) && !t.split('/').at(-1).includes('.') ? t + '.py' : t; }; const v = await eingabe('Umbenennen', 'Neuer Name', alt, { pruefe: (w) => nameFehler(voll(w), alt) }), n = v === null ? alt : voll(v); if (n === alt) return; s.dateien = Object.fromEntries(Object.entries(s.dateien).map(([k, w]) => [k === alt ? n : k, w])); if (s.haltepunkte?.[alt]) { s.haltepunkte[n] = s.haltepunkte[alt]; delete s.haltepunkte[alt]; } if (s.gui?.datei === alt) s.gui.datei = n; staende.delete(alt); s.offen = n; oeffne(n); ctx.geaendert(); }
  async function loeschen() { const n = s.offen; if (!await frage('Datei löschen', `${n} wirklich löschen?`, 'Löschen')) return; if (modus !== 'code') { sicht.setze('code'); zeigeModus('code'); } delete s.dateien[n]; staende.delete(n); if (s.gui?.datei === n) delete s.gui; s.offen = Object.keys(s.dateien)[0]; oeffne(s.offen); ctx.geaendert(); }
  const masse = async (dateien) => Object.fromEntries((await Promise.all(Object.entries(dateien).filter(([, v]) => !L.istText(v)).map(([n, url]) => new Promise((r) => { const i = new Image(); i.onload = () => r([n, { url, width: i.naturalWidth, height: i.naturalHeight }]); i.onerror = () => r(null); i.src = url; })))).filter(Boolean));

  // ---------------------------------------------------------------- Ausführen
  const laeuft = () => ['running', 'waiting', 'paused'].includes(zustand);
  let laufHaupt = null, uhr = 0, seit = 0;
  /** Ans Ende der Konsole: Eingabefeld und Fehlerkasten sollen zu sehen sein, ein hoher Kasten von oben an */
  const zeigeUnten = () => requestAnimationFrame(() => {
    const sc = konsPlatz.querySelector('.nw-scroll'); if (!sc) return; sc.scrollTop = sc.scrollHeight;
    const k = sc.querySelector('.nw-error:not([hidden])'), ueber = k ? k.getBoundingClientRect().top - sc.getBoundingClientRect().top : 0; if (ueber < 0) sc.scrollTop += ueber;
  });
  /** Nach einigen Sekunden ohne Ende und ohne Bühne sagen, dass das Programm noch läuft */
  const stelleUhr = (z) => { clearTimeout(uhr); laeuftNoch.hidden = true; if (z === 'running') { seit = performance.now(); uhr = setTimeout(() => { if (zustand === 'running' && buehne.hidden) { laeuftNoch.hidden = false; zeigeUnten(); } }, 8000); } };
  function stoppe() {
    // Wer ein laufendes Programm abbricht, soll sehen, wo es gerade war
    const r = runner, wo = zustand === 'running' && performance.now() - seit > 2000 ? r.vm?.placeOf?.(r.task) : null;
    r.stop();
    const datei = wo?.file ?? laufHaupt;
    if (wo?.line && s.dateien[datei] !== undefined) { r.kons?.write(`Das Programm war gerade bei Zeile ${wo.line}${datei === laufHaupt ? '' : ` in ${datei}`}.\n`, 'info'); oeffne(datei, wo.line, 'steht'); zeigeUnten(); }
  }
  /** Den Fehlerkasten der Konsole ganz aus describeError füllen: Konsole, Shell und Prüfen sagen dasselbe */
  function fuelle(d, zeigeDatei) {
    const k = konsPlatz.querySelector('.nw-error'); if (!k) return;
    const zu = (text, f, zeile, mehr) => h('button', { type: 'button', onclick: () => zeigeDatei(f, zeile), ...mehr }, text);
    // Ein Klick auf die Überschrift setzt den Cursor an die Stelle des Fehlers
    const hin = () => { zeigeDatei(d.file, d.line, 'fehlerzeile', d.spalte); const l = editor.state.doc.line(Math.min(d.line, editor.state.doc.lines)); if (imEditor !== null) { editor.dispatch({ selection: { anchor: d.spalte ? Math.min(l.from + d.spalte - 1, l.to) : l.to } }); editor.focus(); } };
    k.querySelector('.nw-error-title').replaceChildren(d.line && s.dateien[d.file] !== undefined ? h('button', { type: 'button', onclick: hin }, d.title) : d.title);
    const [was, wo, zeile, tun] = d.knopf ?? [];
    k.querySelector('.nw-error-text').replaceChildren(d.text, d.knopf && s.dateien[wo] !== undefined ? zu(was, wo, zeile, { class: 'py-zur', ...(tun === 'tabs' ? { onclick: () => { zeigeDatei(wo, zeile); wandleTabs(); } } : {}) }) : '');
    k.querySelector('pre').textContent = d.traceback; k.dataset.line = String(d.line);
  }
  async function lauf(schrittweise) {
    if (laeuft()) runner.stop();
    if (modus !== 'code') { sicht.setze('code'); zeigeModus('code'); }
    // Nach einem Fehler oder Haltepunkt in einem Modul startet wieder das Programm, nicht das gerade gezeigte Modul.
    const zurueck = auto && s.offen === auto.zu && s.dateien[auto.haupt] !== undefined ? auto.haupt : null;
    const n = ++gestellt, haupt = zurueck ?? (/\.py$/.test(s.offen) ? s.offen : 'main.py'), code = s.dateien[haupt];
    laufHaupt = haupt;
    if (code === undefined) { melde('Öffne zuerst eine Python-Datei.', 'schlecht'); return; }
    if (!zurueck) auto = null;
    const zeigeDatei = (f, zeile, klasse, spalte) => { oeffne(f, zeile, klasse, spalte); auto = f === haupt ? null : { haupt, zu: f }; };
    for (const m of module) m.destroy?.(); module = []; buehne.replaceChildren(); konsPlatz.replaceChildren(); markiere(0); vorher = new Map();
    const dateien = L.laufDateien(s.dateien), dabei = L.beteiligt(s.dateien, haupt), alles = Object.values(dabei).join('\n'), tk = L.nutztTk(dabei), art = L.detectModules(alles).filter((x) => !tk || x !== 'pgzero'), bilder = await masse(s.dateien);
    try { await L.vorbereiten(dabei); } catch { melde('SQLite ließ sich nicht laden. Prüfe die Internetverbindung.', 'schlecht'); return; }
    if (n !== gestellt) return;
    const r = runner = L.macheRunner({});
    const kons = L.createConsole(konsPlatz, { lang: 'de', onSubmit: (t) => r.sendInput(t), onLineClick: (z, f) => { if (s.dateien[f] !== undefined) zeigeDatei(f, z); }, file: haupt }); kons.connect(r); r.kons = kons;
    if (haupt !== s.offen) kons.write(`${haupt} wird gestartet.\n`, 'info');
    const flaeche = tk || art.length > 0; buehne.hidden = !flaeche; requestAnimationFrame(() => { editor.scrollDOM.scrollLeft = 0; }); buehne.style.cssText = tk ? '' : 'display:block;padding:0;overflow:hidden;position:relative';
    const platz = () => { const p = h('div', { style: 'position:absolute;inset:0;overflow:auto' }); buehne.append(p); return p; };
    // Fehler in einer Ereignismethode: melden, das Fenster läuft weiter. Ein Takt mit after() darf die Konsole nicht fluten:
    // Derselbe Fehler erscheint erst wieder, wenn er eine Weile nicht vorkam, und nur beim ersten Mal wird hingesprungen.
    const zuletzt = new Map();
    const fehler = (x) => {
      const e = x?.scriptError; if (!e || r !== runner) return;
      const d = e.toJSON?.() ?? e, k = `${d.kind}|${d.code}|${d.file}|${d.line}`, vorher = zuletzt.get(k), jetzt = performance.now(); zuletzt.set(k, jetzt);
      if (jetzt - vorher < 1500) return;
      kons.write('Fehler in einer Ereignismethode, das Fenster läuft weiter.\n', 'info'); kons.showError(d, { source: code, files: dateien, file: haupt, lang: 'de' }); zeigeFehler(d, vorher === undefined);
    };
    if (tk) r.use(macheTk(buehne, { bilder, hinweis: (t) => kons.write(t + '\n', 'info'), fehler }));
    for (const a of art) { const m = { turtle: () => L.module.createTurtle(platz(), { lang: 'de', width: 700, height: 560 }), kara: () => L.module.createKara(platz(), { assets: L.BILDER }), pgzero: () => L.module.createPgzero(platz(), { lang: 'de', assets: [], images: bilder }), forms: () => L.module.createForms(platz(), { lang: 'de', images: bilder }), plot: () => L.module.createPlot(platz(), { lang: 'de' }) }[a]?.(); if (m) { r.use(m); module.push(m); } }
    if (schrittweise) r.use({ start: () => r.pause() });
    // Stille Fehler: einmal je Lauf, sobald das Programm fertig ist oder auf etwas wartet (mit Fenster gleich beim Start)
    let gesagt = false, ausgegeben = false;
    r.on('output', () => { ausgegeben = true; });
    /** Eigene Zeilen in der Konsole. Wartet das Programm auf eine Eingabe, bleibt deren Aufforderung unten beim Eingabefeld. */
    const sagEigen = (zeilen) => {
      if (!zeilen.length) return;
      const t = kons.text, rest = t.slice(t.lastIndexOf('\n') + 1), letzte = konsPlatz.querySelector('.nw-out')?.lastElementChild;
      const zurueck = rest && zustand === 'waiting' && letzte?.textContent.endsWith(rest) ? rest : '';
      if (zurueck) letzte.textContent = letzte.textContent.slice(0, -rest.length); else if (rest) kons.write('\n');
      for (const z of zeilen) kons.write(z + '\n', 'info');
      if (zurueck) kons.write(rest, letzte.dataset.kind);
    };
    const sagStilles = (z) => {
      if (z === 'done' && !ausgegeben && buehne.hidden) sagEigen([ohneAusgabe(haupt, code)]);
      if (gesagt || z === 'running' || z === 'paused') return; gesagt = true;
      sagEigen(stille(dabei).map((x) => `Hinweis${x.datei === haupt ? '' : ` in ${x.datei}`}, Zeile ${x.zeile}: ${x.text}`));
    };
    if (tk) sagStilles('start'); // ein offenes Fenster wird nie „fertig“
    r.on('state', (z, info) => { if (r !== runner) return; zustand = z; knoepfe(); stelleUhr(z); sagStilles(z); if (z === 'paused') { const f = info?.file ?? haupt; if (s.dateien[f] !== undefined) { if (f !== s.offen) zeigeDatei(f, info.line, 'steht'); else { markiere(info.line, 'steht'); editor.dispatch({ effects: E.EditorView.scrollIntoView(editor.state.doc.line(Math.min(info.line, editor.state.doc.lines)).from, { y: 'nearest', yMargin: 60 }) }); } } } else if (z !== 'error') markiere(0); if (z !== 'running') { variablen(); zeigeUnten(); } });
    /** Den Fehlerkasten füllen und zur Fehlerzeile springen */
    const zeigeFehler = (e, springen = true) => {
      const d = L.describeError(e, { source: code, files: dateien, file: haupt }); fuelle(d, zeigeDatei);
      // Bei einem Schreibfehler läuft nichts: Die leere Bühne nähme nur den Platz für die Meldung
      if (d.file === haupt && /^(SyntaxError|IndentationError|TabError)$/.test(d.kind)) buehne.hidden = true;
      if (springen && d.line && s.dateien[d.file] !== undefined) zeigeDatei(d.file, d.line, 'fehlerzeile', d.spalte); zeigeUnten();
    };
    r.on('error', (e) => zeigeFehler(e));
    r.on('file', (p, t) => { if (p === '.fenster.py') return; if (t === null) { if (Object.keys(s.dateien).length > 1) { delete s.dateien[p]; staende.delete(p); if (s.offen === p) oeffne(Object.keys(s.dateien)[0]); } } else { s.dateien[p] = t; if (s.offen === p) oeffne(p); else staende.delete(p); } zeichneReiter(); ctx.geaendert(); });
    await r.run(code, { files: dateien, file: haupt, breakpoints: /*[p-debug*/ s.haltepunkte ?? /*]*/ {}, debug: schrittweise });
  }
  function knoepfe() {
    const an = laeuft(); start.replaceChildren(...knopf(an ? 'stopp' : 'play', an ? 'Stopp' : 'Start').childNodes); schritte.hidden = zustand !== 'paused'; schritte.style.display = zustand === 'paused' ? 'contents' : 'none'; debug.hidden = zustand === 'paused';
    shell.hidden = zustand === 'running' || zustand === 'waiting'; varKn.setAttribute('aria-pressed', String(zeigeVars || zustand === 'paused'));
  }
  const aufgeklappt = new Map(); // Objekte in der Tabelle: Schlüssel → offen (self ist von selbst offen)
  function variablen(nurKlappen) {
    knoepfe(); const da = zeigeVars || zustand === 'paused'; vars.hidden = !da; if (!da) return;
    const i = runner?.inspect?.(); if (!i) { vars.replaceChildren(h('table', {}, h('tr', {}, h('th', {}, 'Name'), h('th', {}, 'Wert'), h('th', {}, 'Typ')))); return; }
    const karaDa = new Set(['_', '__a', '__b']), fremd = L.importiert(runner), glob = i.globals.filter((v) => !karaDa.has(v.name) && !fremd.has(v.name)), lokal = [...i.args, ...i.locals], jetzt = new Map(), ort = i.frames.at(-1)?.name;
    /** Eine Variable, darunter auf Wunsch die Attribute ihres Objekts (self.stand …). */
    const zeile = (g, wertVon, vor = '', tiefe = 0) => (v) => {
      const k = g + v.name, name = vor + v.name; jetzt.set(k, v.value);
      const teile = /*[p-debug*/ tiefe < 3 && v.type !== 'type' ? L.attribute(runner, wertVon(v)) : /*]*/ null;
      const auf = !!teile && (aufgeklappt.get(k) ?? v.name === 'self');
      const klappe = teile && h('button', { type: 'button', class: 'klappe', 'aria-expanded': String(auf), title: auf ? 'Attribute verbergen' : 'Attribute zeigen', onclick: () => { aufgeklappt.set(k, !auf); variablen(true); } }, auf ? '▾' : '▸');
      const neu = vorher.size && vorher.get(k) !== v.value && (!tiefe || vorher.has(k));
      return [h('tr', { class: neu ? 'neu' : '' }, h('td', tiefe ? { style: `padding-left:${8 + tiefe * 14}px` } : {}, klappe, name), h('td', {}, v.value), h('td', {}, v.type)), auf ? teile.map(zeile(k + '.', (a) => a.wert, name + '.', tiefe + 1)) : []];
    };
    const kopf = (t) => h('tr', {}, h('th', {}, t), h('th', {}, 'Wert'), h('th', {}, 'Typ'));
    const lokale = /*[p-debug*/ L.rahmen(runner) ?? /*]*/ null;
    vars.replaceChildren(h('table', {}, lokal.length ? [kopf(`in ${ort}()`), lokal.map(zeile(ort + '.', (v) => lokale?.get(v.name)))] : [], kopf(lokal.length ? 'global' : 'Name'), glob.map(zeile('', (v) => runner.vm.globals.get(v.name))))); if (!nurKlappen) vorher = jetzt;
  }
  // ---------------------------------------------------------------- Shell
  const alt = []; let wo = 0;
  shell.addEventListener('submit', async (e) => {
    e.preventDefault(); const t = shellEin.value; if (!t.trim()) return; alt.push(t); wo = alt.length; shellEin.value = '';
    if (!runner?.vm) { const r = runner = L.macheRunner({}); konsPlatz.replaceChildren(); r.kons = L.createConsole(konsPlatz, { lang: 'de' }); r.kons.connect(r); await r.run('pass', { files: L.laufDateien(s.dateien) }); }
    const k = runner.kons, d = k.text; k.write((d && !d.endsWith('\n') ? '\n' : '') + '>>> ' + t + '\n', 'input'); const r = L.shell(runner, t, s.dateien, laufHaupt ?? (/\.py$/.test(s.offen) ? s.offen : 'main.py')); if (r.fehler) k.write(r.fehler + '\n', 'err'); else if (r.text) k.write(r.text + '\n'); variablen();
    // Die Antwort steht über einem alten Fehlerkasten: bis dorthin rollen
    requestAnimationFrame(() => { const sc = konsPlatz.querySelector('.nw-scroll'), aus = sc?.querySelector('.nw-out'); if (aus) sc.scrollTop += aus.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom; });
  });
  shellEin.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' && wo > 0) { shellEin.value = alt[--wo]; e.preventDefault(); } else if (e.key === 'ArrowDown') { shellEin.value = alt[++wo] ?? ''; wo = Math.min(wo, alt.length); } });

  // ---------------------------------------------------------------- Ansichten
  function zeigeModus(m) {
    designer?.abschliessen(); // angefangene Eingaben im Designer zuerst übernehmen
    modus = m; mitte.hidden = m !== 'code'; mitte.style.display = m === 'code' ? '' : 'none'; ersatz.hidden = m === 'code'; ersatz.style.display = m === 'code' ? 'none' : 'flex'; ersatz.replaceChildren(); designer = null;
    if (m === 'code') { oeffne(s.offen); return; }
    /*[p-gui*/ if (m === 'gui') {
      if (!s.gui) { s.gui = neuesGui(); s.gui.datei = (s.dateien['main.py'] ?? '').trim() ? neueGuiDatei() : 'main.py'; schreibGui(); }
      else { // von Hand umbenannte Klasse übernehmen; fehlende Markierungen gleich melden
        const code = s.dateien[s.gui.datei] ?? ''; if (hatMarken(code)) s.gui.klasse = fensterklasse(code)?.name ?? s.gui.klasse; else if (code.trim()) schreibGui();
        zuletzt = blockFuer(s.gui); if (blockIn(code) === zuletzt) erzeugt.add(zuletzt);
      }
      const stand = s; // wird inzwischen ein anderer Stand geladen, schreibt dieser Designer nichts mehr
      designer = macheDesigner(ersatz, { holen: () => stand.gui, geaendert: (aendere) => s === stand && schreibGui(aendere), quelltext: () => stand.dateien[stand.gui.datei] ?? '', zumCode: (name, trotzdem) => s === stand && zumCode(name, trotzdem), neuZeichnen: () => { if (s === stand && modus === 'gui') zeigeModus('gui'); } });
      return;
    } /*]*/
    const code = L.ohneRest(s.dateien[s.offen] ?? ''); let inhalt, stelle = null;
    try { /*[p-ablauf*/ if (m === 'ablauf') inhalt = struktogramm(code); /*]*/ /*[p-klassen*/ if (m === 'klassen') inhalt = klassendiagramm(code); /*]*/ } catch (e) { const d = e.code ? L.describeError(e.toJSON?.() ?? e, { source: code, file: s.offen }) : { title: 'Fehler', text: String(e.message) }; inhalt = `<p>Das Diagramm entsteht aus dem Quelltext, und der hat noch einen Fehler.</p><p><strong>${esc(d.title)}</strong> ${esc(d.text)}</p>`; if (d.line) stelle = d; }
    const leerText = m === 'ablauf' ? 'In dieser Datei steht noch kein Programm.' : 'In dieser Datei gibt es keine Klasse.';
    ersatz.append(h('div', { class: 'stg', html: (inhalt || `<p>${leerText}</p>`) }));
    if (stelle) { const n = s.offen, d = stelle; ersatz.firstChild.append(h('button', { type: 'button', class: 'py-zur', onclick: () => { sicht.setze('code'); zeigeModus('code'); oeffne(n, d.line, 'fehlerzeile', d.spalte); } }, `Zeile ${d.line} im Code zeigen`)); }
  }
  /*[p-gui*/
  function neueGuiDatei() { let n = 'fenster.py'; for (let i = 2; n in s.dateien; i++) n = `fenster${i}.py`; return n; }
  /** Datei von außen ändern: als Änderung im Editor, damit „Rückgängig“ (Strg+Z) sie kennt. */
  function schreibDatei(n, neu) {
    neu = neu.replace(/\r\n?/g, '\n');
    if (s.dateien[n] === undefined) { s.dateien[n] = neu; staende.delete(n); return; }
    const offen = n === imEditor; let st = offen ? editor.state : staende.get(n);
    if (!offen && st?.doc.toString() !== s.dateien[n].replace(/\r\n?/g, '\n')) st = neuerStand(n);
    const vor = st.doc.toString(); s.dateien[n] = neu;
    let a = 0; while (a < vor.length && vor[a] === neu[a]) a++;
    let b = 0; while (b < vor.length - a && b < neu.length - a && vor[vor.length - 1 - b] === neu[neu.length - 1 - b]) b++;
    const tr = st.update({ changes: { from: a, to: vor.length - b, insert: neu.slice(a, neu.length - b) } });
    if (offen) { still = true; editor.dispatch(tr); still = false; } else staende.set(n, tr.state);
    punkteMerken(n, tr.state);
  }
  /** Hat jemand zwischen den Markierungszeilen selbst etwas geändert? (Ein mit Strg+Z zurückgeholter Stand des Designers zählt nicht.) */
  const vonHand = (code) => { const b = blockIn(code); return b !== null && !erzeugt.has(b); };
  /** Entwurf in den Quelltext schreiben. Eigener Code ohne die Markierungen wird nicht angefasst (dann false). */
  function schreibGui(aendere) {
    const g = s.gui; g.datei ??= 'main.py'; const code = s.dateien[g.datei] ?? '';
    if (code.trim() && !hatMarken(code)) {
      melde(`In ${g.datei} fehlen die Markierungszeilen des GUI-Designers oder sie stehen nicht mehr in __init__. Deshalb ändert er dort nichts.`, 'schlecht', ['In neue Datei schreiben', () => { if (s.gui !== g) return; g.datei = neueGuiDatei(); schreibGui(); if (modus === 'code') oeffne(g.datei); }]);
      return false;
    }
    // Was der Designer dort zuletzt geschrieben hat; ein mit Strg+Z zurückgeholter Stand von ihm gilt genauso
    const war = blockIn(code), alt = erzeugt.has(war) ? war : zuletzt, frueher = aendere ? aendere(alt) : alt, vorher = aendere ? aendere(code) : code;
    const { eigen, geaendert } = vonHandIm(vorher, frueher, blockFuer(g));
    schreibDatei(g.datei, guiCode(g, vorher, frueher)); zuletzt = blockFuer(g); erzeugt.add(zuletzt);
    if (modus === 'gui') s.offen = g.datei;
    zeichneReiter(); ctx.geaendert();
    const hinweis = [eigen.length && 'Deine Zeilen aus dem Designer-Teil stehen jetzt unter „# GUI-Designer: Ende“.', geaendert && 'Der Designer hat den Teil zwischen den Markierungszeilen neu geschrieben, auch deine Änderungen dort. Im Code holt Strg+Z sie zurück.'].filter(Boolean).join(' ');
    if (hinweis) melde(hinweis, 'schlecht');
    return hinweis || true; // false: nichts geschrieben
  }
  /** Aus dem Designer in die Methode springen; steht dort nur „pass“, ist es markiert und Tippen ersetzt es. */
  function zumCode(name, trotzdem) {
    const bisher = s.dateien[s.gui.datei] ?? '';
    // Selbst Geändertes zwischen den Markierungen: nur springen, wenn dort nichts mehr fehlt
    if (!trotzdem && vonHand(bisher)) { if (!fensterklasse(bisher)?.methoden.has(name) || (name !== '__init__' && !new RegExp(`(?<![\\wÄÖÜäöüß])self\\.${name}(?![\\wÄÖÜäöüß])`).test(bisher))) return 'eigen'; }
    else if (!schreibGui()) return false;
    const datei = s.gui.datei, z = fensterklasse(s.dateien[datei])?.methoden.get(name);
    sicht.setze('code'); zeigeModus('code'); oeffne(datei);
    if (z !== undefined) {
      const doc = editor.state.doc; let i = z + 1;
      if (name === '__init__') { while (i < doc.lines && !doc.line(i).text.includes('# GUI-Designer: Ende')) i++; neueZeile(i); } // hinter den Bauplan
      else {
        while (i < doc.lines && !/:\s*(pass\s*)?(#.*)?$/.test(doc.line(i).text)) i++;
        if (!/:\s*pass\s*(#.*)?$/.test(doc.line(i).text)) {
          const a = anweisung(z + 1, i);
          if (a.nach) { const l = doc.line(a.nach), ein = doc.line(z + 1).text.match(/^\s*/)[0] + '    '; editor.dispatch({ changes: { from: l.to, insert: '\n' + ein }, selection: { anchor: l.to + 1 + ein.length }, effects: E.EditorView.scrollIntoView(l.to, { y: 'center' }) }); editor.focus(); return true; }
          i = a.zeile;
        }
        const l = doc.line(i), m = l.text.match(/^(\s*|.*:\s*)pass(?=\s*(#.*)?$)/);
        editor.dispatch({ selection: m ? { anchor: l.from + m[1].length, head: l.from + m[0].length } : { anchor: l.from + nurCode(l.text).trimEnd().length }, effects: E.EditorView.scrollIntoView(l.from, { y: 'center' }) });
      }
    }
    editor.focus(); return true;
  }
  /** Die erste Zeile mit einer Anweisung hinter der Kopfzeile „kopf“ der Methode aus Zeile „def“: { zeile }.
   *  Stehen dort nur Kommentare oder ein Docstring: { nach: letzte Zeile davon }. */
  function anweisung(def, kopf) {
    const doc = editor.state.doc, tief = (t) => t.match(/^\s*/)[0].length, ein = tief(doc.line(def).text);
    let letzte = kopf;
    for (let j = kopf + 1; j <= doc.lines; j++) {
      const t = doc.line(j).text, kurz = t.trim(), q = kurz.match(/^("""|''')/)?.[1];
      if (!kurz) continue;
      if (tief(t) <= ein) break;
      if (q) { if (!(kurz.length > 5 && kurz.endsWith(q))) do j++; while (j < doc.lines && !doc.line(j).text.includes(q)); letzte = Math.min(j, doc.lines); } else if (kurz.startsWith('#')) letzte = j; else return { zeile: j };
    }
    return { nach: letzte };
  }
  /** Cursor auf eine eigene, eingerückte Zeile am Ende von __init__, ab der Zeile „ab“ gesucht; sie entsteht bei Bedarf.
   *  Am Ende der Markierungszeile würde Getipptes zum Kommentar. */
  function neueZeile(ab) {
    const doc = editor.state.doc, j = endeVonInit(doc.toString(), ab - 1) + 1;
    const letzte = doc.line(j), danach = j < doc.lines ? doc.line(j + 1) : null;
    const ein = /^\s*[^\s#].*:\s*(#.*)?$/.test(letzte.text) ? letzte.text.match(/^\s*/)[0] + '    ' : '        ';
    const da = !!danach && /^\s+$/.test(danach.text), ort = (da ? danach.from : letzte.to + 1) + ein.length;
    editor.dispatch({ changes: da ? (danach.text === ein ? [] : { from: danach.from, to: danach.to, insert: ein }) : { from: letzte.to, insert: '\n' + ein }, selection: { anchor: ort }, effects: E.EditorView.scrollIntoView(ort, { y: 'center' }) });
  }
  /*]*/
  const tasten = (e) => { if (!el.isConnected || !el.offsetParent) return; if (e.key === 'F5') { e.preventDefault(); /*[p-debug*/ if (e.ctrlKey) lauf(true); else /*]*/ if (e.shiftKey || zustand !== 'paused') lauf(false); else runner.continue(); } if (zustand === 'paused' && ['F6', 'F7', 'F8'].includes(e.key)) { e.preventDefault(); if (e.key === 'F6') runner.step('over'); else if (e.key === 'F7') runner.step('into'); else runner.continue(); } };
  window.addEventListener('keydown', tasten);

  /** Für das PDF: Ausgabe und Bild des letzten Laufs. Zeichenflächen werden zu Bildern, Fenster zu einer Kopie. */
  function aktuell() {
    const text = runner?.kons?.text ?? ''; if (buehne.hidden || !buehne.childElementCount) return { text };
    const k = buehne.cloneNode(true), alt = buehne.querySelectorAll('canvas, input, textarea, select');
    k.querySelectorAll('canvas, input, textarea, select').forEach((e, i) => { const o = alt[i]; if (o.tagName === 'CANVAS') { try { e.replaceWith(h('img', { src: o.toDataURL(), alt: 'Zeichnung', style: o.style.cssText, width: o.clientWidth || o.width })); } catch { e.remove(); } } else if (o.type === 'checkbox' || o.type === 'radio') e.toggleAttribute('checked', o.checked); else if (o.tagName === 'TEXTAREA') e.textContent = o.value; else if (o.tagName === 'SELECT') [...e.options].forEach((x, j) => x.toggleAttribute('selected', j === o.selectedIndex)); else e.setAttribute('value', o.value); });
    for (const e of k.querySelectorAll('[id]')) e.removeAttribute('id');
    return { text, bild: `<div class="b-buehne" style="${esc(buehne.style.cssText)};width:${buehne.clientWidth}px;height:${buehne.clientHeight}px">${k.innerHTML}</div>` };
  }
  const api = {
    aktuell, holen: () => s,
    zeigeStelle({ datei, zeile }) { if (s.dateien[datei] === undefined) return; if (modus !== 'code') { sicht.setze('code'); zeigeModus('code'); } oeffne(datei, zeile); ctx.geaendert(); },
    setzen(n) { if (laeuft()) runner.stop(); runner = null; zustand = 'idle'; laufHaupt = null; stelleUhr('idle'); gestellt++; for (const m of module) m.destroy?.(); module = []; s = { ...leer(), ...structuredClone(n) }; if (!Object.keys(s.dateien).length) s.dateien = { 'main.py': '' }; if (s.dateien[s.offen] === undefined) s.offen = Object.keys(s.dateien)[0]; staende.clear(); imEditor = null; auto = null; aufgeklappt.clear(); buehne.replaceChildren(); buehne.hidden = true; konsPlatz.replaceChildren(); sicht.setze('code'); zeigeModus('code'); variablen(); },
    weg() { clearTimeout(uhr); if (laeuft()) runner.stop(); window.removeEventListener('keydown', tasten); for (const m of module) m.destroy?.(); editor.destroy(); },
  };
  return api;
}
