// „Wo bleibt das Paket?“: spielt den Versuch auf einer Kopie des laufenden Netzes nach, merkt sich jeden Frame und jedes
// Paket und nennt die Stelle, an der es hängt. Behauptet wird nur, was in diesem Nachlauf wirklich passiert ist oder
// unmittelbar aus den Einstellungen folgt.
import { Netz, DIENSTE, istRechner, istIp, ipZahl, ipText, netzVon, maskeLaenge, imNetz, portZahl, vlanAn, vlanEin, vlanAus, nicZu, nicName, nameVon, routenFehler, regelFehler, nurBeschriftung, webDatei } from './modell.js';
import { webFehler, zielFehler } from './adressen.js';

export const AUS = 'In dieser Aufgabe ist die Diagnose abgeschaltet: Die Fehler suchst du selbst, zum Beispiel mit ping, ipconfig und dem Datenaustausch.';

/** Verhält sich wie das laufende Netz und schreibt dabei jeden Schritt mit. */
class Nachlauf extends Netz {
  constructor(plan) { super(plan); this.ev = []; }
  aufKabel(g, port, r) { this.ev.push({ was: 'raus', g: g.id, port, r }); super.aufKabel(g, port, r); }
  ankunft(g, port, r) { if (g) this.ev.push({ was: 'an', g: g.id, port, r }); super.ankunft(g, port, r); }
  async sendeIp(g, p) { const e = { was: 'ip', g: g.id, p, daten: p.daten }; this.ev.push(e); return (e.ergebnis = await super.sendeIp(g, p)); }
  ipEmpfang(g, nic, p) { this.ev.push({ was: 'ipan', g: g.id, p, daten: p.daten }); super.ipEmpfang(g, nic, p); }
  fuerMich(g, nic, p) { this.ev.push({ was: 'mein', g: g.id, p, daten: p.daten }); super.fuerMich(g, nic, p); }
  firewallErlaubt(g, p, mein) { const ok = super.firewallErlaubt(g, p, mein); if (!ok) this.ev.push({ was: 'wand', g: g.id, daten: p.daten, text: g.dienstlog.firewall.at(-1).text }); return ok; }
}
function nachbau(netz) {
  const n = new Nachlauf(structuredClone(netz.plan));
  for (const h of n.geraete.values()) {
    const g = netz.geraet(h.id);
    // Auch die ARP-Tabelle: Bei doppelten Adressen geht das Paket im echten Netz an das Gerät, das dort schon steht.
    Object.assign(h, { nics: structuredClone(g.nics), gateway: g.gateway, dns: g.dns, leihen: new Map(g.leihen), arp: structuredClone(g.arp) });
    if (!istRechner(h.k)) continue;
    if (h.k.dhcpServer?.aktiv) n.dhcpServer(h);
    for (const d of DIENSTE) if (h.k.apps?.[d]?.aktiv) n.starteDienst(h, d);
  }
  return n;
}
/** Etwas anstoßen und danach alle Frames zu Ende laufen lassen. */
const laufenLassen = async (n, p) => { const r = await n.laeuft(p); await n.laeuft(n.schlaf(600 * n.hopZeit)); return r; };

// ---------------------------------------------------------------- Kleine Helfer
const wer = (g) => nameVon(g.k, g.nics[0]?.ip);
const mitNic = (g, nic) => (g.k.nics?.length > 1 ? `${wer(g)}, ${nicName(g.k, nic)}` : wer(g));
const portVon = (g, nic) => g.nics[nic].ueber ?? nic;
const gesteckt = (n, g, nic) => n.steckt.has(g.id + ':' + portVon(g, nic));
const netzText = (c) => `${ipText(netzVon(c.ip, c.maske))}/${maskeLaenge(c.maske)}`;
const besitzer = (n, ip, ausser) => [...n.geraete.values()].flatMap((g) => (g === ausser ? [] : g.nics.map((c, nic) => ({ g, nic, ip: c.ip })).filter((x) => x.ip === ip)));
const fehl = (orte, ...text) => ({ ok: false, orte: [...new Set(orte.flat())], text });
/** Hängen beide über Kabel zusammen, auch über Router? Ein Zwilling in einem getrennten Netz kann nichts abfangen. */
const verkabelt = (n, a, b) => [...Array(portZahl(a.k)).keys()].some((p) => [...Array(portZahl(b.k)).keys()].some((q) => pfad(n, a, p, b, q, ['switch', 'router'])));

