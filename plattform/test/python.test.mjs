import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../apps/python/lauf.js';
import { struktogramm, klassendiagramm, klassen } from '../apps/python/diagramme.js';
import { neuesGui, guiCode, benenneUm, benenneMethode, fensterklasse, blockIn, blockFuer, ruftSelbst, vonHandIm, endeVonInit, hatMarken } from '../apps/python/designer.js';
import { BEISPIELE } from '../apps/python/beispiele.js';
import { ladeSqlite } from '../js/sqlite.js';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { stille, ohneAusgabe, schreibfehler, nurCode, sauber } from '../apps/python/hinweise.js';
import { vorschlaege } from '../apps/python/vorschlaege.js';
import * as E from '../vendor/editor.js';
import { farbHinweis, folgeHinweis } from '../apps/python/tk.js';
const s = (code) => ({ dateien: { 'main.py': code }, offen: 'main.py' });

test('tkinter: Fenster, Ereignisse, ttk und Fehler laufen ohne Oberfläche durch', async () => {
  const r = await P.stumm('import tkinter as tk\nfrom tkinter import ttk\nclass App(tk.Tk):\n    def __init__(self):\n        super().__init__()\n        self.v = tk.StringVar(value="a")\n        e = tk.Entry(self, textvariable=self.v); e.grid(row=0, column=0)\n        ttk.Combobox(self, values=["x", "y"]).grid(row=1, column=0)\n        e.insert("end", "bc")\n        print(self.v.get(), e.get())\n        tk.Button(self, text="ok", command=lambda: print("klick")).invoke() if False else None\nApp().mainloop()\nprint("Ende")\n');
  assert.equal(r.fehler, null); assert.match(r.aus, /abc abc[\s\S]*Ende/);
});
test('Shell rechnet im Namensraum des Programms weiter', async () => {
  const r = await P.stumm('x = [1, 2]\ndef f(n):\n    return n * 2\n');
  assert.equal(P.shell(r.runner, 'f(21)').text, '42'); assert.equal(P.shell(r.runner, 'x.append(3)').text, ''); assert.equal(P.shell(r.runner, 'x').text, '[1, 2, 3]');
  assert.match(P.shell(r.runner, '1/0').fehler, /ZeroDivisionError/); assert.ok(P.shell(r.runner, 'x x').fehler);
});
test('Prüfen: Aufrufe, Ausgaben, verbotene Wörter', async () => {
  const c = s('class A:\n    def __init__(self):\n        self.n = 0\n    def plus(self):\n        self.n += 1\nname = input()\nprint("Hallo", name)\n');
  assert.ok((await P.pruefe(c, { aufruf: 'a = A(); a.plus(); a.plus(); a.n = 2', eingabe: 'Ada', ausgabe: 'Hallo Ada' })).every((x) => x.ok));
  const f = await P.pruefe(c, { aufruf: 'A().n = 5', ohne: 'class' }); assert.deepEqual(f.map((x) => x.ok), [false, false]); assert.match(f[1].text, /soll 5 ergeben, liefert aber 0/);
  assert.match((await P.pruefe(s('while True:\n    pass\n'), { fehlerfrei: 'ja' }))[0].text, /Zeit abgelaufen/);
  assert.match((await P.pruefe(s('import pandas\n'), {}))[0].text, /„pandas“ gibt es hier nicht/);
});
test('Beispiele laufen fehlerfrei', async () => { for (const [titel, d] of BEISPIELE.filter((b) => b[1]['main.py'])) { if (titel === 'Zahlenraten' || /sqlite3/.test(titel)) continue; const r = await P.stumm(d['main.py'], { dateien: d, weiter: true, zeit: 6000 }); assert.ok(!r.fehler || /Zeit/.test(r.fehler.title), `${titel}: ${r.fehler?.title} ${r.fehler?.text}`); } });
test('Struktogramm und Klassendiagramm', () => {
  const n = struktogramm('for i in range(3):\n    if i > 1:\n        print(i)\n    else:\n        print("klein")\n'), t = typeof n === 'string' ? n : JSON.stringify(n); assert.ok(t.includes('klein'));
  const k = klassendiagramm('class Tier:\n    def __init__(self, name):\n        self.name = name\n        self.__alter = 1\nclass Hund(Tier):\n    def bellen(self):\n        pass\n'), u = typeof k === 'string' ? k : JSON.stringify(k); for (const w of ['Tier', 'Hund', 'bellen', 'name', 'alter']) assert.ok(u.includes(w), w);
});
test('GUI-Designer erzeugt lauffähiges tkinter', async () => { const r = await P.stumm(guiCode(neuesGui())); assert.equal(r.fehler, null, r.fehler?.text); });

test('Beteiligte Dateien: nur die gestartete und was sie importiert', () => {
  const d = { 'main.py': 'from turtle import *\n', 'a.py': 'import b, math as m\nfrom paket import teil\n', 'b.py': '  from .c import x\n', 'c.py': 'import a\n', 'paket/teil.py': '', 'fremd.py': 'import tkinter' };
  assert.deepEqual(Object.keys(P.beteiligt(d, 'a.py')).sort(), ['a.py', 'b.py', 'c.py', 'paket/teil.py']); assert.deepEqual(Object.keys(P.beteiligt(d, 'main.py')), ['main.py']);
});

test('random liefert mit Startwert dieselben Zahlen wie Python', async () => {
  const r = await P.stumm('import random\nrandom.seed(42)\nprint(random.random(), random.randint(1, 6), random.choice("abcdef"), random.sample(range(100), 5))\nl = list(range(6)); random.shuffle(l); print(l)\nr = random.Random(42); print(r.random())\nrandom.choice([])');
  assert.match(r.aus, /^0\.6394267984578837 1 /); assert.match(r.aus, /\n0\.6394267984578837\n$/); assert.equal(r.fehler.line, 6); assert.match(r.fehler.text, /leeren Liste/);
  assert.equal((await P.stumm('import random\nprint(1 <= random.randint(1, 6) <= 6)')).aus, 'True\n');
});
test('Module heapq, bisect, queue, hashlib, abc: gleiche Ergebnisse wie in Python', async () => {
  const r = await P.stumm('import heapq, bisect, queue, hashlib\nh = [5, 3, 8, 1]\nheapq.heapify(h)\nprint(h)\nprint([heapq.heappop(h) for i in range(4)])\nq = queue.PriorityQueue()\nq.put((2, "b")); q.put((1, "a"))\nprint(q.get(), q.qsize())\ntry:\n    queue.Queue().get_nowait()\nexcept queue.Empty:\n    print("leer")\nprint(bisect.bisect([1, 3, 5], 3))\nfor n in ("md5", "sha1", "sha256", "sha384", "sha512"):\n    print(hashlib.new(n, "Grüße".encode()).hexdigest()[:16])\nprint("Aä".encode(), "ä".encode().decode())\n');
  assert.equal(r.fehler, null); assert.equal(r.aus, "[1, 3, 8, 5]\n[1, 3, 5, 8]\n(1, 'a') 1\nleer\n2\n49c5f675b49037b6\nf649751d6e1bb46f\nf83e039796c6453a\n0ba0cb951745fce9\n337827ce53f280bb\nb'A\\xc3\\xa4' ä\n");
  const a = await P.stumm('from abc import ABC, abstractmethod\nclass Form(ABC):\n    @abstractmethod\n    def flaeche(self): pass\nclass Q(Form):\n    def flaeche(self): return 4\nprint(Q().flaeche())\nForm()\n'); assert.equal(a.aus, '4\n'); assert.equal(a.fehler.line, 8); assert.match(a.fehler.text, /abstract class Form.*'flaeche'/);
  assert.match((await P.stumm('import heapq\nheapq.heappop([])')).fehler.title, /Zeile 2/); const e = await P.stumm('import queue\nprint(queue.x)', { dateien: { 'queue.py': 'x = 7\n' } }); assert.equal(e.aus, '7\n'); assert.match((await P.stumm('print(b"a")')).fehler.text, /encode/);
});
test('sqlite3: Abfragen, Transaktionen, Fehler, Datei bleibt erhalten', async () => {
  await ladeSqlite(readFileSync(new URL('../vendor/sqlite/sqlite.wasm', import.meta.url)));
  const r = await P.stumm('import sqlite3, os\nc = sqlite3.connect("a.db")\nk = c.cursor()\nk.execute("CREATE TABLE t (id INTEGER PRIMARY KEY, n TEXT UNIQUE, w REAL)")\nk.executemany("INSERT INTO t (n, w) VALUES (?, ?)", [("a", 1.0), ("b", None)])\nprint(k.rowcount, c.in_transaction)\nc.commit()\nfor z in k.execute("SELECT * FROM t WHERE w IS NOT NULL OR n = :n", {"n": "b"}):\n    print(z)\ntry:\n    with c:\n        c.execute("DELETE FROM t")\n        c.execute("INSERT INTO t (n) VALUES (?)", ("a",))\n        c.execute("INSERT INTO t (n) VALUES (?)", ("a",))\nexcept sqlite3.IntegrityError as e:\n    print(e)\nc.execute("INSERT INTO t (n) VALUES (\'weg\')")\nc.close()\nc = sqlite3.connect("a.db")\nc.row_factory = sqlite3.Row\nprint([z["n"] for z in c.execute("SELECT n FROM t")], os.path.exists("a.db"))\nc.execute("SELECT * FROM fehlt")\n');
  assert.equal(r.aus, "2 True\n(1, 'a', 1.0)\n(2, 'b', None)\nUNIQUE constraint failed: t.n\n['a', 'b'] True\n"); assert.equal(r.fehler.text, 'Die Tabelle „fehlt“ gibt es in der Datenbank nicht.'); assert.match(r.fehler.title, /22/); assert.ok(P.istDatenbank(r.vm.opts.files['a.db'] ?? r.vm.fs.files.get('a.db')));
});

