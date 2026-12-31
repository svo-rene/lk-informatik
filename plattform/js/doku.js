// Linke Seite: Markdown schreiben und lesen, Aufgaben mit eingebetteten App-Ständen und Prüfblöcken.
//
// Besondere Blöcke (jeweils mit drei Akzentzeichen):
//   app <app> <Titel>       Stand einer App als JSON, eine Zeile. Wird als Karte mit Bild und Öffnen-Knopf gezeigt.
//   pruefen <app>           Zeilen „schlüssel: wert“, die der App-Stand erfüllen muss.
//   antwort                 Textfeld, in das man beim Lesen direkt schreiben kann.
//   tipp <Titel>, loesung   aufklappbar
import { h, knopf, schalterreihe, sym, esc, liesAngaben, melde, klartext, kopiere, menue, dateiname, speichereDatei, frage, verzoegert, eingabe, mehrzeilig } from './kern.js';
import { APPS, ladeApp } from './apps.js';
import * as E from '../vendor/editor.js';

const md = new E.MarkdownIt({ html: false, linkify: true });
const FENCE = /^(`{3,})([^\n`]*)\n([\s\S]*?)^\1`*[ \t]*$/gm;
/** Wo ein neuer Block hingehört, wenn die Marke bei pos steht: ans Zeilenende, aber nie in einen anderen ```-Block hinein. */
export function blockStelle(text, pos) {
  for (const m of text.matchAll(FENCE)) if (pos >= m.index && pos <= m.index + m[0].length) return m.index + m[0].length;
  const n = text.indexOf('\n', pos); return n < 0 ? text.length : n;
}

// Kästchen „- [ ]“ anklickbar machen
md.core.ruler.after('inline', 'kaestchen', (state) => {
  const t = state.tokens;
  for (let i = 2; i < t.length; i++) {
    if (t[i].type !== 'inline' || t[i - 1].type !== 'paragraph_open' || t[i - 2].type !== 'list_item_open') continue;
    const m = t[i].content.match(/^\[([ xX])\] /), k = t[i].children?.[0];
    if (!m || k?.type !== 'text') continue;
    k.content = k.content.slice(4);
    const b = new state.Token('html_inline', '', 0);
    b.content = `<input type="checkbox" data-zeile="${t[i].map[0]}"${m[1] === ' ' ? '' : ' checked'} aria-label="erledigt">`;
    t[i].children.unshift(b);
    t[i - 2].attrJoin('class', 'wahl');
  }
});
md.renderer.rules.fence = (tokens, i, o, env) => { env.bloecke.push({ info: tokens[i].info.trim(), text: tokens[i].content, zeile: tokens[i].map[0] }); return `<div data-block="${env.bloecke.length - 1}"></div>`; };
const linkOpen = md.renderer.rules.link_open ?? ((t, i, o, env, s) => s.renderToken(t, i, o));
md.renderer.rules.link_open = (t, i, o, env, s) => { if (/^https?:/.test(t[i].attrGet('href') ?? '')) { t[i].attrSet('target', '_blank'); t[i].attrSet('rel', 'noopener'); } return linkOpen(t, i, o, env, s); };

/** Kopf „---\nschlüssel: wert\n---“ abtrennen. */
export function kopfUndText(roh) {
  const m = roh.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n+/);
  return m ? { kopf: liesAngaben(m[1]), text: roh.replace(/\r\n/g, '\n').slice(m[0].length) } : { kopf: {}, text: roh.replace(/\r\n/g, '\n') };
}

