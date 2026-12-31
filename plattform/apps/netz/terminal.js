// Befehle der simulierten Befehlszeile
import { nicName, nurBeschriftung, istIp } from './modell.js';
import { zielFehler } from './adressen.js';
/*[pruefen*/ import { diagnose } from './diagnose.js'; /*]*/

const sp = (s, n) => String(s).padEnd(n);
export const BEFEHLE = {
  help: 'zeigt diese Übersicht', ipconfig: 'IP-Adresse, Subnetzmaske, Standard-Gateway und DNS-Server anzeigen', ping: 'ping <Adresse>  prüfen, ob ein Rechner erreichbar ist',
  traceroute: 'traceroute <Adresse>  Weg zu einem Rechner anzeigen', arp: 'ARP-Tabelle anzeigen (IP-Adresse → MAC-Adresse)', route: 'Routingtabelle anzeigen',
  host: 'host <Name>  Namen über DNS auflösen', netstat: 'offene Ports und Verbindungen anzeigen', dir: 'Dateien auflisten', cat: 'cat <Datei>  Inhalt einer Datei ausgeben', dhcp: 'Adresse neu vom DHCP-Server holen', clear: 'Bildschirm leeren',
  /*[pruefen*/ diagnose: 'diagnose <Adresse>  Wo bleibt das Paket? Die Ursache suchen', /*]*/
};
const AUCH = { tracert: 'traceroute', nslookup: 'host', ls: 'dir', type: 'cat', ifconfig: 'ipconfig', hilfe: 'help', cls: 'clear', '?': 'help' };
/** Angaben, die man von echten Rechnern kennt und die hier nichts ändern */
const EGAL = { ipconfig: /^\/all$/i, arp: /^-a$/i, route: /^print$/i, netstat: /^-[ano]+$/i };

/** Höchstens ein Buchstabe falsch, zu viel, zu wenig oder zwei vertauscht? */
function fastGleich(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  const r = (x, n) => x.slice(i + n);
  return r(a, 1) === r(b, 1) || r(a, 1) === r(b, 0) || r(a, 0) === r(b, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && r(a, 2) === r(b, 2));
}
function unbekannt(roh) {
  const wort = roh.toLowerCase(), alle = [...Object.keys(BEFEHLE), ...Object.keys(AUCH)];
  const klebt = alle.find((k) => k.length > 2 && wort.startsWith(k) && wort.slice(k.length).includes('.'));
  const nah = wort.length > 2 && alle.find((k) => k.length > 2 && fastGleich(wort, k));
  return `Unbekannter Befehl: ${roh}. ${klebt ? `Zwischen Befehl und Adresse gehört ein Leerzeichen: ${klebt} ${roh.slice(klebt.length)}` : wort === 'ip' ? 'Die eigene IP-Adresse zeigt ipconfig.' : nah ? `Meinst du ${nah}?` : 'Mit help bekommst du alle Befehle.'}`;
}

/**
 * @param {{ stopp: boolean }} abbruch wird von außen gesetzt (Strg+C, Fenster zu)
 * Ergebnis: { fehlt: Ziel }, wenn etwas nicht ankam (dafür gibt es die Diagnose), bei diagnose { orte: Geräte }.
 */
