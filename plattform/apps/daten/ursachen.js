// Warum lehnt SQLite den Befehl ab? Die Meldungen nennen weder die wahre Ursache noch die Stelle: ein Blick auf den Befehl selbst.
// Aufgerufen nur, wenn ein Befehl schon gescheitert ist.
import { findeFremd, sagFremd, ersetzeFremd } from '../../js/fremdzeichen.js';
import { WORTE, anfuehren, nackt, gross, inhaltVon, sqlWorte, istText, istZahl, istName, tiefen, zuKlammer, kommaTeile, vertippt } from './lexik.js';

const ALLE = ['unsichtbar', 'anfuehrung', 'satz', 'rechen'];
const LESEFEHLER = /syntax error|unrecognized token|incomplete input/;
/** Texte, Namen in Anführungszeichen und Kommentare mit Leerzeichen überschreiben, alle Stellen bleiben */
const nurBefehl = (sql) => sql.replace(/--[^\n]*|\/\*[\s\S]*?(\*\/|$)|'(?:[^']|'')*'?|"(?:[^"]|"")*"?|`[^`]*`?|\[[^\]]*\]?/g, (m) => ' '.repeat(m.length));
const antwort = (db, sql) => { try { db.prepare(sql).free(); return null; } catch (e) { return e.message; } };
const neben = (a, b) => !!a && !!b && a.bis === b.ab;

/** Typografische und unsichtbare Zeichen, aber nur, wenn SQLite mit den Zeichen von der Tastatur anders antwortet */
function fremd(k) {
  const frei = nurBefehl(k.sql), f = findeFremd(frei, ALLE); if (!f) return null;
  const neu = k.sql.replace(/[^\x00-\x7f]/g, (z, i) => (frei[i] !== z ? z : findeFremd(z, ['anfuehrung']) ? "'" : ersetzeFremd(z, ALLE)));
  if (/^\s*pragma\b/i.test(k.sql) || antwort(k.db, neu) === k.meldung) return null;
  if (f.art === 'anfuehrung') {
    let e = f.stelle + 1; while (e < frei.length && !findeFremd(frei[e], ['anfuehrung'])) e++;
    const bis = e < frei.length && !frei.slice(f.stelle, e).includes('\n') ? e + 1 : f.stelle + 1, was = bis > f.stelle + 1 ? `${k.sql.slice(f.stelle, bis)} steht in typografischen Anführungszeichen` : `Das Zeichen ${f.zeichen} ist kein gerades Anführungszeichen`;
    return { text: `${was}. SQL braucht das gerade Zeichen ' (auf der Tastatur Umschalt + #).`, ab: f.stelle, bis };
  }
  return { text: sagFremd(f), ab: f.stelle, bis: f.stelle + 1 };
}

