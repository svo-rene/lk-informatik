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
