// Struktogramme (Nassi-Shneiderman): Maße, Zeichnung, Übersetzung nach Python und zurück. Ohne DOM.
import { umbruch, textBreite, zeilen, r1 } from './formen.js';
import { parse } from '../../vendor/pyparser.js';

// Block = Liste von { a: 'anw'|'wenn'|'fall'|'solange'|'zaehl'|'bis', t, … }; Pfade: Liste '' (oben), '/0/ja', '/2/f1', …
export const TEILE = { anw: 'Anweisung', wenn: 'Verzweigung', fall: 'Fallunterscheidung', solange: 'Schleife (kopfgesteuert)', zaehl: 'Zählschleife', bis: 'Schleife (fußgesteuert)' };
export const neuesTeil = (a) => ({ anw: { a, t: 'Anweisung' }, wenn: { a, t: 'Bedingung?', ja: [], nein: [] }, fall: { a, t: 'x', faelle: [{ t: '1', block: [] }, { t: '2', block: [] }, { t: 'sonst', block: [] }] }, solange: { a, t: 'solange Bedingung', block: [] }, zaehl: { a, t: 'zähle i von 1 bis 10', block: [] }, bis: { a, t: 'bis Bedingung', block: [] } }[a]);
export const listeZu = (block, pfad) => { let l = block; const p = pfad.split('/').filter(Boolean); for (let i = 0; i < p.length; i += 2) { const e = l?.[+p[i]], k = p[i + 1]; l = /^f\d+$/.test(k) ? e?.faelle?.[+k.slice(1)]?.block : e?.[k]; } return l; };
export const unterlisten = (e, p) => (e.a === 'wenn' ? [[e.ja, p + '/ja'], [e.nein, p + '/nein']] : e.a === 'fall' ? e.faelle.map((f, i) => [f.block, `${p}/f${i}`]) : e.block ? [[e.block, p + '/block']] : []);
export const ausFlach = (l) => l.flatMap((e) => [e, ...unterlisten(e, '').flatMap(([u]) => ausFlach(u))]);

// ---------------------------------------------------------------- Zeichnen
const ZH = 19, RAND = 24, LEER = 34;
const listeB = (l) => (l.length ? Math.max(...l.map(minB)) : 70);
function minB(e) {
  const t = Math.min(230, Math.max(...e.t.split('\n').map((z) => textBreite(z))));
  if (e.a === 'wenn') return Math.max(t * 1.45 + 70, listeB(e.ja) + listeB(e.nein));
  if (e.a === 'fall') return Math.max(t * 1.6 + 60, e.faelle.reduce((s, f) => s + spalteB(f), 0));
  if (e.block) return Math.max(t + 26, listeB(e.block) + RAND);
  return Math.max(110, t + 26);
}
const spalteB = (f) => Math.max(listeB(f.block), textBreite(f.t) + 46, 70);
const teileBreite = (l, w) => { const s = l.reduce((a, x) => a + x, 0); return l.map((x) => (x / s) * w); };
const txt = (e, w) => umbruch(e.t, w);
function hoehe(e, w) {
  if (e.a === 'wenn') { const [a, b] = teileBreite([listeB(e.ja), listeB(e.nein)], w); return kopfWenn(e, w) + Math.max(listeH(e.ja, a), listeH(e.nein, b)); }
  if (e.a === 'fall') { const B = teileBreite(e.faelle.map(spalteB), w); return kopfFall(e, w) + Math.max(...e.faelle.map((f, i) => listeH(f.block, B[i]))); }
  if (e.block) return txt(e, w - 20).length * ZH + 14 + listeH(e.block, w - RAND);
  return txt(e, w - 20).length * ZH + 15;
}
const kopfWenn = (e, w) => txt(e, w * 0.66).length * ZH + 34;
/** Höhe des Kopfs einer Fallunterscheidung: Die schräge Linie muss über jeder Beschriftung bleiben. */
function kopfFall(e, w) {
  let k = txt(e, w * 0.6).length * ZH + 46, x = 0; const B = teileBreite(e.faelle.map(spalteB), w), vor = w - B.at(-1);
  e.faelle.slice(0, -1).forEach((f, i) => { const r = 1 - (x + 7 + textBreite(f.t, 13)) / vor; if (f.t && r > 0) k = Math.max(k, Math.min(130, 23 / r)); x += B[i]; }); return Math.round(k);
}
const listeH = (l, w) => (l.length ? l.reduce((s, e) => s + hoehe(e, w), 0) : LEER);