/** Die Klammern hinter VALUES, je Zeile ihre Teile. i: Wortnummer des VALUES */
function werteZeilen(l, t, i = l.findIndex((x) => gross(x) === 'VALUES')) {
  const out = []; if (i < 0) return out;
  for (let k = i + 1; l[k]?.w === '(';) { const z = zuKlammer(l, k); out.push({ von: k, bis: z, teile: kommaTeile(l, t, [k + 1, z]) }); k = z + 1; if (l[k]?.w !== ',') break; k++; }
  return out;
}
/** Die Stelle einer Wertezeile und ihr Text für die Meldung */
const mark = (k, r) => ({ ab: k.l[r.von].ab, bis: k.l[r.bis].bis });
const tupel = (k, r) => { const s = k.sql.slice(k.l[r.von].ab, k.l[r.bis].bis).replace(/\s+/g, ' '); return s.length > 40 ? `${s.slice(0, 40)}…` : s; };
/** Tabelle und genannte Spalten eines INSERT */
function insertZiel(k) {
  const i = k.l.findIndex((x) => gross(x) === 'INTO'), tab = i < 0 ? null : k.st.find((t) => t.name.toLowerCase() === nackt(k.l[i + 1]?.w)); if (!tab) return null;
  const auf = gross(k.l[i + 2]) === 'AS' ? i + 4 : i + 2;
  const liste = k.l[auf]?.w === '(' ? k.l.slice(auf + 1, zuKlammer(k.l, auf)).filter((x) => x.w !== ',').map((x) => nackt(x.w)) : null;
  return { tab, namen: liste ?? tab.spalten.map((c) => c.name.toLowerCase()) };
}
/** Steckt in der Wertezeile mit einem Wert zu viel genau eine Kommazahl wie „2,0“? */
function kommaPaar(k, r, z) {
  const zahl = ([a, b]) => b - a === 1 && /^\d+$/.test(k.l[a].w);
  const passt = r.teile.slice(0, -1).map((p, j) => [p, r.teile[j + 1], j]).filter(([p, n, j]) => zahl(p) && zahl(n) && neben(k.l[p[0]], k.l[p[1]]) && neben(k.l[p[1]], k.l[n[0]]) && /REAL|DEC|NUM|FLOA|DOUB/i.test(z.tab.spalten.find((c) => c.name.toLowerCase() === z.namen[j])?.typ ?? ''));
  if (passt.length !== 1) return null;
  const [p, n] = passt[0], a = k.l[p[0]], b = k.l[n[0]];
  return { text: `${a.w},${b.w} sieht nach einer Kommazahl aus. In SQL schreibt man ${a.w}.${b.w}, denn das Komma trennt zwei Werte.`, ab: a.ab, bis: b.bis };
}
/** Zu viele Werte: Ist ein Paar „2,0“ eine Kommazahl für die einzige passende Spalte? */
function kommaZuViel(k) {
  const m = k.meldung.match(/table .* has (\d+) columns but (\d+) values were supplied/) ?? k.meldung.match(/(\d+) values for (\d+) columns/); if (!m) return null;
  const spalten = k.meldung.startsWith('table') ? +m[1] : +m[2], werte = k.meldung.startsWith('table') ? +m[2] : +m[1], z = insertZiel(k);
  if (werte !== spalten + 1 || !z || z.namen.length !== spalten) return null;
  const r = werteZeilen(k.l, k.t).find((x) => x.teile.length === werte);
  return r ? kommaPaar(k, r, z) : null;
}
/** Falsche Anzahl Werte: Welche Wertezeile passt nicht? SQLite nennt keine. */
function werteZahl(k) {
  const gemischt = /all VALUES must/.test(k.meldung), z = /^(INSERT|REPLACE)$/.test(gross(k.l[0])) ? insertZiel(k) : null;
  for (const [i, x] of k.l.entries()) {
    if (gross(x) !== 'VALUES') continue;
    const zeilen = werteZeilen(k.l, k.t, i), eigen = !!z && !k.t[i], soll = eigen ? z.namen.length : zeilen[0]?.teile.length;
    // Sind alle Wertezeilen gleich lang, nennt schon die Meldung von SQLite beide Zahlen: nur die Stelle fehlt
    if (!gemischt) { if (eigen && zeilen.length && zeilen[0].teile.length !== soll) return { ...mark(k, zeilen[0]), zusatz: zeilen.length > 1 ? 'Das gilt für jede Wertezeile.' : '' }; continue; }
    const r = zeilen.find((y) => y.teile.length !== soll); if (!r) continue;
    const n = r.teile.length, komma = eigen && n === soll + 1 && kommaPaar(k, r, z); if (komma) return komma;
    const hat = `Die Wertezeile ${tupel(k, r)} hat ${n === 1 ? '1 Wert' : `${n} Werte`}`;
    const namen = eigen && soll <= 6 ? ` (${z.namen.map((s) => z.tab.spalten.find((c) => c.name.toLowerCase() === s)?.name ?? s).join(', ')})` : '';
    return { ...mark(k, r), text: eigen ? `${hat}, erwartet ${soll === 1 ? 'ist' : 'sind'} ${soll}${namen}.` : `${hat}, die erste hat ${soll}. Alle brauchen gleich viele Werte.` };
  }
  return null;
}

/** Folgt auf die letzte Wertezeile noch mehr (UNION SELECT …), kann der Fehler auch von dort kommen */
const nurValues = (k, zeilen) => /^(|;|ON|RETURNING)$/.test(gross(k.l[zeilen.at(-1).bis + 1]));
/** OR FAIL lässt die Datensätze vor dem Fehler stehen: Danach gäbe es ihre Schlüssel scheinbar schon vorher */
const bleibt = (k) => k.l.some((x) => gross(x) === 'FAIL') || k.st.some((t) => /\bON\s+CONFLICT\s+FAIL\b/i.test(t.sql ?? ''));
/** Werden manche Konflikte übergangen oder behandelt (Upsert, ON CONFLICT IGNORE oder REPLACE)? */
const uebergeht = (k) => k.l.some((x, i) => gross(x) === 'ON' && gross(k.l[i + 1]) === 'CONFLICT') || k.st.some((t) => /\bON\s+CONFLICT\s+(IGNORE|REPLACE)\b/i.test(t.sql ?? ''));

