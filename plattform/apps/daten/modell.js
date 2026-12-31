// Datenbank ohne Oberfläche: SQLite (sql.js) öffnen, Struktur lesen, Befehle zerlegen, CSV einlesen, Aufgaben prüfen.
import { ladeSqlite } from '../../js/sqlite.js';
import { anfuehren, nackt, gross, sqlWorte, tiefen, selects, cteNamen, quellen, aehnlich, schlicht, inhaltVon } from './lexik.js';
import { ursache } from './ursachen.js';
import { hinweis, fkHinweis, zahlStand } from './hinweise.js';

/** SQLite laden. wasm: Inhalt der Datei (nur für Tests nötig). */
export const lade = (wasm) => ladeSqlite(wasm);
export const q = anfuehren;
export const wert = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : v instanceof Uint8Array ? `X'${[...v].map((b) => b.toString(16).padStart(2, '0')).join('')}'` : `'${String(v).replaceAll("'", "''")}'`);

export const zuBase64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const vonBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Skript in Befehle zerlegen; Kommentare, Texte und BEGIN … END eines Triggers bleiben ganz. → [{ text, ab, bis }] */
export function befehle(text) {
  const out = []; let ab = 0, i = 0, trigger = false, tiefe = 0;
  const nimm = (bis) => { const roh = text.slice(ab, bis), rein = roh.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, '').trim(); if (rein.replace(/\/\*[\s\S]*$/, '').replace(/;/g, '').trim()) out.push({ text: roh.trim(), rein, ab: ab + roh.search(/\S/), bis }); };
  while (i < text.length) {
    const c = text[i];
    if (c === '-' && text[i + 1] === '-') { const e = text.indexOf('\n', i); i = e < 0 ? text.length : e; continue; }
    if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? text.length : e + 2; continue; }
    if (c === "'" || c === '"' || c === '`' || c === '[') { const z = c === '[' ? ']' : c; i++; while (i < text.length) { if (text[i] === z) { if (text[i + 1] === z && z !== ']') i += 2; else break; } else i++; } i++; continue; }
    const w = /[A-Za-z_]/.test(c) ? /^\w+/.exec(text.slice(i))[0] : '';
    if (w) { const g = w.toUpperCase(); if (g === 'TRIGGER' && /^\s*create\s+(temp(orary)?\s+)?$/i.test(text.slice(ab, i).replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ''))) trigger = true; if (trigger && (g === 'BEGIN' || g === 'CASE')) tiefe++; if (trigger && g === 'END') tiefe--; i += w.length; continue; }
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
    const fk = type === 'table' ? alles(db, `PRAGMA foreign_key_list(${q(name)})`).map((f) => ({ von: f.from, tabelle: f.table, nach: f.to, id: f.id, seq: f.seq, loeschen: f.on_delete, aendern: f.on_update })) : [];
    const einzig = new Set(); if (type === 'table') for (const i of alles(db, `PRAGMA index_list(${q(name)})`)) if (i.unique && i.origin !== 'pk' && !i.partial) { const c = alles(db, `PRAGMA index_info(${q(i.name)})`); if (c.length === 1) einzig.add(c[0].name); }
    let spalten = []; try { spalten = alles(db, `PRAGMA table_info(${q(name)})`).map((c) => ({ name: c.name, typ: c.type, pk: c.pk, nn: !!c.notnull, u: einzig.has(c.name), vorgabe: c.dflt_value, fk: fk.find((f) => f.von === c.name) ?? null })); } catch { /* Sicht mit fehlender Tabelle */ }
    return { name, sicht: type === 'view', sql, spalten, fk, ohneRowid: /WITHOUT\s+ROWID/i.test(sql ?? '') };
  });
}
/** Zielspalte eines Fremdschlüssels (ohne Angabe: der Primärschlüssel). */
export const zielspalte = (f, st) => f.nach ?? st.find((t) => t.name.toLowerCase() === f.tabelle.toLowerCase())?.spalten.find((s) => s.pk)?.name ?? null;

/** Wo im Befehl liegt der Fehler? SQLite nennt keine Stelle, also werden Anfänge des Befehls vorbereitet (prepare führt nichts aus):
 *  Der kürzeste Anfang mit derselben Meldung endet am Fehler. → { ab, bis, wort, davor } */
