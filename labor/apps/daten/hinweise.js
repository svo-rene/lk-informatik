// Hinweise zu Befehlen, die laufen, aber nicht das Gemeinte tun. Höchstens einer je Befehl.
// Jede Prüfung meldet sich nur, wenn der Fehler am Befehl (und wo nötig an den Daten) sicher zu erkennen ist: lieber still als falsch.
import { anfuehren as q, nackt, gross, inhaltVon, sqlWorte, istText, istZahl, istName, istWert, istVergleich, tiefen, zuKlammer, kommaTeile, undTeile, selects, cteNamen, quellen, spalteBei, spaltenIn, vertippt, aehnlich, schlicht } from './lexik.js';

const liste = (db, sql, p) => { const s = db.prepare(sql, p), r = []; try { while (s.step()) r.push(s.get()); } finally { s.free(); } return r; };
const werteVon = (db, t, s) => liste(db, `SELECT DISTINCT ${q(s)} FROM ${q(t)} WHERE ${q(s)} IS NOT NULL LIMIT 2000`).map((z) => z[0]);
const kurz = (v) => `'${String(v).length > 30 ? String(v).slice(0, 30) + '…' : String(v).replaceAll("'", "''")}'`;
const stelle = (k, i, j = i) => ({ ab: k.l[i].ab, bis: k.l[j].bis });
const text = (k, i, j) => k.sql.slice(k.l[i].ab, k.l[j - 1].bis);
const hatSpalte = (t, n) => t.spalten.find((c) => c.name.toLowerCase() === n);
const fest = (x) => istText(x) || istZahl(x) || /^(NULL|TRUE|FALSE)$/.test(gross(x));

/** Die Tabelle, die ein UPDATE oder DELETE ändert, als Quelle */
function ziel(k) {
  let i = k.art === 'DELETE' ? (gross(k.l[1]) === 'FROM' ? 2 : -1) : k.art === 'UPDATE' ? (gross(k.l[1]) === 'OR' ? 3 : 1) : -1;
  if (i < 0) return null;
  if (k.l[i + 1]?.w === '.') i += 2;
  const t = k.st.find((x) => x.name.toLowerCase() === nackt(k.l[i]?.w));
  return t ? { tabelle: t, name: k.l[i].w, alias: gross(k.l[i + 1]) === 'AS' ? nackt(k.l[i + 2]?.w) : null, art: '', on: null, using: null } : null;
}
const quellenVon = (k, s) => quellen(k.l, k.t, s, k.st, k.ctes);
const alleQuellen = (k) => [...k.sel.flatMap((s) => quellenVon(k, s)), ziel(k)].filter((r) => r?.tabelle);
/** Die Tabellen, aus denen an der Stelle i Spalten gemeint sein können */
function quellenBei(k, i) {
  const s = k.sel.filter((x) => x.i < i && i < x.ende).at(-1);
  return s ? quellenVon(k, s) : [ziel(k)].filter(Boolean);
}
const obenWhere = (k) => k.l.findIndex((x, i) => !k.t[i] && gross(x) === 'WHERE');

/** Die = hinter SET, die zuweisen (nicht vergleichen): { eq, bis } */
function zuweisungen(k) {
  const out = [];
  k.l.forEach((x, i) => {
    if (gross(x) !== 'SET' || (/^(DELETE|UPDATE)$/.test(gross(k.l[i - 1])) && gross(k.l[i - 2]) === 'ON')) return;
    let j = i + 1; while (j < k.l.length && k.t[j] >= k.t[i] && !(k.t[j] === k.t[i] && /^(WHERE|FROM|RETURNING|ON|;)$/.test(gross(k.l[j])))) j++;
    if (j === i + 1) return;
    for (const [a, b] of kommaTeile(k.l, k.t, [i + 1, j])) { let e = a; while (e < b && !(k.l[e].w === '=' && k.t[e] === k.t[a])) e++; if (e < b) out.push({ eq: e, bis: b }); }
  });
  return out;
}

function nullVergleich(k) {
  const zu = new Set(zuweisungen(k).map((z) => z.eq));
  for (let i = 1; i < k.l.length - 1; i++) {
    const op = k.l[i].w; if (!/^(=|==|!=|<>)$/.test(op) || zu.has(i)) continue;
    const links = gross(k.l[i - 1]) === 'NULL' && !/^(IS|NOT)$/.test(gross(k.l[i - 2])), rechts = gross(k.l[i + 1]) === 'NULL', ungleich = op === '!=' || op === '<>';
    if (links || rechts) return { text: `Mit NULL kann man nicht vergleichen, ${op} NULL ist nie wahr. Schreib ${ungleich ? 'IS NOT NULL' : 'IS NULL bzw. IS NOT NULL'}.`, ...(rechts ? stelle(k, i, i + 1) : stelle(k, i - 1, i)) };
    if (ungleich || gross(k.l[i + 1]) !== "'NULL'" || !istName(k.l[i - 1])) continue;
    const n = nackt(k.l[i - 1].w), dort = k.st.flatMap((t) => (hatSpalte(t, n) ? [[t.name, hatSpalte(t, n).name]] : []));
    // Steht irgendwo wirklich der Text NULL, ist der Vergleich gemeint
    if (dort.length && !dort.some(([t, s]) => liste(k.db, `SELECT 1 FROM ${q(t)} WHERE ${q(s)} = 'NULL' LIMIT 1`).length)) return { text: "'NULL' in Anführungszeichen ist nur der Text NULL. Leere Felder findest du mit IS NULL.", ...stelle(k, i, i + 1) };
  }
  return null;
}

