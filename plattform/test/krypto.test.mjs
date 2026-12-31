import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as K from '../apps/krypto/modell.js';
import { sha256 } from '../apps/krypto/hash.js';

test('SHA-256 stimmt mit Node überein, auch an Blockgrenzen', () => { for (const t of ['', 'abc', 'Grüße 🐞', ...[54, 55, 56, 57, 63, 64, 65, 119, 120, 1000].map((n) => 'x'.repeat(n))]) assert.equal(sha256(t), createHash('sha256').update(t).digest('hex'), String(t.length)); });
test('Klassische Verfahren mit bekannten Ergebnissen und zurück', () => {
  assert.equal(K.caesar('Hallo Welt!', 3), 'KDOOR ZHOW!'); assert.equal(K.caesar('Größe', 1), 'HSPFTTF'); assert.equal(K.vigenere('ATTACK AT DAWN', 'LEMON'), 'LXFOPV EF RNHR'); // Schlüssel läuft nur über Buchstaben
  assert.equal(K.zaun('WEAREDISCOVEREDFLEEATONCE', 3), 'WECRLTEERDSOEEFEAOCAIVDEN'); assert.equal(K.spalten('HALLOWELT', '3'), 'HLEAOLLWT'); assert.equal(K.spalten('WEAREDISCOVEREDFLEEATONCE', 'ZEBRAS', false, false), 'EVLNACDTESEAROFODEECWIREE');
  assert.deepEqual(K.spaltenOrdnung('312'), [1, 2, 0]); assert.deepEqual(K.spaltenOrdnung('2 1'), [1, 0]); assert.deepEqual(K.spaltenOrdnung('4'), [0, 1, 2, 3]); assert.equal(K.alphabet('Tomate').slice(0, 6), 'TOMAEB');
  const t = 'Informatik ist überall, auch in der Straßenbahn.', x = K.nurAbc(t);
  for (let k = 0; k < 26; k++) assert.equal(K.caesar(K.caesar(t, k), k, true), K.gross(t)); assert.equal(K.vigenere(K.vigenere(t, 'Käse'), 'Käse', true), K.gross(t)); assert.equal(K.ersetze(K.ersetze(t, 'Zebra'), 'Zebra', true), K.gross(t));
  for (let n = 2; n < 12; n++) { assert.equal(K.zaun(K.zaun(t, n), n, true), x); assert.equal(K.spalten(K.spalten(t, 'QWERTZUIOPLK'.slice(0, n), false, false), 'QWERTZUIOPLK'.slice(0, n), true), x); assert.ok(K.spalten(K.spalten(t, 'QWERTZUIOPLK'.slice(0, n), false, true), 'QWERTZUIOPLK'.slice(0, n), true).startsWith(x)); }
});
test('Kursbeispiele: Mini-AES, RSA, Diffie-Hellman', () => {
  const r = K.rechne('aes', { text: '7E', schluessel: 'A5', modus: 'ECB' }); assert.equal(r.ergebnis, 'AD'); assert.deepEqual([r.l[0].s, r.l[0].p], [0x80, 0x08]);
  for (const modus of ['ECB', 'CBC']) { const v = K.rechne('aes', { text: '7E 7E 00 FF 13', schluessel: 'A5', modus, iv: '3C' }).ergebnis; assert.equal(K.rechne('aes', { ent: true, text: v, schluessel: 'A5', modus, iv: '3C' }).ergebnis, '7E 7E 00 FF 13'); assert.equal(v.slice(0, 2) === v.slice(3, 5), modus === 'ECB'); }
  const info = K.rechne('rsa', { p: '3', q: '11', e: '3', text: 'INFO', code: 'abc' }); assert.equal(info.ergebnis, '17 19 26 5'); assert.equal(info.d, 7n); assert.equal(K.rechne('rsa', { p: '3', q: '11', e: '3', ent: true, text: '17 19 26 5', code: 'abc' }).klar, 'INFO');
  assert.match(K.rsaSchluessel({ p: '7', q: '19', e: '3' }).fehler, /ggT\(3, 108\) = 3/); assert.equal(K.rsaSchluessel({ p: '7', q: '19', e: '5' }).d, 65n); assert.equal(K.rechne('rsa', { p: '11', q: '23', e: '13', text: 'X', code: 'ascii' }).d, 17n); assert.equal(K.rechne('rsa', { p: '13', q: '17', e: '5', text: '5', code: 'abc' }).ergebnis, '31');
  assert.equal(K.ausZahlen([K.potenz(136n, K.rsaSchluessel({ p: '11', q: '13', e: '7' }).d, 143n)], 'abc').length, 1);
  const d = K.diffie({ p: '23', g: '5', a: '6', b: '15' }); assert.deepEqual([d.A, d.B, d.K, d.K2, d.erzeuger], [8n, 19n, 2n, 2n, true]); assert.equal(K.diffie({ p: '23', g: '2', a: '6', b: '15' }).erzeuger, false);
  for (const z of K.euklid(108n, 5n).zeilen) assert.equal(z.a * z.x + z.b * z.y, 1n);
  assert.deepEqual(K.quadrieren(117n, 65n, 133n).map((z) => z.wert), [117n, 123n, 100n, 25n, 93n, 4n, 16n]); assert.equal(K.faktor(253n).p, 11n); assert.ok(K.istPrim(2147483647n) && !K.istPrim(2147483649n));
});
test('XOR: Hex hin und zurück, One-Time-Pad', () => { const v = K.rechne('xor', { text: 'Hallo Größe', schluessel: 'xY7' }); assert.equal(K.rechne('xor', { ent: true, text: v.ergebnis, schluessel: 'xY7' }).ergebnis, 'Hallo Größe'); assert.match(K.rechne('xor', { ent: true, text: 'zz', schluessel: 'a' }).fehler, /Hexa/); });
const LANG = 'Die Informatik ist die Wissenschaft von der systematischen Darstellung, Speicherung, Verarbeitung und Übertragung von Informationen, besonders der automatischen Verarbeitung mit Digitalrechnern. Historisch hat sich die Informatik einerseits als Formalwissenschaft aus der Mathematik entwickelt, andererseits als Ingenieurdisziplin aus dem praktischen Bedarf nach der schnellen und insbesondere automatischen Ausführung von Berechnungen.';
test('Knacken: Cäsar, Kasiski, Schlüsselwort', () => {
  for (const k of [1, 7, 25]) assert.equal(K.besteVerschiebung(K.caesar(LANG, k)), k);
  for (const w of ['TOR', 'ALGEN', 'SCHULE']) { const g = K.vigenere(LANG, w), a = K.kasiski(g); assert.equal(a.vorschlag, w.length, w); assert.equal(K.vorschlagSchluessel(g, w.length), w); assert.ok(a.folgen.length); }
  const kurs = K.kasiski('HQTDXCLCBXCECZVSNTHNPVYBXCLGUPTZMSBNPYLBDAGDTPAEOXHIUJAPVYLGYEKYPFMUZMPVYVPLZOLLHIUZXCECLK'); assert.ok(kurs.folgen.some((f) => f.folge === 'PVY' && f.wo.length === 3)); assert.ok(kurs.teiler.find((t) => t.n === 5).treffer === kurs.anzahl);
});
test('Prüfen', () => {
  const s = K.voll({ caesar: { ent: false, text: 'Treffen um acht', schluessel: 'D' } }); assert.ok(K.pruefe(s, { verfahren: 'caesar', schluessel: '3', eingabe: 'TREFFEN UM ACHT', ergebnis: 'WUHIIHQ XP DFKW', richtung: 'verschlüssel' }).every((x) => x.ok)); assert.ok(!K.pruefe(s, { verfahren: 'caesar', schluessel: '4' })[0].ok);
  assert.ok(K.pruefe(K.voll({ rsa: { p: '7', q: '19', e: '5', text: '10' } }), { verfahren: 'rsa', n: '133', phi: '108', d: '65', ergebnis: '117' }).every((x) => x.ok)); assert.ok(!K.pruefe(K.voll({ rsa: { p: '7', q: '19', e: '3' } }), { verfahren: 'rsa', d: '65' }).at(-1).ok);
  assert.ok(K.pruefe(K.voll({}), { verfahren: 'dh', p: '23', zahlk: '2' }).every((x) => x.ok));
  const g = K.voll({ signatur: { text: 'Ja', angekommen: 'Ja' } }); g.signatur.signatur = K.rechne('signatur', g.signatur).ergebnis; assert.ok(K.pruefe(g, { verfahren: 'signatur', gueltig: 'ja' })[0].ok); g.signatur.angekommen = 'Nein'; assert.ok(K.pruefe(g, { verfahren: 'signatur', gueltig: 'nein' })[0].ok);
});
test('Spaltenzahl: ein- und zweistellige Zahlen sind immer die Anzahl', () => {
  for (const n of [2, 5, 12, 13, 20]) assert.equal(K.spaltenOrdnung(String(n)).length, n);
  for (const n of ['21', '25', '30', '1']) assert.match(K.rechne('spalten', { text: 'ABCDEF', schluessel: n }).fehler, /2 bis 20/);
  assert.match(K.rechne('ersetzung', { text: 'Hallo', schluessel: '' }).fehler, /Schlüsselwort/);
});
test('RSA: Zahlen bleiben Zahlen, auch beim Knacken', () => {
  const rsa = { p: '13', q: '17', e: '5', ent: true, code: 'abc' };
  assert.equal(K.rechne('rsa', { ...rsa, text: '31' }).klar, 'F'); assert.equal(K.rechne('rsa', { ...rsa, text: '31', zahlen: true }).klar, null); assert.equal(K.rechne('rsa', { ...rsa, text: '31', zahlen: true }).ergebnis, '5');
  const hoch = K.rechne('rsa', { ...rsa, text: K.rechne('rsa', { ...rsa, ent: false, text: '88' }).ergebnis }); assert.equal(hoch.klar, null); assert.equal(hoch.ergebnis, '88');
  const k = K.rechne('knacken', { art: 'rsa', n: '253', e: '13', text: '99' }); assert.deepEqual([k.ergebnis, k.klar, k.buchstaben], ['88', undefined, null]); assert.equal(K.rechne('knacken', { art: 'rsa', n: '33', e: '3', text: '17 19 26 5' }).buchstaben, 'INFO');
  for (const w of ['88', 'INFO']) assert.ok(K.pruefe(K.voll({ knacken: { art: 'rsa', n: w === '88' ? '253' : '33', e: w === '88' ? '13' : '3', text: w === '88' ? '99' : '17 19 26 5' } }), { verfahren: 'knacken', ergebnis: w })[0].ok, w);
});
test('XOR mit Schlüssel aus beliebigen Bytes', () => {
  const t = 'Hallo liebe Welt', schluessel = K.hex(K.bytes(t).map((_, i) => (i * 83 + 200) % 256)), v = K.rechne('xor', { text: t, schluessel, hex: true });
  assert.equal(K.rechne('xor', { ent: true, text: v.ergebnis, schluessel, hex: true }).ergebnis, t); assert.match(K.rechne('xor', { text: t, schluessel: '4A 0', hex: true }).fehler, /Hexa/);
});
test('Fachbegriffe bei Signatur und Hashwerten', async () => {
  const Z = await import('../apps/krypto/zeichnen.js'), bild = (art, z) => Z.verfahrenBild(art, z, K.rechne(art, z));
  const sig = { text: 'Hallo', p: '61', q: '53', e: '17', angekommen: '', signatur: '' }, r = K.rechne('signatur', sig);
  assert.match(bild('signatur', { ...sig, angekommen: 'Hallo', signatur: String(r.sig) }), /\(Authentizität\)[\s\S]*\(Integrität\)/);
  assert.match(bild('hash', { text: 'a', text2: 'b', salz: '' }), /Lawineneffekt[\s\S]*Einwegfunktion[\s\S]*Kollision/);
});
test('Meldungen nennen Feld, Zeichen und Grund', () => {
  const R = (art, z) => K.rechne(art, z);
  const x = R('knacken', { art: 'rsa', n: '143', e: '7', text: 'XKQ' }); assert.match(x.fehler2, /„XKQ“ ist keine Zahl\. Ein RSA-Geheimtext besteht aus Zahlen/); assert.equal(x.d, 103n);
  assert.match(R('rsa', { p: '3', q: '11', e: '3', ent: true, text: '17, a' }).fehler2, /„a“ ist keine Zahl/); assert.match(R('rsa', { p: '3', q: '11', e: '3', ent: true, text: '50' }).fehler2, /50 ist nicht kleiner als n = 33/);
  const sig = { text: 'Ja', p: '61', q: '53', e: '17', angekommen: 'Ja' };
  for (const [s, soll] of [['abc', /„abc“ ist keine Zahl/], ['3233', /3233 ist zu groß.*kleiner als n = 3233/]]) { const r = R('signatur', { ...sig, signatur: s }); assert.match(r.sigFehler, soll); assert.equal(r.feld, 'signatur'); assert.equal(r.auf, null); }
  assert.match(R('vigenere', { text: 'Hallo', schluessel: '123' }).fehler, /„123“ enthält keine Buchstaben/); assert.match(R('spalten', { text: 'Hallo', schluessel: 'A' }).fehler, /mindestens 2 Buchstaben/);
  assert.match(R('dh', { p: '2', g: '5', a: '6', b: '15' }).fehler, /p = 2 ist zu klein/); assert.match(R('rsa', { p: '2', q: '3', e: '3', text: 'A' }).fehler, /p und q sind zu klein/);
  assert.match(R('dh', { p: '23', g: 'fünf', a: '6', b: '15' }).fehler, /^g: „fünf“ geht nicht/); assert.equal(R('dh', { p: '23', g: '', a: '6', b: '15' }).feld, 'g');
  assert.match(R('rsa', { p: '3', q: '11', e: '3', text: 'Ich bin 15', code: 'abc' }).hinweis, /Die Ziffern 1 und 5 wurden weggelassen.*ASCII/);
  assert.match(R('vigenere', { text: 'Hallo', schluessel: 'AB12' }).hinweis, /„1“, „2“\. Benutzt wird AB\./);
});
test('Richtige Eingaben bleiben ohne Meldung und ohne Hinweis', async () => {
  const { BEISPIELE } = await import('../apps/krypto/beispiele.js'), still = (r, wo) => { for (const k of ['fehler', 'fehler2', 'sigFehler', 'hinweis', 'feld']) assert.ok(!r[k], `${wo}: ${k} ${r[k]}`); };
  for (const b of BEISPIELE) { const s = K.voll(b.stand); still(K.rechne(s.offen, s[s.offen]), b.titel); }
  const s = K.voll({}); for (const art of ['caesar', 'zaun', 'dh', 'hash']) still(K.rechne(art, { ...s[art], text: art === 'dh' ? undefined : 'Treffen um acht!' }), art);
  for (const w of ['TOR', 'Käse', 'geheim wort', 'Straße', 'é']) for (const art of ['vigenere', 'ersetzung']) still(K.rechne(art, { text: 'Zug 15 um 8 Uhr, Gleis 2.', schluessel: w }), art + ' ' + w);
  for (const w of ['KATZE', '312', '2 1', '4', '3,1,2']) still(K.rechne('spalten', { text: 'Der Schlüssel liegt unter der Matte.', schluessel: w, fuell: true }), w);
  still(K.rechne('rsa', { p: '13', q: '17', e: '5', text: '5', code: 'abc' }), 'Zahl'); still(K.rechne('rsa', { p: '13', q: '17', e: '5', text: 'Zimmer 12', code: 'ascii' }), 'ascii'); still(K.rechne('rsa', { p: '13', q: '17', e: '5', text: 'Hallo, Welt!', code: 'abc' }), 'Satzzeichen'); still(K.rechne('rsa', { p: '13', q: '17', e: '5', ent: true, text: '31, 0; 5\n7' }), 'ent');
  for (const t of ['99', '17 19 26 5', '']) still(K.rechne('knacken', { art: 'rsa', n: '253', e: '13', text: t }), 'knacken ' + t);
  const sig = { text: 'Ja', p: '61', q: '53', e: '17', angekommen: 'Ja', signatur: '' }; still(K.rechne('signatur', sig), 'leer'); still(K.rechne('signatur', { ...sig, signatur: ` ${K.rechne('signatur', sig).ergebnis} ` }), 'gesendet'); still(K.rechne('signatur', { ...sig, signatur: '0' }), 'null');
  still(K.rechne('dh', { p: '3', g: '2', a: '1', b: '1' }), 'kleinstes p');
  for (const [art, z] of [['xor', { text: 'Hallo', schluessel: 'x' }], ['aes', { text: '7E 41', schluessel: 'A5', modus: 'CBC', iv: '3C' }]]) still(K.rechne(art, z), art);
});
test('Gegenprobe: Reihenfolge mit falschem Trennzeichen wird erklärt', () => {
  for (const s of ['3;1;2', '3-1-2', '3.1.2']) assert.match(K.rechne('spalten', { text: 'GEHEIM', schluessel: s }).fehler, /Leerzeichen oder Komma, zum Beispiel 3 1 2/, s);
  for (const s of ['3 1 2', '3,1,2', '312', 'ZEBRA']) assert.equal(K.rechne('spalten', { text: 'GEHEIM', schluessel: s }).fehler, undefined, s);
  assert.match(K.rechne('spalten', { text: 'GEHEIM', schluessel: '---' }).fehler, /enthält keine Buchstaben/);
});
