import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../apps/ki/modell.js';
import { BEISPIELE, form } from '../apps/ki/beispiele.js';
const b = (t) => structuredClone(BEISPIELE.find((x) => x.titel.includes(t)).stand), nah = (a, c, e = 0.006) => assert.ok(Math.abs(a - c) < e, `${a} statt ${c}`);

test('Nachbarn wie im Kurs', () => { const s = b('rot oder blau'), m = M.modellFuer(s), z = M.neuerFall(s), l = m.nachbarn(z); assert.deepEqual(l.map((x) => s.zeilen[x.j][0]), ['P4', 'P3', 'P5', 'P2', 'P7', 'P6', 'P1']); nah(l[0].d, 1); nah(l[1].d, 2.236); nah(l[6].d, 5.657); assert.equal(m.sage(z).klasse, 'Blau'); s.knn.k = 5; assert.equal(M.modellFuer(s).sage(z).klasse, 'Rot'); });
test('Baum wie im Kurs: Fehlerzahlen, Aufbau, neuer Fall', () => {
  const s = b('Mensa'), m = M.modellFuer(s), w = m.wurzel; assert.deepEqual(w.moeglich.map((x) => [s.spalten[x.merkmal], x.fehler]), [['Nachmittagsunterricht', 2], ['Wetter', 3], ['Stufe', 3]]); assert.equal(s.spalten[w.kinder[0].knoten.merkmal], 'Stufe'); assert.equal(s.spalten[w.kinder[1].knoten.merkmal], 'Wetter'); assert.equal(m.sage(M.neuerFall(s)).klasse, 'ja'); assert.equal(M.bewerte(s, m, s.zeilen.map((_, i) => i)).richtig, 10); assert.equal(m.tief, 2); assert.equal(m.blaetter, 4); s.baum.tiefe = 1; assert.equal(M.modellFuer(s).sage(M.neuerFall(s)).klasse, 'nein');
  const f = M.voll({ ...M.leseTabelle('Nr.;Bodenfrost;Regen;Fahrrad\n1;ja;ja;nein\n2;ja;nein;ja\n3;nein;nein;ja\n4;nein;ja;nein'), offen: 'baum' }), g = M.passeAn(f); assert.deepEqual([g.ziel, g.merkmale], [3, [1, 2]]); const r = M.modellFuer(g); assert.equal(g.spalten[r.wurzel.merkmal], 'Regen'); assert.equal(r.blaetter, 2); const o = b('Baum: Obst'); assert.ok(M.modellFuer(o).wurzel.schwelle > 50); assert.ok(M.regelText(o, M.modellFuer(o).wurzel).includes('≤'));
});
test('Entropie und Informationsgewinn wie in der Vertiefung', () => {
  const s = M.voll({ ...M.passeAn(M.voll(M.leseTabelle('Nr.;Bodenfrost;Fahrrad\n1;Ja;Nein\n2;Ja;Nein\n3;Nein;Ja\n4;Nein;Nein'))), offen: 'baum', baum: { tiefe: 3, mass: 'entropie' } }), a = M.modellFuer(s).wurzel.moeglich[0]; nah(a.entropie, 0.5); nah(a.gewinn, 0.311);
});
test('Meldungen zu falschen Merkmalen und leeren Spalten', () => {
  const s = b('Mensa'); s.offen = 'baum'; const mit = { ...s, merkmale: [0, ...s.merkmale] }, p = M.pruefe(mit, { verfahren: 'baum', ohne: 'Nr.', training: '100', fall: 'nein; Regen; Sek II -> ja' }); assert.match(p.at(-1).text, /„Nr\.“ darf kein Merkmal sein/); assert.ok(!p.at(-1).ok); assert.ok(M.pruefe(s, { verfahren: 'baum', ohne: 'Nr.' }).every((x) => x.ok));
  const k = M.voll({ spalten: ['x', 'neu', 'Klasse'], zeilen: [['1', '', 'a'], ['2', '', 'b']], ziel: 2, merkmale: [0, 1], offen: 'knn' }); assert.match(M.fehlt(k), /„neu“ ist noch leer/);
});
test('Baum: Klassennamen in den Knoten sind nicht stumm abgeschnitten', async () => {
  const Z = await import('../apps/ki/zeichnen.js'), s = M.voll({ spalten: ['g', 'Sorte'], zeilen: [['1', 'Zwetschge'], ['2', 'Stachelbeere'], ['3', 'Wassermelonenstück']], ziel: 1, merkmale: [0], offen: 'baum' }), h = Z.baumBild(s, M.modellFuer(s));
  assert.match(h, /1 Stachelbeere/); assert.match(h, /1 Wassermelon…/);
});
test('Regression wie im Kurs', () => { const l = M.punkte(b('Lernzeit')), g = M.besteGerade(l); nah(g.m, 1.6); nah(g.b, 1.5); nah(g.sse, 0.2); nah(M.sse(l, 1.5, 2), 0.5); nah(M.sse(l, 1, 3), 2); });
test('k-Means wie im Kurs: Schritte, SSE 21,5 und 6', () => { const s = b('Abholstationen'), l = M.punkte(s), st = M.startZentren(s, l); let r = M.kmeans(l, st, 1); assert.deepEqual(r.zu, [0, 1, 0, 1, 1, 1]); r = M.kmeans(l, st, 2); assert.deepEqual(r.z, [[1, 2], [4.75, 3.25]]); nah(r.sse, 21.5); r = M.kmeans(l, st); assert.ok(r.fertig); nah(r.sse, 6); nah(r.z[1][0], 5.667); const e = M.ellbogen(l); assert.ok(e.every((x, i) => !i || x <= e[i - 1] + 1e-9)); nah(e[1], 6); nah(M.ellbogen([[1, 1], [2, 1], [4, 3], [5, 4]].map(([x, y]) => ({ x, y })))[1], 1.5); });
test('Netz: Gradient stimmt, Ring und XOR werden gelernt, ohne versteckte Schicht nicht', () => {
  const X = [[0.3, -0.7], [1.1, 0.4], [-0.5, 0.9]], Y = [0, 1, 1], n = M.netzNeu([2, 3, 2], 5, 'sigmoid'), verlust = () => X.reduce((a, x, i) => a - Math.log(M.vorwaerts(n, x).at(-1)[Y[i]]), 0) / 3, vorher = verlust(); nah(M.epoche(n, X, Y, 0), vorher, 1e-9); const s0 = n.schichten[0], g = s0.mw[1] / 0.1, w = s0.w[1], e = 1e-5; s0.w[1] = w + e; const hi = verlust(); s0.w[1] = w - e; const lo = verlust(); s0.w[1] = w; nah((hi - lo) / 2 / e, g, 1e-6);
  const s = b('innen'); s.netz.gelernt = 300; const t = M.teile(s), m = M.modellFuer(s); assert.ok(m.verlauf.at(-1) < m.verlauf[0] / 3); assert.ok(M.bewerte(s, m, t.test).genau > 0.95); const x = b('XOR'); x.netz.gelernt = 400; assert.ok(M.bewerte(x, M.modellFuer(x), M.teile(x).training).genau < 0.8); x.netz.schichten = [4]; assert.ok(M.bewerte(x, M.modellFuer(x), M.teile(x).test).genau === 1); x.netz.aktiv = 'sigmoid'; x.netz.gelernt = 900; assert.ok(M.bewerte(x, M.modellFuer(x), M.teile(x).test).genau > 0.9);
});
test('Aufteilen, Tabelle lesen und schreiben', () => { const s = b('Nachbarn: Obst'), t = M.teile(s); assert.equal(t.test.length, 13); assert.equal(new Set([...t.test, ...t.training]).size, 42); const r = M.leseTabelle('Name,Größe,"Art, genau"\nA,"1,5",x\nB,2,"y ""z"""'); assert.deepEqual(r.zeilen[1], ['B', '2', 'y "z"']); assert.deepEqual(M.leseTabelle(M.alsTabelle(r)), r); assert.deepEqual(M.leseTabelle('1;2\n3;4').spalten, ['Spalte 1', 'Spalte 2']); assert.equal(M.zahl('−1,5'), -1.5); assert.ok(Number.isNaN(M.zahl('1a'))); assert.throws(() => M.leseTabelle(' ')); });
test('Bilder werden erkannt', () => { const s = b('Kreis'), z = M.zufall(99); for (const art of ['netz', 'knn']) { s.bilder.art = art; const m = M.bilderModell(s.bilder); let r = 0; for (let i = 0; i < 60; i++) { const n = ['Kreis', 'Dreieck', 'Kreuz'][i % 3]; if (m.sage(form(n, z)).klasse === n) r++; } assert.ok(r >= 57, `${art}: ${r} von 60`); } s.bilder.art = 'knn'; assert.ok(M.bilderPruefen(s.bilder).richtig >= 22); });
test('Prüfen, Bericht, Beispiele', async () => {
  assert.ok(M.pruefe(b('rot'), { verfahren: 'knn', k: '3', fall: '5;5 -> Blau', zeilen: '7', ziel: 'Klasse', neu: '5; 5' }).every((x) => x.ok)); assert.ok(!M.pruefe(b('rot'), { verfahren: 'knn', fall: '5;5 -> Rot' })[1].ok); const k = b('Abholstationen'); assert.ok(!M.pruefe(k, { verfahren: 'kmeans', sse: '6' })[1].ok); k.kmeans.schritt = 5; assert.ok(M.pruefe(k, { verfahren: 'kmeans', sse: '6' }).every((x) => x.ok)); assert.ok(M.pruefe(b('Kreis'), { verfahren: 'bilder', klassen: '3', jeklasse: '8' }).every((x) => x.ok)); assert.ok(!M.pruefe({}, {})[0].ok);
  const { bericht } = await import('../apps/ki/bericht.js'); for (const x of BEISPIELE) { const t = bericht(x.stand); assert.ok(t.length > 300, x.titel); assert.ok(!/undefined|NaN|\[object/.test(t), x.titel); } assert.equal(bericht(M.leer()), '');
});

// ---------------------------------------------------------------- Meldungen
test('Tabelle als Text: verschobene Werte und offene Anführungszeichen werden nicht still übernommen', () => {
  assert.throws(() => M.leseTabelle('x,y,klasse\n1,5,2,0,rot\n2,5,3,0,blau'), /Zeile 2 hat 5 Werte, die Kopfzeile nur 3.*Dezimalkomma/);
  assert.throws(() => M.leseTabelle('x;y;k\n1;2;"a\n3;4;b\n5;6;a'), /In Zeile 2 beginnt ein Anführungszeichen/);
  assert.throws(() => M.leseTabelle('name,kommentar\nAnna,gut, aber langsam'), /Zeile 2 hat 3 Werte.*Anführungszeichen/);
  for (const [t, zeilen] of [['a;b;c\n1;2;3;\n4;5;6;', 2], ['x;y;k\n1,5;2,0;rot', 1], ['Name,Wert\n"Müller, Jan",3', 1], ['a\tb\n1,5\t2', 1], ['x;y\n"zwei\nZeilen";2', 1], ['1,5,2\n3,4', 2]]) assert.equal(M.leseTabelle(t).zeilen.length, zeilen, t);
  for (const x of BEISPIELE) { const s = M.voll(x.stand); if (M.gefuellt(s).length) assert.equal(M.leseTabelle(M.alsTabelle(s)).zeilen.length, M.gefuellt(s).length, x.titel); assert.deepEqual(M.krumm(s), [], x.titel); }
});
test('Ein Buchstabe in einer Zahlenspalte wird mit Zeile genannt, leere Zeilen sind keine Daten', () => {
  const s = M.voll({ spalten: ['Gewicht', 'Länge', 'Art'], zeilen: [['150', '10', 'a'], ['170', '11', 'b'], ['1,20', '12', 'a'], ['12O', '13', 'b'], ['160', '14', 'a']], ziel: 2, merkmale: [0, 1], x: 0, y: 1 });
  assert.equal(M.sagKrumm(s, M.krumm(s)[0]), 'In „Gewicht“, Zeile 4 steht „12O“, das ist keine Zahl.');
  assert.match(M.fehlt(s, 'regression'), /Zeile 4 steht „12O“/);
  assert.deepEqual(M.krumm(M.voll({ spalten: ['Größe'], zeilen: [['S'], ['M'], ['38'], ['40']] })), [], 'gemischte Textspalte');
  const leer = M.voll({ zeilen: [['', '', ''], ['', '', ''], ['', '', ''], ['', '', '']] });
  for (const a of ['knn', 'baum', 'netz', 'regression', 'kmeans']) assert.match(M.fehlt(leer, a), /Es gibt noch keine Daten/, a);
  assert.match(M.pruefe(leer, { zeilen: '8' })[0].text, /hat 0 Zeilen/);
});
test('Tippfehler in einer Zahlenspalte: wird auch genannt, wenn die Spalte beim Einlesen abgewählt wurde', () => {
  const s = M.passeAn(M.voll(M.leseTabelle('Gewicht;Länge;Art\n150;12;A\n170;13;A\n12O;18;B\n160;20;B\n180;14;A')));
  assert.deepEqual(s.merkmale, [1]); assert.equal(M.textGeworden(s).wert, '12O');
  assert.equal(M.textGeworden(M.passeAn(M.voll(M.leseTabelle('Nr.;Länge;Art\n1;12;A\n2;13;A\n3a;18;B\n4;20;B\n5;14;A')))), null);
});
