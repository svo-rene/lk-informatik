// Oberfläche der Automaten-App: Zeichnen, Simulieren, Umwandeln, Grammatiken, reguläre Ausdrücke.
import { h, knopf, menue, dialog, melde, verlauf as schritteVerlauf, flaeche, verzoegert, eingabe } from '../../js/kern.js';
import * as M from './modell.js';
import { inhalt, kasten, automatBild, baumBild } from './zeichnen.js';
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/

const leerAutomat = () => ({ typ: 'DEA', zustaende: [], kanten: [], boden: '#', akz: 'end', wort: '' });
const leer = () => ({ bereich: 'automat', automat: leerAutomat(), grammatik: '', gwort: '', regex: '', rworte: '' });
const HILFE = { DEA: 'a, b', NEA: 'a, b oder ε', MOORE: 'a, b', MEALY: 'a:1; b:0', DKA: 'a,#:A#', NKA: 'a,#:A#', TM: '1:0,R; 0:0,L' };
const ERKLAERT = { DEA: 'Mehrere Zeichen mit Komma trennen.', NEA: 'Mehrere Zeichen mit Komma trennen, ε steht für das leere Wort.', MOORE: 'Die Ausgabe steht am Zustand.', MEALY: 'Eingabe:Ausgabe, mehrere mit Semikolon trennen.', DKA: 'Zeichen,Kellerspitze:neue Spitze, das oberste Zeichen steht links. a,#:A# legt A auf #.', NKA: 'Zeichen,Kellerspitze:neue Spitze, das oberste Zeichen steht links. a,#:A# legt A auf #.', TM: 'lesen:schreiben,Richtung mit R, L oder N. Das leere Feld ist □ (tippe _).' };

export default {
  leer,
  /*[beispiele*/ anfang: () => structuredClone(BEISPIELE[0].stand), /*]*/
  bild: (s) => (s.bereich === 'grammatik' ? `<pre>${s.grammatik.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>` : s.bereich === 'regex' ? `<pre>${(s.regex || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>` : automatBild(s.automat)),
  /*[pruefen*/ pruefe: (s, spec) => M.pruefe(s, spec), /*]*/
  mount,
};

