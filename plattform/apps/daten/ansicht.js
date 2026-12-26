// Oberfläche der Datenbank-App: Struktur, Daten, SQL und Beziehungen einer SQLite-Datenbank.
import * as E from '../../vendor/editor.js';
import { h, knopf, menue, melde, dialog, eingabe, frage, esc, klemme, schalterreihe, speichereDatei, waehleDatei, dateiname, sym } from '../../js/kern.js';
import * as M from './modell.js';
import { BEISPIELE } from './beispiele.js';

const leer = () => ({ name: 'Datenbank', sql: '' });
const FARBEN = (() => { const T = E.tags; return E.HighlightStyle.define([{ tag: T.keyword, color: 'light-dark(#8a1c5b, #ff9ed2)', fontWeight: '600' }, { tag: [T.string, T.special(T.string)], color: 'light-dark(#0a6b34, #86e0a5)' }, { tag: [T.number, T.bool, T.null], color: 'light-dark(#b04a00, #ffb37a)' }, { tag: T.comment, color: 'light-dark(#66707e, #97a1b0)', fontStyle: 'italic' }, { tag: T.typeName, color: 'light-dark(#1b45c8, #9db6ff)' }]); })();
const TYPEN = ['INTEGER', 'TEXT', 'REAL', 'NUMERIC', 'DATE', 'BLOB'], SEITE = 200;
export default {
  leer, anfang: () => structuredClone(BEISPIELE[0]), pruefe: (s, spec) => M.pruefe(s, spec), mount,
  bild: (s) => [...(s.skript ?? '').matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?"?([\wÄÖÜäöüß]+)/gi)].map((m) => `<span>${esc(m[1])}</span>`).join('').replace(/^(.+)$/, '<div class="dbild">$1</div>'),
};

function mount(el, ctx) {
  let s = leer(), db = null, st = [], modus = 'sql', tabelle = null, sicht = { sort: null, filter: {}, ab: 0 }, stapel = [], ergebnis = [], ladung = 0, schmal = false;
  const reihe = schalterreihe([['struktur', 'Struktur'], ['daten', 'Daten'], ['sql', 'SQL'], ['bild', 'Beziehungen']], 'sql', (m) => zeige(m), { name: 'Bereich' });
  const undo = knopf('undo', 'Letzte Änderung an der Datenbank zurücknehmen', zurueck, { nurSymbol: true });
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [['plus', 'Neue Datenbank', async () => { const n = await eingabe('Neue Datenbank', 'Name', 'verein'); if (n) await uebernimm({ ...leer(), name: n, bereich: 'struktur' }); }], ['oeffnen', 'Datenbank oder SQL-Skript öffnen', oeffnen], ['tabelle', 'Tabelle aus CSV importieren', csv], '-', ['laden', 'Als SQLite-Datei speichern', () => speichereDatei(dateiname(s.name) + '.sqlite', new Blob([sichere()], { type: 'application/vnd.sqlite3' }))], ['code', 'Als SQL-Skript speichern', () => speichereDatei(dateiname(s.name) + '.sql', M.alsSql(db))], ['stift', 'Umbenennen', async () => { const n = await eingabe('Datenbank umbenennen', 'Name', s.name); if (n) { s.name = n; ctx.geaendert(); titel.textContent = n; } }], { titel: 'Beispiele' }, ...BEISPIELE.map((b) => [null, b.name, () => uebernimm(structuredClone(b))])]), { klasse: 'still weit' });
  const titel = h('strong', { class: 'dbname' }), platz = h('div', { class: 'dbplatz' }), edPlatz = h('div', { class: 'dbeditor' }), ausgabe = h('div', { class: 'dbausgabe' }), liste = h('div', { class: 'dbliste' });
  const start = knopf('play', 'Ausführen', laufe, { titel: 'Ausführen (Strg+Enter). Ist Text markiert, nur diesen.' });
  const sqlTeil = h('div', { class: 'dbsql' }, liste, h('div', { class: 'dbrechts' }, h('div', { class: 'dbkopf' }, start, h('span', { class: 'hilfe' }, 'Strg+Enter, markierter Text läuft allein')), edPlatz, ausgabe));
  el.append(h('div', { class: 'app' }, h('div', { class: 'leiste' }, reihe, undo, titel, datei), platz));

  const sprache = new E.Compartment(), syntax = () => E.sql({ dialect: E.SQLite, upperCaseKeywords: true, schema: Object.fromEntries(st.map((t) => [t.name, t.spalten.map((c) => c.name)])) });
  let still = false; const fehlerSetzen = E.StateEffect.define();
  const fehlerFeld = E.StateField.define({ create: () => E.Decoration.none, update(d, tr) { d = tr.docChanged ? E.Decoration.none : d; for (const e of tr.effects) if (e.is(fehlerSetzen)) { const l = []; if (e.value) { const a = tr.state.doc.lineAt(klemme(e.value[0], 0, tr.state.doc.length)).number, b = tr.state.doc.lineAt(klemme(e.value[1], 0, tr.state.doc.length)).number; for (let i = a; i <= b; i++) l.push(E.Decoration.line({ class: 'fehlerzeile' }).range(tr.state.doc.line(i).from)); } d = E.Decoration.set(l); } return d; }, provide: (f) => E.EditorView.decorations.from(f) });
  const editor = new E.EditorView({ parent: edPlatz, state: E.EditorState.create({ doc: '', extensions: [E.keymap.of([{ key: 'Mod-Enter', run: () => { laufe(); return true; } }]), fehlerFeld, sprache.of(syntax()), E.lineNumbers(), E.history(), E.drawSelection(), E.bracketMatching(), E.closeBrackets(), E.autocompletion(), E.highlightActiveLine(), E.EditorView.lineWrapping, E.syntaxHighlighting(FARBEN), E.keymap.of([...E.closeBracketsKeymap, ...E.defaultKeymap, ...E.searchKeymap, ...E.historyKeymap, ...E.completionKeymap, E.indentWithTab]), E.EditorView.contentAttributes.of({ 'aria-label': 'SQL', spellcheck: 'false', autocapitalize: 'off' }), E.EditorView.updateListener.of((u) => { if (u.docChanged && !still) { s.sql = u.state.doc.toString(); ctx.geaendert(); } })] }) });
  const setzeSql = (t) => { still = true; editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: t } }); still = false; s.sql = t; };

  // ---------------------------------------------------------------- Sichern
  const sichere = () => { const u = db.export(); db.run('PRAGMA foreign_keys = ON'); return u; }; // export() öffnet die Datenbank neu
  function vermerke(alt) { if (alt) { stapel.push(alt); if (stapel.length > 30) stapel.shift(); } const u = sichere(); if (u.length > 2.5e6) { if (!schmal) melde('Die Datenbank ist für den Speicher des Browsers zu groß. Speichere sie über „Datei“.', 'schlecht'); schmal = true; } else { s.db = M.zuBase64(u); delete s.skript; } st = M.struktur(db); editor.dispatch({ effects: sprache.reconfigure(syntax()) }); undo.disabled = !stapel.length; ctx.geaendert(); }
  /** Änderung ausführen: vorher sichern, Fehler als Meldung. */
  function aendere(sql, p) { const alt = sichere(); try { db.run(sql, p); } catch (e) { melde(M.erklaere(e.message, db), 'schlecht'); return false; } vermerke(alt); return true; }
  async function zurueck() { const alt = stapel.pop(); if (!alt) return; const S = await M.lade(); db.close(); db = new S.Database(alt); db.run('PRAGMA foreign_keys = ON'); ergebnis = []; vermerke(null); zeige(modus); melde('Die letzte Änderung an der Datenbank ist zurückgenommen.'); }
  async function uebernimm(n) { const alt = structuredClone(api.holen()); await api.setzen(n); ctx.geaendert(); melde(`„${s.name}“ geöffnet.`, '', ['Rückgängig', async () => { await api.setzen(alt); ctx.geaendert(); }]); }
  async function oeffnen() {
    const f = await waehleDatei('.sqlite,.sqlite3,.db,.db3,.sql,.txt'); if (!f) return; const n = f.name.replace(/\.\w+$/, '');
    try { if (/\.(sql|txt)$/i.test(f.name)) { const skript = await f.text(), S = await M.lade(), t = new S.Database(), r = M.fuehreAus(t, skript).at(-1); if (r?.fehler) { const zeile = skript.slice(0, r.stelle).split('\n').length; await dialog('Das Skript enthält einen Fehler', h('p', {}, `Zeile ${zeile}: ${M.erklaere(r.fehler, t)}`)); t.close(); return; } const u = t.export(); t.close(); await uebernimm({ ...leer(), name: n, db: M.zuBase64(u) }); } else await uebernimm({ ...leer(), name: n, db: M.zuBase64(new Uint8Array(await f.arrayBuffer())), sql: '' }); } catch (e) { melde(`Die Datei ließ sich nicht öffnen: ${M.erklaere(e.message, db)}`, 'schlecht'); }
  }
  async function csv() {
    const f = await waehleDatei('.csv,.txt,.tsv'); if (!f) return; let bytes = new Uint8Array(await f.arrayBuffer()), text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('windows-1252').decode(bytes); }
    const name = h('input', { type: 'text', value: f.name.replace(/\.\w+$/, '').replace(/[^\wÄÖÜäöüß]+/g, '_') }), tr = h('select', {}, [[';', 'Semikolon'], [',', 'Komma'], ['\t', 'Tabulator'], ['|', 'Senkrechter Strich']].map(([w, t]) => h('option', { value: w }, t))), kopf = h('input', { type: 'checkbox', checked: true }), vor = h('div', { class: 'rollt' }), hin = h('p', { class: 'hilfe' });
    tr.value = M.csvTrenner(text); const zeig = () => { const z = M.liesCsv(text, tr.value).slice(0, 6); vor.replaceChildren(gitter(kopf.checked ? z[0] ?? [] : (z[0] ?? []).map((_, i) => `feld${i + 1}`), kopf.checked ? z.slice(1) : z)); hin.textContent = st.some((t) => t.name.toLowerCase() === name.value.trim().toLowerCase()) ? 'Diese Tabelle gibt es schon. Die Zeilen werden angehängt.' : 'Es entsteht eine neue Tabelle.'; }; for (const e of [name, tr, kopf]) e.addEventListener('input', zeig); zeig();
    if (await dialog('CSV importieren', h('div', {}, h('label', { class: 'feld' }, 'Name der Tabelle', name), h('label', { class: 'feld' }, 'Trennzeichen', tr), h('label', { class: 'hakenzeile' }, kopf, 'Spaltennamen in erster Zeile'), vor, hin), [['nein', 'Abbrechen'], ['ja', 'Importieren']], { breit: true }) !== 'ja') return;
    const alt = sichere(); try { const n = M.csvImport(db, name.value.trim() || 'Import', text, { trenner: tr.value, kopf: kopf.checked }); vermerke(alt); waehleTab(name.value.trim()); reihe.setze('daten'); zeige('daten'); melde(`${n} Zeilen importiert.`, 'gut'); } catch (e) { melde(M.erklaere(e.message, db), 'schlecht'); }
  }

  // ---------------------------------------------------------------- SQL
  const zelle = (v) => (v === null ? h('td', { class: 'null' }, 'NULL') : h('td', typeof v === 'number' ? { class: 'zahl' } : {}, v instanceof Uint8Array ? `BLOB, ${v.length} Byte` : String(v)));
  const gitter = (sp, z) => h('table', { class: 'gitter' }, h('thead', {}, h('tr', {}, sp.map((c) => h('th', {}, c)))), h('tbody', {}, z.map((r) => h('tr', {}, sp.map((_, i) => zelle(r[i] ?? (r[i] === undefined ? '' : null)))))));
  function laufe() {
    if (!db) return; const a = editor.state.selection.main, teil = a.from !== a.to, text = teil ? editor.state.sliceDoc(a.from, a.to) : editor.state.doc.toString();
    if (!M.befehle(text).length) { melde('Schreib zuerst einen SQL-Befehl, zum Beispiel SELECT * FROM …'); return; }
    const alt = sichere(); let r = M.fuehreAus(db, text, teil ? a.from : 0);
    if (!db.getAutocommit?.()) try { db.run('COMMIT'); } catch { /* keine offene Transaktion */ }
    ergebnis = r; editor.dispatch({ effects: fehlerSetzen.of(r.at(-1)?.fehler ? [r.at(-1).stelle, r.at(-1).ende] : null) });
    if (r.some((x) => x.aendert && !x.fehler)) vermerke(alt); zeichneListe(); zeichneErgebnis();
  }
  function zeichneErgebnis() {
    const n = ergebnis.length, teile = ergebnis.map((r) => {
      if (r.fehler) return h('div', { class: 'dbfehler', role: 'alert' }, h('strong', {}, M.erklaere(r.fehler, db)), h('small', {}, `SQLite meldet: ${r.fehler}`));
      if (r.spalten) return h('section', {}, h('div', { class: 'dbmeldung' }, n > 1 && h('code', {}, r.sql.replace(/\s+/g, ' ').slice(0, 90)), h('span', {}, `${r.zeilen.length} ${r.zeilen.length === 1 ? 'Zeile' : 'Zeilen'}`), knopf('laden', 'CSV', () => speichereDatei('Ergebnis.csv', '\uFEFF' + M.alsCsv(r.spalten, r.zeilen), 'text/csv'), { klasse: 'still klein', titel: 'Ergebnis als CSV speichern' })), h('div', { class: 'rollt' }, gitter(r.spalten, r.zeilen.slice(0, 1000))), r.zeilen.length > 1000 && h('p', { class: 'hilfe' }, 'Gezeigt werden die ersten 1000 Zeilen.'));
      return null;
    }).filter(Boolean), still2 = ergebnis.filter((r) => !r.spalten && !r.fehler), g = still2.reduce((a, r) => a + (r.geaendert ?? 0), 0), dml = still2.some((r) => r.geaendert !== undefined);
    if (still2.length) teile.unshift(h('div', { class: 'dbmeldung gut' }, `${still2.length === 1 ? 'Befehl' : still2.length + ' Befehle'} ausgeführt${dml ? `, ${g} ${g === 1 ? 'Zeile' : 'Zeilen'} betroffen` : ''}.`));
    ausgabe.replaceChildren(...teile);
  }
  function zeichneListe() {
    const setz = (t) => { const p = editor.state.selection.main; editor.dispatch({ changes: { from: p.from, to: p.to, insert: t }, selection: { anchor: p.from + t.length } }); editor.focus(); };
    liste.replaceChildren(...(st.length ? st.map((t) => h('details', { open: st.length < 6 }, h('summary', { ondblclick: () => setz(M.q(t.name)) }, t.name), h('ul', {}, t.spalten.map((c) => h('li', {}, h('button', { type: 'button', title: `${c.name} einfügen`, onclick: () => setz(M.q(c.name)) }, c.name, c.pk ? h('b', { title: 'Primärschlüssel' }, 'PK') : '', c.fk ? h('b', { title: `verweist auf ${c.fk.tabelle}` }, 'FK') : '')))))) : [h('p', { class: 'hilfe' }, 'Noch keine Tabellen')]));
  }

  // ---------------------------------------------------------------- Struktur
  function zeichneStruktur() {
    const neu = knopf('plus', 'Tabelle erstellen', () => tabelleBauen(), { klasse: 'haupt' });
    const marken = (c) => [c.pk && ['PK', 'Primärschlüssel'], c.nn && ['NN', 'Pflichtfeld (NOT NULL)'], c.u && ['U', 'eindeutig (UNIQUE)']].filter(Boolean).map(([k, t]) => h('b', { class: 'marke-db', title: t }, k));
    platz.replaceChildren(h('div', { class: 'dbstruktur' }, h('div', { class: 'dbkopf' }, neu, knopf('tabelle', 'CSV importieren', csv, { klasse: 'still' })), st.length ? null : h('p', {}, 'Diese Datenbank ist leer. Erstelle eine Tabelle, importiere eine CSV-Datei oder öffne über „Datei“ ein Beispiel.'),
      ...st.map((t) => { const mehr = knopf('stift', 'Tabelle bearbeiten', () => menue(mehr, [!t.sicht && ['stift', 'Umbenennen', async () => { const n = await eingabe('Tabelle umbenennen', 'Neuer Name', t.name); if (n && n !== t.name && aendere(`ALTER TABLE ${M.q(t.name)} RENAME TO ${M.q(n)}`)) zeichneStruktur(); }], !t.sicht && ['plus', 'Spalte hinzufügen', () => spalteDazu(t)], ['weg', t.sicht ? 'Sicht löschen' : 'Tabelle löschen', async () => { if (await frage('Löschen', `${t.name} mit allen Daten löschen?`, 'Löschen') && aendere(`DROP ${t.sicht ? 'VIEW' : 'TABLE'} ${M.q(t.name)}`)) zeichneStruktur(); }]]), { nurSymbol: true });
        return h('section', { class: 'dbtab' }, h('header', {}, h('h3', {}, t.name, t.sicht && h('small', {}, ' Sicht')), h('span', { class: 'hilfe' }, `${anzahl(t)} Zeilen`), h('button', { type: 'button', class: 'kn still', onclick: () => { waehleTab(t.name); reihe.setze('daten'); zeige('daten'); } }, 'Daten zeigen'), mehr),
          h('div', { class: 'rollt' }, h('table', { class: 'gitter' }, h('thead', {}, h('tr', {}, ['Spalte', 'Datentyp', 'Eigenschaften', 'Verweist auf'].map((x) => h('th', {}, x)))), h('tbody', {}, t.spalten.map((c) => h('tr', {}, h('td', {}, c.name), h('td', {}, c.typ), h('td', {}, marken(c)), h('td', {}, c.fk ? `${c.fk.tabelle}.${M.zielspalte(c.fk, st) ?? ''}` : '')))))), h('details', {}, h('summary', {}, 'CREATE-Befehl'), h('pre', {}, t.sql))); })));
  }
  const anzahl = (t) => { try { return db.exec(`SELECT COUNT(*) FROM ${M.q(t.name)}`)[0].values[0][0]; } catch { return 0; } };
  async function spalteDazu(t) { const n = h('input', { type: 'text' }), ty = h('select', {}, TYPEN.map((x) => h('option', {}, x))); if (await dialog(`Spalte zu ${t.name} hinzufügen`, h('div', {}, h('label', { class: 'feld' }, 'Name', n), h('label', { class: 'feld' }, 'Datentyp', ty)), [['nein', 'Abbrechen'], ['ja', 'Hinzufügen']]) === 'ja' && n.value.trim() && aendere(`ALTER TABLE ${M.q(t.name)} ADD COLUMN ${M.q(n.value.trim())} ${ty.value}`)) zeichneStruktur(); }
  async function tabelleBauen() {
    const felder = [{ name: 'id', typ: 'INTEGER', pk: true }, { name: '', typ: 'TEXT' }], name = h('input', { type: 'text', placeholder: 'z. B. Mitglieder', autofocus: true }), zeilen = h('tbody'), vor = h('pre', { class: 'dbvor' });
    const zeig = () => { vor.textContent = M.createSql(name.value.trim(), felder.filter((f) => f.name.trim()), st); };
    const mal = () => { zeilen.replaceChildren(...felder.map((f, i) => { const txt = h('input', { type: 'text', value: f.name, 'aria-label': 'Spaltenname', oninput: (e) => { f.name = e.target.value; zeig(); } }), ha = (k, l) => h('td', {}, h('input', { type: 'checkbox', checked: !!f[k], 'aria-label': l, onchange: (e) => { f[k] = e.target.checked; if (k === 'ai' && f.ai) { f.pk = true; f.typ = 'INTEGER'; mal(); } zeig(); } }));
      return h('tr', {}, h('td', {}, txt), h('td', {}, h('select', { 'aria-label': 'Datentyp', onchange: (e) => { f.typ = e.target.value; zeig(); } }, TYPEN.map((x) => h('option', { selected: x === f.typ }, x)))), ha('pk', 'Primärschlüssel'), ha('nn', 'Pflichtfeld'), ha('ai', 'Autoinkrement'), ha('u', 'eindeutig'), h('td', {}, h('select', { 'aria-label': 'Fremdschlüssel auf', onchange: (e) => { f.fk = e.target.value; zeig(); } }, h('option', { value: '' }, 'keine'), st.filter((t) => !t.sicht).map((t) => h('option', { value: t.name, selected: f.fk === t.name }, t.name)))), h('td', {}, knopf('weg', 'Feld löschen', () => { felder.splice(i, 1); mal(); }, { nurSymbol: true }))); })); zeig(); };
    name.addEventListener('input', zeig); mal();
    const inhalt = h('div', {}, h('label', { class: 'feld' }, 'Name der Tabelle', name), h('div', { class: 'rollt' }, h('table', { class: 'gitter felder' }, h('thead', {}, h('tr', {}, [['Spalte'], ['Datentyp'], ['PK', 'Primärschlüssel'], ['NN', 'Pflichtfeld: NOT NULL'], ['AI', 'zählt selbst weiter: AUTOINCREMENT'], ['U', 'eindeutig: UNIQUE'], ['Verweist auf'], ['']].map(([t, l]) => h('th', { title: l }, t)))), zeilen)), knopf('plus', 'Feld hinzufügen', () => { felder.push({ name: '', typ: 'TEXT' }); mal(); zeilen.lastChild.querySelector('input').focus(); }, { klasse: 'still' }), vor);
    while (await dialog('Tabelle erstellen', inhalt, [['nein', 'Abbrechen'], ['ja', 'Erstellen']], { breit: true }) === 'ja') { const f = felder.filter((x) => x.name.trim()); if (!name.value.trim() || !f.length) { melde('Gib der Tabelle einen Namen und mindestens eine Spalte.', 'schlecht'); continue; } if (aendere(M.createSql(name.value.trim(), f.map((x) => ({ ...x, name: x.name.trim() })), st))) { zeichneStruktur(); break; } }
  }

  // ---------------------------------------------------------------- Daten
  const waehleTab = (n) => { tabelle = st.find((t) => t.name.toLowerCase() === n.toLowerCase())?.name ?? null; sicht = { sort: null, filter: {}, ab: 0 }; };
  function zeichneDaten(fokus) {
    const t = st.find((x) => x.name === tabelle) ?? st[0]; if (!t) { platz.replaceChildren(h('div', { class: 'dbstruktur' }, h('p', {}, 'Es gibt noch keine Tabelle.'))); return; } tabelle = t.name;
    const wo = [], p = [], mitId = !t.sicht && !t.ohneRowid;
    for (const [c, f] of Object.entries(sicht.filter)) { if (!f.trim() || !t.spalten.some((x) => x.name === c)) continue; const m = f.trim().match(/^(<=|>=|<>|!=|=|<|>)\s*(.*)$/); if (m) { wo.push(`${M.q(c)} ${m[1]} ?`); p.push(m[2] !== '' && !Number.isNaN(+m[2]) ? +m[2] : m[2]); } else { wo.push(`${M.q(c)} LIKE ?`); p.push(`%${f.trim()}%`); } }
    const bed = wo.length ? ` WHERE ${wo.join(' AND ')}` : '', S = (sql) => { const x = db.prepare(sql, p), r = []; while (x.step()) r.push(x.get()); x.free(); return r; };
    let n = 0, z = []; try { n = S(`SELECT COUNT(*) FROM ${M.q(t.name)}${bed}`)[0][0]; sicht.ab = Math.min(sicht.ab, Math.max(0, n - 1)); z = S(`SELECT ${mitId ? 'rowid, ' : ''}* FROM ${M.q(t.name)}${bed}${sicht.sort ? ` ORDER BY ${M.q(sicht.sort[0])} ${sicht.sort[1]}` : ''} LIMIT ${SEITE} OFFSET ${sicht.ab}`); } catch (e) { melde(M.erklaere(e.message, db), 'schlecht'); }
    const wahl = h('select', { 'aria-label': 'Tabelle', onchange: () => { waehleTab(wahl.value); zeichneDaten(); } }, st.map((x) => h('option', { selected: x === t }, x.name)));
    const kopf = h('tr', {}, t.spalten.map((c) => { const d = sicht.sort?.[0] === c.name ? sicht.sort[1] : ''; return h('th', { 'aria-sort': d ? (d === 'ASC' ? 'ascending' : 'descending') : 'none' }, h('button', { type: 'button', title: 'Sortieren', onclick: () => { sicht.sort = d === 'ASC' ? [c.name, 'DESC'] : d === 'DESC' ? null : [c.name, 'ASC']; zeichneDaten(); } }, c.name, d === 'ASC' ? ' ▲' : d ? ' ▼' : '')); }), mitId && h('th', {}));
    const filter = h('tr', { class: 'filter' }, t.spalten.map((c) => h('td', {}, h('input', { type: 'text', 'data-f': c.name, value: sicht.filter[c.name] ?? '', placeholder: 'Filter', 'aria-label': `Filter für ${c.name}, zum Beispiel >5`, oninput: (e) => { sicht.filter[c.name] = e.target.value; sicht.ab = 0; const a = e.target.selectionStart; zeichneDaten(c.name); const i = platz.querySelector(`[data-f="${CSS.escape(c.name)}"]`); i?.setSelectionRange(a, a); } }))), mitId && h('td', {}));
    const koerper = z.map((r) => { const id = mitId ? r[0] : null, w = mitId ? r.slice(1) : r; return h('tr', {}, w.map((v, i) => { const td = zelle(v); if (mitId) { td.tabIndex = 0; td.title = 'Zum Ändern doppelklicken'; const auf = () => zelleAendern(td, t, t.spalten[i], id, v); td.addEventListener('dblclick', auf); td.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === td) { e.preventDefault(); auf(); } }); } return td; }), mitId && h('td', { class: 'tat' }, knopf('weg', 'Zeile löschen', () => { if (aendere(`DELETE FROM ${M.q(t.name)} WHERE rowid = ?`, [id])) zeichneDaten(); }, { nurSymbol: true }))); });
    platz.replaceChildren(h('div', { class: 'dbdaten' }, h('div', { class: 'dbkopf' }, wahl, mitId && knopf('plus', 'Neuer Datensatz', () => zeileDazu(t), { klasse: 'still' }), h('span', { class: 'hilfe' }, `${n} ${n === 1 ? 'Zeile' : 'Zeilen'}`), n > SEITE && [knopf('zurueck2', 'Vorige Seite', () => { sicht.ab = Math.max(0, sicht.ab - SEITE); zeichneDaten(); }, { nurSymbol: true, disabled: !sicht.ab }), h('span', { class: 'hilfe' }, `ab ${sicht.ab + 1}`), knopf('vor', 'Nächste Seite', () => { sicht.ab += SEITE; zeichneDaten(); }, { nurSymbol: true, disabled: sicht.ab + SEITE >= n })]), h('div', { class: 'rollt' }, h('table', { class: 'gitter bearbeitbar' }, h('thead', {}, kopf, filter), h('tbody', {}, koerper)))));
    if (fokus) platz.querySelector(`[data-f="${CSS.escape(fokus)}"]`)?.focus();
  }
  const alsWert = (t, c) => (t === '' ? null : /INT|REAL|NUM|DEC|FLOA|DOUB/i.test(c.typ) && !Number.isNaN(+t.replace(',', '.')) ? +t.replace(',', '.') : t);
  function zelleAendern(td, t, c, id, v) {
    const i = h('input', { type: 'text', value: v === null ? '' : String(v), 'aria-label': c.name }); let zu = false; td.replaceChildren(i); i.focus(); i.select();
    const fertig = (ja) => { if (zu) return; zu = true; if (ja && i.value !== (v === null ? '' : String(v))) aendere(`UPDATE ${M.q(t.name)} SET ${M.q(c.name)} = ? WHERE rowid = ?`, [alsWert(i.value, c), id]); zeichneDaten(); };
    i.addEventListener('keydown', (e) => { if (e.key === 'Enter') fertig(true); if (e.key === 'Escape') fertig(false); e.stopPropagation(); }); i.addEventListener('blur', () => fertig(true));
  }
  async function zeileDazu(t) {
    const auto = t.spalten.filter((c) => c.pk).length === 1 ? t.spalten.find((c) => c.pk && /^INTEGER$/i.test(c.typ)) : null, ein = t.spalten.map((c) => { let wahl = null; if (c.fk) { const ziel = M.zielspalte(c.fk, st); try { const r = db.exec(`SELECT * FROM ${M.q(c.fk.tabelle)} LIMIT 300`)[0], k = r.columns.indexOf(ziel); wahl = h('select', {}, h('option', { value: '' }, 'NULL'), r.values.map((z) => h('option', { value: z[k] }, z.slice(0, 3).join(' · ')))); } catch { /* Ziel leer oder fehlt */ } } return wahl ?? h('input', { type: 'text', placeholder: c === auto ? 'wird vergeben' : c.vorgabe ?? '' }); });
    while (await dialog(`Neuer Datensatz in ${t.name}`, h('div', {}, t.spalten.map((c, i) => h('label', { class: 'feld' }, `${c.name}${c.nn || c.pk && c !== auto ? ' *' : ''}`, ein[i]))), [['nein', 'Abbrechen'], ['ja', 'Einfügen']]) === 'ja') { const g = t.spalten.map((c, i) => [c, ein[i].value]).filter(([, v]) => v !== ''); if (aendere(g.length ? `INSERT INTO ${M.q(t.name)} (${g.map(([c]) => M.q(c.name)).join(', ')}) VALUES (${g.map(() => '?').join(', ')})` : `INSERT INTO ${M.q(t.name)} DEFAULT VALUES`, g.map(([c, v]) => alsWert(v, c)))) { zeichneDaten(); break; } }
  }

  // ---------------------------------------------------------------- Beziehungen
  function zeichneBild() {
    const l = st.filter((t) => !t.sicht); if (!l.length) { platz.replaceChildren(h('div', { class: 'dbstruktur' }, h('p', {}, 'Es gibt noch keine Tabelle.'))); return; }
    const Z = 24, k = new Map(), stufe = (t, n = 0) => (n > 12 ? 0 : Math.max(0, ...t.fk.filter((f) => f.tabelle.toLowerCase() !== t.name.toLowerCase()).map((f) => { const z = l.find((x) => x.name.toLowerCase() === f.tabelle.toLowerCase()); return z ? 1 + stufe(z, n + 1) : 0; }))), spalten = [];
    for (const t of l) (spalten[t.fk.length ? stufe(t) : 0] ??= []).push(t);
    // viele Tabellen ohne Beziehung: mehrere Spalten
    const dicht = spalten.flatMap((sp) => (sp.length > 4 ? [sp.slice(0, Math.ceil(sp.length / 2)), sp.slice(Math.ceil(sp.length / 2))] : [sp]));
    let x = 20; for (const sp of dicht) { let y = 20, br = 0; for (const t of sp) { const b = Math.max(140, ...t.spalten.map((c) => (c.name.length + c.typ.length) * 8.2 + 74), t.name.length * 9.5 + 30), hh = 34 + t.spalten.length * Z + 6; const lage = s.lage?.[t.name] ?? [x, y]; k.set(t.name, { t, x: lage[0], y: lage[1], b, h: hh }); y += hh + 34; br = Math.max(br, b); } x += br + 110; }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'dbbild'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Tabellen und ihre Beziehungen');
    const mal = () => {
      let o = '', li = ''; const alle = [...k.values()], W = Math.max(...alle.map((q2) => q2.x + q2.b)) + 30, H = Math.max(...alle.map((q2) => q2.y + q2.h)) + 30;
      for (const a of alle) for (const f of a.t.fk) { const b = alle.find((q2) => q2.t.name.toLowerCase() === f.tabelle.toLowerCase()); if (!b) continue; const zeile = (q2, n) => q2.y + 34 + Math.max(0, q2.t.spalten.findIndex((c) => c.name.toLowerCase() === (n ?? '').toLowerCase())) * Z + Z / 2, ya = zeile(a, f.von), yb = zeile(b, M.zielspalte(f, st)), links = a.x > b.x + b.b, rechts = a.x + a.b < b.x, xa = links ? a.x : a.x + a.b, xb = links ? b.x + b.b : rechts ? b.x : b.x + b.b, ra = links ? -1 : 1, rb = links ? 1 : rechts ? -1 : 1, w = Math.max(36, Math.abs(xa - xb) / 2), spa = a.t.spalten.find((c) => c.name === f.von), eins = spa?.u || spa?.pk && a.t.spalten.filter((c) => c.pk).length === 1; li += `<path d="M${xa} ${ya}C${xa + ra * w} ${ya} ${xb + rb * w} ${yb} ${xb} ${yb}" fill="none" stroke="var(--a-text)" stroke-width="2"/><text x="${xa + ra * 11}" y="${ya - 6}" text-anchor="middle">${eins ? 1 : 'n'}</text><text x="${xb + rb * 11}" y="${yb - 6}" text-anchor="middle">1</text>`; }
      for (const q2 of alle) o += `<g data-t="${esc(q2.t.name)}" style="cursor:move"><rect x="${q2.x}" y="${q2.y}" width="${q2.b}" height="${q2.h}" rx="4" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/><path d="M${q2.x} ${q2.y + 4}a4 4 0 0 1 4-4h${q2.b - 8}a4 4 0 0 1 4 4v26h${-q2.b}z" fill="var(--a)"/><text x="${q2.x + 11}" y="${q2.y + 21}" font-weight="700" style="fill:var(--a-ink)">${esc(q2.t.name)}</text>${q2.t.spalten.map((c, i) => `<text x="${q2.x + 11}" y="${q2.y + 34 + i * Z + 17}"${c.pk ? ' text-decoration="underline" font-weight="600"' : ''}>${c.fk ? '↑' : ''}${esc(c.name)}</text><text class="typ" x="${q2.x + q2.b - 10}" y="${q2.y + 34 + i * Z + 17}" text-anchor="end">${esc(c.typ)}</text>`).join('')}</g>`;
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = li + o;
    }; mal();
    svg.addEventListener('pointerdown', (e) => { const q2 = k.get(e.target.closest('[data-t]')?.dataset.t); if (!q2) return; e.preventDefault(); const x0 = e.clientX - q2.x, y0 = e.clientY - q2.y, m = (v) => { q2.x = Math.max(4, Math.round((v.clientX - x0) / 10) * 10); q2.y = Math.max(4, Math.round((v.clientY - y0) / 10) * 10); mal(); }, u = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); (s.lage ??= {})[q2.t.name] = [q2.x, q2.y]; ctx.geaendert(); }; addEventListener('pointermove', m); addEventListener('pointerup', u); addEventListener('pointercancel', u); });
    platz.replaceChildren(h('div', { class: 'dbstruktur' }, svg));
  }
  function zeige(m) {
    modus = m; s.bereich = m; undo.disabled = !stapel.length; titel.textContent = s.name;
    if (!db) return;
    if (m === 'sql') { platz.replaceChildren(sqlTeil); zeichneListe(); zeichneErgebnis(); editor.requestMeasure(); } else if (m === 'struktur') zeichneStruktur(); else if (m === 'daten') zeichneDaten(); else zeichneBild();
  }
  const api = {
    holen: () => s,
    async setzen(n) {
      const nr = ++ladung; s = { ...leer(), ...structuredClone(n) }; stapel = []; ergebnis = []; schmal = false; sicht = { sort: null, filter: {}, ab: 0 }; tabelle = null; const vorher = db; db = null; titel.textContent = s.name;
      let neu; try { neu = await M.oeffne(s); } catch (e) { if (nr === ladung) platz.replaceChildren(h('div', { class: 'dbstruktur' }, h('p', {}, `Die Datenbank ließ sich nicht laden: ${e.message}`))); return; }
      vorher?.close(); if (nr !== ladung) { neu.close(); return; } db = neu; st = M.struktur(db); editor.dispatch({ effects: sprache.reconfigure(syntax()) }); setzeSql(s.sql ?? ''); const b = s.bereich ?? 'sql'; reihe.setze(b); zeige(b);
    },
    weg() { ladung++; editor.destroy(); db?.close(); db = null; },
  };
  return api;
}