/** Läuft dieser Befehl? Er wird gleich wieder zurückgenommen. → Meldung von SQLite oder null */
function probe(db, sql) {
  db.run('SAVEPOINT probe_');
  try { db.run(sql); return null; } catch (e) { return e.message; }
  finally { try { db.run('ROLLBACK TO probe_; RELEASE probe_'); } catch { /* OR ROLLBACK hat schon alles beendet */ } }
}
/** NOT NULL, CHECK, Datentyp: SQLite nennt keine Zeile. Gesucht ist die kleinste Zahl von Wertezeilen, mit der derselbe Fehler kommt. */
function verletzendeZeile(k) {
  if (!/^(NOT NULL|CHECK|UNIQUE) constraint failed|^datatype mismatch/.test(k.meldung) || !/^(INSERT|REPLACE)$/.test(gross(k.l[0]))) return null;
  const z = insertZiel(k), pflicht = k.meldung.match(/^NOT NULL constraint failed: (.*)\.(.*)$/);
  // Fehlt die Pflichtspalte in der Spaltenliste, liegt es an keiner einzelnen Wertezeile
  if (z && pflicht && z.tab.name === pflicht[1] && !z.namen.includes(pflicht[2].toLowerCase())) {
    const c = z.tab.spalten.find((x) => x.name === pflicht[2]), auf = k.l.findIndex((x, j) => x.w === '(' && !k.t[j]);
    if (c && /^(null)?$/i.test(c.vorgabe ?? '') && !(c.pk && /^INTEGER$/i.test(c.typ)) && auf > 0) return { ab: k.l[auf].ab, bis: k.l[zuKlammer(k.l, auf)].bis, zusatz: `Die Spalte ${c.name} fehlt in der Spaltenliste.` };
  }
  const zeilen = werteZeilen(k.l, k.t, k.l.findIndex((x, j) => gross(x) === 'VALUES' && !k.t[j]));
  if (!zeilen.length || !nurValues(k, zeilen) || (/^UNIQUE/.test(k.meldung) && bleibt(k))) return null;
  if (k.l.some((x) => /^(random|randomblob|last_insert_rowid|changes|total_changes)$/i.test(x.w))) return null; // ergibt beim zweiten Lauf etwas anderes
  const ende = k.l[zeilen.at(-1).bis].bis, derselbe = (n) => probe(k.db, k.sql.slice(0, k.l[zeilen[n - 1].bis].bis) + k.sql.slice(ende)) === k.meldung;
  if (!derselbe(zeilen.length)) return null;
  let a = 1, b = zeilen.length; while (a < b) { const m = (a + b) >> 1; if (derselbe(m)) b = m; else a = m + 1; }
  const r = zeilen[a - 1];
  return { ...mark(k, r), zusatz: zeilen.length > 1 ? `Betroffen ist die Wertezeile ${tupel(k, r)}.` : '' };
}

/** Welche Zeile eines INSERT verletzt den Schlüssel oder den Fremdschlüssel? */
function schuldigeZeile(k) {
  const doppelt = k.meldung.match(/UNIQUE constraint failed: (.*)/)?.[1], fk = /FOREIGN KEY constraint failed/.test(k.meldung);
  if ((!doppelt && !fk) || !/^(INSERT|REPLACE)$/.test(gross(k.l[0]))) return null;
  const z = insertZiel(k); if (!z) return null;
  const wert = ([a, b]) => { const x = k.l[a]; if (b - a === 2 && x.w === '-' && istZahl(k.l[a + 1])) return -k.l[a + 1].w; if (b - a !== 1) return undefined; return istText(x) ? inhaltVon(x.w) : istZahl(x) ? +x.w : gross(x) === 'NULL' ? null : undefined; };
  const zeilen = werteZeilen(k.l, k.t), werte = zeilen.map((r) => (r.teile.length === z.namen.length ? Object.fromEntries(r.teile.map((p, i) => [z.namen[i], wert(p)])) : {}));
  // Bei doppelten Werten taugt der Blick in die Tabelle nur, wenn es um diese Tabelle geht und jeder Konflikt abbricht
  if (doppelt && (doppelt.split('.')[0] !== z.tab.name || !zeilen.length || !nurValues(k, zeilen) || bleibt(k) || uebergeht(k))) return null;
  const da = (tabelle, spalten, w) => { const s = k.db.prepare(`SELECT 1 FROM ${anfuehren(tabelle)} WHERE ${spalten.map((c) => `${anfuehren(c)} = ?`).join(' AND ')} LIMIT 1`, w); try { return s.step(); } finally { s.free(); } };
  const zeig = (n, w) => `${n} = ${typeof w === 'string' ? `'${w}'` : w}`, name = (c) => z.tab.spalten.find((x) => x.name.toLowerCase() === c)?.name ?? c;
  for (const [i, v] of werte.entries()) {
    if (doppelt) {
      const sp = doppelt.split(', ').map((x) => x.split('.').at(-1).toLowerCase()), w = sp.map((c) => v[c]);
      if (w.some((x) => x === undefined || x === null)) continue;
      if (da(z.tab.name, sp, w) || werte.slice(0, i).some((u) => sp.every((c) => u[c] !== undefined && String(u[c]) === String(v[c])))) {
        const pk = sp.every((c) => z.tab.spalten.find((x) => x.name.toLowerCase() === c)?.pk);
        return { text: `${sp.map((c, j) => zeig(name(c), w[j])).join(' und ')} gibt es in ${z.tab.name} schon. ${pk ? 'Ein Primärschlüssel muss eindeutig sein.' : 'Der Wert muss eindeutig (UNIQUE) sein.'}`, ...mark(k, zeilen[i]) };
      }
      continue;
    }
    for (const id of new Set(z.tab.fk.map((f) => f.id))) {
      const g = z.tab.fk.filter((f) => f.id === id).sort((a, b) => a.seq - b.seq), eltern = k.st.find((t) => t.name.toLowerCase() === g[0].tabelle.toLowerCase());
      if (!eltern || eltern === z.tab) continue;
      const pk = eltern.spalten.filter((c) => c.pk).sort((a, b) => a.pk - b.pk), nach = g.map((f, j) => f.nach ?? pk[j]?.name), w = g.map((f) => v[f.von.toLowerCase()]);
      if (nach.some((n) => !n) || w.some((x) => x === undefined || x === null) || da(eltern.name, nach, w)) continue;
      return { text: `Referentielle Integrität verletzt: ${nach.map((n, j) => zeig(n, w[j])).join(' und ')} gibt es in ${eltern.name} nicht. Der Fremdschlüssel ${g.map((f) => f.von).join(', ')} darf nur auf vorhandene Datensätze zeigen.`, ...mark(k, zeilen[i]) };
    }
  }
  return null;
}

