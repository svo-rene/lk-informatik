// Automaten, Grammatiken und reguläre Ausdrücke: reine Rechenlogik ohne Oberfläche (läuft auch in Node, siehe test/).
//
// Automat: { typ, zustaende: [{ id, name, x, y, start, end, aus }], kanten: [{ von, nach, text }], boden, akz, wort }
//   text einer Kante:  DEA/NEA  a, b      Kellerautomat  a,K:AK ; ε,#:#      Turingmaschine  a:b,R      Mealy  a:x
//   Moore: Ausgabe steht am Zustand (aus)

export const TYPEN = {
  DEA: 'Deterministischer endlicher Automat',
  NEA: 'Nichtdeterministischer endlicher Automat',
  DKA: 'Deterministischer Kellerautomat',
  NKA: 'Nichtdeterministischer Kellerautomat',
  TM: 'Turingmaschine',
  MEALY: 'Mealy-Automat',
  MOORE: 'Moore-Automat',
};
export const EPS = 'ε';
export const LEER = '□';
const istEps = (s) => s === '' || s === EPS || s === 'eps' || s === 'epsilon';
const epsAus = (s) => (istEps(s) ? '' : s);
export const zeigeWort = (w) => (w === '' ? EPS : w);

/** Beschriftung einer Kante in einzelne Übergänge zerlegen. Ungültige Teile kommen als { fehler } zurück. */
export function marken(typ, text) {
  const t = String(text ?? '').trim();
  const teile = (typ === 'DEA' || typ === 'NEA' || typ === 'MOORE')
    ? t.split(/[,;\n]/)
    : t.split(/[;\n]/);
  const aus = [];
  for (const roh of teile) {
    const s = roh.trim();
    if (!s) { if (teile.length === 1) aus.push({ fehler: 'ohne Beschriftung', roh: '' }); continue; }
    if (typ === 'DEA' || typ === 'NEA' || typ === 'MOORE') {
      const l = epsAus(s);
      if ([...l].length > 1) aus.push({ fehler: `„${s}“ ist mehr als ein Zeichen (mehrere Zeichen mit Komma trennen)`, roh: s });
      else aus.push({ l, roh: s });
    } else if (typ === 'DKA' || typ === 'NKA') {
      const m = s.replace(/^\((.*?)\)/, '$1').match(/^(.*?)\s*,\s*(.*?)\s*(?::|→|->|\|)\s*(.*)$/);
      if (!m) aus.push({ fehler: `„${s}“: erwartet wird Zeichen,Kellerspitze:neu – zum Beispiel a,#:A#`, roh: s });
      else aus.push({ l: epsAus(m[1].trim()), k: epsAus(m[2].trim()), s: epsAus(m[3].trim()), roh: s });
    } else if (typ === 'TM') {
      const m = s.match(/^(.)\s*(?::|→|->|\|)\s*(.)\s*,\s*([RLNrln])$/u);
      if (!m) aus.push({ fehler: `„${s}“: erwartet wird lesen:schreiben,Richtung – zum Beispiel 1:0,R`, roh: s });
      else aus.push({ l: bandZeichen(m[1]), s: bandZeichen(m[2]), r: m[3].toUpperCase(), roh: s });
    } else if (typ === 'MEALY') {
      const m = s.match(/^(.*?)\s*(?::|\/|→|->)\s*(.*)$/);
      if (!m || !m[1]) aus.push({ fehler: `„${s}“: erwartet wird Eingabe:Ausgabe – zum Beispiel a:1`, roh: s });
      else aus.push({ l: epsAus(m[1].trim()), aus: epsAus(m[2].trim()), roh: s });
    }
  }
  return aus;
}
const bandZeichen = (c) => (c === '_' || c === ' ' || c === LEER ? LEER : c);

/** Kantentext einheitlich schreiben: „ε“ sichtbar, Leerzeichen geordnet. */
export function huebsch(typ, text) {
  const m = marken(typ, text);
  if (m.some((x) => x.fehler)) return String(text ?? '').trim();
  const e = (s) => (s === '' ? EPS : s);
  if (typ === 'DEA' || typ === 'NEA' || typ === 'MOORE') return m.map((x) => e(x.l)).join(', ');
  if (typ === 'TM') return m.map((x) => `${x.l}:${x.s},${x.r}`).join('; ');
  if (typ === 'MEALY') return m.map((x) => `${e(x.l)}:${e(x.aus)}`).join('; ');
  return m.map((x) => `${e(x.l)},${e(x.k)}:${e(x.s)}`).join('; ');
}

/** Alle Übergänge flach: { von, nach, kante (Index), l, … } */
export function uebergaenge(a) {
  return a.kanten.flatMap((k, i) => marken(a.typ, k.text).filter((m) => !m.fehler).map((m) => ({ von: k.von, nach: k.nach, kante: i, ...m })));
}
export const startVon = (a) => a.zustaende.find((z) => z.start);
export const nameVon = (a, id) => a.zustaende.find((z) => z.id === id)?.name ?? '?';

export function alphabet(a) {
  const s = new Set(uebergaenge(a).map((u) => u.l).filter((l) => l !== '' && !(a.typ === 'TM' && l === LEER)));
  return [...s].sort();
}

/** Was am Automaten (noch) nicht stimmt. art: 'fehler' oder 'hinweis' */
export function pruefeAufbau(a) {
  const out = [];
  if (!a.zustaende.length) return out;
  const starts = a.zustaende.filter((z) => z.start);
  if (!starts.length) out.push({ art: 'fehler', text: 'Es gibt noch keinen Startzustand.' });
  if (!a.zustaende.some((z) => z.end) && !['MEALY', 'MOORE'].includes(a.typ) && a.akz !== 'keller') out.push({ art: 'hinweis', text: 'Es gibt noch keinen Endzustand.' });
  const namen = new Map();
  for (const z of a.zustaende) namen.set(z.name, (namen.get(z.name) ?? 0) + 1);
  for (const [n, c] of namen) if (c > 1) out.push({ art: 'fehler', text: `Der Name „${n}“ kommt ${c}-mal vor.` });
  for (const k of a.kanten) for (const m of marken(a.typ, k.text)) if (m.fehler) out.push({ art: 'fehler', text: `Übergang ${nameVon(a, k.von)} → ${nameVon(a, k.nach)}: ${m.fehler}.` });
  const u = uebergaenge(a);
  if (['DEA', 'MEALY', 'MOORE', 'TM'].includes(a.typ)) {
    if (a.typ !== 'TM' && u.some((x) => x.l === '')) out.push({ art: 'fehler', text: `Ein ${a.typ === 'DEA' ? 'DEA' : 'solcher Automat'} hat keine ε-Übergänge. Dafür brauchst du einen NEA.` });
    const gesehen = new Map();
    for (const x of u) {
      const key = x.von + '|' + x.l;
      if (gesehen.has(key) && x.l !== '') out.push({ art: 'fehler', text: `Nicht deterministisch: ${nameVon(a, x.von)} hat für „${x.l}“ mehrere Übergänge.` });
      gesehen.set(key, 1);
    }
    if (a.typ === 'DEA') {
      const al = alphabet(a), fehlt = [];
      for (const z of a.zustaende) for (const c of al) if (!gesehen.has(z.id + '|' + c)) fehlt.push(`${z.name} bei ${c}`);
      if (fehlt.length) out.push({ art: 'hinweis', text: `Unvollständig, es fehlt: ${fehlt.slice(0, 6).join('; ')}${fehlt.length > 6 ? ' …' : ''}` });
    }
  }
  if (a.typ === 'DKA') {
    for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) {
      const x = u[i], y = u[j];
      if (x.von === y.von && x.k === y.k && (x.l === y.l || x.l === '' || y.l === '')) out.push({ art: 'fehler', text: `Nicht deterministisch: ${nameVon(a, x.von)} mit Kellerspitze „${zeigeWort(x.k)}“.` });
    }
  }
  return out;
}

function epsHuelle(u, menge) {
  const s = new Set(menge), stapel = [...menge], kanten = new Set();
  while (stapel.length) {
    const z = stapel.pop();
    for (const x of u) if (x.von === z && x.l === '') { kanten.add(x.kante); if (!s.has(x.nach)) { s.add(x.nach); stapel.push(x.nach); } }
  }
  return { menge: s, kanten };
}

