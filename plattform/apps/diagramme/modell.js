// Rechenteil der Diagramme: Hinweise, Umwandlungen, Anordnen, Prüfen. Ohne DOM.
import { ARTEN, NEUTEXT, neuesBlatt } from './arten.js';
import { mitMass, FORMEN, textBreite } from './formen.js';
import { alsPython, ausFlach, probleme } from './struktogramm.js';
import { planHinweise, pruefePlan } from './planung.js';

export const neueId = (l, v = 'k') => { const da = new Set(l.map((x) => x.id)); let i = 1; while (da.has(v + i)) i++; return v + i; };
export const knotenVon = (b, id) => b.knoten.find((n) => n.id === id);
const nachbarn = (b, id) => b.kanten.filter((k) => k.von === id || k.nach === id).map((k) => ({ k, n: knotenVon(b, k.von === id ? k.nach : k.von) })).filter((x) => x.n);
const freierName = (b, basis) => { const da = new Set(b.knoten.map((n) => n.text)); if (!da.has(basis)) return basis; let i = 2; while (da.has(`${basis} ${i}`)) i++; return `${basis} ${i}`; };
export function neuerKnoten(b, form, x, y, mehr = {}) {
  const n = { id: neueId(b.knoten), form, text: FORMEN[form].fest ? '' : NEUTEXT[form] ?? '', x: Math.round(x / 10) * 10, y: Math.round(y / 10) * 10 };
  if (['entitaet', 'tabelle', 'klasse', 'paket'].includes(form)) n.text = freierName(b, n.text);
  if (form === 'grenze' && b.knoten.some((k) => k.form === 'grenze')) n.text = 'Ende';
  if (form === 'tabelle') n.felder = [{ name: 'id', typ: 'INTEGER', pk: true, fk: false }];
  if (form === 'klasse') Object.assign(n, { stereotyp: '', attribute: '', methoden: '' });
  if (form === 'objekt') n.werte = '';
  if (form === 'paket') n.dauer = 1;
  if (form === 'thema' && !b.knoten.length) n.haupt = true;
  if (form === 'kreis') { let i = 1; const da = new Set(b.knoten.map((k) => k.text)); while (da.has(String(i))) i++; n.text = String(i); }
  Object.assign(n, mehr); b.knoten.push(n); return n;
}
/** Verbinden nach den Regeln der Diagrammart. Gibt die Kante zurück oder wirft einen Fehler mit Erklärung. */
export function verbinde(b, von, nach, art, mehr = {}) {
  const A = ARTEN[b.art], a = knotenVon(b, von), z = knotenVon(b, nach), nein = (t) => { throw new Error(t); };
  const F = [a.form, z.form], notiz = F.includes('notiz') || F.includes('text');
  if (b.art === 'erm' && !notiz) {
    if (von === nach && a.form !== 'entitaet') nein('Das lässt sich nicht mit sich selbst verbinden.');
    if (F.every((f) => f === 'entitaet')) {
      const selbst = von === nach, m = selbst ? { x: a.x, y: a.y + 130 } : { x: (a.x + z.x) / 2, y: (a.y + z.y) / 2 }, r = neuerKnoten(b, 'beziehung', m.x, m.y);
      verbinde(b, von, r.id); verbinde(b, r.id, nach, undefined, selbst ? { zweite: true } : {}); return { raute: r };
    }
    if (F.every((f) => f === 'beziehung')) nein('Zwischen zwei Beziehungen gehört eine Entität.');
  }
  if (von === nach && ['baum', 'mindmap', 'netzplan', 'anwendungsfall'].includes(b.art)) nein('Das lässt sich nicht mit sich selbst verbinden.');
  if (['baum', 'mindmap'].includes(b.art) && !notiz) {
    if (b.kanten.some((k) => k.nach === nach && !['notiz'].includes(knotenVon(b, k.von)?.form))) nein(`„${z.text}“ hat schon einen Elternknoten.`);
    if (nachfahren(b, nach).has(von)) nein('Das ergäbe einen Kreis, dann wäre es kein Baum mehr.');
  }
  if (b.art === 'netzplan' && !notiz && nachfahren(b, nach).has(von)) nein('Das ergäbe einen Kreis: Ein Paket müsste auf sich selbst warten.');
  if (!mehr.zweite && b.art !== 'zustand' && b.art !== 'klassen' && b.kanten.some((k) => k.von === von && k.nach === nach)) nein('Diese Verbindung gibt es schon.');
  if (a.form === 'ende') nein('Vom Endpunkt führt nichts weiter.');
  if (z.form === 'start') nein('Zum Startpunkt führt keine Verbindung hin.');
  const { zweite, ...rest } = mehr, k = { id: neueId(b.kanten, 'v'), von, nach, art: art ?? Object.keys(A.kanten)[0], text: '', ...rest };
  if (notiz) { k.art = Object.keys(A.kanten)[0]; k.lose = true; }
  if (['verzweigung', 'entscheidung'].includes(a.form) && !notiz && !k.text) { const da = b.kanten.filter((x) => x.von === von).map((x) => x.text); k.text = b.art === 'pap' ? (!da.includes('ja') ? 'ja' : !da.includes('nein') ? 'nein' : '') : ''; }
  if (b.art === 'relationen' && !notiz && k.art === 'fk') { const pk = z.felder.filter((f) => f.pk); for (const f of pk) { const name = /^(id|nr)$/i.test(f.name) ? `${z.text}_${f.name}` : f.name; if (!a.felder.some((x) => x.name === name)) a.felder.push({ name, typ: f.typ, pk: false, fk: true }); else a.felder.find((x) => x.name === name).fk = true; } }
  b.kanten.push(k); return k;
}
export function nachfahren(b, id, s = new Set()) { for (const k of b.kanten) if (k.von === id && !s.has(k.nach)) { s.add(k.nach); nachfahren(b, k.nach, s); } return s; }
/** Pfeilrichtung tauschen. Netzplan, Baum und Mindmap dürfen dabei keinen Kreis und keinen zweiten Elternknoten bekommen. */
export function dreheUm(b, k) {
  if (['netzplan', 'baum', 'mindmap'].includes(b.art) && !k.lose) {
    const ohne = { ...b, kanten: b.kanten.filter((x) => x !== k) };
    if (nachfahren(ohne, k.von).has(k.nach)) throw new Error('Umdrehen geht nicht: Dann würden die Pfeile einen Kreis bilden.');
    if (b.art !== 'netzplan' && ohne.kanten.some((x) => x.nach === k.von && !x.lose)) throw new Error(`Umdrehen geht nicht: „${knotenVon(b, k.von).text}“ hätte dann zwei Elternknoten.`);
  }
  [k.von, k.nach] = [k.nach, k.von]; [k.va, k.vb] = [k.vb, k.va]; [k.sv, k.sn] = [k.sn, k.sv];
}

// ---------------------------------------------------------------- Netzplan
/** Dauer eines Arbeitspakets: die führende Zahl („3 Tage“ → 3). null, wenn dort keine Zahl ab 0 steht. */
export const dauerVon = (n) => { const x = parseFloat(String(n.dauer ?? '').replace(',', '.')); return x >= 0 ? x : null; };
export function rechneNetz(b) {
  const P = b.knoten.filter((n) => n.form === 'paket'), E = b.kanten.filter((k) => P.some((n) => n.id === k.von) && P.some((n) => n.id === k.nach)), R = new Map(P.map((n) => [n.id, { FA: 0, FE: 0, SA: 0, SE: 0, GP: 0 }])), d = (n) => dauerVon(n) ?? 0;
  const ordnung = []; const da = new Set(); while (ordnung.length < P.length) { const l = P.filter((n) => !da.has(n.id) && E.filter((k) => k.nach === n.id).every((k) => da.has(k.von))); if (!l.length) return null; for (const n of l) { da.add(n.id); ordnung.push(n); } }
  for (const n of ordnung) { const r = R.get(n.id); r.FA = Math.max(0, ...E.filter((k) => k.nach === n.id).map((k) => R.get(k.von).FE)); r.FE = r.FA + d(n); }
  const dauer = Math.max(0, ...[...R.values()].map((r) => r.FE));
  for (const n of [...ordnung].reverse()) { const r = R.get(n.id), f = E.filter((k) => k.von === n.id); r.SE = f.length ? Math.min(...f.map((k) => R.get(k.nach).SA)) : dauer; r.SA = r.SE - d(n); r.GP = Math.round((r.SA - r.FA) * 1000) / 1000; r.kritisch = r.GP === 0 && P.length > 1; }
  return { dauer, R, ordnung, kritisch: ordnung.filter((n) => R.get(n.id).kritisch) };
}
/** „A → C → D“; bei mehreren kritischen Pfaden jeder für sich */
export function kritischText(b, r) {
  const pfade = [], geh = (n, w) => { if (pfade.length > 20) return; const z = r.R.get(n.id), l = b.kanten.filter((k) => k.von === n.id && !w.includes(k.nach)).map((k) => r.kritisch.find((x) => x.id === k.nach)).filter((x) => x && Math.abs(r.R.get(x.id).FA - z.FE) < 1e-6), neu = [...w, n.id]; if (l.length) l.forEach((x) => geh(x, neu)); else pfade.push(neu.map((i) => knotenVon(b, i).text).join(' → ')); };
  for (const n of r.kritisch) if (r.R.get(n.id).FA === 0 && !b.kanten.some((k) => k.nach === n.id && r.kritisch.some((x) => x.id === k.von))) geh(n, []);
  if (pfade.length < 2) return `kritischer Pfad ${pfade[0] ?? 'keiner'}`; const mehr = pfade.length - 3;
  return `${pfade.length > 20 ? 'viele' : pfade.length} kritische Pfade: ${pfade.slice(0, 3).join(' · ')}${mehr > 0 ? ' …' : ''}`;
}
/** Knoten eines Blatts mit Maßen und gerechneten Werten, bereit zum Zeichnen. */
export function bereit(b) {
  const netz = /*[g-zeiten*/ b.art === 'netzplan' && !b.verdeckt ? rechneNetz(b) : /*]*/ null;
  const kn = b.knoten.map((n) => mitMass(netz && n.form === 'paket' ? { ...n, netz: netz.R.get(n.id) } : n));
  const kritisch = (k) => netz?.R.get(k.von)?.kritisch && netz.R.get(k.nach)?.kritisch && netz.R.get(k.von).FE === netz.R.get(k.nach).FA;
  const kanten = b.kanten.map((k) => ({ ...k, ...(k.lose ? { linie: 'gerade' } : {}), ...(kritisch(k) ? { rot: true } : {}) }));
  return { knoten: kn, kanten };
}

