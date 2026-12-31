// Automaten, Grammatiken und reguläre Ausdrücke: reine Rechenlogik ohne Oberfläche (läuft auch in Node, siehe test/).
//
// Automat: { typ, zustaende: [{ id, name, x, y, start, end, aus }], kanten: [{ von, nach, text }], boden, akz, wort }
//   text einer Kante:  DEA/NEA  a, b      Kellerautomat  a,K:AK ; ε,#:#      Turingmaschine  a:b,R      Mealy  a:x
//   Moore: Ausgabe steht am Zustand (aus)
import { findeFremd, sagFremd, zeichenName } from '../../js/fremdzeichen.js';

export const TYPEN = {
  DEA: 'Deterministischer endlicher Automat',
  NEA: 'Nichtdeterministischer endlicher Automat',
  DKA: 'Deterministischer Kellerautomat',
  NKA: 'Nichtdeterministischer Kellerautomat',
  TM: 'Turingmaschine',
  MEALY: 'Mealy-Automat',
  MOORE: 'Moore-Automat',
};
export const EPS = 'ε';
export const LEER = '□';
const EPS_GETIPPT = /^\s*(eps|epsilon|EPSILON)\s*$/; // EPSILON schreibt FLACI
/** Das leere Wort fällt weg: ein ε neben anderen Zeichen ändert nichts, „eps“ allein steht für ε. */
const epsAus = (s) => { const r = s.replaceAll(EPS, ''); return EPS_GETIPPT.test(r) ? '' : r; };
export const wortAus = (s) => epsAus(String(s ?? '')); // für alle Wortfelder
export const zeigeWort = (w) => (w === '' ? EPS : w.replaceAll(' ', '␣'));
export const KEIN_START = 'Es gibt noch keinen Startzustand. Tippe einen Zustand an und setze oben den Haken bei „Start“.';

// Komma und Semikolon trennen die Übergänge, Leerzeichen zählen nicht. Als Zeichen stehen alle drei in Anführungszeichen: ","
const TRENNER = [',', ';', ' '];
export const inLabel = (c) => (TRENNER.includes(c) ? `"${c}"` : c);
const verstecke = (t) => t.replace(/["„“”]([,; ])["“”]/g, (_, c) => String.fromCharCode(1 + TRENNER.indexOf(c)));
const zeichenVon = (s) => s.replace(/[\u0001-\u0003]/g, (c) => TRENNER[c.charCodeAt(0) - 1]);
const zeigeRoh = (s) => s.replace(/[\u0001-\u0003]/g, (c) => inLabel(TRENNER[c.charCodeAt(0) - 1]));

