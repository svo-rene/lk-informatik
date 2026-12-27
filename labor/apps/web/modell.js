// Webseiten ohne Oberfläche: HTML zerlegen, Hinweise finden, CSS lesen, Dateien zu einer Seite zusammensetzen, Aufgaben prüfen.
export const leer = () => ({ dateien: { 'index.html': '', 'style.css': '', 'script.js': '' }, offen: 'index.html' });
export const VORLAGE = '<!DOCTYPE html>\n<html lang="de">\n<head>\n  <meta charset="utf-8">\n  <title>Meine Seite</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Meine Seite</h1>\n  <p>Hallo!</p>\n  <script src="script.js"></script>\n</body>\n</html>\n';
export const endung = (n) => n.split('.').pop().toLowerCase();
export const istBild = (n) => /^(png|jpe?g|gif|webp|svg)$/.test(endung(n)), istSeite = (n) => /^html?$/.test(endung(n));
export const hauptseite = (d) => ['index.html', 'index.htm'].find((n) => n in d) ?? Object.keys(d).find(istSeite) ?? null;
const OHNE_ENDE = new Set('area base br col embed hr img input link meta source track wbr'.split(' ')), ROH = new Set(['script', 'style', 'textarea', 'title']), VON_SELBST = { li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], option: ['option'], thead: ['tr', 'td', 'th'], tbody: ['thead', 'tr', 'td', 'th'], tfoot: ['tbody', 'tr', 'td', 'th'] };
const BEKANNT = new Set(('a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li link main map mark math menu meta meter nav noscript object ol optgroup option output p picture pre progress q rp rt ruby s samp script search section select slot small source span strong style sub summary sup svg table tbody td template textarea tfoot th thead time title tr track u ul var video wbr').split(' '));
const VERALTET = { center: 'CSS mit text-align: center', font: 'CSS mit color, font-size und font-family', big: 'CSS mit font-size', strike: 's oder del', marquee: 'CSS', tt: 'code', frame: 'eigene Seiten', frameset: 'eigene Seiten' }, BLOCK = new Set('address article aside blockquote details div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p pre section table ul'.split(' '));

