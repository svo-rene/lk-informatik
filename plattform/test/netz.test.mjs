import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as N from '../apps/netz/modell.js';
import { fuehreAus } from '../apps/netz/terminal.js';
import { ausZip, ausFilius } from '../apps/netz/fls.js';
import { alsFilius } from '../apps/netz/fls-schreiben.js';
import { diagnose, AUS } from '../apps/netz/diagnose.js';
import * as A from '../apps/netz/adressen.js';
import * as netzDatei from '../apps/netz/dateien.js';
import { BEISPIELE, baue } from '../apps/netz/beispiele.js';
import { machZip } from '../js/zip.js';

let mac = 0;
const nic = (ip, maske = '255.255.255.0') => ({ ip, maske, mac: '02:00:00:00:00:' + (mac++ % 256).toString(16).padStart(2, '0').toUpperCase() });
const pc = (id, ip, m = {}) => ({ id, art: 'rechner', name: id, x: 0, y: 0, nics: [nic(ip)], gateway: '', dns: '', apps: { terminal: {} }, dateien: {}, ...m });
const sw = (id) => ({ id, art: 'switch', name: id, x: 0, y: 0, ports: 8 });
const router = (id, ips, m = {}) => ({ id, art: 'router', name: id, x: 0, y: 0, nics: ips.map((i) => nic(...[].concat(i))), gateway: '', auto: false, routen: [], ...m });
const kabel = (...l) => l.map((s) => { const [a, b] = s.split(' ').map((x) => { const [i, p] = x.split(':'); return [i, +p]; }); return { a, b }; });
const starte = (knoten, k) => { const n = new N.Netz({ knoten, kabel: k }); n.start(); return n; };
const tippe = async (n, g, z) => { let t = ''; await n.laeuft(fuehreAus(n, n.geraet(g), z, (x) => { t += x; })); return t; };

const zwei = () => starte([pc('A', '192.168.0.10', { gateway: '192.168.0.1' }), pc('B', '192.168.1.20', { gateway: '192.168.1.1' }), sw('s'), router('R', ['192.168.0.1', '192.168.1.1'])], kabel('A:0 s:0', 's:1 R:0', 'B:0 R:1'));

test('Adressen', () => {
  assert.equal(N.maskeLaenge('255.255.224.0'), 19);
  assert.equal(N.maskeLaenge('255.0.255.0'), null);
  assert.ok(N.imNetz('192.168.33.5', '192.168.32.0', '255.255.224.0'));
  assert.equal(N.istIp('300.1.1.1'), false);
});

test('Ping über einen Router, ARP nur im eigenen Netz, TTL sinkt', async () => {
  const n = zwei(), r = await n.laeuft(n.ping(n.geraet('A'), '192.168.1.20'));
  assert.equal(r.ok, true);
  assert.equal(r.ttl, 63);
  assert.deepEqual([...n.geraet('A').arp.keys()], ['192.168.0.1']);
  assert.equal(n.geraet('s').sat.size, 2);
  assert.deepEqual(n.geraet('A').log[0].map((l) => l.protokoll), ['ARP', 'ARP', 'ICMP', 'ICMP']);
});

test('Ohne oder mit falschem Gateway geht es nicht', async () => {
  for (const g of ['', '192.168.1.1']) { const n = zwei(); n.geraet('A').gateway = g; const r = await n.laeuft(n.ping(n.geraet('A'), '192.168.1.20')); assert.equal(r.ok, false); assert.equal(r.text, 'Zielnetz nicht erreichbar'); }
});

const drei = (m1 = {}, m2 = {}) => starte([pc('A', '192.168.0.10', { gateway: '192.168.0.1' }), pc('C', '192.168.2.20', { gateway: '192.168.2.1' }), router('R1', ['192.168.0.1', ['10.0.0.1', '255.255.255.252']], m1), router('R2', [['10.0.0.2', '255.255.255.252'], '192.168.2.1'], m2)], kabel('A:0 R1:0', 'R1:1 R2:0', 'R2:1 C:0'));
test('Routing über zwei Router: leer, von Hand, automatisch', async () => {
  let n = drei(), r = await n.laeuft(n.ping(n.geraet('A'), '192.168.2.20'));
  assert.equal(r.ok, false); assert.equal(r.von, '192.168.0.1'); assert.equal(r.typ, 3);
  n = drei({ routen: [{ ziel: '192.168.2.0', maske: '255.255.255.0', gateway: '10.0.0.2' }] });
  assert.equal((await n.laeuft(n.ping(n.geraet('A'), '192.168.2.20'))).ok, false, 'Rückweg fehlt');
  n = drei({ routen: [{ ziel: '192.168.2.0', maske: '255.255.255.0', gateway: '10.0.0.2' }] }, { routen: [{ ziel: '192.168.0.0', maske: '255.255.255.0', gateway: '10.0.0.1' }] });
  assert.equal((await n.laeuft(n.ping(n.geraet('A'), '192.168.2.20'))).ttl, 62);
  n = drei({ auto: true }, { auto: true });
  assert.ok((await n.laeuft(n.ping(n.geraet('A'), '192.168.2.20'))).ok);
  const t = await tippe(n, 'A', 'traceroute 192.168.2.20');
  assert.match(t, /1 {2}192\.168\.0\.1[\s\S]*2 {2}10\.0\.0\.2[\s\S]*3 {2}192\.168\.2\.20[\s\S]*Ziel erreicht/);
});

test('Ausfall eines Routers: automatisches Routing findet den Umweg', async () => {
  const a = { auto: true }, z = '255.255.255.252';
  const n = starte([pc('A', '192.168.0.10', { gateway: '192.168.0.1' }), pc('B', '192.168.9.10', { gateway: '192.168.9.1' }), router('R1', ['192.168.0.1', ['10.0.1.1', z], ['10.0.2.1', z]], a), router('R2', [['10.0.1.2', z], ['10.0.3.1', z]], a), router('R3', [['10.0.2.2', z], ['10.0.4.1', z]], a), router('R5', [['10.0.4.2', z], ['10.0.5.1', z]], a), router('R4', ['192.168.9.1', ['10.0.3.2', z], ['10.0.5.2', z]], a)],
    kabel('A:0 R1:0', 'R1:1 R2:0', 'R2:1 R4:1', 'R1:2 R3:0', 'R3:1 R5:0', 'R5:1 R4:2', 'R4:0 B:0'));
  assert.equal((await n.laeuft(n.ping(n.geraet('A'), '192.168.9.10'))).ttl, 61);
  n.plan.kabel.splice(1, 1); n.kabelNeu();
  assert.equal((await n.laeuft(n.ping(n.geraet('A'), '192.168.9.10'))).ttl, 60);
});

test('Schleife aus Switches führt nicht zum Rundrufsturm', async () => {
  const n = starte([pc('A', '10.0.0.1'), pc('B', '10.0.0.2'), sw('s'), sw('t'), sw('u')], kabel('A:0 s:0', 's:1 t:1', 't:2 u:2', 'u:1 s:2', 'B:0 u:0'));
  assert.ok((await n.laeuft(n.ping(n.geraet('A'), '10.0.0.2'))).ok);
});

const dhcpNetz = () => [pc('D', '192.168.0.2', { dhcpServer: { aktiv: true, von: '192.168.0.3', bis: '192.168.0.4', gateway: '192.168.0.1', dns: '192.168.0.2' } }), pc('X', '', { dhcp: true }), pc('Y', '', { dhcp: true }), pc('Z', '', { dhcp: true }), sw('s')];
test('DHCP: Discover, Offer, Request, Ack; Adressen gehen aus', async () => {
  const n = starte(dhcpNetz(), kabel('D:0 s:0', 'X:0 s:1', 'Y:0 s:2', 'Z:0 s:3'));
  await n.laeuft(n.schlaf(30000));
  const ips = ['X', 'Y', 'Z'].map((x) => n.geraet(x).nics[0].ip);
  assert.deepEqual([...ips].sort(), ['0.0.0.0', '192.168.0.3', '192.168.0.4']);
  assert.equal(n.geraet('X').gateway, '192.168.0.1');
  const l = n.geraet('X').log[0].filter((x) => x.protokoll === 'DHCP' && x.ebenen.at(-1).felder.some(([k, v]) => k.startsWith('MAC') && v === n.geraet('X').nics[0].mac)).map((x) => x.text.split(':')[0]);
  assert.deepEqual(l, ['Discover', 'Offer', 'Request', 'Acknowledgement']);
});

