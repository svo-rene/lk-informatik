// Datenbank ohne Oberfläche: SQLite (sql.js) öffnen, Struktur lesen, Befehle zerlegen, CSV einlesen, Aufgaben prüfen.
import initSqlJs from '../../vendor/sqlite/sqlite.js';
import { adresse } from '../../js/umgebung.js';

let motor = null;
/** SQLite laden. wasm: Inhalt der Datei (nur für Tests nötig). */
export const lade = (wasm) => (motor ??= initSqlJs(wasm ? { wasmBinary: wasm } : { locateFile: () => adresse('vendor/sqlite/sqlite.wasm') }));
export const q = (n) => (/^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß]*$/.test(n) && !WORTE.has(n.toUpperCase()) ? n : `"${String(n).replaceAll('"', '""')}"`);
const WORTE = new Set('ADD ALL ALTER AND AS ASC AUTOINCREMENT BETWEEN BY CASE CHECK COLLATE COMMIT CONSTRAINT CREATE CROSS DEFAULT DELETE DESC DISTINCT DROP ELSE EXCEPT EXISTS FOREIGN FROM FULL GROUP HAVING IN INDEX INNER INSERT INTERSECT INTO IS JOIN KEY LEFT LIKE LIMIT NATURAL NOT NULL OFFSET ON OR ORDER OUTER PRIMARY REFERENCES RIGHT SELECT SET TABLE THEN TO TRANSACTION TRIGGER UNION UNIQUE UPDATE USING VALUES VIEW WHEN WHERE WITH'.split(' '));
export const wert = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : v instanceof Uint8Array ? `X'${[...v].map((b) => b.toString(16).padStart(2, '0')).join('')}'` : `'${String(v).replaceAll("'", "''")}'`);

export const zuBase64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const vonBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Skript in Befehle zerlegen; Kommentare, Texte und BEGIN … END eines Triggers bleiben ganz. → [{ text, ab, bis }] */
export function befehle(text) {
  const out = []; let ab = 0, i = 0, trigger = false, tiefe = 0;
  const nimm = (bis) => { const roh = text.slice(ab, bis), rein = roh.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, '').trim(); if (rein) out.push({ text: roh.trim(), rein, ab: ab + roh.search(/\S/), bis }); };
  while (i < text.length) {
    const c = text[i];
    if (c === '-' && text[i + 1] === '-') { const e = text.indexOf('\n', i); i = e < 0 ? text.length : e; continue; }
    if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? text.length : e + 2; continue; }
    if (c === "'" || c === '"' || c === '`' || c === '[') { const z = c === '[' ? ']' : c; i++; while (i < text.length) { if (text[i] === z) { if (text[i + 1] === z && z !== ']') i += 2; else break; } else i++; } i++; continue; }
    const w = /[A-Za-z_]/.test(c) ? /^\w+/.exec(text.slice(i))[0] : '';
    if (w) { const g = w.toUpperCase(); if (g === 'TRIGGER' && /^\s*create\s+(temp(orary)?\s+)?$/i.test(text.slice(ab, i).replace(/--[^\n]*/g, ''))) trigger = true; if (trigger && (g === 'BEGIN' || g === 'CASE')) tiefe++; if (trigger && g === 'END') tiefe--; i += w.length; continue; }
    i++;
    if (c === ';' && !tiefe) { nimm(i); ab = i; trigger = false; }
  }
  nimm(text.length);
  return out;
}