/** → { svg, b, h, stellen: [{ liste, i, x, y, w }] } (Einfügestellen) */
export function struktogrammSvg(b, F, { wahl = null, x = 0, y = 0, griffe = false } = {}) {
  const farbe = F.druck ? { anw: '#fff4e5', schleife: '#e6f4ea', zweig: '#fdeceb' } : { anw: 'light-dark(#fff4e5, #37301f)', schleife: 'light-dark(#e6f4ea, #1c3325)', zweig: 'light-dark(#fdeceb, #40262a)' };
  const stellen = [], kopfT = b.titel ?? '', w = Math.max(280, listeB(b.block), textBreite(kopfT, 16, true) + 10), kopf = kopfT ? 30 : 0; let o = '', oben = '';
  const rect = (rx, ry, rw, rh, f) => `<rect x="${r1(rx)}" y="${r1(ry)}" width="${r1(rw)}" height="${r1(rh)}" fill="${f}" stroke="${F.ink}" stroke-width="1.5"/>`;
  const liste = (l, lx, ly, lw, lh, p) => {
    if (!l.length) { stellen.push({ liste: p, i: 0, x: lx, y: ly, w: lw, h: lh, leer: true }); o += `<g data-leer="${p}">${rect(lx, ly, lw, lh, F.bg)}${zeilen(['∅'], lx + lw / 2, ly + lh / 2, { F, farbe: F.ink2, px: 16 })}</g>`; if (wahl?.liste === p && wahl.leer) oben += `<rect x="${r1(lx + 2)}" y="${r1(ly + 2)}" width="${r1(lw - 4)}" height="${r1(lh - 4)}" fill="none" stroke="${F.wahl}" stroke-width="3" pointer-events="none"/>`; return; }
    let cy = ly; l.forEach((e, i) => { const letzt = i === l.length - 1, eh = letzt ? ly + lh - cy : hoehe(e, lw); stellen.push({ liste: p, i, x: lx, y: cy, w: lw }); teil(e, lx, cy, lw, eh, `${p}/${i}`); if (wahl && !wahl.leer && wahl.liste === p && wahl.i === i) oben += `<rect x="${r1(lx + 1.5)}" y="${r1(cy + 1.5)}" width="${r1(lw - 3)}" height="${r1(eh - 3)}" fill="none" stroke="${F.wahl}" stroke-width="3" pointer-events="none"/>`; cy += eh; });
    stellen.push({ liste: p, i: l.length, x: lx, y: ly + lh, w: lw });
  };
  const teil = (e, ex, ey, ew, eh, p) => {
    o += `<g data-p="${p}">`;
    if (e.a === 'wenn') {
      const k = kopfWenn(e, ew), [a, c] = teileBreite([listeB(e.ja), listeB(e.nein)], ew), T = txt(e, ew * 0.66);
      o += rect(ex, ey, ew, k, farbe.zweig) + `<path d="M${r1(ex)} ${r1(ey)}L${r1(ex + a)} ${r1(ey + k)}L${r1(ex + ew)} ${r1(ey)}" fill="none" stroke="${F.ink}" stroke-width="1.5"/>` + zeilen(T, ex + ew / 2 + (a - ew / 2) * 0.35, ey + 7 + (T.length * ZH) / 2, { F }) + zeilen(['ja'], ex + 8, ey + k - 11, { F, anker: 'start', px: 13 }) + zeilen(['nein'], ex + ew - 8, ey + k - 11, { F, anker: 'end', px: 13 }) + '</g>';
      liste(e.ja, ex, ey + k, a, eh - k, p + '/ja'); liste(e.nein, ex + a, ey + k, c, eh - k, p + '/nein'); return;
    }
    if (e.a === 'fall') {
      const k = kopfFall(e, ew), B = teileBreite(e.faelle.map(spalteB), ew), n = B.length, T = txt(e, ew * 0.6), vor = ew - B[n - 1], kh = k - 24; let sx = ex;
      o += rect(ex, ey, ew, k, farbe.zweig) + `<path d="M${r1(ex)} ${r1(ey)}L${r1(ex + vor)} ${r1(ey + k)}L${r1(ex + ew)} ${r1(ey)}" fill="none" stroke="${F.ink}" stroke-width="1.5"/>` + zeilen(T, ex + ew / 2 + (vor - ew / 2) * 0.3, ey + 6 + (T.length * ZH) / 2, { F }); void kh;
      e.faelle.forEach((f, i) => { if (i && i < n - 1) { const yy = ey + k * ((sx - ex) / vor); o += `<path d="M${r1(sx)} ${r1(yy)}V${r1(ey + k)}" stroke="${F.ink}" stroke-width="1.5"/>`; } o += i === n - 1 ? zeilen([f.t], ex + ew - 8, ey + k - 11, { F, px: 13, anker: 'end' }) : zeilen([f.t], sx + 7, ey + k - 11, { F, px: 13, anker: 'start' }); sx += B[i]; });
      o += '</g>'; sx = ex; e.faelle.forEach((f, i) => { liste(f.block, sx, ey + k, B[i], eh - k, `${p}/f${i}`); sx += B[i]; }); return;
    }
    if (e.block) {
      const T = txt(e, ew - 20), k = T.length * ZH + 14, unten = e.a === 'bis';
      o += rect(ex, ey, ew, eh, farbe.schleife) + zeilen(T, ex + 11, unten ? ey + eh - k / 2 : ey + k / 2, { F, anker: 'start' }) + '</g>';
      liste(e.block, ex + RAND, unten ? ey : ey + k, ew - RAND, eh - k, p + '/block'); return;
    }
    const T = txt(e, ew - 20); o += rect(ex, ey, ew, eh, farbe.anw) + zeilen(T, ex + 11, ey + eh / 2, { F, anker: 'start' }) + '</g>';
  };
  const h = listeH(b.block, w); if (kopf) o += `<g data-titel="1">${zeilen([kopfT], x, y + 12, { F, anker: 'start', px: 16, fett: true })}</g>`;
  liste(b.block, x, y + kopf, w, h, ''); void griffe;
  return { svg: o + oben, b: w, h: h + kopf, stellen };
}