/**
 * Ein Wort Schritt für Schritt abarbeiten.
 * @returns {{ ok: boolean, grund: string, schritte: any[], ausgabe?: string }}
 *   Schritt: { aktiv: id[], kanten: index[], pos, keller?, band?, kopf?, aus? }
 */
export function simuliere(a, wort, { grenze = 5000 } = {}) {
  const start = startVon(a);
  if (!start) return { ok: false, grund: 'Es gibt keinen Startzustand.', schritte: [] };
  const u = uebergaenge(a), w = [...wort], end = new Set(a.zustaende.filter((z) => z.end).map((z) => z.id));
  if (a.typ === 'DEA' || a.typ === 'NEA') {
    let h = epsHuelle(u, [start.id]);
    let akt = h.menge;
    const schritte = [{ aktiv: [...akt], kanten: [...h.kanten], pos: 0 }];
    for (let i = 0; i < w.length; i++) {
      const naechste = new Set(), kanten = new Set();
      for (const x of u) if (akt.has(x.von) && x.l === w[i]) { naechste.add(x.nach); kanten.add(x.kante); }
      h = epsHuelle(u, [...naechste]);
      for (const k of h.kanten) kanten.add(k);
      const vorher = akt;
      akt = h.menge;
      schritte.push({ aktiv: [...akt], kanten: [...kanten], pos: i + 1 });
      if (!akt.size) return { ok: false, grund: `Bei „${w[i]}“ (Zeichen ${i + 1}) gibt es von ${[...vorher].map((z) => nameVon(a, z)).join(', ')} keinen Übergang.`, schritte };
    }
    const ziel = [...akt].filter((z) => end.has(z));
    return ziel.length
      ? { ok: true, grund: `Das Wort ist gelesen, ${ziel.map((z) => nameVon(a, z)).join(', ')} ist Endzustand.`, schritte }
      : { ok: false, grund: `Das Wort ist gelesen, aber ${[...akt].map((z) => nameVon(a, z)).join(', ')} ist kein Endzustand.`, schritte };
  }
  if (a.typ === 'MEALY' || a.typ === 'MOORE') {
    let z = start.id, aus = a.typ === 'MOORE' ? (start.aus ?? '') : '';
    const schritte = [{ aktiv: [z], kanten: [], pos: 0, aus }];
    for (let i = 0; i < w.length; i++) {
      const x = u.find((y) => y.von === z && y.l === w[i]);
      if (!x) return { ok: false, grund: `Bei „${w[i]}“ gibt es von ${nameVon(a, z)} keinen Übergang.`, schritte, ausgabe: aus };
      z = x.nach;
      aus += a.typ === 'MEALY' ? x.aus : (a.zustaende.find((q) => q.id === z).aus ?? '');
      schritte.push({ aktiv: [z], kanten: [x.kante], pos: i + 1, aus });
    }
    return { ok: true, grund: `Ausgabe: ${zeigeWort(aus)}`, schritte, ausgabe: aus };
  }
  if (a.typ === 'TM') {
    let z = start.id, kopf = 0;
    const band = w.length ? w.map(bandZeichen) : [LEER];
    const schritte = [{ aktiv: [z], kanten: [], band: [...band], kopf }];
    for (let n = 0; n < grenze; n++) {
      const x = u.find((y) => y.von === z && y.l === band[kopf]);
      if (!x) {
        const ok = end.has(z), inhalt = band.join('').replaceAll(LEER, ' ').trim();
        return { ok, grund: ok ? `Hält in Endzustand ${nameVon(a, z)} nach ${n} Schritten.` : `Hält in ${nameVon(a, z)}: kein Übergang für „${band[kopf]}“, und ${nameVon(a, z)} ist kein Endzustand.`, schritte, ausgabe: inhalt };
      }
      band[kopf] = x.s;
      if (x.r === 'R' && ++kopf === band.length) band.push(LEER);
      if (x.r === 'L') { if (kopf === 0) band.unshift(LEER); else kopf--; }
      z = x.nach;
      schritte.push({ aktiv: [z], kanten: [x.kante], band: [...band], kopf });
    }
    return { ok: false, grund: `Nach ${grenze} Schritten abgebrochen. Vielleicht hält die Maschine nie.`, schritte: schritte.slice(0, 400) };
  }
  // Kellerautomat: Breitensuche über die Konfigurationen, gezeigt wird ein akzeptierender Weg (sonst der längste)
  const boden = a.boden || '#';
  const konf = [{ z: start.id, pos: 0, keller: boden, vor: null, kante: null }];
  const gesehen = new Set([`${start.id}|0|${boden}`]);
  let weit = konf[0], treffer = null, gekappt = false;
  const fertig = (c) => c.pos === w.length && (a.akz === 'keller' ? c.keller === '' : end.has(c.z));
  for (let i = 0; i < konf.length; i++) {
    if (konf.length > 12000) { gekappt = true; break; }
    const c = konf[i];
    if (c.pos > weit.pos) weit = c;
    if (fertig(c)) { treffer = c; break; }
    for (const x of u) {
      if (x.von !== c.z || (x.l !== '' && x.l !== w[c.pos]) || !c.keller.startsWith(x.k)) continue;
      const k = x.s + c.keller.slice(x.k.length);
      if (k.length > w.length * 3 + 20) { gekappt = true; continue; }
      const n = { z: x.nach, pos: c.pos + (x.l ? 1 : 0), keller: k, vor: c, kante: x.kante };
      const key = `${n.z}|${n.pos}|${n.keller}`;
      if (gesehen.has(key)) continue;
      gesehen.add(key);
      konf.push(n);
    }
  }
  if (!treffer && gekappt) for (const x of kellerWeg(a, u, w, boden, end) ?? []) {
    const c = treffer ?? konf[0]; treffer = { z: x.nach, pos: c.pos + (x.l ? 1 : 0), keller: x.s + c.keller.slice(x.k.length), vor: c, kante: x.kante };
  }
  const weg = [];
  for (let c = treffer ?? weit; c; c = c.vor) weg.unshift({ aktiv: [c.z], kanten: c.kante === null ? [] : [c.kante], pos: c.pos, keller: c.keller });
  const l = weg.at(-1);
  if (treffer) return { ok: true, grund: a.akz === 'keller' ? 'Das Wort ist gelesen und der Keller ist leer.' : `Das Wort ist gelesen, ${nameVon(a, l.aktiv[0])} ist Endzustand.`, schritte: weg };
  return { ok: false, grund: l.pos < w.length ? `Kein Weg liest das ganze Wort. Am weitesten: ${nameVon(a, l.aktiv[0])}, Rest „${w.slice(l.pos).join('')}“, Keller ${zeigeWort(l.keller)}.` : (a.akz === 'keller' ? 'Das Wort ist gelesen, aber der Keller ist nicht leer.' : 'Das Wort ist gelesen, aber kein Endzustand erreicht.'), schritte: weg };
}

/**
 * Kellerautomat exakt entscheiden, auch wenn es unendlich viele Konfigurationen gibt: Für jeden Kopf (Zustand, Stelle,
 * oberstes Zeichen) wird gesammelt, wo der Automat stehen kann, wenn genau dieses Zeichen abgebaut ist.
 * → Folge der Übergänge eines akzeptierenden Wegs oder null
 */