function inSet(k) {
  const z = ziel(k); if (!z) return null;
  for (const a of zuweisungen(k)) {
    for (let i = a.eq + 2; i < a.bis - 2; i++) {
      if (k.t[i] !== k.t[a.eq] || gross(k.l[i]) !== 'AND' || !istName(k.l[i + 1]) || !hatSpalte(z.tabelle, nackt(k.l[i + 1].w)) || k.l[i + 2].w !== '=') continue;
      const links = k.l.slice(a.eq + 1, i);
      // wert = bedingung AND … ist erlaubt; ein fester Wert vor dem AND ist es nicht
      if (links.some((x) => istVergleich(x.w) || /^(NOT|IS|IN|LIKE|BETWEEN|EXISTS|CASE|OR|SELECT)$/.test(gross(x))) || !links.some(fest)) break;
      return { text: `In SET trennt man mehrere Änderungen mit Komma, nicht mit AND. So ${k.e.geaendert ? 'wurde' : 'würde'} in ${k.l[a.eq - 1].w} das Ergebnis eines Vergleichs (0 oder 1) gespeichert.${k.e.geaendert ? ' Nimm es mit ↶ zurück.' : ''}`, ...stelle(k, i) };
    }
  }
  return null;
}

// ---------------------------------------------------------------- Text in Zahlenspalten
const ZAHLTYP = /INT|REAL|NUM|DEC|FLOA|DOUB|BOOL/i;
/** Welche Texte stehen in Zahlenspalten? Vor einem INSERT oder UPDATE festhalten. */
export function zahlStand(db, st) {
  const m = new Map();
  for (const t of st) if (!t.sicht) for (const c of t.spalten) if (ZAHLTYP.test(c.typ)) {
    const l = liste(db, `SELECT ${q(c.name)}, COUNT(*) FROM ${q(t.name)} WHERE typeof(${q(c.name)}) = 'text' GROUP BY 1 LIMIT 1000`);
    m.set(`${t.name}.${c.name}`, { c, n: l.reduce((a, z) => a + z[1], 0), werte: new Set(l.map((z) => z[0])) });
  }
  return m;
}
/** Steht seit vorher (zahlStand) neuer Text in einer Zahlenspalte? → { wert, text } oder null */
export function zahlHinweis(db, st, vorher) {
  for (const [name, neu] of zahlStand(db, st)) {
    const alt = vorher.get(name); if (neu.n <= (alt?.n ?? 0)) continue;
    const v = [...neu.werte].find((x) => !alt?.werte.has(x)) ?? [...neu.werte][0], komma = /^\s*-?\d+,\d+\s*$/.test(v);
    const rat = /BOOL/i.test(neu.c.typ) ? 'Ja und Nein schreibt man als 1 und 0.' : komma ? `Zahlen schreibt man ohne Anführungszeichen und mit Punkt: ${v.trim().replace(',', '.')}.` : 'Rechnen und Vergleichen geht damit schief.';
    return { wert: v, text: `In ${name} (${neu.c.typ}) steht jetzt der Text ${kurz(v)} statt einer Zahl. ${rat} Nimm es mit ↶ zurück.` };
  }
  return null;
}
function textInZahl(k) {
  const h = k.vorher?.zahlen && zahlHinweis(k.db, k.st, k.vorher.zahlen); if (!h) return null;
  const i = k.l.findIndex((x) => istText(x) && inhaltVon(x.w) === h.wert);
  return { text: h.text, ...stelle(k, Math.max(0, i)) };
}

function ohneWhere(k) {
  const z = ziel(k); if (!z || !(k.e.geaendert >= 2) || obenWhere(k) >= 0) return null;
  // Aus dem alten Wert rechnen (preis = preis * 1.1) ist eine gewollte Änderung an allen
  if (k.art === 'UPDATE' && zuweisungen(k).some((a) => k.l.slice(a.eq + 1, a.bis).some((x) => istName(x) && hatSpalte(z.tabelle, nackt(x.w))))) return null;
  return { text: `Ohne WHERE wurden alle ${k.e.geaendert} Datensätze von ${z.tabelle.name} ${k.art === 'DELETE' ? 'gelöscht' : 'geändert'}. War das nicht gewollt, nimm es mit ↶ zurück.`, ...stelle(k, 0) };
}

function nichtsGeaendert(k) {
  const w = obenWhere(k), z = ziel(k); if (!z || k.e.geaendert !== 0 || w < 0) return null;
  // OR IGNORE überspringt Zeilen, eine Sicht zählt nichts: Die 0 sagt dann nichts über WHERE
  if (gross(k.l[1]) === 'OR' || z.tabelle.sicht) return null;
  const d = keinTreffer(k);
  return { text: `Kein Datensatz erfüllt die WHERE-Bedingung, nichts wurde ${k.art === 'DELETE' ? 'gelöscht' : 'geändert'}.${d ? ' ' + d.text : ''}`, ...(d ? { ab: d.ab, bis: d.bis } : stelle(k, w)) };
}