/** Kabelweg von einem Anschluss zu einem anderen, VLANs außer Acht gelassen. durch: Geräte, die weiterleiten */
function pfad(n, von, port, ziel, zport, durch = ['switch']) {
  const q = [{ g: von, raus: port, weg: [] }], da = new Set([von.id]);
  while (q.length) {
    const { g, raus, weg } = q.shift(), s = n.steckt.get(g.id + ':' + raus);
    if (!s) continue;
    const [zi, zp] = s.ziel, z = n.geraet(zi), hin = [...weg, { von: g, raus, nach: z, rein: zp }];
    if (z === ziel && zp === zport) return hin;
    if (da.has(zi) || !durch.includes(z.k.art)) continue;
    da.add(zi);
    for (let p = 0; p < portZahl(z.k); p++) if (p !== zp) q.push({ g: z, raus: p, weg: hin });
  }
  return null;
}
/** Weg über Switches zu dem Gerät, am liebsten auf der gemeinten Schnittstelle. */
function kabelweg(n, a, anic, b, bnic) {
  for (const p of [portVon(b, bnic), ...Array(portZahl(b.k)).keys()]) { const w = pfad(n, a, portVon(a, anic), b, p); if (w) return w; }
  return null;
}
/** Warum es gar keinen Weg ohne Router gibt. */
function getrennt(n, a, anic, b, bnic, was) {
  if (!gesteckt(n, b, bnic)) return { ort: b.id, text: `${mitNic(b, bnic)}: Hier steckt kein Kabel.` };
  const ueber = [portVon(b, bnic), ...Array(portZahl(b.k)).keys()].map((p) => pfad(n, a, portVon(a, anic), b, p, ['switch', 'router'])).find(Boolean), r = ueber?.find((s) => s.nach.k.art === 'router' && s.nach !== b)?.nach;
  if (r) return { ort: r.id, router: true, text: `${wer(b)} ist nur über den Router „${wer(r)}“ zu erreichen. Router leiten ${was} nicht weiter.` };
  // Hängt das Gerät an einer anderen Schnittstelle des Routers a, gibt es sehr wohl Kabel, nur nicht in diesem Netz.
  if (a.k.art === 'router' && [...Array(portZahl(a.k)).keys()].some((p) => [...Array(portZahl(b.k)).keys()].some((z) => pfad(n, a, p, b, z, ['switch', 'router'])))) return { ort: b.id, router: true, text: `${wer(b)} hängt in einem anderen Netz, nicht an ${mitNic(a, anic)}. Router leiten ${was} nicht weiter.` };
  return { ort: b.id, text: `Zwischen ${wer(a)} und ${wer(b)} fehlt eine Kabelverbindung.` };
}
/** Wo bleibt ein Frame (Nummern in ids) auf dem Weg hängen? ip: Adresse, die am Ende antworten soll. null: nirgends */
function klemmt(n, ids, weg, ip) {
  const an = (g) => n.ev.find((e) => e.was === 'an' && e.g === g.id && ids.has(e.r.id)), a = weg[0].von;
  // Schickt ein Rechner an einen Trunk, zählen seine Frames dort zu VLAN 1: Das erklärt oft erst, warum sie später hängen.
  const s0 = weg[0].nach, trunk = istRechner(a.k) && s0.k.vlan && vlanAn(s0.k, weg[0].rein) === 'trunk' ? ` Außerdem ist der Anschluss zu ${wer(a)} als Trunk eingestellt, seine Frames zählen deshalb zu VLAN 1.` : '';
  for (const [i, s] of weg.entries()) {
    if (an(s.nach)) continue;
    const e = i && an(s.von);
    if (!e) return null;
    const S = s.von, davor = n.geraet(n.steckt.get(S.id + ':' + e.port).ziel[0]), dort = n.steckt.get(S.id + ':' + e.port).ziel[1], marke = e.r.vlan, v = vlanEin(S.k, e.port, marke);
    if (v === null) return { ort: S.id, text: `${wer(S)}, Anschluss ${e.port + 1} (von ${wer(davor)}) gehört zu VLAN ${vlanAn(S.k, e.port)}, der Frame kommt dort aber mit der VLAN-Markierung ${marke} an. ${davor.k.vlan ? 'Zwischen den beiden Switches ist nur ein Ende als Trunk eingestellt.' : `Der Anschluss zu ${wer(davor)} muss ein Trunk sein.`}` };
    // Nur behaupten, was wirklich sperrt: In Schleifen kann der Frame auch anders gelaufen sein.
    if (s.raus === e.port || vlanAus(S.k, s.raus, v, marke)) return null;
    // Die VLAN-Nummer entsteht unterwegs: zuerst ein Kabel zwischen zwei Switches suchen, dessen Enden nicht zusammenpassen.
    const art = (g, p) => (g.k.vlan ? vlanAn(g.k, p) : null), bruch = weg.slice(0, i).find((w) => { if (w.von.k.art !== 'switch' || w.nach.k.art !== 'switch') return false; const x = art(w.von, w.raus), y = art(w.nach, w.rein); return x === null ? y === 'trunk' && !an(w.nach)?.r.vlan : y !== null && x !== y; });
    let grund;
    if (bruch) {
      const [X, Y] = [bruch.von, bruch.nach], x = art(X, bruch.raus), y = art(Y, bruch.rein);
      grund = x === null ? `${wer(X)} benutzt keine VLANs: Die Frames kommen deshalb ohne VLAN-Markierung bei ${wer(Y)} an und zählen dort zu VLAN 1.` : x === 'trunk' || y === 'trunk' ? `Zwischen ${wer(X)} und ${wer(Y)} ist nur ein Ende des Kabels als Trunk eingestellt.` : `Die beiden Enden des Kabels zwischen ${wer(X)} und ${wer(Y)} sind verschieden eingestellt (VLAN ${x} und VLAN ${y}).`;
    } else {
      grund = s.nach.k.art === 'switch' ? 'Soll ein VLAN über beide Switches gehen, braucht das Kabel zwischen ihnen an beiden Enden einen Trunk.' : 'Zwischen verschiedenen VLANs vermittelt nur ein Router.';
      const w = istRechner(a.k) && weg.slice(0, i).find((x) => x.nach.k.vlan);
      if (w && vlanAn(w.nach.k, w.rein) !== 'trunk') grund += ` ${wer(a)} hängt an ${wer(w.nach)}, Anschluss ${w.rein + 1} (VLAN ${vlanAn(w.nach.k, w.rein)}).`;
    }
    return { ort: bruch ? [S.id, bruch.von.id, bruch.nach.id] : S.id, text: `${wer(S)}: Der Frame läuft in VLAN ${v}. Anschluss ${s.raus + 1} (zu ${wer(s.nach)}) gehört zu VLAN ${vlanAn(S.k, s.raus)}, dorthin leitet der Switch ihn nicht weiter. ${grund}${trunk}` };
  }
  const { von: S, raus, nach: b, rein } = weg.at(-1), e = n.ev.find((x) => x.was === 'an' && x.g === b.id && x.port === rein && ids.has(x.r.id)) ?? an(b);
  if (!e) return null;
  const marke = e.r.vlan, nic = nicZu(b, e.port, marke), stamm = S.k.vlan && vlanAn(S.k, raus) === 'trunk';
  if (nic < 0) {
    if (!marke) return { ort: b.id, text: `${wer(b)} nimmt an diesem Anschluss keine Frames an.` };
    if (istRechner(b.k)) return { ort: S.id, text: `${wer(b)} bekommt den Frame mit der VLAN-Markierung ${marke} und verwirft ihn. ${stamm ? `Der Anschluss ${raus + 1} von ${wer(S)} ist als Trunk eingestellt, ein Rechner braucht aber einen Anschluss mit VLAN-Nummer.` : S.k.art === 'switch' ? `Die Markierung stammt von einer VLAN-Schnittstelle, ${wer(S)} benutzt aber keine VLANs und entfernt sie nicht.` : `Die Markierung stammt von einer VLAN-Schnittstelle von ${wer(S)}, ein Rechner versteht sie nicht.`}${trunk}` };
    return { ort: b.id, text: `${wer(b)}, ${nicName(b.k, e.port)}: Die Frames kommen mit der VLAN-Markierung ${marke} an. Dafür gibt es hier keine VLAN-Schnittstelle.` };
  }
  if (!ip || b.nics[nic].ip === ip) return null;
  const richtig = b.nics.findIndex((c) => c.ip === ip), c = b.nics[richtig];
  if (!c) return null;
  if (c.ueber === e.port) return { ort: marke ? b.id : S.id, text: `${marke ? `Die Anfrage kommt bei ${wer(b)} in VLAN ${marke} an` : stamm ? `Die Anfrage läuft in VLAN 1 (ohne VLAN-Markierung) zu ${wer(b)}` : `Die Frames kommen bei ${wer(b)} ohne VLAN-Markierung an`}, ${ip} gehört aber zur VLAN-Schnittstelle für VLAN ${c.vlan}.${marke || stamm ? '' : S.k.art !== 'switch' ? '' : S.k.vlan ? ' Der Switch-Anschluss zum Router muss ein Trunk sein.' : ` Dafür muss ${wer(S)} VLANs benutzen und der Anschluss zum Router ein Trunk sein.`}${trunk}` };
  return { ort: b.id, text: `Die Anfrage kommt bei ${wer(b)} an ${nicName(b.k, nic)} an. Dort antwortet ${wer(b)} nur für ${b.nics[nic].ip || 'diese Schnittstelle'}, ${ip} gehört aber zu ${nicName(b.k, richtig)}.` };
}
const frames = (n, g, passt) => new Set(n.ev.filter((e) => e.was === 'raus' && e.g === g.id && passt(e.r)).map((e) => e.r.id));