/** IN 'Max' statt IN ('Max') */
function inOhneKlammer(k) {
  const i = k.l.findIndex((x, j) => gross(x) === 'IN' && (istText(k.l[j + 1]) || istZahl(k.l[j + 1]))); if (i < 0) return null;
  const tab = k.meldung.match(/no such table: (.*)/)?.[1];
  if (tab !== undefined && tab.toLowerCase() !== nackt(k.l[i + 1].w)) return null;
  let j = i + 1; while (k.l[j + 1]?.w === ',' && (istText(k.l[j + 2]) || istZahl(k.l[j + 2]))) j += 2;
  if (tab === undefined && !(k.ort.ab >= k.l[i].ab && k.ort.ab <= k.l[j].bis)) return null;
  return { text: `Nach IN steht eine Liste in Klammern: IN (${k.sql.slice(k.l[i + 1].ab, k.l[j].bis)}).`, ab: k.l[i + 1].ab, bis: k.l[j].bis };
}

/** SELECT ohne FROM */
function ohneFrom(k) {
  if (gross(k.l[0]) !== 'SELECT' || k.l.some((x, i) => !k.t[i] && gross(x) === 'FROM') || k.l.some((x) => vertippt(gross(x), 'FROM'))) return null;
  // Schueler.name ist die Spalte mit Tabelle davor, kein vergessenes FROM
  const i = k.l.findIndex((x, j) => j > 1 && !k.t[j] && k.l[j + 1]?.w !== '.' && k.st.some((s) => s.name.toLowerCase() === nackt(x.w)));
  if (i > 0) return { text: `Vor ${k.l[i].w} fehlt FROM. Nach SELECT kommen die Spalten, dann FROM und die Tabelle.`, ab: k.l[i].ab, bis: k.l[i].bis };
  const sp = k.meldung.match(/no such column: (?:.*\.)?(.*)/)?.[1]?.toLowerCase();
  if (sp && k.st.some((s) => s.spalten.some((c) => c.name.toLowerCase() === sp))) return { text: 'Hier fehlt FROM. Nach SELECT kommen die Spalten, dann FROM und die Tabelle.' };
  return null;
}

// ---------------------------------------------------------------- Syntaxfehler
const bei = (k, text, i, j = i) => ({ text: `Syntaxfehler bei „${k.sql.slice(k.l[i].ab, k.l[j].bis)}“. ${text}`, ab: k.l[i].ab, bis: k.l[j].bis });
const satz = (k, text, i, j = i) => ({ text, ab: k.l[i].ab, bis: k.l[j].bis });