function kellerWeg(a, u, w, boden, end) {
  const B = '\0', regeln = new Map(), fuege = (z, x) => { if (!regeln.has(z)) regeln.set(z, []); regeln.get(z).push(x); };
  u.forEach((x, i) => { const k = [...x.k]; if (k.length < 2) return fuege(x.von, { l: x.l, k: k[0] ?? null, s: [...x.s], nach: x.nach, x });
    k.forEach((c, j) => fuege(j ? `${i}|${j}` : x.von, { l: j ? '' : x.l, k: c, s: j === k.length - 1 ? [...x.s] : [], nach: j === k.length - 1 ? x.nach : `${i}|${j + 1}`, x: j ? null : x })); });
  // Punkt: Regel r am Kopf k, die ersten n neuen Zeichen sind schon abgebaut, jetzt in Zustand z an Stelle p
  const koepfe = new Map(), offen = [], name = (z, p, c) => `${z}\n${p}\n${c}`;
  const kopf = (z, p, c, von) => { const n = name(z, p, c); let k = koepfe.get(n); if (!k) { k = { z, p, c, von, raus: new Map(), warten: [], punkte: new Set() }; koepfe.set(n, k); offen.push({ k, neu: true }); } return k; };
  const punkt = (k, r, s, n, z, p, vor, durch) => { const id = `${r}|${n}|${z}|${p}`; if (!k.punkte.has(id)) { k.punkte.add(id); offen.push({ k, r, s, n, z, p, vor, durch }); } };
  const folge = (q) => { const l = []; for (; q; q = q.vor) { if (q.durch) l.unshift(...folge(q.durch)); if (!q.vor && q.x) l.unshift(q.x); } return l; };
  const start = [...boden, B], anfang = { k: null, s: start, n: 0, z: startVon(a).id, p: 0 };
  const ruf = (q) => { const c = kopf(q.z, q.p, q.s[q.n], q); if (a.akz === 'keller' ? c.c === B && c.p === w.length : c.p === w.length && end.has(c.z)) return c; c.warten.push(q); for (const f of c.raus.values()) weiter(q, f); return null; };
  const weiter = (q, f) => { if (q.k) punkt(q.k, q.r, q.s, q.n + 1, f.z, f.p, q, f); else offen.push({ ...q, n: q.n + 1, z: f.z, p: f.p, vor: q, durch: f }); };
  const bis = (c) => { const l = []; for (let q = c.von; q; q = q.k?.von) l.unshift(...folge(q)); return l; };
  offen.push(anfang);
  while (offen.length) {
    const q = offen.pop();
    if (q.neu) { (regeln.get(q.k.z) ?? []).forEach((r, i) => { if (r.l && r.l !== w[q.k.p] || r.k !== null && r.k !== q.k.c) return; const id = `${i}|0`; if (q.k.punkte.has(id)) return; q.k.punkte.add(id); offen.push({ k: q.k, r: i, s: r.k === null ? [...r.s, q.k.c] : r.s, n: 0, z: r.nach, p: q.k.p + (r.l ? 1 : 0), x: r.x }); }); continue; }
    if (q.n < q.s.length) { const c = ruf(q); if (c) return bis(c); } else { const n = `${q.z}\n${q.p}`; if (!q.k.raus.has(n)) { q.k.raus.set(n, q); for (const x of q.k.warten) weiter(x, q); } }
  }
  return null;
}
export const akzeptiert = (a, w) => simuliere(a, w).ok;

// ---------------------------------------------------------------- Umwandlungen

/** Zustände anordnen: Schichten nach Abstand vom Start. */
export function anordnen(a) {
  const start = startVon(a) ?? a.zustaende[0];
  if (!start) return a;
  const tiefe = new Map([[start.id, 0]]), q = [start.id];
  while (q.length) { const z = q.shift(); for (const k of a.kanten) if (k.von === z && !tiefe.has(k.nach)) { tiefe.set(k.nach, tiefe.get(z) + 1); q.push(k.nach); } }
  const max = Math.max(0, ...tiefe.values());
  for (const z of a.zustaende) if (!tiefe.has(z.id)) tiefe.set(z.id, max + 1);
  const schichten = [];
  for (const z of a.zustaende) (schichten[tiefe.get(z.id)] ??= []).push(z);
  const hoch = Math.max(...schichten.filter(Boolean).map((s) => s.length));
  schichten.forEach((s, i) => s.forEach((z, j) => {
    z.x = 110 + i * 170 + (s.length > 2 && j % 2 ? 40 : 0);
    z.y = 90 + (hoch - 1) * 65 + (j - (s.length - 1) / 2) * 130;
  }));
  return a;
}

const fuegeKante = (kanten, von, nach, l) => {
  const k = kanten.find((x) => x.von === von && x.nach === nach);
  if (k) k.text += ', ' + zeigeWort(l); else kanten.push({ von, nach, text: zeigeWort(l) });
};

/** Potenzmengenkonstruktion. tabelle: [{ name, start, end, ziele: { zeichen: name } }] */
export function neaZuDea(a) {
  const u = uebergaenge(a), al = alphabet(a), start = startVon(a);
  if (!start) throw new Error('Es gibt keinen Startzustand.');
  const ordnung = new Map(a.zustaende.map((z, i) => [z.id, i]));
  const name = (m) => (m.length ? `{${m.map((id) => nameVon(a, id)).join(',')}}` : '∅');
  const norm = (s) => [...s].sort((x, y) => ordnung.get(x) - ordnung.get(y));
  const erste = norm(epsHuelle(u, [start.id]).menge);
  const alle = new Map([[erste.join('|'), { id: 's0', m: erste }]]), liste = [alle.get(erste.join('|'))], kanten = [], tabelle = [];
  for (let i = 0; i < liste.length; i++) {
    const z = liste[i], ziele = {};
    for (const c of al) {
      const m = norm(epsHuelle(u, new Set(u.filter((x) => z.m.includes(x.von) && x.l === c).map((x) => x.nach))).menge);
      const key = m.join('|');
      if (!alle.has(key)) { const n = { id: 's' + alle.size, m }; alle.set(key, n); liste.push(n); }
      fuegeKante(kanten, z.id, alle.get(key).id, c);
      ziele[c] = name(m);
    }
    tabelle.push({ name: name(z.m), start: i === 0, end: z.m.some((id) => a.zustaende.find((q) => q.id === id).end), ziele });
  }
  const dea = { typ: 'DEA', zustaende: liste.map((z, i) => ({ id: z.id, name: tabelle[i].name, x: 0, y: 0, start: i === 0, end: tabelle[i].end })), kanten, wort: a.wort ?? '' };
  return { automat: anordnen(dea), tabelle, alphabet: al };
}

/** Fangzustand ergänzen, bis jeder Zustand für jedes Zeichen genau einen Übergang hat. */
export function vervollstaendige(a, zusatz = []) {
  const n = structuredClone(a), al = [...new Set([...alphabet(a), ...zusatz])].sort(), u = uebergaenge(a);
  const fehlt = [];
  for (const z of n.zustaende) for (const c of al) if (!u.some((x) => x.von === z.id && x.l === c)) fehlt.push([z.id, c]);
  if (!fehlt.length) return { automat: n, ergaenzt: 0 };
  const id = neueId(n.zustaende, 'f');
  n.zustaende.push({ id, name: freierName(n, 'qF'), x: Math.max(...n.zustaende.map((z) => z.x)) / 2 + 60, y: Math.max(...n.zustaende.map((z) => z.y)) + 130, start: false, end: false });
  for (const [z, c] of fehlt) fuegeKante(n.kanten, z, id, c);
  for (const c of al) fuegeKante(n.kanten, id, id, c);
  return { automat: n, ergaenzt: fehlt.length };
}
export const neueId = (liste, p) => { let i = 0; while (liste.some((z) => z.id === p + i)) i++; return p + i; };
export const freierName = (a, p = 'q') => { if (p !== 'q' && !a.zustaende.some((z) => z.name === p)) return p; let i = 0; while (a.zustaende.some((z) => z.name === p + i)) i++; return p + i; };

export function nurErreichbare(a) {
  const n = structuredClone(a), s = startVon(n);
  if (!s) return n;
  const da = new Set([s.id]), q = [s.id];
  while (q.length) { const z = q.pop(); for (const k of n.kanten) if (k.von === z && !da.has(k.nach)) { da.add(k.nach); q.push(k.nach); } }
  n.zustaende = n.zustaende.filter((z) => da.has(z.id));
  n.kanten = n.kanten.filter((k) => da.has(k.von) && da.has(k.nach));
  return n;
}

