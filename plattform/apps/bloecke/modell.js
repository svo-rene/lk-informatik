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
export function neu(art, s) { const b = { a: art }, d = BLOECKE[art]; for (const f of [...stuecke(d.t), ...stuecke(d.fuss ?? '')].filter((x) => x.f)) { const w = f.art === 'v' ? s?.variablen[0] ?? '' : f.art === 'figur' || f.art === 'ziel' ? s?.spiel.figuren.find((x) => x.id !== s.spiel.offen)?.name ?? 'Rand' : f.art === 'bild' ? 'ball' : f.vor; if (w !== '') (b.w ??= {})[f.f] = w; } if (d.k) b.k = []; if (d.k === 2) b.k2 = []; return b; }
/** Jeden Block besuchen, auch die in Feldern */
export function geh(l, f) { for (const b of l ?? []) { if (!istBlock(b)) continue; f(b); geh(Object.values(b.w ?? {}), f); geh(b.k, f); geh(b.k2, f); } }
export const zaehle = (sk) => { let n = 0; for (const s of sk) geh(s.k, (b) => { if (form(b) === 'befehl') n++; }); return n; };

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
export class Fehler extends Error { constructor(text, block) { super(text); this.block = block; } }
export const alsZahl = (x) => (typeof x === 'number' ? x : /^\s*[-−+]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(String(x)) ? +String(x).trim().replace('−', '-').replace(',', '.') : NaN);
export const zeige = (x) => (typeof x === 'number' ? String(+x.toFixed(10)).replace('.', ',') : x === true ? 'wahr' : x === false ? 'falsch' : String(x));
const rad = (g) => (g * Math.PI) / 180, rund = (x) => +x.toFixed(9);
export const BREITE = 480, HOEHE = 360;
export const HALB = { ball: 20, mauer: 30, schlaeger: [42, 9], muenze: 18, stern: 22, apfel: 20 };
const halb = (f) => { const m = HALB[f.bild] ?? 25, [x, y] = Array.isArray(m) ? m : [m, m]; return [x * f.g / 100, y * f.g / 100]; };

/**
 * Ein Programmlauf. Die Skripte sind Generatoren und melden: { s: Block } vor jedem Befehl, { b } am Ende eines
 * Schleifendurchlaufs, { w: Sekunden } beim Warten, { f: Text } bei einer Frage (die Antwort kommt mit next).
 */