const alles = (db, sql, p) => { const s = db.prepare(sql, p), r = []; while (s.step()) r.push(s.getAsObject()); s.free(); return r; };
/** Tabellen mit Spalten und Fremdschlüsseln. */
export function struktur(db) {
  return alles(db, "SELECT type, name, sql FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, rowid").map(({ type, name, sql }) => {
    const fk = type === 'table' ? alles(db, `PRAGMA foreign_key_list(${q(name)})`).map((f) => ({ von: f.from, tabelle: f.table, nach: f.to })) : [];
    const einzig = new Set(); if (type === 'table') for (const i of alles(db, `PRAGMA index_list(${q(name)})`)) if (i.unique && i.origin === 'u') { const c = alles(db, `PRAGMA index_info(${q(i.name)})`); if (c.length === 1) einzig.add(c[0].name); }
    let spalten = []; try { spalten = alles(db, `PRAGMA table_info(${q(name)})`).map((c) => ({ name: c.name, typ: c.type, pk: c.pk, nn: !!c.notnull, u: einzig.has(c.name), vorgabe: c.dflt_value, fk: fk.find((f) => f.von === c.name) ?? null })); } catch { /* Sicht mit fehlender Tabelle */ }
    return { name, sicht: type === 'view', sql, spalten, fk, ohneRowid: /WITHOUT\s+ROWID/i.test(sql ?? '') };
  });
}
/** Zielspalte eines Fremdschlüssels (ohne Angabe: der Primärschlüssel). */
export const zielspalte = (f, st) => f.nach ?? st.find((t) => t.name.toLowerCase() === f.tabelle.toLowerCase())?.spalten.find((s) => s.pk)?.name ?? null;

const AENDERT = /^(insert|update|delete|replace|create|drop|alter|reindex|vacuum|with\b[\s\S]*\b(insert|update|delete)\b)/i;
/** Befehle nacheinander ausführen. → [{ sql, spalten, zeilen, geaendert, ms }] oder am Ende { fehler, stelle } */
export function fuehreAus(db, text, versatz = 0) {
  const out = [];
  for (const b of befehle(text)) {
    const t = performance.now(), e = { sql: b.rein, aendert: AENDERT.test(b.rein), spalten: null, zeilen: [] };
    try {
      const s = db.prepare(b.text); try { const sp = s.getColumnNames(); if (sp.length) { e.spalten = sp; while (s.step()) { if (e.zeilen.length < 100000) e.zeilen.push(s.get()); } } else s.step(); } finally { s.free(); }
      if (/^(insert|update|delete|replace)/i.test(b.rein)) e.geaendert = db.getRowsModified();
      e.ms = performance.now() - t; out.push(e);
    } catch (x) { out.push({ sql: b.rein, fehler: x.message, stelle: versatz + b.ab, ende: versatz + b.bis }); break; }
  }
  return out;
}