/** Minimaler DEA (Zustände in Klassen zerlegen, bis sich nichts mehr ändert). */
export function minimiere(a0) {
  const a = nurErreichbare(vervollstaendige(a0.typ === 'NEA' ? neaZuDea(a0).automat : a0).automat);
  const u = uebergaenge(a), al = alphabet(a);
  const ziel = (z, c) => u.find((x) => x.von === z && x.l === c)?.nach;
  let klasse = new Map(a.zustaende.map((z) => [z.id, z.end ? 1 : 0]));
  for (;;) {
    const schluessel = new Map(), neu = new Map();
    for (const z of a.zustaende) {
      const k = [klasse.get(z.id), ...al.map((c) => klasse.get(ziel(z.id, c)))].join('|');
      if (!schluessel.has(k)) schluessel.set(k, schluessel.size);
      neu.set(z.id, schluessel.get(k));
    }
    const vorher = new Set(klasse.values()).size;
    klasse = neu;
    if (schluessel.size === vorher) break;
  }
  const gruppen = new Map();
  for (const z of a.zustaende) { const k = klasse.get(z.id); if (!gruppen.has(k)) gruppen.set(k, []); gruppen.get(k).push(z); }
  const id = (k) => 'm' + k, zustaende = [], kanten = [];
  for (const [k, g] of gruppen) {
    zustaende.push({ id: id(k), name: g.length === 1 ? g[0].name : g.map((z) => z.name).join('/'), x: g.reduce((s, z) => s + z.x, 0) / g.length, y: g.reduce((s, z) => s + z.y, 0) / g.length, start: g.some((z) => z.start), end: g[0].end });
    for (const c of al) fuegeKante(kanten, id(k), id(klasse.get(ziel(g[0].id, c))), c);
  }
  return { automat: anordnen({ typ: 'DEA', zustaende, kanten, wort: a0.wort ?? '' }), vorher: a.zustaende.length, zusammen: [...gruppen.values()].filter((g) => g.length > 1).map((g) => g.map((z) => z.name)) };
}

/** Sind zwei endliche Automaten gleichwertig? Sonst kürzestes Wort, bei dem sie sich unterscheiden. */
export function vergleiche(a, b) {
  const al = [...new Set([...alphabet(a), ...alphabet(b)])].sort();
  const m = [a, b].map((x) => { const u = uebergaenge(x); return { u, end: new Set(x.zustaende.filter((z) => z.end).map((z) => z.id)), start: epsHuelle(u, startVon(x) ? [startVon(x).id] : []).menge }; });
  const key = (p) => p.map((s) => [...s].sort().join(',')).join('#');
  const q = [{ p: [m[0].start, m[1].start], w: '' }], da = new Set([key(q[0].p)]);
  while (q.length) {
    const { p, w } = q.shift();
    const e = p.map((s, i) => [...s].some((z) => m[i].end.has(z)));
    if (e[0] !== e[1]) return { gleich: false, wort: w, a: e[0], b: e[1] };
    for (const c of al) {
      const n = p.map((s, i) => epsHuelle(m[i].u, new Set(m[i].u.filter((x) => s.has(x.von) && x.l === c).map((x) => x.nach))).menge);
      const k = key(n);
      if (!da.has(k)) { da.add(k); q.push({ p: n, w: w + c }); }
    }
  }
  return { gleich: true };
}

// ---------------------------------------------------------------- Reguläre Ausdrücke

export function regexBaum(text) {
  const t = [...text.replace(/\s+/g, '')];
  let i = 0;
  const alt = () => { const l = [folge()]; while (t[i] === '|') { i++; l.push(folge()); } return l.length > 1 ? { t: '|', l } : l[0]; };
  const folge = () => { const l = []; while (i < t.length && t[i] !== '|' && t[i] !== ')') l.push(wdh()); return l.length === 1 ? l[0] : l.length ? { t: '.', l } : { t: 'e' }; };
  const wdh = () => {
    let x = atom();
    while (['*', '+', '?'].includes(t[i])) x = { t: t[i++], x };
    return x;
  };
  const atom = () => {
    const c = t[i++];
    if (c === '(') { const x = alt(); if (t[i] !== ')') throw new Error('Eine Klammer ist nicht geschlossen.'); i++; return x; }
    if (['*', '+', '?'].includes(c)) throw new Error(`Vor „${c}“ fehlt etwas, das wiederholt werden kann.`);
    if (c === '\\') { if (i >= t.length) throw new Error('Nach \\ fehlt ein Zeichen.'); return { t: 'c', c: t[i++] }; }
    if (c === '[') {
      const l = [];
      while (i < t.length && t[i] !== ']') {
        const von = t[i++];
        if (t[i] === '-' && t[i + 1] && t[i + 1] !== ']') { const bis = t[i + 1]; i += 2; for (let k = von.codePointAt(0); k <= bis.codePointAt(0) && l.length < 200; k++) l.push({ t: 'c', c: String.fromCodePoint(k) }); } else l.push({ t: 'c', c: von });
      }
      if (t[i++] !== ']') throw new Error('Eine eckige Klammer ist nicht geschlossen.');
      return l.length === 1 ? l[0] : { t: '|', l };
    }
    if (c === EPS) return { t: 'e' };
    return { t: 'c', c };
  };
  const b = alt();
  if (i < t.length) throw new Error('Es gibt eine schließende Klammer zu viel.');
  return b;
}

/** Regulärer Ausdruck → NEA (Thompson-Konstruktion) oder kompakt ohne ε (kompakt: true). */
export function regexZuNea(text, { kompakt = false } = {}) {
  const baum = regexBaum(text), kanten = [];
  let n = 0;
  const neu = () => 'z' + n++;
  const bau = (b) => {
    const s = neu();
    if (b.t === 'e') { const e = neu(); kanten.push([s, e, '']); return [s, e]; }
    if (b.t === 'c') { const e = neu(); kanten.push([s, e, b.c]); return [s, e]; }
    if (b.t === '.') { n--; let [a0, a1] = bau(b.l[0]); for (const x of b.l.slice(1)) { const [c0, c1] = bau(x); kanten.push([a1, c0, '']); a1 = c1; } return [a0, a1]; }
    if (b.t === '|') { const e = []; for (const x of b.l) { const [c0, c1] = bau(x); kanten.push([s, c0, '']); e.push(c1); } const z = neu(); for (const x of e) kanten.push([x, z, '']); return [s, z]; }
    const [c0, c1] = bau(b.x), z = neu();
    kanten.push([s, c0, ''], [c1, z, '']);
    if (b.t !== '+') kanten.push([s, z, '']);
    if (b.t !== '?') kanten.push([c1, c0, '']);
    return [s, z];
  };
  const [s, e] = bau(baum);
  const ids = [...new Set(kanten.flatMap((k) => [k[0], k[1]]))];
  const a = { typ: 'NEA', zustaende: ids.map((id) => ({ id, name: '', x: 0, y: 0, start: id === s, end: id === e })), kanten: [], wort: '' };
  for (const [x, y, l] of kanten) fuegeKante(a.kanten, x, y, l);
  benenne(a);
  return anordnen(kompakt ? ohneEps(a) : a);
}
function benenne(a) {
  const s = startVon(a), ord = [s.id];
  for (let i = 0; i < ord.length; i++) for (const k of a.kanten) if (k.von === ord[i] && !ord.includes(k.nach)) ord.push(k.nach);
  for (const z of a.zustaende) if (!ord.includes(z.id)) ord.push(z.id);
  a.zustaende.sort((x, y) => ord.indexOf(x.id) - ord.indexOf(y.id)).forEach((z, i) => { z.name = 'q' + i; });
}
/** ε-Übergänge entfernen. */
export function ohneEps(a) {
  const u = uebergaenge(a), n = structuredClone(a);
  n.kanten = [];
  for (const z of n.zustaende) {
    const h = epsHuelle(u, [z.id]).menge;
    z.end = a.zustaende.some((q) => q.end && h.has(q.id));
    const da = new Set();
    for (const x of u) if (h.has(x.von) && x.l !== '' && !da.has(x.nach + x.l)) { da.add(x.nach + x.l); fuegeKante(n.kanten, z.id, x.nach, x.l); }
  }
  const e = nurErreichbare(n);
  benenne(e);
  return anordnen(e);
}

