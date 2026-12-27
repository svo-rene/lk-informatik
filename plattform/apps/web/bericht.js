import { teil, quelltext } from '../../js/blatt.js';
import { esc } from '../../js/kern.js';
import { istBild, hauptseite, baueSeite } from './modell.js';
/** Erst die Seite, wie sie aussieht, dann der Quelltext jeder Datei */
export function bericht(s, { seite, hoehe = 700, breite = 720 } = {}) {
  const d = s.dateien ?? {}, voll = Object.keys(d).filter((n) => d[n].trim()); if (!voll.length) return ''; const zeig = seite && d[seite] !== undefined ? seite : hauptseite(d);
  return (zeig ? teil(`So sieht ${zeig} aus`, `<iframe class="b-webseite" sandbox="allow-scripts" style="height:${Math.min(900, Math.ceil(hoehe * Math.min(1, 680 / breite)))}px" srcdoc="${esc(baueSeite(d, zeig, '<script>window.alert=window.confirm=window.prompt=()=>null</script>').html)}"></iframe>`) : '')
    + voll.filter((n) => !istBild(n)).map((n) => teil(n, quelltext(d[n]))).join('') + (voll.some(istBild) ? teil('Bilder', `<div class="b-webbilder">${voll.filter(istBild).map((n) => `<figure><img src="${esc(/^data:/.test(d[n]) ? d[n] : 'data:image/svg+xml,' + encodeURIComponent(d[n]))}" alt=""><figcaption>${esc(n)}</figcaption></figure>`).join('')}</div>`) : '');
}
