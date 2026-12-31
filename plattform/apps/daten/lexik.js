// SQL lesen ohne SQLite: Wörter mit ihrer Stelle, Klauseln eines SELECT, die Tabellen hinter FROM und welche Spalte ein Wort meint.
// Grundlage für die Hinweise (hinweise.js) und die Ursachen von Fehlern (ursachen.js). st ist überall struktur(db) aus modell.js.
export const WORTE = new Set('ADD ALL ALTER AND AS ASC AUTOINCREMENT BETWEEN BY CASE CHECK COLLATE COMMIT CONSTRAINT CREATE CROSS DEFAULT DELETE DESC DISTINCT DROP ELSE EXCEPT EXISTS FOREIGN FROM FULL GROUP HAVING IN INDEX INNER INSERT INTERSECT INTO IS JOIN KEY LEFT LIKE LIMIT NATURAL NOT NULL OFFSET ON OR ORDER OUTER PRIMARY REFERENCES RIGHT SELECT SET TABLE THEN TO TRANSACTION TRIGGER UNION UNIQUE UPDATE USING VALUES VIEW WHEN WHERE WITH'.split(' '));
/** Wörter, die nie eine Spalte meinen (außer in Anführungszeichen) */
const KEIN_NAME = new Set([...WORTE, ...'CAST END TRUE FALSE ESCAPE ISNULL NOTNULL GLOB REGEXP MATCH FILTER OVER CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP NULLS RECURSIVE'.split(' ')]);

