const zeilen = (t) => t.trim().split(/\s+/), bild = (t, tiefe = 1) => { const l = zeilen(t); return { b: l[0].length, h: l.length, tiefe, pixel: l.join('') }; };
export const BEISPIELE = [
  { titel: 'Umrechnen: 90 als Binärzahl', stand: { offen: 'umrechnen', umrechnen: { text: '90', von: 10, nach: 2 } } },
  { titel: 'Umrechnen: hexadezimal ADA', stand: { offen: 'umrechnen', umrechnen: { text: 'ADA', von: 16, nach: 2 } } },
  { titel: 'Zweierkomplement: −3 mit 4 Bit', stand: { offen: 'komplement', komplement: { zahl: '-3', bits: 4 } } },
  { titel: 'Festkommazahl: 10 Cent', stand: { offen: 'fest', fest: { zahl: '0,1', ganz: 4, nach: 8 } } },
  { titel: 'Gleitkommazahl: −6,5', stand: { offen: 'gleit', gleit: { zahl: '-6,5', art: 16 } } },
  { titel: 'Addieren mit Überlauf', stand: { offen: 'rechnen', rechnen: { a: '01100100', b: '00110010', op: '+', bits: 8 } } },
  { titel: 'Multiplizieren', stand: { offen: 'rechnen', rechnen: { a: '1101', b: '101', op: '*', bits: 8 } } },
  { titel: 'Zeichen: Grüße für 5 €', stand: { offen: 'zeichen', zeichen: { text: 'Grüße 5 €', richtung: 'text', codes: '', als: 16 } } },
  { titel: 'Zeichen: Was steht da?', stand: { offen: 'zeichen', zeichen: { text: '', richtung: 'codes', codes: '01001000 01100001 01101100 01101100 01101111', als: 2 } } },
  { titel: 'Pixelbild: Pilz', stand: { offen: 'bild', bild: bild('33344444333 33447444433 34444447443 44744444444 44444474444 33336663333 33336663333 33336663333 22226662222 22222222222', 3) } },
  { titel: 'Pixelbild: Schlüssel', stand: { offen: 'bild', bild: bild('00000000000000 00111100000000 01100110000000 01000011111110 01000011111110 01100110001010 00111100001010 00000000000000') } },
  { titel: 'Einheiten: Wie viel passt auf 1 TB?', stand: { offen: 'einheiten', einheiten: { wert: '1', von: 'TB', nach: 'GiB' } } },
  { titel: 'Dateigröße: ein Foto', stand: { offen: 'groesse', groesse: { art: 'bild', b: '4000', h: '3000', tiefe: '24' } } },
  { titel: 'Dateigröße: drei Minuten Musik', stand: { offen: 'groesse', groesse: { art: 'ton' } } },
];
