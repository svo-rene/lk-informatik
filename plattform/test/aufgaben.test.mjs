// Jede Aufgabe: Der Startstand besteht noch nicht alle Prüfungen, die Musterlösung schon.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import * as A from '../apps/automaten/modell.js';
import * as L from '../apps/logik/modell.js';
import * as N from '../apps/netz/modell.js';
import * as P from '../apps/python/lauf.js';
import * as D from '../apps/daten/modell.js';
import * as Dia from '../apps/diagramme/modell.js';
import * as Bl from '../apps/bloecke/modell.js';
import * as K from '../apps/krypto/modell.js';
import * as W from '../apps/web/modell.js';
import * as Z from '../apps/zahlen/modell.js';
import * as Re from '../apps/rechner/modell.js';
import * as KI from '../apps/ki/modell.js';
import * as KV from '../apps/logik/kv.js';
import { BEISPIELE as KIB, form } from '../apps/ki/beispiele.js';
import { BEISPIELE as REB } from '../apps/rechner/beispiele.js';
import { BEISPIELE as NEB } from '../apps/netz/beispiele.js';
import { neuesBlatt } from '../apps/diagramme/arten.js';
import { erm, graph, gantt, kanban } from '../apps/diagramme/beispiele.js';
import { baue } from '../apps/netz/beispiele.js';
import { liesAngaben } from '../js/kern.js';
const O = new URL('../aufgaben/', import.meta.url), wasm = readFileSync(new URL('../vendor/sqlite/sqlite.wasm', import.meta.url));
const liste = JSON.parse(readFileSync(new URL('liste.json', O)));
const pruefe = { automaten: A.pruefe, logik: (s, x) => (x.kv ? KV.pruefeAufgabe(s, x) : L.pruefe(s, x)), netz: (s, x) => N.pruefe(s.plan, x), python: P.pruefe, daten: (s, x) => D.pruefe(s, x, wasm), diagramme: Dia.pruefe, bloecke: Bl.pruefe, krypto: K.pruefe, web: W.pruefe, zahlen: Z.pruefe, rechner: Re.pruefe, ki: KI.pruefe };
const lies = (slug) => { const t = readFileSync(new URL(slug + '.md', O), 'utf8'); return { t, start: [...t.matchAll(/^```app (\w+) ([^\n]+)\n(\{.*\})\n```$/gm)].map((m) => ({ app: m[1], stand: JSON.parse(m[3]) })), pr: [...t.matchAll(/^```pruefen (\w+)\n([\s\S]*?)\n```$/gm)].map((m) => ({ app: m[1], spec: liesAngaben(m[2]) })) }; };

