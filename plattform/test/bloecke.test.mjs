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
});