const ARTEN = ['Label', 'Button', 'Entry', 'Text', 'Checkbutton', 'Radiobutton', 'Listbox', 'Combobox', 'Spinbox', 'Scale', 'Canvas', 'Progressbar'];
const entwurf = (...teile) => ({ ...neuesGui(), teile: teile.map((t, i) => ({ id: 'i' + i, name: `${t.art.toLowerCase()}1`, x: 10, y: 10 + 30 * i, b: 100, h: 28, text: 'T', werte: 'a\nb', gruppe: 'wahl', wert: 'A', von: 0, bis: 9, ...t })) });
test('GUI-Designer: Ereignismethoden für alle Bausteinarten, ohne eigenen Code zu beschädigen', async () => {
  const g = entwurf(...ARTEN.map((art) => ({ art, ...(art === 'Progressbar' ? {} : { methode: `${art.toLowerCase()}_tu` }) }))), code = guiCode(g);
  for (const w of ['command=self.button_tu', 'command=self.scale_tu', 'command=self.spinbox_tu', 'bind("<Button-1>", self.label_tu)', 'bind("<Return>", self.entry_tu)', 'bind("<KeyRelease>", self.text_tu)', 'bind("<<ListboxSelect>>", self.listbox_tu)', 'bind("<<ComboboxSelected>>", self.combobox_tu)', 'def scale_tu(self, wert):', 'def canvas_tu(self, ereignis):', 'def button_tu(self):']) assert.ok(code.includes(w), w);
  assert.equal((await P.stumm(code)).fehler, null);
  assert.equal(guiCode(g, code), code); // zweimal ändert nichts
  // eigener Code ohne Markierungen bleibt stehen
  assert.equal(guiCode(g, 'print("mein Programm")\n'), 'print("mein Programm")\n');
  // Stumpf in die Fensterklasse, auch wenn anderswo gleichnamige Zeilen stehen
  const eigen = guiCode(entwurf({ art: 'Button' })).replace('def button1_klick(self):\n        pass', 'def andere(self):\n        t = """\ndef start(self):\n"""\n# def start(self):').replace('import tkinter as tk\n', 'import tkinter as tk\n\nclass Konto:\n    def start(self):\n        return 1\n');
  const neu = guiCode(entwurf({ art: 'Button' }, { art: 'Entry', methode: 'start' }), eigen);
  assert.match(neu, /"""\n\n    def button1_klick\(self\):\n        pass\n\n    def start\(self, ereignis\):\n        pass\n\n\n# def start\(self\):\n\n\nFenster\(\)\.mainloop\(\)/); assert.equal((await P.stumm(neu)).fehler, null);
});
test('GUI-Designer: Umbenennen trifft nur den Baustein und seine Methode', () => {
  const code = 'self.entry1.get()\nself.entry1_alt = self.summe\ncommand=self.entry1_enter\ndef entry1_enter(self):\nmein_entry1_enter()\n';
  assert.equal(benenneUm(code, 'entry1', 'feld', 'enter'), 'self.feld.get()\nself.entry1_alt = self.summe\ncommand=self.feld_enter\ndef feld_enter(self):\nmein_entry1_enter()\n');
  const c = guiCode(entwurf({ art: 'Button' })).replace('pass', 'print("Klick")'), u = benenneMethode(c, 'button1_klick', 'rechnen');
  assert.match(u, /command=self\.rechnen\)[\s\S]*def rechnen\(self\):\n {8}print\("Klick"\)/); assert.equal(fensterklasse(u).methoden.has('button1_klick'), false);
});
test('Prüfen und Fehlermeldungen: deutsch, mit Fachwörtern', async () => {
  const f = await P.pruefe(s('def vieleck(e, l):\n    for i in range(e):\n        pass\nvieleck(6,50)\nclass Auto:\n    pass\n'), { enthaelt: 'def vieleck, for, vieleck(6, 50)', aufruf: 'Auto().tank = 1\nrechne(2) = 4' });
  assert.deepEqual(f.map((x) => x.ok), [true, true, true, false, false]);
  assert.match(f[3].text, /Ein Objekt der Klasse Auto hat kein Attribut und keine Methode „tank“/); assert.match(f[4].text, /Die Funktion rechne gibt es noch nicht/);
  const text = async (code) => (await P.stumm(code)).fehler.text;
  assert.match(await text('print(„Hallo“)'), /typografisches Anführungszeichen/); assert.doesNotMatch(await text('x = "„a“"\ny'), /typografisch/);
  assert.match(await text('format(1, ".2f")'), /format\(\) gibt es in diesem Python nicht/); assert.equal(await text('import enum'), 'Das Modul „enum“ gibt es hier nicht.');
  assert.equal(await text('x = 1\nx.append(2)'), 'Der Datentyp int hat kein Attribut und keine Methode „append“.'); assert.equal(await text('def f(b):\n    pass\nf()'), 'Beim Aufruf von f() fehlt das Argument für den Parameter „b“.');
  assert.match(await text('"a" + 1'), /^Der Operator \+ geht nicht mit den Datentypen str und int\. Zahl an Text hängen:/); assert.match(await text('import math\nmath.sqr(2)'), /^Das Modul math hat kein .* Meintest du „sqrt“\?$/);
});
test('Shell sieht im Haltepunkt die lokalen Variablen und self', async () => {
  const r = P.macheRunner({ timeScale: 0 }); let gesehen;
  r.on('state', (z) => {
    if (z !== 'paused') return;
    const l = P.rahmen(r); gesehen = [P.shell(r, 'betrag').text, P.shell(r, 'self.__stand if False else self.stand + betrag').text, P.shell(r, 'betrag = 10').text, P.attribute(r, l.get('self')).map((a) => `${a.name}=${a.value}`).join()]; r.continue();
  });
  await r.run('class K:\n    def __init__(self):\n        self.stand = 5\n        self.__pin = 1\n    def ein(self, betrag):\n        self.stand += betrag\nk = K()\nk.ein(3)\nprint(k.stand)\n', { breakpoints: { 'main.py': [6] } });
  assert.deepEqual(gesehen, ['3', '8', '', 'stand=5,__pin=1']); assert.equal(P.shell(r, 'k.stand').text, '15');
});
test('Struktogramm kürzt „+ 1 − 1“, Klassendiagramm findet Objekte aus lokalen Variablen', () => {
  const kopf = (r) => struktogramm(`for i in range(${r}):\n    pass\n`).match(/zähle[^<]*/)[0];
  assert.equal(kopf('len(liste) - 1'), 'zähle i von 0 bis len(liste) - 2'); assert.equal(kopf('n + 1'), 'zähle i von 0 bis n');
  const q = readFileSync(new URL('../../inhalt/lb3-datenstrukturen/material/queue_knoten.py', import.meta.url), 'utf8');
  assert.deepEqual(klassen(q).map((k) => [k.name, k.kennt]), [['Node', ['Node']], ['Queue', ['Node']]]); assert.doesNotMatch(klassendiagramm(q), /NaN/);
  // Stapel: neuer Knoten vor den alten Kopf
  const stapel = 'class Knoten:\n    def __init__(self):\n        self.nachfolger = None\nclass Stapel:\n    def __init__(self):\n        self.kopf = None\n    def lege(self):\n        neu = Knoten()\n        neu.nachfolger = self.kopf\n        self.kopf = neu\n';
  assert.deepEqual(klassen(stapel).map((k) => k.kennt), [['Knoten'], ['Knoten']]);
});
test('Prüfen: Eine verlangte Ausgabe steckt nicht in einer anderen Zahl', async () => {
  for (const [aus, soll] of [['500', '50'], ['150', '50'], ['-50', '50'], ['50.5', '50'], ['Summe: 500', 'Summe: 50'], ['Summe: 50,5', 'Summe: 50'], ['10 Euro', '0 Euro'], ['-4 Euro', '4 Euro'], ['Preis 124.50', 'Preis 124.5']]) assert.equal(P.ausgabeDa(aus, soll), false, aus + ' / ' + soll);
  for (const [aus, soll] of [['50\n', '50'], ['Preis: 50,00 Euro', '50'], ['50.0', '50'], ['Es sind 50.', '50'], ['150 und 50', '50'], ['Summe: 50.', 'Summe: 50'], ['Summe: 500, Summe: 50', 'Summe: 50'], ['10 Euro, 0 Euro', '0 Euro'], ['Kosten: 124.5 €', 'Kosten: 124.5 €'], ['Hallo Welt', 'Hallo'], ['5 4 3', '5 4 3']]) assert.equal(P.ausgabeDa(aus, soll), true, aus + ' / ' + soll);
  assert.deepEqual((await P.pruefe(s('print(500)\n'), { ausgabe: '50' })).map((x) => x.ok), [false]);
});
test('GUI-Designer: Umbenennen lässt andere Klassen in Ruhe, Handänderungen im Block fallen auf', () => {
  const andere = 'class Dialog:\n    def __init__(self):\n        self.button1 = 1\n\n    def button1_klick(self):\n        return self.button1\n';
  const c = guiCode(entwurf({ art: 'Button' })).replace('Fenster().mainloop()', andere + '\n\nFenster().mainloop()');
  for (const u of [benenneUm(c, 'button1', 'los'), benenneMethode(c, 'button1_klick', 'los_klick')]) { assert.ok(u.includes(andere), u); assert.match(u, /command=self\.los_klick\)[\s\S]*def los_klick\(self\)/); }
  const g = entwurf({ art: 'Button' }), code = guiCode(g);
  // eine angeschlossene eigene Methode, die das Programm selbst aufruft, wird nicht umbenannt
  assert.equal(ruftSelbst(code, 'button1_klick'), false); assert.equal(ruftSelbst(code.replace('pass', 'self.button1_klick()'), 'button1_klick'), true);
  assert.equal(blockIn(code), blockFuer(g)); assert.equal(blockIn(code.replace(/\n/g, '\r\n')), blockFuer(g));
  assert.notEqual(blockIn(code.replace('        # GUI-Designer: Ende', '        self.x = 1\n        # GUI-Designer: Ende')), blockFuer(g)); assert.equal(blockIn('x = 1\n'), null);
});
test('Shell am Haltepunkt: Eine aufgerufene Funktion darf Globales ändern', async () => {
  const r = P.macheRunner({ timeScale: 0 }); let gesehen;
  r.on('state', (z) => { if (z !== 'paused') return; gesehen = [P.shell(r, 'mehr()').text, P.shell(r, 'n').text, P.shell(r, 'n = 10').text, P.shell(r, 'n').text]; r.continue(); });
  await r.run('n = 0\ndef mehr():\n    global n\n    n += 1\ndef f():\n    x = 1\n    return x\nf()\n', { breakpoints: { 'main.py': [7] } });
  assert.deepEqual(gesehen, ['', '1', '', '10']); assert.equal(P.shell(r, 'n').text, '10');
});
test('Fehlermeldung zu einem Klassenattribut ist deutsch', async () => {
  assert.equal((await P.stumm('class A:\n    pass\nA.zahl\n')).fehler.text, 'Die Klasse A hat kein Attribut und keine Methode „zahl“.');
});

const ENDE = "        # GUI-Designer: Ende", ANFANG = "# GUI-Designer: Anfang (dieser Teil wird überschrieben)";
test("GUI-Designer: Was auf einer Markierungszeile steht, geht beim Neuschreiben nicht verloren", async () => {
  const alt = entwurf({ art: "Button" }), neu = entwurf({ art: "Button", x: 50, text: "Los" }, { art: "Label" }), code = guiCode(alt), stand = blockFuer(alt);
  const faelle = [
    code.replace(ENDE, ENDE + "self.zaehler = 0"), code.replace(ENDE, ENDE + "  self.zaehler = 0"), code.replace(ENDE, "        self.zaehler = 0 " + ENDE.trim()),
    code.replace(ANFANG, ANFANG + "self.zaehler = 0"), code.replace(ANFANG, "# GUI-Designer: Anfangself.zaehler = 0 (dieser Teil wird überschrieben)"),
    code.replace(ANFANG, "# GUI-Designer: Anfang (dieser Teil wirself.zaehler = 0d überschrieben)"),
    code.replace(ENDE, "        self.zaehler = 0\n" + ENDE), code.replace(ANFANG, ANFANG + "\n        self.zaehler = 0"), code.replace(ENDE, "self.zaehler = 0\n" + ENDE),
    code.replace(ENDE, ENDE + "self.zaehler = 0").replace(/\n/g, "\r\n"),
  ];
  for (const f of faelle) {
    assert.notEqual(f, code);
    const c = guiCode(neu, f, stand).replace(/\r/g, "");
    assert.match(c, / {8}# GUI-Designer: Ende\n {8}self\.zaehler = 0\n/, f); assert.equal(c.split("self.zaehler").length, 2, c);
    assert.equal(blockIn(c), blockFuer(neu)); assert.equal((await P.stumm(c)).fehler, null, c);
    assert.equal(guiCode(neu, c, blockFuer(neu)), c); // beim nächsten Schritt bleibt alles, wo es ist
  }
  // ein Kopf mit Rumpf in den Folgezeilen bleibt zusammen, ein Wort hinter „Anfang“ geht nicht unter
  const schleife = guiCode(neu, code.replace(ENDE, ENDE + "for i in range(2):\n            print(i)"), stand);
  assert.match(schleife, /Ende\n {8}for i in range\(2\):\n {12}print\(i\)\n/); assert.equal((await P.stumm(schleife)).aus, "0\n1\n");
  assert.match(guiCode(neu, code.replace(ANFANG, "# GUI-Designer: Anfang # nicht anfassen"), stand), /Ende\n {8}# /);
  // nur gelöscht: nichts zu retten
  assert.equal(guiCode(neu, code.replace(ANFANG, "# GUI-Designer: Anfang (dieser Teil überschrieben)"), stand), guiCode(neu, code, stand));
});
test("GUI-Designer: Eigene Zeilen zwischen den Markierungen wandern hinter den Block, seine eigenen nicht", async () => {
  const alt = entwurf({ art: "Button" }, { art: "Listbox" }), stand = blockFuer(alt), code = guiCode(alt);
  const eigene = [
    "        # mein Zähler", "        self.werte = [", "1,", "        2]", "        for w in self.werte:", "            self.listbox1.insert(tk.END, w)",
    "        self.listbox1.insert(tk.END, \"Vier\")", "        self.button1.config(bg=\"red\")", "        self.knopf = tk.Button(self, text=\"x\")", "        self.knopf.pack()",
  ].join("\n");
  const getippt = code.replace(ENDE, eigene + "\n" + ENDE), neu = entwurf({ art: "Button", x: 80 }, { art: "Listbox" }, { art: "Entry" });
  const r = vonHandIm(getippt, stand, blockFuer(neu)); assert.equal(r.geaendert, false); assert.equal(r.eigen.join("\n"), eigene);
  const c = guiCode(neu, getippt, stand);
  assert.ok(c.includes(ENDE + "\n" + eigene + "\n"), c); assert.equal(blockIn(c), blockFuer(neu)); assert.equal((await P.stumm(c)).fehler, null);
  // ohne Änderung am Entwurf, ohne eigenen Code
  assert.deepEqual(vonHandIm(code, stand, stand), { eigen: [], geaendert: false });
  // von Hand geänderte oder gelöschte Zeilen des Designers schreibt er neu, ohne Doppel
  for (const f of [code.replace("text=\"T\"", "text=\"Hallo\""), code.replace("insert(tk.END, \"b\")", "insert(tk.END, \"zwei\")"), code.replace(/\n {8}self\.button1\.place.*/, ""), code.replace("self.title(\"Mein Fenster\")", "self.title(\"Meins\")")]) {
    assert.notEqual(f, code); assert.deepEqual(vonHandIm(f, stand, stand), { eigen: [], geaendert: true }, f); assert.equal(guiCode(alt, f, stand), code);
  }
  // Zeilenumbruch vor oder hinter einer Markierungszeile gelöscht
  for (const f of [code.replace("\n" + ENDE, ENDE), code.replace(ANFANG + "\n", ANFANG)]) { assert.notEqual(f, code); assert.equal(guiCode(alt, f, stand), code); }
  // Baustein gelöscht oder umbenannt: seine Zeilen verschwinden mit ihm, eigene bleiben
  const ohne = guiCode(entwurf({ art: "Button" }), getippt, stand); assert.doesNotMatch(blockIn(ohne), /listbox1/); assert.ok(ohne.includes(ENDE + "\n" + eigene + "\n"), ohne);
  const um = (t) => benenneUm(t, "button1", "los"), umbenannt = guiCode(entwurf({ art: "Button", name: "los" }, { art: "Listbox" }), um(code), um(stand));
  assert.doesNotMatch(umbenannt, /button1\b/); assert.deepEqual(vonHandIm(um(code), um(stand), blockIn(umbenannt)), { eigen: [], geaendert: false });
  // ohne Wissen, was der Designer zuletzt schrieb, wird lieber zu viel behalten
  assert.ok(guiCode(entwurf({ art: "Button" }), code).includes("self.listbox1.place"));
});

test("Variablentabelle: Was nur ein Import hereinholt, bleibt draußen, Eigenes bleibt stehen", async () => {
  const sichtbar = (r) => { const weg = P.importiert(r); return r.vm.inspect(null).globals.map((v) => v.name).filter((n) => !weg.has(n) && n !== "_").join(" "); };
  const lauf = async (code, dateien = {}) => { const r = await P.stumm(code, { dateien }); assert.equal(r.fehler, null, r.fehler?.text); return r.runner; };
  assert.equal(sichtbar(await lauf("from turtle import *\nt = Turtle()\nbild = Screen()\nstift = getturtle()\nclass Haus:\n    pass\nh = Haus()\nzahl = 5\n")), "t bild stift Haus h zahl");
  assert.equal(sichtbar(await lauf("import math\nfrom math import (pi,  # Kreiszahl\n    sqrt as wurzel, inf as unendlich)\nfrom string import digits as ziffern; from math import e\nkreis = math.pi\n")), "kreis");
  assert.equal(sichtbar(await lauf("from math import *\nfrom random import *\ne = 5\nx = pi\n")), "e x"); // selbst zugewiesen
  assert.equal(sichtbar(await lauf("from tkinter import *\nfrom tkinter import ttk\nfenster = Tk()\n")), "fenster");
  const konto = { "konto.py": "from turtle import *\nbank = \"B\"\nclass Konto:\n    pass\n" };
  assert.equal(sichtbar(await lauf("from konto import *\nk = Konto()\n", konto)), "bank Konto k");
  assert.equal(sichtbar(await lauf("from konto import Konto, bank as name\n", konto)), "Konto name");
  const r = await lauf("x = 1\n"); assert.equal(P.shell(r, "from turtle import *").fehler, undefined); assert.equal(sichtbar(r), "x");
});

test("GUI-Designer: Umgestellte oder zusammengezogene Markierungen, das Programm läuft weiter", async () => {
  const g = entwurf({ art: "Button" }), neu = entwurf({ art: "Button", x: 80 }), code = guiCode(g), stand = blockFuer(g), AZ = "        " + ANFANG;
  const laeuft = async (c) => { const f = (await P.stumm(c)).fehler; assert.equal(f, null, f?.text + "\n" + c); };
  // Rücktaste am Anfang der Markierungszeile: super().__init__() steht davor und bleibt davor
  for (const f of [code.replace("\n" + AZ, AZ), code.replace("\n" + AZ, ANFANG), code.replace("        super().__init__()\n" + AZ, AZ + "\n        super().__init__()")]) {
    assert.notEqual(f, code); const c = guiCode(neu, f, stand);
    assert.equal(c, guiCode(neu, code, stand), c); await laeuft(c);
  }
  // Am Zeilenanfang davor Getipptes bleibt vor dem Block
  const davor = guiCode(neu, code.replace(AZ, "        self.zaehler = 0 " + ANFANG), stand);
  assert.match(davor, /self\.zaehler = 0\n {8}# GUI-Designer: Anfang/); assert.equal(davor.split("self.zaehler").length, 2); await laeuft(davor);
  // ein Kopf ohne Rumpf auf der Markierungszeile bleibt ein Kommentar
  for (const zusatz of ["def hallo(self):\n        print(1)", "if True:\n        print(1)"]) {
    const c = guiCode(neu, code.replace(ENDE, ENDE + zusatz), stand);
    assert.match(c, /Ende\n {8}# (def|if) /); await laeuft(c);
  }
  // Tabulatoren statt Leerzeichen: nichts doppelt, läuft weiter
  const tabs = guiCode(neu, code.replace(/^ {8}/gm, "\t\t").replace(/^ {4}/gm, "\t"), stand);
  assert.equal(tabs, guiCode(neu, code, stand), tabs);
  // Zeilen des Designers, die an die Markierungszeile herangerutscht sind, schreibt er selbst
  for (const [f, soll] of [[code.replace(ANFANG + "\n        self.title", ANFANG + "self.title").replace('Fenster")\n        self.geometry', 'Fenster")self.geometry'), ""], [code.replace(ANFANG + "\n        ", ANFANG + "zz = 2"), "zz = 2"]]) {
    assert.notEqual(f, code);
    const c = guiCode(neu, f, stand);
    assert.equal(c.split("self.title").length, 2, c); assert.equal(c.split("self.geometry").length, 2, c);
    assert.ok(c.includes(ENDE + (soll ? "\n        " + soll : "") + "\n"), c); await laeuft(c);
  }
  // eine Zeile des Designers mit Tab ein- oder ausgerückt: keine zweite, eingerückte Kopie darunter
  for (const f of [code.replace("        self.geometry", "            self.geometry"), code.replace("        self.geometry", "    self.geometry"), code.replace(/^ {8}(?=self\.)/gm, "            ")]) {
    assert.notEqual(f, code); assert.deepEqual(vonHandIm(f, stand, stand), { eigen: [], geaendert: true }, f);
    assert.equal(guiCode(neu, f, stand), guiCode(neu, code, stand));
  }
  // unter einem eigenen Kopf bleibt sie, wo sie ist
  const eigene = guiCode(neu, code.replace(ENDE, "        if True:\n            self.button1.place(x=20, y=20, width=110, height=34)\n" + ENDE), stand);
  assert.match(eigene, /Ende\n {8}if True:\n {12}self\.button1\.place/); await laeuft(eigene);
  // eine Markierungszeile hinter eine Methode verschoben: der Designer ändert nichts, statt das Programm zu zerlegen
  const verschoben = code.replace(ENDE + "\n", "").replace("        pass", ENDE + "\n        pass");
  assert.notEqual(verschoben, code); assert.equal(hatMarken(verschoben), false); assert.equal(guiCode(neu, verschoben, stand), verschoben); await laeuft(verschoben);
  // die Worte der Markierung auch in einem eigenen Kommentar weiter oben
  const oben = guiCode(neu, "# GUI-Designer: Anfang\n" + code, stand);
  assert.equal(oben, "# GUI-Designer: Anfang\n" + guiCode(neu, code, stand)); await laeuft(oben);
  // Ende fehlt, weiter unten steht eine zweite: die Klasse dazwischen wird nicht verschluckt
  const zwei = code.replace(ENDE + "\n", "").replace("\n\nFenster().mainloop()", "\n\nclass Zwei:\n    def __init__(self):\n" + ENDE + "\n        pass\n\nFenster().mainloop()");
  assert.equal(hatMarken(zwei), false); assert.equal(guiCode(neu, zwei, stand), zwei);
});

test("GUI-Designer: Weitergeschrieben wird nie mitten in einem Text oder einer Klammer", () => {
  for (const [rumpf, letzte] of [['        self.t = """\nHallo\n"""', '"""'], ["        self.l = [\n1,\n2]", "2]"], ["        x = 1\n    # Notiz", "        x = 1"]]) {
    const code = "class F:\n    def __init__(self):\n" + ENDE + "\n" + rumpf + "\n\n    def a(self):\n        pass\n", z = code.split("\n");
    assert.equal(z[endeVonInit(code, 2)], letzte, code);
  }
});