const au = (typ, z, k, m = {}) => ({ bereich: 'automat', automat: { typ, boden: '#', akz: 'end', ...m, zustaende: z.map((n) => ({ id: n.replace(/[>*]/g, ''), name: n.replace(/[>*]/g, ''), x: 0, y: 0, start: n.includes('>'), end: n.includes('*'), aus: '' })), kanten: k.map(([von, nach, text]) => ({ von, nach, text })) } });
const py = (code) => ({ dateien: { 'main.py': code }, offen: 'main.py' });
const abwandeln = (slug, f) => { const s = structuredClone(lies(slug).start[0].stand); f(s, (n) => s.plan.knoten.find((k) => k.name === n || k.nics?.some((c) => c.ip === n))); return s; };
const letzte3 = () => { const a = A.neaZuDea(nea.automat), m = A.minimiere(a.automat ?? a); return { bereich: 'automat', automat: { ...(m.automat ?? m), typ: 'DEA' } }; };
const nea = au('NEA', ['>a', 'b', 'c', 'd*'], [['a', 'a', '0, 1'], ['a', 'b', '1'], ['b', 'c', '0, 1'], ['c', 'd', '0, 1']]);
const an = (t) => ({ a: 'anw', t }), wenn = (t, ja, nein) => ({ a: 'wenn', t, ja: [].concat(ja), nein: [].concat(nein) }), blatt = (b) => ({ offen: 0, blaetter: [b] }), strukto = (titel, ...block) => blatt({ ...neuesBlatt('struktogramm'), titel, block });
const plan = (p3) => blatt(graph('netzplan', 'P', [1, 2, p3, 3, 2, 1].map((dauer, i) => ['paket', 'P' + (i + 1), i * 200, 0, { dauer }]), [[0, 1], [1, 3], [2, 3], [0, 4], [3, 5], [4, 5]]));
const suchbaum = (werte) => { const b = neuesBlatt('baum'); Dia.fuegeInSuchbaum(b, werte); return blatt(b); };
const tablets = () => { const b = graph('klassen', 'T', [['klasse', 'Koffer', 0, 0, { attribute: '- bezeichnung: str', methoden: '' }], ['klasse', 'Tablet', 300, 0, { attribute: '- inventarnummer: str', methoden: '+ ausleihen(s: Schueler): bool\n+ zurueckgeben(): bool' }], ['klasse', 'Schueler', 600, 0, { attribute: '- name: str', methoden: '' }]], [[0, 1, '', { art: 'aggregation', va: '1', vb: '0..16' }], [1, 2, '', { art: 'assoziation', va: '0..1', vb: '0..1' }]]); return blatt(b); };
const b = (a, w, k, k2) => ({ a, ...(w ? { w } : {}), ...(k ? { k } : {}), ...(k2 ? { k2 } : {}) }), v = (n) => ({ a: 'var', n }), kl = (a, o, c) => b('vergleich', { a, o, b: c }), sagt = (t) => [b('sage', { t })];
const bloecke = (slug, ...k) => abwandeln(slug, (s) => { s[s.welt].skripte[0].k = k; }), quadrat = (n) => b('wdh', { n: '4' }, [b('tvor', { n }), b('trechts', { n: '90' })]);
const kv = (f) => { const a = L.liesFormel(f), namen = L.variablen(a).sort(), n = namen.length, werte = Array.from({ length: 2 ** n }, (_, i) => +L.werteAus(a, Object.fromEntries(namen.map((x, j) => [x, !!((i >> (n - 1 - j)) & 1)])))).join(''), gruppen = KV.loese(n, werte); return { teile: [], draehte: [], module: {}, kv: { namen, ziel: '', werte, gruppen, formel: KV.formelAus(namen, gruppen) } }; };
const seite = (inhalt) => W.VORLAGE.replace(/<h1>[\s\S]*(?=\n {2}<script)/, inhalt), web = (css, mehr) => ({ offen: 'index.html', dateien: { 'index.html': seite('<h1>Klettern</h1>\n  <h2>Wo</h2>\n  <p>In der Halle. <a href="mehr.html">Mehr</a></p>\n  <h2>Was</h2>\n  <ul><li>Seil</li><li>Schuhe</li><li>Gurt</li></ul>'), 'style.css': css, 'script.js': '', 'mehr.html': mehr } });
const R = { netz: '192.168.', m: '255.255.255.0', t: '255.255.255.252' };
/** Musterlösungen: ein Stand für alle Prüfblöcke oder eine Liste, ein Stand je Block */
const loesung = {
  'kara-beeren': py('world("""\n############\n#@.. . .. .#\n############\n""")\nwhile not treeFront():\n    move()\n    if onBerry():\n        removeBerry()\n'),
  'turtle-muster': [py('from turtle import *\nfor i in range(4):\n    forward(100)\n    right(90)\n'), py('from turtle import *\ndef vieleck(ecken, laenge):\n    for i in range(ecken):\n        forward(laenge)\n        right(360 / ecken)\nvieleck(6, 50)\n')],
  'netz-erste-schritte': { plan: baue([10, 11, 12].map((n) => ['rechner', 'PC ' + n, 0, n, { ip: R.netz + '0.' + n }]).concat([['switch', 'S', 5, 5]]), [['PC 10', 'S'], ['PC 11', 'S'], ['PC 12', 'S']]) },
  'netz-fehlersuche': abwandeln('netz-fehlersuche', (s, g) => { g('Platz 1').nics[0].ip = '192.168.1.11'; g('Platz 2').gateway = '192.168.1.1'; s.plan.kabel.push({ a: [g('Drucker').id, 0], b: [g('Switch Keller').id, 3] }); }),
  zahlenschloss: abwandeln('zahlenschloss', (s) => { s.automat.kanten.push(...[['a', 'a', '2, 3'], ['b', 'b', '1'], ['b', 'a', '3'], ['c', 'b', '1'], ['c', 'a', '2'], ['d', 'b', '1'], ['d', 'a', '2, 3']].map(([von, nach, text]) => ({ von, nach, text }))); }),
  raketenstart: ['f = E ∧ (A ∨ B)', 'f = (E ∧ (A ∨ B)) ∨ P', 'f = ((E ∧ (A ∨ B)) ∨ P) ∧ ¬T'].map((f) => L.ausFormeln(f)),
  bibliothek: abwandeln('bibliothek', (s) => { s.sql = 'SELECT Titel, Erscheinungsjahr FROM Buecher; SELECT Titel, Erscheinungsjahr FROM Buecher WHERE Erscheinungsjahr > 1900 ORDER BY Erscheinungsjahr ASC; SELECT COUNT(*) FROM Buecher; SELECT b.Titel, a.Nachname FROM Autoren a JOIN Buecher b ON a.AutorID = b.AutorID;'; }),
  'dea-nachbauen': au('DEA', ['>q0*', 'q1', 'q2'], [['q0', 'q1', '0'], ['q0', 'q2', '1'], ['q1', 'q1', '0'], ['q1', 'q2', '1'], ['q2', 'q1', '0'], ['q2', 'q0', '1']]),
  'teilwort-11': au('DEA', ['>a*', 'b*', 'f'], [['a', 'a', '0'], ['a', 'b', '1'], ['b', 'a', '0'], ['b', 'f', '1'], ['f', 'f', '0, 1']]),
  'drittletztes-zeichen': [nea, letzte3()],
  kellerautomat: au('DKA', ['>q0', 'q1', 'q2*'], [['q0', 'q0', 'a,#:A#; a,A:AA'], ['q0', 'q1', 'b,A:ε'], ['q1', 'q1', 'b,A:ε'], ['q1', 'q2', 'ε,#:#']]),
  raumnummern: [{ bereich: 'grammatik', grammatik: 'Raum -> Gebaeude "-" Etage Ziffer Ziffer\nGebaeude -> "A" | "B" | "C"\nEtage -> "0" | "1" | "2" | "3"\nZiffer -> "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"' }, { bereich: 'regex', regex: '(A|B|C)-[0-3][0-9][0-9]' }],
  gatterliste: [L.ausFormeln('f = (¬A ∧ B) ∨ (A ∧ C)'), L.ausFormeln('f = (¬A ∧ B) ∨ (A ∧ C)', { nand: true })],
  volladdierer: [L.ausFormeln('S = A ⊕ B; Ü = A ∧ B'), L.ausFormeln('S = A ⊕ B ⊕ C; Ü = (A ∧ B) ∨ ((A ⊕ B) ∧ C)')],
  'zwei-netze': { plan: baue([['notebook', 'N1', 0, 0, { ip: '192.168.0.10', gateway: '192.168.0.1' }], ['notebook', 'N2', 0, 0, { ip: '192.168.1.20', gateway: '192.168.1.1' }], ['switch', 'S1', 0, 0], ['switch', 'S2', 0, 0], ['router', 'R', 0, 0, { nics: ['192.168.0.1', '192.168.1.1'] }]], [['N1', 'S1'], ['N2', 'S2'], ['S1', 'R'], ['S2', 'R']]) },
  routingtabellen: (() => {
    const p = baue([['notebook', 'A', 0, 0, { ip: '192.168.0.10', gateway: '192.168.0.1' }], ['notebook', 'B', 0, 0, { ip: '192.168.1.20', gateway: '192.168.1.1' }], ['notebook', 'C', 0, 0, { ip: '192.168.2.20', gateway: '192.168.2.1' }], ['switch', 'S1', 0, 0], ['switch', 'S2', 0, 0], ['switch', 'S3', 0, 0], ['router', 'R1', 0, 0, { nics: ['192.168.0.1', '192.168.1.1', '10.0.0.1'], auto: false }], ['router', 'R2', 0, 0, { nics: ['10.0.0.2', '192.168.2.1'], auto: false }]], [['A', 'S1'], ['B', 'S2'], ['C', 'S3'], ['S1', 'R1'], ['S2', 'R1'], ['R1', 'R2'], ['S3', 'R2']]);
    const r = (n) => p.knoten.find((k) => k.name === n); r('R1').nics[2].maske = r('R2').nics[0].maske = R.t;
    r('R1').routen = [{ ziel: '192.168.2.0', maske: R.m, gateway: '10.0.0.2', schnittstelle: '10.0.0.1' }]; r('R2').routen = ['192.168.0.0', '192.168.1.0'].map((ziel) => ({ ziel, maske: R.m, gateway: '10.0.0.1', schnittstelle: '10.0.0.2' })); return { plan: p };
  })(),
  'dns-und-web': abwandeln('dns-und-web', (s, g) => { const w = g('Web Server'); g('DNS').eintraege.push({ typ: 'A', name: 'schule.local', wert: '192.168.3.2' }); const k = Object.keys(w.dateien).find((x) => /index\.html$/.test(x)); w.dateien[k] = '<html><body style="background:#fd8"><h1>Schule</h1></body></html>'; }),
  stromkosten: py('def zahl(t):\n    return float(t.replace(",", "."))\nalt = int(input("Alt: "))\nneu = int(input("Neu: "))\npreis = zahl(input("Preis: "))\ngrund = zahl(input("Grund: "))\nif neu < alt:\n    print("Fehler: neuer Zählerstand kleiner als alter")\nelse:\n    v = neu - alt\n    print(f"Verbrauch: {v} kWh, Kosten: {round(v * preis / 100 + grund, 2)} €")\n'),
  passwort: py('def hat_ziffer(pw):\n    return any(z.isdigit() for z in pw)\ndef hat_grossbuchstabe(pw):\n    return any(z.isupper() for z in pw)\ndef hat_kleinbuchstabe(pw):\n    for z in pw:\n        if z.islower():\n            return True\n    return False\ndef ist_sicher(pw):\n    if not isinstance(pw, str):\n        return False\n    return len(pw) >= 10 and hat_ziffer(pw) and hat_grossbuchstabe(pw) and hat_kleinbuchstabe(pw)\n'),
  'auto-klasse': py('class Auto:\n    def __init__(self, marke, tankinhalt):\n        self.marke = marke\n        self.tankinhalt = tankinhalt\n    def tanken(self, menge):\n        if menge > 0:\n            self.tankinhalt += menge\n    def zeige_tankinhalt(self):\n        print(self.tankinhalt)\n    def fahren(self, weite):\n        self.tankinhalt -= min(weite, self.tankinhalt)\n'),
  'fenster-bmi': abwandeln('fenster-bmi', (s) => { s.dateien['main.py'] = s.dateien['main.py'].replace('return 0', 'return celsius * 1.8 + 32').replace(/ {4}wert = float[^\n]*\n[^\n]*\n/, '    try:\n        ausgabe.config(text=str(umrechnen(float(eingabe.get()))))\n    except ValueError:\n        ausgabe.config(text="Bitte eine Zahl")\n'); }),
  freizeitpark: abwandeln('freizeitpark', (s) => { s.skript += "\nINSERT INTO attractions (attraction_name, suitable_for_children, annual_visitors) VALUES ('Kettenkarussell', 1, 10);"; s.sql = 'SELECT attraction_name FROM attractions WHERE annual_visitors > 1000; SELECT difficulty_level, COUNT(attraction_id) FROM attractions GROUP BY difficulty_level; SELECT MIN(year_of_birth), MAX(year_of_birth) FROM visitors; SELECT name, attraction_name FROM bookings JOIN visitors USING (visitor_id) JOIN attractions USING (attraction_id);'; }),
  sportverein: { skript: "CREATE TABLE Trainingsgruppen (TrainingsgruppeID INTEGER PRIMARY KEY, Bezeichnung TEXT, Trainer TEXT); CREATE TABLE Mitglieder (MitgliedID INTEGER PRIMARY KEY, Nachname TEXT, Vorname TEXT, Geburtsdatum TEXT, TrainingsgruppeID INTEGER, FOREIGN KEY (TrainingsgruppeID) REFERENCES Trainingsgruppen (TrainingsgruppeID)); INSERT INTO Trainingsgruppen VALUES (1,'a','b'),(2,'c','d'); INSERT INTO Mitglieder VALUES (1,'a','b','',1),(2,'a','b','',1),(3,'a','b','',2);", sql: '' },
  schwimmbad: [strukto('Eintritt', an('Eingabe: alter'), wenn('alter < 6', an('preis ← 0'), an('preis ← 4')), an('Ausgabe: preis')), strukto('Eintritt', an('Eingabe: alter'), wenn('alter < 6', an('preis ← 0'), wenn('alter < 18', an('preis ← 2'), an('preis ← 4'))), an('Ausgabe: preis'))],
  tanzschule: blatt(erm('T', { Kurs: [0, 0, 'KursNr*, Tanzstil, Wochentag, Uhrzeit'], Lehrkraft: [500, 0, 'PersonalNr*, Name, Telefon'], Saal: [0, 500, 'SaalNr*, Fläche'], Kunde: [-500, 0, 'KundenNr*, Name, Geburtsdatum'], Chip: [500, 500, 'ChipNr*, Ausgabedatum'] }, [['Lehrkraft', '1', 'leitet', 'n', 'Kurs', 250, 0], ['Kurs', 'n', 'findet statt in', '1', 'Saal', 0, 250], ['Kunde', 'n', 'belegt', 'm', 'Kurs', -250, 0, 'Anmeldedatum, bezahlt'], ['Lehrkraft', '1', 'erhält', '1', 'Chip', 500, 250]])),
  'tablet-ausleihe': tablets(),
  fahrkartenautomat: { offen: 0, blaetter: [strukto('ticketpreis(alter, ausweis)', wenn('alter < 6', an('preis ← 0'), wenn('alter < 18 oder (alter <= 20 und ausweis)', an('preis ← 200'), wenn('alter >= 65', an('preis ← 300'), an('preis ← 450')))), an('Rückgabe: preis')).blaetter[0], graph('pap', 'B', [['grenze', 'Start'], ['einaus', 'Eingabe: preis'], ['anweisung', 'summe ← 0'], ['verzweigung', 'summe < preis?'], ['einaus', 'Eingabe: muenze'], ['anweisung', 'summe ← summe + muenze'], ['einaus', 'Ausgabe: summe - preis'], ['grenze', 'Ende']], [[0, 1], [1, 2], [2, 3], [3, 4, 'ja'], [4, 5], [5, 3], [3, 6, 'nein'], [6, 7]])] },
  'mensa-netzplan': [plan(1), plan(5)],
  'schulfest-gantt': [1, 2].map(() => blatt(gantt('S', [['Planung', 1, 3], ['Technik', 4, 5, [1]], ['Plakate', 4, 2, [1]], ['Werbung', 6, 4, [3]], ['Aufbau', 10, 1, [2, 4]]]))).map((s, i) => { if (i) s.blaetter[0].vorgaenge.push({ id: 'v9', text: 'Fest', start: 11, dauer: 1, nach: ['v5'] }); return s; }),
  'mensa-kanban': blatt(kanban('M', [['To Do', 0, ['Stornieren', 'Allergene anzeigen', 'Wochenansicht Speiseplan', 'Dunkles Design']], ['In Bearbeitung', 3, [['Statistik für die Küche', 'Jonas', '', { tags: ['Auswertung'], bis: '2099-05-03' }], ['Bestellbestätigung', 'Emir', '', { tags: ['Oberfläche'], bis: '2099-05-04' }], ['Passwort zurücksetzen', 'Mia', '', { bis: '2099-05-05' }]]], ['Test', 2, ['Login']], ['Erledigt', 0, ['Datenbank anlegen', 'Speiseplan anzeigen', 'Vorbestellen']]])),
  'beeren-bloecke': bloecke('beeren-bloecke', b('solange', { b: b('nicht', { a: b('baumvorn') }) }, [b('vor'), b('falls', { b: b('aufbeere') }, [b('aufheben')])])),
  'muster-bloecke': [bloecke('muster-bloecke', quadrat('100')), bloecke('muster-bloecke', b('wdh', { n: '6' }, [quadrat('80'), b('trechts', { n: '60' })])), bloecke('muster-bloecke', ...['rot', 'blau', 'grün'].flatMap((f) => [b('farbe', { f }), quadrat('60'), b('trechts', { n: '40' })]))],
  'eintritt-bloecke': [sagt('4 Euro'), [b('sonst', { b: kl(v('Alter'), '<', '18') }, sagt('2 Euro'), sagt('4 Euro'))]].map((rest) => bloecke('eintritt-bloecke', b('frage', { t: 'Alter?', v: 'Alter', x: 'ganze Zahl' }), b('sonst', { b: kl(v('Alter'), '<', '6') }, sagt('0 Euro'), rest))),
  'apfel-spiel': abwandeln('apfel-spiel', (s) => { const [korb, apfel] = s.spiel.figuren; korb.skripte[0].k = [b('immer', undefined, [b('falls', { b: b('taste', { t: 'rechts' }) }, [b('sx', { n: '10' })]), b('falls', { b: b('taste', { t: 'links' }) }, [b('sx', { n: '-10' })])])]; apfel.skripte[0].k = [b('immer', undefined, [b('sy', { n: '-5' }), b('falls', { b: b('beruehrt', { f: 'Korb' }) }, [b('aendere', { v: 'Punkte', n: '1' }), b('szu', { x: b('zufall', { a: '-200', b: '200' }), y: '150' })])])]; }),
  binaerzahlen: { offen: 'umrechnen', umrechnen: { text: '101010', von: 2, nach: 10 }, ueben: { art: 'dezbin', schwer: 1, richtig: 5, versuche: 6 } },
  pixelbild: { offen: 'bild', bild: { b: 8, h: 8, tiefe: 1, pixel: '0110011011111111111111111111111101111110001111000001100000000000' }, groesse: { art: 'bild', b: '640', h: '480', tiefe: '24' } },
  spielstand: { offen: 'komplement', komplement: { zahl: '-90', bits: 8 }, rechnen: { a: '01100100', b: '00110010', op: '+', bits: 8 } },
  geheimbotschaft: abwandeln('geheimbotschaft', (s) => { const p = lies('geheimbotschaft').pr; s.caesar = { ent: true, text: p[0].spec.eingabe, schluessel: '7' }; s.zaun = { ent: true, text: p[1].spec.eingabe, schluessel: '3' }; s.vigenere = { ent: false, text: 'Wir sehen uns morgen um acht', schluessel: 'Sonne' }; }),
  'caesar-knacken': { offen: 'knacken', knacken: { art: 'caesar', schluessel: '5', text: /`([A-Z ]{40,})`/.exec(lies('caesar-knacken').t)[1] } },
  schluesseltausch: { offen: 'dh', dh: { p: '23', g: '5', a: '6', b: '15' } },
  'rsa-schluessel': { offen: 'rsa', rsa: { p: '13', q: '17', e: '5', ent: false, text: '5' }, knacken: { art: 'rsa', n: '253', e: '13', text: /Geheimtext \*\*(\d+)/.exec(lies('rsa-schluessel').t)[1] } },
  'hobby-seite': web('body {\n  background: #eef;\n  font-family: sans-serif;\n}\nh1 {\n  color: navy;\n}\n', seite('<h1>Mehr</h1>\n  <p><a href="index.html">Zurück</a></p>')),
  'mini-rechner': [abwandeln('mini-rechner', (s) => { s.quelle = s.quelle.replace('10: 3', '10: 5'); }), REB.find((x) => x.titel.includes('größere')).stand],
  'obst-erkennen': abwandeln('obst-erkennen', (s) => { s.neu = { 0: '50', 1: '5' }; s.test = 30; s.knn = { k: 5, gleich: true }; }),
  'formen-lernen': (() => { const z = KI.zufall(3); return { offen: 'bilder', bilder: { art: 'netz', probe: '', klassen: ['Kreis', 'Kreuz'].map((name) => ({ name, bilder: Array.from({ length: 6 }, () => form(name, z)) })) } }; })(),
  'mensa-baum': abwandeln('mensa-baum', (s) => { s.offen = 'baum'; s.baum.tiefe = 3; }),
  'kv-vereinfachen': lies('kv-vereinfachen').pr.map((p) => kv(p.spec.kv)),
  vlan: [abwandeln('vlan', (s, g) => { g('Switch').vlan = { 0: 10, 1: 10, 2: 20, 3: 20 }; }), { plan: NEB.at(-1).plan() }],
  'eingaben-pruefen': ['[0-9][0-9][0-9][0-9][0-9]', '([01][0-9]|2[0-3]):[0-5][0-9]'].map((regex) => ({ bereich: 'regex', regex })),
  sportfest: abwandeln('sportfest', (s) => { s.skript += "INSERT INTO Laeufer VALUES (7, 'Gia', 1, 13.7); UPDATE Laeufer SET Zeit = 14.7 WHERE Vorname = 'Emil'; DELETE FROM Laeufer WHERE Vorname = 'Ben';"; s.sql = 'SELECT Vorname, Zeit FROM Laeufer ORDER BY Zeit ASC; SELECT Klasse.Name, AVG(Zeit) FROM Laeufer JOIN Klasse ON Klasse.KlasseNr = Laeufer.KlasseNr GROUP BY Klasse.Name;'; }),
  suchbaum: [suchbaum(['15', '8', '20', '3', '11', '17', '25', '9']), suchbaum(['15', '9', '20', '8', '11', '17', '25', '3'])],
};

test('Liste und Dateien passen zusammen', () => { assert.deepEqual(readdirSync(O).filter((f) => f.endsWith('.md')).sort(), liste.map((a) => a.slug + '.md').sort()); for (const a of liste) assert.ok(loesung[a.slug], a.slug); });
for (const a of liste) test(a.slug, async () => {
  const { start, pr, t } = lies(a.slug); assert.ok(start.length && start.every((s) => s.app === a.app), 'Startstand fehlt'); assert.ok(pr.length); assert.ok(!/undefined|\[object/.test(t));
  for (const [i, p] of pr.entries()) {
    assert.ok(!(await pruefe[p.app](structuredClone(start[0].stand), p.spec)).every((x) => x.ok), `Block ${i + 1}: Der Startstand besteht schon`);
    const l = [].concat(loesung[a.slug]), r = await pruefe[p.app](structuredClone(l[i] ?? l[0]), p.spec);
    assert.ok(r.length, 'Prüfblock ohne Wirkung'); assert.deepEqual(r.filter((x) => !x.ok), [], `Block ${i + 1}`);
  }
});
