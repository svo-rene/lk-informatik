// Befehle der simulierten Befehlszeile
import { istIp, ipText } from './modell.js';

const sp = (s, n) => String(s).padEnd(n);
export const BEFEHLE = {
  help: 'zeigt diese Übersicht', ipconfig: 'IP-Adresse, Netzmaske, Gateway und DNS-Server anzeigen', ping: 'ping <Adresse>  prüfen, ob ein Rechner erreichbar ist',
  traceroute: 'traceroute <Adresse>  Weg zu einem Rechner anzeigen', arp: 'ARP-Tabelle anzeigen (IP-Adresse → MAC-Adresse)', route: 'Weiterleitungstabelle anzeigen',
  host: 'host <Name>  Namen über DNS auflösen', netstat: 'offene Ports und Verbindungen anzeigen', dir: 'Dateien auflisten', cat: 'cat <Datei>  Inhalt einer Datei ausgeben', dhcp: 'Adresse neu vom DHCP-Server holen', clear: 'Bildschirm leeren',
};
const AUCH = { tracert: 'traceroute', nslookup: 'host', ls: 'dir', type: 'cat', ifconfig: 'ipconfig', hilfe: 'help', cls: 'clear' };

/** @param {{ stopp: boolean }} abbruch wird von außen gesetzt (Strg+C, Fenster zu) */
export async function fuehreAus(netz, g, zeile, schreibe, abbruch = {}) {
  const [roh, ...arg] = zeile.trim().split(/\s+/), b = AUCH[roh?.toLowerCase()] ?? roh?.toLowerCase();
  const s = (t = '') => schreibe(t + '\n');
  const ziel = async () => {
    if (!arg.length) { s(`Es fehlt die Adresse, zum Beispiel: ${b} 192.168.0.1`); return null; }
    const a = await netz.aufloesen(g, arg.at(-1));
    if (a.fehler) { s(a.fehler); return null; }
    return a.ip;
  };
  switch (b) {
    case undefined: case '': return;
    case 'help': for (const [k, t] of Object.entries(BEFEHLE)) s(sp(k, 12) + t); return;
    case 'ipconfig': g.nics.forEach((c, i) => { if (g.nics.length > 1) s(`Schnittstelle ${i + 1}`); s(`IP-Adresse . . . : ${c.ip}`); s(`Netzmaske. . . . : ${c.maske}`); s(`MAC-Adresse. . . : ${c.mac}`); }); s(`Standardgateway. : ${g.gateway || '–'}`); s(`DNS-Server . . . : ${g.dns || '–'}`); return;
    case 'ping': {
      const ip = await ziel();
      if (!ip) return;
      s(`PING ${arg.at(-1)}${arg.at(-1) === ip ? '' : ` (${ip})`}`);
      let ok = 0, n = 0;
      for (; n < 4 && !abbruch.stopp; n++) {
        const r = await netz.ping(g, ip);
        if (r.ok) ok++;
        s(r.ok ? `Antwort von ${r.von}: Folgenummer=${n + 1} TTL=${r.ttl} Zeit=${r.ms} ms` : r.von ? `Antwort von ${r.von}: ${r.text ?? 'Ziel nicht erreichbar'}` : r.text + '.');
        if (n < 3) await netz.schlaf(5 * netz.hopZeit);
      }
      s(`--- ${n} Pakete gesendet, ${ok} empfangen, ${Math.round(100 * (n - ok) / n)} % Verlust ---`);
      return;
    }
    case 'traceroute': {
      const ip = await ziel();
      if (!ip) return;
      s(`Weg zu ${ip} (höchstens 20 Stationen)`);
      for (let ttl = 1; ttl <= 20 && !abbruch.stopp; ttl++) {
        const r = await netz.ping(g, ip, { ttl, frist: 40 * netz.hopZeit });
        s(`${String(ttl).padStart(2)}  ${r.von ?? '*  ' + r.text}${r.ms ? `  ${r.ms} ms` : ''}`);
        if (r.ok) { s('Ziel erreicht.'); return; }
        if (r.typ !== 11 && (r.von || r.text !== 'Zeitüberschreitung der Anforderung')) { s('Abbruch: ' + (r.text ?? 'Ziel nicht erreichbar')); return; }
        if (!r.von && ttl > 5) return;
      }
      return;
    }
    case 'arp': if (!g.arp.size) s('Die ARP-Tabelle ist leer.'); else { s(sp('IP-Adresse', 18) + 'MAC-Adresse'); for (const [ip, e] of g.arp) s(sp(ip, 18) + e.mac); } return;
    case 'route': s(sp('Ziel', 17) + sp('Netzmaske', 17) + sp('Gateway', 17) + 'Schnittstelle'); for (const r of netz.tabelle(g)) s(sp(r.ziel, 17) + sp(r.maske, 17) + sp(r.gateway, 17) + g.nics[r.nic].ip); return;
    case 'host': { if (!arg[0]) return s('Es fehlt der Name, zum Beispiel: host schule.local'); const a = await netz.aufloesen(g, arg[0]); s(a.fehler ?? `${arg[0]} hat die Adresse ${a.ip}`); return; }
    case 'netstat': s(sp('Proto', 7) + sp('Port', 8) + sp('Gegenstelle', 24) + 'Zustand'); for (const p of g.lauscht.keys()) s(sp('TCP', 7) + sp(p, 8) + sp('*', 24) + 'WARTET'); for (const p of g.udp.keys()) s(sp('UDP', 7) + sp(p, 8) + sp('*', 24)); for (const x of g.tcp.values()) s(sp('TCP', 7) + sp(x.port, 8) + sp(`${x.ip}:${x.zport}`, 24) + x.zustand); return;
    case 'dir': { const d = Object.entries(g.k.dateien ?? {}); if (!d.length) s('Keine Dateien.'); for (const [n, t] of d) s(sp(n, 24) + String(t.length).padStart(7) + ' Bytes'); return; }
    case 'cat': { const t = g.k.dateien?.[arg[0]]; s(t ?? `Die Datei ${arg[0] ?? ''} gibt es nicht.`); return; }
    case 'dhcp': { if (!g.k.dhcp) return s('Dieser Rechner benutzt eine fest eingestellte Adresse.'); s('Suche DHCP-Server …'); s(await netz.dhcpHolen(g) ? `Neue Adresse: ${g.nics[0].ip}` : 'Kein DHCP-Server hat geantwortet.'); return; }
    default: s(`Unbekannter Befehl: ${roh}. Mit help bekommst du alle Befehle.`);
  }
}