const web = (m = {}) => {
  const w = pc('W', '192.168.1.20', { gateway: '192.168.1.1', ...m }), d = pc('N', '192.168.0.53', { gateway: '192.168.0.1' }), a = pc('A', '192.168.0.10', { gateway: '192.168.0.1', dns: '192.168.0.53' });
  N.installiere(w, 'webserver'); N.installiere(d, 'dns');
  w.dateien['gross.html'] = 'x'.repeat(5000);
  d.eintraege = [{ name: 'schule.local', typ: 'A', wert: '192.168.1.20' }];
  return [a, d, w, sw('s'), router('R', ['192.168.0.1', '192.168.1.1'])];
};
const webKabel = () => kabel('A:0 s:0', 'N:0 s:1', 's:2 R:0', 'W:0 R:1');
test('Webseite per Name: DNS, TCP, HTTP', async () => {
  const n = starte(web(), webKabel()), g = n.geraet('A');
  const r = await n.laeuft(n.hole(g, 'http://schule.local'));
  assert.equal(r.status, 200); assert.match(r.text, /Willkommen/);
  await n.laeuft(n.schlaf(20000));
  const l = g.log[0].map((x) => x.protokoll + ' ' + x.text);
  for (const s of ['[SYN]', '[SYN, ACK]', 'GET / HTTP/1.1', '200 OK', '[FIN, ACK]', 'Antwort: schule.local A 192.168.1.20']) assert.ok(l.some((x) => x.includes(s)), s + '\n' + l.join('\n'));
  assert.equal(g.tcp.size, 0); assert.equal(n.geraet('W').tcp.size, 0);
  assert.equal((await n.laeuft(n.hole(g, 'schule.local/gross.html'))).text.length, 5000);
  assert.equal((await n.laeuft(n.hole(g, 'schule.local/nix'))).status, 404);
  assert.match((await n.laeuft(n.hole(g, 'gibtsnicht.de'))).fehler, /kennt den Namen/);
  assert.match((await n.laeuft(n.hole(g, '192.168.0.53'))).fehler, /abgelehnt/);
});

test('Firewall: nur Port 80 von außen, Antworten kommen durch', async () => {
  const p = web(), r = p.at(-1);
  r.firewall = { aktiv: true, standard: 'verwerfen', regeln: [{ quelle: '', ziel: '192.168.1.20', zmaske: '255.255.255.255', protokoll: 'TCP', port: '80', aktion: 'zulassen' }] };
  const n = starte(p, webKabel());
  assert.equal((await n.laeuft(n.hole(n.geraet('A'), 'schule.local'))).status, 200);
  assert.equal((await n.laeuft(n.ping(n.geraet('A'), '192.168.1.20'))).ok, false);
  const q = web(); N.installiere(q[0], 'firewall');
  const m = starte(q, webKabel());
  assert.equal((await m.laeuft(m.hole(m.geraet('A'), 'schule.local'))).status, 200, 'eigene Anfragen gehen');
  assert.equal((await m.laeuft(m.ping(m.geraet('W'), '192.168.0.10'))).ok, false, 'von außen nicht');
});

test('E-Mail zwischen zwei Servern mit MX-Eintrag', async () => {
  const d = pc('N', '10.0.0.53'), s1 = pc('S1', '10.0.0.1', { dns: '10.0.0.53' }), s2 = pc('S2', '10.0.0.2', { dns: '10.0.0.53' }), a = pc('A', '10.0.0.11', { dns: '10.0.0.53' }), b = pc('B', '10.0.0.12', { dns: '10.0.0.53' });
  N.installiere(d, 'dns'); d.eintraege = [{ name: 'zwei.de', typ: 'MX', wert: 'mail.zwei.de' }, { name: 'mail.zwei.de', typ: 'A', wert: '10.0.0.2' }];
  for (const [s, dom, k] of [[s1, 'eins.de', 'anna'], [s2, 'zwei.de', 'bob']]) { N.installiere(s, 'mailserver'); s.mail = { domain: dom, konten: [{ name: k, passwort: 'geheim' }] }; }
  for (const [x, adr, s] of [[a, 'anna@eins.de', '10.0.0.1'], [b, 'bob@zwei.de', '10.0.0.2']]) { N.installiere(x, 'mailprogramm'); Object.assign(x.konto, { adresse: adr, smtp: s, pop3: s, benutzer: adr.split('@')[0], passwort: 'geheim' }); }
  const n = starte([d, s1, s2, a, b, sw('s')], kabel('N:0 s:0', 'S1:0 s:1', 'S2:0 s:2', 'A:0 s:3', 'B:0 s:4'));
  assert.equal(await n.laeuft(n.sendeMail(n.geraet('A'), { an: 'bob@zwei.de', betreff: 'Hallo', text: 'Wie geht es dir?' })), true);
  await n.laeuft(n.schlaf(60000));
  assert.deepEqual(await n.laeuft(n.holeMails(n.geraet('B'))), { neu: 1 });
  assert.match(b.konto.eingang[0], /Betreff: Hallo[\s\S]*Wie geht es dir/);
  b.konto.passwort = 'falsch';
  assert.match((await n.laeuft(n.holeMails(n.geraet('B')))).fehler, /Passwort falsch/);
});

test('Befehlszeile', async () => {
  const n = zwei();
  for (const [z, r] of [['help', /ipconfig/], ['ipconfig', /192\.168\.0\.10/], ['ping 192.168.1.20', /4 Pakete gesendet, 4 empfangen, 0 % Verlust/], ['arp', /02:00/], ['route', /0\.0\.0\.0 +0\.0\.0\.0 +192\.168\.0\.1/], ['ping 192.168.0.99', /0 empfangen/], ['ping schule.de', /kein DNS/], ['quatsch', /Unbekannter Befehl/], ['netstat', /Proto/], ['ping', /fehlt/]]) assert.match(await tippe(n, 'A', z), r, z);
});

test('Prüfblock', async () => {
  const p = { knoten: web(), kabel: webKabel() };
  const r = await N.pruefe(p, { ping: 'A -> W; A -> schule.local', http: 'A -> http://schule.local = Willkommen', dns: 'A -> schule.local = 192.168.1.20', geraete: 'rechner 3; router 1' });
  assert.deepEqual(r.filter((x) => !x.ok), []);
  assert.equal(r.length, 6);
});

// ---- Filius-Dateien aus dem Kurs
const lade = async (f) => { const b = fs.readFileSync(new URL(`../../inhalt/lb7-rechnernetze/material/${f}.fls`, import.meta.url)); return ausFilius(await ausZip(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), (n) => n.endsWith('projekt/konfiguration.xml'))); };
test('Filius: alle Dateien aus dem Kurs lassen sich öffnen', async () => {
  for (const [f, k, c] of [['ip-adressen', 2, 1], ['gateway', 5, 4], ['dhcp', 4, 3], ['dns_web', null, null], ['netz_fehlersuche', null, null], ['client-server', null, null]]) {
    const { plan, hinweise } = await lade(f);
    if (k) assert.deepEqual([plan.knoten.length, plan.kabel.length], [k, c], f);
    assert.ok(plan.knoten.length > 1 && plan.kabel.length > 0, f);
    console.log(f, plan.knoten.length, 'Geräte', plan.kabel.length, 'Kabel', hinweise.join(' | '), plan.knoten.map((x) => `${x.name}[${(x.nics ?? []).map((y) => y.ip + '/' + N.maskeLaenge(y.maske))}${x.dhcp ? ' dhcp' : ''}${x.gateway ? ' gw ' + x.gateway : ''} ${Object.keys(x.apps ?? {})}]`).join(' '));
  }
});
test('Filius: dns_web.fls läuft wie im Kurs beschrieben', async () => {
  const { plan } = await lade('dns_web');
  const n = new N.Netz(plan); n.start();
  await n.laeuft(n.schlaf(40000));
  const nb = [...n.geraete.values()].filter((g) => g.k.art === 'notebook' && g.k.dhcp);
  assert.ok(nb.length >= 2);
  for (const g of nb) { assert.notEqual(g.nics[0].ip, '0.0.0.0', g.k.name); const r = await n.laeuft(n.hole(g, 'gdp.de')); assert.equal(r.status, 200, JSON.stringify(r)); }
});

test('VLAN: Trennung am Switch, Trunk zwischen Switches, Router mit VLAN-Schnittstellen, Prüfen', async () => {
  const an = async (n, a, b) => (await n.laeuft(n.ping(n.geraet(a), b))).ok, vs = (id, vlan) => ({ ...sw(id), vlan });
  const l = [pc('A', '10.0.0.1'), pc('B', '10.0.0.2'), pc('C', '10.0.0.3'), pc('D', '10.0.0.4'), vs('s', { 0: 10, 1: 20, 7: 'trunk' }), vs('t', { 0: 10, 1: 20, 7: 'trunk' })], k = kabel('A:0 s:0', 'B:0 s:1', 'C:0 t:0', 'D:0 t:1', 's:7 t:7'), n = starte(l, k);
  assert.deepEqual([await an(n, 'A', '10.0.0.3'), await an(n, 'A', '10.0.0.2'), await an(n, 'A', '10.0.0.4'), await an(n, 'B', '10.0.0.4')], [true, false, false, true]); assert.ok([...n.geraet('t').sat.values()].every((e) => [10, 20].includes(e.vlan))); assert.deepEqual(n.segment('A', 0).map(([g]) => g.id), ['C']); assert.deepEqual(N.hinweise({ knoten: l, kabel: k }), []);
  assert.match(N.hinweise({ knoten: [...l.slice(0, 5), vs('t', { 0: 10, 7: 10 })], kabel: k }).map((h) => h.text).join(), /nur ein Ende/);
  const { BEISPIELE } = await import('../apps/netz/beispiele.js'), plan = BEISPIELE.at(-1).plan(), spur = [], m = new N.Netz(structuredClone(plan), { beiRahmen: (r) => spur.push([r.von, r.rahmen.vlan]) }); m.start(); const g = (x) => m.nachName(x), r = await m.laeuft(m.ping(g('Vertrieb 1'), '172.16.0.70')); assert.ok(r.ok); assert.equal(r.ttl, 63); const rid = g('Router').id; assert.deepEqual([...new Set(spur.filter(([v]) => v === rid).map(([, v]) => v))].sort(), [10, 20]); assert.ok(spur.filter(([v]) => m.geraet(v).k.art === 'rechner').every(([, v]) => v === undefined)); assert.deepEqual(m.tabelle(g('Router')).map((x) => x.nic), [1, 2]);
  assert.ok((await N.pruefe(plan, { vlan: 'Vertrieb 1 = 10; Router = trunk', ping: 'Vertrieb 1 -> Vertrieb 2; Vertrieb 1 -> Entwicklung 1' })).every((x) => x.ok)); assert.ok((await N.pruefe(plan, { vlan: 'Vertrieb 1 = 20' })).some((x) => !x.ok)); assert.match(m.geraet(rid).log[1][0].ebenen[0].felder.at(-1).join(), /VLAN-Markierung,10/);
  const alt = ausFilius(await ausZip((await alsFilius(plan)).buffer, /konfiguration\.xml$/)); assert.equal(alt.plan.kabel.length, 5); assert.deepEqual(alt.plan.knoten.find((k) => k.art === 'router').nics.map((c) => c.ip), ['172.16.0.1']); const { bericht } = await import('../apps/netz/bericht.js'), b = bericht({ plan }); assert.match(b, /Trunk/); assert.match(b, /1, VLAN 10/);
});