// ---------------------------------------------------------------- Ursachen
/** Die Routingtabelle bzw. das Gateway gibt für das Ziel nichts her. */
function keinWeg(n, g, ziel) {
  if (istRechner(g.k)) {
    const c = g.nics[0];
    if (!istIp(c.ip) || c.ip === '0.0.0.0') return [c.ip && c.ip !== '0.0.0.0' ? `${wer(g)} hat keine gültige IP-Adresse („${c.ip}“).` : `${wer(g)} hat keine IP-Adresse.`];
    if (maskeLaenge(c.maske) === null) return [`${wer(g)}: „${c.maske}“ ist keine gültige Subnetzmaske.`];
    const fern = `${wer(g)}: ${ziel} liegt nicht im eigenen Subnetz ${netzText(c)}`;
    // Hängt das Ziel ohne Router am selben Netzsegment, hilft kein Gateway: Dann stimmt eine Adresse oder Maske nicht.
    const seg = n.segment(g.id, 0), nah = !seg.some(([z]) => z.k.art === 'router') && seg.find(([z, i]) => z !== g && z.nics[i].ip === ziel)?.[0];
    const mehr = nah ? [`${wer(nah)} hängt ohne Router im selben Netz wie ${wer(g)}: Dann müssen beide IP-Adressen im selben Subnetz liegen. Prüfe IP-Adresse und Subnetzmaske von beiden.`] : g.k.dhcp ? ['Adresse und Standard-Gateway kommen hier vom DHCP-Server: Prüfe dort den Adressbereich und „Standard-Gateway für die Clients“.'] : [];
    if (!g.gateway || g.gateway === '0.0.0.0') return [`${fern}, und es ist kein Standard-Gateway eingetragen.`, ...mehr];
    if (!istIp(g.gateway)) return [`${wer(g)}: Das Standard-Gateway „${g.gateway}“ ist keine gültige IP-Adresse.`, ...mehr];
    return [`${fern}, und das Standard-Gateway ${g.gateway} liegt auch nicht darin. Deshalb kann ${wer(g)} es nicht benutzen.`, ...mehr];
  }
  const l = [`${wer(g)}: In der Routingtabelle passt kein Eintrag zu ${ziel}.`];
  g.nics.forEach((c, i) => { if (istIp(c.ip) && maskeLaenge(c.maske) === null) l.push(`${nicName(g.k, i)}: „${c.maske}“ ist keine gültige Subnetzmaske.`); });
  // Alle unbrauchbaren Zeilen: Gerade ein Tippfehler im Zielnetz sorgt dafür, dass die Zeile nicht zum Ziel passt.
  (g.k.routen ?? []).forEach((r, i) => { const f = (r.ziel || r.gateway) && routenFehler(g.k, r); if (f && !f.harmlos) l.push(`Zeile ${i + 1} der Routingtabelle wird nicht benutzt. ${f.text}`); });
  if (g.gateway && g.gateway !== '0.0.0.0') l.push(`Auch das Standard-Gateway ${g.gateway} hilft nicht, es liegt in keinem angeschlossenen Subnetz.`);
  l.push(g.k.auto ? 'Auch das automatische Routing kennt keinen Weg dorthin.' : 'Das automatische Routing ist ausgeschaltet: Es fehlt ein Eintrag für das Zielnetz.');
  return l;
}
/** Niemand antwortet auf die ARP-Anfrage nach dem nächsten Schritt. */
function keinArp(n, g, ziel) {
  const { nic, naechster: ip } = n.weg(g, ziel), rolle = ip === ziel ? 'das Ziel' : ip === g.gateway ? 'das eingetragene Standard-Gateway' : 'das nächste Gateway aus der Routingtabelle';
  if (g.nics.some((c) => c.ip === ip)) return fehl([g.id], `${wer(g)}: Als ${ip === g.gateway ? 'Standard-Gateway' : 'nächstes Gateway'} ist die eigene IP-Adresse ${ip} eingetragen. Dorthin gehört die Adresse eines Routers.`);
  if (!gesteckt(n, g, nic)) return fehl([g.id], `${mitNic(g, nic)}: Hier steckt kein Kabel.`);
  const frage = `${wer(g)} fragt per ARP „Wer hat ${ip}?“ (${rolle}) und bekommt keine Antwort.`;
  const da = besitzer(n, ip, g).map((x) => ({ ...x, weg: kabelweg(n, g, nic, x.g, x.nic) }));
  // Ein vertipptes Gateway fällt auf, wenn die Adressen der Router im selben Netz dabeistehen.
  const nachbarn = ip === ziel && ip !== g.gateway ? [] : n.segment(g.id, nic).filter(([z, i]) => z !== g && z.k.art === 'router' && imNetz(z.nics[i].ip, g.nics[nic].ip, g.nics[nic].maske)).map(([z, i]) => `${z.nics[i].ip} (${wer(z)})`);
  if (!da.length) return fehl([g.id], frage, `Kein Gerät im Netz hat die IP-Adresse ${ip}.${nachbarn.length ? ` Router in diesem Netz: ${nachbarn.join(', ')}.` : ''}`, ...(g.k.dhcp && ip === g.gateway ? ['Das Standard-Gateway kommt hier vom DHCP-Server: Prüfe dort „Standard-Gateway für die Clients“.'] : []));
  const x = da.find((m) => m.weg) ?? da[0];
  if (!x.weg) {
    const t = getrennt(n, g, nic, x.g, x.nic, 'ARP-Anfragen');
    // Passt die Adresse des gesuchten Rechners überhaupt zu dem Netz, in dem er steckt?
    const router = istRechner(x.g.k) && gesteckt(n, x.g, x.nic) ? n.segment(x.g.id, x.nic).filter(([z]) => z.k.art === 'router').map(([z, i]) => ({ z, i, c: z.nics[i] })).filter((m) => istIp(m.c.ip) && maskeLaenge(m.c.maske) !== null) : [];
    const passtNicht = router.length && !router.some((m) => imNetz(ip, m.c.ip, m.c.maske)) ? [`${wer(x.g)} steckt im Netz ${netzText(router[0].c)} (bei ${mitNic(router[0].z, router[0].i)}), dazu passt seine IP-Adresse ${ip} nicht.`] : [];
    return fehl([t.ort, g.id, x.g.id], frage, t.text, ...passtNicht, ...(ip === ziel && t.router && !passtNicht.length ? [`${wer(g)} hält ${ip} für eine Adresse im eigenen Subnetz ${netzText(g.nics[nic])}: Prüfe die IP-Adressen und Subnetzmasken von ${wer(g)} und ${wer(x.g)}.`] : []));
  }
  const k = klemmt(n, frames(n, g, (r) => r.typ === 'ARP' && r.inhalt.art === 'Anfrage' && r.inhalt.zielIp === ip), x.weg, ip);
  if (k) return fehl([k.ort, g.id, x.g.id], frage, k.text);
  const zurueck = kabelweg(n, x.g, x.nic, g, nic), k2 = zurueck && klemmt(n, frames(n, x.g, (r) => r.typ === 'ARP' && r.inhalt.art === 'Antwort' && r.inhalt.vonIp === ip), zurueck, null);
  return fehl([k2?.ort ?? x.g.id, g.id], frage, `Die Anfrage kommt bei ${wer(x.g)} an, die Antwort findet aber nicht zurück.`, ...(k2 ? [k2.text] : []));
}
/** Ein Paket verfolgen (seine Daten bleiben beim Weiterleiten dasselbe Objekt). null: angekommen */
function strecke(n, daten) {
  if (n.ev.some((e) => e.was === 'mein' && e.daten === daten)) return null;
  const hops = n.ev.filter((e) => e.was === 'ip' && e.daten === daten), letzter = hops.at(-1), g = n.geraet(letzter.g), ziel = letzter.p.ziel;
  const stationen = hops.map((e) => wer(n.geraet(e.g))), mit = (r) => ({ ...r, stationen });
  const wand = n.ev.find((e) => e.was === 'wand' && e.daten === daten);
  if (wand) {
    const w = n.geraet(wand.g), regel = wand.text.match(/\((Regel \d+)\)$/)?.[1];
    if (w !== g) stationen.push(wer(w));
    // Eine Regel, die gar nicht passen kann, ist oft die, die das Paket durchlassen sollte.
    const nie = (w.k.firewall.regeln ?? []).flatMap((r, i) => { const x = regelFehler(r); return x ? [`Regel ${i + 1} passt nie. ${x.text}`] : []; });
    return mit(fehl([wand.g], regel ? `${wer(w)}: Die Firewall verwirft das Paket (${regel}).` : `${wer(w)}: Die Firewall verwirft das Paket. Keine Regel passt, und die Standardregel ist „verwerfen“.`, ...nie));
  }
  const zweimal = hops.findIndex((e, i) => hops.findIndex((x) => x.g === e.g) < i);
  if (zweimal >= 0) { const ring = hops.slice(hops.findIndex((x) => x.g === hops[zweimal].g), zweimal + 1); return { ...fehl(ring.map((e) => e.g), `Das Paket läuft im Kreis: ${ring.map((e) => wer(n.geraet(e.g))).join(' → ')}. Die Routingtabellen schicken ${ziel} zwischen diesen Routern hin und her, bis die Lebensdauer (TTL) abläuft.`), stationen: [] }; }
  if (g.nics.some((c) => ziel === '255.255.255.255' || (istIp(c.ip) && maskeLaenge(c.maske) < 31 && ipZahl(ziel) === ((netzVon(c.ip, c.maske) | ~ipZahl(c.maske)) >>> 0)))) return mit(fehl([g.id], `Auf die Broadcastadresse ${ziel} antwortet kein anderes Gerät im Netzsegment.`));
  if (letzter.ergebnis === 'Zielnetz nicht erreichbar') return mit(fehl([g.id], ...keinWeg(n, g, ziel)));
  if (letzter.ergebnis === 'Zielhost nicht erreichbar') return mit(keinArp(n, g, ziel));
  const an = n.ev.findLast((e) => e.was === 'ipan' && e.daten === daten);
  if (!an || n.ev.indexOf(an) < n.ev.indexOf(letzter)) {
    const { nic, naechster } = n.weg(g, ziel), mac = g.arp.get(naechster)?.mac, x = besitzer(n, naechster, g).find((b) => b.g.nics[b.nic].mac === mac) ?? besitzer(n, naechster, g)[0], w = x && kabelweg(n, g, nic, x.g, x.nic);
    const k = w && klemmt(n, frames(n, g, (r) => r.typ === 'IP' && r.inhalt.daten === daten), w, naechster);
    return mit(fehl([k?.ort ?? g.id], `Der Frame von ${wer(g)} kommt nicht beim nächsten Gerät an.`, ...(k ? [k.text] : [])));
  }
  const x = n.geraet(an.g);
  if (x.k.art !== 'router') {
    const ip = n.weg(g, ziel)?.naechster;
    // Trägt auch ein Router diese Adresse, ist nicht der Eintrag bei g falsch, sondern die Adresse doppelt vergeben.
    const auchRouter = besitzer(n, ip, x).some((b) => b.g.k.art === 'router' && verkabelt(n, g, b.g));
    stationen.push(wer(x));
    return mit(fehl([x.id, g.id], `${wer(x)} ist kein Router und verwirft Pakete, die für andere bestimmt sind.`, ...(auchRouter ? [] : ip === g.gateway && ip !== ziel ? [`Bei ${wer(g)} ist ${ip} als Standard-Gateway eingetragen, das ist aber ${wer(x)}.`] : ip !== ziel ? [`In der Routingtabelle von ${wer(g)} steht ${ip} als nächstes Gateway, das ist aber ${wer(x)}.`] : [])));
  }
  return mit(fehl([x.id], an.p.ttl <= 1 ? `${wer(x)}: Die Lebensdauer (TTL) des Pakets ist abgelaufen.` : `${wer(x)} gibt das Paket nicht weiter.`));
}
/** Adressen, bei denen sich auf dieselbe ARP-Anfrage mehr als ein Gerät gemeldet hat. */
function doppelte(n) {
  const m = new Map();
  for (const e of n.ev) if (e.was === 'raus' && e.r.typ === 'ARP' && e.r.inhalt.art === 'Antwort' && n.geraet(e.g).k.art !== 'switch') { const a = e.r.inhalt, frage = `${a.vonIp}|${a.zielIp}|${a.zielMac}`; if (!m.has(frage)) m.set(frage, { ip: a.vonIp, ids: new Set() }); m.get(frage).ids.add(e.g); }
  return [...new Map([...m.values()].filter((x) => x.ids.size > 1).map((x) => [x.ip, { ip: x.ip, ids: [...x.ids] }])).values()];
}
/** Adressen, die irgendwo eingetragen sind: als Gateway, DNS-Server, DNS-Antwort, Firewall-Regel und so weiter. */
const genannt = (n) => [...n.geraete.values()].flatMap((g) => [g.gateway, g.dns, ...(g.k.routen ?? []).map((r) => r.gateway), ...(g.k.eintraege ?? []).map((e) => e.wert), g.k.dhcpServer?.gateway, g.k.dhcpServer?.dns, ...(g.k.dhcpServer?.fest ?? []).map((x) => x.ip), ...(g.k.firewall?.regeln ?? []).flatMap((r) => [r.quelle, r.ziel]), g.k.konto?.smtp, g.k.konto?.pop3]);
/** Eine unbenutzte Adresse, die an diese Stelle passt. Passt die alte zu den Nachbarn, bleibt es bei deren Subnetz, sonst
 *  geht es ins Netz des Routers nebenan oder des Gateways. Die Probe darf das Gerät nicht ohne Not in ein anderes Netz
 *  rücken und nichts Eingetragenes vergeben: Sonst „repariert“ sie zufällig einen ganz anderen Fehler. */
