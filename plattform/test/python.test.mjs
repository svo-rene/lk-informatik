import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../apps/python/lauf.js';
import { struktogramm, klassendiagramm } from '../apps/python/diagramme.js';
import { neuesGui, guiCode } from '../apps/python/designer.js';
import { BEISPIELE } from '../apps/python/beispiele.js';
import { ladeSqlite } from '../js/sqlite.js';
import { readFileSync } from 'node:fs';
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
