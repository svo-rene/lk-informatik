import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../apps/bloecke/modell.js';
import * as Z from '../apps/bloecke/zeichnen.js';
import * as P from '../apps/python/lauf.js';
import { BEISPIELE } from '../apps/bloecke/beispiele.js';
import { bericht } from '../apps/bloecke/bericht.js';
const b = (a, w, k, k2) => ({ a, ...(w ? { w } : {}), ...(k ? { k } : {}), ...(k2 ? { k2 } : {}) }), v = (n) => ({ a: 'var', n });
const kaefer = (karte, k, m = {}) => ({ welt: 'kaefer', kaefer: { karte, skripte: [{ art: 'start', k }, ...(m.defs ?? [])] }, variablen: m.v ?? [] });
const kroete = (k, m = {}) => ({ welt: 'schildkroete', schildkroete: { skripte: [{ art: 'start', k }, ...(m.defs ?? [])] }, variablen: m.v ?? [] });

test('Jeder Block hat eine Gruppe, gültige Felder und lässt sich zeichnen', () => {
  const s = M.voll({}); s.variablen = ['x'];
  for (const [a, d] of Object.entries(M.BLOECKE)) { assert.ok(M.GRUPPEN[d.g], a); for (const f of M.felder({ a }, [])) assert.ok('ztbv'.includes(f.art) || ['figur', 'ziel', 'bild'].includes(f.art) || M.WAHL[f.art], `${a}: ${f.art}`); if (['var', 'par', 'ruf'].includes(a)) continue; const h = Z.block(M.neu(a, s), '0', { fest: true, stand: s }); assert.ok(!/undefined|NaN/.test(h), a); }
});
test('Käfer: Schleifen, Bedingungen, Fehler', () => {
  const karte = ['######', '#@.. #', '######'];
  const l = new M.Lauf(kaefer(karte, [b('solange', { b: b('nicht', { a: b('baumvorn') }) }, [b('vor'), b('falls', { b: b('aufbeere') }, [b('aufheben')])])])).durch();
  assert.equal(l.k.beere.size, 0); assert.deepEqual([l.k.x, l.k.y], [4, 1]);
  assert.match(new M.Lauf(kaefer(karte, [b('wdh', { n: '9' }, [b('vor')])])).durch().fehler.message, /Baum/); assert.match(new M.Lauf(kaefer(karte, [b('aufheben')])).durch().fehler.message, /keine Beere/); assert.match(new M.Lauf(kaefer(karte, [b('falls', {}, [])])).durch().fehler.message, /Bedingung/);
  assert.ok(new M.Lauf(kaefer(karte, [b('immer', undefined, [])])).durch().endlos);
  const p = new M.Lauf(kaefer(['@$  '], [b('vor'), b('vor')])).durch(); assert.deepEqual([...p.k.pilz], ['3,0']); assert.match(new M.Lauf(kaefer(['@$  '], [b('wdh', { n: 3 }, [b('vor')])])).durch().fehler.message, /Pilz/);
  assert.deepEqual(M.schreibKarte(M.liesKarte(['#.$*+ '])), ['#.$*+ ']);
});
test('Rechnen, vergleichen, fragen, Kommazahlen', () => {
  const w = (x) => new M.Lauf(kaefer(['@'], [b('sage', { t: x })])).durch().aus[0], r = (a, o, c) => b('rechne', { a, o, b: c });
  assert.equal(w(r('1,5', '·', '2')), '3'); assert.equal(w(r('0.1', '+', '0.2')), '0,3'); assert.equal(w(r('-7', 'geteilt ohne Rest', '2')), '-4'); assert.equal(w(r('-7', 'Rest von', '3')), '2'); assert.equal(w(b('verbinde', { a: 'a', b: r('6', ':', '4') })), 'a1,5');
  const l = new M.Lauf(kaefer(['@'], [b('frage', { t: 'n', v: 'n', x: 'ganze Zahl' }), b('sonst', { b: b('vergleich', { a: v('n'), o: '≥', b: '10' }) }, [b('sage', { t: 'groß' })], [b('sage', { t: 'klein' })])], { v: ['n'] })); assert.deepEqual(l.durch(['9']).aus, ['klein']);
  assert.match(new M.Lauf(kaefer(['@'], [b('frage', { t: 'n', v: 'n', x: 'ganze Zahl' })], { v: ['n'] })).durch(['1,5']).fehler.message, /keine ganze Zahl/);
});
test('Schildkröte: Figuren vergleichen', () => {
  const s = kroete([b('wdh', { n: '4' }, [b('tvor', { n: '80' }), b('tlinks', { n: '90' })])]);
  assert.ok(M.pruefe(s, { figur: 'wdh 4 [vor 80 rechts 90]' })[0].ok); assert.ok(!M.pruefe(s, { figur: 'wdh 4 [vor 100 rechts 90]' })[0].ok); assert.ok(!M.pruefe(s, { figur: 'wdh 3 [vor 80 rechts 120]' })[0].ok);
  const l = new M.Lauf(kroete([b('fuelle', undefined, [b('wdh', { n: 3 }, [b('tvor', { n: 50 }), b('trechts', { n: 120 })])])])).durch(); assert.ok(l.t.bild[0].flaeche); assert.equal(l.t.bild.length, 4);
});
test('Prüfen mit mehreren Welten und Höchstzahl', () => {
  const eng = kaefer(['@..#'], [b('wdh', { n: 2 }, [b('vor'), b('aufheben')])]), spec = { beeren: '0', welten: '@ . . #\n@#', hoechstens: '4' };
  assert.deepEqual(M.pruefe(eng, spec).map((x) => x.ok), [true, true, false, false]);
  const gut = kaefer(['@..#'], [b('solange', { b: b('nicht', { a: b('baumvorn') }) }, [b('vor'), b('falls', { b: b('aufbeere') }, [b('aufheben')])])]); assert.ok(M.pruefe(gut, spec).every((x) => x.ok));
});
test('Python: gleiches Ergebnis wie die Blöcke', async () => {
  const viel = kroete([b('setze', { v: 'Länge', n: '10' }), b('wdh', { n: '3' }, [{ a: 'ruf', n: 'Mein Eck', w: { p0: b('rechne', { a: v('Zähler'), o: '+', b: '3' }), p1: v('Länge') } }, b('aendere', { v: 'Länge', n: '-2,5' }), b('aendere', { v: 'Zähler', n: '1' })]), b('sage', { t: b('verbinde', { a: 'L ', b: b('rechne', { a: b('rechne', { a: v('Länge'), o: '−', b: b('rechne', { a: '3', o: '−', b: '1' }) }), o: '·', b: '2' }) }) })], { v: ['Länge', 'Zähler'], defs: [{ art: 'def', name: 'Mein Eck', p: ['n', 'for'], k: [b('wdh', { n: { a: 'par', n: 'n' } }, [b('tvor', { n: { a: 'par', n: 'for' } }), b('trechts', { n: b('rechne', { a: '360', o: ':', b: { a: 'par', n: 'n' } }) })])] }] });
  const l = new M.Lauf(viel).durch(), p = M.bloeckeAlsPython(viel), r = await P.stumm(p); assert.equal(l.fehler, null); assert.equal(r.fehler, null, p); assert.equal(r.aus.trim().replace('.', ','), 'L 1,0'); assert.equal(l.aus[0], 'L 1');
  assert.match(p, /elif|def Mein_Eck\(n, for_\)/); assert.match(p, /^Zähler = 0$/m); assert.ok(!/^Länge = 0$/m.test(p));
  for (const x of BEISPIELE.slice(0, 2)) { const s = M.voll(x.stand()), q = new M.Lauf(s).durch(), k = (await P.stumm(M.bloeckeAlsPython(s))).vm.kara; assert.equal(q.fehler, null, x.titel); assert.equal(k.berry.flat().filter(Boolean).length, q.k.beere.size, x.titel); assert.deepEqual([k.kara.x, k.kara.y], [q.k.x, q.k.y], x.titel); }
  const raten = M.voll(BEISPIELE[3].stand()); raten.kaefer.skripte[0].k[0].w.n = '7'; const zr = await P.stumm(M.bloeckeAlsPython(raten), { eingaben: ['3', '9', '7'] }); assert.equal(zr.fehler, null); assert.match(zr.aus, /Zu klein!\s+[\s\S]*Zu groß!\s+[\s\S]*Richtig/);
  assert.equal(M.bloeckeAlsPython(BEISPIELE[4].stand()), null);
});
test('Spiel: fangen, Leben verlieren, Ende', () => {
  const l = new M.Lauf(BEISPIELE[4].stand(), { zufall: () => 0.99 }); l.starte(); let t = 0; while (l.bild((t += 33)) && t < 60000); // fällt immer rechts vorbei
  assert.equal(l.fehler, null); assert.equal(l.vars.Leben, 0); assert.ok(l.beendet);
  const g = new M.Lauf(BEISPIELE[4].stand(), { zufall: () => 0.5 }); g.s.spiel.figuren[1].x = 0; g.figuren[1].x = 0; g.starte(); for (let i = 0; i < 300; i++) g.bild(i * 33); assert.ok(g.vars.Punkte > 3); g.tasten.add('rechts'); const x = g.figuren[0].x; g.bild(1e5); assert.equal(g.figuren[0].x, x + 8);
  const p = new M.Lauf({ welt: 'spiel', spiel: { figuren: [{ id: 'a', name: 'A', bild: 'ball', x: 0, y: 0, r: 0, g: 100, skripte: [{ art: 'start', k: [b('immer', undefined, [b('sgehe', { n: 20 }), b('sprall')])] }] }] } }); p.starte(); for (let i = 0; i < 100; i++) { p.bild(i * 33); assert.ok(Math.abs(p.figuren[0].x) <= 240); }
});
test('Bericht und Struktogramm sind vollständig', () => {
  for (const x of BEISPIELE) { const s = x.stand(), h = bericht(s, {}); assert.ok(h.length > 500, x.titel); assert.ok(!/undefined|\[object|NaN/.test(h), x.titel); }
  assert.match(Z.bloeckeStruktogramm(BEISPIELE[3].stand()), /wiederhole, bis Tipp = geheim/);
  const ab = Z.bloeckeStruktogramm(BEISPIELE[4].stand().spiel.offen ? { ...BEISPIELE[4].stand(), spiel: { ...BEISPIELE[4].stand().spiel, offen: 'apfel' } } : {}); assert.match(ab, /Leben ← Leben − 1/); assert.ok(!ab.includes('+ -'));
});
test('Figur: auch mit Drehung nach links, als Spiegelbild', () => {
  const blume = (innen, aussen) => kroete([b('wdh', { n: '6' }, [b('wdh', { n: '4' }, [b('tvor', { n: '80' }), b(innen, { n: '90' })]), b(aussen, { n: '60' })])]), soll = { figur: 'wdh 6 [wdh 4 [vor 80 rechts 90] rechts 60]' };
  for (const [i, a] of [['trechts', 'trechts'], ['tlinks', 'tlinks'], ['tlinks', 'trechts'], ['trechts', 'tlinks']]) assert.ok(M.pruefe(blume(i, a), soll)[0].ok, `${i} ${a}`);
  assert.ok(!M.pruefe(kroete([b('wdh', { n: '5' }, [b('wdh', { n: '4' }, [b('tvor', { n: '80' }), b('tlinks', { n: '90' })]), b('tlinks', { n: '72' })])]), soll)[0].ok);
});
test('Python: Anzahl aus Division, Text gegen Zahl, Parameter wie eine Variable', async () => {
  const r = (a, o, c) => b('rechne', { a, o, b: c }), sagt = (t) => b('sage', { t }), gleich = async (s, ein = []) => { const l = new M.Lauf(s).durch([...ein]), p = M.bloeckeAlsPython(s), q = await P.stumm(p, { eingaben: [...ein] }); assert.equal(l.fehler, null); assert.equal(q.fehler, null, p); assert.deepEqual(q.aus.replace(/^.*\? /gm, '').split('\n').filter(Boolean), l.aus, p); return p; };
  await gleich(kaefer(['@'], [b('setze', { v: 'n', n: r('12', ':', '3') }), b('wdh', { n: v('n') }, [sagt('a')]), b('wdh', { n: r(r('10', ':', '4'), '+', '1') }, [sagt('b')]), b('wdh', { n: '2,5' }, [sagt('c')])], { v: ['n'] }));
  const p = await gleich(kaefer(['@'], [b('frage', { t: 'Zahl?', v: 'x', x: 'Text' }), b('falls', { b: b('vergleich', { a: v('x'), o: '=', b: '7' }) }, [sagt('gleich')]), b('falls', { b: b('vergleich', { a: v('x'), o: '<', b: '10' }) }, [sagt('klein')])], { v: ['x'] }), ['7']); assert.match(p, /x == "7"/); assert.match(p, /float\(x\) < 10/);
  const q = await gleich(kaefer(['@'], [b('setze', { v: 'Seite', n: '1' }), { a: 'ruf', n: 'T', w: { p0: '3' } }, sagt(v('Seite'))], { v: ['Seite'], defs: [{ art: 'def', name: 'T', p: ['Seite'], k: [b('aendere', { v: 'Seite', n: { a: 'par', n: 'Seite' } })] }] })); assert.match(q, /def T\(Seite_\):\s+global Seite\s+Seite \+= Seite_/);
  assert.match(M.bloeckeAlsPython(BEISPIELE[2].stand()), /range\(Ecken\)/);
  // Variable oder Parameter, die Zahl und Text enthalten können
  const ist = (a, wert) => b('falls', { b: b('vergleich', { a, o: '=', b: wert }) }, [sagt('=' + wert)]);
  await gleich(kaefer(['@'], [b('setze', { v: 'x', n: '0' }), ist(v('x'), '0'), b('setze', { v: 'x', n: 'fertig' }), ist(v('x'), 'fertig')], { v: ['x'] }));
  await gleich(kaefer(['@'], [ist(v('a'), '0'), b('frage', { t: 'Name?', v: 'a', x: 'Text' }), ist(v('a'), 'ja')], { v: ['a'] }), ['ja']);
  await gleich(kaefer(['@'], [{ a: 'ruf', n: 'T', w: { p0: 'ab' } }, { a: 'ruf', n: 'T', w: { p0: '5' } }], { defs: [{ art: 'def', name: 'T', p: ['q'], k: [ist({ a: 'par', n: 'q' }, '5'), ist({ a: 'par', n: 'q' }, 'ab')] }] }));
});
test('Finger im Vorrat: rollen nur entlang der Liste, schräg wird gezogen', () => {
  assert.ok(M.wischt(0, -10, false, true)); assert.ok(M.wischt(2, -10, false, true)); assert.ok(M.wischt(-10, 1, true, false));
  assert.ok(!M.wischt(6, -8, false, true), 'steil nach oben zum Programm'); assert.ok(!M.wischt(10, 0, false, true)); assert.ok(!M.wischt(3, 10, true, false), 'vom Vorrat oben nach unten');
  assert.ok(!M.wischt(0, -10, false, false), 'nichts zu rollen');
});
test('Eigenen Block ändern: Parameter nach Namen zuordnen', () => {
  const neu = () => [{ art: 'start', k: [{ a: 'ruf', n: 'Strich', w: { p0: '150', p1: '2' } }] }, { art: 'def', name: 'Strich', p: ['Länge', 'Dicke'], k: [b('breite', { n: { a: 'par', n: 'Dicke' } }), b('tvor', { n: { a: 'par', n: 'Länge' } })] }], aendere = (p, name = 'Strich') => { const sk = neu(), weg = M.aendereBlock(sk, sk[1], name, p); return { sk, weg, ruf: sk[0].k[0], in: sk[1].k.map((x) => x.w.n.n) }; };
  let x = aendere(['Farbe', 'Länge', 'Dicke']); assert.deepEqual(x.ruf.w, { p1: '150', p2: '2' }); assert.deepEqual(x.in, ['Dicke', 'Länge']);
  x = aendere(['Dicke']); assert.deepEqual(x.ruf.w, { p0: '2' }); assert.deepEqual([x.weg, x.in], [['Länge'], ['Dicke', 'Länge']]);
  x = aendere(['Weite', 'Dicke'], 'Linie'); assert.deepEqual([x.ruf.n, x.ruf.w, x.in], ['Linie', { p0: '150', p1: '2' }, ['Dicke', 'Weite']]);
  x = aendere(['Dicke', 'Länge']); assert.deepEqual(x.ruf.w, { p0: '2', p1: '150' }); assert.deepEqual(x.in, ['Dicke', 'Länge']);
});
test('Verlangte Ausgabe: Zahlen zählen nur ganz', () => {
  const sagt = (t) => kaefer(['@'], [b('sage', { t })]), ok = (t, soll) => M.pruefe(sagt(t), { ausgabe: soll })[0].ok;
  for (const [t, soll] of [['10 Euro', '0 Euro'], ['150', '50'], ['-50', '50'], ['505', '50'], ['1,4 Euro', '4 Euro'], ['-4 Euro', '4 Euro'], ['Summe: 40', 'Summe: 4'], ['12,5', '12'], ['nichts', 'Euro']]) assert.ok(!ok(t, soll), `„${t}“ erfüllt nicht „${soll}“`);
  for (const [t, soll] of [['0 Euro', '0 Euro'], ['Du zahlst 0 Euro.', '0 euro'], ['10 Euro, für dich 0 Euro', '0 Euro'], ['Ergebnis: 50!', '50'], ['50,0', '50'], ['−3', '-3'], ['Du bist 4 Euro los', '4 Euro'], ['Richtig geraten!', 'Richtig']]) assert.ok(ok(t, soll), `„${t}“ erfüllt „${soll}“`);
});

// ---------------------------------------------------------------- Meldungen: bei richtigen Programmen darf nichts erscheinen
const r = (a, o, c) => b('rechne', { a, o, b: c }), vgl = (a, o, c) => b('vergleich', { a, o, b: c }), sagt = (t) => b('sage', { t }), ruf = (n, ...p) => ({ a: 'ruf', n, w: Object.fromEntries(p.map((x, i) => ['p' + i, x])) }), par = (n) => ({ a: 'par', n });
const setze = (name, n) => b('setze', { v: name, n }), aendere = (name, n) => b('aendere', { v: name, n }), frag = (name, x = 'ganze Zahl', t = '?') => b('frage', { t, v: name, x }), def = (name, p, ...k) => ({ art: 'def', name, p, k });
const spiel = (...figuren) => ({ welt: 'spiel', variablen: ['Punkte', 'Antwort'], spiel: { grund: 'wiese', offen: figuren[0].id, figuren } });
const figur = (id, ...skripte) => ({ id, name: id, bild: 'ball', x: 0, y: 0, r: 0, g: 100, skripte }), hut = (art, k, t) => ({ art, k, ...(t ? { w: { t } } : {}) });
const feld = ['######', '#@.. #', '#    #', '######'];
/** [Titel, Stand, Antworten] – alles davon ist richtig gebaut */
const RICHTIG = [
  ...BEISPIELE.map((x) => ['Beispiel ' + x.titel, x.stand(), x.titel === 'Zahlenraten' ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'] : []]),
  ['Aufgabe Beeren', kaefer(['############', '#@ . .. .  #', '############'], [b('solange', { b: b('nicht', { a: b('baumvorn') }) }, [b('vor'), b('falls', { b: b('aufbeere') }, [b('aufheben')])])])],
  ['Aufgabe Quadrat', kroete([b('wdh', { n: '4' }, [b('tvor', { n: '100' }), b('trechts', { n: '90' })])])],
  ['Aufgabe Blume', kroete([b('wdh', { n: '6' }, [b('wdh', { n: '4' }, [b('tvor', { n: '80' }), b('trechts', { n: '90' })]), b('trechts', { n: '60' })])])],
  ['Aufgabe Eintritt', kaefer(['@'], [frag('Alter'), b('sonst', { b: vgl(v('Alter'), '<', '6') }, [sagt('0 Euro')], [b('sonst', { b: vgl(v('Alter'), '<', '18') }, [sagt('2 Euro')], [sagt('4 Euro')])])], { v: ['Alter'] }), ['5']],
  ['Text leeren und vergleichen', kaefer(['@'], [setze('Name', ''), b('falls', { b: vgl(v('Name'), '=', '') }, [sagt('leer')]), b('falls', { b: vgl('', '≠', v('Name')) }, [sagt('da')]), sagt(''), sagt(b('verbinde', { a: '', b: 'x' }))], { v: ['Name'] })],
  ['Antwort leer vergleichen', kaefer(['@'], [frag('n', 'Text'), b('falls', { b: vgl(v('n'), '=', '') }, [sagt('nichts')])], { v: ['n'] }), ['']],
  ['Variablenname als Wort im Text', kaefer(['@'], [setze('Punkte', '3'), sagt('Punkte'), sagt(b('verbinde', { a: 'Punkte', b: v('Punkte') })), setze('Name', 'Punkte'), b('falls', { b: vgl(v('Name'), '=', 'Punkte') }, [sagt('Name')]), b('falls', { b: vgl('Name', '=', 'name') }, [sagt('x')])], { v: ['Punkte', 'Name'] })],
  ['Kommazahlen mit Punkt', kaefer(['@'], [setze('pi', '3.141'), setze('h', '1.500'), setze('k', '0.000'), sagt(r(v('pi'), '·', v('h'))), sagt(r('2,5', '+', '12.50'))], { v: ['pi', 'h', 'k'] })],
  ['Parameter mit leerem Text', kaefer(['@'], [ruf('Gruß', ''), ruf('Gruß', 'Ada')], { defs: [def('Gruß', ['Name'], b('sonst', { b: vgl(par('Name'), '=', '') }, [sagt('Hallo')], [sagt(b('verbinde', { a: 'Hallo ', b: par('Name') }))]))] })],
  ['Leerer Parameter wird nur geprüft', kaefer(['@'], [ruf('Geh', ''), ruf('Geh', '2')], { defs: [def('Geh', ['n'], b('falls', { b: vgl(par('n'), '≠', '') }, [b('wdh', { n: par('n') }, [sagt('a')])]))] })],
  ['Unbenutzter Block darf unfertig sein', kaefer(['@'], [sagt('a')], { defs: [def('Baustelle', [], b('vor'), b('falls', {}, []), setze('', '0'))] })],
  ['Zahl aus Variable, Parameter und Rechnung', kroete([setze('Seite', '40'), aendere('Seite', '-10'), ruf('Eck', v('Seite'), r(v('Seite'), '+', '1'))], { v: ['Seite'], defs: [def('Eck', ['a', 'b'], b('tvor', { n: par('a') }), b('trechts', { n: '-90' }), b('tzurueck', { n: par('b') }))] })],
  ['Schleife mit Zähler', kaefer(['@'], [setze('i', '0'), b('bis', { b: vgl(v('i'), '≥', '1500') }, [aendere('i', '1')]), sagt(v('i'))], { v: ['i'] })],
  ['Schleife mit Zufall', kaefer(['@'], [b('solange', { b: vgl(b('zufall', { a: '1', b: '3' }), '≠', '1') }, [])])],
  ['Schleife mit Zufall im Rumpf', kaefer(['@'], [setze('w', '0'), b('bis', { b: vgl(v('w'), '=', '6') }, [setze('w', b('zufall', { a: '1', b: '6' }))])], { v: ['w'] })],
  ['Schleife bis zur richtigen Antwort', kaefer(['@'], [b('bis', { b: vgl(v('a'), '=', 'ja') }, [frag('a', 'Text')])], { v: ['a'] }), ['nein', 'nein', 'nein', 'nein', 'ja']],
  ['Drehen, bis frei', kaefer(['###', '#@ ', '###'], [b('solange', { b: b('baumvorn') }, [b('links')]), b('vor')])],
  ['Pilz schieben', kaefer(['@$   '], [b('wdh', { n: '3' }, [b('vor')])])],
  ['Anzahl 0 und berechnet unter 0', kaefer(['@'], [setze('n', '0'), b('wdh', { n: '0' }, [sagt('a')]), b('wdh', { n: r(v('n'), '−', '1') }, [sagt('b')])], { v: ['n'] })],
  ['Ändern ohne Setzen', kaefer(['@'], [aendere('z', '1'), sagt(v('z'))], { v: ['z'] })],
  ['Stift hoch, dann zeichnen', kroete([b('hoch'), b('tvor', { n: '20' }), b('runter'), b('tvor', { n: '-20' }), b('punkt', { n: '0' }), b('breite', { n: '0' }), b('warte', { n: '0' })])],
  ['Menü: Wort neben Antwort, die auch eine Zahl sein kann', kaefer(['@'], [frag('auswahl', 'Text', '1, 2 oder a?'), b('sonst', { b: vgl(v('auswahl'), '=', 'a') }, [sagt('A')], [sagt('nein')])], { v: ['auswahl', 'a'] }), ['1']],
  ['Text nur hinter einer Abfrage als Zahl', kroete([ruf('Zeig', 'leer'), ruf('Zeig', '20')], { defs: [def('Zeig', ['L'], b('falls', { b: vgl(par('L'), '≠', 'leer') }, [b('tvor', { n: par('L') })]))] })],
  ['Text als Parameter, der nur verglichen wird', kaefer(['@'], [ruf('Ab', 'abc')], { defs: [def('Ab', ['s'], b('falls', { b: vgl(par('s'), '≥', '5') }, [sagt('x')]))] })],
  ['Spiel: für immer mit Taste', spiel(figur('A', hut('start', [b('immer', undefined, [b('falls', { b: b('taste', { t: 'rechts' }) }, [b('sx', { n: '8' })])])])))],
  ['Spiel: nur Tastenhut', spiel(figur('A', hut('start', []), hut('taste', [b('falls', { b: b('taste', { t: 'w' }) }, [b('sy', { n: '5' })])], 'w')))],
  ['Spiel: einmal den Rand prüfen', spiel(figur('A', hut('start', [b('falls', { b: b('beruehrt', { f: 'Rand' }) }, [b('szu', { x: '0', y: '0' })]), sagt('')])), figur('B', hut('start', [b('szeige', { f: 'A' }), sagt(b('abstand', { f: 'A' })), b('falls', { b: b('beruehrt', { f: 'A' }) }, [b('sweg')])])))],
  ['Spiel: zwei Sekunden Zeit für die Taste', spiel(figur('A', hut('start', [b('warte', { n: '2' }), b('falls', { b: b('taste', { t: 'a' }) }, [sagt('gedrückt')])])))],
];
const lauf = (s, ein) => {
  const l = new M.Lauf(s, { zufall: (() => { let z = 1; return () => (z = (z * 75) % 65537) / 65537; })() });
  if (s.welt !== 'spiel') return l.durch(ein);
  l.starte(); for (let i = 0; i < 90; i++) l.bild(i * 33, () => ein[0] ?? '1'); return l;
};
test('Richtige Programme: keine Meldung vor dem Start, im Lauf oder danach', () => {
  for (const [titel, s, ein = []] of RICHTIG) {
    assert.equal(M.vorab(M.voll(s)), null, titel);
    const l = lauf(s, [...ein]);
    assert.equal(l.fehler?.message, undefined, titel); assert.equal(l.haengt, null, titel); assert.ok(!l.wartet && !l.endlos, titel);
    assert.equal(M.danach(l)?.text, undefined, titel);
    assert.ok(M.lesbar(s), titel);
  }
});

// ---------------------------------------------------------------- Meldungen: die provozierten Fehler
const vorab = (s) => M.vorab(M.voll(s)), sagtVorab = (s, re, block) => { const x = vorab(s); assert.match(x?.text ?? '(nichts)', re); if (block) assert.equal(x.block.a, block); return x; };
const fehlerVon = (s, ein) => new M.Lauf(s).durch(ein).fehler;

test('Block aus einer anderen Welt: genannt und markiert, nichts stürzt ab', () => {
  for (const [s, re] of [[kroete([b('vor')]), /„gehe vor“ gibt es nur in der Welt „Käfer“/], [kaefer(['@'], [b('tvor', { n: '10' })]), /nur in der Welt „Schildkröte“/], [kroete([b('falls', { b: b('baumvorn') }, [])]), /„Baum vorn\?“ gibt es nur/], [kaefer(['@'], [sagt(b('xpos'))]), /„x-Position“ gibt es nur in der Welt „Spiel“/]]) {
    sagtVorab(s, re); const f = fehlerVon(s); assert.match(f.message, re); assert.ok(f.block.a);
    assert.match(M.pruefe(s, { enthaelt: 'schleife' }).at(-1).text, re);
  }
  // Auch ein unerwarteter Programmfehler bleibt nicht still
  const l = new M.Lauf(kaefer(['@'], [b('vor')])); l.tu = function* () { throw new TypeError('x is undefined'); }; const alt = console.error; console.error = () => {}; l.durch(); console.error = alt; assert.match(l.fehler.message, /schiefgegangen/);
});
test('Ziele einer Welt fallen in einer anderen nicht weg', () => {
  const s = kroete([b('wdh', { n: '1' }, [b('falls', { b: vgl('1', '<', '2') }, [])])]);
  for (const spec of [{ enthaelt: 'schleife, falls', beeren: '0' }, { steht: '1, 1' }, { welten: '@' }]) assert.deepEqual(M.pruefe(s, spec), [{ ok: false, text: 'Wähle oben die Welt „Käfer“.' }]);
  assert.match(M.pruefe(kaefer(['@'], []), { figur: 'vor 10' })[0].text, /Welt „Schildkröte“/);
});
test('Variable fehlt oder ist nicht gewählt', () => {
  const ohne = [b('frage', { t: 'n', x: 'ganze Zahl' })];
  assert.match(sagtVorab(kaefer(['@'], ohne), /braucht eine Variable/).text, /Neue Variable/);
  sagtVorab(kaefer(['@'], ohne, { v: ['Alter'] }), /noch keine Variable gewählt/, 'frage');
  assert.match(fehlerVon(kaefer(['@'], ohne, { v: ['Alter'] }), ['1']).message, /noch keine Variable gewählt/);
  const s = kaefer(['@'], [b('frage', { t: 'n', x: 'ganze Zahl' }), b('setze', { n: '1' }), b('aendere', { n: '1' })]);
  const py = M.bloeckeAlsPython(s), nsd = Z.bloeckeStruktogramm(s); assert.ok(!/undefined/.test(py + nsd), py + nsd); assert.match(py, /input\("n "\)  # Im Block „frage … und merke“ ist noch keine Variable gewählt/); assert.match(nsd, /Eingabe: … \(ganze Zahl\)/);
});
test('Python-Text bleibt ohne gewählte Variable lauffähig', async () => {
  const p = M.bloeckeAlsPython(kaefer(['@'], [b('falls', { b: vgl('1', '<', '2') }, [b('setze', { n: '1' }), b('aendere', { n: '1' })])])); assert.equal((await P.stumm(p)).fehler, null, p);
});
test('Figur: keine Vorgabe „Rand“, Meldung sagt, was zu tun ist', () => {
  const eine = M.voll({ welt: 'spiel' }); assert.equal(M.neu('szeige', eine).w, undefined); assert.equal(M.neu('abstand', eine).w, undefined); assert.equal(M.neu('beruehrt', eine).w.f, 'Rand');
  sagtVorab(spiel(figur('A', hut('start', [b('szeige')]))), /noch keine Figur gewählt.*zweite an/);
  sagtVorab(spiel(figur('A', hut('start', [b('szeige', { f: 'Rand' })]))), /„Rand“ ist hier keine Figur/);
  sagtVorab(spiel(figur('A', hut('start', [b('szeige', { f: 'Hund' })])), figur('B')), /„Hund“ gibt es nicht \(mehr\)/);
});
test('Leere Felder: Aufruf, setze-Block, Vergleich, Start', () => {
  const q = [def('Q', ['Seite'], b('tvor', { n: par('Seite') }))];
  let x = sagtVorab(kroete([ruf('Q', '')], { defs: q }), /Beim Block „Q“ fehlt der Wert für „Seite“/, 'ruf'); assert.equal(x.feld, 'p0');
  let f = fehlerVon(kroete([ruf('Q', '')], { defs: q })); assert.match(f.message, /„Q“ fehlt der Wert für „Seite“/); assert.equal(f.block.a, 'ruf');
  f = fehlerVon(kroete([setze('x', ''), b('tvor', { n: v('x') })], { v: ['x'] })); assert.match(f.message, /In „x“ steht nichts/); assert.equal(f.block.a, 'tvor'); assert.equal(f.auch.a, 'setze');
  f = fehlerVon(kaefer(['@'], [setze('x', 'abc'), aendere('x', '1')], { v: ['x'] })); assert.match(f.message, /In „x“ steht „abc“. Zum Rechnen/); assert.equal(f.auch.a, 'setze');
  sagtVorab(kaefer(['@'], [b('falls', { b: vgl('', '=', '') }, [])]), /fehlen beide Werte/, 'vergleich');
  sagtVorab(kaefer(['@'], [b('falls', { b: vgl('', '<', '3') }, [])]), /fehlt links ein Wert/);
  sagtVorab(kaefer(['@'], [b('falls', { b: vgl(v('a'), '<', '') }, [])], { v: ['a'] }), /fehlt rechts ein Wert/);
  sagtVorab(kaefer(['@'], [b('falls', { b: vgl('3', '=', '') }, [])]), /fehlt rechts/);
  assert.match(fehlerVon(kaefer(['@'], [b('falls', { b: vgl('', '=', '') }, [sagt('wahr!')])])).message, /beide/);
  sagtVorab(kaefer(['@'], [], { defs: [def('Los', [], b('vor'))] }), /steht noch nichts\. Dein Block „Los“ läuft erst/);
  assert.equal(vorab(kaefer(['@'], [])).leer, true); assert.match(vorab(kaefer(['@'], [])).text, /noch leer/);
});
test('Variablenname oder Tausenderpunkt eingetippt', () => {
  const m = { v: ['Alter', 'Länge'] };
  sagtVorab(kaefer(['@'], [setze('Alter', '4'), b('sonst', { b: vgl('Alter', '<', '6') }, [sagt('Kind')], [sagt('erwachsen')])], m), /„Alter“ ist hier nur ein Wort.*aus „Variablen“/, 'vergleich');
  sagtVorab(kroete([b('tvor', { n: 'länge' })], m), /„länge“ ist hier nur ein Wort. Zieh den runden Block „Länge“/);
  assert.match(fehlerVon(kroete([b('tvor', { n: 'Länge' })], m)).message, /nur ein Wort/);
  assert.match(fehlerVon(kaefer(['@'], [setze('Alter', '4'), b('falls', { b: vgl('Länge', '=', v('Alter')) }, [])], m)).message, /„Länge“ ist hier nur ein Wort/);
  const q = { defs: [def('Q', ['Seite'], b('tvor', { n: 'Seite' }))] };
  sagtVorab(kroete([ruf('Q', '5')], q), /„Seite“ ist hier nur ein Wort.*definiere/); assert.match(fehlerVon(kroete([ruf('Q', '5')], q)).message, /definiere/);
  sagtVorab(kaefer(['@'], [sagt(r('1.000', '+', '1'))]), /ohne Tausenderpunkt: 1000 statt 1\.000/);
  assert.match(fehlerVon(kaefer(['@'], [frag('Alter')], m), ['1.000']).message, /1000 statt 1\.000/);
  assert.match(fehlerVon(kaefer(['@'], [setze('Alter', '1.000'), sagt(r(v('Alter'), '+', '1'))], m)).message, /In „Alter“ steht „1\.000“.*ohne Tausenderpunkt/);
  assert.equal(new M.Lauf(kaefer(['@'], [sagt('1.000')])).durch().aus[0], '1.000');
});
test('Antworten: erst prüfen, dann weitergeben', () => {
  for (const [x, art, re] of [['', 'ganze Zahl', /Gib eine Zahl ein/], ['zwölf', 'ganze Zahl', /nur die Zahl ein/], ['12 Jahre', 'Kommazahl', /ohne Wörter und Einheiten/], ['1.234,5', 'Kommazahl', /1234,5/], ['1,5', 'ganze Zahl', /keine ganze Zahl/]]) assert.match(M.antwortFehler(x, art), re, x);
  for (const [x, art] of [['', 'Text'], ['zwölf', 'Text'], ['12', 'ganze Zahl'], [' -3 ', 'ganze Zahl'], ['3,5', 'Kommazahl'], ['3.5', 'Kommazahl'], ['3.141', 'Kommazahl']]) assert.equal(M.antwortFehler(x, art), '', x);
});
test('Schleifen, die nie aufhören, werden erkannt und genannt', () => {
  const frei = ['   ', ' @ ', '   '];
  for (const s of [kaefer(frei, [b('solange', { b: b('nicht', { a: b('baumvorn') }) }, [b('links')])]), kaefer(frei, [b('immer', undefined, [])]), kaefer(frei, [b('bis', { b: b('aufbeere') }, [b('links'), b('links')])]), kroete([b('immer', undefined, [b('tvor', { n: '50' }), b('trechts', { n: '90' })])]), kaefer(['@'], [b('solange', { b: vgl(v('x'), '<', '3') }, [])], { v: ['x'] })]) {
    const l = new M.Lauf(s).durch(); assert.ok(l.haengt, JSON.stringify(s)); assert.ok(l.endlos);
  }
  assert.match(M.pruefe(kaefer(frei, [b('immer', undefined, [b('links')])]), { beeren: '0' })[0].text, /„wiederhole für immer“: Die Schleife hört nie auf/);
});
test('Erkennung der Endlosschleife: nie falsch (zufällige Programme gegen einen Lauf ohne Erkennung)', () => {
  let z = 7; const zufall = (n) => (z = (z * 48271) % 2147483647) % n, aus = (...l) => l[zufall(l.length)];
  const frage = () => aus(b('baumvorn'), b('baumlinks'), b('baumrechts'), b('aufbeere'), b('pilzvorn'), vgl(v('x'), aus('<', '>', '='), aus('0', '2', '5')), b('nicht', { a: b('baumvorn') }));
  const befehle = (t) => Array.from({ length: 1 + zufall(3) }, () => (t < 2 && !zufall(3) ? aus(b('solange', { b: frage() }, befehle(t + 1)), b('bis', { b: frage() }, befehle(t + 1)), b('falls', { b: frage() }, befehle(t + 1)), b('wdh', { n: aus('2', '3') }, befehle(t + 1))) : aus(b('vor'), b('links'), b('rechts'), b('ablegen'), b('aufheben'), aendere('x', aus('1', '-1', '0')), setze('x', '0'))));
  let erkannt = 0;
  for (let i = 0; i < 4000; i++) {
    const s = kaefer(['#####', '#@ .#', '# $ #', '#   #', '#####'], befehle(0), { v: ['x'] }), mit = new M.Lauf(s).durch([], 4000);
    if (!mit.haengt) continue;
    erkannt++;
    const ohne = new M.Lauf(s); ohne.wache = () => () => {}; ohne.durch([], 40000);
    assert.ok(ohne.endlos, JSON.stringify(s));
  }
  assert.ok(erkannt > 100, `nur ${erkannt} Fälle erkannt`);
});
test('Stille Ergebnisse bekommen einen Hinweis', () => {
  const nach = (s) => M.danach(lauf(s, []))?.text ?? '';
  assert.match(nach(kroete([b('tvor', { n: v('Länge') })], { v: ['Länge'] })), /„Länge“ hat nie einen Wert bekommen.*setze Länge auf/);
  assert.match(nach(kaefer(['@'], [b('wdh', { n: '-3' }, [b('links')])])), /kleiner als 0/);
  assert.match(nach(kaefer(['@'], [b('wdh', { n: '2,5' }, [b('links')])])), /Statt 2,5-mal wurde 3-mal/);
  assert.match(nach(kroete([b('breite', { n: '-5' })])), /Stiftbreite -5/);
  assert.match(nach(kroete([b('hoch'), b('tvor', { n: '20' })])), /Stift war gehoben/);
  const einmal = spiel(figur('A', hut('start', [b('falls', { b: b('taste', { t: 'rechts' }) }, [b('sx', { n: '10' })])])));
  assert.match(nach(einmal), /wiederhole für immer/); assert.equal(M.danach(lauf(einmal, [])).block.a, 'falls');
  // Läuft das Spiel erst eine Weile, konnte man drücken: kein Hinweis
  assert.equal(nach(spiel(figur('A', einmal.spiel.figuren[0].skripte[0]), figur('B', hut('start', [b('wdh', { n: '40' }, [b('sx', { n: '1' })])])))), '');
});
test('Käfer: Rand und Pilz sagen, was im Weg ist', () => {
  assert.match(fehlerVon(kaefer(['@'], [b('vor')])).message, /Vor ihm ist die Welt zu Ende/);
  for (const [karte, re] of [['@$#', /Dahinter steht ein Baum/], ['@$$', /noch ein Pilz/], ['@$', /Welt zu Ende/]]) assert.match(fehlerVon(kaefer([karte], [b('vor')])).message, re);
});
test('Prüfkarte: Bausteine verständlich, Block beim Namen, Stelle, andere Welt', () => {
  const texte = M.pruefe(kaefer(['@'], []), { enthaelt: 'schleife, sonst, variable, berührt' }).map((x) => x.text).join('\n');
  assert.match(texte, /Es fehlt noch eine Schleife\. Zu finden unter „Ablauf“/); assert.match(texte, /„falls … dann … sonst“/); assert.match(texte, /„setze“ oder „ändere“/); assert.match(texte, /„berührt …\?“/); assert.match(texte, /noch leer/);
  const nur = kaefer(['@ . #'], [b('wdh', { n: '3' }, [b('vor'), b('falls', { b: b('aufbeere') }, [b('aufheben')])])]), erg = M.pruefe(nur, { beeren: '0', welten: '@. ..#\n@  #' });
  assert.equal(erg[0].ok, true); assert.ok(!erg[0].karte);
  assert.match(erg[2].text, /^Andere Welt 2: Beim Block „gehe vor“: Der Käfer ist gegen einen Baum/); assert.deepEqual(erg[2].karte, ['@  #']); assert.equal(erg[2].stelle.pfad, '0.k.0.k.0'); assert.equal(erg[2].stelle.welt, 'kaefer');
  const h = M.pruefe(spiel(figur('A', hut('start', [b('immer', undefined, [b('sx', { n: 'zehn' })])])), figur('B')), { welt: 'spiel', enthaelt: 'immer' });
  assert.deepEqual(h.map((x) => x.ok), [true, false]); assert.match(h[1].text, /^Figur „A“: Beim Block „ändere x um zehn“: „zehn“ ist keine Zahl/); assert.equal(h[1].stelle.figur, 'A'); assert.equal(h[1].stelle.pfad, '0.k.0.k.0');
  const gut = M.pruefe(spiel(figur('A', hut('start', [b('immer', undefined, [b('sx', { n: '10' })])]))), { welt: 'spiel', enthaelt: 'immer' });
  assert.equal(gut.at(-1).art, 'hinweis'); assert.match(gut.at(-1).text, /„Start“ aus/);
});
test('Bild: Hinweis ohne Lösung', () => {
  const eck = (n, seite, winkel, vorher = []) => kroete([...vorher, b('wdh', { n }, [b('tvor', { n: seite }), b('trechts', { n: winkel })])]), sagtBild = (s) => M.pruefe(s, { figur: 'wdh 4 [vor 100 rechts 90]' })[0].text;
  assert.match(sagtBild(eck('4', '50', '90')), /zu klein/); assert.match(sagtBild(eck('4', '150', '90')), /zu groß/); assert.match(sagtBild(eck('3', '100', '90')), /weniger gezeichnet/); assert.match(sagtBild(eck('4', '100', '60')), /Winkel|verlangt/);
  assert.match(sagtBild(eck('4', '100', '90', [b('trechts', { n: '45' })])), /gedreht/); assert.match(sagtBild(eck('4', '100', '90', [b('hoch')])), /Stift ist gehoben/);
  for (const s of [eck('4', '100', '90'), eck('8', '100', '90'), eck('4', '100', '-90'), eck('4', '100', '90', [b('trechts', { n: '90' })])]) assert.equal(sagtBild(s), 'Das Bild stimmt.');
});
test('Fremde oder beschädigte Dateien: deutscher Satz statt Programmfehler', async () => {
  const { kennt } = await import('../apps/bloecke/dateien.js');
  for (const s of [kaefer(['@'], [{ a: 'neuerblock' }]), { welt: 'kaefer', kaefer: { karte: ['@'], skripte: null } }, { welt: 'spiel', spiel: { figuren: [{ id: 'a' }] } }, kaefer(['@'], [b('wdh', { n: { a: 'toString' } }, [])])]) assert.throws(() => kennt(s), /diese Fassung nicht kennt/);
  assert.equal(kennt({ welt: 'kaefer' }), null); assert.equal(kennt({}), null);
  for (const x of BEISPIELE) assert.ok(kennt(x.stand()), x.titel);
});
