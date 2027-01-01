// Oberfläche der Datenbank-App: Struktur, Daten, SQL und Beziehungen einer SQLite-Datenbank.
import * as E from '../../vendor/editor.js';
import { h, knopf, menue, melde, meldeWeg, feldFehler, klartext, dialog, eingabe, frage, esc, klemme, schalterreihe, speichereDatei, waehleDatei, sym, mehrzeilig } from '../../js/kern.js';
import * as M from './modell.js';
import { offenerKommentar, vertippt } from './lexik.js';
/*[oeffnen*/ import { zahlStand, zahlHinweis } from './hinweise.js'; /*]*/
/*[d-bild*/ import * as Z from './zeichnen.js'; /*]*/
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/

const leer = () => ({ name: 'Datenbank', sql: '' });
const FARBEN = (() => { const T = E.tags; return E.HighlightStyle.define([{ tag: T.keyword, color: 'light-dark(#8a1c5b, #ff9ed2)', fontWeight: '600' }, { tag: [T.string, T.special(T.string)], color: 'light-dark(#0a6b34, #86e0a5)' }, { tag: [T.number, T.bool, T.null], color: 'light-dark(#b04a00, #ffb37a)' }, { tag: T.comment, color: 'light-dark(#66707e, #97a1b0)', fontStyle: 'italic' }, { tag: T.typeName, color: 'light-dark(#1b45c8, #9db6ff)' }]); })();
const TYPEN = ['INTEGER', 'TEXT', 'REAL', 'NUMERIC', 'DATE', 'BLOB'], SEITE = 200;
const saetze = (n) => `${n} ${n === 1 ? 'Datensatz' : 'Datensätze'}`;
const nameFehlt = (n) => (n.trim() ? '' : 'Gib einen Namen ein.');
const KOMMANDOS = 'SELECT INSERT UPDATE DELETE REPLACE CREATE DROP ALTER WITH PRAGMA EXPLAIN BEGIN COMMIT ROLLBACK VACUUM REINDEX VALUES END SAVEPOINT RELEASE ANALYZE SHOW DESCRIBE USE'.split(' ');
/** Beginnt der markierte Text wie ein Befehl (auch mit Tippfehler)? Sonst ist er nur ein markiertes Wort. */
const wieBefehl = (t) => { const w = (M.befehle(t)[0]?.rein.match(/^\s*(\p{L}+)/u)?.[1] ?? '').toUpperCase(); return KOMMANDOS.some((k) => k === w || (w.length > 3 && vertippt(w, k))); };
const anriss = (t) => { const e = t.replace(/\s+/g, ' ').trim(); return e.length > 40 ? `${e.slice(0, 40)}…` : e; };
/*[d-bauen*/ const BEIM_LOESCHEN = [['', 'verhindern (Vorgabe)'], ['CASCADE', 'mitlöschen (CASCADE)'], ['SET NULL', 'auf NULL setzen (SET NULL)']]; /*]*/
export default {
  leer, /*[beispiele*/ anfang: () => structuredClone(BEISPIELE[0]), /*]*/ /*[pruefen*/ pruefe: (s, spec) => M.pruefe(s, spec), /*]*/ mount,
  bild: (s) => [...(s.skript ?? '').matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?"?([\wÄÖÜäöüß]+)/gi)].map((m) => `<span>${esc(m[1])}</span>`).join('').replace(/^(.+)$/, '<div class="dbild">$1</div>'),
};

function mount(el, ctx) {
  let s = leer(), db = null, st = [], modus = 'sql', tabelle = null, sicht = { sort: null, filter: {}, ab: 0 }, stapel = [], ergebnis = [], notizen = [], ladung = 0, schmal = false;
  const reihe = schalterreihe([['struktur', 'Struktur'], ['daten', 'Daten'], ['sql', 'SQL'], /*[d-bild*/ ['bild', 'Beziehungen'] /*]*/], 'sql', (m) => { zeige(m); ctx.geaendert(); }, { name: 'Bereich' });
  const undo = knopf('undo', 'Letzte Änderung an der Datenbank zurücknehmen', zurueck, { nurSymbol: true });
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [['plus', 'Neue Datenbank', async () => { const n = await eingabe('Neue Datenbank', 'Name', 'verein', { pruefe: nameFehlt }); if (n) await uebernimm({ ...leer(), name: n.trim(), bereich: 'struktur' }); }], /*[oeffnen*/ ['oeffnen', 'Öffnen, auch SQLite und SQL', ctx.dateiOeffnen], /*]*/ ['laden', 'Speichern', ctx.dateiSpeichern], '-', /*[oeffnen*/ ['tabelle', 'Tabelle aus CSV importieren', () => csv()], /*]*/ ['stift', 'Umbenennen', async () => { const n = (await eingabe('Datenbank umbenennen', 'Name', s.name, { pruefe: nameFehlt }))?.trim(); if (n) { s.name = n; ctx.geaendert(); titel.textContent = n; } }], /*[beispiele*/ { titel: 'Beispiele' }, ...BEISPIELE.map((b) => [null, b.name, () => uebernimm(structuredClone(b))]) /*]*/]), { klasse: 'still weit', titel: 'Datei' });
  const titel = h('strong', { class: 'dbname' }), platz = h('div', { class: 'dbplatz' }), edPlatz = h('div', { class: 'dbeditor' }), ausgabe = h('div', { class: 'dbausgabe' }), liste = h('div', { class: 'dbliste' });
  const start = knopf('play', 'Ausführen', laufe, { titel: 'Ausführen (Strg+Enter). Ist Text markiert, nur diesen.' });
  const sqlTeil = h('div', { class: 'dbsql' }, liste, h('div', { class: 'dbrechts' }, h('div', { class: 'dbkopf' }, start, h('span', { class: 'hilfe' }, 'Strg+Enter, markierter Text läuft allein')), edPlatz, ausgabe));
  el.append(h('div', { class: 'app' }, h('div', { class: 'leiste' }, reihe, undo, titel, datei), platz));

  const sprache = new E.Compartment(), syntax = () => E.sql({ dialect: E.SQLite, upperCaseKeywords: true, schema: Object.fromEntries(st.map((t) => [t.name, t.spalten.map((c) => c.name)])) });
  let still = false; const fehlerSetzen = E.StateEffect.define();
  const fehlerFeld = E.StateField.define({ create: () => E.Decoration.none, update(d, tr) { d = tr.docChanged ? E.Decoration.none : d; for (const e of tr.effects) if (e.is(fehlerSetzen)) { const l = [], n = tr.state.doc.length, stueck = ([a, b]) => { const ab = klemme(a, 0, n); return [ab, klemme(b ?? ab, 0, n)]; }; if (e.value?.fehler) { const [ab, bis] = stueck(e.value.fehler); l.push(E.Decoration.line({ class: 'fehlerzeile' }).range(tr.state.doc.lineAt(ab).from)); if (bis > ab) l.push(E.Decoration.mark({ class: 'fehlerwort' }).range(ab, bis)); } for (const [ab, bis] of (e.value?.hinweise ?? []).map(stueck)) if (bis > ab) l.push(E.Decoration.mark({ class: 'hinweiswort' }).range(ab, bis)); d = E.Decoration.set(l, true); } return d; }, provide: (f) => E.EditorView.decorations.from(f) });
  const listenTaste = (name) => E.completionKeymap.find((k) => k.key === name).run;
  const nimmVorschlag = (v) => listenTaste('Enter')(v) || (listenTaste('ArrowDown')(v) && listenTaste('Enter')(v)); // Tab übernimmt, Enter allein macht eine neue Zeile
  const editor = new E.EditorView({ parent: edPlatz, state: E.EditorState.create({ doc: '', extensions: [mehrzeilig(E), E.keymap.of([{ key: 'Mod-Enter', run: () => { laufe(); return true; } }]), fehlerFeld, sprache.of(syntax()), E.lineNumbers(), E.history(), E.drawSelection(), E.bracketMatching(), E.closeBrackets(), E.autocompletion({ selectOnOpen: false }), E.highlightActiveLine(), E.EditorView.lineWrapping, E.syntaxHighlighting(FARBEN), E.keymap.of([...E.closeBracketsKeymap, ...E.defaultKeymap, ...E.searchKeymap, ...E.historyKeymap, ...E.completionKeymap, { key: 'Tab', run: nimmVorschlag }, E.indentWithTab]), E.EditorView.contentAttributes.of({ 'aria-label': 'SQL', spellcheck: 'false', autocapitalize: 'off' }), E.EditorView.updateListener.of((u) => { if (u.docChanged && !still) { s.sql = u.state.doc.toString(); s.eigen = true; ctx.geaendert(); } })] }) });
  const setzeSql = (t) => { still = true; editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: t } }); still = false; s.sql = t; };

  // ---------------------------------------------------------------- Sichern
  const sichere = () => { const u = db.export(); db.run('PRAGMA foreign_keys = ON'); return u; }; // export() öffnet die Datenbank neu
  function vermerke(alt) { if (alt) { meldeWeg(); s.eigen = true; stapel.push(alt); if (stapel.length > 30) stapel.shift(); } const u = sichere(); if (u.length > 2.5e6) { if (!schmal) melde('Die Datenbank ist für den Speicher des Browsers zu groß. Speichere sie über „Datei“.', 'schlecht'); schmal = true; } else { s.db = M.zuBase64(u); delete s.skript; } st = M.struktur(db); editor.dispatch({ effects: sprache.reconfigure(syntax()) }); undo.disabled = !stapel.length; ctx.geaendert(); }
  /** Änderung ausführen: vorher sichern, Fehler als Meldung. grund: genauere Auskunft bei Fremdschlüsseln, sage: wohin mit dem Fehler */
  function aendere(sql, p, grund, sage = (t) => melde(t, 'schlecht')) { const alt = sichere(); try { db.run(sql, p); } catch (e) { sage((/FOREIGN KEY/.test(e.message) && grund?.()) || M.erklaere(e.message, db, { befehl: sql, davor: [] })); return false; } vermerke(alt); return true; }
  /** Fehlermeldung in einem Dialog; die Meldung am unteren Rand läge dahinter. */
  const fehlerKasten = () => { const k = h('p', { class: 'dbfehler', role: 'alert', hidden: true }); k.sage = (t) => { k.textContent = t; k.hidden = false; k.scrollIntoView({ block: 'nearest' }); }; return k; };
  async function zurueck() { const alt = stapel.pop(); if (!alt) return; const S = await M.lade(); db.close(); db = new S.Database(alt); db.run('PRAGMA foreign_keys = ON'); ergebnis = []; notizen = []; editor.dispatch({ effects: fehlerSetzen.of(null) }); meldeWeg(); vermerke(null); zeige(modus); melde('Die letzte Änderung an der Datenbank ist zurückgenommen.'); }
  const darfErsetzen = async () => !s.eigen || frage('Datenbank ersetzen?', `In „${s.name}“ steht noch etwas, das du geändert hast. Willst du es behalten, speichere es vorher über „Datei“.`, 'Ersetzen');
  async function uebernimm(n) {
    if (!await darfErsetzen()) return; const alt = structuredClone(api.alles()); await api.setzen(n); ctx.geaendert();
    // Nicht „Rückgängig“: Der Knopf nimmt keine Änderung zurück, sondern holt die vorige Datenbank wieder. Auch dabei geht nichts ungefragt verloren.
    const biete = () => melde(`„${s.name}“ geöffnet.`, '', ['Vorige Datenbank zurückholen', async () => { if (!await darfErsetzen()) { biete(); return; } await api.setzen(alt); ctx.geaendert(); }]);
    biete();
  }
  /*[oeffnen*/ async function csv(f) {
    f ??= await waehleDatei('.csv,.txt,.tsv'); if (!f) return; let text;
    try { text = M.csvText(new Uint8Array(await f.arrayBuffer())); if (!text.trim()) throw new Error('Die Datei ist leer.'); } catch (e) { melde(`„${f.name}“: ${klartext(e, 'Die Datei ließ sich nicht lesen.')}`, 'schlecht'); return; }
    const name = h('input', { type: 'text', value: f.name.replace(/\.\w+$/, '').replace(/[^\wÄÖÜäöüß]+/g, '_') }), tr = h('select', {}, [[';', 'Semikolon'], [',', 'Komma'], ['\t', 'Tabulator'], ['|', 'Senkrechter Strich']].map(([w, t]) => h('option', { value: w }, t))), kopf = h('input', { type: 'checkbox', checked: true }), vor = h('div', { class: 'rollt' }), hin = h('p', { class: 'hilfe' }), warn = h('div');
    tr.value = M.csvTrenner(text); { const z = M.liesCsv(text, tr.value); kopf.checked = M.hatKopf(z); name.value = M.freierName(st, name.value, kopf.checked && z[0]); } const zeig = () => { const neu = !st.some((t) => t.name.toLowerCase() === name.value.trim().toLowerCase()); warn.replaceChildren(...M.csvWarnungen(text, tr.value, kopf.checked, neu).map((w) => h('p', { class: 'dbhinweis' }, w))); const z = M.liesCsv(text, tr.value).slice(0, 6); vor.replaceChildren(gitter(kopf.checked ? z[0] ?? [] : (z[0] ?? []).map((_, i) => `feld${i + 1}`), kopf.checked ? z.slice(1) : z)); hin.textContent = st.some((t) => t.name.toLowerCase() === name.value.trim().toLowerCase()) ? 'Diese Tabelle gibt es schon. Die Datensätze werden angehängt.' : 'Es entsteht eine neue Tabelle.'; }; for (const e of [name, tr, kopf]) e.addEventListener('input', zeig); zeig();
    if (await dialog('CSV importieren', h('div', {}, h('label', { class: 'feld' }, 'Name der Tabelle', name), h('label', { class: 'feld' }, 'Trennzeichen', tr), h('label', { class: 'hakenzeile' }, kopf, 'Spaltennamen in erster Zeile'), vor, hin, warn), [['nein', 'Abbrechen'], ['ja', 'Importieren']], { breit: true }) !== 'ja') return;
    const alt = sichere(); try { const zahlen = zahlStand(db, st), n = M.csvImport(db, name.value.trim() || 'Import', text, { trenner: tr.value, kopf: kopf.checked }); vermerke(alt); waehleTab(name.value.trim()); reihe.setze('daten'); zeige('daten'); const h2 = zahlHinweis(db, st, zahlen); melde(`${saetze(n)} importiert.${h2 ? ` ${h2.text}` : ''}`, h2 ? 'bleibt' : 'gut'); } catch (e) { melde(M.erklaere(e.message, db), 'schlecht'); }
  } /*]*/

  // ---------------------------------------------------------------- SQL
  const zelle = (v) => (v === null ? h('td', { class: 'null' }, 'NULL') : h('td', typeof v === 'number' ? { class: 'zahl' } : {}, v instanceof Uint8Array ? `BLOB, ${v.length} Byte` : String(v)));
  const gitter = (sp, z) => h('table', { class: 'gitter' }, h('thead', {}, h('tr', {}, sp.map((c) => h('th', {}, c)))), h('tbody', {}, z.map((r) => h('tr', {}, sp.map((_, i) => zelle(r[i] ?? (r[i] === undefined ? '' : null)))))));
  function laufe() {
    if (!db) return;
    const a = editor.state.selection.main, alles = editor.state.doc.toString(), zeileVon = (i) => editor.state.doc.lineAt(klemme(i, 0, editor.state.doc.length)).number;
    let teil = a.from !== a.to, text = teil ? editor.state.sliceDoc(a.from, a.to) : alles, notiz = '';
    /** Nur eine Auskunft im Ergebnisfeld, ausgeführt wurde nichts */
    const sage = (eigen, ab, bis) => { ergebnis = [{ fehler: true, eigen, zeile: ab === undefined ? 0 : zeileVon(ab) }]; notizen = []; editor.dispatch({ effects: fehlerSetzen.of(ab === undefined ? null : { fehler: [ab, bis] }) }); zeichneErgebnis(); };
    if (teil && !wieBefehl(text)) {
      // Ein doppelt angeklicktes Wort: Sind alle Befehle nur Abfragen, ist es harmlos, alles auszuführen
      const b = M.befehle(alles);
      if (b.length && b.every(M.istAbfrage)) { notiz = `Markiert war nur „${anriss(text)}“, das ist kein ganzer Befehl. Deshalb wurde alles ausgeführt.`; teil = false; text = alles; }
      else return sage(`Ausgeführt wird nur der markierte Text, und „${anriss(text)}“ ist kein SQL-Befehl. Klick in den Editor, damit die Markierung verschwindet, und führe noch einmal aus.`);
    } else if (teil) notiz = `Ausgeführt wurde nur der markierte Text: „${anriss(text)}“`;
    const versatz = teil ? a.from : 0, kk = offenerKommentar(text), offen = kk < 0 ? null : 'Der Kommentar /* wird nicht mit */ geschlossen. Alles danach wurde nicht ausgeführt.';
    if (!M.befehle(text).length) { if (offen) return sage(offen, versatz + kk, versatz + kk + 2); melde('Schreib zuerst einen SQL-Befehl, zum Beispiel SELECT * FROM …'); return; }
    const alt = sichere(), r = M.fuehreAus(db, text, versatz, true);
    if (!db.getAutocommit?.()) try { db.run('COMMIT'); } catch { /* keine offene Transaktion */ }
    const f = r.at(-1)?.fehler ? r.at(-1) : null; if (f) f.zeile = zeileVon(f.fehlerAb);
    for (const x of r) if (x.hinweis) x.zeile = zeileVon(x.hinweis.ab);
    ergebnis = r; notizen = [notiz && { text: notiz }, offen && !f && { text: `Zeile ${zeileVon(versatz + kk)}: ${offen}` }].filter(Boolean);
    const gelb = r.filter((x) => x.hinweis).map((x) => [x.hinweis.ab, x.hinweis.bis]);
    if (offen && !f) gelb.push([versatz + kk, versatz + kk + 2]);
    const hin = f ? f.fehlerAb : gelb[0]?.[0];
    editor.dispatch({ effects: [fehlerSetzen.of({ fehler: f ? [f.fehlerAb, f.fehlerBis] : null, hinweise: gelb }), ...(hin === undefined ? [] : [E.EditorView.scrollIntoView(hin)])] });
    if (r.some((x) => x.aendert && !x.fehler)) vermerke(alt); zeichneListe(); zeichneErgebnis();
  }
  function zeichneErgebnis() {
    const n = ergebnis.length, f = ergebnis.find((r) => r.fehler), leise = ergebnis.filter((r) => !r.spalten && !r.fehler && !r.hinweis);
    const betroffen = (l) => { const g = l.reduce((a, r) => a + (r.geaendert ?? 0), 0); return l.some((r) => r.geaendert !== undefined) ? `, ${saetze(g)} betroffen` : ''; };
    const gelb = (...inhalt) => h('div', { class: 'dbhinweis', role: 'status' }, ...inhalt);
    const teile = ergebnis.map((r) => {
      if (r.fehler) return null;
      if (r.spalten) return h('section', {}, h('div', { class: 'dbmeldung' }, n > 1 && h('code', {}, r.sql.replace(/\s+/g, ' ').slice(0, 90)), h('span', {}, saetze(r.anzahl)), knopf('laden', 'CSV', () => speichereDatei('Ergebnis.csv', '\uFEFF' + M.alsCsv(r.spalten, r.zeilen), 'text/csv'), { klasse: 'still klein', titel: 'Ergebnis als CSV speichern' })), r.hinweis && gelb(`Zeile ${r.zeile}: ${r.hinweis.text}`), h('div', { class: 'rollt' }, gitter(r.spalten, r.zeilen.slice(0, 1000))), r.zeilen.length > 1000 && h('p', { class: 'hilfe' }, 'Gezeigt werden die ersten 1000 Datensätze.' + (r.anzahl > r.zeilen.length ? ` Die CSV-Datei enthält die ersten ${r.zeilen.length}.` : '')));
      // Lief, tat aber nicht das Gemeinte: nicht grün
      return r.hinweis ? gelb(h('strong', {}, `Zeile ${r.zeile}: Befehl ausgeführt${betroffen([r])}.`), h('div', {}, r.hinweis.text)) : null;
    }).filter(Boolean);
    if (leise.length) teile.unshift(h('div', { class: 'dbmeldung gut' }, `${leise.length === 1 ? 'Befehl' : leise.length + ' Befehle'} ausgeführt${betroffen(leise)}.`));
    teile.unshift(...notizen.map((x) => gelb(x.text)));
    // Der Fehler steht zuoberst, sonst läge er hinter den Ergebnissen davor
    if (f) teile.unshift(h('div', { class: 'dbfehler', role: 'alert' }, h('strong', {}, `${f.zeile ? `Zeile ${f.zeile}: ` : ''}${f.eigen ?? M.erklaere(f.fehler, db, f.ort)}`), f.rest && h('div', {}, 'Die folgenden Befehle wurden nicht ausgeführt.'), !f.eigen && h('small', {}, `SQLite meldet: ${f.fehler}`)));
    ausgabe.replaceChildren(...teile); ausgabe.scrollTop = 0;
    // Im flachen Fenster rollt der ganze rechte Teil: das Ergebnis heranholen
    const r = ausgabe.parentElement; if (r && ergebnis.length && r.scrollHeight > r.clientHeight + 1) r.scrollTop = r.scrollHeight;
  }
  function zeichneListe() {
    const setz = (t) => { const p = editor.state.selection.main; if (/[\p{L}\p{N}_"\]),]/u.test(editor.state.sliceDoc(Math.max(0, p.from - 1), p.from))) t = ' ' + t; editor.dispatch({ changes: { from: p.from, to: p.to, insert: t }, selection: { anchor: p.from + t.length } }); editor.focus(); };
    liste.replaceChildren(...(st.length ? st.map((t) => h('details', { open: st.length < 6 }, h('summary', { ondblclick: () => setz(M.q(t.name)) }, t.name), h('ul', {}, t.spalten.map((c) => h('li', {}, h('button', { type: 'button', title: `${c.name} einfügen`, onclick: () => setz(M.q(c.name)) }, c.name, c.pk ? h('b', { title: 'Primärschlüssel' }, 'PK') : '', c.fk ? h('b', { title: `Fremdschlüssel auf ${c.fk.tabelle}` }, 'FK') : '')))))) : [h('p', { class: 'hilfe' }, 'Noch keine Tabellen')]));
  }

  // ---------------------------------------------------------------- Struktur
  function zeichneStruktur() {
    /*[d-bauen*/ const neu = knopf('plus', 'Tabelle erstellen', () => tabelleBauen(), { klasse: 'haupt' }); /*]*/
    const marken = (c) => [c.pk && ['PK', 'Primärschlüssel'], c.nn && ['NN', 'Pflichtfeld (NOT NULL)'], c.u && ['U', 'eindeutig (UNIQUE)']].filter(Boolean).map(([k, t]) => h('b', { class: 'marke-db', title: t }, k));
    platz.replaceChildren(h('div', { class: 'dbstruktur' }, h('div', { class: 'dbkopf' }, /*[d-bauen*/ neu, /*]*/ /*[oeffnen*/ knopf('tabelle', 'CSV importieren', () => csv(), { klasse: 'still' }) /*]*/), st.length ? null : h('p', {}, 'Diese Datenbank ist leer.' /*[d-bauen*/ + ' Erstelle eine Tabelle.' /*]*/),
      ...st.map((t) => { let mehr = ''; /*[d-bauen*/ mehr = knopf('stift', 'Tabelle bearbeiten', () => menue(mehr, [!t.sicht && ['stift', 'Umbenennen', async () => { const n = (await eingabe('Tabelle umbenennen', 'Neuer Name', t.name, { pruefe: (w) => nameFehlt(w) || (st.some((x) => x !== t && x.name.toLowerCase() === w.trim().toLowerCase()) ? `Den Namen ${w.trim()} gibt es schon.` : '') }))?.trim(); if (n && n !== t.name && aendere(`ALTER TABLE ${M.q(t.name)} RENAME TO ${M.q(n)}`)) zeichneStruktur(); }], !t.sicht && ['plus', 'Spalte hinzufügen', () => spalteDazu(t)], !t.sicht && ['stift', 'Spalte umbenennen', () => spalteAendern(t)], !t.sicht && ['minus', 'Spalte löschen', () => spalteAendern(t, true)], ['weg', t.sicht ? 'Sicht löschen' : 'Tabelle löschen', () => tabelleWeg(t)]]), { nurSymbol: true }); /*]*/
        return h('section', { class: 'dbtab' }, h('header', {}, h('h3', {}, t.name, t.sicht && h('small', {}, ' Sicht')), h('span', { class: 'hilfe' }, saetze(anzahl(t))), h('button', { type: 'button', class: 'kn still', onclick: () => { waehleTab(t.name); reihe.setze('daten'); zeige('daten'); } }, 'Daten zeigen'), mehr),
          h('div', { class: 'rollt' }, h('table', { class: 'gitter' }, h('thead', {}, h('tr', {}, ['Spalte', 'Datentyp', 'Eigenschaften', 'Fremdschlüssel auf'].map((x) => h('th', {}, x)))), h('tbody', {}, t.spalten.map((c) => h('tr', {}, h('td', {}, c.name), h('td', {}, c.typ), h('td', {}, marken(c)), h('td', {}, c.fk ? `${c.fk.tabelle}.${M.zielspalte(c.fk, st) ?? ''}${c.fk.loeschen === 'NO ACTION' ? '' : `, ON DELETE ${c.fk.loeschen}`}` : '')))))), /*[d-create*/ h('details', {}, h('summary', {}, 'CREATE-Befehl'), h('pre', {}, t.sql.replace(/^CREATE TABLE "(\w+)"/, (ganz, n) => (M.q(n) === n ? `CREATE TABLE ${n}` : ganz)))) /*]*/); })));
  }
  const anzahl = (t) => { try { return db.exec(`SELECT COUNT(*) FROM ${M.q(t.name)}`)[0].values[0][0]; } catch { return 0; } };
  /*[d-bauen*/ const spaltenFehler = (w, t, alt) => nameFehlt(w) || (t.spalten.some((c) => c.name !== alt && c.name.toLowerCase() === w.trim().toLowerCase()) ? `Die Spalte ${w.trim()} gibt es in ${t.name} schon.` : ''); /*]*/
  /*[d-bauen*/ async function spalteDazu(t) { const n = h('input', { type: 'text' }), ty = h('select', {}, TYPEN.map((x) => h('option', {}, x))); if (await dialog(`Spalte zu ${t.name} hinzufügen`, h('div', {}, h('label', { class: 'feld' }, 'Name', n), h('label', { class: 'feld' }, 'Datentyp', ty)), [['nein', 'Abbrechen'], ['ja', 'Hinzufügen']], { pruefe: () => !feldFehler(n, spaltenFehler(n.value, t)) }) === 'ja' && aendere(`ALTER TABLE ${M.q(t.name)} ADD COLUMN ${M.q(n.value.trim())} ${ty.value}`)) zeichneStruktur(); } /*]*/
  /*[d-bauen*/ async function spalteAendern(t, weg) {
    const sp = h('select', {}, t.spalten.map((c) => h('option', {}, c.name))), n = h('input', { type: 'text' });
    if (await dialog(`${t.name}: Spalte ${weg ? 'löschen' : 'umbenennen'}`, h('div', {}, h('label', { class: 'feld' }, 'Spalte', sp), !weg && h('label', { class: 'feld' }, 'Neuer Name', n)), [['nein', 'Abbrechen'], ['ja', weg ? 'Löschen' : 'Umbenennen']], { pruefe: weg ? undefined : () => !feldFehler(n, spaltenFehler(n.value, t, sp.value)) }) !== 'ja') return;
    if (aendere(`ALTER TABLE ${M.q(t.name)} ${weg ? 'DROP' : 'RENAME'} COLUMN ${M.q(sp.value)}${weg ? '' : ` TO ${M.q(n.value.trim())}`}`)) zeichneStruktur();
  }
  async function tabelleWeg(t) {
    // Verweisen andere Tabellen hierher, vorher sagen, was das bedeutet
    const k = M.kinder(st, t.name).filter((x) => x.tabelle !== t.name), folge = (x) => (x.loeschen === 'CASCADE' ? 'Die zugehörigen Datensätze dort werden mitgelöscht (ON DELETE CASCADE).' : x.loeschen === 'SET NULL' ? `Dort wird ${x.von.join(', ')} auf NULL gesetzt (ON DELETE SET NULL).` : 'Solange dort Datensätze darauf verweisen, lässt sich die Tabelle nicht löschen.');
    const warnung = k.length ? ` Achtung: ${k.map((x) => `${x.tabelle} verweist mit dem Fremdschlüssel ${x.von.join(', ')} auf ${t.name}. ${folge(x)}`).join(' ')} Ohne ${t.name} lassen sich dort keine Datensätze mehr einfügen, bis die Beziehung entfernt ist.` : '';
    if (await frage('Löschen', `${t.name} mit allen Daten löschen?${warnung}`, 'Löschen') && aendere(`DROP ${t.sicht ? 'VIEW' : 'TABLE'} ${M.q(t.name)}`)) zeichneStruktur();
  }
  async function tabelleBauen() {
    const felder = [{ name: 'id', typ: 'INTEGER', pk: true }, { name: '', typ: 'TEXT' }], name = h('input', { type: 'text', placeholder: 'z. B. Mitglieder', autofocus: true }), zeilen = h('tbody'), vor = h('pre', { class: 'dbvor' });
    const zeig = () => { vor.textContent = M.createSql(name.value.trim(), felder.filter((f) => f.name.trim()), st); }, ziele = M.ziele(st), fehl = fehlerKasten();
    const mal = () => { zeilen.replaceChildren(...felder.map((f, i) => { const txt = h('input', { type: 'text', value: f.name, 'aria-label': 'Spaltenname', oninput: (e) => { f.name = e.target.value; zeig(); } }), ha = (k, l) => h('td', {}, h('input', { type: 'checkbox', checked: !!f[k], 'aria-label': l, onchange: (e) => { f[k] = e.target.checked; if (k === 'ai' && f.ai) { f.pk = true; f.typ = 'INTEGER'; mal(); } zeig(); } }));
      return h('tr', {}, h('td', {}, txt), h('td', {}, h('select', { 'aria-label': 'Datentyp', onchange: (e) => { f.typ = e.target.value; zeig(); } }, TYPEN.map((x) => h('option', { selected: x === f.typ }, x)))), ha('pk', 'Primärschlüssel'), ha('nn', 'Pflichtfeld'), ha('ai', 'Autoinkrement'), ha('u', 'eindeutig'), h('td', {}, h('select', { 'aria-label': 'Fremdschlüssel auf', onchange: (e) => { const z = ziele[e.target.value]; f.fk = z?.tabelle; f.nach = z?.spalte; if (!z) f.loeschen = ''; mal(); } }, h('option', { value: '' }, 'keine'), ziele.map((z, j) => h('option', { value: j, selected: f.fk === z.tabelle && f.nach === z.spalte }, `${z.tabelle} (${z.spalte})`))), f.fk && h('select', { 'aria-label': 'Beim Löschen', title: 'Was passiert, wenn der Datensatz gelöscht wird, auf den verwiesen wird?', onchange: (e) => { f.loeschen = e.target.value; zeig(); } }, BEIM_LOESCHEN.map(([w, x]) => h('option', { value: w, selected: (f.loeschen ?? '') === w }, `Löschen: ${x}`)))), h('td', {}, knopf('weg', 'Spalte löschen', () => { felder.splice(i, 1); mal(); }, { nurSymbol: true }))); })); zeig(); };
    name.addEventListener('input', zeig); mal();
    const inhalt = h('div', {}, h('label', { class: 'feld' }, 'Name der Tabelle', name), h('div', { class: 'rollt' }, h('table', { class: 'gitter felder' }, h('thead', {}, h('tr', {}, [['Spalte'], ['Datentyp'], ['PK', 'Primärschlüssel'], ['NN', 'Pflichtfeld: NOT NULL'], ['AI', 'zählt selbst weiter: AUTOINCREMENT'], ['U', 'eindeutig: UNIQUE'], ['Fremdschlüssel auf'], ['']].map(([t, l]) => h('th', { title: l }, t)))), zeilen)), knopf('plus', 'Spalte hinzufügen', () => { felder.push({ name: '', typ: 'TEXT' }); mal(); zeilen.lastChild.querySelector('input').focus(); }, { klasse: 'still' }), vor, fehl);
    while (await dialog('Tabelle erstellen', inhalt, [['nein', 'Abbrechen'], ['ja', 'Erstellen']], { breit: true }) === 'ja') { const f = felder.filter((x) => x.name.trim()); if (!name.value.trim() || !f.length) { fehl.sage('Gib der Tabelle einen Namen und mindestens eine Spalte.'); continue; } const ai = f.find((x) => x.ai), andere = ai && f.filter((x) => x.pk && x !== ai); if (ai && (!ai.pk || andere.length)) { fehl.sage(!ai.pk ? `AUTOINCREMENT geht nur beim Primärschlüssel: Setze bei ${ai.name.trim()} den Haken PK oder nimm AI weg.` : `AUTOINCREMENT geht nur, wenn genau eine Spalte Primärschlüssel ist. Nimm bei ${andere.map((x) => x.name.trim()).join(' und ')} den PK-Haken weg.`); continue; } if (f.some((x) => x.loeschen === 'SET NULL' && (x.nn || x.pk))) { fehl.sage('„Auf NULL setzen“ geht nicht bei Pflichtfeldern und Primärschlüsseln.'); continue; } if (aendere(M.createSql(name.value.trim(), f.map((x) => ({ ...x, name: x.name.trim() })), st), undefined, undefined, fehl.sage)) { zeichneStruktur(); break; } }
  } /*]*/

  // ---------------------------------------------------------------- Daten
  const waehleTab = (n) => { tabelle = st.find((t) => t.name.toLowerCase() === n.toLowerCase())?.name ?? null; sicht = { sort: null, filter: {}, ab: 0 }; };
  function zeichneDaten(fokus) {
    const t = st.find((x) => x.name === tabelle) ?? st[0]; if (!t) { platz.replaceChildren(h('div', { class: 'dbstruktur' }, h('p', {}, 'Es gibt noch keine Tabelle.'))); return; } tabelle = t.name;
    const mitId = /*[d-zeilen*/ true ? !t.sicht && !t.ohneRowid : /*]*/ false;
    const { bed, p } = M.filterSql(t.spalten, sicht.filter), S = (sql) => { const x = db.prepare(sql, p), r = []; while (x.step()) r.push(x.get()); x.free(); return r; };
    let n = 0, z = []; try { n = S(`SELECT COUNT(*) FROM ${M.q(t.name)}${bed}`)[0][0]; sicht.ab = Math.min(sicht.ab, Math.max(0, n - 1)); z = S(`SELECT ${mitId ? 'rowid, ' : ''}* FROM ${M.q(t.name)}${bed}${sicht.sort ? ` ORDER BY ${M.q(sicht.sort[0])} ${sicht.sort[1]}` : ''} LIMIT ${SEITE} OFFSET ${sicht.ab}`); } catch (e) { melde(M.erklaere(e.message, db), 'schlecht'); }
    const wahl = h('select', { 'aria-label': 'Tabelle', onchange: () => { waehleTab(wahl.value); zeichneDaten(); } }, st.map((x) => h('option', { selected: x === t }, x.name)));
    const kopf = h('tr', {}, t.spalten.map((c) => { const d = sicht.sort?.[0] === c.name ? sicht.sort[1] : ''; return h('th', { 'aria-sort': d ? (d === 'ASC' ? 'ascending' : 'descending') : 'none' }, h('button', { type: 'button', title: 'Sortieren', onclick: () => { sicht.sort = d === 'ASC' ? [c.name, 'DESC'] : d === 'DESC' ? null : [c.name, 'ASC']; zeichneDaten(); } }, c.name, d === 'ASC' ? ' ▲' : d ? ' ▼' : '')); }), mitId && h('th', {}));
    const filter = h('tr', { class: 'filter' }, t.spalten.map((c) => h('td', {}, h('input', { type: 'text', 'data-f': c.name, value: sicht.filter[c.name] ?? '', placeholder: /INT|REAL|NUM|DEC|FLOA|DOUB/i.test(c.typ) ? 'z. B. >2' : 'Filter', title: 'Filter: ein Teil des Werts oder ein Vergleich wie >2, <=10, =Anna', 'aria-label': `Filter für ${c.name}, zum Beispiel >5`, oninput: (e) => { sicht.filter[c.name] = e.target.value; sicht.ab = 0; const a = e.target.selectionStart; zeichneDaten(c.name); const i = platz.querySelector(`[data-f="${CSS.escape(c.name)}"]`); i?.setSelectionRange(a, a); } }))), mitId && h('td', {}));
    const koerper = z.map((r) => { const id = mitId ? r[0] : null, w = mitId ? r.slice(1) : r; return h('tr', {}, w.map((v, i) => { const td = zelle(v); /*[d-zeilen*/ if (mitId) { td.tabIndex = 0; td.title = 'Zum Ändern doppelklicken'; const auf = () => zelleAendern(td, t, t.spalten[i], id, v); td.addEventListener('dblclick', auf); td.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === td) { e.preventDefault(); auf(); } }); } /*]*/ return td; }), /*[d-zeilen*/ mitId && h('td', { class: 'tat' }, knopf('weg', 'Datensatz löschen', () => { const auch = M.folgen(db, t.name, id); if (aendere(`DELETE FROM ${M.q(t.name)} WHERE rowid = ?`, [id], () => M.fkGrund(db, t.name, { rowid: id }))) { zeichneDaten(); if (auch) melde(auch); } }, { nurSymbol: true })) /*]*/); });
    // Nach einer Änderung dort bleiben, wo man war (nicht beim Wechsel von Tabelle oder Seite)
    const vorher = platz.querySelector('.dbdaten > .rollt'), ort = `${t.name} ${sicht.ab}`, merk = vorher?.dataset.ort === ort ? [vorher.scrollTop, vorher.scrollLeft] : null;
    platz.replaceChildren(h('div', { class: 'dbdaten' }, h('div', { class: 'dbkopf' }, wahl, /*[d-zeilen*/ mitId && knopf('plus', 'Neuer Datensatz', () => zeileDazu(t), { klasse: 'still' }), /*]*/ n <= SEITE && h('span', { class: 'hilfe' }, saetze(n)), n > SEITE && [knopf('zurueck2', 'Vorige Seite', () => { sicht.ab = Math.max(0, sicht.ab - SEITE); zeichneDaten(); }, { nurSymbol: true, disabled: !sicht.ab }), h('span', { class: 'hilfe' }, `${sicht.ab + 1}–${Math.min(n, sicht.ab + SEITE)} von ${n}`), knopf('weiter', 'Nächste Seite', () => { sicht.ab += SEITE; zeichneDaten(); }, { nurSymbol: true, disabled: sicht.ab + SEITE >= n })]), h('div', { class: 'rollt' }, h('table', { class: 'gitter bearbeitbar' }, h('thead', {}, kopf, filter), h('tbody', {}, koerper)))));
    const rollt = platz.querySelector('.dbdaten > .rollt'); rollt.dataset.ort = ort; if (merk) [rollt.scrollTop, rollt.scrollLeft] = merk;
    if (bed && !n) rollt.append(h('p', { class: 'hilfe dbleer' }, 'Kein Datensatz passt zum Filter. Beispiele: Anna, =Anna, >2.'));
    if (fokus) platz.querySelector(`[data-f="${CSS.escape(fokus)}"]`)?.focus();
  }
  const alsWert = (t, c) => { const zahl = /INT|REAL|NUM|DEC|FLOA|DOUB|BOOL/i.test(c.typ); return t === '' || (zahl && !t.trim()) ? null : zahl && !Number.isNaN(+t.replace(',', '.')) ? +t.replace(',', '.') : t; };
  /*[d-zeilen*/ function zelleAendern(td, t, c, id, v) {
    const i = h('input', { type: 'text', value: v === null ? '' : String(v), 'aria-label': c.name }); let zu = false; td.replaceChildren(i); i.focus(); i.select();
    const fertig = (ja, mitTaste) => {
      if (zu) return; const geaendert = ja && i.value !== (v === null ? '' : String(v)), falsch = geaendert ? M.zahlFehler(c, i.value) : '';
      if (falsch && mitTaste) { feldFehler(i, falsch); return; } // mit Enter: im Feld bleiben und berichtigen
      zu = true;
      if (falsch) melde(`${falsch} Nicht gespeichert.`, 'schlecht');
      else if (geaendert) { const neu = alsWert(i.value, c); if (c.pk && neu === null) melde(`${c.name} ist Primärschlüssel und darf nicht leer sein.`, 'schlecht'); else aendere(`UPDATE ${M.q(t.name)} SET ${M.q(c.name)} = ? WHERE rowid = ?`, [neu, id], () => M.fkGrund(db, t.name, { rowid: id, werte: { [c.name]: neu } })); }
      zeichneDaten();
    };
    i.addEventListener('keydown', (e) => { if (e.key === 'Enter') fertig(true, true); if (e.key === 'Escape') fertig(false); e.stopPropagation(); }); i.addEventListener('blur', () => fertig(true));
  } /*]*/
  /*[d-zeilen*/ async function zeileDazu(t) {
    const auto = t.spalten.filter((c) => c.pk).length === 1 ? t.spalten.find((c) => c.pk && /^INTEGER$/i.test(c.typ)) : null, ein = t.spalten.map((c) => { let wahl = null; if (c.fk) { const ziel = M.zielspalte(c.fk, st); try { const r = db.exec(`SELECT * FROM ${M.q(c.fk.tabelle)} LIMIT 300`)[0], k = r.columns.indexOf(ziel); wahl = h('select', {}, h('option', { value: '' }, 'NULL'), r.values.map((z) => h('option', { value: z[k] }, z.slice(0, 3).join(' · ')))); } catch { /* Ziel leer oder fehlt */ } } return wahl ?? h('input', { type: 'text', placeholder: c === auto ? 'wird vergeben' : c.vorgabe ?? '' }); });
    const fehl = fehlerKasten();
    while (await dialog(`Neuer Datensatz in ${t.name}`, h('div', {}, t.spalten.map((c, i) => h('label', { class: 'feld' }, `${c.name}${c.nn || c.pk && c !== auto ? ' *' : ''}`, ein[i])), fehl), [['nein', 'Abbrechen'], ['ja', 'Einfügen']]) === 'ja') {
      const g = t.spalten.map((c, i) => [c, ein[i].value]).filter(([, v]) => v !== ''), werte = g.map(([c, v]) => alsWert(v, c)), ohne = t.spalten.find((c, i) => c.pk && c !== auto && ein[i].value === '' && c.vorgabe === null);
      if (ohne) { fehl.sage(`${ohne.name} ist Primärschlüssel und darf nicht leer sein.`); continue; }
      const falsch = t.spalten.map((c, i) => (ein[i].tagName === 'INPUT' ? M.zahlFehler(c, ein[i].value) : '')).find(Boolean);
      if (falsch) { fehl.sage(falsch); continue; }
      if (aendere(g.length ? `INSERT INTO ${M.q(t.name)} (${g.map(([c]) => M.q(c.name)).join(', ')}) VALUES (${g.map(() => '?').join(', ')})` : `INSERT INTO ${M.q(t.name)} DEFAULT VALUES`, werte, () => M.fkGrund(db, t.name, { werte: Object.fromEntries(g.map(([c], i) => [c.name, werte[i]])) }), fehl.sage)) { zeichneDaten(); break; }
    }
  } /*]*/

  // ---------------------------------------------------------------- Beziehungen
  /*[d-bild*/ function zeichneBild() {
    const l = st.filter((t) => !t.sicht); if (!l.length) { platz.replaceChildren(h('div', { class: 'dbstruktur' }, h('p', {}, 'Es gibt noch keine Tabelle.'))); return; }
    const k = Z.lege(st, s.lage);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'dbbild'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Tabellen und ihre Beziehungen');
    const mal = () => { const r = Z.male(k, st); svg.setAttribute('width', r.b); svg.setAttribute('height', r.h); svg.setAttribute('viewBox', `0 0 ${r.b} ${r.h}`); svg.innerHTML = r.svg; }; mal();
    // Ein Finger auf einer Tabelle greift sie, daneben rollt das Bild
    svg.addEventListener('touchstart', (e) => { if (e.target.closest('[data-t]')) e.preventDefault(); }, { passive: false });
    svg.addEventListener('pointerdown', (e) => { const q2 = k.get(e.target.closest('[data-t]')?.dataset.t); if (!q2 || e.button > 0) return; e.preventDefault(); /*[d-bauen*/ const zeile = e.target.closest('[data-s]'); if (zeile) { verbinde(e, svg, q2.t.name, zeile.dataset.s); return; } /*]*/ const x0 = e.clientX - q2.x, y0 = e.clientY - q2.y, m = (v) => { q2.x = Math.max(4, Math.round((v.clientX - x0) / 10) * 10); q2.y = Math.max(4, Math.round((v.clientY - y0) / 10) * 10); mal(); }, u = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); (s.lage ??= {})[q2.t.name] = [q2.x, q2.y]; ctx.geaendert(); }; addEventListener('pointermove', m); addEventListener('pointerup', u); addEventListener('pointercancel', u); });
    /*[d-bauen*/ svg.classList.add('baubar');
    const linie = (e) => { const b = e.target.closest('.bez'); if (b) { e.preventDefault(); beziehung(b.dataset.von, b.dataset.spalte); } };
    svg.addEventListener('click', linie); svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') linie(e); }); /*]*/
    platz.replaceChildren(h('div', { class: 'dbstruktur' }, /*[d-bauen*/ h('div', { class: 'dbkopf' }, knopf('plus', 'Beziehung hinzufügen', () => beziehung(), { klasse: 'haupt' })), h('p', { class: 'hilfe' }, 'Oder ziehe eine Spalte auf die Spalte, auf die sie verweisen soll. Eine Linie anklicken ändert oder entfernt die Beziehung. Tabellen verschiebst du am Namen.'), /*]*/ svg));
  }
  /*[d-bauen*/ /** Von einer Spalte zur anderen ziehen */
  function verbinde(e, svg, tabelle, spalte) {
    const punkt = (v) => { const r = svg.getBoundingClientRect(); return [v.clientX - r.left, v.clientY - r.top]; }, [x0, y0] = punkt(e), zug = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    let ziel = null, gezogen = false;
    const unter = (v) => { const el = document.elementFromPoint(v.clientX, v.clientY), t = el?.closest('[data-t]'); if (!t || !svg.contains(t)) return null; const z = el.closest('[data-s]'); return { el: z, tabelle: t.dataset.t, spalte: z?.dataset.s }; };
    const m = (v) => {
      const [x, y] = punkt(v); if (!gezogen && Math.hypot(x - x0, y - y0) < 8) return;
      if (!gezogen) { gezogen = true; zug.setAttribute('class', 'zug'); svg.append(zug); }
      for (const [a, w] of [['x1', x0], ['y1', y0], ['x2', x], ['y2', y]]) zug.setAttribute(a, w);
      ziel?.classList.remove('ziel'); const u2 = unter(v); ziel = u2 && !(u2.tabelle === tabelle && u2.spalte === spalte) ? u2.el : null; ziel?.classList.add('ziel');
    };
    const u = (v) => {
      removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); zug.remove(); ziel?.classList.remove('ziel');
      const d = gezogen && v.type === 'pointerup' && unter(v); if (!d || (d.tabelle === tabelle && (!d.spalte || d.spalte === spalte))) return;
      const alle = M.ziele(st), schluessel = (t, sp) => alle.some((z) => z.tabelle === t && z.spalte === sp);
      let von = [tabelle, spalte], nach = [d.tabelle, d.spalte ?? alle.find((z) => z.tabelle === d.tabelle)?.spalte];
      // Auch andersherum gezogen (Primärschlüssel auf Fremdschlüssel) ist gemeint: Der Schlüssel ist das Ziel.
      if (d.spalte && schluessel(...von) && !schluessel(...nach)) [von, nach] = [nach, von];
      beziehung(von[0], von[1], { tabelle: nach[0], spalte: nach[1] });
    };
    addEventListener('pointermove', m); addEventListener('pointerup', u); addEventListener('pointercancel', u);
  }
  /** Dialog zum Setzen, Ändern und Entfernen einer Beziehung. wunsch: beim Ziehen gewähltes Ziel */
  async function beziehung(tabelle, spalte, wunsch) {
    const tabellen = st.filter((t) => !t.sicht), alle = M.ziele(st), gleich = (a, b) => a?.toLowerCase() === b?.toLowerCase();
    if (!alle.length && !tabellen.some((t) => t.fk.length)) { melde('Lege zuerst einen Primärschlüssel fest. Auf ihn kann ein Fremdschlüssel verweisen.', 'schlecht'); return; }
    const tab = h('select', {}, tabellen.map((t) => h('option', {}, t.name))), sp = h('select'), zi = h('select'), lo = h('select'), loText = h('span'), bisher = h('p', { class: 'hilfe' }), fehl = fehlerKasten();
    const beimLoeschen = () => { loText.textContent = `Wird in ${moeglich[zi.value]?.tabelle ?? 'der Zieltabelle'} ein Datensatz gelöscht (ON DELETE), dann …`; };
    let moeglich = [], fk = null, weg = null;
    const welche = () => tabellen.find((t) => t.name === tab.value);
    const spalten = () => sp.replaceChildren(...welche().spalten.map((c) => h('option', {}, c.name)));
    const zeig = () => {
      const t = welche(), c = t.spalten.find((x) => x.name === sp.value); fk = c.fk; fehl.hidden = true;
      moeglich = alle.filter((z) => !(z.tabelle === t.name && z.spalte === c.name));
      zi.replaceChildren(...moeglich.map((z, i) => h('option', { value: i }, `${z.tabelle}.${z.spalte} (${z.pk ? 'Primärschlüssel' : 'UNIQUE'})`)));
      const soll = wunsch ?? (fk && { tabelle: fk.tabelle, spalte: M.zielspalte(fk, st) }), finde = (f) => moeglich.findIndex(f);
      const genau = finde((z) => gleich(z.tabelle, soll?.tabelle) && gleich(z.spalte, soll?.spalte));
      zi.value = String([genau, finde((z) => gleich(z.tabelle, soll?.tabelle)), finde((z) => z.tabelle !== t.name && gleich(z.spalte, c.name)), finde((z) => z.tabelle !== t.name), 0].find((i) => i >= 0));
      const regel = fk && fk.loeschen !== 'NO ACTION' ? fk.loeschen : '';
      lo.replaceChildren(...[...BEIM_LOESCHEN, ...(BEIM_LOESCHEN.some(([w]) => w === regel) ? [] : [[regel, regel]])].map(([w, x]) => h('option', { value: w }, x))); lo.value = regel;
      bisher.textContent = fk ? `Bisher: ${t.name}.${c.name} verweist auf ${fk.tabelle}.${M.zielspalte(fk, st) ?? ''}.` : wunsch && genau < 0 ? `${wunsch.tabelle}.${wunsch.spalte ?? '?'} ist weder Primärschlüssel noch UNIQUE, darauf kann kein Fremdschlüssel verweisen.` : '';
      if (weg) weg.hidden = !fk;
      beimLoeschen();
    };
    zi.addEventListener('change', beimLoeschen);
    // Ohne Vorwahl: eine Spalte, die wie der Schlüssel einer anderen Tabelle heißt, sonst die neueste Tabelle
    const passend = (t) => t.spalten.find((c) => !c.fk && alle.some((z) => z.tabelle !== t.name && gleich(z.spalte, c.name)));
    tab.value = tabelle ?? (tabellen.find(passend) ?? tabellen.at(-1)).name; spalten();
    sp.value = spalte ?? (passend(welche()) ?? welche().spalten.find((c) => !c.pk && !c.fk) ?? welche().spalten[0]).name;
    tab.addEventListener('change', () => { wunsch = null; spalten(); zeig(); }); sp.addEventListener('change', () => { wunsch = null; zeig(); });
    const inhalt = h('div', {}, h('label', { class: 'feld' }, 'Tabelle', tab), h('label', { class: 'feld' }, 'Fremdschlüssel (Spalte)', sp), h('label', { class: 'feld' }, 'verweist auf', zi), h('label', { class: 'feld' }, loText, lo), bisher, fehl);
    zeig();
    for (;;) {
      const offen = dialog('Beziehung', inhalt, [['nein', 'Abbrechen'], ['weg', 'Beziehung entfernen'], ['ja', 'Speichern']]);
      weg = inhalt.closest('dialog').querySelector('button[value=weg]'); weg.classList.add('gefahr'); weg.hidden = !fk;
      const w = await offen;
      if (w === 'ja' && !moeglich[zi.value]) fehl.sage('Es gibt keinen Primärschlüssel, auf den diese Spalte verweisen kann.');
      else if (w !== 'ja' && w !== 'weg') break;
      else if (binde(tab.value, sp.value, w === 'ja' ? moeglich[zi.value] : null, lo.value, fehl.sage)) break;
    }
  }
  function binde(tabelle, spalte, ziel, loeschen, sage) {
    // Die Tabellen bleiben liegen, wo sie sind
    const lage = Object.fromEntries([...Z.lege(st, s.lage)].map(([n, v]) => [n, [v.x, v.y]])), alt = sichere();
    try { M.setzeBeziehung(db, tabelle, spalte, ziel, loeschen); } catch (e) { sage(M.erklaere(e.message, db)); return false; }
    s.lage = lage; vermerke(alt); zeige(modus);
    melde(ziel ? `Beziehung gesetzt: ${tabelle}.${spalte} → ${ziel.tabelle}.${ziel.spalte}` : `Beziehung bei ${tabelle}.${spalte} entfernt.`, 'gut'); return true;
  } /*]*/ /*]*/
  const BEREICHE = { sql() { platz.replaceChildren(sqlTeil); zeichneListe(); zeichneErgebnis(); editor.requestMeasure(); }, struktur: zeichneStruktur, daten: () => zeichneDaten(), /*[d-bild*/ bild: zeichneBild /*]*/ };
  function zeige(m) {
    modus = m; s.bereich = m; undo.disabled = !stapel.length; titel.textContent = s.name;
    if (!db) return;
    BEREICHE[m]();
  }
  const api = {
    holen: () => s,
    /** Auch Datenbanken, die für den Browserspeicher zu groß sind */
    alles: () => (schmal && db ? { ...s, db: M.zuBase64(sichere()) } : s),
    /*[oeffnen*/ nimmDatei: (f) => /\.(csv|tsv)$/i.test(f.name) && !!csv(f), /*]*/
    /** „Stelle zeigen“ nach dem Prüfen: zum SQL-Bereich, die Stelle markieren und hinscrollen */
    zeigeStelle({ ab, bis } = {}) {
      if (!db || ab === undefined) return; reihe.setze('sql'); zeige('sql');
      editor.dispatch({ effects: [fehlerSetzen.of({ fehler: [ab, bis] }), E.EditorView.scrollIntoView(klemme(ab, 0, editor.state.doc.length), { y: 'center' })] });
    },
    async setzen(n) {
      const nr = ++ladung; s = { ...leer(), ...structuredClone(n) }; stapel = []; ergebnis = []; notizen = []; schmal = false; sicht = { sort: null, filter: {}, ab: 0 }; tabelle = null; const vorher = db; db = null; titel.textContent = s.name;
      let neu; try { neu = await M.oeffne(s); } catch (e) { if (nr === ladung) platz.replaceChildren(h('div', { class: 'dbstruktur' }, h('p', {}, `Die Datenbank ließ sich nicht laden: ${e.message}`))); return; }
      vorher?.close(); if (nr !== ladung) { neu.close(); return; } db = neu; st = M.struktur(db); editor.dispatch({ effects: sprache.reconfigure(syntax()) }); setzeSql(s.sql ?? ''); const b = BEREICHE[s.bereich] ? s.bereich : 'sql'; reihe.setze(b); zeige(b);
      // Was beim Öffnen einer Skriptdatei aufgefallen ist, einmal sagen
      if (s.hinweis) { melde(s.hinweis, 'schlecht'); delete s.hinweis; ctx.geaendert(); }
    },
    weg() { ladung++; editor.destroy(); db?.close(); db = null; },
  };
  return api;
}