/** Baum: { name, attr: {}, kinder: [], text?, zeile, von } und Hinweise [{ zeile, text }] */
export function zerlege(html) {
  const wurzel = { name: '#', attr: {}, kinder: [], zeile: 1 }, stapel = [wurzel], hin = [], T = String(html); let i = 0, zeile = 1, zi = 0; const z = (p) => { for (; zi < p; zi++) if (T[zi] === '\n') zeile++; return zeile; };
  const oben = () => stapel.at(-1), text = (t, p) => { if (t) oben().kinder.push({ text: entziffere(t), zeile: z(p) }); }, ids = new Map(); let svg = 0, doctype = false;
  while (i < T.length) {
    const a = T.indexOf('<', i); if (a < 0) { text(T.slice(i), i); break; } if (a > i) text(T.slice(i, a), i);
    if (T.startsWith('<!--', a)) { const e = T.indexOf('-->', a + 4); if (e < 0) { hin.push({ zeile: z(a), text: 'Der Kommentar wird nicht mit --> beendet.' }); break; } i = e + 3; continue; }
    if (/^<!/.test(T.slice(a, a + 2))) { doctype ||= /^<!doctype html\s*>/i.test(T.slice(a)); const e = T.indexOf('>', a); i = e < 0 ? T.length : e + 1; continue; }
    const m = /^<(\/?)([a-zA-Z][\w-]*)((?:[^"'<>]|"[^"]*"|'[^']*')*)(>?)/.exec(T.slice(a)); if (!m) { if (/^<\/?[a-zA-Z]/.test(T.slice(a))) { hin.push({ zeile: z(a), text: 'In diesem Tag stimmt etwas nicht. Fehlt ein Anführungszeichen?' }); } text('<', a); i = a + 1; continue; }
    const name = m[2].toLowerCase(), zl = z(a); i = a + m[0].length; if (!m[4]) { const q = /["']/.test(T[i] ?? ''); hin.push({ zeile: zl, text: q ? `Beim Tag <${name}> fehlt ein Anführungszeichen.` : `Beim Tag <${m[1]}${name} fehlt das schließende >.` }); if (q) { const e = T.indexOf('>', i); i = e < 0 ? T.length : e + 1; } }
    if (m[1]) {
      if (OHNE_ENDE.has(name)) { hin.push({ zeile: zl, text: `<${name}> hat keinen End-Tag. </${name}> kann weg.` }); continue; }
      let k = stapel.length - 1; while (k > 0 && stapel[k].name !== name) k--; if (!k) { hin.push({ zeile: zl, text: `</${name}> gehört zu keinem geöffneten <${name}>.` }); continue; }
      for (const x of stapel.slice(k + 1)) if (!VON_SELBST[x.name] && x.name !== 'p') hin.push({ zeile: x.zeile, text: `<${x.name}> wird nicht geschlossen, bevor </${name}> kommt.` }); if (name === 'svg') svg--; stapel.length = k; continue;
    }
    const attr = {}; for (const x of m[3].matchAll(/([^\s=\/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) { const n = x[1].toLowerCase(); if (n in attr) hin.push({ zeile: zl, text: `Das Attribut ${n} steht zweimal in <${name}>.` }); else attr[n] = entziffere(x[2] ?? x[3] ?? x[4] ?? ''); }
    if (name === 'svg') svg++; if (!svg && !BEKANNT.has(name) && !name.includes('-')) hin.push({ zeile: zl, text: VERALTET[name] ? `<${name}> ist veraltet. Nimm ${VERALTET[name]}.` : `Den Tag <${name}> gibt es in HTML nicht.` });
    if (VON_SELBST[name]) while (VON_SELBST[name].includes(oben().name)) stapel.pop(); if (BLOCK.has(name) && oben().name === 'p') stapel.pop();
    if (attr.id) { if (ids.has(attr.id)) hin.push({ zeile: zl, text: `Die id „${attr.id}“ gibt es schon in Zeile ${ids.get(attr.id)}. Jede id darf nur einmal vorkommen.` }); else ids.set(attr.id, zl); }
    if (name === 'img' && !('alt' in attr)) hin.push({ zeile: zl, text: 'Dem Bild fehlt alt mit einer Beschreibung, zum Beispiel für Blinde.' });
    const e = { name, attr, kinder: [], zeile: zl, von: a }; oben().kinder.push(e); if (OHNE_ENDE.has(name) || (/\/\s*$/.test(m[3]) && svg)) { if (name === 'svg') svg--; continue; }
    if (ROH.has(name) && !svg) { const r = new RegExp(`</${name}\\s*>`, 'i').exec(T.slice(i)); if (!r) { hin.push({ zeile: zl, text: `<${name}> wird nicht geschlossen.` }); e.kinder.push({ text: T.slice(i), zeile: zl }); break; } const t = T.slice(i, i + r.index); if (t) e.kinder.push({ text: name === 'script' || name === 'style' ? t : entziffere(t), zeile: z(i) }); i += r.index + r[0].length; continue; }
    stapel.push(e);
  }
  for (const x of stapel.slice(1)) if (!['html', 'body', 'p'].includes(x.name) && !VON_SELBST[x.name]) hin.push({ zeile: x.zeile, text: `<${x.name}> wird nicht geschlossen.` });
  if (T.trim()) {
    const alle = finde(wurzel, '*'), da = (n) => alle.some((x) => x.name === n); if (!doctype) hin.push({ zeile: 1, text: 'Ganz oben fehlt <!DOCTYPE html>.' }); if (!da('title') || !textVon(alle.find((x) => x.name === 'title')).trim()) hin.push({ zeile: 1, text: 'Die Seite hat keinen <title>. Er steht im Reiter des Browsers.' });
    const h = alle.find((x) => x.name === 'html'); if (h && !h.attr.lang) hin.push({ zeile: h.zeile, text: 'Gib bei <html> die Sprache an: <html lang="de">.' }); const im = finde(wurzel, 'head *').filter((x) => BLOCK.has(x.name) || x.name === 'img' || x.name === 'a'); if (im.length) hin.push({ zeile: im[0].zeile, text: `<${im[0].name}> gehört in den <body>, nicht in den <head>.` });
  }
  return { baum: wurzel, hinweise: hin.sort((x, y) => x.zeile - y.zeile) };
}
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
/** Regeln [{ auswahl, zeile, angaben: [{ name, wert, zeile }], in }] und Hinweise */
export function liesCss(css) {
  const T = String(css).replace(/\/\*[\s\S]*?(\*\/|$)/g, (m) => m.replace(/[^\n]/g, ' ')), regeln = [], hin = [], zeileVon = (p) => T.slice(0, p).split('\n').length;
  const block = (von, bis, inn) => {
    let i = von; while (i < bis) {
      const a = T.indexOf('{', i), s = T.indexOf(';', i); if (s >= 0 && s < bis && (a < 0 || s < a)) { if (!/^\s*@/.test(T.slice(i, s))) hin.push({ zeile: zeileVon(i + T.slice(i).search(/\S/)), text: 'Diese Angabe steht außerhalb der geschweiften Klammern.' }); i = s + 1; continue; }
      if (a < 0 || a >= bis) { const r = T.slice(i, bis).trim(); if (r && r !== '}') hin.push({ zeile: zeileVon(i + T.slice(i).search(/\S/)), text: `Nach „${r.split('\n')[0].slice(0, 30)}“ fehlt eine öffnende geschweifte Klammer.` }); else if (r) hin.push({ zeile: zeileVon(i), text: 'Hier ist eine geschweifte Klammer zu viel.' }); break; }
      let t = 1, e = a + 1; for (; e < T.length && t; e++) { if (T[e] === '{') t++; else if (T[e] === '}') t--; } const auswahl = T.slice(i, a).trim(), zl = zeileVon(i + T.slice(i, a).search(/\S/)); if (t) hin.push({ zeile: zl, text: `Bei „${auswahl.slice(0, 40)}“ fehlt die schließende geschweifte Klammer.` }); const ende = t ? T.length : e - 1;
      if (/^@(media|supports|layer|container)/.test(auswahl)) block(a + 1, ende, auswahl); else if (!/^@(keyframes|-webkit-keyframes)/.test(auswahl)) { const angaben = []; let p = a + 1; for (const stueck of T.slice(a + 1, ende).match(/(?:\([^)]*\)|"[^"\n]*"|'[^'\n]*'|[^;])*(?:;|$)/g).map((x) => x.replace(/;$/, ''))) { const q = stueck.trim(), zz = zeileVon(p + Math.max(0, stueck.search(/\S/))); p += stueck.length + 1; if (!q) continue; const m = /^([\w-]+)\s*:\s*([\s\S]+)$/.exec(q); if (!m) { hin.push({ zeile: zz, text: `„${q.split('\n')[0].slice(0, 40)}“ ist keine Angabe. Sie sieht so aus: eigenschaft: wert;` }); continue; } if (/\n/.test(m[2]) && /:/.test(m[2].replace(/https?:|data:/g, ''))) hin.push({ zeile: zz, text: `Nach „${m[1]}: ${m[2].split('\n')[0].trim()}“ fehlt ein Semikolon.` }); angaben.push({ name: m[1].toLowerCase(), wert: m[2].trim(), zeile: zz }); } if (!auswahl) hin.push({ zeile: zl, text: 'Vor der geschweiften Klammer fehlt, für welche Elemente die Regel gilt.' }); regeln.push({ auswahl, zeile: zl, angaben, in: inn }); }
      i = t ? T.length : e;
    }
  }; block(0, T.length, ''); return { regeln, hinweise: hin };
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
  return { html, fehlt, wo: (zl) => { const k = karte.filter((x) => x.datei && zl >= x.ab && zl <= x.bis).map((x) => [x.t.split('\n')[zl - x.ab].trim().length, x]).sort((a, b) => b[0] - a[0])[0]?.[1]; return k ? { datei: k.datei, zeile: k.zeile + zl - k.ab } : null; } };
}
/** Alle Hinweise einer Sammlung: [{ datei, zeile, text }]. gibt(name, wert) prüft CSS im Browser, sonst entfällt das. */
export function hinweise(d, gibt = null) {
  const l = []; for (const n of Object.keys(d)) {
    if (istSeite(n) && d[n].trim()) { l.push(...zerlege(d[n]).hinweise.map((x) => ({ datei: n, ...x }))); l.push(...baueSeite(d, n).fehlt.map((x) => ({ datei: n, zeile: x.zeile, text: `Die Datei ${x.datei} gibt es nicht.` }))); for (const a of finde(zerlege(d[n]).baum, 'a[href]')) { const z = lokal(d, n, a.attr.href); if (z && d[z] === undefined) l.push({ datei: n, zeile: a.zeile, text: `Der Link führt zu ${z}. Diese Datei gibt es nicht.` }); } }
    if (endung(n) === 'css') { const c = liesCss(d[n]); l.push(...c.hinweise.map((x) => ({ datei: n, ...x }))); if (gibt) for (const r of c.regeln) if (!r.auswahl.startsWith('@')) for (const a of r.angaben) { if (a.name.startsWith('--') || /var\(/.test(a.wert) || /^-(webkit|moz|ms)-/.test(a.name)) continue; const w = a.wert.replace(/\s*!important\s*$/i, ''); if (!gibt(a.name, 'inherit')) l.push({ datei: n, zeile: a.zeile, text: `Die Eigenschaft ${a.name} gibt es in CSS nicht.` }); else if (!gibt(a.name, w)) l.push({ datei: n, zeile: a.zeile, text: `Der Wert „${w.slice(0, 40)}“ passt nicht zu ${a.name}.` }); } }
  } return l;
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
  for (const x of spec.verweis ? teile(spec.verweis) : []) ja(finde(baum, 'a[href]').some((a) => a.attr.href.split('#')[0] === x || a.attr.href === x), `Es gibt einen Link zu ${x}.`, `Es fehlt noch ein Link zu ${x}.`);
  for (const x of spec.stil ? String(spec.stil).split('\n').map((y) => y.trim()).filter(Boolean) : []) { const m = /^(.+?)\s+([\w-]+)(?:\s*=\s*(.+))?$/.exec(x); if (!m) continue; const [, a, e, w] = m, trifft = (r) => r.auswahl.split(',').some((q) => q.trim().replace(/\s+/g, ' ').toLowerCase() === a.toLowerCase()), eng = (v) => v.toLowerCase().replace(/\s+/g, ' ').trim(), l = regeln.filter(trifft).flatMap((r) => r.angaben).filter((q) => q.name === e || (q.name.startsWith(e + '-')) || (e.startsWith(q.name + '-'))); ja(l.some((q) => !w || eng(q.wert) === eng(w)), `Für ${a} ist ${e} festgelegt.`, w && l.length ? `Bei ${a} soll ${e} den Wert ${w} haben.` : `Leg für ${a} die Eigenschaft ${e} fest.`); }
  const js = Object.keys(d).filter((n) => endung(n) === 'js').map((n) => d[n]).join('\n') + finde(baum, 'script').map((x) => x.kinder[0]?.text ?? '').join('\n'); for (const x of spec.skript ? teile(spec.skript) : []) ja(js.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '').includes(x), `Dein Programm benutzt ${x}.`, `Im Programm fehlt noch ${x}.`);
  if (spec.fehlerfrei) { const l = [...hin, ...hinweise(d).filter((x) => x.datei !== seite)]; ja(!l.length, 'Der Quelltext ist fehlerfrei.', `Es gibt noch ${l.length === 1 ? 'einen Hinweis' : l.length + ' Hinweise'} zum Quelltext, der erste in Zeile ${l[0]?.zeile}: ${l[0]?.text}`); }
  return out;
}
