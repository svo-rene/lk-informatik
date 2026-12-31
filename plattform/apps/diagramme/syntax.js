// Syntaxdiagramme aus EBNF-Regeln: Name = "a" | [ B ] { C } ( D ) ;
import { textBreite, umbruch, zeilen, r1 } from './formen.js';
import { findeFremd, sagFremd } from '../../js/fremdzeichen.js';
const STRING = `"(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'`;
/** Kommentare (* … *) durch Leerzeichen ersetzen, Zeilen bleiben erhalten */
const ohneKommentare = (t) => t.replace(new RegExp(`${STRING}|\\(\\*[\\s\\S]*?\\*\\)`, 'g'), (m) => (m.startsWith('(*') ? m.replace(/[^\n]/g, ' ') : m));
const zuViel = (z) => `„${z}“ ist zu viel, es gibt keine passende „${{ ')': '(', ']': '[', '}': '{' }[z]}“.`;
/** Zeichen, mit dem die Regeln nichts anfangen können */
function fremd(w) {
  if (w === '"' || w === "'") return 'Das Anführungszeichen wird nicht geschlossen.';
  if (w === '<') return 'Zu „<“ fehlt „>“.';
  if (w === '+' || w === '*') return `„${w}“ gehört nicht zur EBNF. Als Zeichen schreib "${w}", für Wiederholung { }.`;
  if (w === '?') return '„?“ gehört nicht zur EBNF. Als Zeichen schreib "?", für höchstens einmal [ ].';
  const u = findeFremd(w, ['unsichtbar', 'satz']);
  return u ? sagFremd(u) : `„${w}“ steht ohne Anführungszeichen. Schreib "${w}".`;
}
export function liesEbnf(quelle) {
  const text = ohneKommentare(String(quelle ?? '')), zeileBei = (i) => text.slice(0, i).split('\n').length;
  // Was außerhalb der Anführungszeichen sicher nicht geht, zuerst benennen: sonst klagt der Leser über die Folgen
  const blank = text.replace(new RegExp(STRING, 'g'), (m) => m.replace(/[^\n]/g, '_'));
  const sicher = [[/\(\*/, () => 'Der Kommentar wird nicht mit *) beendet.'], [/->|=>/, (m) => `Statt ${m} schreib =.`], [/\.{2,}|…/, (m) => `„${m}“ versteht das Diagramm nicht, zähle alle Zeichen auf.`]].map(([r, sag]) => { const m = blank.match(r); return m && [m.index, sag(m[0])]; }).filter(Boolean);
  const q = findeFremd(blank, ['anfuehrung']);
  if (q) { const innen = text.slice(q.stelle + 1).match(/^([^„“”‚‘’«»\n]+)[„“”‚‘’«»]/)?.[1]; sicher.push([q.stelle, /[„“”«»]/.test(q.zeichen) && innen ? `Benutze gerade Anführungszeichen "${innen}", nicht „${innen}“.` : sagFremd(q)]); }
  const erstes = sicher.sort((x, y) => x[0] - y[0])[0];
  if (erstes) throw new Error(`Zeile ${zeileBei(erstes[0])}: ${erstes[1]}`);

  const tok = [...text.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|(::=|:=|→|[=|,;.()[\]{}])|<([^<>\n]+)>|([\wÄÖÜäöüß-]+)|(\S)/g)].map((m) => { const z = zeileBei(m.index); return m[1] !== undefined || m[2] !== undefined ? { a: 't', w: m[1] ?? m[2], z } : m[3] ? { a: m[3] === '→' || m[3] === '::=' || m[3] === ':=' ? '=' : m[3], z } : m[4] || m[5] ? { a: 'n', w: m[4] ?? m[5], z } : { a: '?', w: m[6], z }; });
  let i = 0; const fehler = (t) => { throw new Error(`Zeile ${tok[Math.min(i, tok.length - 1)]?.z ?? 1}: ${t}`); }, ist = (a) => tok[i]?.a === a, regelnAnfang = () => ist('n') && tok[i + 1]?.a === '=';
  const alt = () => { const l = [folge()]; while (ist('|')) { i++; l.push(folge()); } return l.length > 1 ? { a: 'alt', l } : l[0]; };
  const folge = () => { const l = []; for (;;) { if (ist(',')) { i++; continue; } if (!tok[i] || ['|', ')', ']', '}', ';', '.'].includes(tok[i].a) || regelnAnfang()) break; l.push(atom()); } return l.length === 1 ? l[0] : { a: 'folge', l }; };
  const atom = () => { const t = tok[i]; if (t.a === 't' || t.a === 'n') { i++; return t; } for (const [auf, zu, a] of [['(', ')', null], ['[', ']', 'opt'], ['{', '}', 'wdh']]) if (t.a === auf) { i++; const e = alt(); if (!ist(zu)) fehler(`Hier fehlt „${zu}“.`); i++; return a ? { a, e } : e; } return fehler(t.a === '?' ? fremd(t.w) : t.a === '=' ? 'Ein „=“ steht nur direkt hinter dem Namen der Regel.' : `„${t.a}“ passt hier nicht.`); };
  const R = [];
  while (i < tok.length) {
    if (!regelnAnfang()) {
      const t = tok[i];
      if ([')', ']', '}'].includes(t.a)) fehler(zuViel(t.a));
      if (t.a === ';' || t.a === '.') fehler(`Ein „${t.a}“ ist zu viel.`);
      if (t.a === '?') fehler(fremd(t.w));
      if (t.a === 'n' && tok[i + 1]?.a === 'n' && tok[i + 2]?.a === '=') fehler(`Zwischen „${t.w}“ und „${tok[i + 1].w}“ steht ein Leerzeichen. Namen schreibst du in einem Wort.`);
      fehler('Eine Regel beginnt mit Name = …');
    }
    const name = tok[i].w; i += 2; const e = alt();
    if ([')', ']', '}'].includes(tok[i]?.a)) fehler(zuViel(tok[i].a));
    if (ist(';') || ist('.')) i++; R.push({ name, e });
  }
  return R;
}
/** Regeln, die sich zeichnen lassen, aber wohl anders gemeint sind: [{ art: 'hinweis', text }] */
export function ebnfHinweise(text) {
  let R; try { R = liesEbnf(text); } catch { return []; }
  const da = new Set(R.map((r) => r.name)), ohneRegel = [], suche = (e) => { if (!e) return; if (e.a === 'n') { if (!da.has(e.w)) ohneRegel.push(e.w); } else { e.l?.forEach(suche); suche(e.e); } };
  R.forEach((r) => suche(r.e));
  const zahl = ohneRegel.find((w) => /^\d+$/.test(w)), l = [];
  if (ohneRegel.includes('oder')) l.push('Für „oder“ gibt es das Zeichen |.');
  if (ohneRegel.includes('-')) l.push('„-“ steht ohne Anführungszeichen. Als Zeichen schreib "-".');
  if (zahl !== undefined) l.push(`Für „${zahl}“ gibt es keine Regel. Zeichen stehen in Anführungszeichen: "${zahl}".`);
  return l.map((t) => ({ art: 'hinweis', text: t }));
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
  let R; try { R = liesEbnf(b.text ?? ''); } catch (e) { const z = umbruch(e.message, 300), h = z.length * 19 + 8; return { svg: zeilen(z, 0, h / 2, { F, anker: 'start', farbe: F.rot }), b: Math.max(...z.map((t) => textBreite(t))) + 10, h, fehler: e.message }; }
  let y = 0, o = '', w = 0; for (const r of R) { const m = mass(r.e, F); o += zeilen([r.name], 0, y + 8, { F, anker: 'start', px: 15, fett: true }); const yy = y + 28 + m.o; o += `<path d="M0 ${yy - 7}v14M0 ${yy}h22" fill="none" stroke="${F.ink}" stroke-width="1.6"/>` + m.z(22, yy) + `<path d="M${r1(22 + m.b)} ${yy}h20" stroke="${F.ink}" stroke-width="1.6"/><path d="M${r1(46 + m.b)} ${yy}l-11 -5v10z" fill="${F.ink}"/>`; w = Math.max(w, 48 + m.b, textBreite(r.name, 15, true)); y = yy + m.u + 26; }
  return { svg: o, b: Math.max(w, 60), h: Math.max(20, y - 20) };
}
