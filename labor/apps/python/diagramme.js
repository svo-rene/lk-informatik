// Struktogramm (Nassi-Shneiderman) und Klassendiagramm aus dem Quelltext.
import { parse } from '../../vendor/pyparser.js';
import { esc } from '../../js/kern.js';

/** Eine Anweisung als Text ohne Kommentar; bei Kopfzeilen (if, while, def …) nur bis zum Doppelpunkt. */
export function logisch(zeilen, ab, kopf, spalte = 1) {
  let t = '', tief = 0, q = null;
  for (let z = ab - 1; z < zeilen.length; z++) {
    const s = zeilen[z];
    for (let i = z === ab - 1 ? spalte - 1 : 0; i < s.length; i++) { // bei „a = 1; b = 2“ beginnt der Befehl mitten in der Zeile
      const c = s[i];
      if (q) { t += c; if (c === '\\') { t += s[++i] ?? ''; } else if (s.startsWith(q, i)) { t += q.slice(1); i += q.length - 1; q = null; } continue; }
      if (c === '#') break;
      if (c === '"' || c === "'") { q = s.startsWith(c.repeat(3), i) ? c.repeat(3) : c; t += q; i += q.length - 1; continue; }
      if ('([{'.includes(c)) tief++; if (')]}'.includes(c)) tief--;
      if (kopf && c === ':' && !tief && !/\blambda\b[^:]*$/.test(t)) return t.trim();
      if (!kopf && c === ';' && !tief) return t.trim();
      t += c;
    }
    if (q?.length === 3) { t += '\n'; continue; }
    if (tief <= 0 && !s.trimEnd().endsWith('\\')) break;
    t = t.replace(/\\\s*$/, '').trimEnd() + ' ';
  }
  return t.trim();
}
/** Ausdruck um d (1 oder −1) verschoben: aus „n + 1“ und −1 wird „n“, nicht „(n + 1) - 1“. */
function verschoben(t, d) {
  if (/^-?\d+$/.test(t)) return String(+t + d);
  const m = /^[\w.()[\]\s+\-*/%]+$/.test(t) && !/\b(if|else|and|or|not|in|is)\b/.test(t) && t.match(/^(.*[\w)\]])\s*([+-])\s*(\d+)$/); // nur schlichte Rechnungen
  if (m) { const k = (m[2] === '+' ? +m[3] : -m[3]) + d; return k ? `${m[1]} ${k > 0 ? '+' : '-'} ${Math.abs(k)}` : m[1]; }
  return d > 0 ? `${t} + 1` : /^[\w.()[\]]+$/.test(t) ? `${t} - 1` : `(${t}) - 1`;
}
const teile = (t) => { const r = []; let tief = 0, q = '', a = ''; for (const c of t) { if (q) { if (c === q) q = ''; } else if ('"\''.includes(c)) q = c; else if ('([{'.includes(c)) tief++; else if (')]}'.includes(c)) tief--; if (c === ',' && !tief && !q) { r.push(a.trim()); a = ''; } else a += c; } if (a.trim()) r.push(a.trim()); return r; };