function freieStelle(n, g, nic, ziel) {
  const c = g.nics[nic], gw = istRechner(g.k) && istIp(g.gateway) && g.gateway !== '0.0.0.0' ? g.gateway : '';
  const nah = istRechner(g.k) ? n.segment(g.id, nic).map(([z, i]) => ({ router: z.k.art === 'router', ...z.nics[i] })) : [];
  const bleibt = !istRechner(g.k) || nah.some((x) => x.ip !== c.ip && imNetz(x.ip, c.ip, c.maske));
  const r = !bleibt && nah.find((x) => x.router && istIp(x.ip) && maskeLaenge(x.maske) !== null && (!gw || imNetz(gw, x.ip, x.maske)));
  const [ip, maske] = r ? [r.ip, r.maske] : !bleibt && gw ? [gw, c.maske] : [c.ip, c.maske];
  if (!istIp(ip) || maskeLaenge(maske) === null) return null;
  const netz = netzVon(ip, maske), ende = (netz | ~ipZahl(maske)) >>> 0, tabu = new Set([ziel, ...genannt(n)]);
  for (let x = netz + 1; x < ende && x < netz + 999; x++) if (!tabu.has(ipText(x)) && !besitzer(n, ipText(x)).length) return ipText(x);
  return null;
}
/** Ergebnis um doppelt vergebene Adressen ergänzen. Klappt der Versuch trotzdem, bleibt ok wahr (ping sagt dasselbe), das
 *  Urteil ist dann aber die doppelte Adresse (doppelt: true). Beim Fehlschlag steht sie vorn, wenn sie nachweislich die
 *  Ursache ist: Ein Paket ist ihretwegen beim falschen Gerät gelandet (n.schuld), oder es klappt, sobald eines der Geräte
 *  eine freie Adresse bekommt (klapptMit). vorweg: was beim Versuch schon gut ging, pingZiel: die angepingte Adresse */