// ---------------------------------------------------------------- Klassen: unlesbare Zeilen
// Großzügig gefasst (UML erlaubt „/ abgeleitet“, {readOnly}, [0..*]): gemeldet wird nur, was sicher keins von beiden ist
const UML_NAME = '[A-Za-zÄÖÜäöüß_][\\wÄÖÜäöüß]*', UML_STEREO = '(?:«[^»]*»|<<[^>]*>>)', UML_VOR = `^[+\\-−#~]?\\s*/?\\s*(?:(?:\\{[^}]*\\}|${UML_STEREO})\\s*)?(?:(?:static|abstract|final|const|readonly)\\s+)*`;
const ATTRIBUT = new RegExp(`${UML_VOR}${UML_NAME}(?:\\s*\\[[^\\]]*\\])?\\s*(?::[^=]+)?(?:=.+)?(?:\\{[^}]*\\})?;?$`, 'i'), METHODE = new RegExp(`${UML_VOR}${UML_NAME}\\s*\\(.*\\)\\s*(?::.+)?(?:(?:\\{[^}]*\\}|${UML_STEREO})\\s*)?;?$`, 'i');
/** Meldungen zu den Zeilen einer Klasse, die nicht verstanden werden (sie fehlten sonst stumm im Python-Code und beim Prüfen).
    teil ('Attribut' | 'Methode'): nur was erklären kann, warum davon eines fehlt – auch wenn es im falschen Feld steht */