/** WHERE vorname = 'Max' OR 'Anna' */
function nurWert(k) {
  for (let i = 3; i < k.l.length - 1; i++) {
    const u = gross(k.l[i]); if (u !== 'OR' && u !== 'AND') continue;
    const w = k.l[i + 1], nach = k.l[i + 2], op = k.l[i - 2], davor = k.l[i - 1];
    if (nach && !/^(\)|;|OR|AND|ORDER|GROUP|LIMIT|HAVING|THEN|UNION|INTERSECT|EXCEPT)$/.test(gross(nach))) continue;
    if (!(istVergleich(op.w) || gross(op) === 'LIKE') || !istName(k.l[i - 3]) || !k.l.slice(0, i - 3).some((x) => /^(WHERE|ON|HAVING|WHEN)$/.test(gross(x)))) continue;
    const alsText = istText(w) && istText(davor) && Number.isNaN(Number(inhaltVon(w.w).trim() || 'x')), alsZahl = istZahl(w) && istZahl(davor) && Number(w.w) !== 0;
    if (!alsText && !alsZahl) continue;
    const von = k.l[i - 4]?.w === '.' ? i - 5 : i - 3;
    return { text: `Nach ${u} fehlt der Vergleich, zum Beispiel ${text(k, von, i - 2)} ${op.w} ${w.w}. ${w.w} allein gilt ${alsText ? 'als falsch' : 'immer als wahr'}.`, ...stelle(k, i, i + 1) };
  }
  return null;
}

/** WHERE 2 <= s_id <= 3 */
function kette(k) {
  const l = k.l, ordnet = (x) => /^(<|<=|>|>=)$/.test(x?.w ?? '');
  for (let i = 1; i < l.length; i++) {
    if (!ordnet(l[i]) || (/^[-<>]$/.test(l[i - 1].w) && l[i - 1].bis === l[i].ab)) continue; // ->, ->>, <<, >>
    let j = i + 1; if (l[j]?.w === '-') j++; if (l[j + 1]?.w === '.') j += 2;
    if (!istWert(l[j]) || !ordnet(l[j + 1]) || !istWert(l[i - 1])) continue;
    let r = j + 2; if (l[r]?.w === '-') r++; if (l[r + 1]?.w === '.') r += 2;
    if (!istWert(l[r])) continue;
    const a = l[i - 2]?.w === '.' ? i - 3 : i - 1;
    return { text: `So geht das in SQL nicht: ${text(k, a, j + 1)} ergibt zuerst 0 oder 1, und erst dieses Ergebnis wird weiter verglichen. Schreib zwei Vergleiche mit AND oder nimm BETWEEN … AND ….`, ...stelle(k, a, r) };
  }
  return null;
}

/** WHERE a = 1 || b = 2 */
function striche(k) {
  const l = k.l;
  for (let i = 3; i < l.length - 2; i++) {
    if (l[i].w !== '||' || !istWert(l[i - 1])) continue;
    const a = l[i - 2].w === '.' ? i - 3 : i - 1, j = l[i + 2]?.w === '.' ? i + 3 : i + 1;
    if (istVergleich(l[a - 1]?.w) && istWert(l[j]) && istVergleich(l[j + 1]?.w)) return { text: '|| verbindet in SQL Texte. Für „oder“ schreibt man OR.', ...stelle(k, i) };
  }
  return null;
}

// ---------------------------------------------------------------- Tabellen ohne Bedingung verbunden
const zeilenIn = (k, r) => liste(k.db, `SELECT COUNT(*) FROM ${q(r.tabelle.name)}`)[0][0];
/** Spalten einer Bedingung; aus Unterabfragen zählen nur die mit Tabelle davor */
function bezuege(k, bereich, qs) {
  const innen = [];
  for (let i = bereich[0]; i < bereich[1]; i++) if (k.l[i].w === '(' && gross(k.l[i + 1]) === 'SELECT') { const z = zuKlammer(k.l, i); innen.push([i, z]); i = z; }
  return spaltenIn(k.l, bereich, qs).filter((s) => !innen.some(([a, b]) => s.von > a && s.von < b) || (s.q && s.bis - s.von === 3));
}
function joinOhne(k) {
  for (const s of k.sel) {
    const qs = quellenVon(k, s); if (qs.length < 2 || qs.length > 8) continue;
    const wurzel = qs.map((_, i) => i), finde = (i) => (wurzel[i] === i ? i : (wurzel[i] = finde(wurzel[i]))), verbinde = (a, b) => { wurzel[finde(a)] = finde(b); };
    const fest2 = qs.map(() => new Set()); // Spalten, die eine Bedingung auf einen festen Wert setzt
    const teile = (bereich, i) => { for (const c of undTeile(k.l, k.t, bereich)) {
      const sp = bezuege(k, c, qs), dabei = [...new Set(sp.filter((x) => x.q).map((x) => qs.indexOf(x.q)))];
      const x = sp.length === 1 && sp[0].q ? sp[0] : null;
      if (x && ((x.von === c[0] && k.l[x.bis]?.w === '=' && x.bis + 2 === c[1] && fest(k.l[x.bis + 1])) || (x.bis === c[1] && k.l[x.von - 1]?.w === '=' && x.von - 2 === c[0] && fest(k.l[c[0]])))) fest2[qs.indexOf(x.q)].add(x.spalte.name);
      if (sp.some((x) => !x.q)) qs.forEach((_, j) => verbinde(0, j)); // unklar, was gemeint ist: nichts behaupten
      else if (dabei.length > 1) for (const j of dabei) verbinde(dabei[0], j);
      else if (i && sp.length < 2) verbinde(i - 1, i); // ON 1 = 1 oder ON b.art = 'x': so gewollt
    } };
    qs.forEach((r, i) => {
      if (i && (r.using || r.art === 'natural' || r.art === 'cross' || !r.tabelle)) verbinde(i - 1, i);
      if (!r.tabelle) verbinde(i, i ? i - 1 : 1);
      if (r.on && r.on[1] > r.on[0]) teile(r.on, i);
    });
    if (s.where && s.where[1] > s.where[0]) teile(s.where, 0);
    // Ist der Primärschlüssel festgelegt, bleibt von der Tabelle höchstens eine Zeile: Dann ist nichts zu verbinden
    const eine = (r, i) => { const pk = r.tabelle.spalten.filter((c) => c.pk); return pk.length > 0 && pk.every((c) => fest2[i].has(c.name)); };
    const gross2 = qs.map((r, i) => [r, i]).filter(([r, i]) => r.tabelle && !eine(r, i) && zeilenIn(k, r) > 1), a = gross2[0];
    const b = a && gross2.find(([, i]) => finde(i) !== finde(a[1]));
    if (!b || k.e.anzahl === 0) continue;
    const zahlen = qs.length === 2 && !s.where && !s.gruppe && !s.limit && k.sel.length === 1 && k.e.anzahl === zeilenIn(k, a[0]) * zeilenIn(k, b[0]) ? ` (${zeilenIn(k, a[0])} · ${zeilenIn(k, b[0])} = ${k.e.anzahl} Datensätze)` : '';
    return { text: `Jeder Datensatz aus ${a[0].tabelle.name} wurde mit jedem aus ${b[0].tabelle.name} kombiniert${zahlen}. Fehlt die JOIN-Bedingung (ON …)? Welche Spalten zusammengehören, zeigt „Beziehungen“. Ist es so gewollt, schreib CROSS JOIN.`, ...stelle(k, b[0].wort) };
  }
  return null;
}