/** An „=“ teilen, das zuweist: nicht in Texten, nicht in Klammern, kein Vergleich */
function anGleich(t) {
  const r = ['']; let tief = 0, q = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { r[r.length - 1] += c; if (c === '\\') r[r.length - 1] += t[++i] ?? ''; else if (c === q) q = ''; continue; }
    if (c === '"' || c === "'") q = c; else if ('([{'.includes(c)) tief++; else if (')]}'.includes(c)) tief--;
    if (c === '=' && !tief && t[i + 1] !== '=' && !/[=!<>:]/.test(t[i - 1] ?? '')) r.push(''); else r[r.length - 1] += c;
  }
  return r.map((x) => x.trim());
}
const umklammert = (t) => { if (t[0] !== '(' || !t.endsWith(')')) return false; let tief = 0; for (let i = 0; i < t.length; i++) { if (t[i] === '(') tief++; if (t[i] === ')' && !--tief) return i === t.length - 1; } return false; };
const ruf = (v, n) => v?.type === 'Call' && v.func.type === 'Name' && v.func.id === n;
/** Braucht der Wert Klammern, wenn „x *= Wert“ als „x ← x * Wert“ erscheint? */
const klammer = (op, v, t) => (umklammert(t) || !(['IfExp', 'BoolOp', 'Compare', 'Lambda', 'UnaryOp'].includes(v.type) || (v.type === 'BinOp' && !(op === '+' && ['+', '-', '*', '/', '//', '%', '**'].includes(v.op)))) ? t : `(${t})`);
export function einfach(st, Z) {
  const t = logisch(Z, st.line, false, st.col), v = st.value;
  if (st.type === 'Return') return t === 'return' ? 'Ende der Funktion' : 'Rückgabe: ' + t.slice(6).trim();
  if (st.type === 'Break') return 'Schleife verlassen';
  if (st.type === 'Continue') return 'nächster Durchlauf';
  let m;
  if (st.type === 'Expr' && ruf(v, 'print') && (m = t.match(/^print\s*\((.*)\)$/s))) {
    const l = teile(m[1]), wert = (n) => l.find((x) => new RegExp(`^${n}\\s*=`).test(x))?.replace(/^\w+\s*=\s*/, ''), ende = wert('end'), sep = wert('sep');
    return 'Ausgabe: ' + (l.filter((x) => !/^(sep|end|flush)\s*=(?!=)/.test(x)).join(', ') || (ende ? '""' : 'Leerzeile')) + (sep ? ` (getrennt durch ${sep})` : '') + (!ende ? '' : /^(""|'')$/.test(ende) ? ' (ohne Zeilenwechsel)' : ` (danach ${ende})`);
  }
  if (st.type === 'Assign' && st.targets.length === 1) {
    const art = ['int', 'float', 'str'].find((x) => ruf(v, x) && v.args.length === 1 && ruf(v.args[0], 'input'));
    if (art || ruf(v, 'input')) return `Eingabe: ${anGleich(t)[0]} (${art === 'int' ? 'ganze Zahl' : art === 'float' ? 'Zahl' : 'Text'})`;
  }
  if (st.type === 'AugAssign' && (m = t.match(/^(.+?)\s*(\/\/|\*\*|>>|<<|[+\-*/%&|^])=\s*(.*)$/s))) return `${m[1]} ← ${m[1]} ${m[2]} ${klammer(m[2], v, m[3])}`;
  if (st.type === 'Assign') return anGleich(t).join(' ← ');
  if (st.type === 'AnnAssign' && v) { const [z, ...w] = anGleich(t); return `${z.replace(/\s*:.*$/s, '')} ← ${w.join('=')}`; }
  return t;
}
export function schleifenkopf(st, Z) {
  const t = logisch(Z, st.line, true, st.col);
  if (st.type === 'While') { const b = t.replace(/^while\s*/, ''); return b === 'True' ? 'wiederhole endlos' : 'wiederhole, solange ' + b; }
  const m = t.match(/^for\s+(.*?)\s+in\s+(.*)$/s); if (!m) return t;
  const r = m[2].match(/^range\((.*)\)$/s);
  if (!r) return `wiederhole für jedes ${m[1]} in ${m[2]}`;
  const [a, b, c] = teile(r[1]);
  if (b === undefined) return `zähle ${m[1]} von 0 bis ${verschoben(a, -1)}`;
  if (c && /^-/.test(c)) return `zähle ${m[1]} von ${a} abwärts bis ${verschoben(b, 1)}${c === '-1' ? '' : ', Schrittweite ' + c}`;
  return `zähle ${m[1]} von ${a} bis ${verschoben(b, -1)}${c ? ', Schrittweite ' + c : ''}`;
}
const s = (t, k = '') => `<div class="s ${k}">${esc(t)}</div>`;
function block(l, Z) {
  const gut = l.filter((x) => !(x.type === 'Expr' && x.value.type === 'Const' && typeof x.value.value === 'string') && !['FunctionDef', 'ClassDef', 'Import', 'ImportFrom', 'Global', 'Nonlocal'].includes(x.type));
  return gut.length ? gut.map((x) => bau(x, Z)).join('') : '<div class="s leer">–</div>';
}
function bau(st, Z) {
  switch (st.type) {
    case 'If': return `<div class="v"><div class="kopfzeile"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L50 100L100 0" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke"/></svg><span>${esc(logisch(Z, st.line, true, st.col).replace(/^(el)?if\s*/, ''))}</span><small>ja</small><small>nein</small></div><div class="arme"><div>${block(st.body, Z)}</div><div>${block(st.orelse ?? [], Z)}</div></div></div>`;
    case 'While': case 'For': return `<div class="w">${s(schleifenkopf(st, Z))}<div>${block(st.body, Z)}</div></div>${st.orelse?.length ? block(st.orelse, Z) : ''}`;
    case 'With': return `<div class="w">${s('mit ' + logisch(Z, st.line, true, st.col).replace(/^with\s*/, ''))}<div>${block(st.body, Z)}</div></div>`;
    case 'Try': return `<div class="w">${s('versuche')}<div>${block(st.body, Z)}</div></div>` + (st.handlers ?? []).map((x) => `<div class="w">${s('bei einem Fehler' + (x.exc?.id ?? x.type?.id ? ' ' + (x.exc?.id ?? x.type.id) : ''))}<div>${block(x.body, Z)}</div></div>`).join('') + (st.finalbody?.length ? `<div class="w">${s('zum Schluss immer')}<div>${block(st.finalbody, Z)}</div></div>` : '');
    case 'Pass': return s('–', 'leer');
    default: return s(einfach(st, Z));
  }
}
export const kopfText = (f, Z) => logisch(Z, f.line, true).replace(/^(async\s+)?def\s+/, '');
export function struktogramm(code) {
  const b = parse(code), Z = code.split('\n'), out = [];
  const nimm = (l, vor = '') => { for (const x of l) if (x.type === 'FunctionDef') { let z = x.line; while (z <= Z.length && !/^\s*(async\s+)?def\b/.test(Z[z - 1])) z++; out.push(`<figure><h3>${esc(vor + kopfText({ line: z }, Z))}</h3><div class="nsd">${block(x.body, Z)}</div></figure>`); nimm(x.body, vor); } else if (x.type === 'ClassDef') nimm(x.body, x.name + '.'); };
  const haupt = b.body.filter((x) => !['FunctionDef', 'ClassDef', 'Import', 'ImportFrom'].includes(x.type) && !(x.type === 'Expr' && x.value.type === 'Const'));
  if (haupt.length) out.push(`<figure><h3>Hauptprogramm</h3><div class="nsd">${block(haupt, Z)}</div></figure>`);
  nimm(b.body);
  return out.join('');
}

