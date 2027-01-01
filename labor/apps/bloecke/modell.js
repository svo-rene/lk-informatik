// Blockprogrammierung: Verzeichnis der Blöcke, Ausführung, Prüfung. Ohne Oberfläche.
// Ein Block ist { a: Art, w: { Feld: Text | Block }, k: [Blöcke], k2: [Blöcke] }.
// Im Text eines Blocks steht {feld:art=vorgabe}. Arten: z Zahl, t Text oder Zahl, b Bedingung, v Variable, sonst eine Auswahl aus WAHL.
export const GRUPPEN = { beweg: 'Bewegen', stift: 'Zeichnen', aussehen: 'Aussehen', fuehlen: 'Fühlen', ablauf: 'Ablauf', rechnen: 'Rechnen', variablen: 'Variablen', text: 'Text', eigene: 'Eigene' };
export const WELTEN = { kaefer: 'Käfer', schildkroete: 'Schildkröte', spiel: 'Spiel' };
export const FARBEN = { schwarz: '#15181d', rot: '#d62f1f', orange: '#f08a00', gelb: '#f5c400', 'grün': '#1f8a4c', blau: '#2a50d8', lila: '#7b35b8', rosa: '#ee6aa7', braun: '#8a5a2b', grau: '#8a919c', 'weiß': '#ffffff' };
const PYFARBE = { schwarz: 'black', rot: 'red', orange: 'orange', gelb: 'gold', 'grün': 'green', blau: 'blue', lila: 'purple', rosa: 'hotpink', braun: 'brown', grau: 'gray', 'weiß': 'white' };
export const TASTEN = { rechts: 'ArrowRight', links: 'ArrowLeft', hoch: 'ArrowUp', runter: 'ArrowDown', Leertaste: ' ', w: 'w', a: 'a', s: 's', d: 'd' };
export const WAHL = { farbe: Object.keys(FARBEN), op: ['+', '−', '·', ':', 'geteilt ohne Rest', 'Rest von'], vgl: ['=', '≠', '<', '>', '≤', '≥'], taste: Object.keys(TASTEN), eingabeart: ['ganze Zahl', 'Kommazahl', 'Text'], art: ['nicht drehen', 'mitdrehen'] };
const a = (g, t, m = {}) => ({ g, t, ...m });
export const BLOECKE = {
  vor: a('beweg', 'gehe vor', { welt: 'kaefer' }), links: a('beweg', 'drehe dich nach links', { welt: 'kaefer' }), rechts: a('beweg', 'drehe dich nach rechts', { welt: 'kaefer' }),
  aufheben: a('beweg', 'hebe die Beere auf', { welt: 'kaefer' }), ablegen: a('beweg', 'lege eine Beere ab', { welt: 'kaefer' }),
  baumvorn: a('fuehlen', 'Baum vorn?', { welt: 'kaefer', form: 'wahr' }), baumlinks: a('fuehlen', 'Baum links?', { welt: 'kaefer', form: 'wahr' }), baumrechts: a('fuehlen', 'Baum rechts?', { welt: 'kaefer', form: 'wahr' }), aufbeere: a('fuehlen', 'auf einer Beere?', { welt: 'kaefer', form: 'wahr' }), pilzvorn: a('fuehlen', 'Pilz vorn?', { welt: 'kaefer', form: 'wahr' }),

  tvor: a('beweg', 'gehe {n:z=100} vor', { welt: 'schildkroete' }), tzurueck: a('beweg', 'gehe {n:z=100} zurück', { welt: 'schildkroete' }), trechts: a('beweg', 'drehe rechts um {n:z=90}°', { welt: 'schildkroete' }), tlinks: a('beweg', 'drehe links um {n:z=90}°', { welt: 'schildkroete' }), tzu: a('beweg', 'gehe zu x {x:z=0} y {y:z=0}', { welt: 'schildkroete' }),
  hoch: a('stift', 'hebe den Stift', { welt: 'schildkroete' }), runter: a('stift', 'senke den Stift', { welt: 'schildkroete' }), farbe: a('stift', 'nimm die Farbe {f:farbe=rot}', { welt: 'schildkroete' }), breite: a('stift', 'nimm die Stiftbreite {n:z=5}', { welt: 'schildkroete' }), punkt: a('stift', 'setze einen Punkt, Größe {n:z=20}', { welt: 'schildkroete' }), fuelle: a('stift', 'fülle die Fläche', { welt: 'schildkroete', k: 1 }),

  sgehe: a('beweg', 'gehe {n:z=5} Schritte', { welt: 'spiel' }), sdreh: a('beweg', 'drehe links um {n:z=15}°', { welt: 'spiel' }), srichtung: a('beweg', 'schaue in Richtung {n:z=90}°', { welt: 'spiel' }), szu: a('beweg', 'gehe zu x {x:z=0} y {y:z=0}', { welt: 'spiel' }), sx: a('beweg', 'ändere x um {n:z=10}', { welt: 'spiel' }), sy: a('beweg', 'ändere y um {n:z=10}', { welt: 'spiel' }), szeige: a('beweg', 'schaue zu {f:figur}', { welt: 'spiel' }), sprall: a('beweg', 'pralle am Rand ab', { welt: 'spiel' }),
  sda: a('aussehen', 'zeige dich', { welt: 'spiel' }), sweg: a('aussehen', 'verstecke dich', { welt: 'spiel' }), sgross: a('aussehen', 'nimm die Größe {n:z=100} %', { welt: 'spiel' }), sbild: a('aussehen', 'nimm das Bild {f:bild}', { welt: 'spiel' }),
  beruehrt: a('fuehlen', 'berührt {f:ziel}?', { welt: 'spiel', form: 'wahr' }), taste: a('fuehlen', 'Taste {t:taste=rechts} gedrückt?', { welt: 'spiel', form: 'wahr' }), xpos: a('fuehlen', 'x-Position', { welt: 'spiel', form: 'wert' }), ypos: a('fuehlen', 'y-Position', { welt: 'spiel', form: 'wert' }), abstand: a('fuehlen', 'Abstand zu {f:figur}', { welt: 'spiel', form: 'wert' }),

  wdh: a('ablauf', 'wiederhole {n:z=4} mal', { k: 1 }), solange: a('ablauf', 'wiederhole, solange {b:b}', { k: 1 }), bis: a('ablauf', 'wiederhole', { k: 1, fuss: 'bis {b:b}' }), immer: a('ablauf', 'wiederhole für immer', { k: 1 }),
  falls: a('ablauf', 'falls {b:b} dann', { k: 1 }), sonst: a('ablauf', 'falls {b:b} dann', { k: 2 }), warte: a('ablauf', 'warte {n:z=1} Sekunden'), ende: a('ablauf', 'beende das Spiel', { welt: 'spiel' }),

  rechne: a('rechnen', '{a:z=3} {o:op=+} {b:z=4}', { form: 'wert' }), zufall: a('rechnen', 'Zufallszahl von {a:z=1} bis {b:z=6}', { form: 'wert' }), vergleich: a('rechnen', '{a:t=3} {o:vgl=<} {b:t=4}', { form: 'wahr' }), und: a('rechnen', '{a:b} und {b:b}', { form: 'wahr' }), oder: a('rechnen', '{a:b} oder {b:b}', { form: 'wahr' }), nicht: a('rechnen', 'nicht {a:b}', { form: 'wahr' }),

  setze: a('variablen', 'setze {v:v} auf {n:t=0}'), aendere: a('variablen', 'ändere {v:v} um {n:z=1}'), var: a('variablen', '', { form: 'wert' }), par: a('eigene', '', { form: 'wert' }),
  sage: a('text', 'sage {t:t=Hallo!}'), frage: a('text', 'frage {t:t=Wie viele?} und merke {v:v} als {x:eingabeart=ganze Zahl}'), verbinde: a('text', 'verbinde {a:t=Hallo } mit {b:t=Welt}', { form: 'wert' }),
  ruf: a('eigene', ''),
};
export const HUETE = { start: 'wenn das Programm startet', taste: 'wenn Taste {t:taste=Leertaste} gedrückt wird', klick: 'wenn ich angeklickt werde', def: 'definiere' };

/** Text in Stücke zerlegen: Zeichenketten und Felder { f, art, vor } */
const stueckeSpeicher = new Map();
export function stuecke(t) {
  let l = stueckeSpeicher.get(t); if (l) return l;
  l = []; let i = 0;
  for (const m of t.matchAll(/\{(\w+):(\w+)(?:=([^}]*))?\}/g)) { if (m.index > i) l.push(t.slice(i, m.index)); l.push({ f: m[1], art: m[2], vor: m[3] ?? '' }); i = m.index + m[0].length; }
  if (i < t.length) l.push(t.slice(i));
  stueckeSpeicher.set(t, l); return l;
}
/** Alle Felder eines Blocks, bei einem eigenen Block aus seiner Beschreibung */
export function felder(b, skripte) {
  if (b.a === 'ruf') return (skripte?.find((s) => s.art === 'def' && s.name === b.n)?.p ?? []).map((n, i) => ({ f: 'p' + i, art: 't', vor: '10', name: n }));
  const d = BLOECKE[b.a]; return [...stuecke(d.t), ...stuecke(d.fuss ?? '')].filter((x) => x.f);
}
export const istBlock = (x) => !!x && typeof x === 'object' && !!x.a;
export const form = (b) => BLOECKE[b.a].form ?? 'befehl';
/** Passt ein Block in ein Feld? */
export const passt = (b, art) => (art === 'b' ? form(b) === 'wahr' : (art === 'z' || art === 't') && form(b) === 'wert');