export const anfuehren = (n) => (/^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*$/.test(n) && !WORTE.has(n.toUpperCase()) ? n : `"${String(n).replaceAll('"', '""')}"`);
/** Name ohne Anführungszeichen, klein */
export const nackt = (w) => String(w ?? '').replace(/^["'`[]|["'`\]]$/g, '').replace(/""/g, '"').toLowerCase();
export const gross = (x) => (x?.w ?? '').toUpperCase();
/** Inhalt eines Textes in '…' */
export const inhaltVon = (w) => w.slice(1, -1).replaceAll("''", "'");
/** Befehl in Wörter und Zeichen mit ihrer Position zerlegen; Kommentare fallen weg, Texte und Namen in Anführungszeichen bleiben ganz. */
export const sqlWorte = (t) => [...t.matchAll(/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:[^']|'')*'?|"(?:[^"]|"")*"?|`[^`]*`?|\[[^\]]*\]?|[\p{L}_][\p{L}\p{N}_$]*|\d+(?:\.\d+)?|<>|<=|>=|!=|==|\|\||\S/gu)].filter((m) => !/^(--|\/\*)/.test(m[0])).map((m) => ({ w: m[0], ab: m.index, bis: m.index + m[0].length }));
export const istText = (x) => x?.w[0] === "'";
export const istZahl = (x) => /^\d/.test(x?.w ?? '');
export const istName = (x) => !!x && (/^["`[]/.test(x.w) || (/^[\p{L}_]/u.test(x.w) && !KEIN_NAME.has(x.w.toUpperCase())));
export const istWert = (x) => istName(x) || istText(x) || istZahl(x) || /^(NULL|TRUE|FALSE)$/.test(gross(x));
export const istVergleich = (w) => /^(=|==|!=|<>|<|>|<=|>=)$/.test(w ?? '');

/** Klammertiefe jedes Wortes; die Klammern selbst zählen zur äußeren Ebene */
export function tiefen(l) { let d = 0; return l.map((x) => (x.w === '(' ? d++ : x.w === ')' ? --d : d)); }
/** Wortnummer der Klammer, die die bei i schließt */
export function zuKlammer(l, i) { let d = 0; for (let j = i; j < l.length; j++) { if (l[j].w === '(') d++; else if (l[j].w === ')' && !--d) return j; } return l.length - 1; }
/** Den Bereich [a, b) an den Kommas seiner Ebene teilen */
export function kommaTeile(l, t, [a, b]) {
  const out = []; let start = a;
  for (let k = a; k < b; k++) if (l[k].w === ',' && t[k] === t[a]) { out.push([start, k]); start = k + 1; }
  out.push([start, b]); return out;
}
/** Eine Bedingung an den AND ihrer Ebene teilen; das AND eines BETWEEN gehört nicht dazu */
export function undTeile(l, t, [a, b]) {
  const out = []; let start = a, zwischen = false;
  for (let k = a; k < b; k++) {
    if (t[k] !== t[a]) continue;
    const w = gross(l[k]);
    if (w === 'BETWEEN') zwischen = true;
    else if (w === 'AND') { if (zwischen) zwischen = false; else { out.push([start, k]); start = k + 1; } }
  }
  out.push([start, b]); return out;
}

const KLAUSEL = { FROM: 'from', WHERE: 'where', GROUP: 'gruppe', HAVING: 'haben', WINDOW: 'fenster', ORDER: 'ordnung', LIMIT: 'limit' };
const VERBUND = /^(UNION|INTERSECT|EXCEPT)$/;
/** Alle SELECT eines Befehls mit ihren Klauseln als Bereiche [ab, bis) in Wortnummern. verbund: Teil eines UNION */
export function selects(l, t = tiefen(l)) {
  const out = [];
  l.forEach((x, i) => {
    if (gross(x) !== 'SELECT') return;
    const d = t[i]; let j = i + 1;
    while (j < l.length && t[j] >= d && !(t[j] === d && (VERBUND.test(gross(l[j])) || l[j].w === ';'))) j++;
    const s = { i, d, ende: j, verbund: VERBUND.test(gross(l[j])) || VERBUND.test(gross(l[i - 1])) || (gross(l[i - 1]) === 'ALL' && VERBUND.test(gross(l[i - 2]))) };
    let name = 'liste', ab = i + 1; if (/^(DISTINCT|ALL)$/.test(gross(l[ab]))) ab++;
    for (let k = ab; k <= j; k++) {
      const n = k < j && t[k] === d ? KLAUSEL[gross(l[k])] : undefined;
      if (k < j && (!n || (n === 'from' && gross(l[k - 1]) === 'DISTINCT'))) continue;
      s[name] = [ab, k]; name = n; ab = k + (gross(l[k + 1]) === 'BY' ? 2 : 1);
    }
    out.push(s);
  });
  return out;
}
/** Namen, die ein WITH vorweg festlegt */
export function cteNamen(l, t) {
  const out = new Set(); if (gross(l[0]) !== 'WITH') return out;
  for (let i = 1; i < l.length; i++) {
    if (t[i] || !istName(l[i])) continue;
    const j = l[i + 1]?.w === '(' ? zuKlammer(l, i + 1) + 1 : i + 1;
    if (gross(l[j]) === 'AS') out.add(nackt(l[i].w));
  }
  return out;
}
const JOIN = /^(NATURAL|LEFT|RIGHT|FULL|OUTER|INNER|CROSS|JOIN)$/;
/** Die Quellen hinter FROM: { tabelle (aus st, sonst null), name, alias, art: ''|','|'join'|'cross'|'natural', on: Bereich, using: Namen } */
export function quellen(l, t, sel, st, ctes = new Set()) {
  if (!sel?.from) return [];
  let [k, ende] = sel.from, art = ''; const out = [];
  while (k < ende) {
    const r = { art, on: null, using: null, tabelle: null, name: '', alias: null, wort: k };
    if (l[k].w === '(') k = zuKlammer(l, k) + 1;
    else {
      const n = l[k + 1]?.w === '.' ? k + 2 : k; r.name = l[n]?.w ?? ''; k = n + 1;
      if (l[k]?.w === '(') k = zuKlammer(l, k) + 1;
      else if (!ctes.has(nackt(r.name))) r.tabelle = st.find((x) => x.name.toLowerCase() === nackt(r.name)) ?? null;
    }
    if (gross(l[k]) === 'AS') k++;
    if (k < ende && istName(l[k])) r.alias = nackt(l[k++].w);
    if (gross(l[k]) === 'ON') { let m = k + 1; while (m < ende && !(t[m] === sel.d && (l[m].w === ',' || JOIN.test(gross(l[m]))))) m++; r.on = [k + 1, m]; k = m; }
    else if (gross(l[k]) === 'USING' && l[k + 1]?.w === '(') { const z = zuKlammer(l, k + 1); r.using = l.slice(k + 2, z).filter((x) => x.w !== ',').map((x) => nackt(x.w)); k = z + 1; }
    out.push(r);
    if (l[k]?.w === ',') { art = ','; k++; continue; }
    const worte = []; while (k < ende && JOIN.test(gross(l[k]))) worte.push(gross(l[k++]));
    if (!worte.length) break;
    art = worte.includes('NATURAL') ? 'natural' : worte.includes('CROSS') ? 'cross' : 'join';
  }
  return out;
}
const hat = (r, n) => r.tabelle?.spalten.find((c) => c.name.toLowerCase() === n);
/** Meint das Wort i eine Spalte? → null oder { q: Quelle (null: unklar), spalte (aus st), von, bis (Wortnummern) } */
export function spalteBei(l, i, qs) {
  const x = l[i];
  if (!x || (!/^["`[]/.test(x.w) && (!/^[\p{L}_]/u.test(x.w) || KEIN_NAME.has(x.w.toUpperCase())))) return null;
  if (l[i + 1]?.w === '(' || l[i - 1]?.w === '.' || gross(l[i - 1]) === 'AS') return null;
  if (l[i + 1]?.w === '.') {
    const r = qs.find((y) => (y.alias ?? nackt(y.name)) === nackt(x.w)), sp = r && hat(r, nackt(l[i + 2]?.w));
    return { q: sp ? r : null, spalte: sp ?? null, von: i, bis: i + 3 };
  }
  const n = nackt(x.w), passt = qs.filter((r) => hat(r, n));
  return { q: passt.length === 1 ? passt[0] : null, spalte: passt.length === 1 ? hat(passt[0], n) : null, von: i, bis: i + 1 };
}
/** Alle Spalten, die im Bereich genannt werden */
export function spaltenIn(l, [a, b], qs) { const out = []; for (let k = a; k < b; k++) { const s = spalteBei(l, k, qs); if (s) out.push(s); } return out; }

/** Ein Buchstabe falsch, zu viel oder zu wenig, oder zwei vertauscht */
export function vertippt(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (a[i] === b[i]) i++;
  return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) : a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
/** Der ähnlichste Name aus l, oder null */
export function aehnlich(w, l) {
  const d = (a, b) => { const z = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let v = z[0]++; for (let j = 1; j <= b.length; j++) { const k = z[j]; z[j] = Math.min(z[j] + 1, z[j - 1] + 1, v + (a[i - 1] === b[j - 1] ? 0 : 1)); v = k; } } return z[b.length]; };
  const n = l.map((x) => [d(w.toLowerCase(), x.toLowerCase()), x]).sort((a, b) => a[0] - b[0])[0];
  return n && n[0] <= Math.max(2, w.length / 3) ? n[1] : null;
}
/** Gleich bis auf Groß-/Kleinschreibung und Leerzeichen? */
export const schlicht = (v) => String(v).normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('de');

/** Stelle eines Kommentars /*, der nirgends geschlossen wird, sonst -1 */
export function offenerKommentar(text) {
  for (const m of text.matchAll(/--[^\n]*|'(?:[^']|'')*'?|"(?:[^"]|"")*"?|`[^`]*`?|\[[^\]]*\]?|\/\*[\s\S]*?(\*\/|$)/g)) if (m[0].startsWith('/*') && m[1] !== '*/') return m.index;
  return -1;
}