export class Lauf {
  constructor(s, { zufall = Math.random } = {}) {
    this.s = voll(s); this.zufall = zufall; this.vars = Object.fromEntries(this.s.variablen.map((v) => [v, 0])); this.aus = []; this.faeden = []; this.tasten = new Set(); this.beendet = false; this.fehler = null;
    if (s.welt === 'kaefer') this.k = liesKarte(this.s.kaefer.karte);
    if (s.welt === 'schildkroete') this.t = { x: 0, y: 0, r: 0, unten: true, farbe: 'schwarz', breite: 2, bild: [], fuell: null };
    if (s.welt === 'spiel') this.figuren = this.s.spiel.figuren.map((f) => ({ ...f, da: f.da !== false, sag: '' }));
  }
  starte(art = 'start', wert) {
    const l = this.s.welt === 'spiel' ? this.figuren : [null];
    for (const f of l) for (const sk of f ? f.skripte : this.s[this.s.welt].skripte) if (sk.art === art && (art === 'taste' ? sk.w?.t === wert : art === 'klick' ? f.id === wert : true) && !this.faeden.some((x) => x.sk === sk && !x.fertig)) this.faeden.push({ sk, f, gen: this.folge(sk.k, f, {}), bis: 0 });
    this.faeden = this.faeden.filter((x) => !x.fertig || x.sk.art === 'start');
  }
  // -------- Werte
  zahl(x, f, p, b) { const v = this.wert(x, f, p, b), n = alsZahl(v); if (Number.isNaN(n)) throw new Fehler(v === '' || v === undefined ? 'Hier fehlt eine Zahl.' : `„${zeige(v)}“ ist keine Zahl.`, b); return n; }
  wahr(x, f, p, b) { if (!istBlock(x)) throw new Fehler('Hier fehlt eine Bedingung.', b); return this.wert(x, f, p, b); }
  ziel(n, b) { const z = this.figuren.find((x) => x.name === n); if (!z) throw new Fehler(`Die Figur „${n}“ gibt es nicht.`, b); return z; }
  wert(x, f, p, b) {
    if (!istBlock(x)) { const n = alsZahl(x); return Number.isNaN(n) ? x ?? '' : n; }
    const w = x.w ?? {}, k = this.k, Z = (n) => this.zahl(w[n], f, p, x), vor = (dreh) => { const [dx, dy] = RICHTUNG[(k.d + dreh + 4) % 4]; return `${k.x + dx},${k.y + dy}`; };
    switch (x.a) {
      case 'var': return this.vars[x.n] ?? 0;
      case 'par': if (!(x.n in p)) throw new Fehler(`„${x.n}“ gibt es nur im Block, der ihn mitbringt.`, x); return p[x.n];
      case 'baumvorn': return k.baum.has(vor(0)); case 'baumlinks': return k.baum.has(vor(1)); case 'baumrechts': return k.baum.has(vor(-1)); case 'pilzvorn': return k.pilz.has(vor(0)); case 'aufbeere': return k.beere.has(`${k.x},${k.y}`);
      case 'xpos': return rund(f.x); case 'ypos': return rund(f.y); case 'taste': return this.tasten.has(w.t);
      case 'abstand': { const z = this.ziel(w.f, x); return rund(Math.hypot(z.x - f.x, z.y - f.y)); }
      case 'beruehrt': { const [hx, hy] = halb(f); if (!f.da) return false; if (w.f === 'Rand') return f.x - hx <= -BREITE / 2 || f.x + hx >= BREITE / 2 || f.y - hy <= -HOEHE / 2 || f.y + hy >= HOEHE / 2; const z = this.ziel(w.f, x), [zx, zy] = halb(z); return z.da && Math.abs(z.x - f.x) < hx + zx && Math.abs(z.y - f.y) < hy + zy; }
      case 'nicht': return !this.wahr(w.a, f, p, x); case 'und': return this.wahr(w.a, f, p, x) && this.wahr(w.b, f, p, x); case 'oder': return this.wahr(w.a, f, p, x) || this.wahr(w.b, f, p, x);
      case 'zufall': { const [u, o] = [Z('a'), Z('b')].sort((m, n) => m - n); return Math.floor(this.zufall() * (Math.floor(o) - Math.ceil(u) + 1)) + Math.ceil(u); }
      case 'verbinde': return zeige(this.wert(w.a, f, p, x)) + zeige(this.wert(w.b, f, p, x));
      case 'rechne': { const m = Z('a'), n = Z('b'); if (!n && [':', 'geteilt ohne Rest', 'Rest von'].includes(w.o)) throw new Fehler('Durch 0 kann man nicht teilen.', x); return rund({ '+': m + n, '−': m - n, '·': m * n, ':': m / n, 'geteilt ohne Rest': Math.floor(m / n), 'Rest von': m - n * Math.floor(m / n) }[w.o]); }
      case 'vergleich': { let m = this.wert(w.a, f, p, x), n = this.wert(w.b, f, p, x); const u = alsZahl(m), v = alsZahl(n); if (!Number.isNaN(u) && !Number.isNaN(v)) [m, n] = [u, v]; else [m, n] = [zeige(m), zeige(n)]; return { '=': m === n, '≠': m !== n, '<': m < n, '>': m > n, '≤': m <= n, '≥': m >= n }[w.o]; }
      default: throw new Fehler('Diesen Block kenne ich nicht.', x);
    }
  }
  // -------- Befehle
  *folge(l, f, p) { for (const b of l) { if (this.beendet) return; yield { s: b, p }; yield* this.tu(b, f, p); } }
  *tu(b, f, p) {
    const w = b.w ?? {}, k = this.k, t = this.t, Z = (n) => this.zahl(w[n], f, p, b), W = () => this.wahr(w.b, f, p, b);
    switch (b.a) {
      case 'wdh': { const n = Math.round(Z('n')); for (let i = 0; i < n; i++) { yield* this.folge(b.k, f, p); yield { b }; } return; }
      case 'solange': while (W()) { yield* this.folge(b.k, f, p); yield { b }; yield { s: b, p }; } return;
      case 'bis': do { yield* this.folge(b.k, f, p); yield { b }; yield { s: b, p }; } while (!W()); return;
      case 'immer': for (;;) { yield* this.folge(b.k, f, p); if (this.beendet) return; yield { b }; }
      case 'falls': if (W()) yield* this.folge(b.k, f, p); return;
      case 'sonst': yield* this.folge(W() ? b.k : b.k2, f, p); return;
      case 'warte': yield { w: Math.max(0, Z('n')) }; return;
      case 'ende': this.beendet = true; return;
      case 'ruf': { const d = (f ? f.skripte : this.s[this.s.welt].skripte).find((x) => x.art === 'def' && x.name === b.n); if (!d) throw new Fehler(`Den Block „${b.n}“ gibt es nicht mehr.`, b); this.tiefe = (this.tiefe ?? 0) + 1; if (this.tiefe > 500) throw new Fehler(`„${b.n}“ ruft sich immer wieder selbst auf.`, b); yield* this.folge(d.k, f, Object.fromEntries((d.p ?? []).map((n, i) => [n, this.wert(w['p' + i], f, p, b)]))); this.tiefe--; return; }
      case 'setze': this.vars[this.name(w.v, b)] = this.wert(w.n, f, p, b); return;
      case 'aendere': { const n = this.name(w.v, b), alt = alsZahl(this.vars[n] ?? 0); if (Number.isNaN(alt)) throw new Fehler(`In „${n}“ steht keine Zahl.`, b); this.vars[n] = rund(alt + Z('n')); return; }
      case 'sage': { const x = zeige(this.wert(w.t, f, p, b)); if (f) { f.sag = x; } this.aus.push(x); return; }
      case 'frage': { const n = this.name(w.v, b); let x = yield { f: zeige(this.wert(w.t, f, p, b)) }; if (w.x !== 'Text') { const z = alsZahl(x); if (Number.isNaN(z)) throw new Fehler(`„${x}“ ist keine Zahl.`, b); if (w.x === 'ganze Zahl' && !Number.isInteger(z)) throw new Fehler(`„${x}“ ist keine ganze Zahl.`, b); x = z; } this.vars[n] = x; return; }
      // Käfer
      case 'links': k.d = (k.d + 1) % 4; return; case 'rechts': k.d = (k.d + 3) % 4; return;
      case 'vor': { const [dx, dy] = RICHTUNG[k.d], x = k.x + dx, y = k.y + dy, n = `${x},${y}`, drin = (i, j) => i >= 0 && j >= 0 && i < k.b && j < k.h; if (!drin(x, y)) throw new Fehler('Der Käfer steht am Rand der Welt.', b); if (k.baum.has(n)) throw new Fehler('Der Käfer ist gegen einen Baum gelaufen.', b); if (k.pilz.has(n)) { const z = `${x + dx},${y + dy}`; if (!drin(x + dx, y + dy) || k.baum.has(z) || k.pilz.has(z)) throw new Fehler('Der Pilz lässt sich nicht weiterschieben.', b); k.pilz.delete(n); k.pilz.add(z); } k.x = x; k.y = y; return; }
      case 'aufheben': if (!k.beere.delete(`${k.x},${k.y}`)) throw new Fehler('Hier liegt keine Beere.', b); return;
      case 'ablegen': { const n = `${k.x},${k.y}`; if (k.beere.has(n)) throw new Fehler('Hier liegt schon eine Beere.', b); k.beere.add(n); return; }
      // Schildkröte: 0° ist rechts, links herum positiv
      case 'tvor': case 'tzurueck': { const n = Z('n') * (b.a === 'tvor' ? 1 : -1); this.zieh(t.x + n * Math.cos(rad(t.r)), t.y + n * Math.sin(rad(t.r))); return; }
      case 'tzu': this.zieh(Z('x'), Z('y')); return;
      case 'trechts': t.r = rund((((t.r - Z('n')) % 360) + 360) % 360); return; case 'tlinks': t.r = rund((((t.r + Z('n')) % 360) + 360) % 360); return;
      case 'hoch': t.unten = false; return; case 'runter': t.unten = true; return;
      case 'farbe': t.farbe = w.f; return; case 'breite': t.breite = Math.max(0.5, Z('n')); return;
      case 'punkt': t.bild.push({ punkt: [t.x, t.y], d: Math.max(0, Z('n')), f: t.farbe }); return;
      case 'fuelle': { const alt = t.fuell, wo = t.bild.length, e = (t.fuell = [[t.x, t.y]]); yield* this.folge(b.k, f, p); t.fuell = alt; if (e.length > 2) t.bild.splice(wo, 0, { flaeche: e, f: t.farbe }); return; }
      // Spielfiguren
      case 'sgehe': { const n = Z('n'); f.x = rund(f.x + n * Math.cos(rad(f.r))); f.y = rund(f.y + n * Math.sin(rad(f.r))); return; }
      case 'sdreh': f.r = rund((((f.r + Z('n')) % 360) + 360) % 360); return; case 'srichtung': f.r = rund(((Z('n') % 360) + 360) % 360); return;
      case 'szu': f.x = Z('x'); f.y = Z('y'); return; case 'sx': f.x = rund(f.x + Z('n')); return; case 'sy': f.y = rund(f.y + Z('n')); return;
      case 'szeige': { const z = this.ziel(w.f, b); if (z.x !== f.x || z.y !== f.y) f.r = rund((Math.atan2(z.y - f.y, z.x - f.x) * 180 / Math.PI + 360) % 360); return; }
      case 'sprall': { const [hx, hy] = halb(f), rx = BREITE / 2 - hx, ry = HOEHE / 2 - hy, c = Math.cos(rad(f.r)), s = Math.sin(rad(f.r)); if ((f.x >= rx && c > 0) || (f.x <= -rx && c < 0)) f.r = rund((540 - f.r) % 360); if ((f.y >= ry && s > 0) || (f.y <= -ry && s < 0)) f.r = rund((360 - f.r) % 360); f.x = Math.min(rx, Math.max(-rx, f.x)); f.y = Math.min(ry, Math.max(-ry, f.y)); return; }
      case 'sda': f.da = true; return; case 'sweg': f.da = false; return; case 'sgross': f.g = Math.min(500, Math.max(5, Z('n'))); return; case 'sbild': f.bild = w.f; return;
      default: throw new Fehler('Diesen Block gibt es in dieser Welt nicht.', b);
    }
  }
  name(v, b) { if (!v) throw new Fehler('Lege zuerst eine Variable an.', b); return v; }
  zieh(x, y) { const t = this.t; x = rund(x); y = rund(y); if (t.unten && (x !== t.x || y !== t.y)) t.bild.push({ von: [t.x, t.y], nach: [x, y], f: t.farbe, b: t.breite }); t.x = x; t.y = y; t.fuell?.push([x, y]); }
  /** Einen Faden weiterlaufen lassen. antwort beantwortet eine offene Frage. */
  weiter(faden, antwort) { try { const r = faden.gen.next(antwort); if (r.done) { faden.fertig = true; return null; } if (r.value.s) faden.block = r.value.s; return r.value; } catch (e) { faden.fertig = true; if (!(e instanceof Fehler)) throw e; this.fehler = e; this.beendet = true; return null; } }
  /** Ein Bild im Spiel: jeder Faden läuft bis zum Ende seines Schleifendurchlaufs. frage(text) → Antwort oder null, solange sie aussteht */
  bild(jetzt, frage = () => '') {
    for (const x of [...this.faeden]) {
      if (x.fertig || x.bis > jetzt || this.beendet) continue;
      let ein = x.antwort; x.antwort = undefined;
      if (x.frage !== undefined) { ein = frage(x.frage); if (ein === null) continue; x.frage = undefined; }
      for (let n = 0; n < 3000; n++) { const r = this.weiter(x, ein); ein = undefined; if (!r || r.b || this.beendet) break; if (r.w !== undefined) { x.bis = jetzt + r.w * 1000; break; } if (r.f !== undefined) { x.frage = r.f; break; } }
    }
    return !this.beendet && this.faeden.some((x) => !x.fertig);
  }
  /** Alles auf einmal, zum Prüfen */
  durch(eingaben = [], grenze = 200000) {
    this.starte(); const x = this.faeden[0]; let ein, n = 0; const e = [...eingaben];
    while (x && !x.fertig) { if (++n > grenze) { this.endlos = true; break; } const r = this.weiter(x, ein); ein = undefined; if (r?.f !== undefined) { if (!e.length) { this.wartet = true; break; } ein = e.shift(); } }
    return this;
  }
}

