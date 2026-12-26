// Anordnung von Fenster-Bausteinen nach den Regeln von Tk: pack und grid. Reine Rechnung, ohne Seite.
//
// Kind: { b, h (Wunschgröße), layout: { opt } }  →  schreibt x, y, w, hh in das Kind
const paar = (p) => (Array.isArray(p) ? [+p[0] || 0, +p[1] || 0] : [+p || 0, +p || 0]);
const maße = (k) => { const [l, r] = paar(k.layout.opt.padx), [o, u] = paar(k.layout.opt.pady), ix = 2 * (+k.layout.opt.ipadx || 0), iy = 2 * (+k.layout.opt.ipady || 0); return { l, r, o, u, b: k.b + ix, h: k.h + iy }; };
const seite = (k) => String(k.layout.opt.side ?? 'top');
const seitlich = (k) => seite(k) === 'left' || seite(k) === 'right';
const ja = (x) => x === true || x === 1 || x === '1' || x === 'yes' || x === 'true';

/** Wunschgröße eines Behälters mit gepackten Kindern. */
export function packWunsch(kinder) {
  let b = 0, h = 0;
  for (const k of [...kinder].reverse()) { const m = maße(k), kb = m.b + m.l + m.r, kh = m.h + m.o + m.u; if (seitlich(k)) { b += kb; h = Math.max(h, kh); } else { b = Math.max(b, kb); h += kh; } }
  return [b, h];
}
function setzeIn(k, x, y, b, h, anker = 'center', fx = false, fy = false) {
  const m = maße(k), W = Math.max(1, b - m.l - m.r), H = Math.max(1, h - m.o - m.u);
  k.w = fx ? W : Math.min(m.b, W); k.hh = fy ? H : Math.min(m.h, H);
  const a = anker === 'center' ? '' : String(anker).toLowerCase();
  k.x = x + m.l + (a.includes('w') ? 0 : a.includes('e') ? W - k.w : (W - k.w) / 2);
  k.y = y + m.o + (a.includes('n') ? 0 : a.includes('s') ? H - k.hh : (H - k.hh) / 2);
  k.sichtbar = b > 0 && h > 0;
}
export function packen(kinder, b, h) {
  let x = 0, y = 0;
  // zusätzlicher Platz für expand: verteilt auf alle folgenden Kinder derselben Richtung, die sich ausdehnen dürfen
  const dehnung = (i, quer, frei) => { let min = frei, n = 0; for (const k of kinder.slice(i)) { const m = maße(k), g = quer ? m.b + m.l + m.r : m.h + m.o + m.u; if (seitlich(k) === quer) { frei -= g; if (ja(k.layout.opt.expand)) n++; } else if (n) min = Math.min(min, (frei - g) / n); } if (n) min = Math.min(min, frei / n); return min > 0 && n ? min : 0; };
  kinder.forEach((k, i) => {
    const m = maße(k), s = seite(k), f = String(k.layout.opt.fill ?? 'none'); let kb, kh, kx, ky;
    if (seitlich(k)) { kh = h; kb = m.b + m.l + m.r; if (ja(k.layout.opt.expand)) kb += dehnung(i, true, b); kb = Math.min(kb, b); b -= kb; ky = y; if (s === 'left') { kx = x; x += kb; } else kx = x + b; } else { kb = b; kh = m.h + m.o + m.u; if (ja(k.layout.opt.expand)) kh += dehnung(i, false, h); kh = Math.min(kh, h); h -= kh; kx = x; if (s === 'top') { ky = y; y += kh; } else ky = y + h; }
    setzeIn(k, kx, ky, kb, kh, k.layout.opt.anchor ?? 'center', f === 'x' || f === 'both', f === 'y' || f === 'both');
  });
}

