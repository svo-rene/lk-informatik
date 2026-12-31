// Bedienung von Gantt-Diagramm und Kanban-Board im Diagramm-Editor.
import { h, knopf, menue, melde, eingabe, feldFehler } from '../../js/kern.js';
import { FARBEN, SCHIRM, r1 } from './formen.js';
import * as P from './planung.js';
import { ARTEN } from './arten.js';

/** o: { B, wahl(neu?), fertig, alles, zeichne, passe, schreibe, feld, f, svg, letzte, dazu, ctx } */
export function planung(o) {
  const { B, wahl, fertig, alles, zeichne, passe, schreibe, feld, f, svg } = o; let zug = null, werte = [];
  const gantt = () => B().art === 'gantt', hier = () => ['gantt', 'kanban'].includes(B().art), V = () => (gantt() ? P.vorgang(B(), wahl()?.v) : null), K = () => B().karten?.find((k) => k.id === wahl()?.k), S = () => B().spalten?.find((s) => s.id === wahl()?.sp);
  const nimm = (w) => { wahl(w); fertig(); passe(); schreibe(); };
  const mitte = () => { const r = svg.getBoundingClientRect(); return f.punkt({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); };
  function neu(art, p) {
    const b = B();
    if (art === 'vorgang' || art === 'meilenstein') { const l = o.letzte(), nach = p ? null : V(), a = nach && P.letzterTag(nach) + 1, v = P.neuerVorgang(b, { ...(art === 'meilenstein' ? { meilenstein: true, dauer: 0 } : {}), start: p ? Math.max(1, Math.round((p.x - l.links) / l.E) + 1) : a ?? (art === 'meilenstein' ? P.projektende(b) + 1 : 1) }, nach); if (p) { b.vorgaenge.splice(b.vorgaenge.indexOf(v), 1); b.vorgaenge.splice(Math.min(b.vorgaenge.length, Math.max(0, l.zeileBei(p.y))), 0, v); } nimm({ v: v.id }); return; }
    if (art === 'spalte') { const s = S(); nimm({ sp: P.neueSpalte(b, undefined, s ? b.spalten.indexOf(s) + 1 : undefined).id }); return; }
    if (!b.spalten.length) { melde('Setze zuerst eine Spalte.'); return; } const z = p && o.letzte().stelle(p), k = K(); nimm({ k: P.neueKarte(b, z?.spalte ?? k?.spalte ?? S()?.id, {}, z?.i ?? (k ? P.inSpalte(b, k.spalte).indexOf(k) + 1 : undefined)).id });
  }
  const strich = (z) => `<path d="M${r1(z.x)} ${r1(z.y)}h${z.w}" stroke="${SCHIRM.wahl}" stroke-width="5" pointer-events="none"/>`;

  // ---------------------------------------------------------------- Leisten
  function knoepfe() {
    const b = B(), K = (art, titel) => knopf('plus', titel, () => neu(art), { klasse: 'still' }); if (!gantt()) return [K('karte', 'Karte'), K('spalte', 'Spalte')];
    const achse = knopf('liste', 'Zeitachse', () => menue(achse, [...Object.entries(P.EINHEIT).map(([e, t]) => [b.einheit === e ? 'haken' : null, t, () => { b.einheit = e; fertig(); }]), '-', [null, b.beginn ? `Startdatum: ${P.schreibDatum(b.beginn)}` : 'Startdatum festlegen', async () => { const t = await eingabe('Startdatum', 'Datum', b.beginn ? P.schreibDatum(b.beginn) : '', { hilfe: 'Zum Beispiel 3.5.2027. Das ist der Beginn der ersten Spalte.', pruefe: (w) => (w.trim() && !P.liesDatum(w) ? 'Schreib das Datum so: 3.5.2027' : '') }); if (!t) return; const d = P.liesDatum(t); if (!d) return; b.beginn = d; fertig(); }], ...(b.beginn ? [[null, 'Wieder durchzählen (1, 2, 3)', () => { delete b.beginn; fertig(); }]] : [])]), { klasse: 'still knapp', titel: 'Tage, Wochen oder Monate, mit oder ohne Datum' });
    return [K('vorgang', 'Vorgang'), K('meilenstein', 'Meilenstein'), achse, knopf('vor', 'Nachrücken', () => { const n = P.rueckeNach(b); if (n) { fertig(); passe(); melde(n === 1 ? 'Ein Vorgang ist nach hinten gerückt.' : `${n} Vorgänge sind nach hinten gerückt.`); } else melde('Kein Vorgang beginnt zu früh.'); }, { klasse: 'still knapp', titel: 'Vorgänge, die zu früh beginnen, nach hinten schieben' }), /*[g-plan*/ ARTEN.netzplan && knopf('tausch', 'Als Netzplan', () => { if (!b.vorgaenge.length) { melde('Lege zuerst einen Vorgang an.'); return; } o.dazu(o.netzplan(b)); }, { klasse: 'still', titel: 'Neuer Netzplan aus Dauern und Abhängigkeiten' }) /*]*/].filter(Boolean);
  }
  const zahl = (l, hol, setz, min, titel) => {
    let vorher = hol(); const passt = (t) => { const n = Number(t.trim().replace(',', '.')); return t.trim() && Number.isInteger(n) && n >= min && n <= 400 ? n : null; };
    const i = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', style: 'width:52px', title: titel, value: hol(), onfocus: () => { vorher = hol(); }, oninput: () => { const n = passt(i.value); if (n !== null) { setz(n); o.ctx.geaendert(); zeichne(); } },
      onchange: () => { const t = i.value, falsch = t.trim() && passt(t) === null; if (falsch) setz(Number(vorher)); fertig(); i.value = falsch ? t : hol(); feldFehler(i, falsch ? `${l}: eine ganze Zahl von ${min} bis 400.` : ''); }, onkeydown: (e) => { if (['Enter', 'Escape'].includes(e.key)) { i.blur(); svg.focus({ preventScroll: true }); } e.stopPropagation(); } });
    werte.push([i, hol]); return h('label', {}, l, i); };
  /** Liste mit Kommas. Vorschläge aus dem Board ergänzen, was schon dasteht. */
  const mehrere = (l, breite, hol, setz, vorrat, titel) => {
    const id = 'liste-' + l, vor = h('datalist', { id }), teile = () => i.value.split(',').map((x) => x.trim()).filter(Boolean), schlage = () => { const kopf = i.value.includes(',') ? i.value.slice(0, i.value.lastIndexOf(',') + 1) + ' ' : '', da = teile(); vor.replaceChildren(...vorrat.filter((x) => !da.includes(x)).map((x) => h('option', { value: kopf + x }))); };
    const i = h('input', { type: 'text', list: id, autocomplete: 'off', spellcheck: 'false', style: `width:${breite}px`, title: titel, value: hol(), onfocus: schlage, oninput: () => { schlage(); setz(teile()); o.ctx.geaendert(); zeichne(); }, onchange: () => { i.value = hol(); fertig(); }, onkeydown: (e) => { if (['Enter', 'Escape'].includes(e.key)) { i.blur(); svg.focus({ preventScroll: true }); } e.stopPropagation(); } });
    werte.push([i, hol]); return h('label', {}, l, i, vor);
  };
  const termin = (k) => { const hol = () => k.bis ?? '', i = h('input', { type: 'date', value: hol(), max: '2099-12-31', onchange: () => { if (i.value) k.bis = i.value; else delete k.bis; fertig(); }, onkeydown: (e) => { if (['Enter', 'Escape'].includes(e.key)) { i.blur(); svg.focus({ preventScroll: true }); } e.stopPropagation(); } }); werte.push([i, hol]); return h('label', {}, 'Endtermin', i); };
  const weg = () => knopf('weg', 'Löschen', loesche, { klasse: 'still gefahr', nurSymbol: true });
  function auswahl() {
    werte = []; const b = B(), v = V(), k = K(), s = S(), w = wahl();
    if (gantt() && w?.dep) { const [z, a] = w.dep.split('|').map((id) => P.vorgang(b, id)); return z && a ? [h('span', {}, `„${z.text}“ beginnt erst nach „${a.text}“`), weg()] : []; }
    if (gantt() && v) {
      const warte = knopf('kabel', v.nach.length ? `Vorgänger: ${v.nach.length}` : 'Vorgänger …', () => menue(warte, [{ titel: 'Vorgänger (müssen vorher fertig sein)' },...b.vorgaenge.filter((x) => x !== v).map((x) => [v.nach.includes(x.id) ? 'haken' : null, x.text, () => { try { if (v.nach.includes(x.id)) v.nach = v.nach.filter((id) => id !== x.id); else P.haengeAn(b, v, x); fertig(); } catch (e) { melde(e.message, 'schlecht'); } }])]), { klasse: 'still', titel: 'Welche Vorgänge vorher fertig sein müssen' });
      return [feld(v.meilenstein ? 'Meilenstein' : 'Vorgang', v, 'text', { breite: 170 }), v.meilenstein ? zahl(`nach ${b.einheit}`, () => v.start - 1, (n) => { v.start = n + 1; }, 0) : zahl('Beginn', () => v.start, (n) => { v.start = n; }, 1, `${b.einheit === 'Woche' ? 'Woche, in der' : `${b.einheit}, in dem`} der Vorgang beginnt`), !v.meilenstein && zahl('Dauer', () => v.dauer, (n) => { v.dauer = n; }, 1), b.vorgaenge.length > 1 && warte, feld('Farbe', v, 'farbe', { werte: FARBEN }), knopf('hoch', 'Nach oben', () => rueckeZeile(v, -1), { nurSymbol: true }), knopf('runter', 'Nach unten', () => rueckeZeile(v, 1), { nurSymbol: true }), weg()];
    }
    if (!gantt() && k) return [feld('Karte', k, 'text', { rows: 2, breite: 220, enter: true }), mehrere('Wer', 130, () => k.wer ?? '', (l) => { if (l.length) k.wer = l.join(', '); else delete k.wer; }, P.allePersonen(b), 'Verantwortlich, mehrere mit Komma'), mehrere('Tags', 160, () => (k.tags ?? []).join(', '), (l) => { if (l.length) k.tags = [...new Set(l)]; else delete k.tags; }, P.alleTags(b), 'Mehrere mit Komma'), termin(k), b.spalten.length > 1 && feld('Spalte', k, 'spalte', { werte: Object.fromEntries(b.spalten.map((s) => [s.id, s.titel])), danach: () => { P.legeKarte(b, k, k.spalte, Infinity); } }), feld('Farbe', k, 'farbe', { werte: FARBEN }), knopf('kopie', 'Verdoppeln', () => nimm({ k: P.neueKarte(b, k.spalte, { ...structuredClone(k), id: P.freieId(b) }, P.inSpalte(b, k.spalte).indexOf(k) + 1).id }), { nurSymbol: true }), weg()];
    if (!gantt() && s) return [feld('Spalte', s, 'titel', { breite: 170 }), zahl('WIP-Limit', () => s.limit ?? '', (n) => { if (n) s.limit = n; else delete s.limit; }, 0, 'Höchstens so viele Karten, 0 für kein Limit'), knopf('zurueck2', 'Nach links', () => rueckeSpalte(s, -1), { nurSymbol: true }), knopf('weiter', 'Nach rechts', () => rueckeSpalte(s, 1), { nurSymbol: true }), weg()];
    return [];
  }
  // Ändert sich dieser Text, baut die Leiste sich neu auf (bei Karten: die Spalte, in der sie jetzt liegt)
  const schluessel = () => { const v = V(); return v ? `${v.nach.join()}${B().einheit}${B().vorgaenge.length > 1}` : (!gantt() && K()?.spalte) || ''; };
  const auffrischen = () => { for (const [i, hol] of werte) if (i !== document.activeElement && i.value !== String(hol())) { i.value = hol(); feldFehler(i, ''); } };
  const tausche = (l, x, d) => { const i = l.indexOf(x), j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; fertig(); }, rueckeZeile = (v, d) => tausche(B().vorgaenge, v, d), rueckeSpalte = (s, d) => tausche(B().spalten, s, d);
  function loesche() {
    const b = B(), w = wahl(); if (!w) return;
    if (w.v) P.loescheVorgang(b, w.v); else if (w.dep) { const [z, a] = w.dep.split('|'), v = P.vorgang(b, z); v.nach = v.nach.filter((x) => x !== a); } else if (w.k) b.karten = b.karten.filter((k) => k.id !== w.k); else if (w.sp) { const n = P.inSpalte(b, w.sp).length; P.loescheSpalte(b, w.sp); if (n) melde(`Spalte mit ${n} ${n === 1 ? 'Karte' : 'Karten'} gelöscht.`, '', ['Rückgängig', o.zurueck]); }
    wahl(null); fertig();
  }

  // ---------------------------------------------------------------- Zeigergesten
  function runter(e, p) {
    const t = e.target.closest('[data-dazu],[data-anker],[data-rand],[data-dep],[data-v],[data-karte],[data-sp]')?.dataset, b = B(); zug = null; if (!t) return false; const l = o.letzte();
    if (t.dazu) zug = { art: 'dazu', dazu: t.dazu };
    else if (t.anker) zug = { art: 'anker', v: P.vorgang(b, t.anker) };
    else if (t.rand) { const v = P.vorgang(b, t.rand); zug = { art: 'rand', v, alt: { dauer: v.dauer } }; }
    else if (t.dep) { wahl({ dep: t.dep }); zug = { art: 'tipp' }; }
    else if (t.v) { const v = P.vorgang(b, t.v); zug = { art: t.balken ? 'balken' : 'zeile', v, alt: { start: v.start }, schon: wahl()?.v === v.id }; wahl({ v: v.id }); }
    else if (t.karte) { const k = b.karten.find((x) => x.id === t.karte), z = l.S.flatMap((s) => s.karten.map((q) => ({ ...q, x: s.x + l.RAND }))).find((q) => q.k === k); zug = { art: 'karte', k, dx: p.x - z.x, dy: p.y - z.y }; wahl({ k: k.id }); }
    else { wahl({ sp: t.sp }); zug = { art: 'tipp' }; }
    zug.p = p; zug.E = l.E; if (zug.art !== 'dazu' && zug.art !== 'anker') alles(); return true;
  }
  const zeilePunkt = (v) => { const l = o.letzte(), i = B().vorgaenge.indexOf(v); return [l.X(P.letzterTag(v) + 1) + (v.meilenstein ? 11 : 0), l.y0(i) + l.ZEILE / 2]; }, vBei = (p) => { const l = o.letzte(); return p.y < l.kopf ? null : B().vorgaenge[l.zeileBei(p.y)] ?? null; };
  function bewege(p) {
    const z = zug, l = o.letzte(); if (!z) return; const d = Math.round((p.x - z.p.x) / l.E);
    if (z.art === 'balken') { z.v.start = Math.max(1, z.alt.start + d); zeichne(); auffrischen(); } else if (z.art === 'rand') { z.v.dauer = Math.max(1, z.alt.dauer + d); zeichne(); auffrischen(); }
    else if (z.art === 'zeile') { z.j = Math.min(B().vorgaenge.length, Math.max(0, Math.round((p.y - l.kopf) / l.ZEILE))); zeichne(`<path d="M0 ${l.y0(z.j)}H${r1(l.b)}" stroke="${SCHIRM.wahl}" stroke-width="4" pointer-events="none"/>`); }
    else if (z.art === 'anker') { const [x, y] = zeilePunkt(z.v), t = vBei(p); zeichne(`<path d="M${r1(x)} ${y}L${r1(p.x)} ${r1(p.y)}" stroke="${SCHIRM.wahl}" stroke-width="2.4" stroke-dasharray="6 4" fill="none" pointer-events="none"/>${t && t !== z.v ? `<rect x="0" y="${l.y0(B().vorgaenge.indexOf(t))}" width="${r1(l.b)}" height="${l.ZEILE}" fill="none" stroke="${SCHIRM.wahl}" stroke-width="3" pointer-events="none"/>` : ''}`); }
    else if (z.art === 'karte') { z.ohne = z.k.id; zeichne(); z.ziel = o.letzte().stelle(p); zeichne(`${strich(z.ziel)}<g opacity=".85" pointer-events="none">${P.karteSvg(z.k, SCHIRM, p.x - z.dx, p.y - z.dy, true, o.letzte().KB, P.ueberfaellig(B(), z.k))}</g>`); }
  }
  function los(p, bewegt, doppelt) {
    const z = zug, b = B(); zug = null; if (!z) return;
    if (z.art === 'dazu') { if (!bewegt) { if (z.dazu === 'vorgang') { wahl(null); neu('vorgang'); } else { wahl({ sp: z.dazu }); neu('karte'); } } return; }
    if (z.art === 'anker') { const t = vBei(p); if (!bewegt) melde('Zieh von hier zu dem Vorgang, der danach kommt.'); else if (t && t !== z.v) { try { P.haengeAn(b, t, z.v); fertig(); return; } catch (e) { melde(e.message, 'schlecht'); } } zeichne(); return; }
    if (!bewegt) { if (doppelt && z.art !== 'tipp') schreibe(); return; }
    if (z.art === 'zeile') { const i = b.vorgaenge.indexOf(z.v), j = z.j > i ? z.j - 1 : z.j; b.vorgaenge.splice(i, 1); b.vorgaenge.splice(j, 0, z.v); }
    if (z.art === 'karte' && z.ziel) P.legeKarte(b, z.k, z.ziel.spalte, z.ziel.i);
    fertig();
  }
  function abbruch() { if (zug?.alt) Object.assign(zug.v, zug.alt); zug = null; }
  /** Pfeiltasten: Balken verschieben oder Zeile wechseln, Karte in die Nachbarspalte oder nach oben und unten legen. */
  function taste(e, dx, dy) {
    const b = B(), v = V(), k = K(), s = S();
    if (v) { if (dx) { if (e.shiftKey && !v.meilenstein) v.dauer = Math.max(1, v.dauer + dx); else v.start = Math.max(1, v.start + dx); fertig(); } else { const n = b.vorgaenge[b.vorgaenge.indexOf(v) + dy]; if (n) { wahl({ v: n.id }); alles(); } } return true; }
    if (k) { const l = P.inSpalte(b, k.spalte), i = l.indexOf(k); if (dx) { const z = b.spalten[b.spalten.findIndex((x) => x.id === k.spalte) + dx]; if (z) { P.legeKarte(b, k, z.id, i); fertig(); } } else if (l[i + dy]) { P.legeKarte(b, k, k.spalte, i + dy); fertig(); } return true; }
    if (s && dx) { rueckeSpalte(s, dx); return true; } return false;
  }
  return { hier, knoepfe, auswahl, schluessel, auffrischen, loesche, runter, bewege, los, abbruch, taste, optionen: () => ({ bedienung: true, ...(zug && gantt() ? { E: zug.E } : {}), ...(zug?.ohne ? { ohne: zug.ohne } : {}) }) };
}
