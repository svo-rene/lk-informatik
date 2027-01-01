// Was Python über einen Fehler nicht selbst sagt: Erklärungen zu Laufzeit- und Schreibfehlern und Hinweise auf
// stille Fehler (Programme, die ohne Meldung das Falsche tun).
// Regel für alles hier: Ein Hinweis darf bei richtigem Programm nie erscheinen. Ist die Ursache nur vermutet, steht er
// als Frage oder mit „falls“. test/python.test.mjs prüft das an Musterlösungen, Beispielen und dem Kursmaterial.
import { findeFremd, sagFremd } from '../../js/fremdzeichen.js';

const W = '[\\wÄÖÜäöüß]', NAME = '[A-Za-zÄÖÜäöüß_][\\wÄÖÜäöüß]*';
const ganz = (n) => `(?<!${W})${n}(?!${W})`;
const R = (q, f) => new RegExp(q, f);

/** Quelltext ohne den Inhalt von Texten und Kommentaren. Zeilen und Spalten bleiben, die Anführungszeichen auch. */
export const nurCode = (q) => String(q).replace(/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#.*/g, (t) => (t[0] === '#' ? t.replace(/./g, ' ') : t[0] + t.slice(1, -1).replace(/[^\n]/g, ' ') + t.at(-1)));

/** An den Kommas trennen, die nicht in Klammern stehen */
function aufteilen(s) {
  const l = ['']; let t = 0;
  for (const c of s) { if ('([{'.includes(c)) t++; else if (')]}'.includes(c)) t--; if (c === ',' && !t) l.push(''); else l[l.length - 1] += c; }
  return l.map((x) => x.trim()).filter(Boolean);
}
/** Alle def-Blöcke in Code ohne Texte: Name, Zeile, letzte Zeile, Parameter, Rumpf, Klasse, Dekoratoren */
export function defs(code) {
  const z = code.split('\n'), tief = (s) => s.match(/^\s*/)[0].length, l = [];
  z.forEach((zeile, i) => {
    const m = zeile.match(R(`^(\\s*)(?:async\\s+)?def\\s+(${NAME})\\s*\\(`)); if (!m) return;
    const [kopf, ein, name] = m, rest = z.slice(i).join('\n'), auf = kopf.length - 1;
    let t = 0, zu = -1;
    for (let k = auf; k < rest.length; k++) { if ('([{'.includes(rest[k])) t++; else if (')]}'.includes(rest[k]) && !--t) { zu = k; break; } }
    if (zu < 0) return;
    const roh = aufteilen(rest.slice(auf + 1, zu)), parameter = roh.map((p) => p.replace(/[:=][\s\S]*/, '').replace(/^\*+/, '').trim()).filter((p) => p && p !== '/');
    const dp = rest.indexOf(':', zu); if (dp < 0) return;
    const start = i + rest.slice(0, dp).split('\n').length - 1;
    let k = start + 1; while (k < z.length && (!z[k].trim() || tief(z[k]) > ein.length)) k++;
    while (k > start + 1 && !z[k - 1].trim()) k--;
    const rumpf = rest.slice(dp + 1).split('\n')[0] + '\n' + z.slice(start + 1, k).join('\n');
    let klasse = null; for (let a = i - 1; a >= 0; a--) if (z[a].trim() && tief(z[a]) < ein.length) { klasse = z[a].match(R(`^\\s*class\\s+(${NAME})`))?.[1] ?? null; break; }
    const deko = []; for (let a = i - 1; a >= 0 && /^\s*@/.test(z[a]); a--) deko.push(z[a].trim());
    l.push({ name, zeile: i + 1, bis: k, parameter, roh, rumpf, klasse, deko });
  });
  return l;
}
const liefert = (d) => /(?<![\w.])return\b[ \t]*(?!None(?![\w]))[^\s;]/.test(d.rumpf) || /(?<![\w.])yield(?![\w])/.test(d.rumpf);
/** Wird der Name als Variable, Parameter oder Attribut gebraucht (also nicht nur als Funktion)? */
const variabel = (code, n) => R(`(?<!${W})${n}\\s*(?:\\*\\*|//|<<|>>|[-+*/%:&|^@])?=(?!=)|(?<!${W})${n}[ \\t]*:[ \\t]*[\\w\\[\\], .]+=(?!=)|(?<!${W})${n}\\s*,[^\\n=()]*=(?!=)|(?<!${W})for\\s[^:\\n]*${ganz(n)}[^:\\n]*\\sin(?!${W})|(?<!${W})(?:as|global|nonlocal|import)\\s[^\\n]*${ganz(n)}|(?<!${W})def\\s+${W}+\\s*\\([^)]*${ganz(n)}|(?<!${W})lambda\\s[^:\\n]*${ganz(n)}|(?<!${W})class\\s+${n}(?!${W})`).test(code);

/** Damerau-Abstand: So viele Vertipper liegen zwischen zwei Wörtern */
export function abstand(a, b) {
  const d = [...Array(a.length + 1)].map((_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
const nahe = (wort, liste) => liste.find((x) => abstand(wort.toLowerCase(), x.toLowerCase()) <= (wort.length >= 5 ? 2 : 1) && abstand(wort.toLowerCase(), x.toLowerCase()) < Math.max(2, wort.length - 1));

// ---------------------------------------------------------------- Laufzeitfehler
// Kommt ein Wert auf dieser Zeile unverändert aus input() oder einem Eingabefeld? Nur dann darf die Meldung das sagen.
// .get() zählt nur bei Eingabefeldern und StringVar: Auch Warteschlangen und eigene Klassen haben ein get().
const FELD = '(?:Entry|StringVar|Combobox|Spinbox)';
function ausEingabe(z, alles) {
  if (/(?<![\w.])input\s*\(/.test(z.replace(/(?<![\w.])(int|float)\s*\(\s*input\s*\([^()]*\)\s*\)/g, ''))) return true;
  const feld = (o) => R(`(?<!${W}|\\.)${o.replace('.', '\\.')}[ \\t]*=[ \\t]*(?:${NAME}\\.)?${FELD}[ \\t]*\\(`).test(alles);
  if ([...z.matchAll(R(`(?<!${W}|\\.)((?:self\\.)?${NAME})\\.get[ \\t]*\\([ \\t]*\\)`, 'g'))].some(([, o]) => feld(o) && !R(`(?:int|float)\\s*\\(\\s*${o.replace('.', '\\.')}\\.get`).test(z))) return true;
  return [...z.matchAll(R(`(?<!${W}|\\.)((?:self\\.)?${NAME})(?!\\s*\\()(?!${W}|\\.get)`, 'g'))].some(([, n]) => {
    const als = n.replace('.', '\\.');
    if (R(`^[ \\t]*${als}[ \\t]*=[ \\t]*(?:int|float)[ \\t]*\\(`, 'm').test(alles)) return false; // später umgewandelt
    const m = alles.match(R(`^[ \\t]*${als}[ \\t]*=[ \\t]*(?:input[ \\t]*\\(.*\\)|((?:self\\.)?${NAME})\\.get[ \\t]*\\([ \\t]*\\))(?:\\.strip\\(\\))?[ \\t]*$`, 'm'));
    return !!m && (!m[1] || feld(m[1]));
  });
}
/** Von einer Zeile nur die Teile, in denen mit < > <= >= verglichen wird (ohne solche Teile: die ganze Zeile) */
const vergleiche = (z) => z.split(/(?<![\wÄÖÜäöüß])(?:and|or|not|if|elif|while|return)(?![\wÄÖÜäöüß])|==|!=/).filter((t) => /[<>]/.test(t)).join(' ; ') || z;
const EINGEBAUT = 'print input len int float str range round max min sum abs list dict set tuple type sorted format bool'.split(' ');
const DATENTYP = /^(int|float|str|bool|list|tuple|dict|set|NoneType)$/;
const BIB_KLASSE = /^(TNavigator|TPen|RawTurtle|Turtle|_?Screen|TurtleScreen|TurtleScreenBase)$/;
const MODULE = 'turtle math random time tkinter json csv datetime sqlite3 numpy matplotlib string statistics collections itertools copy heapq queue functools dataclasses'.split(' ');
const AUS_MODUL = new Map(Object.entries({ random: 'randint randrange choice shuffle uniform', time: 'sleep', math: 'sqrt floor ceil pi', turtle: 'forward backward left right penup pendown goto circle pencolor fillcolor begin_fill end_fill speed done Turtle Screen pensize setheading', tkinter: 'Tk Button Label Entry Canvas Frame StringVar IntVar DoubleVar', datetime: 'date datetime timedelta' }).flatMap(([m, l]) => l.split(' ').map((n) => [n, m])));
const FARBWORT = { rot: 'red', blau: 'blue', 'grün': 'green', gruen: 'green', gelb: 'yellow', schwarz: 'black', 'weiß': 'white', weiss: 'white', grau: 'gray', lila: 'purple', braun: 'brown', rosa: 'pink', hellblau: 'lightblue', dunkelblau: 'darkblue', 'hellgrün': 'lightgreen', 'dunkelgrün': 'darkgreen', hellgrau: 'lightgray', dunkelgrau: 'darkgray', 'türkis': 'turquoise', violett: 'violet', silber: 'silver', 'dunkelrot': 'darkred' };
/** Deutscher Farbname → englischer, sonst undefined */
export const farbwort = (f) => { const k = String(f).trim().toLowerCase(); return Object.hasOwn(FARBWORT, k) ? FARBWORT[k] : undefined; };
const OPTIONEN = 'text bg fg font width height command textvariable variable value padx pady relief borderwidth image anchor justify state cursor from_ to orient values wraplength compound show background foreground onvalue offvalue'.split(' ');
const json = (was) => (m) => `Kein gültiges JSON (Zeile ${m[1]}, Spalte ${m[2]}): ${was}`;

const mitPunkt = (t) => (/^\s*[+-]?\d+,\d+\s*$/.test(t) ? ` Kommazahlen haben in Python einen Punkt: ${t.trim().replace(',', '.')}.` : '');

/** Englische Meldungen aus den Modulen (Dateien, JSON, turtle, tkinter) → deutsch */
const ROH = [
  [/^not readable$/, () => 'Die Datei ist nur zum Schreiben geöffnet. Zum Lesen öffne sie mit "r".'],
  [/^not writable$/, () => 'Die Datei ist nur zum Lesen geöffnet. Zum Schreiben öffne sie mit "w" (neu schreiben) oder "a" (anhängen).'],
  [/^invalid mode: '(.*)'$/, (m) => `Den Modus "${m[1]}" gibt es nicht. Möglich sind "r" (lesen), "w" (neu schreiben), "a" (anhängen) und "r+" (lesen und schreiben).`],
  [/^write\(\) argument must be str, not (\w+)$/, (m) => `write() braucht einen Text (str), nicht ${m[1]}. Wandle mit str() um.`],
  [/^I\/O operation on closed file\.?$/, () => 'Die Datei ist schon geschlossen. Lies oder schreibe, bevor close() kommt oder der with-Block endet.'],
  [/^Expecting property name enclosed in double quotes: line (\d+) column (\d+)/, json('Hier wird ein Name in doppelten Anführungszeichen erwartet.')],
  [/^Expecting value: line 1 column 1 \(char 0\)/, () => 'Kein gültiges JSON: Schon am Anfang steht kein Wert. Ist der Text leer?'],
  [/^Expecting value: line (\d+) column (\d+)/, json('Hier wird ein Wert erwartet.')],
  [/^Expecting ',' delimiter: line (\d+) column (\d+)/, json('Hier fehlt ein Komma.')],
  [/^Expecting ':' delimiter: line (\d+) column (\d+)/, json('Zwischen Name und Wert fehlt ein Doppelpunkt.')],
  [/^Unterminated string.*: line (\d+) column (\d+)/, json('Einem Text fehlt das schließende Anführungszeichen.')],
  [/^Extra data: line (\d+) column (\d+)/, json('Nach dem Ende der Daten steht noch etwas.')],
  [/^bad color string: (.*)$/, (m) => `Die Farbe „${m[1]}“ kennt turtle nicht. ${farbwort(m[1]) ? `Farbnamen sind englisch: "${farbwort(m[1])}".` : 'Farbnamen sind englisch, zum Beispiel "red", "blue", "green", oder ein Code wie "#ff0000".'}`],
  [/^bad color sequence: (.*)$/, (m) => `Die Farbe ${m[1]} passt nicht. Zahlen liegen zwischen 0 und 1, für 0 bis 255 rufe zuerst colormode(255) auf.`],
  [/^unknown option "-(.*)"$/, (m) => { const n = nahe(m[1], OPTIONEN); return `Die Option „${m[1]}“ gibt es hier nicht.${/colou?r/i.test(m[1]) ? ' Farben heißen bg (Hintergrund) und fg (Schrift).' : n && n !== m[1] ? ` Meintest du „${n}“?` : ''}`; }],
  [/^cannot use geometry manager (\w+) inside .* managed by (\w+)$/, (m) => `Im selben Fenster oder Rahmen geht nur eine Anordnung: entweder ${m[2]}() oder ${m[1]}(), nicht beides.`],
  [/^bad option "-(\w+)": must be (.*)$/, (m) => { const l = m[2].match(/\w+/g) ?? [], n = nahe(m[1], l); return `Die Option „${m[1]}“ gibt es hier nicht.${n ? ` Meintest du „${n}“?` : ` Möglich sind: ${l.filter((x) => x !== 'or').join(', ')}.`}`; }],
  [/^couldn't open "(.*)": no such file or directory$/, (m) => `Die Bilddatei „${m[1]}“ gibt es hier nicht. Öffne sie über „Datei“.`],
  [/^expected (floating-point number|integer) but got "(.*)"$/s, (m) => (m[2].trim() ? `„${m[2]}“ ist keine ${m[1] === 'integer' ? 'ganze Zahl' : 'Zahl'}.${m[1] === 'integer' ? '' : mitPunkt(m[2])}` : 'Hier wird eine Zahl erwartet, der Wert ist aber leer. Ist das Eingabefeld ausgefüllt?')],
  [/^invalid command name/, () => 'Dieses Bauteil oder Fenster ist schon mit destroy() geschlossen und lässt sich nicht mehr benutzen.'],
  [/^bad geometry specifier "(.*)"$/, (m) => `geometry() braucht die Form "300x200" (Breite, kleines x, Höhe), nicht „${m[1]}“.`],
  [/^bad text index "(.*)"$/, (m) => `Die Textstelle „${m[1]}“ gibt es nicht. Den ganzen Text liefert get("1.0", "end").`],
  [/^bad menu entry index/, () => 'Diesen Menüeintrag gibt es nicht.'],
  [/^wrong # coordinates: expected (.+), got (\d+)$/, (m, z) => `${z.match(/create_\w+/)?.[0] ?? 'Diese Form'}() braucht ${{ 4: '4 Zahlen (x1, y1, x2, y2)', 2: '2 Zahlen (x, y)', 'at least 4': 'mindestens 4 Zahlen (x1, y1, x2, y2)' }[m[1]] ?? 'Zahlenpaare, also eine gerade Anzahl'}, bekommen hat es ${m[2]}.`],
];

/** Genauere Erklärung zu einem Laufzeitfehler → { text, ort?: [Datei, Zeile], knopf?: [Beschriftung, Datei, Zeile] } oder null.
 *  d: die Meldung mit Datei und Zeile im eigenen Programm, dateien: alle eigenen Python-Dateien (Name → Text) */
export function erklaere(e, d, dateien, quelle = String(dateien[d.file] ?? '')) {
  const p = e.params ?? {}, art = String(e.code).replace('err.script.', ''), datei = d.file, shell = String(datei).startsWith('<');
  const code = nurCode(quelle), zeilen = code.split('\n'), z = zeilen[d.line - 1] ?? '', roh = quelle.split('\n')[d.line - 1] ?? '';
  const alles = [...Object.values(dateien).map(nurCode), ...(dateien[datei] === undefined ? [code] : [])].join('\n'), D = Object.entries(dateien).flatMap(([n, t]) => defs(nurCode(t)).map((x) => ({ ...x, datei: n })));
  const sag = (text, mehr) => ({ text, ...mehr }), zu = (x, zeile, t = 'Zeile zeigen') => ({ knopf: [t, x, zeile] });

  if (art === 'raised') { const t = String(d.roh ?? ''); for (const [r, f] of ROH) { const m = t.match(r); if (m) return sag(f(m, z)); } return null; }

  // turtle rechnet selbst mit dem, was man ihm gibt: Der Fehler gehört zum Aufruf
  const spur = e.traceback ?? []; let k = spur.length; while (k > 0 && spur[k - 1].file === 'turtle.py') k--;
  const tf = k < spur.length ? spur[k].name : null; // der turtle-Befehl, den das Programm aufgerufen hat
  if (tf && /^(operand|compare|type|unaryOperand)$/.test(art) && [p.a, p.b, p.type].some((x) => x === 'str' || x === 'NoneType')) {
    const text = [p.a, p.b, p.type].includes('str');
    // Nur ein Argument, das selbst mit einem Anführungszeichen beginnt: In d["a"] ist der Text bloß der Schlüssel
    const alsText = `\\s*\\(\\s*(?:[^()\\[\\]{}"']*,\\s*)?["']`;
    if (text && R(`${ganz(tf)}${alsText}`).test(z)) return sag(`${tf}() braucht eine Zahl, bekommen hat es einen Text. Schreib die Zahl ohne Anführungszeichen.`);
    for (let i = d.line - 2; text && i >= 0; i--) { const m = zeilen[i].match(R(`(?<![\\w])(goto|setpos|setposition|setx|sety|teleport|setheading|seth)${alsText}`)); if (m) return sag(`In Zeile ${i + 1} bekommt ${m[1]}() einen Text statt einer Zahl. Erst hier bricht das Zeichnen deshalb ab. Schreib Zahlen ohne Anführungszeichen.`, zu(datei, i + 1)); }
    return sag(`${tf}() braucht Zahlen, einer der Werte ist aber ${text ? 'ein Text (str)' : 'None'}.${text && ausEingabe(z, alles) ? ' input() liefert Text, wandle ihn mit int() oder float() um.' : ''}`);
  }

  if (art === 'argCount' || art === 'argMissing') {
    // aussen.<locals>.innen ist für die Meldung einfach innen
    const teile = String(p.name).split('.'), kurz = teile.at(-1), klasse = teile.length > 1 && teile.at(-2) !== '<locals>' ? teile.at(-2) : null;
    const meth = klasse && D.find((x) => x.klasse === klasse && x.name === kurz), bib = !!klasse && !meth && BIB_KLASSE.test(klasse);
    const anzeige = meth || bib || teile.includes('<locals>') ? kurz : p.name;
    // Von tkinter selbst aufgerufen (command, after, bind), nicht aus einer eigenen Funktion heraus: Der Fehler steckt in der Kopfzeile
    const vonTk = String(e.traceback?.at(-1)?.file).startsWith('tkinter');
    const f = meth || D.find((x) => !klasse && x.name === kurz) || D.find((x) => x.name === kurz);
    if (vonTk && kurz === '<lambda>') {
      // Die Meldung gehört an die Zeile mit dem lambda, nicht an mainloop()
      const dort = (r) => { const i = zeilen.findIndex((x) => r.test(x)); return i < 0 ? {} : { ort: [datei, i + 1] }; };
      const gebunden = /\.(?:bind|bind_all|tag_bind)\s*\([^\n]*lambda/, knopf = /command\s*=\s*lambda|\.after\s*\([^\n]*lambda/;
      if (art === 'argCount' && p.given === p.max + 1 && gebunden.test(alles)) return sag('bind() übergibt dem lambda das Ereignis. Es braucht dafür einen Parameter: lambda ereignis: …', dort(gebunden));
      if (art === 'argMissing' && knopf.test(alles)) return sag(`command und after() rufen das lambda ohne Argumente auf. Es verlangt aber den Parameter „${p.arg}“.`, dort(knopf));
    }
    if (vonTk && f) {
      const als = `(?:self\\.)?${kurz}(?!${W})`;
      if (art === 'argCount' && p.given === p.max + 1 && R(`\\.(?:bind|bind_all|tag_bind)\\s*\\([^\\n]*?,\\s*${als}`).test(alles)) return sag(`bind() übergibt der Funktion ${kurz} das Ereignis. Sie braucht dafür einen Parameter: def ${kurz}(${[...f.roh, 'ereignis'].join(', ')}):`, { ort: [f.datei, f.zeile] });
      if (art === 'argMissing' && R(`(?:command\\s*=\\s*${als}|\\.after\\s*\\([^,\\n]+,\\s*${als}\\s*\\))`).test(alles)) return sag(`command und after() rufen ${kurz}() ohne Argumente auf. Die Funktion verlangt aber den Parameter „${p.arg}“.`, { ort: [f.datei, f.zeile] });
      // z. B. after(100, f, 1) mit zu wenigen Werten: trotzdem zur Funktion, nicht zur Zeile mit mainloop()
      if (art === 'argMissing') return sag(`Beim Aufruf von ${anzeige}() fehlt das Argument für den Parameter „${p.arg}“.`, { ort: [f.datei, f.zeile] });
    }
    if (art === 'argMissing') {
      const m = z.match(R(`(?<!${W})(${NAME})\\.${kurz}\\s*\\(`));
      if (m && klasse) {
        const i = zeilen.findIndex((x) => R(`^\\s*${m[1]}\\s*=\\s*(?:turtle\\.)?(?:Turtle|Screen|${klasse})\\s*;?\\s*$`).test(x));
        if (i >= 0) { const rechts = zeilen[i].split('=')[1].trim().replace(/;$/, ''); return sag(`In Zeile ${i + 1} fehlen beim Erzeugen die Klammern: ${m[1]} = ${rechts}(). Ohne sie ist ${m[1]} die Klasse selbst und kein Objekt.`, zu(datei, i + 1)); }
        if (meth && m[1] === klasse && meth.parameter[0] === 'self') return sag(`${kurz}() ist eine Methode: Erzeuge zuerst ein Objekt der Klasse ${klasse} und rufe die Methode dann an diesem Objekt auf.`);
      }
      return sag(`Beim Aufruf von ${anzeige}() fehlt das Argument für den Parameter „${p.arg}“.`);
    }
    let { max, given } = p;
    // Über den Klassennamen aufgerufen (Konto.zeige(k)) übergibt Python nichts von selbst: Dann zählen alle Argumente
    const ueberKlasse = !!meth && !meth.deko.some((x) => x.startsWith('@classmethod')) && R(`(?<![\\w.])${klasse}\\s*\\.\\s*${kurz}\\s*\\(`).test(z);
    if (meth && !ueberKlasse && !meth.deko.some((x) => x.startsWith('@staticmethod'))) {
      const eins = meth.parameter[0];
      if (eins !== 'self' && eins !== 'cls') {
        // def zeige(s): mit s statt self ist erlaubt, dann steht s. im Rumpf
        if (given === max + 1 && (!eins || /(?<![\w.])self\./.test(meth.rumpf) || !R(`(?<!${W})${eins}\\s*\\.`).test(meth.rumpf))) return sag(`Bei der Methode ${kurz} (Zeile ${meth.zeile}) fehlt als erster Parameter self. Python übergibt das Objekt selbst als erstes Argument, die Kopfzeile heißt also def ${kurz}(${['self', ...meth.roh].join(', ')}):`, zu(meth.datei, meth.zeile, 'Zur def-Zeile'));
      }
      max--; given--;
    } else if (bib) { max--; given--; }
    const wie = p.min === undefined ? '' : 'höchstens '; // ohne Vorgabewerte ist die Zahl genau
    return sag(`${anzeige}() nimmt ${max > 0 ? `${wie}${max} ${max === 1 ? 'Argument' : 'Argumente'}` : 'kein Argument'}, übergeben ${given === 1 ? 'wurde 1' : `wurden ${given}`}.`);
  }

  if (/^(operand|compare)$/.test(art) && [p.a, p.b].includes('tuple')) {
    for (const [, n] of z.matchAll(R(`(?<!${W}|\\.)(${NAME})(?!${W}|\\s*[(\\[])`, 'g'))) {
      const zuw = zeilen.map((x, i) => [x.match(R(`^\\s*${n}\\s*=(?!=)\\s*(.*)$`))?.[1], i]).filter(([r]) => r !== undefined), m = zuw.length === 1 && zuw[0][0].match(/^(\d+),(\d{1,2})\s*$/);
      if (m) return sag(`In Zeile ${zuw[0][1] + 1} steht ${n} = ${m[1]},${m[2]}. Das sind für Python zwei Zahlen (ein tuple). Falls eine Kommazahl gemeint ist, schreib ${m[1]}.${m[2]}.`, zu(datei, zuw[0][1] + 1));
    }
  }
  if (art === 'value' && p.what === 'formatSpec' && /^,\d+f$/.test(p.spec)) return sag(`Vor der Zahl der Nachkommastellen steht ein Punkt: schreib .${p.spec.slice(1)} statt ${p.spec}.`);

  if (art === 'compare' && p.a && p.b) {
    let { a, b } = p; const op = p.op ?? '<';
    if (op.startsWith('>') && DATENTYP.test(a) && DATENTYP.test(b)) [a, b] = [b, a]; // der Interpreter vertauscht sie bei > und >=
    const zahl = [a, b].some((x) => /^(int|float)$/.test(x));
    // Steht im Programm kein solcher Operator (max(), sorted() …), wird keiner genannt
    const womit = z.includes(op) ? `nicht mit „${op}“ vergleichen` : 'nicht vergleichen', teil = vergleiche(z);
    // Steht die Zahl im Programm in Anführungszeichen? Nur sagen, wenn der Name genau diese eine Zuweisung hat.
    if (zahl && [a, b].includes('str')) for (const [, n] of teil.matchAll(R(`(?<!${W}|\\.)(${NAME})(?!${W}|\\s*[(.\\[])`, 'g'))) {
      const roh = (dateien[datei] ?? code).split('\n'), zuw = zeilen.map((x, i) => [x, i]).filter(([x]) => R(`(?<!${W}|\\.)${n}\\s*(?:[+\\-*/]?=(?!=))`).test(x));
      const m = zuw.length === 1 && !zeilen.some((x) => R(`(?<!${W})(?:for|def|global)(?!${W}).*(?<!${W})${n}(?!${W})`).test(x)) && (roh[zuw[0][1]] ?? '').match(R(`^\\s*${n}\\s*=\\s*(["'])\\s*(-?\\d+(?:\\.\\d+)?)\\s*\\1\\s*(?:#.*)?$`));
      if (m) return sag(`Die Datentypen ${a} und ${b} lassen sich ${womit}. ${n} ist ein Text, weil in Zeile ${zuw[0][1] + 1} die Zahl in Anführungszeichen steht. Als Zahl: ${n} = ${m[2]}`, zu(datei, zuw[0][1] + 1));
    }
    return sag(`Die Datentypen ${a} und ${b} lassen sich ${womit}.${zahl && [a, b].includes('str') && ausEingabe(teil, alles) ? ' input() und Eingabefelder liefern immer Text (str). Wandle ihn mit int() oder float() um.' : ''}${[a, b].includes('NoneType') ? ' None kommt oft von einer Funktion ohne return.' : ''}`);
  }

  const ohneErgebnis = (x) => !liefert(x) && !x.deko.length;
  const ohneReturn = (fn) => (fn.some((x) => /(?<![\w.])return(?![\w])/.test(x.rumpf)) ? 'hat kein return mit einem Wert' : 'hat kein return');
  // Woher kommt das None? Aus sort(), pack() & Co. oder aus einer eigenen Funktion ohne return
  const nichts = () => {
    for (const [, n] of z.matchAll(R(`(?<!${W})(${NAME})(?!\\s*\\()(?!${W})`, 'g'))) {
      for (let i = 0; i < zeilen.length; i++) {
        const m = zeilen[i].match(R(`^\\s*(?:self\\.)?${n}\\s*=(?!=)\\s*(.+?)\\s*$`)); if (!m) continue;
        const r = m[1], methode = r.match(/^[\w.\[\]ÄÖÜäöüß]+\.(sort|append|reverse|insert|extend)\s*\(.*\)$/)?.[1];
        if (methode) return sag(`${n} ist None: In Zeile ${i + 1} speicherst du das Ergebnis von ${methode}(). ${methode}() ändert die Liste selbst und gibt nichts zurück, lass dort „${n} =“ weg.`, zu(datei, i + 1));
        const lage = r.match(/\)\s*\.(pack|grid|place)\s*\(.*\)$/)?.[1];
        if (lage) return sag(`${n} ist None, denn ${lage}() gibt nichts zurück. Schreib zwei Zeilen: erst ${n} = …, dann ${n}.${lage}().`, zu(datei, i + 1));
        if (/^(?:random\.)?shuffle\s*\(/.test(r)) return sag(`${n} ist None: shuffle() mischt die Liste selbst und gibt nichts zurück.`, zu(datei, i + 1));
      }
    }
    // nur wenn mit dem Ergebnis des Aufrufs weitergerechnet wird: In drucke(a + b) ist drucke() nicht schuld
    for (const m of z.matchAll(R(`(?<!${W})(${NAME})\\s*\\(`, 'g'))) {
      const n = m[1], fn = D.filter((x) => x.name === n); if (!fn.length || !fn.every(ohneErgebnis)) continue;
      let i = m.index + m[0].length, tief = 1; for (; i < z.length && tief; i++) tief += z[i] === '(' ? 1 : z[i] === ')' ? -1 : 0;
      if (/^\s*([-+*/%<>.[]|==|!=)/.test(z.slice(i)) || /([-+*/%<>]|[-+*/%<>=!]=)\s*(?:self\.)?$/.test(z.slice(0, m.index))) return sag(`${n}() ${ohneReturn(fn)}, deshalb ist das Ergebnis None. print() zeigt nur an, return gibt einen Wert zurück.`, zu(fn[0].datei, fn[0].zeile, 'Zur def-Zeile'));
    }
    for (const [, n] of z.matchAll(R(`(?<!${W}|\\.)(${NAME})(?!${W})`, 'g'))) {
      const zuw = [...code.matchAll(R(`^\\s*${n}\\s*=(?!=)[ \\t]*(.*)$`, 'gm'))].map((x) => x[1].match(R(`^(?:${NAME}\\.)?(${NAME})\\s*\\(.*\\)$`))?.[1]);
      const fn = zuw.length && zuw.every((x) => { const d = D.filter((y) => y.name === x); return d.length && d.every(ohneErgebnis); }) ? D.filter((x) => x.name === zuw[0]) : null;
      if (fn) return sag(`${n} ist None, weil ${zuw[0]}() ${ohneReturn(fn).replace(/^hat (.*)$/, '$1 hat')}. print() zeigt nur an, return gibt einen Wert zurück.`, zu(fn[0].datei, fn[0].zeile, 'Zur def-Zeile'));
    }
    return null;
  };

  if (art === 'operand') {
    const { a, b } = p, op = String(p.op), texte = a === 'str' || b === 'str', zahl = /^(int|float|bool)$/;
    if (a === 'NoneType' || b === 'NoneType') { const n = nichts(); if (n) return n; }
    const basis = `Der Operator ${op} geht nicht mit den Datentypen ${a} und ${b}.`;
    if (a === 'NoneType' || b === 'NoneType') return sag(`${basis} None kommt oft von einer Funktion ohne return.`);
    if (op === '+' && a === 'int' && b === 'str' && /(?<![\w.])sum\s*\(/.test(z) && !z.replace(/(?<![\w.])sum\s*\((?:[^()]|\([^()]*\))*\)/g, '').includes('+')) {
      const geteilt = /\.split\s*\(/.test(z) || [...z.matchAll(R(`(?<!${W}|\\.)(${NAME})(?!${W}|\\s*\\()`, 'g'))].some(([, n]) => R(`^\\s*${n}\\s*=[^=\\n]*(?:\\.split|input)\\s*\\(`, 'm').test(code));
      return sag(`sum() addiert nur Zahlen. ${geteilt ? 'Eingaben sind Text (str): Wandle zuerst jeden Wert mit int() oder float() um.' : 'Texte verbindet man mit "".join(liste).'}`);
    }
    if (/^\s*[\wÄÖÜäöüß.\[\]]+\s*\+=[^+]*$/.test(z) && zahl.test(a) && b === 'str') return sag(`${basis} Rechts von += steht ein Text. Zum Rechnen wandle ihn mit int() oder float() um.`);
    if (op.startsWith('+') && texte && (zahl.test(a) || zahl.test(b))) return sag(`${basis} Zahl an Text hängen: str(…) oder ein f-String wie f"… {x}".${ausEingabe(z, alles) ? ' Soll gerechnet werden, wandle den Text aus der Eingabe mit int() oder float() um.' : ''}`);
    if (texte && ausEingabe(z, alles)) return sag(`${basis} input() und Eingabefelder liefern immer Text (str). Zum Rechnen wandle mit int() oder float() um.`);
    return sag(basis);
  }

  if (art === 'attr') {
    if (p.what === 'none' || p.type === 'NoneType') return nichts() ?? sag(`Der Wert ist None und hat deshalb kein „${p.name}“. None kommt oft von einer Funktion ohne return.`);
    if (!p.suggestion && /^(list|str|dict|set|tuple)$/.test(p.type)) {
      if (p.type === 'list' && /^(add|push)$/.test(p.name)) return sag(`Der Datentyp list hat keine Methode „${p.name}“. Meintest du append()?`);
      if (/^(length|len|size)$/.test(p.name)) return sag(`Der Datentyp ${p.type} hat kein „${p.name}“. Die Länge liefert len(…).`);
    }
    return null;
  }

  if (art === 'notSubscriptable') {
    if (p.type === 'NoneType') return nichts() ?? sag('Der Wert ist None, er hat keine Elemente. None kommt oft von einer Funktion ohne return.');
    if (EINGEBAUT.includes(p.name) && /function|method/.test(p.type)) return sag(`Funktionen ruft man mit runden Klammern auf: ${p.name}(…) statt ${p.name}[…].`);
    return null;
  }

  if (art === 'notCallable') {
    if (/^(int|float)$/.test(p.type) && /(?<![\w.ÄÖÜäöüß])\d+(\.\d+)?\s*\(/.test(z)) return sag('Zwischen Zahl und Klammer fehlt das Malzeichen, zum Beispiel 2*(x + 1).');
    for (const f of EINGEBAUT) {
      if (!R(`(?<![\\w.])${f}\\s*\\(`).test(z)) continue;
      const i = zeilen.findIndex((x) => R(`^\\s*(?:for\\s+)?${f}\\s*(?:=(?!=)|\\sin\\s)`).test(x));
      if (i >= 0) return sag(`„${f}“ ist hier eine Variable (Zeile ${i + 1}), deshalb ist die Funktion ${f}() verdeckt. Nimm für die Variable einen anderen Namen.`, zu(datei, i + 1));
    }
    return null;
  }

  if (art === 'nameUnbound' && p.what !== 'import') {
    const n = String(p.name), eigen = variabel(alles, n) || D.some((x) => x.name === n && !x.klasse);
    if (!eigen) {
      if (/^(true|false|none)$/.test(n)) return sag(`${n} schreibt man groß: ${n[0].toUpperCase()}${n.slice(1)}.`);
      if (n !== n.toLowerCase() && (ANFANGSWORT.has(n.toLowerCase()) || /^(and|or|not)$/i.test(n))) return sag(`Schlüsselwörter schreibt man klein: ${n.toLowerCase()} statt ${n}.`);
      const wort = !p.suggestion && n.length >= 3 && /^\s*[\wÄÖÜäöüß]+\s*$/.test(z) && ['break', 'continue', 'pass'].find((x) => abstand(n, x) === 1);
      if (wort) return sag(`Meintest du „${wort}“? „${n}“ kennt Python nicht.`);
      if (/^[A-ZÄÖÜ]/.test(n) && R(`//\\s*${n}(?!${W})(\\s+[\\wÄÖÜäöüß]+)*\\s*$`).test(roh)) return sag(`// teilt ganzzahlig. Soll „${n}“ eine Notiz sein? Dann schreib # statt //.`);
      if (/^(end|endif|end_if|endwhile|endfor)$/.test(n)) return sag(`${n} gibt es in Python nicht. Ein Block ist dort zu Ende, wo die Einrückung aufhört.`);
    }
    const attribut = R(`(?<![\\w.])self\\.${n}(?!${W})`).test(code), methode = D.some((x) => x.klasse && x.name === n);
    if ((attribut || methode) && !D.some((x) => x.name === n && !x.klasse) && !R(`^${n}\\s*=(?!=)`, 'm').test(code)) {
      const innen = D.some((x) => x.datei === datei && x.klasse && x.parameter[0] === 'self' && d.line > x.zeile && d.line <= x.bis);
      if (innen) return sag(`„${n}“ hat hier keinen Wert. Meintest du self.${n}${attribut ? '' : '()'}? Attribute und Methoden des eigenen Objekts brauchen self davor.`);
      if (attribut) return sag(`„${n}“ hat hier keinen Wert. Es ist ein Attribut: Außerhalb der Klasse gehört das Objekt davor, also objekt.${n}.`);
    }
    const modul = AUS_MODUL.get(n);
    if (modul && !eigen && (n === 'pi' || R(`(?<![\\w.])${n}\\s*\\(`).test(z))) {
      const als = code.match(R(`^\\s*import\\s+${modul}(?:\\s+as\\s+(\\w+))?\\s*$`, 'm'));
      return sag(als ? `„${n}“ gehört zum Modul ${modul}. Du hast das ganze Modul importiert, dann heißt es ${als[1] ?? modul}.${n}.` : `„${n}“ kommt aus dem Modul ${modul}. ${shell ? 'Gib zuerst ein' : 'Schreib ganz oben'}: from ${modul} import ${n}`);
    }
    if (!eigen && !p.suggestion && (/^[A-ZÄÖÜ]/.test(n) || /^(hallo|hello|ja|nein)$/i.test(n)) && !/^[A-Z_]{2,}$/.test(n) && R(`(?<![\\w.])(?:print|input)\\s*\\((?:[^()]*,)?\\s*${n}\\s*[,)]`).test(z)) return sag(`„${n}“ hat noch keinen Wert. Soll es ein Text sein? Dann gehören Anführungszeichen darum: "${n}".`);
    // Bei ein, zwei Buchstaben ist jeder Vorschlag geraten
    if (p.suggestion && n.length <= 2) return sag(`„${n}“ hat noch keinen Wert.`);
    return null;
  }

  if (art === 'localUnbound') {
    const f = e.traceback?.at(-1)?.name, n = String(p.name);
    if (!f || f === '<module>' || !R(`^${n}\\s*(?:[-+*/]|//)?=(?!=)`, 'm').test(code)) return null;
    return sag(`In ${f}() weist du „${n}“ einen Wert zu. Damit ist ${n} dort eine eigene, lokale Variable, und die hat noch keinen Wert. Übergib den Wert als Parameter und gib das Ergebnis mit return zurück, oder schreib am Anfang der Funktion global ${n}.`);
  }

  if (art === 'value' && /^(int|float)Literal$/.test(p.what)) {
    const t = String(p.text ?? ''), int = p.what === 'intLiteral', f = int ? 'int' : 'float';
    if (!t.trim()) return sag(`${f}() hat einen leeren Text bekommen, es wurde nichts eingegeben.${/\.get\s*\(\s*\)/.test(alles) && R(`(?<![\\w])${FELD}\\s*\\(`).test(alles) ? ' Ist das Eingabefeld ausgefüllt?' : ''}`);
    if (/^\s*[+-]?\d+,\d+\s*$/.test(t)) return sag(`${f}() kann „${t}“ nicht lesen: Kommazahlen haben in Python einen Punkt, also ${t.trim().replace(',', '.')}. ${int ? 'Für Kommazahlen nimm float() statt int().' : 'Ein Komma aus der Eingabe ersetzt text.replace(",", ".").'}`);
    if (int && /^\s*[+-]?\d*\.\d+\s*$/.test(t)) return sag(`int() liest nur ganze Zahlen ohne Punkt. Für „${t}“ nimm float().`);
    return null;
  }

  if (art === 'type' && p.what === 'numberNeeded' && !p.name) return sag(`${roh.match(/%[\d.]*[dif]/)?.[0] ?? 'Hier'} braucht eine Zahl, nicht „${p.type}“.`);
  if ((art === 'type' && p.what === 'intNeeded' || art === 'notIndex') && p.type === 'float') {
    // Nur wenn die Kommazahl wirklich aus einer Division kommen kann: auf der Zeile selbst oder über einen Namen darauf
    const teilt = (s) => /(?<!\/)\/(?!\/)/.test(s);
    const ausTeilen = teilt(z) || [...z.matchAll(R(`(?<!${W}|\\.)(${NAME})(?!${W})`, 'g'))].some(([, n]) => zeilen.some((x) => R(`(?<!${W}|\\.)${n}\\s*(?:=(?!=)|[+\\-*]=|/=)`).test(x) && teilt(x)) || D.some((f) => f.name === n && teilt(f.rumpf)));
    if (ausTeilen) return sag(`${d.text} Teilen mit / ergibt immer eine Kommazahl, ganzzahlig teilt man mit //.`);
  }
  if (art === 'notIterable' && p.type === 'int') { const m = z.match(R(`^\\s*for\\s+(${NAME})\\s+in\\s+(len\\s*\\([^:]*\\)|[\\w.ÄÖÜäöüß]+)\\s*:`)); if (m) return sag(`Über eine einzelne Zahl kann man nicht laufen. Meintest du for ${m[1]} in range(${m[2]}):`); }
  if (art === 'importUnknown') {
    const n = String(p.name), f = Object.keys(dateien).find((x) => x.toLowerCase() === `${n.toLowerCase()}.py`);
    if (f) return sag(`Die Datei heißt ${f}: Schreib den Namen beim Import genauso (${f.slice(0, -3)}), Groß- und Kleinschreibung zählt.`);
    const m = !/^(array|enum|zlib|uuid|timeit|cmath)$/.test(n) && MODULE.find((x) => abstand(n.toLowerCase(), x) <= (n.length >= 6 ? 2 : 1)); // die links gibt es in Python wirklich
    if (m) return sag(`Das Modul „${n}“ gibt es hier nicht. Meintest du ${m}?${m === n.toLowerCase() ? ' Modulnamen schreibt man klein.' : ''}`);
    return null;
  }
  return null;
}

/** Ein unsichtbares Zeichen im Programm (aus Word, PDF, Webseiten): meist die wahre Ursache seltsamer Meldungen */
export function unsichtbares(dateien) {
  for (const [datei, t] of Object.entries(dateien)) {
    const c = nurCode(t), f = findeFremd(c, ['unsichtbar']); if (!f) continue;
    const zeile = c.slice(0, f.stelle).split('\n').length;
    return { text: `In Zeile ${zeile} steht ein ${f.name}. Man sieht es nicht, es kommt oft mit kopiertem Text. Lösch die Stelle und tippe sie neu.`, knopf: ['Zeile zeigen', datei, zeile] };
  }
  return null;
}

/** Beim Einfügen: geschützte und unsichtbare Zeichen aus Word, PDF oder Webseiten ersetzen bzw. weglassen. Nur im
 *  Programm selbst: In Texten und Kommentaren bleiben sie. davor/danach: der Quelltext um die Einfügestelle. */
export function sauber(t, davor = '', danach = '') {
  const c = nurCode(davor + t + danach);
  return t.replace(/[\u00a0\u00ad\u2000-\u200b\u202f\u205f\u2060\u3000\ufeff]/g, (z, i) => (c[davor.length + i] !== z ? z : /[\u00ad\u200b\u2060\ufeff]/.test(z) ? '' : ' '));
}

// ---------------------------------------------------------------- Schreibfehler
const worte = (t) => new Set(t.split(' '));
const SCHLUESSEL = worte('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield');
/** Schlüsselwörter, die nie für einen Wert stehen können */
const NIE_WERT = worte('as assert break class continue def del elif except finally for from global import nonlocal pass raise return try while with yield');
const ERSATZ = { class: 'klasse', from: 'von', def: 'definition', global: 'gesamt', in: 'eingabe' };
const keinName = (w) => (/^(True|False|None)$/.test(w) ? `${w} ist ein fester Wert und kann kein Name sein.` : `${w} ist ein Schlüsselwort von Python und kann kein Name sein. ${ERSATZ[w] ? `Nimm zum Beispiel ${ERSATZ[w]}.` : 'Nimm einen anderen Namen.'}`);
const ANFANGSWORT = worte('if elif else for while def class return import from try except finally with pass break continue global');
const DEUTSCH = [[/^für\s+\S+\s+in(?![\w])/, 'für', 'for'], [/^wenn\s.*:\s*$/, 'wenn', 'if'], [/^solange\s.*:\s*$/, 'solange', 'while'], [/^sonst\s*wenn\s/, 'sonst wenn', 'elif'], [/^sonst\s*:/, 'sonst', 'else']];
const BLOCK_KLAMMER = /^(for|if|elif|else|while|def|class)(?![\w]).*(?<![\w](?:in|and|or|not))[\w)\]"']\s*\{\s*$/;
const BLOCK_KOPF = /^(if|elif|else|for|while|def|class|try|except|finally|with)(?![\w])/;
// gültige Zahlen: 12, 3.5, 1e-9, 0x1F, 1_000, 2j
const ZAHLEN = /(?<![\w.])(0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*(\.[\d_]*)?([eE][+-]?\d+)?[jJ]?)(?![\wÄÖÜäöüß])/g;
const EINHEIT = /(?<![\w.])\d+(?:\.\d+)?[ \t]*(€|°|%(?=\s*(?:[),:\]]|$))|(?:cm|mm|km|kg|ml|EUR|Euro|m|g|l|s|h)(?![\wÄÖÜäöüß]))/;

const zusammen = (a, b) => (/_$/.test(a) || /^_/.test(b) ? a + b : `${a}_${b}`);
/** Die Texte einer Zeile: [{ q, von, bis: Stelle hinter dem Ende (null: offen), vor: das Wort direkt davor }] */
function texte(roh) {
  const l = [];
  for (let i = 0; i < roh.length; i++) {
    const c = roh[i]; if (c === '#') break; if (c !== '"' && c !== "'") continue;
    const q = roh.startsWith(c + c + c, i) ? c + c + c : c;
    let j = i + q.length; while (j < roh.length && !roh.startsWith(q, j)) j += roh[j] === '\\' ? 2 : 1;
    const zu = j < roh.length;
    l.push({ q, von: i, bis: zu ? j + q.length : null, vor: roh.slice(0, i).match(/[\wÄÖÜäöüß]*$/)[0] });
    if (!zu) break;
    i = j + q.length - 1;
  }
  return l;
}
/** Anführungszeichen mitten im Text oder ohne Partner: Der Parser meldet dann irgendein Zeichen dahinter. */
function anfuehrungen(c, roh) {
  if (!/^(unexpected|expected|badChar|unterminatedString|badNumber|notSupported\.bytes)$/.test(c)) return null;
  const l = texte(roh);
  let frei = roh; // ohne fertige Texte, vor dem ersten offenen abgeschnitten
  for (const t of [...l].reverse()) frei = t.bis === null ? frei.slice(0, t.von) : frei.slice(0, t.von) + ' '.repeat(t.bis - t.von) + frei.slice(t.bis);
  if (/(?<![\wÄÖÜäöüß])[fF]\{/.test(frei.replace(/#.*/, ''))) return 'Hinter f fehlt das Anführungszeichen: Ein f-String beginnt mit f" und endet mit ".';
  for (const t of l) {
    if (t.bis === null) {
      // Ein Zeichen, das einen Text beenden sollte: direkt hinter einem Wort, oder vor ) , + hinter einem Satzzeichen
      const davor = roh.slice(0, t.von).trimEnd(), rest = roh.slice(t.von + 1), wort = davor.match(/[\wÄÖÜäöüß]+$/)?.[0];
      const amWort = t.vor && !/^(?:[rbuf]|r[bf]|[bf]r)$/i.test(t.vor) && !SCHLUESSEL.has(t.vor);
      if (amWort || davor && !/[(=,\[{+*%<>\-\/]$/.test(davor) && !SCHLUESSEL.has(wort) && /^\s*[)\]},+]/.test(rest)) {
        const stueck = davor.replace(/.*[(\[{,=+]/, '').replace(/^\s*(?:(?:return|print|input|in|if|elif|and|or|not|else|is)\s+)+/, '').trim();
        if (stueck) return `Fehlt vor „${stueck.length > 40 ? '…' + stueck.slice(-40) : stueck}“ das öffnende Anführungszeichen? Ein Text braucht ${t.q} am Anfang und am Ende.`;
      }
      if (c !== 'unterminatedString') return null;
      if (/[)\]:]$/.test(davor) && !rest.trim()) return `Das ${t.q} am Ende ist zu viel, oder davor fehlt das öffnende Anführungszeichen.`;
      const andere = t.q === '"' ? "'" : '"';
      if (t.q.length === 3) return `Der Text, der mit ${t.q} beginnt, wird nie beendet. Am Ende gehören noch einmal ${t.q} hin.`;
      return new RegExp(`${andere}[\\s)\\]}:,]*$`).test(roh.slice(t.von + 1)) ? `Der Text beginnt mit ${t.q} und endet mit ${andere}. Am Anfang und am Ende gehört dasselbe Zeichen.` : `Der Text wird nicht beendet: Am Ende des Textes fehlt ${t.q}.`;
    }
    const nach = roh.slice(t.bis), wort = nach.match(/^[\wÄÖÜäöüß]+/)?.[0];
    if (wort && /^\s*[,+]\s*$/.test(roh.slice(t.von + t.q.length, t.bis - t.q.length))) return `Die Anführungszeichen passen nicht paarweise zusammen. Prüfe vor „${wort}“, ob ein ${t.q} fehlt oder eines zu viel ist.`;
    if (wort && !/^(if|else|and|or|not|in|is|for)$/.test(wort)) return nach.includes(t.q[0])
      ? `Der Text endet schon beim zweiten ${t.q}, direkt danach steht „${wort}“. Soll ${t.q} im Text stehen, nimm außen die andere Sorte: ${t.q === "'" ? '"…"' : "'…'"}.`
      : `Direkt hinter dem Text steht „${wort}“. Dazwischen fehlt ein + oder ein Komma.`;
  }
  return null;
}
/** Die noch offenen Klammern am Ende des Textes (ohne Texte und Kommentare) → [{ z, zeile }] */
function offen(code) {
  const l = []; let zeile = 1;
  for (const c of code) { if (c === '\n') zeile++; else if ('([{'.includes(c)) l.push({ z: c, zeile }); else if (')]}'.includes(c)) l.pop(); }
  return l;
}
const PAAR = { '(': ')', '[': ']', '{': '}' };
const tiefe = (s) => s.match(/^\s*/)[0].length;
/** „else“ oder „elif“, zu dem kein if passt: welches if wohl gemeint ist */
function zumIf(w, { zeilen, nr, ein }) {
  const vor = zeilen.slice(0, nr - 1).map((s, i) => ({ s, nr: i + 1, t: tiefe(s) })).filter((x) => x.s.trim());
  let gleich = null, dazwischen = null, sonst = null;
  for (let j = vor.length - 1; j >= 0; j--) {
    const x = vor[j]; if (x.t > ein) continue; if (x.t < ein) break;
    if (/^\s*if(?![\w])/.test(x.s)) { gleich = x; break; }
    if (/^\s*else(?![\w])/.test(x.s)) sonst ??= x; else if (!/^\s*elif(?![\w])/.test(x.s)) dazwischen ??= x;
  }
  if (gleich) {
    if (dazwischen) return `Zeile ${dazwischen.nr} ist nicht weiter eingerückt als das if in Zeile ${gleich.nr} und beendet es damit. Rücke sie ein, oder stell das ${w} direkt hinter den if-Block.`;
    if (sonst) return w === 'elif' ? 'Nach else kommt kein elif mehr, else steht immer am Schluss.' : `Zu dem if in Zeile ${gleich.nr} gibt es schon ein else (Zeile ${sonst.nr}).`;
    return null;
  }
  const naechstes = vor.filter((x) => /^\s*if(?![\w])/.test(x.s)).at(-1);
  if (naechstes) return `${w} muss genau so weit eingerückt sein wie sein if (Zeile ${naechstes.nr}).`;
  return vor.some((x) => /^\s*(for|while|try)(?![\w])/.test(x.s)) ? null : `Über diesem ${w} steht kein if, zu dem es gehören könnte.`;
}
/** Regeln für Anfängermuster, nur bei einem Schreibfehler und nur für die gemeldete Zeile (ohne Texte und Kommentare).
 *  Die erste passende Regel gewinnt: (z, params, art, code, k) → Text, { text, zeile } oder nichts.
 *  k: { roh, nr, zeilen, ein, vor, nach (z vor und ab der gemeldeten Stelle), eigen(name) } */
export const SCHREIBEN = [
  (z) => { const f = findeFremd(z, ['satz', 'rechen']); return f && sagFremd(f); },
  (z) => /[²³]/.test(z) && 'Hochzahlen schreibt man mit **, zum Beispiel x**2.',
  (z) => { const m = z.match(/[（）［］｛｝：，]/); return m && `Das Zeichen ${m[0]} ist eine breite Sonderform (kommt beim Kopieren mit). Tippe das Zeichen neu.`; },
  (z) => /^>>>/.test(z) && 'Das >>> am Anfang gehört nicht ins Programm, es stammt aus der Shell. Lösch es.',
  (z) => /^```/.test(z) && 'Die Zeichen ``` gehören nicht ins Programm (beim Kopieren mitgekommen). Lösch die Zeile.',
  (z) => { const w = z.match(/^(pip3?|python3?|py)[ \t]+[\w.-]+/)?.[1]; return w && `„${w}“ ist ein Befehl für die Konsole des Computers, nicht für ein Python-Programm. Lösch die Zeile.`; },
  (z, p, c, code, k) => c === 'unexpected' && /^\d+[ \t]+$/.test(k.vor) && /^[A-Za-z_]/.test(k.nach) && 'Die Nummer am Zeilenanfang gehört nicht ins Programm. Die Zeilennummern zeigt der Editor selbst.',
  (z) => /^\/\//.test(z) && 'Kommentare beginnen in Python mit #, nicht mit //.',
  (z) => /^\/\*|\*\/$/.test(z) && 'Kommentare beginnen in Python mit #, nicht mit /* */. Bei mehreren Zeilen steht vor jeder ein #.',
  (z) => { const w = z.match(/^([A-Za-zÄÖÜäöüß_][\wÄÖÜäöüß]*)[ \t]+\1(?![\wÄÖÜäöüß])/)?.[1]; return w && w !== 'not' && `„${w}“ steht zweimal hintereinander.`; },
  // ---- Schlüsselwörter falsch geschrieben
  (z, p, c, code, k) => {
    const w = z.match(/^([A-Za-z]+)(?![\wÄÖÜäöüß])/)?.[1], l = w?.toLowerCase();
    return w && w !== l && ANFANGSWORT.has(l) && /^\w+(\s*:|\s+[^=\s+\-*/.,)\]]|\s*\()/.test(z) && !k.eigen(w) && `Schlüsselwörter schreibt man klein: ${l} statt ${w}.`;
  },
  (z, p, c, code, k) => {
    const w = (z.match(/[\wÄÖÜäöüß)\]"']\s+(And|AND|Or|OR|In|IN|Is|IS)\s+[\wÄÖÜäöüß("'[\-]/) ?? z.match(/(?:^(?:if|elif|while)|(?<![\w])(?:and|or)|[=(,])\s*(?<![\w])(Not|NOT)\s+[\wÄÖÜäöüß(]/))?.[1];
    return w && !k.eigen(w) && `Schlüsselwörter schreibt man klein: ${w.toLowerCase()} statt ${w}.`;
  },
  (z) => { const w = z.match(/^from\s+[\w.]+\s+(Import|IMPORT)(?![\w])/)?.[1]; return w && `Schlüsselwörter schreibt man klein: import statt ${w}.`; },
  (z) => { const r = DEUTSCH.find(([x]) => x.test(z)); return r && `Python kennt „${r[1]}“ nicht, das Schlüsselwort heißt ${r[2]}.`; },
  (z) => /^(else\s*if|elsif|elseif)(?![\w])/.test(z) && '„else if“ heißt in Python elif.',
  (z) => /^else\s+[^\s:{]/.test(z) && 'Hinter else steht keine Bedingung, nur ein Doppelpunkt. Für eine weitere Bedingung gibt es elif.',
  (z, p, c, code, k) => { const w = c === 'unexpected' && z.match(/^(else|elif)(?![\w])/)?.[1]; return w && p.token === w && zumIf(w, k); },
  (z) => { const w = /^(if|elif|while)(?![\w])/.test(z) && (z.match(/[\wÄÖÜäöüß)\]"']\s+(und|oder)\s+[\wÄÖÜäöüß("']/) ?? z.match(/(?<![\w])(?:if|elif|while|and|or)\s+(nicht)\s+[\wÄÖÜäöüß(]/))?.[1]; return w && `„${w}“ heißt in Python ${{ und: 'and', oder: 'or', nicht: 'not' }[w]}.`; },
  (z) => {
    if (!/^(if|elif|while)(?![\w])/.test(z)) return null;
    const m = [...z.matchAll(/(?<![\wÄÖÜäöüß])([\wÄÖÜäöüß.]+|[)\]"'])\s+(ist|gleich)\s+[\wÄÖÜäöüß("'\-]/g)].find((x) => !SCHLUESSEL.has(x[1]));
    return m && `„${m[2]}“ gibt es in Python nicht. Zum Vergleichen schreibt man ==.`;
  },
  (z) => { const w = (z.match(/^(?:if|elif)(?![\w]).*[\w)\]"'](?<!(?<![\w])(?:in|and|or|not|if|elif|is))\s+(then|dann)(?=\s*:?\s*$|\s+[A-Za-zÄÖÜäöüß_])/) ?? z.match(/^(?:if|elif|while|for)(?![\w]).*[\w)\]"'](?<!(?<![\w])(?:in|and|or|not))\s+(do)\s*:?\s*$/))?.[1]; return w && `${w} gibt es in Python nicht. Am Ende der Zeile steht nur ein Doppelpunkt, die Zeilen darunter sind eingerückt.`; },
  // ---- Zeichen aus anderen Sprachen
  (z) => /&&|\|\|/.test(z) && 'In Python schreibt man and statt && und or statt ||.',
  (z) => /===|!==/.test(z) && 'Zum Vergleichen gibt es == und !=, kein === oder !==.',
  (z) => /<>/.test(z) && '„Ungleich“ schreibt man in Python !=.',
  (z) => { const m = /^(if|elif|while|return)(?![\w])/.test(z) && z.match(/=>|=</); return m && `„${m[0]}“ gibt es nicht, es heißt ${m[0] === '=>' ? '>=' : '<='}.`; },
  (z) => /!(?!=)/.test(z) && (/!\s*[\wÄÖÜäöüß(]/.test(z) ? 'Das Ausrufezeichen für „nicht“ kennt Python nicht, schreib not.' : 'Das Ausrufezeichen gehört hier nicht hin. „Ungleich“ schreibt man !=.'),
  (z) => { const m = z.match(/^([\w.\[\]ÄÖÜäöüß]+)\s*(\+\+|--)\s*;?\s*$/); return m && `${m[1]}${m[2]} gibt es in Python nicht. Schreib ${m[1]} ${m[2][0]}= 1.`; },
  (z) => /(?<![\w.])(and|or)\s*(<=|>=|==|!=|<|>)/.test(z) && 'Links und rechts von and und or steht immer ein ganzer Vergleich, zum Beispiel x > 5 and x < 10.',
  (z) => { const m = z.match(/^(False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\s*=(?!=)/); return m && keinName(m[1]); },
  (z) => (/^for\s*\(.*;/.test(z) || new RegExp(`^for\\s+${NAME}\\s*(?:=(?!=)|(?:from|von)\\s)`).test(z)) && 'So zählt Python nicht. Dafür gibt es for mit range(), zum Beispiel for i in range(10):',
  (z, p, c) => !/^for(?![\w])/.test(z) && (c === 'expected' && p.what === ')' && p.got === '=' || c === 'unexpected' && p.token === '=' && /^(return|if|elif|while)(?![\w])/.test(z)) && 'Zum Vergleichen schreibt man ==. Ein einzelnes = weist einen Wert zu und geht an dieser Stelle nicht.',
  (z, p, c, code) => (BLOCK_KLAMMER.test(z) || /^(else|try)\s*\{$|^\}\s*(else|elif)(?![\w])/.test(z) || /^\}/.test(z) && code.split('\n').some((x) => BLOCK_KLAMMER.test(x.trim()))) && 'Python fasst Blöcke nicht in geschweifte Klammern. Ein Block beginnt mit einem Doppelpunkt und ist eingerückt.',
  (z) => { const m = !/(?<![\w])in(?![\w])/.test(z) && z.match(R(`^for\\s+(${NAME})(?:\\s+(range)(?![\\w])|\\s*[\\[({"'])`)); return m && `Hinter „for ${m[1]}“ fehlt in: for ${m[1]} in ${m[2] ? 'range(…)' : '…'}:`; },
  (z) => /^for(?![\w]).*(?<![\w.])range\s+(?!(?:if|else|and|or|not|in|is|for)(?![\w]))[\wÄÖÜäöüß]/.test(z) && 'range braucht Klammern: range(…)',
  (z) => { const m = z.match(R(`^function(?![\\wÄÖÜäöüß])\\s*(${NAME})?\\s*\\(`)); return m && `Funktionen beginnen in Python mit def: def ${m[1] ?? 'name'}():`; },
  (z) => { const m = z.match(R(`^(?:(?:public|static)\\s+)*(?:void|int|float|str|String|double|char|bool|boolean)\\s+(${NAME})\\s*\\(`)); return m && `In Python steht kein Datentyp vor einer Funktion. Sie beginnt mit def: def ${m[1]}(…):`; },
  (z) => { const m = z.match(/(?<![\w.])new\s+([A-ZÄÖÜ][\wÄÖÜäöüß]*)\s*\(/); return m && `new gibt es in Python nicht. Ein Objekt entsteht mit dem Klassennamen und Klammern: ${m[1]}(…)`; },
  (z) => { const m = z.match(R(`^(int|float|str|bool|double|char|var|let|const|String|boolean)\\s+(${NAME})\\s*=(?!=)`)); return m && `In Python steht kein Datentyp und kein „var“ vor dem Namen: ${m[2]} = …`; },
  (z) => { const w = z.match(/(?:^|=\s*)(print|input)\s+(?!(?:if|and|or|in|is|not|else|for)(?![\w]))[\wÄÖÜäöüß"']/)?.[1]; return w && `${w} ist eine Funktion und braucht Klammern: ${w}(…)`; },
  // ---- Schlüsselwort als Name
  (z, p, c) => c === 'expected' && p.what === 'name' && /^\d+$/.test(p.got) && /=\s*-?\d+,\d/.test(z) && 'Kommazahlen schreibt man in Python mit Punkt, zum Beispiel 0.5. Das Komma trennt die Parameter.',
  (z, p, c) => c === 'expected' && p.what === 'name' && SCHLUESSEL.has(p.got) && keinName(p.got),
  (z, p, c, code, k) => c === 'unexpected' && NIE_WERT.has(p.token) && /[(\[=,+\-*/<>]\s*$/.test(k.vor) && /^\w+\s*(?:[)\],+\-*/<>=:.]|$)/.test(k.nach) && keinName(p.token),
  // ---- Namen
  (z) => { const m = z.match(R(`^(${NAME})[ \\t]+(${NAME})(?![\\wÄÖÜäöüß])`)); return m && !SCHLUESSEL.has(m[1]) && !SCHLUESSEL.has(m[2]) && (ANFANGSWORT.has(m[1] + m[2]) || m[1] + m[2] === 'print') && `Meintest du „${m[1] + m[2]}“? Im Wort ist ein Leerzeichen zu viel.`; },
  (z) => { const m = z.match(R(`^(def|class)\\s+(${NAME})[ \\t]+(${NAME})\\s*[(:]`)); return m && `Ein Name darf kein Leerzeichen enthalten, zum Beispiel ${zusammen(m[2], m[3])}.`; },
  (z) => { const m = z.match(R(`^(?:def|class)\\s+(${NAME})\\s*-\\s*(${NAME})\\s*[(:]`)); return m && `Ein Name darf kein - enthalten, das ist das Minuszeichen. Nimm ${m[1]}_${m[2]}.`; },
  (z) => /^(def|class)\s+\d/.test(z) && 'Ein Name darf nicht mit einer Ziffer beginnen.',
  (z) => { const w = z.match(/^(def|class)\s*[(:]/)?.[1]; return w && `Hinter ${w} fehlt der Name.`; },
  (z, p, c) => { const m = c === 'expected' && p.what === '(' && z.match(R(`^def\\s+(${NAME})`)); return m && `Hinter dem Funktionsnamen gehören Klammern, auch ohne Parameter: def ${m[1]}():`; },
  (z) => { const m = z.match(R(`^(${NAME})[ \\t]+(${NAME})\\s*=(?!=)`)); return m && !SCHLUESSEL.has(m[1]) && !/^(print|match|case|type)$/.test(m[1]) && `Ein Name darf kein Leerzeichen enthalten, zum Beispiel ${zusammen(m[1], m[2])}.`; },
  (z, p, c) => { const m = c === 'badAssign' && z.match(R(`^(${NAME})\\s*-\\s*(${NAME})\\s*=(?!=)`)); return m && `Ein Name darf kein - enthalten, das ist das Minuszeichen. Nimm ${m[1]}_${m[2]}.`; },
  // ---- Zahlen
  (z, p, c, code, k) => {
    if (!/^(badNumber|unexpected|expected)$/.test(c)) return null;
    const m = z.match(EINHEIT);
    if (!m || k.vor.length < m.index || k.vor.length > m.index + m[0].length || /^[a-z]+$/.test(m[1]) && k.eigen(m[1])) return null;
    return m[1] === '%' ? '% rechnet den Rest beim Teilen aus, dahinter fehlt eine Zahl. Prozent schreibt man als Kommazahl, 50 % ist 0.5.' : `Hinter einer Zahl darf keine Einheit stehen (${m[1]}). Schreib nur die Zahl.`;
  },
  (z, p, c) => { const m = /^(badNumber|unexpected)$/.test(c) && z.match(/(?<![\w.])0+[1-9]\d*(?![\w.])/); return m && `Eine ganze Zahl darf nicht mit 0 beginnen. ${/^0[1-9]/.test(m[0]) ? `Ist die 0 zu viel, oder meinst du die Kommazahl 0.${m[0].slice(1)}?` : `Schreib ${m[0].replace(/^0+/, '')}.`}`; },
  (z) => { const m = z.match(/(?<![\w.])\d{1,3}(?:\.\d{3}){2,}(?![\w.])/); return m && `Zahlen schreibt man ohne Tausenderpunkte: ${m[0].replaceAll('.', '')}.`; },
  (z, p, c) => { const w = c === 'badNumber' && z.match(/(?<![\w.])\d+(if|else|and|or|in|is|not|for)(?![\wÄÖÜäöüß])/)?.[1]; return w && `Zwischen der Zahl und „${w}“ fehlt ein Leerzeichen.`; },
  (z, p, c) => c === 'badNumber' && (/^\d[\wÄÖÜäöüß]*\s*=(?!=)/.test(z) ? 'Ein Name darf nicht mit einer Ziffer beginnen.' : /(?<![\w.])\d[\d_]*[A-Za-zÄÖÜäöüß]/.test(z.replace(ZAHLEN, ' ')) && 'Zwischen Zahl und Buchstabe fehlt das Malzeichen, zum Beispiel 2*x. Mit einer Ziffer beginnt auch kein Name.'),
  // ---- Klammern
  (z, p, c, code, k) => {
    const zu = c === 'unclosed' && k.roh[k.spalte - 1];
    return zu && ')]}'.includes(zu) && zu !== PAAR[p.bracket] && `Die Klammern passen nicht zusammen: Offen ist ${p.bracket} aus Zeile ${p.line}, hier steht aber ${zu}. Welche Klammer ist falsch oder fehlt?`;
  },
  (z, p, c, code, k) => {
    // Die schließende Klammer fehlt weiter oben: Der Parser merkt es erst beim nächsten Befehl
    if (c !== 'expected' || !/^[)\]}]$/.test(p.what) || k.vor) return null;
    const auf = offen(k.zeilen.slice(0, k.nr - 1).join('\n')).at(-1);
    if (!auf || tiefe(k.zeilen[k.nr - 1]) > tiefe(k.zeilen[auf.zeile - 1]) || !/^(?:(?:print|input|if|elif|else|for|while|def|class|return|import|from)(?![\wÄÖÜäöüß])|[\wÄÖÜäöüß.]+\s*(?:=(?!=)|\+=|-=|\(|\.))/.test(z)) return null;
    return { text: `Die Klammer ${auf.z} in Zeile ${auf.zeile} wird dort nicht geschlossen.`, zeile: auf.zeile };
  },
  (z, p, c, code, k) => {
    if (c !== 'unexpected' || !/^[)\]}]$/.test(p.token)) return null;
    const bisher = offen([...k.zeilen.slice(0, k.nr - 1), k.roh.slice(0, k.spalte - 1).replace(/"[^"]*"|'[^']*'/g, '""')].join('\n'));
    if (!bisher.length) return `Zu dieser ${p.token} gibt es keine öffnende Klammer. Ist sie zu viel, oder fehlt davor eine?`;
    return /[=+\-*/%<>]\s*$/.test(k.vor) && `Vor der ${p.token} fehlt noch etwas.`;
  },
  // ---- Vertipper und Notizen
  (z, p, c, code, k) => {
    const m = /^(unexpected|expected)$/.test(c) && z.match(/^(if|elif|for|while|def|class|import|return|from)([A-Za-zÄÖÜäöüß_][\wÄÖÜäöüß]*)/);
    return m && m[2] !== m[1].at(-1) && !/^(format|forward)$/.test(m[0]) && !SCHLUESSEL.has(m[0]) && !k.eigen(m[0]) && (/:\s*$/.test(z) || /^(import|from)$/.test(m[1]) || /\sin\s/.test(z)) && `Fehlt hinter „${m[1]}“ ein Leerzeichen? „${m[0]}“ kennt Python nicht.`;
  },
  (z, p, c, code, k) => {
    const w = /^(unexpected|expected)$/.test(c) && z.match(/^([A-Za-zÄÖÜäöüß]{3,})(?:\s+[\wÄÖÜäöüß("']|\s*:\s*$)/)?.[1];
    if (!w || SCHLUESSEL.has(w) || /^(print|match|case)$/.test(w) || k.eigen(w)) return null;
    let l = 'for while def return class elif else from import print'.split(' ').filter((x) => abstand(w.toLowerCase(), x) === 1);
    if (/(?<![\w])import(?![\w])/.test(z)) l = l.filter((x) => x === 'from'); else if (/\sin\s/.test(z) && l.includes('for')) l = ['for'];
    if (!l.length && abstand(w.toLowerCase(), 'import') === 1) l = ['import'];
    if (/^i+f+$/.test(w)) l = ['if'];
    return l.length && `Meintest du „${l[0]}“? „${w}“ kennt Python nicht.`;
  },
  (z, p, c, code, k) => {
    const w = c === 'unexpected' && /^[A-Za-zÄÖÜäöüß][\wÄÖÜäöüß]*(?:[ \t]+[\wÄÖÜäöüß.,;:\-]+)+$/.test(z) && !/(?<![\wÄÖÜäöüß])(not|and|or|is|if|else|for|def)(?![\wÄÖÜäöüß])|[A-Za-z_]\.[A-Za-z_]{2}/.test(z) && z.match(/^[\wÄÖÜäöüß]+/)[0];
    return w && (/^[A-ZÄÖÜ]/.test(z) || z.split(/\s+/).length > 2) && !ANFANGSWORT.has(w.toLowerCase()) && !SCHLUESSEL.has(w) && !k.eigen(w) && 'Soll das eine Notiz sein? Dann setz ein # davor. Python liest sonst jedes Wort als Teil eines Befehls.';
  },
  (z, p, c) => { const m = c === 'unexpected' && z.match(R(`^import\\s+(${NAME})\\s*\\*\\s*$`)); return m && `Alles aus einem Modul holt man mit from ${m[1]} import *.`; },
  (z, p, c) => c === 'unexpected' && p.token === '(' && /^import\s/.test(z) && 'Hinter import stehen keine Klammern.',
  (z, p, c) => c === 'badAssign' && /^[\w.ÄÖÜäöüß]+\s*[+*\/%]\s*[\w.ÄÖÜäöüß]+\s*=(?!=)/.test(z) && 'Links vom = steht nur der Name, der den Wert bekommt, keine Rechnung. Zum Vergleichen schreibt man ==.',
  // ---- etwas fehlt
  (z) => { const w = z.match(/^(if|elif|while)\s*:/)?.[1]; return w && `Nach ${w} fehlt die Bedingung.`; },
  (z) => /^for\s*:/.test(z) && 'Nach for fehlen die Laufvariable und das, worüber sie laufen soll, zum Beispiel for i in range(10):',
  (z) => /^for\s.*(?<![\w])in\s*:?\s*$/.test(z) && 'Hinter in fehlt, worüber die Schleife laufen soll, zum Beispiel range(10).',
  (z, p, c) => {
    if (c !== 'unexpected' || p.token !== ':') return null;
    const vor = z.match(/(==|!=|<=|>=|<|>|[+\-*/%]|(?<![\w])(?:and|or|not|in|is))\s*:\s*$/)?.[1];
    if (vor && !/(?<![\w])import\s*\*\s*:\s*$/.test(z)) return `Vor dem Doppelpunkt fehlt noch etwas: Hinter „${vor}“ muss ein Wert stehen.`;
    if (/::\s*$/.test(z) && BLOCK_KOPF.test(z)) return 'Ein Doppelpunkt am Ende genügt.';
    return !BLOCK_KOPF.test(z) && /:\s*$/.test(z) && 'Hinter diese Zeile gehört kein Doppelpunkt. Er steht nur nach if, elif, else, for, while, def, class, try und except.';
  },
  (z, p, c) => {
    if (c !== 'expected' || p.what !== 'colon') return null;
    const ende = /:\s*$/.test(z), bedingung = /^(if|elif|while)(?![\w])/.test(z);
    if (p.got === ';') return 'Am Ende der Zeile gehört ein Doppelpunkt „:“, kein „;“.';
    if (bedingung && p.got === ',' && /\d,\d/.test(z)) return 'Kommazahlen schreibt man in Python mit Punkt, zum Beispiel 3.5.';
    if (/^(NEWLINE|EOF|INDENT|DEDENT)$/.test(p.got)) return !ende && 'Am Ende der Zeile fehlt ein Doppelpunkt „:“.';
    const got = p.got === '"…"' ? 'dem Text' : `„${p.got}“`;
    if (!ende) return `Hier fehlt der Doppelpunkt „:“, vor ${got}.`;
    return `Vor ${got} stimmt etwas nicht: Python erwartet dort den Doppelpunkt.${bedingung ? ' Fehlt ein Vergleich wie == oder ein and bzw. or?' : ''}`;
  },
  (z, p, c) => {
    if (c !== 'expected') return null;
    if (p.what === 'exceptOrFinally') return 'Zu dem try darüber fehlt except (oder finally). Es steht genauso weit eingerückt wie try.';
    if (!/^(NEWLINE|EOF)$/.test(p.got)) return null;
    if (p.what === 'module') return /^from/.test(z) ? 'Hinter import fehlt, was du importieren willst.' : 'Hinter import fehlt der Name des Moduls.';
    if (p.what === 'import') return 'Hinter dem Modulnamen fehlt „import …“.';
    if (p.what === 'name') return /\.$/.test(z) ? 'Hinter dem Punkt fehlt der Name.' : /(?<![\w])import$/.test(z) ? 'Hinter import fehlt, was du importieren willst.' : /^(def|class)$/.test(z) ? `Hinter ${z} fehlt der Name.` : 'Am Ende der Zeile fehlt ein Name.';
    if (p.what !== 'expression') return `Am Ende der Zeile fehlt „${p.what}“.`;
    const op = z.match(/(\*\*|\/\/|==|!=|<=|>=|\+=|-=|\*=|\/=|[=+\-*/%<>,]|(?<![\w])(?:and|or|not|in))\s*$/)?.[1];
    return op ? `Hinter „${op}“ fehlt noch etwas, die Zeile hört zu früh auf.` : 'Die Zeile ist noch nicht fertig, am Ende fehlt etwas.';
  },
  (z, p, c) => c === 'expected' && /^[A-Za-z]+$/.test(p.got) && abstand(p.got, 'for') === 1 && R(`(?<![\\w])${p.got}\\s+[\\wÄÖÜäöüß, ]+\\s+in(?![\\w])`).test(z) && `Meintest du „for“? „${p.got}“ kennt Python hier nicht.`,
  (z, p, c) => c === 'expected' && p.what === ')' && p.got === ';' && 'Die Werte in den Klammern trennt man mit Kommas, nicht mit ;.',
  (z, p, c, code, k) => c === 'expected' && /^[)\]}]$/.test(p.what) && !/^(NEWLINE|EOF|INDENT|DEDENT)$/.test(p.got) && /^(["'].*|[\wÄÖÜäöüß]+)$/.test(p.got) && !SCHLUESSEL.has(p.got) && (k.vor ? `Vor ${p.got === '"…"' ? 'dem Text' : `„${p.got}“`} fehlt ein Komma oder ein Operator.` : 'Am Ende der Zeile davor fehlt ein Komma, oder die Klammer wurde nicht geschlossen.'),
  (z, p, c, code, k) => c === 'unexpected' && /[)\]"'\d]\s+$/.test(k.vor) && /^[A-Za-zÄÖÜäöüß_][\wÄÖÜäöüß.]*\s*(\(|=(?!=))/.test(k.nach) && !SCHLUESSEL.has(p.token) && `Jeder Befehl gehört in eine eigene Zeile. Vor „${p.token}“ fehlt ein Zeilenumbruch.`,
  (z, p, c, code, k) => {
    const inhalt = [...k.roh.matchAll(/(?<![\w])[rR]?[fF][rR]?(["'])((?:(?!\1).)*)\1/g)].flatMap((m) => [...m[2].matchAll(/\{([^{}:!]*)[^{}]*\}/g)].map((x) => x[1].replace(/"[^"]*"|'[^']*'/g, '""')));
    if (c !== 'unexpected') return null;
    for (const t of inhalt) for (const m of t.matchAll(/(?<![\wÄÖÜäöüß.])([A-Za-zÄÖÜäöüß_][\wÄÖÜäöüß]*)[ \t]+(?=([A-Za-zÄÖÜäöüß_][\wÄÖÜäöüß]*))/g)) if (!SCHLUESSEL.has(m[1]) && !SCHLUESSEL.has(m[2]) && m[2] === p.token) return `In den { } steht „${m[1]} ${m[2]}“: Dazwischen fehlt ein Operator oder ein Komma.`;
    return null;
  },
  (z, p) => (p.got === ':=' || p.token === ':=') && '„:=“ gibt es in diesem Python nicht. Zum Zuweisen schreibt man =, in einer eigenen Zeile.',
  (z, p, c, code, k) => c === 'unexpected' && /\/\//.test(k.vor) && /\/\/\s*[A-Za-zÄÖÜäöüß]{2,}(\s+[\wÄÖÜäöüß.]+)+\s*$/.test(z) && '// teilt ganzzahlig. Soll das eine Notiz sein? Dann schreib # statt //.',
  (z, p, c) => c === 'unexpected' && /^[←→]$/.test(p.token) && 'Für die Zuweisung schreibt man =, kein Pfeilzeichen.',
  (z, p, c) => c === 'unexpected' && p.token === '"…"' && 'Der Text in Anführungszeichen passt hier nicht hin. Fehlt davor ein Komma, ein + oder eine Klammer?',
  // ---- sonst: die Meldung des Interpreters ohne Fachwörter aus dem Parser
  (z, p, c) => c === 'unexpected' && /^match\s+[^=]+:$/.test(z) && 'match und case kennt dieses Python nicht. Nimm if und elif.',
  (z, p, c) => {
    if (c !== 'expected') return null;
    const was = { colon: 'ein Doppelpunkt „:“', expression: 'ein Wert', name: 'ein Name', module: 'der Name des Moduls' }[p.what] ?? `„${p.what}“`;
    if (/^(NEWLINE|EOF)$/.test(p.got)) return `Am Ende der Zeile fehlt ${was}.`;
    return `Hier fehlt ${was} (gefunden: ${p.got === '"…"' ? 'ein Text' : p.got}).`;
  },
];
/** Die erste Stelle bis Zeile „bis“, an der die Einrückung nicht passt, von oben gelesen wie in CPython.
 *  Der Interpreter merkt ein falsches Zurückrücken schon beim Zerlegen, oft erst weit unter der Ursache. */
function ersteStelle(zeilen, bis) {
  const stufen = [0], wort = new Map(); let vor = null, davor = null, tief = 0, weiter = false, imText = false;
  for (let i = 0; i < bis && i < zeilen.length; i++) {
    const z = zeilen[i], kurz = z.trim();
    if (kurz && !tief && !weiter && !imText) {
      const x = { nr: i + 1, ein: z.match(/^\s*/)[0].length, wort: kurz.match(/^\w*/)[0], ende: '' };
      if (vor?.ende.endsWith(':')) { if (x.ein <= vor.ein) return { art: 'block', nr: x.nr, kopf: vor.nr, dp: vor.dp }; stufen.push(x.ein); }
      else if (x.ein > stufen.at(-1)) return vor && { art: 'zuWeit', nr: x.nr, vor, davor };
      else {
        while (x.ein < stufen.at(-1)) wort.delete(stufen.pop());
        if (x.ein !== stufen.at(-1)) return { art: 'passtNicht', nr: x.nr };
      }
      if (/^(elif|else)$/.test(x.wort) && !(x.wort === 'elif' ? /^(if|elif)$/ : /^(if|elif|for|while|try|except)$/).test(wort.get(x.ein))) return { art: 'ohneIf', nr: x.nr, wort: x.wort, ein: x.ein };
      wort.set(x.ein, x.wort); davor = vor; vor = x;
    }
    // Klammern, \ und mehrzeilige Texte: Die Anweisung geht in der nächsten Zeile weiter
    if (kurz && vor) { vor.ende = kurz; vor.dp = i + 1; } // dp: die Zeile mit dem Doppelpunkt
    tief = Math.max(0, tief + (z.match(/[([{]/g)?.length ?? 0) - (z.match(/[)\]}]/g)?.length ?? 0));
    weiter = /\\\s*$/.test(z);
    if ((z.match(/["']/g)?.length ?? 0) % 2) imText = !imText;
  }
  return null;
}
const ohneBlock = (kopf, notiz) => `Nach dem Doppelpunkt in Zeile ${kopf} fehlt der eingerückte Block. Rücke den nächsten Befehl ein (Tab-Taste).${notiz ? ' Ein Kommentar allein zählt nicht.' : ''} Soll dort noch nichts stehen, schreib pass.`;
/** Einrückungsfehler und was der Interpreter sonst nur knapp sagt → Text, { text, zeile, letzte } oder null */
function einrueckung(art, p, { zeilen, nr, ein, roh, rohZeilen }) {
  if (art === 'expectedIndent') {
    if (zeilen[nr - 1]?.trim() === '{') return 'Python fasst Blöcke nicht in geschweifte Klammern. Ein Block beginnt mit einem Doppelpunkt und ist eingerückt.';
    const letzte = zeilen.findLastIndex((s) => s.trim());
    let i = nr - 1; if (!(i === letzte && /:\s*$/.test(zeilen[i]))) do i--; while (i >= 0 && !zeilen[i].trim());
    if (i < 0 || !/:\s*$/.test(zeilen[i])) return null;
    const nurNotiz = rohZeilen.slice(i + 1, nr - 1).some((s) => /^\s+#/.test(s));
    return ohneBlock(i + 1, nurNotiz);
  }
  if (art === 'indent' || art === 'unindent') {
    const s = ersteStelle(zeilen, nr), zuWeit = 'Diese Zeile ist weiter eingerückt als die Zeile davor, dort beginnt aber kein Block.';
    // Die Ursache kann weiter oben stehen
    if (s?.art === 'block' && BLOCK_KOPF.test(zeilen[s.kopf - 1].trim())) return { text: ohneBlock(s.dp), zeile: s.nr, letzte: 'IndentationError: expected an indented block' };
    if (s?.art === 'ohneIf') { const text = zumIf(s.wort, { zeilen, nr: s.nr, ein: s.ein }); if (text) return { text, zeile: s.nr, letzte: 'SyntaxError: invalid syntax' }; }
    if (s?.art === 'zuWeit' && s.nr < nr && !BLOCK_KOPF.test(zeilen[s.vor.nr - 1].trim())) return { text: zuWeit, zeile: s.nr, letzte: 'IndentationError: unexpected indent' };
    if (art === 'indent') {
      if (!zeilen.slice(0, nr - 1).some((x) => x.trim())) return 'Die erste Zeile darf nicht eingerückt sein.';
      // Die Zeile davor ist zurückgerückt: Vielleicht liegt es an ihr
      return s?.art === 'zuWeit' && s.nr === nr && s.davor && s.davor.ein >= tiefe(zeilen[nr - 1]) && s.vor.ein < tiefe(zeilen[nr - 1])
        ? `${zuWeit} Soll Zeile ${s.vor.nr} noch zum Block darüber gehören, rücke sie ein.` : zuWeit;
    }
  }
  if (art === 'unindent') return 'Die Einrückung passt zu keinem Block darüber. Rücke die Zeile genau so weit ein wie eine der Zeilen darüber.';
  if (art === 'mixedIndent') {
    const womit = (s) => { const e = s.match(/^[ \t]*/)[0]; return !s.trim() || !e ? null : e.includes('\t') ? e.includes(' ') ? 'beidem' : 'Tab' : 'Leerzeichen'; };
    const hier = womit(rohZeilen[nr - 1] ?? '');
    if (hier === 'beidem') return 'Diese Zeile ist mit Tabulatoren und Leerzeichen gemischt eingerückt. Man sieht den Unterschied nicht.';
    const j = rohZeilen.slice(0, nr - 1).findLastIndex((s) => womit(s) && womit(s) !== hier);
    return hier && j >= 0 ? `Zeile ${nr} ist mit ${hier} eingerückt, Zeile ${j + 1} mit ${womit(rohZeilen[j]) === 'beidem' ? 'beidem' : womit(rohZeilen[j])}. Man sieht den Unterschied nicht.` : null;
  }
  if (art === 'outsideFunction' || art === 'outsideLoop') {
    const kopf = art === 'outsideFunction' ? /^\s*def(?![\w])/ : /^\s*(for|while)(?![\w])/;
    if (!zeilen.slice(0, nr - 1).some((s) => kopf.test(s) && tiefe(s) >= ein)) return null;
    return art === 'outsideFunction' ? `„${p.what}“ steht außerhalb der Funktion. Gehört die Zeile dazu, rücke sie ein.` : `„${p.what}“ steht außerhalb der Schleife. Gehört die Zeile hinein, rücke sie ein.`;
  }
  return null;
}
/** So viele Zeichen am Anfang der Zeile nr gehören noch zu einem mehrzeiligen Text von weiter oben */
function restText(quelle, nr) {
  const q = String(quelle), ab = q.split('\n').slice(0, nr - 1).join('\n').length + (nr > 1 ? 1 : 0);
  for (const m of q.matchAll(/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#.*/g)) {
    if (m.index >= ab) break;
    if (m.index + m[0].length > ab) return Math.min(m.index + m[0].length - ab, q.split('\n')[nr - 1].length);
  }
  return 0;
}
/** Zu einem Schreibfehler die genauere Erklärung → { text, zeile? } oder null. zeile: wo die Ursache steht, wenn nicht dort. */
export function schreibfehler(e, quelle, nr) {
  const p = e.params ?? {}, art = String(e.code).replace('err.script.', '') + (p.feature ? '.' + p.feature : '');
  const code = nurCode(quelle), zeilen = code.split('\n'), rohZeilen = String(quelle).split('\n'), voll = zeilen[nr - 1] ?? '', z = voll.trim(), roh = rohZeilen[nr - 1] ?? '', ein = tiefe(voll);
  const komma = art === 'badParams' && p.what === 'positionalAfterKeyword' && z.match(/=\s*(-?\d+),(\d+)(?![\w.])/);
  if (komma) return { text: `Kommazahlen schreibt man in Python mit Punkt: ${komma[1]}.${komma[2]} statt ${komma[1]},${komma[2]}. Das Komma trennt zwei Argumente.` };
  if (art === 'walrus' || art === 'notSupported.walrus') return { text: '„:=“ gibt es in diesem Python nicht. Zum Zuweisen schreibt man =, in einer eigenen Zeile.' };
  if (art === 'badFString' && p.what === 'unclosed' && /[fF][rR]?(["'])(?:(?!\1).)*\{[^}"']*\1[^}]*\}/.test(roh)) return { text: `Innerhalb von { } brauchst du andere Anführungszeichen als außen, zum Beispiel ${roh.includes('f"') || roh.includes('F"') ? "d['a']" : 'd["a"]'}.` };
  const k = { roh, nr, zeilen, rohZeilen, ein, spalte: e.col ?? 0, vor: z.slice(0, Math.max(0, (e.col ?? 1) - 1 - ein)), nach: z.slice(Math.max(0, (e.col ?? 1) - 1 - ein)), eigen: (w) => variabel(code, w) || new RegExp(`(?<![\\wÄÖÜäöüß])def\\s+${w}(?![\\wÄÖÜäöüß])`).test(code) };
  const d = einrueckung(art, p, k); if (d) return typeof d === 'string' ? { text: d } : d;
  // Was noch zu einem Text von weiter oben gehört, ist für die Anführungszeichen wie leer
  const drin = restText(quelle, nr), a = anfuehrungen(art, ' '.repeat(drin) + roh.slice(drin)); if (a) return { text: a };
  if (!/^(unexpected|expected|badChar|badNumber|badAssign|unclosed)$/.test(art)) return null;
  for (const regel of SCHREIBEN) { const t = regel(z, p, art, code, k); if (t) return typeof t === 'string' ? { text: t } : t; }
  return null;
}
/** Die letzte Zeile des Tracebacks, wie CPython sie schreibt (der Interpreter baut dort ein eigenes Englisch) */
export function wieCPython(e, letzte) {
  const p = e.params ?? {}, art = String(e.code).replace('err.script.', ''), kind = letzte.split(':')[0];
  if (art === 'compare' && String(p.op).startsWith('>') && DATENTYP.test(p.a) && DATENTYP.test(p.b)) return `${kind}: '${p.op}' not supported between instances of '${p.b}' and '${p.a}'`;
  if (!/^(SyntaxError|IndentationError|TabError)$/.test(kind)) return letzte;
  const t = art === 'expected' && p.what === 'colon' ? "expected ':'" : art === 'expected' && p.what === 'exceptOrFinally' ? "expected 'except' or 'finally' block" : art === 'unclosed' ? `'${p.bracket}' was never closed` : art === 'unterminatedString' ? 'unterminated string literal'
    : art === 'expectedIndent' ? 'expected an indented block' : art === 'indent' ? 'unexpected indent' : art === 'unindent' ? 'unindent does not match any outer indentation level' : art === 'mixedIndent' ? 'inconsistent use of tabs and spaces in indentation'
    : art === 'badParams' && p.what === 'positionalAfterKeyword' ? 'positional argument follows keyword argument' : art === 'badNumber' ? 'invalid decimal literal' : art === 'badChar' ? 'invalid character' : /^(unexpected|expected)$/.test(art) ? 'invalid syntax' : null;
  return t ? `${kind}: ${t}` : letzte;
}

// ---------------------------------------------------------------- Stille Fehler
const KARA = 'move turnLeft turnRight putBerry removeBerry onBerry treeFront treeLeft treeRight mushroomFront'.split(' ');
const TURTLE = 'forward fd backward back bk right rt left lt penup pu pendown pd home begin_fill end_fill done hideturtle ht showturtle st stamp exitonclick'.split(' ');
const METHODEN = 'upper lower strip lstrip rstrip title capitalize split sort reverse close mainloop pack'.split(' ');
const NEU = /^(upper|lower|strip|lstrip|rstrip|title|capitalize)$/;
/** Die Klasse, in der Zeile i steht (null: außerhalb jeder Klasse) */
function klasseVon(zeilen, i) {
  let t = tiefe(zeilen[i]);
  for (let a = i - 1; a >= 0 && t; a--) {
    if (!zeilen[a].trim() || tiefe(zeilen[a]) >= t) continue;
    t = tiefe(zeilen[a]); const m = zeilen[a].match(R(`^\\s*class\\s+(${NAME})`)); if (m) return m[1];
  }
  return null;
}
// Unter solchen Namen ist „3,4“ eher ein Paar (Ort, Größe, Datum) als eine Kommazahl
const PAARNAME = /^(pos|punkt|position|start|ziel|koord|ecke|mitte|groesse|größe|size|feld|paar|datum|version|ursprung|vektor|farbe|rgb)/i;
/** Wird der Name außerhalb von Zeile nr nur wie eine einzelne Zahl gebraucht (gerechnet, verglichen, ausgegeben)?
 *  Wer ihn zerlegt, weitergibt oder speichert, meint wirklich zwei Zahlen. */
function wieEineZahl(n, code, roh, nr) {
  let mal = 0;
  const zeilen = code.split('\n');
  for (let j = 0; j < zeilen.length; j++) {
    if (j === nr) continue;
    for (const m of zeilen[j].matchAll(R(`(?<![\\wÄÖÜäöüß.])${n}(?![\\wÄÖÜäöüß])`, 'g'))) {
      const vor = zeilen[j].slice(0, m.index), nach = zeilen[j].slice(m.index + n.length);
      const rechnet = /^\s*(\*|\/|-|\+(?!\s*[(\[])|<|>)/.test(nach) || /[\w\])]\s*(\*{1,2}|\/{1,2}|-|\+|<=?|>=?)\s*$/.test(vor);
      const ausgabe = /(?<![\w.])(print|str|round|int|float)\s*\((?:[^()]*,)?\s*$/.test(vor) && /^\s*[,)]/.test(nach);
      // summe += preis, wenn summe eine Zahl ist (an eine Liste darf man ein Paar anhängen)
      const auf = vor.match(R(`(${NAME})\\s*[+\\-*/]=\\s*$`))?.[1];
      if (!rechnet && !ausgabe && !(auf && R(`^\\s*${auf}\\s*=\\s*-?\\d+(\\.\\d+)?\\s*$`, 'm').test(code))) return false;
      mal++;
    }
    if (R(`(?<![\\w])[fF][rR]?["'].*\\{\\s*${n}\\s*[:!}]`).test(roh[j] ?? '')) mal++; // f"{preis} Euro"
  }
  return mal > 0;
}
/** Was läuft, aber nichts oder das Falsche tut → [{ datei, zeile, text }], höchstens drei */
export function stille(dateien) {
  const l = [], py = Object.entries(dateien).filter(([n]) => /\.py$/.test(n) && !n.startsWith('.')).map(([n, t]) => [n, nurCode(t), String(t).split('\n')]);
  const alles = py.map((x) => x[1]).join('\n'), D = py.flatMap(([, c]) => defs(c));
  const frei = (n) => !variabel(alles, n), schmuck = (n) => D.some((d) => d.name === n && d.deko.length);
  const eigene = (n) => D.some((d) => d.name === n && !d.klasse) && !schmuck(n) && frei(n), methode = (n) => D.some((d) => d.name === n && d.klasse) && !schmuck(n) && !R(`\\.${n}\\s*=(?!=)`).test(alles);
  const sternchen = /^\s*from\s+turtle\s+import\s+\*/m.test(alles), schildkroete = /(?<![\w])(turtle|Turtle)(?![\w])/.test(alles);
  const funktion = (n) => eigene(n) || (!D.some((d) => d.name === n) && frei(n) && (KARA.includes(n) || sternchen && TURTLE.includes(n)));
  // self.name ist nur dann eine Methode, wenn die eigene Klasse oder eine Basisklasse sie hat
  const basen = new Map([...alles.matchAll(R(`^\\s*class\\s+(${NAME})\\s*\\(([^)]*)\\)`, 'gm'))].map(([, k, b]) => [k, b.split(',').map((x) => x.trim().split('.').at(-1))]));
  const hat = (k, n, da = new Set()) => !!k && !da.has(k) && (da.add(k), D.some((d) => d.klasse === k && d.name === n) || (basen.get(k) ?? []).some((b) => hat(b, n, da)));
  // „name: str“ in einer Klasse (dataclass) ist ein Attribut
  const feld = (n) => R(`^\\s+${n}\\s*:`, 'm').test(alles);
  const anObjekt = (voll, n, k) => (methode(n) ? (voll.startsWith('self.') ? hat(k, n) : !feld(n)) : !D.some((d) => d.name === n) && !R(`\\.${n}\\s*=(?!=)`).test(alles) && !feld(n) && (METHODEN.includes(n) || schildkroete && TURTLE.includes(n)));
  for (const [datei, code, roh] of py) {
    let tief = 0, weiter = false;
    const zeilen = code.split('\n');
    zeilen.forEach((z, i) => {
      const anfang = !tief && !weiter; tief = Math.max(0, tief + (z.match(/[([{]/g)?.length ?? 0) - (z.match(/[)\]}]/g)?.length ?? 0)); weiter = /\\\s*$/.test(z);
      const sag = (text) => l.push({ datei, zeile: i + 1, text });
      // Funktionen als command, bei after() oder bind() mit Klammern: Sie laufen sofort, nicht erst beim Klick
      for (const m of z.matchAll(R(`(?:(?<![\\w])command\\s*=\\s*|\\.after\\s*\\([^,()]+,\\s*|\\.bind(?:_all)?\\s*\\([^,()]+,\\s*)((?:self\\.)?(${NAME}))\\(`, 'g'))) {
        const [ganzes, voll, n] = m, vor = z.slice(0, m.index).trim();
        // „command=“ zählt nur als Argument eines Aufrufs: self.command = self.lies() ist eine gewöhnliche Zuweisung
        if (ganzes.startsWith('command') && !(/[(,]$/.test(vor) || !anfang && !vor)) continue;
        const f = D.filter((d) => d.name === n && (voll === n ? !d.klasse : d.klasse));
        if (f.length && f.every((d) => !liefert(d) && !d.deko.length)) sag(`${/command/.test(ganzes) ? `command=${voll}()` : `${/after/.test(ganzes) ? 'after' : 'bind'}(…, ${voll}())`} ruft ${n} sofort auf und nicht erst beim ${/after/.test(ganzes) ? 'Ablauf der Zeit' : 'Klick oder Tastendruck'}. Übergib die Funktion ohne Klammern: ${voll}`);
      }
      if (!anfang) return;
      let m = z.match(R(`^\\s*((?:${NAME}\\.)?(${NAME}))\\s*;?\\s*$`));
      if (m && (m[1] === m[2] ? funktion(m[2]) : anObjekt(m[1], m[2], klasseVon(zeilen, i)))) sag(`„${m[1]}“ ohne () ruft nichts auf. Zum Aufrufen gehören Klammern: ${m[1]}()${NEU.test(m[2]) && m[1] !== m[2] ? `. ${m[2]}() liefert einen neuen Text, den du speichern musst.` : ''}`);
      m = z.match(/^\s*(?:el)?(?:if|while)(?![\wÄÖÜäöüß])(.*):\s*(?:pass\s*)?$/);
      if (m) for (const teil of m[1].split(/(?<![\w])(?:and|or)(?![\w])/)) {
        const x = teil.trim().replace(/^not(?![\w])\s*/, '').match(R(`^((?:self\\.)?(${NAME}))$`));
        if (x && (x[1] === x[2] ? funktion(x[2]) : methode(x[2]) && hat(klasseVon(zeilen, i), x[2]))) sag(`„${x[1]}“ ohne () ruft nichts auf. In einer Bedingung gilt eine Funktion immer als wahr. Schreib ${x[1]}().`);
      }
      m = z.match(R(`^\\s*(${NAME})\\s*=\\s*(\\d+),(\\d{1,2})\\s*$`));
      // 0,0 ist eher ein Ursprung als eine Kommazahl
      if (m && !/^0,0+$/.test(`${m[2]},${m[3]}`) && !PAARNAME.test(m[1]) && wieEineZahl(m[1], code, roh, i)) sag(`${m[2]},${m[3]} sind für Python zwei Zahlen. Falls du eine Kommazahl meinst, schreib ${m[2]}.${m[3]}.`);
      const name = /__name__/.test(z) && roh[i].match(/^\s*if\s+__name__\s*==\s*(["'])(_*main_*)\1/)?.[2];
      if (name && name !== '__main__') sag(`__name__ ist nie "${name}". Gemeint ist "__main__" mit je zwei Unterstrichen.`);
    });
  }
  return l.slice(0, 3);
}
/** Ein Lauf ohne jede Ausgabe: der Satz dazu */
export function ohneAusgabe(datei, text) {
  const c = nurCode(text); if (!c.trim()) return `In ${datei} steht noch kein Programm.`;
  // Anweisungen auf oberster Ebene, Klammern über mehrere Zeilen zusammengezogen
  const oben = []; let tief = 0;
  for (const z of c.split('\n')) {
    if (tief) oben[oben.length - 1] += ' ' + z; else if (/^[^\s@)\]}]/.test(z)) oben.push(z); else continue;
    tief = Math.max(0, tief + (z.match(/[([{]/g)?.length ?? 0) - (z.match(/[)\]}]/g)?.length ?? 0));
  }
  // Ein Wert darf dort stehen, ein Aufruf nicht: [f(i) for i in …] ruft f ja auf
  const nurAnlegen = oben.some((z) => /^(def|class|async)\s/.test(z)) && oben.every((z) => /^(def|class|async|import|from)\s/.test(z) || /^[A-Za-zÄÖÜäöüß_][\wÄÖÜäöüß]*\s*=\s*[-\d"'\[{(]/.test(z) && !/[\wÄÖÜäöüß\])]\s*\(/.test(z));
  return `${datei} ist ohne Ausgabe durchgelaufen.${nurAnlegen ? ' Die Datei legt nur Funktionen und Klassen an, aufgerufen wird darin nichts.' : ''}`;
}
