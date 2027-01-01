// Oberfläche des Logiksimulators.
import { h, knopf, menue, dialog, melde, verlauf, flaeche, eingabe, frage, ziehbar, schalterreihe, feldFehler } from '../../js/kern.js';
import * as M from './modell.js';
import { form, pin, draht, teil, schaltung, kasten, schaltungBild, LED } from './zeichnen.js';
/*[l-kv*/ import * as K from './kv.js'; /*]*/
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/

const leer = () => ({ teile: [], draehte: [], module: {}, norm: 'iec' });
export default { leer, /*[beispiele*/ anfang: () => structuredClone(BEISPIELE[0].stand()), /*]*/ bild: (s) => schaltungBild({ ...leer(), ...s }), /*[pruefen*/ pruefe: (s, spec) => /*[l-kv*/ (spec.kv ? K.pruefeAufgabe(s, spec) : null) ?? /*]*/ M.pruefe(s, spec), /*]*/ mount };

function mount(el, ctx) {
  let s = leer(), lauf = new M.Lauf(s), wahl = new Set(), feld = null, takt = null, tempo = 1, ablage = null;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'zeichnung'); svg.setAttribute('tabindex', '0'); svg.setAttribute('aria-label', 'Schaltplan');
  const f = flaeche(svg, { max: 3 });
  const hist = verlauf(() => s, (n) => { s = n; wahl.clear(); /*[l-kv*/ kvWahl = []; /*]*/ lauf = new M.Lauf(s); ctx.geaendert(); zeichnePalette(); alles(); }, (v) => { undo.disabled = !v.kannUndo; redo.disabled = !v.kannRedo; });
  /** Beim Bearbeiten eines Bausteins bleibt der Rückweg erhalten, auch wenn die Fläche neu belegt wird */
  const rahmen = () => (s.haupt ? { offen: s.offen, haupt: s.haupt } : {});
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [
    /*[beispiele*/ { titel: 'Beispiele' }, ...BEISPIELE.map((b) => [null, b.titel, () => uebernimm({ ...b.stand(), module: { ...s.module, ...(b.stand().module ?? {}) }, ...rahmen() })]), '-', /*]*/
    /*[oeffnen*/ ['oeffnen', 'Öffnen, auch aus LogicSim', ctx.dateiOeffnen], /*]*/ ['laden', 'Speichern', ctx.dateiSpeichern], '-',
    [null, s.norm === 'ansi' ? 'Eckige Symbole (IEC)' : 'Runde Symbole (ANSI)', () => { s.norm = s.norm === 'ansi' ? 'iec' : 'ansi'; fertig(); zeichnePalette(); }],
    ['weg', 'Alles löschen', () => { uebernimm({ ...leer(), module: s.module, norm: s.norm, ...rahmen() }); melde('Gelöscht.', '', ['Rückgängig', () => hist.undo()]); }],
  ]), { klasse: 'still weit', titel: 'Datei' });
  const undo = knopf('undo', 'Rückgängig', () => hist.undo(), { nurSymbol: true }), redo = knopf('redo', 'Wiederholen', () => hist.redo(), { nurSymbol: true });
  const taktKn = knopf('play', 'Takt', taktUm, { klasse: 'still', titel: 'Taktgeber laufen lassen' }), schritt = knopf('vor', 'Einen Takt weiter', () => { taktSchritt(); setTimeout(taktSchritt, 250); }, { nurSymbol: true });
  const tempoWahl = h('select', { 'aria-label': 'Taktfrequenz', onchange: () => { tempo = +tempoWahl.value; if (takt) { taktUm(); taktUm(); } } }, [[0.5, '0,5 Hz'], [1, '1 Hz'], [2, '2 Hz'], [5, '5 Hz'], [10, '10 Hz']].map(([w, t]) => h('option', { value: w, selected: w === 1 }, t)));
  const taktTeil = [h('hr'), taktKn, schritt, tempoWahl];
  const tabKn = knopf('tabelle', 'Tabelle', () => zeigeFeld('tabelle'), { klasse: 'still' }), forKn = knopf('code', 'Formel', () => zeigeFeld('formel'), { klasse: 'still' });
  const kvKn = knopf('tabelle', 'KV', () => zeigeFeld('kv'), { klasse: 'still', titel: 'KV-Diagramm ausfüllen' });
  const palette = h('div', { class: 'palette' }), auswahl = h('div', { class: 'auswahlleiste', hidden: true }), platz = h('div', { class: 'platz' }, svg), seite = h('div', { class: 'seitenfeld logik-seite', hidden: true });
  const info = h('div', { class: 'leerhinweis' }, h('p', {}, 'Zieh Bauteile aus der Leiste hierher und verbinde ihre Anschlüsse. Ein Tipp auf einen Schalter legt ihn um.'));
  platz.append(info, auswahl); // über der Zeichnung, damit sie beim Auswählen nicht springt
  const mitte = h('div', { class: 'mitte mit-feld' }, h('div', { class: 'mitte', style: 'flex:1' }, palette, platz), seite);
  /*[l-baustein*/ const drin = h('div', { class: 'logik-baustein', hidden: true }, h('span', {}), knopf('zurueck2', 'Zurück zur Schaltung', () => zurueckFragen(), { klasse: 'still' })); /*]*/
  el.append(h('div', { class: 'app' }, h('div', { class: 'leiste' }, undo, redo, knopf('einpassen', 'Alles zeigen', () => f.passe(kasten(s)), { nurSymbol: true }), taktTeil, h('hr'), /*[l-tab*/ tabKn, /*]*/ /*[l-formel|l-bauen*/ forKn, /*]*/ /*[l-kv*/ kvKn, /*]*/ /*[l-baustein*/ knopf('anlegen', 'Baustein', baustein, { klasse: 'still bauknopf', titel: 'Aus dieser Schaltung einen eigenen Baustein machen' }), /*]*/ datei), /*[l-baustein*/ drin, /*]*/ mitte));

  // ---------------------------------------------------------------- Grundlagen
  function fertig() { lauf.setze(s); hist.merke(); ctx.geaendert(); alles(); }
  function uebernimm(n) { s = { ...leer(), ...structuredClone(n) }; lauf = new M.Lauf(s); wahl.clear(); /*[l-kv*/ kvWahl = []; /*]*/ hist.merke(); ctx.geaendert(); zeichnePalette(); alles(); requestAnimationFrame(() => f.passe(kasten(s))); }
  function alles() { /*[l-baustein*/ drin.hidden = !s.haupt; drin.firstChild.textContent = `Du änderst den Baustein „${s.offen}“.`; /*]*/ zeichne(); zeichneAuswahl(); zeichneFeld(); }
  function zeichne(ziehen) { svg.innerHTML = schaltung(s, lauf, { wahl, ziehen, griffe: true }); info.hidden = s.teile.length > 0; const tk = s.teile.some((t) => t.art === 'takt'); for (const e of taktTeil) e.hidden = !tk; if (!tk && takt) taktUm(); if (lauf.schwingt && !zeichne.warn) zeichne.warn = melde('Die Schaltung schwingt: Eine Rückkopplung findet keinen festen Zustand.', 'schlecht'); if (!lauf.schwingt && zeichne.warn) { zeichne.warn.weg(); zeichne.warn = null; } }
  const neueId = () => { let i = 0; const da = new Set(s.teile.map((t) => t.id)); while (da.has('t' + i)) i++; return 't' + i; };
  const raster = (x) => Math.round(x / 10) * 10;
  function neuesTeil(art, x, y, modul) {
    const t = { id: neueId(), art, x: raster(x), y: raster(y) };
    if (M.ARTEN[art].viele) t.n = 2;
    if (modul) t.modul = modul;
    if (art === 'text') t.name = 'Text';
    if (['schalter', 'taster'].includes(art)) { const da = new Set(s.teile.map((q) => q.name)); t.name = [...'ABCDEFGHIJKLMNOP'].find((c) => !da.has(c)) ?? ''; }
    const fo = form(t, s);
    t.x -= raster(fo.b / 2); t.y -= raster(fo.h / 2);
    while (s.teile.some((q) => Math.abs(q.x - t.x) < 20 && Math.abs(q.y - t.y) < 20)) { t.y += 50; }
    s.teile.push(t); wahl = new Set([t.id]); fertig();
  }
  function schalte(t, an) { t.an = an; lauf.rechne([t.id]); ctx.geaendert(); zeichne(); zeichneFeld(); }
  function taktSchritt() { const l = s.teile.filter((t) => t.art === 'takt'); for (const t of l) t.an = !t.an; lauf.rechne(l.map((t) => t.id)); zeichne(); }
  function taktUm() { if (takt) { clearInterval(takt); takt = null; } else takt = setInterval(taktSchritt, 500 / tempo); taktKn.setAttribute('aria-pressed', String(!!takt)); }
  function loesche() {
    const d = new Set([...wahl].filter((x) => /^d\d+$/.test(x) && !s.teile.some((t) => t.id === x)).map((x) => +x.slice(1)));
    s.draehte = s.draehte.filter((x, i) => !d.has(i) && !wahl.has(x.von[0]) && !wahl.has(x.nach[0]));
    s.teile = s.teile.filter((t) => !wahl.has(t.id)); wahl.clear(); fertig();
  }
  function kopiere() { const ids = new Set(s.teile.filter((t) => wahl.has(t.id)).map((t) => t.id)); if (ids.size) ablage = structuredClone({ teile: s.teile.filter((t) => ids.has(t.id)), draehte: s.draehte.filter((d) => ids.has(d.von[0]) && ids.has(d.nach[0])) }); return ids.size; }
  /** Kopien von Schaltern, Tastern, Taktgebern und LEDs dürfen nicht wie ihr Vorbild heißen */
  function umbenenne(t) {
    const da = new Set(s.teile.map((q) => q.name));
    if (!['schalter', 'taster', 'takt', 'led'].includes(t.art) || !t.name || !da.has(t.name)) return;
    const frei = [...'ABCDEFGHIJKLMNOP'].find((c) => !da.has(c)), stamm = t.name.replace(/\d+$/, '') || t.name; let i = 2; while (da.has(stamm + i)) i++;
    t.name = ['schalter', 'taster'].includes(t.art) && /^[A-P]$/.test(t.name) && frei ? frei : stamm + i;
  }
  function fuegeEin() { if (!ablage) return; const m = new Map(); wahl.clear(); for (const t of ablage.teile) { const n = { ...structuredClone(t), id: neueId(), x: t.x + 30, y: t.y + 30 }; umbenenne(n); m.set(t.id, n.id); s.teile.push(n); wahl.add(n.id); } for (const d of ablage.draehte) s.draehte.push({ ...d, von: [m.get(d.von[0]), d.von[1]], nach: [m.get(d.nach[0]), d.nach[1]] }); kopiere(); fertig(); }

  // ---------------------------------------------------------------- Bauteilleiste
  const symbol = (t) => { const d = { id: 'x', x: 0, y: 0, n: 2, ...t }, fo = form(d, s), r = 14; return `<svg viewBox="${-r} ${-6} ${fo.b + 2 * r} ${fo.h + 12}" aria-hidden="true">${teil({ ...d, name: d.art === 'text' ? 'Abc' : '' }, s, null, { ansi: s.norm === 'ansi' })}</svg>`; };
  function zeichnePalette() {
    const gruppen = {};
    for (const [art, a] of Object.entries(M.ARTEN)) if (art !== 'modul') (gruppen[a.gruppe] ??= []).push([{ art }, a.titel]);
    if (Object.keys(s.module ?? {}).length) gruppen['Eigene Bausteine'] = Object.keys(s.module).map((m) => [{ art: 'modul', modul: m }, m]);
    palette.replaceChildren(...['Ein/Aus', 'Gatter', 'Bausteine', 'Eigene Bausteine'].filter((g) => gruppen[g]).flatMap((g) => [h('h4', {}, g), ...gruppen[g].map(([t, titel]) => { const b = h('button', { type: 'button', class: 'teil', 'data-art': t.art, title: titel, html: symbol(t) }); b.append(h('span', {}, titel)); ziehbar(b, { leiste: palette, ziel: svg, geist: () => symbol(t), antippen: () => setzeMitte(t), ablegen: (m) => { const p = f.punkt(m); neuesTeil(t.art, p.x, p.y, t.modul); } }); return b; })]));
  }
  const setzeMitte = (t) => { const r = svg.getBoundingClientRect(), p = f.punkt({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); neuesTeil(t.art, p.x, p.y, t.modul); };

  // ---------------------------------------------------------------- Zeichenfläche
  let griff = null, offen = null; // offen: angetippter Anschluss, der auf sein Gegenstück wartet
  const pinBei = (p, suche) => { let best = null; for (const t of s.teile) { const fo = form(t, s); for (const [art, l] of [['ein', fo.ein], ['aus', fo.aus]]) if (!suche || suche === art) l.forEach(([x, y], i) => { const d = Math.hypot(t.x + x - p.x, t.y + y - p.y); if (d < 20 && (!best || d < best.d)) best = { d, id: t.id, art, i }; }); } return best; };
  let drahtFehler = null;
  const gleicheSeite = (a, b) => !!a && !!b && a.art === b.art && (a.id !== b.id || a.i !== b.i);
  const falschVerbunden = (art) => { drahtFehler = melde(`Ein Draht führt von einem Ausgang (rechts) zu einem Eingang (links). Du hast zwei ${art === 'aus' ? 'Ausgänge' : 'Eingänge'} gewählt.`, 'schlecht'); };
  function verbinde(a, b) {
    if (!a || !b || a.art === b.art) return false;
    drahtFehler?.weg();
    const [v, n] = a.art === 'aus' ? [a, b] : [b, a];
    s.draehte = s.draehte.filter((d) => !(d.nach[0] === n.id && d.nach[1] === n.i)); // jeder Eingang hat höchstens einen Draht
    s.draehte.push({ von: [v.id, v.i], nach: [n.id, n.i] }); wahl.clear(); fertig(); return true;
  }
  svg.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || f.zweiFinger) return;
    if (document.activeElement !== svg) { document.activeElement?.blur?.(); svg.focus({ preventScroll: true }); }
    svg.setPointerCapture(e.pointerId);
    const p = f.punkt(e), z = e.target.closest('[data-pin],[data-t],[data-d]');
    if (z?.dataset.pin) { const [id, art, i] = z.dataset.pin.split('|'); griff = { art: 'draht', von: { id, art, i: +i }, x: e.clientX, y: e.clientY }; return; }
    if (offen) offen.alt = true; // dazwischen lag etwas anderes: Der nächste Anschluss ist ein neuer Anfang, kein Fehlgriff
    if (z?.dataset.t) {
      const t = s.teile.find((q) => q.id === z.dataset.t);
      if (t.art === 'taster' && !e.shiftKey) schalte(t, true);
      if (!wahl.has(t.id)) { if (!e.shiftKey) wahl.clear(); wahl.add(t.id); } else if (e.shiftKey) wahl.delete(t.id);
      griff = { art: 'teil', t, x: e.clientX, y: e.clientY, p, alt: new Map(s.teile.filter((q) => wahl.has(q.id)).map((q) => [q, [q.x, q.y]])) };
      zeichne(); zeichneAuswahl(); return;
    }
    if (z?.dataset.d) { const i = +z.dataset.d; wahl = new Set(['d' + i]); griff = { art: 'knick', i, x: e.clientX }; zeichne(); zeichneAuswahl(); return; }
    offen = null;
    if (e.shiftKey) { griff = { art: 'rahmen', p }; return; }
    griff = { art: 'flaeche', x: e.clientX, y: e.clientY };
    if (wahl.size) { wahl.clear(); zeichne(); zeichneAuswahl(); }
  });
  svg.addEventListener('zweifinger', () => { griff = null; zeichne(); });
  svg.addEventListener('pointermove', (e) => {
    if (!griff) return;
    const p = f.punkt(e), weit = Math.hypot(e.clientX - griff.x, e.clientY - (griff.y ?? e.clientY)) > 5;
    if (griff.art === 'flaeche') { f.schiebe(e.clientX - griff.x, e.clientY - griff.y); griff.x = e.clientX; griff.y = e.clientY; } else if (griff.art === 'teil') { if (weit) griff.bewegt = true; if (griff.bewegt) { for (const [q, [x, y]] of griff.alt) { q.x = x + raster(p.x - griff.p.x); q.y = y + raster(p.y - griff.p.y); } zeichne(); } } else if (griff.art === 'draht') { if (weit) griff.bewegt = true; const t = s.teile.find((q) => q.id === griff.von.id), a = pin(t, s, griff.von.art === 'aus', griff.von.i); zeichne([...a, 'L', p.x, p.y]); } else if (griff.art === 'knick') { if (!weit && !griff.bewegt) return; const d = s.draehte[griff.i], q = draht(s, d); if (q?.length === 4) { griff.bewegt = true; d.knick = Math.max(0.05, Math.min(0.95, (raster(p.x) - q[0][0]) / (q[3][0] - q[0][0]))); zeichne(); } } else if (griff.art === 'rahmen') { const [x0, x1] = [griff.p.x, p.x].sort((a, b) => a - b), [y0, y1] = [griff.p.y, p.y].sort((a, b) => a - b); wahl = new Set(s.teile.filter((t) => { const fo = form(t, s); return t.x + fo.b > x0 && t.x < x1 && t.y + fo.h > y0 && t.y < y1; }).map((t) => t.id)); zeichne([x0, y0, 'H', x1, 'V', y1, 'H', x0, 'Z']); svg.lastElementChild.setAttribute('fill', '#2a50d822'); }
  });
  const los = (e) => {
    const g = griff; griff = null;
    if (!g) return;
    if (g.art === 'teil') { if (g.t.art === 'taster') schalte(g.t, false); if (g.bewegt) fertig(); else if (e.type === 'pointerup' && g.t.art === 'schalter' && !e.shiftKey) schalte(g.t, !g.t.an); }
    if (g.art === 'knick' && g.bewegt) fertig();
    if (g.art === 'rahmen') alles();
    if (g.art === 'draht') {
      if (!g.bewegt) { if (offen && verbinde(offen, g.von)) { offen = null; return; } const falsch = !offen?.alt && gleicheSeite(offen, g.von); offen = g.von; if (falsch) falschVerbunden(g.von.art); else melde('Tippe jetzt auf den Anschluss, zu dem der Draht führen soll.'); zeichne(); return; }
      offen = null;
      const p = f.punkt(e);
      if (!verbinde(g.von, pinBei(p, g.von.art === 'aus' ? 'ein' : 'aus'))) { if (e.type === 'pointerup' && gleicheSeite(g.von, pinBei(p))) falschVerbunden(g.von.art); zeichne(); }
    }
  };
  svg.addEventListener('pointerup', los); svg.addEventListener('pointercancel', los);
  svg.addEventListener('keydown', (e) => {
    const strg = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (e.key === 'Delete' || e.key === 'Backspace') loesche(); else if (strg && k === 'z') { if (e.shiftKey) hist.redo(); else hist.undo(); } else if (strg && k === 'y') hist.redo(); else if (strg && k === 'c') kopiere(); else if (strg && k === 'x') { if (kopiere()) loesche(); } else if (strg && k === 'v') fuegeEin(); else if (strg && k === 'd') { kopiere(); fuegeEin(); } else if (strg && k === 'a') { wahl = new Set(s.teile.map((t) => t.id)); alles(); } else if (e.key === 'Escape') { wahl.clear(); offen = null; alles(); } else if (e.key.startsWith('Arrow') && wahl.size) { const [x, y] = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]; for (const t of s.teile) if (wahl.has(t.id)) { t.x += x; t.y += y; } fertig(); } else return;
    e.preventDefault();
  });

  function zeichneAuswahl() {
    const t = wahl.size === 1 ? s.teile.find((q) => wahl.has(q.id)) : null, key = JSON.stringify([[...wahl], t?.n]);
    if (auswahl.dataset.key === key) return;
    auswahl.dataset.key = key; auswahl.hidden = !wahl.size;
    const l = [];
    if (t) {
      const a = M.ARTEN[t.art];
      l.push(h('b', {}, t.modul ?? a.titel));
      if (['schalter', 'taster', 'takt', 'led', 'text', 'anzeige'].includes(t.art)) l.push(h('label', {}, t.art === 'text' ? 'Text' : 'Name', h('input', { type: 'text', value: t.name ?? '', class: t.art === 'text' ? 'lang' : '', oninput: (e) => { t.name = e.target.value; ctx.geaendert(); zeichne(); zeichneFeld(); }, onchange: fertig })));
      if (t.art === 'led') l.push(h('label', {}, 'Farbe', h('select', { onchange: (e) => { t.farbe = e.target.value; fertig(); }, style: 'min-height:34px;width:auto;font-size:14px' }, Object.keys(LED).map((c) => h('option', { value: c, selected: (t.farbe ?? 'rot') === c }, c.replace('ue', 'ü'))))));
      if (a.viele) l.push(h('label', {}, 'Eingänge', knopf('minus', 'Weniger', () => { if (t.n > 2) { t.n--; s.draehte = s.draehte.filter((d) => d.nach[0] !== t.id || d.nach[1] < t.n); fertig(); } }, { nurSymbol: true }), t.n ?? 2, knopf('plus', 'Mehr', () => { if ((t.n ?? 2) < 8) { t.n = (t.n ?? 2) + 1; fertig(); } }, { nurSymbol: true })));
      const e = M.einNamen(t, s).length;
      if (e && (a.gruppe === 'Gatter' || a.gruppe === 'Bausteine')) l.push(knopf(null, 'Eingang negieren', (ev) => { const um = (i) => { t.inv = Array.from({ length: e }, (_, j) => !!t.inv?.[j] !== (j === i)); fertig(); }; if (e === 1) um(0); else menue(ev.currentTarget, Array.from({ length: e }, (_, i) => [t.inv?.[i] ? 'haken' : null, `Eingang ${M.einNamen(t, s)[i] || i + 1}`, () => um(i)])); }, { klasse: 'still' }));
      if (t.art === 'modul') l.push(knopf('auge', 'Innenleben', () => innen(t.modul), { klasse: 'still' }));
    } else if (wahl.size > 1) l.push(h('b', {}, `${wahl.size} ausgewählt`)); else l.push(h('b', {}, 'Draht'));
    if (![...wahl].every((x) => /^d\d+$/.test(x) && !s.teile.some((q) => q.id === x))) l.push(knopf('kopie', 'Verdoppeln', () => { kopiere(); fuegeEin(); }, { klasse: 'still' }));
    l.push(knopf('weg', 'Löschen', loesche, { klasse: 'still gefahr' }));
    auswahl.replaceChildren(...l);
  }

  // ---------------------------------------------------------------- Eigene Bausteine
  /*[l-baustein*/ const speichereBaustein = (n) => { s.module = { ...s.module, [n]: structuredClone({ teile: s.teile, draehte: s.draehte }) }; };
  /** Aus dem Baustein zurück zur Schaltung, aus der man gekommen ist */
  const zurSchaltung = () => uebernimm({ ...s.haupt, module: s.module, norm: s.norm });
  async function baustein() {
    if (!M.eingabeTeile(s).length || !M.ausgabeTeile(s).length) { melde('Ein Baustein braucht mindestens einen Schalter (Eingang) und eine LED (Ausgang).', 'schlecht'); return; }
    const n = (await eingabe('Eigener Baustein', 'Name', s.offen ?? '', { ok: s.haupt ? 'Speichern' : 'Anlegen', hilfe: 'Schalter werden zu Eingängen, LEDs zu Ausgängen, in der Reihenfolge von oben nach unten. Ihre Namen stehen später am Baustein.' }))?.trim();
    if (!n) return;
    const x = M.bausteinHindernis(s, n);
    if (x) { melde(x, 'schlecht'); return; }
    const gab = !!s.module[n];
    if (gab && s.offen !== n && !await frage('Baustein ersetzen?', `„${n}“ gibt es schon.`, 'Ersetzen')) return;
    speichereBaustein(n);
    if (s.haupt) { zurSchaltung(); melde(`„${n}“ gespeichert. Du bist wieder in deiner Schaltung.`); return; }
    const w = await dialog(gab ? 'Baustein gespeichert' : 'Baustein angelegt', `„${n}“ steht jetzt links unter „Eigene Bausteine“. Mit einer leeren Fläche weitermachen?`, [['nein', 'Schaltung behalten'], ['ja', 'Leere Fläche']]);
    if (w === 'ja') uebernimm({ ...leer(), module: s.module, norm: s.norm }); else { fertig(); zeichnePalette(); }
  }
  async function zurueckFragen() {
    const n = s.offen, ohne = (x) => JSON.stringify([x.teile, x.draehte], (k, w) => (k === 'an' ? undefined : w)); // Schalter umlegen ist keine Änderung
    if (s.module[n] && ohne(s) !== ohne(s.module[n])) {
      const w = await dialog('Änderungen speichern?', `Du hast den Baustein „${n}“ geändert.`, [['nein', 'Verwerfen'], ['ja', 'Speichern']]);
      if (!w) return;
      if (w === 'ja') { const x = M.bausteinHindernis(s, n); if (x) { melde(x, 'schlecht'); return; } speichereBaustein(n); }
    }
    zurSchaltung();
  } /*]*/
  async function innen(n) {
    const w = await dialog(n, h('div', { html: schaltungBild({ ...s.module[n], module: s.module, norm: s.norm }), class: 'baum' }), [/*[l-baustein*/ ['laden', 'Bearbeiten'], /*]*/ ['ok', 'Fertig']], { breit: true });
    // Die bisherige Schaltung bleibt in s.haupt liegen (verschachtelt, wenn man darin wieder einen Baustein bearbeitet)
    /*[l-baustein*/ if (w === 'laden') { const { module, norm, ...haupt } = s; uebernimm({ ...structuredClone(module[n]), module, norm, offen: n, haupt }); } /*]*/
  }

  // ---------------------------------------------------------------- Tabelle und Formel
  function zeigeFeld(was) { feld = feld === was ? null : was; seite.hidden = !feld; seite.classList.toggle('kv-seite', feld === 'kv'); tabKn.setAttribute('aria-pressed', String(feld === 'tabelle')); forKn.setAttribute('aria-pressed', String(feld === 'formel')); kvKn.setAttribute('aria-pressed', String(feld === 'kv')); if (s.kv && s.kv.auf !== (feld === 'kv')) { s.kv.auf = feld === 'kv'; ctx.geaendert(); } seite.replaceChildren(); zeichneFeld(); requestAnimationFrame(() => f.passe(kasten(s))); }
  function zeichneFeld() {
    if (!feld) return;
    const zu = knopf('zu', 'Schließen', () => zeigeFeld(feld), { nurSymbol: true });
    /*[l-tab*/ if (feld === 'tabelle') {
      const t = M.tabelle(s);
      if (t.fehler) { seite.replaceChildren(h('h3', {}, 'Wahrheitstabelle', zu), h('p', { class: 'hilfe' }, t.fehler)); return; }
      const jetzt = t.ein.map((x) => (x.an ? 1 : 0)).join('');
      const zelle = (z, x, i) => h('td', { class: (x && !z.verboten?.[i] && !z.schwingt?.[i] ? 'an ' : '') + (i ? '' : 'aus') }, z.schwingt?.[i] ? 'schwingt' : z.verboten?.[i] ? 'verboten' : x === null ? 'speichert' : x ? '1' : '0');
      const schwingt = t.zeilen.some((z) => z.schwingt), gleich = M.gleicheNamen(t);
      seite.replaceChildren(h('h3', {}, 'Wahrheitstabelle', zu), gleich ? h('p', { class: 'hilfe logik-warnung' }, `${gleich} Tipp das Bauteil an und gib ihm einen anderen Namen, sonst kannst du die Spalten nicht unterscheiden.`) : '', schwingt ? h('p', { class: 'hilfe logik-warnung' }, 'Die Schaltung schwingt: Wo „schwingt“ steht, kippt der Wert ständig zwischen 0 und 1, weil ein Gatter-Ausgang auf seinen eigenen Eingang zurückführt.') : t.speicher ? h('p', { class: 'hilfe' }, 'Die Schaltung ist ein Schaltwerk (sie speichert). Die Ausgänge hängen deshalb auch davon ab, was vorher war.', t.zeilen.some((z) => z.verboten.some(Boolean)) ? ' „verboten“: Setzen und Rücksetzen gleichzeitig ist beim RS-Speicher nicht erlaubt.' : '') : '', h('div', { class: 'rollt' }, h('table', { class: 'tab' }, h('thead', {}, h('tr', {}, t.einNamen.map((n) => h('th', {}, n)), t.ausNamen.map((n, i) => h('th', { class: i ? '' : 'aus' }, n)))), h('tbody', {}, t.zeilen.map((z) => { const k = z.ein.map(Number).join(''); return h('tr', { class: k === jetzt ? 'jetzt' : '', style: 'cursor:pointer', title: 'Schalter so stellen', onclick: () => { t.ein.forEach((x, i) => { x.an = z.ein[i]; }); lauf.rechne(t.ein.map((x) => x.id)); ctx.geaendert(); zeichne(); zeichneFeld(); } }, z.ein.map((x) => h('td', {}, x ? '1' : '0')), z.aus.map((x, i) => zelle(z, x, i))); })))), h('p', { class: 'hilfe', style: 'margin-top:10px' }, 'Ein Tipp auf eine Zeile stellt die Schalter.'));
      return;
    } /*]*/
    /*[l-kv*/ if (feld === 'kv') { zeichneKv(zu); return; } /*]*/
    let aus = [];
    /*[l-formel*/ try {
      const t = M.tabelle(s, 8);
      if (t.fehler) throw new Error(t.fehler);
      aus = M.formeln(s).map((x, i) => { const n = M.normalformen(t.einNamen, t.zeilen.map((z) => z.aus[i])); return h('div', {}, h('h4', {}, `Ausgang ${x.name}`), [['aus der Schaltung abgelesen', M.schreibeFormel(x.baum)], ['minimale DNF', n.min], ['kanonische disjunktive Normalform (KDNF)', n.dnf], ['kanonische konjunktive Normalform (KKNF)', n.knf]].map(([a, b]) => h('div', { class: 'formel' }, h('small', {}, a), `${x.name} = ${b}`))); });
    } catch (e) { aus = h('p', { class: 'hilfe' }, e.message); } /*]*/
    if (!seite.querySelector('.gelesen')) {
      let bau = '';
      /*[l-bauen*/ const i = h('textarea', { rows: 2, id: 'l-formel', class: 'mono', placeholder: 'S = A ⊕ B\nÜ = A ∧ B', spellcheck: 'false', autocapitalize: 'off' }), nand = h('input', { type: 'checkbox' });
      // Fehler bleiben unter dem Textfeld stehen, bis weitergeschrieben wird
      const gelesenAls = h('p', { class: 'hilfe logik-warnung', role: 'status' }), sauber = () => { feldFehler(i, ''); gelesenAls.textContent = ''; };
      i.addEventListener('input', () => { gelesenAls.textContent = ''; });
      const ein = (z) => knopf(null, z, () => { i.setRangeText(z, i.selectionStart, i.selectionEnd, 'end'); sauber(); i.focus(); }, { klasse: 'still' });
      const bauen = () => { sauber(); try { const neu = M.ausFormeln(i.value, { nand: nand.checked }); uebernimm({ ...neu, module: s.module, norm: s.norm, ...rahmen() }); gelesenAls.textContent = M.zusammengeschrieben(neu.teile.filter((t) => t.art === 'schalter').map((t) => t.name)); melde('Schaltung gebaut.', '', ['Rückgängig', () => hist.undo()]); } catch (e) { feldFehler(i, e.message); } };
      bau = h('div', { class: 'bau' }, h('h4', {}, 'Schaltung aus Formel bauen'), i, gelesenAls, h('div', { class: 'zeile' }, ['¬', '∧', '∨', '⊕', '→', '↔'].map(ein)), h('label', { class: 'haken' }, nand, 'nur NAND-Gatter'), knopf('play', 'Bauen', bauen, { klasse: 'haupt' }), h('p', { class: 'hilfe', style: 'margin-top:8px' }, 'Du kannst auch UND, ODER, NICHT, XOR oder &, |, ! schreiben.')); /*]*/
      seite.replaceChildren(h('h3', {}, 'Formel', zu), h('div', { class: 'gelesen' }), bau);
    }
    seite.querySelector('.gelesen').replaceChildren(...[aus].flat());
  }

  /*[l-kv*/
  // ---------------------------------------------------------------- KV-Diagramm
  let kvWahl = [], kvArt = 'werte', kvMeldung = null, gruppeFehler = null;
  function kvSoll(kv) { if (!kv.ziel) return null; const t = M.tabelle(s, 4), i = t.fehler ? -1 : t.ausNamen.indexOf(kv.ziel); return i < 0 || t.speicher || t.einNamen.join() !== kv.namen.join() ? null : t.zeilen.map((z) => (z.aus[i] ? '1' : '0')).join(''); }
  function zeichneKv(zu) {
    const t = s.teile.length ? M.tabelle(s, 4) : { fehler: 'x' }, passt = !t.fehler && !t.speicher && t.ein.length > 1 && t.ein.length < 5; if (!s.kv) { s.kv = { ...K.leerKv(passt ? t.einNamen : undefined, passt ? t.ausNamen[0] : ''), auf: true }; } const kv = s.kv; if (kv.ziel && !(passt && t.ausNamen.includes(kv.ziel))) kv.ziel = ''; else if (kv.ziel && t.einNamen.join() !== kv.namen.join()) { kv.namen = t.einNamen; kv.werte = ''; kv.gruppen = []; }
    // Ein Prüfergebnis gilt nur für den Stand, zu dem es gehört (sonst bliebe es nach „Rückgängig“ oder einem Beispiel stehen)
    const kennung = () => JSON.stringify([kv.namen, kv.werte, kv.gruppen, kv.formel, kvSoll(kv)]); if (kvMeldung && kvMeldung.zu !== kennung()) kvMeldung = null;
    const N = 2 ** kv.namen.length, setz = () => { hist.merke(); ctx.geaendert(); zeichneFeld(); }, anders = (f) => { f(); kvMeldung = null; setz(); }, jetzt = kv.ziel ? t.ein.reduce((a, x) => a * 2 + (x.an ? 1 : 0), 0) : -1, bild = h('div', { class: 'kv-platz', html: K.kvBild(kv, { wahl: kvWahl, jetzt }) });
    const quelle = h('label', { class: 'feld' }, 'Funktion', h('select', { onchange: (e) => anders(() => { const [a, b] = [e.target.value[0], e.target.value.slice(1)]; kvWahl = []; Object.assign(kv, a === 'z' ? { ziel: b, namen: t.einNamen } : { ziel: '', namen: ['A', 'B', 'C', 'D'].slice(0, +b) }, { werte: '', gruppen: [], formel: '' }); }) }, passt ? t.ausNamen.map((n) => h('option', { value: 'z' + n, selected: kv.ziel === n }, `Ausgang ${n} der Schaltung`)) : '', [2, 3, 4].map((n) => h('option', { value: 'e' + n, selected: !kv.ziel && kv.namen.length === n }, `eigene mit ${n} Variablen`))));
    bild.addEventListener('click', (e) => { const g = e.target.closest('[data-feld]'); if (!g) return; const i = +g.dataset.feld; if (kvArt === 'werte') anders(() => { const l = [...kv.werte.padEnd(N, ' ')]; l[i] = { ' ': '1', 1: '0', 0: '-', '-': ' ' }[l[i]]; kv.werte = l.join(''); }); else { kvWahl = kvWahl.includes(i) ? kvWahl.filter((x) => x !== i) : [...kvWahl, i]; zeichneFeld(); } });
    const art = schalterreihe([['werte', 'Werte eintragen'], ['gruppen', 'Gruppen bilden']], kvArt, (w) => { kvArt = w; kvWahl = []; zeichneFeld(); }, { name: 'KV' }), dazu = () => { gruppeFehler?.weg(); if (!K.alsGruppe(kvWahl)) { gruppeFehler = melde(kvWahl.length && Math.log2(kvWahl.length) % 1 === 0 ? 'Diese Felder liegen nicht als Rechteck nebeneinander.' : 'Eine Gruppe hat 1, 2, 4, 8 oder 16 Felder.', 'schlecht'); return; } anders(() => { kv.gruppen.push(kvWahl); kvWahl = []; }); };
    const unten = kvArt === 'werte' ? h('div', { class: 'zeile' }, h('p', { class: 'hilfe' }, 'Antippen: 1, 0, – (don\'t care, beliebig), leer.'), knopf(null, 'Rest mit 0 füllen', () => anders(() => { kv.werte = kv.werte.padEnd(N, ' ').replaceAll(' ', '0'); }), { klasse: 'still' })) : h('div', { class: 'zeile' }, knopf('plus', kvWahl.length ? `Gruppe aus ${kvWahl.length} bilden` : 'Gruppe bilden', dazu, { klasse: 'haupt', disabled: !kvWahl.length }), h('p', { class: 'hilfe' }, 'Tippe die Felder der Gruppe an. Gegenüberliegende Ränder liegen nebeneinander.'));
    let loesung = '', terme = () => ''; /*[l-kvpruef*/ terme = (l) => (kvMeldung ? K.term(kv.namen, K.alsGruppe(l)) : ''); loesung = h('div', { class: 'zeile' }, knopf('haken', 'Prüfen', () => { kvMeldung = K.pruefeKv(kv, kvSoll(kv)); kvMeldung.zu = kennung(); zeichneFeld(); }, { klasse: 'haupt' }), knopf('auge', 'Lösung zeigen', () => { const alt = structuredClone(kv); anders(() => { const w = kvSoll(kv) ?? kv.werte.padEnd(N, ' ').replaceAll(' ', '0'); kv.werte = w; kv.gruppen = K.loese(kv.namen.length, w); kv.formel = K.formelAus(kv.namen, kv.gruppen); }); melde('Lösung eingetragen.', '', ['Rückgängig', () => { s.kv = alt; setz(); }]); }, { klasse: 'still' })); /*]*/
    const formel = h('input', { type: 'text', class: 'mono', value: kv.formel, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', oninput: () => { kv.formel = formel.value; kvMeldung = null; ctx.geaendert(); }, onchange: () => hist.merke() }), ein = (z) => knopf(null, z, () => { formel.setRangeText(z, formel.selectionStart, formel.selectionEnd, 'end'); kv.formel = formel.value; formel.focus(); ctx.geaendert(); }, { klasse: 'still' });
    seite.replaceChildren(h('h3', {}, 'KV-Diagramm', zu), h('div', { class: 'kv-teile' }, h('div', {}, quelle, art, unten, bild), h('div', {}, h('ul', { class: 'kv-liste' }, kv.gruppen.map((l, i) => h('li', {}, h('i', { class: `g${i % 6}` }), h('span', {}, `Gruppe ${i + 1}: ${l.length} ${l.length === 1 ? 'Feld' : 'Felder'} `, h('b', {}, terme(l))), knopf('weg', `Gruppe ${i + 1} löschen`, () => anders(() => { kv.gruppen.splice(i, 1); }), { nurSymbol: true, klasse: 'still' })))), h('div', { class: 'bau' }, h('label', { class: 'feld' }, 'Vereinfachte Formel', formel), h('div', { class: 'zeile' }, ['¬', '∧', '∨'].map(ein))), loesung, kvMeldung ? h('ul', { class: 'kv-meldung' }, kvMeldung.map((x) => h('li', { class: x.ok ? 'gut' : 'schlecht' }, x.text))) : '')));
  }
  /*]*/

  return {
    holen: () => structuredClone(s),
    setzen(n) { s = { ...leer(), ...structuredClone(n) }; lauf = new M.Lauf(s); wahl.clear(); /*[l-kv*/ kvWahl = []; kvMeldung = null; if (!!s.kv?.auf !== (feld === 'kv')) zeigeFeld(s.kv?.auf ? 'kv' : feld); /*]*/ zeichnePalette(); hist.neu(); alles(); requestAnimationFrame(() => f.passe(kasten(s))); },
    weg() { clearInterval(takt); },
    zeigeStelle(id) { if (!s.teile.some((t) => t.id === id)) return; wahl = new Set([id]); alles(); requestAnimationFrame(() => f.passe(kasten(s))); },
  };
}