async function mitDoppelten(n, r, ips, vorweg, klapptMit, pingZiel) {
  const beide = doppelte(n), namen = (ids) => ids.map((id) => wer(n.geraet(id))).join(' und ');
  const satz = (d) => `Die IP-Adresse ${d.ip} ist doppelt vergeben: ${namen(d.ids)}${beide.includes(d) ? ' antworten beide auf die ARP-Anfrage' : ''}.`;
  // Eine Adresse vom DHCP-Server lässt sich am Rechner nicht ändern: Dann gehört der Hinweis zum Server.
  const vomServer = (ids) => ids.map((id) => n.geraet(id)).filter((g) => g.k.dhcp).map((g) => {
    const fest = [...n.geraete.values()].some((s) => (s.k.dhcpServer?.fest ?? []).some((x) => x.ip === g.nics[0].ip && String(x.mac).toUpperCase() === g.nics[0].mac));
    return ` ${wer(g)} bekommt die Adresse vom DHCP-Server: Prüfe dort ${fest ? 'die feste Zuordnung' : '„Erste Adresse“ und „Letzte Adresse“'}.`;
  }).join('');
  // Steht eine Adresse schon in der ARP-Tabelle, fragt niemand mehr nach ihr: dann verraten sie nur die Einstellungen.
  const fest = [...new Set(ips)].filter((ip) => ip && ip !== '0.0.0.0' && !beide.some((d) => d.ip === ip)).map((ip) => ({ ip, ids: [...new Set(besitzer(n, ip).map((b) => b.g.id))] })).filter((d) => d.ids.length > 1);
  const alle = [...beide, ...fest], ganz = { ...r, text: [...vorweg, ...r.text] };
  if (!alle.length) return ganz;
  if (r.ok) {
    const da = r.selbst ? alle.filter((d) => d.ip === r.selbst) : beide.length ? beide : fest.slice(0, 1), server = vomServer(da.flatMap((d) => d.ids));
    const dann = r.selbst ? [...r.text, `Gib jedem Gerät eine eigene IP-Adresse.${server}`] : [`Zurzeit klappt es trotzdem: ${r.text.join(' ').replace(NICHTS, '')}`, `Darauf ist aber kein Verlass: Bei einer doppelten Adresse ist nicht sicher, welches Gerät die Pakete bekommt. Gib jedem Gerät eine eigene IP-Adresse.${server}`];
    return { ok: true, doppelt: true, orte: [...new Set(da.flatMap((d) => d.ids))], text: [...vorweg, ...da.map(satz), ...dann] };
  }
  for (const d of alle.slice(0, 3)) {
    const hilft = [];
    for (const id of d.ids.slice(0, 4)) if (await klapptMit(id, d.ip)) hilft.push(id);
    if (!hilft.length && n.schuld !== d.ip) continue;
    // Nur ein Gerät benennen, wenn allein seine Änderung hilft und sein Name es eindeutig bezeichnet. Beim angepingten Ziel
    // verrät das nichts: Wer gemeint war, ist offen, und nach jeder Änderung antwortet eben der andere.
    const einer = hilft.length === 1 && d.ip !== pingZiel && d.ids.filter((id) => wer(n.geraet(id)) === wer(n.geraet(hilft[0]))).length === 1;
    const rat = einer ? vomServer(hilft).trim() || `Ändere die IP-Adresse von ${wer(n.geraet(hilft[0]))}.` : `Gib jedem Gerät eine eigene IP-Adresse.${vomServer(d.ids)}`;
    // Ohne Beweis durch den Nachbau kann noch mehr falsch sein: dann bleiben auch die anderen Stellen markiert.
    const orte = einer ? hilft : hilft.length ? d.ids : [...new Set([...d.ids, ...r.orte])];
    // Steht das Gerät fest, schickt kein Folgesatz mehr zum Prüfen an ein richtig eingestelltes.
    const folge = einer ? r.text.map((t) => t.replace(/: Prüfe die IP-Adressen und Subnetzmasken von .*$/, '.')) : r.text;
    return { ok: false, orte, text: [`${satz(d)} ${rat}`, ...vorweg, ...folge] };
  }
  if (beide.length) return { ...r, orte: [...new Set([...beide.flatMap((d) => d.ids), ...r.orte])], text: [...beide.map(satz), `Pakete landen dann leicht beim falschen Gerät. Gib jedem Gerät eine eigene Adresse.${vomServer(beide.flatMap((d) => d.ids))}`, ...vorweg, ...r.text] };
  return { ...ganz, text: [...ganz.text, `Außerdem ist ${fest[0].ip} doppelt vergeben: ${namen(fest[0].ids)}.`] };
}
/** Alle Adressen, an die im Nachlauf Frames gehen sollten: Ziele und Gateways, hin und zurück. */
const unterwegs = (n) => n.ev.filter((e) => e.was === 'ip').map((e) => n.weg(n.geraet(e.g), e.p.ziel)?.naechster);

