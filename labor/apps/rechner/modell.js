// Modellrechner nach von Neumann, ohne Oberfläche: Übersetzer für Assembler und Prozessor in Einzelschritten.
// „klein“ hat 32 Zellen mit 8 Bit und 8 Befehle (3 Bit Befehl, 5 Bit Adresse). „gross“ hat 256 Zellen mit 16 Bit (5 Bit Befehl, 3 Bit Art der Adresse, 8 Bit Adresse).
import { findeFremd, sagFremd, zeichenName } from '../../js/fremdzeichen.js';
export const MODELLE = { klein: { titel: 'Kleiner Rechner', info: '8 Befehle, 32 Zellen mit 8 Bit', zellen: 32, bits: 8, op: 3, adr: 5 }, gross: { titel: 'Großer Rechner', info: 'mehr Befehle, 256 Zellen mit 16 Bit', zellen: 256, bits: 16, op: 5, adr: 8 } };
// [Kürzel, braucht eine Adresse, Bedeutung]
export const BEFEHLE = {
  klein: [['HLT', 0, 'Anhalten'], ['LOAD', 1, 'Inhalt der Zelle in den Akku holen'], ['STORE', 1, 'Akku in die Zelle schreiben'], ['ADD', 1, 'Inhalt der Zelle zum Akku addieren'], ['SUB', 1, 'Inhalt der Zelle vom Akku abziehen'], ['JMP', 1, 'Zur Zelle springen'], ['JZ', 1, 'Springen, wenn der Akku 0 ist'], ['OUT', 0, 'Akku ausgeben']],
  gross: [['HLT', 0, 'Anhalten'], ['LOAD', 1, 'Wert in den Akku holen'], ['STORE', 1, 'Akku in die Zelle schreiben'], ['ADD', 1, 'Wert zum Akku addieren'], ['SUB', 1, 'Wert vom Akku abziehen'], ['JMP', 1, 'Zur Zelle springen'], ['JZ', 1, 'Springen, wenn der Akku 0 ist'], ['OUT', 0, 'Akku ausgeben'], ['IN', 0, 'Nächste Eingabe in den Akku holen'], ['JN', 1, 'Springen, wenn der Akku negativ ist'], ['JNZ', 1, 'Springen, wenn der Akku nicht 0 ist'], ['MUL', 1, 'Akku mit dem Wert malnehmen'], ['DIV', 1, 'Akku durch den Wert teilen, ohne Rest'], ['MOD', 1, 'Rest beim Teilen durch den Wert'], ['AND', 1, 'Bitweises UND'], ['OR', 1, 'Bitweises ODER'], ['XOR', 1, 'Bitweises XOR (entweder oder)'], ['NOT', 0, 'Alle Bits umkehren'], ['SHL', 1, 'Nach links schieben, um so viele Stellen'], ['SHR', 1, 'Nach rechts schieben, um so viele Stellen']],
};
export const PHASEN = ['Holen', 'Dekodieren', 'Ausführen', 'Zurückschreiben'], RECHNET = { ADD: '+', SUB: '−', MUL: '·', DIV: ':', MOD: 'mod', AND: 'UND', OR: 'ODER', XOR: 'XOR', NOT: 'NICHT', SHL: '«', SHR: '»' };
export const leer = () => ({ modell: 'klein', quelle: '', eingaben: '', anzeige: 'dez' });
const maske = (m) => 2 ** MODELLE[m].bits - 1;
export const alsZahl = (w, m) => (w > maske(m) >> 1 ? w - maske(m) - 1 : w), alsWort = (z, m) => ((z % (maske(m) + 1)) + maske(m) + 1) % (maske(m) + 1);
export const alsBits = (w, m) => { const M = MODELLE[m], b = w.toString(2).padStart(M.bits, '0'); return m === 'klein' ? `${b.slice(0, 3)} ${b.slice(3)}` : `${b.slice(0, 5)} ${b.slice(5, 8)} ${b.slice(8)}`; };
export const zeige = (w, m, art) => (art === 'bin' ? w.toString(2).padStart(MODELLE[m].bits, '0').replace(/^(.{8})(?=.)/, '$1 ') :art === 'hex' ? w.toString(16).toUpperCase().padStart(MODELLE[m].bits / 4, '0') : art === 'ohne' ? String(w) : String(alsZahl(w, m)).replace('-', '−'));
/** Wort als Befehl lesen */
export function entschluessle(w, m) { const M = MODELLE[m], b = BEFEHLE[m][w >> (M.bits - M.op)], a = w % 2 ** M.adr, art = m === 'gross' ? (w >> 8) & 7 : 0; if (!b || art > 2) return null; const [n, mit, info] = b; return { n, mit: !!mit, info, a, art: mit ? art : 0, text: mit ? `${n} ${['', '#', '('][art]}${a}${art === 2 ? ')' : ''}` : n }; }