/** Endlicher Automat → regulärer Ausdruck (Zustände nacheinander entfernen). */
export function zuRegex(a) {
  const u = uebergaenge(a), r = new Map();
  const key = (x, y) => x + '>' + y;
  const oder = (x, y) => (x === undefined ? y : y === undefined || x === y ? x : `${x}|${y}`);
  const kl = (x) => ([...x].length === 1 || /^\([^()]*\)$/.test(x) ? x : `(${x})`);
  const teil = (x) => (x === '' ? '' : x.includes('|') && !/^\([^()]*\)$/.test(x) ? `(${x})` : x);
  const set = (x, y, v) => r.set(key(x, y), oder(r.get(key(x, y)), v));
  for (const x of u) set(x.von, x.nach, x.l === '' ? EPS : '|*+?()[]\\'.includes(x.l) ? '\\' + x.l : x.l);
  set('S', startVon(a).id, EPS);
  for (const z of a.zustaende) if (z.end) set(z.id, 'E', EPS);
  const v = (x) => (x === EPS ? '' : teil(x));
  const rest = a.zustaende.map((z) => z.id);
  while (rest.length) {
    rest.sort((x, y) => grad(x) - grad(y));
    const q = rest.shift(), schleife = r.get(key(q, q));
    const alle = ['S', 'E', ...rest];
    for (const x of alle) for (const y of alle) {
      const i = r.get(key(x, q)), o = r.get(key(q, y));
      if (i === undefined || o === undefined) continue;
      const s = schleife && schleife !== EPS ? kl(schleife.replace(/^ε\||\|ε$/g, '')) + '*' : '';
      set(x, y, v(i) + s + v(o) || EPS);
    }
    for (const x of [...alle, q]) { r.delete(key(x, q)); r.delete(key(q, x)); }
  }
  function grad(z) { let e = 0, o = 0; for (const k of r.keys()) { if (k.endsWith('>' + z)) e++; if (k.startsWith(z + '>')) o++; } return e * o; }
  return r.get('S>E') ?? '∅';
}

// ---------------------------------------------------------------- Grammatiken

/**
 * „S -> aS | bA | ε“ zerlegen. Nichtterminale sind Großbuchstaben (auch S1), <Namen> und Wörter wie Raum, die links
 * eine eigene Regel haben. Terminale dürfen in Anführungszeichen stehen. Mit „=“ oder „::=“ gilt EBNF: { } wiederholt,
 * [ ] kann fehlen, ( ) fasst zusammen, Komma und Semikolon trennen nur.
 */
export function lieseGrammatik(text) {
  const regeln = [], fehler = [], roh = [];
  text.replace(/\(\*[\s\S]*?\*\)/g, '').split('\n').forEach((zeile, nr) => {
    const z = zeile.replace(/(^|\s)#.*$/, '').trim();
    if (!z) return;
    const m = z.match(/^(.+?)\s*(::=|->|→|=>|=)\s*(.*)$/);
    if (m) roh.push({ links: m[1], ebnf: /^(::=|=)$/.test(m[2]), rechts: m[3], zeile: nr + 1 });
    else if (roh.length && (z.startsWith('|') || roh.at(-1).ebnf && !/;\s*$/.test(roh.at(-1).rechts))) roh.at(-1).rechts += ' ' + z;
    else fehler.push({ zeile: nr + 1, text: `Zeile ${nr + 1}: Der Pfeil fehlt (S -> aS | b).` });
  });
  const namen = new Set(roh.filter((r) => (r.ebnf ? /^[\p{L}_][\p{L}\d_-]+$/u : /^[A-ZÄÖÜ][a-zäöüß][\p{L}\d_-]+$/u).test(r.links) && !/^[A-ZÄÖÜ][0-9]+$/.test(r.links)).map((r) => r.links));
  const hilfs = new Map(), neu = (n) => { const k = (hilfs.get(n) ?? 0) + 1; hilfs.set(n, k); const zahl = [...String(k)].map((c) => '₀₁₂₃₄₅₆₇₈₉'[c]).join(''); return { s: n.startsWith('<') ? n.slice(0, -1) + zahl + '>' : n + zahl, nt: true }; };
  for (const r of roh) {
    const links = zeichen(r.links, namen), dazu = [];
    if (!links.some((s) => s.nt)) fehler.push({ zeile: r.zeile, text: `Zeile ${r.zeile}: Links steht kein Nichtterminal (Großbuchstabe).` });
    const l = zeichen(r.rechts, namen, r.ebnf); let p = 0;
    const alternativen = (zu) => { const alle = [[]]; while (p < l.length) { const x = l[p++]; if (!x.meta) { alle.at(-1).push(x); continue; } if (x.s === '|') { alle.push([]); continue; }
      const ende = { '{': '}', '[': ']', '(': ')' }[x.s]; if (!ende) { if (x.s === zu) return alle; fehler.push({ zeile: r.zeile, text: `Zeile ${r.zeile}: „${x.s}“ passt zu keiner öffnenden Klammer. Als Zeichen gehört es in Anführungszeichen.` }); continue; }
      const innen = alternativen(ende), n = neu(links[0]?.s ?? 'S'); alle.at(-1).push(n);
      for (const a of innen) dazu.push({ links: [n], rechts: x.s === '{' ? [...a, n] : a, zeile: r.zeile }); if (x.s !== '(') dazu.push({ links: [n], rechts: [], zeile: r.zeile });
    } if (zu) fehler.push({ zeile: r.zeile, text: `Zeile ${r.zeile}: Die schließende Klammer „${zu}“ fehlt.` }); return alle; };
    for (const a of alternativen()) regeln.push({ links, rechts: a, zeile: r.zeile });
    regeln.push(...dazu);
  }
  const nt = new Set(), t = new Set();
  for (const r of regeln) for (const s of [...r.links, ...r.rechts]) (s.nt ? nt : t).add(s.s);
  const defin = new Set(regeln.map((r) => (r.links.length === 1 ? r.links[0].s : null)));
  for (const n of nt) if (!defin.has(n) && !regeln.some((r) => r.links.length > 1 && r.links.some((s) => s.s === n))) fehler.push({ hinweis: true, text: `Für ${n} gibt es keine Regel.` });
  return { regeln, nt: [...nt], t: [...t].sort(), start: regeln[0]?.links.find((s) => s.nt)?.s ?? null, fehler };
}
function zeichen(s, namen, ebnf = false) {
  const out = [], wort = [...namen].sort((a, b) => b.length - a.length);
  for (const m of s.trim().matchAll(/<([^<>]+)>|"([^"]*)"|'([^']*)'|([\p{L}\d_-]+|\S)/gu)) {
    if (m[1]) { out.push({ s: `<${m[1]}>`, nt: true }); continue; }
    if (m[2] !== undefined || m[3] !== undefined) { for (const c of m[2] ?? m[3]) out.push({ s: c, nt: false }); continue; }
    let r = m[4];
    while (r) {
      const n = wort.find((w) => (ebnf ? r === w : r.startsWith(w))), g = r.match(/^[A-ZÄÖÜ][0-9₀-₉]*/u)?.[0];
      if (n) { out.push({ s: n, nt: true }); r = r.slice(n.length); } else if (g) { out.push({ s: g, nt: true }); r = r.slice(g.length); } else {
        const c = [...r][0]; r = r.slice(c.length);
        if (c === "'" && out.at(-1)?.nt) out.at(-1).s += c; else if (c === '|' || ebnf && '{}[]()'.includes(c)) out.push({ s: c, meta: true }); else if (c !== EPS && !(ebnf && ',;'.includes(c))) out.push({ s: c, nt: false });
      }
    }
  }
  return out;
}
export const symbole = (l) => l.map((s) => s.s).join('') || EPS;

/** Chomsky-Typ mit Begründung. */
export function chomsky(g) {
  if (!g.regeln.length) return null;
  const kf = g.regeln.every((r) => r.links.length === 1 && r.links[0].nt);
  const rechtsVorkommt = g.regeln.some((r) => r.rechts.some((s) => s.s === g.start));
  if (kf) {
    const rl = (r) => r.rechts.every((s, i) => !s.nt || i === r.rechts.length - 1), ll = (r) => r.rechts.every((s, i) => !s.nt || i === 0);
    if (g.regeln.every(rl)) return { typ: 3, name: 'regulär (rechtslinear)', grund: 'Links steht immer genau ein Nichtterminal, rechts höchstens eines, und zwar ganz am Ende.' };
    if (g.regeln.every(ll)) return { typ: 3, name: 'regulär (linkslinear)', grund: 'Links steht immer genau ein Nichtterminal, rechts höchstens eines, und zwar ganz am Anfang.' };
    const r = g.regeln.find((x) => !rl(x));
    return { typ: 2, name: 'kontextfrei', grund: `Links steht immer genau ein Nichtterminal. Nicht regulär wegen ${symbole(r.links)} → ${symbole(r.rechts)}.` };
  }
  const kurz = g.regeln.find((r) => r.rechts.length < r.links.length && !(r.rechts.length === 0 && r.links.length === 1 && r.links[0].s === g.start && !rechtsVorkommt));
  const lang = g.regeln.find((r) => r.links.length > 1);
  if (!kurz) return { typ: 1, name: 'kontextsensitiv', grund: `Keine Regel verkürzt. Nicht kontextfrei wegen ${symbole(lang.links)} → ${symbole(lang.rechts)}.` };
  return { typ: 0, name: 'unbeschränkt', grund: `${symbole(kurz.links)} → ${symbole(kurz.rechts)} macht das Wort kürzer.` };
}

