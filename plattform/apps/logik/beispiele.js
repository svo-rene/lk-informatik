import { ausFormeln } from './modell.js';
const t = (id, art, x, y, mehr = {}) => ({ id, art, x, y, ...mehr }), d = (a, i, b, j) => ({ von: [a, i], nach: [b, j] });
const zaehler = () => {
  const s = { teile: [t('c', 'takt', 40, 60, { name: 'Takt' }), t('e', 'eins', 60, 160)], draehte: [], module: {} };
  for (let i = 0; i < 4; i++) {
    s.teile.push(t('f' + i, 't', 170 + i * 150, 60, i ? { inv: [false, true] } : {}));
    s.draehte.push(d('e', 0, 'f' + i, 0), d(i ? 'f' + (i - 1) : 'c', 0, 'f' + i, 1));
  }
  s.teile.push(t('a', 'anzeige', 790, 170));
  for (let i = 0; i < 4; i++) s.draehte.push(d('f' + i, 0, 'a', 3 - i));
  return s;
};
export const BEISPIELE = [
  { titel: 'Halbaddierer', stand: () => { const s = ausFormeln('S = A ⊕ B; Ü = A ∧ B'); s.teile.find((x) => x.name === 'A').an = true; return s; } },
  { titel: 'Volladdierer aus Gattern', stand: () => ausFormeln('S = A ⊕ B ⊕ C; Ü = (A ∧ B) ∨ ((A ⊕ B) ∧ C)') },
  { titel: '7-Segment-Anzeige', stand: () => ({ teile: [...'DCBA'].map((n, i) => t('s' + i, 'schalter', 60, 60 + i * 60, { name: n, an: i === 1 })).concat([t('k', 'dek', 220, 90), t('g', 'segment', 400, 90)]), draehte: [0, 1, 2, 3].map((i) => d('s' + i, 0, 'k', i)).concat([0, 1, 2, 3, 4, 5, 6].map((i) => d('k', i, 'g', i))), module: {} }) },
  { titel: 'RS-Flipflop aus NOR', stand: () => ({ teile: [t('r', 'taster', 60, 60, { name: 'R' }), t('s', 'taster', 60, 180, { name: 'S' }), t('a', 'nor', 220, 60, { n: 2 }), t('b', 'nor', 220, 170, { n: 2 }), t('q', 'led', 380, 65, { name: 'Q' }), t('p', 'led', 380, 175, { name: 'nicht Q', farbe: 'gruen' })], draehte: [d('r', 0, 'a', 0), d('s', 0, 'b', 1), d('a', 0, 'b', 0), d('b', 0, 'a', 1), d('a', 0, 'q', 0), d('b', 0, 'p', 0)], module: {} }) },
  { titel: 'Zähler von 0 bis F', stand: zaehler },
];
