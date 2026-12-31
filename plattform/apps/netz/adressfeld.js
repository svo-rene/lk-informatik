// Das eine Eingabefeld für IP-Adressen, Masken, Ports und Namen: Komma wird bei Zahlen zum Punkt, jede Eingabe wird
// sofort übernommen, und beim Verlassen steht darunter, was daran nicht stimmt. Beim Weitertippen verschwindet der Satz.
import { h, feldFehler } from '../../js/kern.js';

/**
 * art: 'ip' (auch Maske), 'server' (IP-Adresse oder Name), 'port' oder 'name'. pruefe(wert) → Satz oder ''. nimm(wert): bei jeder Eingabe.
 * fertig(): nach dem Verlassen des Felds. nach: Element (oder Funktion dazu), hinter dem der Satz stehen soll.
 * Ergebnis: das <input>; es hat pruefe() zum erneuten Prüfen und wert() für die bereinigte Eingabe.
 */
export function adressFeld({ wert = '', art = 'ip', pruefe, nimm, fertig, nach, ...attrs }) {
  const i = h('input', { type: 'text', value: wert ?? '', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode: art === 'ip' ? 'decimal' : art === 'port' ? 'numeric' : null, ...attrs });
  i.wert = () => (art === 'ip' || art === 'server' ? i.value.trim().replace(/,/g, '.') : i.value.trim());
  i.pruefe = () => (pruefe ? feldFehler(i, pruefe(i.wert()), { nach: typeof nach === 'function' ? nach() : nach }) : false);
  i.addEventListener('input', () => nimm?.(i.wert()));
  i.addEventListener('change', () => { const v = i.wert(); if (i.value !== v) i.value = v; nimm?.(v); i.pruefe(); fertig?.(); });
  // Was schon falsch dasteht (gespeichert, aus Filius), wird gleich benannt, sobald das Feld auf der Seite ist.
  queueMicrotask(() => { if (i.isConnected) i.pruefe(); });
  return i;
}
/** Feld mit Beschriftung. Die Hülle außen hält den Satz beim Feld, auch wenn Felder nebeneinander stehen. */
export const mitBeschriftung = (text, i, hilfe) => h('div', { class: 'adressfeld' }, h('label', { class: 'feld' }, text, i, hilfe && h('small', {}, hilfe)));
