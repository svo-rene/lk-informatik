// Netzwerksimulator: Geräte, Rahmen, Pakete und Dienste in virtueller Zeit (ohne Oberfläche, läuft auch in Node).
//
import { ipZahl, istIp, maskeLaenge, ipFehler, ipGrund, maskeFehler, webFehler, dnsNameFehler, dnsWertFehler, domainFehler, kontoFehler, portFehler } from './adressen.js';

export { ipZahl, istIp, maskeLaenge };
// Plan: { knoten: [Gerät], kabel: [{ a: [id, port], b: [id, port] }] }
// Rechner/Notebook: { id, art, name, x, y, nics: [{ ip, maske, mac }], gateway, dns, dhcp, dhcpServer, apps, dateien, eintraege, mail, konto, firewall }
// Router:           { …, nics: [{ ip, maske, mac }, …], gateway, auto, routen: [{ ziel, maske, gateway }], firewall }
//                   Virtuelle Schnittstelle: { ip, maske, mac, ueber: Nummer der echten, vlan }
// Switch:           { id, art, name, x, y, ports, vlan?: { Anschluss: Nummer | 'trunk' } }, ohne Eintrag gilt VLAN 1

export const ARTEN = {
  rechner: { titel: 'Rechner', kurz: 'PC' }, notebook: { titel: 'Notebook', kurz: 'Notebook' },
  switch: { titel: 'Switch', kurz: 'Switch' }, router: { titel: 'Router', kurz: 'Router' },
};
export const APPS = {
  terminal: 'Befehlszeile', browser: 'Webbrowser', webserver: 'Webserver', dns: 'DNS-Server', mailprogramm: 'E-Mail-Programm',
  mailserver: 'E-Mail-Server', dateien: 'Datei-Explorer', firewall: 'Firewall', client: 'Einfacher Client', echo: 'Echo-Server',
};
export const DIENSTE = ['webserver', 'dns', 'mailserver', 'echo'];
export const istRechner = (k) => k.art === 'rechner' || k.art === 'notebook';
const echt = (c) => c.ueber === undefined;
/** Name einer Schnittstelle: „Schnittstelle 1“ oder „Schnittstelle 1, VLAN 10“ */
export const nicName = (k, i) => { const c = k.nics[i], n = echt(c) ? i : c.ueber; return `Schnittstelle ${k.nics.slice(0, n + 1).filter(echt).length}${echt(c) ? '' : `, VLAN ${c.vlan}`}`; };
export const vlanAn = (k, port) => k.vlan?.[port] ?? 1;
export const vlanGut = (n) => Number.isInteger(n) && n > 0 && n < 4095;
/** Zu welchem VLAN gehört ein Rahmen, der hier ankommt? null: wird verworfen, 0: Switch ohne VLANs */
export const vlanEin = (k, port, marke) => { if (!k.vlan) return 0; const v = vlanAn(k, port); return v === 'trunk' ? marke ?? 1 : marke && marke !== v ? null : v; };
/** Markierung beim Verlassen eines Anschlusses. null: Der Rahmen darf hier nicht hinaus. */
export const vlanAus = (k, port, v, marke) => { if (!k.vlan) return { marke }; const a = vlanAn(k, port); return a === 'trunk' ? { marke: v === 1 ? undefined : v } : a === v ? { marke: undefined } : null; };
/** Welche Schnittstelle nimmt einen Rahmen an? −1: keine */
export const nicZu = (g, port, marke) => (marke ? g.nics.findIndex((c) => c.ueber === port && c.vlan === marke) : g.nics[port] && echt(g.nics[port]) ? port : -1);
export const portZahl = (k) => (k.art === 'switch' ? k.ports ?? 8 : k.nics.length);

// ---------------------------------------------------------------- Adressen
export const ipText = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
export const netzVon = (ip, maske) => (ipZahl(ip) & ipZahl(maske)) >>> 0;
export const imNetz = (ip, netz, maske) => istIp(ip) && istIp(netz) && maskeLaenge(maske) !== null && netzVon(ip, maske) === netzVon(netz, maske);
const rundruf = (ip, maske) => (netzVon(ip, maske) | ~ipZahl(maske)) >>> 0;
/** Beschriftung eines Geräts. Rechner aus Filius können ihre IP-Adresse als Namen tragen, dann ist es immer die jetzige. */
export const nameVon = (k, ip = k.dhcp ? '' : k.nics?.[0]?.ip) => (k.ipName && istIp(ip) && ip !== '0.0.0.0' ? ip : k.name);
/** Die nächste Adresse 192.168.x.1, die im Plan noch niemand hat (für neue Router-Schnittstellen). */
export function freieAdresse(plan, auch = []) { const da = new Set([...auch, ...plan.knoten.flatMap((q) => (q.nics ?? []).map((c) => c.ip))]); let i = 0; while (da.has(`192.168.${i}.1`)) i++; return `192.168.${i}.1`; }
const sauber = (s) => String(s ?? '').trim().toLowerCase().replace(/\.$/, '');
const knapp = (s) => sauber(s).replace(/\s+/g, '');
/** Ist name nur die Beschriftung eines Geräts (und steht in keinem DNS-Server)? Dann der Satz dazu, sonst ''. */
export function nurBeschriftung(plan, name) {
  const n = knapp(name);
  if (!n || n.includes('.') || plan.knoten.some((k) => (k.eintraege ?? []).some((e) => knapp(e.name) === n))) return '';
  const k = plan.knoten.find((q) => knapp(q.name) === n);
  if (!k) return '';
  return k.art === 'switch' ? `„${k.name}“ ist ein Switch: Er leitet nur weiter und hat keine IP-Adresse.` : `„${k.name}“ ist nur die Beschriftung im Netzplan, kein Name, den das Netz kennt. Nimm die IP-Adresse (sie steht unter dem Gerät).`;
}

/** Warum eine Firewall-Regel auf kein Paket passen kann. null: Sie ist in Ordnung. feld: das Feld der Regel */
export function regelFehler(r) {
  const f = (feld, text) => ({ feld, text });
  const alle = (x) => /^(\*|alle?|any|egal)$/i.test(x);
  for (const [adr, maske, wer] of [['quelle', 'qmaske', 'Quelle'], ['ziel', 'zmaske', 'Ziel']]) {
    if (!r[adr]) continue;
    if (alle(r[adr])) return f(adr, `${wer}: Lass das Feld leer, wenn die Regel für alle gilt.`);
    if (!istIp(r[adr])) return f(adr, `${wer}: ${ipFehler(r[adr])}`);
    if (r[maske] && maskeLaenge(r[maske]) === null) return f(maske, `${wer}: ${maskeFehler(r[maske])}`);
  }
  if (r.port && alle(r.port)) return f('port', 'Zielport: Lass das Feld leer, wenn die Regel für alle Ports gilt.');
  if (r.port && portFehler(String(r.port))) return f('port', portFehler(String(r.port)));
  if (r.port && r.protokoll === 'ICMP') return f('port', 'ICMP (ping) kennt keine Ports. Lass das Feld Port leer.');
  return null;
}

