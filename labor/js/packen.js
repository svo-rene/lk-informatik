// Baut aus den Quelldateien des Labors eine einzige HTML-Datei, die ohne Internet läuft.
// 1. Abgewählte Stellen zwischen Marken herausschneiden (siehe funktionen.js)
// 2. Funktionen und Dateien wegwerfen, die danach niemand mehr benutzt
// 3. Alles in eine Seite schreiben; eine Import-Map sagt dem Browser, wo die Module liegen
import { ALLGEMEIN, FUNKTIONEN, DIAGRAMMARTEN, BRAUCHT } from './funktionen.js';

const START = 'js/start.js', SCHRIFT = 'vendor/schrift/', KARA = 'vendor/natter/bilder/kara/';
const LIZENZEN = ['vendor/editor-LICENSE.txt', 'vendor/natter/LICENSE.txt', 'vendor/natter/bilder/LICENSE-ASSETS.md', 'vendor/sqlite/LICENSE.txt', 'vendor/schrift/OFL.txt'];
const eigen = (pfad) => !pfad.startsWith('vendor/');

/** Marken auswerten: an = Menge der gewählten Namen */
export function schneide(quelle, an) {
  let out = '', i = 0; const stapel = [];
  for (const m of quelle.matchAll(/\/\*\[([\w|-]+)\*\/|\/\*\]\*\//g)) {
    if (stapel.every(Boolean)) out += quelle.slice(i, m.index);
    i = m.index + m[0].length;
    if (m[1]) stapel.push(m[1].split('|').some((n) => an.has(n))); else if (stapel.pop() === undefined) throw new Error('Marke ohne Anfang');
  }
  if (stapel.length) throw new Error('Marke ohne Ende');
  return out + quelle.slice(i);
}

export const pfadZu = (von, ziel) => { const l = von.split('/').slice(0, -1); for (const t of ziel.split('/')) if (t === '..') l.pop(); else if (t !== '.') l.push(t); return l.join('/'); };
const BEZUG = /(\bfrom\s*|\bimport\s*\(?\s*)(["'])(\.\.?\/[\w./-]+\.js)\2/g;
const bezuege = (pfad, text) => [...text.matchAll(BEZUG)].map((m) => pfadZu(pfad, m[3]));

/** Welche Bezeichner benutzt ein Text? frei: als Name, teil: als Eigenschaft (x.name). Texte wie 'name' zählen nicht. */
const gemerkt = new Map();
export function worte(text) {
  let w = gemerkt.get(text); if (w) return w;
  w = { frei: new Set(), teil: new Set(), bezuege: [...text.matchAll(BEZUG)].map((m) => m[3]) };
  for (const [, n] of text.matchAll(/(?<![\w$'])(?<!(?:^|[^.])\.)([A-Za-z_$][\w$]*)(?![\w$'])/gm)) w.frei.add(n);
  for (const [, n] of text.matchAll(/\.([A-Za-z_$][\w$]*)/g)) w.teil.add(n);
  gemerkt.set(text, w); return w;
}
const KOPF = /^(?:export )?(?:(?:async )?function (\w+)\(|const (\w+) = (?:async )?(?:\([^=]*\)|\w+) =>)/;

/** Quelltext in weglassbare Funktionen und den Rest zerlegen. Eine Funktion beginnt am Zeilenanfang und geht so weit, wie eingerückt ist. */
export function zerlege(text) {
  const z = text.split('\n'), rest = [], teile = [];
  for (let i = 0; i < z.length; i++) {
    const m = z[i].match(KOPF); if (!m) { rest.push(z[i]); continue; }
    let j = i; for (let k = i + 1; k < z.length; k++) { if (/^\s*$/.test(z[k])) continue; if (/^\s/.test(z[k])) { j = k; continue; } if (/^[}\])]/.test(z[k])) j = k; break; }
    teile.push({ namen: [m[1] ?? m[2], ...(m[2] ? [...z[i].matchAll(/, (\w+) = (?=async |\(|\w+ =>)/g)].map((x) => x[1]) : [])], frei: z[i].startsWith('export '), text: z.slice(i, j + 1).join('\n'), stelle: rest.length }); rest.push(''); i = j;
  }
  return { rest, teile };
}
const IMPORT = /^import (?:(\w+)|\* as (\w+)|\{([^}]*)\}) from '([^']+)';/;