// ---------------------------------------------------------------- Die einzelnen Versuche
const NICHTS = ' Auf diesem Weg ist jetzt nichts falsch.';
const bisHier = (h) => (h.stationen?.length > 1 ? [`Weg bis hierher: ${h.stationen.join(' → ')}`] : []);
/** Wie strecke, verlangt aber auch den richtigen Empfänger: Bei doppelten Adressen landet eine Antwort leicht woanders. */
function zurueckZu(n, daten, a) {
  const h = strecke(n, daten);
  if (h || n.ev.some((e) => e.was === 'mein' && e.daten === daten && e.g === a.id)) return h;
  const x = n.geraet(n.ev.find((e) => e.was === 'mein' && e.daten === daten).g);
  n.schuld = a.nics[0].ip;
  return fehl([x.id, a.id], `Die Antwort landet bei ${wer(x)} statt bei ${wer(a)}: Beide benutzen die IP-Adresse ${a.nics[0].ip}.`);
}
async function ping(n, a, ip) {
  await laufenLassen(n, n.ping(a, ip, { frist: 600 * n.hopZeit }));
  const hin = n.ev.find((e) => e.was === 'ip' && e.g === a.id && e.daten.typ === 8);
  let h = strecke(n, hin.daten);
  if (h) return fehl(h.orte, ...bisHier(h), ...h.text);
  const da = n.ev.find((e) => e.was === 'mein' && e.daten === hin.daten), z = n.geraet(da.g);
  const antworten = n.ev.filter((e) => e.was === 'ip' && e.daten.typ === 0 && e.daten.id === hin.daten.id);
  for (const e of antworten) if (!zurueckZu(n, e.daten, a)) return { ok: true, orte: [], text: [`Die Anfrage kommt bei ${wer(z)} an und die Antwort kommt zurück.${NICHTS}`] };
  h = antworten.length ? zurueckZu(n, antworten[0].daten, a) : fehl([z.id], `${wer(z)} schickt keine Antwort.`);
  return fehl(h.orte, `Hinweg in Ordnung: Die Anfrage kommt bei ${wer(z)} an.`, 'Auf dem Rückweg hängt es:', ...bisHier(h), ...h.text);
}
/** Webseite: erst die Verbindung (TCP), denn eine Firewall kann ping durchlassen und den Port sperren. */
async function web(n, a, ip, port, pfad) {
  await laufenLassen(n, n.verbinde(a, ip, port));
  const syn = n.ev.find((e) => e.was === 'ip' && e.g === a.id && e.daten.flags === 'SYN');
  let h = strecke(n, syn.daten);
  if (h) return fehl(h.orte, `Die Verbindungsanfrage (TCP, Port ${port}) kommt nicht an.`, ...bisHier(h), ...h.text);
  const z = n.geraet(n.ev.find((e) => e.was === 'mein' && e.daten === syn.daten).g);
  // Hat ein anderes Gerät dieselbe Adresse, ist die Anfrage ihretwegen beim falschen gelandet, wenn dort der Dienst läuft
  // oder sie bei einem Router endet, der nie einen hat.
  if (!z.lauscht.has(port) && besitzer(n, ip, z).some((b) => verkabelt(n, a, b.g) && (z.k.art === 'router' || b.g.lauscht.has(port)))) n.schuld = ip;
  if (!z.lauscht.has(port)) return fehl([z.id], z.k.apps?.webserver && port === 80 ? `${wer(z)} ist erreichbar, der Webserver dort ist aber gestoppt.` : `${wer(z)} ist erreichbar, auf Port ${port} läuft dort aber kein Webserver.`);
  const zurueck = n.ev.find((e) => e.was === 'ip' && e.g === z.id && e.daten.flags === 'SYN, ACK' && e.daten.zport === syn.daten.qport);
  h = zurueckZu(n, zurueck.daten, a);
  if (h) return fehl(h.orte, `Die Anfrage kommt bei ${wer(z)} an, die Antwort findet aber nicht zurück.`, ...bisHier(h), ...h.text);
  const datei = webDatei(pfad);
  if (port === 80 && z.k.dateien?.[datei] === undefined) return fehl([z.id], `Der Weg stimmt: Die Verbindung zu ${wer(z)} kommt zustande. Auf ${wer(z)} gibt es aber keine Datei „${datei}“, der Webserver antwortet mit Fehler 404. Prüfe den Dateinamen, auch Groß- und Kleinschreibung.`);
  return { ok: true, orte: [], text: [`Die Verbindung zu ${wer(z)} (TCP, Port ${port}) kommt zustande.${NICHTS}`] };
}
/** Die DNS-Anfrage eines Geräts an seinen Server verfolgen (auch die eines Servers, der weiterfragt). */
function dnsWeg(n, von, name, tiefe = 0) {
  const q = n.ev.find((e) => e.was === 'ip' && e.g === von.id && e.daten.daten?.dns && !e.daten.daten.antwort && e.daten.daten.name === name);
  let h = strecke(n, q.daten);
  if (h) return fehl(h.orte, `Die DNS-Anfrage kommt nicht beim DNS-Server ${q.p.ziel} an.`, ...bisHier(h), ...h.text);
  const s = n.geraet(n.ev.find((e) => e.was === 'mein' && e.daten === q.daten).g);
  // Ein anderes Gerät trägt dieselbe Adresse, die Anfrage bleibt aber beim Absender.
  const zwillinge = s.udp.has(53) ? [] : besitzer(n, q.p.ziel, s).filter((b) => verkabelt(n, von, b.g));
  if (s === von && zwillinge.length) { n.schuld = q.p.ziel; return fehl([s.id], `Die DNS-Anfrage verlässt ${wer(s)} nicht: ${q.p.ziel} ist die eigene IP-Adresse.`); }
  if (zwillinge.some((b) => s.k.art === 'router' || b.g.udp.has(53))) n.schuld = q.p.ziel;
  if (!s.udp.has(53)) return fehl([s.id], s.k.apps?.dns ? `${wer(s)}: Der DNS-Server ist dort installiert, aber gestoppt.` : `${wer(s)} ist unter ${q.p.ziel} erreichbar, dort läuft aber kein DNS-Server.`);
  const antwort = n.ev.find((e) => e.was === 'ip' && e.g === s.id && e.daten.daten?.antwort && e.daten.zport === q.daten.qport);
  if (!antwort) return fehl([s.id], `${wer(s)} bekommt die DNS-Anfrage, antwortet aber nicht.`);
  h = zurueckZu(n, antwort.daten, von);
  if (h) return fehl(h.orte, 'Die Antwort des DNS-Servers findet nicht zurück.', ...bisHier(h), ...h.text);
  if (antwort.daten.daten.wert) return fehl([s.id], `Die Antwort von ${wer(s)} braucht zu lange. Versuch es noch einmal.`);
  const weiter = n.ev.find((e) => e !== q && e.was === 'ip' && e.g === s.id && e.daten.daten?.dns && !e.daten.daten.antwort && e.daten.daten.name === name);
  if (weiter && tiefe < 3) { const r = dnsWeg(n, s, name, tiefe + 1); return { ...r, text: [`${wer(s)} fragt beim DNS-Server ${weiter.p.ziel} weiter (NS-Eintrag).`, ...r.text] }; }
  return fehl([s.id], `${wer(s)}: Der DNS-Server kennt den Namen ${name} nicht. Es fehlt ein passender A-Eintrag.`);
}
/** Name → { ip } oder die Diagnose, warum das nicht geht */
async function dns(n, a, name) {
  const r = await laufenLassen(n, n.aufloesen(a, name));
  if (r.ip) return { ip: r.ip };
  if (!istIp(a.dns) || a.dns === '0.0.0.0') return fehl([a.id], a.dns && a.dns !== '0.0.0.0' ? `${wer(a)}: Der eingetragene DNS-Server „${a.dns}“ ist keine gültige IP-Adresse.` : `${wer(a)}: ${name} ist ein Name, es ist aber kein DNS-Server eingetragen.`, ...(a.k.dhcp ? ['Den DNS-Server nennt hier der DHCP-Server: Prüfe dort „DNS-Server für die Clients“.'] : []));
  // Der Server hat etwas geliefert, das keine Adresse ist: Dann sagt das schon der Satz von aufloesen.
  if (/gültige IP/.test(r.fehler)) return fehl([], r.fehler);
  return dnsWeg(n, a, name);
}
async function dhcp(n, c, sucht = false) {
  const ich = wer(c), mac = c.nics[0]?.mac;
  if (!istRechner(c.k) || !c.k.dhcp) return fehl([], `${ich} benutzt eine fest eingestellte Adresse, DHCP kommt hier nicht vor.`);
  if (!gesteckt(n, c, 0)) return fehl([c.id], `${ich}: Hier steckt kein Kabel, die Anfrage (DHCP-Discover) kommt nirgends an.`);
  const alle = [...n.geraete.values()].filter((g) => istRechner(g.k) && g !== c && g.k.dhcpServer);
  const server = alle.filter((g) => g.k.dhcpServer.aktiv);
  if (!server.length) return fehl(alle.map((g) => g.id), alle.length ? `${wer(alle[0])}: Der DHCP-Server ist dort eingerichtet, aber ausgeschaltet.` : `${ich} fragt mit einem Broadcast nach einem DHCP-Server, im Netz ist aber keiner eingerichtet.`);
  if (await laufenLassen(n, n.dhcpHolen(c))) return { ok: true, orte: [], text: [sucht ? `${ich} fragt gerade beim DHCP-Server an, die Adresse kommt gleich. Warte, bis die Pakete angekommen sind.` : `${ich} kann jetzt eine Adresse bekommen (${c.nics[0].ip}). Gib in der Befehlszeile dhcp ein.`] };
  // Zählt nur, was ohne Router zu erreichen ist; sonst alle, um zu sagen, was dazwischen liegt.
  const nah = server.filter((s) => kabelweg(n, c, 0, s, 0)), r = { ok: false, orte: [], text: [] }, sag = (ort, t) => { r.orte.push(...[ort].flat()); r.text.push(t); };
  const sendung = (g, art) => frames(n, g, (f) => f.typ === 'IP' && f.inhalt.daten.daten?.art === art);
  for (const s of (nah.length ? nah : server).slice(0, 2)) {
    const hin = kabelweg(n, c, 0, s, 0), zurueck = kabelweg(n, s, 0, c, 0);
    if (!hin) { const t = getrennt(n, c, 0, s, 0, 'Broadcasts'); sag(t.ort, t.text); if (t.router) r.text.push(`Der DHCP-Server (auf ${wer(s)}) muss im selben Netzsegment stehen wie ${ich}.`); continue; }
    if (!n.ev.some((e) => e.was === 'mein' && e.g === s.id && e.daten.daten?.art === 'DISCOVER')) { const k = klemmt(n, sendung(c, 'DISCOVER'), hin, null); sag(k?.ort ?? s.id, k?.text.replace('Zwischen verschiedenen VLANs vermittelt nur ein Router.', `Ein Broadcast bleibt in seinem VLAN: Der DHCP-Server (auf ${wer(s)}) muss im selben VLAN stehen wie ${ich}.`) ?? `Die Anfrage (DHCP-Discover) kommt nicht bei ${wer(s)} an.`); continue; }
    const angebot = n.ev.find((e) => e.was === 'ip' && e.g === s.id && e.daten.daten?.art === 'OFFER' && e.daten.daten.mac === mac), k = s.k.dhcpServer;
    if (!angebot) { const von = ipZahl(k.von), bis = ipZahl(k.bis); sag(s.id, von === null || bis === null || von > bis ? `${wer(s)}: Der Adressbereich des DHCP-Servers ist ungültig (erste Adresse „${k.von}“, letzte „${k.bis}“).` : `${wer(s)}: Der DHCP-Server bekommt die Anfrage, hat aber im Bereich ${k.von} bis ${k.bis} keine freie Adresse mehr.`); continue; }
    if (n.ev.some((e) => e.was === 'mein' && e.g === c.id && e.daten.daten?.art === 'OFFER')) { sag(s.id, `Das Angebot (DHCP-Offer) kommt bei ${ich} an, die Bestätigung (DHCP-Ack) bleibt aber aus.`); continue; }
    const q = zurueck && klemmt(n, sendung(s, 'OFFER'), zurueck, null);
    sag(q?.ort ?? s.id, `Das Angebot (DHCP-Offer) von ${wer(s)} kommt nicht bei ${ich} an.`);
    if (q) r.text.push(q.text);
  }
  return r;
}
/** Der Versuch selbst: Namen auflösen, dann Ping oder Webseite. ip: worum es zuletzt ging, vorweg: was schon gut ging,
 *  gepingt: die Adresse, die wirklich angepingt wurde */