/** Meldungen von SQLite auf Deutsch, mit dem, was in dieser Datenbank dazu passt. */
export function erklaere(f, db) {
  let m; const st = (() => { try { return struktur(db); } catch { return []; } })();
  const aehnlich = (w, l) => { const d = (a, b) => { const z = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let v = z[0]++; for (let j = 1; j <= b.length; j++) { const k = z[j]; z[j] = Math.min(z[j] + 1, z[j - 1] + 1, v + (a[i - 1] === b[j - 1] ? 0 : 1)); v = k; } } return z[b.length]; }; const n = l.map((x) => [d(w.toLowerCase(), x.toLowerCase()), x]).sort((a, b) => a[0] - b[0])[0]; return n && n[0] <= Math.max(2, w.length / 3) ? n[1] : null; };
  if ((m = f.match(/no such table: (?:main\.)?(.*)/))) { const a = aehnlich(m[1], st.map((t) => t.name)); return `Es gibt keine Tabelle ${m[1]}.${a ? ` Meinst du ${a}?` : st.length ? ` Vorhanden sind ${st.map((t) => t.name).join(', ')}.` : ' Die Datenbank ist noch leer.'}`; }
  if ((m = f.match(/no such column: (.*)/))) { const w = m[1].split('.').at(-1), a = aehnlich(w, [...new Set(st.flatMap((t) => t.spalten.map((s) => s.name)))]); return `Es gibt keine Spalte ${m[1]}.${a && a !== w ? ` Meinst du ${a}?` : ''} Texte stehen in einfachen Anführungszeichen: 'Text'.`; }
  if ((m = f.match(/near "(.*)": syntax error/s))) return `Schreibfehler bei „${m[1]}“ oder kurz davor. Fehlt dort ein Komma, eine Klammer oder das Semikolon des vorigen Befehls?`;
  if (/incomplete input/.test(f)) return 'Der Befehl ist nicht vollständig. Fehlt am Ende eine Klammer oder ein Anführungszeichen?';
  if ((m = f.match(/UNIQUE constraint failed: (.*)/))) return `Den Wert in ${m[1]} gibt es schon, er muss eindeutig sein.`;
  if ((m = f.match(/NOT NULL constraint failed: (.*)/))) return `${m[1]} ist ein Pflichtfeld und darf nicht leer (NULL) bleiben.`;
  if (/FOREIGN KEY constraint failed/.test(f)) return 'Der Fremdschlüssel passt nicht: Den Datensatz, auf den er verweist, gibt es nicht, oder ein anderer Datensatz verweist noch auf diesen.';
  if ((m = f.match(/CHECK constraint failed: (.*)/))) return `Der Wert verletzt die Bedingung ${m[1]}.`;
  if ((m = f.match(/ambiguous column name: (.*)/))) return `Die Spalte ${m[1]} gibt es in mehreren Tabellen. Schreib die Tabelle davor: Tabelle.${m[1]}`;
  if ((m = f.match(/table (.*) already exists/))) return `Die Tabelle ${m[1]} gibt es schon.`;
  if ((m = f.match(/table (.*) has (\d+) columns but (\d+) values were supplied/))) return `Die Tabelle ${m[1]} hat ${m[2]} Spalten, angegeben sind ${m[3]} Werte.`;
  if ((m = f.match(/(\d+) values for (\d+) columns/))) return `Es sind ${m[1]} Werte für ${m[2]} Spalten angegeben.`;
  if ((m = f.match(/misuse of aggregate(?: function|:)? ?(.*)/))) return `Aggregatfunktionen wie ${m[1] || 'COUNT()'} dürfen nicht in WHERE stehen. Bedingungen für Gruppen gehören in HAVING.`;
  if ((m = f.match(/no such function: (.*)/))) return `Die Funktion ${m[1]} gibt es in SQLite nicht.`;
  if (/datatype mismatch/.test(f)) return 'Der Wert hat den falschen Datentyp. Eine Spalte INTEGER PRIMARY KEY nimmt nur ganze Zahlen auf.';
  if ((m = f.match(/unrecognized token: "(.*)/s))) return `Mit „${m[1].replace(/"$/, '').slice(0, 30)}“ kann SQLite nichts anfangen. Fehlt ein Anführungszeichen?`;
  return f;
}

// ---------------------------------------------------------------- CSV
export function csvTrenner(text) { const z = text.replace(/"(?:[^"]|"")*"/g, '""').split(/\r?\n/).filter((x) => x.trim()).slice(0, 5); return [';', ',', '\t', '|'].map((t) => { const n = z.map((x) => x.replace(/"[^"]*"/g, '').split(t).length - 1); return [n.length && n.every((x) => x === n[0]) ? n[0] * 10 : Math.min(...n), t]; }).sort((a, b) => b[0] - a[0])[0]?.[1] ?? ';'; }
export function liesCsv(text, t = csvTrenner(text)) {
  const r = []; let z = [], f = '', q2 = false; text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q2) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q2 = false; } else f += c; } else if (c === '"' && !f) q2 = true; else if (c === t) { z.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; z.push(f); f = ''; if (z.length > 1 || z[0] !== '') r.push(z); z = []; } else f += c; }
  z.push(f); if (z.length > 1 || z[0] !== '') r.push(z);
  return r;
}
const KOMMA = /^-?\d+(,\d+)?$/;
/** Telefonnummern (+49…, 0351…) und Kennungen über 15 Stellen bleiben Text, sonst gingen Ziffern verloren. Kommazahlen gibt es nur, wenn das Komma nicht trennt. */
export const csvTyp = (l, trenner = ',') => { const v = l.filter((x) => x !== ''), alle = (r) => v.every((x) => r.test(x) && !/^-?0\d/.test(x) && x.length < 17); return !v.length ? 'TEXT' : alle(/^-?\d+$/) && v.every((x) => x.length < 16) ? 'INTEGER' : alle(/^-?\d+(\.\d+)?$/) || (trenner !== ',' && alle(KOMMA)) ? 'REAL' : 'TEXT'; };
/** Steht in der ersten Zeile eine Überschrift? Zahlen sprechen dagegen, Jahreszahlen nicht. */
export const hatKopf = (z) => !(z[0] ?? []).some((x) => /^[+-]?\d+([.,]\d+)?$/.test(x.trim()) && !/^(19|20)\d\d$/.test(x.trim()));
/** Name für eine neue Tabelle: Eine vorhandene kommt nur infrage, wenn die Spalten passen. */
export function freierName(tabellen, name, spalten) {
  const passt = (n) => { const t = tabellen.find((x) => x.name.toLowerCase() === n.toLowerCase()); return !t || (spalten && spalten.every((s) => t.spalten.some((x) => x.name.toLowerCase() === s.trim().toLowerCase()))); };
  let n = name; for (let i = 2; !passt(n); i++) n = `${name}_${i}`; return n;
}
/** CSV in eine neue oder vorhandene Tabelle schreiben. → Anzahl der Zeilen */
export function csvImport(db, name, text, { trenner = csvTrenner(text), kopf = true } = {}) {
  let z = liesCsv(text, trenner); if (!z.length) throw new Error('Die Datei ist leer.');
  const breite = Math.max(...z.map((x) => x.length)), roh = kopf ? z.shift() : [], gesehen = new Set(), sp = Array.from({ length: breite }, (_, i) => { let n = (roh[i] ?? '').trim() || `feld${i + 1}`; while (gesehen.has(n.toLowerCase())) n += '_2'; gesehen.add(n.toLowerCase()); return n; });
  const da = struktur(db).find((t) => t.name.toLowerCase() === name.toLowerCase());
  let ziel = sp;
  if (da) { if (!kopf && breite !== da.spalten.length) throw new Error(`Die Tabelle ${da.name} hat ${da.spalten.length} Spalten, die Datei ${breite}.`); ziel = kopf ? sp.map((n) => { const s = da.spalten.find((x) => x.name.toLowerCase() === n.toLowerCase()); if (!s) throw new Error(`Die Tabelle ${da.name} hat keine Spalte ${n}.`); return s.name; }) : da.spalten.map((x) => x.name); }
  const typ = ziel.map((n, i) => (da ? da.spalten.find((x) => x.name === n).typ : csvTyp(z.map((r) => r[i] ?? ''), trenner)));
  db.run('BEGIN');
  try {
    if (!da) db.run(`CREATE TABLE ${q(name)} (\n${ziel.map((n, i) => `  ${q(n)} ${typ[i]}`).join(',\n')}\n)`);
    const s = db.prepare(`INSERT INTO ${q(da?.name ?? name)} (${ziel.map(q).join(', ')}) VALUES (${ziel.map(() => '?').join(', ')})`);
    for (const r of z) s.run(ziel.map((_, i) => { const v = r[i] ?? ''; return v === '' ? (typ[i] === 'TEXT' ? '' : null) : !/INT|REAL|DEC|NUM|FLOA|DOUB/i.test(typ[i]) ? v : /^-?\d+(\.\d+)?$/.test(v) && v.length < 17 ? +v : trenner !== ',' && KOMMA.test(v) ? +v.replace(',', '.') : v; }));
    s.free(); db.run('COMMIT');
  } catch (e) { try { db.run('ROLLBACK'); } catch { /* schon beendet */ } throw e; }
  return z.length;
}
export const alsCsv = (spalten, zeilen) => [spalten, ...zeilen].map((r) => r.map((v) => { const s = v === null ? '' : String(v); return /[;"\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }).join(';')).join('\n') + '\n';

/** Ganze Datenbank als Skript, Zieltabellen zuerst. */
export function alsSql(db) {
  const st = struktur(db), t = st.filter((x) => !x.sicht), fertig = new Set(), folge = [], geh = (x) => { if (fertig.has(x.name)) return; fertig.add(x.name); for (const f of x.fk) { const z = t.find((y) => y.name.toLowerCase() === f.tabelle.toLowerCase()); if (z) geh(z); } folge.push(x); }; t.forEach(geh);
  let out = ''; for (const x of folge) { out += x.sql + ';\n'; const r = db.exec(`SELECT * FROM ${q(x.name)}`)[0]; if (r) out += `INSERT INTO ${q(x.name)} (${r.columns.map(q).join(', ')}) VALUES\n${r.values.map((z) => `  (${z.map(wert).join(', ')})`).join(',\n')};\n`; out += '\n'; }
  for (const x of alles(db, "SELECT sql FROM sqlite_master WHERE type IN ('index','trigger','view') AND sql IS NOT NULL")) out += x.sql + ';\n';
  return out;
}

/** CREATE TABLE aus dem Dialog. felder: [{ name, typ, pk, nn, ai, u, fk: 'Tabelle' }] */
export function createSql(name, felder, st = []) {
  const pk = felder.filter((f) => f.pk), z = felder.map((f) => `  ${q(f.name || '…')} ${f.ai && pk.length === 1 ? 'INTEGER' : f.typ}${f.pk && pk.length === 1 ? ' PRIMARY KEY' + (f.ai ? ' AUTOINCREMENT' : '') : ''}${f.nn ? ' NOT NULL' : ''}${f.u ? ' UNIQUE' : ''}`);
  if (pk.length > 1) z.push(`  PRIMARY KEY (${pk.map((f) => q(f.name)).join(', ')})`);
  for (const f of felder) if (f.fk) { const s = st.find((t) => t.name === f.fk)?.spalten.find((c) => c.pk); z.push(`  FOREIGN KEY (${q(f.name)}) REFERENCES ${q(f.fk)}${s ? ` (${q(s.name)})` : ''}`); }
  return `CREATE TABLE ${q(name || '…')} (\n${z.join(',\n')}\n);`;
}

/** Datenbank zu einem gespeicherten Stand öffnen: { db: Base64 } oder { skript: SQL }. */
export async function oeffne(stand, wasm) {
  const S = await lade(wasm), db = new S.Database(stand?.db ? vonBase64(stand.db) : undefined);
  if (!stand?.db && stand?.skript) db.exec(stand.skript);
  db.run('PRAGMA foreign_keys = ON');
  return db;
}

const gleich = (a, b) => a === b || typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a)) || a !== null && b !== null && typeof a !== typeof b && String(a) === String(b);
const zeig = (r) => '(' + r.map((v) => (v === null ? 'NULL' : typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)).join(', ') + ')';
/** ergebnis: Musterabfrage; reihenfolge: ja; tabelle: Name(Spalte, …); fremdschluessel: T.s -> U; stimmt: SELECT … = Wert; enthaelt/ohne: JOIN, … */
export async function pruefe(stand, spec, wasm) {
  const db = await oeffne(stand, wasm), st = struktur(db), out = [], zeilen = (t) => (t === undefined ? [] : t.split('\n').filter((x) => x.trim())), sag = (ok, ja, nein) => out.push({ ok, text: ok ? ja : nein });
  const tab = (n) => st.find((t) => t.name.toLowerCase() === n.trim().toLowerCase());
  const eigen = (stand.sql ?? '').replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ');
  const vergleiche = (ist, soll) => {
    const nein = (text) => ({ ok: false, text });
    if (ist.fehler) return nein(erklaere(ist.fehler, db));
    const a = ist.zeilen, breite = soll[0]?.length ?? 0;
    if (a.length && soll.length && a[0].length !== breite) return nein(`Deine Abfrage liefert ${a[0].length === 1 ? 'eine Spalte' : a[0].length + ' Spalten'}, verlangt ${breite === 1 ? 'ist eine' : 'sind ' + breite}.`);
    const rest = [...soll], zuviel = []; for (const r of a) { const i = rest.findIndex((s) => s.every((v, j) => gleich(v, r[j]))); if (i < 0) zuviel.push(r); else rest.splice(i, 1); }
    if (zuviel.length || rest.length) return nein(`Das Ergebnis stimmt noch nicht: ${a.length} ${a.length === 1 ? 'Zeile' : 'Zeilen'} statt ${soll.length}.${zuviel.length ? ` Nicht dazu gehört ${zeig(zuviel[0])}.` : ''}${rest.length ? ` Es fehlt ${zeig(rest[0])}.` : ''}`);
    if (/^ja/i.test(spec.reihenfolge ?? '') && !a.every((r, i) => r.every((v, j) => gleich(v, soll[i][j])))) return nein('Die Zeilen stimmen, aber die Reihenfolge noch nicht.');
    return { ok: true, text: `Das Ergebnis stimmt (${soll.length} ${soll.length === 1 ? 'Zeile' : 'Zeilen'}).` };
  };
  try {
    for (const z of zeilen(spec.tabelle)) { const [, n, sp] = z.match(/^\s*([^(]+?)\s*(?:\((.*)\))?\s*$/), t = tab(n); if (!t) { sag(false, '', `Die Tabelle ${n} fehlt.`); continue; } const fehlt = (sp ?? '').split(',').map((x) => x.trim()).filter((x) => x && !t.spalten.some((s) => s.name.toLowerCase() === x.toLowerCase())); sag(!fehlt.length, `Die Tabelle ${n} ist richtig angelegt.`, `In der Tabelle ${n} fehlt: ${fehlt.join(', ')}.`); }
    for (const z of zeilen(spec.schluessel)) { const [n, s] = z.split('.').map((x) => x.trim()), t = tab(n), ist = t?.spalten.filter((c) => c.pk).map((c) => c.name) ?? [], soll = s.split(/\s*\+\s*/); sag(ist.length === soll.length && soll.every((x) => ist.some((y) => y.toLowerCase() === x.toLowerCase())), `${n} hat den Primärschlüssel ${s}.`, `Der Primärschlüssel von ${n} soll ${s} sein, ist aber ${ist.join(' + ') || 'nicht gesetzt'}.`); }
    for (const z of zeilen(spec.fremdschluessel)) { const m = z.match(/^\s*(.+?)\.(.+?)\s*(?:->|→)\s*(.+?)\s*$/); if (!m) continue; const ok = !!tab(m[1])?.fk.some((f) => f.von.toLowerCase() === m[2].toLowerCase() && f.tabelle.toLowerCase() === m[3].toLowerCase()); sag(ok, `${m[1]}.${m[2]} verweist auf ${m[3]}.`, `${m[1]}.${m[2]} soll als Fremdschlüssel auf ${m[3]} verweisen.`); }
    for (const z of zeilen(spec.stimmt)) { const m = z.match(/^(.*)\s=\s([^=]*)$/s); if (!m) continue; const soll = m[2].trim().replace(/^'(.*)'$/, '$1'); let ist; try { ist = db.exec(m[1])[0]?.values[0]?.[0] ?? null; } catch (e) { sag(false, '', erklaere(e.message, db)); continue; } sag(ist !== null && (String(ist) === soll || +soll === ist), `${m[1].trim()} ergibt ${soll}.`, `${m[1].trim()} soll ${soll} ergeben, liefert aber ${ist ?? 'nichts'}.`); }
    for (const w of zeilen(spec.enthaelt).flatMap((z) => z.split(/\s*,\s*/))) { const da = new RegExp(`\\b${w.replace(/\s+/g, '\\s+')}\\b`, 'i').test(eigen); sag(da, `${w} wird benutzt.`, `${w} kommt in deiner Abfrage noch nicht vor.`); }
    for (const w of zeilen(spec.ohne).flatMap((z) => z.split(/\s*,\s*/))) { const da = new RegExp(`\\b${w}\\b`, 'i').test(eigen); sag(!da, `${w} kommt nicht vor.`, `${w} soll hier nicht vorkommen.`); }
    for (const muster of zeilen(spec.ergebnis)) {
      const soll = db.exec(muster)[0]?.values ?? [], l = befehle(stand.sql ?? '').filter((b) => /^(select|with)\b/i.test(b.rein));
      if (!l.length) { sag(false, '', 'Schreib deine Abfrage in den Bereich „SQL“.'); continue; }
      // Es genügt, wenn eine der Abfragen passt. Rückmeldung gibt es zur letzten.
      const beste = l.map((b) => vergleiche(fuehreAus(db, b.text)[0], soll)); out.push(beste.find((x) => x.ok) ?? beste.at(-1));
    }
  } finally { db.close(); }
  return out;
}
