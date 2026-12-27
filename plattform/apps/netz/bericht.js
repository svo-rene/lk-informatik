// PDF: Netzplan und alles, was man auf dem Bild nicht sieht: Adressen, Kabel, Weiterleitung, Dienste, Dateien
import * as M from './modell.js';
import { planBild } from './zeichnen.js';
import { esc } from '../../js/kern.js';
import { teil, unter, tab, satz, angaben, quelltext, zeichnung } from '../../js/blatt.js';

const kopfVon = (roh, n) => roh.match(new RegExp(`^${n}: (.*)$`, 'm'))?.[1] ?? '';
const regeln = (f) => satz(`Firewall ${f.aktiv ? 'eingeschaltet' : 'ausgeschaltet'}, alles andere: ${f.standard}.`) + tab(['Nr.', 'Quelle', 'Ziel', 'Protokoll', 'Port', 'Aktion'], f.regeln.map((r, i) => [i + 1, r.quelle ? r.quelle + (r.qmaske ? ' / ' + r.qmaske : '') : 'alle', r.ziel ? r.ziel + (r.zmaske ? ' / ' + r.zmaske : '') : 'alle', r.protokoll === '*' ? 'alle' : r.protokoll, r.port || 'alle', r.aktion]));

function rechnerTeil(k, plan) {
  const apps = Object.entries(k.apps ?? {}).filter(([a]) => a !== 'terminal'), d = k.dhcpServer, hat = (a) => !!k.apps?.[a], dateien = Object.entries(k.dateien ?? {}), nach = (mac) => plan.knoten.find((q) => q.nics?.some((c) => c.mac === mac))?.name ?? mac;
  return unter(k.name,
    apps.length > 0 && angaben([['Programme', apps.map(([a, o]) => (M.APPS[a] ?? a) + (o?.aktiv === false ? ' (gestoppt)' : '')).join(', ')]]),
    d && satz(`DHCP-Server ${d.aktiv ? 'eingeschaltet' : 'ausgeschaltet'}`) + angaben([['vergibt', `${d.von} bis ${d.bis}`], ['Gateway für die Clients', d.gateway], ['DNS-Server für die Clients', d.dns], ['feste Adressen', (d.fest ?? []).map((f) => `${nach(f.mac)}: ${f.ip}`).join(', ')]]),
    hat('dns') && tab(['DNS-Typ', 'Name', 'Wert'], (k.eintraege ?? []).map((e) => [e.typ, e.name, e.wert])),
    hat('mailserver') && k.mail && angaben([['Mail-Domain', k.mail.domain]]) + tab(['Konto', 'Passwort', 'Nachrichten im Postfach'], k.mail.konten.map((c) => [`${c.name}@${k.mail.domain}`, c.passwort, c.post?.length ?? 0])),
    hat('mailprogramm') && k.konto && angaben([['E-Mail-Adresse', k.konto.adresse], ['Postausgang (SMTP)', k.konto.smtp], ['Posteingang (POP3)', k.konto.pop3], ['Benutzername', k.konto.benutzer], ['Passwort', k.konto.passwort]]) + tab(['E-Mail', 'von oder an', 'Betreff'], [...(k.konto.eingang ?? []).map((m) => ['empfangen', kopfVon(m, 'Von'), kopfVon(m, 'Betreff')]), ...(k.konto.gesendet ?? []).map((m) => ['gesendet', kopfVon(m, 'An'), kopfVon(m, 'Betreff')])]),
    hat('firewall') && k.firewall && regeln(k.firewall),
    ...dateien.map(([n, t]) => (t.startsWith('data:image/') ? `<h4>${esc(n)}</h4><img src="${esc(t)}" alt="${esc(n)}">` : `<h4>${esc(n)}</h4>${quelltext(t)}`)));
}

export function bericht({ plan }) {
  const K = plan.knoten, rechner = K.filter(M.istRechner), router = K.filter((k) => k.art === 'router'), netz = new M.Netz(structuredClone(plan)), name = ([id, p]) => { const k = K.find((q) => q.id === id); return k ? k.name + (k.art === 'switch' ? ` (Anschluss ${p + 1})` : k.nics.length > 1 ? ` (Schnittstelle ${p + 1})` : '') : '?'; };
  const an = (id, p) => { const c = plan.kabel.find((x) => [x.a, x.b].some(([i, q]) => i === id && q === p)); return c ? name(c.a[0] === id && c.a[1] === p ? c.b : c.a) : 'nicht verbunden'; };
  return teil('Netzplan', zeichnung(planBild(plan)))
    + teil('Rechner', tab(['Name', 'IP-Adresse', 'Netzmaske', 'Gateway', 'DNS-Server', 'MAC-Adresse'], rechner.map((k) => (k.dhcp ? [k.name, 'über DHCP', 'über DHCP', 'über DHCP', 'über DHCP', k.nics[0].mac] : [k.name, k.nics[0].ip, k.nics[0].maske, k.gateway, k.dns, k.nics[0].mac])), 'klein'))
    + teil('Vermittlungsrechner', ...router.map((k) => unter(k.name,
      tab(['Schnittstelle', 'IP-Adresse', 'Netzmaske', 'verbunden mit', 'MAC-Adresse'], k.nics.map((c, i) => [i + 1, c.ip, c.maske, an(k.id, i), c.mac]), 'klein'),
      angaben([['Routing', k.auto ? 'automatisch' : 'von Hand'], ['Gateway', k.gateway]]),
      tab(['Zielnetz', 'Netzmaske', 'nächstes Gateway', 'Herkunft'], netz.tabelle(netz.geraet(k.id)).map((r) => [r.ziel, r.maske, r.gateway, r.art]), 'klein'),
      k.firewall && (k.firewall.aktiv || k.firewall.regeln.length > 0) && regeln(k.firewall))))
    + teil('Kabel', tab(['von', 'nach'], plan.kabel.map((c) => [name(c.a), name(c.b)]), 'klein'))
    + teil('Programme und Dienste', ...rechner.map((k) => rechnerTeil(k, plan)));
}
