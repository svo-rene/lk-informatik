// Python ausführen: sichtbar mit Bühne oder verborgen zum Prüfen. Der Interpreter ist Natter (vendor/natter).
import * as N from '../../vendor/natter/natter-web.js';
import { liesTk } from './tk-py.js';
import { brauchtZufall, zufall } from './zufall-py.js';
import { liesModul, istDatenbank as istDb, /*[p-sqlite*/ vorbereiten as ladeVorher /*]*/ } from './module-py.js';
import { erklaere, nurCode, schreibfehler, unsichtbares, wieCPython } from './hinweise.js';
import { findeFremd, sagFremd } from '../../js/fremdzeichen.js';
import { PAKET, adresse } from '../../js/umgebung.js';

const KARA = 'vendor/natter/bilder/kara/';

export const { createConsole, detectModules } = N;
// Gehört zu Python, fehlt aber im eingebauten Interpreter
const FEHLT = new Set('ascii bytearray complex dir eval exec exit format globals help locals memoryview quit'.split(' '));
const FEHLT_MODUL = new Set('array asyncio base64 calendar decimal enum fractions graphlib logging operator pathlib pygame secrets shutil socket threading timeit traceback unittest uuid zlib'.split(' '));
const DATENTYPEN = new Set('bool bytes complex dict float frozenset int list range set str tuple'.split(' '));
/** Meldungen mit den Fachwörtern aus dem Unterricht (Attribut, Parameter, Datentyp); null: die vom Interpreter passt. */
function fachsprache(e, quelle) {
  const p = e.params ?? {};
  if (e.code === 'err.script.nameUnbound' && FEHLT.has(p.name) && !new RegExp(`(^|\\s)(def\\s+${p.name}\\b|${p.name}\\s*=[^=])`, 'm').test(quelle)) return `${p.name}() gibt es in diesem Python nicht.${p.name === 'format' ? ' Nimm einen f-String, zum Beispiel f"{x:.2f}".' : /^(exit|quit)$/.test(p.name) ? ' Zum Beenden: import sys und dann sys.exit().' : ''}`;
  // Der Interpreter hält Namen wie toString für Module (er schlägt sie in einer JavaScript-Tabelle nach)
  if (e.code === 'err.script.nameUnbound' && p.name in {}) return `„${p.name}“ gibt es in Python nicht.${p.name === 'toString' ? ' Einen Wert macht str() zum Text.' : ''}`;
  if (e.code !== 'err.script.attr' || (p.what && p.what !== 'class')) return null;
  const [, art, n] = p.type.match(/^(module|type object) '(.+)'$/) ?? [], x = `„${p.name}“`;
  const t = art === 'module' ? `Das Modul ${n} hat kein Attribut und keine Funktion ${x}.` : art ? `Die Klasse ${n} hat kein Attribut und keine Methode ${x}.`
    : DATENTYPEN.has(p.type) ? `Der Datentyp ${p.type} hat kein Attribut und keine Methode ${x}.` : /function|method/.test(p.type) ? `Eine Funktion hat kein Attribut ${x}. Fehlen vor dem Punkt die Klammern für den Aufruf?`
    : `Ein Objekt der Klasse ${p.type} hat kein Attribut und keine Methode ${x}.`;
  return t + (p.suggestion ? ` Meintest du „${p.suggestion}“?` : '');
}
/** Aus dem Traceback die Stellen in Modulen (und ihre Quelltextzeilen) weglassen */
const ohneModule = (tb, eigen) => { let weg = false; return tb.split('\n').filter((z) => { const m = z.match(/^  File "([^"]+)"/); if (m) weg = !eigen(m[1]); else if (!z.startsWith('    ')) weg = false; return !weg; }).join('\n'); };
/** Meldungen, bei denen die Spalte des Interpreters wirklich die Ursache trifft */
const GENAU = /^(Vor |Am Ende der Zeile (?!davor)|Hinter „[^“]*“ fehlt noch|Die Zeile ist noch nicht fertig|„[^“]+“ steht zweimal|„:=“|In den \{ \}|Der Text in Anführungszeichen passt|Für die Zuweisung|Kommazahlen|Hier |Das Zeichen)/;
/** Fehlermeldung auf Deutsch; ergänzt, was der Interpreter nicht weiß. o: { source, files, file: gestartete Datei }.
 *  Ergebnis: { title, text, line, file, kind, traceback, trace, knopf?: [Beschriftung, Datei, Zeile] }. Konsole, Shell,
 *  Prüfen und die Diagramme zeigen genau das. */
export function describeError(e, o = {}) {
  const d = N.describeError(e, o); d.roh = d.text;
  const haupt = o.file ?? 'main.py', dateien = Object.fromEntries(Object.entries({ ...o.files, ...(o.source !== undefined ? { [haupt]: o.source } : {}) }).filter(([n, t]) => /\.py$/.test(n) && !n.startsWith('.') && istText(t)));
  const eigen = (f) => !f || f === haupt || f.startsWith('<') || dateien[f] !== undefined;
  const zuStelle = (datei, zeile) => { d.file = datei; d.line = zeile; d.title = `${d.kind}${datei && datei !== haupt ? ` in ${datei}, Zeile ` : ' in Zeile '}${zeile}`; };
  if (d.file === 'random.py') {
    const nr = d.traceback.split('\n').at(-1), typ = nr.match(/^'(\w+)' object cannot/)?.[1] ?? nr.match(/: '(\w+)' object/)?.[1], M = [[/empty sequence/, 'Aus einer leeren Liste kann nichts gewählt werden.'], [/empty range/, 'Der Bereich ist leer.'], [/zero step/, 'Die Schrittweite darf nicht 0 sein.'], [/Sample larger/, 'Es sollen mehr Elemente gezogen werden, als vorhanden sind.'], [/number of weights/, 'Es muss genauso viele Gewichte wie Elemente geben.'], [/Total of weights/, 'Die Gewichte dürfen nicht alle 0 sein.'], [/cannot be interpreted as an integer/, `Hier wird eine Ganzzahl gebraucht, nicht „${typ}“.`], [/item assignment/, `Hier wird eine Liste gebraucht, nicht „${typ}“.`]];
    d.text = M.find(([r]) => r.test(nr))?.[1] ?? d.text;
  }
  // Gemeldet wird die letzte Stelle im eigenen Programm, nicht die im Modul (sqlite3, queue, heapq, turtle, tkinter …)
  if (!eigen(d.file)) {
    const hier = d.trace?.filter((x) => eigen(x.file) && x.line).at(-1);
    if (hier) { zuStelle(hier.file, hier.line); d.trace = d.trace.filter((x) => eigen(x.file)); d.traceback = ohneModule(d.traceback, eigen); }
  }
  if (/fileNotFound/.test(d.text)) d.text = `${d.traceback?.match(/No such file or directory: '([^'\n]+)'/)?.[1].replace(/^/, '„').replace(/$/, '“') ?? 'Diese Datei'} gibt es hier nicht. Lege die Datei mit „+“ an oder öffne sie über „Datei“.`;
  /*[p-sqlite*/ if (/^(Operational|Integrity|Programming)Error$/.test(d.kind)) { const l = [[/no such table: (.+)/, 'Die Tabelle „$1“ gibt es in der Datenbank nicht.'], [/table "?([^"]+?)"? already exists/, 'Die Tabelle „$1“ gibt es schon. Mit CREATE TABLE IF NOT EXISTS läuft das Programm auch beim zweiten Mal.'], [/no such column: (.+)/, 'Die Spalte „$1“ gibt es nicht. Texte stehen in SQL in einfachen Anführungszeichen.'], [/UNIQUE constraint failed: (.+)/, 'Diesen Wert gibt es schon, „$1“ muss eindeutig sein.'], [/NOT NULL constraint failed: (.+)/, '„$1“ darf nicht leer bleiben.'], [/FOREIGN KEY constraint failed/, 'Der Fremdschlüssel passt nicht: Den Datensatz, auf den er zeigt, gibt es nicht, oder er wird noch gebraucht.'], [/CHECK constraint failed: (.+)/, 'Die Bedingung „$1“ ist verletzt.'], [/near "(.+)": syntax error/, 'Im SQL-Befehl stimmt etwas bei „$1“ nicht.'], [/incomplete input/, 'Der SQL-Befehl ist nicht vollständig.'], [/uses (\d+), and there are (\d+) supplied/, 'Der SQL-Befehl hat $1 Platzhalter, übergeben wurden $2 Werte.'], [/Cannot operate on a closed database/, 'Die Verbindung zur Datenbank ist schon geschlossen.'], [/file is not a database/, 'Diese Datei ist keine SQLite-Datenbank.'], [/only execute one statement/, 'execute führt nur einen Befehl aus. Für mehrere gibt es executescript.']].map(([r, t]) => [d.text.match(r), t]).find(([m]) => m); if (l) d.text = l[1].replace(/\$(\d)/g, (_, i) => l[0][i]); } /*]*/
  if (/^Bytes \(b/.test(d.text)) d.text = 'Bytes mit b"…" kennt dieses Python nicht. Schreib stattdessen "…".encode().';
  const m = d.text.match(/^Das Modul „([\w.]+)“ gibt es nicht/);
  if (m) d.text = `Das Modul „${m[1]}“ gibt es hier nicht.${FEHLT_MODUL.has(m[1]) ? '' : /^(pandas|sklearn|scipy|tensorflow|torch|keras)/.test(m[1]) ? ' Vorhanden sind unter anderem csv, json, numpy und matplotlib.' : ' Ist es eine eigene Datei, dann lege sie mit „+“ an oder öffne sie über „Datei“.'}`;
  // zeile: ohne Texte (auch mehrzeilige) und Kommentare, dort dürfen „…“ stehen
  const quelle = dateien[d.file] ?? o.source ?? '', zeile = nurCode(quelle).split('\n')[d.line - 1] ?? '';
  const k = erklaere(e, d, dateien, quelle);
  if (k) { d.text = k.text; d.knopf = k.knopf; if (k.ort) zuStelle(...k.ort); } else d.text = fachsprache(e, quelle) ?? d.text;
  const schreib = /^(SyntaxError|IndentationError|TabError)$/.test(d.kind), gemeldet = d.line;
  d.text = d.text.replace(/in Natter(?![\w])/g, 'in diesem Python');
  // Im Editor wird die Spalte nur unterstrichen, wenn die Meldung auch diese Stelle meint
  let genau = true, letzte = null; // letzte: die letzte Zeile des Tracebacks, wenn die Ursache eine andere ist
  if (schreib) { const t = schreibfehler(e, quelle, d.line); if (t) { d.text = t.text; letzte = t.letzte; genau = GENAU.test(t.text); if (t.zeile) zuStelle(d.file, t.zeile); } }
  // Zeichen, die wie Anführungszeichen oder Hochzahlen aussehen, sind für Python Schreibfehler, auch wenn der Interpreter sie für Namen hält
  const fremd = /^(NameError|SyntaxError)$/.test(d.kind) && (findeFremd(zeile, ['anfuehrung']) || d.kind === 'NameError' && /[²³]/.test(e.params?.name) && { hoch: true });
  if (fremd) {
    d.text = fremd.hoch ? 'Hochzahlen schreibt man mit **, zum Beispiel a**2.' : sagFremd(fremd);
    if (d.kind === 'NameError') { d.kind = 'SyntaxError'; zuStelle(d.file, d.line); d.traceback = d.traceback.replace(/[^\n]*$/, fremd.hoch ? 'SyntaxError: invalid character' : `SyntaxError: invalid character '${fremd.zeichen}' (${fremd.code})`); }
  }
  // Ein unsichtbares Zeichen ist dann die wahre Ursache
  const u = (schreib || d.kind === 'NameError' && /[\u00a0\u00ad\u2000-\u200f\u202f\u2060\ufeff]/.test(`${e.params?.name}${e.params?.suggestion}`)) && unsichtbares(schreib ? { [d.file]: quelle } : dateien);
  if (u) { d.text = u.text; d.knopf = [u.knopf[0], schreib ? d.file : u.knopf[1], u.knopf[2]]; }
  if (d.kind === 'TabError' && !u) d.knopf = ['Tabs in Leerzeichen wandeln', d.file, d.line, 'tabs'];
  if (e.code === 'err.script.nameUnbound') d.fehlt = e.params?.name;
  const l = d.traceback.split('\n'); l[l.length - 1] = letzte ?? wieCPython(e, l.at(-1));
  if (d.line !== gemeldet) { // die Ursache steht weiter oben: dort zeigen, wie CPython
    const i = l.findLastIndex((x) => /^  File "/.test(x)), q = quelle.split('\n')[d.line - 1]?.trim();
    if (i >= 0 && q) { l.splice(i, l.length - 1 - i, l[i].replace(/line \d+/, 'line ' + d.line), '    ' + q); l[l.length - 1] = letzte ?? `SyntaxError: '${d.text.match(/^Die Klammer (.)/)?.[1] ?? '('}' was never closed`; }
  } else if (schreib && !u && /^err\.script\.(unexpected|expected|badChar|badNumber)$/.test(e.code) && e.col > 0 && l.at(-2)?.startsWith('    ')) {
    const q = quelle.split('\n')[d.line - 1] ?? '', ab = e.col - 1 - q.match(/^\s*/)[0].length;
    if (ab >= 0 && ab <= q.trim().length) { if (genau) d.spalte = e.col; l.splice(l.length - 1, 0, ' '.repeat(4 + ab) + '^'); }
  }
  d.traceback = l.join('\n');
  return d;
}
/** Bilder für Kara: vom Server oder aus der heruntergeladenen Fassung */
export const BILDER = PAKET ? { baseUrl: '/', catalog: { assets: Object.entries(PAKET.dateien).filter(([n]) => n.startsWith(KARA)).map(([n, file]) => ({ name: n.slice(KARA.length, -4), file })) } } : { baseUrl: adresse('vendor/natter/bilder/') };
export const istText = (v) => typeof v === 'string' && !v.startsWith('data:image');
export const istDatenbank = (v) => istDb(v);
/** Vor dem Start nachladen, was die Module eines Programms brauchen */
export const vorbereiten = async (dateien) => { /*[p-sqlite*/ await ladeVorher(dateien); /*]*/ };
const textdateien = (d) => Object.fromEntries(Object.entries(d).filter(([, v]) => istText(v)));
/** Benutzt das Programm (oder eine seiner Dateien) tkinter? */
export const nutztTk = (dateien) => Object.entries(dateien).some(([n, t]) => /\.py$/.test(n) && /^\s*(import|from)\s+tkinter\b/m.test(t));
/** Die gestartete Datei und alles, was sie selbst oder über andere Dateien importiert */
export function beteiligt(dateien, haupt) {
  const da = {}, offen = [haupt];
  while (offen.length) {
    const n = offen.pop(); if (n in da || !(n in dateien)) continue; da[n] = dateien[n];
    for (const [, von, namen, liste] of String(dateien[n]).matchAll(/^[ \t]*(?:from[ \t]+([\w.]+)[ \t]+import[ \t]+([^#\n]+)|import[ \t]+([^#\n]+))/gm)) {
      const teile = (t) => t.split(',').map((x) => x.trim().split(/\s/)[0].replace(/[()]/g, '')).filter(Boolean), wege = von ? [von, ...teile(namen).map((x) => `${von}.${x}`)] : teile(liste);
      for (const w of wege) { const p = w.replace(/^\.+/, '').replaceAll('.', '/'); offen.push(...Object.keys(dateien).filter((k) => k === `${p}.py` || k.endsWith(`/${p}.py`) || k === `${p}/__init__.py`)); }
    }
  }
  return da;
}
/** Natter lädt das Fensterpaket nach, sobald eine Datei guizero importiert – tkinter braucht daraus nur die Brücke zur Seite. */
const nutztSql = (d) => Object.entries(d).some(([n, t]) => /\.py$/.test(n) && /\bsqlite3\b/.test(t));
export const laufDateien = (d) => ({ ...textdateien(d), ...(nutztTk(d) || nutztSql(d) ? { '.fenster.py': (nutztTk(d) ? 'import guizero\n' : '') + 'import json\n' } : {}) });
/** Natter meldet eine letzte Zeile nur aus Leerzeichen (nach Enter in einem Block) als falsches Zeichen: vorher leeren.
 *  Die Zeilennummern bleiben. */
export const ohneRest = (t) => String(t).replace(/(?<![^\n])[ \t\f\r]+$/, '');
/** host.ersatz ist eine kleine Ergänzung in vendor/natter: Damit geht ein eigenes Modul dem eingebauten vor. */
export const macheRunner = (o = {}) => {
  let fest = false, eigen = {}; const r = N.createRunner({ ...o, host: { readModule: (n) => liesTk(n) ?? (n.replaceAll('.', '/') + '.py' in eigen ? null : liesModul(n)), ersatz: (n) => (n === 'random' && fest ? zufall() : null), ...o.host }, globals: { ...N.karaGlobals() } }), { run } = r;
  r.use({ start: ({ vm }) => { delete vm.opts.files?.['.fenster.py']; } });
  r.run = (code, w = {}) => { const files = w.files && Object.fromEntries(Object.entries(w.files).map(([n, t]) => [n, /\.py$/.test(n) ? ohneRest(t) : t])); eigen = files ?? {}; fest = brauchtZufall({ ...files, 'main.py': code }); return run.call(r, ohneRest(code), files ? { ...w, files } : w); }; return r;
};
export const module = { createTurtle: N.createTurtle, createKara: N.createKara, createPgzero: N.createPgzero, createForms: N.createForms, createPlot: N.createPlot };

/** Der Rahmen der Funktion, in der das Programm angehalten ist (null: nicht angehalten oder auf oberster Ebene). */
function angehalten(vm) {
  for (const t of vm?.tasks?.values() ?? []) if (t.state === 'paused') { const f = t.frames.at(-1), c = f && vm.codes[f.code]; return c && c.name !== '<module>' ? { f, c } : null; }
  return null;
}
/** Wo seine lokalen Variablen liegen: Name → [Ablage, Stelle] */
const plaetze = ({ f, c }) => new Map([...c.varnames.map((n, i) => [n, [f.locals, i]]), ...c.cellvars.map((n, i) => [n, [f.cells[i], 'v']]), ...c.freevars.map((n, i) => [n, [f.cells[c.cellvars.length + i], 'v']])]);
/** Die lokalen Variablen dort, Name → Wert */
export function rahmen(runner) {
  const a = angehalten(runner?.vm);
  return a && new Map([...plaetze(a)].map(([n, [o, k]]) => [n, o[k]]).filter(([n, v]) => v !== undefined && !n.startsWith('.')));
}
/** Die Attribute eines Objekts, wie die Variablentabelle sie braucht (null: es ist kein Objekt mit Attributen). */
export function attribute(runner, obj) {
  const vm = runner?.vm; if (!vm || !obj?.cls || !(obj.dict instanceof Map) || !obj.dict.size) return null;
  const alt = vm.globals; vm.globals = obj.dict; // inspect() beschreibt Namensräume, hier den des Objekts
  try { return vm.inspect(null).globals.map((v) => ({ name: v.name.replace(/^_[^_].*?(?=__)/, ''), type: v.type, value: v.value, wert: obj.dict.get(v.name) })); } finally { vm.globals = alt; }
}

/** Globale Namen, die nur ein Import hereingeholt hat (from turtle import *: Turtle, Terminator …), für die Variablentabelle.
 *  Ausgeblendet wird nur, was noch genau den Wert aus dem Modul hat. Was aus eigenen Dateien kommt, bleibt stehen. */
export function importiert(runner) {
  const vm = runner?.vm, namen = new Set(); if (!vm) return namen;
  const dateien = vm.opts.files ?? {}, quellen = [...Object.entries(dateien).filter(([n]) => n.endsWith('.py')).map(([, t]) => t), ...(runner.shellTexte ?? [])];
  for (const q of quellen) for (const [, von, liste] of String(q).replace(/\\\r?\n/g, ' ').matchAll(/(?:^|;)[ \t]*from[ \t]+(\w[\w.]*)[ \t]+import\b[ \t]*(\([^)]*\)|[^#;\n]*)/gm)) {
    const pfad = von.replaceAll('.', '/'), m = vm.moduleCache.get(von);
    if (!m || dateien[pfad + '.py'] !== undefined || dateien[pfad + '/__init__.py'] !== undefined) continue;
    const paare = liste.trim() === '*' ? vm.moduleNames(m).map((n) => [n]) : liste.replace(/#.*$/gm, '').replace(/[()]/g, '').split(',').map((x) => x.trim().split(/\s+as\s+/));
    for (const [n, als = n] of paare) if (vm.globals.has(als)) try { if (Object.is(vm.globals.get(als), m.ns ? m.ns.get(n) : vm.getattr(null, m, n))) namen.add(als); } catch (e) { if (!e.code) throw e; }
  }
  return namen;
}

/** Einen Ausdruck oder eine Anweisung im Namensraum des Programms ausführen (Shell). */
let nr = 0;
export function shell(runner, quelle, dateien = {}, haupt = 'main.py') {
  const vm = runner.vm, bau = vm.newFrame;
  (runner.shellTexte ??= []).push(quelle);
  // Angehalten in einer Funktion: die Konsole sieht auch deren lokale Variablen (und self).
  const lokal = /*[p-debug*/ rahmen(runner) ?? /*]*/ null, raum = lokal ? new Map([...vm.globals, ...lokal]) : vm.globals;
  // Zurückgeschrieben wird nur, was die Eingabe selbst neu zugewiesen hat: Eine aufgerufene Funktion kann inzwischen Globales geändert haben.
  const vorher = lokal && new Map(raum);
  const zurueck = () => { if (!lokal) return; const wo = plaetze(angehalten(vm)); for (const [n, v] of raum) { if (vorher.has(n) && vorher.get(n) === v) continue; if (wo.has(n)) { const [o, k] = wo.get(n); o[k] = v; } else if (n !== '_') vm.globals.set(n, v); vorher.set(n, v); } };
  const lade = (src) => {
    vm.newFrame = (c, z, ns) => bau.call(vm, c, z, ns?.get?.('__package__') !== undefined && ns.get('__name__')?.startsWith('<shell') ? raum : ns);
    vm.syncBudget = 5e6;
    try { return vm.loadModule(`<shell ${++nr}>`, src, null, { file: '<shell>' }); } finally { vm.newFrame = bau; }
  };
  const text = (e) => {
    const j = e.toJSON ? e.toJSON() : e;
    // Die Shell kann nicht warten und kennt nur, was schon gelaufen ist
    if (j.code === 'err.script.expectedIndent' && /:\s*$/.test(nurCode(quelle))) return 'Die Shell nimmt nur eine Zeile. Schleifen, if, def und class schreibst du in den Editor.';
    const warten = j.params?.what === 'waitInSync' && quelle.match(/(?<![\w])(input|sleep|mainloop)\s*\(/)?.[1];
    if (warten) return `${warten}() geht in der Shell nicht. Schreib die Zeile ins Programm und drücke „Start“.`;
    const n = j.code === 'err.script.nameUnbound' && j.params.name, wo = n && Object.keys(dateien).filter((x) => /\.py$/.test(x) && new RegExp(`^(?:def|class)\\s+${n}(?![\\wÄÖÜäöüß])|^${n}\\s*=(?!=)`, 'm').test(nurCode(dateien[x])));
    if (wo?.length) return !wo.includes(haupt) ? `„${n}“ steht in ${wo[0]}. Die Shell kennt es erst nach dem Import: from ${wo[0].slice(0, -3).replaceAll('/', '.')} import ${n}`
      : runner.state === 'error' ? `„${n}“ steht in ${haupt}, aber der letzte Lauf hat vorher mit einem Fehler abgebrochen. Behebe den Fehler und drücke „Start“.`
      : `„${n}“ steht in ${haupt}, wurde aber noch nicht ausgeführt. Drücke zuerst „Start“, dann kennt die Shell die Namen aus deinem Programm.`;
    const d = describeError(j, { source: quelle, file: '<shell>', files: vm.opts.files });
    return d.title.replace(/\s*(in|\()?\s*(Zeile|<shell>).*$/, '').replace(/[ ,:(]+$/, '') + ': ' + d.text;
  };
  const wert = quelle.trim();
  if (!wert) return { text: '' };
  try { lade(`_ = (${wert}\n)`); zurueck(); const v = raum.get('_'); return { text: v === null || v === undefined ? '' : vm.repr(v) }; } catch (e) { if (!e.code) throw e; if (e.kind !== 'SyntaxError') return { fehler: text(e) }; }
  try { lade(quelle); zurueck(); return { text: '' }; } catch (e) { if (!e.code) throw e; return { fehler: text(e) }; }
}

/** Programm ohne Oberfläche ausführen. eingaben: Zeilen für input(); danach wird, wenn „weiter“ gesetzt ist, immer 1 geantwortet. */
export async function stumm(code, { dateien = {}, eingaben = [], weiter = false, zeit = 4000 } = {}) {
  let aus = '', fehler = null, wartet = false, n = 0, wurzel = null;
  const r = macheRunner({ timeScale: 0, onOutput: (t, k) => { if (k !== 'input' && aus.length < 2e5) aus += t; }, onError: (e, c) => { fehler = describeError(e, { source: c.source, files: c.files }); }, onInput: () => { if (weiter && n++ < 200) r.sendInput('1'); else { wartet = true; r.stop(); } } });
  // Ein Fehler in einer Ereignismethode beendet das Fenster nicht, zählt beim Prüfen aber.
  const imFenster = (x) => { const e = x?.scriptError; if (e) fehler ??= describeError(e.toJSON?.() ?? e, { source: code, files: dateien }); r.stop(); };
  r.use({ host: { forms(op, d) { if (op === 'tk-neu' && d.art === 'fenster') wurzel ??= d.id; if (op === 'tk-fehler') imFenster(d.fehler); return op === 'image' ? { width: 100, height: 40 } : null; } }, waits: { 'forms-event': (w, c) => c.resume(w.poll || !wurzel ? '[]' : JSON.stringify([{ a: 'zu', id: wurzel }])), 'forms-dialog': (w, c) => c.resume(null), plot: (w, c) => c.resume(null) } });
  await vorbereiten({ ...dateien, 'main.py': code });
  const uhr = setTimeout(() => { fehler ??= { title: 'Zeit abgelaufen', text: 'Das Programm wurde nach einigen Sekunden nicht fertig. Läuft eine Schleife endlos?', line: 0 }; r.stop(); }, zeit);
  const stand = await r.run(code, { files: laufDateien({ ...dateien, 'main.py': code }), inputs: eingaben });
  clearTimeout(uhr);
  return { aus, fehler, wartet, stand, vm: r.vm, runner: r };
}

const eng = (t) => t.replace(/\s+/g, ' ').trim();
const knapp = (t) => eng(t).replace(/ ?([(),]) ?/g, '$1');
/** „for, vieleck(6, 50)“ an den Kommas trennen, aber nicht in Klammern oder Anführungszeichen. */
function aufgezaehlt(z) {
  const l = ['']; let tief = 0, q = '';
  for (const c of z) {
    if (q) q = c === q ? '' : q; else if (c === '"' || c === "'") q = c; else if ('([{'.includes(c)) tief++; else if (')]}'.includes(c)) tief--;
    if (c === ',' && !q && !tief) l.push(''); else l[l.length - 1] += c;
  }
  return (tief || q ? z.split(',') : l).map((x) => x.trim()).filter(Boolean); // „print(“ allein bleibt trennbar
}
const ZAHL = /-?\d+(?:[.,]\d+)?/g, wert = (t) => +t.replace(',', '.');
/** Steht die verlangte Ausgabe da? Eine Zahl zählt nur ganz: „50“ steckt weder in „500“ noch in „-50“ oder „50.5“. */
export function ausgabeDa(aus, soll) {
  const a = eng(aus), t = eng(soll);
  if (t.match(ZAHL)?.[0] === t) return (a.match(ZAHL) ?? []).some((z) => wert(z) === wert(t));
  // Text: Die Fundstelle darf am Anfang und Ende keine Zahl zerschneiden
  for (let i = a.indexOf(t); i >= 0; i = a.indexOf(t, i + 1)) {
    if (!(/^\d/.test(t) && /(\d[.,]?|(^|\s)-)$/.test(a.slice(0, i))) && !(/\d$/.test(t) && /^[.,]?\d/.test(a.slice(i + t.length)))) return true;
    if (i >= a.length) break;
  }
  return false;
}
/** Prüfungen aus einem Aufgabenblatt. */
export async function pruefe(s, spec) {
  const datei = spec.datei ?? (s.dateien['main.py'] !== undefined ? 'main.py' : s.offen), code = s.dateien[datei] ?? '', out = [], zeilen = (t) => (t === undefined ? [] : t.split('\n'));
  const dateien = { ...s.dateien }, ein = zeilen(spec.eingabe).map((z) => z.split(/\s*[,|]\s*/));
  const ohneText = code.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""').replace(/#.*$/gm, '');
  const wort = (w) => (/^\w+$/.test(w) ? new RegExp(`(?<![\\w.])${w}(?!\\w)`).test(ohneText) || new RegExp(`\\.${w}\\b`).test(ohneText) : knapp(code).includes(knapp(w)));
  for (const w of zeilen(spec.enthaelt).flatMap(aufgezaehlt)) out.push({ ok: wort(w), text: wort(w) ? `${w} wird benutzt.` : `${w} kommt noch nicht vor.` });
  for (const w of zeilen(spec.ohne).flatMap(aufgezaehlt)) out.push({ ok: !wort(w), text: wort(w) ? `${w} soll hier nicht vorkommen.` : `${w} kommt nicht vor.` });
  const zeig = (l) => (l?.length ? ` bei der Eingabe ${l.join(', ')}` : '');
  // Ein Laufzeitfehler: mit der ersten Eingabe, bei der er kam (gleiche Meldungen fasst die Karte zusammen), und seiner Zeile
  const erste = new Map(), zeilenZahl = code.split('\n').length;
  const lauffehler = (f, e) => { const k = f.title + f.text; if (!erste.has(k)) erste.set(k, e); return { ok: false, text: `${f.file === 'main.py' && f.line > zeilenZahl ? f.kind : f.title}${zeig(erste.get(k))}: ${f.text}`, ...(f.line && f.line <= zeilenZahl && f.file ? { wo: { datei: f.file === 'main.py' ? datei : f.file, zeile: f.line } } : {}) }; };
  // Wird ein Lauf nicht fertig, werden die übrigen Tests nicht auch noch abgewartet
  let zuLang = null;
  const laufe = async (c, o) => zuLang ?? stumm(c, o).then((r) => { if (r.fehler?.title === 'Zeit abgelaufen') zuLang = r; return r; });
  const mitAusgabe = zeilen(spec.ausgabe);
  for (let i = 0; i < mitAusgabe.length; i++) {
    const e = ein[i] ?? ein.at(-1) ?? [], schon = zuLang, r = await laufe(code, { dateien, eingaben: e }), soll = mitAusgabe[i], da = !schon && ausgabeDa(r.aus, soll);
    if (da) out.push({ ok: true, text: `Ausgabe ${soll}${zeig(e)} stimmt.` });
    else if (r.fehler) out.push(lauffehler(r.fehler, e));
    else if (r.wartet) out.push({ ok: false, text: `Das Programm fragt öfter nach einer Eingabe als erwartet${zeig(e)}.` });
    else {
      const aus = eng(r.aus), punkt = (t) => t.replace(/(\d),(?=\d)/g, '$1.');
      const nur = ausgabeDa(punkt(aus), punkt(soll)) ? '\nNur Komma und Punkt sind verschieden.' : ausgabeDa(aus.toLowerCase(), soll.toLowerCase()) ? '\nNur Groß- und Kleinschreibung sind verschieden.' : '';
      out.push({ ok: false, text: `${e.length ? `Eingabe: ${e.join(', ')}\n` : ''}Erwartet: ${soll}\nAusgegeben: ${!aus ? 'nichts' : aus.length > 120 ? '…' + aus.slice(-120) : aus}${nur}` });
    }
  }
  const rufe = zeilen(spec.aufruf).filter((z) => z.trim()).map((z) => { const vor = z.split(/;\s+/), m = vor.pop().match(/^(.*?)(?:\s(?:=|->|→)\s(.*))?$/); return [m[1].trim(), m[2]?.trim() ?? 'True', vor]; });
  if (rufe.length) {
    const T = '\u0001', test = rufe.map(([a, b, vor], i) => `\ntry:\n${vor.map((v) => `    ${v}\n`).join('')}    __a = (${a})\n    __b = (${b})\n    print("${T}${i}|" + str(int(__a == __b and (type(__a) == bool) == (type(__b) == bool) or type(__a) in (int, float) and type(__b) in (int, float) and abs(__a - __b) < 1e-6)) + "|" + repr(__a))\nexcept Exception as __e:\n    print("${T}${i}|2|" + type(__e).__name__ + ": " + str(__e))\n`).join('');
    let r = await laufe(code + '\n' + test, { dateien, eingaben: ein[0] ?? [], weiter: true });
    // Ein Schreibfehler soll vom Programm allein gemeldet werden: Sonst zählt der Testcode mit (falsche Zeile, falsche Ursache)
    if (/^(SyntaxError|IndentationError|TabError)$/.test(r.fehler?.kind)) { const allein = await stumm(code, { dateien, eingaben: ein[0] ?? [], weiter: true }); if (allein.fehler) r = allein; }
    const erg = new Map([...r.aus.matchAll(/\u0001(\d+)\|(\d)\|([^\n]*)/g)].map((m) => [+m[1], [m[2], m[3]]]));
    for (const [i, [a0, b, vor]] of rufe.entries()) {
      const a = [...vor, a0].join('; '), e = erg.get(i); if (!e && r.fehler && out.at(-1)?.abbruch) continue;
      if (!e) { out.push({ ...(r.fehler ? lauffehler(r.fehler, ein[0] ?? []) : { ok: false, text: `${a} ließ sich nicht aufrufen.` }), abbruch: true }); continue; }
      const liefert = e[0] === '2' ? await aufDeutsch(a, e[1], [...vor, `__a = (${a0})`]) : e[1];
      out.push({ ok: e[0] === '1', text: e[0] === '1' ? `${a} ergibt ${b}.` : e[0] === '2' ? `${a} soll ${b} ergeben. ${liefert}` : `${a} soll ${b} ergeben, liefert aber ${liefert}.${liefert === 'None' && b !== 'None' ? ' Fehlt ein return? print() zeigt nur an.' : ''}` });
    }
  }
  /** Die Meldung eines Aufrufs, der abgebrochen ist: noch einmal ohne try ausführen, dann ist sie deutsch wie beim Start. */
  async function aufDeutsch(a, englisch, schritte) {
    const f = (await stumm([code, ...schritte].join('\n') + '\n', { dateien, eingaben: ein[0] ?? [], weiter: true })).fehler;
    if (!f) return `Dabei entsteht ein Fehler: ${englisch}`;
    const fehlt = f.fehlt;
    if (fehlt && new RegExp(`(?<![\\wÄÖÜäöüß])${fehlt}\\s*\\(`).test(a)) {
      const gleich = (t) => t.toLowerCase().replaceAll('_', ''), anders = [...code.matchAll(/^[ \t]*(?:def|class)[ \t]+([\wÄÖÜäöüß]+)/gm)].map((m) => m[1]).find((n) => n !== fehlt && gleich(n) === gleich(fehlt));
      return anders ? `Du hast ${anders} geschrieben, verlangt ist ${fehlt}. Groß- und Kleinschreibung und Unterstriche zählen.` : `${/^[A-ZÄÖÜ]/.test(fehlt) ? 'Die Klasse' : 'Die Funktion'} ${fehlt} gibt es noch nicht.`;
    }
    return `${f.line && f.line <= code.split('\n').length ? f.title : f.kind}: ${f.text}`;
  }
  if (spec.beeren !== undefined) {
    const r = await laufe(code, { dateien }), k = r.vm?.kara, uebrig = k?.berry.flat().filter(Boolean).length;
    out.push(r.fehler ? lauffehler(r.fehler, []) : k ? { ok: uebrig === +spec.beeren, text: uebrig === +spec.beeren ? 'Am Ende liegen die Beeren wie verlangt.' : `Am Ende ${uebrig === 1 ? 'liegt noch 1 Beere' : `liegen noch ${uebrig} Beeren`} in der Welt, verlangt ${+spec.beeren === 1 ? 'ist' : 'sind'} ${spec.beeren}.` } : { ok: false, text: 'Es gibt keine Welt für Kara.' });
  }
  if (spec.fehlerfrei !== undefined || !out.length) { const r = await laufe(code, { dateien, eingaben: ein[0] ?? [], weiter: true }); out.push(r.fehler ? lauffehler(r.fehler, ein[0] ?? []) : { ok: true, text: 'Das Programm läuft ohne Fehler durch.' }); }
  return out.map(({ ok, text, wo }) => (wo ? { ok, text, wo } : { ok, text })); // wo: die Python-App macht daraus „Stelle zeigen“
}