export const leer = () => ({ welt: 'kaefer', variablen: [], kaefer: { karte: ['            ', '            ', '            ', '     @      ', '            ', '            ', '            '], skripte: [{ art: 'start', k: [] }] }, schildkroete: { skripte: [{ art: 'start', k: [] }] }, spiel: { grund: 'wiese', figuren: [{ id: 'f1', name: 'Fuchs', bild: 'fuchs', x: 0, y: 0, r: 0, g: 100, skripte: [{ art: 'start', k: [] }] }], offen: 'f1' } });
/** Fehlendes ergänzen, damit Aufgaben kurz bleiben dürfen */
export function voll(s) { const l = leer(), n = { ...l, ...structuredClone(s) }; for (const w of Object.keys(WELTEN)) n[w] = { ...l[w], ...n[w] }; if (!n.spiel.figuren.some((f) => f.id === n.spiel.offen)) n.spiel.offen = n.spiel.figuren[0]?.id; return n; }
export const figur = (s) => s.spiel.figuren.find((f) => f.id === s.spiel.offen) ?? s.spiel.figuren[0];
export const skripte = (s) => (s.welt === 'spiel' ? figur(s)?.skripte ?? [] : s[s.welt].skripte);
export const alleSkripte = (s) => (s.welt === 'spiel' ? s.spiel.figuren.flatMap((f) => f.skripte) : s[s.welt].skripte);
export function neu(art, s) { const b = { a: art }, d = BLOECKE[art]; for (const f of [...stuecke(d.t), ...stuecke(d.fuss ?? '')].filter((x) => x.f)) { const andere = f.art === 'figur' || f.art === 'ziel' ? s?.spiel.figuren.find((x) => x.id !== s.spiel.offen)?.name : undefined; const w = f.art === 'v' ? s?.variablen[0] ?? '' : f.art === 'figur' ? andere ?? '' : f.art === 'ziel' ? andere ?? 'Rand' : f.art === 'bild' ? 'ball' : f.vor; if (w !== '') (b.w ??= {})[f.f] = w; } if (d.k) b.k = []; if (d.k === 2) b.k2 = []; return b; }
/** Jeden Block besuchen, auch die in Feldern */
/** Finger im Blockvorrat: Wischen ungefähr entlang der Liste (bis 20° daneben) rollt sie, jede andere Richtung zieht den Block */
export function wischt(dx, dy, rolltQuer, rolltHoch) { const x = Math.abs(dx), y = Math.abs(dy); return (rolltQuer && x > 2.75 * y) || (rolltHoch && y > 2.75 * x); }
export function geh(l, f) { for (const b of l ?? []) { if (!istBlock(b)) continue; f(b); geh(Object.values(b.w ?? {}), f); geh(b.k, f); geh(b.k2, f); } }
export const zaehle = (sk) => { let n = 0; for (const s of sk) geh(s.k, (b) => { if (form(b) === 'befehl') n++; }); return n; };
/** Eigenen Block umbenennen und seine Parameter ändern. Parameter werden nach dem Namen zugeordnet; bei gleicher Anzahl gilt ein neuer Name an derselben Stelle
    als umbenannt. Zurück kommen die entfernten Parameter, die im Block noch benutzt werden. */
export function aendereBlock(sk, alt, name, p) {
  const vor = alt.p ?? [], wohin = new Map(vor.map((n, i) => [n, p.includes(n) ? p.indexOf(n) : vor.length === p.length && !vor.includes(p[i]) ? i : -1])), offen = new Set(), altName = alt.name;
  for (const x of sk) geh(x.k, (b) => {
    if (b.a === 'ruf' && b.n === altName) { b.n = name; const w = {}; vor.forEach((n, i) => { const j = wohin.get(n); if (j >= 0 && b.w?.['p' + i] !== undefined) w['p' + j] = b.w['p' + i]; }); b.w = w; }
    else if (b.a === 'par' && x === alt && wohin.has(b.n)) { const j = wohin.get(b.n); if (j >= 0) b.n = p[j]; else offen.add(b.n); }
  });
  alt.name = name; alt.p = p; return [...offen];
}

// ---------------------------------------------------------------- Welt des Käfers
// Zeichen wie in Python: # Baum, . Beere, $ Pilz, * Pilz auf Beere, @ Käfer, + Käfer auf Beere
export const RICHTUNG = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // 0 rechts, dann gegen den Uhrzeigersinn
export function liesKarte(karte) {
  const b = Math.max(1, ...karte.map((z) => z.length)), h = karte.length, w = { b, h, baum: new Set(), beere: new Set(), pilz: new Set(), x: 0, y: 0, d: 0 };
  karte.forEach((z, y) => [...z].forEach((c, x) => { const k = x + ',' + y; if (c === '#') w.baum.add(k); if ('.*+'.includes(c)) w.beere.add(k); if ('$*'.includes(c)) w.pilz.add(k); if ('@+'.includes(c)) { w.x = x; w.y = y; } }));
  return w;
}
export function schreibKarte(w) { return Array.from({ length: w.h }, (_, y) => Array.from({ length: w.b }, (_, x) => { const k = x + ',' + y, da = w.x === x && w.y === y; return w.baum.has(k) ? '#' : da ? (w.beere.has(k) ? '+' : '@') : w.pilz.has(k) ? (w.beere.has(k) ? '*' : '$') : w.beere.has(k) ? '.' : ' '; }).join('')); }

// ---------------------------------------------------------------- Ausführen
/** feld: welches Feld des Blocks; auch: ein zweiter Block, der zur Ursache gehört */
export class Fehler extends Error { constructor(text, block, feld) { super(text); this.block = block; this.feld = feld; } }
export const alsZahl = (x) => (typeof x === 'number' ? x : /^\s*[-−+]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(String(x)) ? +String(x).trim().replace('−', '-').replace(',', '.') : NaN);
export const zeige = (x) => (typeof x === 'number' ? String(+x.toFixed(10)).replace('.', ',') : x === true ? 'wahr' : x === false ? 'falsch' : String(x));

// ---------------------------------------------------------------- Ursachen in Worten
// Nur eindeutig mit Tausenderpunkt gemeint: 1.000, 12.000, 1.000.000, 1.234,5. „3.141“ und „1.500“ bleiben Kommazahlen.
const TAUSENDER = /^\s*[-−+]?[1-9]\d{0,2}((\.000)+|(\.\d{3}){2,}|(\.\d{3})+,\d+)\s*$/;
export const tausender = (x) => typeof x === 'string' && TAUSENDER.test(x);
const ohnePunkt = (x) => `Schreib Zahlen ohne Tausenderpunkt: ${String(x).trim().replaceAll('.', '')} statt ${String(x).trim()}.`;
const fehlt = (x) => x === '' || x === undefined || x === null;
const KURZ = { sonst: 'falls … dann … sonst', bis: 'wiederhole … bis', setze: 'setze … auf', aendere: 'ändere … um', frage: 'frage … und merke', vergleich: 'Vergleich', rechne: 'Rechnung' };
/** Block beim Namen, wie er aussieht: „gehe 100 vor“, leere Felder und eingesetzte Blöcke als … */
export function blockName(b) {
  if (b.a === 'var' || b.a === 'par' || b.a === 'ruf') return b.n;
  if (KURZ[b.a]) return KURZ[b.a];
  return stuecke(BLOECKE[b.a].t).map((x) => { if (typeof x === 'string') return x; const w = b.w?.[x.f]; return x.art === 'b' || istBlock(w) || fehlt(w) ? '…' : String(w).length > 20 ? String(w).slice(0, 19) + '…' : w; }).join('').trim();
}
const weltText = (b) => `„${blockName(b)}“ gibt es nur in der Welt „${WELTEN[BLOECKE[b.a].welt]}“. Lösch den Block hier.`;
const variableText = (b, vars) => (vars.length ? `Im Block „${blockName(b)}“ ist noch keine Variable gewählt. Klick dort auf „…“ und wähle eine aus.` : `Der Block „${blockName(b)}“ braucht eine Variable. Lege unter „Variablen“ mit „Neue Variable“ eine an.`);
function figurText(n, anzahl) {
  if (!fehlt(n) && n !== 'Rand') return `Die Figur „${n}“ gibt es nicht (mehr). Wähle im Block eine andere.`;
  return (n === 'Rand' ? '„Rand“ ist hier keine Figur. ' : 'Hier ist noch keine Figur gewählt. ') + (anzahl > 1 ? 'Wähle dort eine andere Figur aus.' : 'Leg mit „+“ bei den Figuren eine zweite an und wähle sie im Block aus.');
}
/** Wurde ein Variablen- oder Parametername als Wort eingetippt? */
const alsName = (x, namen) => { const t = String(x ?? '').trim().toLowerCase(); return t && Number.isNaN(alsZahl(t)) ? namen.find((n) => n.toLowerCase() === t) : undefined; };
const wortText = (x, n, par) => `„${String(x).trim()}“ ist hier nur ein Wort. Zieh den runden Block „${n}“ ${par ? 'oben aus „definiere …“' : 'aus „Variablen“'} in das Feld.`;
/** Warum ein eingetippter Wert in einem Zahlenfeld nicht geht, '' wenn er geht */
function zahlText(x, vars = [], pars = []) {
  if (fehlt(x)) return 'Hier fehlt eine Zahl.';
  if (tausender(x)) return ohnePunkt(x);
  if (!Number.isNaN(alsZahl(x))) return '';
  const name = alsName(x, [...pars, ...vars]);
  return name ? wortText(x, name, pars.includes(name)) : `„${zeige(x)}“ ist keine Zahl.`;
}
const ZAHLBLOCK = new Set(['rechne', 'zufall', 'xpos', 'ypos', 'abstand']);
/** Was an einem Vergleich sicher nicht stimmt: [Feld, Text] oder null. Ein leeres Feld ist nur erlaubt, um bei = und ≠
    auf „nichts“ zu prüfen. zahl('a' | 'b'): Steht auf dieser Seite sicher eine Zahl? */
function vergleichFehler(w, vars, pars, zahl) {
  if (fehlt(w.a) && fehlt(w.b)) return ['a', 'Im Vergleich fehlen beide Werte.'];
  for (const [n, m] of [['a', 'b'], ['b', 'a']]) {
    const x = w[n];
    if (istBlock(x)) continue;
    if (fehlt(x)) { if (!['=', '≠'].includes(w.o) || !istBlock(w[m]) || ZAHLBLOCK.has(w[m].a)) return [n, `Im Vergleich fehlt ${n === 'a' ? 'links' : 'rechts'} ein Wert.`]; continue; }
    if (tausender(x)) return [n, ohnePunkt(x)];
    const name = alsName(x, [...pars, ...vars]);
    if (name && zahl(m)) return [n, wortText(x, name, pars.includes(name))];
  }
  return null;
}
/** Was beim Antworten auf „frage …“ nicht passt, '' wenn die Antwort gilt */
export function antwortFehler(x, art) {
  if (art === 'Text') return '';
  const t = String(x ?? '').trim(), z = alsZahl(t), bsp = art === 'ganze Zahl' ? '12' : '3,5';
  if (!t) return `Gib eine Zahl ein, zum Beispiel ${bsp}.`;
  if (tausender(t)) return ohnePunkt(t);
  if (Number.isNaN(z)) return `„${t}“ ist keine Zahl. Gib nur die Zahl ein, ohne Wörter und Einheiten, zum Beispiel ${bsp}.`;
  if (art === 'ganze Zahl' && !Number.isInteger(z)) return `„${t}“ ist keine ganze Zahl. Gib eine Zahl ohne Komma ein, zum Beispiel 12.`;
  return '';
}