// ---------------------------------------------------------------- Meldungen: richtige Ursache, keine Fehlalarme
const meldung = async (code, mehr = {}) => { const r = await P.stumm(code, { dateien: { 'main.py': code, ...mehr }, eingaben: ['7'] }); return r.fehler && `${r.fehler.title} | ${r.fehler.text}`; };
const faelle = async (liste) => { for (const [code, muster, nicht] of liste) { const t = await meldung(code); assert.match(t ?? '', muster, code); if (nicht) assert.doesNotMatch(t, nicht, code); } };

test('Laufzeitfehler: die Meldung nennt die wahre Ursache', async () => {
  await faelle([
    ['class K:\n    def zeige():\n        pass\nK().zeige()', /fehlt als erster Parameter self.*def zeige\(self\):/],
    ['class K:\n    def z(s):\n        print(s.a)\nK().z(1)', /nimmt kein Argument, übergeben wurde 1/, /self/],
    ['def f(a):\n    pass\nf(1, 2)', /f\(\) nimmt 1 Argument, übergeben wurden 2/],
    ['a = "5"\nif a > 1:\n    pass', /str und int lassen sich nicht mit „>“/, /input/],
    ['a = input()\nif a > 1:\n    pass', /input\(\) und Eingabefelder liefern immer Text/],
    ['b = "x"\nx = input()\nif b > 1:\n    pass', /str und int/, /input/],
    ['from turtle import *\nforward("100")', /forward\(\) braucht eine Zahl/],
    ['from turtle import *\ncolor("rot")', /„rot“ kennt turtle nicht.*"red"/],
    ['open("a.txt", "rw")', /Modus "rw" gibt es nicht/],
    ['p = 0\ndef mehr():\n    p += 1\nmehr()', /eigene, lokale Variable.*global p/],
    ['forward(100)', /from turtle import forward/],
    ['import turtle\nforward(100)', /turtle\.forward/],
    ['print(Hallo)', /"Hallo"/],
    ['class K:\n    def __init__(self):\n        self.stand = 1\n    def z(self):\n        print(stand)\nK().z()', /self\.stand/],
    ['x = 3\nprint(2(x+1))', /fehlt das Malzeichen/],
    ['print["a"]', /print\(…\) statt print\[…\]/],
    ['x\u00a0= 1\nprint(x)', /geschütztes Leerzeichen/],
    ['def d(x):\n    print(x)\ny = 1 + d(2)', /d\(\) hat kein return/],
    ['def d(x):\n    print(x)\na = None\nd(a + 1)', /NoneType und int/, /d\(\) hat kein return/],
    ['l = [2, 1]\nl = l.sort()\nprint(l[0])', /In Zeile 2 speicherst du das Ergebnis von sort\(\)/],
    ['s = 0\ns += "5"', /Rechts von \+= steht ein Text/],
    ['int("3,5")', /Punkt.*float\(\)/],
    ['l = [1]\nl.add(2)', /Meintest du append\(\)/],
    ['sum = 5\nprint(sum([1, 2]))', /„sum“ ist hier eine Variable/],
    ['n = 5\nfor i in n:\n    pass', /range\(n\)/],
    ['import turtel', /Meintest du turtle/],
  ]);
  const lib = await P.stumm('import heapq\nheapq.heappop([])'); assert.match(lib.fehler.title, /Zeile 2$/); assert.equal(lib.fehler.file, 'main.py'); assert.doesNotMatch(lib.fehler.traceback, /heapq\.py/);
});