function spuren(kinder, was, spanne, groesse, konf) {
  const g = [];
  const an = (i) => { while (g.length <= i) { const c = konf?.[g.length] ?? {}; g.push(+c.minsize || 0); } };
  for (const i of Object.keys(konf ?? {})) if (konf[i].minsize || konf[i].weight) an(+i);
  const brauch = (k) => { const m = maße(k); return groesse === 'b' ? m.b + m.l + m.r : m.h + m.o + m.u; };
  const pad = (i) => 2 * (+konf?.[i]?.pad || 0);
  for (const k of kinder) { const i = +k.layout.opt[was] || 0, n = +k.layout.opt[spanne] || 1; an(i + n - 1); if (n === 1) g[i] = Math.max(g[i], brauch(k) + pad(i)); }
  for (const k of kinder) { const i = +k.layout.opt[was] || 0, n = +k.layout.opt[spanne] || 1; if (n < 2) continue; const da = g.slice(i, i + n).reduce((a, c) => a + c, 0), fehlt = brauch(k) - da; if (fehlt > 0) { const w = Array.from({ length: n }, (_, j) => +konf?.[i + j]?.weight || 0), s = w.reduce((a, c) => a + c, 0); for (let j = 0; j < n; j++) g[i + j] += fehlt * (s ? w[j] / s : 1 / n); } }
  return g;
}
export function gitterWunsch(kinder, spalten, zeilen) { return [spuren(kinder, 'column', 'columnspan', 'b', spalten), spuren(kinder, 'row', 'rowspan', 'h', zeilen)].map((l) => l.reduce((a, c) => a + c, 0)); }
export function gitter(kinder, b, h, spalten, zeilen) {
  const verteile = (g, konf, platz) => {
    const s = g.reduce((a, c) => a + c, 0), w = g.map((_, i) => +konf?.[i]?.weight || 0), ws = w.reduce((a, c) => a + c, 0), rest = platz - s;
    if (ws && rest) g = g.map((x, i) => Math.max(+konf?.[i]?.minsize || 0, x + rest * w[i] / ws));
    const start = ws ? 0 : Math.max(0, rest / 2); // ohne Gewichte steht das Gitter in der Mitte
    let p = start; return g.map((x) => { const a = p; p += x; return [a, x]; });
  };
  const sp = verteile(spuren(kinder, 'column', 'columnspan', 'b', spalten), spalten, b), ze = verteile(spuren(kinder, 'row', 'rowspan', 'h', zeilen), zeilen, h);
  for (const k of kinder) {
    const c = +k.layout.opt.column || 0, r = +k.layout.opt.row || 0, cs = +k.layout.opt.columnspan || 1, rs = +k.layout.opt.rowspan || 1, st = String(Array.isArray(k.layout.opt.sticky) ? k.layout.opt.sticky.join('') : k.layout.opt.sticky ?? '').toLowerCase();
    const l = sp.slice(c, c + cs), z = ze.slice(r, r + rs), summe = (q) => q.reduce((a, e) => a + e[1], 0), fx = st.includes('e') && st.includes('w'), fy = st.includes('n') && st.includes('s');
    setzeIn(k, l[0][0], z[0][0], summe(l), summe(z), (fy ? '' : st.replace(/[ew]/g, '')) + (fx ? '' : st.replace(/[ns]/g, '')) || 'center', fx, fy);
  }
}
export function platzieren(k, b, h) {
  const o = k.layout.opt, z = (r, a, g) => (o[r] === undefined ? 0 : +o[r] * g) + (+o[a] || 0);
  k.w = o.width !== undefined || o.relwidth !== undefined ? z('relwidth', 'width', b) : k.b; k.hh = o.height !== undefined || o.relheight !== undefined ? z('relheight', 'height', h) : k.h;
  const a = String(o.anchor ?? 'nw').toLowerCase(), c = a === 'center';
  k.x = z('relx', 'x', b) - (c || !/[ew]/.test(a) ? k.w / 2 : a.includes('e') ? k.w : 0); k.y = z('rely', 'y', h) - (c || !/[ns]/.test(a) ? k.hh / 2 : a.includes('s') ? k.hh : 0); k.sichtbar = true;
}
