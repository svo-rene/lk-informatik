import * as M from './modell.js';
export const endungen = ['sqlite', 'sqlite3', 'db', 'db3', 'sql'], auch = ['txt'];
const mit = async (s, f) => { const db = await M.oeffne(s); try { return f(db); } finally { db.close(); } };
export const formate = (s) => [{ titel: 'SQLite', endung: 'sqlite', name: s.name, info: 'Zum Beispiel für den DB Browser for SQLite.', mach: () => mit(s, (db) => db.export()) }, { titel: 'SQL-Skript', endung: 'sql', name: s.name, info: 'Tabellen, Daten und deine SELECT-Abfragen. Dein Stand in diesem Format öffnet sich wieder hier.', mach: () => mit(s, (db) => M.alsSql(db, s.sql)) }];
/** Beginnt der Text wie SQL? Eine .txt mit Notizen wird sonst als Dokument geöffnet (null). */
const WIE_SQL = /^(select\b|with\b[^]+?\bas\s*\(|insert\s+(or\s+\w+\s+)?into\b|replace\s+into\b|update\s+\S+\s+set\b|delete\s+from\b|create\s+(temp(orary)?\s+)?(unique\s+)?(table|view|index|trigger|database)\b|drop\s+(table|view|index|trigger)\b|alter\s+table\b|pragma\b|begin\b|use\s+\w+\s*;)/i;
const MYSQL = /\b(auto_increment|engine\s*=\s*(innodb|myisam|aria|memory)|create\s+database|default\s+charset|lock\s+tables)\b|^\s*use\s+\w+\s*;|^\s*set\s+(sql_mode|names|foreign_key_checks)\b/im;
/** Datensätze, deren Fremdschlüssel nach dem Aufbau ins Leere zeigt */
function verwaist(db) {
  const n = new Map(); try { for (const [t, , eltern] of db.exec('PRAGMA foreign_key_check')[0]?.values ?? []) n.set(`${t}\n${eltern}`, (n.get(`${t}\n${eltern}`) ?? 0) + 1); } catch { return ''; }
  if (!n.size) return '';
  return 'Achtung, referentielle Integrität: ' + [...n].map(([k, z]) => { const [t, eltern] = k.split('\n'); return `${z === 1 ? '1 Datensatz' : `${z} Datensätze`} in ${t} ${z === 1 ? 'verweist' : 'verweisen'} auf einen Datensatz in ${eltern}, den es nicht gibt.`; }).join(' ');
}
export async function lies(d, stand) {
  const S = await M.lade(), name = d.name.replace(/\.\w+$/, '');
  if (/\.(sql|txt)$/i.test(d.name)) {
    // Abfragen gehören in den SQL-Bereich, alles andere baut die Datenbank auf.
    const skript = await d.text();
    if (skript.includes('\0')) throw new Error('Das ist keine Textdatei, ein SQL-Skript ist darin nicht zu finden.');
    const alle = M.befehle(skript);
    if (/\.txt$/i.test(d.name) && !WIE_SQL.test(alle[0]?.rein ?? '')) return null;
    if (!alle.length) throw new Error('Sie enthält keine SQL-Befehle. Deine Datenbank bleibt, wie sie ist.');
    const sql = alle.filter(M.istAbfrage).map((b) => b.text.replace(/^(-- Abfragen aus dem Bereich „SQL“\s*)+/, '')).join('\n\n'), rest = alle.filter((b) => !M.istAbfrage(b));
    if (sql && !rest.length) return { stand: { ...stand, sql, bereich: 'sql' }, name: stand?.name ?? name }; // nur Abfragen: die Datenbank bleibt
    const t = new S.Database(); try {
      for (const b of rest) { const r = M.fuehreAus(t, b.text, b.ab)[0]; if (r?.fehler) throw new Error(`Zeile ${skript.slice(0, r.fehlerAb).split('\n').length}: ${M.erklaere(r.fehler, t, r.ort)}${MYSQL.test(skript) ? ' Das Skript stammt aus einem anderen Datenbanksystem (zum Beispiel MySQL).' : ''}`); }
      const hinweis = verwaist(t);
      return { stand: { name, sql, db: M.zuBase64(t.export()), ...(hinweis && { hinweis }) }, name };
    } finally { t.close(); }
  }
  const b = new Uint8Array(await d.arrayBuffer()), t = new S.Database(b); try { M.struktur(t); } catch { throw new Error('Das ist keine SQLite-Datenbank.'); } finally { t.close(); } return { stand: { name, sql: '', db: M.zuBase64(b) }, name };
}
