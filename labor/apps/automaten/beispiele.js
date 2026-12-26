const z = (id, name, x, y, art = '', aus = '') => ({ id, name, x, y, start: art.includes('s'), end: art.includes('e'), aus });
const k = (von, nach, text) => ({ von, nach, text });
export const BEISPIELE = [
  { titel: 'DEA: Wörter mit „ab“ am Ende', stand: { bereich: 'automat', automat: { typ: 'DEA', boden: '#', akz: 'end', wort: 'abaab', zustaende: [z('a', 'q0', 140, 170, 's'), z('b', 'q1', 330, 170), z('c', 'q2', 520, 170, 'e')], kanten: [k('a', 'a', 'b'), k('a', 'b', 'a'), k('b', 'b', 'a'), k('b', 'c', 'b'), k('c', 'b', 'a'), k('c', 'a', 'b')] } } },
  { titel: 'NEA: drittletztes Zeichen ist a', stand: { bereich: 'automat', automat: { typ: 'NEA', boden: '#', akz: 'end', wort: 'babb', zustaende: [z('a', 'q0', 120, 170, 's'), z('b', 'q1', 280, 170), z('c', 'q2', 440, 170), z('d', 'q3', 600, 170, 'e')], kanten: [k('a', 'a', 'a, b'), k('a', 'b', 'a'), k('b', 'c', 'a, b'), k('c', 'd', 'a, b')] } } },
  { titel: 'Kellerautomat: aⁿbⁿ', stand: { bereich: 'automat', automat: { typ: 'DKA', boden: '#', akz: 'end', wort: 'aaabbb', zustaende: [z('a', 'q0', 140, 170, 's'), z('b', 'q1', 340, 170), z('c', 'q2', 540, 170, 'e')], kanten: [k('a', 'a', 'a,#:A#; a,A:AA'), k('a', 'b', 'b,A:ε'), k('b', 'b', 'b,A:ε'), k('b', 'c', 'ε,#:#')] } } },
  { titel: 'Turingmaschine: Dualzahl plus 1', stand: { bereich: 'automat', automat: { typ: 'TM', boden: '#', akz: 'end', wort: '1011', zustaende: [z('a', 'rechts', 140, 170, 's'), z('b', 'plus1', 350, 170), z('c', 'fertig', 560, 170, 'e')], kanten: [k('a', 'a', '0:0,R; 1:1,R'), k('a', 'b', '□:□,L'), k('b', 'b', '1:0,L'), k('b', 'c', '0:1,N; □:1,N')] } } },
  { titel: 'Mealy: Getränkeautomat', stand: { bereich: 'automat', automat: { typ: 'MEALY', boden: '#', akz: 'end', wort: '1212', zustaende: [z('a', '0 €', 160, 170, 's'), z('b', '1 €', 400, 170)], kanten: [k('a', 'b', '1:-'), k('a', 'a', '2:G'), k('b', 'a', '1:G; 2:GR')] } } },
  { titel: 'Grammatik: Rechenausdrücke', stand: { bereich: 'grammatik', gwort: '(a+a)*a', grammatik: 'E -> E+T | T\nT -> T*F | F\nF -> (E) | a' } },
  { titel: 'Regulärer Ausdruck: Uhrzeit', stand: { bereich: 'regex', regex: '([01][0-9]|2[0-3]):[0-5][0-9]', rworte: '07:45\n24:00\n9:30' } },
];
