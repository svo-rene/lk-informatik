// PDF: Quelltext aller Dateien, dazu Ausgabe und Bild des letzten Laufs
import { esc } from '../../js/kern.js';
import { teil, unter, satz, quelltext } from '../../js/blatt.js';

const GRENZE = 300;
export function bericht(s, { text = '', bild = '' } = {}) {
  const l = Object.entries(s.dateien).filter(([, t]) => t.trim()).sort(([a], [b]) => (b === 'main.py') - (a === 'main.py')), z = text.replace(/\s+$/, '').split('\n');
  return teil('Programm', ...l.map(([n, t]) => unter(n, t.startsWith('data:application/x-sqlite3') ? satz('SQLite-Datenbank') : t.startsWith('data:image') ? `<img src="${esc(t)}" alt="${esc(n)}">` : quelltext(t, /\.py$/.test(n)))))
    + (l.length && (text.trim() || bild) ? teil('Letzter Lauf', bild, text.trim() && quelltext(z.slice(0, GRENZE).join('\n'), false), z.length > GRENZE && satz(`Gezeigt sind ${GRENZE} von ${z.length} Zeilen.`)) : '');
}