const MARKE = /^[a-zäöüß_][\wäöüß]*$/i;
const istBefehlswort = (w, m = 'gross') => BEFEHLE[m].some((b) => b[0] === w.toUpperCase());
/** Ein Vertipper entfernt: ein Zeichen fehlt, ist zu viel, falsch oder vertauscht (LOD, STOER, JPM) */
function fastGleich(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length] === 1;
}
function nameFehler(n) {
  const fremd = findeFremd(n, ['unsichtbar', 'satz']); if (fremd) return sagFremd(fremd);
  if (/^\d/.test(n)) return `Der Name ${n} beginnt mit einer Ziffer. Ein Name beginnt mit einem Buchstaben oder _.`;
  return `Im Namen ${n} steht ${zeichenName([...n].find((c) => !/[a-zäöüß0-9_]/i.test(c)))}. Erlaubt sind Buchstaben, Ziffern und _, am Anfang keine Ziffer.`;
}
/** Warum das erste Wort einer Zeile kein Befehl ist. benutzt: Steht das Wort woanders hinter einem Befehl? */
function keinBefehl(wort, rest, t, m, benutzt, hatteMarke) {
  const W = wort.toUpperCase();
  if (/^(#|--|\/\*|'|%)/.test(t) || W === 'REM') return 'Kommentare beginnen hier mit ;';
  if (W === 'DAT') return 'Hinter DAT steht höchstens eine ganze Zahl.';
  const zusammen = /^([a-z]+)(#?-?\d+|\(.*\))$/i.exec(wort); if (zusammen && istBefehlswort(zusammen[1], m)) return `Zwischen ${zusammen[1].toUpperCase()} und ${zusammen[2]} fehlt ein Leerzeichen.`;
  if (m === 'klein' && istBefehlswort(W)) return `${W} kennt nur der große Rechner.`;
  const hinter = rest.replace(/^=\s*/, ''), zweites = hinter.split(/\s+/)[0], zahl = /^-?\d+$/.test(hinter), name = MARKE.test(wort), nummer = /^\d+$/.test(wort), wieBefehl = istBefehlswort(zweites) || /^DAT$/i.test(zweites);
  if (name && rest.includes(':')) return 'Ein Name hat keine Leerzeichen: Vor dem Doppelpunkt steht nur ein Wort.';
  if (nummer && zahl && hatteMarke) return 'In eine Zelle passt nur eine Zahl. Schreib jede Zahl in eine eigene Zeile.';
  if (nummer && (zahl || wieBefehl)) return `Hinter der Zellennummer fehlt der Doppelpunkt: ${wort}: ${hinter}`;
  const nah = wort.length > 1 ? BEFEHLE[m].map((b) => b[0]).find((n) => fastGleich(W, n)) : undefined;
  if (name && (wieBefehl || /^=/.test(rest) || (zahl && (benutzt(wort) || !nah)))) return `Den Befehl ${wort} gibt es nicht. Soll das ein Name sein, fehlt der Doppelpunkt: ${wort}: ${hinter}`;
  return `Den Befehl ${wort} gibt es nicht.${nah ? ` Meinst du ${nah}?` : ''}`;
}
/** Was hinter einem Befehl steht und keine Adresse sein kann, sonst '' */
function adressFehler(rest) {
  if (/["'„“”‚‘’«»]/.test(rest)) return 'Schreib die Zahl ohne Anführungszeichen.';
  if (/^#\s*$/.test(rest)) return 'Hinter # fehlt die Zahl.';
  if (/^\[.*\]$/.test(rest)) return 'Indirekte Adressierung schreibst du mit runden Klammern, nicht mit eckigen.';
  if (/^\(\s*\)$/.test(rest)) return 'Zwischen den Klammern fehlt die Adresse.';
  if (/^\(/.test(rest) && !rest.includes(')')) return 'Die schließende Klammer fehlt.';
  if (/\)$/.test(rest) && !rest.includes('(')) return 'Die öffnende Klammer fehlt.';
  return '';
}
/** Lesen sich die Wörter als weitere Befehle („OUT HLT“)? „in den Akku“ ist keiner. */
function befehlsfolge(l) {
  for (let i = 0; i < l.length;) { const b = BEFEHLE.gross.find((b) => b[0] === l[i].replace(/:$/, '').toUpperCase()); if (!b) return false; i += b[1] ? 2 : 1; }
  return l.length > 0;
}
/** Text hinter einer vollständigen Adresse, sonst '' */
function zuViel(rest, marken) {
  const x = /^(#\s*-?\d+|\(\s*[^\s()]+\s*\)|[^\s()#]+)\s+(\S.*)$/.exec(rest);
  if (!x || !/[a-zäöüß0-9]/i.test(x[2]) || !(/^[#(]|^-?\d+$/.test(x[1]) || marken.has(x[1].toLowerCase()))) return '';
  return `Hinter der Adresse steht noch „${x[2].length > 30 ? x[2].slice(0, 29) + '…' : x[2]}“. Kommentare beginnen hier mit ;`;
}
// geschützte und breite Leerzeichen (aus Textprogrammen kopiert) zählen als Leerzeichen
const LEERRAUM = /[\u00a0\u2000-\u200a\u202f\u3000]/g;
/** Übersetzt den Quelltext: { speicher, zeilen: Zelle → Zeilennummer, marken, fehler: [{ zeile, text }], belegt } */
export function uebersetze(quelle, m) {
  const M = MODELLE[m], fehler = [], marken = new Map(), teile = [], speicher = Array(M.zellen).fill(0), zeilen = {}, istBefehl = {}, daten = {}, bezug = new Set(); let z = 0; const sag = (zeile, text) => fehler.push({ zeile, text });
  // ohne Kommentare: Steht das Wort als Adresse hinter einem Befehl, ist es als Name gemeint
  const ohne = String(quelle).replace(/(;|\/\/).*/g, '').replace(LEERRAUM, ' '), istAdresse = (w) => new RegExp(`(^|:)[ \\t]*[a-z]+[ \\t]+\\(?[ \\t]*${w}[ \\t]*\\)?[ \\t]*$`, 'im').test(ohne), istMarke = (w) => MARKE.test(w) && new RegExp(`(^|:)[ \\t]*${w}[ \\t]*:`, 'im').test(ohne);
  String(quelle).split('\n').forEach((roh, i) => {
    const nr = i + 1; let t = roh.replace(/;.*|\/\/.*/, '').replace(LEERRAUM, ' ').trim(); if (!t) return;
    const voll = t;
    for (let x; (x = /^([^\s:]+)\s*:\s*/.exec(t)); t = t.slice(x[0].length)) { if (/^\d+$/.test(x[1])) { z = +x[1]; if (z >= M.zellen) { sag(nr, `Die Zelle ${z} gibt es nicht. Die letzte ist ${M.zellen - 1}.`); return; } } else if (istBefehlswort(x[1], m)) { const dahinter = t.slice(x[0].length), W = x[1].toUpperCase(), alsName = istAdresse(x[1]), ohnePunkt = !alsName && (/^(#|\(|-?\d+$)/.test(dahinter) || istMarke(dahinter)); sag(nr, ohnePunkt ? `Hinter ${W} steht kein Doppelpunkt: ${W} ${dahinter}` : `${x[1]} ist ein Befehl. Nimm einen anderen Namen.`); if (!alsName) { z++; return; } marken.set(x[1].toLowerCase(), z); /* sonst käme bei „ADD add“ ein zweiter Fehler */ } else if (!MARKE.test(x[1])) sag(nr, nameFehler(x[1])); else if (marken.has(x[1].toLowerCase())) sag(nr, `Den Namen ${x[1]} gibt es schon.`); else marken.set(x[1].toLowerCase(), z); }
    if (!t) return;
    // erst nach den Marken: Sonst „gibt es“ die Sprungmarke einer solchen Zeile nicht
    const fremd = findeFremd(t, ['unsichtbar', 'satz']); if (fremd) { sag(nr, sagFremd(fremd)); z++; return; }
    if (z >= M.zellen) { sag(nr, `Das Programm passt nicht in ${M.zellen} Zellen.`); return; } if (zeilen[z]) sag(nr, `Die Zelle ${z} ist schon belegt, durch Zeile ${zeilen[z]}.`); zeilen[z] = nr; teile.push([z, nr, t, t !== voll]); z++;
  });
  const max = maske(m), wert = (t, nr) => { const n = Number(t); if (!Number.isInteger(n)) { sag(nr, 'Der Rechner kennt nur ganze Zahlen.'); return 0; } if (n > max || n < -(max + 1) / 2) { sag(nr, `${t} passt nicht in ${M.bits} Bit. Möglich ist −${(max + 1) / 2} bis ${max}.`); return 0; } return alsWort(n, m); };
  for (const [zelle, nr, t, hatteMarke] of teile) {
    // Genau 8 bzw. 16 Nullen und Einsen sind ein Bitmuster, auch ohne Leerzeichen („00000111“ ist 7, nicht 111)
    const folge = t.replace(/^DAT\s+/i, ''); if (folge.length === M.bits && /^[01]+$/.test(folge)) { speicher[zelle] = parseInt(folge, 2); istBefehl[zelle] = speicher[zelle] >> (M.bits - M.op) > 0; continue; }
    if (/^(DAT\s+)?[+-]?\d+([.,]\d+)?$/i.test(t)) { speicher[zelle] = wert(t.replace(/^DAT\s+/i, '').replace(',', '.'), nr); daten[zelle] = true; continue; } if (/^(DAT|\?)$/i.test(t)) { daten[zelle] = true; continue; } if (/^[01]{2,}(\s+[01]+)+$/.test(t)) { const b = t.replace(/\s/g, ''); if (b.length !== M.bits) sag(nr, `Eine Zelle hat ${M.bits} Bit, hier stehen ${b.length}.`); else { speicher[zelle] = parseInt(b, 2); istBefehl[zelle] = true; } continue; }
    const [, wort, rest = ''] = /^(\S+)\s*(.*)$/.exec(t), i = BEFEHLE[m].findIndex((b) => b[0] === wort.toUpperCase()); if (i < 0) { sag(nr, keinBefehl(wort, rest, t, m, (w) => teile.some(([, , x]) => new RegExp(`^[a-z]+\\s+\\(?${w}\\)?$`, 'i').test(x)), hatteMarke)); continue; }
    const [n, mit] = BEFEHLE[m][i]; let a = 0, art = 0; const dazu = rest.split(/\s+/).slice(mit ? 1 : 0), ab = dazu.findIndex((x) => istBefehlswort(x.replace(/:$/, ''))); if (ab >= 0 && (/^[A-Z]+$/.test(dazu[ab]) || befehlsfolge(dazu.slice(ab)))) sag(nr, 'Schreib jeden Befehl in eine eigene Zeile.'); else if (!mit) { if (rest) sag(nr, `${n} braucht keine Adresse.${dazu.length > 1 ? ' Kommentare beginnen hier mit ;' : ''}`); } else if (!rest) sag(nr, `Hinter ${n} fehlt die Adresse.`); else if (zuViel(rest, marken)) sag(nr, zuViel(rest, marken)); else if (adressFehler(rest)) sag(nr, adressFehler(rest)); else {
      let r = rest; if (/^#/.test(r)) { art = 1; r = r.slice(1).trim(); } else if (/^\(.*\)$/.test(r)) { art = 2; r = r.slice(1, -1).trim(); } if (art && m === 'klein') { sag(nr, `${art === 1 ? 'Zahlen mit # (unmittelbare Adressierung)' : 'Adressen in Klammern (indirekte Adressierung)'} kennt nur der große Rechner. Leg den Wert in eine Zelle.`); continue; } if (art === 1 && /^(STORE|J)/.test(n)) { sag(nr, `Hinter ${n} muss eine Zelle stehen, keine Zahl mit #.`); continue; }
      if (/^-?\d+$/.test(r)) { a = +r; if (art === 1 ? a < 0 || a > 255 : a < 0 || a >= M.zellen) { sag(nr, art === 1 ? 'Zahlen mit # (unmittelbare Adressierung) gehen von 0 bis 255. Leg andere in eine Zelle.' :`Die Zelle ${r} gibt es nicht. Möglich ist 0 bis ${M.zellen - 1}.`); continue; } } else if (marken.has(r.toLowerCase())) a = marken.get(r.toLowerCase()); else { sag(nr, !MARKE.test(r) ? `„${r}“ ist keine Adresse.` : /^J/.test(n) ? `Die Sprungmarke ${r} gibt es nicht. Schreib sie mit Doppelpunkt vor eine Zeile.` : `Den Namen ${r} gibt es nicht. Schreib ihn mit Doppelpunkt vor eine Zeile.`); continue; }
      if (art !== 1 && !/^J/.test(n)) bezug.add(a);
    }
    istBefehl[zelle] = true; speicher[zelle] = i * 2 ** (M.bits - M.op) + art * 256 * (m === 'gross') + a;
  }
  return { speicher, zeilen, istBefehl, daten, bezug, marken: Object.fromEntries([...marken].map(([k, v]) => [v, k])), fehler: fehler.sort((a, b) => a.zeile - b.zeile), belegt: teile.length };
}
const stuecke = (t) => String(t ?? '').replace(/[−–]/g, '-').split(/[\s,;]+/).filter(Boolean); // auch mit dem langen Minus
export const liesEingaben = (t) => stuecke(t).map(Number).filter(Number.isInteger);
/** Wie Eingaben gelesen werden, die vielleicht anders gemeint sind, als Satz, sonst '' */
export function eingabeHinweis(t) {
  const x = String(t ?? '').trim(), komma = /^([−–-]?\d+),(\d+)$/.exec(x); if (komma) return `„${x}“ lese ich als zwei Eingaben: ${komma[1]} und ${komma[2]}. Kommazahlen kennt der Rechner nicht.`;
  const minus = /(?:^|[\s,;])[−–-]\s+(\d+)/.exec(x); return minus ? `Hinter dem Minus steht ein Leerzeichen: Ich lese ${minus[1]}, nicht −${minus[1]}.` : '';
}
/** Was unter „Wert ändern“ in eine Zelle soll: { wert } oder { fehler } */
export function zellwert(t, m) {
  const M = MODELLE[m], min = -(2 ** (M.bits - 1)), max = 2 ** M.bits - 1, x = String(t).replace(/\s/g, '').replace('−', '-'), geht = `Möglich ist ${minus(min)} bis ${max}.`;
  const n = new RegExp(`^[01]{${M.bits}}$`).test(x) ? parseInt(x, 2) : Number(x);
  if (!x) return { fehler: `Gib eine Zahl ein. ${geht}` };
  if (!Number.isInteger(n)) return { fehler: `„${String(t).trim()}“ ist keine ganze Zahl. ${geht}` };
  return n > max || n < min ? { fehler: `${minus(n)} passt nicht in ${M.bits} Bit. ${geht}` } : { wert: alsWort(n, m) };
}
/** Was an den Eingaben nicht geht, als Satz, sonst '' */
export function eingabeFehler(t, m) {
  for (const x of stuecke(t)) { if (x === '-') continue; const n = Number(x); if (!Number.isInteger(n)) return `„${x}“ ist keine ganze Zahl und wird übersprungen.`; if (n > maske(m) || n < -(maske(m) + 1) / 2) return `${x} passt nicht in ${MODELLE[m].bits} Bit.`; }
  return '';
}
const minus = (n) => String(n).replace('-', '−'), klammer = (t) => (t.startsWith('−') ? `(${t})` : t); // „3 − (−5)“

/** Neuer Prozessor: phase 0 bis 3, takt zählt Schritte, zyklus die Befehle. anzeige: wie die Texte Zahlen schreiben (siehe zeige).
    u: Ergebnis von uebersetze, damit Meldungen Zeilen nennen können (darf fehlen).
    warnung: etwas wird ausgeführt, das wohl kein Befehl sein sollte; endlos: die Schleife hört nachweislich nie auf */
export const starte = (speicher, m, eingaben = [], anzeige = 'dez', u = null) => ({ u, warnung: '', warnZelle: null, endlos: '', schleife: null, zustaende: null, m, anzeige, speicher: [...speicher], bz: 0, br: null, akku: 0, phase: 0, takt: 0, zyklus: 0, aus: [], ein: [...eingaben], gelesen: 0, halt: false, fehler: '', uebertrag: false, ueberlauf: false, b: null, wert: null, neu: null, bus: null, protokoll: [], text: 'Bereit für den Von-Neumann-Zyklus. Der Befehlszähler steht auf 0.' });
/** Wird etwas ausgeführt, das kein Befehl sein sollte? */
function pruefeZelle(p) {
  const u = p.u, v = p.von; if (!u || p.warnung) return;
  const befehle = Object.keys(u.zeilen).map(Number).filter((c) => u.istBefehl[c] && !u.daten[c]); if (!befehle.length) return;
  if (p.zyklus === 1 && !u.zeilen[v] && p.br === u.speicher[v]) p.warnung = `In Zelle ${v} steht kein Befehl. Der Prozessor beginnt immer bei Zelle 0, deine Befehle stehen erst ab Zelle ${Math.min(...befehle)}.`;
  // Nur eine Zahl, die das Programm selbst als Wert benutzt und die noch so dasteht wie geschrieben
  else if (u.daten[v] && u.bezug.has(v) && p.br && p.br === u.speicher[v]) p.warnung = `Zelle ${v} enthält deinen Wert ${Object.keys(u.marken).find((n) => u.marken[n] === v) ?? zeige(p.br, p.m, p.anzeige)}, keinen Befehl. Der Prozessor führt ihn trotzdem aus. ${p.zyklus === 1 ? 'Er beginnt immer bei Zelle 0: Schreib die Daten hinter HLT.' : 'Fehlt HLT vor den Daten?'}`;
  if (p.warnung) p.warnZelle = v;
}
/** Nach einem Sprung zurück: Stand der Rechner schon einmal genau so da, wiederholt sich ab jetzt alles für immer */
function merkeSchleife(p) {
  if (p.endlos) return; const k = `${p.ziel}|${p.akku}|${p.ein.join()}|${p.speicher.join()}`; p.zustaende ??= new Set();
  if (!p.zustaende.has(k)) { if (p.zustaende.size >= 3000) p.zustaende.clear(); p.zustaende.add(k); return; }
  const a = p.u?.zeilen[p.ziel], b = p.u?.zeilen[p.von]; p.schleife = [p.ziel, p.von];
  p.endlos = `Diese Schleife hört nie auf${a && b ? ` (Zeile ${a === b ? b : `${Math.min(a, b)} bis ${Math.max(a, b)}`})` : ''}: Der Rechner steht wieder genau so da wie schon einmal. Überlege, wann sie enden soll.`;
}
/** Ein Schritt: verändert p und beschreibt in p.text und p.bus, was passiert ist */
export function schritt(p) {
  if (p.halt) return p; const m = p.m, M = MODELLE[m], z = (w) => alsZahl(w, m), zt = (w) => zeige(w, m, p.anzeige), stopp = (t) => { p.fehler = t; p.halt = true; p.text = t; p.bus = null; return p; }; p.takt++; p.bus = null; p.fehler = ''; // die Warnung aus lauf() gilt nicht mehr
  if (p.phase === 0) { if (p.bz >= M.zellen) return stopp(`Nach Zelle ${M.zellen - 1} kommt nichts mehr. Fehlt HLT?`); p.von = p.bz; p.br = p.speicher[p.bz]; p.bus = { adr: p.bz, wert: p.br, hin: 'cpu' }; p.bz++; p.b = null; p.wert = p.neu = null; p.zyklus++; p.phase = 1; p.text = `Holen: Der Inhalt von Zelle ${p.von} kommt ins Befehlsregister. Der Befehlszähler steht jetzt auf ${p.bz}.`; return p; }
  if (p.phase === 1) { pruefeZelle(p); p.b = entschluessle(p.br, m); if (!p.b) return stopp(`Zelle ${p.von} enthält keinen Befehl.`); const b = p.b; p.ziel = b.a; p.phase = 2; p.text = `Dekodieren: ${b.text}. ${b.info}${b.mit && b.art === 1 ? `, Wert ${b.a}` : b.mit && b.art === 2 ? `, die Adresse steht in Zelle ${b.a}` : b.mit ? `, Zelle ${b.a}` : ''}.`; return p; }
  const b = p.b; if (p.phase === 2) {
    p.phase = 3; let sagt = '', wo = 'im Akku'; const n = b.n; if (b.art === 2) { p.ziel = p.speicher[b.a]; if (p.ziel >= M.zellen) return stopp(`In Zelle ${b.a} steht ${zt(p.ziel)}, das ist keine Adresse.`); }
    if (b.mit && !['STORE', 'JMP', 'JZ', 'JN', 'JNZ'].includes(n)) { p.wert = b.art === 1 ? b.a : p.speicher[p.ziel]; if (b.art !== 1) p.bus = { adr: p.ziel, wert: p.wert, hin: 'cpu' }; } const a = z(p.akku), w = p.wert === null ? 0 : z(p.wert), quelle = b.art === 1 ? `die Zahl ${zt(p.wert)}` : `${p.wert === null ? '' : zt(p.wert)} aus Zelle ${p.ziel}`;
    if (RECHNET[n]) {
      if ((n === 'DIV' || n === 'MOD') && !w) return stopp(`${p.u?.zeilen[p.von] ? `Zeile ${p.u.zeilen[p.von]}: ` : ''}Durch 0 kann der Rechner nicht teilen.`);
      const e = { ADD: () => a + w, SUB: () => a - w, MUL: () => a * w, DIV: () => Math.trunc(a / w), MOD: () => a % w, AND: () => p.akku & p.wert, OR: () => p.akku | p.wert, XOR: () => p.akku ^ p.wert, NOT: () => ~p.akku, SHL: () => (w > 15 || w < 0 ? 0 : p.akku * 2 ** w), SHR: () => (w > 15 || w < 0 ? 0 : p.akku >> w) }[n](); p.neu = alsWort(e, m);
      // Überlauf: mit Vorzeichen gelesen falsch. Übertrag: ohne Vorzeichen gelesen falsch (beim Abziehen „geborgt“).
      const ohne = n === 'ADD' ? p.akku + p.wert : n === 'SUB' ? p.akku - p.wert : 0, schiebt = n === 'SHL' || n === 'SHR', y = n === 'NOT' ? null : schiebt ? String(w) : zt(p.wert);
      p.ueberlauf = ['ADD', 'SUB', 'MUL', 'DIV'].includes(n) && z(p.neu) !== e; p.uebertrag = ohne < 0 || ohne > maske(m);
      sagt = n === 'NOT' ? 'Das Rechenwerk kehrt alle Bits um.' : `Das Rechenwerk rechnet ${zt(p.akku)} ${RECHNET[n]} ${klammer(y ?? '')} = ${zt(p.neu)}.${p.uebertrag ? ` Übertrag: Ohne Vorzeichen ist das ${p.akku} ${RECHNET[n]} ${p.wert} = ${minus(ohne)}, außerhalb von 0 bis ${maske(m)}.` : ''}${p.ueberlauf ? ` Überlauf: Mit Vorzeichen ist das ${minus(a)} ${RECHNET[n]} ${klammer(minus(w))} = ${minus(e)}, außerhalb von −${(maske(m) + 1) / 2} bis ${maske(m) >> 1}.` : ''}`;
      p.rechnung = { a: zt(p.akku), op: RECHNET[n], w: y, e: zt(p.neu) };
    }
    else if (n === 'LOAD') { p.neu = p.wert; sagt = b.art === 1 ? `Die Zahl ${zt(p.wert)} wird bereitgelegt.` : `Der Datenbus bringt ${quelle}.`; } else if (n === 'STORE') { sagt = `Der Akku mit ${zt(p.akku)} kommt auf den Datenbus, die Adresse ${p.ziel} auf den Adressbus.`; }
    else if (n === 'IN') { if (!p.ein.length) { p.phase = 2; p.takt--; p.wartet = true; p.text = 'Das Programm wartet auf eine Eingabe.'; return p; } p.wartet = false; const e = p.ein.shift(); p.gelesen++; p.zustaende = null; /* wer Eingaben liest, hängt von außen ab: nichts bewiesen */ if (e > maske(m) || e < -(maske(m) + 1) / 2) return stopp(`Die Eingabe ${minus(e)} passt nicht in ${M.bits} Bit. Möglich ist −${(maske(m) + 1) / 2} bis ${maske(m)}.`); p.neu = alsWort(e, m); sagt = `Die Eingabe ${minus(e)} wird gelesen.`; }
    else if (n === 'OUT') { p.aus.push(p.akku); sagt = `${zt(p.akku)} geht an die Ausgabe.`; } else if (n === 'HLT') { p.halt = true; sagt = `Der Prozessor hält an.${p.u && !p.warnung && !p.u.zeilen[p.von] && !p.br ? ` Zelle ${p.von} ist leer, das wirkt wie HLT.` : ''}`; } else { const ja = n === 'JMP' || (n === 'JZ' && !p.akku) || (n === 'JNZ' && p.akku) || (n === 'JN' && a < 0); if (ja) p.bz = p.ziel; if (ja && p.ziel <= p.von) merkeSchleife(p); const ist = `Der Akku ist ${zt(p.akku)}${n === 'JN' && p.anzeige !== 'dez' ? ` (mit Vorzeichen ${minus(a)})` : ''}`; sagt = n === 'JMP' ? `Der Befehlszähler wird auf ${p.ziel} gesetzt.` : ja ? `${ist}, also springt das Programm zu Zelle ${p.ziel}.` : `${ist}, also geht es ohne Sprung weiter.`; p.sprang = ja; }
    p.text = `Ausführen: ${sagt}`; if (p.halt) trag(p); return p;
  }
  p.phase = 0; if (p.neu !== null) { p.akku = p.neu; p.text = `Zurückschreiben: ${zt(p.akku)} steht jetzt im Akku.`; } else if (b.n === 'STORE') { p.speicher[p.ziel] = p.akku; p.bus = { adr: p.ziel, wert: p.akku, hin: 'speicher' }; p.text = `Zurückschreiben: ${zt(p.akku)} steht jetzt in Zelle ${p.ziel}.`; } else p.text = 'Zurückschreiben: Hier gibt es nichts zu speichern.'; trag(p); return p;
}
/** Zeile im Ablauf; aufgehoben werden die letzten 2000 */
function trag(p) { const b = p.b, z = (w) => zeige(w, p.m, p.anzeige); p.protokoll.push({ zyklus: p.zyklus, bz: p.von, befehl: b.text, akku: p.akku, sonst: b.n === 'STORE' ? `Zelle ${p.ziel} enthält jetzt ${z(p.akku)}` : b.n === 'OUT' ? `Ausgabe: ${z(p.akku)}` : b.n === 'HLT' ? 'Prozessor hält an' : b.n === 'IN' ? `Eingabe: ${z(p.akku)}` : /^J/.test(b.n) ? (p.sprang ? `Sprung zu ${p.ziel}` : 'kein Sprung') : RECHNET[b.n] ? [p.uebertrag && 'Übertrag', p.ueberlauf && 'Überlauf'].filter(Boolean).join(', ') : '' }); if (p.protokoll.length > 2000) p.protokoll.shift(); }
/** Einen ganzen Befehl; bleibt beim Warten auf eine Eingabe stehen */
export function befehl(p) { do schritt(p); while (!p.halt && p.phase && !p.wartet); return p; }
/** Bis zum Ende laufen, höchstens grenze Befehle */
export function lauf(p, grenze = 20000) { while (!p.halt && !(p.wartet && !p.ein.length) && p.zyklus < grenze) befehl(p); if (!p.halt && !p.wartet) { p.fehler = `Nach ${grenze} Befehlen ist noch kein Ende in Sicht. ${p.endlos || 'Vielleicht läuft eine Schleife ohne Ende.'}`; } return p; }

/** Prüfregeln: rechner, test („3 5 -> 8“ oder „zelle 10=4, zelle 11=2 -> 2“), ausgabe, zelle, befehle, ohne, hoechstens */
export function pruefe(s0, spec) {
  const s = { ...leer(), ...s0 }, out = [], ja = (ok, g, b) => out.push({ ok: !!ok, text: ok ? g : b }), u = uebersetze(s.quelle, s.modell), zl = (l) => l.map((x) => alsZahl(x, s.modell)).join(' '); if (spec.rechner) ja(s.modell === spec.rechner, `${MODELLE[s.modell].titel} ist eingestellt.`, `Stelle den ${spec.rechner === 'klein' ? 'kleinen' : 'großen'} Rechner ein.`);
  if (!u.belegt) { ja(false, '', 'Es gibt noch kein Programm.'); return out; } if (u.fehler.length) { ja(false, '', `Zeile ${u.fehler[0].zeile}: ${u.fehler[0].text}`); return out; } const da = u.speicher.map((w, i) => (u.zeilen[i] ? entschluessle(w, s.modell)?.n : null)), namen = (t) => t.split(/[\s,]+/).filter(Boolean).map((x) => x.toUpperCase()); for (const n of namen(spec.befehle ?? '')) ja(da.includes(n) && new RegExp(`\\b${n}\\b`, 'i').test(s.quelle), `${n} kommt vor.`, `Benutze den Befehl ${n}.`); for (const n of namen(spec.ohne ?? '')) ja(!new RegExp(`^[^;]*\\b${n}\\b`, 'im').test(s.quelle), `Es geht ohne ${n}.`, `Schaffe es ohne den Befehl ${n}.`); if (spec.hoechstens) ja(u.belegt <= +spec.hoechstens, `Das Programm belegt ${u.belegt} Zellen.`, `Das Programm belegt ${u.belegt} Zellen, erlaubt sind ${spec.hoechstens}.`);
  const rechne = (sp, ein) => lauf(starte(sp, s.modell, ein, 'dez', u)), mal = (p, soll, name) => { const ist = zl(p.aus), ziel = soll.trim().split(/[\s,]+/).join(' '); ja(!p.fehler && !p.wartet && ist === ziel, `${name}Ausgabe ${ist}.`, `${name}${p.fehler || (p.wartet ? 'Das Programm wartet auf eine weitere Eingabe.' : `Es kommt ${ist || 'nichts'} heraus, erwartet ist ${ziel}.`)}${p.warnung ? ` ${p.warnung}` : ''}`); };
  if (spec.ausgabe !== undefined) mal(rechne(u.speicher, liesEingaben(s.eingaben)), spec.ausgabe, ''); for (const t of String(spec.test ?? '').split('\n').filter((x) => x.includes('->'))) { const [l, r] = t.split('->'), sp = [...u.speicher], zellen = [...l.matchAll(/zelle\s*(\d+)\s*=\s*(-?\d+)/gi)]; for (const [, a, w] of zellen) sp[+a] = alsWort(+w, s.modell); mal(rechne(sp, zellen.length ? [] : liesEingaben(l)), r, `${zellen.length ? `Mit ${zellen.map(([, a, w]) => `${w} in Zelle ${a}`).join(' und ')}: ` : l.trim() ? `Mit der Eingabe ${l.trim()}: ` : ''}`); }
  if (spec.zelle) { const p = rechne(u.speicher, liesEingaben(s.eingaben)); for (const [, a, w] of spec.zelle.matchAll(/(\d+)\s*=\s*(-?\d+)/g)) ja(alsZahl(p.speicher[+a], s.modell) === alsZahl(alsWort(+w, s.modell), s.modell), `In Zelle ${a} steht am Ende ${w}.`, `In Zelle ${a} steht am Ende ${alsZahl(p.speicher[+a], s.modell)}, dort soll ${w} stehen.`); }
  if (!out.length) ja(!lauf(starte(u.speicher, s.modell, liesEingaben(s.eingaben))).fehler, 'Das Programm läuft bis zum Ende.', 'Das Programm läuft noch nicht bis zum Ende.'); return out;
}
