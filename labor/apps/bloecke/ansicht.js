// Oberfläche der Blockprogrammierung: Blöcke ziehen oder antippen, Programm laufen lassen, Welt und Figuren bearbeiten.
import { h, knopf, menue, dialog, melde, verlauf, eingabe, frage, schalterreihe, speicher, esc } from '../../js/kern.js';
import * as M from './modell.js';
import * as Z from './zeichnen.js';
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/

const TEMPO = [[700, 'langsam'], [260, 'mittel'], [60, 'schnell'], [0, 'sofort']];
export default { leer: M.leer, /*[beispiele*/ anfang: () => M.voll(BEISPIELE[0].stand()), /*]*/ bild: (s) => { const v = M.voll(s); return `<div class="blockbild">${Z.startbild(v)}${Z.bloeckeFest(v)}</div>`; }, /*[pruefen*/ pruefe: (s, spec) => M.pruefe(s, spec), /*]*/ mount };

function mount(el, ctx) {
  let s = M.voll({}), wahl = null, sicht = 'bloecke', gruppe = 'beweg', lauf = null, uhr = 0, pause = false, laeuft = false, tempo = speicher.lies('bloecke.tempo', 260), werkzeug = null, winkel = 0, letzter = null, ablage = null, fragt = null, rahmen, eben = null;
  const pfade = new Map(), hist = verlauf(() => s, (n) => { s = n; wahl = null; halt(); ctx.geaendert(); alles(); }, (v) => { undo.disabled = !v.kannUndo; redo.disabled = !v.kannRedo; });
  const start = knopf('play', 'Start', () => (laeuft && !pause ? halt(true) : los(false)), { klasse: 'haupt', titel: 'Programm starten' }), schritt = knopf('vor', 'Einen Schritt', () => los(true), { nurSymbol: true }), zurueck = knopf('anfang', 'Zurück auf Anfang', () => { halt(); zeigeWelt(); }, { nurSymbol: true });
  const tempoWahl = h('select', { 'aria-label': 'Tempo', onchange: () => { tempo = +tempoWahl.value; speicher.schreibe('bloecke.tempo', tempo); } }, TEMPO.map(([w, t]) => h('option', { value: w, selected: w === tempo }, t)));
  const undo = knopf('undo', 'Rückgängig', () => hist.undo(), { nurSymbol: true }), redo = knopf('redo', 'Wiederholen', () => hist.redo(), { nurSymbol: true });
  const ansichten = schalterreihe([['bloecke', 'Blöcke'], /*[b-strukto*/ ['nsd', 'Struktogramm'], /*]*/ /*[b-python*/ ['python', 'Python'], /*]*/].filter(Boolean), 'bloecke', (w) => { sicht = w; zeichneArbeit(); }, { name: 'Ansicht' });
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [
    /*[beispiele*/ { titel: 'Beispiele' }, ...BEISPIELE.map((b) => [null, b.titel, () => { uebernimm({ ...s, ...b.stand() }); melde(`„${b.titel}“ geöffnet.`, '', ['Rückgängig', () => hist.undo()]); }]), '-', /*]*/
    /*[oeffnen*/ ['oeffnen', 'Öffnen', ctx.dateiOeffnen], /*]*/ ['laden', 'Speichern', ctx.dateiSpeichern], '-',
    ['weg', 'Neu anfangen', () => { uebernimm({ ...M.leer(), welt: s.welt }); melde('Gelöscht.', '', ['Rückgängig', () => hist.undo()]); }],
  ]), { klasse: 'still weit', titel: 'Datei' });
  const palette = h('div', { class: 'blk-palette' }), kategorien = h('div', { class: 'blk-gruppen', role: 'group', 'aria-label': 'Arten von Blöcken' }), vorrat = h('div', { class: 'blk-vorrat' }), arbeit = h('div', { class: 'blk-arbeit', tabindex: 0, 'aria-label': 'Programm' }), marke = h('div', { class: 'blk-marke', hidden: true }), leiste = h('div', { class: 'blk-leiste', hidden: true }), blatt = h('div', { class: 'blatt', hidden: true });
  palette.append(kategorien, vorrat);
  const welten = schalterreihe(Object.entries(M.WELTEN), 'kaefer', (w) => { halt(); s.welt = w; wahl = null; gruppe = 'beweg'; fertig(); }, { name: 'Welt' }), buehne = h('div', { class: 'blk-buehne' }), meldung = h('div', { class: 'blk-meldung', role: 'status', hidden: true }), tasten = h('div', { class: 'blk-tasten', hidden: true }), unter = h('div', { class: 'blk-unter' }), ausgabe = h('div', { class: 'blk-ausgabe', 'aria-label': 'Ausgabe', hidden: true });
  const rechts = h('div', { class: 'blk-rechts' }, welten, buehne, meldung, tasten, ausgabe, unter);
  const mitte = h('div', { class: 'blk-mitte' }, palette, h('div', { class: 'blk-platz' }, arbeit, blatt, leiste), rechts);
  el.append(h('div', { class: 'app bloecke' }, h('div', { class: 'leiste' }, start, schritt, zurueck, tempoWahl, h('hr'), ansichten, undo, redo, datei), mitte)); document.body.append(marke);

  // ---------------------------------------------------------------- Grundlagen
  const sk = () => M.skripte(s), hol = (p) => p.split('.').reduce((o, k) => o?.[k], sk());
  function fertig() { if (lauf && !laeuft) { lauf = null; eben = null; sage(null); } hist.merke(); ctx.geaendert(); alles(); }
  function uebernimm(n) { halt(); s = M.voll(n); wahl = null; hist.merke(); ctx.geaendert(); alles(); }
  function alles() { welten.setze(s.welt); if (!laeuft) lauf = null; zeichnePalette(); zeichneArbeit(); zeigeWelt(); zeichneUnter(); }
  function zeichneArbeit() {
    const bl = sicht === 'bloecke'; arbeit.hidden = palette.hidden = !bl; blatt.hidden = bl; mitte.classList.toggle('lesen', !bl);
    if (!bl) { leiste.hidden = true;
      /*[b-strukto*/ if (sicht === 'nsd') blatt.innerHTML = Z.bloeckeStruktogramm(s) || '<p class="hilfe">Baue zuerst ein Programm. Hier erscheint es dann als Struktogramm.</p>'; /*]*/
      /*[b-python*/ if (sicht === 'python') { const p = M.bloeckeAlsPython(s); blatt.replaceChildren(p === null ? h('p', { class: 'hilfe' }, 'Für Spiele gibt es keine Übersetzung. Mit dem Käfer und der Schildkröte siehst du hier dein Programm in Python.') : h('div', {}, h('p', { class: 'hilfe' }, 'Dein Programm in Python. Jeder Block wird zu einer Zeile, was in einem Block steckt, ist eingerückt.'), h('pre', { class: 'blk-python' }, p), ctx.hat('python') && h('div', { class: 'knopfreihe' }, knopf('code', 'In der App Python öffnen', () => ctx.oeffne('python', { dateien: { 'main.py': p }, offen: 'main.py' }, 'Programm aus Blöcken'))))); } /*]*/
      return; }
    pfade.clear(); const oben = arbeit.scrollTop, links = arbeit.scrollLeft; arbeit.innerHTML = sk().map((x, i) => Z.skript(x, i, { stand: s, pfade })).join('') || '<p class="hilfe">Leg zuerst eine Figur an.</p>';
    if (sk().every((x) => !x.k.length)) arbeit.append(h('p', { class: 'hilfe blk-tipp' }, 'Zieh Blöcke von links hierher oder tippe sie an.')); arbeit.scrollTop = oben; arbeit.scrollLeft = links; markiere();
  }
  function markiere() {
    for (const e of arbeit.querySelectorAll('.gewaehlt, .aktiv, .fehlt')) e.classList.remove('gewaehlt', 'aktiv', 'fehlt');
    const an = (b, k) => { const p = pfade.get(b) ?? (sk().includes(b) ? String(sk().indexOf(b)) : null), e = p !== null && arbeit.querySelector(`[data-b="${p}"]`); if (e) e.classList.add(k); return e; };
    const e = wahl && an(wahl, 'gewaehlt'); leiste.hidden = !e; if (e) zeichneLeiste(); const a = eben && an(eben.b, eben.art); if (a && eben.art) a.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
  function zeichneLeiste() {
    const p = ort(wahl), hut = !p, start1 = hut && wahl.art === 'start';
    leiste.replaceChildren(...[!hut && p.liste && knopf('hoch', 'Nach oben', () => schiebe(-1), { nurSymbol: true }), !hut && p.liste && knopf('runter', 'Nach unten', () => schiebe(1), { nurSymbol: true }), !hut && knopf('kopie', 'Verdoppeln', verdopple, { nurSymbol: true }), hut && wahl.art === 'def' && knopf('stift', 'Block ändern', () => eigenerBlock(wahl), { nurSymbol: true }), !(start1 && sk().filter((x) => x.art === 'start').length < 2 && s.welt !== 'spiel') && knopf('weg', 'Löschen', loesche, { nurSymbol: true })].filter(Boolean)); leiste.hidden = !leiste.childElementCount;
  }
  /** Wo steckt ein Block? { liste, i } oder { feld, f }; null bei einem Hut */
  function ort(b) { const p = pfade.get(b); if (!p) return null; const t = p.split('.'), k = t.pop(), o = hol(t.join('.')); return Array.isArray(o) ? { liste: o, i: +k } : { feld: o, f: k }; }
  function nimmWeg(b) { const o = ort(b); if (!o) return; if (o.liste) o.liste.splice(o.i, 1); else o.feld[o.f] = ''; }
  function loesche() { if (!wahl) return; if (ort(wahl)) nimmWeg(wahl); else sk().splice(sk().indexOf(wahl), 1); wahl = null; fertig(); }
  function schiebe(d) { const o = ort(wahl); if (!o?.liste) return; const z = o.i + d; if (z < 0 || z >= o.liste.length) return; o.liste.splice(o.i, 1); o.liste.splice(z, 0, wahl); fertig(); }
  function verdopple() { const o = ort(wahl), n = structuredClone(wahl); if (o.liste) { o.liste.splice(o.i + 1, 0, n); wahl = n; fertig(); } else { ablage = n; melde('Kopiert. Mit Strg+V einfügen.'); } }
  /** Block ohne Ziehen einsetzen: hinter oder in den gewählten Block, Werte in das erste freie Feld */
  function setzeEin(b) {
    if (M.form(b) === 'befehl') {
      const o = wahl && ort(wahl); if (wahl?.k && M.BLOECKE[wahl.a]?.k && !wahl.k.length) wahl.k.push(b); else if (o?.liste) o.liste.splice(o.i + 1, 0, b); else (wahl?.art ? wahl : sk().find((x) => x.art === 'start') ?? sk()[0] ?? (sk().push({ art: 'start', k: [] }), sk()[0])).k.push(b);
    } else {
      const frei = (x) => { for (const f of M.felder(x, sk())) { const w = x.w?.[f.f]; if (M.istBlock(w)) { const r = frei(w); if (r) return r; } else if (M.passt(b, f.art)) return [x, f.f]; } return null; }, f = wahl && !wahl.art && frei(wahl);
      if (!f) { melde('Wähle zuerst einen Block aus, in den das hineinpasst, oder zieh es an seinen Platz.'); return; }
      (f[0].w ??= {})[f[1]] = b; ctx.geaendert(); hist.merke(); alles(); return;
    }
    wahl = b; fertig(); arbeit.querySelector('.gewaehlt')?.scrollIntoView({ block: 'nearest' });
  }

  // ---------------------------------------------------------------- Vorrat
  const gruppen = () => Object.keys(M.GRUPPEN).filter((g) => g === 'variablen' || g === 'eigene' || Object.values(M.BLOECKE).some((b) => b.g === g && (!b.welt || b.welt === s.welt)));
  function zeichnePalette() {
    if (!gruppen().includes(gruppe)) gruppe = 'beweg';
    kategorien.replaceChildren(...gruppen().map((g) => h('button', { type: 'button', class: 'g-' + g, 'aria-pressed': String(g === gruppe), onclick: () => { gruppe = g; zeichnePalette(); } }, h('i'), M.GRUPPEN[g])));
    const o = { fest: true, stand: s }, teil = (b) => { const e = h('div', { class: 'blk-teil', 'data-neu': JSON.stringify(b), tabindex: 0, role: 'button', html: Z.block(b, '', o) }); return e; }, l = [];
    if (gruppe === 'ablauf' && s.welt === 'spiel') for (const art of ['start', 'taste', 'klick']) { const x = { art, k: [], ...(art === 'taste' ? { w: { t: 'Leertaste' } } : {}) }; l.push(h('div', { class: 'blk-teil', 'data-hut': JSON.stringify(x), tabindex: 0, role: 'button', html: Z.skript(x, 0, o) })); }
    if (gruppe === 'variablen') l.push(knopf('plus', 'Neue Variable', neueVariable), ...s.variablen.map((n) => h('div', { class: 'blk-variable' }, teil({ a: 'var', n }), knopf('stift', `Variable ${n} ändern`, (e) => variableMenue(e.currentTarget, n), { nurSymbol: true }))));
    if (gruppe === 'eigene') l.push(knopf('plus', 'Neuer Block', () => eigenerBlock()), ...sk().filter((x) => x.art === 'def').map((x) => teil({ a: 'ruf', n: x.name, w: Object.fromEntries((x.p ?? []).map((_, i) => ['p' + i, '10'])) })), !sk().some((x) => x.art === 'def') && h('p', { class: 'hilfe' }, 'Fasse mehrere Blöcke zu einem eigenen Block zusammen, wenn du sie öfter brauchst.'));
    for (const [a, d] of Object.entries(M.BLOECKE)) if (d.g === gruppe && (!d.welt || d.welt === s.welt) && !['var', 'par', 'ruf'].includes(a) && !(d.g === 'variablen' && !s.variablen.length)) l.push(teil(M.neu(a, s)));
    if (gruppe === 'variablen' && !s.variablen.length) l.push(h('p', { class: 'hilfe' }, 'Eine Variable merkt sich eine Zahl oder einen Text, zum Beispiel die Punkte in einem Spiel.'));
    vorrat.replaceChildren(...l.filter(Boolean));
  }
  async function neueVariable() { const n = (await eingabe('Neue Variable', 'Name', '', { ok: 'Anlegen' }))?.trim(); if (!n) return; if (s.variablen.includes(n)) { melde('Diese Variable gibt es schon.', 'schlecht'); return; } s.variablen.push(n); fertig(); }
  const ueberall = (f) => { for (const w of [s.kaefer, s.schildkroete, ...s.spiel.figuren]) for (const x of w.skripte) M.geh(x.k, f); };
  function variableMenue(k, n) { menue(k, [['stift', 'Umbenennen', async () => { const z = (await eingabe('Variable umbenennen', 'Name', n))?.trim(); if (!z || z === n) return; if (s.variablen.includes(z)) { melde('Diese Variable gibt es schon.', 'schlecht'); return; } s.variablen[s.variablen.indexOf(n)] = z; ueberall((b) => { if (b.a === 'var' && b.n === n) b.n = z; if (b.w?.v === n) b.w.v = z; }); fertig(); }], ['weg', 'Löschen', () => { let j = false; ueberall((b) => { if ((b.a === 'var' && b.n === n) || b.w?.v === n) j = true; }); if (j) { melde(`„${n}“ wird noch benutzt.`, 'schlecht'); return; } s.variablen = s.variablen.filter((x) => x !== n); fertig(); }]]); }
  async function eigenerBlock(alt) {
    const name = h('input', { type: 'text', value: alt?.name ?? '', autocomplete: 'off' }), par = h('input', { type: 'text', value: alt?.p?.join(', ') ?? '', autocomplete: 'off', placeholder: 'zum Beispiel: Länge, Breite' });
    if (await dialog(alt ? 'Eigenen Block ändern' : 'Neuer Block', h('div', {}, h('label', { class: 'feld' }, 'Name', name), h('label', { class: 'feld' }, 'Eingaben, mit Komma getrennt', par, h('small', {}, 'Kann leer bleiben. Eingaben sind Werte, die beim Benutzen eingesetzt werden.'))), [['nein', 'Abbrechen'], ['ja', alt ? 'Ändern' : 'Anlegen']]) !== 'ja') return;
    const n = name.value.trim(), p = [...new Set(par.value.split(',').map((x) => x.trim()).filter(Boolean))]; if (!n) return; if (sk().some((x) => x !== alt && x.art === 'def' && x.name === n)) { melde('Diesen Block gibt es schon.', 'schlecht'); return; }
    if (alt) { for (const x of sk()) M.geh(x.k, (b) => { if (b.a === 'ruf' && b.n === alt.name) b.n = n; if (b.a === 'par' && x === alt) { const i = alt.p.indexOf(b.n); if (p[i]) b.n = p[i]; } }); alt.name = n; alt.p = p; } else sk().push({ art: 'def', name: n, p, k: [] });
    fertig(); if (!alt) arbeit.lastElementChild.scrollIntoView({ block: 'nearest' });
  }

  // ---------------------------------------------------------------- Ziehen, Antippen, Tippen
  function greif(e) {
    if (e.button > 0 || e.target.closest('input, select, button')) return; const q = e.target.closest('[data-neu], [data-hut], [data-b]'); if (!q) { wahl = null; markiere(); return; }
    const hut = q.dataset.hut && JSON.parse(q.dataset.hut), frisch = q.dataset.neu && JSON.parse(q.dataset.neu), b = frisch || hut || hol(q.dataset.b), x0 = e.clientX, y0 = e.clientY, alt = !frisch && !hut; if (!b) return; if (e.pointerType === 'mouse') e.preventDefault(); arbeit.focus({ preventScroll: true });
    const fest = alt && b.art, r0 = (alt ? q : q.querySelector('.blk') ?? q).getBoundingClientRect(); let g = null, ziel = null, roll = 0;
    const bewege = (m) => {
      if (fest) return; if (!g) { if (Math.hypot(m.clientX - x0, m.clientY - y0) < 6) return; g = h('div', { class: 'blk-geist' }); g.append((alt ? q : q.firstElementChild).cloneNode(true)); document.body.append(g); if (alt) q.classList.add('fort'); }
      const x = r0.left + m.clientX - x0, y = r0.top + m.clientY - y0; g.style.transform = `translate(${x}px, ${y}px)`; ziel = hut ? null : suche(b, x, y, m, alt ? q : null); zeigeZiel(ziel);
      const a = arbeit.getBoundingClientRect(); clearInterval(roll); const d = m.clientY > a.bottom - 36 && m.clientY < a.bottom + 30 ? 9 : m.clientY < a.top + 36 && m.clientY > a.top - 10 ? -9 : 0; if (d && m.clientX > a.left && m.clientX < a.right) roll = setInterval(() => { arbeit.scrollTop += d; }, 16);
    };
    const ende = (m) => {
      removeEventListener('pointermove', bewege); removeEventListener('pointerup', ende); removeEventListener('pointercancel', ende); clearInterval(roll); g?.remove(); q.classList.remove('fort'); zeigeZiel(null); if (m.type === 'pointercancel') return;
      if (!g) { if (alt) { wahl = wahl === b ? null : b; markiere(); } else if (hut) { sk().push(hut); wahl = hut; fertig(); } else setzeEin(b); return; }
      const a = arbeit.getBoundingClientRect(), drin = m.clientX > a.left && m.clientX < a.right && m.clientY > a.top && m.clientY < a.bottom;
      if (hut) { if (drin) { sk().push(hut); wahl = hut; fertig(); } return; }
      if (!ziel) { if (alt && !drin) { nimmWeg(b); wahl = null; fertig(); melde('Gelöscht.', '', ['Rückgängig', () => hist.undo()]); } else if (!alt && drin) { if (M.form(b) === 'befehl') { wahl = null; setzeEin(b); } else melde(M.form(b) === 'wahr' ? 'Das ist eine Bedingung. Sie gehört in ein eckiges Feld, zum Beispiel bei „falls“.' : 'Das ist ein Wert. Er gehört in ein rundes Feld eines anderen Blocks.'); } return; }
      if (ziel.liste) { let { liste, i } = ziel; const o = alt && ort(b); if (o?.liste === liste && o.i < i) i--; if (alt) nimmWeg(b); liste.splice(i, 0, b); wahl = b; } else { if (alt) nimmWeg(b); (ziel.block.w ??= {})[ziel.f] = b; }
      fertig();
    };
    addEventListener('pointermove', bewege); addEventListener('pointerup', ende); addEventListener('pointercancel', ende);
  }
  function suche(b, x, y, m, selbst) {
    const a = arbeit.getBoundingClientRect(); if (m.clientX < a.left || m.clientX > a.right || m.clientY < a.top || m.clientY > a.bottom) return null; let best = null, nah = 1e9;
    if (M.form(b) === 'befehl') {
      for (const l of arbeit.querySelectorAll('[data-l]')) { if (selbst?.contains(l)) continue; const r = l.getBoundingClientRect(), k = [...l.children]; for (let i = 0; i <= k.length; i++) { const yy = i < k.length ? k[i].getBoundingClientRect().top : k.length ? k[i - 1].getBoundingClientRect().bottom : r.top, d = Math.abs(yy - y) + Math.abs(r.left - x) * 0.6; if (d < nah) { nah = d; best = { liste: hol(l.dataset.l), i, x: r.left, y: yy, b: Math.max(90, k[0]?.offsetWidth ?? 90) }; } } }
      return nah < 150 ? best : null;
    }
    for (const f of arbeit.querySelectorAll('[data-t]')) { if (selbst?.contains(f) || !M.passt(b, f.dataset.t)) continue; const r = f.getBoundingClientRect(), dx = Math.max(r.left - m.clientX, 0, m.clientX - r.right, Math.min(Math.abs(r.left - x), 0)), dy = Math.max(r.top - m.clientY, 0, m.clientY - r.bottom), d = Math.min(Math.hypot(dx, dy), Math.hypot(r.left - x, r.top - y)) + r.width / 200; if (d < nah) { nah = d; best = { el: f, block: hol(f.dataset.p), f: f.dataset.s }; } }
    return nah < 34 ? best : null;
  }
  function zeigeZiel(z) { arbeit.querySelector('.hierher')?.classList.remove('hierher'); marke.hidden = !z?.liste; if (z?.liste) Object.assign(marke.style, { left: z.x + 'px', top: z.y - 3 + 'px', width: z.b + 'px' }); z?.el?.classList.add('hierher'); }
  arbeit.addEventListener('pointerdown', greif); vorrat.addEventListener('pointerdown', greif);
  vorrat.addEventListener('keydown', (e) => { const q = e.target.closest?.('[data-neu], [data-hut]'); if (q && ['Enter', ' '].includes(e.key)) { e.preventDefault(); if (q.dataset.hut) { const x = JSON.parse(q.dataset.hut); sk().push(x); wahl = x; fertig(); } else setzeEin(JSON.parse(q.dataset.neu)); } });
  const eintrag = (e) => { const f = e.target; if (!f.dataset?.s) return; (hol(f.dataset.p).w ??= {})[f.dataset.s] = f.value; if (f.tagName === 'INPUT') f.size = Math.max(2, f.value.length); else f.style.width = Math.max(2, f.selectedOptions[0].text.length) + 4.5 + 'ch'; ctx.geaendert(); };
  arbeit.addEventListener('input', eintrag); arbeit.addEventListener('change', () => hist.merke());
  arbeit.addEventListener('focusin', (e) => { if (e.target.tagName === 'INPUT') setTimeout(() => e.target.select?.()); });
  arbeit.addEventListener('keydown', (e) => {
    const strg = e.ctrlKey || e.metaKey, t = e.key.toLowerCase(); if (strg && t === 'z') { e.preventDefault(); e.target.blur?.(); if (e.shiftKey) hist.redo(); else hist.undo(); return; } if (strg && t === 'y') { e.preventDefault(); hist.redo(); return; }
    if (e.target !== arbeit) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.target.blur(); arbeit.focus(); } return; }
    if (strg && t === 'c' && wahl && !wahl.art) { ablage = structuredClone(wahl); melde('Kopiert.'); } else if (strg && t === 'v' && ablage) { e.preventDefault(); setzeEin(structuredClone(ablage)); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && wahl) { e.preventDefault(); if (!wahl.art || wahl.art !== 'start') loesche(); } else if (e.key === 'Escape') { wahl = null; markiere(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const d = e.key === 'ArrowDown' ? 1 : -1; if (e.altKey && wahl) { schiebe(d); return; } const l = [...arbeit.querySelectorAll('.blk.befehl[data-b], .blk.hut[data-b]')].map((x) => hol(x.dataset.b)), i = l.indexOf(wahl); wahl = l[Math.min(l.length - 1, Math.max(0, i + d))] ?? null; markiere(); arbeit.querySelector('.gewaehlt')?.scrollIntoView({ block: 'nearest' }); }
  });

  // ---------------------------------------------------------------- Laufen lassen
  function sage(t, art = '') { meldung.hidden = !t; meldung.className = 'blk-meldung ' + art; meldung.textContent = t ?? ''; }
  function halt(selbst) { clearTimeout(uhr); cancelAnimationFrame(uhr); const war = laeuft; laeuft = pause = false; fragt = null; eben = null; sage(war && selbst ? 'Angehalten.' : null); if (!selbst) lauf = null; knoepfe(); markiere(); tasten.hidden = true; }
  function knoepfe() { const an = laeuft && !pause; start.replaceChildren(...knopf(an ? 'stopp' : 'play', an ? 'Stopp' : pause ? 'Weiter' : 'Start').childNodes); schritt.disabled = an; schritt.hidden = s.welt === 'spiel'; tempoWahl.hidden = s.welt === 'spiel'; el.firstChild.classList.toggle('laeuft', laeuft); }
  function los(einzeln) {
    if (laeuft && pause) { pause = einzeln; knoepfe(); if (!fragt) weiter(); return; }
    if (!M.alleSkripte(s).some((x) => x.k.length)) { melde('Das Programm ist noch leer. Zieh zuerst Blöcke unter „wenn das Programm startet“.'); return; }
    if (document.activeElement?.closest?.('.blk-arbeit')) document.activeElement.blur(); werkzeug = null; halt(); lauf = new M.Lauf(s); laeuft = true; pause = einzeln; winkel = 0; rahmen = undefined; letzter = null; wahl = null; markiere(); lauf.starte(); sage(null); ausgabe.hidden = true; ausgabe.replaceChildren(); zeichneUnter(); knoepfe(); zeigeWelt();
    if (s.welt === 'spiel') { macheTasten(); uhr = requestAnimationFrame(spiele); } else if (!lauf.faeden.length) schluss(); else weiter();
  }
  function schluss() {
    const f = lauf.fehler; laeuft = pause = false; eben = null; tasten.hidden = true; if (f) { eben = { b: f.block, art: 'fehlt' }; sage(f.message, 'schlecht'); if (s.welt === 'spiel' && !pfade.has(f.block)) { const wo = s.spiel.figuren.findIndex((x) => { let j = false; for (const y of x.skripte) M.geh(y.k, (b) => { if (JSON.stringify(b) === JSON.stringify(f.block)) j = true; }); return j; }); if (wo >= 0) meldung.append(` (Figur ${s.spiel.figuren[wo].name})`); } } else sage(s.welt === 'spiel' ? 'Das Spiel ist zu Ende.' : 'Fertig.', 'gut');
    knoepfe(); markiere(); zeigeWelt(); zeichneUnter();
  }
  const zuPfad = (b) => { const l = M.skripte(lauf.s), such = (x, y) => { if (!x || !y || typeof x !== 'object') return null; if (x === b) return y; for (const k of Object.keys(x)) { const r = such(x[k], y[k]); if (r) return r; } return null; }; return such(l, sk()) ?? b; };
  function weiter(ein) {
    const x = lauf.faeden[0], ende = performance.now() + 9;
    for (;;) {
      const r = lauf.weiter(x, ein); ein = undefined; if (!r) { if (lauf.fehler) lauf.fehler.block = zuPfad(lauf.fehler.block); schluss(); return; }
      if (r.f !== undefined) { frageNach(r.f); return; }
      if (r.w !== undefined) { zeigeWelt(); uhr = setTimeout(weiter, r.w * 1000); return; }
      if (pause || tempo) { if (r.s) { eben = { b: zuPfad(r.s), art: 'aktiv' }; markiere(); zeigeWelt(); if (!pause) uhr = setTimeout(weiter, tempo); return; } if (r.b && !r.b.k?.length) { uhr = setTimeout(weiter, 60); return; } } else if (performance.now() > ende) { zeigeWelt(); uhr = setTimeout(weiter, 0); return; }
    }
  }
  function frageNach(t) { fragt = t; zeigeWelt(); const i = h('input', { type: 'text', 'aria-label': 'Antwort', autocomplete: 'off', enterkeyhint: 'done' }), f = h('form', { onsubmit: (e) => { e.preventDefault(); const w = i.value; fragt = null; sage(null); zeile(`${t} ${w}`, 'frage'); if (s.welt === 'spiel') antwort = w; else weiter(w); } }, h('label', {}, t, i), h('button', { type: 'submit', class: 'kn haupt' }, 'OK')); sage(' '); meldung.replaceChildren(f); i.focus(); }
  let antwort = null, ausN = 0;
  function zeile(t, art = '') { ausgabe.hidden = false; ausgabe.append(h('div', { class: art }, t)); while (ausgabe.childElementCount > 300) ausgabe.firstChild.remove(); ausgabe.scrollTop = ausgabe.scrollHeight; }
  // Spiel: 30 Bilder je Sekunde
  let naechstes = 0;
  function spiele(jetzt) {
    if (!laeuft) return; if (jetzt >= naechstes) { naechstes = Math.max(naechstes + 1000 / 30, jetzt - 40); const an = lauf.bild(jetzt, (t) => { if (antwort !== null) { const w = antwort; antwort = null; return w; } if (!fragt) frageNach(t); return null; }); zeigeWelt(); if (lauf.fehler) lauf.fehler.block = zuPfad(lauf.fehler.block); if (lauf.beendet || (!an && !M.alleSkripte(s).some((x) => ['taste', 'klick'].includes(x.art)))) { schluss(); return; } }
    uhr = requestAnimationFrame(spiele);
  }
  const druck = (t, an) => { if (!lauf || !laeuft) return; if (an) { if (!lauf.tasten.has(t)) { lauf.tasten.add(t); } lauf.starte('taste', t); } else lauf.tasten.delete(t); };
  const taste = (e) => { if (!laeuft || s.welt !== 'spiel' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.closest?.('.cm-editor')) return; const t = Object.keys(M.TASTEN).find((n) => M.TASTEN[n] === (e.key.length === 1 ? e.key.toLowerCase() : e.key)); if (!t) return; e.preventDefault(); druck(t, e.type === 'keydown'); };
  addEventListener('keydown', taste); addEventListener('keyup', taste);
  function macheTasten() {
    const da = new Set(); for (const x of M.alleSkripte(s)) { if (x.art === 'taste') da.add(x.w?.t); M.geh(x.k, (b) => { if (b.a === 'taste') da.add(b.w?.t); }); } const Zeichen = { rechts: '→', links: '←', hoch: '↑', runter: '↓', Leertaste: 'Leertaste' };
    tasten.replaceChildren(...['links', 'hoch', 'runter', 'rechts', 'w', 'a', 's', 'd', 'Leertaste'].filter((t) => da.has(t)).map((t) => h('button', { type: 'button', 'aria-label': 'Taste ' + t, onpointerdown: (e) => { e.preventDefault(); e.target.setPointerCapture(e.pointerId); druck(t, true); }, onpointerup: () => druck(t, false), onpointercancel: () => druck(t, false), oncontextmenu: (e) => e.preventDefault() }, Zeichen[t] ?? t.toUpperCase()))); tasten.hidden = !da.size; if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur();
  }

  // ---------------------------------------------------------------- Bühne
  function zeigeWelt() {
    const dauer = laeuft && tempo ? Math.min(tempo, 400) * 0.8 : 0;
    const gleite = (klasse, neu) => { const e = buehne.querySelector(klasse); if (!e) return; const alt = letzter; letzter = e.style.transform; if (alt && dauer) { e.style.transform = alt; e.getBoundingClientRect(); e.style.transition = `transform ${dauer}ms linear`; e.style.transform = neu ?? letzter; } }, dreh = (r) => { winkel += ((((r - winkel) % 360) + 540) % 360) - 180; return winkel; };
    if (s.welt === 'kaefer') { const k = lauf?.k ?? M.liesKarte(s.kaefer.karte); buehne.innerHTML = Z.kaeferwelt(k, { winkel: dreh(k.d * 90) }); gleite('.kaefer'); }
    else if (s.welt === 'schildkroete') { const t = lauf?.t ?? { x: 0, y: 0, r: 0, unten: true, bild: [] }; buehne.innerHTML = Z.schildkroete(t, { winkel: dreh(t.r), rahmen }); const v = buehne.firstChild.viewBox.baseVal; rahmen = lauf ? [v.x, v.y, v.x + v.width, v.y + v.height] : undefined; gleite('.tier'); }
    else buehne.innerHTML = Z.spielfeld(s, lauf?.figuren ?? s.spiel.figuren.map((f) => ({ ...f, sag: '' })), { wahl: laeuft || lauf ? null : s.spiel.offen, vars: lauf ? Object.entries(lauf.vars) : [] });
    if (!lauf) letzter = null; if (lauf && s.welt !== 'spiel') { for (const t of lauf.aus.slice(ausN)) zeile(t); ausN = lauf.aus.length; zeigeVars(); } else ausN = 0;
  }
  function zeigeVars() { const l = Object.entries(lauf.vars); let e = unter.querySelector('.blk-vars'); if (!l.length) { e?.remove(); return; } if (!e) unter.prepend(e = h('div', { class: 'blk-vars' })); e.replaceChildren(...l.map(([n, w]) => h('span', {}, h('b', {}, n), M.zeige(w)))); }
  function zeichneUnter() {
    knoepfe(); if (s.welt === 'schildkroete') { unter.replaceChildren(); return; }
    if (s.welt === 'kaefer') {
      if (laeuft) { unter.replaceChildren(); return; } const bild = (t) => `<svg viewBox="-20 -20 40 40" aria-hidden="true">${Z.TEIL[t]}</svg>`, wz = [['kaefer', 'Käfer'], ['baum', 'Baum'], ['beere', 'Beere'], ['pilz', 'Pilz'], ['weg', 'Leeres Feld']];
      unter.replaceChildren(h('div', { class: 'blk-werkzeug', role: 'group', 'aria-label': 'Welt bearbeiten' }, h('span', {}, 'Welt bearbeiten'), wz.map(([w, t]) => h('button', { type: 'button', title: t, 'aria-label': t, 'aria-pressed': String(werkzeug === w), html: w === 'weg' ? '<svg viewBox="-20 -20 40 40" aria-hidden="true"><rect x="-13" y="-13" width="26" height="26" fill="#dcefc9" stroke="#7da35c" stroke-width="2" stroke-dasharray="4 3"/></svg>' : bild(w), onclick: () => { if (lauf) { halt(); zeigeWelt(); } werkzeug = werkzeug === w ? null : w; zeichneUnter(); } })), knopf('einpassen', 'Größe', groesse, { klasse: 'still' })), ...(werkzeug ? [h('p', { class: 'hilfe' }, 'Tippe oder zieh in der Welt über die Felder.')] : [])); return;
    }
    const f = M.figur(s), zahl = (n, t, min, max) => h('label', {}, t, h('input', { type: 'number', value: Math.round(f[n]), min, max, disabled: laeuft, onchange: (e) => { const w = M.alsZahl(e.target.value); if (Number.isNaN(w)) return; f[n] = w; lauf = null; fertig(); } }));
    unter.replaceChildren(...[h('div', { class: 'blk-figuren' }, s.spiel.figuren.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === f?.id), onclick: () => { s.spiel.offen = x.id; wahl = null; if (!laeuft) lauf = null; ctx.geaendert(); alles(); }, html: `<svg viewBox="-36 -32 72 64" aria-hidden="true">${Z.FIGUREN[x.bild]?.[1] ?? ''}</svg><span>${esc(x.name)}</span>` })), h('button', { type: 'button', class: 'neu', title: 'Neue Figur', 'aria-label': 'Neue Figur', disabled: laeuft, onclick: neueFigur }, '+')),
      f && h('div', { class: 'blk-werte' }, h('label', { class: 'name' }, 'Name', h('input', { type: 'text', value: f.name, disabled: laeuft, onchange: (e) => benenne(f, e.target.value) })), zahl('x', 'x', -240, 240), zahl('y', 'y', -180, 180), zahl('g', 'Größe %', 5, 500), zahl('r', 'Richtung', 0, 359), h('label', { class: 'haken' }, h('input', { type: 'checkbox', checked: !!f.fest, disabled: laeuft, onchange: (e) => { f.fest = e.target.checked; fertig(); } }), 'bleibt aufrecht'), knopf('bild', 'Bild', () => bildWahl(f.bild).then((b) => { if (b) { f.bild = b; fertig(); } }), { klasse: 'still', disabled: laeuft }), s.spiel.figuren.length > 1 && knopf('weg', 'Figur löschen', () => { const alt = f.name; s.spiel.figuren = s.spiel.figuren.filter((x) => x !== f); s.spiel.offen = s.spiel.figuren[0].id; wahl = null; fertig(); melde(`„${alt}“ gelöscht.`, '', ['Rückgängig', () => hist.undo()]); }, { nurSymbol: true, disabled: laeuft })),
      h('label', { class: 'blk-grund' }, 'Hintergrund', h('select', { disabled: laeuft, onchange: (e) => { s.spiel.grund = e.target.value; fertig(); } }, Object.entries(Z.GRUND).map(([k, [t]]) => h('option', { value: k, selected: k === s.spiel.grund }, t))))].filter(Boolean));
  }
  async function groesse() {
    const k = M.liesKarte(s.kaefer.karte), b = h('input', { type: 'number', min: 2, max: 40, value: k.b }), y = h('input', { type: 'number', min: 1, max: 30, value: k.h }); if (await dialog('Größe der Welt', h('div', { class: 'zeile' }, h('label', { class: 'feld' }, 'Spalten', b), h('label', { class: 'feld' }, 'Zeilen', y)), [['nein', 'Abbrechen'], ['ja', 'Ändern']]) !== 'ja') return;
    k.b = Math.min(40, Math.max(2, +b.value || 2)); k.h = Math.min(30, Math.max(1, +y.value || 1)); k.x = Math.min(k.x, k.b - 1); k.y = Math.min(k.y, k.h - 1); k.baum.delete(k.x + ',' + k.y); s.kaefer.karte = M.schreibKarte(k); lauf = null; fertig();
  }
  const bildWahl = (jetzt) => dialog('Bild wählen', (zu) => h('div', { class: 'blk-bilder' }, Object.entries(Z.FIGUREN).map(([k, [t, b]]) => h('button', { type: 'button', 'aria-pressed': String(k === jetzt), onclick: () => zu(k), html: `<svg viewBox="-46 -32 92 64" aria-hidden="true">${b}</svg><span>${t}</span>` }))), []);
  async function neueFigur() { const b = await bildWahl(); if (!b) return; let n = Z.FIGUREN[b][0], i = 1; while (s.spiel.figuren.some((x) => x.name === n)) n = `${Z.FIGUREN[b][0]} ${++i}`; let id = 1; while (s.spiel.figuren.some((x) => x.id === 'f' + id)) id++; s.spiel.figuren.push({ id: 'f' + id, name: n, bild: b, x: 0, y: 60, r: 0, g: 100, skripte: [{ art: 'start', k: [] }] }); s.spiel.offen = 'f' + id; lauf = null; wahl = null; fertig(); }
  function benenne(f, n) { n = n.trim(); if (!n || n === 'Rand' || s.spiel.figuren.some((x) => x !== f && x.name === n)) { melde(n ? 'Diesen Namen gibt es schon.' : 'Die Figur braucht einen Namen.', 'schlecht'); zeichneUnter(); return; } const alt = f.name; f.name = n; for (const x of s.spiel.figuren) for (const y of x.skripte) M.geh(y.k, (b) => { if (b.w?.f === alt) b.w.f = n; }); fertig(); }
  buehne.addEventListener('pointerdown', (e) => {
    const svg = buehne.firstChild; if (s.welt === 'spiel') {
      const g = e.target.closest('[data-f]'); if (!g) return; if (laeuft) { lauf.starte('klick', g.dataset.f); return; } const f = s.spiel.figuren.find((x) => x.id === g.dataset.f); s.spiel.offen = f.id; lauf = null; e.preventDefault(); const r = svg.getBoundingClientRect(), z = M.BREITE / r.width, x0 = f.x - e.clientX * z, y0 = f.y + e.clientY * z;
      const zieh = (m) => { f.x = Math.round(Math.min(240, Math.max(-240, x0 + m.clientX * z))); f.y = Math.round(Math.min(180, Math.max(-180, y0 - m.clientY * z))); zeigeWelt(); }, ende = () => { removeEventListener('pointermove', zieh); removeEventListener('pointerup', ende); wahl = null; fertig(); }; addEventListener('pointermove', zieh); addEventListener('pointerup', ende); return;
    }
    if (s.welt !== 'kaefer' || laeuft) return; const k = M.liesKarte(s.kaefer.karte), wz = werkzeug ?? (Z.feldVon(svg, e, k)?.join() === `${k.x},${k.y}` ? 'kaefer' : null); if (!wz) return; e.preventDefault(); lauf = null;
    const male = (m) => { const f = Z.feldVon(buehne.firstChild, m, k); if (!f) return; const n = f.join(), da = n === `${k.x},${k.y}`; if (wz === 'kaefer') { if (k.baum.has(n) || k.pilz.has(n)) return; [k.x, k.y] = f; } else if (wz === 'weg') { k.baum.delete(n); k.beere.delete(n); k.pilz.delete(n); } else if (wz === 'beere') { if (!k.baum.has(n)) k.beere.add(n); } else if (!da) { k.baum.delete(n); k.pilz.delete(n); if (wz === 'baum') k.beere.delete(n); k[wz].add(n); } s.kaefer.karte = M.schreibKarte(k); zeigeWelt(); }, ende = () => { removeEventListener('pointermove', male); removeEventListener('pointerup', ende); sage(null); fertig(); };
    male(e); addEventListener('pointermove', male); addEventListener('pointerup', ende);
  });

  alles();
  return {
    holen: () => structuredClone(s), setzen(n) { halt(); s = M.voll(n); wahl = null; hist.neu(); alles(); }, aktuell: () => (lauf ? { text: lauf.aus.join('\n'), bild: s.welt === 'spiel' ? '' : buehne.innerHTML } : {}),
    weg() { halt(); marke.remove(); removeEventListener('keydown', taste); removeEventListener('keyup', taste); },
  };
}