export function fehlerOrt(db, sql, meldung) {
  const l = sqlWorte(sql), davor = (i) => l.slice(0, i).map((x) => x.w), anfang = { ab: l[0]?.ab ?? 0, bis: null, wort: null, davor: [] };
  const ort = (i, j = i) => (l[i] ? { ab: l[i].ab, bis: l[j].bis, wort: sql.slice(l[i].ab, l[j].bis), davor: davor(i) } : anfang);
  if (/syntax error|unrecognized token/.test(meldung)) {
    if (!l.length || /^pragma$/i.test(l[0].w)) return anfang; // PRAGMA wirkt schon beim Vorbereiten
    const gleich = (i) => { try { db.prepare(sql.slice(0, l[i].bis)).free(); return false; } catch (e) { return e.message === meldung; } };
    let a = 0, b = l.length - 1; while (a < b) { const m = (a + b) >> 1; if (gleich(m)) b = m; else a = m + 1; }
    const o = ort(a), ganz = meldung.match(/unrecognized token: "(.*)"$/s)?.[1]; // z. B. 1abc: SQLite sieht darin ein Wort
    return ganz && sql.slice(o.bis - ganz.length, o.bis) === ganz ? { ...o, ab: o.bis - ganz.length, wort: ganz } : o;
  }
  if (/incomplete input/.test(meldung)) return ort(l.length - 1);
  const name = meldung.match(/(?:no such (?:column|table|function): |ambiguous column name: |has no column named |duplicate column name: |misuse of aggregate(?: function|:) |^(?:table|view|index) (?=.* already exists))(?:main\.)?(.+?)(?:\(\))?(?: already exists)?$/)?.[1];
  if (name) {
    const teile = name.toLowerCase().split('.'), passt = (i) => teile.every((p, j) => l[i + 2 * j] && l[i + 2 * j].w[0] !== "'" && nackt(l[i + 2 * j].w) === p && (!j || l[i + 2 * j - 1].w === '.'));
    const wo = /misuse/.test(meldung) ? Math.max(0, l.findIndex((x) => /^where$/i.test(x.w))) : 0, alle = l.map((x, k) => k).filter(passt);
    let i = alle.find((k) => k >= wo) ?? alle[0];
    // Doppelte Spalte: die zweite Festlegung. Ohne Tabelle davor gemeldet: nicht die Stelle mit „Tabelle.“ nehmen.
    if (/duplicate column/.test(meldung)) i = alle.filter((k) => /^[(,]$/.test(l[k - 1]?.w))[1] ?? alle.at(-1);
    else if (teile.length === 1 && /column/.test(meldung)) i = alle.find((k) => l[k - 1]?.w !== '.' && l[k + 1]?.w !== '.') ?? i;
    if (i !== undefined) return ort(i, i + 2 * (teile.length - 1));
  }
  const wort = stellenWort(l, meldung);
  return wort < 0 ? anfang : ort(wort);
}
/** Meldungen ohne Stelle: das Wort, um das es geht. Nur wenn es im Befehl genau eines gibt, sonst -1. */
function stellenWort(l, meldung) {
  const einzig = (f) => { const t = l.map((x, k) => k).filter((k) => f(l[k].w, k)); return t.length === 1 ? t[0] : -1; };
  let m;
  if ((m = meldung.match(/(ORDER|GROUP) BY term out of range - should be between 1 and (\d+)/))) { const ab = l.findIndex((x) => x.w.toUpperCase() === m[1]); return einzig((w, k) => k > ab + 1 && /^\d+$/.test(w) && +w > +m[2] && /^(by|,)$/i.test(l[k - 1].w)); }
  if ((m = meldung.match(/wrong number of arguments to function (\w+)\(\)/))) return einzig((w, k) => w.toUpperCase() === m[1].toUpperCase() && l[k + 1]?.w === '(');
  if ((m = meldung.match(/cannot join using column (\w+)/) ?? meldung.match(/unknown column "(\w+)" in foreign key/))) return einzig((w, k) => nackt(w) === m[1].toLowerCase() && /^[(,]$/.test(l[k - 1]?.w));
  if (/sub-select returns/.test(meldung)) return einzig((w, k) => /^select$/i.test(w) && l[k - 1]?.w === '(');
  if (/more than one primary key/.test(meldung)) return l.findLastIndex((x) => /^primary$/i.test(x.w));
  if (/AUTOINCREMENT is only allowed/.test(meldung)) return einzig((w) => /^autoincrement$/i.test(w));
  if (/Cannot add a NOT NULL column/.test(meldung)) return einzig((w) => /^null$/i.test(w));
  if ((m = meldung.match(/reserved for internal use: (\w+)/))) return einzig((w) => nackt(w) === m[1].toLowerCase());
  return -1;
}

const AENDERT = /^(insert|update|delete|replace|create|drop|alter|reindex|vacuum|with\b[\s\S]*\b(insert|update|delete)\b)/i;
/** Fragt der Befehl nur ab? */
export const istAbfrage = (b) => /^(select|with)\b/i.test(b.rein) && !AENDERT.test(b.rein);
/** Befehle nacheinander ausführen. → [{ sql, spalten, zeilen, anzahl, geaendert, ms }] oder am Ende { fehler, stelle, ende, ort, fehlerAb, fehlerBis, rest }.
 *  mitHinweis: auch prüfen, ob ein Befehl lief, aber nicht das Gemeinte tat → e.hinweis = { text, ab, bis } (Stellen in text) */
export function fuehreAus(db, text, versatz = 0, mitHinweis = false) {
  const out = [], alle = befehle(text);
  const finde = (b, e, vorher) => { const h = hinweis(db, b.text, e, struktur(db), vorher); if (h) e.hinweis = { ...h, ab: versatz + b.ab + h.ab, bis: versatz + b.ab + h.bis }; };
  for (const [i, b] of alle.entries()) {
    const t = performance.now(), e = { sql: b.rein, aendert: AENDERT.test(b.rein), spalten: null, zeilen: [] };
    // Was vorher da war, damit sich danach sagen lässt, was dieser Befehl angerichtet hat
    let vorher = {}; if (mitHinweis && /^(insert|update|replace|create|alter)\b/i.test(b.rein)) try { const st = struktur(db); vorher = { st, zahlen: zahlStand(db, st) }; } catch { /* ohne Vergleich */ }
    try {
      const s = db.prepare(b.text); try { const sp = s.getColumnNames(); if (sp.length) { e.spalten = sp; e.anzahl = 0; while (s.step()) { if (++e.anzahl <= 100000) e.zeilen.push(s.get()); } } else s.step(); } finally { s.free(); }
      if (/^(insert|update|delete|replace)/i.test(b.rein)) e.geaendert = db.getRowsModified();
      e.ms = performance.now() - t; e.stelle = versatz + b.ab; out.push(e);
      if (mitHinweis) { finde(b, e, vorher); e.befehl = b; }
    } catch (x) {
      const meldung = x?.message ?? String(x), o = { ...fehlerOrt(db, b.text, meldung), befehl: b.rein };
      let st = []; try { st = struktur(db); } catch { /* dann ohne Kenntnis der Tabellen */ }
      const u = ursache(meldung, db, b.text, o, st); // die wahre Ursache, wenn sie sich sicher erkennen lässt
      if (u) { o.ursache = u.text; o.zusatz = u.zusatz; if (u.ab !== undefined) Object.assign(o, { ab: u.ab, bis: u.bis }); }
      out.push({ sql: b.rein, fehler: meldung, stelle: versatz + b.ab, ende: versatz + b.bis, ort: o, fehlerAb: versatz + b.ab + o.ab, fehlerBis: o.bis === null ? null : versatz + b.ab + o.bis, rest: i < alle.length - 1 }); break;
    }
  }
  // Fremdschlüssel erst jetzt: Im Skript darf die Zieltabelle auch nach der Tabelle angelegt werden, die auf sie verweist
  if (mitHinweis) for (const e of out) {
    const n = e.befehl && /^create\s+(?:temp(?:orary)?\s+)?table\s+(?:if\s+not\s+exists\s+)?["`[]?([^\s("`\]]+)/i.exec(e.sql)?.[1];
    if (n && !e.hinweis) { let h = null; try { const st = struktur(db); h = fkHinweis(db, st, st.filter((x) => x.name.toLowerCase() === n.toLowerCase()).map((x) => x.name), e.befehl.text); } catch { /* lieber kein Hinweis */ } if (h) e.hinweis = { ...h, ab: versatz + e.befehl.ab + h.ab, bis: versatz + e.befehl.ab + h.bis }; }
  }
  return out;
}

/** Steht das unbekannte Wort dort, wo ein Wert erwartet wird? Nur dann kann ein Text ohne Anführungszeichen gemeint sein. davor: die Wörter davor */
function anWertstelle(davor = []) {
  const l = davor.map((w) => w.toUpperCase()), p = l.at(-1);
  if (['=', '==', '<>', '!=', '<', '>', '<=', '>=', '||', 'LIKE', 'GLOB', 'BETWEEN', 'THEN', 'ELSE'].includes(p) || (p === 'AND' && l.at(-3) === 'BETWEEN')) return true;
  if (p !== '(' && p !== ',') return false;
  if (l.includes('VALUES')) return true;
  // in der Liste hinter IN: die noch offene Klammer suchen
  for (let i = l.length - 1, zu = 0; i >= 0; i--) { if (l[i] === ')') zu++; else if (l[i] === '(' && !zu--) return l[i - 1] === 'IN'; }
  return false;
}

/** Meldungen von SQLite auf Deutsch, mit dem, was in dieser Datenbank dazu passt. ort: Fehlerstelle aus fuehreAus */
export function erklaere(f, db, ort = null) {
  if (ort?.ursache) return ort.ursache;
  if (ort?.zusatz) return `${erklaere(f, db, { ...ort, zusatz: '' })} ${ort.zusatz}`;
  let m; const st = (() => { try { return struktur(db); } catch { return []; } })(), befehl = ort?.befehl ?? '', klein = (s) => s.toLowerCase();
  /** Die Tabellen, die der Befehl nennt */
  const genannt = () => { const w = new Set(sqlWorte(befehl).map((x) => nackt(x.w))); return st.filter((t) => w.has(klein(t.name))); };
  if ((m = f.match(/no such table: (?:main\.)?(.*)/))) {
    const n = m[1], t = st.find((x) => x.fk.some((y) => klein(y.tabelle) === klein(n)));
    // Die Tabelle wird im Befehl gar nicht genannt: Ein Fremdschlüssel verweist ins Leere.
    if (t && !sqlWorte(befehl).some((w) => nackt(w.w) === klein(n))) return `Der Fremdschlüssel ${t.fk.find((y) => klein(y.tabelle) === klein(n)).von} in ${t.name} verweist auf die Tabelle ${n}, die es nicht (mehr) gibt. Lege ${n} wieder an oder entferne die Beziehung.`;
    const a = aehnlich(n, st.map((x) => x.name)); return `Es gibt keine Tabelle ${n}.${a ? ` Meinst du ${a}?` : st.length ? ` Vorhanden sind ${st.map((x) => x.name).join(', ')}.` : ' Die Datenbank ist noch leer.'}`;
  }
  if ((m = f.match(/no such column: (.*)/))) {
    const teile = m[1].split('.'), w = teile.at(-1), dort = st.filter((t) => t.spalten.some((s) => klein(s.name) === klein(w))).map((t) => t.name), a = aehnlich(w, [...new Set(st.flatMap((t) => t.spalten.map((s) => s.name)))]);
    if (dort.length) {
      const wo = `${dort.length === 1 ? 'zur Tabelle' : 'zu den Tabellen'} ${dort.join(' und ')}`;
      if (teile.length === 1) return `Die Spalte ${w} gehört ${wo}.${/^(select|with)\b/i.test(befehl) ? ' Nimm die Tabelle mit JOIN dazu.' : ''}`;
      const davor = teile.at(-2), t = st.find((x) => klein(x.name) === klein(davor));
      if (!t) return `Es gibt keine Spalte ${m[1]}. Die Spalte ${w} gehört ${wo}. Prüfe auch, wofür ${davor} steht.`;
      return dort.includes(t.name) ? `${t.name} hat die Spalte ${w}, ist hier aber nicht erreichbar. Steht ${t.name} hinter FROM oder JOIN? Hat die Tabelle dort einen Aliasnamen, musst du diesen verwenden.` : `In ${t.name} gibt es keine Spalte ${w}. Sie gehört ${wo}.`;
    }
    return `Es gibt keine Spalte ${m[1]}.${a && a !== w ? ` Meinst du ${a}?` : ''}${teile.length === 1 && anWertstelle(ort?.davor) ? ' Texte stehen in einfachen Anführungszeichen: \'Text\'.' : ''}`;
  }
  if ((m = f.match(/near "(.*)": syntax error/s))) return `Syntaxfehler bei „${m[1]}“ oder kurz davor. Prüfe die markierte Stelle und das Wort davor.`;
  if (/incomplete input/.test(f)) return 'Syntaxfehler: Am Ende fehlt noch etwas, zum Beispiel eine Bedingung, eine Klammer oder ein Anführungszeichen.';
  if ((m = f.match(/UNIQUE constraint failed: (.*)/))) return st.some((t) => m[1].split(', ').every((x) => t.spalten.some((s) => s.pk && `${t.name}.${s.name}` === x))) ? `Den Primärschlüsselwert in ${m[1]} gibt es schon. Ein Primärschlüssel muss eindeutig sein.` : `Den Wert in ${m[1]} gibt es schon, er muss eindeutig (UNIQUE) sein.`;
  if ((m = f.match(/NOT NULL constraint failed: (.*)/))) return `${m[1]} ist ein Pflichtfeld (NOT NULL) und darf nicht leer (NULL) bleiben.`;
  if (/FOREIGN KEY constraint failed/.test(f)) {
    const w = sqlWorte(befehl).filter((x) => !/^(if|exists)$/i.test(x.w)), art = klein(w[0]?.w ?? ''), t = st.find((x) => klein(x.name) === nackt(w[art === 'update' ? (klein(w[1]?.w ?? '') === 'or' ? 3 : 1) : art === 'replace' ? 2 : w.findIndex((x) => /^(from|into|table)$/i.test(x.w)) + 1]?.w));
    // Beim Löschen sperrt nur eine Beziehung ohne „mitlöschen“ oder „auf NULL setzen“
    const sperrt = (y) => klein(y.tabelle) === klein(t.name) && !(art === 'delete' && /CASCADE|SET NULL/.test(y.loeschen));
    const auf = t ? [...new Set(st.filter((x) => x !== t && x.fk.some(sperrt)).map((x) => x.name))] : [];
    if (t && art === 'delete' && auf.length) return `Referentielle Integrität verletzt: In ${auf.join(' und ')} verweisen noch Datensätze auf das, was du in ${t.name} löschen willst. Lösche zuerst diese oder lege bei der Beziehung „mitlöschen“ (ON DELETE CASCADE) fest.`;
    if (t && art === 'drop' && auf.length) return `Referentielle Integrität verletzt: ${t.name} wird noch von ${auf.join(' und ')} referenziert. Lösche zuerst dort die Datensätze oder entferne die Beziehung.`;
    if (t && art === 'update' && auf.length && !t.fk.length) return `Referentielle Integrität verletzt: In ${auf.join(' und ')} verweisen noch Datensätze auf den Wert, den du in ${t.name} ändern willst.`;
    if (t?.fk.length && (art === 'insert' || art === 'replace' || (art === 'update' && !auf.length))) return `Referentielle Integrität verletzt: Ein Fremdschlüssel in ${t.name} darf nur auf vorhandene Datensätze zeigen (${t.fk.map((y) => `${y.von} → ${y.tabelle}.${zielspalte(y, st) ?? ''}`).join(', ')}).`;
    return 'Referentielle Integrität verletzt: Den Datensatz, auf den der Fremdschlüssel verweist, gibt es nicht, oder ein anderer Datensatz verweist noch auf diesen.';
  }
  if ((m = f.match(/foreign key mismatch - "(.*)" referencing "(.*)"/))) return `Der Fremdschlüssel von ${m[1]} auf ${m[2]} ist ungültig: Er muss auf den Primärschlüssel oder eine UNIQUE-Spalte von ${m[2]} verweisen.`;
  if ((m = f.match(/CHECK constraint failed: (.*)/))) { const w = sqlWorte(befehl), i = w.findIndex((x) => /^(into|update)$/i.test(x.w)), t = i < 0 ? null : st.find((x) => klein(x.name) === nackt(w[i + 1]?.w)); return `Der Wert verletzt die CHECK-Bedingung ${m[1]}${t ? ` der Tabelle ${t.name}` : ''}.`; }
  if ((m = f.match(/ambiguous column name: (.*)/))) { const n = m[1].split('.').at(-1), dort = genannt().filter((t) => t.spalten.some((s) => klein(s.name) === klein(n))).map((t) => t.name); return dort.length > 1 ? `Die Spalte ${n} gibt es in ${dort.join(' und ')}. Schreib die Tabelle davor: ${dort.map((t) => `${t}.${n}`).join(' oder ')}.` : `Die Spalte ${m[1]} gibt es in mehreren Tabellen. Schreib die Tabelle davor: Tabelle.${n}`; }
  if ((m = f.match(/table (.*) has no column named (.*)/))) { const t = st.find((x) => klein(x.name) === klein(m[1])), a = aehnlich(m[2], t?.spalten.map((s) => s.name) ?? []); return `Die Tabelle ${m[1]} hat keine Spalte ${m[2]}.${a ? ` Meinst du ${a}?` : ''}`; }
  if ((m = f.match(/duplicate column name: (.*)/))) return `Die Spalte ${m[1]} gibt es schon.`;
  if ((m = f.match(/there is already (?:another table or index with this name|an? (?:table|index|view) named): (.*)|there is already an? (?:table|index|view) named (.*)/))) return `Den Namen ${m[1] ?? m[2]} gibt es schon.`;
  if ((m = f.match(/(table|view|index) (.*) already exists/))) return `${{ table: 'Die Tabelle', view: 'Die Sicht', index: 'Den Index' }[m[1]]} ${m[2]} gibt es schon.`;
  if (/aggregate functions are not allowed in the GROUP BY clause/.test(f)) return 'Nach GROUP BY darf keine Aggregatfunktion wie COUNT() stehen. Dort nennst du die Spalte, nach der gruppiert wird.';
  if ((m = f.match(/SELECTs to the left and right of (UNION ALL|UNION|INTERSECT|EXCEPT)/))) return `Beide SELECT vor und nach ${m[1]} müssen gleich viele Spalten liefern.`;
  if (/HAVING clause on a non-aggregate query/.test(f)) return 'HAVING filtert Gruppen und braucht GROUP BY oder eine Aggregatfunktion. Einzelne Datensätze filterst du mit WHERE.';
  if (/cannot drop (PRIMARY KEY|UNIQUE) column/.test(f)) return 'Diese Spalte ist Primärschlüssel oder UNIQUE und lässt sich nicht löschen.';
  if ((m = f.match(/error in (?:table|index|view|trigger) (\S+) after drop column/))) return `Die Spalte wird noch gebraucht (in ${m[1]}, zum Beispiel als Fremdschlüssel, in einem Index oder in einer Sicht).`;
  const werte = (n) => `${n} ${+n === 1 ? 'Wert' : 'Werte'}`, spalten = (n) => `${n} ${+n === 1 ? 'Spalte' : 'Spalten'}`, anzahl = (s, w) => `Zu ${spalten(s)} ${+s === 1 ? 'gehört' : 'gehören'} ${werte(s)}, angegeben ${+w === 1 ? 'ist' : 'sind'} ${w}.`;
  if ((m = f.match(/table (.*) has (\d+) columns but (\d+) values were supplied/))) return `Die Tabelle ${m[1]} hat ${spalten(m[2])}, angegeben ${+m[3] === 1 ? 'ist' : 'sind'} ${werte(m[3])}.`;
  if ((m = f.match(/(\d+) values for (\d+) columns/))) return anzahl(m[2], m[1]);
  if ((m = f.match(/(\d+) columns assigned (\d+) values/))) return anzahl(m[1], m[2]);
  if (/all VALUES must have the same number of terms/.test(f)) return 'Die Wertezeilen hinter VALUES haben verschieden viele Werte. Alle brauchen gleich viele.';
  if ((m = f.match(/misuse of aggregate(?: function|:)? ?(.*)/))) {
    const n = m[1] || 'COUNT()';
    if (ort && !sqlWorte(befehl).some((w) => /^where$/i.test(w.w))) return `Die Aggregatfunktion ${n} steht an einer Stelle, an der sie nicht erlaubt ist, zum Beispiel in einer anderen Aggregatfunktion.`;
    // Gruppen zählt man mit HAVING; den Vergleich jeder Zeile mit einem Gesamtwert löst eine Unterabfrage
    return !ort || /\bgroup\s+by\b/i.test(befehl) || /\bcount\s*\([^)]*\)\s*[<>=]/i.test(befehl) ? `Aggregatfunktionen wie ${n} dürfen nicht in WHERE stehen. Bedingungen für Gruppen gehören in HAVING.` : `${n} darf nicht direkt in WHERE stehen: WHERE prüft jeden Datensatz einzeln. Zum Vergleich mit einem Gesamtwert brauchst du eine Unterabfrage (SELECT ${n.replace('()', '(…)')} FROM …) in Klammern.`;
  }
  if ((m = f.match(/no such function: (.*)/))) {
    const n = m[1], N = n.toUpperCase(), ander = { LEN: 'LENGTH', ANZAHL: 'COUNT', SUMME: 'SUM', MITTELWERT: 'AVG', DURCHSCHNITT: 'AVG', MAXIMUM: 'MAX', MINIMUM: 'MIN', UCASE: 'UPPER', LCASE: 'LOWER', MID: 'SUBSTR' }[N];
    const zeit = { YEAR: "Das Jahr liest man mit strftime('%Y', Datum).", JAHR: "Das Jahr liest man mit strftime('%Y', Datum).", MONTH: "Den Monat liest man mit strftime('%m', Datum).", NOW: "Das heutige Datum liefert date('now').", CURDATE: "Das heutige Datum liefert date('now').", TODAY: "Das heutige Datum liefert date('now')." }[N];
    const a = aehnlich(n, ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'LENGTH', 'UPPER', 'LOWER', 'SUBSTR']);
    return `Die Funktion ${n} gibt es in SQLite nicht.${ander ? ` Hier heißt sie ${ander}.` : zeit ? ` ${zeit}` : a && a[0] === N[0] ? ` Meinst du ${a}?` : ''}`;
  }
  if (/datatype mismatch/.test(f)) return 'Der Wert hat den falschen Datentyp. Eine Spalte INTEGER PRIMARY KEY nimmt nur ganze Zahlen auf.';
  if ((m = f.match(/unrecognized token: "(.*)/s))) {
    const w = m[1].replace(/"$/, '').slice(0, 30);
    if (/^['"`[]/.test(w)) return `Syntaxfehler: Bei ${w} fehlt das schließende Anführungszeichen.`;
    if (/^\d+[\p{L}_]+$/u.test(w)) return /^\s*(create|alter)/i.test(befehl) ? `Namen beginnen nicht mit einer Ziffer: ${w} muss anders heißen oder in "…" stehen.` : `Text gehört in Anführungszeichen: '${w}'.`;
    return `Syntaxfehler: Mit „${w}“ kann SQLite nichts anfangen.`;
  }
  for (const [muster, text] of UEBERSETZT) if ((m = f.match(muster))) return text(m);
  // Meldungen aus SQLite sind englisch; eigene (deutsche) Fehler kommen ohne ort hier an
  return ort ? `SQLite lehnt den Befehl ab: ${f}` : f;
}
const UEBERSETZT = [
  [/wrong number of arguments to function (\w+)\(\)/, ([, n]) => ({ COUNT: 'COUNT bekommt genau eine Spalte oder *.', SUM: 'SUM bekommt genau eine Spalte.', AVG: 'AVG bekommt genau eine Spalte.', ROUND: 'ROUND bekommt eine Zahl und höchstens die Stellenzahl: ROUND(Zahl, Stellen).' })[n.toUpperCase()] ?? `Die Funktion ${n} bekommt eine andere Anzahl von Werten, als du angegeben hast.`],
  [/(ORDER|GROUP) BY term out of range - should be between 1 and (\d+)/, ([, a, n]) => `Nach ${a} BY steht eine Spaltennummer, die es nicht gibt: Das Ergebnis hat nur ${n} ${n === '1' ? 'Spalte' : 'Spalten'}.`],
  [/sub-select returns (\d+) columns - expected (\d+)/, ([, a, b]) => `Die Unterabfrage darf hier nur ${b === '1' ? 'eine Spalte' : b + ' Spalten'} liefern, sie liefert ${a}.`],
  [/only a single result allowed for a SELECT that is part of an expression/, () => 'Die Unterabfrage darf hier nur eine Spalte liefern.'],
  [/row value misused/, () => 'Hier stehen mehrere Werte in Klammern, erwartet wird nur einer.'],
  [/cannot join using column (.*) - column not present in both tables/, ([, s]) => `USING (${s}): Die Spalte ${s} gibt es nicht in beiden Tabellen. Nimm ON und nenne beide Spalten.`],
  [/a NATURAL join may not have an ON or USING clause/, () => 'NATURAL JOIN verbindet selbst über gleich benannte Spalten; ON oder USING gehört nicht dazu.'],
  [/table "?(.*?)"? has more than one primary key/, ([, t]) => `Die Tabelle ${t} hat zweimal PRIMARY KEY. Erlaubt ist nur einer; mehrere Spalten fasst man zusammen: PRIMARY KEY (a, b).`],
  [/unknown column "(.*)" in foreign key definition/, ([, s]) => `FOREIGN KEY (${s}): In dieser Tabelle gibt es keine Spalte ${s}.`],
  [/AUTOINCREMENT is only allowed on an INTEGER PRIMARY KEY/, () => 'AUTOINCREMENT geht nur bei einer Spalte INTEGER PRIMARY KEY.'],
  [/Cannot add a NOT NULL column with default value NULL/, () => "Eine neue Pflichtspalte (NOT NULL) braucht einen Vorgabewert, zum Beispiel DEFAULT 0 oder DEFAULT ''. Sonst blieben die vorhandenen Datensätze leer."],
  [/Cannot add a (PRIMARY KEY|UNIQUE) column/, ([, a]) => `Eine ${a === 'UNIQUE' ? 'eindeutige (UNIQUE) Spalte' : 'Primärschlüsselspalte'} lässt sich nicht nachträglich anfügen. Lege die Tabelle neu an.`],
  [/cannot (commit|rollback) - no transaction is active/, () => 'Es läuft keine Transaktion, die man abschließen oder zurücknehmen könnte (BEGIN fehlt).'],
  [/cannot start a transaction within a transaction/, () => 'Es läuft schon eine Transaktion (BEGIN steht zweimal).'],
  [/cannot drop column "(.*)": no other columns exist/, () => 'Die einzige Spalte lässt sich nicht löschen. Lösche stattdessen die Tabelle.'],
  [/object name reserved for internal use: (.*)/, ([, n]) => `${n}: Namen, die mit sqlite_ beginnen, sind für SQLite reserviert.`],
  [/(ORDER BY|LIMIT) clause should come after (UNION ALL|UNION|INTERSECT|EXCEPT) not before/, ([, a, b]) => `${a} steht bei ${b} erst ganz am Ende, hinter dem letzten SELECT.`],
  [/use DROP (TABLE|VIEW) to delete (?:table|view) (.*)/, ([, a, n]) => `${n} ist ${a === 'TABLE' ? 'eine Tabelle' : 'eine Sicht'}: DROP ${a} ${n}.`],
  [/no such (index|view|trigger): (?:main\.)?(.*)/, ([, a, n]) => `${{ index: 'Einen Index', view: 'Eine Sicht', trigger: 'Einen Trigger' }[a]} ${n} gibt es nicht.`],
  [/a GROUP BY clause is required before HAVING/, () => 'HAVING filtert Gruppen und braucht davor GROUP BY. Einzelne Datensätze filterst du mit WHERE.'],
];

// ---------------------------------------------------------------- Beziehungen (Fremdschlüssel)
/** Fremdschlüssel einer Tabelle, zusammengesetzte als eine Gruppe */
const gruppen = (t) => { const m = new Map(); for (const f of t.fk) m.set(f.id, [...(m.get(f.id) ?? []), f]); return [...m.values()].map((l) => l.sort((a, b) => a.seq - b.seq)); };
const tabelleVon = (st, n) => st.find((t) => !t.sicht && t.name.toLowerCase() === n.toLowerCase());
const zielSpalten = (g, eltern) => { const pk = eltern?.spalten.filter((s) => s.pk).sort((a, b) => a.pk - b.pk) ?? []; return g.map((f, i) => f.nach ?? pk[i]?.name); };

/** Spalten, auf die ein einzelner Fremdschlüssel zeigen darf: einspaltiger Primärschlüssel oder UNIQUE */
export const ziele = (st) => st.filter((t) => !t.sicht).flatMap((t) => { const einer = t.spalten.filter((s) => s.pk).length === 1; return t.spalten.filter((s) => (einer && s.pk) || s.u).map((s) => ({ tabelle: t.name, spalte: s.name, pk: einer && !!s.pk })); });

/** Fremdschlüssel anderer (und derselben) Tabellen, die auf diese zeigen */
export function kinder(st, name) {
  const eltern = tabelleVon(st, name);
  return st.filter((t) => !t.sicht).flatMap((t) => gruppen(t).filter((g) => g[0].tabelle.toLowerCase() === name.toLowerCase()).map((g) => ({ tabelle: t.name, von: g.map((f) => f.von), nach: zielSpalten(g, eltern), loeschen: g[0].loeschen, aendern: g[0].aendern })));
}
/** Wie viele Datensätze zeigen über den Fremdschlüssel k auf den Datensatz rowid der Tabelle? */
function zeigen(db, k, tabelle, rowid) {
  if (k.nach.some((n) => !n)) return 0;
  const selbst = k.tabelle === tabelle;
  return alles(db, `SELECT COUNT(*) AS n FROM ${q(k.tabelle)} AS c WHERE EXISTS (SELECT 1 FROM ${q(tabelle)} AS p WHERE p._rowid_ = ? AND ${k.von.map((v, i) => `p.${q(k.nach[i])} = +c.${q(v)}`).join(' AND ')})${selbst ? ' AND c._rowid_ <> ?' : ''}`, selbst ? [rowid, rowid] : [rowid])[0].n;
}
const saetze = (n) => `${n} ${n === 1 ? 'Datensatz' : 'Datensätze'}`;
/** Was passiert beim Löschen des Datensatzes anderswo mit (ON DELETE CASCADE, SET NULL)? Vorher fragen, danach melden. */
export function folgen(db, tabelle, rowid) {
  return kinder(struktur(db), tabelle).filter((k) => k.loeschen === 'CASCADE' || k.loeschen === 'SET NULL').map((k) => [k, zeigen(db, k, tabelle, rowid)]).filter(([, n]) => n)
    .map(([k, n]) => (k.loeschen === 'CASCADE' ? `Auch ${saetze(n)} in ${k.tabelle} ${n === 1 ? 'wurde' : 'wurden'} gelöscht (ON DELETE CASCADE).` : `In ${k.tabelle} wurde ${k.von.join(', ')} bei ${n === 1 ? 'einem Datensatz' : n + ' Datensätzen'} auf NULL gesetzt (ON DELETE SET NULL).`)).join(' ');
}
/** Warum lehnt die referentielle Integrität eine Änderung an einem Datensatz ab? → Meldung oder null.
 *  rowid: vorhandener Datensatz (ändern, löschen), werte: neue Werte { Spalte: Wert } (ändern, einfügen) */
export function fkGrund(db, tabelle, { rowid = null, werte = null } = {}) {
  const st = struktur(db), t = tabelleVon(st, tabelle); if (!t) return null;
  if (werte) for (const g of gruppen(t)) {
    const eltern = tabelleVon(st, g[0].tabelle), nach = zielSpalten(g, eltern);
    if (!eltern || nach.some((n) => !n) || !g.some((f) => f.von in werte)) continue;
    const v = g.map((f) => (f.von in werte ? werte[f.von] : rowid === null ? null : alles(db, `SELECT ${q(f.von)} AS w FROM ${q(t.name)} WHERE _rowid_ = ?`, [rowid])[0]?.w ?? null));
    if (v.some((x) => x === null || x === undefined)) continue;
    if (!alles(db, `SELECT 1 FROM ${q(eltern.name)} WHERE ${nach.map((n) => `${q(n)} = ?`).join(' AND ')} LIMIT 1`, v).length) return `Nicht möglich (referentielle Integrität): In ${eltern.name} gibt es keinen Datensatz mit ${nach.map((n, i) => `${n} = ${wert(v[i])}`).join(' und ')}. Der Fremdschlüssel ${g.map((f) => f.von).join(', ')} darf nur auf vorhandene Datensätze zeigen.`;
  }
  if (rowid === null) return null;
  for (const k of kinder(st, t.name)) {
    const regel = werte ? k.aendern : k.loeschen;
    if (regel === 'CASCADE' || regel === 'SET NULL' || (werte && !k.nach.some((n) => n in werte))) continue;
    const n = zeigen(db, k, t.name, rowid); if (!n) continue;
    const z = alles(db, `SELECT * FROM ${q(t.name)} WHERE _rowid_ = ?`, [rowid])[0] ?? {};
    return `${werte ? 'Ändern' : 'Löschen'} nicht möglich (referentielle Integrität): In ${k.tabelle} ${n === 1 ? 'verweist noch 1 Datensatz' : `verweisen noch ${n} Datensätze`} auf ${k.nach.map((s) => `${s} = ${wert(z[s])}`).join(' und ')}.${werte ? '' : ` Lösche zuerst ${n === 1 ? 'diesen' : 'diese'} oder stelle die Beziehung auf „mitlöschen“ (ON DELETE CASCADE).`}`;
  }
  return null;
}

/** Die Klammer von CREATE TABLE in ihre Teile (Spalten und Tabellenregeln) zerlegen; rest: was danach steht */
function tabellenTeile(sql) {
  let tiefe = 0, auf = 0; const grenzen = [];
  for (const w of sqlWorte(sql)) {
    if (w.w === '(') { if (!tiefe++) auf = w.ab; }
    else if (w.w === ')') { if (!--tiefe) { grenzen.push(w.ab); break; } }
    else if (w.w === ',' && tiefe === 1) grenzen.push(w.ab);
  }
  const g = [auf, ...grenzen];
  return { teile: g.slice(1).map((e, i) => sql.slice(g[i] + 1, e)), rest: sql.slice(g.at(-1) + 1) };
}
/** Aus einem Teil die Fremdschlüssel streichen, die zu einer der Gruppen gehören. → null: Der ganze Teil entfällt. */
function ohneFremdschluessel(teil, weg) {
  const l = sqlWorte(teil), W = (i) => (l[i]?.w ?? '').toUpperCase(), i = W(0) === 'CONSTRAINT' ? 2 : 0;
  const passt = (spalten, ziel) => weg.some((g) => g[0].tabelle.toLowerCase() === nackt(ziel) && g.length === spalten.length && g.every((f) => spalten.includes(f.von.toLowerCase())));
  if (W(i) === 'FOREIGN') { const zu = l.findIndex((x, j) => j > i && x.w === ')'); return passt(l.slice(i + 3, zu).filter((x) => x.w !== ',').map((x) => nackt(x.w)), l[zu + 2]?.w) ? null : teil; }
  if (['PRIMARY', 'UNIQUE', 'CHECK'].includes(W(i))) return teil;
  let out = teil;
  for (let k = l.length - 2; k > 0; k--) { // von hinten, damit die Positionen davor stimmen
    if (W(k) !== 'REFERENCES' || !passt([nackt(l[0].w)], l[k + 1].w)) continue;
    let e = k + 2; if (l[e]?.w === '(') { while (l[e] && l[e].w !== ')') e++; e++; }
    for (;;) { if (W(e) === 'ON') e += /^(SET|NO)$/.test(W(e + 2)) ? 4 : 3; else if (W(e) === 'MATCH') e += 2; else if (W(e) === 'NOT' && W(e + 1) === 'DEFERRABLE') e++; else if (W(e) === 'DEFERRABLE') e += W(e + 1) === 'INITIALLY' ? 3 : 1; else break; }
    out = out.slice(0, l[k >= 2 && W(k - 2) === 'CONSTRAINT' ? k - 2 : k].ab).replace(/[ \t]+$/, '') + out.slice(l[e - 1].bis);
  }
  return out;
}
/** Fremdschlüssel nachträglich setzen (ziel = { tabelle, spalte }) oder entfernen (ziel = null). SQLite kann das nicht mit ALTER TABLE:
 *  Die Tabelle wird neu angelegt und die Daten werden umkopiert. Passt etwas nicht, bleibt alles, wie es war. */
export function setzeBeziehung(db, tabelle, spalte, ziel, loeschen = '') {
  const st = struktur(db), t = tabelleVon(st, tabelle), s = t?.spalten.find((x) => x.name === spalte);
  if (!s || /^\s*CREATE\s+VIRTUAL/i.test(t.sql)) throw new Error(`Bei ${tabelle}.${spalte} lässt sich keine Beziehung ändern.`);
  // Beim Setzen weicht nur ein einfacher Fremdschlüssel der Spalte, beim Entfernen auch ein zusammengesetzter.
  const weg = gruppen(t).filter((g) => g.some((f) => f.von.toLowerCase() === s.name.toLowerCase()) && (!ziel || g.length === 1));
  if (!ziel && !weg.length) return;
  const z = ziel && tabelleVon(st, ziel.tabelle);
  if (ziel) {
    if (!ziele(st).some((x) => x.tabelle === ziel.tabelle && x.spalte === ziel.spalte)) throw new Error('Ein Fremdschlüssel muss auf einen Primärschlüssel oder eine UNIQUE-Spalte verweisen.');
    if (t === z && s.name === ziel.spalte) throw new Error('Eine Spalte kann nicht auf sich selbst verweisen.');
    if (loeschen === 'SET NULL' && (s.nn || s.pk)) throw new Error(`${s.name} ist ${s.pk ? 'Teil des Primärschlüssels' : 'ein Pflichtfeld (NOT NULL)'} und kann deshalb nicht auf NULL gesetzt werden.`);
  }
  const { teile, rest } = tabellenTeile(t.sql), neu = teile.map((x) => ohneFremdschluessel(x, weg)).filter((x) => x !== null);
  const letzter = neu.at(-1), ende = sqlWorte(letzter).at(-1).bis;
  if (ziel) {
    if (!letzter.slice(ende).includes('--')) neu[neu.length - 1] = letzter.slice(0, ende); // sonst stünde das Komma im Kommentar
    const aendern = weg[0]?.[0].aendern;
    neu.push(`\n  FOREIGN KEY (${q(s.name)}) REFERENCES ${q(z.name)} (${q(ziel.spalte)})${loeschen ? ' ON DELETE ' + loeschen : ''}${aendern && aendern !== 'NO ACTION' ? ' ON UPDATE ' + aendern : ''}\n`);
  } else if (/\n\s*$/.test(teile.at(-1)) && !/\n\s*$/.test(letzter)) neu[neu.length - 1] += '\n';
  let name = `_neu_${t.name}`; while (alles(db, 'SELECT 1 FROM sqlite_master WHERE name = ? COLLATE NOCASE', [name]).length) name += '_';
  const dazu = alles(db, "SELECT sql FROM sqlite_master WHERE type IN ('index','trigger') AND tbl_name = ? COLLATE NOCASE AND sql IS NOT NULL ORDER BY rowid", [t.name]);
  let zaehler; try { zaehler = alles(db, 'SELECT seq FROM sqlite_sequence WHERE name = ?', [t.name])[0]?.seq; } catch { /* ohne AUTOINCREMENT */ }
  const sp = t.spalten.map((x) => q(x.name)), pk = t.spalten.filter((x) => x.pk);
  // Ist der Primärschlüssel selbst die rowid (INTEGER PRIMARY KEY), hat er keinen eigenen Index, sonst wird die rowid mitkopiert.
  const istRowid = pk.length === 1 && !alles(db, `PRAGMA index_list(${q(t.name)})`).some((x) => x.origin === 'pk');
  if (!t.ohneRowid && !istRowid && !t.spalten.some((x) => x.name.toLowerCase() === '_rowid_')) sp.unshift('_rowid_');
  db.run('PRAGMA foreign_keys = OFF'); db.run('PRAGMA legacy_alter_table = ON'); // sonst scheitert RENAME an Sichten, solange die Tabelle fehlt
  try {
    db.run('BEGIN');
    try { db.run(`CREATE TABLE ${q(name)} (${neu.join(',')})${rest}`); } catch { throw new Error('Die Beziehung ließ sich nicht ändern. Lege die Tabelle unter „SQL“ neu an.'); }
    db.run(`INSERT INTO ${q(name)} (${sp.join(', ')}) SELECT ${sp.join(', ')} FROM ${q(t.name)}`);
    db.run(`DROP TABLE ${q(t.name)}`);
    db.run(`ALTER TABLE ${q(name)} RENAME TO ${q(t.name)}`);
    for (const x of dazu) db.run(x.sql); // Indizes und Trigger, erst nach dem Umkopieren
    if (zaehler !== undefined) { db.run('DELETE FROM sqlite_sequence WHERE name = ?', [t.name]); db.run('INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)', [t.name, zaehler]); }
    if (alles(db, `PRAGMA foreign_key_list(${q(t.name)})`).length !== t.fk.length - weg.flat().length + (ziel ? 1 : 0)) throw new Error('Die Beziehung ließ sich nicht ändern. Lege die Tabelle unter „SQL“ neu an.');
    if (ziel) {
      // +c.Spalte: wie beim Fremdschlüssel gilt der Datentyp der Zielspalte
      const [{ n, beispiel }] = alles(db, `SELECT COUNT(*) AS n, MIN(c.${q(s.name)}) AS beispiel FROM ${q(t.name)} AS c WHERE c.${q(s.name)} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${q(z.name)} AS p WHERE p.${q(ziel.spalte)} = +c.${q(s.name)})`);
      if (n) throw new Error(`Referentielle Integrität: ${saetze(n)} in ${t.name} ${n === 1 ? 'hat' : 'haben'} bei ${s.name} einen Wert, den es in ${z.name}.${ziel.spalte} nicht gibt, zum Beispiel ${wert(beispiel)}. Die Beziehung wurde nicht gesetzt.`);
    }
    db.run('COMMIT');
  } catch (e) { try { db.run('ROLLBACK'); } catch { /* schon beendet */ } throw e; }
  finally { db.run('PRAGMA legacy_alter_table = OFF'); db.run('PRAGMA foreign_keys = ON'); }
}

// ---------------------------------------------------------------- Datenansicht
/** Filterzeile → SQL-Bedingung. Zahlenspalten verstehen auch das Dezimalkomma. */
export function filterSql(spalten, filter) {
  const wo = [], p = [];
  for (const [c, roh] of Object.entries(filter)) {
    const s = spalten.find((x) => x.name === c), f = roh.trim().replace(/^(≥|=>)/, '>=').replace(/^(≤|=<)/, '<=').replace(/^≠/, '!=').replace(/^==/, '='); if (!f || !s) continue;
    if (/^(=\s*|is\s+)?null$/i.test(f)) { wo.push(`(${q(c)} IS NULL OR ${q(c)} = 'NULL')`); continue; }
    if (/^((!=|<>)\s*|is\s+not\s+)null$/i.test(f)) { wo.push(`${q(c)} IS NOT NULL`); continue; }
    // Anführungszeichen um den Wert gehören nicht dazu, gerade wie typografische
    const m = f.match(/^(<=|>=|<>|!=|=|<|>)\s*(.*)$/), zahl = /INT|REAL|NUM|DEC|FLOA|DOUB/i.test(s.typ), blank = (v) => v.replace(/^(["'„“”‚‘’´])(.*)["'“”‘’´]$/, '$2'), punkt = (v) => (zahl && /^-?\d*,\d*$/.test(v) ? v.replace(',', '.') : v);
    if (m) { const v = punkt(blank(m[2])); wo.push(`${q(c)} ${m[1]} ?`); p.push(v !== '' && !Number.isNaN(+v) ? +v : v); } else { wo.push(`${q(c)} LIKE ?`); p.push(`%${punkt(blank(f))}%`); }
  }
  return { bed: wo.length ? ` WHERE ${wo.join(' AND ')}` : '', p };
}

/** Passt der eingetippte Text nicht in die Zahlenspalte? → Meldung, sonst '' */
export function zahlFehler(c, t) {
  if (!/INT|REAL|NUM|DEC|FLOA|DOUB|BOOL/i.test(c.typ) || !t.trim()) return '';
  if (/^\s*[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?\s*$/i.test(t)) return '';
  if (/^\s*null\s*$/i.test(t)) return `Lass das Feld leer, wenn ${c.name} keinen Wert hat.`;
  return /BOOL/i.test(c.typ) ? `${c.name} ist ein Ja/Nein-Feld: 1 für ja, 0 für nein.` : `${c.name} ist eine Zahlenspalte, „${t.trim()}“ ist keine Zahl.`;
}

// ---------------------------------------------------------------- CSV
/** Inhalt einer CSV-Datei lesen; Excel-Mappen und andere Binärdateien werden abgewiesen */
export function csvText(bytes) {
  if (!bytes.length) throw new Error('Die Datei ist leer.');
  if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)) return new TextDecoder(bytes[0] === 0xff ? 'utf-16le' : 'utf-16be').decode(bytes);
  if ((bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] < 9) || bytes.includes(0)) throw new Error('Das ist keine CSV-Datei (vermutlich Excel). Speichere die Tabelle dort mit „Speichern unter“ als CSV.');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}
export function csvTrenner(text) { const z = text.replace(/"(?:[^"]|"")*"/g, '""').split(/\r?\n/).filter((x) => x.trim()).slice(0, 5); return [';', ',', '\t', '|'].map((t) => { const n = z.map((x) => x.replace(/"[^"]*"/g, '').split(t).length - 1); return [n.length && n.every((x) => x === n[0]) ? n[0] * 10 : Math.min(...n), t]; }).sort((a, b) => b[0] - a[0])[0]?.[1] ?? ';'; }
export function liesCsv(text, t = csvTrenner(text)) {
  const r = []; let z = [], f = '', q2 = false, nr = 1, von = 1, auf = 0; text = text.replace(/^\uFEFF/, '');
  // Jede Zeile merkt sich, in welcher Zeile der Datei sie beginnt
  const ende = () => { z.push(f); f = ''; if (z.length > 1 || z[0] !== '') { Object.defineProperty(z, 'zeile', { value: von }); r.push(z); } z = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]; if (c === '\n' || (c === '\r' && text[i + 1] !== '\n')) nr++;
    if (q2) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q2 = false; } else f += c; }
    else if (c === '"' && !f) { q2 = true; auf = nr; }
    else if (c === t) { z.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') { i++; nr++; } ende(); von = nr; }
    else f += c;
  }
  ende();
  return Object.defineProperty(r, 'offen', { value: q2 ? auf : 0 });
}
/** Was beim Einlesen schiefgehen wird, schon in der Vorschau sagen */
export function csvWarnungen(text, trenner, kopf, neu = true) {
  const z = liesCsv(text, trenner), out = []; if (!z.length) return out;
  if (z.offen) out.push(`Zeile ${z.offen}: " wird nicht geschlossen. Alles danach landet in einem einzigen Feld.`);
  const breite = z[0].length, schief = z.filter((r) => r.length !== breite), zahl = (x) => /^-?\d+([.,]\d+)?$/.test(x);
  const werte = `${breite} ${breite === 1 ? 'Wert' : 'Werte'}`;
  if (schief.length && !z.offen) out.push(schief.length === 1 ? `Zeile ${schief[0].zeile} hat nicht ${werte}.` : `${schief.length} Zeilen haben nicht ${werte}, zum Beispiel Zeile ${schief[0].zeile}.`);
  // Eine vorhandene Tabelle hat ihre Datentypen schon
  for (let i = 0; neu && i < breite; i++) {
    const v = (kopf ? z.slice(1) : z).map((r) => [r[i] ?? '', r.zeile]).filter(([x]) => x !== ''), rest = v.filter(([x]) => !zahl(x));
    // Fast nur Zahlen und doch Text: ein einzelner Ausreißer wie „k.A.“. Telefonnummern und Kennungen sind gewollt Text.
    if (!rest.length || v.length - rest.length < 2 || v.length - rest.length <= rest.length || v.some(([x]) => /^\+|^-?0\d/.test(x))) continue;
    out.push(`${kopf ? z[0][i] : `feld${i + 1}`} wird als TEXT angelegt, weil zum Beispiel „${rest[0][0]}“ (Zeile ${rest[0][1]}) keine Zahl ist.`);
  }
  return out;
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
    for (const r of z) {
      const w = ziel.map((_, i) => { const v = r[i] ?? ''; return v === '' ? (typ[i] === 'TEXT' ? '' : null) : !/INT|REAL|DEC|NUM|FLOA|DOUB/i.test(typ[i]) ? v : /^-?\d+(\.\d+)?$/.test(v) && v.length < 17 ? +v : trenner !== ',' && KOMMA.test(v) ? +v.replace(',', '.') : v; });
      try { s.run(w); } catch (e) {
        const doppelt = e.message.match(/UNIQUE constraint failed: (.*)/)?.[1].split(', ').map((x) => x.split('.').at(-1));
        const grund = doppelt ? `${doppelt.map((n) => `${n} = ${wert(w[ziel.findIndex((x) => x.toLowerCase() === n.toLowerCase())])}`).join(' und ')} gibt es schon.` : (/FOREIGN KEY/.test(e.message) && fkGrund(db, da?.name ?? name, { werte: Object.fromEntries(ziel.map((n, i) => [n, w[i]])) })) || erklaere(e.message, db);
        s.free(); throw new Error(`Nichts importiert. Zeile ${r.zeile} der Datei: ${grund}`);
      }
    }
    s.free(); db.run('COMMIT');
  } catch (e) { try { db.run('ROLLBACK'); } catch { /* schon beendet */ } throw e; }
  return z.length;
}
export const alsCsv = (spalten, zeilen) => [spalten, ...zeilen].map((r) => r.map((v) => { const s = v === null ? '' : String(v); return /[;"\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }).join(';')).join('\n') + '\n';

/** Ganze Datenbank als Skript, Zieltabellen zuerst. sql: Inhalt des SQL-Editors, seine Abfragen kommen ans Ende. */
export function alsSql(db, sql = '') {
  const st = struktur(db), t = st.filter((x) => !x.sicht), fertig = new Set(), folge = [], geh = (x) => { if (fertig.has(x.name)) return; fertig.add(x.name); for (const f of x.fk) { const z = t.find((y) => y.name.toLowerCase() === f.tabelle.toLowerCase()); if (z) geh(z); } folge.push(x); }; t.forEach(geh);
  let out = ''; for (const x of folge) { out += x.sql + ';\n'; const r = db.exec(`SELECT * FROM ${q(x.name)}`)[0]; if (r) out += `INSERT INTO ${q(x.name)} (${r.columns.map(q).join(', ')}) VALUES\n${r.values.map((z) => `  (${z.map(wert).join(', ')})`).join(',\n')};\n`; out += '\n'; }
  for (const x of alles(db, "SELECT sql FROM sqlite_master WHERE type IN ('index','trigger','view') AND sql IS NOT NULL")) out += x.sql + ';\n';
  const abfragen = befehle(sql).filter(istAbfrage).map((b) => {
    const t = b.text + (b.rein.endsWith(';') ? '' : '\n;');
    // Fehlerhafte Abfragen als Kommentar, sonst bricht das Einlesen in anderen Programmen ab
    try { db.prepare(b.text).free(); return t; } catch { return t.replace(/^/gm, '-- '); }
  });
  return abfragen.length ? `${out}\n-- Abfragen aus dem Bereich „SQL“\n${abfragen.join('\n')}\n` : out;
}

/** CREATE TABLE aus dem Dialog. felder: [{ name, typ, pk, nn, ai, u, fk: 'Tabelle', nach: 'Spalte', loeschen: 'CASCADE' }]
 *  Primärschlüssel dürfen nie leer sein; nur INTEGER PRIMARY KEY füllt SQLite selbst. */
export function createSql(name, felder, st = []) {
  const pk = felder.filter((f) => f.pk), z = felder.map((f) => `  ${q(f.name || '…')} ${f.ai && pk.length === 1 ? 'INTEGER' : f.typ}${f.pk && pk.length === 1 ? ' PRIMARY KEY' + (f.ai ? ' AUTOINCREMENT' : '') : ''}${f.nn || (f.pk && !(pk.length === 1 && (f.ai || f.typ === 'INTEGER'))) ? ' NOT NULL' : ''}${f.u ? ' UNIQUE' : ''}`);
  if (pk.length > 1) z.push(`  PRIMARY KEY (${pk.map((f) => q(f.name)).join(', ')})`);
  for (const f of felder) if (f.fk) { const s = f.nach ?? st.find((t) => t.name === f.fk)?.spalten.find((c) => c.pk)?.name; z.push(`  FOREIGN KEY (${q(f.name)}) REFERENCES ${q(f.fk)}${s ? ` (${q(s)})` : ''}${f.loeschen ? ' ON DELETE ' + f.loeschen : ''}`); }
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
/** Alle Reihenfolgen der Zahlen 0 … n-1 */
const umordnungen = (n) => (n ? umordnungen(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])) : [[]]);
/** Steht in der Datenbank derselbe Text in anderer Schreibung? sql: die Prüfabfrage mit Spalte = 'Text' */
function fastGleich(db, st, sql) {
  for (const [, spalte, v] of sql.matchAll(/([\wÄÖÜäöüß]+)\s*=\s*'([^']*)'/g)) for (const t of st) {
    const c = t.spalten.find((x) => x.name.toLowerCase() === spalte.toLowerCase()); if (!c) continue;
    const da = db.exec(`SELECT DISTINCT ${q(c.name)} FROM ${q(t.name)} WHERE typeof(${q(c.name)}) = 'text'`)[0]?.values.map((z) => z[0]) ?? [];
    const fast = da.includes(v) ? undefined : da.find((x) => schlicht(x) === schlicht(v));
    if (fast !== undefined) return ` Gespeichert ist ${wert(fast)}. Groß- und Kleinschreibung und Leerzeichen zählen.`;
  }
  return '';
}
/** Was steht statt des verlangten Werts da? Nur Tatsachen, keine Lösung. */
function befund(db, st, sql, ist) {
  if (typeof ist === 'string' && /^\s*-?\d+,\d+\s*$/.test(ist)) return ` Gespeichert ist der Text ${wert(ist)} statt einer Zahl. Kommazahlen schreibt man mit Punkt.`;
  const fast = ist === null || ist === 0 ? fastGleich(db, st, sql) : '';
  // Ein Vergleich wie COUNT(*) >= 2 liefert nur 0 oder 1, das sagt niemandem etwas
  return fast || (ist === null || /^\s*select\s[^]*?[<>=][^]*?\sfrom\s/i.test(sql) ? '' : ` Gefunden: ${ist}.`);
}

/** ergebnis: Musterabfrage; reihenfolge: ja oder die Nummern der Sortierspalten; tabelle: Name(Spalte, …); fremdschluessel: T.s -> U;
 *  stimmt: SELECT … = Wert | Klartext; enthaelt/ohne: JOIN, … */
export async function pruefe(stand, spec, wasm) {
  const db = await oeffne(stand, wasm), st = struktur(db), out = [], zeilen = (t) => (t === undefined ? [] : t.split('\n').filter((x) => x.trim())), sag = (ok, ja, nein) => out.push({ ok, text: ok ? ja : nein });
  const tab = (n) => st.find((t) => t.name.toLowerCase() === n.trim().toLowerCase());
  const text = stand.sql ?? '', eigen = text.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ');
  const zeile = (i) => text.slice(0, i).split('\n').length;
  const vergleiche = (ist, soll, b) => {
    const nein = (t) => ({ ok: false, text: t });
    if (ist.fehler) return { ...nein(`Zeile ${zeile(ist.fehlerAb)}: ${erklaere(ist.fehler, db, ist.ort)}`), stelle: { ab: ist.fehlerAb, bis: ist.fehlerBis ?? ist.fehlerAb } };
    const a = ist.zeilen, breite = soll[0]?.length ?? 0, hat = ist.spalten?.length ?? 0;
    // Wo der Befehl selbst verrät, was schiefging (JOIN ohne Bedingung, = NULL, GROUP BY …), steht das mit dabei
    const dazu = () => { const h = hinweis(db, b.rein, ist, st, {}); return h ? ` ${h.text}` : ''; };
    if (soll.length && hat !== breite) return nein(`Deine Abfrage liefert ${hat === 1 ? 'eine Spalte' : hat + ' Spalten'}, verlangt ${breite === 1 ? 'ist eine' : 'sind ' + breite}.${dazu()}`);
    // f[j]: Spalte im Ergebnis, die zur Spalte j der Musterabfrage gehört
    const gerade = Array.from({ length: breite }, (_, j) => j);
    const abgleich = (f, passt = gleich) => { const rest = [...soll], zuviel = []; for (const r of a) { const i = rest.findIndex((s) => s.every((v, j) => passt(v, r[f[j]]))); if (i < 0) zuviel.push(r); else rest.splice(i, 1); } return { rest, zuviel, f, ok: !rest.length && !zuviel.length }; };
    let x = abgleich(gerade);
    if (!x.ok && a.length === soll.length && breite <= 6) x = umordnungen(breite).map((f) => abgleich(f)).find((y) => y.ok) ?? x; // Spalten nur vertauscht
    if (!x.ok) {
      const rund = (v, w) => gleich(v, w) || (typeof v === 'number' && typeof w === 'number' && Math.abs(v - w) <= 0.5000001 * 10 ** -(String(w).split('.')[1]?.length ?? 0));
      if (a.length === soll.length && /\bround\s*\(/i.test(b.rein) && abgleich(gerade, rund).ok) return nein('Das Ergebnis stimmt noch nicht: Deine Zahlen weichen nur durch das Runden ab. Lass ROUND weg.');
      return nein(`Das Ergebnis stimmt noch nicht${a.length === soll.length ? '.' : `: ${saetze(a.length)} statt ${soll.length}.`}${x.zuviel.length ? ` Nicht dazu gehört ${zeig(x.zuviel[0])}.` : ''}${x.rest.length ? ` Es fehlt ${zeig(x.rest[0])}.` : ''}${dazu()}`);
    }
    const nach = /^ja/i.test(spec.reihenfolge ?? '') ? gerade : (spec.reihenfolge?.match(/\d+/g) ?? []).map((n) => n - 1);
    if (!a.every((r, i) => nach.every((j) => gleich(soll[i][j], r[x.f[j]])))) return nein(`Die Datensätze stimmen, aber die Reihenfolge noch nicht. ${/\border\s+by\b/i.test(b.rein) ? 'Prüfe Sortierspalte und Richtung.' : 'Du hast noch nicht sortiert (ORDER BY).'}`);
    return { ok: true, text: `Das Ergebnis stimmt (${saetze(soll.length)}${x.f.some((v, j) => v !== j) ? ', nur die Spalten stehen in anderer Reihenfolge' : ''}).` };
  };
  /** Ließ sich der Befehl gar nicht lesen? */
  const unlesbar = (b) => { if (/^pragma\b/i.test(b.rein)) return false; try { db.prepare(b.text).free(); return false; } catch (e) { return /syntax error|unrecognized token|incomplete input/.test(e.message); } };
  const genannt = (sql) => { const w = new Set(sqlWorte(sql).map((x) => nackt(x.w))); return st.map((t) => t.name.toLowerCase()).filter((n) => w.has(n)); };
  /** Die Rückmeldung zur Abfrage, die am ehesten zu dieser Teilaufgabe gehört; im Editor dürfen mehrere untereinander stehen */
  const passendste = (l, soll, muster) => {
    const alle = l.map((b, i) => { const ist = fuehreAus(db, b.text, b.ab)[0]; return { b, i, ist, erg: vergleiche(ist, soll, b) }; }), richtig = alle.find((x) => x.erg.ok);
    if (richtig) return richtig.erg;
    const gefragt = genannt(muster), rang = (x) => { const t = genannt(x.b.text); return [t.filter((n) => gefragt.includes(n)).length / Math.max(1, new Set([...t, ...gefragt]).size), !x.ist.fehler && x.ist.spalten?.length === soll[0]?.length ? 1 : 0, x.i]; };
    const [beste] = [...alle].sort((x, y) => { const a = rang(x), b = rang(y); return b[0] - a[0] || b[1] - a[1] || b[2] - a[2]; });
    const anfang = (b) => b.ab + (sqlWorte(b.text)[0]?.ab ?? 0), andere = alle.find((x) => x !== beste && x.ist.fehler);
    let t = beste.erg.text;
    if (l.length > 1 && !beste.ist.fehler) { const kurz = beste.b.rein.replace(/\s+/g, ' '); t = `Geprüft: Abfrage in Zeile ${zeile(anfang(beste.b))} (${kurz.length > 40 ? kurz.slice(0, 40) + '…' : kurz}). ${t}`; }
    if (andere) t += ` Außerdem läuft die Abfrage in Zeile ${zeile(andere.ist.fehlerAb)} nicht.`;
    return { ok: false, text: t, stelle: beste.erg.stelle ?? { ab: anfang(beste.b), bis: beste.b.bis } };
  };
  try {
    const verlangt = zeilen(spec.tabelle).map((z) => z.split('(')[0].trim().toLowerCase()), fehltSchon = (n) => !tab(n) && verlangt.includes(n.trim().toLowerCase());
    for (const z of zeilen(spec.tabelle)) {
      const [, n, sp] = z.match(/^\s*([^(]+?)\s*(?:\((.*)\))?\s*$/), t = tab(n), soll = (sp ?? '').split(',').map((x) => x.trim()).filter(Boolean);
      // Knapp daneben: den Namen nennen, den die Schülerin oder der Schüler gewählt hat
      const nah = (w, l, schon) => aehnlich(w, l.filter((x) => !schon.includes(x.toLowerCase())));
      if (!t) { const a = nah(n, st.map((x) => x.name), verlangt); sag(false, '', `Die Tabelle ${n} fehlt.${a ? ` Du hast „${a}“: Achte auf die Schreibweise.` : ''}`); continue; }
      const fehlt = soll.filter((x) => !t.spalten.some((s) => s.name.toLowerCase() === x.toLowerCase())), fast = fehlt.map((x) => nah(x, t.spalten.map((s) => s.name), soll.map((y) => y.toLowerCase()))).filter(Boolean);
      sag(!fehlt.length, `Die Tabelle ${n} ist richtig angelegt.`, `In der Tabelle ${n} fehlt: ${fehlt.join(', ')}.${fast.length ? ` Du hast „${fast.join('“ und „')}“: Achte auf die Schreibweise.` : ''}`);
    }
    for (const z of zeilen(spec.schluessel)) { const [n, s] = z.split('.').map((x) => x.trim()), t = tab(n); if (fehltSchon(n)) continue; const ist = t?.spalten.filter((c) => c.pk).map((c) => c.name) ?? [], soll = s.split(/\s*\+\s*/); sag(ist.length === soll.length && soll.every((x) => ist.some((y) => y.toLowerCase() === x.toLowerCase())), `${n} hat den Primärschlüssel ${s}.`, `Der Primärschlüssel von ${n} soll ${s} sein, ist aber ${ist.join(' + ') || 'nicht gesetzt'}.`); }
    for (const z of zeilen(spec.fremdschluessel)) { const m = z.match(/^\s*(.+?)\.(.+?)\s*(?:->|→)\s*(.+?)\s*$/); if (!m || fehltSchon(m[1]) || fehltSchon(m[3])) continue; const ok = !!tab(m[1])?.fk.some((f) => f.von.toLowerCase() === m[2].toLowerCase() && f.tabelle.toLowerCase() === m[3].toLowerCase()); sag(ok, `${m[1]}.${m[2]} verweist auf ${m[3]}.`, `${m[1]}.${m[2]} soll als Fremdschlüssel auf ${m[3]} verweisen.`); }
    for (const z of zeilen(spec.stimmt)) { const [, pr, klar] = z.match(/^(.*\s=\s.*?)\s\|\s([^|]+)$/) ?? [null, z], m = pr.match(/^(.*)\s=\s([^=]*)$/s); if (!m) continue; const soll = m[2].trim().replace(/^'(.*)'$/, '$1'); let ist; try { ist = db.exec(m[1])[0]?.values[0]?.[0] ?? null; } catch (e) { sag(false, '', erklaere(e.message, db)); continue; } const ok = ist !== null && (String(ist) === soll || +soll === ist); sag(ok, klar ?? `${m[1].trim()} ergibt ${soll}.`, klar ? `Noch nicht erfüllt: ${klar}${ok ? '' : befund(db, st, m[1], ist)}` : `${m[1].trim()} soll ${soll} ergeben, liefert aber ${ist ?? 'nichts'}.`); }
    for (const w of zeilen(spec.enthaelt).flatMap((z) => z.split(/\s*,\s*/))) { const da = new RegExp(`\\b${w.replace(/\s+/g, '\\s+')}\\b`, 'i').test(eigen); sag(da, `${w} wird benutzt.`, `${w} kommt in deiner Abfrage noch nicht vor.`); }
    for (const w of zeilen(spec.ohne).flatMap((z) => z.split(/\s*,\s*/))) { const da = new RegExp(`\\b${w}\\b`, 'i').test(eigen); sag(!da, `${w} kommt nicht vor.`, `${w} soll hier nicht vorkommen.`); }
    for (const muster of zeilen(spec.ergebnis)) {
      let soll; try { soll = db.exec(muster)[0]?.values ?? []; } catch (e) { sag(false, '', `Mit dieser Datenbank lässt sich die Aufgabe nicht prüfen. ${erklaere(e.message, db)}`); continue; }
      const befehle2 = befehle(text), l = befehle2.filter((b) => /^(select|with)\b/i.test(b.rein) || unlesbar(b));
      if (!l.length) { sag(false, '', befehle2.length ? 'Hier ist eine SELECT-Abfrage gefragt. Schreib sie in den Bereich „SQL“.' : 'Schreib deine Abfrage in den Bereich „SQL“.'); continue; }
      // Es genügt, wenn eine der Abfragen passt
      out.push(passendste(l, soll, muster));
    }
  } finally { db.close(); }
  return out;
}
