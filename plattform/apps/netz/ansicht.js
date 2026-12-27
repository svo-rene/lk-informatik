// Oberfläche des Netzwerksimulators: Entwurf (Geräte, Kabel, Adressen) und Aktion (Programme, Pakete, Datenaustausch).
import { h, knopf, sym, menue, dialog, melde, verlauf, flaeche, schalterreihe, ziehbar, klemme } from '../../js/kern.js';
import * as M from './modell.js';
import { plan as zeichnePlan, planBild, kasten, symbol, paket, ort, linie } from './zeichnen.js';
import { PROGRAMME, SYMBOL, firewallFelder } from './programme.js';
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/

const leer = () => ({ plan: { knoten: [], kabel: [] }, tempo: 6 });
export default { leer, /*[beispiele*/ anfang: () => ({ plan: BEISPIELE[0].plan(), tempo: 6 }), /*]*/ bild: (s) => planBild(s.plan), /*[pruefen*/ pruefe: (s, spec) => M.pruefe(structuredClone(s.plan), spec), /*]*/ mount };

const tief = (x) => structuredClone(x);
function mount(el, ctx) {
  let s = leer(), modus = 'entwurf', wahl = null, kabelVon = null, kabelModus = false, netz = null, bild = 0, letzte = 0, pakete = [], schmutzig = new Set(), fenster = [];
  const P = () => s.plan;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'zeichnung'); svg.setAttribute('tabindex', '0'); svg.setAttribute('aria-label', 'Netzplan');
  const f = flaeche(svg);
  const hist = verlauf(() => s.plan, (p) => { s.plan = p; wahl = null; ctx.geaendert(); alles(); }, (v) => { undo.disabled = !v.kannUndo; redo.disabled = !v.kannRedo; });
  const undo = knopf('undo', 'Rückgängig', () => hist.undo(), { nurSymbol: true }), redo = knopf('redo', 'Wiederholen', () => hist.redo(), { nurSymbol: true });
  const wahlModus = schalterreihe([['entwurf', 'Entwurf', 'stift'], ['aktion', 'Aktion', 'play']], 'entwurf', setzeModus, { name: 'Modus' });
  const tempo = h('input', { type: 'range', min: 1, max: 10, value: 6, oninput: () => { s.tempo = +tempo.value; ctx.geaendert(); } });
  /*[n-austausch*/ const mitschnitt = knopf('tabelle', 'Datenaustausch', () => { if (austausch) zuAustausch(); else { const g = [...netz.geraete.values()].filter((x) => x.nics.length); if (!g.length) return melde('Es gibt noch keinen Rechner.'); menue(mitschnitt, [{ titel: 'Mitschnitt zeigen von' }, ...g.map((x) => [null, x.k.name, () => zeigeAustausch(x)])]); } }, { klasse: 'still eng', titel: 'Datenaustausch' }); /*]*/
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [
    /*[beispiele*/ { titel: 'Beispiele' }, ...BEISPIELE.map((b) => [null, b.titel, () => uebernimm(b.plan())]), '-', /*]*/
    /*[oeffnen*/ ['oeffnen', 'Öffnen, auch aus Filius', ctx.dateiOeffnen], /*]*/ ['laden', 'Speichern', ctx.dateiSpeichern], '-',
    ['weg', 'Alles löschen', () => { uebernimm(leer().plan); melde('Gelöscht.', '', ['Rückgängig', () => hist.undo()]); }],
  ]), { klasse: 'still weit', titel: 'Datei' });
  const nurEntwurf = [undo, redo], nurAktion = [h('label', { class: 'tempo' }, 'Tempo', tempo), /*[n-austausch*/ mitschnitt /*]*/];
  const palette = h('div', { class: 'palette' }), platz = h('div', { class: 'platz' }, svg), seite = h('div', { class: 'seitenfeld', hidden: true });
  const info = h('div', { class: 'leerhinweis' }, h('p', {}, 'Zieh Rechner und Switches aus der Leiste hierher und verbinde sie mit Kabeln. In der Aktion laufen dann die Pakete.'));
  platz.append(info);
  const meldungen = h('ul', { class: 'liste-meldung', style: 'position:absolute;left:10px;bottom:10px;max-width:min(520px,calc(100% - 20px))' });
  platz.append(meldungen);
  const unten = h('div', { class: 'austausch', hidden: true });
  const wurzel = h('div', { class: 'app netz' }, h('div', { class: 'leiste' }, wahlModus, h('hr'), nurEntwurf, nurAktion, knopf('einpassen', 'Alles zeigen', () => f.passe(kasten(P())), { nurSymbol: true }), datei), h('div', { class: 'mitte mit-feld' }, h('div', { class: 'mitte', style: 'flex:1' }, palette, platz), seite), unten);
  el.append(wurzel);

  // ---------------------------------------------------------------- Grundlagen
  const fertig = () => { hist.merke(); ctx.geaendert(); alles(); };
  function uebernimm(p) { setzeModus('entwurf'); s.plan = tief(p); wahl = null; hist.merke(); ctx.geaendert(); alles(); requestAnimationFrame(() => f.passe(kasten(P()))); }
  function alles() { zeichne(); zeichneSeite(); }
  function zeichne(ziehen) {
    svg.innerHTML = zeichnePlan(P(), { wahl, netz, ziehen, griffe: modus === 'entwurf', wartet: kabelVon });
    info.hidden = P().knoten.length > 0;
    meldungen.replaceChildren(...(modus === 'entwurf' ? M.hinweise(P()).slice(0, 4).map((x) => h('li', { class: 'achtung' }, x.text)) : []));
  }
  function setzeModus(m) {
    if (m === modus) return;
    modus = m; wahlModus.setze(m); wurzel.classList.toggle('aktion', m === 'aktion');
    kabelVon = null; setzeKabelModus(false); wahl = null;
    for (const e of nurEntwurf) e.hidden = m !== 'entwurf'; for (const e of nurAktion) e.hidden = m === 'entwurf';
    palette.hidden = m !== 'entwurf';
    if (m === 'aktion') { netz = new M.Netz(P(), { beiRahmen: (r) => { if (pakete.length < 300) pakete.push({ ...r, t0: netz.jetzt, protokoll: M.beschreibe(r.rahmen).protokoll }); }, beiAenderung: (g) => schmutzig.add(g) }); netz.start(); letzte = performance.now(); bild = requestAnimationFrame(laufe); } else { cancelAnimationFrame(bild); for (const x of [...fenster]) x.zu(); zuAustausch(); netz = null; pakete = []; hist.merke(); }
    alles();
  }
  // Ein Kabelabschnitt dauert im Modell immer hopZeit; der Regler bestimmt, wie lange das wirklich dauert.
  const faktor = () => netz.hopZeit / (1500 * 0.6 ** (+s.tempo - 1));
  let frischZeit = 0, ipStand = '';
  function laufe(t) {
    const dt = Math.min(100, t - letzte); letzte = t;
    netz.bis(netz.jetzt + dt * faktor());
    pakete = pakete.filter((p) => netz.jetzt < p.t0 + p.dauer);
    const g = svg.querySelector('.pakete');
    if (g) g.innerHTML = pakete.map((p) => { const l = linie(P(), p.kabel); if (!l) return ''; const [a, b] = p.kabel.a[0] === p.von ? l : [l[1], l[0]], q = klemme((netz.jetzt - p.t0) / p.dauer, 0, 1); return paket(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, p.protokoll, p.rahmen.vlan); }).join('');
    if (schmutzig.size && t - frischZeit > 120) {
      frischZeit = t; const m = schmutzig; schmutzig = new Set();
      for (const x of fenster) if (m.has(x.g)) x.frisch();
      if (austausch && m.has(austausch.g)) austausch.frisch();
      const ip = [...netz.geraete.values()].map((x) => x.nics[0]?.ip).join(); if (ip !== ipStand) { ipStand = ip; zeichne(); }
    }
    bild = requestAnimationFrame(laufe);
  }

  // ---------------------------------------------------------------- Entwurf
  function neu(art, p) { const k = M.neuesGeraet(P(), art, Math.round(p.x / 10) * 10, Math.round(p.y / 10) * 10); while (P().knoten.some((q) => Math.hypot(q.x - k.x, q.y - k.y) < 60)) { k.x += 110; } P().knoten.push(k); wahl = null; fertig(); }
  for (const [art, a] of [...Object.entries(M.ARTEN), ['kabel', { titel: 'Kabel' }]]) {
    const b = h('button', { type: 'button', class: 'teil', 'data-art': art, html: symbol(art) }); b.append(h('span', {}, art === 'router' ? 'Router' : a.titel)); if (art === 'router') b.title = a.titel;
    if (art === 'kabel') b.addEventListener('click', () => setzeKabelModus(!kabelModus)); else ziehbar(b, { leiste: palette, ziel: svg, geist: () => symbol(art), ablegen: (e) => neu(art, f.punkt(e)), antippen: () => { const r = svg.getBoundingClientRect(); neu(art, f.punkt({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); } });
    palette.append(b);
  }
  function setzeKabelModus(an) { kabelModus = an; kabelVon = null; palette.lastChild.setAttribute('aria-pressed', String(an)); svg.style.cursor = an ? 'crosshair' : 'default'; if (an) { wahl = null; alles(); melde('Tippe nacheinander auf die beiden Geräte, die verbunden werden sollen.'); } }
  const freiesNetz = (k) => { let i = 0; while (k.nics.some((c) => c.ip === `192.168.${i}.1`)) i++; return `192.168.${i}.1`; };
  const freierPort = (k) => { for (let i = 0; i < M.portZahl(k); i++) if (k.nics?.[i].ueber === undefined && !P().kabel.some((c) => [c.a, c.b].some(([id, p]) => id === k.id && p === i))) return i; return -1; };
  function verkabeln(a, b) {
    if (a === b) return;
    const k = [a, b].map((id) => ort(P(), id));
    if (!(k.some((x) => x.vlan) && k.some((x) => x.art === 'router')) && P().kabel.some((c) => (c.a[0] === a && c.b[0] === b) || (c.a[0] === b && c.b[0] === a))) { melde('Diese Geräte sind schon verbunden.'); return; }
    for (const x of k) if (freierPort(x) < 0 && x.art === 'router') x.nics.push({ ip: freiesNetz(x), maske: '255.255.255.0', mac: M.neueMac() });
    const p = k.map(freierPort), voll = p.indexOf(-1);
    if (voll >= 0) { melde(`An ${k[voll].name} ist kein Anschluss mehr frei. Ein Rechner hat nur einen, für mehrere Geräte brauchst du einen Switch.`, 'schlecht'); return; }
    P().kabel.push({ a: [a, p[0]], b: [b, p[1]] }); wahl = null; fertig();
  }
  function loesche() { if (!wahl || modus !== 'entwurf') return; if (/^c\d+$/.test(wahl) && !ort(P(), wahl)) P().kabel.splice(+wahl.slice(1), 1); else { P().knoten = P().knoten.filter((k) => k.id !== wahl); P().kabel = P().kabel.filter((c) => c.a[0] !== wahl && c.b[0] !== wahl); } wahl = null; fertig(); }
  const bei = (p) => P().knoten.find((k) => Math.abs(k.x - p.x) < 50 && Math.abs(k.y - p.y) < 45)?.id;
  let griff = null;
  svg.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || f.zweiFinger) return;
    if (document.activeElement !== svg) { document.activeElement?.blur?.(); svg.focus({ preventScroll: true }); }
    svg.setPointerCapture(e.pointerId);
    const p = f.punkt(e), z = e.target.closest('[data-griff],[data-n],[data-c]'), x = { x: e.clientX, y: e.clientY };
    if (z?.dataset.griff) griff = { art: 'kabel', von: z.dataset.griff, ...x };
    else if (z?.dataset.n) { const k = ort(P(), z.dataset.n); griff = modus === 'aktion' ? { art: 'oeffne', k, ...x } : kabelModus ? { art: 'kabel', von: k.id, ...x } : { art: 'geraet', k, dx: k.x - p.x, dy: k.y - p.y, ...x }; } else if (z?.dataset.c && modus === 'entwurf') { wahl = 'c' + z.dataset.c; alles(); } else { griff = { art: 'flaeche', ...x }; if (wahl) { wahl = null; alles(); } }
  });
  svg.addEventListener('zweifinger', () => { griff = null; zeichne(); });
  svg.addEventListener('pointermove', (e) => {
    if (!griff) return;
    const p = f.punkt(e);
    if (griff.art === 'flaeche') { f.schiebe(e.clientX - griff.x, e.clientY - griff.y); griff.x = e.clientX; griff.y = e.clientY; return; }
    if (Math.hypot(e.clientX - griff.x, e.clientY - griff.y) > 5) griff.bewegt = true;
    if (!griff.bewegt) return;
    if (griff.art === 'geraet') { griff.k.x = Math.round((p.x + griff.dx) / 10) * 10; griff.k.y = Math.round((p.y + griff.dy) / 10) * 10; zeichne(); } else if (griff.art === 'kabel') { const k = ort(P(), griff.von); zeichne([k.x, k.y, p.x, p.y]); }
  });
  svg.addEventListener('pointerup', (e) => {
    const g = griff; griff = null;
    if (!g) return;
    if (g.art === 'geraet') { if (g.bewegt) { wahl = g.k.id; fertig(); } else { wahl = g.k.id; alles(); } } else if (g.art === 'oeffne' && !g.bewegt) oeffneGeraet(g.k.id); else if (g.art === 'kabel') {
      if (g.bewegt) { const z = bei(f.punkt(e)); if (z) verkabeln(g.von, z); kabelVon = null; zeichne(); } else if (kabelVon) { const v = kabelVon; kabelVon = null; verkabeln(v, g.von); zeichne(); } else { kabelVon = g.von; zeichne(); }
    }
  });
  svg.addEventListener('pointercancel', () => { griff = null; });
  svg.addEventListener('contextmenu', (e) => { const n = e.target.closest('[data-n]'); if (!n) return; e.preventDefault(); if (modus === 'aktion') { const g = netz.geraet(n.dataset.n); menue({ x: e.clientX, y: e.clientY }, [[null, 'Öffnen', () => oeffneGeraet(g.id)], /*[n-austausch*/ g.nics.length && ['tabelle', 'Datenaustausch zeigen', () => zeigeAustausch(g)] /*]*/]); } });
  svg.addEventListener('keydown', (e) => {
    const strg = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (modus !== 'entwurf') return;
    if (e.key === 'Delete' || e.key === 'Backspace') loesche(); else if (strg && k === 'z') { if (e.shiftKey) hist.redo(); else hist.undo(); } else if (strg && k === 'y') hist.redo(); else if (e.key === 'Escape') { setzeKabelModus(false); wahl = null; alles(); } else return;
    e.preventDefault();
  });

  function zeichneSeite() {
    const k = modus === 'entwurf' && wahl ? ort(P(), wahl) : null, key = modus + '|' + wahl + '|' + (k?.nics?.length ?? '') + '|' + (k?.dhcp ?? '') + (k?.dhcpServer?.aktiv ?? '') + '|' + P().kabel.length + '|' + (k?.vlan ? k.ports + Object.keys(k.vlan).filter((p) => k.vlan[p] === 'trunk').join() : '');
    if (seite.dataset.key === key) return;
    seite.dataset.key = key;
    const war = seite.hidden;
    seite.hidden = !(modus === 'entwurf' && wahl);
    if (seite.hidden) { seite.replaceChildren(); return; }
    // Das Feld nimmt der Zeichnung Platz weg: Liegt danach ein Gerät außerhalb, alles neu einpassen.
    if (war) requestAnimationFrame(() => { const r = svg.getBoundingClientRect(), a = f.punkt({ clientX: r.left + 40, clientY: r.top + 30 }), b = f.punkt({ clientX: r.right - 40, clientY: r.bottom - 50 }); if (P().knoten.some((q) => q.x < a.x || q.x > b.x || q.y < a.y || q.y > b.y)) f.passe(kasten(P())); });
    const weg = knopf('weg', 'Löschen', loesche, { klasse: 'still gefahr' });
    if (!k) { const c = P().kabel[+wahl.slice(1)]; seite.replaceChildren(h('h3', {}, 'Kabel', weg), h('p', { class: 'hilfe' }, `${ort(P(), c.a[0]).name} – ${ort(P(), c.b[0]).name}`)); return; }
    const txt = (t, o, n, { ip, hilfe, ...mehr } = {}) => { const i = h('input', { type: 'text', value: o[n] ?? '', autocomplete: 'off', spellcheck: 'false', inputmode: ip ? 'decimal' : null, oninput: () => { o[n] = ip ? i.value.trim().replace(/,/g, '.') : i.value; pruef(); ctx.geaendert(); zeichne(); }, onchange: fertig, ...mehr }), pruef = () => ip && i.setAttribute('aria-invalid', String(!!o[n] && (ip === 'maske' ? M.maskeLaenge(o[n]) === null : !M.istIp(o[n])))); pruef(); return h('label', { class: 'feld' }, t, i, hilfe && h('small', {}, hilfe)); };
    const gegen = (i) => { const c = P().kabel.find((x) => [x.a, x.b].some(([id, p]) => id === k.id && p === i)); return c ? 'verbunden mit ' + ort(P(), c.a[0] === k.id && c.a[1] === i ? c.b[0] : c.a[0]).name : 'nicht verbunden'; };
    const teile = [h('h3', {}, M.ARTEN[k.art].titel, weg), txt('Name', k, 'name')];
    if (k.art === 'switch') teile.push(h('label', { class: 'feld' }, 'Anschlüsse', h('select', { onchange: (e) => { k.ports = +e.target.value; fertig(); } }, [4, 8, 16, 24].map((n) => h('option', { selected: k.ports === n, disabled: P().kabel.some((c) => [c.a, c.b].some(([id, p]) => id === k.id && p >= n)) }, n)))), h('p', { class: 'hilfe' }, 'Ein Switch braucht keine Adresse. Er lernt aus den Rahmen, welche MAC-Adresse an welchem Anschluss hängt.') /*[n-vlan*/, ...vlanFelder(k, gegen) /*]*/);
    if (M.istRechner(k)) {
      if (k.dhcp) teile.push(h('p', { class: 'hilfe' }, 'Dieser Rechner fragt beim Start der Aktion einen DHCP-Server nach seiner Adresse.'));
      else teile.push(txt('IP-Adresse', k.nics[0], 'ip', { ip: true }), txt('Netzmaske', k.nics[0], 'maske', { ip: 'maske' }), txt('Gateway', k, 'gateway', { ip: true }), txt('DNS-Server', k, 'dns', { ip: true }));
      teile.push(h('label', { class: 'haken' }, h('input', { type: 'checkbox', checked: k.dhcp, onchange: (e) => { k.dhcp = e.target.checked; if (k.dhcp) delete k.dhcpServer; fertig(); } }), 'Adresse über DHCP beziehen'));
      if (!k.dhcp) teile.push(h('div', { style: 'margin:8px 0' }, knopf('zahnrad', k.dhcpServer?.aktiv ? 'DHCP-Server läuft' : 'DHCP-Server einrichten', () => dhcpDialog(k))));
      teile.push(h('p', { class: 'hilfe' }, `MAC-Adresse ${k.nics[0].mac}, ${gegen(0)}`));
    }
    if (k.art === 'router') {
      k.nics.forEach((c, i) => { if (c.ueber !== undefined) return; teile.push(h('h4', {}, M.nicName(k, i)), h('p', { class: 'hilfe', style: 'margin:-4px 0 8px' }, gegen(i)), txt('IP-Adresse', c, 'ip', { ip: true }), txt('Netzmaske', c, 'maske', { ip: 'maske' })); /*[n-vlan*/ teile.push(...virtuelle(k, i, txt)); /*]*/ });
      teile.push(h('div', { class: 'zeile' }, knopf('plus', 'Schnittstelle', () => { k.nics.push({ ip: freiesNetz(k), maske: '255.255.255.0', mac: M.neueMac() }); fertig(); }), k.nics.length > 1 && k.nics.at(-1).ueber === undefined && gegen(k.nics.length - 1) === 'nicht verbunden' ? knopf('minus', 'Letzte entfernen', () => { k.nics.pop(); fertig(); }) : ''), h('h4', {}, 'Weiterleitung'),
        h('label', { class: 'haken' }, h('input', { type: 'checkbox', checked: k.auto, onchange: (e) => { k.auto = e.target.checked; fertig(); } }), 'automatisches Routing'), txt('Gateway', k, 'gateway', { ip: true, hilfe: 'für alle Ziele, die nicht in der Tabelle stehen' }),
        h('div', { class: 'zeile' }, knopf('tabelle', 'Weiterleitungstabelle', () => routenDialog(k)), knopf('kasten', 'Firewall', () => { k.firewall ??= { aktiv: false, standard: 'verwerfen', regeln: [] }; const b = h('div'); firewallFelder(b, k.firewall, ctx.geaendert); dialog(`Firewall auf ${k.name}`, b, [['ok', 'Fertig']], { breit: true }).then(fertig); })));
    }
    seite.replaceChildren(...teile);
  }
  /*[n-vlan*/ function vlanFelder(k, gegen) {
    const an = h('label', { class: 'haken' }, h('input', { type: 'checkbox', checked: !!k.vlan, onchange: (e) => { if (e.target.checked) k.vlan = {}; else delete k.vlan; fertig(); } }), 'VLANs benutzen');
    if (!k.vlan) return [an];
    const zeile = (p) => { const v = M.vlanAn(k, p), z = gegen(p).replace('verbunden mit ', ''), i = h('input', { type: 'text', inputmode: 'numeric', value: v === 'trunk' ? '' : v, disabled: v === 'trunk', 'aria-label': `VLAN von Anschluss ${p + 1}`, oninput: () => { const n = /^\d+$/.test(i.value.trim()) ? +i.value : 0; i.setAttribute('aria-invalid', String(!M.vlanGut(n))); if (M.vlanGut(n)) { k.vlan[p] = n; ctx.geaendert(); zeichne(); } }, onchange: () => { i.value = M.vlanAn(k, p); i.setAttribute('aria-invalid', 'false'); fertig(); } }); return h('tr', {}, h('td', {}, p + 1), h('td', { class: z === 'nicht verbunden' ? 'leer' : '' }, z === 'nicht verbunden' ? 'frei' : z), h('td', {}, i), h('td', {}, h('input', { type: 'checkbox', checked: v === 'trunk', 'aria-label': `Anschluss ${p + 1} als Trunk`, onchange: (e) => { k.vlan[p] = e.target.checked ? 'trunk' : 1; fertig(); } }))); };
    return [an, h('table', { class: 'tab vlan' }, h('thead', {}, h('tr', {}, ['Nr.', 'Gerät', 'VLAN', 'Trunk'].map((t) => h('th', {}, t)))), h('tbody', {}, Array.from({ length: M.portZahl(k) }, (_, p) => zeile(p)))), h('p', { class: 'hilfe' }, 'Der Switch leitet nur zwischen Anschlüssen mit derselben Nummer weiter. Über einen Trunk laufen alle VLANs, jeder Rahmen trägt dort seine Nummer.')];
  }
  function virtuelle(k, i, txt) {
    const weg = (n) => { k.nics.splice(n, 1); for (const c of k.nics) if (c.ueber > n) c.ueber--; for (const c of P().kabel) for (const e of [c.a, c.b]) if (e[0] === k.id && e[1] > n) e[1]--; seite.dataset.key = ''; fertig(); };
    return [...k.nics.flatMap((c, n) => { if (c.ueber !== i) return []; const nr = h('input', { type: 'text', inputmode: 'numeric', value: c.vlan, oninput: () => { const v = /^\d+$/.test(nr.value.trim()) ? +nr.value : 0; nr.setAttribute('aria-invalid', String(!M.vlanGut(v))); if (M.vlanGut(v)) { c.vlan = v; ctx.geaendert(); } }, onchange: fertig }); return [h('div', { class: 'vlan-nic' }, h('div', { class: 'zeile' }, h('label', { class: 'feld' }, 'VLAN', nr), knopf('weg', 'VLAN-Schnittstelle löschen', () => weg(n), { nurSymbol: true, klasse: 'still' })), txt('IP-Adresse', c, 'ip', { ip: true }), txt('Netzmaske', c, 'maske', { ip: 'maske' }))]; }),
      h('div', { style: 'margin:4px 0 14px' }, knopf('plus', 'VLAN-Schnittstelle', () => { const da = k.nics.filter((c) => c.ueber === i).map((c) => c.vlan); k.nics.push({ ip: freiesNetz(k), maske: '255.255.255.0', mac: k.nics[i].mac, ueber: i, vlan: da.length ? Math.min(4094, Math.max(...da) + 10) : 10 }); fertig(); }, { klasse: 'still', titel: 'Virtuelle Schnittstelle für ein VLAN auf diesem Anschluss' }))];
  } /*]*/
  async function dhcpDialog(k) {
    const n = M.istIp(k.nics[0].ip) ? k.nics[0].ip.split('.').slice(0, 3).join('.') : '192.168.0', d = tief(k.dhcpServer ?? { aktiv: true, von: n + '.100', bis: n + '.200', gateway: k.gateway || '', dns: k.dns || '', fest: [] });
    const t = (l, w) => h('label', { class: 'feld' }, l, h('input', { type: 'text', value: d[w], oninput: (e) => { d[w] = e.target.value.trim(); e.target.setAttribute('aria-invalid', String(!!d[w] && !M.istIp(d[w]))); } })), fest = h('div');
    const zf = () => fest.replaceChildren(...(d.fest ??= []).map((x, i) => h('div', { class: 'zeile', style: 'flex-wrap:nowrap;margin-bottom:6px' }, h('select', { 'aria-label': 'Rechner', onchange: (e) => { x.mac = e.target.value; } }, [['', 'Rechner wählen'], ...P().knoten.filter((q) => M.istRechner(q) && q !== k).map((q) => [q.nics[0].mac, q.name])].map(([v, tt]) => h('option', { value: v, selected: v === x.mac }, tt))), h('input', { type: 'text', value: x.ip, 'aria-label': 'IP-Adresse', placeholder: n + '.50', oninput: (e) => { x.ip = e.target.value.trim(); } }), knopf('weg', 'Zuordnung löschen', () => { d.fest.splice(i, 1); zf(); }, { nurSymbol: true }))), knopf('plus', 'Feste Zuordnung', () => { d.fest.push({ mac: '', ip: '' }); zf(); }));
    zf();
    if (await dialog(`DHCP-Server auf ${k.name}`, h('div', {}, h('label', { class: 'haken', style: 'font-weight:600' }, h('input', { type: 'checkbox', checked: d.aktiv, onchange: (e) => { d.aktiv = e.target.checked; } }), 'DHCP-Server ist eingeschaltet'), t('Erste Adresse', 'von'), t('Letzte Adresse', 'bis'), t('Gateway für die Clients', 'gateway'), t('DNS-Server für die Clients', 'dns'), fest), [['nein', 'Abbrechen'], ['ja', 'Übernehmen']]) === 'ja') { k.dhcpServer = d; fertig(); }
  }
  function routenDialog(k) {
    const box = h('div');
    const zeichneR = () => {
      const g = new M.Netz(tief(P())), t = g.tabelle(g.geraet(k.id));
      box.replaceChildren(h('div', { class: 'rollt' }, h('table', { class: 'tab', style: 'width:100%' }, h('thead', {}, h('tr', {}, ['Zielnetz', 'Netzmaske', 'nächstes Gateway', 'Herkunft'].map((x) => h('th', {}, x)))), h('tbody', {}, t.map((r) => h('tr', {}, [r.ziel, r.maske, r.gateway, r.art].map((x) => h('td', {}, x))))))), h('h4', { style: 'margin:16px 0 8px' }, 'Eigene Einträge'),
        ...k.routen.map((r, i) => h('div', { class: 'zeile', style: 'flex-wrap:nowrap;margin-bottom:6px' }, ['ziel', 'maske', 'gateway'].map((w) => h('input', { type: 'text', value: r[w], placeholder: { ziel: 'Zielnetz', maske: 'Netzmaske', gateway: 'Gateway' }[w], 'aria-label': w, onchange: (e) => { r[w] = e.target.value.trim(); zeichneR(); } })), knopf('weg', 'Eintrag löschen', () => { k.routen.splice(i, 1); zeichneR(); }, { nurSymbol: true }))), knopf('plus', 'Eintrag', () => { k.routen.push({ ziel: '', maske: '255.255.255.0', gateway: '' }); zeichneR(); }));
    };
    zeichneR();
    dialog(`Weiterleitungstabelle von ${k.name}`, box, [['ok', 'Fertig']], { breit: true }).then(fertig);
  }

  // ---------------------------------------------------------------- Aktion: Fenster
  let oben = 5;
  function neuesFenster(g, titel) {
    const da = fenster.find((x) => x.g === g); if (da) { da.el.style.zIndex = ++oben; return null; }
    const kopfTitel = h('b', {}, titel), extra = h('span', { class: 'zeile', style: 'gap:0;flex-wrap:nowrap' }), kopf = h('header', {}, extra, kopfTitel, /*[n-austausch*/ g.nics.length ? knopf('tabelle', 'Datenaustausch', () => zeigeAustausch(g), { nurSymbol: true }) : '', /*]*/ knopf('zu', 'Fenster schließen', () => x.zu(), { nurSymbol: true })), inhalt = h('div', { class: 'inhalt' });
    const fe = h('section', { class: 'fenster', 'aria-label': titel, onpointerdown: () => { fe.style.zIndex = ++oben; } }, kopf, inhalt), x = { g, el: fe, inhalt, titel: kopfTitel, extra, frisch() {}, zuApp() {}, zu() { x.zuApp(); fe.remove(); fenster = fenster.filter((y) => y !== x); } };
    fe.style.zIndex = ++oben; const v = (fenster.length % 5) * 26; fe.style.left = 8 + v + 'px'; fe.style.top = 8 + v + 'px';
    kopf.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const x0 = e.clientX - fe.offsetLeft, y0 = e.clientY - fe.offsetTop; kopf.setPointerCapture(e.pointerId); const z = (m) => { fe.style.left = klemme(m.clientX - x0, 60 - fe.offsetWidth, platz.clientWidth - 60) + 'px'; fe.style.top = klemme(m.clientY - y0, 0, platz.clientHeight - 40) + 'px'; }; kopf.addEventListener('pointermove', z); kopf.addEventListener('lostpointercapture', () => kopf.removeEventListener('pointermove', z), { once: true }); });
    platz.append(fe); fenster.push(x); return x;
  }
  function oeffneGeraet(id) {
    const g = netz.geraet(id), x = neuesFenster(g, g.k.name);
    if (!x) return;
    if (g.k.art === 'switch') { x.titel.textContent = `${g.k.name}: Adresstabelle`; x.frisch = () => x.inhalt.replaceChildren(g.sat.size ? h('table', { class: 'tab' }, h('thead', {}, h('tr', {}, h('th', {}, 'MAC-Adresse'), g.k.vlan ? h('th', {}, 'VLAN') : '', h('th', {}, 'Anschluss'), h('th', {}, 'Gerät'))), h('tbody', {}, [...g.sat.values()].map((e) => h('tr', {}, h('td', { class: 'mono' }, e.mac), g.k.vlan ? h('td', {}, e.vlan) : '', h('td', {}, e.port + 1), h('td', {}, [...netz.geraete.values()].find((y) => y.nics.some((c) => c.mac === e.mac))?.k.name ?? ''))))) : h('p', { class: 'hilfe' }, 'Der Switch hat noch keinen Rahmen gesehen. Schick zum Beispiel einen Ping durch das Netz.')); x.frisch(); return; }
    if (g.k.art === 'router') { x.frisch = () => x.inhalt.replaceChildren(h('b', { style: 'margin-bottom:6px' }, 'Weiterleitungstabelle'), h('div', { class: 'rollt', style: 'flex:none' }, h('table', { class: 'tab' }, h('thead', {}, h('tr', {}, ['Zielnetz', 'Netzmaske', 'Gateway', 'über', 'Herkunft'].map((t) => h('th', {}, t)))), h('tbody', {}, netz.tabelle(g).map((r) => h('tr', {}, [r.ziel, r.maske, r.gateway, g.nics[r.nic].ip, r.art].map((t) => h('td', {}, t))))))), h('b', { style: 'margin:14px 0 6px' }, 'ARP-Tabelle'), g.arp.size ? h('table', { class: 'tab' }, h('tbody', {}, [...g.arp].map(([ip, e]) => h('tr', {}, h('td', {}, ip), h('td', { class: 'mono' }, e.mac))))) : h('p', { class: 'hilfe' }, 'noch leer'), g.k.firewall?.aktiv ? h('div', { class: 'dienstlog' }, (g.dienstlog.firewall ?? []).slice(-60).map((l) => l.text).join('\n') || 'Firewall: noch nichts geprüft.') : ''); x.frisch(); return; }
    schreibtisch(x);
  }
  function schreibtisch(x) {
    const { g } = x; x.zuApp(); x.zuApp = () => {}; x.extra.replaceChildren(); x.inhalt.className = 'inhalt schreibtisch';
    const kn = (n, t, s2, los, neuK) => h('button', { type: 'button', class: neuK ? 'neu' : '', onclick: los }, h('i', {}, sym(s2)), t);
    x.frisch = () => { x.titel.textContent = `${g.k.name}, ${g.nics[0].ip === '0.0.0.0' ? (g.dhcpStatus === 'fehler' ? 'kein DHCP-Server gefunden' : 'wartet auf DHCP') : g.nics[0].ip}`; };
    x.frisch();
    x.inhalt.replaceChildren(...Object.keys(g.k.apps).filter((a) => PROGRAMME[a]).map((a) => kn(a, M.APPS[a], SYMBOL[a], () => starte(x, a))), kn('', 'Software installieren', 'plus', () => software(x), true));
  }
  async function software(x) {
    const k = x.g.k, inh = h('div', {}, Object.entries(M.APPS).map(([a, t]) => h('label', { class: 'haken' }, h('input', { type: 'checkbox', checked: a in k.apps, onchange: (e) => { if (e.target.checked) { M.installiere(k, a); if (M.DIENSTE.includes(a)) netz.starteDienst(x.g, a); } else { if (M.DIENSTE.includes(a)) netz.stoppeDienst(x.g, a); delete k.apps[a]; } ctx.geaendert(); } }), t)));
    await dialog(`Software auf ${k.name}`, inh, [['ok', 'Fertig']]); schreibtisch(x);
  }
  function starte(x, a) {
    x.zuApp(); x.inhalt.className = 'inhalt'; x.inhalt.replaceChildren(); x.titel.textContent = `${M.APPS[a]}, ${x.g.k.name}`;
    const r = PROGRAMME[a]({ inhalt: x.inhalt, netz, g: x.g, ctx, oeffne: (b) => starte(x, b) });
    x.zuApp = () => r.zu?.(); x.frisch = () => r.frisch?.();
    x.extra.replaceChildren(knopf('zurueck2', 'Zum Schreibtisch', () => schreibtisch(x), { nurSymbol: true }), r.kopf ?? '');
  }

  // ---------------------------------------------------------------- Aktion: Datenaustausch
  let austausch = null;
  function zuAustausch() { austausch = null; unten.hidden = true; unten.replaceChildren(); /*[n-austausch*/ mitschnitt.setAttribute('aria-pressed', 'false'); /*]*/ }
  /*[n-austausch*/ function zeigeAustausch(g, nic = 0) {
    let filter = '', gewaehlt = null, stand = '';
    unten.hidden = false; mitschnitt.setAttribute('aria-pressed', 'true');
    const wer = h('select', { 'aria-label': 'Schnittstelle', onchange: () => { const [i, n] = wer.value.split('|'); zeigeAustausch(netz.geraet(i), +n); } }, [...netz.geraete.values()].flatMap((x) => x.nics.map((c, n) => !(c.ip || x.nics.length === 1) ? '' : h('option', { value: `${x.id}|${n}`, selected: x === g && n === nic }, `${x.k.name}${x.nics.length > 1 ? `, ${c.ip}` : ''}`))));
    const fil = h('select', { 'aria-label': 'Protokoll', onchange: () => { filter = fil.value; stand = ''; frisch(); } }, [['', 'alle Protokolle'], ...['ARP', 'ICMP', 'DHCP', 'DNS', 'TCP', 'HTTP', 'SMTP', 'POP3'].map((p) => [p, p])].map(([v, t]) => h('option', { value: v }, t)));
    const tab = h('tbody'), links = h('div', { class: 'rollt' }, h('table', {}, h('thead', {}, h('tr', {}, ['Nr.', 'Zeit', 'Quelle', 'Ziel', 'Protokoll', 'Inhalt'].map((t) => h('th', {}, t)))), tab)), rechts = h('div', { class: 'ebenen', hidden: true });
    function frisch() {
      const l = (g.log[nic] ?? []).filter((z) => !filter || z.protokoll === filter || (filter === 'TCP' && z.ebenen.some((e) => e.titel === 'TCP'))).slice(-300), k = l.length + '|' + l.at(-1)?.nr;
      if (k === stand) return; stand = k;
      const ende = links.scrollTop + links.clientHeight > links.scrollHeight - 30;
      tab.replaceChildren(...l.map((z) => h('tr', { class: `z p-${z.protokoll}`, 'aria-selected': String(z.nr === gewaehlt), onclick: (e) => { gewaehlt = z.nr; for (const r of tab.children) r.setAttribute('aria-selected', String(r === e.currentTarget)); zeigeEbenen(z); } }, [z.nr, (z.zeit / 1000).toFixed(2).replace('.', ','), z.quelle, z.ziel, z.protokoll, z.text].map((t) => h('td', {}, t)))));
      if (!l.length) tab.replaceChildren(h('tr', {}, h('td', { colspan: 6 }, 'Hier ist noch nichts angekommen oder abgeschickt worden.')));
      if (ende) links.scrollTop = links.scrollHeight;
    }
    function zeigeEbenen(z) { rechts.hidden = false; rechts.replaceChildren(...[...z.ebenen].reverse().map((e) => h('section', {}, h('h5', {}, e.titel, ' ', h('small', {}, e.schicht + 'sschicht')), e.roh !== undefined ? h('pre', { class: 'mono' }, e.roh) : h('dl', {}, e.felder.map(([a, b]) => [h('dt', {}, a), h('dd', {}, String(b))]))))); }
    unten.replaceChildren(h('div', { class: 'leiste' }, wer, fil, knopf('weg', 'Leeren', () => { g.log[nic] = []; stand = ''; rechts.hidden = true; frisch(); }, { klasse: 'still' }), knopf('zu', 'Datenaustausch schließen', zuAustausch, { nurSymbol: true, klasse: 'weit' })), h('div', { class: 'geteilt' }, links, rechts));
    austausch = { g, frisch }; frisch(); links.scrollTop = links.scrollHeight;
  } /*]*/

  for (const e of nurAktion) e.hidden = true;
  return {
    holen: () => tief(s),
    setzen(n) { setzeModus('entwurf'); s = { ...leer(), ...tief(n) }; tempo.value = s.tempo; wahl = null; hist.neu(); alles(); requestAnimationFrame(() => f.passe(kasten(P()))); },
    weg() { cancelAnimationFrame(bild); for (const x of [...fenster]) x.zu(); },
  };
}
