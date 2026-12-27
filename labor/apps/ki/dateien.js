import { voll, alsTabelle, leseTabelle, passeAn, leer, modellFuer, regelText, fehlt } from './modell.js';
export const endungen = [], auch = ['csv', 'txt', 'tsv'];
export const formate = (s0) => { const s = voll(s0); return s.offen === 'bilder' || !s.zeilen.length ? [] : [{ titel: 'Nur die Tabelle', endung: 'csv', name: 'Daten', typ: 'text/csv', mach: () => '\uFEFF' + alsTabelle(s) }, s.offen === 'baum' && !fehlt(s) && { titel: 'Baum als Regeln', endung: 'txt', name: 'Entscheidungsbaum', mach: () => regelText(s, modellFuer(s).wurzel) }].filter(Boolean); };
export async function lies(d, alt) { const b = new Uint8Array(await d.arrayBuffer()); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); } const s = voll(alt ?? leer()); return { stand: passeAn({ ...s, ...leseTabelle(t), offen: s.offen === 'bilder' ? 'daten' : s.offen }) }; }
export const kennt = (j) => (j?.spalten && j.zeilen && j.knn ? j : null);
