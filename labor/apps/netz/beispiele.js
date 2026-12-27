import { neuesGeraet, installiere } from './modell.js';
/** Kurzschreibweise: Geräte [art, name, x, y, mehr], Kabel [name, name] */
export function baue(geraete, kabel) {
  const plan = { knoten: [], kabel: [] }, belegt = {};
  let n = 1;
  for (const [art, name, x, y, { ip, maske = '255.255.255.0', nics, apps = [], ...mehr } = {}] of geraete) {
    const k = Object.assign(neuesGeraet(plan, art, x, y), { name }, mehr);
    (k.nics ?? []).forEach((c) => { c.mac = '02:00:5E:10:00:' + (n++).toString(16).padStart(2, '0').toUpperCase(); });
    if (ip) Object.assign(k.nics[0], { ip, maske });
    if (nics) k.nics = nics.map((a) => ({ ip: a, maske, mac: '02:00:5E:20:00:' + (n++).toString(16).padStart(2, '0').toUpperCase() }));
    for (const a of apps) installiere(k, a);
    plan.knoten.push(k);
  }
  const port = (name) => { const k = plan.knoten.find((q) => q.name === name); return [k.id, (belegt[k.id] = (belegt[k.id] ?? -1) + 1)]; };
  for (const [a, b] of kabel) plan.kabel.push({ a: port(a), b: port(b) });
  return plan;
}
export const BEISPIELE = [
  { titel: 'Drei Rechner am Switch', plan: () => baue([['rechner', 'PC 1', 140, 100, { ip: '192.168.0.10' }], ['rechner', 'PC 2', 140, 300, { ip: '192.168.0.11' }], ['notebook', 'Notebook', 500, 200, { ip: '192.168.0.12' }], ['switch', 'Switch', 320, 200]], [['PC 1', 'Switch'], ['PC 2', 'Switch'], ['Notebook', 'Switch']]) },
  { titel: 'Zwei Netze mit Router', plan: () => baue([['rechner', 'PC 1', 120, 110, { ip: '192.168.0.10', gateway: '192.168.0.1' }], ['rechner', 'PC 2', 120, 300, { ip: '192.168.0.11', gateway: '192.168.0.1' }], ['switch', 'Switch A', 270, 200], ['router', 'Router', 420, 200, { nics: ['192.168.0.1', '192.168.1.1'] }], ['switch', 'Switch B', 570, 200], ['rechner', 'PC 3', 720, 110, { ip: '192.168.1.10', gateway: '192.168.1.1' }], ['rechner', 'PC 4', 720, 300, { ip: '192.168.1.11', gateway: '192.168.1.1' }]], [['PC 1', 'Switch A'], ['PC 2', 'Switch A'], ['Router', 'Switch A'], ['Router', 'Switch B'], ['PC 3', 'Switch B'], ['PC 4', 'Switch B']]) },
  { titel: 'Webseite mit DNS und DHCP', plan: () => baue([['notebook', 'Notebook 1', 120, 110, { dhcp: true, apps: ['browser'] }], ['notebook', 'Notebook 2', 120, 300, { dhcp: true, apps: ['browser'] }], ['switch', 'Switch', 290, 200], ['rechner', 'DHCP und DNS', 480, 50, { ip: '10.0.0.2', maske: '255.255.255.0', gateway: '10.0.0.1', dns: '10.0.0.2', dhcpServer: { aktiv: true, von: '10.0.0.100', bis: '10.0.0.150', gateway: '10.0.0.1', dns: '10.0.0.2', fest: [] }, eintraege: [{ typ: 'A', name: 'www.schule.de', wert: '10.0.9.80' }], apps: ['dns'] }], ['router', 'Router', 460, 200, { nics: ['10.0.0.1', '10.0.9.1'] }], ['rechner', 'Webserver', 640, 200, { ip: '10.0.9.80', gateway: '10.0.9.1', apps: ['webserver', 'dateien'] }]], [['Notebook 1', 'Switch'], ['Notebook 2', 'Switch'], ['DHCP und DNS', 'Switch'], ['Router', 'Switch'], ['Router', 'Webserver']]) },
  { titel: 'E-Mail im Schulnetz', plan: () => { const konto = (n, i) => ({ adresse: `${n}@schule.local`, smtp: '192.168.0.20', pop3: '192.168.0.20', benutzer: n, passwort: 'geheim', eingang: [], gesendet: [] }); return baue([['rechner', 'Anna', 130, 110, { ip: '192.168.0.10', konto: konto('anna'), apps: ['mailprogramm'] }], ['rechner', 'Ben', 130, 300, { ip: '192.168.0.11', konto: konto('ben'), apps: ['mailprogramm'] }], ['switch', 'Switch', 310, 200], ['rechner', 'Mailserver', 500, 200, { ip: '192.168.0.20', mail: { domain: 'schule.local', konten: [{ name: 'anna', passwort: 'geheim', post: [] }, { name: 'ben', passwort: 'geheim', post: [] }] }, apps: ['mailserver'] }]], [['Anna', 'Switch'], ['Ben', 'Switch'], ['Mailserver', 'Switch']]); } },
  { titel: 'Zwei VLANs an einem Switch', plan: () => { const p = baue([['rechner', 'Vertrieb 1', 120, 90, { ip: '172.16.0.10', maske: '255.255.255.192', gateway: '172.16.0.1' }], ['rechner', 'Vertrieb 2', 120, 330, { ip: '172.16.0.11', maske: '255.255.255.192', gateway: '172.16.0.1' }], ['rechner', 'Entwicklung 1', 560, 90, { ip: '172.16.0.70', maske: '255.255.255.224', gateway: '172.16.0.65' }], ['rechner', 'Entwicklung 2', 560, 330, { ip: '172.16.0.71', maske: '255.255.255.224', gateway: '172.16.0.65' }], ['switch', 'Switch', 340, 230, { vlan: { 0: 10, 1: 10, 2: 20, 3: 20, 4: 'trunk' } }], ['router', 'Router', 340, 60, { nics: [''] }]], [['Vertrieb 1', 'Switch'], ['Vertrieb 2', 'Switch'], ['Entwicklung 1', 'Switch'], ['Entwicklung 2', 'Switch'], ['Router', 'Switch']]), r = p.knoten[5], mac = r.nics[0].mac; r.nics.push({ ip: '172.16.0.1', maske: '255.255.255.192', mac, ueber: 0, vlan: 10 }, { ip: '172.16.0.65', maske: '255.255.255.224', mac, ueber: 0, vlan: 20 }); return p; } },
];