async function versuche(n, a, host, url) {
  let ip = host === 'localhost' ? '127.0.0.1' : host;
  const vorweg = [];
  if (!istIp(ip)) { const r = await dns(n, a, ip); if (!r.ip) return { r, ip: a.dns, vorweg }; vorweg.push(`DNS in Ordnung: ${ip} hat die Adresse ${r.ip}.`); ip = r.ip; }
  const andere = a.nics.some((c) => c.ip === ip) ? besitzer(n, ip, a).filter((b) => verkabelt(n, a, b.g)).map((b) => wer(b.g)) : [];
  let r = url ? await web(n, a, ip, +(url[2] || 80), url[3]) : await ping(n, a, ip);
  // Die eigene Adresse trägt noch ein anderes Gerät: Was hier „ankommt“, hat den Rechner nie verlassen.
  if (andere.length) {
    n.schuld = ip;
    r = { ok: r.ok, selbst: ip, orte: [a.id], text: [`Die Anfrage verlässt ${wer(a)} nicht: ${ip} ist die eigene IP-Adresse.${r.ok ? ` Die Antwort kommt von ${wer(a)} selbst, nicht von ${[...new Set(andere)].join(' und ')}.` : ''}`] };
  }
  return { r, ip, vorweg, gepingt: url ? '' : ip };
}

