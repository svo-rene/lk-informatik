// Netzwerksimulator: Geräte, Rahmen, Pakete und Dienste in virtueller Zeit (ohne Oberfläche, läuft auch in Node).
//
// Plan: { knoten: [Gerät], kabel: [{ a: [id, port], b: [id, port] }] }
// Rechner/Notebook: { id, art, name, x, y, nics: [{ ip, maske, mac }], gateway, dns, dhcp, dhcpServer, apps, dateien, eintraege, mail, konto, firewall }
// Router:           { …, nics: [{ ip, maske, mac }, …], gateway, auto, routen: [{ ziel, maske, gateway }], firewall }
//                   Virtuelle Schnittstelle: { ip, maske, mac, ueber: Nummer der echten, vlan }
// Switch:           { id, art, name, x, y, ports, vlan?: { Anschluss: Nummer | 'trunk' } }, ohne Eintrag gilt VLAN 1

export const ARTEN = {
  rechner: { titel: 'Rechner', kurz: 'PC' }, notebook: { titel: 'Notebook', kurz: 'Notebook' },
  switch: { titel: 'Switch', kurz: 'Switch' }, router: { titel: 'Vermittlungsrechner', kurz: 'Router' },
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
const vlanEin = (k, port, marke) => { if (!k.vlan) return 0; const v = vlanAn(k, port); return v === 'trunk' ? marke ?? 1 : marke && marke !== v ? null : v; };
/** Markierung beim Verlassen eines Anschlusses. null: Der Rahmen darf hier nicht hinaus. */
const vlanAus = (k, port, v, marke) => { if (!k.vlan) return { marke }; const a = vlanAn(k, port); return a === 'trunk' ? { marke: v === 1 ? undefined : v } : a === v ? { marke: undefined } : null; };
/** Welche Schnittstelle nimmt einen Rahmen an? −1: keine */
const nicZu = (g, port, marke) => (marke ? g.nics.findIndex((c) => c.ueber === port && c.vlan === marke) : g.nics[port] && echt(g.nics[port]) ? port : -1);
export const portZahl = (k) => (k.art === 'switch' ? k.ports ?? 8 : k.nics.length);

// ---------------------------------------------------------------- Adressen
export function ipZahl(s) {
  const t = String(s ?? '').trim().split('.');
  if (t.length !== 4 || t.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null;
  return t.reduce((a, x) => a * 256 + +x, 0);
}
export const ipText = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
export const istIp = (s) => ipZahl(s) !== null;
export function maskeLaenge(s) {
  const n = ipZahl(s);
  if (n === null) return null;
  const b = (n >>> 0).toString(2).padStart(32, '0');
  return /^1*0*$/.test(b) ? b.replaceAll('0', '').length : null;
}
export const netzVon = (ip, maske) => (ipZahl(ip) & ipZahl(maske)) >>> 0;
export const imNetz = (ip, netz, maske) => istIp(ip) && istIp(netz) && maskeLaenge(maske) !== null && netzVon(ip, maske) === netzVon(netz, maske);
const rundruf = (ip, maske) => (netzVon(ip, maske) | ~ipZahl(maske)) >>> 0;
const ALLE = 'FF:FF:FF:FF:FF:FF';
export function neueMac() { return ['02', ...Array.from({ length: 5 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase())].join(':'); }

const STARTSEITE = (name) => `<!DOCTYPE html>\n<html>\n<head>\n  <title>Startseite</title>\n</head>\n<body style="background-color: #e9f5ec">\n  <h1>Willkommen!</h1>\n  <p>Diese Seite kommt vom Webserver auf ${name}.</p>\n</body>\n</html>\n`;

/** Neues Gerät mit sinnvollen Vorgaben (Adressen wie in Filius). */
export function neuesGeraet(plan, art, x, y) {
  let n = 1;
  const id = () => art[0] + n;
  while (plan.knoten.some((k) => k.id === id())) n++;
  const nr = plan.knoten.filter((k) => k.art === art).length + 1;
  const k = { id: id(), art, name: `${ARTEN[art].kurz} ${nr}`, x, y };
  if (art === 'switch') return { ...k, ports: 8 };
  if (art === 'router') return { ...k, nics: [0, 1].map((i) => ({ ip: `192.168.${i}.1`, maske: '255.255.255.0', mac: neueMac() })), gateway: '', auto: true, routen: [] };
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
    const wo = k.name + (k.nics.length > 1 ? ` (${nicName(k, i)})` : '');
    if (k.dhcp || (!c.ip && k.nics.some((x) => x.ueber === i))) continue;
    if (!echt(c) && !vlanGut(c.vlan)) out.push({ id: k.id, text: `${wo}: Eine VLAN-Nummer liegt zwischen 1 und 4094.` });
    if (!istIp(c.ip)) out.push({ id: k.id, text: `${wo}: „${c.ip}“ ist keine gültige IP-Adresse.` });
    else if (maskeLaenge(c.maske) === null) out.push({ id: k.id, text: `${wo}: „${c.maske}“ ist keine gültige Netzmaske.` });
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
    if (!istIp(k.gateway)) out.push({ id: k.id, text: `${k.name}: Das Gateway „${k.gateway}“ ist keine gültige IP-Adresse.` });
    else if (k.gateway !== '0.0.0.0' && !k.nics.some((c) => imNetz(k.gateway, c.ip, c.maske))) out.push({ id: k.id, text: `${k.name}: Das Gateway ${k.gateway} liegt nicht im eigenen Netz.` });
  }
  return out;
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
  nachName(n) { return [...this.geraete.values()].find((g) => g.k.name === n || g.nics.some((c) => c.ip === n)); }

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
    g.log[nic].push({ nr: g.log[nic].length + 1, zeit: this.jetzt, richtung, ...beschreibe(r) });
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
      const netze = [...z.nics.filter((c, i) => c.ip !== '0.0.0.0' && this.steckt.has(z.id + ':' + (c.ueber ?? i))).map((c) => [ipText(netzVon(c.ip, c.maske)), c.maske]), ...(z.k.routen ?? []).map((r) => [r.ziel, r.maske])];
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
      if (d.typ === 8) this.sendeIp(g, { ziel: p.quelle, quelle: p.ziel, protokoll: 'ICMP', daten: { typ: 0, id: d.id, nr: d.nr } });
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
        if (!ip) { this.notiz(g, 'dhcp', `Keine freie Adresse mehr für ${m.mac}`); return; }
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
    if (!istIp(g.dns) || g.dns === '0.0.0.0') return { fehler: 'Es ist kein DNS-Server eingetragen.' };
    const a = await this.frageUdp(g, g.dns, 53, { dns: true, name, typ });
    if (!a) return { fehler: `Der DNS-Server ${g.dns} antwortet nicht.` };
    return a.wert ? { ip: a.wert } : { fehler: `Der DNS-Server kennt den Namen ${name} nicht.` };
  }

  // ---- HTTP
  webserver(g) {
    this.lausche(g, 80, async (s) => {
      for (let t; (t = await s.lies()) !== null;) {
        const [, pfad] = t.match(/^GET (\S+)/) ?? [];
        let datei = decodeURIComponent((pfad ?? '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
        const inhalt = g.k.dateien?.[datei];
        this.notiz(g, 'webserver', `${s.ip} GET /${datei} → ${inhalt === undefined ? '404' : '200'}`);
        const typ = /\.html?$/.test(datei) ? 'text/html' : /\.css$/.test(datei) ? 'text/css' : 'text/plain';
        await s.sende(inhalt === undefined ? `HTTP/1.1 404 Not Found\nContent-Type: text/html\n\n<h1>404</h1><p>Die Datei ${datei.replace(/[<&]/g, '')} gibt es auf diesem Server nicht.</p>` : `HTTP/1.1 200 OK\nContent-Type: ${typ}\nContent-Length: ${inhalt.length}\n\n${inhalt}`);
      }
    });
  }
  /** Webseite holen: { status, text, ip } oder { fehler } */
  async hole(g, url) {
    const m = url.trim().match(/^(?:(https?):\/\/)?([^/:\s]+)(?::(\d+))?(\/\S*)?$/i);
    if (!m) return { fehler: 'Das ist keine gültige Adresse.' };
    if (m[1]?.toLowerCase() === 'https') return { fehler: 'Der Simulator kennt nur http, also unverschlüsselte Übertragung.' };
    const a = await this.aufloesen(g, m[2]);
    if (a.fehler) return a;
    const s = await this.verbinde(g, a.ip, +(m[3] ?? 80));
    if (s.fehler) return { fehler: `Keine Verbindung zu ${a.ip}: ${s.fehler}.` };
    s.proto = 'HTTP';
    await s.sende(`GET ${m[4] ?? '/'} HTTP/1.1\nHost: ${m[2]}\n\n`);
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
        else if (b === 'MAIL') { von = adr; await s.sende('250 Sender OK'); } else if (b === 'RCPT') { an.push(adr); await s.sende('250 Recipient OK'); } else if (b === 'DATA') {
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
  async zustellen(g, von, an, text) {
    const m = g.k.mail, [name, domain] = an.split('@');
    if (domain?.toLowerCase() === m.domain.toLowerCase()) {
      const k = m.konten.find((x) => x.name.toLowerCase() === name.toLowerCase());
      this.notiz(g, 'mailserver', k ? `E-Mail von ${von} im Postfach von ${name} gespeichert` : `Kein Postfach für ${an}`);
      if (k) (k.post ??= []).push(text);
      return;
    }
    let mx = await this.aufloesen(g, domain ?? '', 'MX');
    if (mx.ip && !istIp(mx.ip)) mx = await this.aufloesen(g, mx.ip);
    if (mx.fehler) { this.notiz(g, 'mailserver', `${an} nicht zustellbar: ${mx.fehler}`); return; }
    const r = await this.smtp(g, mx.ip, von, an, text);
    this.notiz(g, 'mailserver', r === true ? `E-Mail an ${an} weitergegeben an ${mx.ip}` : `${an} nicht zustellbar: ${r}`);
  }
  async smtp(g, ip, von, an, text) {
    const s = await this.verbinde(g, ip, 25);
    if (s.fehler) return s.fehler;
    s.proto = 'SMTP';
    const sage = async (t, code) => { if (t !== null) await s.sende(t); const a = await this.mitFrist(s.lies(), 200 * this.hopZeit); if (!a?.startsWith(code)) throw new Error(a ?? 'keine Antwort'); };
    try {
      await sage(null, '220'); await sage('HELO ' + g.nics[0].ip, '250'); await sage(`MAIL FROM:<${von}>`, '250'); await sage(`RCPT TO:<${an}>`, '250'); await sage('DATA', '354'); await sage(text, '250'); await sage('QUIT', '221');
      return true;
    } catch (e) { return e.message; } finally { s.schliesse(); }
  }
  async sendeMail(g, { an, betreff, text }) {
    const k = g.k.konto, a = await this.aufloesen(g, k.smtp);
    if (a.fehler) return a.fehler;
    const roh = `Von: ${k.adresse}\nAn: ${an}\nBetreff: ${betreff}\n\n${text}`, r = await this.smtp(g, a.ip, k.adresse, an, roh);
    if (r === true) k.gesendet.push(roh);
    return r;
  }
  async holeMails(g) {
    const k = g.k.konto, a = await this.aufloesen(g, k.pop3);
    if (a.fehler) return { fehler: a.fehler };
    const s = await this.verbinde(g, a.ip, 110);
    if (s.fehler) return { fehler: s.fehler };
    s.proto = 'POP3';
    const sage = async (t) => { if (t !== null) await s.sende(t); const r = await this.mitFrist(s.lies(), 200 * this.hopZeit); if (!r?.startsWith('+OK')) throw new Error(r?.replace('-ERR ', '') ?? 'keine Antwort'); return r; };
    try {
      await sage(null); await sage('USER ' + k.benutzer); await sage('PASS ' + k.passwort);
      const n = +(await sage('STAT')).slice(4);
      for (let i = 1; i <= n; i++) { k.eingang.push((await sage('RETR ' + i)).slice(4)); await sage('DELE ' + i); }
      await sage('QUIT');
      return { neu: n };
    } catch (e) { return { fehler: e.message }; } finally { s.schliesse(); }
  }

  echo(g) { this.lausche(g, 55555, async (s) => { this.notiz(g, 'echo', `Verbindung von ${s.ip}`); for (let t; (t = await s.lies()) !== null;) { this.notiz(g, 'echo', `${s.ip}: ${kurz(t)}`); await s.sende(t); } }); }
}

// ---------------------------------------------------------------- Rahmen für den Datenaustausch beschreiben
const ICMP = { 0: 'Echo-Antwort (Pong)', 8: 'Echo-Anfrage (Ping)', 11: 'TTL abgelaufen', 3: 'Ziel nicht erreichbar' };
const PORTE = { 80: 'HTTP', 25: 'SMTP', 110: 'POP3', 53: 'DNS', 67: 'DHCP', 68: 'DHCP' };
export function beschreibe(r) {
  const ebenen = [{ schicht: 'Netzzugang', titel: 'Ethernet', felder: [['Quelle (MAC)', r.von], ['Ziel (MAC)', r.nach], ['Typ', r.typ === 'ARP' ? '0x0806 (ARP)' : '0x0800 (IPv4)'], ...(r.vlan ? [['VLAN-Markierung', r.vlan]] : [])] }];
  if (r.typ === 'ARP') {
    const a = r.inhalt;
    ebenen.push({ schicht: 'Vermittlung', titel: 'ARP', felder: [['Art', a.art], ['Absender', `${a.vonIp} (${a.vonMac})`], ['Gesucht', a.zielIp + (a.zielMac ? ` (${a.zielMac})` : '')]] });
    return { quelle: a.vonIp, ziel: a.zielIp, protokoll: 'ARP', schicht: 'Vermittlung', text: a.art === 'Anfrage' ? `Wer hat ${a.zielIp}? Bitte an ${a.vonIp}` : `${a.vonIp} hat ${a.vonMac}`, ebenen };
  }
  const p = r.inhalt, d = p.daten;
  ebenen.push({ schicht: 'Vermittlung', titel: 'IPv4', felder: [['Quelle (IP)', p.quelle], ['Ziel (IP)', p.ziel], ['TTL', p.ttl], ['Protokoll', p.protokoll]] });
  const b = { quelle: p.quelle, ziel: p.ziel, protokoll: p.protokoll, schicht: 'Vermittlung', text: '', ebenen };
  if (p.protokoll === 'ICMP') { b.text = ICMP[d.typ] ?? ''; ebenen.push({ schicht: 'Vermittlung', titel: 'ICMP', felder: [['Typ', `${d.typ} (${ICMP[d.typ]})`], ...(d.id === undefined ? [] : [['Kennung', d.id], ['Folgenummer', d.nr]])] }); return b; }
  b.schicht = 'Transport';
  if (p.protokoll === 'UDP') {
    ebenen.push({ schicht: 'Transport', titel: 'UDP', felder: [['Quellport', d.qport], ['Zielport', d.zport]] });
    const x = d.daten;
    if (x?.dhcp) { b.protokoll = 'DHCP'; b.schicht = 'Anwendung'; b.text = { DISCOVER: 'Discover: Gibt es einen DHCP-Server?', OFFER: `Offer: Angebot ${x.ip}`, REQUEST: `Request: Ich möchte ${x.ip}`, ACK: `Acknowledgement: ${x.ip} gehört dir`, NACK: 'Abgelehnt' }[x.art]; ebenen.push({ schicht: 'Anwendung', titel: 'DHCP', felder: Object.entries({ Nachricht: x.art, 'MAC des Clients': x.mac, 'IP-Adresse': x.ip, Netzmaske: x.maske, Gateway: x.gateway, 'DNS-Server': x.dns, 'DHCP-Server': x.server }).filter(([, v]) => v) }); } else if (x?.dns) { b.protokoll = 'DNS'; b.schicht = 'Anwendung'; b.text = x.antwort ? `Antwort: ${x.name} ${x.typ} ${x.wert ?? 'unbekannt'}` : `Frage: ${x.name} ${x.typ}?`; ebenen.push({ schicht: 'Anwendung', titel: 'DNS', felder: [['Name', x.name], ['Typ', x.typ], ...(x.antwort ? [['Antwort', x.wert ?? 'Name nicht gefunden']] : [])] }); }
    return b;
  }
  ebenen.push({ schicht: 'Transport', titel: 'TCP', felder: [['Quellport', d.qport], ['Zielport', d.zport], ['Flags', d.flags], ['Folgenummer', d.seq], ['Bestätigung', d.ack]] });
  b.text = `${d.qport} → ${d.zport} [${d.flags}]`;
  if (d.daten) { b.protokoll = PORTE[d.zport] ?? PORTE[d.qport] ?? 'TCP'; b.schicht = 'Anwendung'; b.text = kurz(d.daten.split('\n')[0]); ebenen.push({ schicht: 'Anwendung', titel: b.protokoll === 'TCP' ? 'Daten' : b.protokoll, roh: d.daten }); }
  return b;
}

// ---------------------------------------------------------------- Prüfen
/** Prüfblock: ping, keinping („A -> B; …“), http („A -> url = Text“), dhcp („Name; …“), dns („A -> name = ip“), geraete („notebook 3; switch 1“), vlan („PC 1 = 10; Router = trunk“: Anschluss am Switch) */
export async function pruefe(plan, spec) {
  const out = [], sag = (ok, text) => out.push({ ok, text });
  const liste = (s) => (s ?? '').split(';').map((x) => x.trim()).filter(Boolean);
  for (const x of liste(spec.geraete)) { const [, art, n] = x.match(/^(\S+)\s+(\d+)$/), da = plan.knoten.filter((k) => (art === 'rechner' ? istRechner(k) : k.art === art)).length; sag(da >= +n, `${ARTEN[art].titel}: ${da} vorhanden${da >= +n ? '' : `, nötig ${n}`}.`); }
  for (const h of hinweise(plan)) sag(false, h.text);
  for (const x of liste(spec.vlan)) { const [n, soll] = x.split('=').map((y) => y.trim()), k = plan.knoten.find((q) => q.name === n); if (!k) { sag(false, `Ein Gerät mit dem Namen ${n} gibt es nicht.`); continue; } const da = plan.kabel.flatMap((c) => [[c.a, c.b], [c.b, c.a]]).filter(([a]) => a[0] === k.id).map(([, b]) => [plan.knoten.find((q) => q.id === b[0]), b[1]]).filter(([s]) => s?.vlan).map(([s, p]) => String(vlanAn(s, p))), art = (v) => (v === 'trunk' ? 'ein Trunk' : `in VLAN ${v}`); sag(da.includes(soll), da.length ? `Der Anschluss von ${n} ist ${da.map(art).join(' und ')}${da.includes(soll) ? '' : `, nötig: ${art(soll)}`}.` : `${n} hängt an keinem Switch mit VLANs.`); }
  const netz = new Netz(structuredClone(plan));
  netz.start();
  await netz.laeuft(netz.schlaf(300 * netz.hopZeit));
  const finde = (n) => { const g = netz.nachName(n); if (!g) sag(false, `Ein Gerät mit dem Namen oder der Adresse ${n} gibt es nicht.`); return g; };
  for (const x of liste(spec.dhcp)) { const g = finde(x); if (g) sag(!!g.k.dhcp && g.dhcpStatus === 'ok', !g.k.dhcp ? `${x} ist nicht auf DHCP eingestellt.` : g.dhcpStatus === 'ok' ? `${x} hat per DHCP die Adresse ${g.nics[0].ip} bekommen.` : `${x} hat keine Adresse bekommen.`); }
  for (const [art, soll] of [['ping', true], ['keinping', false]]) for (const x of liste(spec[art])) {
    const [a, b] = x.split('->').map((y) => y.trim()), g = finde(a), z = istIp(b) ? { nics: [{ ip: b }] } : b.includes('.') ? { name: b } : finde(b);
    if (!g || !z) continue;
    const r = await netz.laeuft((async () => { let ip = z.nics?.[0].ip; if (z.name) { const d = await netz.aufloesen(g, z.name); if (d.fehler) return { ok: false, text: d.fehler }; ip = d.ip; } return netz.ping(g, ip); })());
    sag(r.ok === soll, r.ok ? `${a} erreicht ${b}${soll ? '' : ', soll es aber nicht'}.` : `${a} erreicht ${b} nicht${soll ? `: ${r.text}` : ''}.`);
  }
  for (const x of liste(spec.dns)) { const m = x.match(/^(.+?)\s*->\s*(\S+)\s*=\s*(\S+)$/), g = finde(m[1]); if (!g) continue; const r = await netz.laeuft(netz.aufloesen(g, m[2])); sag(r.ip === m[3], r.ip ? `${m[2]} wird zu ${r.ip} aufgelöst${r.ip === m[3] ? '' : `, erwartet ${m[3]}`}.` : r.fehler); }
  for (const x of liste(spec.http)) { const m = x.match(/^(.+?)\s*->\s*(\S+)(?:\s*=\s*(.+))?$/), g = finde(m[1]); if (!g) continue; const r = await netz.laeuft(netz.hole(g, m[2])), ok = r.status === 200 && (!m[3] || r.text.includes(m[3])); sag(ok, ok ? `${m[1]} kann ${m[2]} öffnen.` : r.fehler ?? (r.status === 200 ? `Auf ${m[2]} steht „${m[3]}“ nicht.` : `${m[2]} antwortet mit ${r.status}.`)); }
  return out;
}