export async function fuehreAus(netz, g, zeile, schreibe, abbruch = {}) {
  const [roh, ...arg] = zeile.trim().split(/\s+/), b = AUCH[roh?.toLowerCase()] ?? roh?.toLowerCase();
  const s = (t = '') => schreibe(t + '\n');
  let fehlt = null, name = '';
  /** Die eine Angabe hinter dem Befehl. null: Dann steht schon da, was daran nicht stimmt. */
  const angabe = (was, beispiel, pruefe = zielFehler) => {
    const rest = [], weg = [];
    for (let i = 0; i < arg.length; i++) {
      if (!/^(-|\/[a-z?]*$)/i.test(arg[i])) { rest.push(arg[i]); continue; }
      // „-n 4“ verlangt genau das, was ohnehin geschieht.
      if (/^[-/][nc]$/i.test(arg[i]) && arg[i + 1] === '4' && b === 'ping') { i++; continue; }
      weg.push(arg[i]);
      // Eine reine Zahl hinter einem Schalter gehört zu ihm (-m 30, -h 30, /w 1000): Eine Adresse ist sie nie.
      if (/^[-/][a-z]$/i.test(arg[i]) && /^\d+$/.test(arg[i + 1] ?? '')) weg.push(arg[++i]);
    }
    if (!rest.length) { s(`Es fehlt ${was}, zum Beispiel: ${roh} ${beispiel}`); return null; }
    // „nslookup name 192.168.0.53“ nennt wie am echten Rechner den Server dahinter.
    if (b === 'host' && rest.length === 2 && istIp(rest[1])) { const server = rest.pop(); if (server !== g.dns) s(`${server} wird übergangen: Der Simulator fragt immer den eingetragenen DNS-Server.`); }
    if (weg.length) s(`${weg.join(' ')} wird übergangen: Solche Optionen kennt der Simulator bei ${roh} nicht.`);
    const alles = rest.join(' ').replace(/^["'„“]+|["'“”]+$/g, '');
    if (rest.length > 1) { s(nurBeschriftung(netz.plan, alles) || `Nach ${roh} kommt genau eine Adresse oder ein Name ohne Leerzeichen, zum Beispiel: ${roh} ${beispiel}`); return null; }
    const f = pruefe(rest[0], roh);
    if (f) { s(f); return null; }
    return rest[0];
  };
  /** Ohne eigene Adresse geht nichts hinaus, außer an sich selbst. */
  const stumm = (z) => {
    const t = netz.ohneAdresse(g, z);
    if (!t) return false;
    s(t);
    if (g.k.dhcp && g.nics[0].ip === '0.0.0.0') fehlt = { fehlt: 'dhcp' };
    return true;
  };
  const ziel = async () => {
    name = angabe('die Adresse', '192.168.0.1');
    if (name === null || stumm(name)) return null;
    const a = await netz.aufloesen(g, name);
    if (a.fehler) { s(a.fehler); if (!nurBeschriftung(netz.plan, name)) fehlt = { fehlt: name }; return null; }
    return a.ip;
  };
  if (EGAL[b]) { const weg = arg.filter((x) => !EGAL[b].test(x)); if (weg.length) s(b === 'ipconfig' && /^\/(re(new|lease))$/i.test(weg[0]) ? 'Optionen kennt ipconfig hier nicht. Eine neue Adresse vom DHCP-Server holst du mit dem Befehl dhcp.' : `${weg.join(' ')} wird übergangen: ${roh} braucht hier keine Angaben.`); }
  switch (b) {
    case undefined: case '': return;
    case 'help': for (const [k, t] of Object.entries(BEFEHLE)) s(sp(k, 12) + t); return;
    case 'ipconfig': { g.nics.forEach((c, i) => { if (g.nics.length > 1) s(nicName(g.k, i)); s(`IP-Adresse . . . : ${c.ip}`); s(`Subnetzmaske . . : ${c.maske}`); s(`MAC-Adresse. . . : ${c.mac}`); }); s(`Standard-Gateway : ${g.gateway || '–'}`); s(`DNS-Server . . . : ${g.dns || '–'}`); const t = netz.ohneAdresse(g); if (t) s(t); return; }
    case 'ping': {
      const ip = await ziel();
      if (!ip) return fehlt;
      s(`PING ${name}${name === ip ? '' : ` (${ip})`}`);
      let ok = 0, n = 0;
      for (; n < 4 && !abbruch.stopp; n++) {
        const r = await netz.ping(g, ip);
        if (r.ok) ok++; else if (n === 0) abbruch.nichtAngekommen?.(ip); // die Ursachensuche muss nicht auf vier Fehlversuche warten
        s(r.ok ? `Antwort von ${r.von}: Folgenummer=${n + 1} TTL=${r.ttl} Zeit=${r.ms} ms` : r.von ? `Antwort von ${r.von}: ${r.text ?? 'Ziel nicht erreichbar'}` : r.text + '.');
        if (n < 3) await netz.schlaf(5 * netz.hopZeit);
      }
      s(`--- ${n} Pakete gesendet, ${ok} empfangen, ${Math.round(100 * (n - ok) / n)} % Verlust ---`);
      return ok || abbruch.stopp ? undefined : { fehlt: ip };
    }
    case 'traceroute': {
      const ip = await ziel();
      if (!ip) return fehlt;
      s(`Weg zu ${ip} (höchstens 20 Stationen)`);
      for (let ttl = 1; ttl <= 20 && !abbruch.stopp; ttl++) {
        // Die Frist muss die ARP-Anfrage eines Routers abwarten, sonst kommt seine Absage erst beim nächsten Versuch an.
        const r = await netz.ping(g, ip, { ttl });
        s(`${String(ttl).padStart(2)}  ${r.von ?? '*  ' + r.text}${r.ms ? `  ${r.ms} ms` : ''}`);
        if (r.ok) { s('Ziel erreicht.'); return; }
        if (r.typ !== 11 && (r.von || r.text !== 'Zeitüberschreitung der Anforderung')) { s('Abbruch: ' + (r.von && r.text ? `${r.von} meldet „${r.text}“.` : r.text ?? 'Ziel nicht erreichbar')); return { fehlt: ip }; }
        if (!r.von && ttl > 5) return { fehlt: ip };
      }
      return;
    }
    case 'arp': if (!g.arp.size) s('Die ARP-Tabelle ist leer.'); else { s(sp('IP-Adresse', 18) + 'MAC-Adresse'); for (const [ip, e] of g.arp) s(sp(ip, 18) + e.mac); } return;
    case 'route': s(sp('Ziel', 17) + sp('Subnetzmaske', 17) + sp('Gateway', 17) + 'Schnittstelle'); for (const r of netz.tabelle(g)) s(sp(r.ziel, 17) + sp(r.maske, 17) + sp(r.gateway, 17) + g.nics[r.nic].ip); return;
    case 'host': {
      const n = angabe('der Name', 'schule.local');
      if (n === null || stumm(n)) return fehlt ?? undefined;
      const a = await netz.aufloesen(g, n);
      s(a.fehler ?? `${n} hat die Adresse ${a.ip}`);
      return a.fehler && !nurBeschriftung(netz.plan, n) ? { fehlt: n } : undefined;
    }
    case 'netstat': s(sp('Proto', 7) + sp('Port', 8) + sp('Gegenstelle', 24) + 'Zustand'); for (const p of g.lauscht.keys()) s(sp('TCP', 7) + sp(p, 8) + sp('*', 24) + 'WARTET'); for (const p of g.udp.keys()) s(sp('UDP', 7) + sp(p, 8) + sp('*', 24)); for (const x of g.tcp.values()) s(sp('TCP', 7) + sp(x.port, 8) + sp(`${x.ip}:${x.zport}`, 24) + x.zustand); return;
    case 'dir': { const d = Object.entries(g.k.dateien ?? {}); if (!d.length) s('Keine Dateien.'); for (const [n, t] of d) s(sp(n, 24) + String(t.length).padStart(7) + ' Bytes'); return; }
    case 'cat': { const n = arg.join(' '), t = g.k.dateien?.[n]; s(!n ? 'Es fehlt der Dateiname, zum Beispiel: cat index.html (dir zeigt alle Dateien).' : t ?? `Die Datei ${n} gibt es nicht. dir zeigt alle Dateien.`); return; }
    case 'dhcp': { if (!g.k.dhcp) return s('Dieser Rechner benutzt eine fest eingestellte Adresse.'); s('Suche DHCP-Server …'); const ok = await netz.dhcpHolen(g); s(ok ? `Neue Adresse: ${g.nics[0].ip}` : 'Keine Adresse vom DHCP-Server bekommen.'); return ok ? undefined : { fehlt: 'dhcp' }; }
    /*[pruefen*/ case 'diagnose': {
      const z = angabe('das Ziel', '192.168.0.1', () => '');
      if (z === null) return;
      const r = await diagnose(netz, g.id, z);
      for (const t of r.text) s(t);
      return { orte: r.orte };
    } /*]*/
    default: s(unbekannt(roh));
  }
}