test('Schreibfehler aus anderen Sprachen werden benannt', async () => {
  await faelle([
    ['x = 1\nIf x == 1:\n    pass', /if statt If/], ['für i in range(3):\n    pass', /heißt for/], ['x = 1\nif x:\n    pass\nelse if x:\n    pass', /heißt in Python elif/],
    ['x = 1\nif x > 0 und x < 3:\n    pass', /heißt in Python and/], ['x = 1\nprint(2x)', /fehlt das Malzeichen/], ['while :\n    pass', /Nach while fehlt die Bedingung/],
    ['print "a"', /braucht Klammern/], ['x = 1\nx++', /x \+= 1/], ['x = 1\nif x === 1:\n    pass', /== und !=/], ['for i in range(3) {\n}', /geschweifte Klammern/],
    ['meine zahl = 5', /meine_zahl/], ['x = 5 − 2', /Minuszeichen/], ['x = 1e-9 ) + 0x1F', /Hier passt|Klammer/, /Malzeichen/],
    ['x = {\n  "a": 1,\n}\n}', /Zu dieser \} gibt es keine öffnende Klammer/, /geschweifte/], ['x = 2\nif x:\n    pass\n    else:\n    pass', /else muss genau so weit eingerückt sein wie sein if \(Zeile 2\)/],
  ]);
});