/** SELECT vorname name: Komma vergessen */
function komma(k) {
  for (const s of k.sel) {
    const qs = quellenVon(k, s).filter((r) => r.tabelle); if (!qs.length || !s.liste || s.liste[1] <= s.liste[0]) continue;
    const spalte = (n) => qs.some((r) => hatSpalte(r.tabelle, n));
    for (const [a, b] of kommaTeile(k.l, k.t, s.liste)) {
      const n = b - a, alias = k.l[b - 1], c = k.l[b - 2];
      if (!(n === 2 || (n === 4 && k.l[a + 1].w === '.')) || !/^[\p{L}_]/u.test(alias.w) || !istName(alias) || !istName(c)) continue;
      if (nackt(alias.w) === nackt(c.w) || !spalte(nackt(c.w)) || !spalte(nackt(alias.w))) continue;
      return { text: `${alias.w} wird hier nur als neue Überschrift für ${c.w} verstanden. Fehlt zwischen ${c.w} und ${alias.w} ein Komma?`, ...stelle(k, b - 1) };
    }
  }
  return null;
}

/** 'name' statt name: ein Text, der wie eine Spalte heißt */
function spaltenText(k) {
  const bereiche = k.sel.filter((s) => !s.verbund).map((s) => ({ s, qs: quellenVon(k, s) }));
  const z = ziel(k); if (z) bereiche.push({ s: {}, qs: [z] });
  for (const { s, qs } of bereiche) {
    const spalte = (x) => (istText(x) ? qs.flatMap((r) => r.tabelle?.spalten ?? []).find((c) => c.name.toLowerCase() === inhaltVon(x.w).toLowerCase())?.name : undefined);
    const sag = (i, n) => ({ text: `${k.l[i].w} in Anführungszeichen ist nur der Text ${inhaltVon(k.l[i].w)}, nicht die Spalte. Schreib ${n} ohne Anführungszeichen.`, ...stelle(k, i) });
    if (s.liste && s.liste[1] > s.liste[0]) for (const [a, b] of kommaTeile(k.l, k.t, s.liste)) {
      const n = b - a === 1 && spalte(k.l[a]);
      // Kommt die Spalte auch ohne Anführungszeichen vor, ist der Text eine Beschriftung
      if (n && !k.l.some((x) => istName(x) && nackt(x.w) === n.toLowerCase())) return sag(a, n);
    }
    if (s.ordnung && s.ordnung[1] > s.ordnung[0]) for (const [a, b] of kommaTeile(k.l, k.t, s.ordnung)) {
      const n = spalte(k.l[a]);
      if (n && (b - a === 1 || (b - a === 2 && /^(ASC|DESC)$/.test(gross(k.l[a + 1]))))) return sag(a, n);
    }
    for (let i = 1; i < k.l.length - 1; i++) {
      const n = /^(WHERE|AND|OR|NOT|HAVING|ON|\()$/.test(gross(k.l[i - 1])) && (istVergleich(k.l[i + 1].w) || gross(k.l[i + 1]) === 'LIKE') && quellenBei(k, i).length && spalte(k.l[i]);
      if (n) return sag(i, n);
    }
  }
  return null;
}

/** name + vorname: + rechnet auch mit Texten */
function plusText(k) {
  const operand = (a, b) => {
    const x = k.l[b - 1];
    if (istZahl(x)) return { zahl: true };
    if (istText(x)) { const v = inhaltVon(x.w).trim(); return v && !Number.isNaN(Number(v.replace(',', '.'))) ? { zahl: true } : { text: true }; }
    const s = spalteBei(k.l, a, quellenBei(k, a));
    if (!s?.spalte || s.bis !== b || !/CHAR|TEXT|CLOB/i.test(s.spalte.typ)) return null;
    return werteVon(k.db, s.q.tabelle.name, s.spalte.name).some((v) => Number.isNaN(Number(String(v).replace(',', '.').trim() || 'x'))) ? { text: true } : null;
  };
  for (let i = 1; i < k.l.length - 1; i++) {
    if (k.l[i].w !== '+') continue;
    const l = operand(k.l[i - 2]?.w === '.' ? i - 3 : i - 1, i), r = operand(i + 1, k.l[i + 2]?.w === '.' ? i + 4 : i + 2);
    if (l?.text && r && !r.zahl) return { text: '+ rechnet nur: Aus einem Text wird dabei 0. Texte verbindet man mit ||.', ...stelle(k, i) };
    if (r?.text && l && !l.zahl) return { text: '+ rechnet nur: Aus einem Text wird dabei 0. Texte verbindet man mit ||.', ...stelle(k, i) };
  }
  return null;
}

// ---------------------------------------------------------------- GROUP BY
const AGG = /^(COUNT|SUM|AVG|MIN|MAX|TOTAL|GROUP_CONCAT|STRING_AGG)$/;
/** Aggregataufrufe im Bereich, ohne Unterabfragen und Fensterfunktionen */
function aggregate(k, [a, b]) {
  const out = [], l = k.l;
  for (let i = a; i < b; i++) {
    if (l[i].w === '(' && gross(l[i + 1]) === 'SELECT') { i = zuKlammer(l, i); continue; }
    const n = gross(l[i]); if (!AGG.test(n) || l[i + 1]?.w !== '(') continue;
    let z = zuKlammer(l, i + 1);
    if (/^(MIN|MAX)$/.test(n) && z > i + 2 && kommaTeile(l, k.t, [i + 2, z]).length > 1) continue;
    if (gross(l[z + 1]) === 'FILTER') z = zuKlammer(l, z + 2);
    if (gross(l[z + 1]) === 'OVER') { i = z; continue; }
    out.push({ name: n, von: i, bis: z + 1 }); i = z;
  }
  return out;
}
/** Ein Ausdruck ohne seinen Überschrift-Namen */
function ohneAlias(k, [a, b]) {
  if (b - a > 2 && gross(k.l[b - 2]) === 'AS') return [a, b - 2];
  if (b - a > 1 && (istName(k.l[b - 1]) || istText(k.l[b - 1])) && (istWert(k.l[b - 2]) || k.l[b - 2].w === ')' || gross(k.l[b - 2]) === 'END')) return [a, b - 1];
  return [a, b];
}
function gruppe(k) {
  const s = k.sel[0]; if (!s || s.d || s.verbund || !s.from || !s.liste || s.liste[1] <= s.liste[0]) return null;
  const qs = quellenVon(k, s); if (!qs.length || qs.some((r) => !r.tabelle)) return null;
  const items = kommaTeile(k.l, k.t, s.liste).map((r) => ({ aus: ohneAlias(k, r), alias: k.l[r[1] - 1], ganz: r })), aggs = items.flatMap((x) => aggregate(k, x.aus));
  const gruppen = s.gruppe && s.gruppe[1] > s.gruppe[0] ? kommaTeile(k.l, k.t, s.gruppe) : [];
  if (!aggs.length && !gruppen.length) return null;
  const schluessel = (x) => `${qs.indexOf(x.q)}.${x.spalte.name.toLowerCase()}`;
  const form = ([a, b]) => { let o = ' '; for (let i = a; i < b; i++) { const x = spalteBei(k.l, i, qs); if (x?.spalte) { o += `§${schluessel(x)} `; i = x.bis - 1; } else o += gross(k.l[i]) + ' '; } return o; };
  // GROUP BY 1 und GROUP BY jahr meinen den Ausdruck aus der Auswahl
  const terme = gruppen.map(([a, b]) => {
    if (b - a === 1 && istZahl(k.l[a])) return items[+k.l[a].w - 1]?.aus ?? [a, b];
    if (b - a === 1 && !spalteBei(k.l, a, qs)?.spalte) return items.find((x) => x.ganz[1] - x.ganz[0] > 1 && nackt(x.alias.w) === nackt(k.l[a].w))?.aus ?? [a, b];
    return [a, b];
  });
  const bestimmt = new Set(), paare = [], formen = [];
  for (const r of terme) { const x = spalteBei(k.l, r[0], qs); if (x?.spalte && x.bis === r[1]) bestimmt.add(schluessel(x)); else formen.push(form(r)); }
  const spalteGanz = (a, b) => { const x = b > a && spalteBei(k.l, a, qs); return x && x.spalte && x.bis === b ? x : null; };
  const festerWert = (a, b) => (b - a === 1 && fest(k.l[a])) || (b - a === 2 && k.l[a].w === '-' && istZahl(k.l[a + 1])) || (k.l[a]?.w === '(' && gross(k.l[a + 1]) === 'SELECT' && zuKlammer(k.l, a) === b - 1);
  for (const bereich of [s.where, ...qs.map((r) => r.on)]) if (bereich && bereich[1] > bereich[0]) for (let [a, b] of undTeile(k.l, k.t, bereich)) {
    while (k.l[a]?.w === '(' && gross(k.l[a + 1]) !== 'SELECT' && zuKlammer(k.l, a) === b - 1) { a++; b--; }
    let e = a; while (e < b && !(k.t[e] === k.t[a] && /^(=|==|IS|IN)$/.test(gross(k.l[e])))) e++;
    if (e >= b) continue;
    const op = gross(k.l[e]), li = spalteGanz(a, e), re = spalteGanz(e + 1, b);
    if (op === 'IS') { if (li && gross(k.l[e + 1]) === 'NULL' && b === e + 2) bestimmt.add(schluessel(li)); }
    else if (op === 'IN') { if (li && k.l[e + 1]?.w === '(' && b === e + 4 && fest(k.l[e + 2])) bestimmt.add(schluessel(li)); }
    else if (li && re) paare.push([schluessel(li), schluessel(re)]);
    else if (li && festerWert(e + 1, b)) bestimmt.add(schluessel(li));
    else if (re && festerWert(a, e)) bestimmt.add(schluessel(re));
  }
  qs.forEach((r, i) => {
    for (const n of r.using ?? (r.art === 'natural' ? r.tabelle.spalten.map((c) => c.name.toLowerCase()) : [])) { const j = qs.findIndex((y, m) => m < i && hatSpalte(y.tabelle, n)); if (j >= 0 && hatSpalte(r.tabelle, n)) { paare.push([`${j}.${n}`, `${i}.${n}`]); if (bestimmt.has(`${j}.${n}`)) bestimmt.add(`${i}.${n}`); } }
  });
  // Was der Primärschlüssel oder eine Verbindung festlegt, darf mit angezeigt werden (GROUP BY s_id → name)
  for (let neu = true; neu;) {
    neu = false; const dazu = (x) => { if (!bestimmt.has(x)) { bestimmt.add(x); neu = true; } };
    for (const [x, y] of paare) { if (bestimmt.has(x)) dazu(y); if (bestimmt.has(y)) dazu(x); }
    qs.forEach((r, i) => {
      const da = (c) => bestimmt.has(`${i}.${c.name.toLowerCase()}`), pk = r.tabelle.spalten.filter((c) => c.pk);
      if ((pk.length && pk.every(da)) || r.tabelle.spalten.some((c) => c.u && c.nn && da(c))) for (const c of r.tabelle.spalten) dazu(`${i}.${c.name.toLowerCase()}`);
    });
  }
  const offen = [];
  for (const { aus: [a, b] } of items) {
    if (formen.some((f) => form([a, b]).includes(f))) continue;
    if (k.l[b - 1].w === '*' && (b - a === 1 || (b - a === 3 && k.l[a + 1].w === '.'))) {
      const dort = b - a === 1 ? qs : qs.filter((r) => (r.alias ?? nackt(r.name)) === nackt(k.l[a].w));
      // Jede Spalte hinter dem * einzeln: Nur eine, die in den Daten je Gruppe wirklich verschiedene Werte hat, ist ein Problem
      for (const r of dort) for (const c of r.tabelle.spalten) if (!bestimmt.has(`${qs.indexOf(r)}.${c.name.toLowerCase()}`)) offen.push({ stern: c.name, sql: `${r.alias ? q(r.alias) : r.name}.${q(c.name)}`, von: a, bis: b });
      continue;
    }
    const belegt = aggregate(k, [a, b]);
    for (let i = a; i < b; i++) {
      if (k.l[i].w === '(' && gross(k.l[i + 1]) === 'SELECT') { i = zuKlammer(k.l, i); continue; }
      const ag = belegt.find((x) => x.von === i); if (ag) { i = ag.bis - 1; continue; }
      const x = spalteBei(k.l, i, qs); if (x?.spalte && !bestimmt.has(schluessel(x))) offen.push(x);
    }
  }
  const vor = k.sql.slice(0, k.l[s.i].ab), wo = s.where && s.where[1] > s.where[0] ? ` WHERE ${text(k, ...s.where)}` : '', nach = terme.length ? ` GROUP BY ${terme.map((r) => text(k, ...r)).join(', ')}` : '';
  for (const x of offen.slice(0, 12)) {
    // Nur wenn in den Daten wirklich eine Gruppe mehrere Werte hat, zeigt das Ergebnis etwas Zufälliges
    const n = x.stern ?? text(k, x.von, x.bis), v = x.sql ?? n, viele = `COUNT(DISTINCT ${v}) + (COUNT(${v}) BETWEEN 1 AND COUNT(*) - 1) > 1`;
    let da = false; try { da = liste(k.db, `${vor}SELECT COUNT(*) FROM ${text(k, ...s.from)}${wo}${nach} HAVING ${viele} LIMIT 1`).length > 0; } catch { /* dann keine Aussage */ }
    if (!da) continue;
    const ag = aggs[0] ? text(k, aggs[0].von, aggs[0].bis) : '', extrem = aggs.length && aggs.every((y) => y.name === aggs[0].name && /^(MIN|MAX)$/.test(y.name)) && new Set(aggs.map((y) => text(k, y.von, y.bis).toLowerCase())).size === 1;
    const sag = extrem ? `${n} steht neben ${ag}, aber nicht in GROUP BY. SQLite zeigt nur einen Datensatz mit dem ${aggs[0].name === 'MIN' ? 'kleinsten' : 'größten'} Wert; gibt es mehrere, fehlen die anderen. Andere Datenbanken lehnen das ab.`
      : terme.length ? `${n} steht nicht in GROUP BY. In einer Gruppe gibt es dafür mehrere Werte, angezeigt wird nur irgendeiner.`
        : `${n} steht neben ${ag}, aber GROUP BY fehlt. Angezeigt wird nur ein Datensatz, und bei ${n} steht irgendeiner der Werte.`;
    return { text: x.stern ? `* zeigt auch die Spalte ${n}. ${sag}` : sag, ...stelle(k, x.von, x.bis - 1) };
  }
  return null;
}

// ---------------------------------------------------------------- Nichts gefunden
/** 0 Zeilen: falscher Platzhalter, andere Schreibung */
function keinTreffer(k) {
  const l = k.l;
  if (k.art === 'SELECT' || k.art === 'WITH') {
    const nurZahl = k.e.anzahl === 1 && k.e.zeilen[0].every((v) => v === 0 || v === null) && k.sel[0]?.liste && aggregate(k, k.sel[0].liste).length;
    if (!k.e.spalten || !(k.e.anzahl === 0 || nurZahl)) return null;
  } else if (k.e.geaendert !== 0) return null;
  for (let i = 1; i < l.length - 1; i++) {
    const op = gross(l[i]); if ((op !== '=' && op !== '==' && op !== 'LIKE') || gross(l[i - 1]) === 'NOT') continue;
    let sp = i - 1, lit = i + 1;
    if (op !== 'LIKE' && istText(l[i - 1]) && istName(l[i + 1])) { sp = l[i + 2]?.w === '.' ? i + 3 : i + 1; lit = i - 1; }
    if (!istText(l[lit]) || !l[sp] || !istName(l[sp])) continue;
    const s = spalteBei(l, l[sp - 1]?.w === '.' ? sp - 2 : sp, quellenBei(k, i));
    const dort = s?.spalte ? [[s.q.tabelle, s.spalte]] : alleQuellen(k).flatMap((r) => { const c = hatSpalte(r.tabelle, nackt(l[sp].w)); return c ? [[r.tabelle, c]] : []; });
    if (!dort.length) continue;
    const v = inhaltVon(l[lit].w), werte = dort.flatMap(([t, c]) => werteVon(k.db, t.name, c.name)).filter((x) => typeof x === 'string'), hier = stelle(k, lit), name = l[sp].w;
    if (op === 'LIKE' && !/[%_]/.test(v) && /[*?]/.test(v) && !werte.some((x) => /[*?]/.test(x))) return { text: 'Die Platzhalter in SQL sind % (beliebig viele Zeichen) und _ (genau eines), nicht * und ?.', ...hier };
    if (op !== 'LIKE' && v.includes('%') && !werte.some((x) => x.includes('%'))) return { text: `Mit = wird das % wörtlich verglichen. Für ein Muster braucht man LIKE: ${name} LIKE ${kurz(v)}.`, ...hier };
    if (op !== 'LIKE' && v.includes('*') && !werte.some((x) => x.includes('*'))) return { text: `* ist kein Platzhalter. Ein Muster schreibt man mit LIKE und %: ${name} LIKE ${kurz(v.replaceAll('*', '%'))}.`, ...hier };
    if (op === 'LIKE' && /[%_]/.test(v)) continue;
    if (dort.some(([t, c]) => liste(k.db, `SELECT 1 FROM ${q(t.name)} WHERE ${q(c.name)} ${op === 'LIKE' ? 'LIKE' : '='} ? LIMIT 1`, [v]).length)) continue;
    const fast = werte.find((x) => schlicht(x) === schlicht(v));
    // LIKE übersieht Groß und klein bei A–Z, nicht bei Umlauten
    if (fast !== undefined) return { text: `Gespeichert ist ${kurz(fast)}. ${op === 'LIKE' ? 'Leerzeichen zählen, bei Umlauten auch Groß- und Kleinschreibung.' : 'Groß- und Kleinschreibung und Leerzeichen zählen.'}`, ...hier };
  }
  return null;
}

// ---------------------------------------------------------------- CREATE und ALTER
const TYPWORT = new Set('INT INTEGER TINYINT SMALLINT MEDIUMINT BIGINT INT2 INT4 INT8 UNSIGNED SIGNED BIG CHARACTER VARCHAR VARCHAR2 VARYING NCHAR NVARCHAR NATIVE CHAR TEXT TINYTEXT MEDIUMTEXT LONGTEXT NTEXT CLOB BLOB TINYBLOB MEDIUMBLOB LONGBLOB REAL DOUBLE PRECISION FLOAT NUMERIC DECIMAL DEC NUMBER BOOLEAN BOOL DATE DATETIME DATETIME2 TIMESTAMP TIME WITH WITHOUT ZONE YEAR MONEY CURRENCY ENUM SET JSON JSONB UUID BINARY VARBINARY BYTEA SERIAL BIGSERIAL SMALLSERIAL BIT ANY ZEROFILL IMAGE XML GEOMETRY POINT SMALLDATETIME SMALLMONEY INTERVAL LONG SHORT'.split(' '));
const DEUTSCH = { GANZZAHL: 'INTEGER', ZAHL: 'INTEGER', KOMMAZAHL: 'REAL', DEZIMALZAHL: 'REAL', TEXTFELD: 'TEXT', ZEICHENKETTE: 'TEXT', ZEICHEN: 'TEXT', DATUM: 'DATE', WAHRHEITSWERT: 'BOOLEAN' };
function typen(k) {
  if (!k.vorher?.st) return null;
  const neuAnlegen = k.art === 'CREATE' && k.l.some((x) => gross(x) === 'TABLE') && !k.l.some((x, i) => !k.t[i] && gross(x) === 'AS');
  if (!neuAnlegen && !(k.art === 'ALTER' && k.l.some((x) => gross(x) === 'ADD'))) return null;
  for (const t of k.st) {
    const alt = k.vorher.st.find((x) => x.name === t.name);
    for (const c of t.spalten) {
      if (alt?.spalten.some((x) => x.name === c.name)) continue;
      const worte = c.typ.replace(/\([^)]*\)?/g, ' ').trim().split(/\s+/).filter(Boolean), W = worte.map((w) => w.toUpperCase());
      const u = W.findIndex((w) => !TYPWORT.has(w)); if (u < 0) continue;
      const w = worte[u], i = k.l.findIndex((x) => x.w === w), hier = stelle(k, Math.max(0, i)), neu = ' Nimm es mit ↶ zurück und lege die Tabelle richtig an.';
      if (W.includes('AUTO_INCREMENT')) return { text: `AUTO_INCREMENT gibt es nur in MySQL. Hier schreibt man INTEGER PRIMARY KEY AUTOINCREMENT.${neu}`, ...hier };
      if (W.slice(u + 1).some((x) => TYPWORT.has(x)) && u) return { text: `Die Spalte ${c.name} hat jetzt den Datentyp „${c.typ.replace(/\s+/g, ' ')}“. Fehlt vor ${w} ein Komma?${neu}`, ...hier };
      const regel = ['PRIMARY', 'KEY', 'NOT', 'NULL', 'UNIQUE', 'REFERENCES', 'DEFAULT', 'CHECK', 'AUTOINCREMENT'].find((x) => vertippt(W[u], x));
      if (regel) return { text: `„${w}“ hat SQLite als Teil des Datentyps gelesen, es wirkt nicht. Meinst du ${regel}?${neu}`, ...hier };
      if (DEUTSCH[W[u]]) return { text: `Datentypen sind englisch: ${DEUTSCH[W[u]]} statt ${w}.${neu}`, ...hier };
      if (W[u] === 'STRING') return { text: `STRING ist in SQLite kein Texttyp, führende Nullen gehen verloren. Für Texte nimm TEXT.${neu}`, ...hier };
      const nah = aehnlich(w, ['INTEGER', 'TEXT', 'REAL', 'DATE', 'VARCHAR', 'BOOLEAN', 'NUMERIC']);
      return { text: `„${w}“ ist kein bekannter Datentyp (SQLite nimmt ihn trotzdem). ${nah && nah[0] === W[u][0] ? `Meinst du ${nah}?` : 'Üblich sind INTEGER, REAL, TEXT und DATE.'}${neu}`, ...hier };
    }
  }
  return null;
}
/** Fremdschlüssel neuer Tabellen, die ins Leere zeigen. Erst nach dem ganzen Lauf, die Zieltabelle darf später kommen. */
export function fkHinweis(db, st, namen, sql) {
  const l = sqlWorte(sql), i = l.findIndex((x) => gross(x) === 'REFERENCES'), hier = i < 0 ? { ab: 0, bis: l[0]?.bis ?? 0 } : { ab: l[i].ab, bis: (l[i + 1] ?? l[i]).bis };
  for (const t of st.filter((x) => !x.sicht && namen.includes(x.name))) {
    for (const id of new Set(t.fk.map((f) => f.id))) {
      const g = t.fk.filter((f) => f.id === id).sort((a, b) => a.seq - b.seq), p = st.find((x) => x.name.toLowerCase() === g[0].tabelle.toLowerCase());
      if (!p) { const a = aehnlich(g[0].tabelle, st.map((x) => x.name).filter((x) => x !== t.name)); return { text: `Der Fremdschlüssel von ${t.name} verweist auf ${g[0].tabelle}, diese Tabelle gibt es (noch) nicht.${a ? ` Meinst du ${a}?` : ''}`, ...hier }; }
      const pk = p.spalten.filter((c) => c.pk).map((c) => c.name.toLowerCase());
      if (g.some((f) => !f.nach)) { if (!pk.length) return { text: `${p.name} hat keinen Primärschlüssel, auf den der Fremdschlüssel von ${t.name} verweisen kann.`, ...hier }; continue; }
      const fehlt = g.find((f) => !hatSpalte(p, f.nach.toLowerCase()));
      if (fehlt) { const a = aehnlich(fehlt.nach, p.spalten.map((c) => c.name)); return { text: `${p.name} hat keine Spalte ${fehlt.nach}, auf die der Fremdschlüssel verweisen könnte.${a ? ` Meinst du ${a}?` : ''}`, ...hier }; }
      const ziel2 = g.map((f) => f.nach.toLowerCase()).sort().join(), gleich = (s) => s.map((x) => x.toLowerCase()).sort().join() === ziel2;
      const eindeutig = gleich(pk) || liste(db, `PRAGMA index_list(${q(p.name)})`).some((x) => x[2] && !x[4] && gleich(liste(db, `PRAGMA index_info(${q(x[1])})`).map((y) => y[2])));
      if (!eindeutig) return { text: `${p.name}.${g.map((f) => f.nach).join(', ')} ist weder Primärschlüssel noch UNIQUE. Darauf kann kein Fremdschlüssel verweisen.`, ...hier };
    }
  }
  return null;
}