// ---------------------------------------------------------------- Prüfung vor dem Start
/** Die Blöcke, die beim Ausführen sicher drankommen: nicht in „falls“ oder „solange“, nicht rechts von „und“ und „oder“ */
function gehSicher(l, f) { for (const b of l ?? []) { if (!istBlock(b)) continue; f(b); gehSicher(b.a === 'und' || b.a === 'oder' ? [b.w?.a] : Object.values(b.w ?? {}), f); if (!['falls', 'sonst', 'solange'].includes(b.a)) { gehSicher(b.k, f); gehSicher(b.k2, f); } } }
/** Braucht der eigene Block name für diesen Parameter sicher eine Zahl? Was erst hinter einer Abfrage gerechnet wird, zählt nicht.
    2: ja, er rechnet damit. 1: er vergleicht ihn nur der Größe nach, dann darf er nicht leer sein (Texte gehen). 0: nein */
function zahlParameter(sk, name, par, gesehen = new Set()) {
  const d = sk.find((x) => x.art === 'def' && x.name === name); if (!d || gesehen.has(name + '|' + par)) return 0; gesehen.add(name + '|' + par);
  let grad = 0, leerErlaubt = false; const ist = (x) => istBlock(x) && x.a === 'par' && x.n === par, zahlig = (x) => (istBlock(x) ? ZAHLBLOCK.has(x.a) : !Number.isNaN(alsZahl(x ?? '')));
  gehSicher(d.k, (b) => {
    const w = b.w ?? {};
    if (b.a === 'ruf') { sk.find((z) => z.art === 'def' && z.name === b.n)?.p?.forEach((n, i) => { if (ist(w['p' + i])) grad = Math.max(grad, zahlParameter(sk, b.n, n, gesehen)); }); return; }
    for (const x of felder(b)) if (x.art === 'z' && ist(w[x.f])) grad = 2;
    if (b.a !== 'vergleich') return;
    for (const [n, m] of [['a', 'b'], ['b', 'a']]) if (ist(w[n])) { if (!['=', '≠'].includes(w.o) && zahlig(w[m])) grad = Math.max(grad, 1); if (fehlt(w[m])) leerErlaubt = true; }
  });
  return leerErlaubt ? 0 : grad;
}
/** Vor dem Start: der erste Fehler, der sich sicher schon am Programm sehen lässt, oder null. Geprüft wird nur, was laufen kann
    (die Skripte mit Hut und die eigenen Blöcke, die darin vorkommen). Ergebnis: { text, block, figur, feld?, leer? } */
export function vorab(s) {
  const spiel = s.welt === 'spiel', figuren = spiel ? s.spiel.figuren : [null], von = (f) => (f ? f.skripte : s[s.welt].skripte), huete = spiel ? ['start', 'taste', 'klick'] : ['start'], namen = s.spiel.figuren.map((f) => f.name);
  if (!figuren.some((f) => von(f).some((x) => huete.includes(x.art) && x.k.length))) {
    const alle = figuren.flatMap(von), def = alle.find((x) => x.art === 'def' && x.k.length), f = spiel ? figur(s) : null;
    const text = !alle.some((x) => x.k.length) ? 'Das Programm ist noch leer. Zieh zuerst Blöcke unter „wenn das Programm startet“.' : `Unter „wenn das Programm startet“ steht noch nichts.${def ? ` Dein Block „${def.name}“ läuft erst, wenn du ihn dort hineinlegst (Gruppe „Eigene“).` : ''}`;
    return { text, block: (f ? f.skripte : alle).find((x) => x.art === 'start'), figur: f?.id ?? null, leer: true };
  }
  for (const f of figuren) {
    const sk = von(f), offen = sk.filter((x) => huete.includes(x.art)), gesehen = new Set(offen);
    const block = (b, pars) => {
      const d = BLOECKE[b.a], w = b.w ?? {}, so = (text, feld) => ({ text, block: b, figur: f?.id ?? null, feld });
      if (d.welt && d.welt !== s.welt) return so(weltText(b));
      if (b.a === 'par') return pars.includes(b.n) ? null : so(`„${b.n}“ gibt es nur im Block, der ihn mitbringt.`);
      if (b.a === 'ruf') { const def = sk.find((x) => x.art === 'def' && x.name === b.n); if (!def) return so(`Den Block „${b.n}“ gibt es nicht (mehr). Lösch ihn hier oder leg ihn unter „Eigene“ neu an.`); if (!gesehen.has(def)) { gesehen.add(def); offen.push(def); } }
      if (b.a === 'vergleich') { const v = vergleichFehler(w, s.variablen, pars, (m) => (istBlock(w[m]) ? ZAHLBLOCK.has(w[m].a) : !Number.isNaN(alsZahl(w[m] ?? '')))); if (v) return so(v[1], v[0]); }
      for (const x of felder(b, sk)) {
        const v = w[x.f];
        if (istBlock(v)) { const r = block(v, pars); if (r) return r; continue; }
        if (x.art === 'v') { if (!v) return so(variableText(b, s.variablen), x.f); }
        else if (x.art === 'figur' || x.art === 'ziel') { if (!(x.art === 'ziel' && v === 'Rand') && !namen.includes(v)) return so(figurText(v, namen.length), x.f); }
        else if (x.art === 'b') return so('Hier fehlt eine Bedingung.', x.f);
        else if (x.art === 'z') { const t = zahlText(v, s.variablen, pars); if (t) return so(t, x.f); }
        else if (b.a === 'ruf') { const t = zahlText(v, s.variablen, pars); if (t && zahlParameter(sk, b.n, x.name) > (fehlt(v) ? 0 : 1)) return so(fehlt(v) ? `Beim Block „${b.n}“ fehlt der Wert für „${x.name}“.` : t, x.f); }
      }
      return liste(b.k, pars) ?? liste(b.k2, pars);
    };
    const liste = (l, pars) => { for (const b of l ?? []) { const r = istBlock(b) && block(b, pars); if (r) return r; } return null; };
    for (let i = 0; i < offen.length; i++) { const r = liste(offen[i].k, offen[i].art === 'def' ? offen[i].p ?? [] : []); if (r) return r; }
  }
  return null;
}
/** Pfad eines Blocks oder Huts in den Skripten, so wie ihn die Oberfläche zählt („0.k.1.w.n“), oder null */
export function pfadVon(sk, ziel) {
  const such = (o, p) => { if (o === ziel) return p; if (!o || typeof o !== 'object') return null; for (const k of Object.keys(o)) { const r = such(o[k], p === '' ? k : `${p}.${k}`); if (r !== null) return r; } return null; };
  return such(sk, '');
}
/** Wo ein Block steht, für „Stelle zeigen“: { welt, figur, pfad } */
export function stelleVon(s, { block, figur: id }) {
  if (!block) return undefined;
  if (s.welt !== 'spiel') { const pfad = pfadVon(s[s.welt].skripte, block); return pfad === null ? undefined : { welt: s.welt, figur: null, pfad }; }
  for (const f of s.spiel.figuren) { if (id && f.id !== id) continue; const pfad = pfadVon(f.skripte, block); if (pfad !== null) return { welt: 'spiel', figur: f.id, pfad }; }
  return undefined;
}
/** Lässt sich der Stand zeichnen und ausführen? Falsch bei fremden Blockarten oder fehlenden Listen */
export function lesbar(s0) {
  const block = (b) => istBlock(b) && Object.hasOwn(BLOECKE, b.a) && Object.values(b.w ?? {}).every((x) => !istBlock(x) || block(x)) && [b.k, b.k2].every((l) => l === undefined || liste(l));
  const liste = (l) => Array.isArray(l) && l.every(block), skripte = (l) => Array.isArray(l) && l.every((x) => Object.hasOwn(HUETE, x?.art) && liste(x.k));
  try { const s = voll(s0); return Array.isArray(s.variablen) && s.kaefer.karte.every((z) => typeof z === 'string') && skripte(s.kaefer.skripte) && skripte(s.schildkroete.skripte) && s.spiel.figuren.every((f) => skripte(f.skripte)); } catch { return false; }
}
const rad = (g) => (g * Math.PI) / 180, rund = (x) => +x.toFixed(9);
export const BREITE = 480, HOEHE = 360;
export const HALB = { ball: 20, mauer: 30, schlaeger: [42, 9], muenze: 18, stern: 22, apfel: 20 };
const halb = (f) => { const m = HALB[f.bild] ?? 25, [x, y] = Array.isArray(m) ? m : [m, m]; return [x * f.g / 100, y * f.g / 100]; };

const HERKUNFT = Symbol('herkunft'); // wo der Wert eines Parameters eingetragen wurde
/**
 * Ein Programmlauf. Die Skripte sind Generatoren und melden: { s: Block } vor jedem Befehl, { b } am Ende eines
 * Schleifendurchlaufs, { w: Sekunden } beim Warten, { f: Text, x: Art } bei einer Frage (die Antwort kommt mit next).
 */