/** Alle Programme aus Kursseiten, Aufgaben, Musterlösungen und Beispielen: Dort darf kein Hinweis erscheinen */
function ausDemKurs() {
  const richtig = [];
  const ordner = new URL('../../inhalt/', import.meta.url), gehe = (u) => readdirSync(u, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? gehe(new URL(e.name + '/', u)) : /\.(py|ipynb)$/.test(e.name) ? [new URL(e.name, u)] : []));
  for (const u of existsSync(ordner) ? gehe(ordner) : []) {
    const t = readFileSync(u, 'utf8');
    if (u.pathname.endsWith('.py')) richtig.push(t); else for (const c of JSON.parse(t).cells) if (c.cell_type === 'code') richtig.push([].concat(c.source).join('').replace(/^\s*[%!].*$/gm, ''));
  }
  const auf = new URL('../aufgaben/', import.meta.url);
  for (const n of readdirSync(auf).filter((n) => n.endsWith('.md'))) for (const m of readFileSync(new URL(n, auf), 'utf8').matchAll(/^```app python [^\n]+\n(\{.*\})\n```$/gm)) richtig.push(...Object.values(JSON.parse(m[1]).dateien ?? {}));
  // die Musterlösungen der Aufgaben stehen in aufgaben.test.mjs
  for (const m of readFileSync(new URL('aufgaben.test.mjs', import.meta.url), 'utf8').matchAll(/(?<![\w])py\('((?:\\.|[^'\\])*)'\)/g)) richtig.push(new Function(`return '${m[1]}'`)());
  for (const [, d] of BEISPIELE) richtig.push(...Object.entries(d).filter(([n]) => n.endsWith('.py')).map(([, t]) => t));
  return richtig;
}

test('Stille Fehler bekommen einen Hinweis, richtige Programme keinen', async () => {
  const eins = (code) => stille({ 'main.py': code }).map((x) => x.text).join(' | ');
  for (const [code, muster] of [
    ['def hallo():\n    print(1)\nhallo', /hallo\(\)/], ['from turtle import *\nforward(10)\nright', /right\(\)/], ['preis = 3,50\nprint(preis)', /3\.50/],
    ['import tkinter as tk\ndef klick():\n    print(1)\nf = tk.Tk()\ntk.Button(f, command=klick())\nf.after(100, klick())', /command=klick\(\)[\s\S]*Ablauf der Zeit/],
    ['while not treeFront:\n    move()', /treeFront\(\)/], ['if __name__ == "main":\n    pass', /__main__/],
  ]) assert.match(eins(code), muster, code);
  const richtig = [
    'def f():\n    return 1\nx = f\nprint(x())\nliste = [\n    f,\n    f\n]', 'import tkinter as tk\ndef baue():\n    def k():\n        pass\n    return k\nf = tk.Tk()\ntk.Button(f, command=baue())',
    'punkt = 3, 4\np = 1,2\nprint(p[0])', 'class K:\n    def __init__(self):\n        self.offen = False\n    def zeige(self):\n        if self.offen:\n            pass\nK().zeige()',
    'x = (\n    print\n)', 'fertig = False\ndef fertig_machen():\n    pass\nif not fertig:\n    fertig_machen()', 'a = sorted(["b", "a"], key=len)\nprint(a)',
    'world("""\n####\n#@ #\n####\n""")\nwhile not treeFront():\n    move()\n', 'if __name__ == "__main__":\n    print(1)',
  ];
  richtig.push(...ausDemKurs());
  assert.ok(richtig.length > 40);
  for (const code of richtig) assert.equal(eins(code), '', code.slice(0, 300));
});

test('tkinter: Hinweise zu Farben und Ereignissen, falsche Koordinaten sind ein Fehler', async () => {
  for (const f of ['', undefined, 'red', 'LightGoldenrod1', 'gray50', '#f0f0f0', 'SystemButtonFace']) assert.equal(farbHinweis(f), '', String(f));
  assert.match(farbHinweis('hellblau'), /"lightblue"/);
  for (const e of ['<Return>', '<Button-1>', '<1>', '<Double-Button-1>', '<B1-Motion>', '<Button1-Motion>', '<Shift-Up>', '<Control-s>', '<KeyPress-a>', '<KeyRelease-space>', '<Key>', 'a', '<F5>', '<KP_Enter>', '<Enter>', '<Leave>', '<MouseWheel>', '<<ListboxSelect>>', '<Any-KeyPress>', '<ButtonRelease-1>', '<Configure>']) assert.equal(folgeHinweis(e), '', e);
  for (const [e, gemeint] of [['<Retrun>', '<Return>'], ['<return>', '<Return>'], ['<Button1>', '<Button-1>'], ['<Buton-1>', '<Button-1>'], ['<Strg-s>', '<Control-s>']]) assert.ok(folgeHinweis(e).includes(`Meintest du ${gemeint}?`), e);
  const kopf = 'import tkinter as tk\nf = tk.Tk()\nc = tk.Canvas(f)\n';
  assert.match(await meldung(kopf + 'c.create_rectangle(1, 2)'), /create_rectangle\(\) braucht 4 Zahlen/);
  assert.equal(await meldung(kopf + 'c.create_rectangle(1, 2, 3, 4)\nc.create_oval([1, 2], [3, 4])\nc.create_line(0, 0, 5, 5, 9, 9)\nc.create_polygon(0, 0, 5, 5, 9, 0)\nc.create_text(5, 5, text="a")\nc.create_window((3, 3))'), null);
});

test('Shell und Prüfen: sagen, was zu tun ist', async () => {
  const code = 'def f():\n    return 1\n', r = P.macheRunner({}); await r.run('pass', { files: { 'main.py': code } });
  assert.match(P.shell(r, 'f()', { 'main.py': code }, 'main.py').fehler, /Drücke zuerst „Start“/);
  assert.match(P.shell(r, 'input()', { 'main.py': code }, 'main.py').fehler, /input\(\) geht in der Shell nicht/);
  const teile = await P.pruefe(s('a = int(input())\nprint(10 / a)'), { eingabe: '0', ausgabe: '1' });
  assert.match(teile[0].text, /^ZeroDivisionError in Zeile 2 bei der Eingabe 0:/); assert.deepEqual(teile[0].wo, { datei: 'main.py', zeile: 2 });
  assert.match((await P.pruefe(s('print("Preis: 1,5 €")'), { ausgabe: 'Preis: 1.5 €' }))[0].text, /Erwartet: Preis: 1\.5 €\nAusgegeben: Preis: 1,5 €\nNur Komma und Punkt/);
  assert.match((await P.pruefe(s('def hat_Ziffer(t):\n    return True'), { aufruf: 'hat_ziffer("1") = True' }))[0].text, /Du hast hat_Ziffer geschrieben, verlangt ist hat_ziffer/);
  assert.match((await P.pruefe(s('def lang(t):\n    print(t)'), { aufruf: 'lang("a") = True' }))[0].text, /Fehlt ein return/);
});

