// Python ausführen: sichtbar mit Bühne oder verborgen zum Prüfen. Der Interpreter ist Natter (vendor/natter).
import * as N from '../../vendor/natter/natter-web.js';
import { liesTk } from './tk-py.js';
import { brauchtZufall, zufall } from './zufall-py.js';
import { PAKET, adresse } from '../../js/umgebung.js';

const KARA = 'vendor/natter/bilder/kara/';

export const { createConsole, detectModules } = N;
/** Fehlermeldung auf Deutsch; ergänzt, was der Interpreter nicht weiß. */
export function describeError(e, o) {
  const d = N.describeError(e, o); d.roh = d.text;
  const wo = d.file === 'random.py' && d.trace?.filter((x) => x.file !== 'random.py').at(-1);
  if (wo) { // Der Fehler gehört zur Zeile mit dem Aufruf, nicht ins Zufallsmodul.
    const nr = d.traceback.split('\n').at(-1), typ = nr.match(/^'(\w+)' object cannot/)?.[1] ?? nr.match(/: '(\w+)' object/)?.[1], M = [[/empty sequence/, 'Aus einer leeren Liste kann nichts gewählt werden.'], [/empty range/, 'Der Bereich ist leer.'], [/zero step/, 'Die Schrittweite darf nicht 0 sein.'], [/Sample larger/, 'Es sollen mehr Elemente gezogen werden, als vorhanden sind.'], [/number of weights/, 'Es muss genauso viele Gewichte wie Elemente geben.'], [/Total of weights/, 'Die Gewichte dürfen nicht alle 0 sein.'], [/cannot be interpreted as an integer/, `Hier wird eine Ganzzahl gebraucht, nicht „${typ}“.`], [/item assignment/, `Hier wird eine Liste gebraucht, nicht „${typ}“.`]];
    d.line = wo.line; d.file = wo.file; d.title = `${d.kind}${wo.file && wo.file !== 'main.py' ? ` in ${wo.file}, Zeile ` : ' in Zeile '}${wo.line}`; d.text = d.roh = M.find(([r]) => r.test(nr))?.[1] ?? d.text; d.trace = d.trace.filter((x) => x.file !== 'random.py');
    d.traceback = d.traceback.split('\n').filter((z) => !/^  File "random\.py"/.test(z)).join('\n');
  }
  if (/fileNotFound/.test(d.text)) d.text = `${d.traceback?.match(/No such file or directory: '([^'\n]+)'/)?.[1].replace(/^/, '„').replace(/$/, '“') ?? 'Diese Datei'} gibt es hier nicht. Lege die Datei mit „+“ an oder öffne sie über „Datei“.`;
  const m = d.text.match(/^Das Modul „([\w.]+)“ gibt es nicht/);
  if (m) d.text = `Das Modul „${m[1]}“ gibt es hier nicht.${/^(pandas|sklearn|scipy|tensorflow|torch|keras)/.test(m[1]) ? ' Vorhanden sind unter anderem csv, json, numpy und matplotlib.' : ' Ist es eine eigene Datei, dann lege sie mit „+“ an oder öffne sie über „Datei“.'}`;
  return d;
}
/** Bilder für Kara: vom Server oder aus der heruntergeladenen Fassung */
export const BILDER = PAKET ? { baseUrl: '/', catalog: { assets: Object.entries(PAKET.dateien).filter(([n]) => n.startsWith(KARA)).map(([n, file]) => ({ name: n.slice(KARA.length, -4), file })) } } : { baseUrl: adresse('vendor/natter/bilder/') };
export const istText = (v) => typeof v === 'string' && !v.startsWith('data:image');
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
export const laufDateien = (d) => ({ ...textdateien(d), ...(nutztTk(d) ? { '.fenster.py': 'import guizero\n' } : {}) });
/** host.ersatz ist eine kleine Ergänzung in vendor/natter: Damit geht ein eigenes Modul dem eingebauten vor. */
export const macheRunner = (o = {}) => {
  let fest = false; const r = N.createRunner({ ...o, host: { readModule: liesTk, ersatz: (n) => (n === 'random' && fest ? zufall() : null), ...o.host }, globals: { ...N.karaGlobals() } }), { run } = r;
  r.run = (code, w = {}) => { fest = brauchtZufall({ ...w.files, 'main.py': code }); return run.call(r, code, w); }; return r;
};
export const module = { createTurtle: N.createTurtle, createKara: N.createKara, createPgzero: N.createPgzero, createForms: N.createForms, createPlot: N.createPlot };

