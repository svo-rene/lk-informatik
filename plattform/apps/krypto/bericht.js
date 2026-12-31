import { teil, angaben, quelltext, satz } from '../../js/blatt.js';
import * as K from './modell.js';
import * as Z from './zeichnen.js';
/** Das offene Verfahren mit Rechenweg und alles andere, in dem ein Text steht, in Kurzform */
export function bericht(s0) {
  const s = K.voll(s0), zeig = (art, ganz) => {
    const z = s[art], r = K.rechne(art, z), sig = art === 'signatur', kn = art === 'knacken', k = kn && z.art === 'rsa' ? `n = ${z.n}, e = ${z.e}` : kn && z.art === 'ersetzung' ? Object.entries(z.tausch).map(([a, b]) => `${a} → ${b}`).join(', ') : z.schluessel;
    const a = angaben([['Richtung', kn || z.ent === undefined ? '' : z.ent ? 'Entschlüsseln' : 'Verschlüsseln'], [kn ? 'Gefundener Schlüssel' : 'Schlüssel', art === 'xor' && z.hex && k ? `${k} (hexadezimal)` : k], ['Betriebsmodus', z.modus], ['p', kn ? '' : z.p], ['q', z.q], ['e', kn ? '' : z.e], ['g', z.g], ['a', z.a], ['b', z.b], ['Salt', z.salz]]), t = z.text ? teil(sig ? 'Nachricht' : kn || z.ent ? 'Geheimtext' : art === 'hash' ? 'Text 1' : 'Klartext', quelltext(z.text, false)) : '';
    const aus = r.fehler ?? r.fehler2 ? satz(r.fehler ?? r.fehler2) : sig ? teil('Angekommen', z.angekommen && quelltext(z.angekommen, false), angaben([['Signatur', z.signatur]])) : art === 'hash' ? teil('Text 2', quelltext(z.text2, false)) : art === 'dh' || !z.text ? '' : teil(kn || z.ent ? 'Klartext' : 'Geheimtext', quelltext(r.buchstaben ? `${r.ergebnis}  (${r.buchstaben})` : r.klar ?? r.ergebnis, false));
    return `<div class="b-krypto">${teil(K.TITEL[art], a || ' ')}${t}${aus}${ganz && !kn ? Z.verfahrenBild(art, z, r, 0) : ''}</div>`;
  };
  const andere = Object.keys(K.TITEL).filter((a) => a !== s.offen && s[a].text && JSON.stringify(s[a]) !== JSON.stringify(K.leer()[a])); if (s.offen !== 'dh' && !s[s.offen].text && !andere.length) return '';
  return zeig(s.offen, true) + andere.map((a) => zeig(a, false)).join('');
}
