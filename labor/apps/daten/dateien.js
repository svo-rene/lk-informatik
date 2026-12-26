import * as M from './modell.js';
export const endungen = ['sqlite', 'sqlite3', 'db', 'db3', 'sql'], auch = ['txt'];
const mit = async (s, f) => { const db = await M.oeffne(s); try { return f(db); } finally { db.close(); } };
export const formate = (s) => [{ titel: 'SQLite', endung: 'sqlite', name: s.name, info: 'Zum Beispiel für den DB Browser for SQLite.', mach: () => mit(s, (db) => db.export()) }, { titel: 'SQL-Skript', endung: 'sql', name: s.name, mach: () => mit(s, M.alsSql) }];
export async function lies(d) {
  const S = await M.lade(), name = d.name.replace(/\.\w+$/, '');
  if (/\.(sql|txt)$/i.test(d.name)) {
    const skript = await d.text(), t = new S.Database(), r = M.fuehreAus(t, skript).at(-1); try { if (r?.fehler) throw new Error(`Zeile ${skript.slice(0, r.stelle).split('\n').length}: ${M.erklaere(r.fehler, t)}`); return { stand: { name, sql: '', db: M.zuBase64(t.export()) }, name }; } finally { t.close(); }
  }
  const b = new Uint8Array(await d.arrayBuffer()), t = new S.Database(b); try { M.struktur(t); } catch { throw new Error('Das ist keine SQLite-Datenbank.'); } finally { t.close(); } return { stand: { name, sql: '', db: M.zuBase64(b) }, name };
}