const ALLE = 'FF:FF:FF:FF:FF:FF';
export function neueMac() { return ['02', ...Array.from({ length: 5 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase())].join(':'); }

const STARTSEITE = (name) => `<!DOCTYPE html>\n<html>\n<head>\n  <title>Startseite</title>\n</head>\n<body style="background-color: #e9f5ec">\n  <h1>Willkommen!</h1>\n  <p>Diese Seite kommt vom Webserver auf ${name}.</p>\n</body>\n</html>\n`;

/** Neues Gerät mit sinnvollen Vorgaben (Adressen wie in Filius). */
export function neuesGeraet(plan, art, x, y) {
  let n = 1;
  const id = () => art[0] + n;
  while (plan.knoten.some((k) => k.id === id())) n++;
  let nr = 1;
  while (plan.knoten.some((k) => k.name === `${ARTEN[art].kurz} ${nr}`)) nr++;
  const k = { id: id(), art, name: `${ARTEN[art].kurz} ${nr}`, x, y };
  if (art === 'switch') return { ...k, ports: 8 };
  if (art === 'router') { const erste = freieAdresse(plan); return { ...k, nics: [erste, freieAdresse(plan, [erste])].map((ip) => ({ ip, maske: '255.255.255.0', mac: neueMac() })), gateway: '', auto: true, routen: [] }; }
  const da = new Set(plan.knoten.flatMap((q) => (q.nics ?? []).map((c) => c.ip)));
  let h = 10;
  while (da.has(`192.168.0.${h}`)) h++;
  return { ...k, nics: [{ ip: `192.168.0.${h}`, maske: '255.255.255.0', mac: neueMac() }], gateway: '', dns: '', dhcp: false, apps: { terminal: {} }, dateien: {} };
}
/** App installieren und ihre Daten anlegen. */
export function installiere(k, app) {
  k.apps[app] ??= DIENSTE.includes(app) ? { aktiv: true } : {};
  if (app === 'webserver') k.dateien['index.html'] ??= STARTSEITE(k.name);
  if (app === 'dns') k.eintraege ??= [];
  if (app === 'mailserver') k.mail ??= { domain: 'schule.local', konten: [] };
  if (app === 'mailprogramm') k.konto ??= { adresse: '', smtp: '', pop3: '', benutzer: '', passwort: '', eingang: [], gesendet: [] };
  if (app === 'firewall') k.firewall ??= { aktiv: true, standard: 'verwerfen', regeln: [] };
}

/** Auffälligkeiten im Plan, die man leicht übersieht. */
export function hinweise(plan) {
  const out = [], ips = new Map(), macs = new Map();
  for (const k of plan.knoten) for (const [i, c] of (k.nics ?? []).entries()) {
    const wo = nameVon(k) + (k.nics.length > 1 ? ` (${nicName(k, i)})` : '');
    if (k.dhcp || (!c.ip && k.nics.some((x) => x.ueber === i))) continue;
    if (!echt(c) && !vlanGut(c.vlan)) out.push({ id: k.id, text: `${wo}: Eine VLAN-Nummer liegt zwischen 1 und 4094.` });
    if (!istIp(c.ip)) out.push({ id: k.id, text: `${wo}: ${ipFehler(c.ip, 'Die IP-Adresse fehlt.')}` });
    else if (maskeLaenge(c.maske) === null) out.push({ id: k.id, text: `${wo}: ${maskeFehler(c.maske, 'Die Subnetzmaske fehlt.')}` });
    else if (c.ip !== '0.0.0.0') { if (ips.has(c.ip)) out.push({ id: k.id, text: `${c.ip} ist doppelt vergeben: ${ips.get(c.ip)} und ${wo}.` }); ips.set(c.ip, wo); }
    macs.set(c.mac, wo);
  }
  for (const c of plan.kabel) for (const [a, b] of [[c.a, c.b], [c.b, c.a]]) {
    const [s, z] = [a, b].map(([id]) => plan.knoten.find((k) => k.id === id)); if (!s || !z) continue; const v = s.vlan && vlanAn(s, a[1]), wo = `${s.name}, Anschluss ${a[1] + 1}`;
    if (v && v !== 'trunk' && !vlanGut(v)) out.push({ id: s.id, text: `${wo}: Eine VLAN-Nummer liegt zwischen 1 und 4094.` });
    if (v === 'trunk' && istRechner(z)) out.push({ id: s.id, text: `${wo}: ${z.name} ist ein Rechner und braucht einen Anschluss mit einer VLAN-Nummer, keinen Trunk.` });
    if (v && z.vlan && a === c.a) { const w = vlanAn(z, b[1]); if (v !== w && (v === 'trunk' || w === 'trunk')) out.push({ id: s.id, text: `Zwischen ${s.name} und ${z.name} ist nur ein Ende als Trunk eingestellt.` }); else if (v !== w) out.push({ id: s.id, text: `Zwischen ${s.name} und ${z.name} treffen VLAN ${v} und VLAN ${w} aufeinander.` }); }
    if (v && v !== 'trunk' && z.nics?.some((x) => x.ueber === b[1])) out.push({ id: s.id, text: `${wo}: ${z.name} hat hier VLAN-Schnittstellen. Dafür muss der Anschluss ein Trunk sein.` });
  }
  for (const k of plan.knoten) if (k.gateway && !k.dhcp) {
    if (!istIp(k.gateway)) out.push({ id: k.id, text: `${nameVon(k)}: Standard-Gateway: ${ipFehler(k.gateway)}` });
    // Ob es im Subnetz liegt, lässt sich erst sagen, wenn die eigene Adresse stimmt.
    else if (k.gateway !== '0.0.0.0' && k.nics.some((c) => istIp(c.ip) && maskeLaenge(c.maske) !== null) && !k.nics.some((c) => imNetz(k.gateway, c.ip, c.maske))) out.push({ id: k.id, text: k.art === 'router' ? `${nameVon(k)}: Das Standard-Gateway ${k.gateway} liegt in keinem angeschlossenen Subnetz.` : `${nameVon(k)}: IP-Adresse ${k.nics[0].ip} und Standard-Gateway ${k.gateway} liegen nicht im selben Subnetz.` });
  }
  return out;
}

/** Weitere Hinweise nur für die freie Arbeit; „Prüfen“ wertet sie nicht. aktion: auch fehlende Kabel nennen. */
export function tipps(plan, aktion = false) {
  const out = [], sag = (k, text) => out.push({ id: k.id, text: `${nameVon(k)}: ${text}` });
  const router = plan.knoten.filter((k) => k.art === 'router').flatMap((k) => k.nics.map((c) => c.ip));
  if (!aktion) for (const k of plan.knoten) eingaben(k, sag);
  for (const k of plan.knoten) {
    if (!istRechner(k)) continue;
    if (aktion) { if (!plan.kabel.some((c) => c.a[0] === k.id || c.b[0] === k.id)) sag(k, 'Es ist mit keinem Kabel verbunden.'); continue; }
    if (k.dhcp) continue;
    const c = k.nics[0], n = maskeLaenge(c.maske);
    if (istIp(c.ip) && n !== null && n > 0 && n < 31) {
      if (ipZahl(c.ip) === netzVon(c.ip, c.maske)) sag(k, `${c.ip} ist die Netzadresse des Subnetzes, die darf kein Gerät bekommen.`);
      if (ipZahl(c.ip) === rundruf(c.ip, c.maske)) sag(k, `${c.ip} ist die Broadcastadresse des Subnetzes, die darf kein Gerät bekommen.`);
    }
    if (istIp(k.gateway) && k.gateway !== '0.0.0.0' && imNetz(k.gateway, c.ip, c.maske) && !router.includes(k.gateway)) sag(k, `Kein Router hat die Adresse ${k.gateway}, die als Standard-Gateway eingetragen ist.`);
  }
  return out;
}

/** Eingaben in den Fenstern eines Geräts, die nichts bewirken können */
function eingaben(k, sag) {
  if (k.art === 'router') {
    (k.routen ?? []).forEach((r, i) => { const x = (r.ziel || r.gateway) && routenFehler(k, r); if (x && !x.harmlos) sag(k, `Zeile ${i + 1} der Routingtabelle wird nicht benutzt. ${x.text}`); });
    k.nics.forEach((c, i) => { if (!echt(c) && k.nics.findIndex((x) => x.ueber === c.ueber && x.vlan === c.vlan) < i) sag(k, `Für VLAN ${c.vlan} gibt es an ${nicName(k, c.ueber)} zwei virtuelle Schnittstellen. Benutzt wird nur eine.`); });
  }
  const f = k.firewall;
  if (f && (k.art === 'router' || k.apps?.firewall) && f.regeln?.length) {
    if (!f.aktiv) sag(k, 'Die Firewall ist ausgeschaltet, ihre Regeln wirken nicht.');
    f.regeln.forEach((r, i) => { const x = regelFehler(r); if (x) sag(k, `Firewall-Regel ${i + 1} passt nie. ${x.text}`); });
  }
  if (!istRechner(k)) return;
  if (!k.dhcp && k.dns && !istIp(k.dns)) sag(k, `DNS-Server: Hier gehört eine IP-Adresse hin, „${k.dns}“ ist keine.`);
  const d = k.dhcpServer, c = k.nics[0];
  if (d?.aktiv && !k.dhcp && istIp(c.ip) && maskeLaenge(c.maske) !== null && istIp(d.von) && istIp(d.bis) && !(imNetz(d.von, c.ip, c.maske) && imNetz(d.bis, c.ip, c.maske))) sag(k, `Der DHCP-Server verteilt ${d.von} bis ${d.bis}. Das liegt nicht in seinem eigenen Subnetz.`);
  if (k.apps?.dns) (k.eintraege ?? []).forEach((e, i) => { const t = dnsNameFehler(e) || dnsWertFehler(e); if (t) sag(k, `DNS-Eintrag ${i + 1}: ${t}`); });
  if (k.apps?.mailserver && k.mail) {
    if (domainFehler(String(k.mail.domain ?? ''))) sag(k, `E-Mail-Server, Domain: ${domainFehler(String(k.mail.domain ?? ''))}`);
    for (const x of k.mail.konten ?? []) if (kontoFehler(String(x.name))) sag(k, `E-Mail-Server, Konto „${x.name}“: ${kontoFehler(String(x.name))}`);
  }
}

/** Warum eine von Hand eingetragene Route nicht benutzt werden kann. null: alles in Ordnung */
export function routenFehler(k, r) {
  const f = (feld, text) => ({ feld, text });
  if (!r.ziel) return f('ziel', 'Das Zielnetz fehlt noch.');
  if (!istIp(r.ziel)) return f('ziel', `Das Zielnetz ist keine gültige IP-Adresse. ${ipGrund(r.ziel)}`);
  if (maskeLaenge(r.maske) === null) return f('maske', maskeFehler(r.maske, 'Die Subnetzmaske fehlt noch.'));
  if (!r.gateway) return f('gateway', 'Das nächste Gateway fehlt noch.');
  if (!istIp(r.gateway)) return f('gateway', `Das Gateway ist keine gültige IP-Adresse. ${ipGrund(r.gateway)}`);
  const direkt = k.nics.some((c) => c.ip !== '0.0.0.0' && imNetz(r.ziel, c.ip, c.maske) && maskeLaenge(r.maske) === maskeLaenge(c.maske));
  if (direkt && k.nics.some((c) => c.ip === r.gateway)) return { ...f('gateway', 'Dieses Netz ist direkt angeschlossen, der Router kennt es schon. Die Zeile braucht es nicht.'), harmlos: true };
  if (k.nics.some((c) => c.ip === r.gateway)) return f('gateway', 'Das ist eine Adresse dieses Routers. Als Gateway gehört der Nachbarrouter hierher.');
  if (!k.nics.some((c) => c.ip !== '0.0.0.0' && imNetz(r.gateway, c.ip, c.maske))) return f('gateway', 'Das Gateway liegt in keinem angeschlossenen Subnetz.');
  return null;
}

const kurz = (s, n = 70) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

// ---------------------------------------------------------------- Simulation
export class Netz {
  constructor(plan, { beiRahmen = null, beiAenderung = null } = {}) {
    this.plan = plan;
    this.beiRahmen = beiRahmen;
    this.beiAenderung = beiAenderung;
    this.jetzt = 0;
    this.warten = [];
    this.nr = 0;
    this.lfd = 0;
    this.hopZeit = 100;
    this.version = 0;
    this.geraete = new Map();
    for (const k of plan.knoten) this.geraete.set(k.id, this.neuesLaufgeraet(k));
    this.kabelNeu();
  }

  neuesLaufgeraet(k) {
    return {
      k, id: k.id, nics: (k.nics ?? []).map((c) => (k.dhcp ? { ...c, ip: '0.0.0.0', maske: '255.255.255.0' } : { ...c })),
      gateway: k.dhcp ? '' : k.gateway ?? '', dns: k.dhcp ? '' : k.dns ?? '', arp: new Map(), arpWartet: new Map(), sat: new Map(), gesehen: new Set(),
      log: (k.nics ?? []).map(() => []), udp: new Map(), lauscht: new Map(), tcp: new Map(), port: 49152, icmp: new Map(), icmpNr: 1, verbunden: new Set(), leihen: new Map(), dienstlog: {}, dhcpStatus: '',
    };
  }
  geraet(id) { return this.geraete.get(id); }
  /** Ein Rechner ohne brauchbare Adresse kann nichts senden: der Satz dazu, sonst ''. ziel: an sich selbst geht es trotzdem. */
  ohneAdresse(g, ziel = '') {
    if (!istRechner(g.k) || /^(localhost$|127\.)/i.test(ziel) || (ziel && ziel !== '0.0.0.0' && g.nics.some((x) => x.ip === ziel))) return '';
    const c = g.nics[0], wer = nameVon(g.k, c.ip), nichts = 'kann deshalb nichts senden';
    if (g.k.dhcp) {
      if (c.ip === '0.0.0.0') return g.dhcpStatus === 'fehler' ? `${wer} hat vom DHCP-Server keine IP-Adresse bekommen und ${nichts}. Der Befehl dhcp fragt noch einmal. Kommt wieder nichts, prüfe die Kabel und den DHCP-Server: Läuft er, und hat er noch eine Adresse frei?` : `${wer} wartet noch auf seine IP-Adresse vom DHCP-Server. Versuch es gleich noch einmal.`;
      const falsch = !istIp(c.ip) ? `eine ungültige IP-Adresse („${c.ip}“)` : maskeLaenge(c.maske) === null ? `eine ungültige Subnetzmaske („${c.maske}“)` : '';
      return falsch ? `${wer} hat vom DHCP-Server ${falsch} bekommen und ${nichts}. Prüfe die Einstellungen beim DHCP-Server.` : '';
    }
    if (!istIp(c.ip)) return c.ip ? `${wer} hat keine gültige IP-Adresse („${c.ip}“) und ${nichts}. Ändere sie im Entwurf.` : `${wer} hat keine IP-Adresse und ${nichts}. Trage sie im Entwurf ein.`;
    return maskeLaenge(c.maske) === null ? `${wer} hat keine gültige Subnetzmaske („${c.maske}“) und ${nichts}. Ändere sie im Entwurf.` : '';
  }
  nachName(n) { const l = [...this.geraete.values()]; return l.find((g) => g.nics.some((c) => c.ip === n)) ?? l.find((g) => g.k.name === n); }

  // ---- Zeit
  plane(ms, f) {
    const e = { t: this.jetzt + ms, n: this.nr++, f };
    let i = this.warten.length;
    while (i > 0 && (this.warten[i - 1].t > e.t || (this.warten[i - 1].t === e.t && this.warten[i - 1].n > e.n))) i--;
    this.warten.splice(i, 0, e);
    return e;
  }
  schlaf(ms) { return new Promise((r) => this.plane(ms, r)); }
  /** Alle Ereignisse bis zur Zeit t ausführen. */
  bis(t) { while (this.warten.length && this.warten[0].t <= t) { const e = this.warten.shift(); this.jetzt = e.t; e.f(); } this.jetzt = Math.max(this.jetzt, t); }
  /** Schnelldurchlauf, bis das Versprechen erfüllt ist (Tests und Prüfen). */
  async laeuft(p) {
    let fertig = false;
    p = Promise.resolve(p).finally(() => { fertig = true; });
    p.catch(() => {});
    const pause = typeof setImmediate === 'function' ? () => new Promise((r) => setImmediate(r)) : () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
    for (let i = 0; i < 200000; i++) {
      await pause();
      if (fertig) return p;
      if (this.warten.length) this.bis(this.warten[0].t); else throw new Error('Die Simulation wartet auf etwas, das nie passiert.');
    }
    throw new Error('Die Simulation wird nicht fertig.');
  }
  mitFrist(p, ms, sonst = null) { return Promise.race([p, this.schlaf(ms).then(() => sonst)]); }

  /** Dienste starten und Adressen per DHCP holen. */
  start() {
    let i = 0;
    for (const g of this.geraete.values()) {
      if (!istRechner(g.k)) continue;
      if (g.k.dhcpServer?.aktiv) this.dhcpServer(g);
      for (const d of DIENSTE) if (g.k.apps?.[d]?.aktiv) this.starteDienst(g, d);
      if (g.k.dhcp) this.plane(100 + 40 * i++, () => this.dhcpHolen(g));
    }
  }
  starteDienst(g, d) { ({ webserver: () => this.webserver(g), dns: () => this.dnsServer(g), mailserver: () => this.mailserver(g), echo: () => this.echo(g) })[d]?.(); }
  stoppeDienst(g, d) { for (const p of { webserver: [80], mailserver: [25, 110], echo: [55555] }[d] ?? []) g.lauscht.delete(p); if (d === 'dns') g.udp.delete(53); }
  notiz(g, dienst, text) { (g.dienstlog[dienst] ??= []).push({ zeit: this.jetzt, text }); this.beiAenderung?.(g); }

  // ---- Netzzugang
  kabelNeu() {
    this.steckt = new Map();
    for (const c of this.plan.kabel) { this.steckt.set(c.a.join(':'), { ziel: c.b, kabel: c }); this.steckt.set(c.b.join(':'), { ziel: c.a, kabel: c }); }
    this.version++;
    for (const g of this.geraete.values()) g.sat.clear();
  }
  aufKabel(g, port, rahmen) {
    const s = this.steckt.get(g.id + ':' + port);
    if (!s) return;
    this.beiRahmen?.({ kabel: s.kabel, von: g.id, rahmen, dauer: this.hopZeit });
    this.plane(this.hopZeit, () => { if (this.steckt.get(g.id + ':' + port)?.kabel === s.kabel) this.ankunft(this.geraete.get(s.ziel[0]), s.ziel[1], rahmen); });
  }
  sendeRahmen(g, nic, nach, typ, inhalt) {
    const c = g.nics[nic], r = { id: ++this.nr, von: c.mac, nach, typ, inhalt, vlan: c.vlan };
    this.protokolliere(g, nic, r, 'aus');
    this.aufKabel(g, c.ueber ?? nic, r);
  }
  ankunft(g, port, r) {
    if (!g) return;
    if (g.k.art === 'switch') {
      const v = vlanEin(g.k, port, r.vlan), nr = r.id + '|' + v;
      if (v === null || g.gesehen.has(nr)) return; // schon weitergeleitet: verhindert endloses Kreisen in Schleifen
      g.gesehen.add(nr);
      if (g.gesehen.size > 500) g.gesehen.delete(g.gesehen.values().next().value);
      const eintrag = (mac) => (v ? v + '|' : '') + mac, hinaus = (p) => { const a = p !== port && vlanAus(g.k, p, v, r.vlan); if (a) this.aufKabel(g, p, a.marke === r.vlan ? r : { ...r, vlan: a.marke }); };
      g.sat.set(eintrag(r.von), { mac: r.von, port, vlan: v, zeit: this.jetzt });
      const z = g.sat.get(eintrag(r.nach));
      if (z && r.nach !== ALLE) hinaus(z.port); else for (let p = 0; p < portZahl(g.k); p++) hinaus(p);
      this.beiAenderung?.(g);
      return;
    }
    port = nicZu(g, port, r.vlan);
    const c = g.nics[port];
    if (!c || (r.nach !== ALLE && r.nach !== c.mac)) return;
    this.protokolliere(g, port, r, 'ein');
    if (r.typ === 'ARP') this.arpEmpfang(g, port, r.inhalt); else this.ipEmpfang(g, port, r.inhalt);
  }
  protokolliere(g, nic, r, richtung) {
    g.log[nic] ??= [];
    g.log[nic].push({ nr: g.log[nic].length + 1, lfd: ++this.lfd, zeit: this.jetzt, richtung, vlan: r.vlan, ...beschreibe(r) });
    if (g.log[nic].length > 600) g.log[nic].shift();
    this.beiAenderung?.(g);
  }

  // ---- ARP
  arpEmpfang(g, nic, a) {
    const ich = g.nics[nic].ip;
    if (a.vonIp !== '0.0.0.0' && (a.zielIp === ich || g.arp.has(a.vonIp) || a.art === 'Antwort')) {
      g.arp.set(a.vonIp, { mac: a.vonMac, nic });
      g.arpWartet.get(a.vonIp)?.(a.vonMac);
    }
    if (a.art === 'Anfrage' && a.zielIp === ich) this.sendeRahmen(g, nic, a.vonMac, 'ARP', { art: 'Antwort', vonIp: ich, vonMac: g.nics[nic].mac, zielIp: a.vonIp, zielMac: a.vonMac });
  }
  async arp(g, nic, ip) {
    const e = g.arp.get(ip);
    if (e) return e.mac;
    const key = nic + '|' + ip;
    g.arpLaeuft ??= new Map();
    if (!g.arpLaeuft.has(key)) {
      const p = (async () => {
        const antwort = new Promise((r) => g.arpWartet.set(ip, r));
        for (let i = 0; i < 2; i++) {
          this.sendeRahmen(g, nic, ALLE, 'ARP', { art: 'Anfrage', vonIp: g.nics[nic].ip, vonMac: g.nics[nic].mac, zielIp: ip, zielMac: '' });
          const m = await this.mitFrist(antwort, 20 * this.hopZeit);
          if (m) return m;
        }
        return null;
      })().finally(() => { g.arpWartet.delete(ip); g.arpLaeuft.delete(key); });
      g.arpLaeuft.set(key, p);
    }
    return g.arpLaeuft.get(key);
  }

  // ---- IP
  /** Weiterleitungstabelle eines Geräts: [{ ziel, maske, gateway, nic, art }] */
  tabelle(g) {
    const t = [];
    g.nics.forEach((c, nic) => { if (istIp(c.ip) && c.ip !== '0.0.0.0' && maskeLaenge(c.maske) !== null) t.push({ ziel: ipText(netzVon(c.ip, c.maske)), maske: c.maske, gateway: c.ip, nic, direkt: true, art: 'direkt' }); });
    const ueber = (gw) => g.nics.findIndex((c) => c.ip !== '0.0.0.0' && imNetz(gw, c.ip, c.maske));
    if (g.k.art === 'router') {
      for (const r of g.k.routen ?? []) { const nic = ueber(r.gateway); if (istIp(r.ziel) && maskeLaenge(r.maske) !== null && nic >= 0) t.push({ ziel: r.ziel, maske: r.maske, gateway: r.gateway, nic, art: 'manuell' }); }
      if (g.k.auto) for (const r of this.autoRouten(g)) if (!t.some((x) => x.ziel === r.ziel && x.maske === r.maske)) t.push(r);
    }
    if (istIp(g.gateway) && g.gateway !== '0.0.0.0') { const nic = ueber(g.gateway); if (nic >= 0) t.push({ ziel: '0.0.0.0', maske: '0.0.0.0', gateway: g.gateway, nic, art: 'Standard' }); }
    return t;
  }
  weg(g, ziel) {
    let best = null;
    for (const r of this.tabelle(g)) if (imNetz(ziel, r.ziel, r.maske) && (!best || maskeLaenge(r.maske) > maskeLaenge(best.maske))) best = r;
    return best && { nic: best.nic, naechster: best.direkt ? ziel : best.gateway };
  }
  /** Wer hängt (über Switches) am selben Netzsegment? */
  segment(id, nic) {
    const c = this.geraete.get(id).nics[nic], out = [], da = new Set(), q = [[id, c.ueber ?? nic, c.vlan]];
    while (q.length) {
      const [i, p, marke] = q.pop(), s = this.steckt.get(i + ':' + p);
      if (!s) continue;
      const [zi, zp] = s.ziel, z = this.geraete.get(zi);
      if (z.k.art !== 'switch') { const n = nicZu(z, zp, marke); if (n >= 0) out.push([z, n]); continue; }
      const v = vlanEin(z.k, zp, marke), nr = `${zi}|${v}|${z.k.vlan ? '' : marke}`;
      if (v === null || da.has(nr)) continue;
      da.add(nr); for (let x = 0; x < portZahl(z.k); x++) { const a = x !== zp && vlanAus(z.k, x, v, marke); if (a) q.push([zi, x, a.marke]); }
    }
    return out;
  }
  /** Automatisches Routing: kürzeste Wege zwischen allen Routern mit automatischem Routing. */
  autoRouten(g) {
    if (g.autoStand?.v === this.version) return g.autoStand.r;
    const nachbarn = (r) => r.nics.flatMap((c, nic) => this.segment(r.id, nic).filter(([z, zp]) => z !== r && z.k.art === 'router' && z.k.auto && imNetz(z.nics[zp].ip, c.ip, c.maske)).map(([z, zp]) => ({ z, ip: z.nics[zp].ip, nic })));
    const da = new Set([g.id]), out = [], q = nachbarn(g).map((n) => ({ ...n, metrik: 1 }));
    while (q.length) {
      const { z, ip, nic, metrik } = q.shift();
      if (da.has(z.id)) continue;
      da.add(z.id);
      const netze = [...z.nics.filter((c, i) => c.ip !== '0.0.0.0' && this.steckt.has(z.id + ':' + (c.ueber ?? i))).map((c) => [ipText(netzVon(c.ip, c.maske)), c.maske]), ...(z.k.routen ?? []).filter((r) => !routenFehler(z.k, r)).map((r) => [r.ziel, r.maske])];
      for (const [ziel, maske] of netze) if (!out.some((r) => r.ziel === ziel && r.maske === maske)) out.push({ ziel, maske, gateway: ip, nic, metrik, art: 'automatisch' });
      for (const n of nachbarn(z)) q.push({ z: n.z, ip, nic, metrik: metrik + 1 });
    }
    g.autoStand = { v: this.version, r: out };
    return out;
  }

  /** IP-Paket abschicken. Ergebnis: true oder ein Grund, warum es nicht ging. */
  async sendeIp(g, p) {
    p.ttl ??= 64;
    if (p.ziel === '127.0.0.1' || g.nics.some((c) => c.ip === p.ziel && c.ip !== '0.0.0.0')) { p.quelle ??= p.ziel; this.plane(1, () => this.fuerMich(g, 0, p)); return true; }
    if (p.ziel === '255.255.255.255') { p.quelle ??= g.nics[0].ip; this.sendeRahmen(g, p.nic ?? 0, ALLE, 'IP', p); return true; }
    const w = this.weg(g, p.ziel);
    if (!w) return 'Zielnetz nicht erreichbar';
    const c = g.nics[w.nic];
    p.quelle ??= c.ip;
    if (w.naechster === p.ziel && ipZahl(p.ziel) === rundruf(c.ip, c.maske) && maskeLaenge(c.maske) < 31) { this.sendeRahmen(g, w.nic, ALLE, 'IP', p); return true; }
    const mac = await this.arp(g, w.nic, w.naechster);
    if (!mac) return 'Zielhost nicht erreichbar';
    this.sendeRahmen(g, w.nic, mac, 'IP', p);
    return true;
  }
  ipEmpfang(g, nic, p) {
    const c = g.nics[nic];
    const mein = p.ziel === '255.255.255.255' || g.nics.some((x) => x.ip === p.ziel) || (istIp(c.ip) && c.ip !== '0.0.0.0' && ipZahl(p.ziel) === rundruf(c.ip, c.maske));
    if (!this.firewallErlaubt(g, p, mein)) return;
    if (mein) { this.fuerMich(g, nic, p); return; }
    if (g.k.art !== 'router') return;
    if (p.ttl <= 1) { this.icmpFehler(g, nic, p, 11); return; }
    const w = { ...p, ttl: p.ttl - 1 };
    this.sendeIp(g, w).then((r) => { if (r !== true) this.icmpFehler(g, nic, p, 3, r); });
  }
  icmpFehler(g, nic, p, typ, text) {
    if (p.protokoll === 'ICMP' && p.daten.typ !== 8) return;
    this.sendeIp(g, { ziel: p.quelle, quelle: g.nics[nic].ip, protokoll: 'ICMP', daten: { typ, text, id: p.daten.id, nr: p.daten.nr, qport: p.daten.qport, zport: p.daten.zport, urziel: p.ziel } });
  }
  fuerMich(g, nic, p) {
    const d = p.daten;
    if (p.protokoll === 'ICMP') {
      // Eine Broadcastadresse ist nie Absender: Dann antwortet jeder mit seiner eigenen Adresse.
      const c = g.nics[nic], alle = p.ziel === '255.255.255.255' || (istIp(c?.ip) && maskeLaenge(c.maske) !== null && maskeLaenge(c.maske) < 31 && ipZahl(p.ziel) === rundruf(c.ip, c.maske));
      if (d.typ === 8) this.sendeIp(g, { ziel: p.quelle, quelle: alle ? c.ip : p.ziel, protokoll: 'ICMP', daten: { typ: 0, id: d.id, nr: d.nr } });
      else if (d.id !== undefined) g.icmp.get(d.id + ':' + d.nr)?.({ typ: d.typ, von: p.quelle, ttl: p.ttl, text: d.text });
      else if (d.typ === 3) { for (const s of g.tcp.values()) if (s.port === d.qport && s.zport === d.zport) s.abbruch?.(d.text ?? 'Ziel nicht erreichbar'); }
      return;
    }
    if (p.protokoll === 'UDP') { g.udp.get(d.zport)?.(p, nic); return; }
    this.tcpEmpfang(g, p);
  }

  // ---- Firewall (merkt sich erlaubte Verbindungen, Antworten kommen deshalb durch)
  firewallErlaubt(g, p, mein) {
    const f = g.k.firewall;
    // Nach jeder Änderung an den Regeln wird alles neu geprüft, auch schon laufende Verbindungen.
    const regeln = JSON.stringify(f ? [f.aktiv, f.standard, f.regeln] : null);
    if (g.fwStand !== regeln) { g.verbunden.clear(); g.fwStand = regeln; }
    if (!f?.aktiv || (istRechner(g.k) && !g.k.apps?.firewall)) return true;
    const d = p.daten, qp = d.qport ?? d.id ?? 0, zp = d.zport ?? d.id ?? 0;
    if (p.ziel === '255.255.255.255') return true; // DHCP
    if (g.verbunden.has(`${p.protokoll}|${p.ziel}|${zp}|${p.quelle}|${qp}`) || g.verbunden.has(`${p.protokoll}|${p.quelle}|${qp}|${p.ziel}|${zp}`)) return true;
    if (p.protokoll === 'ICMP' && d.typ !== 8) return true;
    if (mein && istRechner(g.k) && (g.udp.has(zp) && zp >= 49152 || (p.protokoll === 'TCP' && !(d.flags.includes('SYN') && !d.flags.includes('ACK'))))) return true; // Antwort auf eigene Anfrage
    const passt = (ip, netz, maske) => !netz || imNetz(ip, netz, maske || '255.255.255.255');
    let aktion = f.standard, nr = 0;
    for (const [i, r] of (f.regeln ?? []).entries()) if (passt(p.quelle, r.quelle, r.qmaske) && passt(p.ziel, r.ziel, r.zmaske) && (!r.protokoll || r.protokoll === '*' || r.protokoll === p.protokoll) && (!r.port || +r.port === zp)) { aktion = r.aktion; nr = i + 1; break; }
    this.notiz(g, 'firewall', `${aktion === 'zulassen' ? 'Zugelassen' : 'Verworfen'}: ${p.quelle} → ${p.ziel} ${p.protokoll}${d.zport ? ' Port ' + d.zport : ''} (${nr ? 'Regel ' + nr : 'Standard'})`);
    if (aktion !== 'zulassen') return false;
    g.verbunden.add(`${p.protokoll}|${p.quelle}|${qp}|${p.ziel}|${zp}`);
    return true;
  }

  // ---- ICMP
  /** Ein Ping. { ok, von, ttl, ms, text } */
  async ping(g, ziel, { ttl = 64, frist = 60 * this.hopZeit } = {}) {
    const id = g.icmpId ??= Math.floor(Math.random() * 60000) + 1, nr = g.icmpNr++, t0 = this.jetzt, key = id + ':' + nr;
    const antwort = new Promise((r) => g.icmp.set(key, r));
    const r = await this.sendeIp(g, { ziel, ttl, protokoll: 'ICMP', daten: { typ: 8, id, nr } });
    if (r !== true) { g.icmp.delete(key); return { ok: false, text: r }; }
    const a = await this.mitFrist(antwort, frist);
    g.icmp.delete(key);
    if (!a) return { ok: false, text: 'Zeitüberschreitung der Anforderung' };
    return { ok: a.typ === 0, typ: a.typ, von: a.von, ttl: a.ttl, ms: Math.round(this.jetzt - t0), text: a.typ === 11 ? 'TTL abgelaufen' : a.text };
  }

  // ---- UDP
  freierPort(g) { return g.port++; }
  sendeUdp(g, ziel, zport, qport, daten, mehr = {}) { return this.sendeIp(g, { ziel, protokoll: 'UDP', daten: { qport, zport, daten }, ...mehr }); }
  async frageUdp(g, ziel, zport, daten, frist = 60 * this.hopZeit) {
    const p = this.freierPort(g);
    const antwort = new Promise((r) => g.udp.set(p, (x) => r(x.daten.daten)));
    const ok = await this.sendeUdp(g, ziel, zport, p, daten);
    const a = ok === true ? await this.mitFrist(antwort, frist) : null;
    g.udp.delete(p);
    return a;
  }

  // ---- TCP (vereinfacht: Verbindungsauf- und -abbau, Folgenummern, jedes Segment wird bestätigt)
  tcpSocket(g, ip, zport, port, eigeneIp) {
    const s = {
      g, ip, zport, port, eigeneIp, seq: Math.floor(Math.random() * 9000) + 1000, ack: 0, zustand: 'ZU', puffer: '', post: [], leser: [], quittung: null, offen: false,
      key: `${port}|${ip}|${zport}`,
      sende: async (text) => {
        for (let i = 0; i < Math.max(1, text.length); i += 1460) {
          if (!s.offen) return false;
          const teil = text.slice(i, i + 1460), bestaetigt = new Promise((r) => { s.quittung = r; });
          this.tcpSegment(s, i + 1460 >= text.length ? 'PSH, ACK' : 'ACK', teil);
          s.seq += teil.length;
          if (!await this.mitFrist(bestaetigt, 80 * this.hopZeit)) { s.zu(); return false; }
        }
        return true;
      },
      /** Nächste Nachricht oder null, wenn die Verbindung zu ist. */
      lies: () => (s.post.length ? Promise.resolve(s.post.shift()) : s.offen ? new Promise((r) => s.leser.push(r)) : Promise.resolve(null)),
      zu: () => { s.offen = false; s.zustand = 'ZU'; g.tcp.delete(s.key); s.quittung?.(false); for (const r of s.leser.splice(0)) r(null); this.beiAenderung?.(g); },
      schliesse: async () => {
        if (!s.offen) return;
        s.offen = false; s.zustand = 'WARTET AUF ENDE';
        const ende = new Promise((r) => { s.ende = r; });
        this.tcpSegment(s, 'FIN, ACK'); s.seq++;
        await this.mitFrist(ende, 60 * this.hopZeit);
        s.zu();
      },
    };
    g.tcp.set(s.key, s);
    return s;
  }
  tcpSegment(s, flags, daten = '') { return this.sendeIp(s.g, { ziel: s.ip, quelle: s.eigeneIp, protokoll: 'TCP', daten: { qport: s.port, zport: s.zport, flags, seq: s.seq, ack: s.ack, daten, proto: s.proto } }); }
  /** Verbindung aufbauen: Socket oder { fehler } */
  async verbinde(g, ip, zport) {
    const s = this.tcpSocket(g, ip, zport, this.freierPort(g));
    s.zustand = 'SYN GESENDET';
    const auf = new Promise((r) => { s.auf = r; s.abbruch = (t) => r(t); });
    const ok = await this.tcpSegment(s, 'SYN');
    const e = ok === true ? await this.mitFrist(auf, 80 * this.hopZeit, 'Zeitüberschreitung') : ok;
    if (e === true) return s;
    s.zu();
    return { fehler: e };
  }
  lausche(g, port, bedienen) { g.lauscht.set(port, bedienen); }
  tcpEmpfang(g, p) {
    const d = p.daten, f = d.flags, s = g.tcp.get(`${d.zport}|${p.quelle}|${d.qport}`);
    if (!s) {
      if (f === 'SYN' && g.lauscht.has(d.zport)) {
        const n = this.tcpSocket(g, p.quelle, d.qport, d.zport, p.ziel);
        n.ack = d.seq + 1; n.zustand = 'SYN EMPFANGEN'; n.proto = d.proto;
        this.tcpSegment(n, 'SYN, ACK'); n.seq++;
      } else if (!f.includes('RST') && !(f === 'ACK')) this.sendeIp(g, { ziel: p.quelle, quelle: p.ziel, protokoll: 'TCP', daten: { qport: d.zport, zport: d.qport, flags: 'RST, ACK', seq: 0, ack: d.seq + 1, daten: '' } });
      return;
    }
    if (f.includes('RST')) { s.auf?.('Verbindung abgelehnt (auf dem Port läuft kein Dienst)'); s.zu(); return; }
    if (f === 'SYN, ACK') { s.eigeneIp = p.ziel; s.seq++; s.ack = d.seq + 1; s.offen = true; s.zustand = 'VERBUNDEN'; this.tcpSegment(s, 'ACK'); s.auf?.(true); this.beiAenderung?.(g); return; }
    if (s.zustand === 'SYN EMPFANGEN' && f.includes('ACK')) { s.offen = true; s.zustand = 'VERBUNDEN'; this.beiAenderung?.(g); g.lauscht.get(s.port)?.(s); }
    if (f.includes('FIN')) {
      s.ack = d.seq + 1;
      if (s.zustand === 'WARTET AUF ENDE') { this.tcpSegment(s, 'ACK'); s.ende?.(); } else { s.offen = false; this.tcpSegment(s, 'FIN, ACK'); s.seq++; s.zustand = 'LETZTES ACK'; for (const r of s.leser.splice(0)) r(null); this.plane(60 * this.hopZeit, () => { if (g.tcp.get(s.key) === s) s.zu(); }); }
      return;
    }
    if (d.daten || f.includes('PSH')) {
      s.ack = d.seq + d.daten.length;
      s.puffer += d.daten;
      this.tcpSegment(s, 'ACK');
      if (f.includes('PSH')) { const t = s.puffer; s.puffer = ''; const l = s.leser.shift(); if (l) l(t); else s.post.push(t); }
      return;
    }
    if (s.zustand === 'LETZTES ACK') { s.zu(); return; }
    s.quittung?.(true);
  }

  // ---- DHCP
  dhcpServer(g) {
    const c = g.k.dhcpServer;
    g.udp.set(67, (p) => {
      const m = p.daten.daten, c2 = g.nics[0];
      const antworte = (x) => this.sendeUdp(g, '255.255.255.255', 68, 67, { dhcp: true, ...x, maske: c2.maske, gateway: c.gateway || '0.0.0.0', dns: c.dns || '0.0.0.0', server: c2.ip });
      if (m.art === 'DISCOVER') {
        let ip = (c.fest ?? []).find((x) => x.mac.toUpperCase() === m.mac)?.ip ?? [...g.leihen].find(([, mac]) => mac === m.mac)?.[0];
        for (let n = ipZahl(c.von); !ip && n !== null && n <= ipZahl(c.bis); n++) { const t = ipText(n); if (!g.leihen.has(t) && t !== c2.ip && !(c.fest ?? []).some((x) => x.ip === t)) ip = t; }
        if (!ip) { const leer = ipZahl(c.von) === null || ipZahl(c.bis) === null || ipZahl(c.von) > ipZahl(c.bis); this.notiz(g, 'dhcp', leer ? `Anfrage von ${m.mac}: Der Adressbereich ${c.von} bis ${c.bis} ist ungültig` : `Anfrage von ${m.mac}: keine freie Adresse mehr`); return; }
        g.leihen.set(ip, m.mac);
        antworte({ art: 'OFFER', mac: m.mac, ip });
      } else if (m.art === 'REQUEST' && m.server === c2.ip) {
        const ok = g.leihen.get(m.ip) === m.mac;
        if (ok) this.notiz(g, 'dhcp', `${m.ip} vergeben an ${m.mac}`);
        antworte({ art: ok ? 'ACK' : 'NACK', mac: m.mac, ip: m.ip });
      } else if (m.art === 'REQUEST') for (const [ip, mac] of g.leihen) if (mac === m.mac) g.leihen.delete(ip); // Client hat einen anderen Server gewählt
    });
  }
  async dhcpHolen(g) {
    const c = g.nics[0], mac = c.mac;
    Object.assign(c, { ip: '0.0.0.0', maske: '255.255.255.0' });
    g.gateway = g.dns = '';
    g.dhcpStatus = 'sucht';
    let gib;
    const post = [];
    g.udp.set(68, (p) => { const m = p.daten.daten; if (m.mac === mac) { post.push(m); gib?.(); } });
    const warte = async (arten) => { for (let i = 0; i < 6; i++) { const j = post.findIndex((m) => arten.includes(m.art)); if (j >= 0) return post.splice(j, 1)[0]; if (await this.mitFrist(new Promise((r) => { gib = () => r(true); }), 40 * this.hopZeit) !== true) return null; } return null; };
    for (let versuch = 0; versuch < 2; versuch++) {
      await this.sendeUdp(g, '255.255.255.255', 67, 68, { dhcp: true, art: 'DISCOVER', mac }, { quelle: '0.0.0.0' });
      const o = await warte(['OFFER']);
      if (!o) continue;
      await this.sendeUdp(g, '255.255.255.255', 67, 68, { dhcp: true, art: 'REQUEST', mac, ip: o.ip, server: o.server }, { quelle: '0.0.0.0' });
      const a = await warte(['ACK', 'NACK']);
      if (a?.art !== 'ACK') continue;
      Object.assign(c, { ip: a.ip, maske: a.maske });
      g.gateway = a.gateway === '0.0.0.0' ? '' : a.gateway; g.dns = a.dns === '0.0.0.0' ? '' : a.dns;
      g.dhcpStatus = 'ok'; g.udp.delete(68);
      this.beiAenderung?.(g);
      return true;
    }
    g.dhcpStatus = 'fehler'; g.udp.delete(68);
    this.beiAenderung?.(g);
    return false;
  }

  // ---- DNS
  dnsServer(g) {
    g.udp.set(53, async (p) => {
      const f = p.daten.daten, name = f.name.toLowerCase();
      const eintraege = g.k.eintraege ?? [], sauber = (s) => String(s).trim().toLowerCase().replace(/\.$/, '');
      let e = eintraege.find((x) => x.typ === f.typ && sauber(x.name) === name), wert = e?.wert.trim().replace(/\.$/, '');
      if (!e) {
        const ns = eintraege.filter((x) => x.typ === 'NS' && (sauber(x.name) === '' || name === sauber(x.name) || name.endsWith('.' + sauber(x.name)))).sort((a, b) => b.name.length - a.name.length)[0];
        const ziel = ns && (istIp(ns.wert) ? ns.wert : eintraege.find((x) => x.typ === 'A' && sauber(x.name) === sauber(ns.wert))?.wert);
        if (ziel && !g.nics.some((c) => c.ip === ziel)) wert = (await this.frageUdp(g, ziel, 53, { dns: true, name: f.name, typ: f.typ }))?.wert;
      }
      this.notiz(g, 'dns', `${p.quelle} fragt ${f.name} (${f.typ}) → ${wert ?? 'unbekannt'}`);
      this.sendeUdp(g, p.quelle, p.daten.qport, 53, { dns: true, antwort: true, name: f.name, typ: f.typ, wert: wert ?? null });
    });
  }
  /** Name → IP-Adresse. { ip } oder { fehler } */
  async aufloesen(g, name, typ = 'A') {
    if (typ === 'A' && istIp(name)) return { ip: name };
    if (typ === 'A' && name === 'localhost') return { ip: '127.0.0.1' };
    if (typ === 'A' && /^[\d.,]+$/.test(name)) return { fehler: ipFehler(name) };
    const nur = nurBeschriftung(this.plan, name);
    if (!istIp(g.dns) || g.dns === '0.0.0.0') return { fehler: nur || (g.dns && g.dns !== '0.0.0.0' ? `${name} ist ein Name, der eingetragene DNS-Server „${g.dns}“ ist aber keine gültige IP-Adresse.` : `${name} ist keine IP-Adresse. Namen kann der Rechner nur mit einem DNS-Server auflösen, und bei diesem Rechner ist kein DNS-Server eingetragen.`) };
    const a = await this.frageUdp(g, g.dns, 53, { dns: true, name, typ });
    if (!a) return { fehler: nur || `Der DNS-Server ${g.dns} antwortet nicht.` };
    if (!a.wert) return { fehler: nur || `Der DNS-Server kennt den Namen ${name} nicht.` };
    return typ === 'A' && !istIp(a.wert) ? { fehler: `Der DNS-Server liefert für ${name} „${a.wert}“. Das ist keine gültige IP-Adresse: Prüfe den A-Eintrag.` } : { ip: a.wert };
  }

  // ---- HTTP
  webserver(g) {
    this.lausche(g, 80, async (s) => {
      for (let t; (t = await s.lies()) !== null;) {
        const datei = webDatei(t.match(/^GET (\S+)/)?.[1]);
        const inhalt = g.k.dateien?.[datei];
        this.notiz(g, 'webserver', `${s.ip} GET /${datei} → ${inhalt === undefined ? '404' : '200'}`);
        const typ = /\.html?$/.test(datei) ? 'text/html' : /\.css$/.test(datei) ? 'text/css' : 'text/plain';
        await s.sende(inhalt === undefined ? `HTTP/1.1 404 Not Found\nContent-Type: text/html\n\n<h1>404</h1><p>Die Datei ${datei.replace(/[<&]/g, '')} gibt es auf diesem Server nicht.</p>` : `HTTP/1.1 200 OK\nContent-Type: ${typ}\nContent-Length: ${inhalt.length}\n\n${inhalt}`);
      }
    });
  }
  /** Webseite holen: { status, text, ip } oder { fehler } */
  async hole(g, url) {
    const falsch = webFehler(url), [, host, port, rest] = (!falsch && url.trim().match(/^(?:http:\/\/)?([^/:?#\s]+)(?::(\d*))?([/?#].*)?$/i)) || [];
    if (!host) return { fehler: falsch || 'Das ist keine gültige Adresse.' };
    const ohne = this.ohneAdresse(g, host);
    if (ohne) return { fehler: ohne };
    const a = await this.aufloesen(g, host);
    if (a.fehler) return a;
    const s = await this.verbinde(g, a.ip, +(port || 80));
    if (s.fehler) return { fehler: `Keine Verbindung zu ${a.ip}: ${s.fehler}.` };
    s.proto = 'HTTP';
    const pfad = (rest ?? '').replace(/#.*/, '').replace(/\s/g, '%20');
    await s.sende(`GET ${pfad.startsWith('/') ? pfad : '/' + pfad} HTTP/1.1\nHost: ${host}\n\n`);
    const t = await this.mitFrist(s.lies(), 200 * this.hopZeit);
    s.schliesse();
    if (t === null) return { fehler: 'Der Server hat nicht geantwortet.' };
    const i = t.indexOf('\n\n');
    return { status: +(t.match(/^HTTP\/1\.1 (\d+)/)?.[1] ?? 0), kopf: t.slice(0, i), text: t.slice(i + 2), ip: a.ip };
  }

  // ---- E-Mail
  mailserver(g) {
    const m = g.k.mail, konto = (n) => m.konten.find((k) => k.name.toLowerCase() === String(n).toLowerCase());
    this.lausche(g, 25, async (s) => {
      s.proto = 'SMTP';
      await s.sende(`220 Willkommen bei ${m.domain}`);
      let von = '', an = [];
      for (let t; (t = await s.lies()) !== null;) {
        const [b] = t.split(/[ :]/), adr = t.match(/<([^>]*)>/)?.[1] ?? '';
        if (b === 'HELO') await s.sende('250 OK');
        else if (b === 'MAIL') { von = adr; an = []; await s.sende('250 Sender OK'); } else if (b === 'RCPT') { const nein = await this.empfaengerFehler(g, adr); if (nein) await s.sende('550 ' + nein); else { an.push(adr); await s.sende('250 Recipient OK'); } } else if (b === 'DATA') {
          await s.sende('354 Nachricht senden, Ende mit einem Punkt');
          const text = await s.lies();
          if (text === null) return;
          await s.sende('250 Nachricht angenommen');
          for (const x of an) this.zustellen(g, von, x, text);
          an = [];
        } else if (b === 'QUIT') { await s.sende('221 Auf Wiedersehen'); return; } else await s.sende('500 Unbekannter Befehl');
      }
    });
    this.lausche(g, 110, async (s) => {
      s.proto = 'POP3';
      await s.sende(`+OK POP3-Server ${m.domain}`);
      let k = null, wer = '';
      for (let t; (t = await s.lies()) !== null;) {
        const [b, x] = t.split(' ');
        if (b === 'USER') { wer = x; await s.sende('+OK'); } else if (b === 'PASS') { k = konto(wer); if (k && k.passwort !== t.slice(5)) k = null; await s.sende(k ? '+OK angemeldet' : '-ERR Benutzername oder Passwort falsch'); } else if (b === 'QUIT') { await s.sende('+OK'); return; } else if (!k) await s.sende('-ERR nicht angemeldet');
        else if (b === 'STAT') await s.sende(`+OK ${(k.post ?? []).length}`);
        else if (b === 'RETR') await s.sende(`+OK\n${k.post[+x - 1]}`);
        else if (b === 'DELE') { k.post[+x - 1] = null; await s.sende('+OK'); } else await s.sende('-ERR unbekannter Befehl');
        if (b === 'DELE' && k.post.every((y) => y === null)) k.post = [];
      }
    });
  }
  /** Welcher Server nimmt Post für die Domain an? { ip } oder { fehler } */
  async mxZiel(g, domain) {
    const mx = await this.aufloesen(g, domain, 'MX');
    return mx.ip && !istIp(mx.ip) ? this.aufloesen(g, mx.ip) : mx;
  }
  /** Kann eine E-Mail an diese Adresse ankommen? '' oder der Grund für die Absage an den Absender */
  async empfaengerFehler(g, an) {
    const m = g.k.mail, [name, domain, ...mehr] = an.split('@'), eigen = String(m.domain).toLowerCase();
    if (!name || !domain || mehr.length) return `„${an}“ ist keine E-Mail-Adresse, sie hat die Form name@domain.`;
    if (domain.toLowerCase() === eigen) return m.konten.some((x) => x.name.toLowerCase() === name.toLowerCase()) ? '' : `Auf dem Mailserver gibt es kein Postfach „${name}“. Prüfe die Empfängeradresse.`;
    // „@schule.local“ statt „schule.local“ oder gar nichts: Dann kommt an die eigenen Postfächer nichts an.
    const falsch = !eigen ? 'Beim E-Mail-Server ist keine Domain eingetragen.' : eigen.includes('@') ? `Beim E-Mail-Server ist als Domain „${m.domain}“ eingetragen. Dort gehört nur der Teil hinter dem @ hin.` : '';
    if (falsch && domain.toLowerCase() === eigen.replace(/^.*@/, '')) return falsch;
    const zustaendig = `Der Mailserver ist für @${m.domain} zuständig. An @${domain} kann er nichts weiterleiten`;
    if (!istIp(g.dns) || g.dns === '0.0.0.0') return falsch || `${zustaendig}: Dafür bräuchte er einen DNS-Server mit einem MX-Eintrag, bei ihm ist aber keiner eingetragen.`;
    const mx = await this.mxZiel(g, domain);
    if (mx.fehler) return falsch || `${zustaendig}, denn er findet keinen Mailserver dafür (MX-Eintrag). ${mx.fehler}`;
    // Zeigt der MX-Eintrag auf ihn selbst, reichte er die Nachricht sonst endlos an sich weiter.
    return g.nics.some((c) => c.ip === mx.ip) ? falsch || `${zustaendig}, der MX-Eintrag für @${domain} zeigt aber auf ihn selbst. Trage beim E-Mail-Server als Domain ${domain} ein oder berichtige den MX-Eintrag.` : '';
  }
  async zustellen(g, von, an, text) {
    const m = g.k.mail, [name, domain] = an.split('@'), postfach = (n) => m.konten.find((x) => x.name.toLowerCase() === n.toLowerCase());
    // Nimmt erst ein anderer Server die Nachricht nicht an, kommt die Absage als E-Mail zurück.
    const zurueck = (grund) => {
      this.notiz(g, 'mailserver', `${an} nicht zustellbar: ${grund}`);
      const [wer, d] = von.split('@'), k = d?.toLowerCase() === m.domain.toLowerCase() && postfach(wer);
      if (k) (k.post ??= []).push(`Von: mailer-daemon@${m.domain}\nAn: ${von}\nBetreff: Nicht zustellbar\n\nDeine E-Mail an ${an} ist nicht angekommen. ${grund}`);
    };
    if (domain?.toLowerCase() === m.domain.toLowerCase()) {
      const k = postfach(name);
      this.notiz(g, 'mailserver', k ? `E-Mail von ${von} im Postfach von ${name} gespeichert` : `Kein Postfach für ${an}`);
      if (k) (k.post ??= []).push(text);
      return;
    }
    const mx = await this.mxZiel(g, domain ?? '');
    if (mx.fehler) return zurueck(mx.fehler);
    const r = await this.smtp(g, mx.ip, von, an, text);
    if (r !== true) return zurueck(r);
    this.notiz(g, 'mailserver', `E-Mail an ${an} weitergegeben an ${mx.ip}`);
  }
  /** Warum kein Mailserver antwortet */
  keinServer(ip, fehler) { return /abgelehnt/.test(fehler) ? `Auf ${ip} läuft kein E-Mail-Server.` : `Keine Verbindung zu ${ip}: ${fehler}.`; }
  async smtp(g, ip, von, an, text, feld = '') {
    const s = await this.verbinde(g, ip, 25);
    if (s.fehler) return feld + this.keinServer(ip, s.fehler);
    s.proto = 'SMTP';
    const sage = async (t, code) => { if (t !== null) await s.sende(t); const a = await this.mitFrist(s.lies(), 200 * this.hopZeit); if (!a?.startsWith(code)) throw new Error(a ?? 'keine Antwort'); };
    try {
      await sage(null, '220'); await sage('HELO ' + g.nics[0].ip, '250'); await sage(`MAIL FROM:<${von}>`, '250'); await sage(`RCPT TO:<${an}>`, '250'); await sage('DATA', '354'); await sage(text, '250'); await sage('QUIT', '221');
      return true;
    } catch (e) { return e.message.replace(/^\d{3} /, ''); } finally { s.schliesse(); }
  }
  async sendeMail(g, { an, betreff, text }) {
    const k = g.k.konto;
    if (!k.adresse || !k.smtp) return 'Es ist noch kein E-Mail-Konto eingerichtet (Reiter „Konto“).';
    const feld = 'Postausgangsserver (SMTP, Reiter „Konto“): ', ohne = this.ohneAdresse(g, k.smtp);
    if (ohne) return ohne;
    const a = await this.aufloesen(g, k.smtp);
    if (a.fehler) return feld + a.fehler;
    const roh = `Von: ${k.adresse}\nAn: ${an}\nBetreff: ${betreff}\n\n${text}`, r = await this.smtp(g, a.ip, k.adresse, an, roh, feld);
    if (r === true) k.gesendet.push(roh);
    return r;
  }
  async holeMails(g) {
    const k = g.k.konto;
    if (!k.pop3 || !k.benutzer) return { fehler: 'Es ist noch kein E-Mail-Konto eingerichtet (Reiter „Konto“).' };
    const feld = 'Posteingangsserver (POP3, Reiter „Konto“): ', ohne = this.ohneAdresse(g, k.pop3);
    if (ohne) return { fehler: ohne };
    const a = await this.aufloesen(g, k.pop3);
    if (a.fehler) return { fehler: feld + a.fehler };
    const s = await this.verbinde(g, a.ip, 110);
    if (s.fehler) return { fehler: feld + this.keinServer(a.ip, s.fehler) };
    s.proto = 'POP3';
    const sage = async (t) => { if (t !== null) await s.sende(t); const r = await this.mitFrist(s.lies(), 200 * this.hopZeit); if (!r?.startsWith('+OK')) throw new Error(r?.replace('-ERR ', '') ?? 'keine Antwort'); return r; };
    try {
      await sage(null); await sage('USER ' + k.benutzer); await sage('PASS ' + k.passwort);
      const n = +(await sage('STAT')).slice(4);
      for (let i = 1; i <= n; i++) { k.eingang.push((await sage('RETR ' + i)).slice(4)); await sage('DELE ' + i); }
      await sage('QUIT');
      return { neu: n };
    } catch (e) { return { fehler: /Passwort falsch/.test(e.message) ? `${e.message}. Prüfe beides im Reiter „Konto“.${k.benutzer.includes('@') ? ' Als Benutzername gehört nur der Teil vor dem @ hin.' : ''}` : e.message }; } finally { s.schliesse(); }
  }

  echo(g) { this.lausche(g, 55555, async (s) => { this.notiz(g, 'echo', `Verbindung von ${s.ip}`); for (let t; (t = await s.lies()) !== null;) { this.notiz(g, 'echo', `${s.ip}: ${kurz(t)}`); await s.sende(t); } }); }
}

// ---------------------------------------------------------------- Rahmen für den Datenaustausch beschreiben
const ICMP = { 0: 'Echo-Antwort (Pong)', 8: 'Echo-Anfrage (Ping)', 11: 'TTL abgelaufen', 3: 'Ziel nicht erreichbar' };
const PORTE = { 80: 'HTTP', 25: 'SMTP', 110: 'POP3', 53: 'DNS', 67: 'DHCP', 68: 'DHCP' };
/** Aus dem Pfad einer Anfrage wird der Name der Datei auf dem Webserver. */
export function webDatei(pfad) {
  let d = String(pfad ?? '/').split(/[?#]/)[0];
  try { d = decodeURIComponent(d); } catch { /* ein einzelnes % bleibt stehen */ }
  return d.replace(/^\/+/, '') || 'index.html';
}
export function beschreibe(r) {
  const ebenen = [{ schicht: 'Netzzugangsschicht', titel: 'Ethernet', felder: [['Quelle (MAC)', r.von], ['Ziel (MAC)', r.nach], ['Typ', r.typ === 'ARP' ? '0x0806 (ARP)' : '0x0800 (IPv4)'], ...(r.vlan ? [['VLAN-Markierung', r.vlan]] : [])] }];
  if (r.typ === 'ARP') {
    const a = r.inhalt;
    ebenen.push({ schicht: 'Internetschicht', titel: 'ARP', felder: [['Art', a.art], ['Absender', `${a.vonIp} (${a.vonMac})`], ['Gesucht', a.zielIp + (a.zielMac ? ` (${a.zielMac})` : '')]] });
    return { quelle: a.vonIp, ziel: a.zielIp, protokoll: 'ARP', schicht: 'Internetschicht', text: a.art === 'Anfrage' ? `Wer hat ${a.zielIp}? Bitte an ${a.vonIp}` : `${a.vonIp} hat ${a.vonMac}`, ebenen };
  }
  const p = r.inhalt, d = p.daten;
  ebenen.push({ schicht: 'Internetschicht', titel: 'IPv4', felder: [['Quelle (IP)', p.quelle], ['Ziel (IP)', p.ziel], ['TTL', p.ttl], ['Protokoll', p.protokoll]] });
  const b = { quelle: p.quelle, ziel: p.ziel, protokoll: p.protokoll, schicht: 'Internetschicht', text: '', ebenen };
  if (p.protokoll === 'ICMP') { b.text = ICMP[d.typ] ?? ''; ebenen.push({ schicht: 'Internetschicht', titel: 'ICMP', felder: [['Typ', `${d.typ} (${ICMP[d.typ]})`], ...(d.id === undefined ? [] : [['Kennung', d.id], ['Folgenummer', d.nr]])] }); return b; }
  b.schicht = 'Transportschicht';
  if (p.protokoll === 'UDP') {
    ebenen.push({ schicht: 'Transportschicht', titel: 'UDP', felder: [['Quellport', d.qport], ['Zielport', d.zport]] });
    const x = d.daten;
    if (x?.dhcp) { b.protokoll = 'DHCP'; b.schicht = 'Anwendungsschicht'; b.text = { DISCOVER: 'Discover: Gibt es einen DHCP-Server?', OFFER: `Offer: Angebot ${x.ip}`, REQUEST: `Request: Ich möchte ${x.ip}`, ACK: `Acknowledgement: ${x.ip} ist dir zugewiesen (Lease)`, NACK: 'Abgelehnt' }[x.art]; ebenen.push({ schicht: 'Anwendungsschicht', titel: 'DHCP', felder: Object.entries({ Nachricht: x.art, 'MAC des Clients': x.mac, 'IP-Adresse': x.ip, Subnetzmaske: x.maske, 'Standard-Gateway': x.gateway, 'DNS-Server': x.dns, 'DHCP-Server': x.server }).filter(([, v]) => v) }); } else if (x?.dns) { b.protokoll = 'DNS'; b.schicht = 'Anwendungsschicht'; b.text = x.antwort ? `Antwort: ${x.name} ${x.typ} ${x.wert ?? 'unbekannt'}` : `Frage: ${x.name} ${x.typ}?`; ebenen.push({ schicht: 'Anwendungsschicht', titel: 'DNS', felder: [['Name', x.name], ['Typ', x.typ], ...(x.antwort ? [['Antwort', x.wert ?? 'Name nicht gefunden']] : [])] }); }
    return b;
  }
  ebenen.push({ schicht: 'Transportschicht', titel: 'TCP', felder: [['Quellport', d.qport], ['Zielport', d.zport], ['Flags', d.flags], ['Folgenummer', d.seq], ['Bestätigung', d.ack]] });
  b.text = `${d.qport} → ${d.zport} [${d.flags}]`;
  if (d.daten) { b.protokoll = PORTE[d.zport] ?? PORTE[d.qport] ?? 'TCP'; b.schicht = 'Anwendungsschicht'; b.text = kurz(d.daten.split('\n')[0]); ebenen.push({ schicht: 'Anwendungsschicht', titel: b.protokoll === 'TCP' ? 'Daten' : b.protokoll, roh: d.daten }); }
  return b;
}

// ---------------------------------------------------------------- Prüfen
/** So sieht eine Prüfzeile aus: Muster und Beispiel je Schlüssel */
const FORM = {
  geraete: [/^(rechner|notebook|switch|router)\s+(\d+)$/i, 'geraete: rechner 2; switch 1'],
  ping: [/^([^>]+?)\s*->\s*([^>]+)$/, 'ping: PC 1 -> PC 2'],
  keinping: [/^([^>]+?)\s*->\s*([^>]+)$/, 'keinping: PC 1 -> PC 3'],
  http: [/^(.+?)\s*->\s*(\S+)(?:\s*=\s*(.+))?$/, 'http: PC 1 -> www.schule.de = Willkommen'],
  dns: [/^(.+?)\s*->\s*(\S+)\s*=\s*(\S+)$/, 'dns: PC 1 -> www.schule.de = 10.0.0.80'],
  dhcp: [/^[^=>]+$/, 'dhcp: Notebook 1; Notebook 2'],
  vlan: [/^([^=]+?)\s*=\s*(\d+|trunk)$/i, 'vlan: PC 1 = 10; Router = trunk'],
  routing: [/hand/i, 'routing: von Hand'],
};

/** Prüfblock: ping, keinping („A -> B; …“), http („A -> url = Text“), dhcp („Name; …“), dns („A -> name = ip“), geraete („notebook 3; switch 1“), vlan („PC 1 = 10; Router = trunk“: Anschluss am Switch), routing („von Hand“) */
export async function pruefe(plan, spec) {
  const out = [], sag = (ok, text) => out.push({ ok, text });
  // Tippfehler in der Aufgabe werden benannt, statt still zu fehlen.
  const zeilen = {};
  for (const [k, wert] of Object.entries(spec)) {
    if (k === 'titel') continue;
    if (!Object.hasOwn(FORM, k)) { sag(false, `Fehler in der Aufgabe: Die Prüfangabe „${k}:“ kennt „Netzwerke“ nicht. Möglich sind ${Object.keys(FORM).join(', ')}.`); continue; }
    const [muster, beispiel] = FORM[k];
    zeilen[k] = [];
    for (const x of wert.split(/[;\n]/).map((y) => y.trim()).filter(Boolean)) { const m = x.match(muster); if (m) zeilen[k].push(m); else sag(false, `Fehler in der Aufgabe: „${k}: ${x}“ versteht „Netzwerke“ nicht. So geht es: ${beispiel}`); }
  }
  for (const [, art, n] of zeilen.geraete ?? []) { const a = art.toLowerCase(), da = plan.knoten.filter((k) => (a === 'rechner' ? istRechner(k) : k.art === a)).length; sag(da >= +n, `${ARTEN[a].titel}: ${da} vorhanden${da >= +n ? '' : `, nötig ${n}`}.`); }
  // In Suchaufgaben (ohneHilfe) verrät „Prüfen“ nicht, was an welchem Gerät falsch eingestellt ist.
  const h = hinweise(plan);
  if (plan.ohneHilfe) { if (h.length) sag(false, 'Im Plan passt noch eine Einstellung nicht. Welche, findest du selbst heraus.'); } else for (const x of h) sag(false, x.text);
  if (zeilen.routing?.length) { const an = plan.knoten.filter((k) => k.art === 'router' && k.auto); sag(!an.length, an.length ? `${an.map((k) => k.name).join(' und ')}: Das automatische Routing ist noch eingeschaltet.` : 'Das automatische Routing ist ausgeschaltet.'); }
  if (zeilen.vlan?.length && !plan.knoten.some((k) => k.vlan)) sag(false, 'Am Switch sind die VLANs noch nicht eingeschaltet (Haken „VLANs benutzen“).');
  else for (const [, n, soll] of zeilen.vlan ?? []) { const s0 = soll.toLowerCase(), k = plan.knoten.find((q) => q.name === n) ?? plan.knoten.find((q) => q.nics && nameVon(q) === n); if (!k) { sag(false, `Ein Gerät mit dem Namen ${n} gibt es nicht.`); continue; } const da = plan.kabel.flatMap((c) => [[c.a, c.b], [c.b, c.a]]).filter(([a]) => a[0] === k.id).map(([, b]) => [plan.knoten.find((q) => q.id === b[0]), b[1]]).filter(([s]) => s?.vlan).map(([s, p]) => String(vlanAn(s, p))), art = (v) => (v === 'trunk' ? 'ein Trunk' : `in VLAN ${v}`); sag(da.includes(s0), da.length ? `Der Anschluss von ${n} ist ${da.map(art).join(' und ')}${da.includes(s0) ? '' : `, nötig: ${art(s0)}`}.` : `${n} hängt an keinem Switch mit VLANs.`); }
  const netz = new Netz(structuredClone(plan));
  netz.start();
  await netz.laeuft(netz.schlaf(300 * netz.hopZeit));
  const finde = (n) => { const g = netz.nachName(n); if (!g) sag(false, `Ein Gerät mit dem Namen oder der Adresse ${n} gibt es nicht.`); return g; };
  for (const [x] of zeilen.dhcp ?? []) { const g = finde(x); if (g) sag(!!g.k.dhcp && g.dhcpStatus === 'ok', !g.k.dhcp ? `${x} ist nicht auf DHCP eingestellt.` : g.dhcpStatus === 'ok' ? `${x} hat per DHCP die Adresse ${g.nics[0].ip} bekommen.` : `${x} hat keine Adresse bekommen.`); }
  let gescheitert = false;
  for (const [art, soll] of [['ping', true], ['keinping', false]]) for (const [, a, b] of zeilen[art] ?? []) {
    const g = finde(a), z = istIp(b) ? { nics: [{ ip: b }] } : b.includes('.') ? { name: b } : finde(b);
    if (!g || !z) continue;
    const r = await netz.laeuft((async () => { let ip = z.nics?.[0].ip; if (z.name) { const d = await netz.aufloesen(g, z.name); if (d.fehler) return { ok: false, text: d.fehler }; ip = d.ip; } const ohne = !plan.ohneHilfe && netz.ohneAdresse(g, ip); return ohne ? { ok: false, text: ohne } : netz.ping(g, ip); })());
    gescheitert ||= soll && !r.ok;
    sag(r.ok === soll, r.ok ? `${a} erreicht ${b}${soll ? '' : ', soll es aber nicht'}.` : `${a} erreicht ${b} nicht${soll ? `: ${String(r.text).replace(/\.$/, '')}` : ''}.`);
  }
  for (const [, a, name, ip] of zeilen.dns ?? []) { const g = finde(a); if (!g) continue; const r = await netz.laeuft(netz.aufloesen(g, name)); sag(r.ip === ip, r.ip ? `${name} wird zu ${r.ip} aufgelöst${r.ip === ip ? '' : `, erwartet ${ip}`}.` : r.fehler); }
  for (const [, a, url, text] of zeilen.http ?? []) { const g = finde(a); if (!g) continue; const r = await netz.laeuft(netz.hole(g, url)), ok = r.status === 200 && (!text || r.text.includes(text)); sag(ok, ok ? `${a} kann ${url} öffnen.` : r.fehler ?? (r.status === 200 ? `Auf ${url} steht „${text}“ nicht.` : `${url} antwortet mit ${r.status}.`)); }
  // Wo es weitergeht, wenn etwas nicht klappt. Zählt nicht als Ergebnis.
  if (!plan.ohneHilfe && out.some((x) => !x.ok)) {
    for (const k of plan.knoten) if (k.art === 'router') (k.routen ?? []).forEach((r, i) => { const f = (r.ziel || r.gateway) && routenFehler(k, r); if (f && !f.harmlos) out.push({ ok: true, art: 'hinweis', text: `${k.name}: Zeile ${i + 1} der Routingtabelle wird nicht benutzt. ${f.text}` }); });
    if (gescheitert) out.push({ ok: true, art: 'hinweis', text: 'In der Aktion zeigt „Wo bleibt das Paket?“, wo es hängt.' });
  }
  return out;
}