/** Ableitungsbaum für ein Wort (kontextfreie Grammatik) oder null. Knoten: { s, kinder } */
export function ableitungsbaum(g, wort) {
  const w = [...wort], n = w.length;
  const da = new Map(); // "N,i,j" → { regel, teile: [[i,j]…] }
  const key = (s, i, j) => `${s},${i},${j}`;
  const passt = (r, i, j) => { // rechte Seite auf w[i..j) verteilen
    const geh = (k, p) => {
      if (k === r.length) return p === j ? [] : null;
      if (!r[k].nt) { if (w[p] !== r[k].s || p >= j) return null; const x = geh(k + 1, p + 1); return x && [[p, p + 1], ...x]; }
      const rest = r.slice(k + 1).filter((s) => !s.nt).length;
      for (let e = k === r.length - 1 ? j : p; e <= j - rest; e++) if (da.has(key(r[k].s, p, e))) { const x = geh(k + 1, e); if (x) return [[p, e], ...x]; }
      return null;
    };
    return geh(0, i);
  };
  for (let len = 0; len <= n; len++) for (let neu = true; neu;) {
    neu = false;
    for (let i = 0; i + len <= n; i++) for (const r of g.regeln) {
      const k = key(r.links[0].s, i, i + len);
      if (da.has(k)) continue;
      const t = passt(r.rechts, i, i + len);
      if (t) { da.set(k, { r, t }); neu = true; }
    }
  }
  const bau = (s, i, j) => { const e = da.get(key(s, i, j)); return { s, nt: true, kinder: e.r.rechts.length ? e.r.rechts.map((x, k) => (x.nt ? bau(x.s, ...e.t[k]) : { s: x.s, kinder: [] })) : [{ s: EPS, kinder: [] }] }; };
  return g.start && da.has(key(g.start, 0, n)) ? bau(g.start, 0, n) : null;
}

/** Linksableitung aus dem Baum: Liste von Satzformen [{ s, nt, neu }] */
export function linksableitung(baum) {
  let form = [baum];
  const out = [[{ s: baum.s, nt: true }]];
  for (;;) {
    const i = form.findIndex((k) => k.nt);
    if (i < 0) return out;
    const kinder = form[i].kinder.filter((k) => k.s !== EPS || k.nt);
    form = [...form.slice(0, i), ...kinder, ...form.slice(i + 1)];
    out.push(form.length ? form.map((k) => ({ s: k.s, nt: !!k.nt, neu: kinder.includes(k) })) : [{ s: EPS, neu: true }]);
  }
}

/** Ableitung durch Probieren (für Typ 0 und 1): kürzeste Folge von Satzformen oder null; undefined = zu groß. */
export function suche(g, wort, grenze = 60000) {
  const ziel = [...wort].join('\u0001'), kuerzt = g.regeln.some((r) => r.rechts.length < r.links.length), max = [...wort].length + (kuerzt ? 6 : 0); let gekappt = false;
  const q = [{ f: [g.start], v: null }], da = new Set([g.start]);
  for (let i = 0; i < q.length; i++) {
    const f = q[i].f;
    if (f.join('\u0001') === ziel) { const w = []; for (let x = q[i]; x; x = x.v) w.unshift(x.f.map((s) => ({ s, nt: g.nt.includes(s) }))); return w; }
    if (q.length > grenze) return undefined;
    for (const r of g.regeln) for (let p = 0; p + r.links.length <= f.length; p++) {
      if (!r.links.every((s, k) => f[p + k] === s.s)) continue;
      const n = [...f.slice(0, p), ...r.rechts.map((s) => s.s), ...f.slice(p + r.links.length)];
      const k = n.join('\u0001');
      if (n.length > max) gekappt = true; else if (!da.has(k)) { da.add(k); q.push({ f: n, v: q[i] }); }
    }
  }
  return gekappt && chomsky(g)?.typ === 0 ? undefined : null;
}
export function erzeugt(g, wort) {
  const c = chomsky(g);
  if (!c) return false;
  return c.typ >= 2 ? !!ableitungsbaum(g, wort) : !!suche(g, wort);
}

/** Kontextfrei: für jedes Nichtterminal alle Wörter bis zur Länge n, n wächst. null, wenn es zu viele werden. */
function kuerzeste(g, anzahl, grenze) {
  const sort = (m) => [...m].sort((a, b) => a.length - b.length || a.localeCompare(b));
  let W = new Map(g.nt.map((n) => [n, new Set()]));
  for (let n = 0; n <= 14; n++) {
    for (let neu = true; neu;) {
      neu = false;
      for (const r of g.regeln) {
        let l = new Set(['']);
        for (const s of r.rechts) { const m = new Set(); for (const x of l) for (const y of s.nt ? W.get(s.s) : [s.s]) if (x.length + y.length <= n) { m.add(x + y); if (m.size > grenze) return null; } l = m; }
        const da = W.get(r.links[0].s); for (const x of l) if (!da.has(x)) { da.add(x); neu = true; }
      }
    }
    if (W.get(g.start).size >= anzahl) break;
  }
  return sort(W.get(g.start)).slice(0, anzahl);
}
/** Die ersten Wörter der Sprache, nach Länge sortiert. */
export function beispielwoerter(g, anzahl = 12, grenze = 20000) {
  if (g.start && g.regeln.every((r) => r.links.length === 1)) { const l = kuerzeste(g, anzahl, grenze); if (l) return l; }
  const out = new Set(), q = [[g.start]], da = new Set([g.start]);
  const maxLen = 14;
  for (let i = 0; i < q.length && i < grenze; i++) {
    const f = q[i];
    if (!f.some((s) => g.nt.includes(s))) { out.add(f.join('')); continue; }
    for (const r of g.regeln) for (let p = 0; p + r.links.length <= f.length; p++) {
      if (!r.links.every((s, k) => f[p + k] === s.s)) continue;
      const n = [...f.slice(0, p), ...r.rechts.map((s) => s.s), ...f.slice(p + r.links.length)], k = n.join('\u0001');
      if (n.length <= maxLen && !da.has(k)) { da.add(k); q.push(n); }
      if (r.links.length === 1) break; // kontextfrei: nur das linkeste Vorkommen
    }
  }
  return [...out].sort((a, b) => a.length - b.length || a.localeCompare(b)).slice(0, anzahl);
}

/** Rechtslineare Grammatik → NEA */
export function grammatikZuNea(g) {
  const c = chomsky(g);
  if (c?.typ !== 3 || !c.name.includes('rechts')) throw new Error('Das geht nur mit einer rechtslinearen Grammatik (Typ 3).');
  const a = { typ: 'NEA', zustaende: g.nt.map((n) => ({ id: 'n' + n, name: n, x: 0, y: 0, start: n === g.start, end: false })), kanten: [], wort: '' };
  let ende = null, h = 0;
  const e = () => { if (!ende) { ende = 'nE*'; a.zustaende.push({ id: ende, name: g.nt.includes('E') ? 'Ende' : 'E', x: 0, y: 0, start: false, end: true }); } return ende; };
  for (const r of g.regeln) {
    let von = 'n' + r.links[0].s;
    const t = r.rechts.filter((s) => !s.nt), nt = r.rechts.find((s) => s.nt);
    if (!r.rechts.length) { a.zustaende.find((z) => z.id === von).end = true; continue; }
    if (!t.length) { fuegeKante(a.kanten, von, 'n' + nt.s, ''); continue; }
    t.forEach((s, i) => {
      const nach = i < t.length - 1 ? `h${h++}` : nt ? 'n' + nt.s : e();
      if (i < t.length - 1) a.zustaende.push({ id: nach, name: `Z${h}`, x: 0, y: 0, start: false, end: false });
      fuegeKante(a.kanten, von, nach, s.s);
      von = nach;
    });
  }
  return anordnen(a);
}

