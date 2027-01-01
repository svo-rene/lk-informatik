// Netzwerke aus Filius (.fls) übernehmen. Eine .fls-Datei ist ein ZIP-Archiv mit projekt/konfiguration.xml,
// geschrieben von java.beans.XMLEncoder. Hier wird die XML-Beschreibung in einfache Objekte übersetzt.
import { installiere, neueMac } from './modell.js';

const KAPUTT = 'Die Datei ist beschädigt oder unvollständig, vielleicht wurde das Herunterladen oder Kopieren abgebrochen. Hol sie noch einmal oder speichere sie in Filius neu.';
/** Eine Datei aus einem ZIP-Archiv lesen (ohne Zusatzbibliothek). */
export async function ausZip(puffer, muster) {
  // Fehler beim Zerlegen und Entpacken melden die Funktionen des Browsers nur auf Englisch.
  try { return await liesEintrag(puffer, muster); } catch (e) { throw e.constructor === Error ? e : new Error(KAPUTT); }
}
async function liesEintrag(puffer, muster) {
  const passt = muster instanceof RegExp ? (n) => muster.test(n) : muster;
  const v = new DataView(puffer), n = puffer.byteLength;
  let e = n - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error(n > 4 && v.getUint32(0, true) === 0x04034b50 ? KAPUTT : 'Das ist keine Filius-Datei (kein ZIP-Archiv).');
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const art = v.getUint16(p + 10, true), gross = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), ab = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(puffer, p + 46, nl));
    if (passt(name.replaceAll('\\', '/'))) {
      const s = ab + 30 + v.getUint16(ab + 26, true) + v.getUint16(ab + 28, true), roh = new Uint8Array(puffer, s, gross);
      if (art === 0) return new TextDecoder().decode(roh);
      return new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    p += 46 + nl + xl + cl;
  }
  throw new Error('In der Datei fehlt projekt/konfiguration.xml.');
}

