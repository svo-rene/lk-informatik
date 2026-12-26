// Woher die Dateien kommen: vom Server oder aus einer heruntergeladenen Fassung, die alles in sich trägt.
/** Inhalt der heruntergeladenen Fassung: { id, titel, datum, ohne, texte, dateien, dokumente }, auf der Webseite null. */
export const PAKET = globalThis.LABOR_PAKET ?? null;
/** Adresse einer Datei des Labors (Bild, Schrift, WebAssembly) */
export const adresse = (pfad) => (PAKET ? PAKET.dateien[pfad] : new URL('../' + pfad, import.meta.url).href);
/** Textdatei des Labors lesen */
export async function text(pfad) {
  if (PAKET) { if (PAKET.texte[pfad] === undefined) throw new Error('Diese Datei gehört nicht zu dieser Fassung.'); return PAKET.texte[pfad]; }
  const r = await fetch(adresse(pfad)); if (!r.ok) throw new Error('Die Datei wurde nicht gefunden.'); return r.text();
}