// ---- Diagnose „Wo bleibt das Paket?“: Gerät und Grund müssen stimmen
const befund = async (n, ziel, von = 'A') => { const r = await diagnose(n, von, ziel); return { ...r, t: r.text.join(' ') }; };
const stoppe = (n, id, d) => { n.geraet(id).k.apps[d].aktiv = false; n.stoppeDienst(n.geraet(id), d); };
const prueft = async (n, ziel, ok, muster, orte, von) => { const r = await befund(n, ziel, von); assert.equal(r.ok, ok, r.t); assert.match(r.t, muster); if (orte) assert.deepEqual([...r.orte].sort(), [...orte].sort(), r.t); };

test('Diagnose: Gateway und Kabel, gleiches Urteil wie der Ping', async () => {
  for (const [aendere, ok, muster, orte] of [
    [() => {}, true, /nichts falsch/, []],
    [(n) => { n.geraet('A').gateway = ''; }, false, /kein Standard-Gateway eingetragen/, ['A']],
    [(n) => { n.geraet('B').gateway = ''; }, false, /Auf dem Rückweg.*B: .*kein Standard-Gateway/, ['B']],
    [(n) => { n.geraet('A').gateway = '192.168.0.2'; }, false, /Kein Gerät im Netz hat die IP-Adresse 192\.168\.0\.2/, ['A']],
    [(n) => { n.plan.kabel.splice(2, 1); n.kabelNeu(); }, false, /R, Schnittstelle 2: Hier steckt kein Kabel/, ['R']],
  ]) {
    const n = zwei(); aendere(n);
    await prueft(n, '192.168.1.20', ok, muster, orte);
    assert.equal((await n.laeuft(n.ping(n.geraet('A'), '192.168.1.20'))).ok, ok, String(muster));
  }
});

test('Diagnose: Routing, VLAN, DNS, Webserver, DHCP, Firewall', async () => {
  await prueft(drei(), '192.168.2.20', false, /R1.*(Route|Routingtabelle)/, null);
  await prueft(drei({ routen: [{ ziel: '192.168.2.0', maske: '255.255.255.0', gateway: '10.0.0.2' }] }), '192.168.2.20', false, /Rückweg.*R2/, null);
  const vs = (id, vlan) => ({ ...sw(id), vlan });
  await prueft(starte([pc('A', '10.0.0.1'), pc('B', '10.0.0.2'), vs('s', { 0: 10, 1: 20 })], kabel('A:0 s:0', 'B:0 s:1')), '10.0.0.2', false, /VLAN 10.*VLAN 20/, ['s', 'A', 'B']);
  let p = web(); p[0].dns = '';
  await prueft(starte(p, webKabel()), 'schule.local', false, /kein DNS-Server eingetragen/, ['A']);
  let n = starte(web(), webKabel()); stoppe(n, 'N', 'dns');
  await prueft(n, 'schule.local', false, /DNS-Server ist dort installiert, aber gestoppt/, ['N']);
  await prueft(starte(web(), webKabel()), 'http://falsch.de', false, /kennt den Namen falsch\.de nicht/, ['N']);
  n = starte(web(), webKabel()); stoppe(n, 'W', 'webserver');
  await prueft(n, 'http://schule.local', false, /Webserver dort ist aber gestoppt/, ['W']);
  p = dhcpNetz().slice(0, 3).concat(sw('s')); p[0].dhcpServer.aktiv = false;
  n = starte(p, kabel('D:0 s:0', 'X:0 s:1', 'Y:0 s:2')); await n.laeuft(n.schlaf(30000));
  await prueft(n, 'dhcp', false, /DHCP-Server .*ausgeschaltet/, ['D'], 'X');
  p = web(); p.at(-1).firewall = { aktiv: true, standard: 'verwerfen', regeln: [] };
  await prueft(starte(p, webKabel()), '192.168.1.20', false, /R: Die Firewall verwirft/, ['R']);
});

test('Diagnose: in der Fehlersuche abgeschaltet, Hinweise verraten nichts', async () => {
  const n = zwei(); n.plan.ohneHilfe = true;
  assert.deepEqual(await diagnose(n, 'A', '192.168.1.20'), { ok: false, orte: [], text: [AUS] });
  assert.equal(await tippe(n, 'A', 'diagnose 192.168.1.20'), AUS + '\n');
  const p = { knoten: [pc('A', '192.168.0.10', { gateway: '10.9.9.9' }), sw('s')], kabel: kabel('A:0 s:0'), ohneHilfe: true };
  const r = await N.pruefe(p, { geraete: 'rechner 1' });
  assert.ok(r.every((x) => !x.text.includes('10.9.9.9')), JSON.stringify(r));
});

test('Geänderte Firewall-Regeln gelten sofort, auch für laufende Verbindungen', async () => {
  const p = web(), r = p.at(-1);
  r.firewall = { aktiv: true, standard: 'zulassen', regeln: [] };
  const n = starte(p, webKabel()), an = async () => (await n.laeuft(n.ping(n.geraet('A'), '192.168.1.20'))).ok;
  assert.equal(await an(), true);
  n.geraet('R').k.firewall.standard = 'verwerfen';
  assert.equal(await an(), false);
});

test('Ping an die Broadcastadresse: Antwort mit der eigenen Adresse', async () => {
  const n = starte([pc('A', '192.168.0.10'), pc('B', '192.168.0.11'), sw('s')], kabel('A:0 s:0', 'B:0 s:1'));
  const r = await n.laeuft(n.ping(n.geraet('A'), '192.168.0.255'));
  assert.equal(r.von, '192.168.0.11');
});

test('Meldungen: ungültige IP, fehlendes Mailkonto, Prozentzeichen in der Adresse', async () => {
  const p = web(); N.installiere(p[0], 'mailprogramm');
  const n = starte(p, webKabel());
  assert.match(await tippe(n, 'A', 'ping 192.168.1.300'), /keine gültige IP-Adresse/);
  assert.match(await n.laeuft(n.sendeMail(n.geraet('A'), { an: 'x@y.de', betreff: '', text: '' })), /kein E-Mail-Konto/);
  assert.equal((await n.laeuft(n.hole(n.geraet('A'), 'schule.local/100%'))).status, 404);
});

test('Routen von Hand: fehlerhafte werden benannt und nicht weitergegeben', () => {
  const k = router('R', ['192.168.0.1', '192.168.1.1']), f = (ziel, maske, gateway) => N.routenFehler(k, { ziel, maske, gateway })?.feld;
  assert.deepEqual([f('', '255.255.255.0', ''), f('10.0.0.0', '255.0.255.0', '192.168.0.2'), f('10.0.0.0', '255.0.0.0', '192.168.0.1'), f('10.0.0.0', '255.0.0.0', '10.0.0.1'), f('10.0.0.0', '255.0.0.0', '192.168.0.2')], ['ziel', 'maske', 'gateway', 'gateway', undefined]);
  const n = drei({ auto: true, routen: [{ ziel: '', maske: '255.255.255.0', gateway: '' }] }, { auto: true });
  assert.ok(!n.tabelle(n.geraet('R2')).some((r) => !r.ziel));
});

test('Neue Geräte: eindeutige Namen und Adressen', () => {
  const plan = { knoten: [], kabel: [] }, neu = (art) => { const k = N.neuesGeraet(plan, art, 0, 0); plan.knoten.push(k); return k; };
  const l = [neu('rechner'), neu('router'), neu('rechner'), neu('router'), neu('notebook')];
  plan.knoten.splice(plan.knoten.indexOf(l[0]), 1); neu('rechner'); neu('rechner');
  const namen = plan.knoten.map((k) => k.name), ips = plan.knoten.flatMap((k) => k.nics.map((c) => c.ip)).filter(Boolean);
  assert.equal(new Set(namen).size, namen.length, namen.join());
  assert.equal(new Set(ips).size, ips.length, ips.join());
});

