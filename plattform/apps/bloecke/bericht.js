// PDF: Blöcke, Startwelt, Struktogramm und Python-Text
import { teil, quelltext } from '../../js/blatt.js';
import { bloeckeFest, startbild } from './zeichnen.js';
import { voll } from './modell.js';
/*[b-strukto*/ import { bloeckeStruktogramm } from './zeichnen.js'; /*]*/
/*[b-python*/ import { bloeckeAlsPython } from './modell.js'; /*]*/

export function bericht(s0, { text = '', bild = '' } = {}) {
  const s = voll(s0), h = bloeckeFest(s); if (!h && s.welt === 'schildkroete') return '';
  let mehr = ''; /*[b-strukto*/ if (h && s.welt !== 'spiel') mehr += teil('Struktogramm', `<div class="b-nsd">${bloeckeStruktogramm(s)}</div>`); /*]*/ /*[b-python*/ if (h && s.welt !== 'spiel') mehr += teil('Python', quelltext(bloeckeAlsPython(s))); /*]*/
  return teil('Programm aus Blöcken', h) + teil(s.welt === 'spiel' ? 'Spielfeld' : 'Welt am Anfang', startbild(s) && `<figure class="b-welt">${startbild(s)}</figure>`) + (h ? teil('Letzter Lauf', bild && `<figure class="b-welt">${bild}</figure>`, text && quelltext(text, false)) : '') + mehr;
}