// ---------------------------------------------------------------- Nach Python
const TEXTE = /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|„[^“”"]*[“”"]|“[^”]*”/g;
const ohneTexte = (s, f) => { const T = []; const r = f(String(s).replace(TEXTE, (t) => `\u0002${T.push(/^[„“]/.test(t) ? `"${t.slice(1, -1)}"` : t) - 1}\u0002`)); return r.replace(/\u0002(\d+)\u0002/g, (_, i) => T[+i]); };
/** „3,5“ ist eine Zahl, in [3,5] und max(3,5) trennt das Komma. „=“ vergleicht, in sorted(l, reverse=True) nicht. */
function klammernBeachten(t) {
  const stapel = []; let r = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i], in_ = stapel.at(-1);
    if ('([{'.includes(c)) stapel.push(c === '(' && /[\wÄÖÜäöüß\])]\s*$/.test(r) && !/\b(und|oder|nicht|and|or|not|in|if|else)\s*$/i.test(r) ? 'ruf' : c); else if (')]}'.includes(c)) stapel.pop();
    if (c === ',' && /\d$/.test(r) && /\d/.test(t[i + 1] ?? '') && stapel.every((x) => x === '(')) r += '.';
    else if (c === '=' && t[i + 1] !== '=' && !/[=!<>:]$/.test(r)) r += in_ === 'ruf' && /(ruf|[(,])?\s*[A-Za-z_]\w*\s*$/.test(r) && /[(,]\s*[A-Za-z_]\w*\s*$/.test(r) ? '=' : '==';
    else r += c;
  }
  return r;
}
const L = '(?<=[\\wÄÖÜäöüß)\\]\u0002])\\s+', R = '\\s+(?=[\\wÄÖÜäöüß(\\[\u0002+-])', zwischen = (w) => new RegExp(`${L}${w}${R}`, 'gi');
export const ausdruck = (s) => ohneTexte(s.trim().replace(/\?\s*$/, ''), (t) => klammernBeachten(t
  .replace(/(\S+)\s+(?:ist\s+)?ungerade\b/gi, '$1 % 2 == 1').replace(/(\S+)\s+(?:ist\s+)?gerade\b/gi, '$1 % 2 == 0').replace(/(\S+)\s+(?:ist\s+)?(?:durch\s+)(\S+)\s+teilbar\b/gi, '$1 % $2 == 0')
  .replace(/≠|<>/g, '!=').replace(/≤|=</g, '<=').replace(/≥|=>/g, '>=').replace(/[·×]/g, '*').replace(/\^/g, '**').replace(/−/g, '-')
  .replace(/\bund\b/gi, 'and').replace(/\boder\b/gi, 'or').replace(/\bnicht\b/gi, 'not').replace(zwischen('mod'), ' % ').replace(zwischen('div'), ' // ').replace(zwischen('xor'), ' ^ ').replace(/\bwahr\b/gi, 'True').replace(/\bfalsch\b/gi, 'False').replace(zwischen('ist'), ' == '))
  .replace(/\s+/g, ' ').trim());