// ---------------------------------------------------------------- Klassen
const art = (v, klassen) => {
  if (!v) return '';
  if (v.type === 'Const') return v.value === null ? '' : typeof v.value === 'string' ? 'str' : typeof v.value === 'boolean' ? 'bool' : typeof v.value === 'object' ? 'float' : 'int';
  if (v.type === 'JoinedStr') return 'str'; if (['List', 'Dict', 'Set', 'Tuple'].includes(v.type)) return v.type.toLowerCase(); if (v.type === 'ListComp') return 'list';
  if (v.type === 'Call' && v.func.type === 'Name' && (klassen.has(v.func.id) || ['int', 'float', 'str', 'list', 'dict', 'set', 'bool'].includes(v.func.id))) return v.func.id;
  return '';
};
const anmerkung = (a) => (!a ? '' : a.type === 'Name' ? a.id : a.type === 'Const' ? String(a.value) : a.type === 'Subscript' ? `${anmerkung(a.value)}[${anmerkung(a.index)}]` : a.type === 'Tuple' ? a.elts.map(anmerkung).join(', ') : a.type === 'BinOp' ? `${anmerkung(a.left)} | ${anmerkung(a.right)}` : a.attr ?? '');
function geh(l, f) { for (const x of l) { f(x); for (const k of ['body', 'orelse', 'finalbody']) if (Array.isArray(x[k])) geh(x[k], f); for (const e of x.handlers ?? []) geh(e.body, f); } }
export function klassen(code) {
  const b = parse(code).body, alle = b.filter((x) => x.type === 'ClassDef'), namen = new Set(alle.map((c) => c.name));
  const fremd = []; // „knoten.next = neu“: [Attribut, Klasse des Werts]
  const l = alle.map((c) => {
    const attr = new Map(), kennt = new Set(), setze = (n, t) => { if (!attr.get(n)) attr.set(n, t || attr.get(n) || ''); for (const w of t?.match(/\w+/g) ?? []) if (namen.has(w)) kennt.add(w); };
    for (const x of c.body) { if (x.type === 'AnnAssign' && x.target.type === 'Name') setze(x.target.id, anmerkung(x.annotation)); if (x.type === 'Assign' && x.targets[0].type === 'Name') setze(x.targets[0].id, art(x.value, namen)); }
    const meth = c.body.filter((x) => x.type === 'FunctionDef'), eigene = []; // „neu.next = self.kopf“: erst am Ende ist der Typ von kopf bekannt
    for (const m of [...meth].sort((p, q) => (q.name === '__init__') - (p.name === '__init__'))) {
      const typ = new Map(m.params.map((p) => [p.name, anmerkung(p.annotation)]));
      geh(m.body, (x) => {
        const v = x.value, selbst = (z) => z.type === 'Attribute' && z.value.type === 'Name' && z.value.id === m.params[0]?.name, ein = (z, w) => { if (selbst(z)) setze(z.attr, w); };
        if (x.type === 'Assign') for (const z of x.targets) {
          if (z.type === 'Tuple') { z.elts.forEach((e, i) => ein(e, v.type === 'Tuple' ? art(v.elts[i], namen) : '')); continue; }
          const w = art(v, namen) || (v.type === 'Name' ? typ.get(v.id) : '');
          if (z.type === 'Name' && namen.has(w)) typ.set(z.id, w); // neu = Node(data)
          if (z.type === 'Attribute' && !selbst(z)) { if (namen.has(w)) fremd.push([z.attr, w]); else if (selbst(v)) eigene.push([z.attr, v.attr]); }
          ein(z, w);
        }
        if (x.type === 'AnnAssign') ein(x.target, anmerkung(x.annotation));
        // self.liste.append(Klasse(…))
        const r = x.type === 'Expr' && v.type === 'Call' ? v : null; if (r?.func.attr === 'append' && r.func.value.type === 'Attribute') { const a = r.args[0], t = art(a, namen) || (a?.type === 'Name' ? typ.get(a.id) : ''); if (namen.has(t)) kennt.add(t); }
      });
    }
    for (const [name, von] of eigene) if (namen.has(attr.get(von))) fremd.push([name, attr.get(von)]);
    return { name: c.name, eltern: c.bases.map((e) => e.id ?? e.attr).filter(Boolean), attribute: [...attr].map(([name, typ]) => ({ name, typ })), kennt: [...kennt], methoden: meth.map((m) => ({ name: m.name, statisch: (m.decorators ?? []).some((d) => ['staticmethod', 'classmethod'].includes(d.id)), params: m.params.slice((m.decorators ?? []).some((d) => d.id === 'staticmethod') ? 0 : 1).map((p) => p.name + (p.annotation ? ': ' + anmerkung(p.annotation) : '')), ergebnis: anmerkung(m.returns) })) };
  });
  // Zuweisung an ein Attribut eines anderen Objekts: gehört zur Klasse, wenn nur eine das Attribut hat.
  for (const [name, typ] of fremd) {
    const k = l.filter((x) => x.attribute.some((a) => a.name === name)); if (k.length !== 1) continue;
    const a = k[0].attribute.find((x) => x.name === name); if (!a.typ) a.typ = typ; if (!k[0].kennt.includes(typ)) k[0].kennt.push(typ);
  }
  return l;
}
const sicht = (n) => (/^__.*__$/.test(n) ? ['+', n] : n.startsWith('__') ? ['−', n.slice(2)] : n.startsWith('_') ? ['#', n.slice(1)] : ['+', n]);
export function klassendiagramm(code) {
  const l = klassen(code); if (!l.length) return '';
  const da = new Map(l.map((k) => [k.name, k]));
  const stufe = (k, n = 0) => (n > 20 ? 0 : Math.max(0, ...k.eltern.filter((e) => da.has(e)).map((e) => 1 + stufe(da.get(e), n + 1))));
  const Z = 20, W = 8.45, reihen = [];
  for (const k of l) {
    k.a = k.attribute.map((x) => { const [v, n] = sicht(x.name); return `${v} ${n}${x.typ ? ': ' + x.typ : ''}`; });
    k.m = k.methoden.map((x) => { const [v, n] = sicht(x.name); return `${v} ${n}(${x.params.join(', ')})${x.ergebnis && x.ergebnis !== 'null' ? ': ' + x.ergebnis : ''}`; });
    const fremd = k.eltern.filter((e) => !da.has(e) && e !== 'object'); k.kopf = fremd.length ? `erbt von ${fremd.join(', ')}` : '';
    k.b = Math.max(130, ...[k.name, k.kopf, ...k.a, ...k.m].map((t) => t.length * W + 24)); k.h = 34 + (k.kopf ? 18 : 0) + (Math.max(1, k.a.length) + Math.max(1, k.m.length)) * Z + 24; (reihen[stufe(k)] ??= []).push(k);
  }
  let y = 20, breit = 0;
  for (const r of reihen) { breit = Math.max(breit, r.reduce((a, k) => a + k.b + 70, -70)); }
  for (const r of reihen) { let x = 20 + (breit - r.reduce((a, k) => a + k.b + 70, -70)) / 2; for (const k of r) { k.x = x; k.y = y; x += k.b + 70; } y += Math.max(...r.map((k) => k.h)) + 70; }
  const mitte = (k) => [k.x + k.b / 2, k.y + k.h / 2], rand = (k, [zx, zy]) => { const [cx, cy] = mitte(k), dx = zx - cx, dy = zy - cy, f = Math.min(dx ? k.b / 2 / Math.abs(dx) : 9, dy ? k.h / 2 / Math.abs(dy) : 9); return [cx + dx * f, cy + dy * f]; };
  let o = '', linien = '';
  for (const k of l) {
    for (const e of k.eltern) if (da.has(e)) { const p = da.get(e), x1 = k.x + k.b / 2, x2 = p.x + p.b / 2, yu = p.y + p.h, ym = k.y - 34; linien += `<path d="M${x1} ${k.y}V${ym}H${x2}V${yu + 14}" fill="none" stroke="var(--ink)" stroke-width="1.5"/><path d="M${x2} ${yu}l-9 15h18z" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/>`; }
    for (const z of k.kennt) { const p = da.get(z);
      if (p === k) { const r = k.x + k.b, y0 = k.y + 9; linien += `<path d="M${r} ${y0}h28v28h-28M${r + 11} ${y0 + 23}L${r} ${y0 + 28}L${r + 11} ${y0 + 33}" fill="none" stroke="var(--ink)" stroke-width="1.5"/><text x="${r + 3}" y="${y0 - 6}" font-size="13">kennt</text>`; continue; }
      const a = rand(k, mitte(p)), b = rand(p, mitte(k)), w = Math.atan2(b[1] - a[1], b[0] - a[0]), g = (d) => `${b[0] - 12 * Math.cos(w + d)} ${b[1] - 12 * Math.sin(w + d)}`; linien += `<path d="M${a.join(' ')}L${b.join(' ')}M${g(0.45)}L${b.join(' ')}L${g(-0.45)}" fill="none" stroke="var(--ink)" stroke-width="1.5"/><text x="${(a[0] + b[0]) / 2}" y="${(a[1] + b[1]) / 2 - 7}" text-anchor="middle" font-size="13">kennt</text>`; }
    let zy = k.y + 23; o += `<rect x="${k.x}" y="${k.y}" width="${k.b}" height="${k.h}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.5"/><path d="M${k.x} ${k.y}h${k.b}v${k.kopf ? 52 : 34}h${-k.b}z" fill="var(--a-weich)" stroke="var(--ink)" stroke-width="1.5"/><text x="${k.x + k.b / 2}" y="${zy}" text-anchor="middle" font-weight="700" font-size="15">${esc(k.name)}</text>`;
    if (k.kopf) o += `<text x="${k.x + k.b / 2}" y="${(zy += 18)}" text-anchor="middle" font-size="13">${esc(k.kopf)}</text>`;
    zy = k.y + (k.kopf ? 52 : 34) + 4; for (const t of k.a) o += `<text x="${k.x + 10}" y="${(zy += Z) - 4}">${esc(t)}</text>`; if (!k.a.length) zy += Z; zy += 6; o += `<path d="M${k.x} ${zy}h${k.b}" stroke="var(--ink)" stroke-width="1.5"/>`; zy += 4; for (const t of k.m) o += `<text x="${k.x + 10}" y="${(zy += Z) - 4}">${esc(t)}</text>`;
  }
  const w = breit + (l.some((k) => k.kennt.includes(k.name)) ? 90 : 40); // Platz für die Schleife rechts
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${y - 40}" width="${w}" height="${y - 40}" font-family="var(--code)" font-size="14" fill="var(--ink)" role="img" aria-label="Klassendiagramm">${linien}${o}</svg>`;
}