export class Lauf {
  constructor(s, { zufall = Math.random } = {}) {
    this.s = voll(s); this.zufall = zufall; this.vars = Object.fromEntries(this.s.variablen.map((v) => [v, 0])); this.aus = []; this.faeden = []; this.tasten = new Set(); this.beendet = false; this.fehler = null;
    if (s.welt === 'kaefer') this.k = liesKarte(this.s.kaefer.karte);
    if (s.welt === 'schildkroete') this.t = { x: 0, y: 0, r: 0, unten: true, farbe: 'schwarz', breite: 2, bild: [], fuell: null };
    if (s.welt === 'spiel') this.figuren = this.s.spiel.figuren.map((f) => ({ ...f, da: f.da !== false, sag: '' }));
    // Für Hinweise: welche Variablen irgendwo einen Wert bekommen, wer sie zuletzt gesetzt hat, ob eine Schleife feststeckt
    // textVars: Variablen, in denen auch mal Text steht (Antworten als Text, eingetippte Wörter)
    this.geschrieben = new Set(); this.textVars = new Set(); this.gesetzt = {}; this.ungesetzt = new Set(); this.hinweis = ''; this.zufaelle = 0; this.fragen = 0; this.haengt = null; this.lang = null;
    for (const sk of alleSkripte(this.s)) geh(sk.k, (b) => { const w = b.w ?? {}; if (['setze', 'aendere', 'frage'].includes(b.a)) this.geschrieben.add(w.v); if ((b.a === 'frage' && w.x === 'Text') || (b.a === 'setze' && (istBlock(w.n) ? w.n.a !== 'var' && !ZAHLBLOCK.has(w.n.a) : !fehlt(w.n) && Number.isNaN(alsZahl(w.n))))) this.textVars.add(w.v); });
  }
  starte(art = 'start', wert) {
    const l = this.s.welt === 'spiel' ? this.figuren : [null];
    for (const f of l) for (const sk of f ? f.skripte : this.s[this.s.welt].skripte) if (sk.art === art && (art === 'taste' ? sk.w?.t === wert : art === 'klick' ? f.id === wert : true) && !this.faeden.some((x) => x.sk === sk && !x.fertig)) this.faeden.push({ sk, f, gen: this.folge(sk.k, f, {}), bis: 0 });
    this.faeden = this.faeden.filter((x) => !x.fertig || x.sk.art === 'start');
  }
  // -------- Werte
  zahl(x, f, p, b, feld) { const v = this.wert(x, f, p, b), n = alsZahl(v); if (!Number.isNaN(n) && !tausender(v)) return n; throw this.keineZahl(v, x, p, b, feld); }
  /** Warum ist das keine Zahl? Die Meldung geht an den Block, in dem der Wert steht oder fehlt */
  keineZahl(v, x, p, b, feld) {
    if (istBlock(x) && x.a === 'var') {
      const e = new Fehler(fehlt(v) ? `In „${x.n}“ steht nichts. Zum Rechnen braucht es eine Zahl.` : tausender(v) ? `In „${x.n}“ steht „${v}“. ${ohnePunkt(v)}` : `In „${x.n}“ steht „${zeige(v)}“. Zum Rechnen braucht es eine Zahl.`, b, feld);
      e.auch = this.gesetzt[x.n]; return e;
    }
    if (istBlock(x) && x.a === 'par') {
      const h = p[HERKUNFT]?.[x.n];
      if (h && !istBlock(h.x)) return new Fehler(fehlt(h.x) ? `Beim Block „${h.block.n}“ fehlt der Wert für „${x.n}“.` : zahlText(h.x, this.s.variablen, Object.keys(h.p)) || `„${zeige(v)}“ ist keine Zahl.`, h.block, h.feld);
      if (h && ['var', 'par'].includes(h.x.a)) return this.keineZahl(v, h.x, h.p, h.block, h.feld);
    }
    return new Fehler(istBlock(x) ? (fehlt(v) ? 'Hier fehlt eine Zahl.' : `„${zeige(v)}“ ist keine Zahl.`) : zahlText(x, this.s.variablen, Object.keys(p)) || 'Hier fehlt eine Zahl.', b, feld);
  }
  wahr(x, f, p, b) { if (!istBlock(x)) throw new Fehler('Hier fehlt eine Bedingung.', b, 'b'); return this.wert(x, f, p, b); }
  ziel(n, b) { const z = this.figuren.find((x) => x.name === n); if (!z) throw new Fehler(figurText(n, this.figuren.length), b, 'f'); return z; }
  /** Ein Block aus einer anderen Welt, etwa aus der Zwischenablage, läuft hier nicht */
  inWelt(b) { const d = BLOECKE[b.a]; if (d.welt && d.welt !== this.s.welt) throw new Fehler(weltText(b), b); }
  wert(x, f, p, b) {
    if (!istBlock(x)) { const n = tausender(x) ? NaN : alsZahl(x); return Number.isNaN(n) ? x ?? '' : n; }
    this.inWelt(x);
    const w = x.w ?? {}, k = this.k, Z = (n) => this.zahl(w[n], f, p, x, n), vor = (dreh) => { const [dx, dy] = RICHTUNG[(k.d + dreh + 4) % 4]; return `${k.x + dx},${k.y + dy}`; };
    switch (x.a) {
      case 'var': if (!this.geschrieben.has(x.n)) this.ungesetzt.add(x.n); return this.vars[x.n] ?? 0;
      case 'par': if (!(x.n in p)) throw new Fehler(`„${x.n}“ gibt es nur im Block, der ihn mitbringt.`, x); return p[x.n];
      case 'baumvorn': return k.baum.has(vor(0)); case 'baumlinks': return k.baum.has(vor(1)); case 'baumrechts': return k.baum.has(vor(-1)); case 'pilzvorn': return k.pilz.has(vor(0)); case 'aufbeere': return k.beere.has(`${k.x},${k.y}`);
      case 'xpos': return rund(f.x); case 'ypos': return rund(f.y); case 'taste': return this.tasten.has(w.t);
      case 'abstand': { const z = this.ziel(w.f, x); return rund(Math.hypot(z.x - f.x, z.y - f.y)); }
      case 'beruehrt': { const [hx, hy] = halb(f); if (!f.da) return false; if (w.f === 'Rand') return f.x - hx <= -BREITE / 2 || f.x + hx >= BREITE / 2 || f.y - hy <= -HOEHE / 2 || f.y + hy >= HOEHE / 2; const z = this.ziel(w.f, x), [zx, zy] = halb(z); return z.da && Math.abs(z.x - f.x) < hx + zx && Math.abs(z.y - f.y) < hy + zy; }
      case 'nicht': return !this.wahr(w.a, f, p, x); case 'und': return this.wahr(w.a, f, p, x) && this.wahr(w.b, f, p, x); case 'oder': return this.wahr(w.a, f, p, x) || this.wahr(w.b, f, p, x);
      case 'zufall': { this.zufaelle++; const [u, o] = [Z('a'), Z('b')].sort((m, n) => m - n); return Math.floor(this.zufall() * (Math.floor(o) - Math.ceil(u) + 1)) + Math.ceil(u); }
      case 'verbinde': return zeige(this.wert(w.a, f, p, x)) + zeige(this.wert(w.b, f, p, x));
      case 'rechne': { const m = Z('a'), n = Z('b'); if (!n && [':', 'geteilt ohne Rest', 'Rest von'].includes(w.o)) throw new Fehler('Durch 0 kann man nicht teilen.', x); return rund({ '+': m + n, '−': m - n, '·': m * n, ':': m / n, 'geteilt ohne Rest': Math.floor(m / n), 'Rest von': m - n * Math.floor(m / n) }[w.o]); }
      case 'vergleich': {
        let m = this.wert(w.a, f, p, x), n = this.wert(w.b, f, p, x);
        // Bei = und ≠ darf ein Wort neben einer Zahl stehen, wenn dort auch Text vorkommen kann (Antwort „1“ oder „a“)
        const auchText = (o) => ['=', '≠'].includes(w.o) && istBlock(o) && !ZAHLBLOCK.has(o.a) && !(o.a === 'var' && !this.textVars.has(o.n));
        const falsch = vergleichFehler(w, this.s.variablen, Object.keys(p), (s) => !auchText(w[s]) && !Number.isNaN(alsZahl(s === 'a' ? m : n))); if (falsch) throw new Fehler(falsch[1], x, falsch[0]);
        const u = alsZahl(m), v = alsZahl(n); if (!Number.isNaN(u) && !Number.isNaN(v)) [m, n] = [u, v]; else [m, n] = [zeige(m), zeige(n)]; return { '=': m === n, '≠': m !== n, '<': m < n, '>': m > n, '≤': m <= n, '≥': m >= n }[w.o]; }
      default: throw new Fehler('Diesen Block kenne ich nicht.', x);
    }
  }
  // -------- Befehle
  *folge(l, f, p) { for (const b of l ?? []) { if (this.beendet) return; yield { s: b, p }; yield* this.tu(b, f, p); } }
  /** Merkt, wenn eine Schleife nie aufhören kann: Am Ende eines Durchlaufs ist alles, wovon das Programm abhängt, wieder
      genau wie früher (nach Brent, ein gemerkter Zustand genügt). Mit Zufall oder Fragen dazwischen zählt das nicht. */
  wache(b) {
    let alt, n = 0, stufe = 1, runden = 0;
    return () => {
      if (this.s.welt === 'spiel' || this.haengt) return;
      if (++runden === 1000) this.lang = b;
      const k = this.k, z = JSON.stringify([this.zufaelle, this.fragen, Object.values(this.vars).map((v) => typeof v + v), k && [k.x, k.y, k.d, [...k.beere].sort(), [...k.pilz].sort()]]);
      if (z === alt) this.haengt = b; else if (++n >= stufe) { alt = z; stufe *= 2; n = 0; }
    };
  }
  /** Ein eingetippter Wert, der still zurechtgebogen wird: einmal sagen */
  krumm(x, falsch, text) { if (!istBlock(x) && !this.hinweis && falsch(alsZahl(x))) this.hinweis = text; }
  *tu(b, f, p) {
    this.inWelt(b);
    const w = b.w ?? {}, k = this.k, t = this.t, Z = (n) => this.zahl(w[n], f, p, b, n), W = () => this.wahr(w.b, f, p, b);
    switch (b.a) {
      case 'wdh': {
        const n = Math.round(Z('n'));
        this.krumm(w.n, (x) => x < 0, `„wiederhole ${w.n} mal“ wiederholt nichts: Die Anzahl ist kleiner als 0.`);
        this.krumm(w.n, (x) => x > 0 && !Number.isInteger(x), `Wie oft? Das muss eine ganze Zahl sein. Statt ${w.n}-mal wurde ${n}-mal wiederholt.`);
        for (let i = 0; i < n; i++) { yield* this.folge(b.k, f, p); yield { b }; } return;
      }
      case 'solange': { const wache = this.wache(b); while (W()) { yield* this.folge(b.k, f, p); wache(); yield { b }; yield { s: b, p }; } return; }
      case 'bis': { const wache = this.wache(b); for (;;) { yield* this.folge(b.k, f, p); yield { b }; yield { s: b, p }; if (W()) return; wache(); } }
      case 'immer': { const wache = this.wache(b); for (;;) { yield* this.folge(b.k, f, p); if (this.beendet) return; wache(); yield { b }; } }
      case 'falls': if (W()) yield* this.folge(b.k, f, p); return;
      case 'sonst': yield* this.folge(W() ? b.k : b.k2, f, p); return;
      case 'warte': { const n = Z('n'); this.krumm(w.n, (x) => x < 0, `Weniger als 0 Sekunden kann man nicht warten (${w.n}).`); yield { w: Math.max(0, n) }; return; }
      case 'ende': this.beendet = this.endeBlock = true; return;
      case 'ruf': {
        const d = (f ? f.skripte : this.s[this.s.welt].skripte).find((x) => x.art === 'def' && x.name === b.n); if (!d) throw new Fehler(`Den Block „${b.n}“ gibt es nicht (mehr).`, b); this.tiefe = (this.tiefe ?? 0) + 1; if (this.tiefe > 500) throw new Fehler(`„${b.n}“ ruft sich immer wieder selbst auf.`, b);
        const q = Object.fromEntries((d.p ?? []).map((n, i) => [n, this.wert(w['p' + i], f, p, b)])); q[HERKUNFT] = Object.fromEntries((d.p ?? []).map((n, i) => [n, { x: w['p' + i], p, block: b, feld: 'p' + i }]));
        yield* this.folge(d.k, f, q); this.tiefe--; return;
      }
      case 'setze': { const n = this.name(w.v, b); this.vars[n] = this.wert(w.n, f, p, b); this.gesetzt[n] = b; return; }
      case 'aendere': { const n = this.name(w.v, b), alt = this.vars[n] ?? 0; if (tausender(alt) || Number.isNaN(alsZahl(alt))) { const e = this.keineZahl(alt, { a: 'var', n }, p, b, 'v'); e.auch = this.gesetzt[n]; throw e; } this.vars[n] = rund(alsZahl(alt) + Z('n')); this.gesetzt[n] = b; return; }
      case 'sage': { const x = zeige(this.wert(w.t, f, p, b)); if (f) { f.sag = x; } this.aus.push(x); return; }
      case 'frage': { const n = this.name(w.v, b); let x = yield { f: zeige(this.wert(w.t, f, p, b)), x: w.x }; const falsch = antwortFehler(x, w.x); if (falsch) throw new Fehler(falsch, b); if (w.x !== 'Text') x = alsZahl(x); this.fragen++; this.vars[n] = x; this.gesetzt[n] = b; return; }
      // Käfer
      case 'links': k.d = (k.d + 1) % 4; return; case 'rechts': k.d = (k.d + 3) % 4; return;
      case 'vor': { const [dx, dy] = RICHTUNG[k.d], x = k.x + dx, y = k.y + dy, n = `${x},${y}`, drin = (i, j) => i >= 0 && j >= 0 && i < k.b && j < k.h; if (!drin(x, y)) throw new Fehler('Der Käfer kann nicht weiter: Vor ihm ist die Welt zu Ende.', b); if (k.baum.has(n)) throw new Fehler('Der Käfer ist gegen einen Baum gelaufen.', b); if (k.pilz.has(n)) { const z = `${x + dx},${y + dy}`, weg = !drin(x + dx, y + dy) ? 'ist die Welt zu Ende' : k.baum.has(z) ? 'steht ein Baum' : k.pilz.has(z) ? 'liegt noch ein Pilz' : ''; if (weg) throw new Fehler(`Der Pilz lässt sich nicht schieben: Dahinter ${weg}.`, b); k.pilz.delete(n); k.pilz.add(z); } k.x = x; k.y = y; return; }
      case 'aufheben': if (!k.beere.delete(`${k.x},${k.y}`)) throw new Fehler('Hier liegt keine Beere.', b); return;
      case 'ablegen': { const n = `${k.x},${k.y}`; if (k.beere.has(n)) throw new Fehler('Hier liegt schon eine Beere.', b); k.beere.add(n); return; }
      // Schildkröte: 0° ist rechts, links herum positiv
      case 'tvor': case 'tzurueck': { const n = Z('n') * (b.a === 'tvor' ? 1 : -1); this.zieh(t.x + n * Math.cos(rad(t.r)), t.y + n * Math.sin(rad(t.r))); return; }
      case 'tzu': this.zieh(Z('x'), Z('y')); return;
      case 'trechts': t.r = rund((((t.r - Z('n')) % 360) + 360) % 360); return; case 'tlinks': t.r = rund((((t.r + Z('n')) % 360) + 360) % 360); return;
      case 'hoch': t.unten = false; return; case 'runter': t.unten = true; return;
      case 'farbe': t.farbe = w.f; return; case 'breite': { const n = Z('n'); this.krumm(w.n, (x) => x < 0, `Eine Stiftbreite ${w.n} gibt es nicht, gezeichnet wird mit 0,5.`); t.breite = Math.max(0.5, n); return; }
      case 'punkt': { const n = Z('n'); this.krumm(w.n, (x) => x < 0, `Ein Punkt mit der Größe ${w.n} ist nicht zu sehen.`); t.bild.push({ punkt: [t.x, t.y], d: Math.max(0, n), f: t.farbe }); return; }
      case 'fuelle': { const alt = t.fuell, wo = t.bild.length, e = (t.fuell = [[t.x, t.y]]); yield* this.folge(b.k, f, p); t.fuell = alt; if (e.length > 2) t.bild.splice(wo, 0, { flaeche: e, f: t.farbe }); return; }
      // Spielfiguren
      case 'sgehe': { const n = Z('n'); f.x = rund(f.x + n * Math.cos(rad(f.r))); f.y = rund(f.y + n * Math.sin(rad(f.r))); return; }
      case 'sdreh': f.r = rund((((f.r + Z('n')) % 360) + 360) % 360); return; case 'srichtung': f.r = rund(((Z('n') % 360) + 360) % 360); return;
      case 'szu': f.x = Z('x'); f.y = Z('y'); return; case 'sx': f.x = rund(f.x + Z('n')); return; case 'sy': f.y = rund(f.y + Z('n')); return;
      case 'szeige': { const z = this.ziel(w.f, b); if (z.x !== f.x || z.y !== f.y) f.r = rund((Math.atan2(z.y - f.y, z.x - f.x) * 180 / Math.PI + 360) % 360); return; }
      case 'sprall': { const [hx, hy] = halb(f), rx = BREITE / 2 - hx, ry = HOEHE / 2 - hy, c = Math.cos(rad(f.r)), s = Math.sin(rad(f.r)); if ((f.x >= rx && c > 0) || (f.x <= -rx && c < 0)) f.r = rund((540 - f.r) % 360); if ((f.y >= ry && s > 0) || (f.y <= -ry && s < 0)) f.r = rund((360 - f.r) % 360); f.x = Math.min(rx, Math.max(-rx, f.x)); f.y = Math.min(ry, Math.max(-ry, f.y)); return; }
      case 'sda': f.da = true; return; case 'sweg': f.da = false; return; case 'sgross': { const n = Z('n'); this.krumm(w.n, (x) => x < 5 || x > 500, `Die Größe geht von 5 bis 500 %, ${w.n} geht nicht.`); f.g = Math.min(500, Math.max(5, n)); return; } case 'sbild': f.bild = w.f; return;
      default: throw new Fehler('Diesen Block gibt es in dieser Welt nicht.', b);
    }
  }
  name(v, b) { if (!v) throw new Fehler(variableText(b, this.s.variablen), b, 'v'); return v; }
  zieh(x, y) { const t = this.t; x = rund(x); y = rund(y); if (!t.unten && (x !== t.x || y !== t.y)) this.obenBewegt = true; if (t.unten && (x !== t.x || y !== t.y)) t.bild.push({ von: [t.x, t.y], nach: [x, y], f: t.farbe, b: t.breite }); t.x = x; t.y = y; t.fuell?.push([x, y]); }
  /** Einen Faden weiterlaufen lassen. antwort beantwortet eine offene Frage. */
  weiter(faden, antwort) {
    try { const r = faden.gen.next(antwort); if (r.done) { faden.fertig = true; return null; } if (r.value.s) faden.block = r.value.s; return r.value; } catch (e) {
      faden.fertig = true; this.beendet = true;
      // Auch ein unerwarteter Programmfehler darf nicht still im Lauf verschwinden
      if (!(e instanceof Fehler)) console.error(e);
      this.fehler = e instanceof Fehler ? e : new Fehler('An diesem Block ist etwas schiefgegangen. Lösch ihn und setz ihn neu ein.', faden.block);
      return null;
    }
  }
  /** Ein Bild im Spiel: jeder Faden läuft bis zum Ende seines Schleifendurchlaufs. frage(text) → Antwort oder null, solange sie aussteht */
  bild(jetzt, frage = () => '') {
    this.seit ??= jetzt;
    for (const x of [...this.faeden]) {
      if (x.fertig || x.bis > jetzt || this.beendet) continue;
      let ein = x.antwort; x.antwort = undefined;
      if (x.frage !== undefined) { ein = frage(x.frage, x.art); if (ein === null) continue; x.frage = undefined; }
      for (let n = 0; n < 3000; n++) { const r = this.weiter(x, ein); ein = undefined; if (!r || r.b || this.beendet) break; if (r.w !== undefined) { x.bis = jetzt + r.w * 1000; break; } if (r.f !== undefined) { x.frage = r.f; x.art = r.x; break; } }
    }
    const an = !this.beendet && this.faeden.some((x) => !x.fertig);
    if (!an) this.dauer ??= jetzt - this.seit;
    return an;
  }
  /** Alles auf einmal, zum Prüfen */
  durch(eingaben = [], grenze = 200000) {
    this.starte(); const x = this.faeden[0]; let ein, n = 0; const e = [...eingaben];
    while (x && !x.fertig) { if (++n > grenze || this.haengt) { this.endlos = true; break; } const r = this.weiter(x, ein); ein = undefined; if (r?.f !== undefined) { if (!e.length) { this.wartet = true; break; } ein = e.shift(); } }
    return this;
  }
}

