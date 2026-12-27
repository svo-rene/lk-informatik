// Oberfläche der Python-Umgebung: Editor, Debugger, Konsole, Shell, Bühne, GUI-Designer und Diagramme.
import * as E from '../../vendor/editor.js';
import { h, knopf, menue, melde, eingabe, frage, esc, schalterreihe, speicher, mehrzeilig } from '../../js/kern.js';
import * as L from './lauf.js';
import { macheTk } from './tk.js';
/*[p-gui*/ import { macheDesigner, neuesGui, guiCode, benenneUm } from './designer.js'; /*]*/
/*[p-ablauf*/ import { struktogramm } from './diagramme.js'; /*]*/
/*[p-klassen*/ import { klassendiagramm } from './diagramme.js'; /*]*/
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/

const leer = () => ({ dateien: { 'main.py': '' }, offen: 'main.py' });
const vonBeispiel = ([, d, gui]) => { const s = { dateien: { ...d }, offen: 'main.py' }; /*[p-gui*/ if (gui) { s.gui = structuredClone(gui); s.dateien['main.py'] = guiCode(s.gui); } /*]*/ return s; };
export default { leer, /*[beispiele*/ anfang: () => vonBeispiel(BEISPIELE[1]), /*]*/ bild: (s) => `<pre class="codebild">${esc((s.dateien?.[s.offen] ?? s.dateien?.['main.py'] ?? '').split('\n').slice(0, 24).join('\n'))}</pre>`, /*[pruefen*/ pruefe: (s, spec) => L.pruefe({ ...leer(), ...s }, spec), /*]*/ mount };

const T = E.tags, FARBEN = E.HighlightStyle.define([
  { tag: [T.keyword, T.operatorKeyword, T.controlKeyword, T.definitionKeyword, T.moduleKeyword], color: 'light-dark(#8a1fa8, #e39bff)', fontWeight: '600' }, { tag: [T.string, T.special(T.string)], color: 'light-dark(#0a6b34, #86e0a5)' }, { tag: [T.number, T.bool, T.null], color: 'light-dark(#b04a00, #ffb37a)' },
  { tag: T.comment, color: 'light-dark(#66707e, #97a1b0)', fontStyle: 'italic' }, { tag: [T.function(T.definition(T.variableName)), T.definition(T.className), T.className], color: 'light-dark(#1b45c8, #9db6ff)', fontWeight: '600' }, { tag: [T.function(T.variableName), T.standard(T.variableName)], color: 'light-dark(#1b45c8, #9db6ff)' }, { tag: T.self, color: 'light-dark(#8a1fa8, #e39bff)' },
]);
const punktUm = E.StateEffect.define(), zeigeZeile = E.StateEffect.define();
class Punkt extends E.GutterMarker { toDOM() { return h('i'); } }
const PUNKT = new Punkt();
const punktFeld = E.StateField.define({ create: () => E.RangeSet.empty, update(s, tr) { s = s.map(tr.changes); for (const e of tr.effects) if (e.is(punktUm)) { let da = false; s.between(e.value, e.value, () => { da = true; }); s = da ? s.update({ filter: (a) => a !== e.value }) : s.update({ add: [PUNKT.range(e.value)] }); } return s; } });
const zeilenFeld = E.StateField.define({ create: () => E.Decoration.none, update(d, tr) { d = tr.docChanged ? E.Decoration.none : d; for (const e of tr.effects) if (e.is(zeigeZeile)) { const { zeile, klasse } = e.value ?? {}; d = zeile > 0 && zeile <= tr.state.doc.lines ? E.Decoration.set([E.Decoration.line({ class: klasse }).range(tr.state.doc.line(zeile).from)]) : E.Decoration.none; } return d; }, provide: (f) => E.EditorView.decorations.from(f) });