/** Endlicher Automat → rechtslineare Grammatik */
export function automatZuGrammatik(a) {
  const u = uebergaenge(a), start = startVon(a);
  const buchst = 'SABCDEFGHIJKLMNOPQRTUVWXYZ', m = new Map(), ord = [start, ...a.zustaende.filter((z) => z !== start)];
  ord.forEach((z, i) => m.set(z.id, i < 26 ? buchst[i] : `Z${i}`));
  const zeilen = ord.map((z) => { const r = u.filter((x) => x.von === z.id).map((x) => x.l + m.get(x.nach)); if (z.end) r.push(EPS); return r.length ? `${m.get(z.id)} -> ${r.join(' | ')}` : null; });
  return { text: zeilen.filter(Boolean).join('\n'), zuordnung: ord.map((z) => `${z.name} ≙ ${m.get(z.id)}`) };
}

/** Kontextfreie Grammatik → Kellerautomat (raten und vergleichen). */
export function grammatikZuKeller(g) {
  if ((chomsky(g)?.typ ?? 0) < 2) throw new Error('Das geht nur mit einer kontextfreien Grammatik.');
  if (g.nt.some((n) => n.length > 1)) throw new Error('Dafür müssen alle Nichtterminale aus einem Buchstaben bestehen.');
  const m = [...g.regeln.map((r) => `ε,${r.links[0].s}:${symbole(r.rechts)}`), ...g.t.map((t) => `${t},${t}:ε`)];
  return { typ: 'NKA', boden: '#', akz: 'end', wort: '', zustaende: [
    { id: 'z0', name: 'q0', x: 110, y: 160, start: true, end: false }, { id: 'z1', name: 'q1', x: 330, y: 160, start: false, end: false }, { id: 'z2', name: 'q2', x: 550, y: 160, start: false, end: true }],
  kanten: [{ von: 'z0', nach: 'z1', text: `ε,#:${g.start}#` }, { von: 'z1', nach: 'z1', text: m.join('; ') }, { von: 'z1', nach: 'z2', text: 'ε,#:#' }] };
}

/** Chomsky-Normalform (für Grammatiken mit einbuchstabigen Nichtterminalen). Liefert die Zwischenschritte. */
export function cnf(g) {
  if ((chomsky(g)?.typ ?? 0) < 2) throw new Error('Die Chomsky-Normalform gibt es nur für kontextfreie Grammatiken.');
  let R = g.regeln.map((r) => [r.links[0].s, r.rechts.map((s) => ({ ...s }))]);
  const nt = new Set(g.nt), schritte = [];
  let start = g.start;
  const uniq = (l) => { const da = new Set(); return l.filter(([a, b]) => { const k = a + '>' + b.map((s) => s.s).join('\u0001'); return !da.has(k) && da.add(k); }); };
  const text = () => { const o = new Map(); for (const [a, b] of R) { if (!o.has(a)) o.set(a, []); o.get(a).push(symbole(b)); } return [...o].sort((x, y) => (y[0] === start) - (x[0] === start)).map(([a, l]) => `${a} -> ${l.join(' | ')}`).join('\n'); };
  const frei = (p) => { let i = 1; while (nt.has(p + i)) i++; nt.add(p + i); return p + i; };
  // 1. ε-Regeln
  const leer = new Set();
  for (let n = -1; n !== leer.size;) { n = leer.size; for (const [a, b] of R) if (b.every((s) => leer.has(s.s))) leer.add(a); }
  const mitEps = leer.has(start);
  if (leer.size) {
    const neu = [];
    for (const [a, b] of R) { const varianten = b.reduce((l, s) => l.flatMap((v) => (leer.has(s.s) ? [[...v, s], v] : [[...v, s]])), [[]]); for (const v of varianten) if (v.length) neu.push([a, v]); }
    R = uniq(neu);
    if (mitEps) { const s0 = frei('S'); R.unshift([s0, [{ s: start, nt: true }]], [s0, []]); start = s0; }
    schritte.push({ titel: 'ε-Regeln entfernt', text: text() });
  }
  // 2. Kettenregeln
  if (R.some(([, b]) => b.length === 1 && b[0].nt)) {
    const neu = [];
    for (const a of new Set(R.map((r) => r[0]))) {
      const h = new Set([a]), q = [a];
      while (q.length) { const x = q.pop(); for (const [l, b] of R) if (l === x && b.length === 1 && b[0].nt && !h.has(b[0].s)) { h.add(b[0].s); q.push(b[0].s); } }
      for (const x of h) for (const [l, b] of R) if (l === x && !(b.length === 1 && b[0].nt) && (b.length || a === start)) neu.push([a, b]);
    }
    R = uniq(neu);
    schritte.push({ titel: 'Kettenregeln ersetzt', text: text() });
  }
  // 3. Terminale in langen Regeln
  const fuer = new Map(), dazu = [];
  R = R.map(([a, b]) => [a, b.length < 2 ? b : b.map((s) => { if (s.nt) return s; if (!fuer.has(s.s)) { const n = frei('T'); fuer.set(s.s, n); dazu.push([n, [s]]); } return { s: fuer.get(s.s), nt: true }; })]);
  if (dazu.length) { R.push(...dazu); schritte.push({ titel: 'Terminale in langen Regeln ersetzt', text: text() }); }
  // 4. Lange Regeln
  if (R.some(([, b]) => b.length > 2)) {
    const neu = [], rest = new Map();
    for (let [a, b] of R) {
      while (b.length > 2) { const k = b.slice(1).map((s) => s.s).join(' '), da = rest.has(k); if (!da) rest.set(k, frei('H')); const n = rest.get(k); neu.push([a, [b[0], { s: n, nt: true }]]); if (da) { b = null; break; } a = n; b = b.slice(1); }
      if (b) neu.push([a, b]);
    }
    R = uniq(neu);
    schritte.push({ titel: 'Lange Regeln zerlegt', text: text() });
  }
  return { text: text(), schritte };
}

// ---------------------------------------------------------------- Austausch und Prüfen

/** Automat aus einer FLACI-Exportdatei (.json) */
export function ausFlaci(j) {
  const f = j.automaton ?? j, typ = (j.type ?? j.Type ?? 'NEA').toUpperCase();
  if (!TYPEN[typ]) throw new Error(`Den Automatentyp „${typ}“ kenne ich nicht.`);
  const wahr = (x) => x === true || x === 'true';
  const e = (s) => (s === undefined || s === null || s === '' ? EPS : s), band = (c) => (!c || c === (f.StackAlphabet?.[0] ?? '$') ? LEER : bandZeichen(c)); // leeres Feld: erstes Zeichen des Bandalphabets
  const a = { typ, zustaende: [], kanten: [], boden: f.StackAlphabet?.[0] ?? '$', akz: 'end', wort: (f.simulationInput ?? []).join('') };
  for (const z of f.States ?? []) {
    a.zustaende.push({ id: 'f' + z.ID, name: z.Name, x: +z.x || 100, y: +z.y || 100, start: wahr(z.Start), end: wahr(z.Final), aus: Array.isArray(z.Output) ? z.Output.join('') : z.Output ?? '' });
    for (const t of z.Transitions ?? []) {
      const text = (t.Labels ?? []).map((l) => {
        if (!Array.isArray(l)) return e(l);
        if (typ === 'DKA' || typ === 'NKA') return `${e(l[1])},${e(l[0])}:${e(Array.isArray(l[2]) ? l[2].join('') : l[2])}`;
        if (typ === 'TM') return `${band(l[0])}:${band(l[1])},${l[2] ?? 'N'}`;
        return `${e(l[0])}:${e(l[1])}`;
      }).join(['DEA', 'NEA', 'MOORE'].includes(typ) ? ', ' : '; ');
      a.kanten.push({ von: 'f' + t.Source, nach: 'f' + t.Target, text });
    }
  }
  return a;
}

