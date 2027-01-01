// Oberfläche des Netzwerksimulators: Entwurf (Geräte, Kabel, Adressen) und Aktion (Programme, Pakete, Datenaustausch).
import { h, knopf, sym, menue, dialog, melde, meldeWeg, feldFehler, verlauf, flaeche, schalterreihe, ziehbar, klemme } from '../../js/kern.js';
import * as M from './modell.js';
import { ipFehler, maskeFehler, VLAN_REGEL } from './adressen.js';
import { adressFeld, mitBeschriftung } from './adressfeld.js';
import { plan as zeichnePlan, planBild, kasten, symbol, paket, ort, linie } from './zeichnen.js';
import { PROGRAMME, SYMBOL, firewallFelder } from './programme.js';
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/
/*[pruefen*/ import { diagnose, AUS } from './diagnose.js'; /*]*/

const leer = () => ({ plan: { knoten: [], kabel: [] }, tempo: 6 });
export default { leer, /*[beispiele*/ anfang: () => ({ plan: BEISPIELE[0].plan(), tempo: 6 }), /*]*/ bild: (s) => planBild(s.plan), /*[pruefen*/ pruefe: (s, spec) => M.pruefe(structuredClone(s.plan), spec), /*]*/ mount };

const tief = (x) => structuredClone(x);
function mount(el, ctx) {
  let s = leer(), modus = 'entwurf', wahl = null, kabelVon = null, kabelModus = false, netz = null, bild = 0, letzte = 0, pakete = [], schmutzig = new Set(), fenster = [], marke = [];
  /*[pruefen*/ let diag = null, ruhend = null; /*]*/
  let alleHinweise = false, hinweisStand = '';
  const P = () => s.plan;
  const nam = (g) => M.nameVon(g.k, g.nics[0]?.ip);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'zeichnung'); svg.setAttribute('tabindex', '0'); svg.setAttribute('aria-label', 'Netzplan');
  const f = flaeche(svg);
  const hist = verlauf(() => s.plan, (p) => { s.plan = p; wahl = null; ctx.geaendert(); alles(); }, (v) => { undo.disabled = !v.kannUndo; redo.disabled = !v.kannRedo; });
  const undo = knopf('undo', 'Rückgängig', () => hist.undo(), { nurSymbol: true }), redo = knopf('redo', 'Wiederholen', () => hist.redo(), { nurSymbol: true });
  const wahlModus = schalterreihe([['entwurf', 'Entwurf', 'stift'], ['aktion', 'Aktion', 'play']], 'entwurf', setzeModus, { name: 'Modus' });
  const tempo = h('input', { type: 'range', min: 1, max: 10, value: 6, oninput: () => { s.tempo = +tempo.value; ctx.geaendert(); } });
  /*[n-austausch*/ const mitschnitt = knopf('tabelle', 'Datenaustausch', () => { if (austausch) zuAustausch(); else { const g = [...netz.geraete.values()].filter((x) => x.nics.length); if (!g.length) return melde('Es gibt noch keinen Rechner.'); menue(mitschnitt, [{ titel: 'Mitschnitt zeigen von' }, ...g.map((x) => [null, nam(x), () => zeigeAustausch(x)])]); } }, { klasse: 'still eng netz-mitschnitt', titel: 'Datenaustausch' }); /*]*/
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [
    /*[beispiele*/ { titel: 'Beispiele' }, ...BEISPIELE.map((b) => [null, b.titel, () => uebernimm(b.plan())]), '-', /*]*/
    /*[oeffnen*/ ['oeffnen', 'Öffnen, auch aus Filius', ctx.dateiOeffnen], /*]*/ ['laden', 'Speichern', ctx.dateiSpeichern], '-',
    ['weg', 'Alles löschen', () => { uebernimm(leer().plan); melde('Gelöscht.', '', ['Rückgängig', () => hist.undo()]); }],
  ]), { klasse: 'still weit', titel: 'Datei' });
  /*[pruefen*/ const sucher = knopf('lupe', 'Wo bleibt das Paket?', () => (diag ? zuDiagnose() : zeigeDiagnose()), { klasse: 'still eng', titel: 'Fehler suchen: Wo bleibt das Paket?' }); /*]*/
  const nurEntwurf = [undo, redo], nurAktion = [h('label', { class: 'tempo' }, 'Tempo', tempo), /*[n-austausch*/ mitschnitt, /*]*/ /*[pruefen*/ sucher /*]*/];
  const palette = h('div', { class: 'palette' }), platz = h('div', { class: 'platz' }, svg), seite = h('div', { class: 'seitenfeld', hidden: true });
  const info = h('div', { class: 'leerhinweis' }, h('p', {}, 'Zieh Rechner und Switches aus der Leiste hierher und verbinde sie mit Kabeln. In der Aktion laufen dann die Pakete.'));
  platz.append(info);
  // Die Hinweise stehen unter der Zeichenfläche, nicht auf ihr: So verdecken sie keine Geräte und Beschriftungen.
  const meldungen = h('ul', { class: 'liste-meldung', hidden: true }), blatt = h('div', { class: 'netz-blatt' }, platz, meldungen);
  const unten = h('div', { class: 'austausch', hidden: true });
  const wurzel = h('div', { class: 'app netz' }, h('div', { class: 'leiste' }, wahlModus, h('hr'), nurEntwurf, nurAktion, knopf('einpassen', 'Alles zeigen', () => f.passe(kasten(P())), { nurSymbol: true }), datei), h('div', { class: 'mitte mit-feld' }, h('div', { class: 'mitte', style: 'flex:1' }, palette, blatt), seite), unten);
  el.append(wurzel);

  // ---------------------------------------------------------------- Grundlagen
  const fertig = () => { hist.merke(); ctx.geaendert(); alles(); };
  function uebernimm(p) { setzeModus('entwurf'); s.plan = tief(p); wahl = null; hist.merke(); ctx.geaendert(); alles(); requestAnimationFrame(() => f.passe(kasten(P()))); }
  function alles() { zeichne(); zeichneSeite(); }
  function zeichne(ziehen, tippt) {
    svg.innerHTML = zeichnePlan(P(), { wahl, netz, ziehen, griffe: modus === 'entwurf', wartet: kabelVon, marke });
    info.hidden = P().knoten.length > 0;
    info.firstChild.textContent = modus === 'aktion' ? 'Hier ist noch kein Netz. Wechsle oben zu „Entwurf“ und baue eins.' : 'Zieh Rechner und Switches aus der Leiste hierher und verbinde sie mit Kabeln. In der Aktion laufen dann die Pakete.';
    // Beim Tippen bleiben die Hinweise stehen: Halbe Adressen sind noch kein Fehler, und die Zeichenfläche soll nicht zucken.
    if (tippt) return;
    // In Suchaufgaben (ohneHilfe) keine Hinweise: Das Finden ist dort die Aufgabe.
    const tipps = P().ohneHilfe ? [] : modus === 'entwurf' ? [...M.hinweise(P()), /*[pruefen*/ ...M.tipps(P()) /*]*/] : [/*[pruefen*/ ...M.tipps(P(), true) /*]*/];
    const war = meldungen.offsetHeight, ganz = !ragtRaus();
    const zeigen = alleHinweise ? tipps : tipps.slice(0, 4), mehr = tipps.length - 4, stand = [alleHinweise, mehr, ...zeigen.map((x) => x.id + x.text)].join('|');
    // Nur bei Änderungen neu bauen: Sonst verschwindet der Knopf unter dem Mauszeiger, während man ihn drückt.
    if (stand !== hinweisStand) {
      hinweisStand = stand;
      const tipp = (text, los) => h('button', { type: 'button', class: 'netz-tipp', onclick: los }, text);
      meldungen.replaceChildren(...zeigen.map((x) => h('li', { class: 'achtung' }, tipp(x.text, () => zeigeGeraet(x.id)))), ...(mehr > 0 ? [h('li', { class: 'mehr' }, tipp(alleHinweise ? 'Weniger zeigen' : mehr === 1 ? 'Noch 1 Hinweis zeigen' : `Noch ${mehr} Hinweise zeigen`, () => { alleHinweise = !alleHinweise; zeichne(); }))] : []));
    }
    meldungen.hidden = !tipps.length;
    // Die Hinweise nehmen der Zeichnung unten Platz weg: War vorher alles zu sehen, soll es so bleiben.
    if (ganz && meldungen.offsetHeight > war) requestAnimationFrame(() => { if (ragtRaus(70, 65)) f.passe(kasten(P())); });
  }
  /** Das Gerät zu einem Hinweis: im Entwurf auswählen (dann stehen seine Felder daneben), in der Aktion umranden. */
  function zeigeGeraet(id) { if (!ort(P(), id)) return; if (modus === 'entwurf') { wahl = id; alles(); allesImBild(); } else { marke = [id]; zeichne(); } }
  /** Ragt ein Gerät aus der Zeichenfläche? Mit seitlich und unten: auch seine Beschriftung. */
  function ragtRaus(seitlich = 0, unten = 0) { const r = svg.getBoundingClientRect(), a = f.punkt({ clientX: r.left, clientY: r.top }), b = f.punkt({ clientX: r.right, clientY: r.bottom }); return r.height > 0 && P().knoten.some((q) => q.x - seitlich < a.x || q.x + seitlich > b.x || q.y < a.y || q.y + unten > b.y); }
  function setzeModus(m) {
    if (m === modus) return;
    modus = m; wahlModus.setze(m); wurzel.classList.toggle('aktion', m === 'aktion');
    kabelVon = null; setzeKabelModus(false); wahl = null; marke = [];
    /*[pruefen*/ diag = ruhend = null; sucher.setAttribute('aria-pressed', 'false'); /*]*/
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
  /** Sichtbarer Ausschnitt des Plans [x0, y0, x1, y1], mit etwas Rand für Symbol und Beschriftung */
  function ausschnitt() { const r = svg.getBoundingClientRect(), a = f.punkt({ clientX: r.left + 40, clientY: r.top + 30 }), b = f.punkt({ clientX: r.right - 40, clientY: r.bottom - 50 }); return [a.x, a.y, b.x, b.y]; }
  function allesImBild() { const [x0, y0, x1, y1] = ausschnitt(); if (P().knoten.some((q) => q.x < x0 || q.x > x1 || q.y < y0 || q.y > y1)) f.passe(kasten(P())); }
  /** Liegt an der Stelle schon ein Gerät: der nächste freie Platz, am liebsten im sichtbaren Bereich. */
  function freierPlatz(x, y, art) {
    if (!P().knoten.some((q) => Math.hypot(q.x - x, q.y - y) < 60)) return { x, y };
    const [x0, y0, x1, y1] = ausschnitt(), raster = [];
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const q = { x: x + i * 100, y: y + j * 100 }; raster.push({ ...q, weit: Math.hypot(i, j) + (q.x < x0 || q.x > x1 || q.y < y0 || q.y > y1 ? 100 : 0) }); }
    // Router brauchen seitlich mehr Platz, unter ihnen stehen zwei Adressen nebeneinander.
    return raster.sort((a, b) => a.weit - b.weit).find((a) => !P().knoten.some((q) => Math.abs(q.x - a.x) < (art === 'router' || q.art === 'router' ? 130 : 90) && Math.abs(q.y - a.y) < 90)) ?? { x, y };
  }
  function neu(art, p) { const o = freierPlatz(Math.round(p.x / 10) * 10, Math.round(p.y / 10) * 10, art), k = M.neuesGeraet(P(), art, o.x, o.y); P().knoten.push(k); wahl = null; fertig(); allesImBild(); }
  for (const [art, a] of [...Object.entries(M.ARTEN), ['kabel', { titel: 'Kabel' }]]) {
    const b = h('button', { type: 'button', class: 'teil', 'data-art': art, html: symbol(art) }); b.append(h('span', {}, a.titel));
    if (art === 'kabel') b.addEventListener('click', () => setzeKabelModus(!kabelModus)); else ziehbar(b, { leiste: palette, ziel: svg, geist: () => symbol(art), ablegen: (e) => neu(art, f.punkt(e)), antippen: () => { const r = svg.getBoundingClientRect(); neu(art, f.punkt({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); } });
    palette.append(b);
  }
  function setzeKabelModus(an) { kabelModus = an; kabelVon = null; palette.lastChild.setAttribute('aria-pressed', String(an)); svg.style.cursor = an ? 'crosshair' : 'default'; if (an) { wahl = null; alles(); melde('Tippe nacheinander auf die beiden Geräte, die verbunden werden sollen.'); } }
  const freierPort = (k) => { for (let i = 0; i < M.portZahl(k); i++) if (k.nics?.[i].ueber === undefined && !P().kabel.some((c) => [c.a, c.b].some(([id, p]) => id === k.id && p === i))) return i; return -1; };
  function verkabeln(a, b) {
    if (a === b) return;
    const k = [a, b].map((id) => ort(P(), id));
    if (!(k.some((x) => x.vlan) && k.some((x) => x.art === 'router')) && P().kabel.some((c) => (c.a[0] === a && c.b[0] === b) || (c.a[0] === b && c.b[0] === a))) { melde('Diese Geräte sind schon verbunden.'); return; }
    // Erst beide Enden prüfen: Sonst bekäme ein Router eine neue Schnittstelle, obwohl gar kein Kabel entsteht.
    const voll = k.find((x) => x.art !== 'router' && freierPort(x) < 0);
    if (voll) { melde(voll.art !== 'switch' ? `An ${M.nameVon(voll)} ist kein Anschluss mehr frei. Ein Rechner hat nur einen, für mehrere Geräte brauchst du einen Switch.` : `Am Switch „${voll.name}“ sind alle ${M.portZahl(voll)} Anschlüsse belegt. ${M.portZahl(voll) < 24 ? 'Stell dort mehr ein (bis 24) oder nimm' : 'Nimm'} einen zweiten Switch.`, 'schlecht'); return; }
    for (const x of k) if (freierPort(x) < 0) x.nics.push({ ip: M.freieAdresse(P()), maske: '255.255.255.0', mac: M.neueMac() });
    const p = k.map(freierPort);
    meldeWeg();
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
  let zuletztHier = false;
  const zeiger = (e) => { zuletztHier = wurzel.contains(e.target); };
  const tasten = (e) => {
    const strg = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (modus !== 'entwurf' || e.defaultPrevented || !wurzel.offsetParent || document.querySelector('dialog[open]')) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]') || !(wurzel.contains(e.target) || (e.target === document.body && zuletztHier))) return;
    if (e.key === 'Delete' || e.key === 'Backspace') loesche(); else if (strg && k === 'z') { if (e.shiftKey) hist.redo(); else hist.undo(); } else if (strg && k === 'y') hist.redo(); else if (e.key === 'Escape') { setzeKabelModus(false); wahl = null; alles(); } else return;
    e.preventDefault();
  };
  document.addEventListener('keydown', tasten); document.addEventListener('pointerdown', zeiger, true);

  function zeichneSeite() {
    /*[pruefen*/ if (modus === 'aktion' && diag) { if (seite.dataset.key !== 'diag') { seite.dataset.key = 'diag'; seite.replaceChildren(diag.feld); } seite.hidden = false; return; } /*]*/
    const k = modus === 'entwurf' && wahl ? ort(P(), wahl) : null, key = modus + '|' + wahl + '|' + (k?.nics?.length ?? '') + '|' + (k?.dhcp ?? '') + (k?.dhcpServer?.aktiv ?? '') + '|' + P().kabel.length + '|' + (k?.vlan ? k.ports + Object.keys(k.vlan).filter((p) => k.vlan[p] === 'trunk').join() : '');
    if (seite.dataset.key === key) return;
    seite.dataset.key = key;
    const war = seite.hidden;
    seite.hidden = !(modus === 'entwurf' && wahl);
    if (seite.hidden) { seite.replaceChildren(); return; }
    // Das Feld nimmt der Zeichnung Platz weg: Liegt danach ein Gerät außerhalb, alles neu einpassen.
    if (war) requestAnimationFrame(allesImBild);
    const weg = knopf('weg', 'Löschen', loesche, { klasse: 'still gefahr' });
    if (!k) { const c = P().kabel[+wahl.slice(1)]; seite.replaceChildren(h('h3', {}, 'Kabel', weg), h('p', { class: 'hilfe' }, `${M.nameVon(ort(P(), c.a[0]))} – ${M.nameVon(ort(P(), c.b[0]))}`)); return; }
    // Mit pruefe: ein Adressfeld, das beim Verlassen sagt, was nicht stimmt. Ohne: der Name.
    const txt = (t, o, n, { pruefe, hilfe } = {}) => {
      if (pruefe) return mitBeschriftung(t, adressFeld({ wert: o[n], pruefe, nimm: (v) => { o[n] = v; ctx.geaendert(); zeichne(null, true); }, fertig }), hilfe);
      const i = h('input', { type: 'text', value: (o.ipName ? M.nameVon(o) : o[n]) ?? '', autocomplete: 'off', spellcheck: 'false', oninput: () => { o[n] = i.value; delete o.ipName; ctx.geaendert(); zeichne(null, true); }, onchange: fertig });
      return h('label', { class: 'feld' }, t, i);
    };
    const IP = { pruefe: (v) => ipFehler(v, 'Die IP-Adresse fehlt.') }, MASKE = { pruefe: (v) => maskeFehler(v, 'Die Subnetzmaske fehlt.') }, ADRESSE = { pruefe: (v) => ipFehler(v) };
    const gegen = (i) => { const c = P().kabel.find((x) => [x.a, x.b].some(([id, p]) => id === k.id && p === i)); return c ? 'verbunden mit ' + M.nameVon(ort(P(), c.a[0] === k.id && c.a[1] === i ? c.b[0] : c.a[0])) : 'nicht verbunden'; };
    const teile = [h('h3', {}, M.ARTEN[k.art].titel, weg), txt('Name', k, 'name')];
    if (k.art === 'switch') teile.push(h('label', { class: 'feld' }, 'Anschlüsse', h('select', { onchange: (e) => { k.ports = +e.target.value; fertig(); } }, [4, 8, 16, 24].map((n) => h('option', { selected: k.ports === n, disabled: P().kabel.some((c) => [c.a, c.b].some(([id, p]) => id === k.id && p >= n)) }, n)))), h('p', { class: 'hilfe' }, 'Ein Switch braucht keine Adresse. Er lernt aus den Frames (Datenrahmen), welche MAC-Adresse an welchem Anschluss hängt.') /*[n-vlan*/, ...vlanFelder(k, gegen) /*]*/);
    if (M.istRechner(k)) {
      if (k.dhcp) teile.push(h('p', { class: 'hilfe' }, 'Dieser Rechner fragt beim Start der Aktion einen DHCP-Server nach seiner Adresse.'));
      else teile.push(txt('IP-Adresse', k.nics[0], 'ip', IP), txt('Subnetzmaske', k.nics[0], 'maske', MASKE), txt('Standard-Gateway', k, 'gateway', ADRESSE), txt('DNS-Server', k, 'dns', ADRESSE));
      teile.push(h('label', { class: 'haken' }, h('input', { type: 'checkbox', checked: k.dhcp, onchange: (e) => { k.dhcp = e.target.checked; if (k.dhcp) delete k.dhcpServer; fertig(); } }), 'Adresse über DHCP beziehen'));
      if (!k.dhcp) teile.push(h('div', { style: 'margin:8px 0' }, knopf('zahnrad', k.dhcpServer?.aktiv ? 'DHCP-Server läuft' : 'DHCP-Server einrichten', () => dhcpDialog(k))));
      teile.push(h('p', { class: 'hilfe' }, `MAC-Adresse ${k.nics[0].mac}, ${gegen(0)}`));
    }
    if (k.art === 'router') {
      // Mit virtuellen Schnittstellen darf die echte ohne Adresse bleiben.
      const leerOk = (i, regel) => ({ pruefe: (v) => (!v && k.nics.some((x) => x.ueber === i) ? '' : regel.pruefe(v)) });
      k.nics.forEach((c, i) => { if (c.ueber !== undefined) return; teile.push(h('h4', {}, M.nicName(k, i)), h('p', { class: 'hilfe', style: 'margin:-4px 0 8px' }, gegen(i)), txt('IP-Adresse', c, 'ip', leerOk(i, IP)), txt('Subnetzmaske', c, 'maske', leerOk(i, MASKE))); /*[n-vlan*/ teile.push(...virtuelle(k, i, txt, IP, MASKE)); /*]*/ });
      teile.push(h('div', { class: 'zeile' }, knopf('plus', 'Schnittstelle', () => { k.nics.push({ ip: M.freieAdresse(P()), maske: '255.255.255.0', mac: M.neueMac() }); fertig(); }), k.nics.length > 1 && k.nics.at(-1).ueber === undefined && gegen(k.nics.length - 1) === 'nicht verbunden' ? knopf('minus', 'Letzte entfernen', () => { k.nics.pop(); fertig(); }) : ''), h('h4', {}, 'Routing'),
        h('label', { class: 'haken' }, h('input', { type: 'checkbox', checked: k.auto, onchange: (e) => { k.auto = e.target.checked; fertig(); } }), 'automatisches Routing'), txt('Standard-Gateway', k, 'gateway', { ...ADRESSE, hilfe: 'für alle Ziele, die nicht in der Routingtabelle stehen' }),
        h('div', { class: 'zeile' }, knopf('tabelle', 'Routingtabelle', () => routenDialog(k)), knopf('kasten', 'Firewall', () => { k.firewall ??= { aktiv: false, standard: 'verwerfen', regeln: [] }; const b = h('div'); firewallFelder(b, k.firewall, ctx.geaendert); dialog(`Firewall auf ${M.nameVon(k)}`, b, [['ok', 'Fertig']], { breit: true }).then(fertig); })));
    }
    seite.replaceChildren(...teile);
  }
  /*[n-vlan*/ /** Eine VLAN-Nummer zählt erst, wenn das Feld verlassen wird: Beim Tippen von „20“ gälte sonst kurz VLAN 2. */
  function vlanNummer(i, alt, setze, wo, nach) {
    const t = i.value.trim(), n = /^\d+$/.test(t) ? +t : 0;
    if (M.vlanGut(n)) { setze(n); fertig(); return; }
    i.value = alt;
    feldFehler(i, `${wo}${VLAN_REGEL} Es bleibt bei ${alt}.`, { nach });
  }
  function vlanFelder(k, gegen) {
    const an = h('label', { class: 'haken' }, h('input', { type: 'checkbox', checked: !!k.vlan, onchange: (e) => { if (e.target.checked) k.vlan = {}; else delete k.vlan; fertig(); } }), 'VLANs benutzen');
    if (!k.vlan) return [an];
    const tab = h('table', { class: 'tab vlan' });
    // Unter jeder Zeile ist Platz für den Satz zu ihr: Unter der ganzen Tabelle sähe man ihn nicht.
    const zeile = (p) => { const v = M.vlanAn(k, p), z = gegen(p).replace('verbunden mit ', ''), meldung = h('span'), i = h('input', { type: 'text', inputmode: 'numeric', value: v === 'trunk' ? '' : v, disabled: v === 'trunk', 'aria-label': `VLAN von Anschluss ${p + 1}`, onchange: () => vlanNummer(i, M.vlanAn(k, p), (n) => { k.vlan[p] = n; }, `Anschluss ${p + 1}: `, meldung) }); return [h('tr', {}, h('td', {}, p + 1), h('td', { class: z === 'nicht verbunden' ? 'leer' : '' }, z === 'nicht verbunden' ? 'frei' : z), h('td', {}, i), h('td', {}, h('input', { type: 'checkbox', checked: v === 'trunk', 'aria-label': `Anschluss ${p + 1} als Trunk`, onchange: (e) => { k.vlan[p] = e.target.checked ? 'trunk' : 1; fertig(); } }))), h('tr', {}, h('td', { colspan: 4, class: 'meldezeile' }, meldung))]; };
    tab.append(h('thead', {}, h('tr', {}, ['Nr.', 'Gerät', 'VLAN', 'Trunk'].map((t) => h('th', {}, t)))), h('tbody', {}, Array.from({ length: M.portZahl(k) }, (_, p) => zeile(p))));
    return [an, tab, h('p', { class: 'hilfe' }, 'Der Switch leitet nur zwischen Anschlüssen mit derselben Nummer weiter. Über einen Trunk laufen alle VLANs, jeder Frame trägt dort seine VLAN-Nummer.')];
  }
  function virtuelle(k, i, txt, IP, MASKE) {
    const weg = (n) => { k.nics.splice(n, 1); for (const c of k.nics) if (c.ueber > n) c.ueber--; for (const c of P().kabel) for (const e of [c.a, c.b]) if (e[0] === k.id && e[1] > n) e[1]--; seite.dataset.key = ''; fertig(); };
    return [...k.nics.flatMap((c, n) => { if (c.ueber !== i) return []; const oben = h('div', { class: 'zeile' }), nr = h('input', { type: 'text', inputmode: 'numeric', value: c.vlan, onchange: () => vlanNummer(nr, c.vlan, (v) => { c.vlan = v; }, '', oben) }); oben.append(h('label', { class: 'feld' }, 'VLAN', nr), knopf('weg', 'VLAN-Schnittstelle löschen', () => weg(n), { nurSymbol: true, klasse: 'still' })); return [h('div', { class: 'vlan-nic' }, oben, txt('IP-Adresse', c, 'ip', IP), txt('Subnetzmaske', c, 'maske', MASKE))]; }),
      h('div', { style: 'margin:4px 0 14px' }, knopf('plus', 'VLAN-Schnittstelle', () => { const da = k.nics.filter((c) => c.ueber === i).map((c) => c.vlan); k.nics.push({ ip: M.freieAdresse(P()), maske: '255.255.255.0', mac: k.nics[i].mac, ueber: i, vlan: da.length ? Math.min(4094, Math.max(...da) + 10) : 10 }); fertig(); }, { klasse: 'still', titel: 'Virtuelle Schnittstelle für ein VLAN auf diesem Anschluss' }))];
  } /*]*/
  async function dhcpDialog(k) {
    const c = k.nics[0], n = M.istIp(c.ip) ? c.ip.split('.').slice(0, 3).join('.') : '192.168.0', d = tief(k.dhcpServer ?? { aktiv: true, von: n + '.100', bis: n + '.200', gateway: k.gateway || '', dns: k.dns || '', fest: [] });
    // Kein Hindernis beim Übernehmen, aber fast immer ein Versehen: ein Bereich außerhalb des eigenen Subnetzes.
    const warnung = h('p', { class: 'netz-warnung', role: 'status' }), warne = () => { const hier = (ip) => M.imNetz(ip, c.ip, c.maske), daneben = !P().ohneHilfe && d.aktiv && M.istIp(c.ip) && M.maskeLaenge(c.maske) !== null && M.istIp(d.von) && M.istIp(d.bis) && !(hier(d.von) && hier(d.bis)); warnung.textContent = daneben ? `Achtung: ${d.von} bis ${d.bis} liegt nicht im Subnetz des Servers (${c.ip}). Die Rechner bekämen Adressen aus einem anderen Netz.` : ''; warnung.hidden = !daneben; };
    const PRUEFE = { von: (v) => (d.aktiv ? ipFehler(v, 'Die erste Adresse fehlt.') : ''), bis: (v) => (!d.aktiv ? '' : ipFehler(v, 'Die letzte Adresse fehlt.') || (M.ipZahl(d.von) > M.ipZahl(v) ? 'Die erste Adresse ist größer als die letzte, der Bereich ist leer.' : '')), gateway: (v) => ipFehler(v), dns: (v) => ipFehler(v) };
    const felder = {}, t = (l, w) => { felder[w] = adressFeld({ wert: d[w], pruefe: PRUEFE[w], nimm: (v) => { d[w] = v; warne(); }, fertig: () => { if (w === 'von' && felder.bis.value) felder.bis.pruefe(); } }); return mitBeschriftung(l, felder[w]); };
    const fest = h('div'), reihen = new Map();
    const zf = () => fest.replaceChildren(...(d.fest ??= []).map((x, i) => {
      const reihe = h('div', { class: 'zeile', style: 'flex-wrap:nowrap;margin-bottom:6px' });
      const wer = h('select', { 'aria-label': 'Rechner', onchange: (e) => { x.mac = e.target.value; feldFehler(wer, ''); } }, [['', 'Rechner wählen'], ...P().knoten.filter((q) => M.istRechner(q) && q !== k).map((q) => [q.nics[0].mac, M.nameVon(q)])].map(([v, tt]) => h('option', { value: v, selected: v === x.mac }, tt)));
      const ip = adressFeld({ wert: x.ip, pruefe: (v) => ipFehler(v), nimm: (v) => { x.ip = v; }, nach: reihe, 'aria-label': 'IP-Adresse', placeholder: n + '.50' });
      reihe.append(wer, ip, knopf('weg', 'Zuordnung löschen', () => { d.fest.splice(i, 1); zf(); }, { nurSymbol: true }));
      reihen.set(x, { reihe, wer, ip });
      return h('div', {}, reihe);
    }), knopf('plus', 'Feste Zuordnung', () => { d.fest.push({ mac: '', ip: '' }); zf(); }));
    zf(); warne();
    // Erst alle Felder prüfen, damit alle markiert werden. Der Dialog bleibt bei einem Fehler offen.
    const alles = () => {
      const l = Object.entries(felder).map(([w, i]) => feldFehler(i, PRUEFE[w](i.wert())));
      for (const x of d.fest) { const z = reihen.get(x); if (x.mac || x.ip) l.push(feldFehler(z.wer, x.mac ? '' : 'Wähle den Rechner, der diese Adresse immer bekommen soll.', { nach: z.reihe }), feldFehler(z.ip, ipFehler(x.ip, 'Die IP-Adresse fehlt.'), { nach: z.reihe })); }
      return !l.includes(true);
    };
    if (await dialog(`DHCP-Server auf ${M.nameVon(k)}`, h('div', {}, h('label', { class: 'haken', style: 'font-weight:600' }, h('input', { type: 'checkbox', checked: d.aktiv, onchange: (e) => { d.aktiv = e.target.checked; warne(); } }), 'DHCP-Server ist eingeschaltet'), t('Erste Adresse', 'von'), t('Letzte Adresse', 'bis'), warnung, t('Standard-Gateway für die Clients', 'gateway'), t('DNS-Server für die Clients', 'dns'), fest), [['nein', 'Abbrechen'], ['ja', 'Übernehmen']], { pruefe: alles }) !== 'ja') return;
    d.fest = d.fest.filter((x) => x.mac || x.ip);
    k.dhcpServer = d; fertig();
  }
  function routenDialog(k) {
    const tabelle = h('div'), eigene = h('div');
    // Beim Tippen wird nur die Tabelle oben neu gebaut: Die Eingabefelder bleiben stehen und behalten Text und Fokus.
    const zeichneT = () => {
      const g = new M.Netz(tief(P())), t = g.tabelle(g.geraet(k.id));
      tabelle.replaceChildren(h('div', { class: 'rollt' }, h('table', { class: 'tab', style: 'width:100%' }, h('thead', {}, h('tr', {}, ['Zielnetz', 'Subnetzmaske', 'nächstes Gateway', 'Herkunft'].map((x) => h('th', {}, x)))), h('tbody', {}, t.map((r) => h('tr', {}, [r.ziel, r.maske, r.gateway, r.art].map((x) => h('td', {}, x))))))));
    };
    const eintrag = (r, i) => {
      // Ein Satz je Zeile: Er nennt das erste Feld, wegen dem die Zeile nicht benutzt wird, und markiert es.
      const grund = h('p', { class: 'feldfehler', role: 'alert', style: 'margin:-2px 0 8px' });
      const pruef = () => { const x = M.routenFehler(k, r), offen = !r.ziel && !r.gateway; for (const e of felder) e.setAttribute('aria-invalid', String(!offen && !x?.harmlos && x?.feld === e.dataset.w)); grund.textContent = !offen && x ? `Wird nicht benutzt: ${x.text}` : ''; grund.hidden = !grund.textContent; };
      const felder = ['ziel', 'maske', 'gateway'].map((w) => adressFeld({ wert: r[w], 'data-w': w, placeholder: { ziel: 'Zielnetz', maske: 'Subnetzmaske', gateway: 'Gateway' }[w], 'aria-label': { ziel: 'Zielnetz', maske: 'Subnetzmaske', gateway: 'nächstes Gateway' }[w], nimm: (v) => { r[w] = v; }, fertig: () => { pruef(); zeichneT(); } }));
      for (const e of felder) e.addEventListener('input', () => e.removeAttribute('aria-invalid'));
      pruef();
      return h('div', {}, h('div', { class: 'zeile routenzeile' }, felder, knopf('weg', 'Eintrag löschen', () => { k.routen.splice(i, 1); zeichneE(); zeichneT(); }, { nurSymbol: true })), grund);
    };
    const zeichneE = () => eigene.replaceChildren(...k.routen.map(eintrag), knopf('plus', 'Eintrag', () => { k.routen.push({ ziel: '', maske: '255.255.255.0', gateway: '' }); zeichneE(); eigene.querySelectorAll('input')[3 * (k.routen.length - 1)].focus(); }));
    zeichneT(); zeichneE();
    dialog(`Routingtabelle von ${M.nameVon(k)}`, h('div', {}, tabelle, h('h4', { style: 'margin:16px 0 8px' }, 'Eigene Einträge'), eigene), [['ok', 'Fertig']], { breit: true }).then(fertig);
  }

  // ---------------------------------------------------------------- Aktion: Fenster
  let oben = 5, sicht = null;
  /** Das erste Fenster soll das Netz nicht verdecken: freie Ecke suchen, sonst den Plan daneben oder darüber rücken. */
  function platziere(fe, id) {
    const W = platz.clientWidth, H = platz.clientHeight, w = fe.offsetWidth, hoch = fe.offsetHeight;
    // Weitere Fenster versetzt, damit jede Titelleiste erreichbar bleibt; in die Richtung, in der Platz ist.
    if (fenster.length) { const a = fenster[0].el, v = (fenster.length % 5) * 26, neben = (ab, ende) => klemme(ab + v <= ende ? ab + v : ab - v, 0, Math.max(0, ende)); return { x: neben(a.offsetLeft, W - w), y: neben(a.offsetTop, H - hoch) }; }
    const auf = (q) => ({ x: (q.x - f.s.x) * f.s.z, y: (q.y - f.s.y) * f.s.z }), z = f.s.z, hier = auf(ort(P(), id));
    const verdeckt = (x, y) => P().knoten.filter((q) => { const p = auf(q); return p.x + 45 * z > x && p.x - 45 * z < x + w && p.y + 62 * z > y && p.y - 34 * z < y + hoch; }).length;
    const rechts = Math.max(8, W - w - 8), fuss = Math.max(8, H - hoch - 8);
    const best = [[8, 8], [rechts, 8], [8, fuss], [rechts, fuss]].map(([x, y]) => ({ x, y, n: verdeckt(x, y), weit: Math.hypot(x + w / 2 - hier.x, y + hoch / 2 - hier.y) })).sort((a, b) => a.n - b.n || b.weit - a.weit)[0];
    const k = kasten(P());
    if (!best.n || !k) return best;
    const passt = (bw, bh) => (bw < 160 || bh < 160 ? 0 : Math.min(bw / (k[2] - k[0]), bh / (k[3] - k[1]), 1.15));
    const daneben = passt(W - w - 16, H), darueber = passt(W, H - hoch - 16), neu = Math.max(daneben, darueber);
    if (neu < 0.4) return best;
    const bw = daneben >= darueber ? W - w - 16 : W, bh = daneben >= darueber ? H : H - hoch - 16, vorher = { ...f.s };
    Object.assign(f.s, { z: neu, x: (k[0] + k[2]) / 2 - bw / neu / 2, y: (k[1] + k[3]) / 2 - bh / neu / 2 }); f.gilt();
    sicht = { vorher, jetzt: { ...f.s } };
    return { x: rechts, y: daneben >= darueber ? 8 : fuss };
  }
  /** Fenster im Bild halten, wenn die Zeichenfläche kleiner geworden ist. */
  const einfangen = () => { for (const { el: e } of fenster) { e.style.left = klemme(e.offsetLeft, 0, Math.max(0, platz.clientWidth - e.offsetWidth)) + 'px'; e.style.top = klemme(e.offsetTop, 0, Math.max(0, platz.clientHeight - e.offsetHeight)) + 'px'; } };
  function neuesFenster(g, titel) {
    const da = fenster.find((x) => x.g === g); if (da) { da.el.style.zIndex = ++oben; return null; }
    const kopfTitel = h('b', {}, titel), extra = h('span', { class: 'zeile', style: 'gap:0;flex-wrap:nowrap' }), kopf = h('header', {}, extra, kopfTitel, /*[n-austausch*/ g.nics.length ? knopf('tabelle', 'Datenaustausch', () => zeigeAustausch(g), { nurSymbol: true }) : '', /*]*/ knopf('zu', 'Fenster schließen', () => x.zu(), { nurSymbol: true })), inhalt = h('div', { class: 'inhalt' });
    const fe = h('section', { class: 'fenster', 'aria-label': titel, onpointerdown: () => { fe.style.zIndex = ++oben; } }, kopf, inhalt), x = { g, el: fe, inhalt, titel: kopfTitel, extra, frisch() {}, zuApp() {}, zu() { x.zuApp(); fe.remove(); fenster = fenster.filter((y) => y !== x);
      // Wurde der Plan für das Fenster gerückt und seither nicht verändert, kommt er zurück.
      if (!fenster.length && sicht) { if (['x', 'y', 'z'].every((n) => f.s[n] === sicht.jetzt[n])) { Object.assign(f.s, sicht.vorher); f.gilt(); } sicht = null; } } };
    fe.style.zIndex = ++oben;
    kopf.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const x0 = e.clientX - fe.offsetLeft, y0 = e.clientY - fe.offsetTop; kopf.setPointerCapture(e.pointerId); const z = (m) => { fe.style.left = klemme(m.clientX - x0, 60 - fe.offsetWidth, platz.clientWidth - 60) + 'px'; fe.style.top = klemme(m.clientY - y0, 0, platz.clientHeight - 40) + 'px'; }; kopf.addEventListener('pointermove', z); kopf.addEventListener('lostpointercapture', () => kopf.removeEventListener('pointermove', z), { once: true }); });
    platz.append(fe); const o = platziere(fe, g.id); fe.style.left = o.x + 'px'; fe.style.top = o.y + 'px'; fenster.push(x); return x;
  }
  function oeffneGeraet(id) {
    const g = netz.geraet(id), x = neuesFenster(g, nam(g));
    if (!x) return;
    if (g.k.art === 'switch') { x.titel.textContent = `${g.k.name}: SAT (MAC-Adresstabelle)`; x.frisch = () => x.inhalt.replaceChildren(g.sat.size ? h('table', { class: 'tab' }, h('thead', {}, h('tr', {}, h('th', {}, 'MAC-Adresse'), g.k.vlan ? h('th', {}, 'VLAN') : '', h('th', {}, 'Anschluss'), h('th', {}, 'Gerät'))), h('tbody', {}, [...g.sat.values()].map((e) => h('tr', {}, h('td', { class: 'mono' }, e.mac), g.k.vlan ? h('td', {}, e.vlan) : '', h('td', {}, e.port + 1), h('td', {}, [...netz.geraete.values()].filter((y) => y.nics.some((c) => c.mac === e.mac)).slice(0, 1).map(nam)))))) : h('p', { class: 'hilfe' }, 'Der Switch hat noch keinen Frame gesehen. Schick zum Beispiel einen Ping durch das Netz.')); x.frisch(); return; }
    if (g.k.art === 'router') { x.frisch = () => x.inhalt.replaceChildren(h('b', { style: 'margin-bottom:6px' }, 'Routingtabelle'), h('div', { class: 'rollt', style: 'flex:none' }, h('table', { class: 'tab' }, h('thead', {}, h('tr', {}, ['Zielnetz', 'Subnetzmaske', 'Gateway', 'über', 'Herkunft'].map((t) => h('th', {}, t)))), h('tbody', {}, netz.tabelle(g).map((r) => h('tr', {}, [r.ziel, r.maske, r.gateway, g.nics[r.nic].ip, r.art].map((t) => h('td', {}, t))))))), h('b', { style: 'margin:14px 0 6px' }, 'ARP-Tabelle'), g.arp.size ? h('table', { class: 'tab' }, h('tbody', {}, [...g.arp].map(([ip, e]) => h('tr', {}, h('td', {}, ip), h('td', { class: 'mono' }, e.mac))))) : h('p', { class: 'hilfe' }, 'noch leer'), g.k.firewall?.aktiv ? h('div', { class: 'dienstlog' }, (g.dienstlog.firewall ?? []).slice(-60).map((l) => l.text).join('\n') || 'Firewall: noch nichts geprüft.') : ''); x.frisch(); return; }
    schreibtisch(x);
  }
  function schreibtisch(x) {
    const { g } = x; x.zuApp(); x.zuApp = () => {}; x.extra.replaceChildren(); x.inhalt.className = 'inhalt schreibtisch';
    const kn = (n, t, s2, los, neuK) => h('button', { type: 'button', class: neuK ? 'neu' : '', onclick: los }, h('i', {}, sym(s2)), t);
    /*[pruefen*/ const warum = kn('', 'Warum keine Adresse?', 'lupe', () => zeigeDiagnose(g.id, 'dhcp'), true); /*]*/
    x.frisch = () => {
      const ip = g.nics[0].ip, name = nam(g);
      x.titel.textContent = ip === '0.0.0.0' ? `${name}, ${g.dhcpStatus === 'fehler' ? 'keine Adresse bekommen' : 'wartet auf DHCP'}` : name === ip ? ip : `${name}, ${ip}`;
      /*[pruefen*/ warum.hidden = !(g.k.dhcp && ip === '0.0.0.0' && g.dhcpStatus === 'fehler' && !netz.plan.ohneHilfe); /*]*/
    };
    x.inhalt.replaceChildren(...Object.keys(g.k.apps).filter((a) => PROGRAMME[a]).map((a) => kn(a, M.APPS[a], SYMBOL[a], () => starte(x, a))), g.k.dhcpServer?.aktiv ? kn('dhcp', 'DHCP-Server', SYMBOL.dhcp, () => starte(x, 'dhcp')) : '', /*[pruefen*/ warum, /*]*/ kn('', 'Software installieren', 'plus', () => software(x), true));
    x.frisch();
  }
  async function software(x) {
    const k = x.g.k, inh = h('div', {}, Object.entries(M.APPS).map(([a, t]) => h('label', { class: 'haken' }, h('input', { type: 'checkbox', checked: a in k.apps, onchange: (e) => { if (e.target.checked) { M.installiere(k, a); if (M.DIENSTE.includes(a)) netz.starteDienst(x.g, a); } else { if (M.DIENSTE.includes(a)) netz.stoppeDienst(x.g, a); delete k.apps[a]; } ctx.geaendert(); } }), t)));
    await dialog(`Software auf ${nam(x.g)}`, inh, [['ok', 'Fertig']]); schreibtisch(x);
  }
  function starte(x, a) {
    x.zuApp(); x.inhalt.className = 'inhalt'; x.inhalt.replaceChildren(); x.titel.textContent = `${M.APPS[a] ?? 'DHCP-Server'}, ${nam(x.g)}`;
    const r = PROGRAMME[a]({ inhalt: x.inhalt, netz, g: x.g, ctx, oeffne: (b) => starte(x, b), /*[pruefen*/ diagnose: (ziel) => zeigeDiagnose(x.g.id, ziel), markiere: (orte) => { marke = orte; zeichne(); }, /*]*/ });
    x.zuApp = () => r.zu?.(); x.frisch = () => r.frisch?.();
    x.extra.replaceChildren(knopf('zurueck2', 'Zum Schreibtisch', () => schreibtisch(x), { nurSymbol: true }), r.kopf ?? '');
  }

  // ---------------------------------------------------------------- Aktion: Datenaustausch
  let austausch = null;
  // Wird die Zeichenfläche kleiner (Datenaustausch, Diagnose, Bildschirm gedreht), bleiben die Fenster im Bild.
  const groesse = new ResizeObserver(() => einfangen()); groesse.observe(platz);
  const knapp = () => wurzel.clientHeight < 600 || wurzel.clientWidth < 520; // dann ist nur für den Mitschnitt oder die Diagnose Platz
  function zuAustausch() { austausch = null; unten.hidden = true; unten.replaceChildren(); /*[n-austausch*/ mitschnitt.setAttribute('aria-pressed', 'false'); /*]*/ }
  /*[n-austausch*/ function mitschnitte() {
    // Eine Zeile je Anschluss. Die VLAN-Schnittstellen eines Anschlusses (Trunk) werden zusammen gezeigt.
    return [...netz.geraete.values()].flatMap((x) => x.nics.flatMap((c, n) => {
      if (c.ueber !== undefined) return [];
      const unter = x.nics.flatMap((u, i) => (u.ueber === n ? [i] : []));
      if (!c.ip && !unter.length && x.nics.length > 1) return [];
      const zusatz = unter.length ? `, ${M.nicName(x.k, n)} (Trunk, VLAN ${unter.map((i) => x.nics[i].vlan).join(' und ')})` : x.nics.length > 1 ? `, ${c.ip}` : '';
      return [{ g: x, nics: [n, ...unter], wert: `${x.id}|${n}`, text: nam(x) + zusatz }];
    }));
  }
  function zeigeAustausch(g, nic = 0) {
    let filter = '', gewaehlt = null, stand = '';
    /*[pruefen*/ if (diag && knapp()) parkeDiagnose(); /*]*/
    unten.hidden = false; mitschnitt.setAttribute('aria-pressed', 'true');
    const alle = mitschnitte(), hier = alle.find((q) => q.g === g && q.nics.includes(nic)) ?? alle.find((q) => q.g === g) ?? { g, nics: [nic], wert: `${g.id}|${nic}`, text: nam(g) };
    const wer = h('select', { 'aria-label': 'Schnittstelle', onchange: () => { const [i, n] = wer.value.split('|'); zeigeAustausch(netz.geraet(i), +n); } }, (alle.includes(hier) ? alle : [hier, ...alle]).map((q) => h('option', { value: q.wert, selected: q === hier }, q.text)));
    const fil = h('select', { 'aria-label': 'Protokoll', onchange: () => { filter = fil.value; stand = ''; frisch(); } }, [['', 'alle Protokolle'], ...['ARP', 'ICMP', 'DHCP', 'DNS', 'TCP', 'HTTP', 'SMTP', 'POP3'].map((p) => [p, p])].map(([v, t]) => h('option', { value: v }, t)));
    const spalten = ['Nr.', 'Zeit', 'Quelle', 'Ziel', ...(hier.nics.length > 1 ? ['VLAN'] : []), 'Protokoll', 'Inhalt'];
    const tab = h('tbody'), links = h('div', { class: 'rollt' }, h('table', {}, h('thead', {}, h('tr', {}, spalten.map((t) => h('th', {}, t)))), tab)), rechts = h('div', { class: 'ebenen', hidden: true });
    function frisch() {
      const liste = hier.nics.flatMap((i) => g.log[i] ?? []).sort((a, b) => a.lfd - b.lfd);
      const l = liste.map((z, i) => (hier.nics.length > 1 ? { ...z, nr: i + 1 } : z)).filter((z) => !filter || z.protokoll === filter || (filter === 'TCP' && z.ebenen.some((e) => e.titel === 'TCP'))).slice(-300), k = l.length + '|' + l.at(-1)?.lfd;
      if (k === stand) return; stand = k;
      const ende = links.scrollTop + links.clientHeight > links.scrollHeight - 30;
      tab.replaceChildren(...l.map((z) => h('tr', { class: `z p-${z.protokoll}`, 'aria-selected': String(z.lfd === gewaehlt), onclick: (e) => { gewaehlt = z.lfd; for (const r of tab.children) r.setAttribute('aria-selected', String(r === e.currentTarget)); zeigeEbenen(z); } }, [z.nr, (z.zeit / 1000).toFixed(2).replace('.', ','), z.quelle, z.ziel, ...(hier.nics.length > 1 ? [z.vlan ?? ''] : []), z.protokoll, z.text].map((t) => h('td', {}, t)))));
      if (!l.length) tab.replaceChildren(h('tr', {}, h('td', { colspan: spalten.length }, 'Hier ist noch nichts angekommen oder abgeschickt worden.')));
      if (ende) links.scrollTop = links.scrollHeight;
    }
    function zeigeEbenen(z) { rechts.hidden = false; rechts.replaceChildren(...[...z.ebenen].reverse().map((e) => h('section', {}, h('h5', {}, e.titel, ' ', h('small', { title: e.schicht === 'Internetschicht' ? 'im OSI-Modell: Vermittlungsschicht' : null }, e.schicht)), e.roh !== undefined ? h('pre', { class: 'mono' }, e.roh) : h('dl', {}, e.felder.map(([a, b]) => [h('dt', {}, a), h('dd', {}, String(b))]))))); }
    unten.replaceChildren(h('div', { class: 'leiste' }, wer, fil, knopf('weg', 'Leeren', () => { for (const i of hier.nics) g.log[i] = []; stand = ''; rechts.hidden = true; frisch(); }, { klasse: 'still' }), knopf('zu', 'Datenaustausch schließen', zuAustausch, { nurSymbol: true, klasse: 'weit' })), h('div', { class: 'geteilt' }, links, rechts));
    austausch = { g, frisch }; frisch(); links.scrollTop = links.scrollHeight;
    requestAnimationFrame(allesImBild); // die Tabelle nimmt Platz weg, das Netz soll ganz sichtbar bleiben
  } /*]*/

  // ---------------------------------------------------------------- Aktion: Wo bleibt das Paket?
  /*[pruefen*/ function zuDiagnose() { diag = ruhend = null; marke = []; sucher.setAttribute('aria-pressed', 'false'); alles(); }
  // Macht die Diagnose nur dem Mitschnitt Platz, stehen ihre Eingaben beim nächsten Öffnen wieder da.
  function parkeDiagnose() {
    const merk = { von: diag.feld.querySelector('select')?.value ?? diag.von, nach: diag.feld.querySelector('input')?.value ?? diag.nach };
    zuDiagnose(); ruhend = merk;
  }
  function zeigeDiagnose(von, nach) {
    const rechner = [...netz.geraete.values()].filter((x) => M.istRechner(x.k));
    if (!rechner.length) return melde('Es gibt noch keinen Rechner.');
    if (knapp()) zuAustausch();
    const vorher = diag ?? ruhend, start = von ?? vorher?.von ?? fenster.at(-1)?.g.id;
    ruhend = null;
    const wahlVon = h('select', {}, rechner.map((x) => h('option', { value: x.id, selected: x.id === start }, nam(x))));
    // Zahlen mit Kommas sind als IP-Adresse gemeint.
    const punkte = (v) => (/^[\d.,]+$/.test(v) ? v.replace(/,/g, '.') : v);
    const wohin = h('input', { type: 'text', value: nach ?? vorher?.nach ?? '', list: 'netz-ziele', placeholder: 'z. B. 192.168.0.11 oder http://…', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const ziele = h('datalist', { id: 'netz-ziele' }, [...new Set([...netz.geraete.values()].flatMap((x) => x.nics.map((c) => c.ip)).filter((ip) => ip && ip !== '0.0.0.0'))].map((ip) => h('option', { value: ip })));
    const aus = h('div', { role: 'status' });
    const los = async (e) => {
      e?.preventDefault();
      wohin.value = punkte(wohin.value.trim());
      const d = diag = { ...diag, von: wahlVon.value, nach: wohin.value };
      marke = []; zeichne(); aus.replaceChildren(h('p', { class: 'hilfe' }, 'Suche läuft …'));
      const r = await diagnose(netz, d.von, d.nach);
      if (diag !== d) return;
      marke = r.orte;
      // Bei doppelter Adresse steht kein grünes Urteil da, auch wenn der Versuch gerade klappt.
      const art = (t) => (/^(DNS|Hinweg) in Ordnung/.test(t) ? 'gut' : /^(Weg bis hierher|Auf dem Rückweg)/.test(t) ? '' : /^Außerdem/.test(t) || (r.doppelt && !t.includes(' ist doppelt vergeben: ')) ? 'achtung' : r.ok && !r.doppelt ? 'gut' : 'schlecht');
      aus.replaceChildren(h('ul', { class: 'liste-meldung', style: 'margin:12px 0 8px' }, r.text.map((t) => h('li', { class: art(t) }, t))), r.orte.length ? h('p', { class: 'hilfe' }, 'Im Netzplan rot umrandet: ' + r.orte.map((i) => nam(netz.geraet(i))).join(', ') + '.') : '');
      zeichne(); allesImBild(); aus.scrollIntoView({ block: 'nearest' });
    };
    const inhalt = netz.plan.ohneHilfe ? [h('p', { class: 'hilfe' }, AUS)] : [h('div', { class: 'zeile', style: 'align-items:flex-end' }, h('label', { class: 'feld', style: 'flex:1 1 110px;min-width:0' }, 'Von', wahlVon), h('label', { class: 'feld', style: 'flex:3 1 190px;min-width:0' }, 'Nach (IP-Adresse oder DNS-Name)', wohin), h('button', { type: 'submit', class: 'kn haupt', style: 'margin-bottom:12px' }, 'Untersuchen')), ziele, aus];
    diag = { von: start, nach: wohin.value, feld: h('form', { onsubmit: los }, h('h3', { style: 'position:sticky;top:-14px;z-index:1;background:var(--bg);margin:-14px 0 6px;padding:12px 0 4px' }, 'Wo bleibt das Paket?', knopf('zu', 'Diagnose schließen', zuDiagnose, { nurSymbol: true, klasse: 'still' })), inhalt) };
    sucher.setAttribute('aria-pressed', 'true'); marke = []; seite.dataset.key = ''; zeichne(); zeichneSeite();
    requestAnimationFrame(allesImBild);
    if (netz.plan.ohneHilfe) return;
    if (nach) los(); else wohin.focus({ preventScroll: true });
  } /*]*/

  for (const e of nurAktion) e.hidden = true;
  return {
    holen: () => tief(s),
    setzen(n) { setzeModus('entwurf'); s = { ...leer(), ...tief(n) }; s.plan = { ...leer().plan, ...s.plan }; tempo.value = s.tempo; wahl = null; hist.neu(); alles(); requestAnimationFrame(() => f.passe(kasten(P()))); },
    weg() { cancelAnimationFrame(bild); groesse.disconnect(); for (const x of [...fenster]) x.zu(); document.removeEventListener('keydown', tasten); document.removeEventListener('pointerdown', zeiger, true); },
  };
}