/** ziel: IP-Adresse, Name, http://… oder 'dhcp'. Ergebnis: { ok, text: Zeilen, orte: Geräte zum Markieren, doppelt? } */
export async function diagnose(netz, vonId, ziel) {
  if (netz.plan.ohneHilfe) return { ok: false, orte: [], text: [AUS] };
  const n = nachbau(netz), a = n.geraet(vonId), zu = String(ziel ?? '').trim(), sucht = netz.geraet(vonId).dhcpStatus === 'sucht';
  if (zu === 'dhcp') return dhcp(n, a, sucht);
  if (a.k.dhcp && a.nics[0].ip === '0.0.0.0') { const r = await dhcp(n, a, sucht); return { ...r, text: [`${wer(a)} hat noch keine IP-Adresse (sie soll per DHCP kommen).`, ...r.text] }; }
  if (!zu) return fehl([], 'Wohin soll das Paket? Gib eine IP-Adresse oder einen Namen an.');
  // Erst die Eingabe selbst: nur die Beschriftung eines Geräts, Tippfehler oder die falsche Form.
  const nur = nurBeschriftung(netz.plan, zu);
  if (nur) return fehl([], nur);
  // „schule.local/seite.html“ oder „…:80“ meint wie im Webbrowser eine Webseite, auch ohne http://. „192.168.0.1/24“ nicht.
  const alsWeb = !/^[\d.]+\/\d{1,2}$/.test(zu) && /^[a-z]+:\/|^https?:|^[^/\s]+(\/|:\d)/i.test(zu), falsch = alsWeb ? webFehler(zu) : zielFehler(zu);
  if (falsch) return fehl([], falsch);
  const url = alsWeb && zu.replace(/^(?!http:\/\/)/i, 'http://').match(/^http:\/\/([^/:?#]+)(?::(\d*))?([/?#].*)?$/i), host = url ? url[1] : zu;
  // Auch in einer Webadresse kann statt eines Namens die Beschriftung stehen.
  const nurHost = url && nurBeschriftung(netz.plan, host);
  if (nurHost) return fehl([], nurHost);
  const stumm = n.ohneAdresse(a, host);
  if (stumm) return fehl([a.id], stumm);
  const { r, ip, vorweg, gepingt } = await versuche(n, a, host, url);
  /** Probe auf einem frischen Nachbau: Klappt es, wenn dieses Gerät statt der doppelten eine freie Adresse hat? */
  const klapptMit = async (id, alt) => {
    const m = nachbau(netz), g = m.geraet(id), nic = g.nics.findIndex((c) => c.ip === alt), frei = nic >= 0 && freieStelle(m, g, nic, host);
    if (!frei) return false;
    g.nics[nic].ip = frei;
    // Wie nach dem Ändern im Entwurf: Alle ARP-Tabellen sind wieder leer.
    for (const x of m.geraete.values()) x.arp.clear();
    return (await versuche(m, m.geraet(vonId), host, url)).r.ok;
  };
  return mitDoppelten(n, r, [ip, ...a.nics.map((c) => c.ip), ...unterwegs(n)], vorweg, klapptMit, gepingt);
}