// ---------------------------------------------------------------- Hinweise nach dem Lauf
/** Die erste Abfrage einer Taste, die nur ein einziges Mal drankommt (in keiner Schleife) */
function tasteEinmal(s) {
  const mitTaste = (x) => { let j = false; geh([x], (y) => { if (y.a === 'taste') j = true; }); return j; };
  const such = (l) => { for (const b of l ?? []) { if (['wdh', 'solange', 'bis', 'immer'].includes(b.a)) continue; if ((b.a === 'falls' || b.a === 'sonst') && istBlock(b.w?.b) && mitTaste(b.w.b)) return b; const r = such(b.k) ?? such(b.k2); if (r) return r; } return null; };
  for (const f of s.spiel.figuren) for (const x of f.skripte) if (x.art === 'start') { const block = such(x.k); if (block) return { block, figur: f.id }; }
  return null;
}
/** Was ein Lauf ohne Fehler trotzdem nicht so gemacht haben wird: { text, block?, figur? } oder null */
export function danach(l) {
  const [n] = l.ungesetzt;
  if (n !== undefined) return { text: `„${n}“ hat nie einen Wert bekommen und zählt als 0. Fehlt „setze ${n} auf …“?` };
  if (l.hinweis) return { text: l.hinweis };
  if (l.t && !l.t.bild.length && l.obenBewegt) return { text: 'Gezeichnet wurde nichts: Der Stift war gehoben. Mit „senke den Stift“ zeichnet die Schildkröte wieder.' };
  // Das Spiel war vorbei, bevor jemand eine Taste drücken konnte
  const einmal = l.s.welt === 'spiel' && l.dauer < 600 && !l.endeBlock && tasteEinmal(l.s);
  return einmal ? { ...einmal, text: 'Alle Blöcke waren sofort durchgelaufen. Soll das Spiel dauernd auf die Taste achten, leg die Blöcke in „wiederhole für immer“.' } : null;
}

