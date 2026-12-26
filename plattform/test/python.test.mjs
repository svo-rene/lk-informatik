import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../apps/python/lauf.js';
import { struktogramm, klassendiagramm } from '../apps/python/diagramme.js';
import { neuesGui, guiCode } from '../apps/python/designer.js';
import { BEISPIELE } from '../apps/python/beispiele.js';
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
test('Beispiele laufen fehlerfrei', async () => { for (const [titel, d] of BEISPIELE.filter((b) => b[1]['main.py'])) { if (titel === 'Zahlenraten') continue; const r = await P.stumm(d['main.py'], { dateien: d, weiter: true, zeit: 6000 }); assert.ok(!r.fehler || /Zeit/.test(r.fehler.title), `${titel}: ${r.fehler?.title} ${r.fehler?.text}`); } });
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