function mount(el, ctx) {
  let s = leer(), wahl = {}, werkzeug = 'zeiger', lauf = null, takt = null;
  const geaendert = () => ctx.geaendert();
  const app = h('div', { class: 'app automaten' });
  el.append(app);
  const tabs = Object.entries({ automat: 'Automat', /*[a-gram*/ grammatik: 'Grammatik', /*]*/ /*[a-regex*/ regex: 'Regulärer Ausdruck' /*]*/ }).map(([k, t]) => h('button', { type: 'button', role: 'tab', 'data-b': k, onclick: () => { s.bereich = k; geaendert(); zeigeBereich(); } }, t));
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [
    /*[beispiele*/ { titel: 'Beispiele' }, ...BEISPIELE.map((b) => [null, b.titel, () => { uebernimm(structuredClone({ ...s, ...b.stand })); }]), '-', /*]*/
    /*[oeffnen*/ ['oeffnen', 'Öffnen, auch von FLACI', ctx.dateiOeffnen], /*]*/ ['laden', 'Speichern', ctx.dateiSpeichern],
  ]), { klasse: 'still weit', titel: 'Datei' });
  app.append(h('div', { class: 'reiter', role: 'tablist' }, tabs, datei));
  const bereich = h('div', { class: 'app', style: 'flex:1;height:auto' });
  app.append(bereich);
  function uebernimm(neu) { s = neu; wahl = {}; geaendert(); zeigeBereich(); hist.merke(); passe(); }
  function zeigeBereich() {
    if (!tabs.some((t) => t.dataset.b === s.bereich)) s.bereich = 'automat';
    for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.b === s.bereich));
    halt();
    bereich.replaceChildren(...{ automat: () => automatTeile, /*[a-gram*/ grammatik: grammatikTeile, /*]*/ /*[a-regex*/ regex: regexTeile /*]*/ }[s.bereich]());
    if (s.bereich === 'automat') { typwahl.value = s.automat.typ; wort.value = s.automat.wort ?? ''; zeichne(); }
  }

  // ================================================================ Automat
  const A = () => s.automat;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'zeichnung'); svg.setAttribute('tabindex', '0'); svg.setAttribute('aria-label', 'Zeichenfläche');
  const f = flaeche(svg);
  const typwahl = h('select', { 'aria-label': 'Art des Automaten', onchange: () => wechsleTyp(typwahl.value) }, Object.entries(M.TYPEN).map(([k, t]) => h('option', { value: k, title: t }, { DKA: 'DKA (Keller)', NKA: 'NKA (Keller)', TM: 'Turingmaschine', MEALY: 'Mealy', MOORE: 'Moore' }[k] ?? k)));
  const wkz = [['zeiger', 'Auswählen und verschieben'], ['plus', 'Zustand setzen'], ['kabel', 'Übergang ziehen']].map(([k, t]) => knopf(k, t, () => setzeWerkzeug(k), { nurSymbol: true, 'aria-pressed': 'false' }));
  const setzeWerkzeug = (k) => { werkzeug = k; wkz.forEach((b, i) => b.setAttribute('aria-pressed', String(['zeiger', 'plus', 'kabel'][i] === k))); svg.style.cursor = k === 'plus' ? 'copy' : k === 'kabel' ? 'crosshair' : 'default'; };
  const undo = knopf('undo', 'Rückgängig', () => hist.undo(), { nurSymbol: true }), redo = knopf('redo', 'Wiederholen', () => hist.redo(), { nurSymbol: true });
  const wandel = knopf(null, /*[a-wandel*/ true ? 'Umwandeln' : /*]*/ 'Bearbeiten', () => menue(wandel, wandlungen()));
  const auswahl = h('div', { class: 'auswahlleiste', hidden: true });
  const platz = h('div', { class: 'platz' }, svg);
  const leerInfo = h('div', { class: 'leerhinweis' }, h('p', {}, 'Tippe doppelt auf die Fläche, um einen Zustand zu setzen. Einen Übergang ziehst du am blauen Pfeil eines ausgewählten Zustands.'));
  platz.append(leerInfo, auswahl); // über der Zeichnung, damit sie beim Auswählen nicht springt
  const unten = h('div', { class: 'unten' });
  const automatTeile = [h('div', { class: 'leiste' }, typwahl, h('hr'), wkz, h('hr'), undo, redo, knopf('einpassen', 'Alles zeigen', () => passe(), { nurSymbol: true }), h('hr'), wandel, /*[a-tab*/ knopf('tabelle', 'Tabelle', zeigeTabelle, { klasse: 'still eng', titel: 'Tabelle' }) /*]*/), platz, unten];
  const hist = schritteVerlauf(() => s.automat, (a) => { s.automat = a; wahl = {}; halt(); geaendert(); typwahl.value = a.typ; zeichne(); }, (v) => { undo.disabled = !v.kannUndo; redo.disabled = !v.kannRedo; });
  const passe = () => requestAnimationFrame(() => f.passe(kasten(A())));

  function wechsleTyp(t) {
    const a = A(), alt = a.typ, gruppe = (x) => ({ DEA: 1, NEA: 1, MOORE: 1, DKA: 2, NKA: 2 }[x] ?? x);
    a.typ = t;
    if (gruppe(alt) !== gruppe(t) && a.kanten.length) melde('Die Beschriftungen sehen bei dieser Automatenart anders aus. Tippe auf einen Übergang, um sie zu ändern.');
    if (gruppe(alt) === 1 && gruppe(t) === 2) a.kanten.forEach((k) => { k.text = M.marken(alt, k.text).map((m) => `${m.l || 'ε'},ε:ε`).join('; '); });
    if (gruppe(alt) === 1 && t === 'MEALY') a.kanten.forEach((k) => { k.text = M.marken(alt, k.text).map((m) => `${m.l}:ε`).join('; '); });
    a.boden ||= '#'; halt(); fertig();
  }
  function fertig() { hist.merke(); geaendert(); zeichne(); }
  function zeichne(ziehen) {
    const st = lauf?.erg.schritte[lauf.i];
    svg.innerHTML = inhalt(A(), { aktiv: st?.aktiv, kanten: st?.kanten, wahl, ziehen });
    leerInfo.hidden = A().zustaende.length > 0;
    zeichneAuswahl(); zeichneLauf();
  }
  function zeichneAuswahl() {
    const key = JSON.stringify([wahl, A().typ, wahl.z && A().zustaende.find((z) => z.id === wahl.z)?.id]);
    if (auswahl.dataset.key === key) return;
    auswahl.dataset.key = key;
    const a = A(), z = a.zustaende.find((x) => x.id === wahl.z), k = a.kanten[wahl.k];
    auswahl.hidden = !z && !k;
    if (z) {
      const n = h('input', { type: 'text', value: z.name, id: 'z-name', oninput: () => { z.name = n.value; geaendert(); zeichne(); }, onchange: fertig });
      auswahl.replaceChildren(h('label', {}, 'Name', n), h('label', {}, h('input', { type: 'checkbox', checked: z.start, onchange: (e) => { for (const x of a.zustaende) x.start = false; z.start = e.target.checked; halt(); fertig(); } }), 'Start'), ...(['MEALY', 'MOORE'].includes(a.typ) ? [] : [h('label', {}, h('input', { type: 'checkbox', checked: z.end, onchange: (e) => { z.end = e.target.checked; halt(); fertig(); } }), 'Endzustand')]),
        ...(a.typ === 'MOORE' ? [h('label', {}, 'Ausgabe', h('input', { type: 'text', value: z.aus ?? '', oninput: (e) => { z.aus = e.target.value; geaendert(); zeichne(); }, onchange: fertig }))] : []), knopf('weg', 'Löschen', loesche, { klasse: 'still gefahr' }));
    } else if (k) {
      const t = h('input', { type: 'text', class: 'lang', value: k.text, id: 'k-text', placeholder: HILFE[a.typ], autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: () => { k.text = t.value; halt(); geaendert(); zeichne(); }, onchange: () => { t.value = k.text = M.huebsch(a.typ, k.text); fertig(); }, onkeydown: (e) => { if (e.key === 'Enter') { t.blur(); wahl = {}; zeichne(); svg.focus(); } } });
      const ein = (x) => () => { t.setRangeText(x, t.selectionStart, t.selectionEnd, 'end'); t.focus(); t.dispatchEvent(new Event('input')); };
      auswahl.replaceChildren(h('label', {}, `${M.nameVon(a, k.von)} → ${M.nameVon(a, k.nach)}`, t), ['NEA', 'DKA', 'NKA', 'MEALY'].includes(a.typ) ? knopf(null, 'ε', ein('ε'), { klasse: 'still' }) : a.typ === 'TM' ? knopf(null, '□', ein('□'), { klasse: 'still' }) : '', knopf('weg', 'Löschen', loesche, { klasse: 'still gefahr' }), h('span', { style: 'color:var(--ink2)' }, ERKLAERT[a.typ]));
    } else auswahl.replaceChildren();
  }
  function loesche() {
    const a = A();
    if (wahl.z) { a.zustaende = a.zustaende.filter((z) => z.id !== wahl.z); a.kanten = a.kanten.filter((k) => k.von !== wahl.z && k.nach !== wahl.z); } else if (wahl.k !== undefined) a.kanten.splice(wahl.k, 1); else return;
    wahl = {}; halt(); fertig();
  }
  const neuerZustand = (p) => { const a = A(), z = { id: M.neueId(a.zustaende, 'z'), name: M.freierName(a), x: Math.round(p.x / 10) * 10, y: Math.round(p.y / 10) * 10, start: !a.zustaende.length, end: false, aus: '' }; a.zustaende.push(z); wahl = { z: z.id }; halt(); fertig(); };
  const neueKante = (von, nach) => { const a = A(); let i = a.kanten.findIndex((k) => k.von === von && k.nach === nach); if (i < 0) { a.kanten.push({ von, nach, text: '' }); i = a.kanten.length - 1; } wahl = { k: i }; halt(); fertig(); requestAnimationFrame(() => auswahl.querySelector('#k-text')?.focus()); };
  const bei = (p) => A().zustaende.find((z) => Math.hypot(z.x - p.x, z.y - p.y) < 34);

  let griff = null, letzterTipp = 0;
  svg.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || f.zweiFinger) return;
    if (document.activeElement !== svg) { document.activeElement?.blur?.(); svg.focus({ preventScroll: true }); }
    const p = f.punkt(e), t = e.target.closest('[data-griff],[data-z],[data-k]'), z = t?.dataset.griff ?? t?.dataset.z ?? bei(p)?.id;
    svg.setPointerCapture(e.pointerId);
    if (t?.dataset.griff || (werkzeug === 'kabel' && z)) { griff = { art: 'kante', von: z, start: [e.clientX, e.clientY] }; return; }
    if (z) { const q = A().zustaende.find((x) => x.id === z); griff = { art: 'zustand', z: q, dx: q.x - p.x, dy: q.y - p.y, start: [e.clientX, e.clientY], bewegt: false }; return; }
    if (t?.dataset.k) { wahl = { k: +t.dataset.k }; zeichne(); griff = null; if (e.pointerType === 'mouse') requestAnimationFrame(() => auswahl.querySelector('#k-text')?.focus()); return; }
    if (werkzeug === 'plus') { neuerZustand(p); return; }
    if (e.timeStamp - letzterTipp < 350) { letzterTipp = 0; neuerZustand(p); return; }
    letzterTipp = e.timeStamp;
    griff = { art: 'flaeche', x: e.clientX, y: e.clientY };
    if (wahl.z || wahl.k !== undefined) { wahl = {}; zeichne(); }
  });
  svg.addEventListener('zweifinger', () => { griff = null; zeichne(); });
  svg.addEventListener('pointermove', (e) => {
    if (!griff) return;
    const p = f.punkt(e);
    if (griff.art === 'flaeche') { f.schiebe(e.clientX - griff.x, e.clientY - griff.y); griff.x = e.clientX; griff.y = e.clientY; return; }
    if (Math.hypot(e.clientX - griff.start[0], e.clientY - griff.start[1]) > 4) griff.bewegt = true;
    if (!griff.bewegt) return;
    if (griff.art === 'zustand') { griff.z.x = Math.round((p.x + griff.dx) / 10) * 10; griff.z.y = Math.round((p.y + griff.dy) / 10) * 10; zeichne(); } else { const v = A().zustaende.find((z) => z.id === griff.von); zeichne([v.x, v.y, p.x, p.y]); }
  });
  svg.addEventListener('pointerup', (e) => {
    const g = griff; griff = null;
    if (!g || g.art === 'flaeche') return;
    if (g.art === 'zustand') { if (g.bewegt) fertig(); else if (kanteVon && kanteVon !== g.z.id) { neueKante(kanteVon, g.z.id); kanteVon = null; } else { wahl = { z: g.z.id }; zeichne(); } return; }
    const ziel = bei(f.punkt(e));
    if (!g.bewegt && werkzeug === 'kabel') { if (kanteVon) { neueKante(kanteVon, g.von); kanteVon = null; } else { kanteVon = g.von; wahl = { z: g.von }; zeichne(); melde('Tippe jetzt auf den Zielzustand (oder noch einmal auf denselben für eine Schleife).'); } return; }
    kanteVon = null;
    if (ziel) neueKante(g.von, ziel.id); else if (g.bewegt) zeichne(); else neueKante(g.von, g.von);
  });
  let kanteVon = null;
  svg.addEventListener('pointercancel', () => { griff = null; });
  svg.addEventListener('keydown', (e) => {
    if (e.key === 'Delete' || e.key === 'Backspace') { loesche(); e.preventDefault(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { if (e.shiftKey) hist.redo(); else hist.undo(); e.preventDefault(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { hist.redo(); e.preventDefault(); } else if (e.key === 'Escape') { wahl = {}; kanteVon = null; setzeWerkzeug('zeiger'); zeichne(); }
  });

  // ---------------------------------------------------------------- Simulation
  const wort = h('input', { type: 'text', class: 'schmal mono', id: 'a-wort', placeholder: 'leeres Wort', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: () => { A().wort = wort.value; halt(); geaendert(); }, onkeydown: (e) => { /*[a-sim*/ if (e.key === 'Enter') spring(Infinity); /*]*/ } });
  /*[a-sim*/ const kn = { anfang: knopf('anfang', 'Zum Anfang', () => { starte(); if (lauf) { lauf.i = 0; zeichne(); } }, { nurSymbol: true }), zurueck: knopf('zurueck', 'Schritt zurück', () => spring(-1), { nurSymbol: true }), play: knopf('play', 'Abspielen', spiele, { klasse: 'haupt' }), vor: knopf('vor', 'Schritt vor', () => spring(1), { nurSymbol: true }) }; /*]*/
  const laufAus = h('div', { class: 'simu' }), problem = h('ul', { class: 'liste-meldung' });
  unten.append(/*[a-sim*/ h('div', { class: 'zeile' }, h('label', { class: 'zeile', style: 'font-weight:600;font-size:14px;flex-wrap:nowrap' }, 'Wort', wort), kn.anfang, kn.zurueck, kn.play, kn.vor, knopf('liste', 'Viele Wörter', vieleWoerter, { klasse: 'still eng', titel: 'Viele Wörter' })), /*]*/ laufAus, problem);
  function halt() { clearInterval(takt); takt = null; lauf = null; /*[a-sim*/ kn.play.lastChild.textContent = 'Abspielen'; /*]*/ if (s.bereich === 'automat') { const st = svg.innerHTML && A(); if (st) { svg.innerHTML = inhalt(A(), { wahl }); zeichneLauf(); } } }
  /*[a-sim*/ function starte() { if (lauf) return true; if (!A().zustaende.length) { melde('Zeichne zuerst einen Automaten.'); return false; } lauf = { erg: M.simuliere(A(), wort.value), i: 0 }; if (!lauf.erg.schritte.length) { melde(lauf.erg.grund, 'schlecht'); lauf = null; return false; } return true; }
  function spring(d) { clearInterval(takt); takt = null; kn.play.lastChild.textContent = 'Abspielen'; if (!lauf) { if (!starte()) return; if (d === 1) { zeichne(); return; } } lauf.i = Math.max(0, Math.min(lauf.erg.schritte.length - 1, lauf.i + d)); zeichne(); }
  function spiele() {
    if (takt) { clearInterval(takt); takt = null; kn.play.lastChild.textContent = 'Abspielen'; return; }
    if (!starte()) return;
    if (lauf.i >= lauf.erg.schritte.length - 1) lauf.i = 0;
    zeichne();
    kn.play.lastChild.textContent = 'Anhalten';
    takt = setInterval(() => { if (!lauf || lauf.i >= lauf.erg.schritte.length - 1) { clearInterval(takt); takt = null; kn.play.lastChild.textContent = 'Abspielen'; return; } lauf.i++; zeichne(); }, lauf.erg.schritte.length > 40 ? 180 : 650);
  } /*]*/
  function zeichneLauf() {
    const a = A();
    /*[a-hinweise*/ problem.replaceChildren(...M.pruefeAufbau(a).slice(0, 4).map((x) => h('li', { class: x.art === 'fehler' ? 'achtung' : '' }, x.text))); /*]*/
    problem.style.marginTop = problem.children.length ? '8px' : '0';
    if (!lauf) { laufAus.replaceChildren(); return; }
    const { erg, i } = lauf, st = erg.schritte[i], w = [...(a.wort ?? '')], ende = i === erg.schritte.length - 1;
    const zellen = st.band ? st.band.map((c, j) => h('span', { class: j === st.kopf ? 'hier' : '' }, c === M.LEER ? ' ' : c)) : w.map((c, j) => h('span', { class: j < st.pos ? 'weg' : j === st.pos ? 'hier' : '' }, c));
    laufAus.replaceChildren(h('div', { class: 'band-zellen', 'aria-label': st.band ? 'Band' : 'Eingabe' }, zellen.length ? zellen : h('span', {}, 'ε')),
      st.keller !== undefined ? h('span', {}, h('b', {}, 'Keller '), h('span', { class: 'wert' }, st.keller || 'leer')) : '', st.aus !== undefined ? h('span', {}, h('b', {}, 'Ausgabe '), h('span', { class: 'wert' }, st.aus || 'ε')) : '',
      h('span', {}, `Schritt ${i} von ${erg.schritte.length - 1}`), ende ? h('span', { class: 'urteil ' + (erg.ok ? 'gut' : 'schlecht') }, `${['MEALY', 'MOORE'].includes(a.typ) && erg.ok ? '' : erg.ok ? 'Akzeptiert. ' : 'Abgelehnt. '}${erg.grund}`) : '');
    laufAus.querySelector('.hier')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  /*[a-sim*/ function vieleWoerter() {
    const t = h('textarea', { rows: 8, class: 'mono', id: 'a-worte', placeholder: 'ab\naab\nε', autocapitalize: 'off', spellcheck: 'false', value: s.worte ?? '', oninput: rechne }), aus = h('div', { class: 'rollt' });
    function rechne() { s.worte = t.value; geaendert(); const l = t.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 200); aus.replaceChildren(l.length ? h('table', { class: 'tab' }, h('tbody', {}, l.map((w) => { const r = M.simuliere(A(), w === 'ε' ? '' : w); return h('tr', {}, h('td', { class: 'links mono' }, w), h('td', { class: 'links' }, h('span', { class: 'urteil ' + (r.ok ? 'gut' : 'schlecht') }, r.ausgabe !== undefined ? `Ausgabe ${r.ausgabe || 'ε'}` : r.ok ? 'akzeptiert' : 'abgelehnt'))); }))) : ''); }
    rechne();
    dialog('Viele Wörter testen', h('div', { class: 'spalten', style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px' }, h('label', { class: 'feld' }, 'Ein Wort je Zeile', t), aus), [['ok', 'Fertig']], { breit: true });
  } /*]*/

  // ---------------------------------------------------------------- Tabelle und Umwandlungen
  function tabelleEl(kopf, zeilen) { return h('div', { class: 'rollt' }, h('table', { class: 'tab' }, h('thead', {}, h('tr', {}, kopf.map((k) => h('th', {}, k)))), h('tbody', {}, zeilen.map((z) => h('tr', {}, z.map((x) => h('td', {}, x))))))); }
  /*[a-tab*/ function zeigeTabelle() {
    const a = A(), u = M.uebergaenge(a);
    if (!a.zustaende.length) { melde('Es gibt noch keinen Automaten.'); return; }
    const n = (z) => (z.start ? '→ ' : '') + z.name + (z.end ? ' *' : '');
    let inh;
    if (['DEA', 'NEA', 'MOORE', 'MEALY'].includes(a.typ)) { const al = M.alphabet(a); if (u.some((x) => x.l === '')) al.push(''); inh = tabelleEl(['Zustand', ...al.map((c) => c || 'ε'), ...(a.typ === 'MOORE' ? ['Ausgabe'] : [])], a.zustaende.map((z) => [n(z), ...al.map((c) => { const zi = u.filter((x) => x.von === z.id && x.l === c); const l = zi.map((x) => M.nameVon(a, x.nach) + (a.typ === 'MEALY' ? ' / ' + (x.aus || 'ε') : '')); return a.typ === 'NEA' ? (l.length ? `{${l.join(', ')}}` : '∅') : l.join(', ') || '–'; }), ...(a.typ === 'MOORE' ? [z.aus || 'ε'] : [])])); } else if (a.typ === 'TM') inh = tabelleEl(['Zustand', 'liest', 'schreibt', 'Richtung', 'neuer Zustand'], u.map((x) => [n(a.zustaende.find((z) => z.id === x.von)), x.l, x.s, x.r, M.nameVon(a, x.nach)]));
    else inh = tabelleEl(['Zustand', 'Eingabe', 'Kellerspitze', 'neuer Zustand', 'neue Spitze'], u.map((x) => [n(a.zustaende.find((z) => z.id === x.von)), x.l || 'ε', x.k || 'ε', M.nameVon(a, x.nach), x.s || 'ε']));
    dialog('Übergangstabelle', h('div', {}, inh, h('p', { class: 'hilfe', style: 'margin-top:10px' }, '→ Startzustand, * Endzustand')), [['ok', 'Fertig']], { breit: true });
  } /*]*/
  const ersetze = (a, text) => { s.automat = { ...leerAutomat(), ...a, wort: A().wort ?? '' }; wahl = {}; typwahl.value = a.typ; halt(); fertig(); passe(); if (text) melde(text, '', ['Rückgängig', () => hist.undo()]); };
  function wandlungen() {
    const a = A();
    /*[a-wandel*/ const ea = a.typ === 'DEA' || a.typ === 'NEA', ok = ea && M.startVon(a) && a.zustaende.length, sperre = { disabled: !ok }, bau = (f) => () => { if (M.pruefeAufbau(a).some((x) => x.art === 'fehler')) { melde('Behebe zuerst die Fehler, die unten stehen.', 'schlecht'); return; } try { f(); } catch (e) { melde(e.message, 'schlecht'); } }; /*]*/
    return [
      /*[a-wandel*/ { titel: 'Endlicher Automat' },
      [null, 'NEA in DEA umwandeln', bau(async () => { const r = M.neaZuDea(a); ersetze(r.automat); await dialog('Potenzmengenkonstruktion', h('div', {}, h('p', {}, 'Jeder Zustand des DEA steht für die Menge der Zustände, in denen der NEA gleichzeitig sein kann.'), tabelleEl(['Zustand', ...r.alphabet], r.tabelle.map((z) => [(z.start ? '→ ' : '') + z.name + (z.end ? ' *' : ''), ...r.alphabet.map((c) => z.ziele[c])]))), [['ok', 'Fertig']], { breit: true }); }), sperre],
      [null, 'Minimieren', bau(() => { const r = M.minimiere(a); ersetze(r.automat, r.zusammen.length ? `Zusammengelegt: ${r.zusammen.map((g) => g.join(' und ')).join('; ')}.` : 'Es gibt keine gleichwertigen Zustände, der Automat war schon minimal.'); }), sperre],
      [null, 'Vervollständigen (Fangzustand)', bau(() => { const r = M.vervollstaendige(a); if (r.ergaenzt) ersetze(r.automat, `${r.ergaenzt} Übergänge ergänzt.`); else melde('Der Automat ist schon vollständig.'); }), sperre],
      [null, 'ε-Übergänge entfernen', bau(() => ersetze(M.ohneEps(a), 'ε-Übergänge entfernt.')), sperre],
      /*[a-regex*/ [null, 'In regulären Ausdruck', bau(() => { s.regex = M.zuRegex(a); s.bereich = 'regex'; geaendert(); zeigeBereich(); }), sperre], /*]*/
      /*[a-gram*/ [null, 'In Grammatik', bau(() => { const r = M.automatZuGrammatik(a); s.grammatik = r.text; s.bereich = 'grammatik'; geaendert(); zeigeBereich(); melde(r.zuordnung.join(', ')); }), sperre], /*]*/
      [null, 'Mit regulärem Ausdruck vergleichen', bau(async () => { const r = await eingabe('Vergleichen', 'Regulärer Ausdruck', s.regex); if (r === null) return; vergleiche(r); }), sperre], '-', /*]*/
      ['einpassen', 'Zustände neu anordnen', () => { M.anordnen(a); fertig(); passe(); }], ['weg', 'Alles löschen', () => ersetze({ ...leerAutomat(), typ: a.typ }, 'Gelöscht.')],
    ];
  }
  /*[a-wandel*/ function vergleiche(r) { try { const v = M.vergleiche(A(), M.regexZuNea(r)); dialog(v.gleich ? 'Gleichwertig' : 'Nicht gleichwertig', v.gleich ? 'Automat und Ausdruck beschreiben dieselbe Sprache.' : `Das kürzeste Wort mit einem Unterschied ist ${M.zeigeWort(v.wort)}: Der Automat ${v.a ? 'akzeptiert' : 'verwirft'} es, der Ausdruck ${v.b ? 'enthält' : 'enthält'} es ${v.b ? '' : 'nicht'}.`.replace(' .', '.')); } catch (e) { melde(e.message, 'schlecht'); } } /*]*/

  // ================================================================ Grammatik
  /*[a-gram*/ function grammatikTeile() {
    const t = h('textarea', { class: 'mono', rows: 9, id: 'g-text', value: s.grammatik, placeholder: 'S -> aSb | ε', spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'Regeln', oninput: () => { s.grammatik = t.value; geaendert(); spaeter(); } });
    const w = h('input', { type: 'text', class: 'mono', id: 'g-wort', value: s.gwort, placeholder: 'leeres Wort', spellcheck: 'false', autocapitalize: 'off', oninput: () => { s.gwort = w.value; geaendert(); spaeter(); } });
    const art = h('div'), meld = h('ul', { class: 'liste-meldung', style: 'margin:10px 0' }), beisp = h('div', { class: 'worte' }), beispKopf = h('h3', {}, 'Die kürzesten Wörter der Sprache'), abl = h('div'), mehr = h('div');
    /*[a-wandel*/ const mach = (f) => () => { try { f(M.lieseGrammatik(s.grammatik)); } catch (e) { melde(e.message, 'schlecht'); } }; /*]*/
    /*[a-wandel*/ const zumAutomaten = (a) => { s.bereich = 'automat'; zeigeBereich(); ersetze(a, 'Automat erzeugt.'); }; /*]*/
    function rechne() {
      const g = M.lieseGrammatik(s.grammatik), c = g.fehler.some((x) => !x.hinweis) ? null : M.chomsky(g);
      meld.replaceChildren(...g.fehler.map((x) => h('li', { class: x.hinweis ? '' : 'achtung' }, x.text)));
      if (!c) { art.replaceChildren(h('p', { class: 'hilfe' }, 'Schreibe Regeln auf, zum Beispiel S -> aSb | ab. Großbuchstaben und <Namen> sind Nichtterminale, das erste ist das Startsymbol.')); beisp.replaceChildren(); beispKopf.hidden = true; abl.replaceChildren(); return; }
      /*[a-typ*/ art.replaceChildren(h('div', { class: 'typ' }, h('b', {}, c.typ), h('div', {}, h('strong', {}, `Typ ${c.typ}, ${c.name}`), c.grund))); /*]*/
      /*[a-ableiten*/ const l = M.beispielwoerter(g); beispKopf.hidden = false;
      beisp.replaceChildren(...(l.length ? l.map((x) => h('span', {}, x || 'ε')) : [h('span', {}, 'keine kurzen Wörter gefunden')]));
      const typ2 = c.typ >= 2, b = typ2 ? M.ableitungsbaum(g, s.gwort) : null, folge = typ2 ? b && M.linksableitung(b) : M.suche(g, s.gwort);
      abl.replaceChildren(h('p', {}, h('span', { class: 'urteil ' + (folge ? 'gut' : 'schlecht') }, folge ? `${M.zeigeWort(s.gwort)} gehört zur Sprache` : folge === undefined ? 'Zu viele Möglichkeiten, Suche abgebrochen' : `${M.zeigeWort(s.gwort)} gehört nicht zur Sprache`)),
        folge ? h('div', { class: 'ableitung' }, folge.map((form, i) => [i ? ' ' : '', h('span', {}, i ? '⇒ ' : '', form.map((x) => (x.nt ? h('b', {}, x.s) : x.s)))])) : '', b ? h('div', { class: 'baum rollt', html: baumBild(b) }) : ''); /*]*/
    }
    const spaeter = verzoegert(rechne, 180);
    setTimeout(rechne);
    return [h('div', { class: 'blatt' }, h('div', { class: 'spalten' },
      h('div', {}, h('h3', {}, 'Regeln'), t, meld, art, /*[a-wandel*/ h('h3', {}, 'Umwandeln'), h('div', { class: 'knopfreihe' }, knopf(null, 'In NEA (Typ 3)', mach((g) => zumAutomaten(M.grammatikZuNea(g)))), knopf(null, 'In Kellerautomat', mach((g) => zumAutomaten(M.grammatikZuKeller(g)))), knopf(null, 'Chomsky-Normalform', mach((g) => { const r = M.cnf(g); mehr.replaceChildren(...(r.schritte.length ? r.schritte : [{ titel: 'Die Grammatik ist schon in Normalform', text: r.text }]).map((x, i) => h('div', {}, h('h3', {}, r.schritte.length ? `${i + 1}. ${x.titel}` : x.titel), h('pre', { class: 'formel' }, x.text)))); mehr.scrollIntoView({ block: 'nearest' }); }))), /*]*/ mehr),
      /*[a-ableiten*/ h('div', {}, h('h3', {}, 'Wort ableiten'), w, abl, beispKopf, beisp) /*]*/))];
  } /*]*/

  // ================================================================ Regulärer Ausdruck
  /*[a-regex*/ function regexTeile() {
    const r = h('input', { type: 'text', class: 'mono', id: 'r-text', value: s.regex, placeholder: '(a|b)*abb', spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'Regulärer Ausdruck', oninput: () => { s.regex = r.value; geaendert(); rechne(); } });
    const w = h('textarea', { class: 'mono', rows: 6, id: 'r-worte', value: s.rworte, placeholder: 'abb\naabb\nab', spellcheck: 'false', autocapitalize: 'off', oninput: () => { s.rworte = w.value; geaendert(); rechne(); } });
    const meld = h('div', { style: 'margin:10px 0' }), aus = h('div', { class: 'worte' }), bsp = h('div', { class: 'worte' }), bspTeil = h('div', { style: 'margin-bottom:26px', hidden: true }, h('h3', {}, 'Die kürzesten passenden Wörter'), bsp);
    /*[a-wandel*/ const zumAutomaten = (o) => () => { try { const a = M.regexZuNea(s.regex, o); s.bereich = 'automat'; zeigeBereich(); ersetze(a, 'Automat erzeugt.'); } catch (e) { melde(e.message, 'schlecht'); } }; /*]*/
    function rechne() {
      let n; bspTeil.hidden = true;
      try { n = M.regexZuNea(s.regex); meld.replaceChildren(); } catch (e) { meld.replaceChildren(h('span', { class: 'urteil schlecht' }, e.message)); aus.replaceChildren(); bsp.replaceChildren(); return; }
      /*[a-sim*/ aus.replaceChildren(...s.rworte.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => { const ok = M.akzeptiert(n, x === 'ε' ? '' : x); return h('span', { class: ok ? 'gut' : 'schlecht' }, `${x} ${ok ? 'passt' : 'passt nicht'}`); })); /*]*/
      /*[a-ableiten*/ bsp.replaceChildren(...M.beispielwoerter(M.lieseGrammatik(M.automatZuGrammatik(M.minimiere(n).automat).text)).map((x) => h('span', {}, x || 'ε'))); bspTeil.hidden = !s.regex.trim() || !bsp.childElementCount; /*]*/
    }
    setTimeout(rechne);
    return [h('div', { class: 'blatt' }, h('h3', {}, 'Ausdruck'), r, meld, /*[a-wandel*/ h('div', { class: 'knopfreihe' }, knopf(null, 'In NEA nach Thompson', zumAutomaten({})), knopf(null, 'In kompakten NEA', zumAutomaten({ kompakt: true })), knopf(null, 'Mit dem Automaten vergleichen', () => (M.startVon(A()) && ['DEA', 'NEA'].includes(A().typ) ? vergleiche(s.regex) : melde('Dafür brauchst du im Bereich „Automat“ einen DEA oder NEA.')))), /*]*/
      h('div', { class: 'spalten' }, /*[a-sim*/ h('div', {}, h('h3', {}, 'Wörter testen'), w, h('div', { style: 'height:10px' }), aus), /*]*/ h('div', {}, bspTeil, h('h3', { style: 'margin-top:0' }, 'Schreibweise'), h('table', { class: 'tab' }, h('tbody', {}, [['a|b', 'a oder b'], ['a*', 'beliebig oft, auch gar nicht'], ['a+', 'mindestens einmal'], ['a?', 'einmal oder gar nicht'], ['[a-c]', 'eines der Zeichen a bis c'], ['(ab)*', 'Klammern fassen zusammen'], ['\\*', 'das Zeichen * selbst']].map(([a, b]) => h('tr', {}, h('td', { class: 'mono' }, a), h('td', { class: 'links' }, b))))))))];
  } /*]*/

  setzeWerkzeug('zeiger');
  return {
    holen: () => structuredClone(s),
    setzen(n) { s = { ...leer(), ...structuredClone(n) }; s.automat = { ...leerAutomat(), ...s.automat }; wahl = {}; lauf = null; hist.neu(); zeigeBereich(); passe(); },
    weg() { clearInterval(takt); },
  };
}