function zeichen(k) {
  const l = k.l;
  for (let i = 0; i < l.length; i++) {
    const a = l[i].w, b = l[i + 1]?.w;
    if (a === '#' || (a === '/' && b === '/' && neben(l[i], l[i + 1]))) return satz(k, 'Kommentare beginnen in SQL mit -- (zwei Minuszeichen).', i);
    if (!neben(l[i], l[i + 1])) continue;
    if (a === '=' && b === '>') return satz(k, 'Es heißt >=, erst das Größer-Zeichen.', i, i + 1);
    if (a === '=' && b === '<') return satz(k, 'Es heißt <=, erst das Kleiner-Zeichen.', i, i + 1);
    if (a === '&' && b === '&') return satz(k, 'Für „und“ schreibt man in SQL AND.', i, i + 1);
  }
  return null;
}

/** note = 2,3 und BETWEEN 1, 3 */
function kommaZahl(k) {
  const l = k.l, ganz = (x) => /^\d+$/.test(x?.w ?? '');
  for (let i = 1; i < l.length - 2; i++) {
    const vor = gross(l[i - 1]);
    if (vor === 'BETWEEN' && l[i + 1].w === ',') {
      if (neben(l[i], l[i + 1]) && neben(l[i + 1], l[i + 2]) && ganz(l[i]) && ganz(l[i + 2]) && gross(l[i + 3]) === 'AND') return satz(k, `Kommazahlen schreibt man in SQL mit Punkt: ${l[i].w}.${l[i + 2].w} statt ${l[i].w},${l[i + 2].w}.`, i, i + 2);
      return satz(k, `Nach BETWEEN stehen beide Grenzen mit AND dazwischen: BETWEEN ${l[i].w} AND ${l[i + 2].w}.`, i - 1, i + 2);
    }
    if (!/^(=|==|!=|<>|<|>|<=|>=|AND)$/.test(vor) || !ganz(l[i]) || l[i + 1].w !== ',' || !ganz(l[i + 2]) || !neben(l[i], l[i + 1]) || !neben(l[i + 1], l[i + 2])) continue;
    if (k.ort.ab < l[i + 1].ab || k.ort.ab > l[i + 2].bis) continue;
    return satz(k, `Kommazahlen schreibt man in SQL mit Punkt: ${l[i].w}.${l[i + 2].w} statt ${l[i].w},${l[i + 2].w}. Das Komma trennt in SQL Werte.`, i, i + 2);
  }
  return null;
}

