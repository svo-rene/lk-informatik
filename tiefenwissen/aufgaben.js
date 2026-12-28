'use strict';
// Aufgaben mit immer neuen Zahlen. Jede Vorlage gibt eine Frage im selben Format wie fragen.json zurück.
const wz = (a, b) => a+Math.floor(Math.random()*(b-a+1));          // ganze Zufallszahl von a bis b
const von = l => l[Math.floor(Math.random()*l.length)];
const dz = x => String(+x.toFixed(4)).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d)(?=,|$))/g, m => x >= 10000 ? '.' : '');
const bin = (n, l = 0) => n.toString(2).padStart(l, '0');
const zahlF = (frage, loesung, einheit, erklaerung, mehr) => ({ typ:'zahl', frage, loesung:+loesung.toFixed(6), einheit, erklaerung, ...mehr });
const wahlF = (frage, richtig, falsch, erklaerung, mehr) => ({ typ:'auswahl', frage, antworten:[richtig, ...[...new Set(falsch)].filter(x => x !== richtig).slice(0, 3)], richtig:[0], erklaerung, ...mehr });
const VORLAGEN = {
  bits:[
    [2, () => { const n = wz(4, 15); return zahlF(`Welche Dezimalzahl ist die Binärzahl ${bin(n)}?`, n, undefined, `Stellenwerte 8, 4, 2, 1 von links nach rechts: ${[8,4,2,1].filter(w => n & w).join(' + ')} = ${n}.`); }],
    [3, () => { const n = wz(17, 63); return zahlF(`Welche Dezimalzahl ist die Binärzahl ${bin(n)}?`, n, undefined, `Addiere die Stellenwerte, an denen eine 1 steht: ${[32,16,8,4,2,1].filter(w => n & w).join(' + ')} = ${n}.`); }],
    [2, () => { const n = wz(5, 15); return wahlF(`Wie schreibt man ${n} als Binärzahl?`, bin(n), [bin(n^1), bin(n^2), bin(n > 7 ? n^4 : n+8), bin(n+3)], `${n} = ${[8,4,2,1].filter(w => n & w).join(' + ')}. An diesen Stellen steht eine 1.`); }],
    [2, () => { const n = von([4,5,6,7]); return zahlF(`Wie viele verschiedene Werte kann man mit ${n} Bit darstellen?`, 2**n, undefined, `Jedes weitere Bit verdoppelt die Anzahl: ${Array(n).fill(2).join(' · ')} = ${2**n}.`); }],
    [2, () => { const k = von([5,8,10]), n = wz(3, 9); return zahlF(`Ein Lied hat ${k} Megabyte. Wie viel Speicher brauchen ${n*10} solche Lieder?`, k*n*10, 'Megabyte', `${n*10} · ${k} Megabyte = ${dz(k*n*10)} Megabyte.`); }],
    [2, () => { const n = wz(3, 12); return zahlF(`Wie viele Bit sind ${n} Byte?`, n*8, 'Bit', `Ein Byte hat 8 Bit, also ${n} · 8 = ${n*8}.`); }],
    [3, () => { const mb = von([5,10,15,20,25]), g = von([4,8,10,20,40]), t = mb*8/g; return zahlF(`Eine Datei hat ${mb} Megabyte. Die Leitung schafft ${g} Megabit pro Sekunde. Wie lange dauert der Download?`, t, 'Sekunden', `${mb} Megabyte sind ${mb*8} Megabit. ${mb*8} : ${g} = ${dz(t)}.`); }],
    [2, () => { const w = von(['HALLO','DRACHE','SCHWERT','TURM','BOSS 7','LEVEL UP']); return zahlF(`Jedes Zeichen braucht 1 Byte, auch ein Leerzeichen. Wie viele Byte braucht „${w}“?`, w.length, 'Byte', `„${w}“ hat ${w.length} Zeichen${w.includes(' ') ? ', das Leerzeichen zählt mit' : ''}.`); }],
    [3, () => { const b = von([8,10,16,20]), h = von([5,8,10]); return zahlF(`Ein Schwarz-Weiß-Bild hat ${b} mal ${h} Pixel. Jedes Pixel braucht 1 Bit. Wie viele Byte sind das?`, b*h/8, 'Byte', `${b} · ${h} = ${b*h} Pixel, also ${b*h} Bit. ${b*h} : 8 = ${b*h/8} Byte.`); }],
    [2, () => { const n = wz(2, 9); return zahlF(`Wie viele Kilobyte sind ${n} Megabyte? Rechne mit 1000.`, n*1000, 'Kilobyte', `Ein Megabyte sind 1000 Kilobyte, also ${n} · 1000.`); }]
  ],
  algo7:[
    [1, () => { const a = wz(3, 9), b = von([5,10,20]); return zahlF('Wie viele Schritte geht die Figur insgesamt?', a*b, 'Schritte', `Die Schleife läuft ${a}-mal, also ${a} · ${b} = ${a*b}.`, { code:`wiederhole ${a} mal:\n    gehe ${b} Schritte` }); }],
    [2, () => { const a = wz(2, 5), b = wz(2, 5); return zahlF('Wie oft springt die Figur?', a*b, 'Mal', `Die innere Schleife läuft bei jedem der ${a} äußeren Durchläufe ${b}-mal: ${a} · ${b} = ${a*b}.`, { code:`wiederhole ${a} mal:\n    wiederhole ${b} mal:\n        springe` }); }],
    [2, () => { const a = wz(1, 9), b = wz(2, 5), n = wz(3, 5); return zahlF('Welchen Wert hat „punkte“ am Ende?', a+b*n, undefined, `Start ${a}, dann ${n}-mal ${b} dazu: ${a} + ${n*b} = ${a+b*n}.`, { code:`setze punkte auf ${a}\nwiederhole ${n} mal:\n    ändere punkte um ${b}` }); }],
    [2, () => { const g = wz(8, 14), x = wz(6, 16); return wahlF('Was sagt die Figur?', x > g ? 'Gewonnen' : 'Weiter', [x > g ? 'Weiter' : 'Gewonnen', 'Beides nacheinander', 'Gar nichts'], `${x} ist ${x > g ? '' : 'nicht '}größer als ${g}${x === g ? ', sondern gleich' : ''}. Also läuft der ${x > g ? 'Wenn' : 'Sonst'}-Teil.`, { code:`setze punkte auf ${x}\nwenn punkte > ${g}:\n    sage "Gewonnen"\nsonst:\n    sage "Weiter"` }); }],
    [3, () => { const [n, w] = von([[3,120],[4,90],[5,72],[6,60],[8,45],[9,40],[10,36]]); return zahlF(`Eine Figur zeichnet ein regelmäßiges ${n}-Eck. Um wie viel Grad dreht sie sich an jeder Ecke?`, w, 'Grad', `Einmal rundherum sind 360 Grad, verteilt auf ${n} Ecken: 360 : ${n} = ${w}.`); }],
    [3, () => { const s = wz(5, 20), a = wz(2, 4), b = wz(1, 6); return zahlF('Welchen Wert hat x am Ende?', (s+b)*a, undefined, `Erst wird addiert, dann multipliziert: (${s} + ${b}) · ${a} = ${(s+b)*a}.`, { code:`setze x auf ${s}\nändere x um ${b}\nsetze x auf x · ${a}` }); }],
    [3, () => { const d = wz(4, 15), l = d*wz(2, 6)+wz(1, d-1), z = Math.ceil(l/d)*d; return zahlF('Die Figur startet bei x = 0. Bei welchem x bleibt sie stehen?', z, undefined, `Sie springt in Schritten von ${d}: Bei ${z-d} ist ${l} noch nicht erreicht, bei ${z} schon.`, { code:`wiederhole bis x ≥ ${l}:\n    ändere x um ${d}` }); }]
  ],
  algo:[
    [2, () => { const a = wz(1, 9), b = wz(1, 9), k = wz(2, 5); return zahlF('Welchen Wert hat b am Ende?', a+k*(a+b), undefined, `a wird ${a} + ${b} = ${a+b}. Danach ist b = ${a} + ${k} · ${a+b} = ${a+k*(a+b)}.`, { code:`a = ${a}\nb = ${b}\nc = a\na = a + b\nb = c + ${k} * a` }); }],
    [2, () => { const s = wz(20, 60), d = wz(3, 9), n = Math.ceil(s/d); return zahlF('Wie oft wird die Schleife durchlaufen?', n, 'Mal', `Nach ${n} Durchläufen ist x = ${s-n*d}, also nicht mehr größer als 0.`, { code:`x = ${s}\nsolange x > 0:\n    x = x - ${d}` }); }],
    [3, () => { const n = wz(3, 6); return zahlF('Welcher Wert wird ausgegeben?', n*(n+1)/2, undefined, `Addiert werden alle Zahlen von 1 bis ${n}: ${Array.from({ length:n }, (_, i) => i+1).join(' + ')} = ${n*(n+1)/2}.`, { code:`summe = 0\nfür i von 1 bis ${n}:\n    summe = summe + i\ngib summe aus` }); }],
    [2, () => { const l = [wz(10, 40), wz(10, 40), wz(10, 40), wz(10, 40)], m = Math.max(...l); return zahlF(`Die Liste ist ${l.join(', ')}. Welcher Wert steht am Ende in m?`, m, undefined, `Der Algorithmus merkt sich immer den größten Wert bisher. Am Ende ist das ${m}.`, { code:'m = erstes Element\nfür jedes x in der Liste:\n    wenn x > m:\n        m = x' }); }],
    [3, () => { const n = von([8,16,32,64,128]); return zahlF(`Du suchst in ${n} sortierten Karten und halbierst jedes Mal den Rest. Nach wie vielen Halbierungen ist nur noch eine Karte übrig?`, Math.log2(n), 'Halbierungen', `${n} lässt sich ${Math.log2(n)}-mal halbieren, bis 1 übrig bleibt.`); }]
  ],
  python:[
    [2, () => { const a = wz(12, 60), b = wz(3, 9); return zahlF('Was gibt das Programm aus?', a%b, undefined, `% liefert den Rest: ${a} : ${b} = ${Math.floor(a/b)} Rest ${a%b}.`, { code:`print(${a} % ${b})` }); }],
    [2, () => { const a = wz(12, 60), b = wz(3, 9); return zahlF('Was gibt das Programm aus?', Math.floor(a/b), undefined, `// teilt ganzzahlig: ${b} passt ${Math.floor(a/b)}-mal in ${a}.`, { code:`print(${a} // ${b})` }); }],
    [2, () => { const a = wz(1, 4), b = wz(6, 12), s = wz(2, 3); let r = 0, n = 0; for(let i=a;i<b;i+=s){ r += i; n++; } return zahlF('Was gibt das Programm aus?', r, undefined, `range(${a}, ${b}, ${s}) liefert ${Array.from({ length:n }, (_, i) => a+i*s).join(', ')}. Die Summe ist ${r}.`, { code:`s = 0\nfor i in range(${a}, ${b}, ${s}):\n    s += i\nprint(s)` }); }],
    [2, () => { const l = Array.from({ length:5 }, () => wz(1, 20)), i = wz(1, 4); return zahlF('Was gibt das Programm aus?', l[i], undefined, `Python zählt ab 0. Index ${i} ist also das ${i+1}. Element: ${l[i]}.`, { code:`z = [${l.join(', ')}]\nprint(z[${i}])` }); }],
    [3, () => { const n = wz(3, 5), f = Array.from({ length:n }, (_, i) => i+1).reduce((a, b) => a*b); return zahlF('Was gibt das Programm aus?', f, undefined, `Die Funktion multipliziert von ${n} bis 1: ${Array.from({ length:n }, (_, i) => n-i).join(' · ')} = ${f}.`, { code:`def f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 1)\nprint(f(${n}))` }); }],
    [3, () => { const l = Array.from({ length:5 }, () => wz(1, 20)), g = 10, k = l.filter(x => x > g).length; return zahlF('Was gibt das Programm aus?', k, undefined, `Gezählt werden die Werte über ${g}: ${l.filter(x => x > g).join(', ') || 'keiner'}. Das sind ${k}.`, { code:`z = [${l.join(', ')}]\nn = 0\nfor x in z:\n    if x > ${g}:\n        n += 1\nprint(n)` }); }]
  ],
  netz:[
    [2, () => { const k = wz(1, 9), w = von(['HUND','BURG','CODE','NETZ','MOND','ZAUN']), c = t => [...t].map(x => String.fromCharCode((x.charCodeAt(0)-65+k)%26+65)).join(''), v = (t, s) => [...t].map(x => String.fromCharCode((x.charCodeAt(0)-65+s+26)%26+65)).join(''); return wahlF(`Verschlüssele „${w}“ mit der Caesar-Verschiebung ${k}.`, c(w), [v(w, k+1), v(w, -k), v(w, k-1), v(w, k+2)], `Jeder Buchstabe rückt ${k === 1 ? 'eine Stelle' : k+' Stellen'} weiter, aus ${w[0]} wird ${c(w[0])}. Nach Z geht es bei A weiter.`); }]
  ],
  prozent:[
    [1, () => { const p = von([10,20,25,50]), g = wz(2, 20)*20; return zahlF(`Wie viel sind ${p} % von ${g} €?`, p*g/100, '€', `${g} · ${p} : 100 = ${dz(p*g/100)}.`); }],
    [2, () => { const p = von([10,15,20,25,30,40]), g = wz(2, 12)*20; return zahlF(`Eine Jacke kostet ${g} €. Es gibt ${p} % Rabatt. Wie viel zahlst du?`, g*(1-p/100), '€', `Du zahlst ${100-p} % von ${g} €, das sind ${dz(g*(100-p)/100)} €.`); }],
    [2, () => { const g = von([20,25,40,50,80,200]), p = wz(1, 9)*(g === 25 ? 8 : 10), w = g*p/100; return zahlF(`${dz(w)} von ${g} Schülern kommen mit dem Rad. Wie viel Prozent sind das?`, p, '%', `${dz(w)} : ${g} = ${dz(w/g)}, also ${p} %.`); }],
    [3, () => { const p = von([10,20,25,40]), g = wz(2, 15)*20, w = g*p/100; return zahlF(`${p} % eines Betrags sind ${dz(w)} €. Wie groß ist der ganze Betrag?`, g, '€', `1 % sind ${dz(w/p)} €, 100 % also ${g} €.`); }]
  ],
  linear:[
    [1, () => { const m = wz(2, 6), n = wz(-9, 9) || 4, x = wz(2, 7); return zahlF(`Berechne f(${x}) für f(x) = ${m}x ${n < 0 ? '−' : '+'} ${Math.abs(n)}.`, m*x+n, undefined, `${m} · ${x} ${n < 0 ? '−' : '+'} ${Math.abs(n)} = ${m*x+n}.`); }],
    [2, () => { const m = wz(2, 6), x = wz(2, 9); return zahlF(`Wo ist die Nullstelle von f(x) = ${m}x − ${m*x}?`, x, undefined, `${m}x = ${m*x}, also x = ${x}.`); }],
    [3, () => { const m = wz(2, 5), a = wz(0, 3), n = wz(1, 9), d = wz(2, 4); return zahlF(`Eine Gerade geht durch (${a} | ${m*a+n}) und (${a+d} | ${m*(a+d)+n}). Wie groß ist ihr Anstieg?`, m, undefined, `Unterschied der y-Werte durch Unterschied der x-Werte: ${m*d} : ${d} = ${m}.`); }]
  ],
  pythagoras:[
    [2, () => { const [a, b, h] = von([[3,4,5],[6,8,10],[5,12,13],[9,12,15],[8,15,17],[12,16,20]]); return zahlF(`Die Katheten sind ${a} cm und ${b} cm lang. Wie lang ist die Hypotenuse?`, h, 'cm', `${a}² + ${b}² = ${a*a+b*b}, die Wurzel ist ${h}.`); }],
    [3, () => { const [a, b, h] = von([[3,4,5],[6,8,10],[5,12,13],[9,12,15],[8,15,17]]); return zahlF(`Eine ${h} m lange Leiter steht unten ${a} m von der Wand weg. Wie hoch reicht sie?`, b, 'm', `${h}² − ${a}² = ${h*h-a*a}, die Wurzel ist ${b}.`); }]
  ],
  quadrat:[
    [2, () => { const a = wz(1, 6), b = wz(a+1, 9); return zahlF(`Welche größere Lösung hat x² − ${a+b}x + ${a*b} = 0?`, b, undefined, `(x − ${a})(x − ${b}) = 0, also x = ${a} oder x = ${b}.`); }],
    [1, () => { const a = wz(3, 12); return zahlF(`Wie heißt die positive Lösung von x² = ${a*a}?`, a, undefined, `${a} · ${a} = ${a*a}. Auch −${a} ist eine Lösung.`); }]
  ],
  tempo:[
    [1, () => { const v = wz(2, 12), t = wz(3, 10); return zahlF(`Ein Fahrrad fährt ${t} Sekunden lang mit ${v} m/s. Wie weit kommt es?`, v*t, 'm', `Weg = Geschwindigkeit · Zeit = ${v} · ${t} = ${v*t}.`); }],
    [2, () => { const v = von([40,50,60,80,90,120]), t = wz(2, 5); return zahlF(`Ein Zug fährt ${v*t} km in ${t} Stunden. Wie schnell ist er im Durchschnitt?`, v, 'km/h', `${v*t} km : ${t} h = ${v} km/h.`); }],
    [2, () => { const [s, r] = von([['Aluminium',2.7],['Eisen',7.9],['Holz',.7],['Kupfer',8.9]]), v = von([10,20,30,50,100]); return zahlF(`Ein Körper aus ${s} hat ein Volumen von ${v} cm³. Die Dichte ist ${dz(r)} g/cm³. Welche Masse hat er?`, r*v, 'g', `Masse = Dichte · Volumen = ${dz(r)} · ${v} = ${dz(r*v)}.`); }],
    [3, () => { const v = wz(1, 6)*5; return zahlF(`Rechne ${v} m/s in km/h um.`, v*3.6, 'km/h', `Mal 3,6: ${v} · 3,6 = ${dz(v*3.6)}.`); }]
  ],
  kraft:[
    [1, () => { const m = wz(2, 30); return zahlF(`Wie groß ist die Gewichtskraft auf ${m} kg? Rechne mit 10 N/kg.`, m*10, 'N', `${m} kg · 10 N/kg = ${m*10} N.`); }],
    [2, () => { const l = wz(2, 5), f = wz(2, 9)*10, k = wz(2, 5); return zahlF(`Am Hebel wirken links ${f*k} N im Abstand ${l} cm. Rechts beträgt der Abstand ${l*k} cm. Welche Kraft hält das Gleichgewicht?`, f, 'N', `${f*k} · ${l} = F · ${l*k}. Der Arm ist ${k}-mal so lang, es reicht ein${k === 2 ? 'e' : ''} ${BRUCHTEIL[k]} der Kraft: ${f} N.`); }],
    [3, () => { const d = von([20,25,40,50]), s = wz(2, 8); return zahlF(`Eine Feder wird durch ${dz(d*s/100)} N um ${s} cm gedehnt. Um wie viel dehnt sie sich bei ${dz(d*s/100*3)} N?`, s*3, 'cm', `Dreifache Kraft, dreifache Dehnung: 3 · ${s} cm = ${s*3} cm.`); }]
  ],
  strom:[
    [1, () => { const r = von([5,10,20,40,50]), i = wz(1, 5); return zahlF(`Durch einen Widerstand von ${r} Ω fließen ${dz(i/10)} A. Welche Spannung liegt an?`, r*i/10, 'V', `U = R · I = ${r} · ${dz(i/10)} = ${dz(r*i/10)}.`); }],
    [2, () => { const u = von([6,9,12,24]), r = von([2,3,6].filter(x => u%x === 0)); return zahlF(`An ${u} V liegt ein Widerstand von ${r} Ω. Wie groß ist die Stromstärke?`, u/r, 'A', `I = U : R = ${u} : ${r} = ${dz(u/r)}.`); }],
    [2, () => { const a = wz(2, 9)*10, b = wz(2, 9)*10; return zahlF(`${a} Ω und ${b} Ω sind in Reihe geschaltet. Wie groß ist der Gesamtwiderstand?`, a+b, 'Ω', `In Reihe addieren sich die Widerstände: ${a} + ${b} = ${a+b}.`); }],
    [3, () => { const [a, b] = von([[20,20],[30,60],[40,40],[20,30],[60,60],[10,40]]); return zahlF(`${a} Ω und ${b} Ω sind parallel geschaltet. Wie groß ist der Gesamtwiderstand?`, a*b/(a+b), 'Ω', `R = (${a} · ${b}) : (${a} + ${b}) = ${dz(a*b/(a+b))}. Er ist kleiner als der kleinste Einzelwiderstand.`); }]
  ],
  strom7:[
    [1, () => { const n = wz(2, 6); return zahlF(`${n} Batterien zu je 1,5 V werden hintereinander geschaltet. Wie groß ist die Gesamtspannung?`, n*1.5, 'V', `In Reihe addieren sich die Spannungen: ${n} · 1,5 = ${dz(n*1.5)}.`); }],
    [2, () => { const a = wz(1, 7), b = wz(1, 7); return zahlF(`Zwei Lampen sind parallel geschaltet. Durch sie fließen ${dz(a/10)} A und ${dz(b/10)} A. Wie groß ist der Gesamtstrom?`, (a+b)/10, 'A', `In der Parallelschaltung addieren sich die Ströme: ${dz((a+b)/10)} A.`); }],
    [2, () => { const g = von([6,9,12]), a = wz(1, g-2); return zahlF(`Zwei Lampen liegen in Reihe an ${g} V. An der ersten misst du ${a} V. Wie viel an der zweiten?`, g-a, 'V', `Die Teilspannungen ergeben zusammen ${g} V: ${g} − ${a} = ${g-a}.`); }]
  ],
  energie:[
    [1, () => { const p = von([10,20,40,60,100]), t = wz(2, 9); return zahlF(`Eine Lampe hat ${p} W und brennt ${t} Sekunden. Wie viel Energie wandelt sie um?`, p*t, 'J', `E = P · t = ${p} · ${t} = ${p*t}.`); }],
    [2, () => { const p = von([500,1000,1500,2000]), t = wz(2, 6); return zahlF(`Ein Gerät mit ${p} W läuft ${t} Stunden. Wie viele Kilowattstunden sind das?`, p*t/1000, 'kWh', `${dz(p/1000)} kW · ${t} h = ${dz(p*t/1000)} kWh.`); }],
    [2, () => { const f = wz(2, 20)*10, h = wz(2, 6); return zahlF(`Du hebst eine Kiste mit ${f} N Gewichtskraft ${h} m hoch. Welche Arbeit verrichtest du?`, f*h, 'J', `W = F · h = ${f} · ${h} = ${f*h}.`); }],
    [3, () => { const z = wz(2, 10)*100, e = von([20,25,40,50,60,80]); return zahlF(`Eine Maschine nimmt ${z} J auf und hat einen Wirkungsgrad von ${e} %. Wie viel Energie ist nutzbar?`, z*e/100, 'J', `${e} % von ${z} J sind ${z*e/100} J.`); }]
  ],
  druck:[
    [1, () => { const f = wz(2, 12)*100, a = von([2,4,5]); return zahlF(`Eine Kraft von ${f} N drückt auf ${a} m². Wie groß ist der Druck?`, f/a, 'Pa', `p = F : A = ${f} : ${a} = ${dz(f/a)}.`); }],
    [2, () => { const h = wz(2, 40)*10; return zahlF(`Wie groß ist der Wasserdruck in ${h/10} m Tiefe, ohne Luftdruck? Je 10 m sind es etwa 1 bar.`, h/100, 'bar', `${h/10} m : 10 m = ${dz(h/100)}, also etwa ${dz(h/100)} bar.`); }],
    [3, () => { const k = von([2,4,5,10,20]), a = wz(2, 8), f = wz(2, 9)*10; return zahlF(`Hydraulik: Kleiner Kolben ${a} cm², großer Kolben ${a*k} cm². Du drückst mit ${f} N auf den kleinen. Welche Kraft wirkt am großen?`, f*k, 'N', `Der Druck ist überall gleich. ${k}-fache Fläche heißt ${k}-fache Kraft: ${f*k} N.`); }]
  ],
  waerme:[
    [2, () => { const m = wz(1, 5), t = wz(2, 9)*5; return zahlF(`Wie viel Energie braucht man, um ${m} kg Wasser um ${t} K zu erwärmen? Rechne mit 4,2 kJ je kg und K.`, 4.2*m*t, 'kJ', `Q = c · m · ΔT = 4,2 · ${m} · ${t} = ${dz(4.2*m*t)}.`); }],
    [1, () => { const t = wz(1, 40)*5-50; return zahlF(`Rechne ${t < 0 ? '−'+(-t) : t} °C in Kelvin um. Rechne mit 273.`, t+273, 'K', `${t < 0 ? '−'+(-t) : t} + 273 = ${t+273}.`); }]
  ],
  bewegung:[
    [1, () => { const a = wz(1, 6), t = wz(2, 9); return zahlF(`Ein Auto beschleunigt aus dem Stand ${t} s lang mit ${a} m/s². Wie schnell ist es dann?`, a*t, 'm/s', `v = a · t = ${a} · ${t} = ${a*t}.`); }],
    [2, () => { const a = von([2,4,6]), t = wz(2, 8); return zahlF(`Ein Roller beschleunigt aus dem Stand ${t} s lang mit ${a} m/s². Welchen Weg legt er zurück?`, a*t*t/2, 'm', `s = ½ · a · t² = ½ · ${a} · ${t*t} = ${a*t*t/2}.`); }],
    [2, () => { const t = wz(1, 6); return zahlF(`Ein Stein fällt ${t} s frei. Wie tief fällt er? Rechne mit g = 10 m/s².`, 5*t*t, 'm', `s = ½ · 10 · ${t}² = ${5*t*t}.`); }]
  ],
  newton:[
    [1, () => { const m = wz(2, 40), a = wz(2, 6); return zahlF(`Welche Kraft beschleunigt ${m} kg mit ${a} m/s²?`, m*a, 'N', `F = m · a = ${m} · ${a} = ${m*a}.`); }],
    [2, () => { const m = von([2,4,5,10,20]), a = wz(2, 9), r = wz(1, 5)*10; return zahlF(`Auf ${m} kg wirken ${m*a+r} N Antrieb und ${r} N Reibung. Wie groß ist die Beschleunigung?`, a, 'm/s²', `Es bleiben ${m*a} N. ${m*a} : ${m} = ${a}.`); }]
  ],
  schwingung:[
    [1, () => { const f = von([2,4,5,10,20,50]); return zahlF(`Eine Schwingung hat ${f} Hz. Wie lange dauert eine Schwingung?`, 1/f, 's', `T = 1 : f = 1 : ${f} = ${dz(1/f)}.`); }],
    [2, () => { const l = wz(2, 9), f = wz(2, 9); return zahlF(`Eine Welle hat die Wellenlänge ${l} m und ${f} Hz. Wie schnell breitet sie sich aus?`, l*f, 'm/s', `v = λ · f = ${l} · ${f} = ${l*f}.`); }],
    [2, () => { const t = wz(2, 12); return zahlF(`Zwischen Blitz und Donner vergehen ${t} s. Wie weit ist das Gewitter weg? Rechne mit 340 m/s.`, 340*t, 'm', `340 · ${t} = ${340*t}.`); }]
  ],
  kern:[
    [2, () => { const n = wz(2, 4), a = wz(1, 10)*(2**n)*10; return zahlF(`Eine Probe enthält ${a} mg eines radioaktiven Stoffs. Wie viel ist nach ${n} Halbwertszeiten noch da?`, a/2**n, 'mg', `${n}-mal halbieren: ${Array.from({ length:n+1 }, (_, i) => a/2**i).join(' → ')}.`); }],
    [1, () => { const [s, a, z] = von([['Kohlenstoff-14',14,6],['Uran-238',238,92],['Uran-235',235,92],['Radium-226',226,88],['Jod-131',131,53],['Cäsium-137',137,55]]); return zahlF(`${s} hat die Ordnungszahl ${z}. Wie viele Neutronen hat ein Kern?`, a-z, 'Neutronen', `Massenzahl minus Ordnungszahl: ${a} − ${z} = ${a-z}.`); }]
  ],
  magnet:[
    [2, () => { const k = von([2,4,5,10]), n = wz(2, 9)*50, u = von([10,12,20,23]); return zahlF(`Ein Transformator hat ${n*k} Windungen an der ersten und ${n} an der zweiten Spule. Vorn liegen ${u*k} V an. Wie groß ist die Spannung hinten?`, u, 'V', `Die Spannungen verhalten sich wie die Windungen: ${u*k} : ${k} = ${u}.`); }]
  ],
  licht:[
    [1, () => { const a = wz(2, 16)*5; return zahlF(`Licht trifft im Winkel von ${a}° zum Lot auf einen Spiegel. Unter welchem Winkel zum Lot wird es zurückgeworfen?`, a, 'Grad', 'Einfallswinkel und Reflexionswinkel sind gleich groß, beide zum Lot gemessen.'); }],
    [2, () => { const a = wz(2, 16)*5; return zahlF(`Ein Lichtstrahl bildet mit der Spiegelfläche einen Winkel von ${a}°. Wie groß ist der Einfallswinkel?`, 90-a, 'Grad', `Der Einfallswinkel wird zum Lot gemessen: 90 − ${a} = ${90-a}.`); }]
  ],
  ki:[
    [2, () => { const g = von([20,40,50,80,100,200]), p = von([60,70,75,80,85,90,95]), r = g*p/100; return Number.isInteger(r) ? zahlF(`Eine KI ordnet ${r} von ${g} Testbildern richtig zu. Wie hoch ist die Genauigkeit?`, p, '%', `${r} : ${g} = ${dz(r/g)}, also ${p} %.`) : null; }]
  ]
};
const BRUCHTEIL = { 2:'Hälfte', 3:'Drittel', 4:'Viertel', 5:'Fünftel' };
// Eine Vorlage füllen. Die Kennung bleibt gleich, damit Fehler gemerkt werden und die Aufgabe mit neuen Zahlen wiederkommt.
function erzeuge(thema, i){ const [stufe, f] = VORLAGEN[thema][i]; let a; for(let n=0;n<30 && !a;n++){ a = f(); if(a && a.typ === 'auswahl' && a.antworten.length < 4) a = null; } return a && { id:`v-${thema}-${i}`, thema, stufe, neu:true, ...a }; }
const vorlagenFuer = (themen, stufe) => themen.flatMap(t => (VORLAGEN[t] || []).map(([s], i) => [t, i, s])).filter(x => Math.abs(x[2]-stufe) < 1);
