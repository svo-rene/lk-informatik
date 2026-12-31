// Webseiten ohne Oberfläche: HTML zerlegen, Hinweise finden, CSS lesen, JavaScript-Fehler erklären, Dateien zu einer Seite zusammensetzen, Aufgaben prüfen.
import { findeFremd, sagFremd } from '../../js/fremdzeichen.js';
export const leer = () => ({ dateien: { 'index.html': '', 'style.css': '', 'script.js': '' }, offen: 'index.html' });
export const VORLAGE = '<!DOCTYPE html>\n<html lang="de">\n<head>\n  <meta charset="utf-8">\n  <title>Meine Seite</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Meine Seite</h1>\n  <p>Hallo!</p>\n  <script src="script.js"></script>\n</body>\n</html>\n';
export const endung = (n) => n.split('.').pop().toLowerCase();
export const istBild = (n) => /^(png|jpe?g|gif|webp|svg)$/.test(endung(n)), istSeite = (n) => /^html?$/.test(endung(n));
export const hauptseite = (d) => ['index.html', 'index.htm'].find((n) => n in d) ?? Object.keys(d).find(istSeite) ?? null;
const OHNE_ENDE = new Set('area base br col embed hr img input link meta source track wbr'.split(' ')), ROH = new Set(['script', 'style', 'textarea', 'title']), VON_SELBST = { li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], option: ['option'], thead: ['tr', 'td', 'th'], tbody: ['thead', 'tr', 'td', 'th'], tfoot: ['tbody', 'tr', 'td', 'th'] };
const BEKANNT = new Set(('a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li link main map mark math menu meta meter nav noscript object ol optgroup option output p picture pre progress q rp rt ruby s samp script search section select slot small source span strong style sub summary sup svg table tbody td template textarea tfoot th thead time title tr track u ul var video wbr').split(' '));
const VERALTET = { center: 'CSS mit text-align: center', font: 'CSS mit color, font-size und font-family', big: 'CSS mit font-size', strike: 's oder del', marquee: 'CSS', tt: 'code', frame: 'eigene Seiten', frameset: 'eigene Seiten' }, BLOCK = new Set('address article aside blockquote details div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p pre section table ul'.split(' '));
// Attribute ohne Wert, die es wirklich gibt
const OHNE_WERT = new Set('allowfullscreen async autofocus autoplay checked contenteditable controls crossorigin default defer disabled download draggable formnovalidate hidden inert ismap itemscope loop multiple muted nomodule novalidate open playsinline readonly required reversed selected spellcheck translate'.split(' '));
// Nur häufige Tippfehler und deutsche Wörter, keine Ähnlichkeitssuche: eigene Attribute dürfen nie gemeldet werden
const VERTIPPT = Object.fromEntries(Object.entries({ href: 'herf hfer hrf hef hrfe herfe hre hreff', src: 'scr sr srs rsc scrr', onclick: 'onklick oncklick onclik onlick onclikc onclck onklik', class: 'calss clas classs claas clss klasse', style: 'stlye stile sytle styel', title: 'titel tittle tilte titile', alt: 'atl', width: 'widht witdh wdith widt breite', height: 'heigth hight heigt heihgt höhe hoehe', type: 'tpye tyep typ', rel: 'rle rell', lang: 'lnag leng', charset: 'chraset charest chatset', placeholder: 'placholder platzhalter', target: 'traget targt' }).flatMap(([richtig, l]) => l.split(' ').map((f) => [f, richtig])));
const NUR_BEI = { href: 'a link area base', src: 'img script iframe source audio video input track embed', alt: 'img area input', width: 'img video canvas iframe table td th input', height: 'img video canvas iframe table td th input', type: 'input button script ol link style source', rel: 'a link area form', charset: 'meta script', placeholder: 'input textarea', target: 'a area form base' };
const KRUMM = /[„“”‟‚‘’‛«»‹›″′]/, paar = (z) => ('„“”‟'.includes(z) ? '„ “' : '‚‘’‛'.includes(z) ? '‚ ‘' : '«»'.includes(z) ? '« »' : '‹›'.includes(z) ? '‹ ›' : z), gerade = (wo, z) => `Benutze ${wo} gerade Anführungszeichen (" mit Umschalt + 2), nicht ${paar(z)}.`;

