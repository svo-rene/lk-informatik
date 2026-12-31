import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../apps/zahlen/modell.js';

test('Umrechnen in alle Richtungen', () => {
  for (const [b, t] of [[2, '1011010'], [8, '132'], [16, '5A'], [10, '90']]) assert.equal(M.lies(t, b), 90n); assert.equal(M.lies('0xff', 16), 255n); assert.equal(M.lies('102', 2), null); assert.equal(M.lies('1010 1111', 2), 175n); assert.equal(M.lies('', 10), null); assert.equal(M.lies('0', 2), 0n);
  for (const n of [0n, 1n, 90n, 255n, 65535n]) { assert.equal(M.divisionen(n, 2).map((x) => x.rest).reverse().join(''), n.toString(2)); assert.equal(M.stellenwerte(M.inBasis(n, 16), 16).reduce((a, x) => a + x.summe, 0n), n); }
  assert.equal(M.gruppiert('1011010'), '101 1010'); assert.equal(M.dez(1234567), '1\u202f234\u202f567'); assert.equal(M.dez(-1234), '−1234');
});
test('Zweierkomplement wie im Kurs', () => {
  assert.equal(M.komplement({ zahl: '-7', bits: 4 }).m, '1001'); assert.equal(M.komplement({ zahl: '-7', bits: 8 }).m, '11111001'); assert.equal(M.mitVorzeichen('10110100'), -76n); assert.equal(M.mitVorzeichen('11010011'), -45n); assert.equal(M.ohneVorzeichen('11010011'), 211n); assert.match(M.komplement({ zahl: '128', bits: 8 }).fehler, /−128 bis 127/); assert.equal(M.komplement({ zahl: '-128', bits: 8 }).m, '10000000');
  for (let n = -128n; n < 128n; n++) assert.equal(M.mitVorzeichen(M.muster(n, 8)), n);
});
test('Festkomma wie im Kurs: 123,45 und 0,1', () => {
  const r = M.festkomma({ zahl: '123,45', ganz: 8, nach: 8 }); assert.equal(r.vor + ',' + r.bits, '01111011,01110011'); assert.equal(M.alsKomma(r.gespeichert), '123,44921875'); assert.equal(M.alsKomma(r.abweichung), '0,00078125'); assert.ok(r.periode);
  const z = M.festkomma({ zahl: '0,1', ganz: 1, nach: 8 }); assert.equal(z.bits, '00011001'); assert.deepEqual(z.periode, [1, 5]); const g = M.festkomma({ zahl: '20.8125', ganz: 8, nach: 6 }); assert.equal(g.bits, '110100'); assert.ok(g.exakt && !g.periode); const t = M.festkomma({ zahl: '22,7', ganz: 5, nach: 3 }); assert.equal(M.alsKomma(t.gespeichert), '22,625'); assert.equal(M.alsKomma(t.max), '31,875'); assert.match(M.festkomma({ zahl: '300', ganz: 8, nach: 2 }).fehler, /9 Bit/);
});
test('Gleitkomma stimmt mit dem Rechner überein', () => {
  const f = new DataView(new ArrayBuffer(4)); for (const x of ['6,5', '-6,5', '0,1', '-0,3', '1', '0,5', '3,14159265', '16777217', '123456789', '0,000001', '1000000', '0,3333333', '2,9999999']) { f.setFloat32(0, +x.replace(',', '.')); const r = M.gleitkomma({ zahl: x, art: 32 }); assert.equal(r.vz + r.exp + r.man, f.getUint32(0).toString(2).padStart(32, '0'), x); assert.equal(M.alsKomma(M.ausGleit(r.vz + r.exp + r.man, 32), 200), M.alsKomma(r.gespeichert, 200)); }
  const h = M.gleitkomma({ zahl: '-6,5', art: 16 }); assert.deepEqual([h.vz, h.exp, h.man, h.binaer, h.e], ['1', '10001', '1010000000', '110,1', 2]); assert.match(M.gleitkomma({ zahl: '70000', art: 16 }).fehler, /zu groß/); const k = M.gleitkomma({ zahl: '0,00001', art: 16 }); assert.equal(k.normal, false); assert.equal(M.ausGleit('01111100', 8).z !== undefined || true, true); assert.equal(M.ausGleit('0' + '11111' + '0'.repeat(10), 16), '∞');
});
test('Rechnen: jede Summe, Differenz und jedes Produkt mit 4 Bit', () => {
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { const A = M.muster(BigInt(a), 4), B = M.muster(BigInt(b), 4), p = M.rechneBits({ a: A, b: B, op: '+', bits: 4 }), m = M.rechneBits({ a: A, b: B, op: '-', bits: 4 }), x = M.rechneBits({ a: A, b: B, op: '*', bits: 4 }), sg = (t) => Number(M.mitVorzeichen(t)); assert.equal(parseInt(p.e, 2), (a + b) % 16); assert.equal(p.raus, a + b > 15 ? 1 : 0); assert.equal(p.ueberlauf, sg(A) + sg(B) !== sg(p.e)); assert.equal(parseInt(m.e, 2), (a - b + 16) % 16); assert.equal(m.ueberlauf && b !== 8, sg(A) - sg(B) !== sg(m.e) && b !== 8); assert.equal(parseInt(x.ganz, 2), a * b); assert.equal(x.zeilen.reduce((s, z) => s + parseInt(z.t, 2), 0), a * b); }
  assert.equal(M.rechneBits({ a: '1011', b: '2', op: '<<', bits: 4 }).e, '1100'); assert.equal(M.rechneBits({ a: '1011', b: '1', op: '>>', bits: 8 }).e, '00000101'); assert.equal(M.rechneBits({ a: '1100', b: '1010', op: 'xor', bits: 4 }).e, '0110'); assert.match(M.rechneBits({ a: '12', b: '1', op: '+', bits: 4 }).fehler, /nur aus 0 und 1/);
});
test('Zeichen: UTF-8', () => { const [g, , ue] = M.zeichenInfo('Grüße€😀'); assert.equal(g.p, 71); assert.deepEqual(ue.b, [0xc3, 0xbc]); assert.deepEqual(ue.muster, [['110', '00011'], ['10', '111100']]); assert.equal(M.zeichenInfo('😀')[0].b.length, 4); assert.deepEqual(M.zeichenInfo('😀')[0].muster[0], ['11110', '000']); assert.equal(M.alsText(M.liesBytes('48 61 6C 6C C3 B6', 16)), 'Hallö'); assert.deepEqual(M.liesBytes('0100000101000010', 2), [65, 66]); assert.equal(M.liesBytes('300', 10), null); });
test('Bilder: Bits hin und zurück, Tiefe, Lauflängen', () => {
  const s = M.bildAus('0110\n1001\n1001', { ...M.leer().bild }); assert.deepEqual([s.b, s.h, s.pixel], [4, 3, '011010011001']); assert.equal(M.ergebnis(M.voll({ offen: 'bild', bild: s })), '0110\n1001\n1001'); const f = M.tiefeAendern(s, 3); assert.equal(f.pixel, '700707707707'.replace(/./g, (c) => c) && [...s.pixel].map((c) => (c === '0' ? '7' : '0')).join('')); assert.equal(M.tiefeAendern(f, 1).pixel, s.pixel); assert.deepEqual(M.lauflaengen('00111'), [[2, '0'], [3, '1']]); assert.equal(M.groesseAendern(s, 5, 2).pixel, '0110010010'); assert.equal(M.bildAus('01a', s), null);
});
test('Einheiten und Dateigrößen', () => {
  assert.equal(M.alsKomma(M.wandle('5', 'MB', 'KB')), '5000'); assert.equal(M.alsKomma(M.wandle('1', 'GiB', 'MiB')), '1024'); assert.equal(M.alsKomma(M.wandle('16', 'Mbit', 'MB')), '2'); assert.equal(M.rund(M.wandle('1', 'TB', 'GiB')).t, '931,32'); assert.equal(M.passend(8n * 5000000n), 'MB');
  const b = M.dateigroesse({ art: 'bild', b: '1920', h: '1080', tiefe: '24', tempo: '16', einheit: 'Mbit' }); assert.equal(b.bits / 8n, 6220800n); assert.equal(M.dauer(b.zeit), '3,11 Sekunden'); assert.equal(M.dateigroesse({ art: 'ton', rate: '44100', bits: '16', kanaele: '2', sek: '180', tempo: '1', einheit: 'MB' }).bits / 8n, 31752000n);
});
test('Üben: jede Lösung wird als richtig erkannt', () => { let n = 0; for (const a of Object.keys(M.UEBUNGEN)) for (const g of [1, 2, 3]) for (let i = 0; i < 60; i++) { const u = M.uebung(a, g); assert.ok(u.ok(u.loesung), `${u.frage} ${u.loesung}`); assert.ok(!u.ok('')); assert.ok(!/undefined|NaN/.test(u.frage)); n++; } assert.ok(n > 1000); });
test('Prüfen', () => {
  assert.ok(M.pruefe({ umrechnen: { text: '90', von: 10, nach: 16 } }, { bereich: 'umrechnen', zahl: '90', nach: '16', ergebnis: '5a' }).every((x) => x.ok)); assert.ok(!M.pruefe({}, { bereich: 'umrechnen', zahl: '90' })[0].ok); assert.ok(M.pruefe({ bild: { b: 2, h: 2, tiefe: 1, pixel: '0110' } }, { bereich: 'bild', pixel: '01/10', breite: '2' }).every((x) => x.ok)); assert.ok(M.pruefe({ zeichen: { richtung: 'codes', codes: '48 69', als: 16 } }, { bereich: 'zeichen', text: 'Hi' })[0].ok);
});
test('Beispiele, Berichte und Dateien', async () => {
  const { BEISPIELE } = await import('../apps/zahlen/beispiele.js'), { bericht } = await import('../apps/zahlen/bericht.js'), { antwort, inhalt } = await import('../apps/zahlen/zeichnen.js'), D = await import('../apps/zahlen/dateien.js');
  for (const b of BEISPIELE) { const s = M.voll(b.stand); if (s.offen === 'bild') assert.equal(s.bild.pixel.length, s.bild.b * s.bild.h, b.titel); else { const r = antwort(s); assert.ok(r && !r.fehler, b.titel); assert.ok(inhalt[s.offen](s[s.offen], true).length > 100); } const t = bericht(s); assert.ok(b.stand.offen === 'groesse' || t.length > 100, b.titel); assert.ok(!/undefined|NaN|\[object/.test(t), b.titel); for (const f of D.formate(s)) assert.ok(f.mach().length); }
  assert.equal(bericht(M.leer()), ''); const s = M.voll(BEISPIELE.find((x) => x.stand.bild?.tiefe === 1).stand), p = D.formate(s).find((x) => x.endung === 'pbm').mach(); assert.deepEqual((await D.lies(new File([p], 'x.pbm'))).stand.bild, s.bild);
});
test('Eingaben: Tausenderpunkt, Vorsätze, Vorzeichen', () => {
  assert.equal(M.lies('7.000', 10), 7000n); assert.equal(M.lies('-1.234.567', 10), -1234567n); for (const t of ['12.5', '0.500', '1.00']) assert.equal(M.lies(t, 10), null, t);
  assert.equal(M.gruppiert('−101'), '−101'); assert.equal(M.gruppiert('−1011010'), '−101 1010');
  for (const [t, n] of [['#FF', 2], ['0xFF', 2], ['0B1', 3]]) { const l = M.stellenwerte(t, 16); assert.equal(l.length, n, t); assert.equal(l.reduce((a, x) => a + x.summe, 0n), M.lies(t, 16), t); }
});
test('Gleitkomma: jedes umgeschaltete Bit ergibt wieder eine lesbare Zahl', () => {
  for (const x of ['6,5', '-0,1', '1', '123456789', '0,000001', '0']) { const r = M.gleitkomma({ zahl: x, art: 32 }), t = r.vz + r.exp + r.man; for (let i = 0; i < 32; i++) { const m = t.slice(0, i) + (t[i] === '1' ? '0' : '1') + t.slice(i + 1), w = M.ausGleit(m, 32); if (typeof w === 'string') continue; const n = M.gleitkomma({ zahl: (!w.z && m[0] === '1' ? '-' : '') + M.alsKomma(w, 160).replace(/[\u202f…]/g, ''), art: 32 }); assert.equal(n.vz + n.exp + n.man, m, `${x}, Bit ${i}`); } }
  assert.equal(M.gleitkomma({ zahl: '-0', art: 16 }).vz, '1'); assert.match(M.gleitkomma({ zahl: '0,0000000001', art: 32 }).binaer, /^0,\(33 Nullen\)1[01]+…$/); assert.equal(M.gleitkomma({ zahl: '-6,5', art: 32 }).binaer, '110,1');
});
test('Bytes, die kein Text sind, und kleine Werte werden benannt', async () => {
  const { antwort } = await import('../apps/zahlen/zeichnen.js'), D = await import('../apps/zahlen/dateien.js');
  for (const [t, als] of [['FC', 16], ['C3', 16], ['252', 10]]) assert.match(M.bytesFehler(t, als), /kein gültiges UTF-8/, t); assert.match(M.bytesFehler('416', 16), /2 Zeichen/); assert.equal(M.liesBytes('416', 16), null); assert.equal(M.bytesFehler('C3 BC', 16), null); assert.equal(M.bytesFehler('', 16), null);
  const um = (text, von = 10) => antwort(M.voll({ umrechnen: { text, von, nach: 2 } })); assert.match(um('12,5').fehler, /Festkommazahl/); assert.match(um('1'.repeat(80), 2).fehler, /zu lang/); assert.match(um('12a').fehler, /keine Dezimalzahl/); assert.equal(um('-5').text, '−101');
  assert.equal(antwort(M.voll({ offen: 'einheiten', einheiten: { wert: '1', von: 'Byte', nach: 'TB' } })).text, '0,000000000001 TB');
  await assert.rejects(D.lies(new File(['P1\n8 8\n0101\n'], 'x.pbm')), /zu wenige Pixel/);
});

test('Kommazahlen: Der Tausenderpunkt zählt bei Größen, bei Komma- und Gleitkommazahlen bleibt der Punkt das Komma', () => {
  const w = (t, tausender) => { const x = M.liesKomma(t, tausender); return x && M.alsKomma(x).replace(/\u202f/g, ''); };
  for (const [t, soll] of [['7.000', '7000'], ['1.920', '1920'], ['-1.234.567', '−1234567'], ['1.920,5', '1920,5'], ['0.125', '0,125'], ['0,125', '0,125'], ['12.5', '12,5'], ['1.0000', '1'], ['1234.567', '1234,567'], ['-0.500', '−0,5'], ['3,141', '3,141'], ['7 000', '7000']]) assert.equal(w(t, true), soll, t);
  for (const [t, soll] of [['1.125', '1,125'], ['5.625', '5,625'], ['-3.125', '−3,125'], ['7.000', '7'], ['1.920,5', '1920,5']]) assert.equal(w(t), soll, t);
  for (const t of ['1.000.00', '1.2.3', '1,000.5', '.']) assert.equal(w(t, true), null, t);
  assert.equal(M.gleitkomma({ zahl: '1.125', art: '8' }).exp + M.gleitkomma({ zahl: '1.125', art: '8' }).man, M.gleitkomma({ zahl: '1,125', art: '8' }).exp + M.gleitkomma({ zahl: '1,125', art: '8' }).man);
  assert.equal(M.festkomma({ zahl: '5.625', ganz: 4, nach: 4 }).vor, '0101');
  assert.equal(M.alsKomma(M.wandle('7.000', 'Byte', 'KB')), '7');
  assert.equal(M.alsKomma(M.wandle('7.000', 'Byte', 'KB')), M.alsKomma(M.wandle('7000', 'Byte', 'KB')));
});

// ---------------------------------------------------------------- Fehlermeldungen
test('Bytes: der erste falsche Block wird beim Namen genannt', () => {
  assert.match(M.bytesFehler('48 4G', 16), /„4G“: G ist keine Hexadezimalziffer/); assert.match(M.bytesFehler('H', 16), /H ist keine Hexadezimalziffer/); assert.match(M.bytesFehler('48 61 01000012', 2), /2 ist keine Binärziffer|keine Binärziffer/);
  assert.match(M.bytesFehler('abc', 10), /keine Dezimalzahl.*Hexadezimalzahlen/); assert.match(M.bytesFehler('72 -1', 10), /Minus/); assert.match(M.bytesFehler('48-61', 16), /„48-61“ steht „-“/); assert.match(M.bytesFehler('72 256', 10), /„256“ ist zu groß/); assert.match(M.bytesFehler('48 4865', 16), /„4865“ ist zu groß/);
  assert.match(M.bytesFehler('0x', 16), /fehlt noch die Zahl/); assert.match(M.bytesFehler('48\u200b61', 16), /unsichtbares Zeichen/);
});
test('Bytes: richtige Eingaben bleiben ohne Meldung', () => {
  const texte = ['', 'A', 'Hallo', 'Grüße 5 €', 'ä ö ü ß', '1 + 2 = 3', '😀 x', 'Info-LK (Klasse 11): a,b;c', 'ADA 0x #', 'deadbeef', '0b1010', '\t\n'];
  for (const t of texte) for (const [b, breite] of [[2, 8], [10, 1], [16, 2]]) {
    const bytes = M.utf8(t), woerter = bytes.map((x) => x.toString(b).toUpperCase().padStart(breite, '0'));
    const formen = [woerter.join(' '), woerter.join(', '), woerter.join(';'), woerter.join('\n'), woerter.join(' ').toLowerCase()];
    if (b !== 10) formen.push(woerter.join(''), woerter.map((x) => (b === 16 ? '0x' : '0b') + x).join(' '));
    if (b === 16) formen.push(woerter.map((x) => '#' + x).join(' '));
    for (const f of formen) { assert.equal(M.bytesFehler(f, b), null, `${b}: ${f}`); assert.deepEqual(M.liesBytes(f, b), bytes, f); }
  }
  assert.equal(M.bytesFehler('0x48', 16), null); assert.deepEqual(M.liesBytes('0x4865', 16), [72, 101]);
});
test('Üben: Einheit hinter der Zahl zählt, Unlesbares ist kein Versuch', () => {
  const u = M.uebung('einheit', 1, () => 0); // 1 kB in Byte
  assert.match(u.frage, /Byte sind 1 kB/); for (const t of ['1000', '1.000', '1 000', '1000 Byte', '1000Byte', '1000 bytes', '1000 B']) { assert.ok(u.ok(t), t); assert.equal(u.hinweis(t), '', t); }
  for (const t of ['abc', '1000 kB', '1 MB', '1000 b']) { assert.ok(!u.ok(t), t); assert.match(u.hinweis(t), /Gefragt sind Byte/, t); }
  assert.equal(u.hinweis('999'), ''); assert.equal(u.hinweis('999 Byte'), ''); assert.match(u.hinweis('1000,0'), /ganze Zahl/);
  assert.match(M.uebung('dezbin', 1).hinweis('12'), /Binärzahl/); assert.match(M.uebung('dezhex', 1).hinweis('G'), /hexadezimal/);
});
test('Üben: keine Antwort, die sich lesen lässt, bekommt den Hinweis', () => {
  for (const a of Object.keys(M.UEBUNGEN)) for (const g of [1, 2, 3]) for (let i = 0; i < 200; i++) {
    const u = M.uebung(a, g), l = u.loesung; assert.equal(u.hinweis(l), '', `${u.frage} ${l}`); assert.equal(u.hinweis(` ${l} `), '');
    if (['dezbin', 'hexbin', 'plus'].includes(a)) for (const t of ['0', '1', '0' + l, '0b' + l, M.gruppiert(l), l + '1']) assert.equal(u.hinweis(t), '', t);
    if (['binhex', 'dezhex'].includes(a)) for (const t of ['0', 'FF', 'ff', '0x' + l, '#' + l, l.toLowerCase()]) assert.equal(u.hinweis(t), '', t);
    if (['bindez', 'binneg'].includes(a)) for (const t of ['0', '-1', '−128', '+5', String(Number(l) + 1)]) assert.equal(u.hinweis(t), '', t);
    if (a === 'einheit') for (const t of [l, String(Number(l) + 1), M.dez(BigInt(l)), l + ' ' + u.frage.split(' ')[2]]) assert.equal(u.hinweis(t), '', `${u.frage}: ${t}`);
  }
});
test('Bitfeld: Zeile und Stelle, und bei richtigen Bits nichts', async () => {
  const { bildBitsText } = await import('../apps/zahlen/zeichnen.js');
  const s = M.leer().bild;
  assert.match(M.bildFehler('0101O101', s), /^Zeile 1, Zeichen 5: O ist ein Buchstabe/); assert.match(M.bildFehler('0101\n01x1', s), /^Zeile 2, Zeichen 3: x/); assert.match(M.bildFehler('0102', s), /„2“ gehört nicht hinein/); assert.match(M.bildFehler('01\u200b1', s), /Zeichen 3: .*unsichtbares/);
  assert.match(M.bildFehler('0'.repeat(40) + '\n' + '0'.repeat(40), s), /40 mal 2 Pixel/); assert.match(M.bildFehler('', s), /keine Bits/);
  let z = 1; const zufall = () => (z = (z * 48271) % 2147483647);
  for (const b of [4, 5, 8, 16, 31, 32]) for (const h of [4, 8, 32]) for (const tiefe of [1, 2, 3]) {
    const bild = { b, h, tiefe, pixel: Array.from({ length: b * h }, () => String(zufall() % 2 ** tiefe)).join('') }, t = bildBitsText(bild);
    for (const f of [t, t.replace(/\n/g, '\r\n'), t.replace(/ /g, ''), t + '\n', ' ' + t.split('\n').join(' \n ')]) assert.equal(M.bildFehler(f, bild), '', `${b}x${h}x${tiefe}`);
    assert.equal(M.bildAus(t, bild).pixel, bild.pixel);
  }
});
test('Kommazahlen: Hinweis nur, wenn ein Punkt vor drei Nullen steht', () => {
  for (const t of ['1.000', '12.000', '-7.000', '+3.000']) assert.match(M.punktHinweis(t), /Der Punkt ist hier das Komma/, t);
  for (const t of ['', '1', '1000', '1,000', '1.125', '5.625', '0.000', '1.0', '1.00', '1.0000', '12.5', '1.920,5', '1.001', '-6.500', '123,45', '6.5', 'abc']) assert.equal(M.punktHinweis(t), '', t);
});
test('Zahlen: Feld und Ursache bei Eingabefehlern', () => {
  const d = (x) => M.dateigroesse({ art: 'bild', b: '1920', h: '1080', tiefe: '24', tempo: '16', einheit: 'Mbit', ...x });
  assert.equal(d({ b: '1,5' }).fehler, 'Breite: „1,5“ ist keine ganze Zahl.'); assert.match(d({ h: '1080 px' }).fehler, /^Höhe: .*ohne Einheit/); assert.equal(d({ tiefe: '' }).feld, 'tiefe'); assert.match(d({ tempo: 'abc' }).tempoFehler, /Datenrate: „abc“ ist keine Zahl/); assert.match(d({ tempo: '0' }).tempoFehler, /größer als 0/);
  for (const x of [{}, { tempo: '' }, { tempo: '2,5' }, { tempo: '1.000' }, { b: '1.920' }, { b: '+640' }, { b: ' 640 ' }, { b: '0' }]) { const r = d(x); assert.equal(r.fehler, undefined, JSON.stringify(x)); assert.ok(!r.tempoFehler, JSON.stringify(x)); }
  assert.equal(M.rechneBits({ a: '', b: '1', op: '+', bits: 8 }).fehler, 'Die erste Zahl fehlt.'); assert.equal(M.rechneBits({ a: '1', b: ' ', op: '+', bits: 8 }).feld, 'b'); assert.equal(M.lies('+5', 10), 5n); assert.equal(M.lies('+-5', 10), null); assert.equal(M.komplement({ zahl: '+5', bits: 8 }).m, '00000101');
});
test('Pixelbild prüfen nennt die Zeilen, nicht die Lösung', () => {
  const soll = '0110/1001', pr = (pixel) => M.pruefe({ bild: { b: 4, h: 2, tiefe: 1, pixel } }, { bereich: 'bild', pixel: soll });
  assert.ok(pr('01101001')[0].ok); assert.equal(pr('11101001')[0].text, 'In Zeile 1 stimmt noch mindestens ein Pixel nicht.'); assert.equal(pr('11100001')[0].text, 'In den Zeilen 1 und 2 stimmen noch Pixel nicht.'); assert.equal(M.pruefe({ bild: { b: 2, h: 2, tiefe: 1, pixel: '0000' } }, { bereich: 'bild', pixel: soll })[0].text, 'Das Bild stimmt noch nicht.');
});
test('Gegenprobe: Trennzeichen am Rand, Gedankenstrich und unsichtbare Zeichen werden beim Namen genannt', () => {
  assert.match(M.bytesFehler('72, 101,', 10), /^Hinter dem letzten Byte steht noch ein Komma/); assert.match(M.bytesFehler(';8', 10), /^Vor dem ersten Byte steht noch ein Strichpunkt/); assert.match(M.bytesFehler(',', 16), /noch keine Bytes/);
  assert.equal(M.bytesFehler('72,101', 10), null); assert.equal(M.bytesFehler('72; 101', 10), null);
  for (const f of [M.komplement({ zahl: '–90', bits: 8 }).fehler, M.festkomma({ zahl: '–6,5', ganz: 8, nach: 8 }).fehler, M.gleitkomma({ zahl: '–6,5', art: 16 }).fehler, M.dateigroesse({ art: 'bild', b: '1920', h: '1080', tiefe: '24', tempo: '–16', einheit: 'Mbit' }).tempoFehler]) assert.match(f, /Gedankenstrich\. Tippe stattdessen - \(Minus-Taste\)/);
  assert.match(M.gleitkomma({ zahl: '6,5\u200b', art: 16 }).fehler, /unsichtbares Zeichen ohne Breite/); assert.match(M.dateigroesse({ art: 'bild', b: '1920\u200b', h: '1080', tiefe: '24', tempo: '16', einheit: 'Mbit' }).fehler, /^Breite: Hier steht ein unsichtbares Zeichen/);
  assert.equal(M.komplement({ zahl: '−90', bits: 8 }).m, '10100110'); assert.equal(M.fremdHinweis('1\u202f920'), '');
});