const PRUEFUNGEN = {
  SELECT: [nullVergleich, nurWert, kette, striche, joinOhne, komma, spaltenText, plusText, gruppe, keinTreffer],
  UPDATE: [inSet, textInZahl, nullVergleich, nurWert, kette, striche, spaltenText, ohneWhere, nichtsGeaendert],
  DELETE: [nullVergleich, nurWert, kette, striche, spaltenText, ohneWhere, nichtsGeaendert],
  INSERT: [textInZahl, nullVergleich, nurWert, joinOhne, komma],
  REPLACE: [textInZahl],
  CREATE: [typen],
  ALTER: [typen],
};
PRUEFUNGEN.WITH = PRUEFUNGEN.SELECT;
/** Der Hinweis zu einem Befehl, der lief. → { text, ab, bis } (Stellen im Befehl) oder null. vorher: { st, zahlen } */
export function hinweis(db, sql, e, st, vorher) {
  try {
    const l = sqlWorte(sql), t = tiefen(l), art = gross(l[0]);
    const k = { db, sql, l, t, e, st, vorher, art, sel: selects(l, t), ctes: cteNamen(l, t) };
    if (art === 'WITH' && !e.spalten) return null;
    for (const p of PRUEFUNGEN[art] ?? []) { const h = p(k); if (h) return h; }
  } catch { /* Ein Hinweis ist nie wichtiger als das Ergebnis */ }
  return null;
}