// ---------------------------------------------------------------- Prüfen
export const NAMEN = { wiederhole: ['wdh'], 'zählschleife': ['wdh'], solange: ['solange'], bis: ['bis'], immer: ['immer'], falls: ['falls', 'sonst'], sonst: ['sonst'], schleife: ['wdh', 'solange', 'bis', 'immer'], variable: ['setze', 'aendere'], frage: ['frage'], sage: ['sage'], und: ['und'], oder: ['oder'], nicht: ['nicht'], 'fülle': ['fuelle'], zufall: ['zufall'], eigene: ['ruf'], 'berührt': ['beruehrt'], taste: ['taste', '#taste'], klick: ['#klick'], rand: ['sprall'], abstand: ['abstand'] };
/** Kleine Schreibweise für Figuren: „wdh 4 [vor 100 rechts 90]“. spiegel vertauscht rechts und links. */
export function logo(text, spiegel = false) {
  const t = text.replace(/([[\]])/g, ' $1 ').trim().split(/\s+/), W = { vor: 'tvor', 'zurück': 'tzurueck', rechts: spiegel ? 'tlinks' : 'trechts', links: spiegel ? 'trechts' : 'tlinks' };
  const lies = () => { const l = []; while (t.length && t[0] !== ']') { const x = t.shift(); if (x === 'wdh') { const n = t.shift(); t.shift(); l.push({ a: 'wdh', w: { n }, k: lies() }); t.shift(); } else l.push(W[x] ? { a: W[x], w: { n: t.shift() } } : { a: x }); } return l; };
  return new Lauf({ welt: 'schildkroete', schildkroete: { skripte: [{ art: 'start', k: lies() }] } }).durch().t;
}
function punkte(t) { const l = []; for (const s of t.bild) if (s.von) { const n = Math.max(1, Math.round(Math.hypot(s.nach[0] - s.von[0], s.nach[1] - s.von[1]) / 2)); for (let i = 0; i <= n; i++) l.push([s.von[0] + (s.nach[0] - s.von[0]) * i / n, s.von[1] + (s.nach[1] - s.von[1]) * i / n]); } const x = Math.min(...l.map((p) => p[0])), y = Math.min(...l.map((p) => p[1])); return l.map((p) => [p[0] - x, p[1] - y]); }
function nah(u, v) { const g = new Set(v.map(([x, y]) => Math.round(x / 3) + ',' + Math.round(y / 3))); return u.every(([x, y]) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (g.has(Math.round(x / 3) + i + ',' + (Math.round(y / 3) + j))) return true; return false; }); }
const gleich = (p, q) => p.length > 0 && nah(p, q) && nah(q, p);
/** Gleiche Linien, egal wo sie liegen und in welcher Reihenfolge sie entstanden sind */
export function gleicheFigur(m, n) { return gleich(punkte(m), punkte(n)); }
/** Gezeichnete Länge (jede Strecke einmal) und größte Ausdehnung in irgendeiner Richtung; beides ändert sich beim Drehen nicht */
function masse(t) {
  const strecken = new Map(), p = punkte(t);
  for (const s of t.bild) if (s.von) strecken.set([s.von, s.nach].map((q) => q.map((v) => Math.round(v)).join()).sort().join(' '), Math.hypot(s.nach[0] - s.von[0], s.nach[1] - s.von[1]));
  let weit = 0; for (let w = 0; w < 180; w += 15) { const c = Math.cos(rad(w)), d = Math.sin(rad(w)), v = p.map(([x, y]) => x * c + y * d); weit = Math.max(weit, Math.max(...v) - Math.min(...v)); }
  return { lang: [...strecken.values()].reduce((a, b) => a + b, 0), weit };
}
const gedreht = (p, w) => { const c = Math.cos(rad(w)), s = Math.sin(rad(w)), q = p.map(([x, y]) => [x * c - y * s, x * s + y * c]), x0 = Math.min(...q.map((v) => v[0])), y0 = Math.min(...q.map((v) => v[1])); return q.map(([x, y]) => [x - x0, y - y0]); };
/** Was am Bild nicht stimmt, ohne die Lösung zu verraten. soll: die verlangte Figur und ihr Spiegelbild */
function bildUnterschied(l, soll) {
  if (!l.t.bild.length) return l.obenBewegt ? 'Es ist noch nichts gezeichnet: Der Stift ist gehoben. Nimm „senke den Stift“.' : 'Es ist noch nichts gezeichnet.';
  const p = punkte(l.t), ziele = soll.map(punkte); if (!p.length || !ziele[0].length) return 'Das Bild sieht noch anders aus als verlangt.';
  for (let w = 15; w < 360; w += 15) if (ziele.some((z) => gleich(gedreht(p, w), z))) return 'Die Form passt, aber das Bild ist gedreht. Achte darauf, in welche Richtung die Schildkröte bei der ersten Linie schaut.';
  const a = masse(l.t), b = masse(soll[0]), mal = b.weit / a.weit;
  if (Math.abs(mal - 1) > 0.07 && ziele.some((z) => gleich(p.map(([x, y]) => [x * mal, y * mal]), z))) return `Die Form passt, aber dein Bild ist zu ${mal > 1 ? 'klein' : 'groß'}. Prüf die Längen.`;
  if (a.lang < 0.93 * b.lang) return 'Es ist weniger gezeichnet als verlangt: Es fehlen Linien, oder sie sind zu kurz.';
  if (a.lang > 1.07 * b.lang) return 'Es ist mehr gezeichnet als verlangt: Es sind zu viele oder zu lange Linien.';
  return 'Insgesamt ist etwa so viel gezeichnet wie verlangt, aber die Form ist anders. Prüf die Winkel und die einzelnen Längen.';
}
/** Steht die verlangte Ausgabe da? Zahlen zählen nur ganz: „0 Euro“ steckt nicht in „10 Euro“, „50“ weder in „150“ noch in „-50“ (wie ausgabeDa bei Python). */
export function ausgabeDa(ist, soll) {
  const eng = (t) => t.replace(/\s+/g, ' ').replace(/−/g, '-').trim().toLowerCase(), a = eng(ist), t = eng(soll), ZAHL = /-?\d+(?:[.,]\d+)?/g, wert = (x) => +x.replace(',', '.');
  if (t.match(ZAHL)?.[0] === t) return (a.match(ZAHL) ?? []).some((z) => wert(z) === wert(t));
  // Text: Die Fundstelle darf am Anfang und Ende keine Zahl zerschneiden
  for (let i = a.indexOf(t); i >= 0; i = a.indexOf(t, i + 1)) if (!(/^\d/.test(t) && /(\d[.,]?|(^|\s)-)$/.test(a.slice(0, i))) && !(/\d$/.test(t) && /^[.,]?\d/.test(a.slice(i + t.length)))) return true;
  return false;
}
/** So heißt ein verlangter Baustein auf der Prüfkarte, und in dieser Gruppe liegt er */
const DINGE = { wiederhole: ['eine Zählschleife („wiederhole … mal“)', 'Ablauf'], 'zählschleife': ['eine Zählschleife („wiederhole … mal“)', 'Ablauf'], solange: ['der Block „wiederhole, solange …“', 'Ablauf'], bis: ['der Block „wiederhole … bis“', 'Ablauf'], immer: ['der Block „wiederhole für immer“', 'Ablauf'], falls: ['eine Verzweigung („falls …“)', 'Ablauf'], sonst: ['der Block „falls … dann … sonst“', 'Ablauf'], schleife: ['eine Schleife', 'Ablauf'], variable: ['ein Block, der eine Variable ändert („setze“ oder „ändere“)', 'Variablen'], frage: ['der Block „frage … und merke“', 'Text'], sage: ['der Block „sage“', 'Text'], und: ['der Block „und“', 'Rechnen'], oder: ['der Block „oder“', 'Rechnen'], nicht: ['der Block „nicht“', 'Rechnen'], 'fülle': ['der Block „fülle die Fläche“', 'Zeichnen'], zufall: ['der Block „Zufallszahl“', 'Rechnen'], eigene: ['ein eigener Block', 'Eigene'], 'berührt': ['die Frage „berührt …?“', 'Fühlen'], taste: ['die Abfrage einer Taste', 'Fühlen'], klick: ['der Block „wenn ich angeklickt werde“', 'Ablauf'], rand: ['der Block „pralle am Rand ab“', 'Bewegen'], abstand: ['der Block „Abstand zu …“', 'Fühlen'] };
const ohnePunktAmEnde = (t) => t.replace(/\.$/, '');
export function pruefe(s0, spec) {
  const s = voll(s0), sk = alleSkripte(s), out = [], da = new Set(), ja = (ok, gut, schlecht, mehr) => out.push({ ok, text: ok ? gut : schlecht, ...(ok ? {} : mehr) });
  for (const x of sk) { if (x.art !== 'start') da.add('#' + x.art); geh(x.k, (b) => da.add(b.a)); }
  // Ziele, die es nur in einer Welt gibt, dürfen in einer anderen nicht einfach wegfallen
  const braucht = spec.welt ?? (['beeren', 'steht', 'endwelt', 'welten'].some((k) => spec[k] !== undefined) ? 'kaefer' : spec.figur !== undefined || spec.farben !== undefined ? 'schildkroete' : spec.figuren !== undefined ? 'spiel' : undefined);
  if (braucht && s.welt !== braucht) return [{ ok: false, text: `Wähle oben die Welt „${WELTEN[braucht]}“.` }];
  const worte = (t) => (t ? t.split(/[,\n]\s*/).map((x) => x.trim().toLowerCase()).filter(Boolean) : []), hat = (n) => (NAMEN[n] ?? [n]).some((x) => da.has(x));
  const ding = (n) => DINGE[n] ?? [`der Block „${n}“`], Gross = (t) => t[0].toUpperCase() + t.slice(1);
  for (const n of worte(spec.enthaelt)) { const [was, gruppe] = ding(n); ja(hat(n), `${Gross(was)} kommt vor.`, `Es fehlt noch ${was}.${gruppe ? ` Zu finden unter „${gruppe}“.` : ''}`); }
  for (const n of worte(spec.ohne)) { const [was] = ding(n); ja(!hat(n), `${Gross(was)} kommt nicht vor.`, `Hier soll ${was} nicht vorkommen.`); }
  if (spec.hoechstens) { const n = zaehle(sk); ja(n > 0 && n <= +spec.hoechstens, `Das Programm kommt mit ${n} Blöcken aus.`, n ? `Das Programm hat ${n} Blöcke. Es geht mit höchstens ${spec.hoechstens}.` : 'Das Programm ist noch leer.'); }
  if (spec.figuren) ja(s.spiel.figuren.length >= +spec.figuren, `Es gibt ${s.spiel.figuren.length} Figuren.`, `Es fehlen Figuren, verlangt sind ${spec.figuren}.`);
  // Was sich nicht starten lässt, wird auch nicht ausgeführt
  const vor = vorab(s);
  if (vor) {
    const wo = s.welt === 'spiel' && !vor.leer && s.spiel.figuren.length > 1 ? `Figur „${s.spiel.figuren.find((f) => f.id === vor.figur)?.name}“: ` : '';
    const name = !vor.leer && blockName(vor.block), text = !name || vor.text.includes(`„${name}“`) ? vor.text : `Beim Block „${name}“: ${vor.text}`;
    const stelle = stelleVon(s, vor);
    if (!(vor.leer && out.some((r) => r.text === 'Das Programm ist noch leer.'))) out.push({ ok: false, text: wo + text, stelle: stelle && { ...stelle, text: wo + text, ...(vor.feld ? { feld: vor.feld } : {}) } });
    return out;
  }
  const laufe = (stand, ein = []) => {
    const l = new Lauf(stand).durch(ein), block = l.fehler?.block ?? (l.endlos ? l.haengt : null);
    let t = l.fehler ? l.fehler.message : l.endlos ? (l.haengt ? 'Die Schleife hört nie auf.' : 'Das Programm hört nicht auf.') : l.wartet ? 'Das Programm fragt öfter nach als erwartet.' : null;
    if (t && block) { const name = blockName(block); if (!t.includes(`„${name}“`)) t = `Beim Block „${name}“: ${t}`; }
    const stelle = block && stelleVon(l.s, { block });
    return [l, t, stelle ? { stelle: { ...stelle, text: t } } : {}];
  };
  const ziel = (stand, wo, karte) => {
    const [l, f, st] = laufe(stand), mehr = karte ? { karte } : {}; if (f) { ja(false, '', wo + f, { ...(st.stelle ? { stelle: { ...st.stelle, text: wo + f } } : {}), ...mehr }); return; }
    if (spec.beeren !== undefined) ja(l.k.beere.size === +spec.beeren, `${wo}Am Ende liegen die Beeren wie verlangt.`, `${wo}Am Ende liegen ${l.k.beere.size} Beeren in der Welt, verlangt sind ${spec.beeren}.`, mehr);
    if (spec.steht) { const [x, y] = spec.steht.split(/[,; ]+/).map(Number); ja(l.k.x + 1 === x && l.k.y + 1 === y, `${wo}Der Käfer steht am Ziel.`, `${wo}Der Käfer steht am Ende in Spalte ${l.k.x + 1}, Zeile ${l.k.y + 1}. Er soll in Spalte ${x}, Zeile ${y} stehen.`, mehr); }
    if (spec.endwelt) { const e = liesKarte(spec.endwelt.split('/')); ja([...e.beere].sort().join() === [...l.k.beere].sort().join(), `${wo}Die Beeren liegen an den richtigen Stellen.`, `${wo}Die Beeren liegen noch nicht so wie verlangt.`, mehr); }
  };
  if (s.welt === 'kaefer' && (spec.beeren !== undefined || spec.steht || spec.endwelt)) {
    const l = spec.welten ? spec.welten.split('\n') : [], mit = (k) => ({ ...s, kaefer: { ...s.kaefer, karte: k.split('/') } }), eigen = spec.karte && spec.karte !== s.kaefer.karte.join('/');
    ziel(spec.karte ? mit(spec.karte) : s, eigen ? 'Welt der Aufgabe: ' : '', eigen ? spec.karte.split('/') : undefined); l.forEach((k, i) => ziel(mit(k), `Andere Welt ${i + 1}: `, k.split('/')));
  }
  // Ob man links oder rechts herum dreht, ist freigestellt: auch das Spiegelbild zählt
  if (spec.figur && s.welt === 'schildkroete') { const [l, f, st] = laufe(s), soll = [false, true].map((sp) => logo(spec.figur, sp)), ok = !f && soll.some((z) => gleicheFigur(l.t, z)); ja(ok, 'Das Bild stimmt.', ok ? '' : f ?? bildUnterschied(l, soll), st); }
  if (spec.farben) { const [l, f, st] = laufe(s), n = new Set((l.t?.bild ?? []).map((x) => x.f)).size; ja(n >= +spec.farben, `Das Bild hat ${n} Farben.`, f ?? `Das Bild hat ${n} ${n === 1 ? 'Farbe' : 'Farben'}, verlangt sind ${spec.farben}.`, st); }
  if (spec.ausgabe !== undefined) { const ein = (spec.eingabe ?? '').split('\n').map((z) => z.split(/\s*[,;|]\s*/).filter(Boolean)); spec.ausgabe.split('\n').forEach((soll, i) => { const e = ein[i] ?? ein.at(-1) ?? [], [l, f, st] = laufe(s, e), zu = e.length ? ` bei der Eingabe ${e.join(', ')}` : '', ist = l.aus.join(' '); ja(!f && ausgabeDa(ist, soll), `Die Antwort „${soll.trim()}“${zu} stimmt.`, f ? `${ohnePunktAmEnde(f)}${zu}.` : `Erwartet wird „${soll.trim()}“${zu}, gesagt wurde: ${ist || 'nichts'}`, st); }); }
  if (!out.length) { const [, f, st] = laufe(s); ja(!f, 'Das Programm läuft ohne Fehler durch.', f, st); }
  // Bei Spielen wird nichts ausgeführt: nicht so tun, als wäre das Spiel geprüft
  if (s.welt === 'spiel' && spec.ausgabe === undefined && out.every((r) => r.ok)) out.push({ ok: true, art: 'hinweis', text: 'Geprüft ist nur, ob alles Verlangte da ist. Ob das Spiel richtig läuft, probierst du mit „Start“ aus.' });
  return out;
}

