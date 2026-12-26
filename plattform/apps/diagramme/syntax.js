// Syntaxdiagramme aus EBNF-Regeln: Name = "a" | [ B ] { C } ( D ) ;
import { textBreite, zeilen, r1 } from './formen.js';
export function liesEbnf(text) {
  const tok = [...text.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|(::=|:=|→|[=|,;.()[\]{}])|<([^>]+)>|([\wÄÖÜäöüß-]+)|(\S)/g)].map((m) => { const z = text.slice(0, m.index).split('\n').length; return m[1] !== undefined || m[2] !== undefined ? { a: 't', w: m[1] ?? m[2], z } : m[3] ? { a: m[3] === '→' || m[3] === '::=' || m[3] === ':=' ? '=' : m[3], z } : m[4] || m[5] ? { a: 'n', w: m[4] ?? m[5], z } : { a: '?', w: m[6], z }; });
  let i = 0; const fehler = (t) => { throw new Error(`Zeile ${tok[Math.min(i, tok.length - 1)]?.z ?? 1}: ${t}`); }, ist = (a) => tok[i]?.a === a, regelnAnfang = () => ist('n') && tok[i + 1]?.a === '=';
  const alt = () => { const l = [folge()]; while (ist('|')) { i++; l.push(folge()); } return l.length > 1 ? { a: 'alt', l } : l[0]; };
  const folge = () => { const l = []; for (;;) { if (ist(',')) { i++; continue; } if (!tok[i] || ['|', ')', ']', '}', ';', '.'].includes(tok[i].a) || regelnAnfang()) break; l.push(atom()); } return l.length === 1 ? l[0] : { a: 'folge', l }; };
  const atom = () => { const t = tok[i]; if (t.a === 't' || t.a === 'n') { i++; return t; } for (const [auf, zu, a] of [['(', ')', null], ['[', ']', 'opt'], ['{', '}', 'wdh']]) if (t.a === auf) { i++; const e = alt(); if (!ist(zu)) fehler(`Hier fehlt „${zu}“.`); i++; return a ? { a, e } : e; } return fehler(`„${t.w ?? t.a}“ passt hier nicht.`); };
  const R = []; while (i < tok.length) { if (!regelnAnfang()) fehler('Eine Regel beginnt mit Name = …'); const name = tok[i].w; i += 2; const e = alt(); if (ist(';') || ist('.')) i++; R.push({ name, e }); } return R;
}
const L = 14, Rr = 9;
/** rueck: Dieser Teil liegt auf dem Rückweg einer Wiederholung und wird von rechts nach links durchlaufen. */
function mass(e, F, rueck = false) {
  const st = `fill="none" stroke="${F.ink}" stroke-width="1.6"`;
  if (e.a === 't' || e.a === 'n') { const w = Math.max(34, textBreite(e.w) + 22); return { b: w, o: 17, u: 17, z: (x, y) => `<rect x="${r1(x)}" y="${y - 15}" width="${r1(w)}" height="30" rx="${e.a === 't' ? 15 : 0}" fill="${e.a === 't' ? F.weich : F.bg}" stroke="${F.ink}" stroke-width="1.6"/>` + zeilen([e.w], x + w / 2, y, { F }) }; }
  if (e.a === 'folge') { const l = e.l.map((k) => mass(k, F, rueck)); if (rueck) l.reverse(); if (!l.length) return { b: 20, o: 4, u: 4, z: (x, y) => `<path d="M${r1(x)} ${y}h20" ${st}/>` }; return { b: l.reduce((s, m) => s + m.b + L, -L), o: Math.max(...l.map((m) => m.o)), u: Math.max(...l.map((m) => m.u)), z: (x, y) => { let s = ''; l.forEach((m, i) => { s += m.z(x, y); x += m.b; if (i < l.length - 1) { s += `<path d="M${r1(x)} ${y}h${L}" ${st}/>`; x += L; } }); return s; } }; }
  if (e.a === 'alt' || e.a === 'opt') {
    const l = (e.a === 'opt' ? [e.e, { a: 'folge', l: [] }] : e.l).map((k) => mass(k, F, rueck)), w = Math.max(...l.map((m) => m.b)) + 2 * 22, D = []; l.reduce((s, m, i) => { const d = i ? s + l[i - 1].u + m.o + 6 : 0; D.push(d); return d; }, 0);
    return { b: w, o: l[0].o, u: D.at(-1) + l.at(-1).u, z: (x, y) => l.map((m, i) => { const yy = y + D[i], a = x + (w - m.b) / 2; return m.z(a, yy) + (i ? `<path d="M${r1(x)} ${y}q${Rr} 0 ${Rr} ${Rr}V${yy - Rr}q0 ${Rr} ${Rr} ${Rr}H${r1(a)}M${r1(a + m.b)} ${yy}H${r1(x + w - 2 * Rr)}q${Rr} 0 ${Rr} ${-Rr}V${y + Rr}q0 ${-Rr} ${Rr} ${-Rr}" ${st}/>` : `<path d="M${r1(x)} ${y}H${r1(a)}M${r1(a + m.b)} ${y}H${r1(x + w)}" ${st}/>`); }).join('') };
  }
  // Wiederholung: gerade hindurch, der Rückweg führt durch den Inhalt
  const m = mass(e.e, F, !rueck), w = m.b + 2 * 24, d = m.o + 12; return { b: w, o: 6, u: d + m.u, z: (x, y) => `<path d="M${r1(x)} ${y}h${r1(w)}M${r1(x + w - Rr - 4)} ${y}q${Rr} 0 ${Rr} ${Rr}V${y + d - Rr}q0 ${Rr} ${-Rr} ${Rr}H${r1(x + 24 + m.b)}M${r1(x + 24)} ${y + d}H${r1(x + Rr + 4)}q${-Rr} 0 ${-Rr} ${-Rr}V${y + Rr}q0 ${-Rr} ${Rr} ${-Rr}" ${st}/><path d="M${r1(rueck ? x + w - 4 : x + 4)} ${y + d / 2 - 4}l-4 8h8z" fill="${F.ink}" transform="rotate(0)"/>` + m.z(x + 24, y + d) };
}
export function syntaxSvg(b, F) {
  let R; try { R = liesEbnf(b.text ?? ''); } catch (e) { return { svg: zeilen([e.message], 0, 12, { F, anker: 'start', farbe: F.rot }), b: textBreite(e.message) + 10, h: 26, fehler: e.message }; }
  let y = 0, o = '', w = 0; for (const r of R) { const m = mass(r.e, F); o += zeilen([r.name], 0, y + 8, { F, anker: 'start', px: 15, fett: true }); const yy = y + 28 + m.o; o += `<path d="M0 ${yy - 7}v14M0 ${yy}h22" fill="none" stroke="${F.ink}" stroke-width="1.6"/>` + m.z(22, yy) + `<path d="M${r1(22 + m.b)} ${yy}h20" stroke="${F.ink}" stroke-width="1.6"/><path d="M${r1(46 + m.b)} ${yy}l-11 -5v10z" fill="${F.ink}"/>`; w = Math.max(w, 48 + m.b, textBreite(r.name, 15, true)); y = yy + m.u + 26; }
  return { svg: o, b: Math.max(w, 60), h: Math.max(20, y - 20) };
}
