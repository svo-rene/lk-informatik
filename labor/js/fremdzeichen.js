// Zeichen, die wie Tastaturzeichen aussehen (oder gar nicht zu sehen sind), aber andere sind.
// Sie kommen beim Kopieren aus Word, PDF und Webseiten oder von der Autokorrektur am Tablet.
// art: 'unsichtbar' | 'anfuehrung' | 'satz' (Striche, Auslassungspunkte) | 'rechen' (nur auf Wunsch)
// ersatz: was stattdessen hingehört. Der Gravis ` fehlt absichtlich, er ist in JavaScript und SQL richtig.

const LISTE = [
  // [art, ersatz, Name (passt hinter „ein“), Zeichen]
  ['unsichtbar', ' ', 'geschütztes Leerzeichen', '\u00a0\u2007\u202f'],
  ['unsichtbar', ' ', 'besonderes Leerzeichen', '\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2008\u2009\u200a\u205f\u3000'],
  ['unsichtbar', '', 'unsichtbares Zeichen ohne Breite', '\u180e\u200b\u200c\u200d\u2060\ufeff'],
  ['unsichtbar', '', 'unsichtbarer Trennstrich', '\u00ad'],
  ['unsichtbar', '', 'unsichtbares Steuerzeichen', '\u200e\u200f\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069'],
  ['anfuehrung', '"', 'typografisches Anführungszeichen', '„“”‟«»″'],
  ['anfuehrung', "'", 'typografisches Hochkomma', '‚‘’‛‹›′'],
  ['anfuehrung', "'", 'Akzentzeichen', '´'],
  ['satz', '-', 'Gedankenstrich', '‒–—―'],
  ['satz', '-', 'typografisches Minuszeichen', '−'],
  ['satz', '-', 'besonderer Bindestrich', '‐‑'],
  ['satz', '...', 'Auslassungszeichen', '…'],
  ['rechen', '*', 'Malkreuz', '×'],
  ['rechen', '*', 'Malpunkt', '·⋅∙'],
  ['rechen', '/', 'Geteiltzeichen', '÷'],
  ['rechen', '<=', 'Kleiner-gleich-Zeichen', '≤'],
  ['rechen', '>=', 'Größer-gleich-Zeichen', '≥'],
  ['rechen', '!=', 'Ungleich-Zeichen', '≠'],
];
const ZU = new Map();
for (const [art, ersatz, name, zeichen] of LISTE) for (const z of zeichen) ZU.set(z, { art, ersatz, name });
const STANDARD = ['unsichtbar', 'anfuehrung', 'satz'];
const WIE = { '"': '" (Umschalt + 2)', "'": "' (Umschalt + #)", '-': '- (Minus-Taste)', '...': 'drei einzelne Punkte' };
export const codeVon = (z) => 'U+' + z.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');

/** Erstes verdächtiges Zeichen im Text → { stelle, zeichen, code, art, name, ersatz } oder null */
export function findeFremd(text, arten = STANDARD) {
  for (let i = 0; i < text.length; i++) {
    const e = ZU.get(text[i]);
    if (e && arten.includes(e.art)) return { stelle: i, zeichen: text[i], code: codeVon(text[i]), ...e };
  }
  return null;
}
/** Alle verdächtigen Zeichen durch die von der Tastatur ersetzen (Unsichtbares ohne Breite fällt weg) */
export function ersetzeFremd(text, arten = STANDARD) {
  return text.replace(/[^\x00-\x7f]/g, (z) => { const e = ZU.get(z); return e && arten.includes(e.art) ? e.ersatz : z; });
}
/** Zum Fund von findeFremd ein ganzer Satz, ohne Ortsangabe */
export function sagFremd({ zeichen, name, ersatz, art }) {
  if (art === 'unsichtbar') return `Hier steht ein ${name}. Man sieht es nicht, es kommt beim Kopieren aus Word, PDF oder von Webseiten mit. Lösch die Stelle und tippe sie neu.`;
  return `Das Zeichen ${zeichen} ist ein ${name}. Tippe stattdessen ${WIE[ersatz] ?? ersatz}.`;
}
/** Ein einzelnes Zeichen beim Namen nennen, auch wenn man es nicht sieht: „a“, Leerzeichen, geschütztes Leerzeichen */
export function zeichenName(z) {
  if (z === ' ') return 'Leerzeichen';
  if (z === '\t') return 'Tabulator';
  if (z === '\n') return 'Zeilenumbruch';
  const e = ZU.get(z);
  return e?.art === 'unsichtbar' ? e.name : `„${z}“`;
}
