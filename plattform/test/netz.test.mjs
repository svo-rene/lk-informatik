import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as N from '../apps/netz/modell.js';
import { fuehreAus } from '../apps/netz/terminal.js';
import { ausZip, ausFilius } from '../apps/netz/fls.js';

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
  const { alsFilius } = await import('../apps/netz/fls-schreiben.js'); const alt = ausFilius(await ausZip((await alsFilius(plan)).buffer, /konfiguration\.xml$/)); assert.equal(alt.plan.kabel.length, 5); assert.deepEqual(alt.plan.knoten.find((k) => k.art === 'router').nics.map((c) => c.ip), ['172.16.0.1']); const { bericht } = await import('../apps/netz/bericht.js'), b = bericht({ plan }); assert.match(b, /Trunk/); assert.match(b, /1, VLAN 10/);
});
