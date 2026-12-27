import { voll, rechne, TITEL } from './modell.js';
export const endungen = [];
export function formate(s0) { const s = voll(s0), r = rechne(s.offen, s[s.offen]), t = r.klar ?? r.ergebnis; return t ? [{ titel: 'Nur das Ergebnis als Text', endung: 'txt', name: TITEL[s.offen], mach: () => t + '\n' }] : []; }
export async function lies() { return null; }
export const kennt = (j) => (j?.offen && j.caesar && j.rsa ? j : null);