function mount(el, ctx) {
  let s = leer(), runner = null, zustand = 'idle', modus = 'code', designer = null, module = [], vorher = new Map(), still = false, zeigeVars = speicher.lies('python.vars', false), gestellt = 0;
  const staende = new Map();
  const start = knopf('play', 'Start', () => (laeuft() ? runner.stop() : lauf(false)), { titel: 'Programm starten (F5)' }), debug = knopf('kaefer', 'Debug', () => lauf(true), { klasse: 'still knapp', titel: 'Debug: schrittweise ausführen (Strg+F5)' });
  const schritte = h('span', { hidden: true, style: 'display:contents' }, knopf('drueber', 'Schritt darüber (F6)', () => runner.step('over'), { nurSymbol: true }), knopf('hinein', 'Schritt hinein (F7)', () => runner.step('into'), { nurSymbol: true }), knopf('hinaus', 'Schritt heraus', () => runner.step('out'), { nurSymbol: true }), knopf('vor', 'Weiter bis zum nächsten Haltepunkt (F8)', () => runner.continue(), { nurSymbol: true }));
  const varKn = knopf('tabelle', 'Variablen', () => { zeigeVars = !zeigeVars; speicher.schreibe('python.vars', zeigeVars); variablen(); }, { klasse: 'still knapp', titel: 'Variablen zeigen' });
  const sicht = schalterreihe([['code', 'Code'], /*[p-gui*/ ['gui', 'GUI'], /*]*/ /*[p-ablauf*/ ['ablauf', 'Struktogramm'], /*]*/ /*[p-klassen*/ ['klassen', 'Klassen'] /*]*/], 'code', (m) => zeigeModus(m), { name: 'Ansicht' });
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [['plus', 'Neue Datei', neueDatei], /*[oeffnen*/ ['oeffnen', 'Öffnen', ctx.dateiOeffnen], /*]*/ ['laden', 'Speichern', ctx.dateiSpeichern], /*[app-daten*/ ...(L.istDatenbank(s.dateien[s.offen]) ? [['tabelle', 'In der Datenbank-App öffnen', () => { const n = s.offen, db = s.dateien[n].split(',')[1]; ctx.oeffne('daten', { name: n.split('/').at(-1).replace(/\.\w+$/, ''), sql: '', db }, n); }]] : []), /*]*/ '-', ['stift', 'Umbenennen', umbenennen], ['weg', 'Datei löschen', loeschen, { disabled: Object.keys(s.dateien).length < 2 }], /*[beispiele*/ { titel: 'Beispiele' }, ...BEISPIELE.filter((b) => /*[p-gui*/ true || /*]*/ !b[2]).map((b) => [null, b[0], () => { const alt = structuredClone(api.holen()); api.setzen(vonBeispiel(b)); ctx.geaendert(); if (b[2]) { sicht.setze('gui'); zeigeModus('gui'); } melde(`„${b[0]}“ geöffnet.`, '', ['Rückgängig', () => { api.setzen(alt); ctx.geaendert(); }]); }]) /*]*/]), { klasse: 'still weit', titel: 'Datei' });
  const reiter = h('div', { class: 'dateireiter', role: 'tablist' }), edPlatz = h('div', { class: 'py-editor' }), ersatz = h('div', { hidden: true, style: 'flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column' });
  const buehne = h('div', { class: 'py-buehne', hidden: true }), konsPlatz = h('div', { class: 'konsolenplatz' }), vars = h('div', { class: 'py-vars', hidden: true });
  const shellEin = h('input', { type: 'text', 'aria-label': 'Python-Shell', placeholder: 'Ausdruck auswerten', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), shell = h('form', { class: 'shell' }, h('span', { 'aria-hidden': 'true' }, '>>>'), shellEin);
  const links = h('div', { class: 'py-links' }, reiter, edPlatz), rechts = h('div', { class: 'py-rechts' }, buehne, h('div', { class: 'py-aus' }, konsPlatz, vars, shell)), mitte = h('div', { class: 'py-mitte' }, links, rechts);
  el.append(h('div', { class: 'app' }, h('div', { class: 'leiste' }, start, /*[p-debug*/ debug, schritte, varKn, /*]*/ h('hr'), sicht, datei), mitte, ersatz));

  // ---------------------------------------------------------------- Editor
  const readonly = new E.Compartment();
  const editor = new E.EditorView({ parent: edPlatz });
  const erweiterungen = [
    mehrzeilig(E), punktFeld, zeilenFeld, readonly.of([]), E.lineNumbers(), E.history(), E.drawSelection(), E.indentOnInput(), E.bracketMatching(), E.closeBrackets(), /*[p-vervoll*/ E.autocompletion({ activateOnTyping: true }), /*]*/ E.highlightActiveLine(), E.highlightActiveLineGutter(), E.highlightSelectionMatches(), E.indentUnit.of('    '), E.EditorState.tabSize.of(4), E.python(), E.syntaxHighlighting(FARBEN),
    /*[p-debug*/ E.gutter({ class: 'cm-haltepunkt', markers: (v) => v.state.field(punktFeld), initialSpacer: () => PUNKT, domEventHandlers: { mousedown(v, z) { v.dispatch({ effects: punktUm.of(z.from) }); punkteMerken(); return true; } } }), /*]*/
    E.keymap.of([...E.closeBracketsKeymap, ...E.defaultKeymap, ...E.searchKeymap, ...E.historyKeymap, /*[p-vervoll*/ ...E.completionKeymap, /*]*/ E.indentWithTab]),
    E.EditorView.contentAttributes.of({ 'aria-label': 'Quelltext', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
    E.EditorView.updateListener.of((u) => { if (u.docChanged && !still) { s.dateien[s.offen] = u.state.doc.toString(); punkteMerken(); ctx.geaendert(); } }),
  ];
  const neuerStand = (n) => { const doc = s.dateien[n] ?? ''; let st = E.EditorState.create({ doc, extensions: erweiterungen }); for (const z of s.haltepunkte?.[n] ?? []) if (z <= st.doc.lines) st = st.update({ effects: punktUm.of(st.doc.line(z).from) }).state; return st; };
  function punkteMerken() { const l = []; editor.state.field(punktFeld).between(0, editor.state.doc.length, (a) => { l.push(editor.state.doc.lineAt(a).number); }); const alt = JSON.stringify(s.haltepunkte?.[s.offen] ?? []); if (JSON.stringify(l) !== alt) { (s.haltepunkte ??= {})[s.offen] = l; if (!l.length) delete s.haltepunkte[s.offen]; ctx.geaendert(); runner?.setBreakpoints(s.haltepunkte); } }
  function oeffne(n, zeile = 0, klasse = 'fehlerzeile') {
    if (editor.state && s.offen !== n && s.dateien[s.offen] !== undefined) staende.set(s.offen, editor.state);
    s.offen = n; const datenbank = L.istDatenbank(s.dateien[n]), bild = datenbank || !L.istText(s.dateien[n]);
    if (!bild && (!staende.has(n) || staende.get(n).doc.toString() !== s.dateien[n])) staende.set(n, neuerStand(n));
    still = true; editor.setState(bild ? E.EditorState.create({ doc: datenbank ? `SQLite-Datenbank ${n}` /*[app-daten*/ + '\nAnsehen: „Datei“, „In der Datenbank-App öffnen“' /*]*/ : 'Bilddatei', extensions: [E.EditorState.readOnly.of(true)] }) : staende.get(n)); still = false;
    if (zeile) { editor.dispatch({ effects: [zeigeZeile.of({ zeile, klasse }), E.EditorView.scrollIntoView(editor.state.doc.line(Math.min(zeile, editor.state.doc.lines)).from, { y: 'nearest', yMargin: 60 })] }); }
    zeichneReiter();
  }
  const markiere = (zeile, klasse) => { try { editor.dispatch({ effects: zeigeZeile.of(zeile ? { zeile, klasse } : null) }); } catch { /* Bilddatei */ } };
  function zeichneReiter() { reiter.replaceChildren(...Object.keys(s.dateien).map((n) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(n === s.offen), onclick: () => { oeffne(n); ctx.geaendert(); } }, n)), h('button', { type: 'button', 'aria-label': 'Neue Datei', onclick: neueDatei }, '+')); }

  // ---------------------------------------------------------------- Dateien
  const frei = (n) => { if (!/^[\wÄÖÜäöüß./-]+$/.test(n) || n in s.dateien) { melde(n in s.dateien ? 'Diese Datei gibt es schon.' : 'Der Name darf nur Buchstaben, Ziffern, Punkt und Unterstrich enthalten.', 'schlecht'); return false; } return true; };
  async function neueDatei() { let n = await eingabe('Neue Datei', 'Name', 'modul.py', { hilfe: 'Zum Beispiel konto.py für eine Klasse oder daten.csv für Daten.' }); if (!n) return; if (!n.includes('.')) n += '.py'; if (!frei(n)) return; s.dateien[n] = ''; sicht.setze('code'); zeigeModus('code'); oeffne(n); ctx.geaendert(); editor.focus(); }
  async function umbenennen() { const alt = s.offen, n = await eingabe('Umbenennen', 'Neuer Name', alt); if (!n || n === alt || !frei(n)) return; s.dateien = Object.fromEntries(Object.entries(s.dateien).map(([k, v]) => [k === alt ? n : k, v])); if (s.haltepunkte?.[alt]) { s.haltepunkte[n] = s.haltepunkte[alt]; delete s.haltepunkte[alt]; } if (s.gui?.datei === alt) s.gui.datei = n; staende.delete(alt); s.offen = n; oeffne(n); ctx.geaendert(); }
  async function loeschen() { const n = s.offen; if (!await frage('Datei löschen', `${n} wirklich löschen?`, 'Löschen')) return; delete s.dateien[n]; staende.delete(n); if (s.gui?.datei === n) delete s.gui; s.offen = Object.keys(s.dateien)[0]; oeffne(s.offen); ctx.geaendert(); }
  const masse = async (dateien) => Object.fromEntries((await Promise.all(Object.entries(dateien).filter(([, v]) => !L.istText(v)).map(([n, url]) => new Promise((r) => { const i = new Image(); i.onload = () => r([n, { url, width: i.naturalWidth, height: i.naturalHeight }]); i.onerror = () => r(null); i.src = url; })))).filter(Boolean));

  // ---------------------------------------------------------------- Ausführen
  const laeuft = () => ['running', 'waiting', 'paused'].includes(zustand);
  async function lauf(schrittweise) {
    if (laeuft()) runner.stop();
    if (modus !== 'code') { sicht.setze('code'); zeigeModus('code'); }
    const n = ++gestellt, haupt = /\.py$/.test(s.offen) ? s.offen : 'main.py', code = s.dateien[haupt];
    if (code === undefined) { melde('Öffne zuerst eine Python-Datei.', 'schlecht'); return; }
    for (const m of module) m.destroy?.(); module = []; buehne.replaceChildren(); konsPlatz.replaceChildren(); markiere(0); vorher = new Map();
    const dateien = L.laufDateien(s.dateien), dabei = L.beteiligt(s.dateien, haupt), alles = Object.values(dabei).join('\n'), tk = L.nutztTk(dabei), art = L.detectModules(alles).filter((x) => !tk || x !== 'pgzero'), bilder = await masse(s.dateien);
    try { await L.vorbereiten(dabei); } catch { melde('SQLite ließ sich nicht laden. Prüfe die Internetverbindung.', 'schlecht'); return; }
    if (n !== gestellt) return;
    const r = runner = L.macheRunner({});
    const kons = L.createConsole(konsPlatz, { lang: 'de', onSubmit: (t) => r.sendInput(t), onLineClick: (z, f) => { if (s.dateien[f] !== undefined) oeffne(f, z); }, file: haupt }); kons.connect(r); r.kons = kons;
    const flaeche = tk || art.length > 0; buehne.hidden = !flaeche; requestAnimationFrame(() => { editor.scrollDOM.scrollLeft = 0; }); buehne.style.cssText = tk ? '' : 'display:block;padding:0;overflow:hidden;position:relative';
    const platz = () => { const p = h('div', { style: 'position:absolute;inset:0;overflow:auto' }); buehne.append(p); return p; };
    if (tk) r.use(macheTk(buehne, { bilder, hinweis: (t) => kons.write(t + '\n', 'info') }));
    for (const a of art) { const m = { turtle: () => L.module.createTurtle(platz(), { lang: 'de', width: 700, height: 560 }), kara: () => L.module.createKara(platz(), { assets: L.BILDER }), pgzero: () => L.module.createPgzero(platz(), { lang: 'de', assets: [], images: bilder }), forms: () => L.module.createForms(platz(), { lang: 'de', images: bilder }), plot: () => L.module.createPlot(platz(), { lang: 'de' }) }[a]?.(); if (m) { r.use(m); module.push(m); } }
    if (schrittweise) r.use({ start: () => r.pause() });
    r.on('state', (z, info) => { if (r !== runner) return; zustand = z; knoepfe(); if (z === 'paused') { const f = info?.file ?? haupt; if (s.dateien[f] !== undefined) { if (f !== s.offen) oeffne(f, info.line, 'steht'); else { markiere(info.line, 'steht'); editor.dispatch({ effects: E.EditorView.scrollIntoView(editor.state.doc.line(Math.min(info.line, editor.state.doc.lines)).from, { y: 'nearest', yMargin: 60 }) }); } } } else if (z !== 'error') markiere(0); if (z !== 'running') variablen(); });
    r.on('error', (e) => { const d = L.describeError(e, { source: code, files: dateien, file: haupt }); if (d.roh !== d.text) { const w = document.createTreeWalker(konsPlatz, NodeFilter.SHOW_TEXT); let k; while ((k = w.nextNode())) if (k.data.includes(d.roh)) k.data = k.data.replace(d.roh, d.text); } const f = d.trace?.findLast?.((t) => s.dateien[t.file] !== undefined && t.line) ?? d; const [zf, zl] = s.dateien[d.file] !== undefined ? [d.file, d.line] : [f.file, f.line]; if (zl && s.dateien[zf] !== undefined) oeffne(zf, zl); });
    r.on('file', (p, t) => { if (p === '.fenster.py') return; if (t === null) { if (Object.keys(s.dateien).length > 1) { delete s.dateien[p]; staende.delete(p); if (s.offen === p) oeffne(Object.keys(s.dateien)[0]); } } else { s.dateien[p] = t; if (s.offen === p) oeffne(p); else staende.delete(p); } zeichneReiter(); ctx.geaendert(); });
    await r.run(code, { files: dateien, file: haupt, breakpoints: /*[p-debug*/ s.haltepunkte ?? /*]*/ {}, debug: schrittweise });
  }
  function knoepfe() {
    const an = laeuft(); start.replaceChildren(...knopf(an ? 'stopp' : 'play', an ? 'Stopp' : 'Start').childNodes); schritte.hidden = zustand !== 'paused'; schritte.style.display = zustand === 'paused' ? 'contents' : 'none'; debug.hidden = zustand === 'paused';
    shell.hidden = zustand === 'running' || zustand === 'waiting'; varKn.setAttribute('aria-pressed', String(zeigeVars || zustand === 'paused'));
  }
  function variablen() {
    knoepfe(); const da = zeigeVars || zustand === 'paused'; vars.hidden = !da; if (!da) return;
    const i = runner?.inspect?.(); if (!i) { vars.replaceChildren(h('table', {}, h('tr', {}, h('th', {}, 'Name'), h('th', {}, 'Wert'), h('th', {}, 'Typ')))); return; }
    const karaDa = new Set(['_', '__a', '__b']), glob = i.globals.filter((v) => !karaDa.has(v.name)), lokal = [...i.args, ...i.locals], jetzt = new Map(), ort = i.frames.at(-1)?.name;
    const zeile = (g) => (v) => { const k = g + v.name; jetzt.set(k, v.value); return h('tr', { class: vorher.size && vorher.get(k) !== v.value ? 'neu' : '' }, h('td', {}, v.name), h('td', {}, v.value), h('td', {}, v.type)); };
    const kopf = (t) => h('tr', {}, h('th', {}, t), h('th', {}, 'Wert'), h('th', {}, 'Typ'));
    vars.replaceChildren(h('table', {}, ...(lokal.length ? [kopf(`in ${ort}()`), ...lokal.map(zeile(ort + '.'))] : []), kopf(lokal.length ? 'global' : 'Name'), ...glob.map(zeile('')))); vorher = jetzt;
  }
  // ---------------------------------------------------------------- Shell
  const alt = []; let wo = 0;
  shell.addEventListener('submit', async (e) => {
    e.preventDefault(); const t = shellEin.value; if (!t.trim()) return; alt.push(t); wo = alt.length; shellEin.value = '';
    if (!runner?.vm) { const r = runner = L.macheRunner({}); konsPlatz.replaceChildren(); r.kons = L.createConsole(konsPlatz, { lang: 'de' }); r.kons.connect(r); await r.run('pass', { files: L.laufDateien(s.dateien) }); }
    const k = runner.kons, d = k.text; k.write((d && !d.endsWith('\n') ? '\n' : '') + '>>> ' + t + '\n', 'input'); const r = L.shell(runner, t); if (r.fehler) k.write(r.fehler + '\n', 'err'); else if (r.text) k.write(r.text + '\n'); variablen();
    requestAnimationFrame(() => { const sc = konsPlatz.querySelector('.nw-scroll'); if (sc) sc.scrollTop = sc.scrollHeight; });
  });
  shellEin.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' && wo > 0) { shellEin.value = alt[--wo]; e.preventDefault(); } else if (e.key === 'ArrowDown') { shellEin.value = alt[++wo] ?? ''; wo = Math.min(wo, alt.length); } });

  // ---------------------------------------------------------------- Ansichten
  function zeigeModus(m) {
    modus = m; mitte.hidden = m !== 'code'; mitte.style.display = m === 'code' ? '' : 'none'; ersatz.hidden = m === 'code'; ersatz.style.display = m === 'code' ? 'none' : 'flex'; ersatz.replaceChildren(); designer = null;
    if (m === 'code') { oeffne(s.offen); return; }
    /*[p-gui*/ if (m === 'gui') {
      if (!s.gui) { s.gui = neuesGui(); let n = 'main.py'; if ((s.dateien[n] ?? '').trim()) { n = 'fenster.py'; for (let i = 2; n in s.dateien; i++) n = `fenster${i}.py`; } s.gui.datei = n; schreibGui(); }
      designer = macheDesigner(ersatz, { holen: () => s.gui, geaendert: schreibGui, umbenannt: (a, n) => { s.dateien[s.gui.datei] = benenneUm(s.dateien[s.gui.datei] ?? '', a, n); }, zumCode: (me) => { schreibGui(); sicht.setze('code'); zeigeModus('code'); const i = s.dateien[s.gui.datei].split('\n').findIndex((z) => z.includes(`def ${me}(`)); oeffne(s.gui.datei); if (i >= 0) { const l = editor.state.doc.line(Math.min(i + 2, editor.state.doc.lines)); editor.dispatch({ selection: { anchor: l.to }, effects: E.EditorView.scrollIntoView(l.from, { y: 'center' }) }); editor.focus(); } } });
      return;
    } /*]*/
    const code = s.dateien[s.offen] ?? ''; let inhalt;
    try { /*[p-ablauf*/ if (m === 'ablauf') inhalt = struktogramm(code); /*]*/ /*[p-klassen*/ if (m === 'klassen') inhalt = klassendiagramm(code); /*]*/ } catch (e) { const d = e.code ? L.describeError(e.toJSON?.() ?? e, { source: code }) : { title: 'Fehler', text: String(e.message) }; inhalt = `<p>Das Diagramm entsteht aus dem Quelltext, und der hat noch einen Fehler.</p><p><strong>${esc(d.title)}</strong> ${esc(d.text)}</p>`; }
    const leerText = m === 'ablauf' ? 'In dieser Datei steht noch kein Programm.' : 'In dieser Datei gibt es keine Klasse.';
    ersatz.append(h('div', { class: 'stg', html: (inhalt || `<p>${leerText}</p>`) }));
  }
  /*[p-gui*/ function schreibGui() { const g = s.gui; g.datei ??= 'main.py'; s.dateien[g.datei] = guiCode(g, s.dateien[g.datei] ?? ''); staende.delete(g.datei); s.offen = g.datei; zeichneReiter(); ctx.geaendert(); } /*]*/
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
    setzen(n) { if (laeuft()) runner.stop(); runner = null; zustand = 'idle'; gestellt++; for (const m of module) m.destroy?.(); module = []; s = { ...leer(), ...structuredClone(n) }; if (!Object.keys(s.dateien).length) s.dateien = { 'main.py': '' }; if (s.dateien[s.offen] === undefined) s.offen = Object.keys(s.dateien)[0]; staende.clear(); buehne.replaceChildren(); buehne.hidden = true; konsPlatz.replaceChildren(); sicht.setze('code'); zeigeModus('code'); variablen(); },
    weg() { if (laeuft()) runner.stop(); window.removeEventListener('keydown', tasten); for (const m of module) m.destroy?.(); editor.destroy(); },
  };
  return api;
}