// ---------------------------------------------------------------- Gegenprüfung: keine falsche Ursache, kein Hinweis bei richtigem Programm
/** tkinter ohne Oberfläche: Timer laufen ab, Knöpfe werden geklickt, gebundene Ereignisse ausgelöst → die erste Meldung */
async function beimBedienen(code) {
  let fehler = null, wurzel = null, runde = 0;
  const knoepfe = [], binds = [], timer = [], files = { 'main.py': code };
  const merke = (e, o) => { fehler ??= P.describeError(e, { ...o, file: 'main.py' }); };
  const r = P.macheRunner({ timeScale: 0, onOutput: () => {}, onError: (e, c) => merke(e, { source: c.source, files: c.files }), onInput: () => r.stop() });
  r.use({ host: { forms(op, x) { if (op === 'tk-neu') { if (x.art === 'fenster') wurzel ??= x.id; if (x.art === 'button') knoepfe.push(x.id); } if (op === 'tk-nach') timer.push(x.id); if (op === 'tk-bind') binds.push(x); if (op === 'tk-fehler' && x.fehler?.scriptError) { const s = x.fehler.scriptError; merke(s.toJSON?.() ?? s, { source: code, files }); } return null; } },
    waits: { 'forms-event': (w, c) => { if (w.poll) return c.resume('[]'); const e = runde++ ? [{ a: 'zu', id: wurzel }] : [...timer.splice(0).map((id) => ({ a: 'timer', id })), ...knoepfe.map((id) => ({ a: 'wert', id })), ...binds.map((b) => ({ a: 'ereignis', id: b.id || wurzel, art: /Button/.test(b.folge) ? 'ButtonPress' : 'KeyPress', num: 1, keysym: 'Return', x: 1, y: 1 }))]; c.resume(JSON.stringify(e)); }, 'forms-dialog': (w, c) => c.resume(null), plot: (w, c) => c.resume(null) } });
  await P.vorbereiten(files);
  const uhr = setTimeout(() => r.stop(), 4000); await r.run(code, { files: P.laufDateien(files), file: 'main.py' }); clearTimeout(uhr);
  return fehler;
}