test('Prüfblock: „routing: von Hand“ verlangt ausgeschaltetes automatisches Routing', async () => {
  const p = { knoten: [router('R', ['192.168.0.1', '192.168.1.1'], { auto: true })], kabel: [] };
  assert.equal((await N.pruefe(p, { routing: 'von Hand' })).at(-1).ok, false);
  p.knoten[0].auto = false;
  assert.equal((await N.pruefe(p, { routing: 'von Hand' })).at(-1).ok, true);
});

test('Filius: „IP-Adresse als Name“ bleibt beim Öffnen und Speichern erhalten', async () => {
  const { plan } = await lade('gateway'), r = plan.knoten.filter((k) => N.istRechner(k));
  assert.ok(r.length && r.every((k) => k.ipName && N.nameVon(k) === k.nics[0].ip));
  r[0].nics[0].ip = '192.168.0.77';
  const z = ausFilius(await ausZip((await alsFilius(plan)).buffer, /konfiguration\.xml$/)).plan.knoten.find((k) => k.nics?.[0].ip === '192.168.0.77');
  assert.equal(N.nameVon(z), '192.168.0.77'); assert.ok(z.ipName);
});

test('Diagnose: doppelte Adresse mit gefüllter ARP-Tabelle, gleiches Urteil wie der Ping', async () => {
  const n = starte([pc('A', '192.168.0.10'), pc('B', '192.168.0.30'), pc('C', '192.168.0.30'), sw('s')], kabel('A:0 s:0', 'B:0 s:1', 'C:0 s:2'));
  const an = async (g) => (await n.laeuft(n.ping(n.geraet(g), '192.168.0.10'))).ok;
  await an('B'); await an('C'); // A merkt sich für .30 jetzt C
  assert.equal(await an('B'), false);
  await prueft(n, '192.168.0.10', false, /doppelt/, null, 'B');
});

test('Diagnose: unpassende Kabelenden zwischen zwei Switches werden als Ursache genannt', async () => {
  const vs = (id, vlan) => ({ ...sw(id), vlan }), netz = (s, t) => starte([pc('A', '10.0.0.1'), pc('C', '10.0.0.3'), s, t], kabel('A:0 S:0', 'S:2 T:0', 'C:0 T:1'));
  for (const [s, t, muster] of [
    [vs('S', { 0: 10, 2: 10 }), vs('T', { 0: 'trunk', 1: 10 }), /zwischen S und T ist nur ein Ende des Kabels als Trunk/i],
    [sw('S'), vs('T', { 0: 'trunk', 1: 10 }), /S benutzt keine VLANs/],
  ]) {
    const n = netz(s, t), r = await befund(n, '10.0.0.3');
    assert.equal(r.ok, false); assert.match(r.t, muster); assert.ok(r.orte.includes('S') && r.orte.includes('T'), r.orte.join());
    assert.equal((await n.laeuft(n.ping(n.geraet('A'), '10.0.0.3'))).ok, false);
  }
});

test('Diagnose: verschiedene Subnetze ohne Router, Adresse mit Pfad, DHCP-Meldungen', async () => {
  await prueft(starte([pc('A', '192.168.0.10'), pc('B', '192.168.1.20'), sw('s')], kabel('A:0 s:0', 'B:0 s:1')), '192.168.1.20', false, /ohne Router im selben Netz.*im selben Subnetz/, ['A']);
  let n = starte(web(), webKabel()); stoppe(n, 'W', 'webserver');
  await prueft(n, 'schule.local/seite', false, /Webserver dort ist aber gestoppt/, ['W']);
  const vs = { ...sw('s'), vlan: { 0: 20, 1: 10 } };
  n = starte([...dhcpNetz().slice(0, 2), vs], kabel('D:0 s:0', 'X:0 s:1')); await n.laeuft(n.schlaf(30000));
  await prueft(n, 'dhcp', false, /Ein Broadcast bleibt in seinem VLAN/, null, 'X');
  n = starte([...dhcpNetz().slice(0, 2), sw('s')], kabel('D:0 s:0', 'X:0 s:1'));
  await n.laeuft(n.schlaf(150)); // die Anfrage ist unterwegs
  assert.equal(n.geraet('X').dhcpStatus, 'sucht');
  await prueft(n, 'dhcp', true, /fragt gerade beim DHCP-Server an/, [], 'X');
});

test('Diagnose: doppelte Adresse, Ping klappt trotzdem: kein „nichts falsch“, sondern die doppelte Adresse', async () => {
  const drillinge = () => starte([pc('A', '192.168.0.10'), pc('B', '192.168.0.30'), pc('C', '192.168.0.30'), sw('s')], kabel('A:0 s:0', 'B:0 s:1', 'C:0 s:2'));
  const eigen = () => starte([pc('A', '192.168.0.10'), pc('B', '192.168.0.20'), pc('C', '192.168.0.10'), sw('s')], kabel('A:0 s:0', 'B:0 s:1', 'C:0 s:2'));
  // Gateway doppelt, A kennt aber schon die MAC-Adresse des Routers: Im Versuch fragt niemand mehr per ARP.
  const tor = () => starte([pc('A', '192.168.0.10', { gateway: '192.168.0.1' }), pc('X', '192.168.0.1'), pc('B', '192.168.1.20', { gateway: '192.168.1.1' }), sw('s'), router('R', ['192.168.0.1', '192.168.1.1'])], kabel('A:0 s:0', 'X:0 s:1', 's:2 R:0', 'B:0 R:1'));
  for (const [bau, ziel, orte, vorher] of [[drillinge, '192.168.0.30', ['B', 'C']], [drillinge, '192.168.0.30', ['B', 'C'], true], [eigen, '192.168.0.20', ['A', 'C']], [tor, '192.168.1.20', ['R', 'X'], true]]) {
    const n = bau(), ping = () => n.laeuft(n.ping(n.geraet('A'), ziel));
    if (vorher) { await ping(); await ping(); }
    const r = await befund(n, ziel);
    assert.equal(r.ok, true, r.t); assert.equal(r.doppelt, true, r.t);
    assert.match(r.text[0], /ist doppelt vergeben/); assert.match(r.t, /Zurzeit klappt es trotzdem/); assert.doesNotMatch(r.t, /nichts falsch/);
    assert.deepEqual([...r.orte].sort(), orte, r.t);
    assert.equal((await ping()).ok, true, 'gleiches Ergebnis wie der Ping');
  }
});

test('Diagnose: vertipptes Gateway nennt die Router im selben Netz, ein fehlendes Ziel nicht', async () => {
  const n = zwei(); n.geraet('A').gateway = '192.168.0.2';
  await prueft(n, '192.168.1.20', false, /Kein Gerät im Netz hat die IP-Adresse 192\.168\.0\.2\. Router in diesem Netz: 192\.168\.0\.1 \(R\)\./, ['A']);
  const r = await befund(zwei(), '192.168.0.77');
  assert.match(r.t, /Kein Gerät im Netz hat die IP-Adresse 192\.168\.0\.77/); assert.doesNotMatch(r.t, /Router in diesem Netz/);
});