// ---------------------------------------------------------------- Prüfen
export const NAMEN = { wiederhole: ['wdh'], 'zählschleife': ['wdh'], solange: ['solange'], bis: ['bis'], immer: ['immer'], falls: ['falls', 'sonst'], sonst: ['sonst'], schleife: ['wdh', 'solange', 'bis', 'immer'], variable: ['setze', 'aendere'], frage: ['frage'], sage: ['sage'], und: ['und'], oder: ['oder'], nicht: ['nicht'], 'fülle': ['fuelle'], zufall: ['zufall'], eigene: ['ruf'], 'berührt': ['beruehrt'], taste: ['taste', '#taste'], klick: ['#klick'], rand: ['sprall'], abstand: ['abstand'] };
/** Kleine Schreibweise für Figuren: „wdh 4 [vor 100 rechts 90]“ */
export function logo(text) {
  const t = text.replace(/([[\]])/g, ' $1 ').trim().split(/\s+/), W = { vor: 'tvor', 'zurück': 'tzurueck', rechts: 'trechts', links: 'tlinks' };
  const lies = () => { const l = []; while (t.length && t[0] !== ']') { const x = t.shift(); if (x === 'wdh') { const n = t.shift(); t.shift(); l.push({ a: 'wdh', w: { n }, k: lies() }); t.shift(); } else l.push(W[x] ? { a: W[x], w: { n: t.shift() } } : { a: x }); } return l; };
  return new Lauf({ welt: 'schildkroete', schildkroete: { skripte: [{ art: 'start', k: lies() }] } }).durch().t;
}
function punkte(t) { const l = []; for (const s of t.bild) if (s.von) { const n = Math.max(1, Math.round(Math.hypot(s.nach[0] - s.von[0], s.nach[1] - s.von[1]) / 2)); for (let i = 0; i <= n; i++) l.push([s.von[0] + (s.nach[0] - s.von[0]) * i / n, s.von[1] + (s.nach[1] - s.von[1]) * i / n]); } const x = Math.min(...l.map((p) => p[0])), y = Math.min(...l.map((p) => p[1])); return l.map((p) => [p[0] - x, p[1] - y]); }
/** Gleiche Linien, egal wo sie liegen und in welcher Reihenfolge sie entstanden sind */
export function gleicheFigur(m, n) { const p = punkte(m), q = punkte(n), nah = (u, v) => { const g = new Set(v.map(([x, y]) => Math.round(x / 3) + ',' + Math.round(y / 3))); return u.every(([x, y]) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (g.has(Math.round(x / 3) + i + ',' + (Math.round(y / 3) + j))) return true; return false; }); }; return p.length > 0 && nah(p, q) && nah(q, p); }
export function pruefe(s0, spec) {
  const s = voll(s0), sk = alleSkripte(s), out = [], da = new Set(), ja = (ok, gut, schlecht) => out.push({ ok, text: ok ? gut : schlecht });
  for (const x of sk) { if (x.art !== 'start') da.add('#' + x.art); geh(x.k, (b) => da.add(b.a)); }
  if (spec.welt && s.welt !== spec.welt) return [{ ok: false, text: `Wähle oben die Welt „${WELTEN[spec.welt]}“.` }];
  const worte = (t) => (t ? t.split(/[,\n]\s*/).map((x) => x.trim().toLowerCase()).filter(Boolean) : []), hat = (n) => (NAMEN[n] ?? [n]).some((x) => da.has(x));
  for (const n of worte(spec.enthaelt)) ja(hat(n), `Der Block „${n}“ kommt vor.`, `Der Block „${n}“ kommt noch nicht vor.`);
  for (const n of worte(spec.ohne)) ja(!hat(n), `Der Block „${n}“ kommt nicht vor.`, `Der Block „${n}“ soll hier nicht vorkommen.`);
  if (spec.hoechstens) { const n = zaehle(sk); ja(n > 0 && n <= +spec.hoechstens, `Das Programm kommt mit ${n} Blöcken aus.`, n ? `Das Programm hat ${n} Blöcke. Es geht mit höchstens ${spec.hoechstens}.` : 'Das Programm ist noch leer.'); }
  if (spec.figuren) ja(s.spiel.figuren.length >= +spec.figuren, `Es gibt ${s.spiel.figuren.length} Figuren.`, `Es fehlen Figuren, verlangt sind ${spec.figuren}.`);
  const laufe = (stand, ein = []) => { const l = new Lauf(stand).durch(ein); return [l, l.fehler ? l.fehler.message : l.endlos ? 'Das Programm hört nicht auf.' : l.wartet ? 'Das Programm fragt öfter nach als erwartet.' : null]; };
  const ziel = (stand, wo) => {
    const [l, f] = laufe(stand); if (f) { ja(false, '', wo + f); return; }
    if (spec.beeren !== undefined) ja(l.k.beere.size === +spec.beeren, `${wo}Am Ende liegen die Beeren wie verlangt.`, `${wo}Am Ende liegen ${l.k.beere.size} Beeren in der Welt, verlangt sind ${spec.beeren}.`);
    if (spec.steht) { const [x, y] = spec.steht.split(/[,; ]+/).map(Number); ja(l.k.x + 1 === x && l.k.y + 1 === y, `${wo}Der Käfer steht am Ziel.`, `${wo}Der Käfer steht am Ende in Spalte ${l.k.x + 1}, Zeile ${l.k.y + 1}. Er soll in Spalte ${x}, Zeile ${y} stehen.`); }
    if (spec.endwelt) { const e = liesKarte(spec.endwelt.split('/')); ja([...e.beere].sort().join() === [...l.k.beere].sort().join(), `${wo}Die Beeren liegen an den richtigen Stellen.`, `${wo}Die Beeren liegen noch nicht so wie verlangt.`); }
  };
  if (s.welt === 'kaefer' && (spec.beeren !== undefined || spec.steht || spec.endwelt)) { const l = spec.welten ? spec.welten.split('\n') : []; ziel(spec.karte ? { ...s, kaefer: { ...s.kaefer, karte: spec.karte.split('/') } } : s, ''); l.forEach((k, i) => ziel({ ...s, kaefer: { ...s.kaefer, karte: k.split('/') } }, `Andere Welt ${i + 1}: `)); }
  if (spec.figur && s.welt === 'schildkroete') { const [l, f] = laufe(s); ja(!f && gleicheFigur(l.t, logo(spec.figur)), 'Das Bild stimmt.', f ?? (l.t.bild.length ? 'Das Bild sieht noch anders aus als verlangt.' : 'Es ist noch nichts gezeichnet.')); }
  if (spec.farben) { const [l] = laufe(s), n = new Set((l.t?.bild ?? []).map((x) => x.f)).size; ja(n >= +spec.farben, `Das Bild hat ${n} Farben.`, `Das Bild hat ${n} ${n === 1 ? 'Farbe' : 'Farben'}, verlangt sind ${spec.farben}.`); }
  if (spec.ausgabe !== undefined) { const ein = (spec.eingabe ?? '').split('\n').map((z) => z.split(/\s*[,;|]\s*/).filter(Boolean)); spec.ausgabe.split('\n').forEach((soll, i) => { const e = ein[i] ?? ein.at(-1) ?? [], [l, f] = laufe(s, e), zu = e.length ? ` bei der Eingabe ${e.join(', ')}` : '', ist = l.aus.join(' '); ja(!f && ist.toLowerCase().includes(soll.trim().toLowerCase()), `Die Antwort „${soll.trim()}“${zu} stimmt.`, f ? `${f.replace(/\.$/, '')}${zu}.` : `Erwartet wird „${soll.trim()}“${zu}, gesagt wurde: ${ist || 'nichts'}`); }); }
  if (!out.length) { const [, f] = laufe(s); ja(!f, 'Das Programm läuft ohne Fehler durch.', f); }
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
  const text = (x) => JSON.stringify(String(x)), lit = (x, leerZahl) => { const n = alsZahl(x ?? ''); return Number.isNaN(n) ? (x === '' || x === undefined ? (leerZahl ? '0' : '""') : text(x)) : String(n); };
  const e = (x, mind = 0, zahl = false) => { if (!istBlock(x)) return lit(x, zahl); const [t, p] = ausdruck(x); return p < mind ? `(${t})` : t; };
  const b = (x, mind = 0) => (istBlock(x) ? e(x, mind) : 'False');
  const alsText = (x) => (istBlock(x) ? (x.a === 'verbinde' ? e(x, P.plus) : `str(${e(x)})`) : text(zeige(x ?? '')));
  function ausdruck(x) {
    const w = x.w ?? {};
    switch (x.a) {
      case 'var': case 'par': return [pyName(x.n), P.atom];
      case 'nicht': return [`not ${b(w.a, P.nicht)}`, P.nicht]; case 'und': return [`${b(w.a, P.und)} and ${b(w.b, P.und + 1)}`, P.und]; case 'oder': return [`${b(w.a, P.oder)} or ${b(w.b, P.oder + 1)}`, P.oder];
      case 'vergleich': return [`${e(w.a, P.plus)} ${{ '=': '==', '≠': '!=', '≤': '<=', '≥': '>=' }[w.o] ?? w.o} ${e(w.b, P.plus)}`, P.vgl];
      case 'rechne': { const o = { '+': '+', '−': '-', '·': '*', ':': '/', 'geteilt ohne Rest': '//', 'Rest von': '%' }[w.o], p = '+-'.includes(o) ? P.plus : P.mal; return [`${e(w.a, p, true)} ${o} ${e(w.b, p + 1, true)}`, p]; }
      case 'verbinde': return [`${alsText(w.a)} + ${alsText(w.b)}`, P.plus];
      case 'zufall': imp.add('random'); return [`randint(${e(w.a, 0, true)}, ${e(w.b, 0, true)})`, P.atom];
      default: return [{ baumvorn: 'treeFront()', baumlinks: 'treeLeft()', baumrechts: 'treeRight()', pilzvorn: 'mushroomFront()', aufbeere: 'onBerry()' }[x.a], P.atom];
    }
  }
  const ein = '    ', block = (l, z, tiefe) => (l?.length ? l.flatMap((x) => befehl(x, z, tiefe)) : [z + 'pass']);
  function befehl(x, z, tiefe) {
    const w = x.w ?? {}, n = (f) => e(w[f], 0, true), rufe = (f, ...p) => [`${z}${f}(${p.join(', ')})`];
    switch (x.a) {
      case 'wdh': { const g = istBlock(w.n) && w.n.a === 'rechne' && w.n.w?.o === ':' ? `int(${n('n')})` : n('n'); return [`${z}for ${'ijk'[tiefe] ?? 'i' + tiefe} in range(${g}):`, ...block(x.k, z + ein, tiefe + 1)]; }
      case 'solange': return [`${z}while ${b(w.b)}:`, ...block(x.k, z + ein, tiefe)]; case 'immer': return [`${z}while True:`, ...block(x.k, z + ein, tiefe)];
      case 'bis': return [`${z}while True:`, ...(x.k.length ? block(x.k, z + ein, tiefe) : []), `${z + ein}if ${b(w.b)}:`, `${z + ein + ein}break`];
      case 'falls': return [`${z}if ${b(w.b)}:`, ...block(x.k, z + ein, tiefe)];
      case 'sonst': { const r = [`${z}if ${b(w.b)}:`, ...block(x.k, z + ein, tiefe)], k = x.k2; if (k.length === 1 && ['falls', 'sonst'].includes(k[0].a)) { const [kopf, ...rest] = befehl(k[0], z, tiefe); return [...r, kopf.replace(/^(\s*)if/, '$1elif'), ...rest]; } return [...r, `${z}else:`, ...block(k, z + ein, tiefe)]; }
      case 'warte': imp.add('time'); return rufe('sleep', n('n'));
      case 'ruf': return rufe(pyName(x.n), ...(sk.find((d) => d.art === 'def' && d.name === x.n)?.p ?? []).map((_, i) => e(w['p' + i], 0, true)));
      case 'setze': return [`${z}${pyName(w.v)} = ${e(w.n)}`]; case 'aendere': { const m = alsZahl(istBlock(w.n) ? NaN : w.n); return [m < 0 ? `${z}${pyName(w.v)} -= ${-m}` : `${z}${pyName(w.v)} += ${n('n')}`]; }
      case 'sage': return rufe('print', e(w.t)); case 'frage': { const f = `input(${istBlock(w.t) ? alsText(w.t) : text(String(w.t ?? '') + ' ')})`; return [`${z}${pyName(w.v)} = ${w.x === 'Text' ? f : `${w.x === 'Kommazahl' ? 'float' : 'int'}(${f})`}`]; }
      case 'tvor': return rufe('forward', n('n')); case 'tzurueck': return rufe('back', n('n')); case 'trechts': return rufe('right', n('n')); case 'tlinks': return rufe('left', n('n')); case 'tzu': return rufe('goto', n('x'), n('y'));
      case 'farbe': return rufe('color', text(PYFARBE[w.f] ?? 'black')); case 'breite': return rufe('pensize', n('n')); case 'punkt': return rufe('dot', n('n')); case 'fuelle': return [`${z}begin_fill()`, ...(x.k.length ? block(x.k, z, tiefe) : []), `${z}end_fill()`];
      default: return rufe({ vor: 'move', links: 'turnLeft', rechts: 'turnRight', aufheben: 'removeBerry', ablegen: 'putBerry', hoch: 'penup', runter: 'pendown' }[x.a]);
    }
  }
  const nutzt = (l, v) => { let j = false; geh(l, (x) => { if ((x.a === 'var' && x.n === v) || x.w?.v === v) j = true; }); return j; }, defs = sk.filter((x) => x.art === 'def'), starts = sk.filter((x) => x.art === 'start').flatMap((x) => x.k);
  const teile = [];
  for (const d of defs) { const g = s.variablen.filter((v) => { let j = false; geh(d.k, (x) => { if (['setze', 'aendere', 'frage'].includes(x.a) && x.w?.v === v) j = true; }); return j; }); teile.push([`def ${pyName(d.name)}(${(d.p ?? []).map(pyName).join(', ')}):`, ...(g.length ? [`${ein}global ${g.map(pyName).join(', ')}`] : []), ...block(d.k, ein, 0), ''].join('\n')); }
  // Variablen, die vor ihrer ersten Zuweisung gebraucht werden, starten wie in den Blöcken mit 0
  const beginn = s.variablen.filter((v) => { for (const x of starts) { if (['setze', 'frage'].includes(x.a) && x.w?.v === v && !nutzt([x.w.n, x.w.t], v)) return false; let ruft = false; geh([x], (y) => { if (y.a === 'ruf') ruft = true; }); if (nutzt([x], v) || (ruft && defs.some((d) => nutzt(d.k, v)))) return true; } return false; }).map((v) => `${pyName(v)} = 0`);
  const haupt = starts.flatMap((x) => befehl(x, '', 0));
  return [[imp.has('random') && 'from random import randint', imp.has('time') && 'from time import sleep', s.welt === 'schildkroete' && 'from turtle import *'].filter(Boolean).join('\n'), s.welt === 'kaefer' && `world("""\n${s.kaefer.karte.map((z) => z.replace(/ +$/, (r) => r)).join('\n')}\n""")`, ...teile, [...beginn, ...haupt].join('\n')].filter(Boolean).join('\n\n').replace(/\n{4,}/g, '\n\n\n') + '\n';
}
/*]*/