/** Einen Ausdruck oder eine Anweisung im Namensraum des Programms ausführen (Shell). */
let nr = 0;
export function shell(runner, quelle) {
  const vm = runner.vm, bau = vm.newFrame;
  const lade = (src) => {
    vm.newFrame = (c, z, ns) => bau.call(vm, c, z, ns?.get?.('__package__') !== undefined && ns.get('__name__')?.startsWith('<shell') ? vm.globals : ns);
    vm.syncBudget = 5e6;
    try { return vm.loadModule(`<shell ${++nr}>`, src, null, { file: '<shell>' }); } finally { vm.newFrame = bau; }
  };
  const text = (e) => { const d = describeError(e.toJSON ? e.toJSON() : e, { source: quelle, file: '<shell>' }); return d.title.replace(/\s*(in|\()?\s*(Zeile|<shell>).*$/, '').replace(/[ ,:(]+$/, '') + ': ' + d.text; };
  const wert = quelle.trim();
  if (!wert) return { text: '' };
  try { lade(`_ = (${wert}\n)`); const v = vm.globals.get('_'); return { text: v === null || v === undefined ? '' : vm.repr(v) }; } catch (e) { if (!e.code) throw e; if (e.kind !== 'SyntaxError') return { fehler: text(e) }; }
  try { lade(quelle); return { text: '' }; } catch (e) { if (!e.code) throw e; return { fehler: text(e) }; }
}

/** Programm ohne Oberfläche ausführen. eingaben: Zeilen für input(); danach wird, wenn „weiter“ gesetzt ist, immer 1 geantwortet. */
export async function stumm(code, { dateien = {}, eingaben = [], weiter = false, zeit = 4000 } = {}) {
  let aus = '', fehler = null, wartet = false, n = 0, wurzel = null;
  const r = macheRunner({ timeScale: 0, onOutput: (t, k) => { if (k !== 'input' && aus.length < 2e5) aus += t; }, onError: (e, c) => { fehler = describeError(e, { source: c.source, files: c.files }); }, onInput: () => { if (weiter && n++ < 200) r.sendInput('1'); else { wartet = true; r.stop(); } } });
  r.use({ host: { forms(op, d) { if (op === 'tk-neu' && d.art === 'fenster') wurzel ??= d.id; return op === 'image' ? { width: 100, height: 40 } : null; } }, waits: { 'forms-event': (w, c) => c.resume(w.poll || !wurzel ? '[]' : JSON.stringify([{ a: 'zu', id: wurzel }])), 'forms-dialog': (w, c) => c.resume(null), plot: (w, c) => c.resume(null) } });
  const uhr = setTimeout(() => { fehler ??= { title: 'Zeit abgelaufen', text: 'Das Programm wurde nach einigen Sekunden nicht fertig. Läuft eine Schleife endlos?', line: 0 }; r.stop(); }, zeit);
  const stand = await r.run(code, { files: laufDateien({ ...dateien, 'main.py': code }), inputs: eingaben });
  clearTimeout(uhr);
  return { aus, fehler, wartet, stand, vm: r.vm, runner: r };
}

const eng = (t) => t.replace(/\s+/g, ' ').trim();
/** Prüfungen aus einem Aufgabenblatt. */
export async function pruefe(s, spec) {
  const datei = spec.datei ?? (s.dateien['main.py'] !== undefined ? 'main.py' : s.offen), code = s.dateien[datei] ?? '', out = [], zeilen = (t) => (t === undefined ? [] : t.split('\n'));
  const dateien = { ...s.dateien }, ein = zeilen(spec.eingabe).map((z) => z.split(/\s*[,|]\s*/));
  const ohneText = code.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""').replace(/#.*$/gm, '');
  const wort = (w) => (/^\w+$/.test(w) ? new RegExp(`(?<![\\w.])${w}(?!\\w)`).test(ohneText) || new RegExp(`\\.${w}\\b`).test(ohneText) : eng(code).includes(eng(w)));
  for (const w of zeilen(spec.enthaelt).flatMap((z) => z.split(/\s*,\s*/)).filter(Boolean)) out.push({ ok: wort(w), text: wort(w) ? `${w} wird benutzt.` : `${w} kommt noch nicht vor.` });
  for (const w of zeilen(spec.ohne).flatMap((z) => z.split(/\s*,\s*/)).filter(Boolean)) out.push({ ok: !wort(w), text: wort(w) ? `${w} soll hier nicht vorkommen.` : `${w} kommt nicht vor.` });
  const zeig = (l) => (l?.length ? ` bei der Eingabe ${l.join(', ')}` : '');
  const mitAusgabe = zeilen(spec.ausgabe);
  for (let i = 0; i < mitAusgabe.length; i++) {
    const e = ein[i] ?? ein.at(-1) ?? [], r = await stumm(code, { dateien, eingaben: e }), da = eng(r.aus).includes(eng(mitAusgabe[i]));
    out.push({ ok: da, text: da ? `Ausgabe ${mitAusgabe[i]}${zeig(e)} stimmt.` : r.fehler ? `${r.fehler.title}: ${r.fehler.text}` : r.wartet ? `Das Programm fragt öfter nach einer Eingabe als erwartet${zeig(e)}.` : `Erwartet wird die Ausgabe ${mitAusgabe[i]}${zeig(e)}, ausgegeben wurde: ${eng(r.aus).slice(-120) || 'nichts'}` });
  }
  const rufe = zeilen(spec.aufruf).filter((z) => z.trim()).map((z) => { const vor = z.split(/;\s+/), m = vor.pop().match(/^(.*?)(?:\s(?:=|->|→)\s(.*))?$/); return [m[1].trim(), m[2]?.trim() ?? 'True', vor]; });
  if (rufe.length) {
    const T = '\u0001', test = rufe.map(([a, b, vor], i) => `\ntry:\n${vor.map((v) => `    ${v}\n`).join('')}    __a = (${a})\n    __b = (${b})\n    print("${T}${i}|" + str(int(__a == __b and (type(__a) == bool) == (type(__b) == bool) or type(__a) in (int, float) and type(__b) in (int, float) and abs(__a - __b) < 1e-6)) + "|" + repr(__a))\nexcept Exception as __e:\n    print("${T}${i}|0|" + type(__e).__name__ + ": " + str(__e))\n`).join('');
    const r = await stumm(code + '\n' + test, { dateien, eingaben: ein[0] ?? [], weiter: true }), erg = new Map([...r.aus.matchAll(/\u0001(\d+)\|(\d)\|([^\n]*)/g)].map((m) => [+m[1], [m[2] === '1', m[3]]]));
    rufe.forEach(([a0, b, vor], i) => { const a = [...vor, a0].join('; '), e = erg.get(i); if (!e && r.fehler && out.at(-1)?.abbruch) return; out.push(e ? { ok: e[0], text: e[0] ? `${a} ergibt ${b}.` : `${a} soll ${b} ergeben, liefert aber ${e[1]}.` } : { ok: false, abbruch: true, text: r.fehler ? `${r.fehler.title}: ${r.fehler.text}` : `${a} ließ sich nicht aufrufen.` }); });
  }
  if (spec.beeren !== undefined) {
    const r = await stumm(code, { dateien }), k = r.vm?.kara, uebrig = k?.berry.flat().filter(Boolean).length;
    out.push(r.fehler ? { ok: false, text: `${r.fehler.title}: ${r.fehler.text}` } : k ? { ok: uebrig === +spec.beeren, text: uebrig === +spec.beeren ? 'Am Ende liegen die Beeren wie verlangt.' : `Am Ende liegen noch ${uebrig} Beeren in der Welt, verlangt sind ${spec.beeren}.` } : { ok: false, text: 'Es gibt keine Welt für Kara.' });
  }
  if (spec.fehlerfrei !== undefined || !out.length) { const r = await stumm(code, { dateien, eingaben: ein[0] ?? [], weiter: true }); out.push({ ok: !r.fehler, text: r.fehler ? `${r.fehler.title}: ${r.fehler.text}` : 'Das Programm läuft ohne Fehler durch.' }); }
  return out.map(({ ok, text }) => ({ ok, text }));
}