/** Beschriftung einer Kante in einzelne Übergänge zerlegen. Ungültige Teile kommen als { fehler } zurück. */
export function marken(typ, text) {
  const einfach = typ === 'DEA' || typ === 'NEA' || typ === 'MOORE', t = String(text ?? '').trim();
  const teile = einfach
    ? verstecke(t).split(/[,;\n]/)
    // Mealy: auch „a:1, b:0“ sind zwei Übergänge; ein Komma in der Ausgabe („G,R“) trennt nicht.
    : t.split(typ === 'MEALY' ? /[;\n]|,(?=\s*[^\s,;:/→]\s*(?::|\/|→|->))/ : /[;\n]/);
  if (teile.length > 1 && teile.every((s) => !s.trim())) return [{ fehler: einfach ? `„${t}“ trennt nur die Zeichen. Meinst du das Zeichen selbst, schreibe "${t[0]}"` : `„${t}“ ist noch kein Übergang`, roh: t }];
  const aus = [];
  for (const teil of teile) {
    const s = teil.trim();
    if (!s) { if (teile.length === 1) aus.push({ fehler: 'ohne Beschriftung', roh: '' }); continue; }
    const fremd = findeFremd(s, ['unsichtbar']); // ohne Breite: Es würde still zum Zeichen des Alphabets
    if (fremd && !fremd.ersatz) { aus.push({ fehler: sagFremd(fremd).replace(/\.$/, ''), roh: s }); continue; }
    if (einfach) {
      const l = epsAus(s);
      if ([...l].length > 1) aus.push({ fehler: zuLang(typ, zeigeRoh(s)), roh: zeigeRoh(s) });
      else aus.push({ l: zeichenVon(l), roh: zeigeRoh(s) });
    } else if (typ === 'DKA' || typ === 'NKA') {
      const m = s.replace(/^\((.*?)\)/, '$1').match(/^(.*?)\s*,\s*(.*?)\s*(?::|→|->|\|)\s*(.*)$/);
      if (!m) { aus.push({ fehler: `„${s}“: erwartet wird Zeichen,oberstes Kellersymbol:neu – zum Beispiel a,#:A#`, roh: s }); continue; }
      const [l, k, neu] = [m[1], m[2], m[3]].map((x) => epsAus(x.trim()).trim());
      if ([...l].length > 1) aus.push({ fehler: `„${s}“: Vor dem ersten Komma steht höchstens ein Eingabezeichen`, roh: s });
      else if (/[,:]/.test(neu)) aus.push({ fehler: `„${s}“: Mehrere Übergänge mit Semikolon trennen`, roh: s });
      else if (/\s/.test(neu)) aus.push({ fehler: `„${s}“: Im neuen Kellerinhalt steht ein Leerzeichen, im Keller würde es als eigenes Zeichen zählen. Schreibe ${neu.replace(/\s+/g, '')}`, roh: s });
      else if (/\s/.test(k)) aus.push({ fehler: `„${s}“: Beim obersten Kellersymbol steht ein Leerzeichen. Schreibe ${k.replace(/\s+/g, '')}`, roh: s });
      else aus.push({ l, k, s: neu, roh: s });
    } else if (typ === 'TM') {
      const m = s.match(/^(.)\s*(?::|→|->|\|)\s*(.)\s*,\s*([RLNrln])$/u);
      if (!m || m[1] === EPS || m[2] === EPS) aus.push({ fehler: `„${s}“: ${tmGrund(s).replace(/\.$/, '')}`, roh: s });
      else aus.push({ l: bandZeichen(m[1]), s: bandZeichen(m[2]), r: m[3].toUpperCase(), roh: s });
    } else if (typ === 'MEALY') {
      const m = s.match(/^(.*?)\s*(?::|\/|→|->)\s*(.*)$/);
      if (!m || !m[1]) aus.push({ fehler: `„${s}“: erwartet wird Eingabe:Ausgabe – zum Beispiel a:1`, roh: s });
      else if ([...epsAus(m[1].trim())].length > 1) aus.push({ fehler: `„${s}“: Vor dem Doppelpunkt steht ein Eingabezeichen, mehrere Übergänge mit Semikolon trennen`, roh: s });
      // „a:1 b:0“: In der Ausgabe steht schon der nächste Übergang. Ein Satz als Ausgabe („Fach A: leer“) bleibt erlaubt.
      else if (/^[^\s,:/→]{0,3}(?:\s*,?\s+[^\s,;:/→]\s*(?::|\/|→|->)\s*[^\s,:/→]{0,3})+$/.test(m[2])) aus.push({ fehler: `„${s}“: Trenne mehrere Übergänge mit Semikolon: ${s.replace(/\s*,?\s+(?=[^\s,;:/→]\s*(?::|\/|→|->))/g, '; ')}`, roh: s });
      else aus.push({ l: epsAus(m[1].trim()), aus: epsAus(m[2].trim()), roh: s });
    }
  }
  // Ein Rat für die ganze Beschriftung ist klarer als einer je Bruchstück. Nur, wenn sie ohnehin nicht gilt.
  if (einfach && aus.some((x) => x.fehler)) {
    const menge = t.match(/^\{\s*([^,;{}\s](?:\s*,\s*[^,;{}\s])*)\s*\}$/u), ohne = t.replace(/["'„“”‚‘’«»]/g, '').trim();
    if (menge) return [{ fehler: `${t}: Schreibe die Zeichen ohne Mengenklammern: ${menge[1]}`, roh: t }];
    if (ohne !== t && ohne && marken(typ, ohne).every((x) => !x.fehler)) return [{ fehler: `Schreibe die Zeichen ohne Anführungszeichen: ${ohne}`, roh: t }];
  }
  return aus;
}
const bandZeichen = (c) => (c === '_' || c === ' ' || c === LEER ? LEER : c);
/** Warum ein einzelnes Eingabezeichen erwartet war und mehr dasteht */
function zuLang(typ, s) {
  const paar = s.match(/^(.)\s*(?::|\/|→|->)\s*\S.*$/u);
  if (paar && typ === 'MOORE') return `„${s}“: Beim Moore-Automaten steht am Übergang nur die Eingabe (${paar[1]}). Die Ausgabe trägst du am Zustand ein (Zustand antippen, Feld „Ausgabe“)`;
  if (paar) return `„${s}“: Am Übergang steht hier nur das Eingabezeichen (${paar[1]}). Ausgaben gibt es nur bei Mealy und Moore (oben die Art umstellen)`;
  if (/^(lambda|leer|empty|''|"")$/i.test(s)) return `${s}: Das leere Wort tippst du als eps${typ === 'NEA' ? '' : '. Übergänge mit ε gibt es aber nur beim NEA (oben die Art umstellen)'}`;
  return `„${s}“ ist mehr als ein Zeichen (mehrere Zeichen mit Komma trennen)`;
}
/** Was an „lesen:schreiben,Richtung“ nicht stimmt */
function tmGrund(s) {
  const pf = '(?::|→|->|\\|)';
  if (new RegExp(`,\\s*[RLNrln]\\s*[,\\s]\\s*\\S\\s*${pf}`, 'u').test(s)) return 'Trenne mehrere Übergänge mit Semikolon: ' + s.replace(/(,\s*[RLNrln])\s*,?\s*(?=\S\s*(?::|→|->|\|))/gu, '$1; ');
  if (s.includes(EPS)) return `Für das leere Feld schreibst du ${LEER}, nicht ε. Drücke die Taste ${LEER} oder tippe _`;
  if (new RegExp(`^${pf}|${pf}\\s*,`).test(s)) return `Für das leere Feld schreibst du ${LEER}. Drücke die Taste ${LEER} oder tippe _`;
  // „1:0:R“ oder „1:0 R“: Nur das Komma vor der Richtung stimmt nicht.
  const komma = s.match(new RegExp(`^(.\\s*${pf}\\s*\\S)(?:\\s*[:|]\\s*|\\s+)([RLNrln])$`, 'u'));
  if (komma) return `Vor der Richtung steht ein Komma: ${komma[1]},${komma[2]}`;
  const r = s.match(new RegExp(`^.\\s*${pf}\\s*.\\s*(?:,\\s*(.*))?$`, 'u'));
  if (r && !r[1]) return `Am Ende fehlt die Richtung R, L oder N, zum Beispiel ${s.replace(/\s*,?\s*$/, '')},R`;
  if (r && /^[RLN]\b./i.test(r[1])) return `Nach der Richtung steht noch „${r[1].slice(1).trim()}“. Den nächsten Zustand gibt der Pfeil an, mehrere Übergänge trennst du mit Semikolon`;
  if (r) return `Die Richtung ist R, L oder N, nicht ${r[1]}` + (/^s$/i.test(r[1]) ? ' (Stehenbleiben ist N)' : /^h/i.test(r[1]) ? '. Zum Anhalten brauchst du keine: Die Maschine hält, wenn kein Übergang passt' : '');
  if (new RegExp(`^[^,;]{2,}\\s*${pf}|${pf}\\s*[^,;]{2,},`, 'u').test(s)) return 'Gelesen und geschrieben wird immer genau ein Zeichen, zum Beispiel 1:0,R';
  return 'erwartet wird lesen:schreiben,Richtung – zum Beispiel 1:0,R';
}

/** Kantentext einheitlich schreiben: „ε“ sichtbar, Leerzeichen geordnet. */
export function huebsch(typ, text) {
  const m = marken(typ, text);
  if (m.some((x) => x.fehler)) return String(text ?? '').trim();
  const e = (s) => (s === '' ? EPS : s);
  if (typ === 'DEA' || typ === 'NEA' || typ === 'MOORE') return m.map((x) => e(inLabel(x.l))).join(', ');
  if (typ === 'TM') return m.map((x) => `${x.l}:${x.s},${x.r}`).join('; ');
  if (typ === 'MEALY') return m.map((x) => `${e(x.l)}:${e(x.aus)}`).join('; ');
  return m.map((x) => `${e(x.l)},${e(x.k)}:${e(x.s)}`).join('; ');
}

/** Alle Übergänge flach: { von, nach, kante (Index), l, … } */
export function uebergaenge(a) {
  return a.kanten.flatMap((k, i) => marken(a.typ, k.text).filter((m) => !m.fehler).map((m) => ({ von: k.von, nach: k.nach, kante: i, ...m })));
}
export const startVon = (a) => a.zustaende.find((z) => z.start);
export const nameVon = (a, id) => a.zustaende.find((z) => z.id === id)?.name ?? '?';

export function alphabet(a) {
  const s = new Set(uebergaenge(a).map((u) => u.l).filter((l) => l !== '' && !(a.typ === 'TM' && l === LEER)));
  return [...s].sort();
}

/** Ungültige Beschriftungen mit ihrer Kante: { k: [Index], text, leer } */
export function kantenFehler(a) {
  return a.kanten.flatMap((k, i) => marken(a.typ, k.text).filter((m) => m.fehler).map((m) => {
    const wo = `Übergang ${nameVon(a, k.von)} → ${nameVon(a, k.nach)}`, leer = m.roh === '';
    return { k: [i], leer, text: leer ? `${wo} hat noch keine Beschriftung. Tippe darauf und trage sie ein.` : `${wo}: ${m.fehler}.` };
  }));
}

/**
 * Darf über ein Wort geurteilt werden? Sonst die Gründe: { text, k?, z? }.
 * Ungültiges wird beim Rechnen nicht weggelassen, sondern hier genannt.
 */
export function hindernisse(a) {
  if (!a.zustaende.length) return [{ text: 'Zeichne zuerst einen Automaten.' }];
  const out = startVon(a) ? [] : [{ text: KEIN_START }];
  for (const x of kantenFehler(a)) out.push({ k: x.k, text: x.leer ? x.text : x.text + ' Berichtige ihn zuerst.' });
  // Hier läuft immer nur ein Übergang: Ein zweiter für dasselbe Zeichen oder ein ε würde still übergangen.
  if (['TM', 'MEALY', 'MOORE'].includes(a.typ)) {
    const da = new Map();
    for (const x of uebergaenge(a)) {
      const key = x.von + '|' + x.l, tut = [x.nach, x.s, x.r, x.aus].join('|'), erster = da.get(key);
      if (a.typ !== 'TM' && x.l === '') out.push({ k: [x.kante], text: `Ein ${TYPEN[a.typ]} liest in jedem Schritt ein Zeichen, ε ist als Eingabe nicht möglich.` });
      else if (!erster) da.set(key, { kante: x.kante, tut });
      // Derselbe Übergang zweimal hingeschrieben ändert am Lauf nichts.
      else if (erster.tut !== tut) out.push({ z: [x.von], k: [erster.kante, x.kante], text: `Nicht deterministisch: ${nameVon(a, x.von)} hat für „${x.l}“ mehrere Übergänge. Lass nur einen davon stehen.` });
    }
  }
  return out;
}

/** Was am Automaten (noch) nicht stimmt, Fehler vor Hinweisen. art: 'fehler' oder 'hinweis'; z und k nennen die Stelle. */
export function pruefeAufbau(a) {
  const out = [];
  if (!a.zustaende.length) return out;
  const fehler = (text, wo) => out.push({ art: 'fehler', text, ...wo }), hinweis = (text) => out.push({ art: 'hinweis', text });
  if (!startVon(a)) fehler(KEIN_START);
  if (!a.zustaende.some((z) => z.end) && !['MEALY', 'MOORE'].includes(a.typ) && a.akz !== 'keller') hinweis('Es gibt noch keinen Endzustand.');
  const namen = new Map();
  for (const z of a.zustaende) namen.set(z.name, [...(namen.get(z.name) ?? []), z.id]);
  for (const [n, ids] of namen) if (ids.length > 1) fehler(`Der Name „${n}“ kommt ${ids.length}-mal vor.`, { z: ids });
  for (const x of kantenFehler(a)) fehler(x.text, { k: x.k });
  const u = uebergaenge(a);
  if (['DEA', 'MEALY', 'MOORE', 'TM'].includes(a.typ)) {
    const leer = u.filter((x) => x.l === '');
    if (a.typ !== 'TM' && leer.length) fehler(a.typ === 'DEA' ? 'Ein DEA hat keine ε-Übergänge. Dafür brauchst du einen NEA.' : `Ein ${TYPEN[a.typ]} liest in jedem Schritt ein Zeichen, ε ist als Eingabe nicht möglich.`, { k: [...new Set(leer.map((x) => x.kante))] });
    const gesehen = new Map();
    for (const x of u) { const key = x.von + '|' + x.l; if (!gesehen.has(key)) gesehen.set(key, []); gesehen.get(key).push(x); }
    // Derselbe Übergang zweimal hingeschrieben ist kein zweiter Übergang.
    for (const l of gesehen.values()) if (new Set(l.map((x) => [x.nach, x.s, x.r, x.aus].join('|'))).size > 1 && l[0].l !== '') fehler(`Nicht deterministisch: ${nameVon(a, l[0].von)} hat für „${l[0].l}“ mehrere Übergänge.`, { z: [l[0].von], k: [...new Set(l.map((x) => x.kante))] });
    if (a.typ === 'DEA') {
      const al = alphabet(a), fehlt = [];
      for (const z of a.zustaende) for (const c of al) if (!gesehen.has(z.id + '|' + c)) fehlt.push(`${z.name} bei ${inLabel(c)}`);
      if (fehlt.length) hinweis(`Unvollständig, es fehlt: ${fehlt.slice(0, 6).join('; ')}${fehlt.length > 6 ? ' …' : ''}`);
    }
  }
  if (a.typ === 'DKA') {
    // Zwei Übergänge passen gleichzeitig, wenn die Eingaben sich nicht ausschließen und eine Kellerfolge der Anfang der anderen ist.
    for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) {
      const x = u[i], y = u[j];
      if (x.l === y.l && x.k === y.k && x.s === y.s && x.nach === y.nach) continue;
      if (x.von === y.von && (x.l === y.l || x.l === '' || y.l === '') && (x.k.startsWith(y.k) || y.k.startsWith(x.k))) fehler(`Nicht deterministisch: Bei ${nameVon(a, x.von)} passen „${x.roh}“ und „${y.roh}“ gleichzeitig.`, { z: [x.von], k: [...new Set([x.kante, y.kante])] });
    }
  }
  const boden = a.boden || '#';
  if ((a.typ === 'DKA' || a.typ === 'NKA') && !u.some((x) => x.k.includes(boden) || x.s.includes(boden))) {
    // Nur melden, wenn deshalb eine Regel nie passt: „a,ε:A; b,A:ε“ braucht das Startsymbol nicht.
    const liegt = new Set([boden]), passt = (x) => [...x.k].every((c) => liegt.has(c));
    for (let n = 0; n !== liegt.size;) { n = liegt.size; for (const x of u.filter(passt)) for (const c of x.s) liegt.add(c); }
    if (!u.every(passt)) hinweis(`Keine Regel nutzt das Kellerstartsymbol ${boden}. Zu Beginn liegt nur ${boden} im Keller (statt Z0 schreibst du ${boden}).`);
  }
  return out.sort((x, y) => (x.art === 'hinweis') - (y.art === 'hinweis'));
}

const epsVon = new WeakMap(); // je Übergangsliste die ε-Übergänge nach Startzustand, damit große Automaten nicht bremsen
function epsHuelle(u, menge) {
  let je = epsVon.get(u);
  if (!je) { epsVon.set(u, je = new Map()); for (const x of u) if (x.l === '') { if (!je.has(x.von)) je.set(x.von, []); je.get(x.von).push(x); } }
  const s = new Set(menge), stapel = [...menge], kanten = new Set();
  while (stapel.length) {
    for (const x of je.get(stapel.pop()) ?? []) { kanten.add(x.kante); if (!s.has(x.nach)) { s.add(x.nach); stapel.push(x.nach); } }
  }
  return { menge: s, kanten };
}

/**
 * Ein Zeichen des Worts, das nirgends vorkommt, ist die Ursache: mit Namen (man sieht Leerzeichen sonst nicht) und Rat.
 * w: Zeichen des Worts, i: Stelle, da: was vorkommt, wo: Ende des Satzes, liste: Zusatz mit den vorkommenden Zeichen
 */
export function zeichenFehlt(w, i, da, wo, liste = '') {
  const c = w[i];
  const tipp = /[\s,;"'„“”‚‘’«»]/.test(c) ? ' Tippe die Zeichen des Worts direkt hintereinander.' : da.some((x) => x !== c && x.toLowerCase() === c.toLowerCase()) ? ' Achte auf Groß- und Kleinschreibung.' : '';
  return `Das Zeichen ${zeichenName(c)} (Stelle ${i + 1}) ${wo}.${liste}${tipp}`;
}
const amAutomaten = (w, i, al) => zeichenFehlt(w, i, al, 'steht an keinem Übergang', al.length ? ` Eingabezeichen deines Automaten: ${al.map(inLabel).join(', ')}.` : ' Dein Automat hat noch keine Übergänge.');
/** „q1“ · „q1 und q2“ · „q0, q1 und q2“ */
const und = (l, wort = 'und') => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${wort} ${l.at(-1)}` : l[0]);

/**
 * Ein Wort Schritt für Schritt abarbeiten. Ist der Automat dafür noch nicht in Ordnung (hindernisse), wird nicht geurteilt.
 * @returns {{ ok: boolean, grund: string, schritte: any[], ausgabe?: string, gesperrt?: boolean }}
 *   Schritt: { aktiv: id[], kanten: index[], pos, keller?, band?, kopf?, aus? }
 */
export function simuliere(a, wort, { grenze = 5000 } = {}) {
  const sperre = hindernisse(a)[0];
  if (sperre) return { ok: false, grund: sperre.text, schritte: [], gesperrt: true };
  const start = startVon(a);
  const u = uebergaenge(a), w = [...wort], al = alphabet(a), end = new Set(a.zustaende.filter((z) => z.end).map((z) => z.id));
  const namen = (l) => [...l].map((z) => nameVon(a, z));
  if (a.typ === 'DEA' || a.typ === 'NEA') {
    let h = epsHuelle(u, [start.id]);
    let akt = h.menge;
    const schritte = [{ aktiv: [...akt], kanten: [...h.kanten], pos: 0 }];
    for (let i = 0; i < w.length; i++) {
      const naechste = new Set(), kanten = new Set();
      for (const x of u) if (akt.has(x.von) && x.l === w[i]) { naechste.add(x.nach); kanten.add(x.kante); }
      h = epsHuelle(u, [...naechste]);
      for (const k of h.kanten) kanten.add(k);
      const vorher = akt;
      akt = h.menge;
      schritte.push({ aktiv: [...akt], kanten: [...kanten], pos: i + 1 });
      if (!akt.size) {
        const von = namen(vorher), grund = !al.includes(w[i]) ? amAutomaten(w, i, al)
          : `Bei ${zeichenName(w[i])} (Stelle ${i + 1}) gibt es ${von.length > 1 ? `weder von ${und(von, 'noch von')} einen` : `von ${von[0]} keinen`} Übergang.`;
        return { ok: false, grund, schritte };
      }
    }
    const ziel = namen([...akt].filter((z) => end.has(z))), da = namen(akt);
    return ziel.length
      ? { ok: true, grund: `Das Wort ist gelesen, ${und(ziel)} ${ziel.length > 1 ? 'sind Endzustände' : 'ist Endzustand'}.`, schritte }
      : { ok: false, grund: da.length > 1 ? `Das Wort ist gelesen, aber weder ${und(da, 'noch')} ist Endzustand.` : `Das Wort ist gelesen, aber ${da[0]} ist kein Endzustand.`, schritte };
  }
  if (a.typ === 'MEALY' || a.typ === 'MOORE') {
    let z = start.id, aus = a.typ === 'MOORE' ? (start.aus ?? '') : '';
    const schritte = [{ aktiv: [z], kanten: [], pos: 0, aus }];
    for (let i = 0; i < w.length; i++) {
      const x = u.find((y) => y.von === z && y.l === w[i]);
      if (!x) return { ok: false, grund: !al.includes(w[i]) ? amAutomaten(w, i, al) : `Bei ${zeichenName(w[i])} (Stelle ${i + 1}) gibt es von ${nameVon(a, z)} keinen Übergang.`, schritte, ausgabe: aus, fehlt: w[i] };
      z = x.nach;
      aus += a.typ === 'MEALY' ? x.aus : (a.zustaende.find((q) => q.id === z).aus ?? '');
      schritte.push({ aktiv: [z], kanten: [x.kante], pos: i + 1, aus });
    }
    return { ok: true, grund: `Ausgabe: ${zeigeWort(aus)}`, schritte, ausgabe: aus };
  }
  if (a.typ === 'TM') {
    let z = start.id, kopf = 0;
    const band = w.length ? w.map(bandZeichen) : [LEER];
    const schritte = [{ aktiv: [z], kanten: [], band: [...band], kopf }];
    for (let n = 0; n < grenze; n++) {
      const x = u.find((y) => y.von === z && y.l === band[kopf]);
      if (!x) {
        const ok = end.has(z), inhalt = band.join('').replaceAll(LEER, ' ').trim();
        return { ok, grund: ok ? `Hält in Endzustand ${nameVon(a, z)} nach ${n} Schritten.` : `Hält in ${nameVon(a, z)}: kein Übergang für ${zeichenName(band[kopf])}, und ${nameVon(a, z)} ist kein Endzustand.`, schritte, ausgabe: inhalt };
      }
      band[kopf] = x.s;
      if (x.r === 'R' && ++kopf === band.length) band.push(LEER);
      if (x.r === 'L') { if (kopf === 0) band.unshift(LEER); else kopf--; }
      z = x.nach;
      schritte.push({ aktiv: [z], kanten: [x.kante], band: [...band], kopf });
    }
    return { ok: false, grund: `Nach ${grenze} Schritten abgebrochen. Vielleicht hält die Maschine nie.`, schritte: schritte.slice(0, 400) };
  }
  // Kellerautomat: Breitensuche über die Konfigurationen, gezeigt wird ein akzeptierender Weg (sonst der längste)
  const boden = a.boden || '#';
  const konf = [{ z: start.id, pos: 0, keller: boden, vor: null, kante: null }];
  const gesehen = new Set([`${start.id}|0|${boden}`]);
  let weit = konf[0], treffer = null, gekappt = false;
  const fertig = (c) => c.pos === w.length && (a.akz === 'keller' ? c.keller === '' : end.has(c.z));
  for (let i = 0; i < konf.length; i++) {
    if (konf.length > 12000) { gekappt = true; break; }
    const c = konf[i];
    if (a.typ === 'DKA' ? c.pos >= weit.pos : c.pos > weit.pos) weit = c; // beim DKA: dort, wo er wirklich stehen bleibt
    if (fertig(c)) { treffer = c; break; }
    for (const x of u) {
      if (x.von !== c.z || (x.l !== '' && x.l !== w[c.pos]) || !c.keller.startsWith(x.k)) continue;
      const k = x.s + c.keller.slice(x.k.length);
      if (k.length > w.length * 3 + 20) { gekappt = true; continue; }
      const n = { z: x.nach, pos: c.pos + (x.l ? 1 : 0), keller: k, vor: c, kante: x.kante };
      const key = `${n.z}|${n.pos}|${n.keller}`;
      if (gesehen.has(key)) continue;
      gesehen.add(key);
      konf.push(n);
    }
  }
  if (!treffer && gekappt) for (const x of kellerWeg(a, u, w, boden, end) ?? []) {
    const c = treffer ?? konf[0]; treffer = { z: x.nach, pos: c.pos + (x.l ? 1 : 0), keller: x.s + c.keller.slice(x.k.length), vor: c, kante: x.kante };
  }
  const weg = [];
  for (let c = treffer ?? weit; c; c = c.vor) weg.unshift({ aktiv: [c.z], kanten: c.kante === null ? [] : [c.kante], pos: c.pos, keller: c.keller });
  const l = weg.at(-1);
  if (treffer) return { ok: true, grund: a.akz === 'keller' ? 'Das Wort ist gelesen und der Keller ist leer.' : `Das Wort ist gelesen, ${nameVon(a, l.aktiv[0])} ist Endzustand.`, schritte: weg };
  const fremd = w.findIndex((c) => !al.includes(c)), wo = nameVon(a, l.aktiv[0]), kurz = l.keller.length > 16 ? l.keller.slice(0, 16) + '…' : l.keller;
  const keller = kurz ? `im Keller liegt ${kurz}` : 'der Keller ist leer', dka = a.typ === 'DKA' && !gekappt;
  const grund = fremd >= 0 ? amAutomaten(w, fremd, al)
    : l.pos < w.length
      ? (dka ? `In ${wo} passt keine Regel zur Eingabe ${zeichenName(w[l.pos])} ${l.keller ? `mit oberstem Kellerzeichen ${l.keller[0]}` : 'bei leerem Keller'}. Noch nicht gelesen: ${zeigeWort(w.slice(l.pos).join(''))}.`
        : `Kein Weg liest das ganze Wort. Am weitesten: ${wo}, noch nicht gelesen: ${zeigeWort(w.slice(l.pos).join(''))}, ${keller}.`)
      : (dka ? '' : 'Kein Weg akzeptiert, zum Beispiel: ') + `Das Wort ist gelesen, du stehst in ${wo}` + (a.akz === 'keller' ? `, ${kurz ? `im Keller liegt noch ${kurz}` : keller}. Akzeptiert wird erst mit leerem Keller.` : ` (kein Endzustand), ${keller}.`);
  return { ok: false, grund, schritte: weg };
}

/**
 * Kellerautomat exakt entscheiden, auch wenn es unendlich viele Konfigurationen gibt: Für jeden Kopf (Zustand, Stelle,
 * oberstes Zeichen) wird gesammelt, wo der Automat stehen kann, wenn genau dieses Zeichen abgebaut ist.
 * → Folge der Übergänge eines akzeptierenden Wegs oder null
 */
function kellerWeg(a, u, w, boden, end) {
  const B = '\0', regeln = new Map(), fuege = (z, x) => { if (!regeln.has(z)) regeln.set(z, []); regeln.get(z).push(x); };
  u.forEach((x, i) => { const k = [...x.k]; if (k.length < 2) return fuege(x.von, { l: x.l, k: k[0] ?? null, s: [...x.s], nach: x.nach, x });
    k.forEach((c, j) => fuege(j ? `${i}|${j}` : x.von, { l: j ? '' : x.l, k: c, s: j === k.length - 1 ? [...x.s] : [], nach: j === k.length - 1 ? x.nach : `${i}|${j + 1}`, x: j ? null : x })); });
  // Punkt: Regel r am Kopf k, die ersten n neuen Zeichen sind schon abgebaut, jetzt in Zustand z an Stelle p
  const koepfe = new Map(), offen = [], name = (z, p, c) => `${z}\n${p}\n${c}`;
  const kopf = (z, p, c, von) => { const n = name(z, p, c); let k = koepfe.get(n); if (!k) { k = { z, p, c, von, raus: new Map(), warten: [], punkte: new Set() }; koepfe.set(n, k); offen.push({ k, neu: true }); } return k; };
  const punkt = (k, r, s, n, z, p, vor, durch) => { const id = `${r}|${n}|${z}|${p}`; if (!k.punkte.has(id)) { k.punkte.add(id); offen.push({ k, r, s, n, z, p, vor, durch }); } };
  const folge = (q) => { const l = []; for (; q; q = q.vor) { if (q.durch) l.unshift(...folge(q.durch)); if (!q.vor && q.x) l.unshift(q.x); } return l; };
  const start = [...boden, B], anfang = { k: null, s: start, n: 0, z: startVon(a).id, p: 0 };
  const ruf = (q) => { const c = kopf(q.z, q.p, q.s[q.n], q); if (a.akz === 'keller' ? c.c === B && c.p === w.length : c.p === w.length && end.has(c.z)) return c; c.warten.push(q); for (const f of c.raus.values()) weiter(q, f); return null; };
  const weiter = (q, f) => { if (q.k) punkt(q.k, q.r, q.s, q.n + 1, f.z, f.p, q, f); else offen.push({ ...q, n: q.n + 1, z: f.z, p: f.p, vor: q, durch: f }); };
  const bis = (c) => { const l = []; for (let q = c.von; q; q = q.k?.von) l.unshift(...folge(q)); return l; };
  offen.push(anfang);
  while (offen.length) {
    const q = offen.pop();
    if (q.neu) { (regeln.get(q.k.z) ?? []).forEach((r, i) => { if (r.l && r.l !== w[q.k.p] || r.k !== null && r.k !== q.k.c) return; const id = `${i}|0`; if (q.k.punkte.has(id)) return; q.k.punkte.add(id); offen.push({ k: q.k, r: i, s: r.k === null ? [...r.s, q.k.c] : r.s, n: 0, z: r.nach, p: q.k.p + (r.l ? 1 : 0), x: r.x }); }); continue; }
    if (q.n < q.s.length) { const c = ruf(q); if (c) return bis(c); } else { const n = `${q.z}\n${q.p}`; if (!q.k.raus.has(n)) { q.k.raus.set(n, q); for (const x of q.k.warten) weiter(x, q); } }
  }
  return null;
}
export const akzeptiert = (a, w) => simuliere(a, w).ok;
/** Ergebnis eines Laufs in wenigen Worten, für „Viele Wörter“ und das PDF. */
export function kurzErgebnis(a, r) {
  if (r.gesperrt) return 'nicht geprüft';
  if (a.typ === 'TM') return r.ausgabe === undefined ? (r.schritte.length ? 'abgebrochen, hält nicht' : r.grund) : `${r.ok ? 'akzeptiert' : 'verworfen'}, Band: ${r.ausgabe || LEER}`;
  if (a.typ === 'MEALY' || a.typ === 'MOORE') return r.ausgabe === undefined ? r.grund : `Ausgabe ${zeigeWort(r.ausgabe)}${r.ok ? '' : `, dann kein Übergang für ${zeichenName(r.fehlt)}`}`;
  return r.ok ? 'akzeptiert' : 'abgelehnt';
}
/** „a, aa, aaa“ in einer Zeile meint drei Wörter, außer Komma oder Semikolon gehören selbst zu den Zeichen. */
export function wortZeilen(text, al) {
  const trenner = [',', ';'].filter((c) => !al.includes(c)).join('');
  return String(text ?? '').split('\n').flatMap((z) => (trenner ? z.split(new RegExp(`[${trenner}](?:\\s+|$)`)) : [z])).map((x) => x.trim()).filter(Boolean);
}

// ---------------------------------------------------------------- Umwandlungen

/** Zustände anordnen: Schichten nach Abstand vom Start. */
export function anordnen(a) {
  const start = startVon(a) ?? a.zustaende[0];
  if (!start) return a;
  const tiefe = new Map([[start.id, 0]]), q = [start.id];
  while (q.length) { const z = q.shift(); for (const k of a.kanten) if (k.von === z && !tiefe.has(k.nach)) { tiefe.set(k.nach, tiefe.get(z) + 1); q.push(k.nach); } }
  const max = Math.max(0, ...tiefe.values());
  for (const z of a.zustaende) if (!tiefe.has(z.id)) tiefe.set(z.id, max + 1);
  const schichten = [];
  for (const z of a.zustaende) (schichten[tiefe.get(z.id)] ??= []).push(z);
  const hoch = Math.max(...schichten.filter(Boolean).map((s) => s.length));
  schichten.forEach((s, i) => s.forEach((z, j) => {
    z.x = 110 + i * 170 + (s.length > 2 && j % 2 ? 40 : 0);
    z.y = 90 + (hoch - 1) * 65 + (j - (s.length - 1) / 2) * 130;
  }));
  return a;
}

const fuegeKante = (kanten, von, nach, l) => {
  const k = kanten.find((x) => x.von === von && x.nach === nach), t = l === '' ? EPS : inLabel(l);
  if (k) k.text += ', ' + t; else kanten.push({ von, nach, text: t });
};

/** Potenzmengenkonstruktion. tabelle: [{ name, start, end, ziele: { zeichen: name } }] */
export function neaZuDea(a) {
  const u = uebergaenge(a), al = alphabet(a), start = startVon(a);
  if (!start) throw new Error(KEIN_START);
  const ordnung = new Map(a.zustaende.map((z, i) => [z.id, i])), wie = (id) => a.zustaende[ordnung.get(id)];
  const name = (m) => (m.length ? `{${m.map((id) => wie(id)?.name ?? '?').join(',')}}` : '∅');
  const norm = (s) => [...s].sort((x, y) => ordnung.get(x) - ordnung.get(y));
  const erste = norm(epsHuelle(u, [start.id]).menge);
  const alle = new Map([[erste.join('|'), { id: 's0', m: erste }]]), liste = [alle.get(erste.join('|'))], kanten = [], tabelle = [];
  for (let i = 0; i < liste.length; i++) {
    const z = liste[i], ziele = {}, drin = new Set(z.m), mit = new Map(al.map((c) => [c, new Set()]));
    for (const x of u) if (x.l !== '' && drin.has(x.von)) mit.get(x.l)?.add(x.nach);
    for (const c of al) {
      const m = norm(epsHuelle(u, mit.get(c)).menge);
      const key = m.join('|');
      if (!alle.has(key)) { const n = { id: 's' + alle.size, m }; alle.set(key, n); liste.push(n); }
      fuegeKante(kanten, z.id, alle.get(key).id, c);
      ziele[c] = name(m);
    }
    tabelle.push({ name: name(z.m), start: i === 0, end: z.m.some((id) => wie(id)?.end), ziele });
  }
  const dea = { typ: 'DEA', zustaende: liste.map((z, i) => ({ id: z.id, name: tabelle[i].name, x: 0, y: 0, start: i === 0, end: tabelle[i].end })), kanten, wort: a.wort ?? '' };
  return { automat: anordnen(dea), tabelle, alphabet: al };
}

/** Fangzustand ergänzen, bis jeder Zustand für jedes Zeichen genau einen Übergang hat. */
export function vervollstaendige(a, zusatz = []) {
  const n = structuredClone(a), al = [...new Set([...alphabet(a), ...zusatz])].sort(), u = uebergaenge(a);
  const fehlt = [], hat = new Set(u.map((x) => x.von + ' ' + x.l));
  for (const z of n.zustaende) for (const c of al) if (!hat.has(z.id + ' ' + c)) fehlt.push([z.id, c]);
  if (!fehlt.length) return { automat: n, ergaenzt: 0 };
  const id = neueId(n.zustaende, 'f');
  n.zustaende.push({ id, name: freierName(n, '⊥'), x: Math.max(...n.zustaende.map((z) => z.x)) / 2 + 60, y: Math.max(...n.zustaende.map((z) => z.y)) + 130, start: false, end: false });
  for (const [z, c] of fehlt) fuegeKante(n.kanten, z, id, c);
  for (const c of al) fuegeKante(n.kanten, id, id, c);
  return { automat: n, ergaenzt: fehlt.length };
}
export const neueId = (liste, p) => { let i = 0; while (liste.some((z) => z.id === p + i)) i++; return p + i; };
export const freierName = (a, p = 'q') => { if (p !== 'q' && !a.zustaende.some((z) => z.name === p)) return p; let i = 0; while (a.zustaende.some((z) => z.name === p + i)) i++; return p + i; };

export function nurErreichbare(a) {
  const n = structuredClone(a), s = startVon(n);
  if (!s) return n;
  const da = new Set([s.id]), q = [s.id];
  while (q.length) { const z = q.pop(); for (const k of n.kanten) if (k.von === z && !da.has(k.nach)) { da.add(k.nach); q.push(k.nach); } }
  n.zustaende = n.zustaende.filter((z) => da.has(z.id));
  n.kanten = n.kanten.filter((k) => da.has(k.von) && da.has(k.nach));
  return n;
}

/** Minimaler DEA (Zustände in Klassen zerlegen, bis sich nichts mehr ändert). */
export function minimiere(a0) {
  const dea = a0.typ === 'NEA' ? neaZuDea(a0).automat : a0, erreichbar = nurErreichbare(dea);
  const entfernt = dea.zustaende.filter((z) => !erreichbar.zustaende.some((q) => q.id === z.id)).map((z) => z.name);
  const { automat: a, ergaenzt } = vervollstaendige(erreichbar, alphabet(dea));
  const u = uebergaenge(a), al = alphabet(a);
  const nach = new Map(u.map((x) => [x.von + ' ' + x.l, x.nach])), ziel = (z, c) => nach.get(z + ' ' + c);
  let klasse = new Map(a.zustaende.map((z) => [z.id, z.end ? 1 : 0]));
  for (;;) {
    const schluessel = new Map(), neu = new Map();
    for (const z of a.zustaende) {
      const k = [klasse.get(z.id), ...al.map((c) => klasse.get(ziel(z.id, c)))].join('|');
      if (!schluessel.has(k)) schluessel.set(k, schluessel.size);
      neu.set(z.id, schluessel.get(k));
    }
    const vorher = new Set(klasse.values()).size;
    klasse = neu;
    if (schluessel.size === vorher) break;
  }
  const gruppen = new Map();
  for (const z of a.zustaende) { const k = klasse.get(z.id); if (!gruppen.has(k)) gruppen.set(k, []); gruppen.get(k).push(z); }
  const id = (k) => 'm' + k, zustaende = [], kanten = [];
  for (const [k, g] of gruppen) {
    zustaende.push({ id: id(k), name: g.length === 1 ? g[0].name : g.map((z) => z.name).join('/'), x: g.reduce((s, z) => s + z.x, 0) / g.length, y: g.reduce((s, z) => s + z.y, 0) / g.length, start: g.some((z) => z.start), end: g[0].end });
    for (const c of al) fuegeKante(kanten, id(k), id(klasse.get(ziel(g[0].id, c))), c);
  }
  return { automat: anordnen({ typ: 'DEA', zustaende, kanten, wort: a0.wort ?? '' }), vorher: a.zustaende.length, zusammen: [...gruppen.values()].filter((g) => g.length > 1).map((g) => g.map((z) => z.name)), entfernt, ergaenzt };
}

/** Die kürzesten Wörter eines endlichen Automaten, auch wenn es sehr viele gleich lange gibt. Ohne Umweg über den DEA, der riesig werden kann. */
export function kuerzesteWoerter(a, anzahl = 12, laenge = 40) {
  const u = uebergaenge(a), al = alphabet(a), start = startVon(a)?.id, liest = new Map(), eps = [];
  for (const x of u) if (x.l === '') eps.push(x); else { if (!liest.has(x.von)) liest.set(x.von, []); liest.get(x.von).push(x); }
  const zurueck = (s) => { for (let n = -1; n !== s.size;) { n = s.size; for (const x of eps) if (s.has(x.nach)) s.add(x.von); } return s; };
  // kann[n]: Zustände, von denen aus ein Endzustand mit genau n Zeichen erreichbar ist
  const kann = [zurueck(new Set(a.zustaende.filter((z) => z.end).map((z) => z.id)))], out = [];
  const geh = (menge, n, w) => {
    if (!n) { out.push(w); return; }
    const je = new Map();
    for (const q of menge) for (const x of liest.get(q) ?? []) if (kann[n - 1].has(x.nach)) { if (!je.has(x.l)) je.set(x.l, []); je.get(x.l).push(x.nach); }
    for (const c of al) if (out.length < anzahl && je.has(c)) geh(epsHuelle(u, je.get(c)).menge, n - 1, w + c);
  };
  for (let n = 0; n <= laenge && out.length < anzahl; n++) {
    if (n) kann.push(zurueck(new Set(u.filter((x) => x.l !== '' && kann[n - 1].has(x.nach)).map((x) => x.von))));
    if (kann[n].has(start)) geh(epsHuelle(u, [start]).menge, n, '');
  }
  return out;
}

/** Sind zwei endliche Automaten äquivalent? Sonst kürzestes Wort, bei dem sie sich unterscheiden. */
export function vergleiche(a, b) {
  const al = [...new Set([...alphabet(a), ...alphabet(b)])].sort();
  const m = [a, b].map((x) => { const u = uebergaenge(x); return { u, end: new Set(x.zustaende.filter((z) => z.end).map((z) => z.id)), start: epsHuelle(u, startVon(x) ? [startVon(x).id] : []).menge }; });
  const key = (p) => p.map((s) => [...s].sort().join(',')).join('#');
  const q = [{ p: [m[0].start, m[1].start], w: '' }], da = new Set([key(q[0].p)]);
  while (q.length) {
    const { p, w } = q.shift();
    const e = p.map((s, i) => [...s].some((z) => m[i].end.has(z)));
    if (e[0] !== e[1]) return { gleich: false, wort: w, a: e[0], b: e[1] };
    for (const c of al) {
      const n = p.map((s, i) => epsHuelle(m[i].u, new Set(m[i].u.filter((x) => s.has(x.von) && x.l === c).map((x) => x.nach))).menge);
      const k = key(n);
      if (!da.has(k)) { da.add(k); q.push({ p: n, w: w + c }); }
    }
  }
  return { gleich: true };
}

// ---------------------------------------------------------------- Reguläre Ausdrücke

/** Die Zeichen des Ausdrucks ohne Leerzeichen, jedes mit seiner Stelle. In [ ] und hinter \ zählen sie mit. */
function regexZeichen(text) {
  const t = [];
  let klasse = false, escape = false, stelle = 0, luecke = false;
  for (const c of String(text)) {
    if (!escape && !klasse && /\s/.test(c)) luecke = true; else t.push({ c, s: stelle });
    if (!escape) klasse = c === '[' ? true : c === ']' ? false : klasse;
    escape = !escape && c === '\\';
    stelle++;
  }
  // ^ am Anfang und $ am Ende werden überlesen: Der Ausdruck passt ohnehin nur auf das ganze Wort.
  if (t[0]?.c === '^') t.shift();
  let n = t.length - 1, striche = 0;
  if (t[n]?.c === '$') { while (t[n - 1 - striche]?.c === '\\') striche++; if (striche % 2 === 0) t.pop(); }
  return { t, luecke };
}

export const KEIN_AUSDRUCK = 'Es gibt noch keinen Ausdruck. Schreibe ihn im Bereich „Regulärer Ausdruck“ in das Feld „Ausdruck“.';
export function regexBaum(text) {
  const { t: z } = regexZeichen(text), t = z.map((x) => x.c);
  // Jede Meldung nennt die Stelle (1 = erstes Zeichen) und trägt sie mit, damit die Ansicht sie markieren kann.
  const wo = (k) => (z[k]?.s ?? [...String(text)].length - 1) + 1;
  const fehler = (meldung, von = null, bis = von) => Object.assign(new Error(meldung), von === null ? {} : { stelle: wo(von) - 1, laenge: wo(bis) - wo(von) + 1 });
  let i = 0;
  const alt = () => { const l = [folge()]; while (t[i] === '|') { i++; l.push(folge()); } return l.length > 1 ? { t: '|', l } : l[0]; };
  const folge = () => {
    const eps = /^(epsilon|EPSILON|eps)(?=$|[|)])/.exec(t.slice(i, i + 8).join('')); // eine Alternative „eps“ ist ε
    if (eps) { i += eps[0].length; return { t: 'e' }; }
    const l = []; while (i < t.length && t[i] !== '|' && t[i] !== ')') l.push(wdh()); return l.length === 1 ? l[0] : l.length ? { t: '.', l } : { t: 'e' };
  };
  const wdh = () => {
    let x = atom();
    for (;;) if (['*', '+', '?'].includes(t[i])) x = { t: t[i++], x }; else if (t[i] === '{') x = anzahl(x); else return x;
  };
  const anzahl = (x) => { // {3}, {2,4}, {2,}
    const auf = i, m = /^\{(\d+)(,(\d*))?\}/.exec(t.slice(i, i + 12).join(''));
    if (!m) throw fehler(`Stelle ${wo(auf)}: In { } steht eine Anzahl, zum Beispiel a{3} oder a{2,4}. Das Zeichen selbst schreibst du als \\{.`, auf);
    i += m[0].length;
    const von = +m[1], bis = !m[2] ? von : m[3] ? +m[3] : Infinity;
    if (bis < von) throw fehler(`Stelle ${wo(auf)}: Bei ${m[0]} ist die zweite Zahl kleiner als die erste.`, auf, i - 1);
    if (von > 30 || (bis > 30 && bis !== Infinity)) throw fehler(`Stelle ${wo(auf)}: Mehr als 30 Wiederholungen sind hier nicht möglich.`, auf, i - 1);
    const l = [...Array(von).fill(x), ...(bis === Infinity ? [{ t: '*', x }] : Array(bis - von).fill({ t: '?', x }))];
    return l.length === 1 ? l[0] : l.length ? { t: '.', l } : { t: 'e' };
  };
  const nach = () => { // Zeichen hinter einem \
    if (i >= t.length) throw fehler(`Stelle ${wo(i - 1)}: Nach \\ fehlt ein Zeichen.`, i - 1);
    const c = t[i++];
    if (/[dwsDWSbB]/.test(c)) throw fehler(`Stelle ${wo(i - 2)}: „\\${c}“ wird hier nicht unterstützt. Zähle die Zeichen auf, zum Beispiel [0-9] für eine Ziffer.`, i - 2, i - 1);
    return c;
  };
  const atom = () => {
    const auf = i, c = t[i++];
    if (c === '(') { const x = alt(); if (t[i] !== ')') throw fehler(`Die Klammer ( an Stelle ${wo(auf)} wird nicht geschlossen. Es fehlt ).`, auf); i++; return x; }
    if (['*', '+', '?', '{'].includes(c)) throw fehler(`Stelle ${wo(auf)}: Vor „${c}“ fehlt etwas, das wiederholt werden kann. Das Zeichen selbst schreibst du als \\${c}.`, auf);
    if (c === '\\') return { t: 'c', c: nach() };
    if (c === '.') throw fehler(`Stelle ${wo(auf)}: Der Punkt als „beliebiges Zeichen“ wird hier nicht unterstützt. Den Punkt selbst schreibst du als \\.`, auf);
    if (c === '^' || c === '$') throw fehler(`Stelle ${wo(auf)}: „${c}“ markiert ${c === '^' ? 'den Anfang' : 'das Ende'} und steht nicht mitten im Ausdruck. Das Zeichen selbst schreibst du als \\${c}.`, auf);
    if (c === ']' || c === '}') throw fehler(`Stelle ${wo(auf)}: „${c}“ hat keine öffnende Klammer ${c === ']' ? '[' : '{'}. Als Zeichen schreibst du \\${c}.`, auf);
    if (c === '[') {
      if (t[i] === '^') throw fehler(`Stelle ${wo(auf)}: „[^…]“ (alle Zeichen außer …) wird hier nicht unterstützt. Zähle die erlaubten Zeichen auf.`, auf, i);
      const l = [];
      while (i < t.length && t[i] !== ']') {
        const k = i, von = t[i++];
        if (von === '\\') { l.push({ t: 'c', c: nach() }); continue; }
        const fremd = findeFremd(von, ['unsichtbar']); // Es stünde als unsichtbares Zeichen in der Auswahl
        if (fremd && !fremd.ersatz) throw fehler(`Stelle ${wo(k)}: ${sagFremd(fremd)}`, k);
        if ((von === '–' || von === '—') && l.length && t[i] && t[i] !== ']') throw fehler(`Stelle ${wo(k)}: In [ ] steht ein langer Gedankenstrich. Für einen Bereich wie [0-9] brauchst du das Minus -.`, k);
        // „[0 - 9]“ bleibt ein Bereich: Leerzeichen rund um das Minus zählen dort nicht. Ein Bereich beginnt und endet nie mit einem.
        const weiter = (j) => { while (/\s/.test(t[j] ?? '')) j++; return j; };
        const strich = weiter(i), ende = weiter(strich + 1);
        if (!/\s/.test(von) && t[strich] === '-' && t[ende] && t[ende] !== ']') {
          const bis = t[ende], a = von.codePointAt(0), b = bis.codePointAt(0);
          i = ende + 1;
          // Bei Rechenzeichen wie [+-*] ist das Minus selbst gemeint, Umdrehen hülfe nicht.
          const amEnde = () => { const zu = t.indexOf(']', i); return `[${[...t.slice(auf + 1, strich), ...t.slice(strich + 1, zu < 0 ? i : zu)].join('').replace(/\s+/g, '')}-]`; };
          if (a > b) throw fehler(`Stelle ${wo(k)}: ${/[\p{L}\d]/u.test(von) && /[\p{L}\d]/u.test(bis) ? `Bei [${von}-${bis}] steht der Bereich verkehrt herum, schreibe [${bis}-${von}].` : `Zwischen zwei Zeichen heißt - in [ ] „von … bis“. Meinst du das Minus selbst, schreibe es ans Ende der Klammer: ${amEnde()}`}`, k, i - 1);
          if (l.length + b - a >= 200) throw fehler(`Stelle ${wo(k)}: Der Bereich ${von}-${bis} enthält zu viele Zeichen (höchstens 200).`, k, i - 1);
          for (let x = a; x <= b; x++) l.push({ t: 'c', c: String.fromCodePoint(x) });
        } else l.push({ t: 'c', c: von });
      }
      if (t[i++] !== ']') throw fehler(`Die Klammer [ an Stelle ${wo(auf)} wird nicht geschlossen. Es fehlt ].`, auf);
      if (!l.length) throw fehler(`Stelle ${wo(auf)}: [] enthält kein Zeichen. Schreibe hinein, was an dieser Stelle stehen darf.`, auf, i - 1);
      return l.length === 1 ? l[0] : { t: '|', l };
    }
    if (c === '∅') return { t: '0' }; // leere Menge: die Sprache ohne ein einziges Wort
    if (c === EPS) return { t: 'e' };
    return { t: 'c', c };
  };
  const b = alt();
  if (i < t.length) throw fehler(`Die Klammer ) an Stelle ${wo(i)} hat keine öffnende Klammer. Als Zeichen schreibst du \\).`, i);
  const umfang = (x) => (x.l ? x.l.reduce((s, y) => s + umfang(y), 0) : x.x ? umfang(x.x) : 1);
  if (umfang(b) > 600) throw fehler('Mit so vielen Wiederholungen wird der Ausdruck zu groß.');
  return b;
}

/** Was an einem gültigen Ausdruck vermutlich anders gemeint ist. */
export function regexHinweise(text, worte = []) {
  const aus = [], klasse = /\[((?:\\.|[^\\\]])*)\]/g;
  for (const [ganz, innen] of String(text).matchAll(klasse)) {
    // [A, B, C]: Komma und Leerzeichen gehören dann mit zur Auswahl.
    // Wer ein Wort mit Komma testet, meint das Komma vermutlich wirklich.
    if (!worte.some((x) => x.includes(',')) && /^[\p{L}\d](-[\p{L}\d])?(\s*,\s*[\p{L}\d](-[\p{L}\d])?)+$/u.test(innen)) { aus.push(`In [ ] zählt jedes Zeichen, auch Komma und Leerzeichen. Meinst du nur eines von diesen Zeichen, schreibe [${innen.replace(/[\s,]/g, '')}] statt ${ganz}.`); break; }
  }
  if (regexZeichen(text).luecke && worte.some((x) => x.includes(' '))) aus.push('Leerzeichen im Ausdruck werden überlesen. Ein Leerzeichen selbst schreibst du als [ ].');
  return aus;
}

/** Regulärer Ausdruck → NEA (Thompson-Konstruktion) oder kompakt ohne ε (kompakt: true). */
export function regexZuNea(text, { kompakt = false } = {}) {
  const baum = regexBaum(text), kanten = [];
  let n = 0;
  const neu = () => 'z' + n++;
  const bau = (b) => {
    const s = neu();
    if (b.t === 'e') { const e = neu(); kanten.push([s, e, '']); return [s, e]; }
    if (b.t === '0') return [s, neu()]; // kein Weg von s nach e
    if (b.t === 'c') { const e = neu(); kanten.push([s, e, b.c]); return [s, e]; }
    if (b.t === '.') { n--; let [a0, a1] = bau(b.l[0]); for (const x of b.l.slice(1)) { const [c0, c1] = bau(x); kanten.push([a1, c0, '']); a1 = c1; } return [a0, a1]; }
    if (b.t === '|') { const e = []; for (const x of b.l) { const [c0, c1] = bau(x); kanten.push([s, c0, '']); e.push(c1); } const z = neu(); for (const x of e) kanten.push([x, z, '']); return [s, z]; }
    const [c0, c1] = bau(b.x), z = neu();
    kanten.push([s, c0, ''], [c1, z, '']);
    if (b.t !== '+') kanten.push([s, z, '']);
    if (b.t !== '?') kanten.push([c1, c0, '']);
    return [s, z];
  };
  const [s, e] = bau(baum);
  const ids = [...new Set([s, ...kanten.flatMap((k) => [k[0], k[1]]), e])];
  const a = { typ: 'NEA', zustaende: ids.map((id) => ({ id, name: '', x: 0, y: 0, start: id === s, end: id === e })), kanten: [], wort: '' };
  for (const [x, y, l] of kanten) fuegeKante(a.kanten, x, y, l);
  benenne(a);
  return anordnen(kompakt ? ohneEps(a, { benennen: true }) : a);
}
function benenne(a) {
  const s = startVon(a), ord = [s.id];
  for (let i = 0; i < ord.length; i++) for (const k of a.kanten) if (k.von === ord[i] && !ord.includes(k.nach)) ord.push(k.nach);
  for (const z of a.zustaende) if (!ord.includes(z.id)) ord.push(z.id);
  a.zustaende.sort((x, y) => ord.indexOf(x.id) - ord.indexOf(y.id)).forEach((z, i) => { z.name = 'q' + i; });
}
/** ε-Übergänge entfernen. Namen und Lage bleiben, außer beim frisch gebauten Automaten (benennen: true). */
export function ohneEps(a, { benennen = false } = {}) {
  const u = uebergaenge(a), n = structuredClone(a);
  n.kanten = [];
  for (const z of n.zustaende) {
    const h = epsHuelle(u, [z.id]).menge;
    z.end = a.zustaende.some((q) => q.end && h.has(q.id));
    const da = new Set();
    for (const x of u) if (h.has(x.von) && x.l !== '' && !da.has(x.nach + x.l)) { da.add(x.nach + x.l); fuegeKante(n.kanten, z.id, x.nach, x.l); }
  }
  const e = nurErreichbare(n);
  if (benennen) { benenne(e); anordnen(e); }
  return e;
}

/** Endlicher Automat → regulärer Ausdruck (Zustände nacheinander entfernen). */
export function zuRegex(a) {
  const u = uebergaenge(a), r = new Map();
  const key = (x, y) => x + '>' + y;
  const oder = (x, y) => (x === undefined ? y : y === undefined || x === y ? x : `${x}|${y}`);
  const kl = (x) => ([...x].length === 1 || /^\([^()]*\)$/.test(x) ? x : `(${x})`);
  const teil = (x) => (x === '' ? '' : x.includes('|') && !/^\([^()]*\)$/.test(x) ? `(${x})` : x);
  const set = (x, y, v) => r.set(key(x, y), oder(r.get(key(x, y)), v));
  for (const x of u) set(x.von, x.nach, x.l === '' ? EPS : x.l === ' ' ? '[ ]' : '|*+?()[]{}\\.^$∅'.includes(x.l) ? '\\' + x.l : x.l);
  set('S', startVon(a).id, EPS);
  for (const z of a.zustaende) if (z.end) set(z.id, 'E', EPS);
  const v = (x) => (x === EPS ? '' : teil(x));
  const rest = a.zustaende.map((z) => z.id);
  while (rest.length) {
    rest.sort((x, y) => grad(x) - grad(y));
    const q = rest.shift(), schleife = r.get(key(q, q));
    const alle = ['S', 'E', ...rest];
    for (const x of alle) for (const y of alle) {
      const i = r.get(key(x, q)), o = r.get(key(q, y));
      if (i === undefined || o === undefined) continue;
      const s = schleife && schleife !== EPS ? kl(schleife.replace(/^ε\||\|ε$/g, '')) + '*' : '';
      set(x, y, v(i) + s + v(o) || EPS);
    }
    for (const x of [...alle, q]) { r.delete(key(x, q)); r.delete(key(q, x)); }
  }
  function grad(z) { let e = 0, o = 0; for (const k of r.keys()) { if (k.endsWith('>' + z)) e++; if (k.startsWith(z + '>')) o++; } return e * o; }
  // Ein Weg, der die Buchstaben e, p, s liest, darf nicht als „eps“ (= ε) zurückgelesen werden.
  return (r.get('S>E') ?? '∅').replace(/(^|[|(])(eps|epsilon|EPSILON)(?=$|[|)])/g, '$1\\$2');
}

// ---------------------------------------------------------------- Grammatiken

const ohneZitate = (s) => s.replace(/"[^"]*"|(?<![A-ZÄÖÜ0-9₀-₉'])'[^']*'/g, (m) => ' '.repeat(m.length));
/** Schreibprogramme machen aus " ein „ “: Gemeint sind gerade Anführungszeichen. In geraden bleiben sie Zeichen. */
const geradeZitate = (z) => z.replace(/"[^"]*"|'[“”„‟«»‚‘’‛‹›´]'|[“”„‟«»]|[‚‘’‛‹›´]/g, (m) => (m.length > 1 ? m : /[“”„‟«»]/.test(m) ? '"' : "'"));
/** Zwei Regeln in einer Zeile? links: die linke Seite der ersten */
function zweiPfeile(rest, links, ebnf) {
  for (const m of rest.matchAll(/([;,]\s*|\|\s*|\s)(<[^<>]+>|[A-ZÄÖÜ][0-9₀-₉]*['′]*|[A-ZÄÖÜ][a-zäöüß]+)\s*(->|→|::=)/g)) {
    const [ganz, davor, nt] = m;
    if (nt !== links.trim() || /[;,]/.test(davor)) return true;
    // „F -> F -> F“ oder „F -> p | F -> F“ kann eine Sprache mit Pfeilen sein, „S -> aSb | S -> ab“ nicht.
    if (davor.startsWith('|') && !rest.slice(m.index + ganz.length).trimStart().startsWith(nt)) return true;
  }
  return ebnf && /;\s*[\p{L}_][\p{L}\d_-]*\s*=(?![=>])/u.test(rest);
}
/** „G = ({S}, {a}, P, S)“ oder „P = { … }“ aus dem Heft: Hier stehen nur die Regeln. */
function mengenSchreibweise(z, danach, rechts) {
  const nur = 'Schreibe nur die Produktionsregeln, je Zeile eine, zum Beispiel S -> aSb | ab';
  if (/^G[\d₀-₉]?\s*=\s*\(\s*(\{[^{}]*\}|N|V)\s*,\s*(\{[^{}]*\}|T|Σ)\s*,\s*P/.test(z)) return `${nur} (ohne G = (…)).`;
  const kopf = z.match(/^[GP][\d₀-₉]?\s*:(?![:=])/);
  if (kopf) return `${nur} (ohne „${kopf[0]}“).`;
  if (/^P[\d₀-₉]?\s*=\s*\{\s*($|.*(->|→))/.test(z) && /->|→/.test(z + '\n' + danach.split('}')[0])) return `${nur} (ohne P = { … }).`;
  return null;
}
/** „N = {S, A}“ oder „T = {a, b}“ neben richtigen Regeln stört nicht. Kommt der Name rechts vom Pfeil vor, ist es eine Regel (EBNF). */
const mengenZeile = (z, rechts) => { const m = rechts && z.match(/^(N|T|V|Σ)\s*=\s*\{[^{}]*\}\s*[;,.]?$/); return !!m && !rechts.includes(m[1]); };
/** Vertipper erkennen: Wie viele Einfügungen, Streichungen, Tausche trennen zwei Wörter? */
function abstand(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
const aehnlich = (wort, namen) => namen.find((n) => {
  const kurz = Math.min(wort.length, n.length);
  return n !== wort && kurz >= 4 && abstand(wort.toLowerCase(), n.toLowerCase()) <= (kurz >= 6 ? 2 : 1);
});

/**
 * „S -> aS | bA | ε“ zerlegen. Nichtterminale sind Großbuchstaben (auch S1), <Namen> und Wörter wie Raum, die links
 * eine eigene Regel haben. Terminale dürfen in Anführungszeichen stehen. Mit „=“ gilt EBNF: { } wiederholt,
 * [ ] kann fehlen, ( ) fasst zusammen, Komma und Semikolon trennen nur. „::=“ gilt nur dann als EBNF, wenn { }, [ ]
 * oder Anführungszeichen vorkommen; in der einfachen BNF sind ( ) , ; gewöhnliche Zeichen.
 */
// Pfeile, die nach einem aussehen, aber keiner sind (-->, ==>, :=, ⇒, –>, - >)
const FALSCHER_PFEIL = /-{2,}>|={2,}>|:=|⇒|⟶|⟹|↦|[–—−]+-*>|-+[ \t]+>/;
/** Texte in Anführungszeichen ausblenden, die Stellen bleiben gleich. Ein Strich (S') ist keines. */
export function lieseGrammatik(text) {
  const regeln = [], fehler = [], roh = [], ueberlesen = [];
  const melde = (zeile, meldung, mehr) => fehler.push({ zeile, text: `Zeile ${zeile}: ${meldung}`, ...mehr });
  // Ein Kommentar behält seine Zeilenumbrüche, damit die Zeilennummern stimmen.
  const zeilen = text.replace(/\(\*[\s\S]*?\*\)/g, (m) => m.replace(/[^\n]/g, '')).split('\n').map((z) => geradeZitate(z.replace(/(^|\s)#.*$/, '').trim()));
  const rechtsVomPfeil = zeilen.flatMap((z) => ohneZitate(z).split(/->|→/).slice(1)).join(' ');
  let kaputt = false, menge = false; // kaputt: Fortsetzungen der fehlerhaften Regel nicht noch einmal melden
  zeilen.forEach((z, nr) => {
    const n = nr + 1;
    if (!z) return;
    if (menge) { menge = !z.includes('}'); return; }
    const blank = ohneZitate(z);
    if (mengenZeile(blank, rechtsVomPfeil)) { ueberlesen.push({ hinweis: true, zeile: n, text: `Zeile ${n}: Diese Zeile wird überlesen. Die Mengen N und T erkennt das Labor selbst.` }); return; }
    const mengen = mengenSchreibweise(blank, zeilen.slice(n).join('\n'), rechtsVomPfeil);
    if (mengen) { if (!fehler.some((f) => f.menge)) melde(n, mengen, { menge: true }); menge = /^P[^}]*\{[^}]*$/.test(blank); kaputt = true; return; }
    const falsch = blank.match(FALSCHER_PFEIL), pfeil = blank.match(/::=|->|→|=>|=/);
    if (falsch && (!pfeil || falsch.index <= pfeil.index)) { melde(n, `„${falsch[0]}“ ist hier kein Pfeil. Schreibe -> oder → (Knopf unter dem Feld).`); kaputt = true; return; }
    const m = z.match(/^(.+?)\s*(::=|->|→|=>|=)\s*(.*)$/);
    if (m) {
      kaputt = zweiPfeile(ohneZitate(m[3]), m[1], m[2] === '=');
      if (kaputt) melde(n, 'Hier stehen zwei Pfeile. Schreibe jede Regel in eine eigene Zeile, weitere Möglichkeiten derselben Regel hinter |. Soll der Pfeil ein Zeichen der Sprache sein, setze ihn in Anführungszeichen.');
      else roh.push({ links: m[1], frei: /^(::=|=)$/.test(m[2]), gleich: m[2] === '=', rechts: m[3], zeile: n });
    } else if (kaputt && z.startsWith('|')) return;
    else if (!kaputt && roh.length && (z.startsWith('|') || roh.at(-1).frei && !/;\s*$/.test(roh.at(-1).rechts))) roh.at(-1).rechts += ' ' + z;
    else melde(n, 'Der Pfeil fehlt (S -> aS | b).');
  });
  const mitStrich = new Set(roh.flatMap((r) => r.links.match(/[A-ZÄÖÜ][0-9₀-₉]*'+/gu) ?? [])); // S' mit eigener Regel
  for (const r of roh) { r.links = striche(r.links, mitStrich); r.rechts = striche(r.rechts, mitStrich); }
  const zeichenDa = roh.some((r) => r.frei && /[{}[\]"']/.test(r.rechts));
  for (const r of roh) r.ebnf = r.gleich || r.frei && zeichenDa;
  const namen = new Set(roh.filter((r) => (r.frei ? /^[\p{L}_][\p{L}\d_-]+$/u : /^[A-ZÄÖÜ][a-zäöüß][\p{L}\d_-]+$/u).test(r.links) && !/^[A-ZÄÖÜ][0-9]+$/.test(r.links)).map((r) => r.links));
  const einzeln = new Set(roh.flatMap((r) => zeichen(r.links, namen).filter((s) => s.nt).map((s) => s.s)));
  const hilfsnamen = new Set();
  const hilfs = new Map(), neu = (n) => { const k = (hilfs.get(n) ?? 0) + 1; hilfs.set(n, k); const zahl = [...String(k)].map((c) => '₀₁₂₃₄₅₆₇₈₉'[c]).join(''), s = n.startsWith('<') ? n.slice(0, -1) + zahl + '>' : n + zahl; hilfsnamen.add(s); return { s, nt: true }; };
  for (const r of roh) {
    const links = zeichen(r.links, namen), dazu = [];
    if (!links.some((s) => s.nt)) melde(r.zeile, 'Links steht kein Nichtterminal (Großbuchstabe).' + (/^\p{Ll}[\p{L}\d₀-₉]*$/u.test(r.links.trim()) ? ` Schreibe ${r.links.trim()[0].toUpperCase()}${r.links.trim().slice(1)} statt ${r.links.trim()}, auch auf den rechten Seiten.` : ''));
    const l = zeichen(r.rechts, namen, r.ebnf, r.frei, einzeln); let p = 0;
    const alternativen = (zu) => { const alle = [[]]; while (p < l.length) { const x = l[p++]; if (!x.meta) { alle.at(-1).push(x); continue; } if (x.s === '|') { alle.push([]); continue; }
      const ende = { '{': '}', '[': ']', '(': ')' }[x.s]; if (!ende) { if (x.s === zu) return alle; melde(r.zeile, `„${x.s}“ passt zu keiner öffnenden Klammer. Als Zeichen gehört es in Anführungszeichen.`); continue; }
      const innen = alternativen(ende), n = neu(links[0]?.s ?? 'S'); alle.at(-1).push(n);
      for (const a of innen) dazu.push({ links: [n], rechts: x.s === '{' ? [...a, n] : a, zeile: r.zeile }); if (x.s !== '(') dazu.push({ links: [n], rechts: [], zeile: r.zeile });
    } if (zu) melde(r.zeile, `Die schließende Klammer „${zu}“ fehlt.`); return alle; };
    for (const a of alternativen()) regeln.push({ links, rechts: a, zeile: r.zeile });
    regeln.push(...dazu);
  }
  const nt = new Set(), t = new Set();
  for (const r of regeln) for (const s of [...r.links, ...r.rechts]) (s.nt ? nt : t).add(s.s);
  const start = regeln[0]?.links.find((s) => s.nt)?.s ?? null;
  // Hinweise nur, wenn alles gelesen werden konnte: Sonst sind sie bloß Folgen der Fehler.
  if (!fehler.length) fehler.push(...grammatikHinweise({ regeln, roh, nt, start, namen, hilfsnamen }));
  fehler.push(...ueberlesen);
  // wurde etwas als EBNF gedeutet, das man auch wörtlich meinen könnte?
  const ebnf = roh.some((r) => r.ebnf && /[{}[\](),;]/.test(r.rechts.replace(/"[^"]*"|'[^']*'/g, '')));
  return { regeln, nt: [...nt], t: [...t].sort(), start, fehler, ebnf };
}

/** Was vermutlich nicht so gemeint ist. wichtig: auch bei „Prüfen“ zeigen, sonst nur, wenn dort etwas nicht stimmt. */
function grammatikHinweise({ regeln, roh, nt, start, namen, hilfsnamen }) {
  const out = [], hinweis = (zeile, text, wichtig) => out.push({ hinweis: true, wichtig: !!wichtig, zeile, text: `Zeile ${zeile}: ${text}` });
  const defin = new Set(regeln.map((r) => (r.links.length === 1 ? r.links[0].s : null)));
  for (const n of nt) {
    if (defin.has(n) || regeln.some((r) => r.links.length > 1 && r.links.some((s) => s.s === n))) continue;
    const zeile = regeln.find((r) => r.rechts.some((s) => s.s === n))?.zeile ?? 1;
    const nah = n.length > 1 && aehnlich(n, [...defin].filter((x) => x && x.length > 1 && !hilfsnamen.has(x)));
    const ziffer = n.match(/^([A-ZÄÖÜ])(\d+)$/); // „0S0“ liest sich als 0, S0
    hinweis(zeile, ziffer && defin.has(ziffer[1]) ? `Für ${n} gibt es keine Regel. Buchstabe und Ziffer gelten zusammen als ein Nichtterminal. Meinst du ${ziffer[1]} und danach das Zeichen ${ziffer[2]}, schreibe ${ziffer[1]}"${ziffer[2]}".`
      : nah ? `Für „${n}“ gibt es keine Regel. Links steht „${nah}“: Vergleiche die Schreibweise.`
      : /^[^<\d₀-₉'][^\d₀-₉']+$/u.test(n) ? `Für „${n}“ gibt es keine Regel. Schreibe eine, oder setze das Wort in Anführungszeichen, wenn es genau so dastehen soll.`
        : `Für ${n} gibt es keine Regel.${n.length === 1 ? ' Meinst du das Zeichen selbst, setze es in Anführungszeichen.' : ''}`, true);
  }
  const kontextfrei = regeln.every((r) => r.links.length === 1 && r.links[0].nt);
  // welche Nichtterminale können jemals zu einem Wort werden? (ohne Regel zählt als ja, das ist schon gemeldet)
  const fertig = new Set([...nt].filter((n) => !defin.has(n)));
  if (kontextfrei) for (let neu = true; neu;) { neu = false; for (const r of regeln) if (!fertig.has(r.links[0].s) && r.rechts.every((s) => !s.nt || fertig.has(s.s))) { fertig.add(r.links[0].s); neu = true; } }
  let verschrieben = false; // dann ist „wird nie fertig“ oder „nie erreicht“ nur eine Folge
  // Eine Grammatik für logische Ausdrücke meint „oder“ als Wort der Sprache.
  const logik = roh.some((r) => /(^|\s)(und|nicht)(\s|$)/.test(ohneZitate(r.rechts)));
  for (const r of roh) {
    const s = ohneZitate(r.rechts).trim();
    if (!r.ebnf && /[,;]/.test(s)) {
      const liste = s.split('|').some((a) => /^[a-z0-9]([,;]\s+[a-z0-9])+$/.test(a.trim()));
      const stecktFest = kontextfrei && !s.includes('|') && !fertig.has(r.links.trim())
        && s.split(/[,;]/).some((a) => a.trim() && (a.match(/<[^<>]+>|[A-ZÄÖÜ][0-9₀-₉]*/gu) ?? []).every((x) => fertig.has(x)));
      if (liste || stecktFest) { verschrieben = true; hinweis(r.zeile, 'Möglichkeiten trennst du mit |, nicht mit Komma oder Semikolon. Meinst du das Zeichen selbst, setze es in Anführungszeichen.'); }
    }
    const o = s.match(/(\S+)\s+oder\s+(\S+)/), symbol = (x) => x.length <= 2 || /^(eps|ε)$/i.test(x) || /.[A-ZÄÖÜ]/.test(x) || /^<[^<>]+>$/.test(x);
    if (o && !logik && !namen.has('oder') && o[1] !== o[2] && o[1] !== r.links.trim() && symbol(o[1]) && symbol(o[2])) { verschrieben = true; hinweis(r.zeile, '„oder“ wird als die Zeichen o, d, e, r gelesen. Möglichkeiten trennst du mit |.'); }
    if (r.frei) for (const [w] of s.matchAll(/(?<![<\p{L}\d_-])\p{Ll}[\p{L}\d_-]+/gu)) {
      if (namen.has(w) || EPS_GETIPPT.test(w)) continue;
      const nah = aehnlich(w, [...namen].filter((x) => /^\p{Ll}/u.test(x)));
      if (nah) verschrieben = true;
      if (nah) hinweis(r.zeile, `„${w}“ wird als einzelne Zeichen gelesen. Meinst du „${nah}“, berichtige die Schreibweise.`);
    }
  }
  if (!kontextfrei || !start) return out;
  const zeileVon = (n) => regeln.find((r) => r.links[0].s === n).zeile, endlos = [...nt].filter((n) => !fertig.has(n) && !hilfsnamen.has(n));
  if (endlos.length && !verschrieben) hinweis(zeileVon(endlos[0]), `Aus ${und(endlos)} entsteht nie ein fertiges Wort: Jede Regel dafür erzeugt wieder ein Nichtterminal, das nicht endet. Ergänze eine Regel, die die Ersetzung beendet.`);
  const erreicht = new Set([start]);
  for (const n of erreicht) for (const r of regeln) if (r.links[0].s === n) for (const x of r.rechts) if (x.nt) erreicht.add(x.s);
  if (!verschrieben && !out.some((x) => x.wichtig)) for (const n of nt) if (!erreicht.has(n) && defin.has(n) && !hilfsnamen.has(n)) hinweis(zeileVon(n), `${n} wird vom Startsymbol ${start} aus nie erreicht. Startsymbol ist die linke Seite der ersten Regel.`);
  return out;
}
/** Warum darf aus dieser Grammatik (noch) nichts gebaut werden? */
export const grammatikGrund = (g) => { const f = g.fehler.find((x) => !x.hinweis); return f ? `Behebe zuerst: ${f.text}` : g.regeln.length ? null : 'Schreibe zuerst Produktionsregeln.'; };
/** Ein Zeichen im Wort, das in keiner Regel vorkommt: dafür braucht man keine Ableitung zu suchen. */
export function wortGrund(g, wort) {
  const w = [...wort], i = w.findIndex((c) => !g.t.includes(c));
  if (i < 0) return null;
  const c = w[i];
  return zeichenFehlt(w, i, g.t, 'kommt in keiner Regel vor') + (g.nt.includes(c) ? ' Großbuchstaben stehen für Nichtterminale. Soll das Zeichen selbst im Wort stehen, setze es in der Regel in Anführungszeichen.'
    : g.ebnf && ',;()[]{}'.includes(c) ? ' Als Zeichen der Sprache gehört es in der Regel in Anführungszeichen.' : '');
}
const STRICH = '′';
/** Ein ' direkt hinter einem Großbuchstaben ist ein Strich (S', A1''), kein Anführungszeichen; sonst würde aus „aS' | bS'“
 *  alles dazwischen ein Text. Ausnahme: Es umschließt genau ein Zeichen (E'+'T) und E' hat keine eigene Regel. */
function striche(s, mitStrich) {
  return s.replace(/"[^"]*"|<[^<>]*>|(?<=([A-ZÄÖÜ][0-9₀-₉]*'*))'([^'|\s]')?|'[^']*'/gu, (m, vor, zitat) =>
    (vor === undefined || zitat && !mitStrich.has(vor + "'") ? m : STRICH + striche(zitat ?? '', mitStrich)));
}
function zeichen(s, namen, ebnf = false, ganz = false, einzeln = null) {
  const out = [], wort = [...namen].sort((a, b) => b.length - a.length), text = s.trim();
  for (const m of text.matchAll(/<([^<>]+)>|"([^"]*)"|'([^']*)'|([\p{L}\d_-]+|\S)/gu)) {
    if (m[1]) { out.push({ s: `<${m[1]}>`, nt: true }); continue; }
    if (m[2] !== undefined || m[3] !== undefined) { for (const c of m[2] ?? m[3]) out.push({ s: c, nt: false }); continue; }
    let r = m[4];
    // Eine Alternative, die nur aus „eps“ (oder EPSILON) besteht, ist das leere Wort.
    if (EPS_GETIPPT.test(r) && !namen.has(r) && (!out.length || out.at(-1).meta) && (ebnf ? /^\s*($|[|})\]])/ : /^\s*($|\|)/).test(text.slice(m.index + r.length))) continue;
    while (r) {
      const n = wort.find((w) => (ganz ? r === w : r.startsWith(w))), g = r.match(/^[A-ZÄÖÜ][0-9₀-₉]*/u)?.[0];
      // Vertippter Name („Etgae“): ein Nichtterminal ohne Regel, nicht E und vier einzelne Zeichen
      const lang = !n && einzeln && namen.size && !einzeln.has(g) && r.match(/^[A-ZÄÖÜ][a-zäöüß]{2,}[0-9]*/u)?.[0];
      if (n) { out.push({ s: n, nt: true }); r = r.slice(n.length); } else if (lang) { out.push({ s: lang, nt: true }); r = r.slice(lang.length); } else if (g) { out.push({ s: g, nt: true }); r = r.slice(g.length); } else {
        const c = [...r][0]; r = r.slice(c.length);
        if ((c === "'" || c === STRICH) && out.at(-1)?.nt) out.at(-1).s += "'"; else if (c === '|' || ebnf && '{}[]()'.includes(c)) out.push({ s: c, meta: true }); else if (c !== EPS && !(ebnf && ',;'.includes(c))) out.push({ s: c, nt: false });
      }
    }
  }
  return out;
}
/** Zeichen, das als Nichtterminal oder Schreibweise gelesen würde, kommt in Anführungszeichen. */
const zitiert = (c, hinterNt = false) => (/[A-ZÄÖÜ<"'#|ε,;\s]/.test(c) || hinterNt && /[0-9]/.test(c) ? (c === '"' ? `'"'` : `"${c}"`) : c);
export const symbole = (l) => l.map((s, i) => (s.nt ? s.s : zitiert(s.s, l[i - 1]?.nt))).join('') || EPS;

/** Chomsky-Typ mit Begründung. */
export function chomsky(g) {
  if (!g.regeln.length) return null;
  const kf = g.regeln.every((r) => r.links.length === 1 && r.links[0].nt);
  const rechtsVorkommt = g.regeln.some((r) => r.rechts.some((s) => s.s === g.start));
  if (kf) {
    const rl = (r) => r.rechts.every((s, i) => !s.nt || i === r.rechts.length - 1), ll = (r) => r.rechts.every((s, i) => !s.nt || i === 0);
    if (g.regeln.every(rl)) return { typ: 3, name: 'regulär (rechtslinear)', grund: 'Links steht immer genau ein Nichtterminal, rechts höchstens eines, und zwar ganz am Ende.' };
    if (g.regeln.every(ll)) return { typ: 3, name: 'regulär (linkslinear)', grund: 'Links steht immer genau ein Nichtterminal, rechts höchstens eines, und zwar ganz am Anfang.' };
    const r = g.regeln.find((x) => !rl(x));
    return { typ: 2, name: 'kontextfrei', grund: `Links steht immer genau ein Nichtterminal. Nicht regulär wegen ${symbole(r.links)} → ${symbole(r.rechts)}.` };
  }
  const kurz = g.regeln.find((r) => r.rechts.length < r.links.length && !(r.rechts.length === 0 && r.links.length === 1 && r.links[0].s === g.start && !rechtsVorkommt));
  const lang = g.regeln.find((r) => r.links.length > 1);
  if (!kurz) return { typ: 1, name: 'kontextsensitiv', grund: `Keine Regel verkürzt. Nicht kontextfrei wegen ${symbole(lang.links)} → ${symbole(lang.rechts)}.` };
  return { typ: 0, name: 'unbeschränkt', grund: `${symbole(kurz.links)} → ${symbole(kurz.rechts)} macht das Wort kürzer.` };
}

/** Ableitungsbaum für ein Wort (kontextfreie Grammatik) oder null. Knoten: { s, kinder } */
export function ableitungsbaum(g, wort) {
  const w = [...wort], n = w.length;
  const da = new Map(); // "N,i,j" → { regel, teile: [[i,j]…] }
  const key = (s, i, j) => `${s},${i},${j}`;
  const passt = (r, i, j) => { // rechte Seite auf w[i..j) verteilen
    const geh = (k, p) => {
      if (k === r.length) return p === j ? [] : null;
      if (!r[k].nt) { if (w[p] !== r[k].s || p >= j) return null; const x = geh(k + 1, p + 1); return x && [[p, p + 1], ...x]; }
      const rest = r.slice(k + 1).filter((s) => !s.nt).length;
      for (let e = k === r.length - 1 ? j : p; e <= j - rest; e++) if (da.has(key(r[k].s, p, e))) { const x = geh(k + 1, e); if (x) return [[p, e], ...x]; }
      return null;
    };
    return geh(0, i);
  };
  for (let len = 0; len <= n; len++) for (let neu = true; neu;) {
    neu = false;
    for (let i = 0; i + len <= n; i++) for (const r of g.regeln) {
      const k = key(r.links[0].s, i, i + len);
      if (da.has(k)) continue;
      const t = passt(r.rechts, i, i + len);
      if (t) { da.set(k, { r, t }); neu = true; }
    }
  }
  const bau = (s, i, j) => { const e = da.get(key(s, i, j)); return { s, nt: true, kinder: e.r.rechts.length ? e.r.rechts.map((x, k) => (x.nt ? bau(x.s, ...e.t[k]) : { s: x.s, kinder: [] })) : [{ s: EPS, kinder: [] }] }; };
  return g.start && da.has(key(g.start, 0, n)) ? bau(g.start, 0, n) : null;
}

/** Linksableitung aus dem Baum: Liste von Satzformen [{ s, nt, neu }] */
export function linksableitung(baum) {
  let form = [baum];
  const out = [[{ s: baum.s, nt: true }]];
  for (;;) {
    const i = form.findIndex((k) => k.nt);
    if (i < 0) return out;
    const kinder = form[i].kinder.filter((k) => k.s !== EPS || k.nt);
    form = [...form.slice(0, i), ...kinder, ...form.slice(i + 1)];
    out.push(form.length ? form.map((k) => ({ s: k.s, nt: !!k.nt, neu: kinder.includes(k) })) : [{ s: EPS, neu: true }]);
  }
}

/** Beim Rechnen mit Zeichenfolgen: Heißt ein Terminal wie ein Nichtterminal ("A" neben A), bekommt es eine Marke. */
const marke = (g) => (s) => (s.nt || !g.nt.includes(s.s) ? s.s : '\u0002' + s.s);

/** Ableitung durch Probieren (für Typ 0 und 1): kürzeste Folge von Satzformen oder null; undefined = zu groß. */
export function suche(g, wort, grenze = 60000) {
  const roh = marke(g), ziel = [...wort].map((c) => roh({ s: c })).join('\u0001'), kuerzt = g.regeln.some((r) => r.rechts.length < r.links.length), max = [...wort].length + (kuerzt ? 6 : 0); let gekappt = false;
  const q = [{ f: [g.start], v: null }], da = new Set([g.start]);
  for (let i = 0; i < q.length; i++) {
    const f = q[i].f;
    if (f.join('\u0001') === ziel) { const w = []; for (let x = q[i]; x; x = x.v) w.unshift(x.f.map((s) => ({ s: s.replace('\u0002', ''), nt: g.nt.includes(s) }))); return w; }
    if (q.length > grenze) return undefined;
    for (const r of g.regeln) for (let p = 0; p + r.links.length <= f.length; p++) {
      if (!r.links.every((s, k) => f[p + k] === roh(s))) continue;
      const n = [...f.slice(0, p), ...r.rechts.map(roh), ...f.slice(p + r.links.length)];
      const k = n.join('\u0001');
      if (n.length > max) gekappt = true; else if (!da.has(k)) { da.add(k); q.push({ f: n, v: q[i] }); }
    }
  }
  return gekappt && chomsky(g)?.typ === 0 ? undefined : null;
}
export function erzeugt(g, wort) {
  const c = chomsky(g);
  if (!c) return false;
  return c.typ >= 2 ? !!ableitungsbaum(g, wort) : !!suche(g, wort);
}

/** Kontextfrei: für jedes Nichtterminal alle Wörter bis zur Länge n, n wächst. null, wenn es zu viele werden. */
function kuerzeste(g, anzahl, grenze) {
  const sort = (m) => [...m].sort((a, b) => a.length - b.length || a.localeCompare(b));
  let W = new Map(g.nt.map((n) => [n, new Set()]));
  for (let n = 0; n <= 14; n++) {
    for (let neu = true; neu;) {
      neu = false;
      for (const r of g.regeln) {
        let l = new Set(['']);
        for (const s of r.rechts) { const m = new Set(); for (const x of l) for (const y of s.nt ? W.get(s.s) : [s.s]) if (x.length + y.length <= n) { m.add(x + y); if (m.size > grenze) return null; } l = m; }
        const da = W.get(r.links[0].s); for (const x of l) if (!da.has(x)) { da.add(x); neu = true; }
      }
    }
    if (W.get(g.start).size >= anzahl) break;
  }
  return sort(W.get(g.start)).slice(0, anzahl);
}
/** Die ersten Wörter der Sprache, nach Länge sortiert. */
export function beispielwoerter(g, anzahl = 12, grenze = 20000) {
  if (g.start && g.regeln.every((r) => r.links.length === 1)) { const l = kuerzeste(g, anzahl, grenze); if (l) return l; }
  const out = new Set(), q = [[g.start]], da = new Set([g.start]), roh = marke(g);
  const maxLen = 14;
  for (let i = 0; i < q.length && i < grenze; i++) {
    const f = q[i];
    if (!f.some((s) => g.nt.includes(s))) { out.add(f.join('').replaceAll('\u0002', '')); continue; }
    for (const r of g.regeln) for (let p = 0; p + r.links.length <= f.length; p++) {
      if (!r.links.every((s, k) => f[p + k] === roh(s))) continue;
      const n = [...f.slice(0, p), ...r.rechts.map(roh), ...f.slice(p + r.links.length)], k = n.join('\u0001');
      if (n.length <= maxLen && !da.has(k)) { da.add(k); q.push(n); }
      if (r.links.length === 1) break; // kontextfrei: nur das linkeste Vorkommen
    }
  }
  return [...out].sort((a, b) => a.length - b.length || a.localeCompare(b)).slice(0, anzahl);
}

/** Rechtslineare Grammatik → NEA */
export function grammatikZuNea(g) {
  const grund = grammatikGrund(g);
  if (grund) throw new Error(grund);
  const c = chomsky(g);
  if (c.typ !== 3) throw new Error(`Das geht nur mit einer rechtslinearen Grammatik (Typ 3). Deine ist ${c.name} (Typ ${c.typ}). ${c.grund}`);
  if (!c.name.includes('rechts')) throw new Error('Deine Grammatik ist linkslinear. Für den NEA muss das Nichtterminal in jeder Regel rechts ganz am Ende stehen (rechtslinear).');
  const a = { typ: 'NEA', zustaende: g.nt.map((n) => ({ id: 'n' + n, name: n, x: 0, y: 0, start: n === g.start, end: false })), kanten: [], wort: '' };
  let ende = null, h = 0;
  const e = () => { if (!ende) { ende = 'nE*'; a.zustaende.push({ id: ende, name: g.nt.includes('E') ? 'Ende' : 'E', x: 0, y: 0, start: false, end: true }); } return ende; };
  for (const r of g.regeln) {
    let von = 'n' + r.links[0].s;
    const t = r.rechts.filter((s) => !s.nt), nt = r.rechts.find((s) => s.nt);
    if (!r.rechts.length) { a.zustaende.find((z) => z.id === von).end = true; continue; }
    if (!t.length) { fuegeKante(a.kanten, von, 'n' + nt.s, ''); continue; }
    t.forEach((s, i) => {
      const nach = i < t.length - 1 ? `h${h++}` : nt ? 'n' + nt.s : e();
      if (i < t.length - 1) a.zustaende.push({ id: nach, name: `Z${h}`, x: 0, y: 0, start: false, end: false });
      fuegeKante(a.kanten, von, nach, s.s);
      von = nach;
    });
  }
  return anordnen(a);
}

/** Endlicher Automat → rechtslineare Grammatik */
export function automatZuGrammatik(a) {
  const u = uebergaenge(a), start = startVon(a);
  // Zustände ohne Weg zu einem Endzustand (Fangzustand) bekommen kein Nichtterminal.
  const lebt = new Set(a.zustaende.filter((z) => z.end).map((z) => z.id));
  for (let n = -1; n !== lebt.size;) { n = lebt.size; for (const x of u) if (lebt.has(x.nach)) lebt.add(x.von); }
  if (!start || !lebt.has(start.id)) throw new Error('Vom Startzustand ist kein Endzustand erreichbar, die Sprache ist leer. Dafür gibt es keine Grammatik.');
  const eingaben = new Set(u.map((x) => x.l)), buchst = ['S', ...[...'ABCDEFGHIJKLMNOPQRTUVWXYZ'].filter((c) => !eingaben.has(c))]; // keine Zeichen des Alphabets als Namen
  const m = new Map(), ord = [start, ...a.zustaende.filter((z) => z !== start && lebt.has(z.id))];
  ord.forEach((z, i) => m.set(z.id, buchst[i] ?? `Z${i}`));
  const zeilen = ord.map((z) => { const r = u.filter((x) => x.von === z.id && lebt.has(x.nach)).map((x) => (x.l && zitiert(x.l)) + m.get(x.nach)); if (z.end) r.push(EPS); return `${m.get(z.id)} -> ${r.join(' | ')}`; });
  return { text: zeilen.join('\n'), zuordnung: ord.map((z) => `${z.name} ≙ ${m.get(z.id)}`) };
}

/** Kontextfreie Grammatik → Kellerautomat (raten und vergleichen). */
export function grammatikZuKeller(g) {
  const grund = grammatikGrund(g);
  if (grund) throw new Error(grund);
  if (chomsky(g).typ < 2) throw new Error(`Das geht nur mit einer kontextfreien Grammatik. ${chomsky(g).grund}`);
  if (g.nt.some((n) => n.length > 1)) throw new Error('Dafür müssen alle Nichtterminale aus einem Buchstaben bestehen.');
  const schlecht = g.t.find((c) => /[,;:|→\s]/.test(c));
  if (schlecht) throw new Error(`Das Zeichen „${schlecht}“ bedeutet in den Übergängen eines Kellerautomaten etwas anderes. Ersetze es in der Grammatik durch ein anderes Zeichen.`);
  const boden = [...'#$&§'].find((c) => !g.t.includes(c) && !g.nt.includes(c)) ?? '#';
  // Auf dem Keller liegen Terminale und Nichtterminale nebeneinander: Gleichnamige Nichtterminale heißen dort anders.
  const belegt = new Set([...g.nt, ...g.t]), neu = new Map();
  for (const n of g.nt) if (g.t.includes(n)) { const c = [...'XYZWVUTRQPNMLKJHGFEDCBAΓΔΘΛΞΠΣΦΨΩ'].find((x) => !belegt.has(x)); belegt.add(c); neu.set(n, c); }
  const im = (s) => (s.nt ? neu.get(s.s) ?? s.s : s.s);
  const m = [...g.regeln.map((r) => `ε,${im(r.links[0])}:${r.rechts.map(im).join('') || EPS}`), ...g.t.map((t) => `${t},${t}:ε`)];
  const hinweis = neu.size ? `Im Keller heißt ${[...neu].map(([a, b]) => `das Nichtterminal ${a} jetzt ${b}`).join(', ')}, damit es nicht mit dem Zeichen verwechselt wird.` : '';
  return { typ: 'NKA', boden, akz: 'end', wort: '', hinweis, zustaende: [
    { id: 'z0', name: 'q0', x: 110, y: 160, start: true, end: false }, { id: 'z1', name: 'q1', x: 330, y: 160, start: false, end: false }, { id: 'z2', name: 'q2', x: 550, y: 160, start: false, end: true }],
  kanten: [{ von: 'z0', nach: 'z1', text: `ε,${boden}:${neu.get(g.start) ?? g.start}${boden}` }, { von: 'z1', nach: 'z1', text: m.join('; ') }, { von: 'z1', nach: 'z2', text: `ε,${boden}:${boden}` }] };
}

/** Chomsky-Normalform (für Grammatiken mit einbuchstabigen Nichtterminalen). Liefert die Zwischenschritte. */
export function cnf(g) {
  const grund = grammatikGrund(g);
  if (grund) throw new Error(grund);
  if (chomsky(g).typ < 2) throw new Error(`Die Chomsky-Normalform gibt es nur für kontextfreie Grammatiken. ${chomsky(g).grund}`);
  let R = g.regeln.map((r) => [r.links[0].s, r.rechts.map((s) => ({ ...s }))]);
  const nt = new Set(g.nt), schritte = [];
  let start = g.start;
  const uniq = (l) => { const da = new Set(); return l.filter(([a, b]) => { const k = a + '>' + b.map((s) => (s.nt ? '<' : '"') + s.s).join('\u0001'); return !da.has(k) && da.add(k); }); };
  const text = () => { const o = new Map(); for (const [a, b] of R) { if (!o.has(a)) o.set(a, []); o.get(a).push(symbole(b)); } return [...o].sort((x, y) => (y[0] === start) - (x[0] === start)).map(([a, l]) => `${a} -> ${l.join(' | ')}`).join('\n'); };
  const frei = (p) => { let i = 1; while (nt.has(p + i)) i++; nt.add(p + i); return p + i; };
  // 1. ε-Regeln
  const leer = new Set();
  const faellt = (s) => s.nt && leer.has(s.s); // ein Terminal "A" ist nie leer
  for (let n = -1; n !== leer.size;) { n = leer.size; for (const [a, b] of R) if (b.every(faellt)) leer.add(a); }
  const mitEps = leer.has(start);
  if (leer.size) {
    const neu = [];
    for (const [a, b] of R) { const varianten = b.reduce((l, s) => l.flatMap((v) => (faellt(s) ? [[...v, s], v] : [[...v, s]])), [[]]); for (const v of varianten) if (v.length) neu.push([a, v]); }
    R = uniq(neu);
    if (mitEps) { const s0 = frei('S'); R.unshift([s0, [{ s: start, nt: true }]], [s0, []]); start = s0; }
    schritte.push({ titel: 'ε-Regeln entfernt', text: text() });
  }
  // 2. Kettenregeln
  if (R.some(([, b]) => b.length === 1 && b[0].nt)) {
    const neu = [];
    for (const a of new Set(R.map((r) => r[0]))) {
      const h = new Set([a]), q = [a];
      while (q.length) { const x = q.pop(); for (const [l, b] of R) if (l === x && b.length === 1 && b[0].nt && !h.has(b[0].s)) { h.add(b[0].s); q.push(b[0].s); } }
      for (const x of h) for (const [l, b] of R) if (l === x && !(b.length === 1 && b[0].nt) && (b.length || a === start)) neu.push([a, b]);
    }
    R = uniq(neu);
    schritte.push({ titel: 'Kettenregeln ersetzt', text: text() });
  }
  // 3. Terminale in langen Regeln
  const fuer = new Map(), dazu = [];
  R = R.map(([a, b]) => [a, b.length < 2 ? b : b.map((s) => { if (s.nt) return s; if (!fuer.has(s.s)) { const n = frei('T'); fuer.set(s.s, n); dazu.push([n, [s]]); } return { s: fuer.get(s.s), nt: true }; })]);
  if (dazu.length) { R.push(...dazu); schritte.push({ titel: 'Terminale in langen Regeln ersetzt', text: text() }); }
  // 4. Lange Regeln
  if (R.some(([, b]) => b.length > 2)) {
    const neu = [], rest = new Map();
    for (let [a, b] of R) {
      while (b.length > 2) { const k = b.slice(1).map((s) => s.s).join(' '), da = rest.has(k); if (!da) rest.set(k, frei('H')); const n = rest.get(k); neu.push([a, [b[0], { s: n, nt: true }]]); if (da) { b = null; break; } a = n; b = b.slice(1); }
      if (b) neu.push([a, b]);
    }
    R = uniq(neu);
    schritte.push({ titel: 'Lange Regeln zerlegt', text: text() });
  }
  return { text: text(), schritte };
}

// ---------------------------------------------------------------- Austausch und Prüfen

/** Automat aus einer FLACI-Exportdatei (.json) */
export function ausFlaci(j) {
  const f = j.automaton ?? j, typ = String(j.type ?? j.Type ?? 'NEA').toUpperCase();
  if (!TYPEN[typ]) throw new Error(`Den Automatentyp „${typ}“ kenne ich nicht.`);
  // Eine halbe Datei nicht halb übernehmen: Jeder Zustand braucht eine Nummer, jeder Übergang zwei vorhandene Zustände.
  const liste = (x) => x === undefined || Array.isArray(x), ids = new Set((Array.isArray(f.States) ? f.States : []).map((z) => String(z?.ID)));
  if (!Array.isArray(f.States) || !f.States.every((z) => z && z.ID !== undefined && liste(z.Transitions) && (z.Transitions ?? []).every((t) => t && ids.has(String(t.Source)) && ids.has(String(t.Target)) && liste(t.Labels))))
    throw new Error('Die FLACI-Datei ist unvollständig oder beschädigt. Exportiere sie dort noch einmal.');
  const wahr = (x) => x === true || x === 'true';
  const e = (s) => (s === undefined || s === null || s === '' ? EPS : s), band = (c) => (!c || c === (f.StackAlphabet?.[0] ?? '$') ? LEER : bandZeichen(c)); // leeres Feld: erstes Zeichen des Bandalphabets
  const a = { typ, zustaende: [], kanten: [], boden: f.StackAlphabet?.[0] ?? '$', akz: 'end', wort: (f.simulationInput ?? []).join('') };
  for (const z of f.States ?? []) {
    a.zustaende.push({ id: 'f' + z.ID, name: String(z.Name ?? 'q' + z.ID), x: +z.x || 100, y: +z.y || 100, start: wahr(z.Start), end: wahr(z.Final), aus: Array.isArray(z.Output) ? z.Output.join('') : z.Output ?? '' });
    for (const t of z.Transitions ?? []) {
      const text = (t.Labels ?? []).map((l) => {
        // Komma, Semikolon und Leerzeichen sind als Zeichen nur in Anführungszeichen von den Trennern zu unterscheiden.
        const q = (x) => (typ === 'DEA' || typ === 'NEA' || typ === 'MOORE' ? inLabel(e(x)) : e(x));
        if (!Array.isArray(l)) return q(l);
        if (typ === 'DKA' || typ === 'NKA') return `${q(l[1])},${q(l[0])}:${e(Array.isArray(l[2]) ? l[2].join('') : l[2])}`;
        if (typ === 'TM') return `${band(l[0])}:${band(l[1])},${l[2] ?? 'N'}`;
        return `${q(l[0])}:${q(l[1])}`;
      }).join(['DEA', 'NEA', 'MOORE'].includes(typ) ? ', ' : '; ');
      a.kanten.push({ von: 'f' + t.Source, nach: 'f' + t.Target, text });
    }
  }
  return a;
}

/** Automat im Dateiformat von FLACI: dort hochladbar über „Automat importieren“ */
export function alsFlaci(a, name = 'Automat') {
  const nr = new Map(a.zustaende.map((z, i) => [z.id, i + 1])), eins = new Set(), zwei = new Set(), keller = ['DKA', 'NKA'].includes(a.typ), M = a.kanten.flatMap((k) => marken(a.typ, k.text)).filter((m) => !m.fehler), leer = ['$', '_', '#', '&'].find((c) => !M.some((m) => m.l === c || m.s === c)), e = (c) => (c === LEER ? leer : c); if (keller) zwei.add(a.boden || '#'); if (a.typ === 'TM') zwei.add(leer);
  const label = (m) => { if (keller) { if (m.l) eins.add(m.l); if (m.k) zwei.add(m.k); for (const c of m.s) zwei.add(c); return [m.k, m.l, [...m.s]]; } if (a.typ === 'TM') { for (const c of [m.l, m.s]) if (c !== LEER) eins.add(c); return [e(m.l), e(m.s), m.r]; } if (m.l) eins.add(m.l); if (a.typ === 'MEALY') { if (m.aus) zwei.add(m.aus); return [m.l, m.aus]; } return m.l; };
  const States = a.zustaende.map((z) => { if (a.typ === 'MOORE' && z.aus) zwei.add(z.aus); return { ID: nr.get(z.id), Name: z.name, x: Math.round(z.x), y: Math.round(z.y), Final: !!z.end, Radius: 30, Transitions: a.kanten.filter((k) => k.von === z.id).map((k) => ({ Source: nr.get(k.von), Target: nr.get(k.nach), x: k.von === k.nach ? 0 : a.kanten.some((q) => q.von === k.nach && q.nach === k.von) ? 25 : 0, y: k.von === k.nach ? -150 : 0, Labels: marken(a.typ, k.text).filter((m) => !m.fehler).map(label) })), Start: !!z.start, ...(a.typ === 'MOORE' ? { Output: z.aus ?? '' } : {}) }; });
  const teilweise = ['DEA', 'MOORE', 'MEALY'].includes(a.typ) && a.zustaende.some((z) => new Set(a.kanten.filter((k) => k.von === z.id).flatMap((k) => marken(a.typ, k.text).map((m) => m.l))).size < eins.size);
  return { name, description: '', type: a.typ, automaton: { acceptCache: [], simulationInput: [...wortAus(a.wort)], Alphabet: [...eins].sort(), StackAlphabet: [...zwei, ...(a.typ === 'TM' ? [...eins].sort() : [])], States, ...(teilweise ? { allowPartial: true } : {}) } };
}
/** Grammatik von FLACI: der Text steht im Feld text */
export function grammatikAusFlaci(j) {
  const z = j.text.replace(/\r\n/g, '\n').split('\n'), links = (t) => t.match(/^\s*(\S+)\s*->/)?.[1], nt = new Set(z.map(links).filter(Boolean)), passt = (n) => /^[A-ZÄÖÜ][0-9]*$|^[A-ZÄÖÜ][a-zäöüß][\p{L}\d_-]+$/u.test(n), N = (n) => (passt(n) ? n : `<${n.replace(/[<>]/g, '')}>`);
  const voll = (t) => t.replace(/(\S)\s*\.\.\.?\s*(\S)(?=\s|$)/gu, (m, a, b) => { const l = []; for (let c = a.codePointAt(0); c <= b.codePointAt(0) && l.length < 200; c++) l.push(String.fromCodePoint(c)); return l.length ? l.join(' | ') : m; });
  const T = (w) => (w === '|' ? w : w === 'EPSILON' || w === EPS ? EPS : nt.has(w) ? N(w) : /[A-ZÄÖÜ<>'#|→]/.test(w) ? `"${w}"` : w);
  return z.map((t) => { const l = links(t), r = voll(l ? t.slice(t.indexOf('->') + 2) : t).trim().split(/\s+/).filter(Boolean).map(T).join(' '); return l ? `${N(l)} -> ${r}` : r && '  ' + r; }).join('\n').trim() + '\n';
}
export function grammatikFlaci(text, name = 'Grammatik') {
  const g = lieseGrammatik(text), regeln = new Map(), n = (s) => (s.nt ? s.s.replace(/[<>\s]/g, '') : s.s); for (const r of g.regeln) { const l = r.links.map(n).join(' '); regeln.set(l, [...(regeln.get(l) ?? []), r.rechts.map(n).join(' ') || 'EPSILON']); }
  return { name, description: '', language: '', grammar: {}, text: [...regeln].map(([l, r]) => `${l} -> ${r.join(' | ')}`).join('\n') };
}

const wortliste = (s) => s.split(/[,;\s]+/).filter(Boolean).map((w) => epsAus(w));

/** Warum kann der gezeichnete Automat (noch) nicht mit einem Ausdruck oder einem anderen verglichen werden? */
export function nichtVergleichbar(a) {
  if (!['DEA', 'NEA'].includes(a.typ)) return `Vergleichen geht nur mit DEA oder NEA, eingestellt ist ${a.typ}.`;
  if (!a.zustaende.length) return 'Zeichne zuerst im Bereich „Automat“ einen DEA oder NEA.';
  if (!startVon(a)) return `Dein ${a.typ} hat noch keinen Startzustand. Tippe im Bereich „Automat“ einen Zustand an und setze den Haken bei „Start“.`;
  const f = kantenFehler(a)[0];
  return f ? `Behebe zuerst im Bereich „Automat“: ${f.text}` : null;
}

/** Angaben aus einem Prüfblock gegen den Stand der App halten. */
export function pruefe(stand, spec) {
  const out = [], bereich = spec.bereich ?? 'automat';
  const a = stand.automat;
  const sag = (ok, text, mehr) => out.push({ ok, text, ...mehr });
  let test, merke = () => {};
  if (bereich === 'grammatik') {
    const g = lieseGrammatik(stand.grammatik ?? '');
    const wo = (x) => ({ stelle: { bereich: 'grammatik', zeile: x.zeile } });
    const hart = g.fehler.filter((x) => !x.hinweis);
    // Was nicht gelesen werden kann, wird nicht weggelassen: erst beheben, dann prüfen.
    if (hart.length) return hart.map((x) => ({ ok: false, text: x.text, ...wo(x) }));
    if (!g.regeln.length) return [{ ok: false, text: 'Es gibt noch keine Produktionsregeln. Schreibe sie im Bereich „Grammatik“ in das Feld „Produktionsregeln“.' }];
    test = (w) => erzeugt(g, w);
    merke = () => { const falsch = out.some((x) => !x.ok); for (const x of g.fehler) if (x.wichtig || falsch) sag(true, x.text, { art: 'hinweis', ...wo(x) }); };
    if (spec.typ) { const c = chomsky(g); sag(String(c.typ) === spec.typ.trim(), `Die Grammatik ist vom Typ ${c.typ}${String(c.typ) === spec.typ.trim() ? '' : `, verlangt ist Typ ${spec.typ}`}.`); }
  } else if (bereich === 'regex') {
    const r = stand.regex ?? '';
    if (!r.trim()) return [{ ok: false, text: KEIN_AUSDRUCK }];
    let n;
    try { n = regexZuNea(r); } catch (e) { return [{ ok: false, text: e.message, ...(e.stelle !== undefined && { stelle: { bereich: 'regex', stelle: e.stelle } }) }]; }
    test = (w) => akzeptiert(n, w);
    merke = () => { if (out.some((x) => !x.ok)) for (const text of regexHinweise(r, [...wortliste(spec.akzeptiert ?? ''), ...wortliste(spec.abgelehnt ?? '')])) sag(true, text, { art: 'hinweis' }); };
    if (spec.aequivalent) gleich(n);
  } else {
    if (!a.zustaende.length) return [{ ok: false, text: 'Es gibt noch keinen Zustand.' }];
    const f = pruefeAufbau(a).filter((x) => x.art === 'fehler');
    if (f.length) return f.map((x) => ({ ok: false, text: x.text, ...((x.k || x.z) && { stelle: { bereich: 'automat', k: x.k, z: x.z } }) }));
    test = (w) => akzeptiert(a, w);
    if (spec.typ) { const erlaubt = spec.typ.split('|').map((x) => x.trim()), ok = erlaubt.includes(a.typ); sag(ok, ok ? `Typ ${a.typ}.` : `Verlangt ist ein ${erlaubt.join(' oder ')}, eingestellt ist ${a.typ}.`); }
    if (spec.zustaende) { const n = +spec.zustaende.replace(/\D/g, ''); sag(a.zustaende.length <= n, `${a.zustaende.length} Zustände (höchstens ${n}).`); }
    if (spec.vollstaendig) {
      // Das Alphabet steht in der Aufgabe: Sonst wäre ein Automat ganz ohne Übergänge vollständig.
      const zeichen = [...wortliste(spec.akzeptiert ?? ''), ...wortliste(spec.abgelehnt ?? '')].flatMap((w) => [...w]).concat(spec.aequivalent ? alphabet(regexZuNea(spec.aequivalent)) : []);
      const v = vervollstaendige(a, zeichen).ergaenzt; sag(!v, v ? `${v === 1 ? 'Ein Übergang fehlt' : `${v} Übergänge fehlen`} noch.` : 'Der Automat ist vollständig.');
    }
    if (spec.aequivalent) gleich(a);
    for (const teil of (spec.ausgabe ?? '').split(/[,;]/).filter((x) => x.includes('='))) {
      const [w, soll] = teil.split('=').map((x) => epsAus(x.trim())), r = simuliere(a, w), ist = r.ausgabe ?? '';
      const ab = ['MEALY', 'MOORE'].includes(a.typ) && !r.ok; // abgebrochen: Die Ausgabe davor zählt nicht als Lösung
      sag(ist === soll && !ab, ab ? `Eingabe ${zeigeWort(w)}: ${r.grund} Ausgabe bis dahin: ${zeigeWort(ist)}.` : `Eingabe ${zeigeWort(w)}: Ausgabe ${zeigeWort(ist)}${ist === soll ? '' : `, erwartet ${zeigeWort(soll)}`}.`);
    }
  }
  function gleich(x) {
    const v = vergleiche(x, regexZuNea(spec.aequivalent));
    // Steht das Gegenbeispiel unten in der Wortliste, wird es dort schon gemeldet.
    if (!v.gleich && wortliste((v.a ? spec.abgelehnt : spec.akzeptiert) ?? '').includes(v.wort)) return;
    sag(v.gleich, v.gleich ? 'Beschreibt genau die gesuchte Sprache.' : `Das Wort ${zeigeWort(v.wort)} wird ${v.a ? 'akzeptiert, gehört aber nicht zur Sprache' : 'abgelehnt, gehört aber zur Sprache'}.`);
  }
  for (const w of wortliste(spec.akzeptiert ?? '')) { const r = test(w); sag(r, `${zeigeWort(w)} wird ${r ? 'akzeptiert' : 'abgelehnt, muss aber akzeptiert werden'}.`); }
  for (const w of wortliste(spec.abgelehnt ?? '')) { const r = test(w); sag(!r, `${zeigeWort(w)} wird ${r ? 'akzeptiert, muss aber abgelehnt werden' : 'abgelehnt'}.`); }
  merke();
  return out;
}