/** XMLEncoder-Text → Liste der obersten Objekte. Objekte: { $: Klasse, eigenschaft: wert, $liste, $map } */
export function liesXmlEncoder(text) {
  // kleiner XML-Leser, damit dasselbe Modul in Node getestet werden kann
  const wurzel = { t: '', a: {}, k: [], s: '' }, stapel = [wurzel];
  const klar = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, x) => ({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[x] ?? (x[0] === '#' ? String.fromCodePoint(x[1] === 'x' ? parseInt(x.slice(2), 16) : +x.slice(1)) : m)));
  for (const m of text.matchAll(/<\?[^>]*\?>|<!--[\s\S]*?-->|<(\/?)([\w.:-]+)((?:\s+[\w.:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g)) {
    const o = stapel.at(-1);
    if (m[5] !== undefined) o.s += klar(m[5]);
    else if (m[1]) stapel.pop();
    else if (m[2]) { const e = { t: m[2], a: Object.fromEntries([...m[3].matchAll(/([\w.:-]+)="([^"]*)"/g)].map((x) => [x[1], klar(x[2])])), k: [], s: '' }; o.k.push(e); if (!m[4]) stapel.push(e); }
  }
  if (stapel.length > 1) throw new Error(KAPUTT);
  const ids = new Map();
  // Filius schreibt häufige Zahlen und Wahrheitswerte nur einmal hin und verweist danach darauf, auch auf unveränderte Vorgabewerte wie den Port eines Webservers.
  const VORGABE = { isEnabled: true, iconTextGap: 4, debugGraphicsOptions: 0, displayedMnemonicIndex: -1, verticalTextPosition: 3, maxPriority: 10, maxLayerOfOperation: 4 }, PORT = { WebServer: 80, DNSServer: 53, DHCPServer: 67, SMTPServer: 25, POP3Server: 110 };
  const vorgabe = (k, o) => { const n = k.a.property ?? k.a.method; return n === 'port' ? PORT[String(o.$).split('.').pop()] : VORGABE[n]; };
  const merke = (e, o) => { if (e.a.id) ids.set(e.a.id, o); return o; };
  const wert = (e) => {
    switch (e.t) {
      case 'string': return e.s;
      case 'int': case 'long': case 'short': case 'byte': case 'double': case 'float': return +e.s;
      case 'boolean': return e.s.trim() === 'true';
      case 'char': return e.a.code ? String.fromCharCode(parseInt(e.a.code.slice(1), 16)) : e.s;
      case 'null': return null;
      case 'class': return e.s;
      case 'array': { const o = merke(e, []); for (const k of e.k) { if (k.t === 'void' && k.a.index !== undefined) o[+k.a.index] = letzte(k); else o.push(wert(k)); } return o; }
      case 'object': case 'void': {
        if (e.a.idref) { const o = ids.has(e.a.idref) ? ids.get(e.a.idref) : {}; if (o && typeof o === 'object') innen(e, o); return o; }
        const o = merke(e, { $: e.a.class ?? '' });
        innen(e, o);
        return o;
      }
      default: return undefined;
    }
  };
  const letzte = (e) => { let v; for (const k of e.k) v = wert(k); return v; };
  const istAktion = (k) => k.t === 'void';
  const innen = (e, o) => {
    for (const k of e.k) {
      if (!istAktion(k)) { (o.$arg ??= []).push(wert(k)); continue; }
      if (/^(Integer|Boolean|Short|Long)\d+$/.test(k.a.id ?? '') && !k.k.length) { ids.set(k.a.id, vorgabe(k, o)); continue; }
      const { property: p, method: m, index: i } = k.a, args = k.k.filter((x) => !istAktion(x)), taten = k.k.filter(istAktion);
      if (p) {
        if (args.length) o[p] = merke(k, wert(args.at(-1)));
        else { o[p] ??= { $: p === 'DHCPServer' || /Server$/.test(p) ? p : '' }; merke(k, o[p]); innen(k, o[p]); }
      } else if (i !== undefined) {
        const l = (o.$liste ??= []);
        if (args.length) l[+i] = wert(args[0]); else { l[+i] ??= { $: '' }; merke(k, l[+i]); innen(k, l[+i]); }
      } else if (m === 'add') (o.$liste ??= []).push(wert(args.at(-1)));
      else if (m === 'put') (o.$map ??= {})[wert(args[0])] = wert(args[1]);
      else if (m === 'get') { const key = wert(args[0]), z = Array.isArray(o.$liste) && typeof key === 'number' ? (o.$liste[key] ??= { $: '' }) : ((o.$map ??= {})[key] ??= { $: String(key) }); merke(k, z); innen({ k: taten }, z); } else if (m === 'getField') { const s = taten.find((x) => x.a.method === 'set'); if (s) o[wert(args[0])] = wert(s.k.at(-1)); }
    }
  };
  const java = wurzel.k.find((x) => x.t === 'java');
  if (!java) throw new Error('Die Filius-Datei hat einen unbekannten Aufbau.');
  return java.k.map(wert);
}

const APP = { 'lokal.Terminal': 'terminal', 'www.WebBrowser': 'browser', 'www.WebServer': 'webserver', 'dns.DNSServer': 'dns', 'email.EmailServer': 'mailserver', 'email.EmailAnwendung': 'mailprogramm', 'lokal.FileExplorer': 'dateien', 'firewall.Firewall': 'firewall', 'clientserver.ClientBaustein': 'client', 'clientserver.ServerBaustein': 'echo' };
const PROT = { 6: 'TCP', 17: 'UDP', 1: 'ICMP' };
/** Firewall-Objekt aus Filius → { aktiv, standard, regeln } */
function firewall(f, nic, vorgabe) {
  const eigen = (ip) => (ip === '999.999.999.999' ? [nic?.ip ?? '', nic?.maske ?? ''] : null);
  return { aktiv: f.activated ?? vorgabe, standard: f.defaultPolicy === 1 ? 'zulassen' : 'verwerfen', regeln: liste(f.ruleset).map((r) => { const q = eigen(r.srcIP) ?? [r.srcIP ?? '', r.srcMask ?? '']; return { quelle: q[0], qmaske: q[1], ziel: r.destIP ?? '', zmaske: r.destMask ?? '', protokoll: r.protocol === -1 ? '*' : PROT[r.protocol ?? 6] ?? '*', port: r.port > 0 ? String(r.port) : '', aktion: r.action === 1 ? 'zulassen' : 'verwerfen' }; }) };
}
const liste = (x) => (Array.isArray(x) ? x : x?.$liste ?? []).filter((y) => y !== undefined);

/** Dateibaum von Filius flach machen: { 'pfad/name': Inhalt } */
function dateien(ds) {
  const out = {}, da = new Set();
  const geh = (knoten, pfad) => {
    if (!knoten || typeof knoten !== 'object' || da.has(knoten)) return;
    da.add(knoten);
    const u = knoten.userObject ?? knoten.$arg?.[0];
    if (u && typeof u === 'object' && u.name !== undefined) out[[...pfad, u.name].join('/')] = u;
    const hier = typeof u === 'string' && u !== 'root' ? [...pfad, u] : pfad;
    for (const k of [...liste(knoten), ...(Array.isArray(knoten.children) ? knoten.children : liste(knoten.children))]) geh(k, hier);
  };
  const w = ds?.arbeitsVerzeichnis;
  let oben = w;
  while (oben?.parent && !da.has(oben.parent)) oben = oben.parent;
  geh(oben, []);
  geh(ds?.root, []);
  return out;
}

/** XML-Text → Plan. hinweise: was nicht übernommen werden konnte. */
export function ausFilius(xml) {
  const [, knoten, kabel] = (() => { const o = liesXmlEncoder(xml), l = o.filter((x) => x && typeof x === 'object'); return [o[0], l[0], l[1]]; })();
  const plan = { knoten: [], kabel: [] }, warn = new Set(), port = new Map(), ART = { Rechner: 'rechner', Notebook: 'notebook', Switch: 'switch', Vermittlungsrechner: 'router' };
  // „IP-Adresse als Name“: Die Beschriftung folgt der Adresse. Rechner mit DHCP heißen, solange sie keine haben, Notebook 1, 2 …
  const namen = new Set(liste(knoten).filter((x) => !x.knoten?.useIPAsName).map((x) => x.knoten?.name)), frei = (kurz) => { let i = 1; while (namen.has(`${kurz} ${i}`)) i++; namen.add(`${kurz} ${i}`); return `${kurz} ${i}`; };
  liste(knoten).forEach((item, nr) => {
    const kn = item.knoten, typ = kn?.$?.split('.').pop(), art = ART[typ];
    if (!art) { const was = item.imageLabel?.typ || typ; warn.add(was ? `„${was}“ gibt es hier noch nicht.` : 'Ein Gerät ließ sich nicht lesen, die Datei ist wohl unvollständig.'); return; }
    const b = item.imageLabel?.bounds ?? {}, sys = kn.systemSoftware ?? {};
    const k = { id: 'g' + nr, art, name: kn.name || item.imageLabel?.text || art, x: Math.round((b.x ?? 0) + (b.width ?? 60) / 2), y: Math.round((b.y ?? 0) + 35) };
    if (art === 'switch') {
      const p = liste(kn.anschluesse);
      p.forEach((x, i) => port.set(x, [k.id, i]));
      k.ports = Math.max(8, p.length);
    } else {
      const nics = liste(kn.netzwerkInterfaces);
      k.nics = nics.map((n) => ({ ip: n.ip ?? '192.168.0.10', maske: n.subnetzMaske ?? n.subnetzmaske ?? '255.255.255.0', mac: n.mac ?? neueMac() }));
      nics.forEach((n, i) => { if (n.port) port.set(n.port, [k.id, i]); });
      k.gateway = sys.standardGateway ?? nics[0]?.gateway ?? '';
      if (k.gateway === '0.0.0.0') k.gateway = '';
      if (art === 'router') {
        k.auto = !!(sys.ripEnabled ?? sys.rip ?? kn.ripEnabled);
        const t = sys.weiterleitungstabelle?.manuelleTabelle ?? sys.weiterleitungstabelle?.manuelleEintraege;
        const fw = sys.installierteAnwendungen?.$map?.['filius.software.www.WebServer']?.plugins?.$map?.konfig?.firewall; if (fw && (fw.activated || fw.ruleset)) k.firewall = firewall(fw, k.nics[0], false);
        k.routen = liste(t).map((r) => (Array.isArray(r) ? r : liste(r))).filter((r) => r.length >= 3).map((r) => ({ ziel: r[0], maske: r[1], gateway: r[2] }));
      } else {
        k.dns = nics[0]?.dns ?? '';
        k.dhcp = !!sys.DHCPKonfiguration;
        if (kn.useIPAsName) { k.ipName = true; k.name = k.dhcp ? frei(art === 'notebook' ? 'Notebook' : 'PC') : k.nics[0]?.ip ?? k.name; }
        k.apps = {}; k.dateien = {};
        const s = sys.DHCPServer;
        if (s?.aktiv) k.dhcpServer = { aktiv: true, von: s.untergrenze ?? '192.168.0.100', bis: s.obergrenze ?? '192.168.0.200', gateway: s.ownSettings ? s.gatewayip ?? '' : k.gateway, dns: s.ownSettings ? s.dnsserverip ?? '' : k.dns, fest: liste(s.staticAssignedAddresses).map((z) => { const [mac, ip] = String(z).split(' '); return { mac: mac.toUpperCase(), ip }; }) };
        const d = dateien(sys.dateisystem);
        const apps = sys.installierteAnwendungen?.$map ?? {};
        for (const [voll, a] of Object.entries(apps)) {
          const name = APP[voll.replace('filius.software.', '')];
          if (!name) { warn.add(`Die Anwendung „${voll.split('.').pop()}“ gibt es hier noch nicht.`); continue; }
          installiere(k, name);
          if (k.apps[name].aktiv !== undefined) k.apps[name].aktiv = !!a?.aktiv;
          if (name === 'firewall' && a) k.firewall = firewall(a, k.nics[0], true);
          if (name === 'mailserver') { k.mail.domain = a?.mailDomain ?? 'filius.de'; k.mail.konten = liste(a?.listeBenutzerkonten).map((x) => ({ name: x.benutzername ?? '', passwort: x.passwort ?? '' })); }
        }
        const konto = [...liste(sys.installierteAnwendungen?.$map?.['filius.software.email.EmailAnwendung']?.kontoListe), ...Object.values(sys.installierteAnwendungen?.$map?.['filius.software.email.EmailAnwendung']?.kontoListe?.$map ?? {})][0];
        if (konto && k.konto) Object.assign(k.konto, { adresse: konto.emailAdresse ?? '', smtp: konto.smtpserver ?? '', pop3: konto.pop3server ?? '', benutzer: konto.benutzername ?? '', passwort: konto.passwort ?? '' });
        // Neuere Versionen legen das E-Mail-Konto in konten.txt ab: POP3;SMTP;Port;Port;Benutzer;Passwort;Nachname;Vorname;Adresse
        const kt = Object.entries(d).find(([p]) => /(^|\/)konten\.txt$/.test(p))?.[1].dateiInhalt?.split('\n')[0].split(';');
        if (!konto && kt?.length > 8 && k.konto) Object.assign(k.konto, { adresse: kt[8].trim(), smtp: kt[1], pop3: kt[0], benutzer: kt[4], passwort: kt[5] });
        const web = {};
        for (const [p, f] of Object.entries(d)) {
          if (f.dateiInhalt === undefined || f.dateiInhalt === null || /konten\.txt$/.test(p) || (p.startsWith('dns/') && !p.endsWith('hosts'))) continue;
          if (p.endsWith('hosts')) {
            const e = f.dateiInhalt.split('\n').map((z) => z.trim().split(/\s+/)).filter((z) => z.length >= 4).map(([n, typ, , wert]) => ({ name: n.replace(/\.$/, ''), typ, wert: wert.replace(/\.$/, '') }));
            if (k.apps.dns) k.eintraege = e.filter((x) => ['A', 'MX', 'NS'].includes(x.typ));
          } else if (/\.(jpe?g|png|gif|bmp)$/i.test(p)) { if (!/splashscreen/.test(p)) warn.add('Bilder auf den simulierten Rechnern werden nicht übernommen.'); } else web[p.replace(/^.*(webserver|www)\//, '')] = f.dateiInhalt;
        }
        Object.assign(k.dateien, web);
      }
    }
    plan.knoten.push(k);
  });
  for (const item of liste(kabel)) {
    const p = liste(item.dasKabel?.anschluesse).map((x) => port.get(x));
    if (p.length === 2 && p[0] && p[1]) plan.kabel.push({ a: p[0], b: p[1] }); else warn.add('Ein Kabel konnte nicht zugeordnet werden.');
  }
  // Ein leerer Plan soll nicht an die Stelle des eigenen Netzes treten.
  if (!plan.knoten.length) throw new Error(['In der Datei sind keine Geräte, es wurde nichts geändert.', ...warn].join(' '));
  return { plan, hinweise: [...warn] };
}