/** Baum: { name, attr: {}, kinder: [], text?, zeile, von } und Hinweise [{ zeile, text }] */
export function zerlege(html) {
  const wurzel = { name: '#', attr: {}, kinder: [], zeile: 1 }, stapel = [wurzel], hin = []; let T = String(html), i = 0, zeile = 1, zi = 0; const z = (p) => { for (; zi < p; zi++) if (T[zi] === '\n') zeile++; return zeile; };
  const oben = () => stapel.at(-1), text = (t, p) => { if (t) oben().kinder.push({ text: entziffere(t), zeile: z(p) }); }, ids = new Map(); let svg = 0, doctype = false;
  const schief = new Set() /* Tags, die falsch geschrieben sind: ihre Folgemeldungen entfallen */, kleiner = new Set() /* wohl ein Kleiner-Zeichen im Text */;
  while (i < T.length) {
    const a = T.indexOf('<', i); if (a < 0) { text(T.slice(i), i); break; } if (a > i) text(T.slice(i, a), i);
    if (T.startsWith('<!--', a)) { const e = T.indexOf('-->', a + 4); if (e < 0) { hin.push({ zeile: z(a), text: 'Der Kommentar wird nicht mit --> beendet.' }); break; } i = e + 3; continue; }
    if (/^<!/.test(T.slice(a, a + 2))) { doctype ||= /^<!doctype html\s*>/i.test(T.slice(a)); const e = T.indexOf('>', a); i = e < 0 ? T.length : e + 1; continue; }
    const um = /^<(\/?)((?=[a-zA-ZÄÖÜäöü])[\w-]*[ÄÖÜäöüß][\wÄÖÜäöüß-]*)\s*\/?>/.exec(T.slice(a, a + 80));
    if (um) { const n = um[2].toLowerCase(); if (!(um[1] && schief.has(n))) hin.push({ zeile: z(a), text: `Den Tag <${n}> gibt es in HTML nicht. ${n.startsWith('überschrift') ? 'Überschriften heißen <h1> bis <h6>.' : 'Die Tags von HTML sind englisch und haben keine Umlaute.'}` }); schief.add(n); i = a + um[0].length; continue; }
    const sp = /^<(\/?)[ \t]+(\/?)([a-zA-Z][a-zA-Z0-9]*)(?:\s+[\w-]+\s*=\s*(?:"[^"<>]*"|'[^'<>]*'))*\s*\/?>/.exec(T.slice(a, a + 200));
    if (sp) { const n = sp[3].toLowerCase(), ende = sp[1] || sp[2]; const zaehl = (r) => T.match(new RegExp(r, 'gi'))?.length ?? 0; if (BEKANNT.has(n) && (ende || OHNE_ENDE.has(n) || zaehl(`</${n}\\s*>`) > zaehl(`<${n}(?=[\\s/>])`))) { /* mehr </p> als <p>: dann war es als Tag gemeint */ hin.push({ zeile: z(a), text: `Zwischen ${ende ? '</' : '<'} und ${n} darf kein Leerzeichen stehen.` }); schief.add(n); i = a + sp[0].length; continue; } }
    // Ein Wert beginnt mit " und endet mit “ (oder umgekehrt): melden und wie gemeint weiterlesen, sonst verschluckt er den Rest
    for (let k; (k = /^(<[a-zA-Z][\w-]*(?:[^<>"']|"[^"<]*"|'[^'<]*')*?=\s*)(?:(["'])([^"'<>\n]*)[“”‘’«»″′](?=\s*\/?>)|[„“‚‘«][^"'<>\n]*(["'])(?=[\s/>]))/.exec(T.slice(a)));) { const p = a + k[1].length + (k[2] ? 1 + k[3].length : 0); hin.push({ zeile: z(a), text: gerade(`bei <${/^<([\w-]+)/.exec(k[1])[1].toLowerCase()}>`, T[p]) }); T = T.slice(0, p) + (k[2] ?? k[4]) + T.slice(p + 1); }
    const m = /^<(\/?)([a-zA-Z][\w-]*)((?:[^"'<>]|"[^"]*"|'[^']*')*)(>?)/.exec(T.slice(a)), krummIn = () => KRUMM.exec(T.slice(a).split('\n')[0].replace(/"[^"]*"|'[^']*'/g, ''));
    if (!m) { const k = krummIn(); if (/^<\/?[a-zA-Z]/.test(T.slice(a))) { hin.push({ zeile: z(a), text: k ? gerade('in diesem Tag', k[0]) : 'In diesem Tag stimmt etwas nicht. Fehlt ein Anführungszeichen?' }); } text('<', a); i = a + 1; continue; }
    const name = m[2].toLowerCase(), zl = z(a); i = a + m[0].length; if (!m[4]) { const q = /["']/.test(T[i] ?? ''), k = krummIn(); hin.push({ zeile: zl, text: k ? gerade(`bei <${name}>`, k[0]) : q ? `Beim Tag <${name}> fehlt ein Anführungszeichen.` : `Beim Tag <${m[1]}${name} fehlt das schließende >.` }); if (q) { const e = T.indexOf('>', i); i = e < 0 ? T.length : e + 1; } }
    if (m[1]) {
      if (OHNE_ENDE.has(name)) { hin.push({ zeile: zl, text: `<${name}> hat keinen End-Tag. </${name}> kann weg.` }); continue; }
      let k = stapel.length - 1; while (k > 0 && stapel[k].name !== name) k--; if (!k) { hin.push({ zeile: zl, text: `</${name}> gehört zu keinem geöffneten <${name}>.`, folge: name }); continue; }
      for (const x of stapel.slice(k + 1)) if (!VON_SELBST[x.name] && x.name !== 'p') hin.push({ zeile: x.zeile, text: `<${x.name}> wird nicht geschlossen, bevor </${name}> kommt.`, folge: x.name }); if (name === 'svg') svg--; stapel.length = k; continue;
    }
    const attr = {}, doppelt = []; for (const x of m[3].matchAll(/([^\s=\/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) { const n = x[1].toLowerCase(); if (n in attr) doppelt.push(n); else attr[n] = entziffere(x[2] ?? x[3] ?? x[4] ?? ''); }
    // außerhalb der geraden Anführungszeichen sind krumme und unsichtbare Zeichen immer falsch
    const aussen = m[3].replace(/"[^"]*"|'[^']*'/g, '""'), krumm = KRUMM.exec(aussen), unsichtbar = findeFremd(aussen, ['unsichtbar']), getippt = new Set();
    const alsKleiner = /[\wÄÖÜäöüß)\]]/.test(T[a - 1] ?? '') && Object.entries(attr).some(([n, w]) => !w && !OHNE_WERT.has(n) && !n.startsWith('data-'));
    if (alsKleiner) kleiner.add(`${name}|${zl}`);
    else if (krumm) hin.push({ zeile: zl, text: gerade(`bei <${name}>`, krumm[0]) });
    else if (unsichtbar) hin.push({ zeile: zl, text: `Im Tag <${name}>: ${sagFremd(unsichtbar)}` });
    else {
      for (const n of doppelt) hin.push({ zeile: zl, text: `Das Attribut ${n} steht zweimal in <${name}>.` });
      if (!svg && !name.includes('-')) for (const n of Object.keys(attr)) { const r = name === 'link' && n === 'ref' ? 'rel' : VERTIPPT[n]; if (r && !(r in attr) && (!NUR_BEI[r] || NUR_BEI[r].split(' ').includes(name))) { getippt.add(r); hin.push({ zeile: zl, text: `Bei <${name}> gibt es das Attribut ${n} nicht. Meinst du ${r}?` }); } }
      if (name === 'link' && !getippt.has('rel') && /\.css([?#]|$)/i.test(attr.href ?? '') && !/(^|\s)(stylesheet|preload|prefetch|alternate|modulepreload)(\s|$)/i.test(attr.rel ?? '')) hin.push({ zeile: zl, text: `Bei <link> fehlt rel="stylesheet". Ohne das wird ${attr.href} nicht als Stilvorlage geladen.` });
    }
    if (name === 'svg') svg++; if (!svg && !BEKANNT.has(name) && !name.includes('-')) hin.push({ zeile: zl, text: VERALTET[name] ? `<${name}> ist veraltet. Nimm ${VERALTET[name]}.` : `Den Tag <${name}> gibt es in HTML nicht.` });
    if (VON_SELBST[name]) while (VON_SELBST[name].includes(oben().name)) stapel.pop(); if (BLOCK.has(name) && oben().name === 'p') stapel.pop();
    if (attr.id) { if (ids.has(attr.id)) hin.push({ zeile: zl, text: `Die id „${attr.id}“ gibt es schon in Zeile ${ids.get(attr.id)}. Jede id darf nur einmal vorkommen.` }); else ids.set(attr.id, zl); }
    if (name === 'img' && !('alt' in attr) && !getippt.has('alt')) hin.push({ zeile: zl, text: 'Dem Bild fehlt alt mit einer Beschreibung, zum Beispiel für Blinde.' });
    const e = { name, attr, kinder: [], zeile: zl, von: a, krumm: !!krumm }; oben().kinder.push(e); if (OHNE_ENDE.has(name) || (/\/\s*$/.test(m[3]) && svg)) { if (name === 'svg') svg--; continue; }
    if (ROH.has(name) && !svg) { const r = new RegExp(`</${name}\\s*>`, 'i').exec(T.slice(i)); if (!r) { hin.push({ zeile: zl, text: `<${name}> wird nicht geschlossen.` }); e.kinder.push({ text: T.slice(i), zeile: zl }); break; } const t = T.slice(i, i + r.index); if (t) e.kinder.push({ text: name === 'script' || name === 'style' ? t : entziffere(t), zeile: z(i) }); i += r.index + r[0].length; continue; }
    stapel.push(e);
  }
  for (const x of stapel.slice(1)) if (!['html', 'body', 'p'].includes(x.name) && !VON_SELBST[x.name]) hin.push({ zeile: x.zeile, text: `<${x.name}> wird nicht geschlossen.`, folge: x.name });
  if (T.trim()) {
    const alle = finde(wurzel, '*'), da = (n) => alle.some((x) => x.name === n); if (!doctype) hin.push({ zeile: 1, text: 'Ganz oben fehlt <!DOCTYPE html>.' }); if (!da('title') || !textVon(alle.find((x) => x.name === 'title')).trim()) hin.push({ zeile: 1, text: 'Die Seite hat keinen <title>. Er steht im Reiter des Browsers.' });
    const h = alle.find((x) => x.name === 'html'); if (h && !h.attr.lang) hin.push({ zeile: h.zeile, text: 'Gib bei <html> die Sprache an: <html lang="de">.' }); const im = finde(wurzel, 'head *').filter((x) => BLOCK.has(x.name) || x.name === 'img' || x.name === 'a'); if (im.length) hin.push({ zeile: im[0].zeile, text: `<${im[0].name}> gehört in den <body>, nicht in den <head>.` });
  }
  const fertig = hin.filter((x) => !(x.folge && schief.has(x.folge))).map(({ folge, ...x }) => { const n = /^(?:Den Tag )?<([\w-]+)>/.exec(x.text)?.[1]; return kleiner.has(`${n}|${x.zeile}`) ? { ...x, text: `${x.text} Soll das ein Kleiner-Zeichen sein? Dann schreib &lt;.` } : x; });
  return { baum: wurzel, hinweise: einmal(fertig).sort((x, y) => x.zeile - y.zeile) };
}
const einmal = (l) => [...new Map(l.map((x) => [`${x.datei}|${x.zeile}|${x.text}`, x])).values()];
const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', euro: '€', copy: '©' };
const entziffere = (t) => t.replace(/&(#x?[\da-f]+|\w+);/gi, (g, n) => (n[0] === '#' ? String.fromCodePoint(Math.min(0x10ffff, /^#x/i.test(n) ? parseInt(n.slice(2), 16) : +n.slice(1)) || 65533) : ZEICHEN[n] ?? g));
export const textVon = (e) => (e?.text !== undefined ? e.text : (e?.kinder ?? []).filter((k) => !['script', 'style'].includes(k.name)).map(textVon).join(''));
/** Einfache Auswahl: Name, .klasse, #id, [attr], [attr=wert], :pseudo wird übergangen, Leerzeichen und > */
export function finde(baum, auswahl) {
  const teile = [...String(auswahl).trim().matchAll(/(>)|([^\s>\[]+(?:\[[^\]]*\])*|(?:\[[^\]]*\])+)/g)].map((m) => m[0]), l = [];
  const passtEinfach = (e, t) => { const s = t.replace(/::?[\w-]+(\([^)]*\))?/g, ''); const n = /^[\w-]+|^\*/.exec(s)?.[0]; if (n && n !== '*' && n.toLowerCase() !== e.name) return false; for (const m of s.matchAll(/([.#])([\w\u00c0-\uffff-]+)|\[\s*([\w-]+)\s*(?:([~^$*|]?=)\s*["']?([^\]"']*)["']?)?\s*\]/g)) { if (m[1] === '#' && e.attr.id !== m[2]) return false; if (m[1] === '.' && !(e.attr.class ?? '').split(/\s+/).includes(m[2])) return false; if (m[3]) { const w = e.attr[m[3].toLowerCase()]; if (w === undefined) return false; if (m[4] === '=' && w !== m[5]) return false; if (m[4] === '*=' && !w.includes(m[5])) return false; if (m[4] === '^=' && !w.startsWith(m[5])) return false; if (m[4] === '$=' && !w.endsWith(m[5])) return false; } } return true; };
  const passt = (pfad, k = teile.length - 1, p = pfad.length - 1) => { if (p < 0 || !passtEinfach(pfad[p], teile[k])) return false; if (!k) return true; if (teile[k - 1] === '>') return passt(pfad, k - 2, p - 1); for (let q = p - 1; q >= 0; q--) if (passt(pfad, k - 1, q)) return true; return false; };
  const geh = (e, pfad) => { for (const x of e.kinder ?? []) if (x.name) { const n = [...pfad, x]; if (teile.length && passt(n)) l.push(x); geh(x, n); } }; geh(baum, []); return l;
}

// ---------------------------------------------------------------- CSS
/** Regeln [{ auswahl, zeile, angaben: [{ name, wert, zeile, unklar? }], in }], Hinweise und die Zeilen, deren Werte man nicht prüfen kann (unklar) */
export function liesCss(css) {
  const quelle = String(css), regeln = [], hin = [], unklar = new Set(), leeren = (m) => m.replace(/[^\n]/g, ' '), zeileIn = (p) => quelle.slice(0, p).split('\n').length; let offen = false;
  // Kommentare leeren. Klammern in Anführungszeichen, etwa content: "{", zählen nicht als Klammern der Regel. Offene Kommentare und Texte melden
  const T = quelle.replace(/\\[^\n]|"(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\[\s\S])*'|\/\*[\s\S]*?(?:\*\/|$)|["']/g, (m, p) => {
    if (m[0] === '\\') return m;
    if (m.startsWith('/*')) { if (m.length < 4 || !m.endsWith('*/')) { offen = true; hin.push({ zeile: zeileIn(p), text: 'Der Kommentar wird nicht mit */ beendet.' }); } return leeren(m); }
    if (m.length > 1) return m.replace(/[{}]/g, '_');
    if (!/(^|\s)\/\//.test(quelle.slice(quelle.lastIndexOf('\n', p) + 1, p))) { unklar.add(zeileIn(p)); hin.push({ zeile: zeileIn(p), text: `Bei ${/^[^;}\n]*/.exec(quelle.slice(p))[0].trim().slice(0, 25)} fehlt das schließende Anführungszeichen.` }); }
    return ' ';
  }), zeileVon = (p) => T.slice(0, p).split('\n').length;
  T.replace(/url\([^)\n]*\)|"[^"\n]*"|'[^'\n]*'/g, leeren).split('\n').forEach((zl, n) => { const f = findeFremd(zl); if (f) { unklar.add(n + 1); hin.push({ zeile: n + 1, text: f.art === 'anfuehrung' ? gerade('in CSS', f.zeichen) : sagFremd(f) }); } });
  // // ist in CSS kein Kommentar: einmal eigens melden und dafür die Folgemeldungen weglassen
  for (const m of T.matchAll(/"[^"\n]*"|'[^'\n]*'|\([^)]*\)|(?<![^\s;{}])\/\//g)) if (m[0] === '//') hin.push({ zeile: zeileVon(m.index), text: 'Mit // beginnt in CSS kein Kommentar. Kommentare schreibt man so: /* … */' });
  const block = (von, bis, inn) => {
    let i = von, kaputt = false; while (i < bis) {
      // Eine } zu viel: Der Browser verwirft dann auch die Regel dahinter
      const zu = /^\s*\}/.exec(T.slice(i, bis)); if (zu) { hin.push({ zeile: zeileVon(i + zu[0].length - 1), text: 'Hier ist eine geschweifte Klammer zu viel.' }); i += zu[0].length; kaputt = true; continue; }
      const a = T.indexOf('{', i), s = T.indexOf(';', i); if (s >= 0 && s < bis && (a < 0 || s < a)) { if (!T.slice(i, s).trim() && /\}\s*$/.test(T.slice(0, i))) hin.push({ zeile: zeileVon(s), text: T.slice(s, bis).includes('{') ? 'Nach } gehört kein Semikolon, sonst überliest der Browser die nächste Regel.' : 'Nach } gehört kein Semikolon.' }); else if (!/^\s*(@|\/\/)/.test(T.slice(i, s))) hin.push({ zeile: zeileVon(i + T.slice(i).search(/\S/)), text: 'Diese Deklaration steht außerhalb der geschweiften Klammern.' }); i = s + 1; continue; }
      if (a < 0 || a >= bis) { const r = T.slice(i, bis).trim(); if (r && !r.startsWith('//')) hin.push({ zeile: zeileVon(i + T.slice(i).search(/\S/)), text: `Nach „${r.split('\n')[0].slice(0, 30)}“ fehlt eine öffnende geschweifte Klammer.` }); break; }
      let t = 1, e = a + 1; for (; e < T.length && t; e++) { if (T[e] === '{') t++; else if (T[e] === '}') t--; } const auswahl = T.slice(i, a).trim(), zl = zeileVon(i + T.slice(i, a).search(/\S/)); if (t && !offen) hin.push({ zeile: zl, text: `Bei „${auswahl.slice(0, 40)}“ fehlt die schließende geschweifte Klammer.` }); const ende = t ? T.length : e - 1;
      if (/^@(media|supports|layer|container)/.test(auswahl)) block(a + 1, ende, auswahl); else if (!/^@(keyframes|-webkit-keyframes)/.test(auswahl)) { const angaben = []; let p = a + 1, innen = T.slice(a + 1, ende);
        // Fehlt die }, zählen nur die Angaben vor dem nächsten Selektor. Verschachtelte Regeln sind erlaubt und werden übergangen
        if (t) { const k = innen.indexOf('{'); if (k >= 0) innen = innen.slice(0, innen.lastIndexOf(';', k) + 1); } else for (let vorher = ''; vorher !== innen;) { vorher = innen; innen = innen.replace(/[^;{}]*\{[^{}]*\}/g, leeren); }
        for (const stueck of innen.match(/(?:\([^)]*\)|"[^"\n]*"|'[^'\n]*'|[^;])*(?:;|$)/g).map((x) => x.replace(/;$/, ''))) { const q = stueck.trim(), zz = zeileVon(p + Math.max(0, stueck.search(/\S/))); p += stueck.length + 1; if (!q) continue; const m = /^([\w-]+)\s*:\s*([\s\S]+)$/.exec(q); if (!m) { if (!q.startsWith('//')) hin.push({ zeile: zz, text: `„${q.split('\n')[0].slice(0, 40)}“ ist keine Deklaration. Sie sieht so aus: eigenschaft: wert;` }); continue; } const ohne = /\n/.test(m[2]) && /:/.test(m[2].replace(/https?:|data:/g, '')); if (ohne) hin.push({ zeile: zz, text: `Nach „${m[1]}: ${m[2].split('\n')[0].trim()}“ fehlt ein Semikolon.` }); angaben.push({ name: m[1].toLowerCase(), wert: m[2].trim(), zeile: zz, ...(ohne ? { unklar: true } : {}) }); } if (!auswahl) hin.push({ zeile: zl, text: 'Vor der geschweiften Klammer fehlt der Selektor (für welche Elemente die Regel gilt).' }); if (!kaputt) regeln.push({ auswahl, zeile: zl, angaben, in: inn }); }
      kaputt = false;
      i = t ? T.length : e;
    }
  }; block(0, T.length, ''); return { regeln, hinweise: hin, unklar };
}
const DEUTSCH = /(^|\s)(rot|grün|gruen|blau|gelb|schwarz|weiß|weiss|grau|braun|lila|rosa|türkis|hellblau|dunkelblau|hellgrün|dunkelgrün|hellgrau|mitte|zentriert|links|rechts|fett|kursiv|keine|unterstrichen|durchgezogen|groß|klein)(\s|$)/i;
/** Warum der Browser einen Wert nicht nimmt. Jeder Rat ist mit gibt() gegengeprüft, sonst bleibt er weg */
function warumWert(gibt, name, w) {
  const geht = (v) => v !== w && gibt(name, v);
  if (/^(".*"|'.*')$/.test(w) && geht(w.slice(1, -1))) return 'Schreib den Wert ohne Anführungszeichen.';
  if (/^-?(\d+([.,]\d+)?)$/.test(w) && geht(`${w.replace(',', '.')}px`)) return `Hier fehlt die Einheit, zum Beispiel ${w.replace(',', '.')}px.`;
  const dicht = w.replace(/(\d)\s+(px|em|rem|vh|vw|pt|cm|mm|ms|s|%)(?![\w-])/g, '$1$2'), punkt = w.replace(/(\d),(\d)/g, '$1.$2');
  if (geht(dicht)) return `Zwischen Zahl und Einheit steht kein Leerzeichen: ${dicht}`;
  if (geht(punkt)) return `Kommazahlen schreibt man in CSS mit Punkt: ${punkt}`;
  if (/^([\da-f]{6}|(?=[a-f]*\d)[\da-f]{3})$/i.test(w) && geht(`#${w}`)) return 'Vor dem Farbcode fehlt das Zeichen #.';
  return DEUTSCH.test(w) ? 'CSS-Werte sind englisch, zum Beispiel red, center oder bold.' : '';
}

// ---------------------------------------------------------------- JavaScript
/** Code ohne Kommentare und mit geleertem Inhalt der Texte, gleich lang: Muster schlagen so nicht in Texten an */
export const nurCode = (js) => String(js).replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\[\s\S])*'|`(?:[^`\\]|\\[\s\S])*`|(?<=(?:^|[(,=:[!&|?{};+*%<>~^\n-]|\breturn|\btypeof)[ \t]*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/g,
  (m) => (m.startsWith('//') || m.startsWith('/*') ? m.replace(/[^\n]/g, ' ') : m[0] + m.slice(1, -1).replace(/[^\n]/g, '_') + m.at(-1)));
const SCHREIBUNG = { innerhtml: 'innerHTML', innertext: 'innerText', textcontent: 'textContent', textcontext: 'textContent', onclick: 'onclick', onclik: 'onclick', onklick: 'onclick' };
/** Fehler, bei denen JavaScript stumm bleibt: [{ zeile, text }] */
export function jsHinweise(js) {
  const C = nurCode(js), l = [], dazu = (muster, sag) => { for (const m of C.matchAll(muster)) { const text = sag(m); if (text) l.push({ zeile: C.slice(0, m.index).split('\n').length, text }); } };
  dazu(/\.(innerHtml|innerhtml|InnerHtml|InnerHTML|innertext|InnerText|textcontent|TextContent|textContext|onClick|onClik|onklick|onKlick)(?=\s*\+?=(?!=))/g, (m) => {
    const n = m[1], selbst = new RegExp(`\\.${n}\\b(?!\\s*\\+?=(?!=))|\\b${n}\\s*:`).test(C); // wird gelesen oder ist ein eigener Name: dann nichts sagen
    return selbst ? '' : `„${n}“ kennt das Element nicht. Meinst du ${SCHREIBUNG[n.toLowerCase()]}? Groß- und Kleinschreibung zählt.`;
  });
  dazu(/\b(?:if|while)\s*\(\s*[\w$ÄÖÜäöüß]+(?:\.[\w$]+|\[[^\][\n]*\])*\s*=(?![=>])\s*(?:-?\d+(?:\.\d+)?|"[^"\n]*"|'[^'\n]*'|true|false)\s*(?=\)|&&|\|\|)/g, () => 'In der Bedingung weist ein einzelnes = einen Wert zu, statt zu vergleichen. Zum Vergleichen schreibst du ===.');
  // „} while (…);“ ist nur dann richtig, wenn die } zu einem do gehört
  const nachDo = (vor) => { let p = vor.trimEnd().length - 1; if (vor[p] !== '}') return false; for (let tief = 0; p >= 0; p--) { if (vor[p] === '}') tief++; else if (vor[p] === '{' && !--tief) break; } return /\bdo\s*$/.test(vor.slice(0, p)); };
  dazu(/\b(if|for|while)\s*\((?:[^()\n]|\((?:[^()\n]|\([^()\n]*\))*\))*\)[ \t]*;\s*\{/g, (m) => (m[1] === 'while' && nachDo(C.slice(0, m.index)) ? '' : `Nach ${m[1]} (…) steht ein Semikolon. Damit ist das ${m[1]} schon zu Ende, der Block in { } gehört nicht mehr dazu.`));
  return l;
}
// Häufige Namen, für „Meinst du …?“
const NAMEN = 'getElementById querySelector querySelectorAll getElementsByClassName getElementsByTagName addEventListener removeEventListener createElement appendChild removeChild setAttribute getAttribute classList innerHTML textContent preventDefault console document window alert prompt confirm setTimeout setInterval clearInterval parseInt parseFloat Number String Math JSON localStorage Date Array Object log error warn random floor round ceil push pop shift splice slice includes indexOf join split replace toUpperCase toLowerCase toFixed toString forEach length add remove toggle contains focus'.split(' ');
const PYTHON = { True: 'true', False: 'false', None: 'null' };
const einsDaneben = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)); };
const meintest = (n) => (NAMEN.includes(n) ? null : NAMEN.find((k) => k.toLowerCase() === n.toLowerCase()) ?? (n.length > 3 ? NAMEN.find((k) => einsDaneben(k, n)) : null));
/** Deutsche Erklärung zu einer Fehlermeldung des Browsers, '' wenn keine sicher passt. zeile: die Codezeile des Fehlers */
export function erklaereJs(meldung, zeile = '') {
  const t = String(meldung); let m;
  if (/^SyntaxError/.test(t)) return erklaereSatzbau(t, zeile);
  if ((m = /^ReferenceError: (.+) is not defined/.exec(t))) { const n = m[1], k = meintest(n); return PYTHON[n] ? `In JavaScript heißt es ${PYTHON[n]}, klein geschrieben.` : `„${n}“ kennt JavaScript nicht. ${k ? `Meinst du ${k}?` : 'Prüfe die Schreibweise, auch Groß- und Kleinschreibung, und ob es vor dieser Zeile angelegt ist.'}`; }
  if ((m = /Cannot (?:read|set) properties of (null|undefined) \((?:reading|setting) '(.+)'\)/.exec(t))) { const was = /^\d+$/.test(m[2]) ? `[${m[2]}]` : `.${m[2]}`; return m[1] === 'null' ? `Vor ${was} steht null, also nichts. Oft findet getElementById oder querySelector das Element nicht: Stimmt die id oder der Selektor, und steht das <script> unter dem Element?` : `Vor ${was} steht undefined: Diesen Wert gibt es nicht, zum Beispiel einen Platz hinter dem Ende einer Liste.`; }
  if ((m = /^TypeError: (.+) is not a function$/.exec(t))) { const n = m[1], kurz = n.split('.').at(-1), k = meintest(kurz); return k ? `„${kurz}“ gibt es nicht. Meinst du ${k}? Groß- und Kleinschreibung zählt.` : NAMEN.includes(kurz) && n.includes('.') ? `Das, was vor .${kurz} steht, kennt ${kurz} nicht. Prüfe, was darin gespeichert ist.` : `„${n}“ ist keine Funktion. Prüfe die Schreibweise, Groß- und Kleinschreibung zählt.`; }
  if (/Assignment to constant variable/.test(t)) return 'Was mit const angelegt ist, bekommt keinen neuen Wert. Soll es sich ändern, nimm let.';
  if ((m = /Cannot access '(.+)' before initialization/.exec(t))) return `„${m[1]}“ wird benutzt, bevor die Zeile mit let oder const drankommt. Leg es weiter oben an.`;
  if (/Maximum call stack size/.test(t)) return 'Eine Funktion ruft sich immer wieder selbst auf. Prüfe, wann sie damit aufhört.';
  if ((m = /^TypeError: (.+?) is not iterable/.exec(t))) return `„${m[1]}“ ist keine Liste, man kann es nicht der Reihe nach durchgehen.`;
  return '';
}
function erklaereSatzbau(t, zeile) {
  if (/JSON/.test(t)) return 'Der Text ist kein gültiges JSON. Namen und Texte stehen in doppelten Anführungszeichen, und nach dem letzten Eintrag kommt kein Komma.';
  if (/is not a valid selector/.test(t)) return 'So darf ein Selektor nicht aussehen. Beispiele: "#name", ".klasse", "p".';
  if (/has already been declared/.test(t)) return `„${/'(.+)'/.exec(t)?.[1] ?? 'Der Name'}“ ist schon angelegt. Beim zweiten Mal gehört kein let oder const davor.`;
  const C = nurCode(zeile), f = findeFremd(C, /Invalid or unexpected/.test(t) ? undefined : ['anfuehrung', 'satz']);
  if (f) return sagFremd(f);
  if (/^\s*def\s/.test(C)) return 'def ist Python. In JavaScript heißt es function name() { … }.';
  if (/^\s*elif\b/.test(C)) return 'elif ist Python. In JavaScript heißt es else if.';
  if (/^\s*(if|while|for|else|function)\b.*:\s*$/.test(C.replace(/\/\/.*/, ''))) return 'Der Doppelpunkt ist Python. In JavaScript steht die Bedingung in Klammern und der Block in { }.';
  if (/^\s*(\}\s*)?(else\s+)?(if|while)\s+[^(\s]/.test(C)) return 'Die Bedingung gehört in Klammern: if (…) { … }';
  if (/\b(let|const|var)\s+[\wÄÖÜäöüß$]+\s*=\s*-?\d+,\d+/.test(C)) return 'Kommazahlen schreibt man mit Punkt: 1.5 statt 1,5.';
  if (/\bif\b.*\s(and|or|not)\s/.test(C)) return 'In JavaScript heißt und &&, oder heißt ||, nicht heißt !.';
  if (/missing \) after argument list/.test(t)) return 'In einem Aufruf fehlt die schließende Klammer ). Oder davor fehlt etwas: ein Komma, ein + oder ein Anführungszeichen.';
  if (/Unexpected end of input/.test(t)) return 'Der Code hört zu früh auf: Es fehlt eine schließende } oder ).';
  if (/Invalid or unexpected token|Unterminated/.test(t)) return 'Ein Anführungszeichen wird nicht geschlossen, oder hier steht ein Zeichen, das JavaScript nicht kennt.';
  if (/Cannot use import statement|Unexpected token 'export'/.test(t)) return 'import und export gehen in der Vorschau nicht. Binde die Datei mit <script src="…"></script> ein.';
  if (/Unexpected token 'else'/.test(t)) return 'Vor diesem else fehlt der passende if-Block. Steht hinter if (…) ein Semikolon, oder fehlt eine }?';
  if (/Unexpected token '\}'/.test(t)) return 'Eine } ist zu viel, oder davor ist etwas nicht fertig.';
  if (/Unexpected (identifier|number|string|template string|strict mode reserved word|reserved word)/.test(t)) return 'Zwischen zwei Teilen fehlt etwas, zum Beispiel ein Komma, ein + oder ein Semikolon. Oder ein Wort davor ist falsch geschrieben.';
  if (/missing \} after property list/.test(t)) return 'Im Objekt fehlt ein Komma oder die }.';
  if (/missing \] after element list/.test(t)) return 'In der Liste fehlt ein Komma oder die ].';
  if (/Illegal return statement/.test(t)) return 'return darf nur in einer Funktion stehen. Vielleicht ist davor eine } zu viel.';
  if (/Illegal (break|continue)/.test(t)) return 'break und continue gehören in eine Schleife.';
  if (/Missing initializer in const/.test(t)) return 'const braucht sofort einen Wert: const name = …;';
  if (/Invalid left-hand side in assignment/.test(t)) return 'Links vom = muss eine Variable stehen. Zum Vergleichen schreibst du ===.';
  if (/Missing catch or finally/.test(t)) return 'Nach try { } muss catch oder finally kommen.';
  const m = /Unexpected token '(.+)'/.exec(t);
  if (m) return `Mit „${m[1]}“ rechnet JavaScript hier nicht. Schau auch kurz davor: Fehlt eine Klammer, ein Komma oder ein Rechenzeichen?`;
  return '';
}

// ---------------------------------------------------------------- Vorschau
const lokal = (d, von, ziel) => { const z = String(ziel ?? '').split(/[?#]/)[0]; if (!z || /^[a-z][\w+.-]*:|^\/\//i.test(z)) return null; const teile = [...von.split('/').slice(0, -1)]; for (const t of decodeURI0(z.replace(/^\//, '')).split('/')) { if (t === '..') teile.pop(); else if (t !== '.') teile.push(t); } return teile.join('/'); }, decodeURI0 = (t) => { try { return decodeURI(t); } catch { return t; } };
const alsUrl = (d, n) => (d[n] === undefined ? null : /^data:/.test(d[n]) ? d[n] : endung(n) === 'svg' ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d[n]) : null), attrWert = (a, n) => { const m = new RegExp(`(?:^|\\s)${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(a); return m ? m[1] ?? m[2] ?? m[3] : null; };
const cssMitBildern = (d, n, css) => css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (g, _q, u) => { const x = alsUrl(d, lokal(d, n, u)); return x ? `url("${x}")` : g; }).replace(/<\/style/gi, '<\\/style');
/** Alles in ein Dokument für den Rahmen. helfer kommt ganz an den Anfang und hat keine Zeilenumbrüche.
    wo(zeile) übersetzt eine Zeile des fertigen Dokuments zurück in Datei und Zeile. fehlt: Dateien, die es nicht gibt. */
export function baueSeite(d, seite, helfer = '') {
  const stuecke = [], fehlt = [], spaet = [], T = d[seite] ?? ''; let i = 0; const nimm = (t, datei, zeile) => { if (t) stuecke.push({ t, datei, zeile }); }, vor = (p) => T.slice(0, p).split('\n').length, such = (ziel) => { const n = lokal(d, seite, ziel); if (n !== null && d[n] === undefined) fehlt.push({ datei: n, zeile: vor(i) }); return n !== null && d[n] !== undefined ? n : null; };
  const re = /<!--[\s\S]*?(?:-->|$)|<link\b((?:[^"'>]|"[^"]*"|'[^']*')*)>|<script\b((?:[^"'>]|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\s*>|<style\b[^>]*>([\s\S]*?)<\/style\s*>|<(img|source|video|audio|input)\b((?:[^"'>]|"[^"]*"|'[^']*')*)>/gi;
  for (const m of T.matchAll(re)) {
    nimm(T.slice(i, m.index), seite, vor(i)); i = m.index; let t = m[0], fertig = false;
    if (m[1] !== undefined && /stylesheet/i.test(attrWert(m[1], 'rel') ?? '')) { const n = such(attrWert(m[1], 'href')); if (n) { nimm('<style>'); nimm(cssMitBildern(d, n, d[n]) + '\n', n, 1); nimm('</style>'); fertig = true; } }
    else if (m[2] !== undefined && attrWert(m[2], 'src') !== null) { const n = such(attrWert(m[2], 'src')); if (n) { const s = [['<script>'], [d[n].replace(/<\/script/gi, '<\\/script') + '\n', n, 1], ['</script>']]; if (/\b(defer|type\s*=\s*["']?module)/i.test(m[2])) spaet.push(...s); else for (const x of s) nimm(...x); fertig = true; } }
    else if (m[4] !== undefined) t = m[0].replace(m[4], () => cssMitBildern(d, seite, m[4]));
    else if (m[5]) t = m[0].replace(/(\s(?:src|poster)\s*=\s*)("[^"]*"|'[^']*'|[^\s"'>]+)/gi, (g, v, w) => { const u = w.replace(/^["']|["']$/g, ''), n = such(u), x = n && alsUrl(d, n); return x ? `${v}"${x}"` : g; });
    if (!fertig) nimm(t, seite, vor(i)); i = m.index + m[0].length;
  }
  nimm(T.slice(i), seite, vor(i)); if (spaet.length) { const l = stuecke.at(-1), p = l ? l.t.search(/<\/body\s*>/i) : -1; if (p >= 0) { const r = l.t.slice(p), z = l.zeile + l.t.slice(0, p).split('\n').length - 1; l.t = l.t.slice(0, p); for (const x of spaet) nimm(...x); nimm(r, seite, z); } else for (const x of spaet) nimm(...x); }
  const mitText = stuecke.map((x) => x.t).join(''), dt = /^\s*<!doctype[^>]*>/i.exec(mitText), html = (dt?.[0] ?? '') + helfer + mitText.slice(dt?.[0].length ?? 0); let z = 1; const karte = stuecke.map((x) => { const k = { ...x, ab: z }; z += x.t.split('\n').length - 1; k.bis = z; return k; });
  return { html, fehlt, wo: (zl) => { const k = karte.filter((x) => x.datei && zl >= x.ab && zl <= x.bis).map((x) => [x.t.split('\n')[zl - x.ab].trim().length, x]).sort((a, b) => b[0] - a[0])[0]?.[1]; return k ? { datei: k.datei, zeile: Math.min(k.zeile + zl - k.ab, d[k.datei].trimEnd().split('\n').length) } : null; } };
}
/** Alle Hinweise einer Sammlung: [{ datei, zeile, text }]. gibt(name, wert) und gibt.auswahl(selektor) prüfen CSS im Browser, sonst entfällt das. */
export function hinweise(d, gibt = null) {
  const l = [], setztSrc = Object.values(d).some((t) => /\.src\s*=(?!=)|setAttribute\(\s*['"]src['"]/.test(t)); for (const n of Object.keys(d)) {
    if (istSeite(n) && d[n].trim()) {
      const { baum, hinweise: h } = zerlege(d[n]), kaputt = /[<>\n„“”‚‘’«»]/; // solche „Dateinamen“ stammen aus einem Tippfehler, der schon gemeldet ist
      l.push(...h.map((x) => ({ datei: n, ...x }))); l.push(...baueSeite(d, n).fehlt.filter((x) => !kaputt.test(x.datei)).map((x) => ({ datei: n, zeile: x.zeile, text: `Die Datei ${x.datei} gibt es nicht.` })));
      for (const a of finde(baum, 'a[href]')) { if (kaputt.test(a.attr.href)) continue; const z = lokal(d, n, a.attr.href); if (z && d[z] === undefined) l.push({ datei: n, zeile: a.zeile, text: `Der Link führt zu ${z}. Diese Datei gibt es nicht.` }); }
      // ohne id und class kann auch kein Programm das Bild gezielt füllen
      if (!setztSrc) for (const e of finde(baum, 'img')) if (!e.krumm && !Object.keys(e.attr).some((k) => ['src', 'srcset', 'id', 'class'].includes(k) || VERTIPPT[k] === 'src' || VERTIPPT[k] === 'class')) l.push({ datei: n, zeile: e.zeile, text: 'Dem Bild fehlt src mit dem Dateinamen: <img src="…" alt="…">' });
      for (const s of finde(baum, 'script')) if (!s.attr.src && !/json|template/i.test(s.attr.type ?? '') && s.kinder[0]) l.push(...jsHinweise(s.kinder[0].text).map((x) => ({ datei: n, zeile: s.kinder[0].zeile + x.zeile - 1, text: x.text })));
    }
    if (endung(n) === 'js') l.push(...jsHinweise(d[n]).map((x) => ({ datei: n, ...x })));
    if (endung(n) === 'css') { const c = liesCss(d[n]); l.push(...c.hinweise.map((x) => ({ datei: n, ...x }))); if (gibt) for (const r of c.regeln) if (!r.auswahl.startsWith('@')) { if (gibt.auswahl && r.auswahl && !c.unklar.has(r.zeile) && !/\/\/|:-/.test(r.auswahl) && !gibt.auswahl(r.auswahl)) l.push({ datei: n, zeile: r.zeile, text: `Den Selektor „${r.auswahl.slice(0, 40)}“ versteht der Browser nicht. Die Regel wirkt deshalb nicht.` }); for (const a of r.angaben) { if (a.unklar || c.unklar.has(a.zeile) || a.name.startsWith('--') || /var\(/.test(a.wert) || /^-(webkit|moz|ms)-/.test(a.name)) continue; const w = a.wert.replace(/\s*!important\s*$/i, ''); if (!gibt(a.name, 'inherit')) l.push({ datei: n, zeile: a.zeile, text: `Die Eigenschaft ${a.name} gibt es in CSS nicht.` }); else if (!gibt(a.name, w)) l.push({ datei: n, zeile: a.zeile, text: `Der Wert „${w.slice(0, 40)}“ passt nicht zu ${a.name}. ${warumWert(gibt, a.name, w)}`.trim() }); } } }
  } return einmal(l);
}
/** Die Vorschau antwortet nicht mehr. fort: Ihr Programm hat die Seite verlassen. Auch ein offenes Fenster von alert, prompt oder confirm
    hält sie an, und davon erfährt das Labor erst danach */
export const haengtText = (d, fort = false) => (fort ? 'Dein Programm hat die Vorschau an eine andere Adresse geschickt, zum Beispiel mit location.href. Das geht hier nicht: Verbinde deine Seiten mit Links, also <a href="…">.'
  : Object.values(d).some((t) => /\b(alert|prompt|confirm)\s*\(/.test(t))
  ? 'Die Seite antwortet gerade nicht. Wartet ein Fenster (alert, prompt, confirm) auf dich? Dann antworte dort. Sonst läuft vielleicht eine Schleife ohne Ende.'
  : 'Die Seite reagiert nicht, vielleicht eine Schleife ohne Ende. Prüfe die Bedingung deiner Schleife.');
/** Was die Vorschau aus dem Internet nicht lädt. Kein Fehler im Quelltext, darum getrennt von hinweise(). */
export function nichtGezeigt(d) {
  const l = [], fremd = (u) => /^\s*(https?:)?\/\//i.test(u ?? ''), bild = 'Bilder aus dem Internet zeigt die Vorschau nicht. Füge das Bild über „Datei“ und „Bild hinzufügen“ ein.', andere = 'Dateien aus dem Internet lädt die Vorschau nicht.';
  for (const [n, t] of Object.entries(d)) {
    if (istSeite(n)) { const { baum } = zerlege(t); for (const [auswahl, attr, text] of [['img', 'src', bild], ['video', 'poster', bild], ['video', 'src', andere], ['audio', 'src', andere], ['source', 'src', andere], ['script', 'src', andere], ['link[rel=stylesheet]', 'href', andere]]) for (const e of finde(baum, auswahl)) if (fremd(e.attr[attr])) l.push({ datei: n, zeile: e.zeile, text }); }
    if (endung(n) === 'css') for (const m of t.matchAll(/(@import\s+(?:url\()?|url\()\s*["']?\s*(?:https?:)?\/\//gi)) l.push({ datei: n, zeile: t.slice(0, m.index).split('\n').length, text: m[1][0] === '@' ? andere : bild });
  }
  return einmal(l);
}

// ---------------------------------------------------------------- Prüfen
const teile = (t) => String(t).split('\n').flatMap((z) => z.split(/,(?![^\[]*\])/)).map((x) => x.trim()).filter(Boolean);
export function pruefe(s, spec) {
  const d = s.dateien ?? {}, out = [], ja = (ok, g, b) => out.push({ ok: !!ok, text: ok ? g : b }), seite = spec.seite ?? hauptseite(d); if (!seite || d[seite] === undefined) return [{ ok: false, text: spec.seite ? `Die Seite ${spec.seite} fehlt noch.` : 'Es gibt noch keine HTML-Datei.' }];
  const { baum, hinweise: hin } = zerlege(d[seite]), regeln = [...finde(baum, 'link[rel=stylesheet]').map((x) => lokal(d, seite, x.attr.href)).filter((n) => d[n]).flatMap((n) => liesCss(d[n]).regeln), ...finde(baum, 'style').flatMap((x) => liesCss(x.kinder[0]?.text ?? '').regeln)], ohne = spec.seite ? ` in ${seite}` : '';
  for (const n of spec.datei ? teile(spec.datei) : []) ja(d[n]?.trim(), `Die Datei ${n} ist da.`, `Die Datei ${n} fehlt noch oder ist leer.`);
  for (const x of spec.elemente ? teile(spec.elemente) : []) { const m = /^(\d+)\s*(?:x|×|mal)?\s+(.+)$/.exec(x), n = m ? +m[1] : 1, a = m ? m[2] : x, l = finde(baum, a).filter((e) => OHNE_ENDE.has(e.name) || textVon(e).trim() || finde({ kinder: [e] }, '*').length > 1 || ['script', 'textarea', 'canvas', 'iframe'].includes(e.name)); ja(l.length >= n, n > 1 ? `${n}-mal ${a} ist da${ohne}.` : `${a} ist da${ohne}.`, n > 1 ? `Du brauchst ${n}-mal ${a}${ohne}, bisher sind es ${l.length}.` : `Es fehlt noch: ${a}${ohne}.`); }
  if (spec.titel) ja(textVon(finde(baum, 'title')[0]).trim() && (spec.titel === 'ja' || textVon(finde(baum, 'title')[0]).includes(spec.titel)), 'Die Seite hat einen Titel.', 'Der Titel der Seite fehlt oder ist ein anderer.');
  for (const t of spec.text ? teile(spec.text) : []) ja(textVon(baum).replace(/\s+/g, ' ').toLowerCase().includes(t.toLowerCase()), `Der Text „${t}“ kommt vor.`, `Der Text „${t}“ fehlt noch.`);
  for (const x of spec.verweis ? teile(spec.verweis) : []) ja(finde(baum, 'a[href]').some((a) => a.attr.href === x || a.attr.href.replace(/^\.\//, '').split('#')[0] === x), `Es gibt einen Link zu ${x}.`, `Es fehlt noch ein Link zu ${x}.`);
  for (const x of spec.stil ? String(spec.stil).split('\n').map((y) => y.trim()).filter(Boolean) : []) { const m = /^(.+?)\s+([\w-]+)(?:\s*=\s*(.+))?$/.exec(x); if (!m) continue; const [, a, e, w] = m, trifft = (r) => r.auswahl.split(',').some((q) => q.trim().replace(/\s+/g, ' ').toLowerCase() === a.toLowerCase()), eng = (v) => v.toLowerCase().replace(/\s+/g, ' ').trim(), l = regeln.filter(trifft).flatMap((r) => r.angaben).filter((q) => q.name === e || (q.name.startsWith(e + '-')) || (e.startsWith(q.name + '-'))); ja(l.some((q) => !w || eng(q.wert) === eng(w)), `Für ${a} ist ${e} festgelegt.`, w && l.length ? `Bei ${a} soll ${e} den Wert ${w} haben.` : `Leg für ${a} die Eigenschaft ${e} fest.`); }
  const js = Object.keys(d).filter((n) => endung(n) === 'js').map((n) => d[n]).join('\n') + finde(baum, 'script').map((x) => x.kinder[0]?.text ?? '').join('\n'); for (const x of spec.skript ? teile(spec.skript) : []) ja(js.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '').includes(x), `Dein Programm benutzt ${x}.`, `Im Programm fehlt noch ${x}.`);
  if (spec.fehlerfrei) { const l = [...hin, ...hinweise(d).filter((x) => x.datei !== seite)]; ja(!l.length, 'Der Quelltext ist fehlerfrei.', `Es gibt noch ${l.length === 1 ? 'einen Hinweis' : l.length + ' Hinweise'} zum Quelltext, der erste in Zeile ${l[0]?.zeile}: ${l[0]?.text}`); }
  return out;
}