/** 'O'Brien': Der Apostroph beendet den Text. Nur, wenn SQLite genau dort stolpert – 'x'AND … ist erlaubt. */
function apostroph(k) {
  const l = k.l, offen = /unrecognized token/.test(k.meldung) && l[k.i]?.w[0] === "'";
  const j = l.findIndex((x, n) => istText(x) && x.w.length > 1 && neben(x, l[n + 1]) && /^\p{L}/u.test(l[n + 1].w) && (offen ? k.i === n + 2 : k.i === n + 1 && istName(l[n + 1])));
  if (j < 0) return null;
  if (l[j].w === "''") return satz(k, `Um einen Text gehört vorn und hinten nur ein ': '${l[j + 1].w}'.`, j, j + 1);
  // 'Meier AND vorname = 'Max': Der Text sollte schon früher enden
  if (/(=|<|>|,|\(|\b(like|and|or|in|where))\s*'$/i.test(l[j].w)) { const n = l[j].w.slice(1, -1).split(/\s*(?:[,=<>()]|\b(?:and|or|like|in|where)\b)/i)[0].trim(); return n ? satz(k, `Nach '${n} fehlt wohl das schließende Anführungszeichen: '${n}'.`, j) : null; }
  let e = k.sql.indexOf("'", l[j + 1].ab);
  while (e >= 0 && /\p{L}/u.test(k.sql[e + 1] ?? '') && k.sql.indexOf("'", e + 1) >= 0) e = k.sql.indexOf("'", e + 1);
  const innen = e < 0 || k.sql.slice(l[j].ab, e).includes('\n') ? k.sql.slice(l[j].ab + 1, l[j + 1].bis) : k.sql.slice(l[j].ab + 1, e);
  return satz(k, `Ein ' mitten im Text schreibt man doppelt: '${innen.replace(/''|'/g, "''")}'.`, j, j + 1);
}

/** Wörter, die hinter einem Aliasnamen folgen können */
const NACH_ALIAS = 'FROM WHERE ORDER GROUP HAVING LIMIT UNION JOIN INNER LEFT CROSS NATURAL USING'.split(' ');
/** Namen mit Leerzeichen oder Bindestrich */
function namen(k) {
  const l = k.l, i = k.i; if (i < 2) return null;
  const tabelle = gross(l[i - 2]) === 'TABLE' && gross(l[0]) === 'CREATE';
  if ((tabelle || gross(l[i - 2]) === 'AS') && istName(l[i - 1]) && istName(l[i])) {
    const spalten = new Set(k.st.flatMap((t) => t.spalten.map((s) => s.name.toLowerCase()))), tabellen = new Set(k.st.map((t) => t.name.toLowerCase()));
    const mitFrom = l.slice(i + 1).some((x) => gross(x) === 'FROM');
    // Kein Teil des Namens: eine Spalte (Komma vergessen) und ohne FROM dahinter ein vertipptes FROM, WO … oder eine Tabelle
    const teil = (x) => {
      if (!istName(x)) return false;
      if (tabelle) return true;
      const W = gross(x);
      if (spalten.has(nackt(x.w))) return false;
      return mitFrom || !(tabellen.has(nackt(x.w)) || DEUTSCH[W] || (W.length > 2 && NACH_ALIAS.some((s) => W === s || vertippt(W, s))));
    };
    let z = i; while (teil(l[z])) z++;
    if (z > i && (tabelle ? l[z]?.w === '(' : z >= l.length || /^(,|\)|;|FROM)$/i.test(l[z].w))) {
      const worte = l.slice(i - 1, z).map((x) => x.w);
      return satz(k, `Namen mit Leerzeichen schreibt man mit Unterstrich oder in Anführungszeichen: ${worte.join('_')} oder "${worte.join(' ')}".`, i - 1, z - 1);
    }
  }
  if (l[i].w === '-' && neben(l[i - 1], l[i]) && neben(l[i], l[i + 1]) && istName(l[i - 1]) && istName(l[i + 1])) return satz(k, `Namen mit Bindestrich liest SQL als Rechnung. Schreib ${l[i - 1].w}_${l[i + 1].w} oder "${l[i - 1].w}-${l[i + 1].w}".`, i - 1, i + 1);
  return null;
}

/** Befehle aus anderen Datenbanksystemen */
function fremdeBefehle(k) {
  const a = gross(k.l[0]), b = gross(k.l[1]), alles = (text) => satz(k, text, 0, Math.min(1, k.l.length - 1));
  if (a === 'USE' || (a === 'CREATE' && /^(DATABASE|SCHEMA)$/.test(b))) return alles(`${a === 'USE' ? 'USE' : 'CREATE ' + b} gibt es hier nicht: Jede Datei ist eine Datenbank. Eine neue legst du über „Datei“ an.`);
  if (a === 'SHOW' || a === 'DESCRIBE' || a === 'DESC') return alles(`${a} gibt es hier nicht. Welche Tabellen und Spalten es gibt, siehst du unter „Struktur“.`);
  const top = k.l.findIndex((x, i) => gross(x) === 'TOP' && gross(k.l[i - 1]) === 'SELECT' && istZahl(k.l[i + 1]));
  if (top > 0) return satz(k, `TOP gibt es in SQLite nicht. Schreib ans Ende der Abfrage LIMIT ${k.l[top + 1].w}.`, top, top + 1);
  if (a === 'ALTER') {
    const i = k.l.findIndex((x) => /^(MODIFY|CHANGE|ALTER)$/.test(gross(x)) && x !== k.l[0]);
    if (i > 0) return satz(k, 'Den Datentyp einer Spalte kann SQLite nicht ändern. Lege die Tabelle neu an und kopiere die Daten um.', i);
    const j = k.l.findIndex((x, n) => gross(x) === 'ADD' && /^(PRIMARY|FOREIGN|CONSTRAINT)$/.test(gross(k.l[n + 1])));
    if (j > 0) return satz(k, 'Schlüssel kann SQLite nicht nachträglich mit ALTER TABLE setzen. Nimm den Bereich „Beziehungen“ oder lege die Tabelle neu an.', j, j + 1);
  }
  return null;
}

function klammern(k) {
  if (/unrecognized token/.test(k.meldung)) return null;
  const offen = [];
  for (let i = 0; i < k.l.length; i++) {
    if (k.l[i].w === '(') offen.push(i);
    else if (k.l[i].w === ')') { if (!offen.length) return satz(k, 'Hier steht eine ) zu viel.', i); offen.pop(); }
  }
  return offen.length ? satz(k, 'Eine ( wird nicht geschlossen.', offen.at(-1)) : null;
}

const SCHLUESSEL = 'SELECT FROM WHERE ORDER GROUP HAVING JOIN INSERT INTO VALUES UPDATE DELETE CREATE TABLE DROP ALTER PRIMARY FOREIGN REFERENCES DISTINCT LIMIT BETWEEN LIKE AND NOT INNER LEFT SET DESC ASC'.split(' ');
const DEUTSCH = { UND: 'AND', ODER: 'OR', NICHT: 'NOT', VON: 'FROM', WO: 'WHERE', SORTIERT: 'ORDER BY', SORTIERE: 'ORDER BY', AUFSTEIGEND: 'ASC', ABSTEIGEND: 'DESC', WIE: 'LIKE', ZWISCHEN: 'BETWEEN', ORDERBY: 'ORDER BY', GROUPBY: 'GROUP BY', GRUPPIERT: 'GROUP BY', GRUPPIERE: 'GROUP BY' };
const VERTAN = { DSC: 'DESC', DES: 'DESC', DECS: 'DESC', ACS: 'ASC' };

/** Vertippte und deutsche Wörter, Kommas, Reihenfolge: ein Blick auf das Fehlerwort und das Wort davor */
function woerter(k) {
  const { l, i } = k, e = k.ort.wort ?? '', E = e.toUpperCase(), davor = l.slice(0, i), p = davor.at(-1)?.w ?? '', P = p.toUpperCase();
  const bekannt = new Set(k.st.flatMap((t) => [t.name, ...t.spalten.map((s) => s.name)]).map((n) => n.toLowerCase()));
  // ORDER und GROUP nur mit BY, FROM und WHERE nicht in einer Spaltenliste: (id INT, Group TEXT) ist ein Name, kein Komma zu viel
  const spaltenliste = gross(l[0]) === 'CREATE' && !davor.some((x) => gross(x) === 'SELECT');
  if (p === ',' && (E === ')' || (/^(FROM|WHERE)$/.test(E) && !spaltenliste) || (/^(ORDER|GROUP)$/.test(E) && gross(l[i + 1]) === 'BY'))) return bei(k, `Vor ${E} steht ein Komma zu viel.`, i);
  if ((P === 'ORDER' || P === 'GROUP') && E !== 'BY') return bei(k, `Nach ${P} muss BY stehen.`, i);
  if (E === 'WHERE' && davor.some((x) => /^(order|group)$/i.test(x.w))) return bei(k, 'WHERE steht vor GROUP BY und ORDER BY.', i);
  const alias = (w, n) => davor.slice(0, -1).some((x) => x.w.toLowerCase() === w.toLowerCase()) || (n === i - 1 && /^as$/i.test(davor.at(-2)?.w ?? ''));
  for (const n of [i, i - 1]) {
    const w = l[n]?.w ?? '', W = w.toUpperCase();
    // istName: auch END, CAST, GLOB … sind SQL-Wörter und nie vertippt
    if (!/^\p{L}{2,}$/u.test(w) || (!istName(l[n]) && W !== 'IST') || SCHLUESSEL.includes(W) || bekannt.has(w.toLowerCase()) || alias(w, n)) continue;
    if (VERTAN[W]) return bei(k, `Meinst du ${VERTAN[W]} statt ${w}?`, n);
    const z = gross(l[n + 1]); // IST NICHT, SORTIERT NACH: beide Wörter zusammen ersetzen
    if (W === 'IST') return z === 'NULL' || z === 'NICHT' ? bei(k, `SQL ist englisch: ${z === 'NULL' ? 'IS NULL' : 'IS NOT'} statt ${k.sql.slice(l[n].ab, l[n + 1].bis)}.`, n, n + 1) : bei(k, `Statt „${w}“ schreibt man = (bei NULL: IS NULL).`, n);
    if (DEUTSCH[W] && / BY$/.test(DEUTSCH[W]) && /^(NACH|BY)$/.test(z)) return bei(k, `SQL ist englisch: ${DEUTSCH[W]} statt ${k.sql.slice(l[n].ab, l[n + 1].bis)}.`, n, n + 1);
    if (DEUTSCH[W] && E !== 'BY') return bei(k, `SQL ist englisch: ${DEUTSCH[W]} statt ${w}.`, n);
    if (w.length < 3) continue;
    // Land, Hand, Note sind Wörter, keine vertippten AND oder NOT
    const s = SCHLUESSEL.find((x) => !(x.length === 3 && W.length > 3) && vertippt(W, x)); if (s) return bei(k, `Meinst du ${s} statt ${w}?`, n);
  }
  return null;
}

function aufbau(k) {
  const l = k.l, i = k.i, e = gross(l[i]), a = gross(l[0]), b = gross(l[1]);
  const sub = l.findIndex((x, j) => gross(x) === 'SELECT' && /^(=|==|!=|<>|<|>|<=|>=|IN|EXISTS)$/.test(gross(l[j - 1])));
  if (sub > 0) return bei(k, `Eine Unterabfrage steht in Klammern: ${l[sub - 1].w} (SELECT …).`, sub);
  if (a === 'CREATE' && e === 'SELECT' && /^(VIEW|TABLE)$/.test(b) && i === 3) return bei(k, `Vor SELECT fehlt AS: CREATE ${b} ${l[2].w} AS SELECT …`, i);
  if (i > 0 && /^(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)$/.test(e) && !k.sql.slice(k.sql.lastIndexOf('\n', l[i].ab) + 1, l[i].ab).trim() && !/^(UNION|ALL|EXCEPT|INTERSECT|\(|=)$/.test(gross(l[i - 1]))) return bei(k, `Vor diesem ${e} fehlt ein Semikolon: Jeder Befehl endet mit einem Semikolon (;).`, i);
  const name = (j) => l[j]?.w ?? 'Tabelle';
  if (a === 'DELETE' && b === '*') return satz(k, `Bei DELETE steht kein *, es werden immer ganze Datensätze gelöscht: DELETE FROM ${name(3)}.`, 1);
  if (a === 'DELETE' && b && b !== 'FROM' && istName(l[1])) {
    const f = l.findIndex((x) => gross(x) === 'FROM'); // DELETE name FROM …: FROM ist da, davor steht zu viel
    return f > 1 ? satz(k, `Zwischen DELETE und FROM steht nichts, es werden immer ganze Datensätze gelöscht: DELETE FROM ${name(f + 1)}.`, 1, f - 1) : satz(k, `Nach DELETE fehlt FROM: DELETE FROM ${name(1)}.`, 1);
  }
  if (a === 'INSERT' && b && b !== 'INTO' && b !== 'OR' && istName(l[1])) return satz(k, `Nach INSERT fehlt INTO: INSERT INTO ${name(1)} …`, 1);
  if (a === 'INSERT' && b === 'INTO' && l[3]?.w === '(') { const z = zuKlammer(l, 3); if (l[z + 1]?.w === '(') return satz(k, 'Vor den Werten fehlt VALUES.', z + 1); }
  if (a === 'DROP' && b && !/^(TABLE|VIEW|INDEX|TRIGGER)$/.test(b) && istName(l[1])) return satz(k, `Nach DROP steht, was gelöscht werden soll: DROP TABLE ${name(1)}.`, 1);
  if (a === 'UPDATE' && istName(l[1]) && !l.some((x) => gross(x) === 'SET' || vertippt(gross(x), 'SET'))) return satz(k, `Nach UPDATE ${name(1)} fehlt SET: UPDATE ${name(1)} SET Spalte = Wert.`, Math.min(2, l.length - 1));
  return null;
}

/** Order als Tabellen- oder Spaltenname */
function reserviert(k) {
  const x = k.l[k.i]; if (!x || !WORTE.has(gross(x))) return null;
  const gibt = k.st.some((t) => t.name.toLowerCase() === x.w.toLowerCase()), p = gross(k.l[k.i - 1]);
  // CREATE TABLE … (Order INT: ein SQL-Wort als Spaltenname, erkennbar am Datentyp dahinter
  const spalte = gross(k.l[0]) === 'CREATE' && /^[(,]$/.test(p) && /^(INT|INTEGER|REAL|TEXT|DATE|VARCHAR|CHAR|BOOLEAN|DECIMAL|NUMERIC|FLOAT|DOUBLE|BLOB)$/.test(gross(k.l[k.i + 1]));
  if (!(gibt && /^(FROM|JOIN|INTO|UPDATE|TABLE)$/.test(p)) && !/^(TABLE|AS)$/.test(p) && !spalte) return null;
  return satz(k, `${x.w} ist ein SQL-Wort und als Name nicht frei. ${gibt ? `Schreib ihn in Anführungszeichen: "${x.w}".` : `Nimm einen anderen Namen oder schreib "${x.w}".`}`, k.i);
}

/** Die Ursache eines Fehlers: { text, ab, bis } (Stelle im Befehl, darf fehlen) oder null. ort: aus fehlerOrt.
 *  Statt text auch zusatz: ein Satz, der an die allgemeine Meldung angehängt wird. */
export function ursache(meldung, db, sql, ort, st) {
  try {
    const l = sqlWorte(sql), k = { meldung, db, sql, ort, st, l, t: tiefen(l), i: l.findIndex((x) => ort.ab >= x.ab && ort.ab < x.bis) };
    if (!l.length) return null;
    let u = fremd(k); if (u) return u;
    const folge = LESEFEHLER.test(meldung)
      ? [zeichen, fremdeBefehle, kommaZahl, apostroph, namen, klammern, inOhneKlammer, reserviert, woerter, aufbau, ohneFrom]
      : /no such table/.test(meldung) ? [inOhneKlammer]
        : /no such column/.test(meldung) ? [fremdeBefehle, ohneFrom]
          : /all VALUES must|values were supplied|values for \d+ columns/.test(meldung) ? [kommaZuViel, werteZahl]
            : [schuldigeZeile, verletzendeZeile];
    for (const f of folge) if ((u = f(k))) return u;
  } catch { /* dann bleibt die allgemeine Meldung */ }
  return null;
}