/** Automat im Dateiformat von FLACI: dort hochladbar über „Automat importieren“ */
export function alsFlaci(a, name = 'Automat') {
  const nr = new Map(a.zustaende.map((z, i) => [z.id, i + 1])), eins = new Set(), zwei = new Set(), keller = ['DKA', 'NKA'].includes(a.typ), M = a.kanten.flatMap((k) => marken(a.typ, k.text)).filter((m) => !m.fehler), leer = ['$', '_', '#', '&'].find((c) => !M.some((m) => m.l === c || m.s === c)), e = (c) => (c === LEER ? leer : c); if (keller) zwei.add(a.boden || '#'); if (a.typ === 'TM') zwei.add(leer);
  const label = (m) => { if (keller) { if (m.l) eins.add(m.l); if (m.k) zwei.add(m.k); for (const c of m.s) zwei.add(c); return [m.k, m.l, [...m.s]]; } if (a.typ === 'TM') { for (const c of [m.l, m.s]) if (c !== LEER) eins.add(c); return [e(m.l), e(m.s), m.r]; } if (m.l) eins.add(m.l); if (a.typ === 'MEALY') { if (m.aus) zwei.add(m.aus); return [m.l, m.aus]; } return m.l; };
  const States = a.zustaende.map((z) => { if (a.typ === 'MOORE' && z.aus) zwei.add(z.aus); return { ID: nr.get(z.id), Name: z.name, x: Math.round(z.x), y: Math.round(z.y), Final: !!z.end, Radius: 30, Transitions: a.kanten.filter((k) => k.von === z.id).map((k) => ({ Source: nr.get(k.von), Target: nr.get(k.nach), x: k.von === k.nach ? 0 : a.kanten.some((q) => q.von === k.nach && q.nach === k.von) ? 25 : 0, y: k.von === k.nach ? -150 : 0, Labels: marken(a.typ, k.text).filter((m) => !m.fehler).map(label) })), Start: !!z.start, ...(a.typ === 'MOORE' ? { Output: z.aus ?? '' } : {}) }; });
  const teilweise = ['DEA', 'MOORE', 'MEALY'].includes(a.typ) && a.zustaende.some((z) => new Set(a.kanten.filter((k) => k.von === z.id).flatMap((k) => marken(a.typ, k.text).map((m) => m.l))).size < eins.size);
  return { name, description: '', type: a.typ, automaton: { acceptCache: [], simulationInput: [...(a.wort ?? '')], Alphabet: [...eins].sort(), StackAlphabet: [...zwei, ...(a.typ === 'TM' ? [...eins].sort() : [])], States, ...(teilweise ? { allowPartial: true } : {}) } };
}
/** Grammatik von FLACI: der Text steht im Feld text */
export function grammatikAusFlaci(j) {
  const z = j.text.replace(/\r\n/g, '\n').split('\n'), links = (t) => t.match(/^\s*(\S+)\s*->/)?.[1], nt = new Set(z.map(links).filter(Boolean)), passt = (n) => /^[A-ZÄÖÜ][0-9]*$|^[A-ZÄÖÜ][a-zäöüß][\p{L}\d_-]+$/u.test(n), N = (n) => (passt(n) ? n : `<${n.replace(/[<>]/g, '')}>`);
  const voll = (t) => t.replace(/(\S)\s*\.\.\.?\s*(\S)(?=\s|$)/gu, (m, a, b) => { const l = []; for (let c = a.codePointAt(0); c <= b.codePointAt(0) && l.length < 200; c++) l.push(String.fromCodePoint(c)); return l.length ? l.join(' | ') : m; });
  const T = (w) => (w === '|' ? w : w === 'EPSILON' || w === EPS ? EPS : nt.has(w) ? N(w) : /[A-ZÄÖÜ<>'#|]/.test(w) ? `"${w}"` : w);
  return z.map((t) => { const l = links(t), r = voll(l ? t.slice(t.indexOf('->') + 2) : t).trim().split(/\s+/).filter(Boolean).map(T).join(' '); return l ? `${N(l)} -> ${r}` : r && '  ' + r; }).join('\n').trim() + '\n';
}
export function grammatikFlaci(text, name = 'Grammatik') {
  const g = lieseGrammatik(text), regeln = new Map(), n = (s) => (s.nt ? s.s.replace(/[<>\s]/g, '') : s.s); for (const r of g.regeln) { const l = r.links.map(n).join(' '); regeln.set(l, [...(regeln.get(l) ?? []), r.rechts.map(n).join(' ') || 'EPSILON']); }
  return { name, description: '', language: '', grammar: {}, text: [...regeln].map(([l, r]) => `${l} -> ${r.join(' | ')}`).join('\n') };
}

const wortliste = (s) => s.split(/[,;\s]+/).filter(Boolean).map((w) => epsAus(w));

/** Angaben aus einem Prüfblock gegen den Stand der App halten. */
export function pruefe(stand, spec) {
  const out = [], bereich = spec.bereich ?? 'automat';
  const a = stand.automat;
  const sag = (ok, text) => out.push({ ok, text });
  let test;
  if (bereich === 'grammatik') {
    const g = lieseGrammatik(stand.grammatik ?? '');
    if (!g.regeln.length) return [{ ok: false, text: 'Es gibt noch keine Regeln.' }];
    test = (w) => erzeugt(g, w);
    if (spec.typ) { const c = chomsky(g); sag(String(c.typ) === spec.typ.trim(), `Die Grammatik ist vom Typ ${c.typ}${String(c.typ) === spec.typ.trim() ? '' : `, verlangt ist Typ ${spec.typ}`}.`); }
  } else if (bereich === 'regex') {
    let n;
    try { n = regexZuNea(stand.regex ?? ''); } catch (e) { return [{ ok: false, text: e.message }]; }
    test = (w) => akzeptiert(n, w);
    if (spec.aequivalent) gleich(n);
  } else {
    if (!a.zustaende.length) return [{ ok: false, text: 'Es gibt noch keinen Zustand.' }];
    const f = pruefeAufbau(a).filter((x) => x.art === 'fehler');
    if (f.length) return f.map((x) => ({ ok: false, text: x.text }));
    test = (w) => akzeptiert(a, w);
    if (spec.typ) sag(a.typ === spec.typ.trim(), a.typ === spec.typ.trim() ? `Typ ${a.typ}.` : `Verlangt ist ein ${spec.typ}, eingestellt ist ${a.typ}.`);
    if (spec.zustaende) { const n = +spec.zustaende.replace(/\D/g, ''); sag(a.zustaende.length <= n, `${a.zustaende.length} Zustände (höchstens ${n}).`); }
    if (spec.vollstaendig) {
      // Das Alphabet steht in der Aufgabe: Sonst wäre ein Automat ganz ohne Übergänge vollständig.
      const zeichen = [...wortliste(spec.akzeptiert ?? ''), ...wortliste(spec.abgelehnt ?? '')].flatMap((w) => [...w]).concat(spec.aequivalent ? alphabet(regexZuNea(spec.aequivalent)) : []);
      const v = vervollstaendige(a, zeichen).ergaenzt; sag(!v, v ? `${v === 1 ? 'Ein Übergang fehlt' : `${v} Übergänge fehlen`} noch.` : 'Der Automat ist vollständig.');
    }
    if (spec.aequivalent) gleich(a);
    for (const teil of (spec.ausgabe ?? '').split(/[,;]/).filter((x) => x.includes('='))) { const [w, soll] = teil.split('=').map((x) => epsAus(x.trim())); const ist = simuliere(a, w).ausgabe ?? ''; sag(ist === soll, `Eingabe ${zeigeWort(w)}: Ausgabe ${zeigeWort(ist)}${ist === soll ? '' : `, erwartet ${zeigeWort(soll)}`}.`); }
  }
  function gleich(x) { const v = vergleiche(x, regexZuNea(spec.aequivalent)); sag(v.gleich, v.gleich ? 'Beschreibt genau die gesuchte Sprache.' : `Das Wort ${zeigeWort(v.wort)} wird ${v.a ? 'akzeptiert, gehört aber nicht zur Sprache' : 'abgelehnt, gehört aber zur Sprache'}.`); }
  for (const w of wortliste(spec.akzeptiert ?? '')) { const r = test(w); sag(r, `${zeigeWort(w)} wird ${r ? 'akzeptiert' : 'abgelehnt, muss aber akzeptiert werden'}.`); }
  for (const w of wortliste(spec.abgelehnt ?? '')) { const r = test(w); sag(!r, `${zeigeWort(w)} wird ${r ? 'akzeptiert, muss aber abgelehnt werden' : 'abgelehnt'}.`); }
  return out;
}
