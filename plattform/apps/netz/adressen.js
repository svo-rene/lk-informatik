// Was an einer eingegebenen Adresse nicht stimmt. Nur Text → Satz, ohne Oberfläche: Felder, Befehlszeile, Webbrowser,
// Diagnose und Hinweise sagen damit dasselbe. Ein leerer Satz heißt: Daran ist nichts auszusetzen.
// Regel: Nur beanstanden, was sicher falsch ist. Ob es das Gerät oder den Namen gibt, entscheidet erst das Netz.
import { findeFremd, sagFremd } from '../../js/fremdzeichen.js';

export function ipZahl(s) {
  const t = String(s ?? '').trim().split('.');
  if (t.length !== 4 || t.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null;
  return t.reduce((a, x) => a * 256 + +x, 0);
}
export const istIp = (s) => ipZahl(s) !== null;
export function maskeLaenge(s) {
  const n = ipZahl(s);
  if (n === null) return null;
  const b = (n >>> 0).toString(2).padStart(32, '0');
  return /^1*0*$/.test(b) ? b.replaceAll('0', '').length : null;
}

/** Zeichen, die in keinem Namen vorkommen */
const KEIN_NAME = /[^\p{L}\p{M}\p{N}._-]/u;
const KLAMMERN = /^["'`„“”‚‘’«»<([{]+|["'`“”‘’«»>)\]}]+$/g;
const IPV6 = 'Das sieht nach IPv6 aus. Der Simulator kennt nur IPv4, zum Beispiel 192.168.0.10.';
const PUNKTE = 'Zwischen den Teilen stehen Punkte, keine Kommas.';

/** Warum s keine IPv4-Adresse ist. Nur für Texte, die wirklich keine sind. */
export function ipGrund(s) {
  const f = findeFremd(s);
  if (f) return sagFremd(f);
  if (/^[\d.,]+$/.test(s) && s.includes(',')) return PUNKTE;
  if (/\s/.test(s)) return 'Eine IP-Adresse hat keine Leerzeichen.';
  if (/["'<>()[\]]/.test(s)) return 'Anführungszeichen und Klammern gehören nicht dazu.';
  if (/^[\d.]+\/\d+$/.test(s)) return `Das ${s.slice(s.indexOf('/'))} gehört nicht zur Adresse: Für das Subnetz gibt es die Subnetzmaske, sie hat ein eigenes Feld.`;
  if (/^[\d.]+:\d*$/.test(s)) return 'Ein Port (hinter dem Doppelpunkt) gehört nicht zur IP-Adresse.';
  if (s.split(':').length > 2) return IPV6;
  if (/\p{L}/u.test(s)) return 'Hier gehören vier Zahlen mit Punkten hin, kein Name, zum Beispiel 192.168.0.10.';
  if (/[^\d.]/.test(s)) return 'Eine IP-Adresse besteht nur aus Ziffern und Punkten.';
  if (s.endsWith('.')) return 'Am Ende steht ein Punkt zu viel.';
  if (s.startsWith('.')) return 'Am Anfang steht ein Punkt zu viel.';
  if (s.includes('..')) return 'Zwischen zwei Punkten fehlt eine Zahl.';
  const t = s.split('.'), gross = t.find((x) => +x > 255);
  if (gross) return `Jede der vier Zahlen geht nur von 0 bis 255, ${gross} ist zu groß.`;
  if (t.length !== 4) return `Eine IP-Adresse hat vier Zahlen mit Punkten dazwischen, hier ${t.length === 1 ? 'ist es nur eine' : `sind es ${t.length}`}.`;
  return 'Jede der vier Zahlen hat höchstens drei Ziffern.';
}
/** leer: Satz für ein Feld, das nicht leer bleiben darf */
export const ipFehler = (s, leer = '') => (!s ? leer : istIp(s) ? '' : `„${s}“ ist keine gültige IP-Adresse. ${ipGrund(s)}`);
export function maskeFehler(s, leer = '') {
  if (!s) return leer;
  if (maskeLaenge(s) !== null) return '';
  const n = String(s).match(/^\/?(\d{1,2})$/);
  const punkte = (bits) => [0, 8, 16, 24].map((ab) => 256 - 2 ** (8 - Math.max(0, Math.min(8, bits - ab)))).join('.');
  if (n && +n[1] <= 32) return `„${s}“ ist keine gültige Subnetzmaske. Sie wird mit Punkten geschrieben, /${+n[1]} ist ${punkte(+n[1])}.`;
  return `„${s}“ ist keine gültige Subnetzmaske. ${istIp(s) ? 'Binär geschrieben stehen erst alle Einsen und dann alle Nullen, wie bei 255.255.255.0.' : ipGrund(s)}`;
}
export const portFehler = (s, leer = '') => (!s ? leer : /^\d+$/.test(s) && +s >= 1 && +s <= 65535 ? '' : `„${s}“ ist keine Portnummer. Ein Port ist eine Zahl von 1 bis 65535.`);
export const VLAN_REGEL = 'Eine VLAN-Nummer ist eine ganze Zahl von 1 bis 4094.';

/** Ein Name, wie er im DNS steht: www.schule.de, mailserver, gdp.de. */
export function nameFehler(s, leer = '') {
  if (!s) return leer;
  if (s === '.') return ''; // die Wurzel, bei NS-Einträgen
  if (/^[a-z]+:?\/\//i.test(s)) return 'Nur der Name, ohne http://.';
  const f = findeFremd(s);
  if (f) return sagFremd(f);
  if (s.includes('/')) return 'Nur der Name, ohne Schrägstrich und ohne Pfad.';
  if (s.includes('@')) return 'Ohne @, das gehört nur in E-Mail-Adressen.';
  if (/\s/.test(s)) return 'Ein Name hat keine Leerzeichen.';
  if (s.includes(',')) return PUNKTE;
  if (s.includes(':')) return 'Nur der Name, ohne Doppelpunkt und Port.';
  if (KEIN_NAME.test(s)) return `In einem Namen kommt „${s.match(KEIN_NAME)[0]}“ nicht vor.`;
  if (s.startsWith('.')) return 'Ein Name beginnt nicht mit einem Punkt.';
  if (s.includes('..')) return 'Da stehen zwei Punkte hintereinander.';
  return '';
}
/** Server in einem Feld: IP-Adresse oder Name */
export function serverFehler(s, leer = '') {
  if (!s) return leer;
  if (/^[\d.,]+$/.test(s)) return ipFehler(s);
  if (/^[a-z]+:?\/\//i.test(s)) return 'Nur die IP-Adresse oder der Name, ohne http://.';
  if (/^[^:/\s]+:\d+$/.test(s)) return 'Nur die IP-Adresse oder der Name, ohne Doppelpunkt und Port.';
  return nameFehler(s);
}
/** DNS-Eintrag: Feld Name und Feld Wert */
// Leerzeichen am Rand überliest der DNS-Server, sie zählen hier nicht.
const rand = (s) => String(s ?? '').trim();
export function dnsNameFehler(e) {
  const n = rand(e.name);
  if (!n) return rand(e.wert) && e.typ !== 'NS' ? 'Der Name fehlt.' : '';
  if (e.typ !== 'NS' && istIp(n)) return 'Hier steht eine IP-Adresse. Sie gehört ins Feld Wert, hier steht der Name.';
  return nameFehler(n);
}
export function dnsWertFehler(e) {
  if (!rand(e.wert)) return rand(e.name) ? 'Der Wert fehlt.' : '';
  if (e.typ !== 'A') return serverFehler(rand(e.wert));
  // Ein Punkt am Ende stört den DNS-Server nicht.
  const w = rand(e.wert).replace(/\.$/, '');
  if (istIp(w)) return '';
  return /\p{L}/u.test(w) && !findeFremd(w) ? `Bei Typ A gehört hier eine IP-Adresse hin, zum Beispiel 192.168.0.10, kein Name wie „${w}“.` : ipFehler(w);
}
export function mailFehler(s, leer = '') {
  if (!s) return leer;
  const f = findeFremd(s);
  if (f) return sagFremd(f);
  if (s.split('@').length > 2 && /[,; ]/.test(s)) return 'Nur ein Empfänger: Mehrere Adressen auf einmal kann dieses Programm nicht.';
  if (/\s/.test(s)) return 'Eine E-Mail-Adresse hat keine Leerzeichen.';
  const [vorn, hinten, ...mehr] = s.split('@');
  if (!vorn || !hinten || mehr.length) return 'Eine E-Mail-Adresse hat die Form name@domain, zum Beispiel ben@schule.local.';
  if (/[,;]/.test(s)) return PUNKTE;
  const g = nameFehler(hinten);
  return g ? `Hinter dem @: ${g}` : '';
}
export const domainFehler = (s) => (s.includes('@') ? 'Nur die Domain, ohne @, zum Beispiel schule.local.' : nameFehler(s, 'Die Domain fehlt, zum Beispiel schule.local.'));
export const kontoFehler = (s) => (s.includes('@') ? 'Nur der Teil vor dem @, zum Beispiel anna.' : /\s/.test(s) ? 'Ein Benutzername hat keine Leerzeichen.' : '');

/** Ziel eines Befehls wie ping: IP-Adresse oder Name und sonst nichts. befehl: für den Vorschlag, was zu tippen ist */
export function zielFehler(s, befehl = '') {
  if (!s) return '';
  const tipp = (x) => (x && !zielFehler(x) ? (befehl ? ` Tippe: ${befehl} ${x}` : ` Schreib nur: ${x}`) : '');
  const kern = s.replace(KLAMMERN, '');
  if (kern !== s) return `Anführungszeichen und Klammern gehören nicht zur Adresse.${tipp(kern)}`;
  const f = findeFremd(s);
  if (f) return sagFremd(f);
  if (/\s/.test(s)) return 'Eine Adresse oder ein Name hat keine Leerzeichen.';
  if (/^[a-z]+:\/|^https?(:|\/\/)/i.test(s)) return `Hier gehört nur die IP-Adresse oder der Name hin, ohne http://.${tipp(s.replace(/^[a-z]+:?\/*/i, '').split(/[/:?#]/)[0])}`;
  if (/^[^/]+\/\d{1,2}$/.test(s)) return `Ohne ${s.slice(s.indexOf('/'))}: Das beschreibt das Subnetz und gehört nicht zur Adresse.${tipp(s.split('/')[0])}`;
  if (/^[^:]+:\d*$/.test(s)) return `Ohne Port (${s.slice(s.indexOf(':'))}), nur die Adresse oder der Name.${tipp(s.split(':')[0])}`;
  if (s.split(':').length > 2) return IPV6;
  if (s.includes('/')) return `Ohne Schrägstrich und Pfad, nur die Adresse oder der Name.${tipp(s.split('/')[0])}`;
  if (s.includes('@')) return 'Das sieht nach einer E-Mail-Adresse aus. Hier gehört die IP-Adresse oder der Name eines Rechners hin.';
  if (s.includes(',')) return `${PUNKTE}${tipp(s.replace(/,/g, '.'))}`;
  if (KEIN_NAME.test(s)) return `„${s}“ kann keine Adresse sein: Das Zeichen „${s.match(KEIN_NAME)[0]}“ kommt weder in IP-Adressen noch in Namen vor.`;
  if (/^[\d.]+$/.test(s) && !istIp(s)) return ipFehler(s);
  return '';
}

/** Adresse, wie man sie in den Webbrowser tippt: [http://]Name oder IP[:Port][/Pfad] */
export function webFehler(eingabe) {
  const t = String(eingabe ?? '').trim();
  if (!t) return 'Gib eine Adresse ein, zum Beispiel http://192.168.0.10.';
  if (/^["'`„“”‚‘’«»<([{]/.test(t)) return 'Anführungszeichen und Klammern gehören nicht zur Adresse.';
  if (t.includes('\\')) return 'Nimm den Schrägstrich / (Umschalt + 7), nicht \\.';
  let rest = t;
  const m = t.match(/^([a-z]+)([:;,.]?\/+|:(?!\d+(?:\/|$)))/i), wort = m?.[1].toLowerCase(), zeichen = m?.[2];
  // Ein Schema oder ein Tippfehler darin. „server:8080“ ist dagegen ein Rechner mit Port, und auch „htp/seite.html“
  // kann ein Rechner mit Pfad sein: Ein vertipptes http braucht mehr als nur ein Zeichen dahinter.
  const vertippt = /^(h{1,2}t{1,3}p{1,2}s?|t{2,3}p{1,2}s?|htts?)$/.test(wort) && zeichen?.length > 1 && zeichen.includes('/');
  if (m && (/^https?$/.test(wort) || vertippt || /^:\/+$/.test(zeichen) || (/^(ftp|file)$/.test(wort) && /^:|\/\//.test(zeichen)))) {
    if (/^(ftp|file)$/.test(wort)) return `Der Webbrowser versteht nur http://, nicht ${wort}://.`;
    if (wort === 'https') return 'Der Simulator kennt nur http, also unverschlüsselte Übertragung.';
    if (wort !== 'http') return `„${m[0]}“ kennt der Webbrowser nicht. Richtig ist http:// (oder lass es ganz weg).`;
    if (zeichen !== '://') return zeichen.startsWith('/') ? 'Nach http fehlt der Doppelpunkt: http://' : zeichen.startsWith(':') ? 'Nach http: gehören zwei Schrägstriche: http://' : 'Nach http gehört ein Doppelpunkt: http://';
    rest = t.slice(m[0].length);
  }
  if (rest.startsWith('//')) return 'Vor // fehlt http: (oder lass die beiden Schrägstriche weg).';
  const host = rest.split(/[/?#]/)[0];
  if (!host || host.startsWith(':')) return 'Es fehlt die IP-Adresse oder der Name, zum Beispiel http://192.168.0.10.';
  const f = findeFremd(host);
  if (f) return sagFremd(f);
  if (/\s/.test(host)) return 'Eine Adresse hat keine Leerzeichen.';
  const [name, port, ...mehr] = host.split(':');
  if (mehr.length) return IPV6;
  if (port !== undefined && port !== '' && portFehler(port)) return portFehler(port);
  if (name.includes(',')) return PUNKTE;
  if (KEIN_NAME.test(name)) return `In einer Adresse kommt „${name.match(KEIN_NAME)[0]}“ nicht vor.`;
  return '';
}