// ---------------------------------------------------------------- Gute Meldungen
// Wichtigste Regel: An richtigen Netzen und richtigen Eingaben erscheint nichts.
const still = (plan, was) => { assert.deepEqual(N.hinweise(plan), [], was); assert.deepEqual(N.tipps(plan, false), [], was); assert.deepEqual(N.tipps(plan, true), [], was); };
const aufgabe = (slug) => { const t = fs.readFileSync(new URL(`../aufgaben/${slug}.md`, import.meta.url), 'utf8'); return JSON.parse(t.match(/^```app netz [^\n]+\n(\{.*\})$/m)[1]).plan; };
const geraetIm = (plan, n) => plan.knoten.find((k) => k.name === n || k.nics?.some((c) => c.ip === n));

test('Keine falschen Hinweise: Beispiele, Kursdateien, Aufgabenlösungen', async () => {
  for (const b of BEISPIELE) still(b.plan(), b.titel);
  for (const f of ['ip-adressen', 'gateway', 'dhcp', 'dns_web', 'client-server']) still((await lade(f)).plan, f);
  // Die Fehlersuche hat ihre Fehler mit Absicht, mehr als die kommt nicht dazu.
  const such = (await lade('netz_fehlersuche')).plan;
  assert.equal(N.hinweise(such).length, 1); assert.equal(N.tipps(such, true).length, 0);
  assert.deepEqual(N.tipps(such, false).map((t) => t.text.slice(0, 30)), ['DHCP 2: Der DHCP-Server vertei', 'DHCP 1: Kein Router hat die Ad']);
  const such2 = aufgabe('netz-fehlersuche');
  geraetIm(such2, 'Platz 1').nics[0].ip = '192.168.1.11'; geraetIm(such2, 'Platz 2').gateway = '192.168.1.1'; such2.kabel.push({ a: [geraetIm(such2, 'Drucker').id, 0], b: [geraetIm(such2, 'Switch Keller').id, 3] });
  still(such2, 'netz-fehlersuche gelöst');
  const web2 = aufgabe('dns-und-web'); geraetIm(web2, 'DNS').eintraege.push({ typ: 'A', name: 'schule.local', wert: '192.168.3.2' }); still(web2, 'dns-und-web gelöst');
  const routen = baue([['notebook', 'A', 0, 0, { ip: '192.168.0.10', gateway: '192.168.0.1' }], ['notebook', 'C', 0, 0, { ip: '192.168.2.20', gateway: '192.168.2.1' }], ['router', 'R1', 0, 0, { nics: ['192.168.0.1', '10.0.0.1'] }], ['router', 'R2', 0, 0, { nics: ['10.0.0.2', '192.168.2.1'] }]], [['A', 'R1'], ['R1', 'R2'], ['C', 'R2']]);
  const [r1, r2] = [geraetIm(routen, 'R1'), geraetIm(routen, 'R2')];
  r1.nics[1].maske = r2.nics[0].maske = '255.255.255.252'; r1.auto = r2.auto = false;
  r1.routen = [{ ziel: '192.168.2.0', maske: '255.255.255.0', gateway: '10.0.0.2' }, { ziel: '', maske: '255.255.255.0', gateway: '' }];
  r2.routen = [{ ziel: '0.0.0.0', maske: '0.0.0.0', gateway: '10.0.0.1' }];
  r1.firewall = { aktiv: true, standard: 'verwerfen', regeln: [{ quelle: '192.168.0.0', qmaske: '255.255.255.0', ziel: '', zmaske: '', protokoll: 'ICMP', port: '', aktion: 'zulassen' }, { quelle: '192.168.0.10', qmaske: '', ziel: '192.168.2.20', zmaske: '255.255.255.255', protokoll: 'TCP', port: '80', aktion: 'zulassen' }] };
  still(routen, 'Routen und Firewall');
  // DNS, Mailserver und DHCP richtig ausgefüllt, auch mit Schreibweisen, die der Simulator versteht
  const dienste = BEISPIELE[2].plan(), d = geraetIm(dienste, 'DHCP und DNS');
  d.eintraege.push({ typ: 'A', name: 'Mail.Schule.de.', wert: '10.0.9.80.' }, { typ: 'MX', name: 'schule.de', wert: 'mail.schule.de' }, { typ: 'MX', name: 'gdp.de', wert: '10.0.9.80' }, { typ: 'NS', name: 'de', wert: '10.0.9.80' }, { typ: 'NS', name: '.', wert: 'ns.schule.de' }, { typ: 'A', name: 'ns.schule.de', wert: '10.0.9.80' }, { typ: 'A', name: '', wert: '' });
  d.dhcpServer.fest = [{ mac: geraetIm(dienste, 'Notebook 1').nics[0].mac, ip: '10.0.0.50' }];
  still(dienste, 'Dienste');
});

test('Keine falschen Hinweise: richtige Eingaben', () => {
  const gut = (f, l) => { for (const x of l) assert.equal(f(x), '', `${f.name}(${x})`); };
  const ips = ['0.0.0.0', '10.0.0.1', '127.0.0.1', '172.16.0.70', '192.168.0.255', '255.255.255.255', '8.8.8.8', '1.1.1.1', '192.168.001.010'];
  const namen = ['www.schule.de', 'schule.local', 'gdp.de', 'www.tu-dresden.de', 'localhost', 'web_server', 'Mailserver', 'müller.de', 'a.b.c.d.e.de', 'schule.de.', 'x1', '3sat.de', 'http.de', 'ftp.uni.de', 'https-info.de'];
  gut(A.ipFehler, ips);
  gut(A.maskeFehler, ['255.255.255.0', '255.0.0.0', '255.255.255.252', '255.255.224.0', '0.0.0.0', '255.255.255.255', '255.128.0.0']);
  gut(A.nameFehler, [...namen, '.']);
  gut(A.serverFehler, [...ips, ...namen]);
  for (const befehl of ['ping', 'traceroute', 'tracert', 'host', 'nslookup']) gut((x) => A.zielFehler(x, befehl), [...ips, ...namen]);
  gut(A.webFehler, [...ips, ...namen.filter((n) => n !== 'x1'), 'http://192.168.0.10', 'http://192.168.0.10/', 'HTTP://Schule.de', 'www.schule.de/seite2.html', 'http://www.schule.de/ordner/eine datei.html', 'http://schule.de/?q=a,b#c', 'localhost:80', 'server:8080', 'http://server:8080/a?b=1', '192.168.0.10:80/index.html', 'ftp.uni.de/file']);
  gut(A.mailFehler, ['anna@schule.local', 'a.b+c@x.de', 'Max.Müller@schule.de', 'x_y@sub.domain.org', 'ben@192.168.0.20']);
  gut(A.portFehler, ['1', '25', '80', '110', '55555', '65535']);
  gut(A.domainFehler, ['schule.local', 'gdp.de', 'mail.schule.de']);
  gut(A.kontoFehler, ['anna', 'ben.m', 'Lehrer-1']);
  for (const e of [{ typ: 'A', name: 'www.schule.de', wert: '192.168.0.10' }, { typ: 'A', name: 'www.schule.de', wert: '192.168.0.10.' }, { typ: 'MX', name: 'schule.de', wert: 'mail.schule.de' }, { typ: 'NS', name: '.', wert: '10.0.0.3' }, { typ: 'A', name: '', wert: '' }]) assert.equal(A.dnsNameFehler(e) + A.dnsWertFehler(e), '', JSON.stringify(e));
  // Jeder Satz für eine falsche Adresse: ein Grund, kein leerer Rest
  for (const x of ['300.1.1.1', '192.168.0', '192.168.0.1.5', '192.168.0.', '.1.2.3', '1..2.3', '192.168.0.1/24', '192.168.0.1:80', 'fe80::1', 'pc 1', '"10.0.0.1"', '1000.1.1.1']) assert.match(A.ipFehler(x), /keine gültige IP-Adresse\. \S/, x);
});

test('Keine falschen Hinweise: die Befehle von den Kursseiten', async () => {
  const { plan } = await lade('dns_web'), n = new N.Netz(plan); n.start();
  await n.laeuft(n.schlaf(40000));
  const nb = [...n.geraete.values()].find((g) => g.k.art === 'notebook' && g.k.dhcp);
  for (const z of ['help', '?', 'ipconfig', 'ipconfig /all', 'ifconfig', 'arp', 'arp -a', 'route', 'route print', 'netstat', 'netstat -an', 'dir', 'ls', 'ping gdp.de', 'ping -n 4 gdp.de', 'ping -c 4 gdp.de', 'traceroute gdp.de', 'tracert gdp.de', 'host gdp.de', 'nslookup gdp.de', `ping ${nb.nics[0].ip}`, 'ping localhost', 'ping 127.0.0.1', 'PING gdp.de', '  ping   gdp.de  ']) {
    const t = await tippe(n, nb.id, z);
    assert.doesNotMatch(t, /Unbekannter Befehl|gehör|übergangen|keine gültige|Beschriftung|fehlt|Anführungszeichen/, z + '\n' + t);
  }
  assert.match(await tippe(n, nb.id, 'ping gdp.de'), /4 empfangen/);
  assert.match((await befund(n, 'gdp.de', nb.id)).t, /nichts falsch/);
});

test('Befehlszeile: sagt, was am Befehl nicht stimmt', async () => {
  const n = starte([pc('p1', '192.168.0.10', { name: 'PC 1' }), pc('p2', '192.168.0.11', { name: 'PC 2' }), sw('s')], kabel('p1:0 s:0', 'p2:0 s:1'));
  for (const [z, r] of [['ping "192.168.0.11"', /Tippe: ping 192\.168\.0\.11/], ['ping <192.168.0.11>', /Klammern/], ['ping http://192.168.0.11', /ohne http/], ['ping 192.168.0.11:80', /Ohne Port \(:80\)/], ['ping 192.168.0.11/24', /Ohne \/24/], ['ping 192,168,0,11', /keine Kommas/], ['ping PC 2', /nur die Beschriftung/], ['ping PC2', /nur die Beschriftung/], ['pnig 192.168.0.11', /Meinst du ping\?/], ['ping192.168.0.11', /Leerzeichen: ping 192\.168\.0\.11/], ['ip a', /ipconfig/], ['nslookup', /zum Beispiel: nslookup/], ['cat', /Dateiname/], ['ping 192.168.0.300', /300 ist zu groß/], ['ping -n 10 192.168.0.11', /-n 10 wird übergangen[\s\S]*4 empfangen/], ['ping schule.de', /kein DNS-Server eingetragen/]]) assert.match(await tippe(n, 'p1', z), r, z);
  n.geraet('p1').nics[0].ip = '192.168.0.300';
  assert.match(await tippe(n, 'p1', 'ping 192.168.0.11'), /keine gültige IP-Adresse \(„192\.168\.0\.300“\)/);
  const ohne = starte([pc('X', '', { dhcp: true }), pc('B', '192.168.0.11'), sw('s')], kabel('X:0 s:0', 'B:0 s:1'));
  await ohne.laeuft(ohne.schlaf(30000));
  assert.match(await tippe(ohne, 'X', 'ping 192.168.0.11'), /DHCP/);
  assert.match((await befund(ohne, '192.168.0.11', 'X')).t, /DHCP/);
});

test('E-Mail: kein stilles Verschwinden', async () => {
  const plan = BEISPIELE[3].plan(), n = new N.Netz(plan); n.start();
  const anna = n.nachName('Anna'), sende = (an) => n.laeuft(n.sendeMail(anna, { an, betreff: 'x', text: 'y' }));
  assert.equal(await sende('ben@schule.local'), true);
  assert.match(await sende('carl@schule.local'), /kein Postfach „carl“/);
  assert.match(await sende('ben@anderswo.de'), /MX-Eintrag/);
  anna.k.konto.passwort = 'falsch';
  assert.match((await n.laeuft(n.holeMails(anna))).fehler, /Passwort falsch\. Prüfe beides im Reiter „Konto“/);
  anna.k.konto.pop3 = '192.168.0.99';
  assert.match((await n.laeuft(n.holeMails(anna))).fehler, /^Posteingangsserver \(POP3, Reiter „Konto“\)/);
});

test('Prüfblock: unverstandene Angaben und fehlende VLANs werden benannt', async () => {
  const p = { knoten: web(), kabel: webKabel() };
  for (const spec of [{ pinng: 'A -> W' }, { ping: 'A W' }, { geraete: 'rechner drei' }, { dns: 'A -> schule.local' }]) assert.match((await N.pruefe(p, spec)).map((x) => x.text).join(' '), /Fehler in der Aufgabe/, JSON.stringify(spec));
  const v = BEISPIELE.at(-1).plan(); delete v.knoten.find((k) => k.art === 'switch').vlan;
  const r = await N.pruefe(v, { vlan: 'Vertrieb 1 = 10; Vertrieb 2 = 10' });
  assert.equal(r.filter((x) => /noch nicht eingeschaltet/.test(x.text)).length, 1);
});

test('Hinweise: DNS-Einträge, Firewall, DHCP-Bereich, Routingzeilen', async () => {
  const p = BEISPIELE[2].plan(), d = geraetIm(p, 'DHCP und DNS'), r = geraetIm(p, 'Router'), texte = () => N.tipps(p).map((t) => t.text).join('\n');
  d.eintraege.push({ typ: 'A', name: 'mail.schule.de', wert: 'www.schule.de' });
  assert.match(texte(), /DNS-Eintrag 2: Bei Typ A/);
  d.dhcpServer.von = '192.168.5.10'; d.dhcpServer.bis = '192.168.5.20';
  assert.match(texte(), /Subnetz/);
  r.firewall = { aktiv: false, standard: 'verwerfen', regeln: [{ quelle: '10.0.0.1', qmaske: '24', ziel: '', zmaske: '', protokoll: '*', port: '', aktion: 'zulassen' }] };
  assert.match(texte(), /ausgeschaltet[\s\S]*Regel 1 passt nie/);
  r.auto = false; r.routen = [{ ziel: '10.0.90', maske: '255.255.255.0', gateway: '10.0.9.80' }];
  assert.match(texte(), /Zeile 1 der Routingtabelle wird nicht benutzt/);
  const n = drei({ routen: [{ ziel: '192.168.2', maske: '255.255.255.0', gateway: '10.0.0.2' }] });
  assert.match((await befund(n, '192.168.2.20')).t, /Zeile 1 der Routingtabelle wird nicht benutzt/);
});

test('Diagnose und Webbrowser: Eingabefehler statt „nicht erreichbar“', async () => {
  const n = zwei();
  for (const [z, r] of [['B', /nur die Beschriftung/], ['http//192.168.1.20', /Doppelpunkt/], ['htp://192.168.1.20', /kennt der Webbrowser nicht/], ['https://192.168.1.20', /nur http/], ['"192.168.1.20"', /Anführungszeichen/], ['192.168.1.20/24', /Ohne \/24/]]) assert.match((await befund(n, z)).t, r, z);
  for (const z of ['http//schule.local', 'www,schule,local', 'http://']) assert.match((await n.laeuft(n.hole(n.geraet('A'), z))).fehler, /http|Komma|fehlt/i, z);
  const w = starte(web(), webKabel());
  assert.match((await befund(w, 'http://192.168.1.20/fehlt.html')).t, /404|gibt es (auf diesem Server )?nicht|fehlt/);
});

test('Dateien: kaputte und fremde werden benannt, fremde Python-Pakete weitergereicht', async () => {
  const datei = (name, b) => ({ name, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }), zip = async (d) => new Uint8Array(await new Blob([await machZip(d)]).arrayBuffer());
  const xml = '<?xml version="1.0"?><java><object class="java.util.LinkedList"></object></java>', leer = await zip({ 'projekt/konfiguration.xml': xml });
  await assert.rejects(netzDatei.lies(datei('leer.fls', leer), {}), /keine Geräte, es wurde nichts geändert/);
  await assert.rejects(netzDatei.lies(datei('halb.fls', leer.slice(0, 60)), {}), /beschädigt oder unvollständig/);
  await assert.rejects(netzDatei.lies(datei('p.zip', await zip({ 'netz.fls': 'x' })), {}), /Entpacke das Archiv zuerst/);
  assert.equal(await netzDatei.lies(datei('p.zip', await zip({ 'main.py': 'print(1)' })), {}), null);
  assert.equal(await netzDatei.lies(datei('p.zip', await zip({ 'main.py': 'print(1)', 'netz.fls': 'x' })), {}), null);
  assert.throws(() => netzDatei.kennt({ plan: { knoten: [{ art: 'rechner', nics: [] }] } }), /unvollständig oder beschädigt/);
  assert.equal(netzDatei.kennt({ plan: { knoten: 5 } }), null);
  assert.ok(netzDatei.kennt({ plan: BEISPIELE[0].plan() }));
});

// ---------------------------------------------------------------- Gegenprüfung: richtige Eingaben bleiben ohne Meldung
const bereit = async (knoten, k) => { const n = starte(knoten, k); await n.laeuft(n.schlaf(40000)); return n; };

test('Ohne gültige Maske: an sich selbst geht es trotzdem', async () => {
  const a = pc('A', '192.168.0.10'); a.nics[0].maske = '/24';
  const n = starte([a, sw('s')], kabel('A:0 s:0'));
  for (const z of ['192.168.0.10', '127.0.0.1', 'localhost']) assert.match(await tippe(n, 'A', 'ping ' + z), /4 empfangen/, z);
  assert.match(await tippe(n, 'A', 'ping 192.168.0.11'), /keine gültige Subnetzmaske/);
});

test('DHCP-Client mit unbrauchbarer Antwort: Der Rat zeigt auf den DHCP-Server', async () => {
  const d = pc('D', '192.168.0.2', { dhcpServer: { aktiv: true, von: '192.168.0.3', bis: '192.168.0.9', gateway: '', dns: '', fest: [] } });
  d.nics[0].maske = '24';
  const n = await bereit([d, pc('X', '', { dhcp: true }), sw('s')], kabel('D:0 s:0', 'X:0 s:1'));
  const t = await tippe(n, 'X', 'ping 192.168.0.2');
  assert.match(t, /vom DHCP-Server eine ungültige Subnetzmaske/);
  assert.doesNotMatch(t, /im Entwurf/);
});

const post = (domain) => {
  const d = pc('N', '10.0.0.53'), s1 = pc('S', '10.0.0.1', { dns: '10.0.0.53' }), s2 = pc('T', '10.0.0.2', { dns: '10.0.0.53' }), a = pc('A', '10.0.0.11', { dns: '10.0.0.53' });
  N.installiere(d, 'dns'); d.eintraege = [{ name: 'zwei.de', typ: 'MX', wert: 'mail.zwei.de' }, { name: 'mail.zwei.de', typ: 'A', wert: '10.0.0.2' }, { name: 'eins.de', typ: 'MX', wert: '10.0.0.1' }];
  for (const [s, dom, k] of [[s1, domain, 'anna'], [s2, 'zwei.de', 'bob']]) { N.installiere(s, 'mailserver'); s.mail = { domain: dom, konten: [{ name: k, passwort: 'x' }] }; }
  N.installiere(a, 'mailprogramm'); Object.assign(a.konto, { adresse: 'anna@eins.de', smtp: '10.0.0.1', pop3: '10.0.0.1', benutzer: 'anna', passwort: 'x' });
  return bereit([d, s1, s2, a, sw('s')], kabel('N:0 s:0', 'S:0 s:1', 'T:0 s:2', 'A:0 s:3'));
};
const schicke = (n, an) => n.laeuft(n.sendeMail(n.geraet('A'), { an, betreff: 'b', text: 't' }));

test('E-Mail: Falsche eigene Domain hält Post an andere Server nicht auf', async () => {
  for (const dom of ['@eins.de', '']) {
    const n = await post(dom);
    assert.equal(await schicke(n, 'bob@zwei.de'), true, dom);
    await n.laeuft(n.schlaf(60000));
    assert.equal(n.geraet('T').k.mail.konten[0].post.length, 1, dom);
    assert.match(await schicke(n, 'anna@eins.de'), dom ? /nur der Teil hinter dem @/ : /keine Domain eingetragen/);
  }
});

test('E-Mail: MX-Eintrag auf sich selbst führt zu einer Absage statt zu einer Endlosschleife', async () => {
  const n = await post('schule.local');
  assert.match(await schicke(n, 'anna@eins.de'), /MX-Eintrag für @eins\.de zeigt aber auf ihn selbst/);
  assert.equal(Object.values(n.geraet('S').dienstlog).flat().filter((z) => /weitergegeben/.test(z.text ?? z)).length, 0);
});

test('Prüfen verrät in Suchaufgaben nicht, was an welchem Gerät falsch ist', async () => {
  const a = pc('A', '192.168.0.10'); a.nics[0].maske = '24';
  const plan = { knoten: [a, pc('B', '192.168.0.11'), sw('s')], kabel: kabel('A:0 s:0', 'B:0 s:1'), ohneHilfe: true };
  const t = (await N.pruefe(plan, { ping: 'A -> B' })).map((x) => x.text).join(' ');
  assert.doesNotMatch(t, /Subnetzmaske/);
  assert.match(t, /A erreicht B nicht/);
});

test('Überflüssige Zeile für ein direkt angeschlossenes Netz: kein Hinweis, Netz geht', async () => {
  for (const gateway of ['192.168.1.1', '192.168.0.1']) {
    const r = router('R', ['192.168.0.1', '192.168.1.1'], { routen: [{ ziel: '192.168.1.0', maske: '255.255.255.0', gateway }] });
    const knoten = [pc('A', '192.168.0.10', { gateway: '192.168.0.1' }), pc('B', '192.168.1.10', { gateway: '192.168.1.1' }), r], k = kabel('A:0 R:0', 'B:0 R:1');
    assert.deepEqual(N.tipps({ knoten, kabel: k }), [], gateway);
    assert.match(await tippe(starte(knoten, k), 'A', 'ping 192.168.1.10'), /4 empfangen/);
  }
  const r = router('R', ['192.168.0.1'], { routen: [{ ziel: '192.168.7.0', maske: '255.255.255.0', gateway: '192.168.0.1' }] });
  assert.match(N.tipps({ knoten: [r], kabel: [] })[0].text, /Adresse dieses Routers/);
});

test('Diagnose: Anker in der Adresse ist kein Dateiname, Beschriftung auch in Webadressen erkannt', async () => {
  const w = starte(web(), webKabel());
  for (const z of ['http://192.168.1.20/#oben', 'http://192.168.1.20/index.html#x']) assert.equal((await befund(w, z)).ok, true, z);
  assert.equal((await w.laeuft(w.hole(w.geraet('A'), 'http://192.168.1.20/index.html#x'))).status, 200);
  for (const z of ['http://B', 'B/index.html']) assert.match((await befund(zwei(), z)).t, /nur die Beschriftung/, z);
});

test('Befehlszeile und Webbrowser: ungewöhnliche, aber richtige Schreibweisen', async () => {
  const n = zwei();
  for (const z of ['ping /n 4 192.168.1.20', 'ping /w 1000 192.168.1.20', 'ping -n 4 192.168.1.20']) assert.match(await tippe(n, 'A', z), /4 empfangen/, z);
  for (const z of ['traceroute -m 30 192.168.1.20', 'tracert -h 30 192.168.1.20']) assert.match(await tippe(n, 'A', z), /Ziel erreicht/, z);
  const d = pc('D', '10.0.0.2', { dns: '10.0.0.2' });
  N.installiere(d, 'dns'); d.eintraege = [{ name: 'a.de', typ: 'A', wert: '10.0.0.2' }];
  const m = starte([d, sw('s')], kabel('D:0 s:0'));
  for (const z of ['nslookup a.de 10.0.0.2', 'nslookup a.de 10.0.0.9', 'host a.de']) assert.match(await tippe(m, 'D', z), /a\.de hat die Adresse 10\.0\.0\.2/, z);
  for (const z of ['ftp:80', 'file:8080/x.html']) assert.equal(A.webFehler(z), '', z);
  assert.match(A.webFehler('ftp://server'), /nicht ftp/);
  assert.match(A.webFehler('http:server'), /zwei Schrägstriche/);
});

test('Sätze: Kurzschreibweise der Maske, Komma, „alle“ in der Firewall', () => {
  assert.match(A.maskeFehler('/16'), /\/16 ist 255\.255\.0\.0\./);
  assert.match(A.maskeFehler('26'), /\/26 ist 255\.255\.255\.192\./);
  assert.match(A.ipFehler('192,168,0,1'), /Punkte, keine Kommas/);
  const regel = { quelle: '', qmaske: '', ziel: '', zmaske: '', protokoll: 'TCP', port: '', aktion: 'zulassen' };
  assert.match(N.regelFehler({ ...regel, quelle: 'alle' }).text, /Lass das Feld leer/);
  assert.match(N.regelFehler({ ...regel, port: '*' }).text, /Lass das Feld leer/);
  assert.equal(N.regelFehler(regel), null);
});

test('DNS-Server fragt sich selbst: Die eigene Anfrage zählt nicht als Weiterleitung', async () => {
  const d = pc('D', '10.0.0.2', { dns: '10.0.0.2' });
  N.installiere(d, 'dns'); d.eintraege = [];
  const n = starte([d, sw('s')], kabel('D:0 s:0'));
  const r = await diagnose(n, 'D', 'gibtsnicht.de');
  assert.equal(r.text.filter((t) => /weiter/.test(t)).length, 0, r.text.join(' '));
});

test('ZIP mit konfiguration.xml ohne Ordner geht von Python an das Netzwerk-Labor', async () => {
  const b = new Uint8Array(await new Blob([await machZip({ 'konfiguration.xml': '<java></java>' })]).arrayBuffer());
  const py = await import('../apps/python/dateien.js');
  assert.equal(await py.lies({ name: 'netz.zip', arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }, {}), null);
});

// ---------------------------------------------------------------- Doppelte Adresse als wahre Ursache
/** A und B links, DNS-Server D und Webserver W rechts vom Router R */
const seiten = () => {
  const links = { gateway: '192.168.1.1', dns: '192.168.2.53' }, rechts = { gateway: '192.168.2.1' };
  const d = pc('D', '192.168.2.53', rechts), w = pc('W', '192.168.2.80', rechts);
  N.installiere(d, 'dns'); d.eintraege = [{ name: 'schule.local', typ: 'A', wert: '192.168.2.80' }]; N.installiere(w, 'webserver');
  return [[pc('A', '192.168.1.10', links), pc('B', '192.168.1.11', links), sw('s'), router('R', ['192.168.1.1', '192.168.2.1']), sw('t'), d, w], kabel('A:0 s:0', 'B:0 s:1', 'R:0 s:2', 'R:1 t:0', 'D:0 t:1', 'W:0 t:2')];
};
/** Klappt es wirklich? Webadresse wie im Webbrowser, sonst Ping */
const gehtEs = async (n, ziel, von = 'A') => (ziel.startsWith('http') ? (await n.laeuft(n.hole(n.geraet(von), ziel))).status === 200 : (await n.laeuft(n.ping(n.geraet(von), ziel))).ok);

test('Diagnose: PC trägt die Adresse des Routers, DNS-Servers, Webservers oder eines PCs: Ursache zuerst, am richtigen Gerät', async () => {
  for (const [ip, anderer] of [['192.168.1.1', 'R'], ['192.168.2.53', 'D'], ['192.168.2.80', 'W'], ['192.168.1.11', 'B']]) for (const ziel of ['http://schule.local', '192.168.2.80', '192.168.2.53']) for (const warm of [0, 2]) {
    const [knoten, k] = seiten(); knoten[0].nics[0].ip = ip;
    const n = starte(knoten, k);
    for (let i = 0; i < warm; i++) await gehtEs(n, ziel);
    const r = await befund(n, ziel), wo = `${ip} ${ziel} ${warm}: ${r.t}`, erste = r.text.find((t) => !t.startsWith('DNS in Ordnung'));
    assert.match(erste, new RegExp(`^Die IP-Adresse ${ip} ist doppelt vergeben: A und ${anderer}[ .]`), wo);
    assert.doesNotMatch(r.t, /braucht zu lange|dort läuft aber kein|Außerdem|Prüfe die IP/, wo);
    if (!r.ok) { assert.equal(r.text[0], erste, wo); assert.match(erste, /Ändere die IP-Adresse von A\./, wo); }
    assert.deepEqual([...r.orte].sort(), r.ok ? ['A', anderer].sort() : ['A'], wo);
    assert.equal(await gehtEs(n, ziel), r.ok, wo);
  }
});

test('Diagnose: DNS-Antwort landet beim Router; Anfrage an die eigene Adresse verlässt den Rechner nicht', async () => {
  const mit = async (ip, ziel) => { const [knoten, k] = seiten(); knoten[0].nics[0].ip = ip; return befund(starte(knoten, k), ziel); };
  assert.match((await mit('192.168.1.1', 'http://schule.local')).t, /Die Antwort des DNS-Servers findet nicht zurück\. Die Antwort landet bei R statt bei A/);
  assert.match((await mit('192.168.2.53', 'http://schule.local')).t, /Die DNS-Anfrage verlässt A nicht: 192\.168\.2\.53 ist die eigene IP-Adresse\./);
  const selbst = await mit('192.168.2.80', '192.168.2.80');
  assert.equal(selbst.doppelt, true, selbst.t);
  assert.match(selbst.t, /Die Anfrage verlässt A nicht.*von A selbst, nicht von W\./);
  assert.doesNotMatch(selbst.t, /Zurzeit klappt es trotzdem|nichts falsch/);
});

test('Diagnose: Hat ein anderer PC die Router-Adresse, wird er genannt, nicht das Gateway-Feld', async () => {
  for (const ziel of ['http://schule.local', '192.168.2.80']) {
    const [knoten, k] = seiten(); knoten[1].nics[0].ip = '192.168.1.1';
    const r = await befund(starte(knoten, k), ziel);
    assert.equal(r.ok, false, r.t);
    assert.match(r.text[0], /doppelt vergeben: (B und R|R und B).*Ändere die IP-Adresse von B\./, r.t);
    assert.doesNotMatch(r.t, /als Standard-Gateway eingetragen/, r.t);
    assert.deepEqual(r.orte, ['B'], r.t);
  }
});

test('Diagnose: Ist das Ping-Ziel doppelt vergeben, wird kein einzelnes Gerät beschuldigt', async () => {
  // A und B heißen beide .10, gemeint war A. Ihm fehlt außerdem das Gateway, B könnte antworten.
  const [knoten, k] = seiten(); knoten[1].nics[0].ip = '192.168.1.10'; knoten[0].gateway = '';
  const r = await befund(starte(knoten, k), '192.168.1.10', 'W');
  assert.equal(r.ok, false, r.t);
  assert.match(r.text[0], /doppelt vergeben: (A und B|B und A).*Gib jedem Gerät eine eigene IP-Adresse\./, r.t);
  assert.doesNotMatch(r.t, /Ändere die IP-Adresse/, r.t);
});

test('Diagnose: Liegt es an etwas anderem, bleibt die doppelte Adresse ein Nachsatz', async () => {
  // Ein PC im anderen Netz trägt die Adresse von A, kaputt ist aber der Webserver.
  let [knoten, k] = seiten(); knoten.push(pc('C', '192.168.1.10', { gateway: '192.168.2.1' }));
  let n = starte(knoten, [...k, ...kabel('C:0 t:3')]); stoppe(n, 'W', 'webserver');
  let r = await befund(n, 'http://schule.local');
  assert.match(r.text[1], /Webserver dort ist aber gestoppt/, r.t); assert.match(r.text.at(-1), /^Außerdem ist 192\.168\.1\.10 doppelt vergeben/, r.t);
  assert.deepEqual(r.orte, ['W'], r.t);
  // Der Router trägt rechts die Adresse des Webservers: Die Anfrage landet bei ihm, auch wenn keine Probe allein hilft.
  [knoten, k] = seiten(); knoten[3].nics[1].ip = '192.168.2.80';
  r = await befund(starte(knoten, k), 'http://192.168.2.80');
  assert.match(r.text[0], /^Die IP-Adresse 192\.168\.2\.80 ist doppelt vergeben: (R und W|W und R)/, r.t); assert.match(r.t, /auf Port 80 läuft dort aber kein Webserver/, r.t);
  // Auch ohne laufenden Dienst beim anderen: Ein Router hat nie einen, die Anfrage ist beim falschen Gerät.
  n = starte(knoten, k); stoppe(n, 'W', 'webserver');
  assert.match((await befund(n, 'http://192.168.2.80')).text[0], /^Die IP-Adresse 192\.168\.2\.80 ist doppelt vergeben/);
  // Dem Router fehlt .1: Die Probe darf nicht zufällig dieses Gateway als freie Adresse vergeben und den Router beschuldigen.
  [knoten, k] = seiten(); knoten[3].nics[0].ip = knoten[0].nics[0].ip = '192.168.1.100';
  r = await befund(starte(knoten, k), '192.168.2.80');
  assert.match(r.text[0], /Wer hat 192\.168\.1\.1\?/, r.t); assert.doesNotMatch(r.t, /Ändere die IP-Adresse/, r.t);
});

test('Der Router heißt überall „Router“, die Filius-Datei bleibt beim Filius-Namen', async () => {
  const plan = BEISPIELE[1].plan();
  assert.equal(N.ARTEN.router.titel, 'Router');
  assert.match((await N.pruefe(plan, { geraete: 'router 2' }))[0].text, /^Router: 1 vorhanden/);
  const { bericht } = await import('../apps/netz/bericht.js'), b = bericht({ plan });
  assert.doesNotMatch(b, /Vermittlungsrechner/);
  const datei = await ausZip((await alsFilius(plan)).buffer, /konfiguration\.xml$/);
  assert.equal(ausFilius(datei).plan.knoten.filter((x) => x.art === 'router').length, 1);
});

test('Diagnose: Ping auf einen Namen nennt bei der Adresse des DNS-Servers dasselbe Gerät wie die Webadresse', async () => {
  const [knoten, k] = seiten(); knoten[0].nics[0].ip = '192.168.2.53';
  const r = await befund(starte(knoten, k), 'schule.local');
  assert.match(r.text[0], /doppelt vergeben: A und D\. Ändere die IP-Adresse von A\./, r.t);
  assert.deepEqual(r.orte, ['A'], r.t);
});

test('Diagnose: Kommt die doppelte Adresse vom DHCP-Server, geht der Hinweis zum Server', async () => {
  for (const fest of [false, true]) {
    const [knoten, k] = seiten(), x = pc('B', '', { dhcp: true });
    knoten[1] = x;
    const server = pc('H', '192.168.1.2', { dhcpServer: { aktiv: true, von: fest ? '192.168.1.50' : '192.168.1.1', bis: '192.168.1.60', gateway: '192.168.1.1', dns: '192.168.2.53', fest: fest ? [{ mac: x.nics[0].mac, ip: '192.168.1.1' }] : [] } });
    const n = starte([...knoten, server], [...k, ...kabel('H:0 s:3')]);
    await n.laeuft(n.schlaf(30000));
    assert.equal(n.geraet('B').nics[0].ip, '192.168.1.1');
    const r = await befund(n, 'http://schule.local', 'B');
    assert.equal(r.ok, false, r.t);
    assert.match(r.text[0], fest ? /B bekommt die Adresse vom DHCP-Server: Prüfe dort die feste Zuordnung\./ : /B bekommt die Adresse vom DHCP-Server: Prüfe dort „Erste Adresse“ und „Letzte Adresse“\./, r.t);
    assert.doesNotMatch(r.t, /Ändere die IP-Adresse/, r.t);
  }
});

test('Diagnose: Gleiche Adressen in getrennten Netzen sind nicht die Ursache', async () => {
  const zwilling = (id, dienst, m = {}) => { const s = pc(id, '192.168.0.20', m); N.installiere(s, dienst); return s; };
  for (const [dienst, ziel, warum] of [['webserver', 'http://192.168.0.20', /Webserver dort ist aber gestoppt/], ['dns', 'a.de', /DNS-Server ist dort installiert, aber gestoppt/]]) {
    const n = starte([pc('A', '192.168.0.10', { dns: '192.168.0.20' }), zwilling('S1', dienst), sw('s'), pc('B', '192.168.0.11'), zwilling('S2', dienst), sw('t')], kabel('A:0 s:0', 'S1:0 s:1', 'B:0 t:0', 'S2:0 t:1'));
    stoppe(n, 'S1', dienst);
    const r = await befund(n, ziel);
    assert.match(r.text[0], warum, r.t);
    assert.match(r.text.at(-1), /^Außerdem ist 192\.168\.0\.20 doppelt vergeben/, r.t);
    assert.deepEqual(r.orte, ['S1'], r.t);
  }
  // Die eigene Adresse: Ein Zwilling ohne Verbindung ändert nichts an der Meldung.
  const s = pc('B', '192.168.0.10'), a = pc('A', '192.168.0.10'); N.installiere(a, 'webserver'); N.installiere(s, 'webserver');
  const n = starte([a, sw('s'), s, sw('t')], kabel('A:0 s:0', 'B:0 t:0')); stoppe(n, 'A', 'webserver');
  const r = await befund(n, 'http://192.168.0.10');
  assert.match(r.text[0], /^A ist erreichbar, der Webserver dort ist aber gestoppt/, r.t);
  assert.deepEqual(r.orte, ['A'], r.t);
});

test('Diagnose: Die Probe rückt kein Gerät in ein anderes Netz und beschuldigt so nicht das falsche', async () => {
  // Wie in „VLANs“ vor dem Einrichten des Routers: A ist richtig eingestellt, B hat seine Adresse abgeschrieben.
  const m = { gateway: '172.16.0.65' }, maske = '255.255.255.224';
  const netz = (nachbar) => {
    const k = [pc('A', '172.16.0.71', m), pc('B', '172.16.0.71', m), ...(nachbar ? [pc('C', '172.16.0.70', m)] : []), sw('s'), router('R', ['192.168.0.1'])];
    for (const g of k) if (g.art === 'rechner') g.nics[0].maske = maske;
    return starte(k, kabel('A:0 s:0', 'B:0 s:1', 'R:0 s:2', ...(nachbar ? ['C:0 s:3'] : [])));
  };
  for (const nachbar of [true, false]) {
    const r = await befund(netz(nachbar), '192.168.0.1');
    assert.equal(r.ok, false, r.t);
    assert.doesNotMatch(r.t, /Ändere die IP-Adresse/, r.t);
    assert.match(r.t, /Kein Gerät im Netz hat die IP-Adresse 172\.16\.0\.65/, r.t);
  }
});