export function unklareMitglieder(n, teil = '') {
  const zeilen = (t) => String(t ?? '').split('\n').map((z) => z.trim()).filter((z) => z && !/^(\.{3}|…|-{2,}|_{2,}|\/\/.*|\{.*\})$/.test(z));
  const vorn = (z) => z.match(/^[+\-−#~]?\s*(string|str|int|integer|float|double|bool|boolean|char|void)\s+([\wÄÖÜäöüß]+)\s*(\(.*\))?;?$/i); // „String name“, wie in Java
  const sag = (z, sonst) => { const m = vorn(z), o = z.match(/^[+\-−#~]?\s*([\wÄÖÜäöüß]+)\s+(string|str|int|integer|float|double|bool|boolean|char)$/i); return `${n.text}: „${z}“ verstehe ich nicht. ${m ? `Der Typ steht hinten: ${m[2]}${m[3] ?? ''}: ${m[1]}.` : o ? `Zwischen Name und Typ gehört ein Doppelpunkt: ${o[1]}: ${o[2]}.` : sonst}`; };
  const gehoert = (z, was, wo) => `${n.text}: „${z}“ ist ${was} und gehört in das ${wo} Feld.`, attributig = (z) => !z.includes('(') && z.includes(':') && ATTRIBUT.test(z);
  const oben = zeilen(n.attribute).filter((z) => !ATTRIBUT.test(z) && !(teil === 'Attribut' && METHODE.test(z) && !vorn(z))), unten = zeilen(n.methoden).filter((z) => !METHODE.test(z) && !(teil === 'Methode' && attributig(z)));
  return [...oben.filter((z) => teil !== 'Methode' || METHODE.test(z)).map((z) => (METHODE.test(z) && !vorn(z) ? gehoert(z, 'eine Methode', 'untere') : sag(z, 'Schreib name: Typ, eines je Zeile.'))),
    ...unten.filter((z) => teil !== 'Attribut' || ATTRIBUT.test(z)).map((z) => (attributig(z) ? gehoert(z, 'ein Attribut', 'obere') : sag(z, /^[+\-−#~]?\s*[\wÄÖÜäöüß]+$/.test(z) ? `Methoden haben Klammern: ${z}().` : 'Schreib name(parameter): Typ.')))];
}
/** UML-Zusätze, die im Python-Gerüst keine Rolle spielen, damit die Zeile nicht stumm wegfällt */
const glatt = (z) => z.trim().replace(/;$/, '').replace(/^([+\-−#~]?)\s*\{abstract\}\s*/i, '$1 abstract ').replace(/\s*\{abstract\}$/i, '').replace(/\s*\{(?:readOnly|ordered|unique|frozen|query|id)\}\s*/gi, ' ').replace(/«[^»]*»|<<[^>]*>>/g, '').replace(/^([+\-−#~]?)\s*\/\s*/, '$1 ').replace(/^([+\-−#~]?)\s*(?:(?:final|const|readonly)\s+)+/i, '$1 ').replace(/^([+\-−#~]?\s*(?:static\s+)?[\wÄÖÜäöüß]+)\s*\[[^\]]*\](?=\s*[:=]|$)/, '$1').replace(/^([+\-−#~]?)\s*(?:(static)\s+)?abstract\s+/i, '$1 abstract ').trim();

// ---------------------------------------------------------------- Hinweise zum Diagramm
export function hinweise(b) {
  if (['gantt', 'kanban'].includes(b.art)) return planHinweise(b);
  const o = [], f = (text) => o.push({ art: 'fehler', text }), h = (text) => o.push({ art: 'hinweis', text }), K = b.knoten ?? [], von = (form) => K.filter((n) => n.form === form);
  const doppelt = (l, was) => { const da = new Set(); for (const n of l) { const t = n.text.trim().toLowerCase(); if (t && da.has(t)) f(`${was} „${n.text}“ gibt es doppelt.`); da.add(t); } };
  if (b.art === 'erm') {
    doppelt(von('entitaet'), 'Die Entität');
    for (const e of von('entitaet')) { const a = nachbarn(b, e.id).filter((x) => x.n.form === 'attribut'); if (a.length && !a.some((x) => x.n.schluessel) && !e.schwach && !nachbarn(b, e.id).some((x) => x.n.form === 'isa')) h(`„${e.text}“ hat noch kein Schlüsselattribut.`); }
    for (const r of von('beziehung')) {
      const l = nachbarn(b, r.id).filter((x) => x.n.form === 'entitaet');
      if (l.length < 2) h(`Die Beziehung „${r.text}“ verbindet noch keine zwei Entitäten.`); else if (l.some((x) => !x.k.text)) h(`An der Beziehung „${r.text}“ fehlt eine Kardinalität.`);
      if (nachbarn(b, r.id).some((x) => x.n.form === 'attribut') && l.length === 2 && l.some((x) => x.k.text === '1')) h(`Das Attribut an „${r.text}“ könnte auch an die Entität auf der n-Seite.`);
    }
    for (const a of von('attribut')) { const l = nachbarn(b, a.id); if (!l.length) h(`Das Attribut „${a.text}“ gehört noch zu nichts.`); const e = l.find((x) => x.n.form === 'entitaet')?.n; if (e && !a.schluessel) { const anderer = von('attribut').find((x) => x !== a && x.schluessel && x.text.toLowerCase() === a.text.toLowerCase()); if (anderer) h(`„${a.text}“ bei „${e.text}“ sieht nach einem Fremdschlüssel aus. Den gibt es erst im Relationenmodell.`); } }
  }
  if (b.art === 'relationen') { doppelt(von('tabelle'), 'Die Relation'); for (const t of von('tabelle')) { if (!t.felder.some((x) => x.pk)) h(`„${t.text}“ hat noch keinen Primärschlüssel.`); if (t.felder.filter((x) => x.fk).length && !b.kanten.some((k) => k.von === t.id || k.nach === t.id)) h(`Wohin zeigt der Fremdschlüssel in „${t.text}“?`); } }
  if (b.art === 'klassen') { doppelt(von('klasse'), 'Die Klasse'); const erbt = (id, s = new Set()) => { for (const k of b.kanten) if (k.von === id && k.art === 'vererbung' && !s.has(k.nach)) { s.add(k.nach); erbt(k.nach, s); } return s; }; for (const n of von('klasse')) if (erbt(n.id).has(n.id)) { f('Eine Klasse kann nicht von sich selbst erben, auch nicht über Umwege.'); break; } for (const n of von('klasse')) if (/^[a-zäöü]/.test(n.text)) h(`Klassennamen schreibt man groß: „${n.text}“.`); for (const n of von('klasse')) unklareMitglieder(n).forEach(h); }
  if (b.art === 'objekte') for (const n of von('objekt')) if (!n.text.includes(':')) h(`„${n.text}“: Schreib den Kopf als objekt: Klasse.`);
  if (b.art === 'pap' && K.length > 1) {
    const st = von('grenze').filter((n) => !b.kanten.some((k) => k.nach === n.id)); if (!st.length) h('Es fehlt ein Start, also ein „Start/Ende“, zu dem kein Pfeil führt.'); else if (st.length > 1) h('Es gibt mehrere Anfänge.');
    for (const n of K) { if (n.form === 'notiz') continue; const aus = b.kanten.filter((k) => k.von === n.id && !k.lose); if (n.form === 'verzweigung') { if (aus.length < 2) h(`„${n.text}“ braucht zwei Ausgänge.`); else if (aus.some((k) => !k.text)) h(`Beschrifte beide Ausgänge von „${n.text}“, zum Beispiel mit ja und nein.`); } else if (n.form !== 'grenze' && n.form !== 'verbinder') { if (!aus.length) h(`Nach „${n.text}“ geht es nicht weiter.`); if (aus.length > 1) f(`Aus „${n.text}“ führen mehrere Pfeile. Verzweigen darf nur die Raute.`); } }
    if (st.length === 1) { const er = nachfahren(b, st[0].id); if (!von('grenze').some((n) => er.has(n.id))) h('Vom Start aus wird kein Ende erreicht.'); }
  }
  if (b.art === 'aktivitaet' && K.length > 1) { if (!von('start').length) h('Es fehlt der Startpunkt.'); if (!von('ende').length) h('Es fehlt der Endpunkt.'); for (const n of von('entscheidung')) { const aus = b.kanten.filter((k) => k.von === n.id && !k.lose); if (aus.length > 1 && aus.some((k) => !k.text)) h('An der Entscheidung fehlt eine Bedingung, zum Beispiel [Preis bezahlt].'); } }
  if (b.art === 'zustand' && K.length > 1 && !von('start').length) h('Es fehlt der Startpunkt.');
  if (b.art === 'baum' && K.length) { const w = K.filter((n) => n.form !== 'notiz' && !b.kanten.some((k) => k.nach === n.id && !k.lose)); if (w.length > 1) h(`Es gibt ${w.length} Wurzeln, ein Baum hat genau eine.`); }
  /*[g-zeiten*/ if (b.art === 'netzplan') { for (const n of von('paket')) if (String(n.dauer ?? '').trim() && dauerVon(n) === null) h(`Die Dauer von „${n.text}“ ${/^\s*-\s*\d/.test(n.dauer) ? 'darf nicht negativ sein' : 'ist keine Zahl'}, gerechnet wird mit 0.`); const r = rechneNetz(b); if (!r) f('Die Pfeile bilden einen Kreis, deshalb lassen sich die Zeiten nicht berechnen.'); else if (r.ordnung.length > 1 && !b.verdeckt) o.push({ art: 'info', text: `Projektdauer ${zahl(r.dauer)}, ${kritischText(b, r)}` }); } /*]*/
  return o;
}
const zahl = (x) => String(x).replace('.', ',');

// ---------------------------------------------------------------- Anordnen
const kinderVon = (b, id) => b.kanten.filter((k) => k.von === id && !k.lose).map((k) => knotenVon(b, k.nach)).filter((n) => n && n.form !== 'notiz').sort((p, q) => p.x - q.x || p.y - q.y);
const wurzeln = (b) => b.knoten.filter((n) => n.form !== 'notiz' && !b.kanten.some((k) => k.nach === n.id && !k.lose));
const binaer = (b) => b.knoten.every((n) => n.form === 'kreis' || n.form === 'notiz') && b.knoten.every((n) => kinderVon(b, n.id).length <= 2);
/** Linkes und rechtes Kind nach der Lage auf dem Blatt. */
export const linksRechts = (b, n) => { const l = kinderVon(b, n.id); return l.length === 2 ? l : l.length === 1 ? (l[0].x < n.x ? [l[0], null] : [null, l[0]]) : [null, null]; };
export function ordneBaum(b) {
  let x0 = 0; const M = new Map(b.knoten.map((n) => [n.id, mitMass(n)])), zwei = binaer(b), W = wurzeln(b), start = W[0] ? { x: W[0].x, y: W[0].y } : null;
  const lauf = (n, y) => {
    const m = M.get(n.id), H = zwei ? 80 : 100;
    if (zwei) { const [l, r] = linksRechts(b, n); if (l) lauf(l, y + H); const x = x0 + m.b / 2; x0 += m.b + 8; if (r) lauf(r, y + H); n.x = x; n.y = y; return; }
    const k = kinderVon(b, n.id); if (!k.length) { n.x = x0 + m.b / 2; x0 += m.b + 26; } else { for (const c of k) lauf(c, y + H); n.x = (k[0].x + k.at(-1).x) / 2; const re = n.x + m.b / 2 + 26; if (re > x0) x0 = re; } n.y = y;
  };
  for (const w of W) { lauf(w, start.y); x0 += 40; }
  if (W[0]) { const dx = Math.round((start.x - W[0].x) / 2) * 2; for (const n of b.knoten) if (n.form !== 'notiz') n.x += dx; }
}
export function ordneMindmap(b) {
  const w = wurzeln(b)[0]; if (!w) return; const M = (n) => mitMass(n);
  const hoehe = (n) => { const k = kinder(n); return Math.max(M(n).h + 14, k.reduce((s, c) => s + hoehe(c), 0)); }, kinder = (n) => b.kanten.filter((k) => k.von === n.id && !k.lose).map((k) => knotenVon(b, k.nach)).filter(Boolean);
  const setze = (l, x, s, ymitte) => { let y = ymitte - l.reduce((a, c) => a + hoehe(c), 0) / 2; for (const c of l) { const hc = hoehe(c), m = M(c); c.x = x + (s * m.b) / 2; c.y = y + hc / 2; setze(kinder(c), c.x + s * (m.b / 2 + 50), s, c.y); y += hc; } };
  const alle = kinder(w), r = [], l = []; let hr = 0, hl = 0; alle.forEach((c, i) => { const h = hoehe(c); if (i < Math.ceil(alle.length / 2)) { r.push(c); hr += h; } else { l.push(c); hl += h; } }); void hr; void hl;
  setze(r, w.x + M(w).b / 2 + 60, 1, w.y); setze(l.reverse(), w.x - M(w).b / 2 - 60, -1, w.y);
}
/** Schichten: für Abläufe, Netzpläne, Klassen und Tabellen. */
export function ordneSchichten(b, quer = false) {
  const K = b.knoten.filter((n) => !['notiz', 'text', 'bereich', 'bahn'].includes(n.form)), M = new Map(K.map((n) => [n.id, mitMass(n)])), hoch = b.art === 'klassen';
  if (!K.length) return;
  const E = b.kanten.filter((k) => M.has(k.von) && M.has(k.nach) && k.von !== k.nach).map((k) => (hoch && ['vererbung', 'realisierung'].includes(k.art) ? [k.nach, k.von] : [k.von, k.nach]));
  const farbe = new Map(), vor = []; const tief = (id) => { farbe.set(id, 1); for (const [a, z] of E) if (a === id) { if (farbe.get(z) === 1) continue; vor.push([a, z]); if (!farbe.has(z)) tief(z); } farbe.set(id, 2); };
  for (const n of K) if (!E.some(([, z]) => z === n.id) && !farbe.has(n.id)) tief(n.id); for (const n of K) if (!farbe.has(n.id)) tief(n.id);
  const rang = new Map(K.map((n) => [n.id, 0])); for (let i = 0; i < K.length; i++) { let neu = false; for (const [a, z] of vor) if (rang.get(z) < rang.get(a) + 1) { rang.set(z, rang.get(a) + 1); neu = true; } if (!neu) break; }
  const S = []; for (const n of K) (S[rang.get(n.id)] ??= []).push(n);
  const pos = new Map(); S.forEach((l) => l.forEach((n, i) => pos.set(n.id, i)));
  for (let r = 0; r < 8; r++) for (const l of r % 2 ? [...S].reverse() : S) { const wert = (n) => { const q = vor.filter(([a, z]) => (r % 2 ? a : z) === n.id).map(([a, z]) => pos.get(r % 2 ? z : a)); return q.length ? q.reduce((s, x) => s + x, 0) / q.length : pos.get(n.id); }; const w = new Map(l.map((n) => [n, wert(n)])); l.sort((p, q) => w.get(p) - w.get(q)); l.forEach((n, i) => pos.set(n.id, i)); }
  const x0 = K.reduce((s, n) => s + n.x, 0) / K.length, y0 = Math.min(...K.map((n) => n.y)), l0 = Math.min(...K.map((n) => n.x)), breit = quer ? 'h' : 'b', dick = quer ? 'b' : 'h', luft = quer ? 34 : 46, stufe = quer ? 60 : b.art === 'klassen' || b.art === 'relationen' ? 74 : 46;
  const Q = new Map(); let tiefe = 0;
  S.forEach((l) => { let c = -(l.reduce((s, n) => s + M.get(n.id)[breit] + luft, -luft)) / 2; const d = Math.max(...l.map((n) => M.get(n.id)[dick])); for (const n of l) { const m = M.get(n.id)[breit]; Q.set(n, [c + m / 2, tiefe + d / 2]); c += m + luft; } tiefe += d + stufe; });
  // Einzelne Nachfolger unter ihren Vorgänger rücken
  for (let r = 0; r < 4; r++) for (const l of S) for (let i = 0; i < l.length; i++) { const n = l[i], q = vor.filter(([a, z]) => z === n.id || a === n.id).map(([a, z]) => Q.get(knotenVon(b, z === n.id ? a : z))[0]); if (!q.length) continue; const ziel = q.reduce((s, x) => s + x, 0) / q.length, p = Q.get(n), m = M.get(n.id)[breit] / 2, li = i ? Q.get(l[i - 1])[0] + M.get(l[i - 1].id)[breit] / 2 + luft + m : -1e9, re = i + 1 < l.length ? Q.get(l[i + 1])[0] - M.get(l[i + 1].id)[breit] / 2 - luft - m : 1e9; p[0] = Math.max(li, Math.min(re, ziel)); }
  for (const [n, [c, t]] of Q) { n.x = quer ? l0 + t : x0 + c; n.y = quer ? y0 + c : y0 + t; n.x = Math.round(n.x); n.y = Math.round(n.y); }
  for (const k of b.kanten) {
    delete k.m; delete k.sv; delete k.sn; if (k.lose || !M.has(k.von) || !M.has(k.nach) || k.von === k.nach) continue;
    const a = knotenVon(b, k.von), z = knotenVon(b, k.nach);
    if (rang.get(k.nach) <= rang.get(k.von) && !hoch) { if (quer) { k.sv = 'u'; k.sn = 'u'; } else { k.sv = 'r'; k.sn = 'r'; } } // Rückweg außen herum
    else if (!quer && ['verzweigung', 'entscheidung'].includes(a.form) && Math.abs(z.x - a.x) > 24) k.sv = z.x < a.x ? 'l' : 'r';
  }
}
/** Attribute gleichmäßig um ihre Entität oder Beziehung legen, frei von den Linien zu den Nachbarn. */
export function ordneAttribute(b, nur) {
  for (const e of b.knoten.filter((n) => ['entitaet', 'beziehung', 'attribut'].includes(n.form) && (!nur || nur === n.id))) {
    const l = nachbarn(b, e.id).filter((x) => x.n.form === 'attribut' && (e.form !== 'attribut' || x.k.von === e.id)).map((x) => x.n); if (!l.length || (e.form === 'attribut' && nachbarn(b, e.id).length === l.length && l.length === 1)) continue;
    const em = mitMass(e), sperre = nachbarn(b, e.id).filter((x) => !l.includes(x.n)).map((x) => Math.atan2(x.n.y - e.y, x.n.x - e.x));
    const winkel = [-90, -125, -55, 90, 125, 55, -155, -25, 155, 25, 180, 0].map((g) => (g * Math.PI) / 180).filter((w) => sperre.every((s) => Math.abs(Math.atan2(Math.sin(s - w), Math.cos(s - w))) > 0.62));
    const gesetzt = b.knoten.filter((n) => !l.includes(n)).map(mitMass);
    // Je Attribut der nächste freie Platz: erst die Richtung, dann so weit nach außen, bis nichts mehr überdeckt ist.
    const belegt = new Set(); for (const a of l) {
      const m = mitMass(a); let best = null;
      winkel.forEach((w, i) => { for (let d = 0; d <= 160; d += 10) { const x = e.x + Math.cos(w) * ((em.b + m.b) / 2 + 22 + d), y = e.y + Math.sin(w) * ((em.h + m.h) / 2 + 30 + d), voll = gesetzt.reduce((s, q) => s + Math.max(0, (q.b + m.b) / 2 + 8 - Math.abs(q.x - x)) * Math.max(0, (q.h + m.h) / 2 + 6 - Math.abs(q.y - y)), 0), preis = voll * 5 + (voll ? 500 : 0) + (belegt.has(i) ? 300 : 0) + i * 8 + d; if (!best || preis < best.preis) best = { preis, x, y, i }; } });
      if (best) { belegt.add(best.i); a.x = Math.round(best.x); a.y = Math.round(best.y); gesetzt.push(mitMass(a)); }
    }
  }
}
export function ordne(b) { if (b.art === 'baum') ordneBaum(b); else if (b.art === 'mindmap') ordneMindmap(b); else if (b.art === 'erm') ordneAttribute(b); else ordneSchichten(b, b.art === 'netzplan' || b.art === 'objekte' || b.art === 'zustand'); }

// ---------------------------------------------------------------- Umwandeln
const spalte = (t) => t.trim().replace(/[^\wÄÖÜäöüß]+/g, '_').replace(/^_|_$/g, '') || 'Feld';
/** Datentyp aus dem Attributnamen raten: nur Wortende oder ganzes Wort, „Halter“ ist kein Alter. Telefonnummer und PLZ bleiben Text (führende Null). */
const rat = (name) => {
  const n = name.replace(/_\d+$/, ''); if (/telefon|handy|mobil|fax|plz|postleitzahl|iban|isbn|haus_?n(umme)?r/i.test(n)) return 'TEXT';
  if (/(nr|nummer|zahl|menge|jahr|jahrgang|dauer|stück|kapazität|kapazitaet)$|^anzahl|(^|_|mindest|höchst|hoechst|eintritts|max|min)alter$|(^|_)id$/i.test(n) || /[a-zäöü](I[Dd]|Alter)$/.test(n)) return 'INTEGER';
  return /(preis|kosten|betrag|gewicht|note$|größe|flaeche|fläche)/i.test(n) ? 'REAL' : 'TEXT';
};
const viele = (t) => { const s = (t ?? '').replace(/\s/g, ''); return s && !/^(1|0\.\.1|\(?[01],1\)?)$/i.test(s); };
/** ER-Modell in ein Relationenmodell überführen, nach den Regeln der Seite 1.11. */
export function ermZuRelationen(b) {
  const r = neuesBlatt('relationen'), T = new Map(), text = [];
  const attribute = (n) => nachbarn(b, n.id).filter((x) => x.n.form === 'attribut').flatMap((x) => { const teile = nachbarn(b, x.n.id).filter((y) => y.n.form === 'attribut' && y.n !== n).map((y) => y.n); return teile.length ? teile : [x.n]; }).filter((a) => !a.abgeleitet);
  const feld = (a) => ({ name: spalte(a.text), typ: rat(a.text), pk: !!a.schluessel, fk: false });
  const fremd = (ziel, o = {}) => { const t = T.get(ziel.id); return t.felder.filter((f) => f.pk).map((f) => ({ name: (o.vor ?? '') + (/^(id|nr|name|nummer)$/i.test(f.name) ? `${t.text}_${f.name}` : f.name), typ: f.typ, pk: !!o.pk, fk: true })); };
  const dazu = (t, l) => { const neu = []; for (const f of l) { let name = f.name, i = 2; while (t.felder.some((x) => x.name === name)) name = `${f.name}_${i++}`; neu.push(name); t.felder.push({ ...f, name }); } return neu; };
  for (const e of b.knoten.filter((n) => n.form === 'entitaet')) {
    const t = neuerKnoten(r, 'tabelle', e.x, e.y, { text: spalte(e.text), felder: attribute(e).filter((a) => !a.mehrwertig).map(feld) }); T.set(e.id, t);
    t.felder.sort((p, q) => q.pk - p.pk);
    if (!t.felder.some((f) => f.pk) && !e.schwach && !nachbarn(b, e.id).some((x) => x.n.form === 'isa')) { t.felder.unshift({ name: `${t.text}_id`, typ: 'INTEGER', pk: true, fk: false }); text.push(`${t.text}: Es gab kein Schlüsselattribut, deshalb kam ${t.text}_id dazu.`); }
  }
  for (const i of b.knoten.filter((n) => n.form === 'isa')) { const l = nachbarn(b, i.id).filter((x) => x.n.form === 'entitaet').sort((p, q) => p.n.y - q.n.y), ober = l.find((x) => x.k.nach === i.id && x.k.von !== i.id && b.kanten.indexOf(x.k) === Math.min(...l.map((y) => b.kanten.indexOf(y.k)))) ?? l[0]; if (!ober) continue; for (const u of l) if (u !== ober) { const t = T.get(u.n.id); if (!t.felder.some((f) => f.pk)) t.felder.unshift(...fremd(ober.n, { pk: true })); else dazu(t, fremd(ober.n)); verbindeRoh(r, t, T.get(ober.n.id)); text.push(`${t.text} übernimmt den Schlüssel von ${T.get(ober.n.id).text}.`); } }
  for (const z of b.knoten.filter((n) => n.form === 'beziehung')) {
    const l = nachbarn(b, z.id).filter((x) => x.n.form === 'entitaet'), at = attribute(z).map((a) => ({ ...feld(a), pk: false })); if (l.length < 2) continue;
    const [p, q] = l, n = l.filter((x) => viele(x.k.text));
    if (l.length === 2 && n.length < 2) {
      const [viel, eins] = n[0] === q ? [q, p] : [p, q], t = T.get(viel.n.id), e = T.get(eins.n.id), selbst = viel.n === eins.n, f = fremd(eins.n, { vor: selbst ? `${spalte(z.text)}_` : '', pk: viel.n.schwach });
      dazu(t, f); dazu(t, at); verbindeRoh(r, t, e, n.length ? 'fk' : 'einseins');
      text.push(`${z.text}: ${n.length ? '1:n' : '1:1'}, der Fremdschlüssel steht bei ${t.text}${n.length ? ' auf der n-Seite' : ''}.`);
    } else {
      let name = spalte(z.text); name = name[0].toUpperCase() + name.slice(1); while (r.knoten.some((k) => k.text === name)) name += '_2';
      const t = neuerKnoten(r, 'tabelle', z.x, z.y, { text: name, felder: [] }); for (const x of l) { dazu(t, fremd(x.n, { pk: true })); verbindeRoh(r, t, T.get(x.n.id)); } dazu(t, at);
      text.push(`${z.text}: ${l.length > 2 ? 'mehrstellig' : 'm:n'}, dafür kommt die eigene Relation ${name} mit zusammengesetztem Schlüssel.`);
    }
  }
  for (const e of b.knoten.filter((n) => n.form === 'entitaet')) for (const a of attribute(e).filter((x) => x.mehrwertig)) { const t = neuerKnoten(r, 'tabelle', a.x, a.y, { text: spalte(a.text), felder: [] }); dazu(t, fremd(e, { pk: true })); dazu(t, [{ ...feld(a), pk: true }]); verbindeRoh(r, t, T.get(e.id)); text.push(`${a.text}: mehrwertig, deshalb eine eigene Relation.`); }
  for (const k of r.knoten) { k.x *= 1.05; k.y *= 1.35; }
  trenne(r); return { blatt: r, text };
}
const verbindeRoh = (b, a, z, art = 'fk') => b.kanten.push({ id: neueId(b.kanten, 'v'), von: a.id, nach: z.id, art, text: '' });
/** Überlappende Knoten auseinanderschieben. */
export function trenne(b, luft = 50) { for (let r = 0; r < 120; r++) { let ruhig = true; const M = b.knoten.map(mitMass); for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { const p = M[i], q = M[j], ux = (p.b + q.b) / 2 + luft - Math.abs(p.x - q.x), uy = (p.h + q.h) / 2 + luft - Math.abs(p.y - q.y); if (ux > 0 && uy > 0) { ruhig = false; const a = b.knoten[i], z = b.knoten[j]; if (ux < uy) { const s = p.x <= q.x ? 1 : -1; a.x -= (s * ux) / 2; z.x += (s * ux) / 2; } else { const s = p.y <= q.y ? 1 : -1; a.y -= (s * uy) / 2; z.y += (s * uy) / 2; } M[i] = mitMass(a); M[j] = mitMass(z); } } if (ruhig) break; } for (const n of b.knoten) { n.x = Math.round(n.x / 10) * 10; n.y = Math.round(n.y / 10) * 10; } }
export const relationenText = (b) => b.knoten.filter((n) => n.form === 'tabelle').map((t) => `${t.text}(${t.felder.map((f) => (f.fk ? '↑' : '') + f.name + (f.pk ? '*' : '')).join(', ')})`).join('\n');
const ohneNr = (s) => norm(String(s).replace(/_\d+$/, ''));
/** Die Fremdschlüsselfelder von t, die auf den Schlüssel von z zeigen; stufe 0 = Name passt genau, 1 = auch mit Rolle davor (Chef_KundenNr), 2 = irgendwie ähnlich */
function fkFelder(t, z, frei, stufe) {
  const l = [], n = (s) => norm(s);
  for (const g of z.felder.filter((f) => f.pk)) {
    const passt = [(f) => f.name === g.name, (f) => (n(g.name) !== 'nr' && ohneNr(f.name) === n(g.name)) || ohneNr(f.name) === n(z.text + g.name), ...(stufe > 0 ? [(f) => ohneNr(f.name).endsWith(n(z.text + g.name)) || (n(g.name).length > 2 && ohneNr(f.name).endsWith(n(g.name)))] : []), ...(stufe > 1 ? [(f) => n(f.name).includes(n(g.name)) || n(f.name).includes(n(z.text))] : [])];
    let x; for (const p of passt) if ((x = frei.find((f) => !l.includes(f) && f !== g && p(f)))) break;
    if (!x) return null; l.push(x);
  }
  return l.length ? l : null;
}
const RELATION = /^([^(]+)\((.*)\)\s*;?$/;
/** Nummern der Zeilen, die keine Relation ergeben und beim Übernehmen verloren gingen */
export const unklareZeilen = (text) => text.split('\n').flatMap((z, i) => (z.trim() && !RELATION.test(z.trim()) ? [i + 1] : []));
/** „Kunde(KundenNr*, Name, ↑OrtNr)“ je Zeile; * = Primärschlüssel, ↑ = Fremdschlüssel */
export function relationenAusText(text, alt) {
  const b = neuesBlatt('relationen');
  text.split('\n').forEach((z) => { const m = z.trim().match(RELATION); if (!m) return; const i = b.knoten.length; neuerKnoten(b, 'tabelle', (i % 3) * 280, Math.floor(i / 3) * 240, { text: m[1].trim(), felder: m[2].split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const name = x.replace(/^[↑^]\s*|[*]/g, '').replace(/\*$/, '').trim(); return { name, typ: rat(name), pk: /\*/.test(x), fk: /^[↑^]/.test(x) }; }) }); });
  for (const t of b.knoten) { // Wohin zeigt ein Fremdschlüssel? Erst die bisherigen Pfeile, dann der Name: KundenNr, Kunde_ID, Chef_Kunde_ID, BestellNr_2
    const frei = t.felder.filter((f) => f.fk), vorher = alt?.knoten.find((x) => x.form === 'tabelle' && x.text === t.text), roh = ohneNr;
    const nehme = (z, art) => { const l = fkFelder(t, z, frei, 1); if (!l) return false; for (const f of l) frei.splice(frei.indexOf(f), 1); verbindeRoh(b, t, z, art); return true; };
    for (const k of vorher ? alt.kanten.filter((x) => x.von === vorher.id && ['fk', 'einseins'].includes(x.art)) : []) { const z = b.knoten.find((x) => x.text === knotenVon(alt, k.nach)?.text); if (z) nehme(z, k.art); }
    const guete = (z) => { const g = z.felder.filter((x) => x.pk); return (z === t ? -3 : 0) + (g.every((x) => x.fk) ? -2 : 0) + g.length + (g.some((x) => /^(id|nr)$/.test(norm(x.name))) ? 0 : 0.5); };
    const eigen = (z) => frei.some((f) => z.felder.some((g) => g.pk && roh(f.name).endsWith(norm(z.text + g.name))));
    for (const z of [...b.knoten].sort((p, q) => eigen(q) - eigen(p) || guete(q) - guete(p))) while (nehme(z));
    for (const f of [...frei]) { const z = b.knoten.find((x) => x !== t && norm(f.name).startsWith(norm(x.text)) && !b.kanten.some((k) => k.von === t.id && k.nach === x.id)); if (z) { verbindeRoh(b, t, z); frei.splice(frei.indexOf(f), 1); } }
  }
  if (b.knoten.length) { ordneSchichten(b); trenne(b); } return b;
}
export function relationenZuSql(b) {
  const T = b.knoten.filter((n) => n.form === 'tabelle'), q = (s) => (/^[A-Za-zÄÖÜäöüß_][\wÄÖÜäöüß]*$/.test(s) && !SQLWORT.has(s.toLowerCase()) ? s : `"${s.replaceAll('"', '""')}"`);
  const ziele = (t) => { // die eindeutigen Zuordnungen zuerst, damit keine unscharfe ein fremdes Feld wegnimmt
    const frei = t.felder.filter((f) => f.fk), offen = b.kanten.filter((x) => x.von === t.id && ['fk', 'einseins'].includes(x.art)).map((k) => ({ k, z: T.find((x) => x.id === k.nach) })).filter((x) => x.z);
    for (const stufe of [0, 1, 2]) for (const o of offen) if (!o.l && (o.l = fkFelder(t, o.z, frei, stufe))) for (const f of o.l) frei.splice(frei.indexOf(f), 1);
    return offen.filter((o) => o.l).map((o) => ({ l: o.l, z: o.z, pk: o.z.felder.filter((f) => f.pk), eins: o.k.art === 'einseins' }));
  };
  const fertig = [], rest = [...T]; while (rest.length) { let i = rest.findIndex((t) => ziele(t).every((x) => x.z === t || fertig.includes(x.z))); if (i < 0) i = 0; fertig.push(rest.splice(i, 1)[0]); }
  return fertig.map((t) => {
    const pk = t.felder.filter((f) => f.pk), zi = ziele(t), z = t.felder.map((f) => `  ${q(f.name)} ${f.typ || 'TEXT'}${pk.length === 1 && f.pk ? ' PRIMARY KEY' : ''}${zi.some((x) => x.eins && x.l.length === 1 && x.l[0] === f) ? ' UNIQUE' : ''}`);
    if (pk.length > 1) z.push(`  PRIMARY KEY (${pk.map((f) => q(f.name)).join(', ')})`);
    for (const x of zi) z.push(`  FOREIGN KEY (${x.l.map((f) => q(f.name)).join(', ')}) REFERENCES ${q(x.z.text)} (${x.pk.map((f) => q(f.name)).join(', ')})`);
    return `CREATE TABLE ${q(t.text)} (\n${z.join(',\n')}\n);`;
  }).join('\n\n');
}
// Alle Schlüsselwörter von SQLite: Als Name brauchen sie Anführungszeichen („Alter“, „Set“, „To“ …)
const SQLWORT = new Set('abort action add after all alter always analyze and as asc attach autoincrement before begin between by cascade case cast check collate column commit conflict constraint create cross current current_date current_time current_timestamp database default deferrable deferred delete desc detach distinct do drop each else end escape except exclude exclusive exists explain fail filter first following for foreign from full generated glob group groups having if ignore immediate in index indexed initially inner insert instead intersect into is isnull join key last left like limit match materialized natural no not nothing notnull null nulls of offset on or order others outer over partition plan pragma preceding primary query raise range recursive references regexp reindex release rename replace restrict returning right rollback row rows savepoint select set table temp temporary then ties to transaction trigger unbounded union unique update using vacuum values view virtual when where window with without'.split(' '));
const ident = (s) => s.trim().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/[^\w]+/g, '_').replace(/^(\d)/, '_$1') || 'x';
const PYTYP = { string: 'str', text: 'str', str: 'str', int: 'int', integer: 'int', ganzzahl: 'int', float: 'float', double: 'float', real: 'float', kommazahl: 'float', bool: 'bool', boolean: 'bool', void: 'None', none: 'None', list: 'list', liste: 'list', dict: 'dict' };
export function klassenZuPython(b) {
  const K = b.knoten.filter((n) => n.form === 'klasse'), name = (n) => ident(n.text), E = (n, ...a) => b.kanten.filter((k) => k.von === n.id && a.includes(k.art)).map((k) => ({ k, z: knotenVon(b, k.nach) })).filter((x) => x.z?.form === 'klasse');
  const typ = (t) => { const s = (t ?? '').trim(); return PYTYP[s.toLowerCase()] ?? (/^[\w[\], ]+$/.test(s) ? s.replace(/\b\w+\b/g, (w) => PYTYP[w.toLowerCase()] ?? w) : ''); }, sicht = (v, n) => (/^__/.test(n) ? n : v === '-' || v === '−' ? '__' + n : v === '#' ? '_' + n : n);
  const attr = (n) => (n.attribute ?? '').split('\n').map((z) => glatt(z).match(/^([+\-−#~]?)\s*(static\s+)?([\wÄÖÜäöüß]+)\s*(?::\s*([^=]+?))?\s*(?:=\s*(.+))?$/)).filter(Boolean).map((m) => ({ roh: ident(m[3]), n: sicht(m[1], ident(m[3])), t: typ(m[4]), w: m[5], s: !!m[2] }));
  const vorgabe = (t) => ({ int: '0', float: '0.0', str: '""', bool: 'False', list: '[]', dict: '{}' }[t] ?? (t.startsWith('list') ? '[]' : 'None'));
  const alleParam = (n, da = new Set()) => { if (da.has(n)) return []; da.add(n); return [...E(n, 'vererbung').flatMap((x) => alleParam(x.z, da)), ...attr(n).filter((a) => !a.s && a.w === undefined && !a.t.startsWith('list')).map((a) => [a.roh, a.t])]; };
  const fertig = [], rest = [...K]; while (rest.length) { let i = rest.findIndex((n) => E(n, 'vererbung', 'realisierung').every((x) => fertig.includes(x.z))); if (i < 0) i = 0; fertig.push(rest.splice(i, 1)[0]); }
  const abstrakt = K.some((n) => n.stereotyp || (n.methoden ?? '').split('\n').some((z) => /^[+\-−#~]?\s*abstract\s/.test(glatt(z))));
  // Python wertet Anmerkungen beim Anlegen der Klasse aus: Was es dann noch nicht gibt, muss in Anführungszeichen stehen
  const schon = new Set(['str', 'int', 'float', 'bool', 'None', 'list', 'dict', 'set', 'tuple', 'object', 'bytes']), alle = new Set([...schon, ...K.map(name)]);
  const an = (t, da = schon) => ((t.match(/[A-Za-z_]\w*/g) ?? []).every((w) => da.has(w)) ? t : `"${t}"`), mitTyp = (t, da) => (t ? ': ' + an(t, da) : '');
  const aus = fertig.map((n) => {
    const eltern = [...E(n, 'vererbung', 'realisierung').map((x) => name(x.z)), ...(n.stereotyp ? ['ABC'] : [])], z = [`class ${name(n)}${eltern.length ? `(${eltern.join(', ')})` : ''}:`], A = attr(n);
    for (const a of A.filter((x) => x.s)) z.push(`    ${a.n}${mitTyp(a.t)} = ${a.w ?? vorgabe(a.t)}`);
    const geerbt = E(n, 'vererbung').flatMap((x) => alleParam(x.z)), eigen = A.filter((a) => !a.s), mth = (n.methoden ?? '').split('\n').map((t) => glatt(t).match(/^([+\-−#~]?)\s*(static\s+|abstract\s+)?([\wÄÖÜäöüß]+)\s*\((.*?)\)\s*(?::\s*(.+))?$/)).filter(Boolean);
    const teile = [...E(n, 'komposition').map((x) => ({ ...x, a: 'neu' })), ...E(n, 'aggregation', 'gerichtet', 'assoziation').map((x) => ({ ...x, a: 'kennt' }))].map((x) => { const v = viele(x.k.vb), nm = ident((x.k.vb ?? '').match(/[A-Za-zÄÖÜäöü_]\w*$/)?.[0] ?? (name(x.z)[0].toLowerCase() + name(x.z).slice(1)) + (v ? '_liste' : '')); return { nm, v, z: name(x.z), a: x.a, da: eigen.some((e) => e.roh === nm || new RegExp(`\\b${name(x.z)}\\b`).test(e.t)), leer: !alleParam(x.z).length }; }).filter((t) => !t.da);
    const param = eigen.filter((a) => a.w === undefined && !a.t.startsWith('list')), kopf = ['self', ...geerbt.map(([p, t]) => p + mitTyp(t)), ...param.map((a) => a.roh + mitTyp(a.t))];
    if (eigen.length || teile.length || (geerbt.length && param.length)) {
      if (z.length > 1) z.push(''); z.push(`    def __init__(${kopf.join(', ')}):`);
      if (E(n, 'vererbung').length) z.push(`        super().__init__(${geerbt.map(([p]) => p).join(', ')})`);
      for (const a of eigen) z.push(`        self.${a.n}${mitTyp(a.t, alle)} = ${a.w ?? (a.t.startsWith('list') ? '[]' : a.roh)}`);
      for (const t of teile) z.push(t.v ? `        self.${t.nm}: list[${t.z}] = []` : t.a === 'neu' && t.leer ? `        self.${t.nm} = ${t.z}()` : `        self.${t.nm} = None  # ${t.z}`);
    }
    for (const m of mth) { const f = ident(m[3]); if (f === name(n) || f === '__init__') continue; if (z.length > 1) z.push(''); const st = /static/.test(m[2] ?? ''), ab = /abstract/.test(m[2] ?? '') || n.stereotyp === 'interface', p = liste(m[4]).filter(Boolean).map((x) => { const [nm, t] = x.split(':'); return ident(nm) + mitTyp(typ(t)); }), r = typ(m[5]); if (st) z.push('    @staticmethod'); if (ab) z.push('    @abstractmethod'); z.push(`    def ${sicht(m[1], f)}(${[...(st ? [] : ['self']), ...p].join(', ')})${r ? ` -> ${an(r)}` : ''}:`, '        pass'); }
    schon.add(name(n)); if (z.length === 1) z.push('    pass'); return z.join('\n');
  });
  return (abstrakt ? 'from abc import ABC, abstractmethod\n\n\n' : '') + aus.join('\n\n\n') + '\n';
}
/** Aus der Klassenliste der Python-App (klassen(code)) ein Klassendiagramm machen. */
export function klassenAusListe(l) {
  const b = neuesBlatt('klassen'), sicht = (n) => (/^__.*__$/.test(n) ? '+ ' + n : n.startsWith('__') ? '- ' + n.slice(2) : n.startsWith('_') ? '# ' + n.slice(1) : '+ ' + n), M = new Map();
  const mitStatic = (x) => { const s = sicht(x.name); return `${s.slice(0, 2)}${x.statisch ? 'static ' : ''}${s.slice(2)}`; };
  l.forEach((k, i) => M.set(k.name, neuerKnoten(b, 'klasse', (i % 3) * 300, Math.floor(i / 3) * 260, { text: k.name, stereotyp: k.eltern.includes('ABC') ? 'abstrakt' : '', attribute: k.attribute.map((a) => mitStatic(a) + (a.typ ? ': ' + a.typ : '')).join('\n'), methoden: k.methoden.map((m) => `${mitStatic(m)}(${m.params.join(', ')})${m.ergebnis ? ': ' + m.ergebnis.replace(/^(null|None)$/, 'void').replace(/\bnull\b/g, 'None') : ''}`).join('\n') })));
  const kante = (a, z, art) => b.kanten.push({ id: neueId(b.kanten, 'v'), von: M.get(a).id, nach: M.get(z).id, art, text: '' });
  for (const k of l) { for (const e of k.eltern) if (M.has(e)) kante(k.name, e, 'vererbung'); for (const z of k.kennt) if (z !== k.name && !k.eltern.includes(z)) kante(k.name, z, 'gerichtet'); }
  ordneSchichten(b); return b;
}
/*[g-pykl*/
/** Die Klassen aus einem Python-Programm. Was nur im Klassenrumpf steht (anzahl = 0), gehört der Klasse und wird unterstrichen. */
export async function klassenAusPython(code) {
  code = code.replace(/(?<![^\n])[ \t\f\r]+$/, ''); // eine letzte Zeile nur aus Leerzeichen hielte der Parser für ein falsches Zeichen
  const { klassen } = await import('../python/diagramme.js'), { parse } = await import('../../vendor/pyparser.js');
  const rumpf = new Map(parse(code).body.filter((c) => c.type === 'ClassDef' && !c.decorators?.length).map((c) => [c.name, new Set(c.body.filter((x) => x.type === 'Assign').map((x) => x.targets[0].id))]));
  return klassen(code).map((k) => ({ ...k, attribute: k.attribute.map((a) => ({ ...a, statisch: !!rumpf.get(k.name)?.has(a.name) && !new RegExp(`\\bself\\.${a.name}\\s*(:[^=\\n]*)?=(?!=)`).test(code) })) }));
}
/*]*/
/** Netzplan → Gantt-Diagramm: jeder Vorgang an seiner frühesten Lage */
export function netzZuGantt(b) {
  const r = rechneNetz(b), g = { ...neuesBlatt('gantt', b.name + ' (Gantt)') }; if (!r) return g; const l = [...r.ordnung].sort((p, q) => r.R.get(p.id).FA - r.R.get(q.id).FA), M = new Map(l.map((n, i) => [n.id, 'v' + (i + 1)]));
  g.vorgaenge = l.map((n) => { const z = r.R.get(n.id), dauer = z.FE - z.FA; return { id: M.get(n.id), text: n.text, start: z.FA + 1, dauer, nach: b.kanten.filter((k) => k.nach === n.id && M.has(k.von)).map((k) => M.get(k.von)), ...(dauer ? {} : { meilenstein: true }) }; }); return g;
}
export function ganttZuNetz(g) {
  const b = neuesBlatt('netzplan', g.name + ' (Netzplan)'), M = new Map(g.vorgaenge.map((v) => [v.id, neuerKnoten(b, 'paket', 0, 0, { text: v.text, dauer: v.meilenstein ? 0 : v.dauer })]));
  for (const v of g.vorgaenge) for (const a of v.nach) verbinde(b, M.get(a).id, M.get(v.id).id); ordne(b); return b;
}
export function durchlauf(b) {
  const w = wurzeln(b).filter((n) => ['kreis', 'blatt'].includes(n.form))[0], o = { prae: [], in: [], post: [], ebenen: [] }; if (!w) return o; const zwei = b.knoten.every((n) => kinderVon(b, n.id).length <= 2);
  const lauf = (n) => { if (!n) return; o.prae.push(n.text); if (zwei) { const [l, r] = linksRechts(b, n); lauf(l); o.in.push(n.text); lauf(r); } else kinderVon(b, n.id).forEach(lauf); o.post.push(n.text); }; lauf(w);
  let s = [w]; o.hoehe = 0; while (s.length) { o.hoehe++; o.ebenen.push(...s.map((n) => n.text)); s = s.flatMap((n) => kinderVon(b, n.id)); } if (!zwei) o.in = null; o.zwei = zwei; return o;
}
const vergleich = (a, z) => { const p = Number(String(a).replace(',', '.')), q = Number(String(z).replace(',', '.')); return Number.isNaN(p) || Number.isNaN(q) ? String(a).localeCompare(String(z), 'de') : p - q; };
export const istSuchbaum = (b) => { const l = durchlauf(b).in; return !!l && l.every((x, i) => !i || vergleich(l[i - 1], x) < 0); };
export function fuegeInSuchbaum(b, werte) {
  const schon = [];
  for (const w of werte) { let n = wurzeln(b).find((x) => x.form === 'kreis'); if (!n) { neuerKnoten(b, 'kreis', 300, 80, { text: w }); continue; } for (;;) { const v = vergleich(w, n.text); if (!v) { schon.push(w); break; } const [l, r] = linksRechts(b, n), z = v < 0 ? l : r; if (z) { n = z; continue; } const k = neuerKnoten(b, 'kreis', n.x + (v < 0 ? -50 : 50), n.y + 80, { text: w }); b.kanten.push({ id: neueId(b.kanten, 'v'), von: n.id, nach: k.id, art: 'ast', text: '' }); break; } ordneBaum(b); }
  return schon;
}

// ---------------------------------------------------------------- Prüfen
export const norm = (s) => String(s ?? '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/nummer|_id\b|id$/g, 'nr').replace(/[^a-z0-9]/g, '');
export const gleich = (ist, soll) => String(soll).split('|').some((s) => norm(s) === norm(ist));
const erster = (s) => String(s).split('|')[0].trim();
const liste = (s) => { const o = []; let t = 0, a = ''; for (const c of s ?? '') { if (c === '(' || c === '[') t++; if (c === ')' || c === ']') t--; if (c === ',' && !t) { o.push(a.trim()); a = ''; } else a += c; } if (a.trim()) o.push(a.trim()); return o; };
const mz = (t) => (t ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
const paar = (z) => { const m = z.match(/^([^(]+?)\s*(?:\((.*)\))?$/s); return [m[1].trim(), m[2]]; };
/** Steht eine verlangte Zahl in der Ausgabe? Nur als ganze Zahl: „50“ steckt nicht in „500“, „50.0“ zählt. Bei Text immer true. */
export function zahlDa(aus, soll) {
  const Z = /-?\d+(?:[.,]\d+)?/g, wert = (t) => +t.replace(',', '.');
  return !/^\s*-?\d+(?:[.,]\d+)?\s*$/.test(soll) || (aus.match(Z) ?? []).some((z) => wert(z) === wert(soll.trim()));
}
const istViele = (t) => /^(n|m|\*|\d+\.\.\*|N|M)$/.test(t.trim());
const mult = (t) => { const s = (t ?? '').replace(/\s|[A-Za-zÄÖÜäöü_]{2,}\w*/g, ''); return s === '0..*' || s === 'n' || s === 'm' ? '*' : s || '1'; };
export function blattZu(s, art) { const l = s.blaetter ?? [], o = l[s.offen]; if (!art || o?.art === art) return o; return [...l].reverse().find((b) => b.art === art); }
export async function pruefe(s, spec) {
  const out = [], sag = (ok, ja, nein) => out.push({ ok, text: ok ? ja : nein ?? ja }), b = blattZu(s, spec.art);
  if (!b) return [{ ok: false, text: `Lege zuerst ein Blatt mit der Art „${ARTEN[spec.art]?.titel ?? spec.art}“ an.` }];
  const K = b.knoten ?? [], streng = !/^ja/i.test(spec.weitere ?? ''), find = (form, name) => K.find((n) => n.form === form && gleich(n.text, name));
  const vergleicheListe = (wo, ist, soll, was) => {
    const uebrig = [...ist], fehlt = []; for (const x of soll) { const i = uebrig.findIndex((y) => gleich(y.name, x.name)); if (i < 0) { fehlt.push(erster(x.name)); continue; } const y = uebrig.splice(i, 1)[0]; if (x.pk !== undefined && !!x.pk !== !!y.pk) { const er = b.art === 'erm'; sag(false, '', x.pk ? `${wo}: „${y.name}“ muss ${er ? 'Schlüsselattribut sein' : 'zum Primärschlüssel gehören'}.` : `${wo}: „${y.name}“ ${er ? 'ist kein Schlüsselattribut' : 'gehört nicht zum Primärschlüssel'}.`); return; } if (x.fk !== undefined && !!x.fk !== !!y.fk) { sag(false, '', x.fk ? `${wo}: „${y.name}“ ist ein Fremdschlüssel (↑).` : `${wo}: „${y.name}“ ist kein Fremdschlüssel.`); return; } }
    if (fehlt.length) sag(false, '', `${wo}: Es fehlt noch ${fehlt.length === 1 ? `ein ${was}` : `${fehlt.length} ${was}${was.endsWith('e') ? 'n' : 'e'}`}.`); else if (streng && uebrig.length) sag(false, '', `${wo}: „${uebrig[0].name}“ gehört hier nicht hin.`); else sag(true, `${wo} ist vollständig.`);
  };
  if (b.art === 'erm') {
    const attr = (n) => nachbarn(b, n.id).filter((x) => x.n.form === 'attribut').map((x) => ({ name: x.n.text, pk: x.n.schluessel })), soll = mz(spec.entitaet).map(paar);
    for (const [name, a] of soll) { const e = find('entitaet', name); if (!e) { sag(false, '', K.some((n) => gleich(n.text, name)) ? `„${erster(name)}“ soll eine Entität sein (Rechteck).` : `Es fehlt noch eine Entität: Wovon speichert der Text weitere Daten?`); continue; } if (a !== undefined) vergleicheListe(e.text, attr(e), liste(a).map((x) => ({ name: x.replace(/\*$/, ''), pk: /\*$/.test(x) })), 'Attribut'); else sag(true, `Entität ${e.text} ist da.`); }
    if (streng && soll.length) for (const e of K.filter((n) => n.form === 'entitaet')) if (!soll.some(([n]) => gleich(e.text, n))) sag(false, '', `„${e.text}“ ist hier keine Entität.`);
    for (const z of mz(spec.beziehung)) {
      const m = z.match(/^(.+?)\s+(\S+)\s+(?:-|–)\s+(\S+)\s+(.+?)\s*(?:\((.*)\))?$/); if (!m) { sag(false, '', `Angabe nicht verstanden: ${z}`); continue; }
      const p = find('entitaet', m[1]), q = find('entitaet', m[4]), wo = `${erster(m[1])} – ${erster(m[4])}`; if (!p || !q) { sag(false, '', `Die Beziehung ${wo} fehlt noch.`); continue; }
      const kand = K.filter((r) => r.form === 'beziehung').map((r) => { const l = nachbarn(b, r.id).filter((x) => x.n.form === 'entitaet'); const a = l.find((x) => x.n === p), c = l.find((x) => x.n === q && x !== a); return a && c && { r, a, c }; }).filter(Boolean);
      if (!kand.length) { sag(false, '', `Zwischen ${erster(m[1])} und ${erster(m[4])} fehlt eine Beziehung.`); continue; }
      const passt = (x, t) => !!x.k.text && viele(x.k.text) === istViele(t), gut = kand.find((x) => passt(x.a, m[2]) && passt(x.c, m[3])), v = gut ?? kand[0];
      if (!gut) { sag(false, '', v.a.k.text && v.c.k.text ? `${wo}: Prüfe die Kardinalitäten. Bilde beide Lesesätze.` : `${wo}: Die Kardinalitäten fehlen noch.`); continue; }
      if (m[5] !== undefined) vergleicheListe(`Beziehung ${v.r.text}`, attr(v.r), liste(m[5]).map((x) => ({ name: x })), 'Attribut'); else if (streng && attr(v.r).length) sag(false, '', `An „${v.r.text}“ gehört kein Attribut.`); else sag(true, `Beziehung ${wo} stimmt.`);
    }
  }
  if (b.art === 'relationen') { const soll = mz(spec.relation).map(paar); for (const [name, f] of soll) { const l = liste(f).map((x) => ({ name: x.replace(/^[↑^]|\*$/g, ''), pk: /\*$/.test(x), fk: /^[↑^]/.test(x) })), t = find('tabelle', name) ?? K.find((n) => n.form === 'tabelle' && /\|\s*$/.test(name + ' ') === false && l.filter((x) => x.pk).length > 1 && l.filter((x) => x.pk).every((x) => n.felder.some((g) => g.fk && gleich(g.name, x.name))) && !soll.some(([m]) => m !== name && gleich(n.text, m))); if (!t) sag(false, '', `Es fehlt noch eine Relation (${l.filter((x) => x.pk).length > 1 ? 'denk an die m:n-Beziehung' : 'jede Entität wird zu einer Relation'}).`); else vergleicheListe(t.text, t.felder, l, 'Attribut'); } if (streng && soll.length) { const n = K.filter((x) => x.form === 'tabelle').length; if (n > soll.length) sag(false, '', `${n} Relationen sind zu viele, ${soll.length} genügen.`); } }
  if (b.art === 'klassen') {
    const name = (z) => z.replace(/^\s*[+\-−#~]?\s*(static\s+|abstract\s+)?/, '').replace(/[(:=].*$/s, '').trim(), sicht = (z) => z.trim().match(/^[+\-−#~]/)?.[0].replace('−', '-') ?? '';
    for (const z of mz(spec.klasse)) { const [n, inn] = paar(z), k = find('klasse', n); if (!k) { sag(false, '', 'Es fehlt noch eine Klasse.'); continue; } if (inn === undefined) { sag(true, `Klasse ${k.text} ist da.`); continue; } const [a, m] = inn.split(';'), teil = (soll, ist, was) => { const L = liste(soll), I = mz(ist).filter((x) => !gleich(name(x), k.text) && name(x) !== '__init__'), f = L.filter((x) => !I.some((y) => gleich(name(y), name(x)) && (!sicht(x) || sicht(x) === sicht(y)))); if (f.length) { const da = f.find((x) => I.some((y) => gleich(name(y), name(x)))), unklar = unklareMitglieder(k, was)[0]; sag(false, '', unklar ? unklar : da ? `${k.text}: Prüfe die Sichtbarkeit von „${name(da).split('|')[0]}“.` : `${k.text}: Es ${f.length === 1 ? 'fehlt' : 'fehlen'} noch ${f.length} ${was}${f.length > 1 ? (was === 'Methode' ? 'n' : 'e') : ''}.`); return false; } return true; }; if (teil(a, k.attribute, 'Attribut') && (m === undefined || teil(m, k.methoden, 'Methode'))) sag(true, `Klasse ${k.text} ist vollständig.`); }
    const ARTW = { erbt: ['vererbung'], kennt: ['gerichtet', 'assoziation'], assoziation: ['assoziation', 'gerichtet'], aggregation: ['aggregation'], komposition: ['komposition'], setzt_um: ['realisierung'] };
    for (const z of mz(spec.verbindung)) { const m = z.match(/^(.+?)(?:\s+([\d*.]+))?\s+(erbt|kennt|assoziation|aggregation|komposition|setzt_um)\s+(?:([\d*.]+)\s+)?(.+)$/); if (!m) { sag(false, '', `Angabe nicht verstanden: ${z}`); continue; } const p = find('klasse', m[1]), q = find('klasse', m[5]), wo = `${erster(m[1])} und ${erster(m[5])}`; if (!p || !q) { sag(false, '', `Die Verbindung zwischen ${wo} fehlt noch.`); continue; } const l = b.kanten.filter((k) => (k.von === p.id && k.nach === q.id) || (k.von === q.id && k.nach === p.id)); if (!l.length) { sag(false, '', `Verbinde ${wo}.`); continue; } const k = l.find((x) => ARTW[m[3]].includes(x.art)) ?? l[0], vor = k.von === p.id; if (!ARTW[m[3]].includes(k.art)) sag(false, '', `${wo}: Prüfe die Art der Verbindung.`); else if (!vor && !['kennt', 'assoziation'].includes(m[3])) sag(false, '', `${wo}: Die Verbindung zeigt in die falsche Richtung.`); else if ((m[2] && mult(vor ? k.va : k.vb) !== mult(m[2])) || (m[4] && mult(vor ? k.vb : k.va) !== mult(m[4]))) sag(false, '', `${wo}: Prüfe die Multiplizitäten.`); else sag(true, `${wo} sind richtig verbunden.`); }
  }
  if (b.art === 'sequenz') { const T = (id) => b.teilnehmer.find((t) => t.id === id)?.name; const ist = b.schritte.filter((x) => x.von).map((x) => [T(x.von), T(x.nach), x.text]); let i = 0; const soll = mz(spec.nachricht).map((z) => z.match(/^(.+?)\s*->\s*(.+?)\s*(?::\s*(.*))?$/)).filter(Boolean); let n = 0; for (const m of soll) { const j = ist.findIndex((x, k) => k >= i && gleich(x[0], m[1]) && gleich(x[1], m[2]) && (!m[3] || gleich(x[2], m[3]))); if (j < 0) { sag(false, '', `Nach ${n} richtigen Nachrichten fehlt eine von ${erster(m[1])} an ${erster(m[2])}.`); break; } i = j + 1; n++; } if (soll.length && n === soll.length) sag(true, `Alle ${n} Nachrichten stehen in der richtigen Reihenfolge.`); }
  if (b.art === 'baum') { const d = durchlauf(b), w = wurzeln(b).length; if (w > 1) sag(false, '', `Der Baum hat ${w} Wurzeln, ein Baum hat genau eine.`); for (const [k, t, l] of [['praeordnung', 'Pre-Order', d.prae], ['inordnung', 'In-Order', d.in], ['postordnung', 'Post-Order', d.post], ['ebenen', 'Level-Order', d.ebenen]]) if (spec[k] !== undefined) { const ok = !!l && l.map(norm).join() === liste(spec[k]).map(norm).join(); sag(ok, `Die ${t} stimmt: ${l?.join(', ')}.`, `Die ${t} ist ${l?.length ? l.join(', ') : 'noch leer'}, das passt noch nicht.`); } if (spec.suchbaum) sag(istSuchbaum(b) && K.length > 0, 'Das ist ein Suchbaum.', 'Das ist noch kein Suchbaum: Links müssen kleinere, rechts größere Werte stehen.'); if (spec.hoehe) sag(d.hoehe === +spec.hoehe, `Der Baum hat ${d.hoehe} Ebenen.`, `Der Baum hat ${d.hoehe ?? 0} Ebenen, verlangt sind ${spec.hoehe}.`); }
  if (b.art === 'netzplan') { const r = rechneNetz(b), P = r?.ordnung ?? []; for (const z of mz(spec.paket)) { const m = z.match(/^(.+?)\s+([\d,.]+)(?:\s+nach\s+(.+))?$/); const n = P.find((x) => gleich(x.text, m[1])); if (!n) { sag(false, '', `Das Paket ${erster(m[1])} fehlt.`); continue; } const vor = b.kanten.filter((k) => k.nach === n.id).map((k) => knotenVon(b, k.von)).filter((x) => x.form === 'paket'), soll = liste(m[3]); if ((dauerVon(n) ?? 0) !== Number(m[2].replace(',', '.'))) sag(false, '', `${n.text}: Die Dauer stimmt nicht.`); else if (vor.length !== soll.length || !soll.every((x) => vor.some((v) => gleich(v.text, x)))) sag(false, '', `${n.text}: Prüfe die Vorgänger.`); else sag(true, `${n.text} stimmt.`); } if (spec.dauer) sag(r?.dauer === +spec.dauer, `Die Projektdauer beträgt ${r?.dauer}.`, `Die Projektdauer ist ${r?.dauer ?? 0}, erwartet wird etwas anderes.`); if (spec.kritisch) { const l = liste(spec.kritisch), ist = r?.kritisch ?? []; sag(ist.length === l.length && l.every((x) => ist.some((n) => gleich(n.text, x))), `Kritischer Pfad: ${ist.map((n) => n.text).join(' → ')}.`, 'Der kritische Pfad stimmt noch nicht.'); } }
  if (['gantt', 'kanban'].includes(b.art)) pruefePlan(b, spec, { sag, gleich, liste, mz, erster });
  if (['struktogramm', 'pap'].includes(b.art) && (spec.eingabe !== undefined || spec.ausgabe !== undefined || spec.aufruf !== undefined)) {
    const quellen = []; let code; try { code = /*[g-stpy*/ true ? (b.art === 'pap' ? papZuPython(b, quellen) : alsPython(b, quellen)) : /*]*/ null; } catch (e) { return [...out, { ok: false, text: e.message }]; }
    if (code === null) return [...out, { ok: false, text: 'In dieser Fassung lässt sich das nicht prüfen.' }];
    const { pruefe: py, stumm } = await import('../python/lauf.js'); const { eingabe, ausgabe, aufruf } = spec, erg = await py({ dateien: { 'main.py': code }, offen: 'main.py' }, { ...(eingabe !== undefined ? { eingabe } : {}), ...(ausgabe !== undefined ? { ausgabe } : {}), ...(aufruf !== undefined ? { aufruf } : {}) });
    // py() findet die verlangte Ausgabe auch mitten in einer anderen Zahl, deshalb jede bestandene Zeile noch einmal genau ansehen
    const ein = (eingabe?.split('\n') ?? []).map((z) => z.split(/\s*[,|]\s*/));
    for (const [i, soll] of (ausgabe?.split('\n') ?? []).entries()) { if (!erg[i]?.ok) continue; const e = ein[i] ?? ein.at(-1) ?? [], r = await stumm(code, { eingaben: e }); if (!zahlDa(r.aus, soll)) erg[i] = { ok: false, text: `Erwartet wird die Ausgabe ${soll}${e.join('') ? ` bei der Eingabe ${e.join(', ')}` : ''}, ausgegeben wurde: ${r.aus.replace(/\s+/g, ' ').trim().slice(-120) || 'nichts'}` }; }
    // Lässt sich ein Block gar nicht übersetzen, ist das die Ursache: diese eine Meldung statt der Folgefehler
    const bloecke = b.art === 'pap' ? b.knoten.filter((n) => ['anweisung', 'einaus', 'unterprogramm', 'verzweigung'].includes(n.form)).map((n) => (n.form === 'verzweigung' ? { a: 'wenn', t: n.text, ja: [], nein: [] } : { a: 'anw', t: n.text })) : b.block;
    const kaputt = /*[g-stpy*/ erg.some((x) => !x.ok) ? probleme(bloecke)[0] : /*]*/ null;
    if (kaputt) out.push({ ok: false, text: kaputt.sag }, ...erg.filter((x) => x.ok));
    else out.push(...erg.map((x) => imBlock(x, quellen)));
  }
  if (b.art === 'struktogramm' && spec.enthaelt) { const da = new Set(ausFlach(b.block).map((x) => x.a)), W = { verzweigung: 'wenn', fallunterscheidung: 'fall', kopfgesteuert: 'solange', zaehlschleife: 'zaehl', fussgesteuert: 'bis' }; for (const x of liste(spec.enthaelt)) sag(da.has(W[norm(x)] ?? x), `Es gibt eine ${x}.`, `Verlangt ist eine ${x}.`); }
  for (const z of mz(spec.knoten).flatMap(liste)) { const n = K.find((x) => gleich(x.text, z)); sag(!!n, `„${n?.text}“ ist da.`, `„${erster(z)}“ fehlt noch.`); }
  for (const z of mz(spec.kante)) { const m = z.match(/^(.+?)\s*->\s*(.+?)\s*(?::\s*(.*))?$/), an = (t) => (t === 'START' ? K.filter((n) => n.form === 'start') : t === 'ENDE' ? K.filter((n) => n.form === 'ende') : K.filter((n) => gleich(n.text, t))).map((n) => n.id), p = an(m[1]), q = an(m[2]); const da = b.kanten.find((k) => p.includes(k.von) && q.includes(k.nach) && (!m[3] || gleich([ARTEN[b.art].kanten[k.art]?.stereo, k.text].filter(Boolean).join(' '), m[3]))) ?? (b.art === 'anwendungsfall' && !m[3] ? b.kanten.find((k) => q.includes(k.von) && p.includes(k.nach)) : null); sag(!!da, `${erster(m[1])} → ${erster(m[2])} stimmt.`, `Von „${erster(m[1])}“ nach „${erster(m[2])}“ fehlt eine Verbindung${m[3] ? ' mit der richtigen Beschriftung' : ''}.`); }
  if (spec.sauber) { const h = hinweise(b).filter((x) => x.art !== 'info'); sag(!h.length, 'Das Diagramm ist formal in Ordnung.', h[0]?.text); }
  if (!out.length) sag(false, '', 'Für dieses Diagramm ist nichts zu prüfen.');
  return out;
}
/** Ein Fehler beim Ausführen nennt den Block, denn Zeilennummern gibt es im Diagramm nicht */
function imBlock({ wo, abbruch, ...x }, quellen) {
  const t = wo && quellen[wo.zeile - 1]; if (x.ok || !t) return x;
  return { ...x, text: x.text.replace(/^\w+ in (?:[^:]*?, )?Zeile \d+/, `Im Block „${t}“`) };
}
/** Programmablaufplan als ausführbares Python: jeder Kasten ist ein Schritt, _p zeigt auf den nächsten. */
export function papZuPython(b, quellen = null) {
  const K = b.knoten.filter((n) => FORMEN[n.form] && !['notiz', 'text'].includes(n.form)), st = K.filter((n) => n.form === 'grenze' && !b.kanten.some((k) => k.nach === n.id)); if (st.length !== 1) throw new Error('Der Ablaufplan braucht genau einen Start.');
  const nr = new Map(K.map((n, i) => [n.id, i + 1])), aus = (n) => b.kanten.filter((k) => k.von === n.id && !k.lose), aussprung = (n) => { const l = K.filter((x) => x.form === 'verbinder' && x !== n && x.text === n.text && aus(x).length); return l[0]; };
  const z = [`_p = ${nr.get(st[0].id)}`, 'while _p:'], alle = K.map((n) => n.text).join('\n'), q = ['', ''];
  K.forEach((n, i) => { const a = aus(n); z.push(`    ${i ? 'elif' : 'if'} _p == ${nr.get(n.id)}:`); q.push(n.text);
    if (n.form === 'verzweigung') { if (a.length !== 2) throw new Error(`„${n.text}“ braucht zwei beschriftete Ausgänge.`); const JA = (k) => /^(ja|j|wahr|true|yes|w)$/i.test(k.text.trim()), NEIN = (k) => /^(nein|n|falsch|false|no|f)$/i.test(k.text.trim()), ja = a.find(JA) ?? (a.some(NEIN) ? a.find((k) => !NEIN(k)) : null), nein = a.find((k) => k !== ja && !JA(k)); if (!ja || !nein) throw new Error(`Beschrifte die Ausgänge von „${n.text}“ mit ja und nein.`); const c = alsPython({ block: [{ a: 'wenn', t: n.text, ja: [], nein: [] }], umfeld: alle }).split('\n')[0].replace(/^if /, '').replace(/:$/, ''); z.push(`        _p = ${nr.get(ja.nach)} if ${c} else ${nr.get(nein.nach)}`); q.push(n.text); return; }
    if (['anweisung', 'einaus', 'unterprogramm'].includes(n.form)) { const teil = []; z.push(...alsPython({ block: n.text.split('\n').map((t) => ({ a: 'anw', t })), umfeld: alle }, teil).trimEnd().split('\n').map((t) => '        ' + t)); q.push(...teil); }
    while (q.length < z.length) q.push(n.text);
    const w = n.form === 'verbinder' && !a.length ? aussprung(n)?.id : a[0]?.nach; z.push(`        _p = ${w ? nr.get(w) : 0}`); q.push(n.text); });
  quellen?.push(...q);
  return z.join('\n') + '\n';
}
export { textBreite };