test('Gegenprüfung: Die Meldung zur Laufzeit nennt nichts, was nicht stimmt', async () => {
  await faelle([
    // über den Klassennamen aufgerufen übergibt Python kein self
    ['class R:\n    def addiere(a, b):\n        return a + b\nR.addiere(1, 2, 3)', /nimmt 2 Argumente, übergeben wurden 3/, /self/],
    ['def aussen():\n    def innen(a):\n        pass\n    innen(1, 2)\naussen()', /\| innen\(\) nimmt 1 Argument/, /locals/],
    // der Text im Aufruf ist nur ein Schlüssel
    ['from turtle import *\nd = {"a": "100"}\nforward(d["a"])', /einer der Werte ist aber ein Text/, /ohne Anführungszeichen/],
    ['from turtle import *\nd = {"x": 10}\ngoto(d["x"], 0)\nlaenge = input()\nforward(laenge)', /Zeile 5[\s\S]*forward\(\)/, /goto/],
    ['class Q:\n    def get(self):\n        return 3\nx = Q().get()\nif x > "2":\n    pass', /int und str/, /input/],
    // verglichen wird nur alter, code ist zu Recht ein Text
    ['code = "1234"\nalter = input()\nif code == "1234" and alter > 18:\n    pass', /input\(\) und Eingabefelder/, /code ist ein Text/],
    ['print(max(1, "2"))', /lassen sich nicht vergleichen/, /„[<>]/],
    ['print(sorted([3, "a"]))', /lassen sich nicht vergleichen/, /„[<>]/],
    ['mittel = 10 / 4\nfor i in range(2.0):\n    pass', /Ganzzahl/, /Teilen/],
    ['x = 10\ny = x / 2\nfor i in range(y):\n    pass', /Teilen mit \//],
    ['werte = input().split()\nprint(sum(werte))', /int\(\) oder float\(\)/, /join/],
    ['import cmath', /„cmath“ gibt es hier nicht/, /Meintest du/],
    ['print(toString(5))', /„toString“ gibt es in Python nicht.*str\(\)/, /Modul|import/],
    ['constructor()', /gibt es in Python nicht/, /native code|Modul/],
    ['exit()', /sys\.exit\(\)/],
    ['text = f"""\nEr sagte „Hallo“ zu {nmae}\n"""', /nmae/, /typografisch/],
  ]);
});

test('Gegenprüfung: tkinter-Aufrufe, die command, after() oder bind() nicht selbst machen', async () => {
  const kopf = 'import tkinter as tk\nf = tk.Tk()\n';
  let e = await beimBedienen(kopf + 'def zeige(x):\n    print(x)\ndef klick():\n    zeige()\ntk.Button(f, command=klick).pack()\nf.after(100, zeige, 2)\nf.mainloop()');
  assert.match(e.text, /Beim Aufruf von zeige\(\) fehlt/); assert.doesNotMatch(e.text, /command/); assert.match(e.title, /Zeile 6$/);
  e = await beimBedienen(kopf + 'def takt(n):\n    print(n)\nf.after(100, takt)\nf.mainloop()');
  assert.match(e.text, /command und after\(\) rufen takt\(\) ohne Argumente/); assert.match(e.title, /Zeile 3$/);
  e = await beimBedienen(kopf + 'def takt(a, b):\n    print(a)\nf.after(100, takt, 1)\nf.mainloop()');
  assert.match(e.text, /fehlt das Argument für den Parameter „b“/); assert.doesNotMatch(e.text, /ohne Argumente/); assert.match(e.title, /Zeile 3$/);
  e = await beimBedienen(kopf + 'e = tk.Entry(f)\ne.bind("<Return>", lambda: print(1))\nf.mainloop()');
  assert.match(e.text, /lambda ereignis/); assert.match(e.title, /Zeile 4$/);
  e = await beimBedienen(kopf + 'v = tk.DoubleVar()\ne = tk.Entry(f, textvariable=v)\ne.delete(0, "end")\ne.insert(0, "3,5")\nv.get()');
  assert.match(e.text, /Punkt: 3\.5/);
});

test('Gegenprüfung: Die Shell nach einem Abbruch', async () => {
  const code = 'def f():\n    return 1\n', alles = 'x = 1 / 0\n' + code, r = P.macheRunner({ onError: () => {} });
  await r.run(alles, { files: { 'main.py': alles } });
  const t = P.shell(r, 'f()', { 'main.py': alles }, 'main.py').fehler;
  assert.match(t, /mit einem Fehler abgebrochen/); assert.doesNotMatch(t, /Drücke zuerst/);
});

test('Gegenprüfung: richtige Programme bekommen keinen Hinweis, echte Fehler weiter einen', () => {
  const eins = (code) => stille({ 'main.py': code }).map((x) => x.text).join(' | ');
  for (const code of [
    'def lies():\n    pass\ncommand = lies()', 'class S:\n    def __init__(self):\n        self.command = self.hole()\n    def hole(self):\n        pass',
    'pos = 0,0\nprint(pos)', 'start = 100,50\nimport turtle\nturtle.goto(start)', 'groesse = 300,20\nx, y = groesse', 'ziel = 3,4\nif (3, 4) == ziel:\n    pass', 'a = 1,2\nb = a + (3,)',
    'datum = 24,12\nprint("%d.%d." % datum)', 'punkt = 10,20\nimport math\nprint(math.dist(punkt, (0, 0)))', 'punkt = 10,20\nliste = [punkt]', 'punkt = 1,2\nprint(*punkt)', 'version = 3,11\nprint("%d.%d" % version)', 'wert = 1,5\nliste = []\nliste += wert',
    'from dataclasses import dataclass\n@dataclass\nclass Zelle:\n    leer: bool\n    def zeige(self):\n        if self.leer:\n            pass\nclass Stapel:\n    def leer(self):\n        return True',
    'class Stapel:\n    def leer(self):\n        return True\nclass Zelle:\n    def __init__(self, leer):\n        setattr(self, "leer", leer)\n    def zeige(self):\n        if self.leer:\n            pass',
  ]) assert.equal(eins(code), '', code);
  for (const [code, muster] of [
    ['preis = 3,50\nmwst = preis * 1.19', /3\.50/], ['preis = 3,50\nprint(f"{preis} Euro")', /3\.50/], ['preis = 12,99\nsumme = 0\nsumme += preis', /12\.99/],
    ['def los():\n    pass\nb = tk.Button(\n    f,\n    command=los(),\n)', /command=los\(\)/],
    ['class Basis:\n    def los(self):\n        pass\nclass App(Basis):\n    def bau(self):\n        self.los', /self\.los\(\)/],
  ]) assert.match(eins(code), muster, code);
  // ohne Ausgabe: Ein Aufruf in einer Liste ist ein Aufruf
  for (const c of ['def f():\n    print(1)\nwerte = [f() for i in range(3)]', 'class A:\n    pass\nliste = [\n    A(),\n]']) assert.doesNotMatch(ohneAusgabe('main.py', c), /aufgerufen wird darin nichts/, c);
  assert.match(ohneAusgabe('main.py', 'def f():\n    pass\nwerte = [\n    1,\n    2,\n]'), /aufgerufen wird darin nichts/);
  for (const e of ['<Print>', '<period>', '<grave>', '<eacute>', '<Control-agrave>', '<Key-oslash>', '<Pause>', '<Home>']) assert.equal(folgeHinweis(e), '', e);
  assert.doesNotMatch(folgeHinweis('<Pfeil-Links>'), /minus/);
  assert.equal(folgeHinweis('<constructor>'), ''); assert.equal(farbHinweis('constructor').includes('native'), false);
});

// ---------------------------------------------------------------- Fehler vor dem Laufen
test('Schreibfehler: die Meldung nennt Ursache und Stelle', async () => {
  await faelle([
    // Schlüsselwörter groß, deutsch, aus anderen Sprachen
    ['x = 1\nElse:\n    pass', /else statt Else/], ['While True:\n    pass', /while statt While/], ['Import turtle', /import statt Import/], ['x = 3\nif x > 0 And x < 5:\n    pass', /and statt And/],
    ['whiel True:\n    pass', /Meintest du „while“/], ['improt turtle', /Meintest du „import“/], ['x = 1\nif x:\n    pass\nels:\n    pass', /Meintest du „else“/], ['wenn x > 0:\n    pass', /heißt if/],
    ['fori in range(3):\n    pass', /hinter „for“ ein Leerzeichen/], ['x = 1\nifx == 1:\n    pass', /hinter „if“ ein Leerzeichen/],
    ['if x > 0 then:\n    pass', /then gibt es in Python nicht/], ['x = 1\nif x ist 1:\n    pass', /Zum Vergleichen schreibt man ==/], ['x = 1\nif x => 1:\n    pass', /es heißt >=/], ['x = 1\nif (x = 3):\n    pass', /Zum Vergleichen schreibt man ==/],
    ['x = 1\nif x && x:\n    pass', /and statt &&/], ['i = 1\ni--', /i -= 1/], ['int x = 5', /kein Datentyp/], ['function gruss() {', /mit def/], ['for (i = 0; i < 3; i++) {', /for mit range/],
    ['// Start\nx = 1', /beginnen in Python mit #/], ['>>> print(1)', /aus der Shell/], ['Das ist mein Programm\nx = 1', /Soll das eine Notiz sein/],
    // Klammern, Doppelpunkt, Ausdruck
    ['x = int(input("A: ")\nprint(x)', /in Zeile 1|aus Zeile 1/], ['liste = [1, 2)', /Offen ist \[ aus Zeile 1, hier steht aber \)/], ['x = 1)', /keine öffnende Klammer/],
    ['x = 2\nif x > 2\n    pass', /Am Ende der Zeile fehlt ein Doppelpunkt/], ['x = 1 +\nprint(x)', /Hinter „\+“ fehlt noch etwas/], ['if x == :\n    pass', /Hinter „==“ muss ein Wert stehen/],
    ['for i in:\n    pass', /Hinter in fehlt/], ['print("x" x)', /Komma oder ein Operator/], ['x = 1\ny = 2\nprint(f"{x y}")', /„x y“/], ['x = 1\nmatch x:\n    case 1:\n        pass', /match und case kennt dieses Python nicht/],
    ['x := 5', /„:=“ gibt es in diesem Python nicht/], ['d = {"a": 1}\nprint(f"{d["a"]}")', /andere Anführungszeichen/], ['print(f"{1.5:,2f}")', /\.2f statt ,2f/],
    // Texte und Zeichen
    ["print('Wie geht's?')", /endet schon beim zweiten '/], ['print(Hallo")', /öffnende Anführungszeichen/], ['print("Hallo)', /Am Ende des Textes fehlt "/], ["b = 'A: ['B', 'C'],", /endet schon beim zweiten '/],
    ['print(«Hallo»)', /Anführungszeichen/], ['a² = 1\nprint(a²)\nx = 3²', /\*\*/],
    // Namen und Zahlen
    ['class = "10a"', /Schlüsselwort.*klasse/], ['return = 5', /Schlüsselwort/], ['def fahrt(from, to):\n    pass', /Schlüsselwort.*von/], ['def mein gruss():\n    pass', /mein_gruss/], ['1zahl = 5', /Ziffer/],
    ['preis = 5€', /Einheit|€/], ['x = 007', /nicht mit 0 beginnen/], ['x = 1.000.000', /1000000/], ['x = 2\nif x > 2,5:\n    pass', /mit Punkt/],
    // Einrückung und Vergleich
    ['if True:\nprint(1)', /fehlt der eingerückte Block/], ['x = 1\n x = 2', /dort beginnt aber kein Block/], ['def f():\n    a = 1\n   b = 2', /passt zu keinem Block/],
    ['alter = "17"\nif alter >= 18:\n    pass', /str und int.*alter ist ein Text, weil in Zeile 1/],
    ['import Turtle', /Modulnamen schreibt man klein/],
  ]);
  // Die Einrückung im Kasten und im Traceback sind dieselbe, ohne die Wörter des Parsers
  for (const code of ['x = 2\nif x > 2\n    pass', 'import', 'from turtle import', 'try:\n    pass', 'x = 3 +* 2']) {
    const f = (await P.stumm(code)).fehler; assert.doesNotMatch(f.text + f.traceback, /NEWLINE|EOF|INDENT|colon|exceptOrFinally|Natter/, code); assert.match(f.traceback, /SyntaxError: /);
  }
  // Ohne Zahl in Anführungszeichen kein Hinweis darauf
  assert.doesNotMatch(await meldung('for a in ["1"]:\n    if a > 1:\n        pass'), /Anführungszeichen/);
  assert.doesNotMatch(await meldung('a = "x"\nif a > 1:\n    pass'), /Anführungszeichen/);
});

test('Schreibfehler: keine Regel trifft auf eine Zeile eines richtigen Programms', () => {
  const eigene = [
    'for x in range(3): print(x)', 'if x: pass', 'a, b = b, a + b', 'x = [i for i in range(3) if i]', 'print(f"{x:>6} {y!r}")', "print(f\"{d['a']}\")", 'x = -1 if a else +1', 'while not (a and b): break', 'else:', 'elif x != 2:',
    'return', 'return not x', 'print()', 'print (x)', 'import matplotlib.pyplot as plt', 'from tkinter import *', 'class A(B):', 'def f(self, a=1, *b, **c):', 'x += 1', 'x //= 2', 'liste[i + 1] = liste[i]',
    'self.__stand += betrag', 'lambda x: x', 'd = {"a": 1, "b": 2}', 'x = """', 'preis = 3.50  # in Euro', 'zahl_2 = 0x1F', 'x = 1_000_000', 'x = 1e-9', 'match = 3', 'type = "a"', 'nonlocal x', 'global stand', 'assert x > 0, "zu klein"',
    'raise ValueError("Die Zahl muss positiv sein")', 'with open("a.txt") as datei:', 'try:', 'except ValueError as fehler:', 'finally:', 'yield x', 'del liste[0]', '@property', 'Print = 1', 'If = 2', 'iff = 1', 'forward(100)', 'format(x)', 'classroom = 1',
    'input_wert = input("Zahl? ")', 'x = input ("a")', 'print("Er sagte: \'Ja!\'")', "s = 'a' \"b\"", 'und = 1', 'x = ist + gleich', 'if x in liste and y not in liste:', 'if x is not None:', 'ergebnis = a if a > b else b',
  ];
  const art = [['unexpected', { token: '§' }], ['unexpected', { token: 'x' }], ['badChar', { char: '§' }], ['badNumber', { text: '§' }], ['badAssign', {}], ['unterminatedString', {}]];
  const programme = [...ausDemKurs(), ...eigene]; let zeilen = 0;
  for (const t of programme) {
    const code = nurCode(t).split('\n'), roh = t.split('\n');
    for (let nr = 1; nr <= code.length; nr++) {
      if (!code[nr - 1].trim() || /"""|'''/.test(roh[nr - 1])) continue; zeilen++;
      for (const [c, p] of art) assert.equal(schreibfehler({ code: 'err.script.' + c, params: p, line: nr, col: code[nr - 1].match(/^\s*/)[0].length + 1 }, t, nr)?.text ?? null, null, `${c}: ${roh[nr - 1]}`);
    }
  }
  assert.ok(programme.length > 200 && zeilen > 2000, `${programme.length} Programme, ${zeilen} Zeilen`);
});

test('Shell und Prüfen bei Schreibfehlern: kurz, und die Zeile aus dem Programm', async () => {
  const r = await P.stumm('x = 1\n');
  for (const q of ['for i in range(3):', 'if x > 0:', 'def f():']) assert.match(P.shell(r.runner, q).fehler, /Die Shell nimmt nur eine Zeile/, q);
  assert.match(P.shell(r.runner, 'print "a"').fehler, /braucht Klammern/);
  const [f] = await P.pruefe(s('class Auto:\n    def tanken(self, menge):\n'), { aufruf: 'Auto().tanken(5)' });
  assert.match(f.text, /Nach dem Doppelpunkt in Zeile 2/); assert.ok(f.wo.zeile <= 3, f.text);
});

test('Editor: Tab-Einrückung bekommt einen Knopf, die Spalte steht fest', async () => {
  const tabs = (await P.stumm('if True:\n    a = 1\n\tb = 2\n')).fehler; assert.equal(tabs.kind, 'TabError'); assert.equal(tabs.knopf?.[3], 'tabs'); assert.match(tabs.text, /Zeile 3 ist mit Tab eingerückt, Zeile 2 mit Leerzeichen/);
  assert.equal((await P.stumm('x = 3 +* 2')).fehler.spalte, 8);
  assert.equal((await P.stumm('x = 1\nprint(x)\ny = x + "a"')).fehler.spalte, undefined);
});

test('Editor: die Vorschlagsliste bietet nur Passendes an', () => {
  const frage = (text) => {
    const pos = text.length, state = E.EditorState.create({ doc: text, extensions: [E.python()] });
    const context = { state, pos, explicit: false, aborted: false, addEventListener() {}, tokenBefore: () => null, matchBefore(re) { const l = state.doc.lineAt(pos), m = l.text.slice(0, pos - l.from).match(new RegExp('(?:' + re.source + ')$', re.flags)); return m ? { from: l.from + m.index, to: pos, text: m[0] } : null; } };
    return vorschlaege(context)?.options.map((o) => o.label) ?? [];
  };
  // Nie: breakpoint hinter break, Fehlerklassen, __name__, eine Vorlage mitten in der Zeile
  for (const t of ['while True:\n    break', 'for i in range(3):\n    continue', 'from random import', 'for i in liste', 'x in wh', 'else', '# pr', 'x = "pr']) assert.deepEqual(frage(t), [], t);
  assert.deepEqual(frage('a = 1\nsumme = a + b'), ['bool']);
  assert.deepEqual(frage('if True:\n    pr'), ['print']);
  assert.deepEqual(frage('anzahl = 1\nprint(anz'), ['anzahl']);
  assert.deepEqual(frage('class Konto:\n    pass\nk = Ko'), ['Konto']);
  assert.deepEqual(frage('wh'), ['while']);
  assert.deepEqual(frage('try:\n    pass\nexcept Val'), ['ValueError']); assert.deepEqual(frage('Val'), []);
  for (const t of ['Z', 'Ze', 'i', 'o', '_']) for (const w of frage(t)) assert.doesNotMatch(w, /Error|Exception|Warning|^__|^breakpoint$/, t);
});

const fehlerbild = async (code) => (await P.stumm(code)).fehler;

test('Gegenprüfung Schreibfehler: eine letzte Zeile nur aus Leerzeichen ist kein Fehler', async () => {
  // So sieht das Programm aus, wenn man im Block Enter gedrückt hat
  for (const code of ['for i in range(2):\n    print(i)\n    ', 'for i in range(2):\n    print(i)\n\t', 'for i in range(2):\n    print(i)\n    \r']) {
    const r = await P.stumm(code); assert.ok(!r.fehler, JSON.stringify(code)); assert.equal(r.aus, '0\n1\n');
  }
  const r = await P.stumm('import werkzeug\nprint(werkzeug.f())', { dateien: { 'main.py': 'import werkzeug\nprint(werkzeug.f())', 'werkzeug.py': 'def f():\n    return 1\n    ' } });
  assert.ok(!r.fehler); assert.equal(r.aus, '1\n');
  // Der leere Block bleibt ein Fehler, mit seiner Zeile
  const f = await fehlerbild('def f():\n    '); assert.match(f.text, /Nach dem Doppelpunkt in Zeile 1/);
});

test('Gegenprüfung Schreibfehler: die Meldung nennt die wirkliche Ursache', async () => {
  const faelle = [
    ['x = 1\nif x:\n    pass\nElse:\n    x = 2', /klein: else statt Else/],
    ['y = round(2.5, ndigits=0,5)', /mit Punkt: 0\.5 statt 0,5/],
    ['def f(a, t=1,0, b=2):\n    pass', /Kommazahlen/],
    // Das öffnende Anführungszeichen fehlt: nicht am Ende suchen, und den ganzen Text nennen
    ['s = 1\nprint(Die Summe ist:", s)', /Fehlt vor „Die Summe ist:“ das öffnende/],
    ['s = 1\nprint(Die Summe ist", s)', /Fehlt vor „Die Summe ist“ das öffnende/],
    ['print(Hallo Welt!")', /Fehlt vor „Hallo Welt!“ das öffnende/],
    ['x = input(Wie alt bist du? ")', /Fehlt vor „Wie alt bist du\?“ das öffnende/],
    ['def f(s):\n    return f{s}"', /Hinter f fehlt das Anführungszeichen/],
    ['print(", "Hallo")', /nicht paarweise/],
    // Klammern anderer Sprachen
    ['x = 1\nif x:\n    pass\n} else {', /geschweifte Klammern/],
    ['x = 1\nif x:\n    pass\nelse {\n    pass', /geschweifte Klammern/],
    ['def f():\n{\n    return 1\n}', /geschweifte Klammern/],
    // Vertipper, kein fehlendes Leerzeichen
    ['importt random', /Meintest du „import“/], ['x = 1\niff x > 0:\n    pass', /Meintest du „if“/],
    ['ret urn 1', /Meintest du „return“\? Im Wort/], ['im port random', /Meintest du „import“\? Im Wort/],
    ['from turtle Import *', /import statt Import/],
    ['z = [1, 2]\nfor x [1, 2]:\n    pass', /Hinter „for x“ fehlt in/],
    ['y = [i fro i in range(3)]', /Meintest du „for“/],
    ['x = 1\nif x > 0 do\n    pass', /^do gibt es in Python nicht/], ['x = 1\nif x > 0 then:\n    pass', /^then gibt es in Python nicht/],
    ['then = 1\nif then => 1:\n    pass', /„=>“ gibt es nicht/],
    ['x = 1\ny = 1if x else 2', /Zwischen der Zahl und „if“ fehlt ein Leerzeichen/],
    ['y = 30x', /fehlt das Malzeichen/],
    ['s = """\nHallo\nWelt""" x', /Hier passt „x“ nicht hin/],
  ];
  for (const [code, erwartet] of faelle) { const f = await fehlerbild(code); assert.ok(f, code); assert.match(f.text, erwartet, code); }
  for (const [code, nie] of [['from turtle import *:', /muss ein Wert stehen/], ['deff f():\n    pass', /Leerzeichen/], ['for x (1, 2):\n    pass', /Meintest du ==/]]) assert.doesNotMatch((await fehlerbild(code)).text, nie, code);
});

test('Gegenprüfung Schreibfehler: bei der Einrückung wird die Ursache markiert, nicht die Folgezeile', async () => {
  const faelle = [
    // Eine Zeile ist aus dem Block gerutscht; der Interpreter meldet sich erst bei „def b“
    ['class A:\n    def a(self):\n        x = 1\nreturn x\n\n    def b(self):\n        pass', 6, /„return“ steht außerhalb|Diese Zeile ist weiter eingerückt|Die Einrückung passt/],
    ['def f():\n    a = 1\n    if a:\n    b = 2\n  c = 3', 4, /Nach dem Doppelpunkt in Zeile 3/],
    ['x = 0\nif x:\n    print(x)\n  else:\n    print(1)', 4, /passt zu keinem Block|else muss genau so weit/],
    ['for i in range(3):\n    a = i\nb = i\n    print(a)', 4, /Soll Zeile 3 noch zum Block darüber gehören/],
  ];
  for (const [code, zeile, erwartet] of faelle) { const f = await fehlerbild(code); assert.match(f.text, erwartet, code); assert.ok(f.line <= zeile, code + ' -> ' + f.line); assert.match(f.traceback, new RegExp(`line ${f.line}\\b`), code); }
  // Die fehlende Einrückung weit über der Stelle, an der der Interpreter stolpert
  const f = await fehlerbild('def f():\n    for i in range(3):\n    print(i)\n\ndef g():\n  pass\n x = 1');
  assert.equal(f.line, 3); assert.match(f.text, /Nach dem Doppelpunkt in Zeile 2/); assert.match(f.traceback, /IndentationError: expected an indented block/);
  // Die Zeile davor ist aus dem Block gerutscht
  assert.match((await fehlerbild('class A:\n    def a(self):\n        x = 1\nreturn x\n\n    def b(self):\n        pass')).text, /Soll Zeile 4 noch zum Block darüber gehören/);
  assert.match((await fehlerbild('y = round(2.5, ndigits=0,5)')).traceback, /SyntaxError: positional argument follows keyword argument$/);
  // Klammern, Fortsetzungszeilen und mehrzeilige Texte sind keine Einrückungsfehler
  const r = await P.stumm('def f():\n    s = """a\nb\n  c"""\n    l = [1,\n  2]\n    t = 1 + \\\n2\n    return len(s) + len(l) + t\nprint(f())');
  assert.ok(!r.fehler); assert.equal(r.aus, '12\n');
});

test('Gegenprüfung Schreibfehler: beim Einfügen bleiben Texte und Kommentare, wie sie sind', () => {
  assert.equal(sauber('if\u00a0x:\n\u00a0\u00a0\u200bprint("5\u00a0€\u200b")  # z.\u2009B.'), 'if x:\n  print("5\u00a0€\u200b")  # z.\u2009B.');
  assert.equal(sauber('s = """a\u00a0b"""\u00a0'), 's = """a\u00a0b""" ');
  // Mitten in einen Text oder Kommentar eingefügt
  assert.equal(sauber('5\u00a0€', 's = "', '"'), '5\u00a0€');
  assert.equal(sauber('a\u00a0b', '# ', ''), 'a\u00a0b');
  assert.equal(sauber('\u00a0+\u00a01', 'x = 1', '\ny = "a"'), ' + 1');
});
