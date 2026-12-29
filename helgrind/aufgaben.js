'use strict';
// Aufgaben mit immer neuen Zahlen. Jede Vorlage gibt eine Frage im selben Format wie fragen.json zurück.
const wz = (a, b) => a+Math.floor(Math.random()*(b-a+1));          // ganze Zufallszahl von a bis b
const von = l => l[Math.floor(Math.random()*l.length)];
const dz = x => String(+x.toFixed(4)).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d)(?=,|$))/g, m => x >= 10000 ? '.' : '');
const bin = (n, l = 0) => n.toString(2).padStart(l, '0');
const vz = x => dz(x).replace('-', '−'), pm = n => `${n < 0 ? '−' : '+'} ${dz(Math.abs(n))}`, mal = n => n === 1 ? '' : vz(n);   // Vorzeichen, Rechenzeichen, Faktor vor einer Variablen
const eu = x => +x.toFixed(2)%1 ? x.toFixed(2).replace('.', ',') : dz(x);                       // Geldbetrag
const hoch = n => [...String(n)].map(z => z === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[z]).join(''), tief = n => [...String(n)].map(z => '₀₁₂₃₄₅₆₇₈₉'[z]).join('');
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
    [2, () => { const l = [wz(10, 40), wz(10, 40), wz(10, 40), wz(10, 40)], m = Math.max(...l); return zahlF(`Die Liste ist ${l.join(', ')}. Welcher Wert steht am Ende in m?`, m, undefined, `Der Algorithmus merkt sich immer den größten Wert bisher. Am Ende ist das ${m}.`, { code:'m = erstes Element\nfür jedes x in der Liste:\n    wenn x > m:\n        m = x' }); }]
  ],
  python:[
    [2, () => { const a = wz(12, 60), b = wz(3, 9); return zahlF('Was gibt das Programm aus?', a%b, undefined, `% liefert den Rest: ${a} : ${b} = ${Math.floor(a/b)} Rest ${a%b}.`, { code:`print(${a} % ${b})` }); }],
    [2, () => { const a = wz(12, 60), b = wz(3, 9); return zahlF('Was gibt das Programm aus?', Math.floor(a/b), undefined, `// teilt ganzzahlig: ${b} passt ${Math.floor(a/b)}-mal in ${a}.`, { code:`print(${a} // ${b})` }); }],
    [2, () => { const a = wz(1, 4), b = a+wz(3, 4), l = Array.from({ length:b-a }, (_, i) => a+i), r = l.reduce((x, y) => x+y); return zahlF('Was gibt das Programm aus?', r, undefined, `range(${a}, ${b}) liefert ${l.join(', ')}. Die ${b} ist nicht mehr dabei. Die Summe ist ${r}.`, { code:`s = 0\nfor i in range(${a}, ${b}):\n    s += i\nprint(s)` }); }],
    [2, () => { const l = Array.from({ length:5 }, () => wz(1, 20)), i = wz(1, 4); return zahlF('Was gibt das Programm aus?', l[i], undefined, `Python zählt ab 0. Index ${i} ist also das ${i+1}. Element: ${l[i]}.`, { code:`z = [${l.join(', ')}]\nprint(z[${i}])` }); }],
    [2, () => { const g = wz(5, 15), x = wz(1, 20); return zahlF('Was gibt das Programm aus?', x > g ? x-g : x+g, undefined, `${x} > ${g} ist ${x > g ? 'wahr' : 'falsch'}. Deshalb wird ${x > g ? `${x} - ${g} = ${x-g}` : `${x} + ${g} = ${x+g}`} ausgegeben.`, { code:`x = ${x}\nif x > ${g}:\n    print(x - ${g})\nelse:\n    print(x + ${g})` }); }],
    [3, () => { const l = Array.from({ length:5 }, () => wz(1, 20)), g = 10, k = l.filter(x => x > g).length; return zahlF('Was gibt das Programm aus?', k, undefined, `Gezählt werden die Werte über ${g}: ${l.filter(x => x > g).join(', ') || 'keiner'}. Das sind ${k}.`, { code:`z = [${l.join(', ')}]\nn = 0\nfor x in z:\n    if x > ${g}:\n        n += 1\nprint(n)` }); }]
  ],
  netz:[
    [2, () => { const k = wz(1, 3), w = von(['HUND','BURG','CODE','NETZ','MOND','ZAUN']), c = t => [...t].map(x => String.fromCharCode((x.charCodeAt(0)-65+k)%26+65)).join(''), v = (t, s) => [...t].map(x => String.fromCharCode((x.charCodeAt(0)-65+s+26)%26+65)).join(''); return wahlF(`Verschlüssele „${w}“ mit der Caesar-Verschiebung ${k}.`, c(w), [v(w, k+1), v(w, -k), v(w, k-1), v(w, k+2)], `Jeder Buchstabe rückt ${k === 1 ? 'eine Stelle' : k+' Stellen'} weiter, aus ${w[0]} wird ${c(w[0])}. Nach Z geht es bei A weiter.`); }]
  ],
  brueche:[
    [1, () => { const n = von([3,4,5,6,8]), z = wz(1, n-1), k = wz(2, 9); return zahlF(`Erweitere: ${z}/${n} = ?/${n*k}. Welcher Zähler fehlt?`, z*k, undefined, `Der Nenner wurde mit ${k} multipliziert, also auch der Zähler: ${z} · ${k} = ${z*k}.`); }],
    [1, () => { const n = von([3,4,5,6,8]), z = von([1,2,3].filter(x => x < n)), g = n*wz(3, 12); return zahlF(`Wie viel sind ${z}/${n} von ${g}?`, g/n*z, undefined, `${g} : ${n} = ${g/n}${z > 1 ? `, mal ${z} ergibt ${g/n*z}` : ''}.`); }],
    [2, () => { const [a, b] = von([[2,3],[3,4],[2,5],[3,5],[4,5],[5,6],[3,7]]); const h = a*b, s = a+b; return wahlF(`Was ergibt 1/${a} + 1/${b}?`, `${s}/${h}`, [`2/${s}`, `1/${s}`, `1/${h}`, `2/${h}`], `Hauptnenner ist ${h}: ${b}/${h} + ${a}/${h} = ${s}/${h}.`, { irrtum:{ 1:'Zähler und Nenner darfst du nicht einzeln addieren. Du brauchst erst einen gemeinsamen Nenner.' } }); }],
    [2, () => { const a = wz(2, 9), b = wz(2, 9); return zahlF(`Berechne ${dz(a/10)} · ${dz(b/10)}.`, a*b/100, undefined, `${a} · ${b} = ${a*b}. Zusammen gibt es zwei Nachkommastellen, also ${dz(a*b/100)}.`); }],
    [2, () => { const b = von([2,3,4,5,6,8]), q = wz(3, 15); return zahlF(`Berechne ${dz(b*q/10)} : ${dz(b/10)}.`, q, undefined, `Beide Zahlen mal 10: ${b*q} : ${b} = ${q}.`); }],
    [3, () => { const n = von([3,4,5,6,8]), g = wz(2, 9); return zahlF(`Wie viele Becher mit je 1/${n} Liter füllst du aus ${g} Litern?`, g*n, 'Becher', `${g} : 1/${n} = ${g} · ${n} = ${g*n}.`); }]
  ],
  zuordnung:[
    [1, () => { const p = wz(2, 9)*10, a = wz(2, 5), b = von([6,7,8,9,10]); return zahlF(`${a} Hefte kosten ${eu(a*p/100)} €. Was kosten ${b} Hefte?`, b*p/100, '€', `Ein Heft kostet ${eu(p/100)} €, ${b} Hefte also ${eu(b*p/100)} €.`); }],
    [2, () => { const [a, b, t] = von([[4,6,9],[3,4,8],[6,4,6],[2,5,10],[8,6,3],[5,3,6],[6,8,12],[4,3,6]]); return zahlF(`${a} gleiche Pumpen leeren ein Becken in ${t} Stunden. Wie lange brauchen ${b} Pumpen?`, a*t/b, 'Stunden', `Das Produkt bleibt gleich: ${a} · ${t} = ${a*t}. ${a*t} : ${b} = ${dz(a*t/b)}.`); }],
    [2, () => { const k = von([3,4,5,6]), a = wz(2, 4), b = wz(5, 9); return zahlF('Die Zuordnung ist proportional. Welche Zahl fehlt?', b*k, undefined, `Immer mal ${k}: ${b} · ${k} = ${b*k}.`, { code:`x: ${a}   ${b}\ny: ${a*k}   ?` }); }],
    [2, () => { const p = von([12,24,36,48,60]), t = p*2, a = von([2,3,4,6].filter(x => t % x === 0)), b = von([1,8,12].filter(x => t % x === 0)); return zahlF('Die Zuordnung ist indirekt proportional. Welche Zahl fehlt?', t/b, undefined, `x · y ist immer ${t}, also ${t} : ${b} = ${t/b}.`, { code:`x: ${a}   ${b}\ny: ${t/a}   ?` }); }],
    [2, () => { const n = von([20,25,50]), h = wz(2, n/2); return zahlF(`Bei ${n} Würfen kommt ${h}-mal Zahl. Wie groß ist die relative Häufigkeit als Dezimalzahl?`, h/n, undefined, `${h} : ${n} = ${dz(h/n)}.`); }]
  ],
  dreieck:[
    [1, () => { const a = wz(4, 9)*5+wz(0, 4), b = wz(5, 17)*5; return zahlF(`Zwei Winkel eines Dreiecks sind ${a}° und ${b}° groß. Wie groß ist der dritte?`, 180-a-b, '°', `Die Winkel ergeben zusammen 180°: 180 − ${a} − ${b} = ${180-a-b}.`); }],
    [2, () => { const s = wz(10, 40)*2; return zahlF(`Ein gleichschenkliges Dreieck hat an der Spitze ${s}°. Wie groß ist ein Basiswinkel?`, (180-s)/2, '°', `Für beide Basiswinkel bleiben ${180-s}°, für einen ${(180-s)/2}°.`); }],
    [1, () => { const g = wz(2, 9)*2, h = wz(3, 12); return zahlF(`Ein Dreieck hat die Grundseite ${g} cm und die Höhe ${h} cm. Wie groß ist der Flächeninhalt?`, g*h/2, 'cm²', `Grundseite mal Höhe durch 2: ${g} · ${h} : 2 = ${g*h/2}.`); }],
    [2, () => { const a = wz(5, 12), c = a-wz(1, 3), h = wz(2, 5)*2; return zahlF(`Ein Trapez hat parallele Seiten von ${a} cm und ${c} cm und die Höhe ${h} cm. Wie groß ist die Fläche?`, (a+c)*h/2, 'cm²', `(${a} + ${c}) · ${h} : 2 = ${(a+c)*h/2}.`); }],
    [2, () => { const g = wz(4, 20), h = wz(3, 12); return zahlF(`Ein Prisma hat ${g} cm² Grundfläche und ist ${h} cm hoch. Wie groß ist das Volumen?`, g*h, 'cm³', `Grundfläche mal Höhe: ${g} · ${h} = ${g*h}.`); }],
    [3, () => { const a = wz(2, 6), b = wz(2, 6), c = wz(3, 8); return zahlF(`Ein Quader ist ${a} cm, ${b} cm und ${c} cm lang. Wie groß ist seine Oberfläche?`, 2*(a*b+a*c+b*c), 'cm²', `2 · (${a*b} + ${a*c} + ${b*c}) = ${2*(a*b+a*c+b*c)}.`); }]
  ],
  rational:[
    [1, () => { const a = -wz(2, 15), b = wz(3, 20); return zahlF(`Morgens sind es ${vz(a)} °C. Bis mittags wird es ${b} Grad wärmer. Wie warm ist es dann?`, a+b, '°C', `${vz(a)} + ${b} = ${vz(a+b)}.`); }],
    [1, () => { const a = wz(-12, 12) || 5, b = -wz(2, 12); return zahlF(`Berechne ${vz(a)} − (${vz(b)}).`, a-b, undefined, `Minus eine negative Zahl heißt plus: ${vz(a)} + ${-b} = ${vz(a-b)}.`); }],
    [1, () => { const a = -wz(2, 12), b = (Math.random() < .5 ? -1 : 1)*wz(2, 9); return zahlF(`Berechne (${vz(a)}) · ${b < 0 ? `(${vz(b)})` : b}.`, a*b, undefined, `${b < 0 ? 'Minus mal minus ergibt plus' : 'Minus mal plus ergibt minus'}: ${vz(a*b)}.`); }],
    [2, () => { const a = wz(2, 9), b = wz(2, 6), c = wz(2, 9); return zahlF(`Berechne ${a} − ${b} · (−${c}).`, a+b*c, undefined, `Punkt vor Strich: ${b} · (−${c}) = −${b*c}, dann ${a} + ${b*c} = ${a+b*c}.`); }],
    [2, () => { const a = wz(2, 9), q = Math.random() < .5; return zahlF(`Berechne ${q ? `(−${a})²` : `−${a}²`}.`, q ? a*a : -a*a, undefined, q ? `Das Minus steht in der Klammer: (−${a}) · (−${a}) = ${a*a}.` : `Nur die ${a} wird quadriert, das Minus bleibt davor: −${a*a}.`); }],
    [3, () => { let l, m, d; do { l = [wz(-9, 9), wz(-9, 9), wz(-9, 9)]; m = wz(-4, 4); d = m*4-l[0]-l[1]-l[2]; } while(Math.abs(d) > 12); const w = [...l, d]; return zahlF('Vier Nächte wurden gemessen (in °C). Wie hoch ist der Durchschnitt?', m, '°C', `Die Summe ist ${vz(m*4)}, geteilt durch 4 ergibt ${vz(m)}.`, { code:w.map(vz).join('   ') }); }]
  ],
  gleichung:[
    [1, () => { const x = wz(-9, 12) || 3, a = wz(2, 9), b = wz(2, 15); return zahlF('Löse die Gleichung. Wie groß ist x?', x, undefined, `Minus ${b}: ${a}x = ${vz(a*x)}. Geteilt durch ${a}: x = ${vz(x)}.`, { code:`${a}x + ${b} = ${vz(a*x+b)}` }); }],
    [2, () => { let x, a, b, c; do { x = wz(-6, 9) || 4; c = wz(2, 5); a = c+wz(1, 5); b = wz(1, 12); } while((a-c)*x+b === 0); return zahlF('Löse die Gleichung. Wie groß ist x?', x, undefined, `Minus ${c}x: ${a-c === 1 ? '' : a-c}x + ${b} = ${vz((a-c)*x+b)}. Also x = ${vz(x)}.`, { code:`${a}x + ${b} = ${c}x ${pm((a-c)*x+b)}` }); }],
    [2, () => { const x = wz(-5, 9) || 2, a = wz(2, 6), b = wz(1, 9); return zahlF('Löse die Gleichung. Wie groß ist x?', x, undefined, `Geteilt durch ${a}: x + ${b} = ${vz(x+b)}, also x = ${vz(x)}.`, { code:`${a} · (x + ${b}) = ${vz(a*(x+b))}` }); }],
    [2, () => { const x = wz(3, 15), a = wz(2, 5), b = wz(3, 20); return zahlF(`Das ${['','','Doppelte','Dreifache','Vierfache','Fünffache'][a]} einer Zahl, vermehrt um ${b}, ergibt ${a*x+b}. Wie heißt die Zahl?`, x, undefined, `${a}x + ${b} = ${a*x+b}, also ${a}x = ${a*x} und x = ${x}.`); }],
    [2, () => { const d = wz(5, 32); return zahlF(`Ein Seil ist ${3*d} m lang. Es wird in zwei Stücke geteilt. Ein Stück ist doppelt so lang wie das andere. Wie lang ist das kürzere?`, d, 'm', `x + 2x = ${3*d}, also 3x = ${3*d} und x = ${d}.`); }]
  ],
  koerper:[
    [2, () => { const g = wz(3, 15)*3, h = wz(2, 12); return zahlF(`Eine Pyramide hat ${g} cm² Grundfläche und ist ${h} cm hoch. Wie groß ist das Volumen?`, g*h/3, 'cm³', `Ein Drittel von Grundfläche mal Höhe: ${g} · ${h} : 3 = ${g*h/3}.`); }],
    [2, () => { const w = wz(12, 78); return zahlF(`AB ist Durchmesser eines Kreises, C liegt auf dem Kreis. Bei A sind es ${w}°. Wie groß ist der Winkel bei B?`, 90-w, '°', `Nach dem Satz des Thales ist bei C ein rechter Winkel. 180 − 90 − ${w} = ${90-w}.`); }],
    [2, () => { const p = wz(20, 85), z = Math.random() < .5; return z ? zahlF(`Der Zentriwinkel über einem Bogen ist ${2*p}° groß. Wie groß ist der Peripheriewinkel über demselben Bogen?`, p, '°', `Der Peripheriewinkel ist halb so groß: ${2*p} : 2 = ${p}.`) : zahlF(`Der Peripheriewinkel über einem Bogen ist ${p}° groß. Wie groß ist der Zentriwinkel über demselben Bogen?`, 2*p, '°', `Der Zentriwinkel ist doppelt so groß: 2 · ${p} = ${2*p}.`); }],
    [2, () => { const p = von([5,10,15,20,25,30,35,40]); return zahlF(`In einem Kreisdiagramm soll ein Anteil von ${p} % stehen. Wie groß ist der Winkel?`, p*3.6, '°', `1 % sind 3,6°, also ${p} · 3,6 = ${dz(p*3.6)}.`); }],
    [3, () => { const a = wz(2, 5)*2, h = a/2+wz(1, 5); return zahlF(`Eine Pyramide hat ein Quadrat mit ${a} cm Seite als Grundfläche. Jedes Seitendreieck ist ${h} cm hoch. Wie groß ist die Oberfläche?`, a*a+2*a*h, 'cm²', `Quadrat ${a*a}, vier Dreiecke mit je ${a*h/2}: ${a*a} + ${2*a*h} = ${a*a+2*a*h}.`); }]
  ],
  terme:[
    [1, () => { const a = wz(4, 9), b = wz(2, 6), c = wz(2, a-1); return wahlF(`Fasse zusammen: ${a}x + ${b}y − ${c}x`, `${mal(a-c)}x + ${b}y`, [`${a+b-c}xy`, `${a+c}x + ${b}y`, `${mal(a-c)}x − ${b}y`, `${a}x + ${b}y`], `Nur gleiche Variablen gehören zusammen: ${a}x − ${c}x = ${mal(a-c)}x.`, { irrtum:{ 1:'x und y sind verschiedene Variablen, die darfst du nicht zusammenziehen.' } }); }],
    [2, () => { const a = wz(2, 9), m = Math.random() < .5 ? '+' : '−'; return wahlF(`Was ergibt (x ${m} ${a})²?`, `x² ${m} ${2*a}x + ${a*a}`, [`x² + ${a*a}`, `x² ${m} ${a}x + ${a*a}`, `x² ${m} ${2*a}x − ${a*a}`, `x² − ${a*a}`], `Binomische Formel: x² ${m} 2 · ${a} · x + ${a}².`, { irrtum:{ 1:'Das gemischte Glied fehlt. Rechne die Klammer mal sich selbst aus.' } }); }],
    [2, () => { const a = wz(2, 7), b = wz(2, 9); return wahlF(`Multipliziere aus: ${a} · (x − ${b})`, `${a}x − ${a*b}`, [`${a}x − ${b}`, `x − ${a*b}`, `${a}x + ${a*b}`], `Die ${a} gilt für beide Teile der Klammer.`, { irrtum:{ 1:'Auch die zweite Zahl in der Klammer muss multipliziert werden.' } }); }],
    [2, () => { const b = wz(2, 9), a = b+wz(1, 6); return wahlF(`Schreibe als Produkt: x² − ${a*a}`, `(x + ${a})(x − ${a})`, [`(x − ${a})²`, `(x + ${a})²`, `(x − ${a*a})(x + 1)`], `Dritte binomische Formel: Das gemischte Glied hebt sich auf.`, { irrtum:{ 1:`(x − ${a})² hätte noch ein Glied mit x.` } }); }],
    [3, () => { const n = von([20,30,40,50]), d = wz(1, 3); return zahlF(`Rechne geschickt: ${n-d} · ${n+d}`, n*n-d*d, undefined, `(${n} − ${d}) · (${n} + ${d}) = ${n*n} − ${d*d} = ${n*n-d*d}.`); }],
    [3, () => { let x, a, c, r; do { x = wz(-5, 8) || 3; a = wz(2, 5); c = wz(1, 6); r = a*(x-c); } while(r === x); return zahlF('Löse die Gleichung. Wie groß ist x?', x, undefined, `Ausmultipliziert: ${a}x − ${a*c} = x ${pm(r-x)}. Also ${a > 2 ? `${a-1}x = ${vz(r-x+a*c)} und ` : ''}x = ${vz(x)}.`, { code:`${a} · (x − ${c}) = x ${pm(r-x)}` }); }]
  ],
  zufall:[
    [1, () => { const [r, b] = von([[2,3],[3,7],[4,6],[2,8],[3,5],[7,3],[6,2],[3,9],[4,16],[6,14],[3,2],[5,3]]); return zahlF(`In einer Urne liegen ${r} rote und ${b} blaue Kugeln. Wie groß ist die Wahrscheinlichkeit für Rot als Dezimalzahl?`, r/(r+b), undefined, `${r} von ${r+b} Kugeln sind rot: ${r} : ${r+b} = ${dz(r/(r+b))}.`); }],
    [1, () => { const p = wz(2, 19)*5; return zahlF(`Die Wahrscheinlichkeit für Regen ist ${p} %. Wie groß ist sie für das Gegenereignis?`, 100-p, '%', `Beide zusammen ergeben 100 %: 100 − ${p} = ${100-p}.`); }],
    [2, () => { const f = von([['Eine Münze wird',2,'Zahl'],['Ein Würfel wird',6,'eine Sechs']]), n = f[1] === 2 ? von([2,3]) : 2; const k = f[1]**n; return wahlF(`${f[0]} ${n}-mal geworfen. Wie wahrscheinlich ist jedes Mal ${f[2]}?`, `1/${k}`, [`1/${f[1]*n}`, `${n}/${k}`, `1/${f[1]}`, `1/${k*2}`], `Entlang des Pfades wird multipliziert: ${Array(n).fill('1/'+f[1]).join(' · ')} = 1/${k}.`); }],
    [2, () => { const a = wz(3, 6), b = wz(2, 5), c = wz(2, 4); return zahlF(`Zur Wahl stehen ${a} Hosen, ${b} Shirts und ${c} Paar Schuhe. Wie viele Outfits sind möglich?`, a*b*c, undefined, `Produktregel: ${a} · ${b} · ${c} = ${a*b*c}.`); }],
    [3, () => { const r = wz(2, 5), b = wz(2, 5), n = r+b; return wahlF(`${r} rote und ${b} blaue Kugeln. Du ziehst zweimal ohne Zurücklegen. Wie wahrscheinlich ist zweimal Rot?`, `${r}/${n} · ${r-1}/${n-1}`, [`${r}/${n} · ${r}/${n}`, `${r}/${n} + ${r-1}/${n-1}`, `${r}/${n} · ${r-1}/${n}`], `Beim zweiten Zug fehlt eine rote Kugel, es sind nur noch ${n-1} Kugeln da.`, { irrtum:{ 1:'So wäre es mit Zurücklegen.' } }); }]
  ],
  aehnlich:[
    [1, () => { const m = von([1000,2000,5000,10000,20000,50000]), c = wz(2, 9); return zahlF(`Eine Karte hat den Maßstab 1 : ${dz(m)}. Zwei Orte liegen auf der Karte ${c} cm auseinander. Wie viele Meter sind das?`, c*m/100, 'm', `${c} · ${dz(m)} cm = ${dz(c*m)} cm = ${dz(c*m/100)} m.`); }],
    [2, () => { const s = wz(2, 5), k = wz(3, 9); return zahlF(`Ein ${s} m hoher Pfahl wirft ${s*2} m Schatten. Ein Baum wirft gleichzeitig ${k*2} m Schatten. Wie hoch ist der Baum?`, k, 'm', `Der Schatten ist immer doppelt so lang wie der Gegenstand hoch: ${k*2} : 2 = ${k}.`); }],
    [2, () => { const k = wz(2, 4), f = wz(2, 12); return zahlF(`Eine Figur mit ${f} cm² wird mit dem Faktor ${k} gestreckt. Wie groß ist die neue Fläche?`, f*k*k, 'cm²', `Flächen wachsen mit dem Quadrat des Faktors: ${f} · ${k*k} = ${f*k*k}.`); }],
    [3, () => { const k = wz(2, 3), v = wz(2, 9); return zahlF(`Ein Würfelturm hat ${v} cm³ Volumen. Alle Längen werden ${k}-mal so groß. Wie groß ist das Volumen jetzt?`, v*k**3, 'cm³', `Volumen wächst mit der dritten Potenz: ${v} · ${k**3} = ${v*k**3}.`); }],
    [2, () => { const a = wz(2, 6), b = wz(3, 8), k = von([2,3,4,1.5]); return zahlF(`Zwei Dreiecke sind ähnlich. Zur Seite ${a*2} cm gehört ${dz(a*2*k)} cm. Wie lang ist die Seite, die zu ${b*2} cm gehört?`, b*2*k, 'cm', `Der Faktor ist ${dz(a*2*k)} : ${a*2} = ${dz(k)}, also ${b*2} · ${dz(k)} = ${dz(b*2*k)}.`); }]
  ],
  potenz:[
    [1, () => { const b = von([2,3,5,7,'a','x']), m = wz(3, 9), n = wz(2, 6); return zahlF(`Schreibe ${b}${hoch(m)} · ${b}${hoch(n)} als eine Potenz von ${b}. Wie heißt der Exponent?`, m+n, undefined, `Beim Multiplizieren gleicher Basen addierst du die Exponenten: ${m} + ${n} = ${m+n}.`); }],
    [2, () => { const b = von([2,3,5,10]), m = wz(2, 5), n = wz(2, 5); return zahlF(`Schreibe (${b}${hoch(m)})${hoch(n)} als eine Potenz von ${b}. Wie heißt der Exponent?`, m*n, undefined, `Potenz einer Potenz: Exponenten multiplizieren, ${m} · ${n} = ${m*n}.`); }],
    [2, () => { const [b, n] = von([[2,1],[2,2],[2,3],[4,1],[5,1],[5,2],[10,1],[10,2],[10,3],[4,2]]); return zahlF(`Wie groß ist ${b}${hoch(-n)} als Dezimalzahl?`, b**-n, undefined, `${b}${hoch(-n)} = 1/${b**n} = ${dz(b**-n)}.`); }],
    [2, () => { const a = wz(2, 5), n = von([3,4].filter(x => a**x < 700)); return zahlF(`Berechne ${n === 3 ? '∛' : '∜'}${a**n}.`, a, undefined, `${a}${hoch(n)} = ${a**n}.`); }],
    [3, () => { const w = wz(2, 9), c = wz(1, 9); return zahlF(`Löse √(x + ${c}) = ${w}. Wie groß ist x?`, w*w-c, undefined, `Quadrieren: x + ${c} = ${w*w}, also x = ${vz(w*w-c)}.`); }],
    [2, () => { const z = wz(11, 98), n = wz(3, 6); return zahlF(`Schreibe ${dz(z/10)} · 10${hoch(n)} als gewöhnliche Zahl.`, z*10**(n-1), undefined, `Das Komma rückt ${n} Stellen nach rechts.`); }]
  ],
  kreis:[
    [1, () => { const r = wz(2, 15), f = Math.random() < .5; return zahlF(`Ein Kreis hat den Radius ${r} cm. ${f ? 'Sein Flächeninhalt ist ? · π cm²' : 'Sein Umfang ist ? · π cm'}. Welche Zahl fehlt?`, f ? r*r : 2*r, undefined, f ? `Fläche = π · r², also ${r}² = ${r*r}.` : `Umfang = 2 · π · r, also 2 · ${r} = ${2*r}.`); }],
    [2, () => { const r = wz(2, 6), h = wz(2, 12); return zahlF(`Ein Zylinder hat den Radius ${r} cm und die Höhe ${h} cm. Sein Volumen ist ? · π cm³. Welche Zahl fehlt?`, r*r*h, undefined, `Volumen = π · r² · h = π · ${r*r} · ${h}.`); }],
    [2, () => { const w = von([30,45,60,90,120,180]), r = von([6,12]); return zahlF(`Ein Kreisausschnitt hat ${w}° und den Radius ${r} cm. Seine Fläche ist ? · π cm². Welche Zahl fehlt?`, r*r*w/360, undefined, `${w}° sind 1/${dz(360/w)} des Kreises. ${r*r} : ${dz(360/w)} = ${dz(r*r*w/360)}.`); }],
    [3, () => { const r = von([3,6]); return zahlF(`Eine Kugel hat den Radius ${r} cm. Ihr Volumen ist ? · π cm³. Welche Zahl fehlt?`, 4/3*r**3, undefined, `Volumen = 4/3 · π · r³ = 4/3 · ${r**3} · π.`); }],
    [2, () => { const d = von([20,30,40,50,60,70]), n = wz(2, 9)*10; return zahlF(`Ein Rad hat ${d} cm Durchmesser. Wie weit rollt es bei ${n} Umdrehungen? Rechne mit π ≈ 3.`, 3*d*n/100, 'm', `Eine Umdrehung sind 3 · ${d} = ${3*d} cm. Mal ${n} ergibt ${dz(3*d*n)} cm.`); }]
  ],
  daten:[
    [1, () => { const m = wz(4, 12), l = [m-wz(1, 3), m+wz(0, 3), m-wz(0, 3), m+wz(1, 3)]; l.push(5*m-l.reduce((a, b) => a+b)); return zahlF('Wie groß ist das arithmetische Mittel?', m, undefined, `Die Summe ist ${5*m}, geteilt durch 5 ergibt ${m}.`, { code:l.join('   ') }); }],
    [1, () => { const l = Array.from({ length:von([5,7]) }, () => wz(1, 20)), s = [...l].sort((a, b) => a-b), m = s[(s.length-1)/2]; return zahlF('Wie groß ist der Median?', m, undefined, `Geordnet: ${s.join(', ')}. In der Mitte steht ${m}.`, { code:l.join('   ') }); }],
    [2, () => { const l = Array.from({ length:von([4,6]) }, () => wz(1, 15)), s = [...l].sort((a, b) => a-b), h = s.length/2, m = (s[h-1]+s[h])/2; return zahlF('Wie groß ist der Median?', m, undefined, `Geordnet: ${s.join(', ')}. Mitte zwischen ${s[h-1]} und ${s[h]}: ${dz(m)}.`, { code:l.join('   ') }); }],
    [1, () => { const l = Array.from({ length:6 }, () => wz(2, 40)); const a = Math.max(...l), b = Math.min(...l); return zahlF('Wie groß ist die Spannweite?', a-b, undefined, `Größter minus kleinster Wert: ${a} − ${b} = ${a-b}.`, { code:l.join('   ') }); }],
    [3, () => { const n = von([3,4,5]), m = wz(6, 12), z = m+wz(1, 3)*(n+1); return zahlF(`Der Durchschnitt aus ${n} Zahlen ist ${m}. Dann kommt die Zahl ${z} dazu. Wie groß ist der neue Durchschnitt?`, (n*m+z)/(n+1), undefined, `Summe vorher ${n*m}, nachher ${n*m+z}. Geteilt durch ${n+1} ergibt ${(n*m+z)/(n+1)}.`); }]
  ],
  wachstum:[
    [1, () => { const p = wz(1, 18)*5, r = Math.random() < .4; return zahlF(`Ein Bestand ${r ? 'nimmt' : 'wächst'} jedes Jahr um ${p} %${r ? ' ab' : ''}. Wie groß ist der Wachstumsfaktor?`, r ? 1-p/100 : 1+p/100, undefined, `${r ? '100 % − ' : '100 % + '}${p} % = ${r ? 100-p : 100+p} %, also ${dz(r ? 1-p/100 : 1+p/100)}.`); }],
    [2, () => { const a = wz(1, 9)*10, d = von([2,3,5]), k = wz(3, 5); return zahlF(`${a} Bakterien verdoppeln sich alle ${d} Stunden. Wie viele sind es nach ${d*k} Stunden?`, a*2**k, undefined, `Das sind ${k} Verdopplungen: ${a} · 2${hoch(k)} = ${dz(a*2**k)}.`); }],
    [2, () => { const k = wz(2, 5), e = wz(1, 9), t = von([3,5,8,10,30]); return zahlF(`Ein Stoff hat ${t} Tage Halbwertszeit. Am Anfang sind es ${e*2**k} g. Wie viel ist nach ${t*k} Tagen übrig?`, e, 'g', `Das sind ${k} Halbwertszeiten: ${e*2**k} : ${2**k} = ${e}.`); }],
    [2, () => { const k = wz(1, 9)*1000, p = von([5,10,20]); return zahlF(`${dz(k)} € werden 2 Jahre mit ${p} % verzinst, die Zinsen bleiben auf dem Konto. Wie viel Geld ist es dann?`, k*(1+p/100)**2, '€', `${dz(k)} · ${dz(1+p/100)}² = ${dz(k*(1+p/100)**2)}.`); }],
    [2, () => { const a = wz(1, 5), q = von([2,3]), n = wz(3, 4); return zahlF(`Wie groß ist a${tief(n)}?`, a*q**n, undefined, `Jedes Mal mal ${q}: ${Array.from({ length:n+1 }, (_, i) => a*q**i).join(', ')}.`, { code:`a₀ = ${a}\naₙ₊₁ = ${q} · aₙ` }); }]
  ],
  funktion:[
    [1, () => { const [b, n] = von([[2,3],[2,4],[2,5],[2,6],[3,2],[3,3],[3,4],[5,2],[5,3],[10,2],[10,3],[10,4],[4,2],[4,3]]); return zahlF(`Berechne log${tief(b)}(${dz(b**n)}).`, n, undefined, `${b}${hoch(n)} = ${dz(b**n)}.`); }],
    [2, () => { const [b, n] = von([[2,1],[2,2],[2,3],[2,4],[3,1],[3,2],[5,2],[10,1],[10,3]]); return zahlF(`Berechne log${tief(b)}(1/${dz(b**n)}).`, -n, undefined, `${b}${hoch(-n)} = 1/${dz(b**n)}.`); }],
    [2, () => { const [b, n] = von([[2,3],[2,5],[3,3],[3,2],[5,2],[10,2]]), k = wz(2, 5); return zahlF(`Löse ${k} · ${b}ˣ = ${dz(k*b**n)}. Wie groß ist x?`, n, undefined, `Geteilt durch ${k}: ${b}ˣ = ${b**n}, also x = ${n}.`); }],
    [2, () => { const a = wz(2, 5), b = wz(1, 9), y = wz(-3, 8) || 2; return zahlF(`f(x) = ${a}x − ${b}. Für welches x ist f(x) = ${vz(a*y-b)}?`, y, undefined, `Umkehren: erst + ${b}, dann : ${a}. (${vz(a*y-b)} + ${b}) : ${a} = ${vz(y)}.`); }],
    [2, () => { const a = wz(1, 9), d = von([2,3,4,5,-2,-3]), n = wz(6, 15); return zahlF(`Eine Folge beginnt mit a₁ = ${a}, dann kommt immer ${d < 0 ? `${-d} weg` : `${d} dazu`}. Wie groß ist a${tief(n)}?`, a+(n-1)*d, undefined, `Bis zum ${n}. Glied sind es ${n-1} Schritte: ${a} ${pm((n-1)*d)} = ${vz(a+(n-1)*d)}.`); }]
  ],
  erwartung:[
    [2, () => { const [g, p] = von([[10,.2],[20,.1],[5,.4],[8,.25],[4,.5],[50,.02],[30,.1],[12,.25],[15,.2]]), e = wz(1, 4); return zahlF(`Einsatz ${e} €. Mit Wahrscheinlichkeit ${dz(p)} werden ${g} € ausgezahlt, sonst nichts. Wie viel Gewinn ist je Spiel zu erwarten?`, g*p-e, '€', `Erwartete Auszahlung: ${dz(p)} · ${g} = ${dz(g*p)}. Minus Einsatz ${e} ergibt ${vz(g*p-e)}.`); }],
    [2, () => { const w = [0, wz(1, 4), wz(5, 10)], p = von([[.5,.3,.2],[.6,.3,.1],[.4,.4,.2],[.7,.2,.1],[.2,.5,.3]]); const e = p[1]*w[1]+p[2]*w[2]; return zahlF('Wie groß ist der Erwartungswert von X?', e, undefined, `0 + ${w[1]} · ${dz(p[1])} + ${w[2]} · ${dz(p[2])} = ${dz(e)}.`, { code:`k         ${w.map(x => String(x).padEnd(5)).join('')}\nP(X = k)  ${p.map(x => dz(x).padEnd(5)).join('')}` }); }],
    [1, () => { const a = wz(1, 4)/10, b = wz(1, 4)/10, c = +(1-a-b).toFixed(2); return zahlF('Welche Wahrscheinlichkeit fehlt in der Verteilung (als Dezimalzahl)?', c, undefined, `Alle zusammen ergeben 1: 1 − ${dz(a)} − ${dz(b)} = ${dz(c)}.`, { code:`k         1    2    3\nP(X = k)  ${dz(a)}  ${dz(b)}  ?` }); }],
    [2, () => { const p = von([[.1,.3,.4,.2],[.2,.4,.3,.1],[.3,.3,.3,.1],[.1,.2,.3,.4],[.4,.3,.2,.1]]), k = wz(1, 2), m = Math.random() < .5, r = p.filter((_, i) => m ? i >= k : i <= k).reduce((a, b) => a+b); return zahlF(`Wie groß ist die Wahrscheinlichkeit für ${m ? 'mindestens' : 'höchstens'} ${k} (als Dezimalzahl)?`, r, undefined, `${k} zählt mit: ${p.map((x, i) => [x, i]).filter(([, i]) => m ? i >= k : i <= k).map(x => dz(x[0])).join(' + ')} = ${dz(r)}.`, { code:`k         0    1    2    3\nP(X = k)  ${p.map(dz).join('  ')}` }); }]
  ],
  sinus:[
    [1, () => { const a = wz(2, 9), c = wz(1, 9), m = Math.random() < .5; return zahlF(`Wie groß ist der ${m ? 'größte' : 'kleinste'} Funktionswert von f(x) = ${a} · sin(x) + ${c}?`, m ? a+c : c-a, undefined, `sin(x) liegt zwischen −1 und 1: ${m ? `${a} + ${c}` : `−${a} + ${c}`} = ${vz(m ? a+c : c-a)}.`); }],
    [1, () => { const [w, b] = von([[30,'π/6'],[45,'π/4'],[60,'π/3'],[90,'π/2'],[180,'π'],[270,'3π/2'],[360,'2π'],[120,'2π/3'],[135,'3π/4']]); return zahlF(`Ein Winkel ist im Bogenmaß ${b}. Wie viel Grad sind das?`, w, '°', `π entspricht 180°, also ${b} = ${w}°.`); }],
    [2, () => { const b = von([2,3,4,5,6,8,9,10]); return zahlF(`Wie viele Grad lang ist eine Periode von f(x) = sin(${b}x)?`, 360/b, '°', `Der Faktor ${b} staucht die Kurve: 360° : ${b} = ${360/b}°.`); }],
    [2, () => { const a = wz(3, 12), b = wz(2, 9)*2; return zahlF(`Zwei Seiten eines Dreiecks sind ${a} cm und ${b} cm lang. Sie schließen 30° ein. Wie groß ist die Fläche? (sin 30° = 0,5)`, a*b/4, 'cm²', `1/2 · a · b · sin γ = 0,5 · ${a} · ${b} · 0,5 = ${dz(a*b/4)}.`); }],
    [3, () => { const [a, b, c] = von([[3,8,7],[5,8,7]]); return zahlF(`Zwei Seiten sind ${a} cm und ${b} cm lang und schließen 60° ein. Wie lang ist die dritte Seite? (cos 60° = 0,5)`, c, 'cm', `Kosinussatz: ${a*a} + ${b*b} − 2 · ${a} · ${b} · 0,5 = ${c*c}, die Wurzel ist ${c}.`); }]
  ],
  prozent:[
    [2, () => { const g = wz(2, 12)*20, p = von([5,10,15,20,25,30]); return zahlF(`Ein Preis steigt von ${g} € auf ${eu(g*(1+p/100))} €. Um wie viel Prozent ist er gestiegen?`, p, '%', `Der Unterschied ist ${dz(g*p/100)} €. ${dz(g*p/100)} : ${g} = ${dz(p/100)}, also ${p} %.`); }],
    [3, () => { const p = von([10,20,25,30,40,50]), g = wz(2, 15)*20, n = g*(1-p/100); return zahlF(`Nach ${p} % Rabatt kostet ein Spiel noch ${dz(n)} €. Wie viel kostete es vorher?`, g, '€', `${dz(n)} € sind ${100-p} %. Geteilt durch ${dz(1-p/100)} ergibt ${g} €.`); }],
    [2, () => { const k = wz(2, 20)*100, p = von([1,2,3,4,5]), m = von([3,6,9]); return zahlF(`${dz(k)} € werden ${m} Monate lang zu ${p} % Jahreszinsen angelegt. Wie viel Zinsen gibt es?`, k*p/100*m/12, '€', `Im Jahr wären es ${dz(k*p/100)} €, in ${m} Monaten ${m}/12 davon.`); }],
    [1, () => { const p = von([10,20,25,50]), g = wz(2, 20)*20; return zahlF(`Wie viel sind ${p} % von ${g} €?`, p*g/100, '€', `${g} · ${p} : 100 = ${dz(p*g/100)}.`); }],
    [2, () => { const p = von([10,15,20,25,30,40]), g = wz(2, 12)*20; return zahlF(`Eine Jacke kostet ${g} €. Es gibt ${p} % Rabatt. Wie viel zahlst du?`, g*(1-p/100), '€', `Du zahlst ${100-p} % von ${g} €, das sind ${dz(g*(100-p)/100)} €.`); }],
    [2, () => { const g = von([20,25,40,50,80,200]), p = wz(1, 9)*(g === 25 ? 8 : 10), w = g*p/100; return zahlF(`${dz(w)} von ${g} Schülern kommen mit dem Rad. Wie viel Prozent sind das?`, p, '%', `${dz(w)} : ${g} = ${dz(w/g)}, also ${p} %.`); }],
    [3, () => { const p = von([10,20,25,40]), g = wz(2, 15)*20, w = g*p/100; return zahlF(`${p} % eines Betrags sind ${dz(w)} €. Wie groß ist der ganze Betrag?`, g, '€', `1 % sind ${dz(w/p)} €, 100 % also ${g} €.`); }]
  ],
  linear:[
    [2, () => { const x = wz(1, 9), y = wz(1, 9), a = wz(2, 4); return zahlF('Löse das Gleichungssystem. Wie groß ist x?', x, undefined, `Setze y = ${x+y} − x ein: ${a}x + ${x+y} − x = ${a*x+y}, also ${mal(a-1)}x = ${(a-1)*x} und x = ${x}.`, { code:`x + y = ${x+y}\n${a}x + y = ${a*x+y}` }); }],
    [3, () => { const e = wz(3, 12), k = wz(3, 12), p = von([3,4,5]), q = p+wz(2, 4); return zahlF(`${e+k} Leute gehen ins Kino. Kinder zahlen ${p} €, Erwachsene ${q} €. Zusammen sind es ${e*q+k*p} €. Wie viele Erwachsene sind dabei?`, e, undefined, `Alle zum Kinderpreis wären ${(e+k)*p} €. Es fehlen ${e*(q-p)} €, je Erwachsenem ${q-p} €: ${e*(q-p)} : ${q-p} = ${e}.`); }],
    [2, () => { const g = wz(2, 9)*10, p = wz(2, 9), n = wz(3, 12); return zahlF(`Ein Ruderboot kostet ${g} € Pfand und ${p} € je Stunde. Du zahlst zuerst ${g+n*p} €. Für wie viele Stunden?`, n, 'Stunden', `${p}x + ${g} = ${g+n*p}, also ${p}x = ${n*p} und x = ${n}.`); }],
    [1, () => { const m = wz(2, 6), n = wz(-9, 9) || 4, x = wz(2, 7); return zahlF(`Berechne f(${x}) für f(x) = ${m}x ${n < 0 ? '−' : '+'} ${Math.abs(n)}.`, m*x+n, undefined, `${m} · ${x} ${n < 0 ? '−' : '+'} ${Math.abs(n)} = ${m*x+n}.`); }],
    [2, () => { const m = wz(2, 6), x = wz(2, 9); return zahlF(`Wo ist die Nullstelle von f(x) = ${m}x − ${m*x}?`, x, undefined, `${m}x = ${m*x}, also x = ${x}.`); }],
    [3, () => { const m = wz(2, 5), a = wz(0, 3), n = wz(1, 9), d = wz(2, 4); return zahlF(`Eine Gerade geht durch (${a} | ${m*a+n}) und (${a+d} | ${m*(a+d)+n}). Wie groß ist ihr Anstieg?`, m, undefined, `Unterschied der y-Werte durch Unterschied der x-Werte: ${m*d} : ${d} = ${m}.`); }]
  ],
  pythagoras:[
    [1, () => { const [a, b, h] = von([[3,4,5],[6,8,10],[8,6,10],[4,3,5]]), f = von(['sin','cos','tan']), w = { sin:a/h, cos:b/h, tan:a/b }[f]; return f === 'tan' && a < b ? zahlF(`Rechtwinkliges Dreieck: Gegenkathete von α ${a} cm, Ankathete ${b} cm. Wie groß ist tan α?`, a/b, undefined, `Gegenkathete durch Ankathete: ${a} : ${b} = ${dz(a/b)}.`) : zahlF(`Rechtwinkliges Dreieck: Gegenkathete von α ${a} cm, Ankathete ${b} cm, Hypotenuse ${h} cm. Wie groß ist ${f === 'cos' ? 'cos' : 'sin'} α?`, f === 'cos' ? b/h : a/h, undefined, f === 'cos' ? `Ankathete durch Hypotenuse: ${b} : ${h} = ${dz(b/h)}.` : `Gegenkathete durch Hypotenuse: ${a} : ${h} = ${dz(a/h)}.`); }],
    [2, () => { const l = wz(2, 30)*2; return zahlF(`Eine Rampe ist ${l} m lang und steigt mit 30° an. Wie hoch führt sie? (sin 30° = 0,5)`, l/2, 'm', `Höhe = Länge · sin 30° = ${l} · 0,5 = ${l/2}.`); }],
    [3, () => { const [p, q] = von([[4,9],[2,8],[3,12],[1,9],[1,16],[4,16],[9,16],[5,20]]); return zahlF(`Die Höhe teilt die Hypotenuse in ${p} cm und ${q} cm. Wie lang ist die Höhe?`, Math.sqrt(p*q), 'cm', `Höhensatz: h² = ${p} · ${q} = ${p*q}, also h = ${Math.sqrt(p*q)}.`); }],
    [2, () => { const [a, b, h] = von([[3,4,5],[6,8,10],[5,12,13],[9,12,15],[8,15,17],[12,16,20]]); return zahlF(`Die Katheten sind ${a} cm und ${b} cm lang. Wie lang ist die Hypotenuse?`, h, 'cm', `${a}² + ${b}² = ${a*a+b*b}, die Wurzel ist ${h}.`); }],
    [3, () => { const [a, b, h] = von([[3,4,5],[6,8,10],[5,12,13],[9,12,15],[8,15,17]]); return zahlF(`Eine ${h} m lange Leiter steht unten ${a} m von der Wand weg. Wie hoch reicht sie?`, b, 'm', `${h}² − ${a}² = ${h*h-a*a}, die Wurzel ist ${b}.`); }]
  ],
  quadrat:[
    [1, () => { const d = wz(-6, 6) || 2, e = wz(-9, 9) || 3, x = Math.random() < .5; return zahlF(`Der Scheitel von y = (x ${pm(-d)})² ${pm(e)} liegt bei (? | ?). Wie groß ist seine ${x ? 'x' : 'y'}-Koordinate?`, x ? d : e, undefined, `Der Scheitel ist (${vz(d)} | ${vz(e)}). In der Klammer ist das Vorzeichen umgekehrt.`); }],
    [2, () => { const p = wz(-4, 4)*2 || 6, q = wz(-9, 9) || 5; return zahlF('Welche Zahl steht in der Lösungsformel unter der Wurzel?', p*p/4-q, undefined, `(p/2)² − q = ${p*p/4} ${pm(-q)} = ${vz(p*p/4-q)}.`, { code:`x² ${pm(p)}x ${pm(q)} = 0` }); }],
    [2, () => { const a = wz(1, 6), b = wz(a+1, 9); return zahlF(`Welche größere Lösung hat x² − ${a+b}x + ${a*b} = 0?`, b, undefined, `(x − ${a})(x − ${b}) = 0, also x = ${a} oder x = ${b}.`); }],
    [1, () => { const a = wz(3, 12); return zahlF(`Wie heißt die positive Lösung von x² = ${a*a}?`, a, undefined, `${a} · ${a} = ${a*a}. Auch −${a} ist eine Lösung.`); }]
  ],
  tempo:[
    [1, () => { const v = wz(2, 12), t = wz(3, 10); return zahlF(`Ein Fahrrad fährt ${t} Sekunden lang mit ${v} m/s. Wie weit kommt es?`, v*t, 'm', `Weg = Geschwindigkeit · Zeit = ${v} · ${t} = ${v*t}.`); }],
    [2, () => { const v = von([40,50,60,80,90,120]), t = wz(2, 5); return zahlF(`Ein Zug fährt ${v*t} km in ${t} Stunden. Wie schnell ist er im Durchschnitt?`, v, 'km/h', `${v*t} km : ${t} h = ${v} km/h.`); }],
    [2, () => { const [s, r] = von([['Aluminium',2.7],['Eisen',7.9],['Holz',.7],['Kupfer',8.9]]), v = von([10,100]); return zahlF(`Ein Körper aus ${s} hat ein Volumen von ${v} cm³. Die Dichte ist ${dz(r)} g/cm³. Welche Masse hat er?`, r*v, 'g', `Masse = Dichte · Volumen = ${dz(r)} · ${v} = ${dz(r*v)}.`); }],
    [3, () => { const v = wz(1, 6)*5; return zahlF(`Rechne ${v} m/s in km/h um.`, v*3.6, 'km/h', `Mal 3,6: ${v} · 3,6 = ${dz(v*3.6)}.`); }]
  ],
  kraft:[
    [1, () => { const m = wz(2, 30); return zahlF(`Wie groß ist die Gewichtskraft auf ${m} kg? Rechne mit 10 N/kg.`, m*10, 'N', `${m} kg · 10 N/kg = ${m*10} N.`); }],
    [2, () => { const l = wz(2, 5), f = wz(2, 9)*10, k = wz(2, 5); return zahlF(`Am Hebel wirken links ${f*k} N im Abstand ${l} cm. Rechts beträgt der Abstand ${l*k} cm. Welche Kraft hält das Gleichgewicht?`, f, 'N', `${f*k} · ${l} = F · ${l*k}. Der Arm ist ${k}-mal so lang, es reicht ein${k === 2 ? 'e' : ''} ${BRUCHTEIL[k]} der Kraft: ${f} N.`); }],
    [3, () => { const d = von([20,25,40,50]), s = wz(2, 8); return zahlF(`Eine Feder wird durch ${dz(d*s/100)} N um ${s} cm gedehnt. Um wie viel dehnt sie sich bei ${dz(d*s/100*3)} N?`, s*3, 'cm', `Dreifache Kraft, dreifache Dehnung: 3 · ${s} cm = ${s*3} cm.`); }]
  ],
  strom:[
    [2, () => { const p = von([500,1000,1500,2000]), t = wz(2, 6); return zahlF(`Ein Gerät mit ${p} W läuft ${t} Stunden. Wie viele Kilowattstunden sind das?`, p*t/1000, 'kWh', `${dz(p/1000)} kW · ${t} h = ${dz(p*t/1000)} kWh.`); }],
    [1, () => { const r = von([5,10,20,40,50]), i = wz(1, 5); return zahlF(`Durch einen Widerstand von ${r} Ω fließen ${dz(i/10)} A. Welche Spannung liegt an?`, r*i/10, 'V', `U = R · I = ${r} · ${dz(i/10)} = ${dz(r*i/10)}.`); }],
    [2, () => { const u = von([6,9,12,24]), r = von([2,3,6].filter(x => u%x === 0)); return zahlF(`An ${u} V liegt ein Widerstand von ${r} Ω. Wie groß ist die Stromstärke?`, u/r, 'A', `I = U : R = ${u} : ${r} = ${dz(u/r)}.`); }],
    [2, () => { const a = wz(2, 9)*10, b = wz(2, 9)*10; return zahlF(`${a} Ω und ${b} Ω sind in Reihe geschaltet. Wie groß ist der Gesamtwiderstand?`, a+b, 'Ω', `In Reihe addieren sich die Widerstände: ${a} + ${b} = ${a+b}.`); }],
    [3, () => { const [a, b] = von([[10,10],[20,20],[40,40],[60,60],[80,80],[100,100]]); return zahlF(`${a} Ω und ${b} Ω sind parallel geschaltet. Wie groß ist der Gesamtwiderstand?`, a*b/(a+b), 'Ω', `Zwei gleiche Widerstände parallel ergeben die Hälfte: ${a} : 2 = ${a/2}. Der Strom hat zwei Wege.`); }]
  ],
  strom7:[
    [1, () => { const n = wz(2, 6); return zahlF(`${n} Batterien zu je 1,5 V werden hintereinander geschaltet. Wie groß ist die Gesamtspannung?`, n*1.5, 'V', `In Reihe addieren sich die Spannungen: ${n} · 1,5 = ${dz(n*1.5)}.`); }],
    [2, () => { const a = wz(1, 7), b = wz(1, 7); return zahlF(`Zwei Lampen sind parallel geschaltet. Durch sie fließen ${dz(a/10)} A und ${dz(b/10)} A. Wie groß ist der Gesamtstrom?`, (a+b)/10, 'A', `In der Parallelschaltung addieren sich die Ströme: ${dz((a+b)/10)} A.`); }],
    [2, () => { const g = von([6,9,12]), a = wz(1, g-2); return zahlF(`Zwei Lampen liegen in Reihe an ${g} V. An der ersten misst du ${a} V. Wie viel an der zweiten?`, g-a, 'V', `Die Teilspannungen ergeben zusammen ${g} V: ${g} − ${a} = ${g-a}.`); }]
  ],
  energie:[
    [1, () => { const p = von([10,20,40,60,100]), t = wz(2, 9); return zahlF(`Eine Lampe hat ${p} W und brennt ${t} Sekunden. Wie viel Energie wandelt sie um?`, p*t, 'J', `E = P · t = ${p} · ${t} = ${p*t}.`); }],
    [2, () => { const f = wz(2, 20)*10, h = wz(2, 6); return zahlF(`Du hebst eine Kiste mit ${f} N Gewichtskraft ${h} m hoch. Um wie viel steigt ihre potentielle Energie?`, f*h, 'J', `E = F · h = ${f} · ${h} = ${f*h}.`); }],
    [3, () => { const z = wz(2, 10)*100, e = von([20,25,40,50,60,80]); return zahlF(`Eine Maschine nimmt ${z} J auf und hat einen Wirkungsgrad von ${e} %. Wie viel Energie ist nutzbar?`, z*e/100, 'J', `${e} % von ${z} J sind ${z*e/100} J.`); }]
  ],
  druck:[
    [1, () => { const f = wz(2, 12)*100, a = von([2,4,5]); return zahlF(`Eine Kraft von ${f} N drückt auf ${a} m². Wie groß ist der Druck?`, f/a, 'Pa', `p = F : A = ${f} : ${a} = ${dz(f/a)}.`); }],
    [2, () => { const h = wz(2, 40)*10; return zahlF(`Wie groß ist der Wasserdruck in ${h/10} m Tiefe, ohne Luftdruck? Je 10 m sind es etwa 1 bar.`, h/100, 'bar', `${h/10} m : 10 m = ${dz(h/100)}, also etwa ${dz(h/100)} bar.`); }],
    [3, () => { const k = von([2,4,5,10,20]), a = wz(2, 8), f = wz(2, 9)*10; return zahlF(`Hydraulik: Kleiner Kolben ${a} cm², großer Kolben ${a*k} cm². Du drückst mit ${f} N auf den kleinen. Welche Kraft wirkt am großen?`, f*k, 'N', `Der Druck ist überall gleich. ${k}-fache Fläche heißt ${k}-fache Kraft: ${f*k} N.`); }]
  ],
  waerme:[
    [2, () => { const m = wz(1, 5), t = von([10,20]); return zahlF(`Wie viel Energie braucht man, um ${m} kg Wasser um ${t} K zu erwärmen? Rechne mit 4,2 kJ je kg und K.`, 4.2*m*t, 'kJ', `Q = c · m · ΔT = 4,2 · ${m} · ${t} = ${dz(4.2*m*t)}.`); }],
    [1, () => { const t = wz(1, 40)*5-50; return zahlF(`Rechne ${t < 0 ? '−'+(-t) : t} °C in Kelvin um. Rechne mit 273.`, t+273, 'K', `${t < 0 ? '−'+(-t) : t} + 273 = ${t+273}.`); }]
  ],
  bewegung:[
    [1, () => { const a = wz(1, 6), t = wz(2, 9); return zahlF(`Ein Auto beschleunigt aus dem Stand ${t} s lang mit ${a} m/s². Wie schnell ist es dann?`, a*t, 'm/s', `v = a · t = ${a} · ${t} = ${a*t}.`); }],
    [2, () => { const a = von([2,4,6]), t = wz(2, 8); return zahlF(`Ein Roller beschleunigt aus dem Stand ${t} s lang mit ${a} m/s². Welchen Weg legt er zurück?`, a*t*t/2, 'm', `s = ½ · a · t² = ½ · ${a} · ${t*t} = ${a*t*t/2}.`); }],
    [2, () => { const t = wz(1, 6); return zahlF(`Ein Stein fällt ${t} s frei. Wie tief fällt er? Rechne mit g = 10 m/s².`, 5*t*t, 'm', `s = ½ · 10 · ${t}² = ${5*t*t}.`); }]
  ],
  newton:[
    [1, () => { const m = wz(2, 40), a = wz(2, 6); return zahlF(`Welche Kraft beschleunigt ${m} kg mit ${a} m/s²?`, m*a, 'N', `F = m · a = ${m} · ${a} = ${m*a}.`); }],
    [2, () => { const m = von([2,4,5,10,20]), a = wz(2, 9); return zahlF(`Ein Wagen mit ${m} kg wird ohne Reibung mit ${m*a} N gezogen. Wie groß ist die Beschleunigung?`, a, 'm/s²', `a = F : m = ${m*a} : ${m} = ${a}.`); }]
  ],
  schwingung:[
    [1, () => { const f = von([2,4,5,10,20,50]); return zahlF(`Eine Schwingung hat ${f} Hz. Wie lange dauert eine Schwingung?`, 1/f, 's', `T = 1 : f = 1 : ${f} = ${dz(1/f)}.`); }],
    [2, () => { const l = wz(2, 9), f = wz(2, 9); return zahlF(`Eine Welle hat die Wellenlänge ${l} m und ${f} Hz. Wie schnell breitet sie sich aus?`, l*f, 'm/s', `v = λ · f = ${l} · ${f} = ${l*f}.`); }],
    [2, () => { const t = wz(2, 12); return zahlF(`Zwischen Blitz und Donner vergehen ${t} s. Wie weit ist das Gewitter weg? Rechne mit 340 m/s.`, 340*t, 'm', `340 · ${t} = ${340*t}.`); }]
  ],
  kern:[
    [2, () => { const n = wz(2, 3), a = wz(1, 10)*(2**n)*10; return zahlF(`Eine Probe enthält ${a} mg eines radioaktiven Stoffs. Wie viel ist nach ${n} Halbwertszeiten noch da?`, a/2**n, 'mg', `${n}-mal halbieren: ${Array.from({ length:n+1 }, (_, i) => a/2**i).join(' → ')}.`); }],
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
  ],
  klima10:[
    [2, () => { const h = wz(2, 9), t = wz(12, 26), u = von([200,300,400,500]); return zahlF(`Im Tal auf ${u} m sind es ${t} °C. Je 100 m Höhe wird es 0,5 °C kälter. Wie warm ist es auf ${u+h*200} m?`, t-h, '°C', `Der Höhenunterschied ist ${h*200} m, also ${h*2} · 0,5 °C = ${h} °C weniger.`); }],
    [2, () => { const mm = wz(3, 30), f = von([10,20,50,100,200]); return zahlF(`Es fallen ${mm} mm Regen auf ein Dach mit ${f} m² Grundfläche. Wie viele Liter sind das?`, mm*f, 'Liter', `1 mm Regen ist 1 Liter je m²: ${mm} · ${f} = ${dz(mm*f)}.`); }],
    [2, () => { const k = wz(-9, 4), w = wz(15, 23); return zahlF(`Der kälteste Monat hat im Mittel ${vz(k)} °C, der wärmste ${w} °C. Wie groß ist die Jahresschwankung?`, w-k, '°C', `Wärmster minus kältester Monat: ${w} − ${k < 0 ? `(${vz(k)})` : k} = ${w-k}.`); }],
    [1, () => { const [g, r, f] = von([['den Luftdruck','Barometer',['Thermometer','Hygrometer','Anemometer']],['die Temperatur','Thermometer',['Barometer','Hygrometer','Anemometer']],['die Luftfeuchtigkeit','Hygrometer',['Barometer','Thermometer','Anemometer']],['die Windgeschwindigkeit','Anemometer',['Barometer','Hygrometer','Thermometer']]]); return wahlF(`Welches Gerät misst ${g}?`, r, f, `Das ${r} misst ${g}.`); }]
  ],
  gestein:[
    [1, () => { const [n, g] = von([['Granit',0],['Basalt',0],['Sandstein',1],['Kalkstein',1],['Kreide',1],['Gneis',2],['Marmor',2]]), G = ['Magmatit','Sedimentgestein','Metamorphit','Das ist kein Gestein']; return wahlF(`Zu welcher Gruppe gehört ${n}?`, G[g], G.filter((_, i) => i !== g), `${n} ist ${['aus Gesteinsschmelze erstarrt','durch Ablagerung entstanden','durch Druck und Hitze umgewandelt'][g]}.`); }]
  ],
  boden:[
    [2, () => { const g = von([100,150,200,250]), a = wz(3, 9)*g/10; return zahlF(`Auf eine Bodenprobe werden ${g} ml Wasser gegossen, unten kommen ${dz(a)} ml an. Wie viel Wasser hat der Boden gehalten?`, g-a, 'ml', `${g} − ${dz(a)} = ${dz(g-a)} ml.`); }],
    [2, () => { const c = wz(5, 60), d = von([100,200]); return zahlF(`In ${d} Jahren bildet sich 1 cm Boden. Wie lange dauert es, bis ${c} cm entstanden sind?`, c*d, 'Jahre', `${c} · ${d} Jahre = ${dz(c*d)} Jahre.`); }]
  ],
  sachsen:[
    [2, () => { const [m, e] = von([[25000,250],[50000,500],[100000,1000]]), c = wz(2, 12)*2; return zahlF(`Auf einer Karte 1 : ${dz(m)} sind es ${c} cm bis zum Ziel. Wie viele Kilometer sind das in Wirklichkeit?`, c*e/1000, 'km', `1 cm sind ${e} m. ${c} · ${e} m = ${dz(c*e)} m.`); }],
    [2, () => { const [m, e] = von([[25000,.25],[50000,.5],[100000,1]]), k = wz(2, 9); return zahlF(`Eine Karte hat den Maßstab 1 : ${dz(m)}. Wie viele Zentimeter auf der Karte sind ${k} km?`, k/e, 'cm', `1 cm sind ${dz(e)} km. ${k} : ${dz(e)} = ${k/e}.`); }],
    [1, () => { const a = wz(12, 40)*10, d = wz(5, 45)*5; return zahlF(`Eine Wanderung beginnt auf ${a} m und endet auf ${a+d} m Höhe. Wie groß ist der Höhenunterschied?`, d, 'm', `${a+d} − ${a} = ${d} m.`); }]
  ],
  tropen:[
    [2, () => { const k = wz(24, 26), w = k+wz(1, 3); return zahlF(`Am Äquator hat der kühlste Monat im Mittel ${k} °C, der wärmste ${w} °C. Wie groß ist die Jahresschwankung?`, w-k, '°C', `${w} − ${k} = ${w-k}. In den Tropen ist sie sehr klein.`); }]
  ],
  kultur:[
    [2, () => { const f = von([20,25,40,50,80]), d = wz(4, 40)*10; return zahlF(`Eine Gemeinde hat ${dz(f*d)} Einwohner auf ${f} km². Wie groß ist die Bevölkerungsdichte?`, d, 'Einwohner/km²', `${dz(f*d)} : ${f} = ${d}.`); }],
    [2, () => { const a = wz(3, 20), e = a+wz(2, 25); return zahlF(`In eine Stadt pendeln täglich ${dz(e*1000)} Menschen ein und ${dz(a*1000)} aus. Wie groß ist der Überschuss?`, (e-a)*1000, 'Menschen', `${dz(e*1000)} − ${dz(a*1000)} = ${dz((e-a)*1000)}.`); }],
    [2, () => { const g = wz(4, 15)*100, s = g+wz(1, 9)*100; return zahlF(`Eine Stadt hat in einem Jahr ${dz(g)} Geburten und ${dz(s)} Sterbefälle. Um wie viele Menschen schrumpft sie ohne Zuzug?`, s-g, 'Menschen', `${dz(s)} − ${dz(g)} = ${dz(s-g)}. Ohne Zuzug würde die Stadt kleiner.`); }]
  ],
  global:[
    [2, () => { const p = von([10,20,25,30,50]), q = von([1,2,3,4]); return zahlF(`Eine Hose kostet ${p} €. Davon sind ${q} % Lohn für die Näherei. Wie viele Cent sind das?`, p*q, 'Cent', `1 % von ${p} € sind ${p} Cent. ${q} · ${p} = ${p*q}.`); }]
  ]
};
/* ---------- Leistungskurs: Helfer für die Vorlagen darunter ---------- */
const lkMisch = l => { const a = [...l]; for(let i=a.length-1;i>0;i--){ const j = wz(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lkZahlen = (n, a, b) => lkMisch(Array.from({ length:b-a+1 }, (_, i) => a+i)).slice(0, n);
const lkHex = n => n.toString(16).toUpperCase().padStart(2, '0'), lkZwei = n => bin(n < 0 ? 256+n : n, 8), lkIst = l => l.join(', ');
const lkAB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lkCaesar = (w, k) => [...w].map(b => lkAB[(lkAB.indexOf(b)+k+26)%26]).join('');
const lkPot = (b, e, n) => { let r = 1; for(let i=0;i<e;i++) r = r*b%n; return r; };
const lkRsa = () => von([[3,11,3,7],[3,11,7,3],[5,11,3,27],[5,11,7,23],[3,7,5,5],[5,7,5,5],[7,11,7,43],[3,17,3,11],[2,11,3,7],[2,17,5,13]]);   // p, q, e, d
// Zahl mit eigenen Falschantworten, sortiert zum Antippen
const lkWert = (frage, x, falsch, einheit, erklaerung, mehr) => { const e = einheit ? '\u00a0'+einheit : '', l = [x, ...[...new Set(falsch)].filter(v => v !== x && v >= 0).slice(0, 3)].sort((a, b) => a-b); return { typ:'auswahl', sortiert:true, frage, antworten:l.map(v => dz(v)+e), richtig:[l.indexOf(x)], erklaerung, ...mehr }; };
const lkRest = (x, n) => lkMisch(Array.from({ length:n-1 }, (_, i) => i+1).filter(v => v !== x));   // mögliche andere Reste
const LK_TERME = [['A ∧ B', (a, b) => a & b], ['A ∨ B', (a, b) => a | b], ['¬A ∧ B', (a, b) => (1-a) & b], ['¬A ∨ B', (a, b) => (1-a) | b], ['A ∧ ¬B', (a, b) => a & (1-b)], ['¬(A ∧ B)', (a, b) => 1-(a & b)], ['¬(A ∨ B)', (a, b) => 1-(a | b)], ['A ⊕ B', (a, b) => a ^ b]];
const LK_DREI = [['A ∧ (B ∨ C)', (a, b, c) => a & (b | c)], ['A ∨ (B ∧ C)', (a, b, c) => a | (b & c)], ['¬A ∧ (B ∨ C)', (a, b, c) => (1-a) & (b | c)], ['(A ∨ B) ∧ ¬C', (a, b, c) => (a | b) & (1-c)], ['A ∧ B ∧ C', (a, b, c) => a & b & c], ['A ∨ B ∨ C', (a, b, c) => a | b | c], ['(A ∧ B) ∨ C', (a, b, c) => (a & b) | c]];
function lkBaum(werte){ const k = {}; let w = null; for(const v of werte){ k[v] = [null, null]; if(w === null){ w = v; continue; } let x = w; for(;;){ const s = v < x ? 0 : 1; if(k[x][s] === null){ k[x][s] = v; break; } x = k[x][s]; } } return { w, k }; }
const lkLauf = ({ k }, x, art) => { if(x === null) return []; const l = lkLauf({ k }, k[x][0], art), r = lkLauf({ k }, k[x][1], art); return art === 'pre' ? [x, ...l, ...r] : art === 'post' ? [...l, ...r, x] : [...l, x, ...r]; };
const lkHoehe = ({ k }, x) => x === null ? -1 : 1+Math.max(lkHoehe({ k }, k[x][0]), lkHoehe({ k }, k[x][1]));
const lkZeig = ({ w, k }) => { const z = (x, t, v) => x === null ? [] : ['   '.repeat(t)+v+x, ...z(k[x][0], t+1, 'L '), ...z(k[x][1], t+1, 'R ')]; return z(w, 0, '').join('\n'); };   // L linkes, R rechtes Kind
Object.assign(VORLAGEN, {
  lkzahlen:[
    [1, () => { const n = wz(33, 250); return zahlF(`Welche Dezimalzahl ist ${bin(n, 8)}₂ (ohne Vorzeichen)?`, n, undefined, `Stellenwerte mit einer 1 addieren: ${[128,64,32,16,8,4,2,1].filter(w => n & w).join(' + ')} = ${n}.`); }],
    [1, () => { const n = wz(17, 250); return zahlF(`Welche Dezimalzahl ist die Hexadezimalzahl ${lkHex(n)}?`, n, undefined, `${n >> 4} · 16 + ${n & 15} = ${n}. Die Ziffern A bis F stehen für 10 bis 15.`); }],
    [2, () => { const n = wz(20, 250); return wahlF(`Wie lautet ${bin(n, 8)}₂ als Hexadezimalzahl?`, lkHex(n), lkMisch([lkHex((n & 15) << 4 | n >> 4), lkHex(n^16), lkHex(n^1), lkHex(n^32), lkHex(n^3)]), `Je vier Bit ergeben eine Hexziffer: ${bin(n >> 4, 4)} = ${(n >> 4).toString(16).toUpperCase()} und ${bin(n & 15, 4)} = ${(n & 15).toString(16).toUpperCase()}.`); }],
    [2, () => { const n = wz(3, 120); return wahlF(`Wie lautet −${n} als 8-Bit-Zahl im Zweierkomplement?`, lkZwei(-n), [bin(255-n, 8), bin(128+n, 8), bin(n, 8), lkZwei(-n-2)], `${n} ist ${bin(n, 8)}. Alle Bits umkehren: ${bin(255-n, 8)}. Dann 1 addieren: ${lkZwei(-n)}.`); }],
    [2, () => { const n = wz(2, 120); return zahlF(`Die 8-Bit-Zahl ${lkZwei(-n)} steht im Zweierkomplement. Welche Dezimalzahl ist das?`, -n, undefined, `Das erste Bit hat den Wert −128: −128 + ${128-n} = −${n}.`); }],
    [2, () => { const b = von([4,5,6,8,10]); return lkWert(`Was ist die größte Zahl im Zweierkomplement mit ${b} Bit?`, 2**(b-1)-1, [2**(b-1), 2**b-1, 2**b], '', `Der Bereich geht von −${2**(b-1)} bis ${2**(b-1)-1}, weil das erste Bit das Vorzeichen bestimmt.`); }],
    [2, () => { const g = wz(1, 14), z = wz(1, 15); return zahlF(`Welche Dezimalzahl ist die binäre Festkommazahl ${bin(g)},${bin(z, 4)}?`, g+z/16, undefined, `Vor dem Komma steht ${g}. Dahinter gelten 0,5, 0,25, 0,125 und 0,0625, zusammen ${dz(z/16)}.`); }],
    [3, () => { const g = wz(1, 12), z = von([2,4,6,8,10,12,14]), t = x => `${bin(x >> 4)},${bin(x & 15, 4)}`, n = g*16+z; return wahlF(`Wie lautet ${dz(n/16)} als binäre Festkommazahl mit 4 Nachkommastellen?`, t(n), [t(n^4), t(n^8), t(n^2), t(n+16)], `${g} ist ${bin(g)}. Den Rest ${dz(z/16)} immer wieder mit 2 multiplizieren, die Ganzzahlen ergeben ${bin(z, 4)}.`); }],
    [2, () => { const a = wz(5, 60), b = wz(5, 60); return wahlF('Was ergibt diese Addition?', bin(a+b, 8), [bin(a^b, 8), bin(a | b, 8), bin(a+b+2, 8), bin(a+b^4, 8)], `${a} + ${b} = ${a+b}. Bei 1 + 1 schreibst du 0 und merkst dir 1 als Übertrag.`, { code:`  ${bin(a, 8)}\n+ ${bin(b, 8)}` }); }]
  ],
  lklogik:[
    [1, () => { const [t, f] = von(LK_TERME), a = wz(0, 1), b = wz(0, 1), r = f(a, b); return { typ:'auswahl', frage:`A = ${a} und B = ${b}. Welchen Wert hat ${t}?`, antworten:[String(r), String(1-r), 'A', 'nicht bestimmbar'], richtig:[0], erklaerung:`Setze die Werte ein. ${t} ergibt hier ${r}.` }; }],
    [2, () => { const [t, f] = von(LK_DREI), [a, b, c] = [wz(0, 1), wz(0, 1), wz(0, 1)], w = f(a, b, c); return wahlF(`${t} ist wahr, das Ergebnis also 1. Bei welcher Belegung stimmt das?`, ...(() => { const alle = [0,1,2,3,4,5,6,7].map(n => [n >> 2, n >> 1 & 1, n & 1]), z = x => `A = ${x[0]}, B = ${x[1]}, C = ${x[2]}`, ja = lkMisch(alle.filter(x => f(...x))), nein = lkMisch(alle.filter(x => !f(...x))); return [z(ja[0]), nein.slice(0, 3).map(z)]; })(), 'Setze jede Belegung ein. Klammern zuerst, dann ¬ vor ∧ vor ∨.'); }],
    [2, () => { const [t, f] = von(LK_DREI), n = [0,1,2,3,4,5,6,7].filter(n => f(n >> 2, n >> 1 & 1, n & 1)).length; return zahlF(`In wie vielen der 8 Zeilen der Wahrheitstabelle ist ${t} wahr?`, n, 'Zeilen', `Mit drei Variablen gibt es 2³ = 8 Belegungen. In ${n} davon kommt 1 heraus.`); }],
    [1, () => { const n = wz(2, 6); return lkWert(`Wie viele Zeilen hat eine Wahrheitstabelle mit ${n} Variablen?`, 2**n, lkMisch([2*n, n*n, 2**(n+1), 2**n-1, 2**(n-1)]), 'Zeilen', `Jede Variable verdoppelt die Zahl der Belegungen: 2${hoch(n)} = ${2**n}.`); }],
    [2, () => { const [t, f] = von(LK_TERME), z = g => '   '+[0,1,2,3].map(n => g(n >> 1, n & 1)).join(' '), and = lkMisch(LK_TERME.filter(x => x[0] !== t)).slice(0, 3); return wahlF('Welcher Term gehört zu dieser Tabelle?', t, and.map(x => x[0]), 'Prüfe Zeile für Zeile. Schon eine abweichende Zeile schließt einen Term aus.', { code:`A B  Ergebnis\n${[0,1,2,3].map(n => `${n >> 1} ${n & 1}     ${f(n >> 1, n & 1)}`).join('\n')}` }); }]
  ],
  lkschaltnetze:[
    [1, () => { const a = wz(0, 1), b = wz(0, 1), t = (s, u) => `Summe ${s}, Übertrag ${u}`; return wahlF(`Ein Halbaddierer bekommt A = ${a} und B = ${b}. Was gibt er aus?`, t(a^b, a&b), [t(0,0), t(0,1), t(1,0), t(1,1)], `Die Summe ist A ⊕ B, der Übertrag A ∧ B. ${a} + ${b} = ${bin(a+b, 2)} im Binärsystem.`); }],
    [2, () => { const a = wz(0, 1), b = wz(0, 1), c = wz(0, 1), n = a+b+c, t = (s, u) => `Summe ${s}, Übertrag ${u}`; return wahlF(`Ein Volladdierer bekommt A = ${a}, B = ${b} und den Übertrag ${c}. Was gibt er aus?`, t(n & 1, n >> 1), [t(0,0), t(0,1), t(1,0), t(1,1)], `${a} + ${b} + ${c} = ${n}, binär ${bin(n, 2)}. Die rechte Stelle ist die Summe, die linke der Übertrag.`); }]
  ],
  lkprog:[
    [1, () => { const l = lkZahlen(5, 2, 30), i = wz(0, 4); return zahlF('Was gibt das Programm aus?', l[i], undefined, `Der Index beginnt bei 0. An Index ${i} steht die ${i+1}. Zahl, also ${l[i]}.`, { code:`zahlen = [${lkIst(l)}]\nprint(zahlen[${i}])` }); }],
    [2, () => { const a = wz(1, 5), b = a+wz(4, 9), s = wz(2, 3); let t = 0; for(let i=a;i<b;i+=s) t += i; return zahlF('Was gibt das Programm aus?', t, undefined, `i nimmt die Werte ${Array.from({ length:Math.ceil((b-a)/s) }, (_, i) => a+i*s).join(', ')} an. Die obere Grenze ${b} gehört nicht dazu.`, { code:`summe = 0\nfor i in range(${a}, ${b}, ${s}):\n    summe = summe + i\nprint(summe)` }); }],
    [2, () => { const a = wz(20, 90), b = wz(3, 9); return zahlF('Was gibt das Programm aus?', a%b, undefined, `% ist der Rest beim Teilen: ${a} = ${Math.floor(a/b)} · ${b} + ${a%b}.`, { code:`print(${a} % ${b})` }); }],
    [2, () => { const x = wz(2, 9), y = wz(2, 9); return zahlF('Was gibt das Programm aus?', x, undefined, `Das x in der Funktion ist eine eigene lokale Variable. Das x außerhalb bleibt ${x}.`, { code:`def aendere(x):\n    x = x + ${y}\n\nx = ${x}\naendere(x)\nprint(x)` }); }],
    [3, () => { const l = lkZahlen(5, 1, 20), g = wz(6, 14), n = l.filter(v => v > g).length; return zahlF('Was gibt das Programm aus?', n, undefined, `Gezählt werden die Zahlen, die größer als ${g} sind. Das sind ${n}.`, { code:`def f(liste, g):\n    n = 0\n    for z in liste:\n        if z > g:\n            n = n + 1\n    return n\n\nprint(f([${lkIst(l)}], ${g}))` }); }]
  ],
  lksortieren:[
    [2, () => { const l = lkZahlen(5, 1, 30), d = a => { const x = [...a]; for(let i=0;i<4;i++) if(x[i] > x[i+1]) [x[i], x[i+1]] = [x[i+1], x[i]]; return x; }, r = d(l), m = [...l], k = m.indexOf(Math.min(...m)); [m[0], m[k]] = [m[k], m[0]]; const so = [...l].sort((a, b) => a-b); return wahlF('Bubblesort sortiert aufsteigend von links nach rechts. Wie sieht die Liste nach dem ersten Durchlauf aus?', lkIst(r), lkMisch([lkIst(m), lkIst(d(r)), lkIst(so), lkIst([...l].reverse())]).filter(x => x !== lkIst(l)), 'Immer zwei Nachbarn vergleichen und tauschen. Danach steht die größte Zahl ganz rechts.', { code:lkIst(l) }); }],
    [2, () => { const l = lkZahlen(5, 1, 30), k = l.indexOf(Math.min(...l)); if(!k) return null; const r = [...l]; [r[0], r[k]] = [r[k], r[0]]; const e = [l[k], ...l.filter((_, i) => i !== k)], b = [...l]; for(let i=0;i<4;i++) if(b[i] > b[i+1]) [b[i], b[i+1]] = [b[i+1], b[i]]; return wahlF('Selectionsort sucht das Minimum und tauscht es nach vorn. Wie sieht die Liste nach dem ersten Schritt aus?', lkIst(r), [lkIst(e), lkIst(b), lkIst([...l].sort((x, y) => x-y)), lkIst([...l].reverse())], `Das Minimum ${l[k]} tauscht den Platz mit der ersten Zahl ${l[0]}. Alle anderen bleiben stehen.`, { code:lkIst(l) }); }],
    [2, () => { const n = von([8,16,32,64,128,256,512,1024]); return lkWert(`Wie oft kannst du ${dz(n)} Elemente halbieren, bis nur noch eines übrig ist?`, Math.log2(n), lkMisch([n/2, n/4, Math.log2(n)+1, Math.log2(n)-1, Math.log2(n)+2]), 'Mal', `2${hoch(Math.log2(n))} = ${dz(n)}. Deshalb braucht die binäre Suche so wenige Schritte.`); }],
    [2, () => { const n = wz(4, 12); return zahlF(`Bubblesort ohne vorzeitigen Abbruch sortiert ${n} Zahlen. Jeder Durchlauf ist um einen Vergleich kürzer. Wie viele Vergleiche sind das?`, n*(n-1)/2, 'Vergleiche', `${n-1} + ${n-2} + … + 1 = ${n} · ${n-1} : 2 = ${n*(n-1)/2}.`); }],
    [3, () => { const g = lkZahlen(7, 1, 40).sort((a, b) => a-b), x = g[wz(0, 6)]; let l = 0, r = 6, w = []; for(;;){ const m = l+r >> 1; w.push(g[m]); if(g[m] === x) break; if(g[m] < x) l = m+1; else r = m-1; } return lkWert(`Die binäre Suche beginnt in der Mitte. Wie viele Zahlen schaut sie an, bis sie ${x} findet?`, w.length, lkMisch([1,2,3,4,7]), 'Zahlen', `Angeschaut werden ${w.join(', ')}. Jedes Mal fällt die Hälfte weg.`, { code:lkIst(g) }); }]
  ],
  lkkomplex:[
    [2, () => { const [k, f] = von([['O(n)', 1], ['O(n²)', 2], ['O(n³)', 3]]), m = von([2,3,10]), t = von([1,2,5]); return zahlF(`Ein Algorithmus mit ${k} braucht für n Elemente ${t} s. Wie lange dauert es ungefähr bei ${m}-mal so vielen Elementen?`, t*m**f, 's', `Bei ${k} wächst die Zeit auf das ${f > 1 ? `${m}${hoch(f)} = ` : ''}${m**f}-Fache, also ${m**f} · ${t} s = ${t*m**f} s.`); }],
    [2, () => { const a = wz(5, 20), b = wz(5, 20); return zahlF('Wie oft wird „x“ ausgegeben?', a*b, 'Mal', `Die innere Schleife läuft bei jedem der ${a} Durchläufe ${b}-mal: ${a} · ${b} = ${a*b}.`, { code:`for i in range(${a}):\n    for j in range(${b}):\n        print("x")` }); }],
    [2, () => { const n = wz(3, 10); return lkWert(`Wie viele Teilmengen hat eine Menge mit ${n} Elementen?`, 2**n, lkMisch([2*n, n*n, 2**n-1, n*(n-1)/2]), 'Teilmengen', `Jedes Element ist dabei oder nicht: 2${hoch(n)} = ${2**n}. Alle zu prüfen ist deshalb O(2ⁿ).`); }],
    [2, () => { const n = wz(3, 6), f = [0,1,2,6,24,120,720][n]; return lkWert(`In wie vielen Reihenfolgen kann man ${n} Städte besuchen?`, f, [n*n, 2*n, 2**n, n], 'Reihenfolgen', `${Array.from({ length:n }, (_, i) => n-i).join(' · ')} = ${f}. Dieses Wachstum heißt O(n!).`); }]
  ],
  lkrekursion:[
    [2, () => { const n = wz(3, 7), k = wz(1, 3); return zahlF('Was gibt das Programm aus?', n*(n+1)/2*1+k, undefined, `${Array.from({ length:n }, (_, i) => n-i).join(' + ')} + ${k} = ${n*(n+1)/2+k}. Der Basisfall liefert ${k}.`, { code:`def f(n):\n    if n == 0:\n        return ${k}\n    return n + f(n - 1)\n\nprint(f(${n}))` }); }],
    [2, () => { const n = wz(3, 9); return zahlF('Wie oft wird f insgesamt aufgerufen?', n+1, 'Mal', `Aufgerufen werden f(${n}) bis f(0). Der Basisfall zählt mit, das sind ${n+1} Aufrufe.`, { code:`def f(n):\n    if n == 0:\n        return 0\n    return n + f(n - 1)\n\nf(${n})` }); }],
    [3, () => { const n = wz(4, 8), f = [0,1]; while(f.length <= n) f.push(f.at(-1)+f.at(-2)); return zahlF('Was gibt das Programm aus?', f[n], undefined, `Jede Zahl ist die Summe der beiden davor: ${f.slice(0, n+1).join(', ')}.`, { code:`def f(n):\n    if n < 2:\n        return n\n    return f(n - 1) + f(n - 2)\n\nprint(f(${n}))` }); }],
    [2, () => { const b = wz(2, 3), n = wz(3, 5); return zahlF('Was gibt das Programm aus?', b**n, undefined, `Es wird ${n}-mal mit ${b} multipliziert, der Basisfall liefert 1: ${b}${hoch(n)} = ${b**n}.`, { code:`def f(n):\n    if n == 0:\n        return 1\n    return ${b} * f(n - 1)\n\nprint(f(${n}))` }); }]
  ],
  lklisten:[
    [2, () => { const [a, b, c, d] = lkZahlen(4, 1, 20); return wahlF('Der Stapel ist am Anfang leer. Was liegt am Ende oben?', String(c), [String(a), String(b), String(d)], `pop entfernt das oberste Element, also ${b} und später ${d}. Oben liegt dann ${c}.`, { code:`push(${a})\npush(${b})\npop()\npush(${c})\npush(${d})\npop()` }); }],
    [2, () => { const [a, b, c, d] = lkZahlen(4, 1, 20); return wahlF('Die Schlange ist am Anfang leer. Was steht am Ende ganz vorn?', String(c), [String(a), String(b), String(d)], `dequeue nimmt immer das vorderste Element, also erst ${a} und dann ${b}. Vorn steht dann ${c}.`, { code:`enqueue(${a})\nenqueue(${b})\ndequeue()\nenqueue(${c})\nenqueue(${d})\ndequeue()` }); }],
    [1, () => { const l = lkZahlen(4, 1, 30), st = wz(0, 1); return wahlF(`Diese Zahlen kommen nacheinander in ${st ? 'einen Stapel' : 'eine Schlange'}. Danach werden alle entnommen. In welcher Reihenfolge?`, lkIst(st ? [...l].reverse() : l), [lkIst(st ? l : [...l].reverse()), lkIst([...l].sort((a, b) => a-b)), lkIst([...l].sort((a, b) => b-a)), lkIst([l[1], l[0], l[3], l[2]])], st ? 'Ein Stapel arbeitet nach LIFO: Was zuletzt kam, geht zuerst.' : 'Eine Schlange arbeitet nach FIFO: Was zuerst kam, geht zuerst.', { code:lkIst(l) }); }]
  ],
  lkbaeume:[
    ...['pre', 'in', 'post'].map(art => [2, () => { const b = lkBaum(lkZahlen(6, 1, 40)); if(b.k[b.w].includes(null) || lkHoehe(b, b.w) > 3) return null; const t = a => lkIst(lkLauf(b, b.w, a)); return wahlF(`In welcher Reihenfolge besucht der ${art === 'pre' ? 'Pre' : art === 'in' ? 'In' : 'Post'}-Order-Durchlauf die Knoten? (L links, R rechts)`, t(art), ['pre', 'in', 'post'].filter(a => a !== art).map(t).concat(lkIst([...lkLauf(b, b.w, 'in')].reverse())), { pre:'Pre-Order: Knoten, linker Teilbaum, rechter Teilbaum.', in:'In-Order: linker Teilbaum, Knoten, rechter Teilbaum. Beim Suchbaum kommt alles sortiert heraus.', post:'Post-Order: linker Teilbaum, rechter Teilbaum, Knoten. Die Wurzel kommt zuletzt.' }[art], { code:lkZeig(b) }); }]),
    [2, () => { const l = lkZahlen(6, 1, 40), b = lkBaum(l.slice(0, 5)), x = l[5]; if(b.k[b.w].includes(null)) return null; let v = b.w, w = []; for(;;){ w.push(v); const n = b.k[v][x < v ? 0 : 1]; if(n === null) break; v = n; } const s = (y, r) => `${r ? 'rechts' : 'links'} unter ${y}`; return wahlF(`${x} wird in diesen Suchbaum eingefügt (L links, R rechts). Wo landet die Zahl?`, s(v, x > v), lkMisch([s(v, x < v), ...lkMisch(l.slice(0, 5).filter(y => y !== v)).map(y => s(y, x > y))]), `Vergleiche ab der Wurzel: ${w.map(y => `${x} ${x < y ? '<' : '>'} ${y}`).join(', ')}. Kleiner geht nach links, größer nach rechts.`, { code:lkZeig(b) }); }],
    [3, () => { const l = lkZahlen(6, 1, 40), b = lkBaum(l), h = lkHoehe(b, b.w); return lkWert('Diese Zahlen kommen der Reihe nach in einen leeren Suchbaum. Wie viele Ebenen hat er, wenn die Wurzel Ebene 1 ist?', h+1, lkMisch([3,4,5,6].filter(v => v !== h+1)), 'Ebenen', `Die erste Zahl wird die Wurzel. Kleinere Zahlen gehen nach links, größere nach rechts. Der längste Weg hat ${h+1} Knoten.`, { code:lkIst(l) }); }],
    [2, () => { const h = wz(2, 7); return zahlF(`Wie viele Knoten hat ein Binärbaum mit ${h} vollständig gefüllten Ebenen?`, 2**h-1, 'Knoten', `${Array.from({ length:h }, (_, i) => 2**i).join(' + ')} = ${2**h-1}. Jede Ebene hat doppelt so viele Knoten wie die davor.`); }]
  ],
  lkgraphen:[
    [2, () => { const [a, b, c, d, e] = [wz(1, 9), wz(1, 9), wz(1, 9), wz(1, 9), wz(1, 9)], w = [['A, B, D', a+b], ['A, C, D', c+d], ['A, B, C, D', a+e+d], ['A, C, B, D', c+e+b]].sort((x, y) => x[1]-y[1]); if(w[0][1] === w[1][1]) return null; return zahlF('Der Graph ist ungerichtet. Wie lang ist der kürzeste Weg von A nach D?', w[0][1], undefined, `Der kürzeste Weg ist ${w[0][0]} mit der Länge ${w[0][1]}. Der nächstbeste ist ${w[1][0]} mit ${w[1][1]}.`, { code:`A - B: ${a}\nA - C: ${c}\nB - C: ${e}\nB - D: ${b}\nC - D: ${d}` }); }],
    [2, () => { const n = wz(4, 9); return zahlF(`Wie viele Kanten hat ein vollständiger ungerichteter Graph mit ${n} Knoten?`, n*(n-1)/2, 'Kanten', `Jeder der ${n} Knoten hat ${n-1} Nachbarn, jede Kante zählt dabei doppelt: ${n} · ${n-1} : 2 = ${n*(n-1)/2}.`); }]
  ],
  lkip:[
    [1, () => { const p = wz(24, 30); return zahlF(`Wie viele Geräte passen in ein /${p}-Netz?`, 2**(32-p)-2, 'Geräte', `Für Hosts bleiben ${32-p} Bit, also 2${hoch(32-p)} = ${2**(32-p)} Adressen. Netz- und Broadcast-Adresse fallen weg.`); }],
    [2, () => { const p = wz(25, 29), m = n => `255.255.255.${256-2**(32-n)}`; return wahlF(`Welche Subnetzmaske gehört zu /${p}?`, m(p), lkMisch([24,25,26,27,28,29,30].filter(x => x !== p)).map(m), `/${p} heißt ${p} Einsen. Im letzten Byte ${p === 25 ? 'steht eine Eins' : `stehen ${p-24} Einsen`}: ${'1'.repeat(p-24).padEnd(8, '0')} = ${256-2**(32-p)}.`); }],
    [2, () => { const p = wz(25, 28), g = 2**(32-p), n = von([1,2,8,10,20]), h = wz(2, 253); if(h%g === 0 || h%g === g-1) return null; const u = h-h%g, a = x => `192.168.${n}.${x}`; return wahlF(`Ein Rechner hat die Adresse ${a(h)}/${p}. Wie lautet die Netzadresse?`, a(u), [a(0), a(u+g-1), a(u >= g ? u-g : u+g), a(u+1)], `Ein /${p}-Netz hat ${g} Adressen. Das größte Vielfache von ${g} bis ${h} ist ${u}.`); }],
    [3, () => { const p = wz(25, 28), g = 2**(32-p), n = von([1,2,8,10,20]), h = wz(2, 253); if(h%g === 0 || h%g === g-1) return null; const u = h-h%g, a = x => `192.168.${n}.${x}`; return wahlF(`Ein Rechner hat die Adresse ${a(h)}/${p}. Wie lautet die Broadcast-Adresse?`, a(u+g-1), [a(255), a(u), a(u+g-2), a(u >= g ? u-1 : u+2*g-1)], `Das Netz beginnt bei ${u} und hat ${g} Adressen. Die letzte ist ${u} + ${g-1} = ${u+g-1}.`); }],
    [2, () => { const g = wz(10, 100), h = Math.ceil(Math.log2(g+3)); return wahlF(`Ein Netz braucht ${g} Geräte und eine Adresse für das Gateway. Welches Präfix ist am sparsamsten?`, `/${32-h}`, [`/${32-h+1}`, `/${32-h-1}`, `/${32-h+2}`], `Nötig sind ${g+1} Adressen. 2${hoch(h)} − 2 = ${2**h-2} reicht, 2${hoch(h-1)} − 2 = ${2**(h-1)-2} reicht nicht.`); }]
  ],
  lkkrypto:[
    [1, () => { const w = von(['HALLO','DRACHE','BURG','RITTER','NEBEL','SCHATZ','TURM','RABE']), k = wz(1, 6); return wahlF(`Verschlüssele ${w} mit Caesar und dem Schlüssel ${k}.`, lkCaesar(w, k), [lkCaesar(w, -k), lkCaesar(w, k+1), lkCaesar(w, k-1 || 7)], `Jeder Buchstabe rückt im Alphabet um ${k} weiter. Aus ${w[0]} wird ${lkCaesar(w[0], k)}.`); }],
    [2, () => { const k = wz(2, 20), c = lkCaesar('E', k); return wahlF(`In einem Caesar-Geheimtext ist ${c} der häufigste Buchstabe. Er steht wohl für E. Wie lautet der Schlüssel?`, String(k), [String(26-k), String(k+1), String(k+4), String(k-1)], `Von E bis ${c} sind es ${k} Schritte im Alphabet.`); }],
    [2, () => { const w = von(['INFO','BURG','TURM','RABE','GOLD','HELD']), s = von(['LK','AB','CD','EIS','BAD']), v = (x, r) => [...x].map((b, i) => lkCaesar(b, r*lkAB.indexOf(s[i%s.length]))).join(''); return wahlF(`Verschlüssele ${w} mit Vigenère und dem Schlüsselwort ${s} (A = 0, B = 1, …).`, v(w, 1), [v(w, -1), lkCaesar(w, lkAB.indexOf(s[0]) || 3), lkCaesar(v(w, 1), 1)], `Die Verschiebungen sind reihum ${[...s].map(b => lkAB.indexOf(b)).join(', ')}. Aus ${w[0]} wird ${v(w, 1)[0]}, aus ${w[1]} wird ${v(w, 1)[1]}.`); }],
    [2, () => { const a = wz(1, 15), b = wz(1, 15); if(a === b) return null; return wahlF('Was ergibt die XOR-Verknüpfung?', bin(a^b, 4), [bin(a & b, 4), bin(a | b, 4), bin(15-(a^b), 4), bin(a^b^1, 4)], 'XOR ergibt 1, wenn die beiden Bits verschieden sind.', { code:`Klartext   ${bin(a, 4)}\nSchlüssel  ${bin(b, 4)}` }); }]
  ],
  lkrsa:[
    [1, () => { const [p, q] = lkRsa(); return zahlF(`RSA mit p = ${p} und q = ${q}: Wie groß ist φ(n)?`, (p-1)*(q-1), undefined, `φ(n) = (p − 1) · (q − 1) = ${p-1} · ${q-1} = ${(p-1)*(q-1)}.`); }],
    [2, () => { const [p, q, e] = lkRsa(), n = p*q, m = wz(2, Math.min(9, n-1)), c = lkPot(m, e, n); if(m**e > 1e6) return null; return lkWert(`Der öffentliche Schlüssel ist (e, n) = (${e}, ${n}). Verschlüssele m = ${m}.`, c, lkRest(c, n), '', `c = m${hoch(e)} mod n = ${dz(m**e)} mod ${n} = ${c}.`); }],
    [3, () => { const [p, q, e, d] = lkRsa(), f = (p-1)*(q-1); return lkWert(`RSA mit φ(n) = ${f} und e = ${e}. Welches d zwischen 1 und ${f} passt?`, d, lkRest(d, f), '', `Es muss e · d mod φ(n) = 1 gelten: ${e} · ${d} = ${e*d} und ${e*d} mod ${f} = 1.`); }],
    [2, () => { const a = wz(20, 200), n = wz(7, 23); return lkWert(`Berechne ${a} mod ${n}.`, a%n, lkRest(a%n, n), '', `${a} = ${Math.floor(a/n)} · ${n} + ${a%n}. Der Rest ist ${a%n}.`); }],
    [3, () => { const [p, g] = von([[11,2],[13,2],[7,3],[17,3],[23,5]]), a = wz(2, 5), b = wz(2, 5); if(a === b) return null; const A = lkPot(g, a, p); return lkWert(`Diffie-Hellman mit p = ${p} und g = ${g}. Alice wählt geheim a = ${a}. Welche Zahl schickt sie an Bob?`, A, lkRest(A, p), '', `A = g${hoch(a)} mod p = ${g**a} mod ${p} = ${A}.`); }]
  ],
  lkschutz:[
    [2, () => { const n = wz(4, 6), g = von([2,4,8]), [r, k, w] = von([['RAID 0', n, 'Es gibt keine Redundanz, aller Platz ist nutzbar'], ['RAID 5', n-1, 'Der Platz einer Platte geht für die Parität weg'], ['RAID 6', n-2, 'Der Platz von zwei Platten geht für die Parität weg']]); return zahlF(`Ein ${r} besteht aus ${n} Platten mit je ${g} TB. Wie viel Platz ist nutzbar?`, k*g, 'TB', `${w}: ${k} · ${g} TB = ${k*g} TB.`); }],
    [3, () => { const a = wz(1, 15), b = wz(1, 15), c = wz(1, 15), x = v => bin(v, 4); return wahlF('RAID 5: Platte 2 ist ausgefallen. Was stand dort?', x(b), lkMisch([x(b^1), x(b^4), x(15-b), x(b^2), x(b^8)]), `Verknüpfe alle übrigen Blöcke mit XOR: ${x(a)} ⊕ ${x(c)} ⊕ ${x(a^b^c)} = ${x(b)}.`, { code:`Platte 1  ${x(a)}\nPlatte 2  ????\nPlatte 3  ${x(c)}\nParität   ${x(a^b^c)}` }); }],
    [2, () => { const t = wz(2, 6), tag = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'][t-1], ink = wz(0, 1); return zahlF(`Sonntags wird voll gesichert, danach jeden Abend ${ink ? 'inkrementell' : 'differenziell'}. Nach der Sicherung am ${tag} fällt die Platte aus. Wie viele Sicherungen brauchst du?`, ink ? t+1 : 2, 'Sicherungen', ink ? `Die Vollsicherung und alle ${t} inkrementellen Sicherungen danach.` : 'Die Vollsicherung und die letzte differenzielle Sicherung. Sie enthält alle Änderungen seit Sonntag.'); }]
  ],
  lklernen:[
    [2, () => { const [a, b, c] = von([[3,4,5],[6,8,10],[5,12,13],[8,15,17]]), x = wz(1, 6), y = wz(1, 6); return zahlF('Wie groß ist der euklidische Abstand der beiden Punkte?', c, undefined, `√(${a}² + ${b}²) = √${a*a+b*b} = ${c}.`, { code:`P (${x}; ${y})\nQ (${x+a}; ${y+b})` }); }],
    [2, () => { const l = lkZahlen(5, 1, 20).sort((a, b) => a-b), k = lkMisch(['Hund','Hund','Katze','Katze','Hund']), n = k.slice(0, 3).filter(x => x === 'Hund').length; return wahlF('Welche Klasse sagt k-NN mit k = 3 voraus?', n > 1 ? 'Hund' : 'Katze', [n > 1 ? 'Katze' : 'Hund', 'beide gleich', 'keine von beiden'], `Die drei nächsten Punkte sind ${k.slice(0, 3).join(', ')}. Die Mehrheit entscheidet.`, { code:`Abstand  Klasse\n${lkMisch(l.map((v, i) => `${String(v).padStart(4)}     ${k[i]}`)).join('\n')}` }); }],
    [2, () => { const m = von([2,3,4,5]), b = wz(1, 9), x = wz(3, 9); return zahlF(`Eine lineare Regression ergab y = ${m} · x + ${b}. Welchen Wert sagt sie für x = ${x} voraus?`, m*x+b, undefined, `${m} · ${x} + ${b} = ${m*x+b}.`); }],
    [2, () => { const drei = () => { for(;;){ const l = lkZahlen(3, 1, 12); if((l[0]+l[1]+l[2])%3 === 0) return l; } }, x = drei(), y = drei(), sx = x[0]+x[1]+x[2], sy = y[0]+y[1]+y[2], t = (a, b) => `(${a}; ${b})`; return wahlF('Diese drei Punkte bilden einen Cluster. Wo liegt der neue Clustermittelpunkt bei k-Means?', t(sx/3, sy/3), [t(sy/3, sx/3), t(sx, sy), t([...x].sort((a, b) => a-b)[1]+1, [...y].sort((a, b) => a-b)[1]), t(sx/3+1, sy/3+1)], `Mittelwert der x-Werte: ${sx} : 3 = ${sx/3}. Mittelwert der y-Werte: ${sy} : 3 = ${sy/3}.`, { code:x.map((v, i) => t(v, y[i])).join('\n') }); }]
  ]
});
const BRUCHTEIL = { 2:'Hälfte', 3:'Drittel', 4:'Viertel', 5:'Fünftel' };
// Eine Vorlage füllen. Die Kennung bleibt gleich, damit Fehler gemerkt werden und die Aufgabe mit neuen Zahlen wiederkommt.
function erzeuge(thema, i){ const [stufe, f] = VORLAGEN[thema][i]; let a; for(let n=0;n<30 && !a;n++){ a = f(); if(a && a.typ === 'auswahl' && a.antworten.length < 4) a = null; } return a && { id:`v-${thema}-${i}`, thema, stufe, neu:true, ...a }; }
const vorlagenFuer = (themen, stufe) => themen.flatMap(t => (VORLAGEN[t] || []).map(([s], i) => [t, i, s])).filter(x => Math.abs(x[2]-stufe) < 1);

/* ---------- Rechenfragen zum Antippen: drei falsche Zahlen, wie sie bei typischen Fehlern entstehen ---------- */
const zahlenIn = t => [...String(t || '').matchAll(/([−-](?=\d))?(\d{1,3}(?:[. ]\d{3})+(?![\d])|\d+)(,\d+)?/g)].map(m => (m[1] && !/[\d)a-z]\s?$/i.test(t.slice(0, m.index)) ? -1 : 1)*parseFloat(m[2].replace(/[. ]/g, '')+(m[3] || '').replace(',', '.'))).filter(isFinite);
const stellen = x => (String(+x.toFixed(6)).split('.')[1] || '').length;
function falscheZahlen(f){
  const x = f.loesung, b = Math.abs(x), grob = /ungefähr|etwa|rund|≈|schätz/i.test(f.frage), text = f.frage+' '+(f.code || ''), da = zahlenIn(text), minus = x < 0 || !/Fläche|lang|Länge|Volumen|Abstand|Masse|schwer|weit/i.test(f.frage) && /[−-]\d|minus|abnahm|Anstieg|Gefälle|Nullstelle/i.test(text);
  // Rasterweite: falsche Zahlen sehen so glatt oder krumm aus wie die richtige
  let schritt = 10**-stellen(x); while(b >= schritt*10 && Number.isInteger(+(b/(schritt*10)).toFixed(9))) schritt *= 10; if(!b) schritt = 1; if(schritt > b/2 && b > 1) schritt = schritt >= 10 ? schritt/2 : 1;
  const nah = Math.max((f.toleranz || 0)*2.5, b*(grob ? .15 : .03), schritt*.5), hoechst = /Wahrscheinlich|Anteil/i.test(f.frage) && !f.einheit && b <= 1 ? 1 : /Winkel/i.test(f.frage) && /°$|Grad/.test(f.einheit || '') && b <= 180 ? 180 : /%|Prozent/.test(f.einheit || '') && b <= 100 ? 100 : 1e15, l = [], mehrzahl = /^[A-ZÄÖÜ][a-zäöüß]{2,}(n|e|er|en|s)$/.test(f.einheit || '') && !/^(Ampere|Joule|Meter|Zentimeter|Kilometer|Liter|Milliliter|.*byte)$/i.test(f.einheit);   // „1 Stunden“ wäre schief
  const dazu = (v, rund) => { if(!isFinite(v)) return; v = +(rund ? Math.round(v/schritt)*schritt : v).toFixed(6); if(Math.abs(v-x) < nah || !minus && v < 0 || v === 0 && !(b === 1 || f.code && b < 3) || Math.abs(v) === 1 && mehrzahl || Math.abs(v) > hoechst || stellen(v) > Math.max(stellen(x), x%1 ? 1 : 0) || b && (Math.abs(v) > b*10.01 || Math.abs(v) < b/10.01 && v !== 0) || l.some(w => Math.abs(w-v) < nah*.9)) return; l.push(v); };
  if(minus && x) dazu(-x);
  mische(zahlenIn(f.erklaerung)).slice(0, 5).forEach(v => dazu(v));                                    // Zwischenergebnisse
  for(let i=0;i+1<da.length && i<3;i++){ const [p, q] = [da[i], da[i+1]]; for(const v of mische([p+q, p*q, Math.abs(p-q), p/q, q/p])) if(l.length < 7) dazu(v); }
  const eigen = l.length;
  for(const k of mische([2, .5, 1.5, 1.25, .75])) dazu(x*k, true); if(b >= 10) for(const k of [10, .1]) dazu(x*k);
  for(const k of mische([1, -1, 2, -2])) dazu(x+k*schritt); for(const k of [3, 4, 5, -3, 6]) dazu(x+k*schritt);
  // Die richtige Zahl soll gleich oft die kleinste, eine mittlere oder die größte sein
  const wert = new Map(l.map((v, i) => [v, (i < eigen ? 0 : 3)+Math.random()*3])), gut = a => a.sort((a, b) => wert.get(a)-wert.get(b)), kl = gut(l.filter(v => v < x)), gr = gut(l.filter(v => v > x)); let n = wz(0, 3); n = Math.max(3-gr.length, Math.min(n, kl.length)); return [...kl.slice(0, n), ...gr.slice(0, 3-n)];
}
function zumTippen(f){ if(f.typ !== 'zahl') return f; const l = [f.loesung, ...falscheZahlen(f)].sort((a, b) => a-b), geld = f.einheit === '€' && l.some(v => v%1), z = v => `${geld ? v.toFixed(2).replace('.', ',') : vz(v)}${f.einheit ? (f.einheit === '°' ? '' : '\u00a0')+f.einheit : ''}`; return { ...f, typ:'auswahl', sortiert:true, antworten:l.map(z), richtig:[l.indexOf(f.loesung)] }; }