/** Alles entfernen, was von js/start.js aus nicht erreichbar ist. module: Map Pfad → Text */
export function siebe(module) {
  const M = new Map();
  for (const [pfad, text] of module) {
    if (!eigen(pfad)) { M.set(pfad, { fremd: text }); continue; }
    const imp = [], zeilen = [];
    for (const l of text.replace(/^\/\*\*[\s\S]*?\*\/[ \t]*\n/gm, '').split('\n')) {
      let r = l.trim(), m = r.match(IMPORT); if (!m) { if (!/^\s*\/\//.test(l)) zeilen.push(l); continue; }
      for (; m; r = r.slice(m[0].length).trim(), m = r.match(IMPORT)) imp.push({ standard: m[1], alles: m[2], namen: m[3]?.split(',').map((x) => x.trim().split(' as ')).filter(([n]) => n).map(([n, l2]) => [n, l2 ?? n]), pfad: pfadZu(pfad, m[4]), ziel: m[4] });
      if (r) zeilen.push(r);
    }
    M.set(pfad, { imp, ...zerlege(zeilen.join('\n')) });
  }
  // Je Modul sammeln, was der lebende Text benutzt; wächst mit jeder Funktion, die dazukommt
  const lebend = new Map(), belebe = (p, text) => { const l = lebend.get(p), w = worte(text); for (const n of w.frei) l.frei.add(n); for (const n of w.teil) l.teil.add(n); for (const z of w.bezuege) l.bezuege.add(pfadZu(p, z)); };
  for (const [p, m] of M) { lebend.set(p, { frei: new Set(), teil: new Set(), bezuege: new Set() }); if (m.teile) { for (const t of m.teile) t.da = false; belebe(p, m.rest.join('\n')); } else for (const q of bezuege(p, m.fremd)) lebend.get(p).bezuege.add(q); }
  let neu = true, erreicht;
  while (neu) {
    neu = false; erreicht = new Set(); const lauf = [START];
    while (lauf.length) { const p = lauf.pop(); if (erreicht.has(p)) continue; if (!M.has(p)) throw new Error('Es fehlt ' + p); erreicht.add(p); const m = M.get(p), l = lebend.get(p); lauf.push(...l.bezuege); for (const i of m.imp ?? []) if ([i.standard, i.alles, ...(i.namen ?? []).map((n) => n[1])].some((n) => n && l.frei.has(n))) lauf.push(i.pfad); }
    for (const p of erreicht) for (const t of M.get(p).teile ?? []) {
      if (t.da) continue;
      const draussen = t.frei && [...erreicht].some((q) => { if (q === p) return false; const x = lebend.get(q), i = (M.get(q).imp ?? []).filter((y) => y.pfad === p);
        return i.some((y) => (y.alles && t.namen.some((n) => x.teil.has(n))) || y.namen?.some(([n, l]) => t.namen.includes(n) && x.frei.has(l))) || (x.bezuege.has(p) && t.namen.some((n) => x.frei.has(n) || x.teil.has(n))); });
      if (draussen || t.namen.some((n) => lebend.get(p).frei.has(n))) { t.da = true; belebe(p, t.text); neu = true; }
    }
  }
  const out = new Map();
  for (const p of erreicht) {
    const m = M.get(p); if (m.fremd !== undefined) { out.set(p, m.fremd); continue; }
    const { frei } = lebend.get(p), kopf = m.imp.map((i) => { if (i.namen) { const n = i.namen.filter(([, l]) => frei.has(l)); return n.length ? `import { ${n.map(([a, b]) => (a === b ? a : `${a} as ${b}`)).join(', ')} } from '${i.ziel}';` : ''; } const n = i.standard ?? i.alles; return frei.has(n) ? `import ${i.alles ? '* as ' : ''}${n} from '${i.ziel}';` : ''; }).filter(Boolean);
    const zeilen = [...m.rest]; for (const x of m.teile) if (x.da) zeilen[x.stelle] = x.text;
    out.set(p, [...kopf, ...zeilen].join('\n').replace(/\n{3,}/g, '\n\n'));
  }
  return out;
}

/** Alle Module laden, schneiden und sieben. hole(pfad) → Text */
export async function sammle(an, hole) {
  const module = new Map(), offen = new Set([START]);
  while (offen.size) {
    const l = [...offen]; offen.clear();
    await Promise.all(l.map(async (p) => { const roh = await hole(p); module.set(p, eigen(p) ? schneide(roh, an) : roh); }));
    for (const p of l) for (const q of bezuege(p, module.get(p))) if (!module.has(q)) offen.add(q);
  }
  return siebe(module);
}

const ALLE_APPS = Object.keys(FUNKTIONEN);
/** Auswahl vervollständigen: Was ohne sein Labor oder seine Diagrammart sinnlos ist, fällt weg. */
export function namen({ apps, funktionen, arten }) {
  const an = new Set(apps.map((a) => 'app-' + a)), f = new Set(funktionen);
  for (const [n] of ALLGEMEIN) if (f.has(n)) an.add(n);
  for (const a of apps) for (const [n] of FUNKTIONEN[a]) if (f.has(n) && (!BRAUCHT[n] || BRAUCHT[n].some((x) => arten.includes(x)))) an.add(n);
  if (apps.includes('diagramme')) for (const x of arten) an.add('art-' + x);
  return an;
}
/** Was fehlt, in Worten */
export function weggelassen({ apps, funktionen, arten }, titel) {
  const an = namen({ apps, funktionen, arten }), artTitel = titel.arten;
  return [...ALLE_APPS.filter((a) => !apps.includes(a)).map((a) => 'Labor ' + titel.apps[a]), ...[...ALLGEMEIN, ...apps.flatMap((a) => FUNKTIONEN[a])].filter(([n]) => !an.has(n)).map(([, t]) => t), ...(apps.includes('diagramme') ? DIAGRAMMARTEN.filter((x) => !arten.includes(x)).map((x) => artTitel[x]) : [])];
}

const bloecke = (text, art) => text.replace(new RegExp('^(`{3,}|~{3,})' + art + '\\b[^\\n]*\\n[\\s\\S]*?^\\1[ \\t]*$\\n?', 'gm'), '');
/** Aufgabentext für die Fassung: Prüfangaben und Lösungen verraten sonst, was verlangt ist. */
export function aufgabentext(text, an) { if (!an.has('pruefen')) text = bloecke(text, 'pruefen'); if (!an.has('loesungen')) text = bloecke(text, 'loesung'); return text; }

const base64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const TYP = { wasm: 'application/wasm', woff2: 'font/woff2', png: 'image/png' };
const attr = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** Läuft in der fertigen Datei als Erstes. */
const ANLASSER = `(function () {
  var P = JSON.parse(document.getElementById('paket').textContent), imports = {}, k;
  if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('importmap'))) { document.getElementById('start').innerHTML = '<p class="band">Dieser Browser ist zu alt. Es geht mit Chrome, Edge oder Firefox ab 2023 und Safari ab 16.4.</p>'; return; }
  for (k in P.module) imports['labor/' + k] = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(P.module[k]);
  delete P.module; window.LABOR_PAKET = P;
  var m = document.createElement('script'); m.type = 'importmap'; m.textContent = JSON.stringify({ imports: imports }); document.head.append(m);
  var s = document.createElement('script'); s.type = 'module'; s.textContent = "import 'labor/js/start.js';"; document.body.append(s);
})();`;

/**
 * Die fertige Datei. auswahl: { apps, funktionen, arten, aufgaben, dokumente: [{ titel, text }], titel }
 * lies(pfad, binaer) → Text oder Uint8Array
 */
export async function baue(auswahl, lies, titelVon, jetzt = new Date()) {
  const an = namen(auswahl), module = await sammle(an, (p) => lies(p)), paket = { id: jetzt.getTime().toString(36) + Math.floor(Math.random() * 1e6).toString(36), titel: auswahl.titel, datum: jetzt.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }), ohne: weggelassen(auswahl, titelVon), texte: {}, dateien: {}, module: {} };
  for (const [p, t] of module) paket.module[p] = t.replace(BEZUG, (a, vor, q, ziel) => { const z = pfadZu(p, ziel); return module.has(z) ? `${vor}${q}labor/${z}${q}` : a; });
  const datei = async (p) => `data:${TYP[p.split('.').pop()]};base64,${base64(await lies(p, true))}`;
  const bin = [`${SCHRIFT}ibm-plex-sans-latin-400-normal.woff2`, `${SCHRIFT}ibm-plex-sans-latin-700-normal.woff2`];
  if (auswahl.apps.includes('daten') || an.has('p-sqlite')) bin.push('vendor/sqlite/sqlite.wasm');
  if (auswahl.apps.includes('python')) bin.push(...JSON.parse(await lies(KARA + 'pack.json')).assets.map((a) => KARA + (a.file ?? a.name + '.png')));
  await Promise.all(bin.map(async (p) => { paket.dateien[p] = await datei(p); }));
  // Aufgaben des Labors und eigene Aufgabenblätter
  const liste = auswahl.aufgaben ? JSON.parse(await lies('aufgaben/liste.json')).filter((a) => auswahl.apps.includes(a.app)) : [];
  await Promise.all(liste.map(async (a) => { paket.texte[`aufgaben/${a.slug}.md`] = aufgabentext(await lies(`aufgaben/${a.slug}.md`), an); }));
  const eigene = auswahl.dokumente.map((d, i) => { const app = [...d.text.matchAll(/^(?:`{3,}|~{3,})(?:app|pruefen) (\w+)/gm)].map((m) => m[1]).find((a) => auswahl.apps.includes(a)) ?? auswahl.apps[0], slug = 'eigen-' + (i + 1); paket.texte[`aufgaben/${slug}.md`] = aufgabentext(d.text, an); return { slug, titel: d.titel, app }; });
  paket.texte['aufgaben/liste.json'] = JSON.stringify([...eigene, ...liste]);
  let css = await lies('css/basis.css') + '\n' + await lies('css/apps.css');
  for (const p of new Set([...css.matchAll(/url\(\.\.\/(vendor\/schrift\/[\w.-]+)\)/g)].map((m) => m[1]))) css = css.replaceAll(`url(../${p})`, `url(${paket.dateien[p] ?? await datei(p)})`);
  const lizenz = (await Promise.all(LIZENZEN.map(async (p) => `${p}\n\n${await lies(p)}`))).join('\n\n----\n\n').replace(/-->/g, '-- >');
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>${attr(auswahl.titel)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' data: blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src data: blob:; media-src data: blob:; worker-src blob: data:">
<link rel="icon" href="data:,">
<style>${css.replace(/<\/style/gi, '<\\/style')}</style>
</head>
<body>
<div id="start">
  <header class="kopf"><a class="marke" href="#start">Informatiklabor</a><nav><a href="#aufgaben">Aufgaben</a><a href="#dokumente">Dokumente</a></nav></header>
  <main>
    <h1 class="unsichtbar">${attr(auswahl.titel)}</h1>
    <div id="kacheln"></div>
    <section id="aufgaben" class="band"></section>
    <section id="dokumente" class="band"></section>
    <footer class="fuss"></footer>
  </main>
  <noscript><p class="band">Diese Seite braucht JavaScript.</p></noscript>
</div>
<div id="arbeit" hidden></div>
<script type="application/json" id="paket">${JSON.stringify(paket).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')}</script>
<script>${ANLASSER}</script>
<!-- Informatiklabor von informatikinschule.de, MIT-Lizenz. Enthaltene fremde Bestandteile und ihre Lizenzen:

${lizenz}
-->
</body>
</html>
`;
}
