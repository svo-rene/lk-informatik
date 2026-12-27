// SQLite (sql.js) einmal laden, für die Datenbank-App und für sqlite3 in Python.
import initSqlJs from '../vendor/sqlite/sqlite.js';
import { adresse } from './umgebung.js';
let motor = null;
/** wasm: Inhalt der Datei (nur für Tests nötig) */
export const ladeSqlite = (wasm) => (motor ??= initSqlJs(wasm ? { wasmBinary: wasm } : { locateFile: () => adresse('vendor/sqlite/sqlite.wasm') }).catch((e) => { motor = null; throw e; }));