const farben = E.HighlightStyle.define([
  { tag: E.tags.heading, fontWeight: '600' }, { tag: E.tags.strong, fontWeight: '600' }, { tag: E.tags.emphasis, fontStyle: 'italic' },
  { tag: [E.tags.processingInstruction, E.tags.labelName, E.tags.meta], color: 'var(--ink2)' }, { tag: [E.tags.link, E.tags.url], color: 'light-dark(#2344bd, #9db2ff)' }, { tag: E.tags.monospace, color: 'light-dark(#8a2f0f, #ffb49b)' },
]);
class Chip extends E.WidgetType {
  constructor(text) { super(); this.t = text; }
  eq(o) { return o.t === this.t; }
  toDOM() { return h('span', { class: 'chip' }, this.t); }
}
export const chipPruefung = (inhalt) => { const n = inhalt.split('\n').length; return `Prüfung mit ${n} ${n === 1 ? 'Angabe' : 'Angaben'}`; };
/** Was sich in Prüfblöcken zuklappen lässt: [von, bis, Inhalt]. Leere Blöcke bleiben offen, CodeMirror kann nichts Leeres ersetzen. */
export const pruefInhalte = (text) => [...text.matchAll(FENCE)].filter((m) => /^pruefen\b/.test(m[2].trim())).map((m) => { const inhalt = m[3].replace(/\n+$/, ''), a = m.index + m[1].length + m[2].length + 1; return [a, a + inhalt.length, inhalt]; }).filter(([, , inhalt]) => inhalt);
const chips = (text, aufgabe) => {
  const l = [];
  for (const m of text.matchAll(/^```app[^\n]*\n(\{[^\n]*\})[ \t]*$/gm)) { const a = m.index + m[0].indexOf('\n') + 1; l.push(E.Decoration.replace({ widget: new Chip(`Stand der App, ${Math.max(1, Math.round(m[1].length / 1000))} kB`) }).range(a, a + m[1].length)); }
  // In Aufgaben stehen in den Prüfblöcken oft Lösungen, deshalb dort zugeklappt.
  if (aufgabe) for (const [a, b, inhalt] of pruefInhalte(text)) l.push(E.Decoration.replace({ widget: new Chip(chipPruefung(inhalt)) }).range(a, b));
  return E.Decoration.set(l, true);
};
const chipFeld = (aufgabe) => E.StateField.define({ create: (s) => chips(s.doc.toString(), aufgabe), update: (v, t) => (t.docChanged ? chips(t.newDoc.toString(), aufgabe) : v), provide: (f) => [E.EditorView.decorations.from(f), E.EditorView.atomicRanges.of((v) => v.state.field(f))] });

/** Dokument für das PDF: Antworten als Text, Bilder der eingebetteten Stände, ohne Knöpfe und Prüfungen. In Aufgaben fehlen Tipps und Lösungen. */
export async function druckText(quelle, { aufgabe = false, titel = '' } = {}) {
  const lade = [], setze = (ziel, text) => {
    const env = { bloecke: [] }; ziel.innerHTML = md.render(text, env);
    for (const p of ziel.querySelectorAll('[data-block]')) { const e = block(env.bloecke[+p.dataset.block]); if (e) p.replaceWith(e); else p.remove(); }
    return ziel;
  };
  const block = (b) => {
    const [art, ...rest] = b.info.split(/\s+/), app = rest[0], text = b.text.replace(/\n+$/, '');
    if (art === 'antwort') return h('div', { class: 'b-antwort' + (text.trim() ? '' : ' leer') }, text || 'keine Antwort');
    if (art === 'pruefen' || ((art === 'tipp' || art === 'loesung') && aufgabe)) return null;
    if (art === 'tipp' || art === 'loesung') return h('div', { class: 'b-kasten' }, h('b', {}, rest.join(' ') || (art === 'tipp' ? 'Tipp' : 'Lösung')), setze(h('div'), b.text));
    if (art === 'app' && APPS[app]) {
      const bild = h('div', { class: 'bild' }); let stand; try { stand = JSON.parse(b.text); } catch { return null; }
      if (app === 'python') bild.append(h('pre', {}, stand.dateien?.[stand.offen] ?? stand.dateien?.['main.py'] ?? '')); else lade.push(ladeApp(app).then((m) => { bild.innerHTML = m.bild(stand) ?? ''; }).catch(() => {}).then(() => { if (!bild.childElementCount) bild.parentElement.remove(); }));
      return h('figure', { class: 'b-stand', 'data-app': app }, bild, h('figcaption', {}, rest.slice(1).join(' ') || APPS[app].titel));
    }
    return art === 'app' ? null : h('pre', {}, h('code', {}, text));
  };
  const t = setze(h('div', { class: 'text' }), quelle), erste = t.firstElementChild;
  if (erste?.tagName === 'H1' && erste.textContent.trim() === titel.trim()) erste.remove();
  await Promise.all(lade); return t;
}

/**
 * @param {{ aendern(text), titelAendern(titel), schliessen(), app(): string, standHolen(app), standSetzen(app, stand), ansicht(modus), zuruecksetzen?(), loeschen(), aufgabe: boolean, fremd?(app): boolean, zeigeStelle?(app, stelle) }} ctx
 *   fremd: In der App liegt nicht der Stand dieser Aufgabe (dann sagt „Prüfen“, wie man ihn holt).
 * pruefe(stand, spec) einer App liefert [{ ok, text, art?, stelle?, bild? }]. art 'hinweis': eine Bemerkung, die nicht zählt.
 *   stelle: bekommt einen Knopf „Stelle zeigen“ (ansicht.zeigeStelle(stelle)). bild: SVG unter der Meldung.
 */
export function macheDoku(el, dok, modus, ctx) {
  let text = dok.text, sicht = null, fehlbild = 0;
  const flaeche = h('div', { class: 'doku-flaeche' });
  const titel = h('input', { type: 'text', value: dok.titel, 'aria-label': 'Titel des Dokuments', id: 'doku-titel', onchange: () => ctx.titelAendern(titel.value.trim() || 'Ohne Titel') });
  const wahl = schalterreihe([['schreiben', 'Schreiben'], ['lesen', 'Lesen']], modus, (m) => { modus = m; ctx.ansicht(m); zeige(); }, { name: 'Ansicht' });
  const mehr = knopf('menue', 'Mehr', () => menue(mehr, [
    ['laden', 'Zusammen mit der App speichern', ctx.dateiSpeichern], ['text', 'Nur als Markdown-Datei speichern', () => speichereDatei(dateiname(titel.value) + '.md', text, 'text/markdown')],
    window.claude ? null : ['drucken', 'Als PDF speichern oder drucken', ctx.alsPdf],
    ['kopie', 'Text kopieren', () => kopiere(text)],
    '-',
    ctx.zuruecksetzen && ['undo', 'Aufgabe zurücksetzen', async () => { if (await frage('Aufgabe zurücksetzen?', 'Deine Änderungen und Antworten in diesem Blatt gehen verloren.', 'Zurücksetzen')) ctx.zuruecksetzen(); }],
    ['weg', 'Dokument löschen', async () => { if (await frage('Dokument löschen?', `„${titel.value}“ wird aus diesem Browser gelöscht.`, 'Löschen')) ctx.loeschen(); }, { class: 'gefahr' }],
  ]), { nurSymbol: true });
  const werk = h('div', { class: 'doku-werk' });
  el.replaceChildren(h('div', { class: 'doku-kopf' }, knopf('zurueck2', 'Alle Aufgaben und Dokumente', ctx.schliessen, { nurSymbol: true }), titel, wahl, mehr), werk, flaeche);

  const neu = (t) => { text = t; ctx.aendern(t); };
  const oeffne = async (app, stand, name) => { try { await ctx.standSetzen(app, stand, name); } catch (e) { console.error(e); melde(`„${name}“ ließ sich nicht öffnen. ${klartext(e, 'Der Stand darin ist beschädigt.')}`, 'schlecht'); } };

  // ---------------------------------------------------------------- Schreiben
  const ersetze = (f) => { const { from, to } = sicht.state.selection.main, r = f(sicht.state.sliceDoc(from, to), from, to); sicht.dispatch({ changes: { from: r.von ?? from, to: r.bis ?? to, insert: r.text }, selection: { anchor: r.a, head: r.b ?? r.a }, scrollIntoView: true }); sicht.focus(); };
  const umfasse = (z, leer) => ersetze((s, von) => (s.startsWith(z) && s.endsWith(z) && s.length > 2 * z.length ? { text: s.slice(z.length, -z.length), a: von, b: von + s.length - 2 * z.length } : { text: z + (s || leer) + z, a: von + z.length, b: von + z.length + (s || leer).length }));
  const zeilen = (f) => { const { from, to } = sicht.state.selection.main, d = sicht.state.doc, a = d.lineAt(from), b = d.lineAt(to); const alt = d.sliceString(a.from, b.to).split('\n'), n = f(alt).join('\n'); sicht.dispatch({ changes: { from: a.from, to: b.to, insert: n }, selection: { anchor: a.from + n.length } }); sicht.focus(); };
  const praefix = (p, re) => zeilen((l) => (l.every((z) => re.test(z)) ? l.map((z) => z.replace(re, '')) : l.map((z, i) => (typeof p === 'function' ? p(i) : p) + z.replace(/^(#+ |[-*] (\[.\] )?|\d+\. )/, ''))));
  const block = (t, wahlVon = 0, laenge = 0) => { const d = sicht.state.doc, z = d.lineAt(blockStelle(d.toString(), sicht.state.selection.main.to)), vor = z.text.trim() ? '\n\n' : '', a = z.to + vor.length; sicht.dispatch({ changes: { from: z.to, insert: vor + t + '\n' }, selection: { anchor: a + wahlVon, head: a + wahlVon + laenge }, scrollIntoView: true }); sicht.focus(); };
  const standEinfuegen = async () => {
    if (APPS[ctx.app()].extern) { melde('Eine Simulation hat keinen Stand zum Einfügen.'); return; }
    const app = ctx.app(), name = await eingabe('Stand der App einfügen', 'Titel', APPS[app].titel, { ok: 'Einfügen', hilfe: `Der jetzige Stand von „${APPS[app].titel}“ kommt als Karte in dein Dokument. Von dort kannst du ihn später wieder öffnen.` });
    if (name === null) return;
    const t = '```app ' + app + ' ' + name.replace(/[`\n]/g, '').trim() + '\n' + JSON.stringify(await ctx.standHolen(app)).replaceAll('`', '\\u0060') + '\n```';
    if (sicht) block(t); else { neu(text.trimEnd() + '\n\n' + t + '\n'); zeige(); flaeche.scrollTop = flaeche.scrollHeight; }
    melde('Eingefügt.');
  };
  const T = { nurSymbol: true };
  const bloecke = knopf('plus', 'Block', () => menue(bloecke, [['code', 'Programmcode', () => block('```python\n\n```', 10)], ['tabelle', 'Tabelle', () => block('| Spalte | Spalte |\n|---|---|\n|  |  |', 2, 6)], ['stift', 'Antwortfeld', () => block('```antwort\n\n```', 11)], ['frage', 'Aufklappbarer Tipp', () => block('```tipp Tipp\nText\n```', 13, 4)], /*[pruefen*/ ['kasten', 'Prüfung für die App', () => block(`\`\`\`pruefen ${ctx.app()}\n${{ automaten: 'typ: DEA\nakzeptiert: ab, aab\nabgelehnt: ε, ba', netz: 'ping: PC 1 -> PC 2', logik: 'formel: f = A ∧ B', python: 'ausgabe: Hallo', daten: 'tabelle: Buch (Titel)', diagramme: 'art: struktogramm', bloecke: 'enthaelt: wiederhole', krypto: 'verfahren: caesar\nergebnis: DEI', web: 'elemente: h1, 3 li', zahlen: 'bereich: umrechnen\nergebnis: 101010', rechner: 'test: 3 5 -> 8', ki: 'verfahren: knn\ntestdaten: 30\ngenauigkeit: 90' }[ctx.app()]}\n\`\`\``)] /*]*/]), { klasse: 'still', titel: 'Block einfügen' });
  werk.append(knopf('text', 'Überschrift', () => praefix('## ', /^#+ /), T), knopf('fett', 'Fett (Strg+B)', () => umfasse('**', 'fett'), T), knopf('liste', 'Liste', () => praefix('- ', /^[-*] (?!\[)/), T), knopf('liste1', 'Nummerierte Liste', () => praefix((i) => `${i + 1}. `, /^\d+\. /), T), knopf('kasten', 'Kästchen zum Abhaken', () => praefix('- [ ] ', /^[-*] \[.\] /), T), bloecke, knopf('anlegen', 'App-Stand einfügen', standEinfuegen, { klasse: 'still', titel: 'Den jetzigen Stand der App in das Dokument legen' }));

  function schreiben() {
    flaeche.replaceChildren();
    sicht = new E.EditorView({
      parent: flaeche,
      state: E.EditorState.create({ doc: text, extensions: [mehrzeilig(E),
        E.history(), E.drawSelection(), E.EditorView.lineWrapping, E.markdown({ base: E.markdownLanguage, codeLanguages: (n) => (n === 'python' ? E.python().language : null) }), E.syntaxHighlighting(farben), chipFeld(ctx.aufgabe), E.highlightSelectionMatches(),
        E.placeholder('Schreib hier. ## macht eine Überschrift, - eine Liste.'), E.EditorView.contentAttributes.of({ 'aria-label': 'Dokument bearbeiten', spellcheck: 'true' }),
        E.keymap.of([{ key: 'Mod-b', run: () => { umfasse('**', 'fett'); return true; } }, { key: 'Mod-i', run: () => { umfasse('*', 'kursiv'); return true; } }, ...E.searchKeymap, ...E.historyKeymap, ...E.defaultKeymap]),
        E.EditorView.updateListener.of((u) => { if (u.docChanged) neu(u.state.doc.toString()); }),
      ] }),
    });
  }

  // ---------------------------------------------------------------- Lesen
  const zeileSetzen = (n, f) => { const l = text.split('\n'); l[n] = f(l[n]); neu(l.join('\n')); };
  /** Inhalt des Blocks, dessen erste Zeile (nach n vorherigen Antwortfeldern) antwort heißt, ersetzen. */
  const antwortSetzen = (n, wert) => { let i = 0; neu(text.replace(FENCE, (alles, z, info) => (info.trim().split(/\s/)[0] === 'antwort' && i++ === n ? `${z}${info}\n${wert.replace(/```/g, "'''")}${wert ? '\n' : ''}${z}` : alles))); };

  function zeichneBlock(b, zaehler) {
    const [art, ...rest] = b.info.split(/\s+/), app = rest[0];
    if (art === 'antwort') { const n = zaehler.n++; return h('textarea', { class: 'antwort', 'aria-label': 'Deine Antwort', placeholder: rest.join(' ') || 'Deine Antwort', value: b.text.replace(/\n$/, ''), oninput: (e) => antwortSetzen(n, e.target.value) }); }
    if (art === 'tipp' || art === 'loesung') { const d = h('details', {}, h('summary', {}, rest.join(' ') || (art === 'tipp' ? 'Tipp' : 'Lösung')), h('div')); lies(d.lastChild, b.text, zaehler); return d; }
    if (art === 'app' && APPS[app]) {
      const name = rest.slice(1).join(' ') || APPS[app].titel, bild = h('div', { class: 'bild' });
      let stand;
      try { stand = JSON.parse(b.text); } catch { return h('p', { class: 'hilfe' }, `Der eingebettete Stand „${name}“ lässt sich nicht lesen, die Zeile mit seinen Daten wurde verändert. ${ctx.aufgabe ? '„Aufgabe zurücksetzen“ im Menü holt ihn zurück.' : 'Lösch den Block und füge den Stand mit „App-Stand einfügen“ neu ein.'}`); }
      ladeApp(app).then((m) => { bild.innerHTML = m.bild(stand) ?? ''; }).catch(() => {});
      return h('div', { class: 'karte', 'data-app': app }, bild, h('footer', {}, h('span', {}, name), knopf('nurrechts', 'In der App öffnen', () => oeffne(app, stand, name), { klasse: 'haupt' })));
    }
    /*[pruefen*/ if (art === 'pruefen' && APPS[app]) {
      const aus = h('ul', { class: 'liste-meldung', 'aria-live': 'polite' }), spec = liesAngaben(b.text);
      const hinweis = () => { if (ctx.fremd?.(app)) aus.append(h('li', { class: 'achtung' }, 'Steht in der App nicht der Stand dieser Aufgabe? Dann hol ihn mit „In der App öffnen“ auf der Karte im Blatt.')); };
      const kn = knopf('haken', 'Prüfen', async () => {
        kn.disabled = true;
        // Das alte Ergebnis darf nicht für das neue gehalten werden
        aus.replaceChildren(h('li', {}, 'Wird geprüft …')); info.textContent = sagt;
        await new Promise((r) => setTimeout(r, 30));
        try {
          const erg = await (await ladeApp(app)).pruefe(await ctx.standHolen(app), spec);
          const oft = new Map(); // Bricht ein Programm ab, scheitern alle Tests gleich: einmal sagen genügt
          for (const r of erg) if (!r.ok) oft.set(r.text, (oft.get(r.text) ?? 0) + 1);
          const zaehlt = erg.filter((r) => r.art !== 'hinweis'), gut = zaehlt.filter((r) => r.ok).length;
          aus.replaceChildren(...erg.filter((r, i) => r.ok || erg.findIndex((x) => !x.ok && x.text === r.text) === i).map((r) => h('li', { class: r.art === 'hinweis' ? '' : r.ok ? 'gut' : 'schlecht' }, r.text, !r.ok && oft.get(r.text) > 1 && ` (bei ${oft.get(r.text)} Tests)`,
            r.stelle !== undefined && ctx.zeigeStelle && knopf('lupe', 'Stelle zeigen', () => ctx.zeigeStelle(app, r.stelle)), r.bild && h('div', { class: 'bild', html: r.bild }))));
          if (!erg.length) aus.replaceChildren(h('li', { class: 'achtung' }, `Hier steht keine Angabe, die „${APPS[app].titel}“ prüfen kann.`));
          info.textContent = !zaehlt.length ? 'Nichts geprüft.' : gut < zaehlt.length ? `${gut} von ${zaehlt.length} richtig` : erg.length > zaehlt.length ? 'Soweit richtig.' : 'Alles richtig.';
          if (gut < zaehlt.length) hinweis();
        } catch (e) { console.error(e); aus.replaceChildren(h('li', { class: 'schlecht' }, 'Prüfen ging nicht: ' + klartext(e, 'Schau nach, ob in der App etwas fehlt oder unvollständig ist, und prüfe noch einmal.'))); hinweis(); }
        kn.disabled = false;
      }, { klasse: 'haupt' });
      const sagt = (app !== 'web' && spec.titel) || `prüft, was gerade in „${APPS[app].titel}“ steht`, info = h('span', {}, sagt);
      return h('div', { class: 'pruefung', 'data-app': app }, h('div', {}, kn, info), aus);
    }
    if (art === 'pruefen' && !ctx.aufgabe) return h('p', { class: 'hilfe' }, `Diese Prüfung läuft nicht: Hinter „pruefen“ fehlt eine App, die es in dieser Fassung gibt (${Object.keys(APPS).filter((a) => !APPS[a].extern).join(', ')}).`); /*]*/
    if (art === 'pruefen') return h('span', { hidden: true });
    if (art === 'app') return h('p', { class: 'hilfe' }, 'Dieser Stand gehört zu einer App, die in dieser Fassung fehlt.');
    const code = h('pre', {}, h('code', {}, b.text.replace(/\n$/, '')));
    if (art !== 'python' || !APPS.python) return code;
    return h('div', { class: 'codeblock', 'data-app': 'python' }, code, knopf('play', 'Ausprobieren', () => oeffne('python', { dateien: { 'main.py': b.text }, offen: 'main.py' }, 'Beispiel aus dem Blatt')));
  }
  function lies(ziel, quelle, zaehler) {
    const env = { bloecke: [] };
    ziel.innerHTML = md.render(quelle, env);
    for (const p of ziel.querySelectorAll('[data-block]')) p.replaceWith(zeichneBlock(env.bloecke[+p.dataset.block], zaehler));
  }
  function lesen() {
    const t = h('div', { class: 'text' });
    lies(t, text, { n: 0 });
    t.addEventListener('change', (e) => { if (e.target.dataset?.zeile) zeileSetzen(+e.target.dataset.zeile, (z) => z.replace(/\[[ xX]\]/, e.target.checked ? '[x]' : '[ ]')); });
    if (!text.trim()) t.append(h('p', { class: 'hilfe' }, 'Dieses Dokument ist noch leer. Wechsle zu „Schreiben“.'));
    flaeche.replaceChildren(t);
  }
  function zeige() {
    const oben = flaeche.scrollTop;
    sicht?.destroy(); sicht = null;
    werk.hidden = modus !== 'schreiben';
    if (modus === 'schreiben') schreiben(); else lesen();
    if (fehlbild++) flaeche.scrollTop = oben; else flaeche.scrollTop = 0;
  }
  zeige();
  return { weg() { sicht?.destroy(); }, standEinfuegen, setzeText(t) { text = t; zeige(); } };
}