const NAME = '[A-Za-zÄÖÜäöüß_][\\wÄÖÜäöüß]*', ZIEL = `${NAME}(?:\\.${NAME}|\\[(?:[^\\[\\]]|\\[[^\\[\\]]*\\])+\\])*`;
const komma = (t) => { const r = []; let tief = 0, q = '', a = ''; for (const c of t) { if (q) { if (c === q) q = ''; } else if ('"\''.includes(c)) q = c; else if ('([{'.includes(c)) tief++; else if (')]}'.includes(c)) tief--; if (c === ',' && !tief && !q) { r.push(a.trim()); a = ''; } else a += c; } if (a.trim()) r.push(a.trim()); return r; };
function eingabeArt(x, umfeld, zusatz = '') {
  if (/text|wort|zeichen/i.test(zusatz)) return 'str'; if (/komma|float|dezimal/i.test(zusatz)) return 'float'; if (/ganz|int/i.test(zusatz)) return 'int'; if (/zahl/i.test(zusatz)) return 'float';
  if (new RegExp(`(^|[^\\wÄÖÜäöüß])${x}\\s*(==?|!=|≠|<>)\\s*["„']`).test(umfeld) || /(name|text|wort|antwort|farbe|passwort)$/i.test(x)) return 'str';
  return /(preis|gewicht|betrag|groesse|größe|geld|kosten)$/i.test(x) ? 'float' : 'int';
}
/** Eine Anweisung in Umgangssprache → Pythonzeilen; null, wenn sie nicht zu deuten ist. */
export function anweisung(t, umfeld = '') {
  const s = t.trim().replace(/(?<!\.)[.;]$/, ''); let m;
  if (!s || /^(–|-|∅|nichts|tue nichts)$/i.test(s)) return ['pass'];
  if (s === '...') return ['...']; // Lücke in einer Vorlage
  if ((m = s.match(/^(?:eingabe|lies|einlesen|input)(?!\s*(?:←|:=|<-|=))\s*:?\s+(.+)$/i))) { const z = m[1].match(/\(([^)]*)\)\s*$/)?.[1], l = m[1].replace(/\([^)]*\)\s*$/, '').replace(/^(?:(?:von|den|die|das)\s+)+/i, '').replace(/\s+ein$/, '').split(/\s*,\s*|\s+und\s+/).map((x) => x.trim()); if (l.every((x) => new RegExp(`^${ZIEL}$`).test(x))) return l.map((x) => { const a = eingabeArt(x, umfeld, z); return a === 'str' ? `${x} = input("${x}: ")` : `${x} = ${a}(input("${x}: "))`; }); return null; }
  if ((m = s.match(/^(?:ausgabe|schreibe|drucke|zeige|gib)(?!\s*(?:←|:=|<-|=))\s*:?\s+(.+?)(\s+aus)?$/i)) && !(/^gib/i.test(s) && !m[2])) {
    let x = m[1], z = ''; const T = `("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*')`;
    x = x.replace(/\s*\(ohne Zeilen(?:wechsel|umbruch)\)$/i, () => { z = ', end=""'; return ''; }).replace(new RegExp(`\\s*\\(danach ${T}\\)$`), (_, e) => { z = `, end=${e}`; return ''; }).replace(new RegExp(`\\s*\\(getrennt durch ${T}\\)$`), (_, e) => { z = `, sep=${e}${z}`; return ''; });
    if (/^leerzeile$/i.test(x)) return ['print()'];
    return [`print(${komma(x).map((y) => ausdruck(y)).join(', ')}${z})`];
  }
  if (/^ausgabe:?\s*(leerzeile)?$/i.test(s)) return ['print()'];
  if ((m = s.match(/^(?:rückgabe|return|ergebnis zurückgeben)\s*:?\s+(.+)$/i)) || (m = s.match(/^gib\s+(.+?)\s+zurück$/i))) return [`return ${ausdruck(m[1])}`];
  if (/^(ende der funktion|return)$/i.test(s)) return ['return']; if (/^(schleife verlassen|abbrechen|abbruch|break)$/i.test(s)) return ['break']; if (/^(nächster durchlauf|continue)$/i.test(s)) return ['continue'];
  if ((m = s.match(new RegExp(`^setze\\s+(${ZIEL})\\s+(?:auf|=)\\s*(.+)$`, 'i')))) return [`${m[1]} = ${ausdruck(m[2])}`];
  if ((m = s.match(new RegExp(`^(erhöhe|vermehre|verringere|vermindere)\\s+(${ZIEL})\\s+um\\s+(.+)$`, 'i')))) return [`${m[2]} ${/^(er|verm(?!in))/i.test(m[1]) ? '+' : '-'}= ${ausdruck(m[3])}`];
  if ((m = s.match(new RegExp(`^(${ZIEL}(?:\\s*,\\s*${ZIEL})*)\\s*(?:←|:=|<-|=(?!=))\\s*(.+)$`)))) { const e = m[2].match(/^(?:eingabe|input)\s*(?:\(\s*\))?$/i); if (e) return anweisung(`Eingabe: ${m[1]}`, umfeld); const kette = m[2].split(/\s*←\s*/), w = kette.pop(); if (kette.every((x) => new RegExp(`^${ZIEL}$`).test(x))) return [`${[m[1], ...kette].join(' = ')} = ${/,/.test(m[1]) ? komma(w).map(ausdruck).join(', ') : ausdruck(w)}`]; }
  if ((m = s.match(new RegExp(`^(${ZIEL})\\s*([+\\-*/%]|//|\\*\\*)=\\s*(.+)$`)))) return [`${m[1]} ${m[2]}= ${ausdruck(m[3])}`];
  if (new RegExp(`^${ZIEL}\\(.*\\)$`).test(s)) return [ausdruck(s)];
  if (/^(del|raise|assert|global|nonlocal)\s+\S/.test(s)) return [s];
  return null;
}
const um = (x, d) => (/^-?\d+$/.test(x) ? String(+x + d) : (() => { const m = x.match(/^(.*\S)\s*([+-])\s*1$/); return m && (m[2] === '-') === (d > 0) && /^[\w.()[\] ]+$/.test(m[1]) ? m[1] : `${x} ${d > 0 ? '+' : '-'} 1`; })());
export function leseSchleife(t) {
  const s = t.trim().replace(/[:;]$/, ''); let m;
  if ((m = s.match(new RegExp(`^(?:zähle|für|for|wiederhole für|von)?\\s*(${NAME})\\s*(?:von|=|←|:=)\\s*(.+?)\\s+(abwärts bis|bis)\\s+(.+?)(?:\\s*[,(]?\\s*(?:(?:mit\\s+(?:der\\s+)?)?(?:schrittweite|schritt|step)\\b\\s*(?:von\\s+|:\\s*)?(.+?)|in\\s+schritten\\s+von\\s+(.+?)|in\\s+(-?\\d+)er[\\s-]*schritten)\\)?)?$`, 'i')))) { let [, i, a, wie, b, c, c2, c3] = m; c ??= c2 ?? c3; a = ausdruck(a); b = ausdruck(b); c = c && ausdruck(c); const ab = /abwärts/i.test(wie) || /^-/.test(c ?? '') || (/^\d+$/.test(a) && /^-?\d+$/.test(b) && +a > +b); if (ab) c = c ? (/^-/.test(c) ? c : '-' + c) : '-1'; return `for ${i} in range(${a === '0' && !c ? '' : a + ', '}${um(b, ab ? -1 : 1)}${c && c !== '1' ? ', ' + c : ''}):`; }
  if ((m = s.match(new RegExp(`^(?:wiederhole\\s+)?(?:für|for)\\s+(?:jedes|jede|jeden|alle)?\\s*(\\(?${NAME}(?:\\s*,\\s*${NAME})*\\)?)\\s+(?:in|aus|von)\\s+(.+)$`, 'i')))) return `for ${m[1]} in ${ausdruck(m[2])}:`;
  if ((m = s.match(/^(?:wiederhole\s+)?(.+?)[\s-]*mal$/i))) return `for _ in range(${ausdruck(m[1])}):`;
  return null;
}
const bedingung = (t) => ausdruck(t.trim().replace(/^(wiederhole,?\s*)?(solange|bis|while|wenn|falls)\s+/i, ''));
function fallTest(x, t) {
  const v = ausdruck(x), einer = (s) => { let m; if (/^[<>≤≥≠!=]/.test(s)) return `${v} ${ausdruck('§ ' + s).slice(2)}`; if ((m = s.match(/^(\S+)\s*(?:–|bis|\.\.)\s*(\S+)$/))) return `${ausdruck(m[1])} <= ${v} <= ${ausdruck(m[2])}`; return null; };
  const l = komma(t), e = l.map(einer); if (e.every((z) => z === null)) return l.length > 1 ? `${v} in (${l.map(ausdruck).join(', ')})` : `${v} == ${ausdruck(t)}`;
  return l.map((s, i) => e[i] ?? `${v} == ${ausdruck(s)}`).join(' or ');
}
const gueltig = (py) => { try { parse(py.endsWith('\n') ? py : py + '\n'); return true; } catch { return false; } };
const umfeldVon = (block) => ausFlach(block).map((e) => e.t + (e.faelle ? '\n' + e.faelle.map((f) => `${e.t} = ${f.t}`).join('\n') : '')).join('\n');
const SONST = (e, f, i) => i && i === e.faelle.length - 1 && /^(sonst|default|andernfalls|)$/i.test(f.t.trim());
const bedingungWenn = (e) => ausdruck(e.t.replace(/^(wenn|falls)\s+/i, ''));
/** Ein Block mit mehrzeiligem Text (""" … """) ist eine Anweisung, so wie sie dasteht (aus „Aus Python“) */
const amStueck = (t) => { const py = t.replace(/←/, '='); return /"""|'''/.test(t) && gueltig(py) ? py : null; };
/** Kopfzeile einer Zähl- oder kopfgesteuerten Schleife */
function schleifenKopf(e) { const s = leseSchleife(e.t); if (s && (e.a === 'zaehl' || !/^\s*(wiederhole,?\s*)?solange\b/i.test(e.t))) return s; return /endlos|immer/i.test(e.t) ? 'while True:' : `while ${bedingung(e.t)}:`; }
/** { block, titel?, umfeld? } → Python. Nicht übersetzbare Anweisungen werden zu Kommentaren.
    quellen (leeres Feld) bekommt je Zeile des Ergebnisses den Text des Blocks, aus dem sie stammt. */
export function alsPython({ block, titel = '', umfeld }, quellen = null) {
  const alles = umfeld ?? umfeldVon(block), I = (l) => l.map((z) => '    ' + z), rein = (x) => x.split('\u0001')[0];
  const koerper = (l) => { const z = l.flatMap(teil); return z.some((x) => !/^\s*#/.test(x)) ? z.length > 1 ? z.filter((x) => rein(x) !== 'pass') : z : [...z, 'pass']; };
  const teil = (e) => {
    const k = (z, t = e.t) => (quellen ? `${z}\u0001${t.split('\n')[0]}` : z);
    if (e.a === 'wenn') { const c = bedingungWenn(e); if (!e.ja.length && e.nein.length) return [k(`if not (${c}):`), ...I(koerper(e.nein))]; const n = e.nein.length === 1 && e.nein[0].a === 'wenn' && e.nein[0].ja.length ? teil(e.nein[0]) : null; return [k(`if ${c}:`), ...I(koerper(e.ja)), ...(n ? ['el' + n[0], ...n.slice(1)] : e.nein.length ? [k('else:'), ...I(koerper(e.nein))] : [])]; }
    if (e.a === 'fall') { const z = []; e.faelle.forEach((f, i) => { const sonst = SONST(e, f, i); if (sonst && !f.block.length) return; z.push(k(sonst ? 'else:' : `${i ? 'elif' : 'if'} ${fallTest(e.t, f.t)}:`), ...I(koerper(f.block))); }); return z; }
    if (e.a === 'zaehl' || e.a === 'solange') return [k(schleifenKopf(e)), ...I(koerper(e.block))];
    if (e.a === 'bis') { const c = bedingung(e.t); return [k('while True:'), ...I(e.block.length ? koerper(e.block) : []), k(`    if ${/^\s*(wiederhole,?\s*)?bis\b/i.test(e.t) ? c : `not (${c})`}:`), k('        break')]; }
    if (amStueck(e.t)) return amStueck(e.t).split('\n').map((z) => k(z));
    return e.t.split('\n').flatMap((t) => { const py = anweisung(t, alles); return (py && gueltig(py.join('\n')) ? py : ['# ' + t]).map((z) => k(z, t)); });
  };
  const z = koerper(block), m = titel.trim().match(new RegExp(`^(?:${NAME}\\.)*(${NAME})\\s*\\((.*)\\)`)); // „Klasse.methode(self)“ aus „Aus Python“
  const fertig = m ? [`def ${m[1]}(${m[2]}):`, ...I(z)] : z;
  quellen?.push(...fertig.map((x) => x.split('\u0001')[1] ?? ''));
  return fertig.map(rein).join('\n') + '\n';
}

// ---------------------------------------------------------------- Was sich nicht übersetzen lässt
function klammerFehlt(z) {
  const t = z.replace(/"[^"]*"|'[^']*'|„[^“”"]*[“”"]/g, ''), zahl = (c) => t.split(c).length - 1;
  for (const [a, b] of ['()', '[]']) if (zahl(a) !== zahl(b)) return `Eine Klammer ${zahl(a) > zahl(b) ? b : a} fehlt.`;
  return '';
}
/** Rat zu einer Anweisung: meist das eigene Wort in der Schreibweise, die verstanden wird */
function ratAnweisung(z) {
  const s = z.trim().replace(/[.;!]$/, ''), W = '([\\wÄÖÜäöüß]+)', art = '(?:(?:die|den|das|eine[nm]?|ein)\\s+)?', passt = (r) => s.match(new RegExp(`^${r}$`, 'i')); let m;
  if ((m = passt(`${W}\\s+um\\s+(\\S+)\\s+(?:erhöhen|vergrößern|vermehren)`)) ?? (m = passt(`erhöhen?\\s+${W}\\s+um\\s+(\\S+)`))) return `Schreib: erhöhe ${m[1]} um ${m[2]}`;
  if ((m = passt(`${W}\\s+um\\s+(\\S+)\\s+(?:verringern|verkleinern|vermindern)`))) return `Schreib: verringere ${m[1]} um ${m[2]}`;
  if ((m = passt(`${W}\\s+auf\\s+(\\S+)\\s+setzen`))) return `Schreib: setze ${m[1]} auf ${m[2]}`;
  if ((m = passt(`(?:gib|gebe)\\s+${art}${W}\\s+ein`)) ?? (m = passt(`${art}${W}\\s+(?:eingeben|einlesen)`))) return `Schreib: Eingabe: ${m[1].toLowerCase()}`;
  if ((m = passt(`${art}${W}\\s+ausgeben`))) return `Schreib: Ausgabe: ${m[1]}`;
  if (/^(with\s.+\sas\s\w+$|bei (einem Fehler|\w*(Error|Exception)):)/.test(s)) return 'Für „with“ und „try“ gibt es keinen Baustein: Im Python-Code steht er als Kommentar.'; // so kommt es aus „Aus Python“
  if ((s.match(/["„“”]/g)?.length ?? 0) % 2) return 'Ein Anführungszeichen wird nicht geschlossen.';
  const nackt = s.replace(/"[^"]*"|'[^']*'|„[^“”"]*[“”"]/g, '""');
  if (/÷|\d\s*:\s*\d/.test(nackt)) return 'Zum Teilen schreibst du / (oder div, wenn ohne Rest).';
  if (/;\s*\S/.test(nackt)) return 'Nimm für jede Anweisung einen eigenen Baustein.';
  if ((m = passt(`(?:ver)?tausche\\s+${W}\\s+(?:und|mit)\\s+${W}`))) return `Schreib: ${m[1]}, ${m[2]} ← ${m[2]}, ${m[1]}`;
  if ((m = passt(`füge\\s+(\\S+)\\s+(?:an|zu|in)\\s+(?:(?:die|der|das|den)\\s+)?(?:Liste\\s+)?${W}\\s+(?:an|hinzu|ein)`))) return `Schreib: ${m[2]}.append(${m[1]})`;
  if ((m = s.match(new RegExp(`Länge\\s+(?:von|der\\s+Liste)\\s+${W}`, 'i')))) return `Die Länge schreibst du len(${m[1]}).`;
  if (passt('(?:verlasse\\s+die\\s+Schleife|(?:die\\s+)?Schleife\\s+(?:verlassen|abbrechen|beenden))')) return 'Schreib: abbrechen';
  if (klammerFehlt(s)) return klammerFehlt(s);
  // Eine Ausgabe, die sich nicht übersetzen lässt und zwei Wörter nebeneinander hat, ist fast immer Text ohne Anführungszeichen
  if ((m = passt('(?:ausgabe|schreibe|zeige|drucke)\\s*:?\\s+(.+)')) && /[a-zäöüß]{2,}\s+(?!(?:und|oder|nicht|mod|div|in)\b)[a-zäöüß]{2,}/i.test(m[1].replace(/"[^"]*"|'[^']*'|„[^“”"]*[“”"]/g, ''))) return 'Text gehört in Anführungszeichen, zum Beispiel: Ausgabe: "Hallo", x';
  return 'Schreib zum Beispiel: x ← 5, Eingabe: x, Ausgabe: x oder erhöhe x um 1.';
}
const WORTE = [[/(größer|mehr)\s+(oder\s+)?gleich/i, '>='], [/(kleiner|weniger)\s+(oder\s+)?gleich/i, '<='], [/(größer|mehr)(\s+als)?/i, '>'], [/(kleiner|weniger)(\s+als)?/i, '<'], [/ungleich/i, '!=']];
const ratBedingung = (t) => { if (klammerFehlt(t)) return klammerFehlt(t); const w = WORTE.find(([r]) => r.test(t)); return w ? `Statt „${t.match(w[0])[0]}“ schreibst du das Zeichen ${w[1]}.` : 'Schreib Vergleiche mit Zeichen, zum Beispiel x > 5 oder x = 0.'; };
/** Je Block, der sich nicht nach Python übersetzen lässt: [{ t: Text im Block, sag: Meldung }]. Kommentare mit # zählen nicht. */
export function probleme(block) {
  const alles = umfeldVon(block), out = [], sag = (t, was, rat) => out.push({ t, sag: `${was} „${t}“ kann ich nicht übersetzen. ${rat}` }), test = (bed) => gueltig(`if ${bed}:\n    pass`);
  for (const e of ausFlach(block)) {
    const t = e.t.split('\n')[0];
    if (e.a === 'anw') { if (!amStueck(e.t)) for (const z of e.t.split('\n')) { if (/^\s*(#|\/\/)/.test(z)) continue; if (z === 'Anweisung') { out.push({ t: z, sag: 'Ein Block ist noch nicht ausgefüllt.' }); break; } const py = anweisung(z, alles); if (!py || !gueltig(py.join('\n'))) { sag(z.trim(), 'Den Block', ratAnweisung(z)); break; } } } /* eine Meldung je Block */
    else if (!e.t.trim()) out.push({ t: '', sag: e.a === 'fall' ? 'Über der Fallunterscheidung steht noch nichts.' : 'Ein Baustein hat noch keine Bedingung.' });
    else if (e.a === 'wenn') { if (!test(bedingungWenn(e))) sag(t, 'Die Bedingung', ratBedingung(t)); }
    else if (e.a === 'fall') {
      if (!gueltig(ausdruck(e.t))) sag(t, 'Die Fallunterscheidung', 'Oben steht, was geprüft wird, zum Beispiel note.');
      else e.faelle.forEach((f, i) => { if (SONST(e, f, i)) return; if (!f.t.trim()) out.push({ t: '', sag: 'Ein Fall hat noch keinen Wert.' }); else if (!test(fallTest(e.t, f.t))) sag(f.t, 'Den Fall', 'Schreib einen Wert oder einen Vergleich, zum Beispiel 1 oder > 5.'); });
    }
    else if (e.a === 'bis') { if (!test(bedingung(e.t))) sag(t, 'Die Bedingung', ratBedingung(t)); }
    else if (!gueltig(`${schleifenKopf(e)}\n    pass`)) { if (/^\s*(wiederhole,?\s*)?(solange|while)\b/i.test(e.t)) sag(t, 'Die Bedingung', ratBedingung(t)); else sag(t, 'Die Schleife', 'Schreib zum Beispiel: zähle i von 1 bis 10 oder solange x > 0.'); }
  }
  return out;
}

// ---------------------------------------------------------------- Aus Python
export async function vonPython(code) {
  code = code.replace(/(?<![^\n])[ \t\f\r]+$/, ''); // eine letzte Zeile nur aus Leerzeichen hielte der Parser für ein falsches Zeichen
  const { parse } = await import('../../vendor/pyparser.js'), { einfach, schleifenkopf, logisch, kopfText } = await import('../python/diagramme.js'), Z = code.split('\n'), out = [];
  const egal = new Set(['FunctionDef', 'ClassDef', 'Import', 'ImportFrom', 'Pass']), doc = (x) => x.type === 'Expr' && x.value.type === 'Const' && typeof x.value.value === 'string', // Kommas mit Abstand, damit „1,2“ keine Kommazahl wird; ^ ist in Python XOR
    sauber = (s) => ohneTexte(s, (x) => x.replace(/,(?=\S)/g, ', ').replace(/\s*\^\s*/g, ' xor ')), cond = (st) => sauber(logisch(Z, st.line, true, st.col).replace(/^(el)?(if|while)\s*/, ''));
  const block = (l) => (l ?? []).filter((x) => !egal.has(x.type) && !doc(x)).flatMap(bau);
  const bau = (st) => {
    if (st.type === 'If') return [{ a: 'wenn', t: cond(st), ja: block(st.body), nein: block(st.orelse) }];
    if (st.type === 'While' && cond(st) === 'True') { const e = st.body.at(-1); if (e?.type === 'If' && e.body.length === 1 && e.body[0].type === 'Break' && !e.orelse?.length) return [{ a: 'bis', t: 'bis ' + cond(e), block: block(st.body.slice(0, -1)) }]; }
    if (st.type === 'While') return [{ a: 'solange', t: sauber(schleifenkopf(st, Z)).replace(/^wiederhole, /, ''), block: block(st.body) }, ...block(st.orelse)];
    if (st.type === 'For') return [{ a: 'zaehl', t: sauber(schleifenkopf(st, Z)).replace(/^wiederhole /, '').replace(/\bbis \((.+?)\s*\+\s*1\) - 1(?=,|$)/, 'bis $1'), block: block(st.body) }, ...block(st.orelse)]; // range(1, n + 1) → „bis n“
    if (st.type === 'With') return [{ a: 'anw', t: logisch(Z, st.line, true, st.col) }, ...block(st.body)];
    if (st.type === 'Try') return [...block(st.body), ...(st.handlers ?? []).map((x) => ({ a: 'anw', t: `bei ${x.type?.id ?? x.exc?.id ?? 'einem Fehler'}: ${ausFlach(block(x.body)).map((y) => y.t).join('; ') || 'nichts'}` })), ...block(st.orelse), ...block(st.finalbody)];
    return [{ a: 'anw', t: sauber(einfach(st, Z)) }];
  };
  const nimm = (l, vor = '') => { for (const x of l) if (x.type === 'FunctionDef') { let z = x.line; while (z <= Z.length && !/^\s*(async\s+)?def\b/.test(Z[z - 1])) z++; out.push({ titel: vor + kopfText({ line: z }, Z), block: block(x.body) }); } else if (x.type === 'ClassDef') nimm(x.body, x.name + '.'); };
  const b = parse(code), haupt = block(b.body); if (haupt.length) out.push({ titel: 'Hauptprogramm', block: haupt }); nimm(b.body); return out;
}