// ---------------------------------------------------------------- Python
const RESERVIERT = new Set('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield True False None print input int float str range round world move turnLeft turnRight putBerry removeBerry onBerry treeFront treeLeft treeRight mushroomFront forward back backward left right goto penup pendown pencolor fillcolor color pensize width dot begin_fill end_fill hideturtle showturtle speed circle home clear reset stamp write heading position xcor ycor shape bgcolor sleep randint i j k'.split(' '));
export const pyName = (n) => { let x = String(n).trim().replace(/[^\p{L}\p{N}_]+/gu, '_').replace(/^(\d)/, '_$1') || 'x'; if (RESERVIERT.has(x)) x += '_'; return x; };
/*[b-python*/
/** Programm als Python-Text, für ein Spiel null */
export function bloeckeAlsPython(s0) {
  const s = voll(s0); if (s.welt === 'spiel') return null;
  const sk = s[s.welt].skripte, imp = new Set(), P = { oder: 1, und: 2, nicht: 3, vgl: 4, plus: 5, mal: 6, atom: 9 };
  const text = (x) => JSON.stringify(String(x)), lit = (x, leerZahl) => { const n = tausender(x) ? NaN : alsZahl(x ?? ''); return Number.isNaN(n) ? (x === '' || x === undefined ? (leerZahl ? '0' : '""') : text(x)) : String(n); };
  const e = (x, mind = 0, zahl = false) => { if (!istBlock(x)) return lit(x, zahl); const [t, p] = ausdruck(x); return p < mind ? `(${t})` : t; };
  const b = (x, mind = 0) => (istBlock(x) ? e(x, mind) : 'False');
  const alsText = (x) => (istBlock(x) ? (x.a === 'verbinde' ? e(x, P.plus) : `str(${e(x)})`) : text(zeige(x ?? '')));
  // Ein Parameter darf in Python nicht wie eine Variable heißen, sonst verdeckt er sie oder „global“ scheitert
  const vars = new Set(s.variablen.map(pyName)), parName = (n) => { let x = pyName(n); while (vars.has(x)) x += '_'; return x; };
  const nutzt = (l, v) => { let j = false; geh(l, (x) => { if ((x.a === 'var' && x.n === v) || x.w?.v === v) j = true; }); return j; }, defs = sk.filter((x) => x.art === 'def'), starts = sk.filter((x) => x.art === 'start').flatMap((x) => x.k);
  // Variablen, die vor ihrer ersten Zuweisung gebraucht werden, starten wie in den Blöcken mit 0
  const anfang = s.variablen.filter((v) => { for (const x of starts) { if (['setze', 'frage'].includes(x.a) && x.w?.v === v && !nutzt([x.w.n, x.w.t], v)) return false; let ruft = false; geh([x], (y) => { if (y.a === 'ruf') ruft = true; }); if (nutzt([x], v) || (ruft && defs.some((d) => nutzt(d.k, v)))) return true; } return false; });
  // Wo kann eine Kommazahl (krumm), ein Text (txt) oder eine Zahl (zahlig) stecken? Variablen nach Namen, Parameter als „Block|Name“. wo: Block, der gerade übersetzt wird
  const krumm = new Set(), txt = new Set(), zahlig = new Set(anfang); let wo = '';
  const komma = (x, d) => (!istBlock(x) ? !!(alsZahl(x ?? '') % 1) : x.a === 'var' ? krumm.has(x.n) : x.a === 'par' ? krumm.has(d + '|' + x.n) : x.a === 'rechne' && (x.w?.o === ':' || komma(x.w?.a, d) || komma(x.w?.b, d)));
  const textig = (x, d) => (!istBlock(x) ? x !== '' && x !== undefined && Number.isNaN(alsZahl(x)) : x.a === 'verbinde' || (x.a === 'var' && txt.has(x.n)) || (x.a === 'par' && txt.has(d + '|' + x.n)));
  const zahlt = (x, d) => (!istBlock(x) ? !Number.isNaN(alsZahl(x ?? '')) : x.a === 'var' ? zahlig.has(x.n) : x.a === 'par' ? zahlig.has(d + '|' + x.n) : x.a === 'rechne' || x.a === 'zufall');
  for (let neues = true; neues;) {
    neues = false; const dazu = (menge, k) => { if (!menge.has(k)) { menge.add(k); neues = true; } }, pruef = (x, d, k) => { if (komma(x, d)) dazu(krumm, k); if (textig(x, d)) dazu(txt, k); if (zahlt(x, d)) dazu(zahlig, k); };
    for (const x of sk) { const d = x.art === 'def' ? x.name : ''; geh(x.k, (y) => {
      const w = y.w ?? {};
      if (y.a === 'setze') pruef(w.n, d, w.v); else if (y.a === 'aendere') { dazu(zahlig, w.v); if (komma(w.n, d)) dazu(krumm, w.v); }
      else if (y.a === 'frage') { if (w.x === 'Kommazahl') dazu(krumm, w.v); dazu(w.x === 'Text' ? txt : zahlig, w.v); }
      else if (y.a === 'ruf') sk.find((z) => z.art === 'def' && z.name === y.n)?.p?.forEach((n, i) => pruef(w['p' + i], d, y.n + '|' + n));
    }); }
  }
  /** Die Blöcke vergleichen Text und Zahl als Zahlen, Python nur Gleiches mit Gleichem */
  function vergleich(w) {
    const o = { '=': '==', '≠': '!=', '≤': '<=', '≥': '>=' }[w.o] ?? w.o, links = textig(w.a, wo), rechts = textig(w.b, wo); let l = e(w.a, P.plus), r = e(w.b, P.plus);
    if (links !== rechts) {
      if (o === '==' || o === '!=') { const [y, z] = links ? [w.a, w.b] : [w.b, w.a], t = istBlock(z) ? `str(${e(z)})` : text(String(z ?? '').trim()), u = istBlock(y) && zahlt(y, wo) ? `str(${e(y)})` : e(y, P.plus); [l, r] = links ? [u, t] : [t, u]; }
      else if (links && istBlock(w.a)) l = `float(${e(w.a)})`; else if (rechts && istBlock(w.b)) r = `float(${e(w.b)})`;
    }
    return [`${l} ${o} ${r}`, P.vgl];
  }
  function ausdruck(x) {
    const w = x.w ?? {};
    switch (x.a) {
      case 'var': return [pyName(x.n), P.atom]; case 'par': return [parName(x.n), P.atom];
      case 'nicht': return [`not ${b(w.a, P.nicht)}`, P.nicht]; case 'und': return [`${b(w.a, P.und)} and ${b(w.b, P.und + 1)}`, P.und]; case 'oder': return [`${b(w.a, P.oder)} or ${b(w.b, P.oder + 1)}`, P.oder];
      case 'vergleich': return vergleich(w);
      case 'rechne': { const o = { '+': '+', '−': '-', '·': '*', ':': '/', 'geteilt ohne Rest': '//', 'Rest von': '%' }[w.o], p = '+-'.includes(o) ? P.plus : P.mal; return [`${e(w.a, p, true)} ${o} ${e(w.b, p + 1, true)}`, p]; }
      case 'verbinde': return [`${alsText(w.a)} + ${alsText(w.b)}`, P.plus];
      case 'zufall': imp.add('random'); return [`randint(${e(w.a, 0, true)}, ${e(w.b, 0, true)})`, P.atom];
      default: return [{ baumvorn: 'treeFront()', baumlinks: 'treeLeft()', baumrechts: 'treeRight()', pilzvorn: 'mushroomFront()', aufbeere: 'onBerry()' }[x.a], P.atom];
    }
  }
  const ohneVariable = (was) => `Im Block „${was}“ ist noch keine Variable gewählt.`;
  const ein = '    ', block = (l, z, tiefe) => (l?.length ? l.flatMap((x) => befehl(x, z, tiefe)) : [z + 'pass']);
  function befehl(x, z, tiefe) {
    const w = x.w ?? {}, n = (f) => e(w[f], 0, true), rufe = (f, ...p) => [`${z}${f}(${p.join(', ')})`];
    switch (x.a) {
      // range() braucht eine ganze Zahl; die Blöcke runden kaufmännisch
      case 'wdh': { const fest = istBlock(w.n) ? NaN : alsZahl(w.n ?? ''), g = !Number.isNaN(fest) ? String(Math.round(fest)) : textig(w.n, wo) ? `int(${n('n')})` : komma(w.n, wo) ? `int(${e(w.n, P.plus, true)} + 0.5)` : n('n'); return [`${z}for ${'ijk'[tiefe] ?? 'i' + tiefe} in range(${g}):`, ...block(x.k, z + ein, tiefe + 1)]; }
      case 'solange': return [`${z}while ${b(w.b)}:`, ...block(x.k, z + ein, tiefe)]; case 'immer': return [`${z}while True:`, ...block(x.k, z + ein, tiefe)];
      case 'bis': return [`${z}while True:`, ...(x.k.length ? block(x.k, z + ein, tiefe) : []), `${z + ein}if ${b(w.b)}:`, `${z + ein + ein}break`];
      case 'falls': return [`${z}if ${b(w.b)}:`, ...block(x.k, z + ein, tiefe)];
      case 'sonst': { const r = [`${z}if ${b(w.b)}:`, ...block(x.k, z + ein, tiefe)], k = x.k2; if (k.length === 1 && ['falls', 'sonst'].includes(k[0].a)) { const [kopf, ...rest] = befehl(k[0], z, tiefe); return [...r, kopf.replace(/^(\s*)if/, '$1elif'), ...rest]; } return [...r, `${z}else:`, ...block(k, z + ein, tiefe)]; }
      case 'warte': imp.add('time'); return rufe('sleep', n('n'));
      case 'ruf': return rufe(pyName(x.n), ...(sk.find((d) => d.art === 'def' && d.name === x.n)?.p ?? []).map((_, i) => e(w['p' + i], 0, true)));
      case 'setze': return w.v ? [`${z}${pyName(w.v)} = ${e(w.n)}`] : [`${z}pass  # ${ohneVariable('setze … auf')}`]; case 'aendere': if (!w.v) return [`${z}pass  # ${ohneVariable('ändere … um')}`]; else { const m = alsZahl(istBlock(w.n) ? NaN : w.n); return [m < 0 ? `${z}${pyName(w.v)} -= ${-m}` : `${z}${pyName(w.v)} += ${n('n')}`]; }
      case 'sage': return rufe('print', e(w.t)); case 'frage': { const f = `input(${istBlock(w.t) ? alsText(w.t) : text(String(w.t ?? '') + ' ')})`; if (!w.v) return [`${z}${f}  # ${ohneVariable('frage … und merke')}`]; return [`${z}${pyName(w.v)} = ${w.x === 'Text' ? f : `${w.x === 'Kommazahl' ? 'float' : 'int'}(${f})`}`]; }
      case 'tvor': return rufe('forward', n('n')); case 'tzurueck': return rufe('back', n('n')); case 'trechts': return rufe('right', n('n')); case 'tlinks': return rufe('left', n('n')); case 'tzu': return rufe('goto', n('x'), n('y'));
      case 'farbe': return rufe('color', text(PYFARBE[w.f] ?? 'black')); case 'breite': return rufe('pensize', n('n')); case 'punkt': return rufe('dot', n('n')); case 'fuelle': return [`${z}begin_fill()`, ...(x.k.length ? block(x.k, z, tiefe) : []), `${z}end_fill()`];
      default: return rufe({ vor: 'move', links: 'turnLeft', rechts: 'turnRight', aufheben: 'removeBerry', ablegen: 'putBerry', hoch: 'penup', runter: 'pendown' }[x.a]);
    }
  }
  const teile = [];
  for (const d of defs) { wo = d.name; const g = s.variablen.filter((v) => { let j = false; geh(d.k, (x) => { if (['setze', 'aendere', 'frage'].includes(x.a) && x.w?.v === v) j = true; }); return j; }); teile.push([`def ${pyName(d.name)}(${(d.p ?? []).map(parName).join(', ')}):`, ...(g.length ? [`${ein}global ${g.map(pyName).join(', ')}`] : []), ...block(d.k, ein, 0), ''].join('\n')); }
  wo = '';
  const haupt = starts.flatMap((x) => befehl(x, '', 0));
  return [[imp.has('random') && 'from random import randint', imp.has('time') && 'from time import sleep', s.welt === 'schildkroete' && 'from turtle import *'].filter(Boolean).join('\n'), s.welt === 'kaefer' && `world("""\n${s.kaefer.karte.map((z) => z.replace(/ +$/, (r) => r)).join('\n')}\n""")`, ...teile, [...anfang.map((v) => `${pyName(v)} = 0`), ...haupt].join('\n')].filter(Boolean).join('\n\n').replace(/\n{4,}/g, '\n\n\n') + '\n';
}
/*]*/
