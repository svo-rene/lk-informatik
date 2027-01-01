// Oberfläche der App „Verschlüsseln“: links die Verfahren, rechts Eingaben, Ergebnis, Bild und Rechenweg.
import { h, knopf, menue, melde, verlauf, schalterreihe, werkbank, kopiere, verzoegert, feldFehler } from '../../js/kern.js';
import * as K from './modell.js';
import * as Z from './zeichnen.js';
/*[beispiele*/ import { BEISPIELE } from './beispiele.js'; /*]*/

const ERKLAERT = {
  caesar: 'Monoalphabetische Substitution: Jeder Buchstabe wird im Alphabet um dieselbe Zahl weitergeschoben.', vigenere: 'Polyalphabetische Substitution: Jeder Buchstabe wird verschoben, aber immer um einen anderen Wert. Das Schlüsselwort gibt ihn vor.', ersetzung: 'Monoalphabetische Substitution: Jeder Buchstabe bekommt einen festen anderen. Das Schlüsselwort bestimmt die Reihenfolge.',
  zaun: 'Die Buchstaben bleiben gleich, nur ihre Reihenfolge ändert sich: im Zickzack schreiben, zeilenweise lesen.', spalten: 'Der Text kommt zeilenweise in eine Tabelle und wird spaltenweise gelesen.',
  xor: 'Jedes Bit des Textes wird mit einem Bit des Schlüssels verknüpft.', aes: 'Eine verkleinerte Fassung von AES mit einer Runde, zum Nachrechnen auf Papier.',
  rsa: 'Verschlüsselt wird mit dem öffentlichen, entschlüsselt mit dem privaten Schlüssel.', dh: 'Zwei Personen vereinbaren einen geheimen Schlüssel, obwohl alle mithören dürfen.', signatur: 'Signieren mit dem privaten, prüfen mit dem öffentlichen Schlüssel.', hash: 'Eine Hashfunktion macht aus beliebig langen Texten einen kurzen Fingerabdruck, hier mit SHA-256.', knacken: 'Einen Geheimtext lesen, ohne den Schlüssel zu kennen.',
};
const GRUPPEN = [['Symmetrisch: Substitution', ['caesar', 'vigenere', 'ersetzung']], ['Symmetrisch: Transposition', ['zaun', 'spalten']], ['Symmetrisch: mit Bits', ['xor', 'aes']], /*[k-zahlen*/ ['Asymmetrisch (zwei Schlüssel)', ['rsa', 'dh', 'signatur']], /*]*/ ['Hashfunktion', ['hash']], /*[k-knacken*/ ['Kryptoanalyse (knacken)', ['knacken']], /*]*/].map(([g, l]) => [g, l.map((x) => [x, K.TITEL[x]])]);
const gibtEs = (a) => GRUPPEN.some(([, l]) => l.some(([x]) => x === a));
const PRIM = Array.from({ length: 1000 }, (_, i) => i).filter((n) => n > 10 && K.istPrim(BigInt(n)));
export default { leer: K.leer, /*[beispiele*/ anfang: () => K.voll(BEISPIELE[0].stand), /*]*/ bild: (s0) => { const s = K.voll(s0), z = s[s.offen], r = K.rechne(s.offen, z); return `<div class="kryptobild kr-ergebnis"><b>${K.TITEL[s.offen]}</b>${Z.verfahrenBild(s.offen, z, r) || `<code>${String(z.text ?? '').replace(/[<&]/g, '')}</code>`}</div>`; }, /*[pruefen*/ pruefe: (s, spec) => K.pruefe(s, spec), /*]*/ mount };

function mount(el, ctx) {
  let s = K.voll({}), i = 0, felder = {}, ergebnis = null, bild = null;
  const hist = verlauf(() => s, (n) => { s = n; ctx.geaendert(); bank.setze(s.offen); baue(); }, (v) => { undo.disabled = !v.kannUndo; redo.disabled = !v.kannRedo; }), merke = verzoegert(() => hist.merke(), 600);
  const undo = knopf('undo', 'Rückgängig', () => hist.undo(), { nurSymbol: true }), redo = knopf('redo', 'Wiederholen', () => hist.redo(), { nurSymbol: true });
  const bank = werkbank(GRUPPEN, 'caesar', (w) => { s.offen = w; i = 0; hist.merke(); ctx.geaendert(); baue(); }, 'Verfahren'), blatt = bank.blatt;
  const datei = knopf('oeffnen', 'Datei', () => menue(datei, [
    /*[beispiele*/ { titel: 'Beispiele' }, ...BEISPIELE.filter((b) => gibtEs(b.stand.offen)).map((b) => [null, b.titel, () => { s = K.voll({ ...s, ...b.stand }); i = 0; neu(); blatt.scrollTop = 0; melde(`„${b.titel}“ geöffnet.`, '', ['Rückgängig', () => hist.undo()]); }]), '-', /*]*/
    /*[oeffnen*/ ['oeffnen', 'Öffnen', ctx.dateiOeffnen], /*]*/ ['laden', 'Speichern', ctx.dateiSpeichern], '-', ['weg', 'Neu anfangen', () => { s = { ...K.leer(), offen: s.offen }; neu(); melde('Gelöscht.', '', ['Rückgängig', () => hist.undo()]); }],
  ]), { klasse: 'still weit', titel: 'Datei' });
  el.append(h('div', { class: 'app krypto' }, h('div', { class: 'leiste' }, bank.wahl, undo, redo, datei), bank.haus));
  // Strg+Z wie in den anderen Apps; in Textfeldern bleibt es beim Rückgängig des Browsers
  const tasten = (e) => { const k = e.key.toLowerCase(), t = e.target; if (!(e.ctrlKey || e.metaKey) || (k !== 'z' && k !== 'y') || !el.offsetParent || (t !== document.body && !el.contains(t)) || t.matches('textarea, input:not([type=range]):not([type=checkbox])')) return; e.preventDefault(); if (k === 'y' || e.shiftKey) hist.redo(); else hist.undo(); };
  window.addEventListener('keydown', tasten);
  const z = () => s[s.offen], neu = () => { hist.merke(); ctx.geaendert(); bank.setze(s.offen); baue(); };
  function setze(k, w) { z()[k] = w; if (k === 'text') delete z().zahlen; ctx.geaendert(); merke(); rechne(); }

  // ---------------------------------------------------------------- Eingaben
  function feld(k, titel, { lang, hilfe, zahl, breite, tipp } = {}) {
    const e = lang ? h('textarea', { rows: 3, spellcheck: 'false', placeholder: tipp }) : h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode: zahl ? 'numeric' : null, style: breite ? `width:${breite}ch` : null, placeholder: tipp }); e.value = z()[k] ?? ''; e.addEventListener('input', () => setze(k, e.value)); felder[k] = e;
    return h('label', { class: 'feld' + (lang ? ' lang' : '') }, titel, e, hilfe && h('small', {}, hilfe));
  }
  const richtung = () => schalterreihe([['v', 'Verschlüsseln'], ['e', 'Entschlüsseln']], z().ent ? 'e' : 'v', (w) => { z().ent = w === 'e'; neu(); }, { name: 'Richtung' });
  const zaehler = (k, von, bis, f = (x) => +x) => { const geh = (d) => { const x = f(z()[k]); let n = (Number.isFinite(x) ? x : von) + d; if (n > bis) n = von; if (n < von) n = bis; felder[k].value = n; setze(k, String(n)); }; return h('div', { class: 'kr-zaehler' }, h('button', { type: 'button', class: 'kn', 'aria-label': 'eins weniger', onclick: () => geh(-1) }, '−'), felder[k], h('button', { type: 'button', class: 'kn', 'aria-label': 'eins mehr', onclick: () => geh(1) }, '+')); };
  const mitZaehler = (k, titel, von, bis, f, hilfe) => { const l = feld(k, titel, { zahl: false, breite: 5 }); l.replaceChildren(titel, zaehler(k, von, bis, f), hilfe ? h('small', {}, hilfe) : ''); return l; };
  const haken = (k, titel) => { const e = h('input', { type: 'checkbox', checked: !!z()[k], onchange: () => setze(k, e.checked) }); return h('label', { class: 'haken' }, e, titel); };
  /** Schalter setzen den Baustein neu, weil sich Beschriftungen ändern */
  const wahl = (k, l, name) => schalterreihe(l, z()[k], (w) => { z()[k] = w; neu(); }, { name });
  const zufallsPrimen = (max) => { const l = PRIM.filter((p) => p < max), p = l[Math.floor(Math.random() * l.length)]; let q; do q = l[Math.floor(Math.random() * l.length)]; while (q === p); const phi = BigInt((p - 1) * (q - 1)); const e = [3n, 5n, 7n, 11n, 13n, 17n].find((x) => x < phi && K.ggT(phi, x) === 1n) ?? 19n; Object.assign(z(), { p: String(p), q: String(q), e: String(e) }); neu(); };

  function eingaben() {
    const a = s.offen, ent = z().ent, text = (hilfe, tipp) => feld('text', ent ? 'Geheimtext' : 'Klartext', { lang: true, hilfe, tipp });
    switch (a) {
      case 'caesar': return [richtung(), text(), mitZaehler('schluessel', 'Schlüssel', 0, 25, (x) => K.caesarZahl(x), 'Zahl oder Buchstabe')];
      case 'vigenere': return [richtung(), text(), feld('schluessel', 'Schlüsselwort', { breite: 22 })];
      case 'ersetzung': return [richtung(), text(), feld('schluessel', 'Schlüsselwort', { breite: 22, hilfe: 'steht vorn im Geheimalphabet' })];
      case 'zaun': return [richtung(), text(), mitZaehler('schluessel', 'Zeilen', 2, 20)];
      case 'spalten': return [richtung(), text(), feld('schluessel', 'Schlüsselwort oder Anzahl der Spalten', { breite: 22 }), !ent && haken('fuell', 'Leere Felder mit X füllen')];
      case 'xor': return [richtung(), text(ent ? 'als Hexadezimalzahlen, zum Beispiel 1B 0F 33' : null), feld('schluessel', 'Schlüssel', { breite: 26, hilfe: z().hex ? 'Hexadezimalzahlen, zum Beispiel 4A 0F' : null }), h('div', { class: 'feld' }, 'Schlüssel als', schalterreihe([['text', 'Text'], ['hex', 'Hexadezimal']], z().hex ? 'hex' : 'text', schluesselAls, { name: 'Schlüssel geschrieben als' })), !ent && knopf('wuerfel', 'Zufällig, so lang wie der Text', () => { const l = K.bytes(z().text).length; if (!l) { feldFehler(felder.text, 'Schreib zuerst einen Text.'); felder.text.focus(); return; } z().schluessel = K.hex([...crypto.getRandomValues(new Uint8Array(l))]); z().hex = true; neu(); })]; // ein One-Time-Pad braucht Zufallsbytes, keine Zufallsbuchstaben
      case 'aes': return [richtung(), feld('text', ent ? 'Geheimtext' : 'Klartext', { lang: true, hilfe: 'Bytes als Hexadezimalzahlen, jedes ist ein Block' }), feld('schluessel', 'Schlüssel, 1 Byte', { breite: 6 }), h('div', { class: 'feld' }, 'Betriebsmodus', wahl('modus', [['ECB', 'ECB'], ['CBC', 'CBC']], 'Betriebsmodus')), z().modus === 'CBC' && feld('iv', 'Initialisierungsvektor (IV)', { breite: 6 })];
      /*[k-zahlen*/
      case 'rsa': return [richtung(), feld('p', 'Primzahl p', { zahl: true, breite: 10 }), feld('q', 'Primzahl q', { zahl: true, breite: 10 }), feld('e', 'e', { zahl: true, breite: 10 }), knopf('wuerfel', 'Neue Primzahlen', () => zufallsPrimen(z().code === 'ascii' ? 60 : 40)), feld('text', ent ? 'Geheimtext' : 'Nachricht', { lang: true, hilfe: ent ? 'Zahlen mit Leerzeichen dazwischen' : 'Text oder Zahlen' }), h('div', { class: 'feld' }, 'Buchstaben als Zahlen', wahl('code', [['abc', 'A = 0 bis Z = 25'], ['ascii', 'ASCII']], 'Zahlen für Buchstaben'))];
      case 'dh': return [feld('p', 'Primzahl p', { zahl: true, breite: 12 }), feld('g', 'Basis g', { zahl: true, breite: 12 }), feld('a', 'Geheime Zahl von Alice, a', { zahl: true, breite: 12 }), feld('b', 'Geheime Zahl von Bob, b', { zahl: true, breite: 12 })];
      case 'signatur': return [feld('p', 'Primzahl p', { zahl: true, breite: 10 }), feld('q', 'Primzahl q', { zahl: true, breite: 10 }), feld('e', 'e', { zahl: true, breite: 10 }), feld('text', 'Nachricht, die Alice signiert', { lang: true }), h('div', { class: 'kr-senden' }, knopf('vor', 'Mit Signatur an Bob senden', () => { const r = K.rechne('signatur', z()); if (r.fehler) { felder[r.feld]?.focus(); ergebnis.scrollIntoView({ block: 'nearest' }); return; } /* der Grund steht schon darunter */ z().angekommen = z().text; z().signatur = String(r.sig); neu(); melde('Angekommen. Ändere bei Bob die Nachricht und sieh, was passiert.'); }, { klasse: 'haupt' })), feld('angekommen', 'Nachricht, wie sie bei Bob ankommt', { lang: true }), feld('signatur', 'Signatur', { zahl: true, breite: 14 })];
      /*]*/
      case 'hash': return [feld('text', 'Text 1', { lang: true }), feld('text2', 'Text 2 zum Vergleichen', { lang: true }), feld('salz', 'Salt', { breite: 22, hilfe: 'kann leer bleiben' })];
      /*[k-knacken*/ case 'knacken': return knackEingaben(); /*]*/
      default: return [];
    }
  }
  /*[k-knacken*/
  function knackEingaben() {
    const a = z().art, l = [['caesar', 'Cäsar'], ['ersetzung', 'Geheimalphabet'], ['vigenere', 'Vigenère'], /*[k-zahlen*/ ['rsa', 'RSA'], /*]*/];
    const t = feld('text', 'Geheimtext', { lang: true, hilfe: a === 'rsa' ? 'Zahlen mit Leerzeichen dazwischen, kann leer bleiben' : null });
    return [wahl('art', l, 'Womit wurde verschlüsselt?'), t, a === 'caesar' && mitZaehler('schluessel', 'Schlüssel', 0, 25, (x) => K.caesarZahl(x) ?? 0), a === 'vigenere' && feld('schluessel', 'Schlüsselwort', { breite: 22 }), /*[k-auto*/ a === 'vigenere' && knopf('zauber', 'Schlüssel vorschlagen', () => { const da = K.nurAbc(z().text).length, noetig = z().laenge * 8; if (da < noetig) { feldFehler(felder.text, `Für Länge ${z().laenge} braucht es mindestens ${noetig} Buchstaben, du hast ${da}.`); felder.text.focus(); return; } z().schluessel = K.vorschlagSchluessel(z().text, z().laenge); neu(); }), /*]*/ a === 'rsa' && feld('n', 'n', { zahl: true, breite: 16 }), a === 'rsa' && feld('e', 'e', { zahl: true, breite: 10 }), a === 'ersetzung' && tauschFelder()];
  }
  function tauschFelder() {
    const l = [...K.ABC].map((c) => { const e = h('input', { type: 'text', maxlength: 1, autocomplete: 'off', 'aria-label': `${c} steht für`, value: z().tausch[c] ?? '' }); e.addEventListener('focus', () => e.select()); e.addEventListener('input', () => {
      // Was kein Buchstabe von A bis Z ist, wird nicht still verschluckt: Der alte Eintrag bleibt, darunter steht, warum
      const neu = [...e.value].at(-1) ?? ''; if (neu && !/^[a-z]$/i.test(neu)) { e.value = z().tausch[c] ?? ''; e.select(); doppelt(/^[äöüß]$/i.test(neu) ? 'Umlaute und ß gibt es hier nicht: Im Klartext steht AE, OE, UE oder SS.' : `Unter ${c} gehört ein Buchstabe von A bis Z, kein anderes Zeichen.`); return; }
      const w = neu.toUpperCase(); e.value = w; if (w) z().tausch[c] = w; else delete z().tausch[c]; ctx.geaendert(); merke(); rechne(); doppelt(); if (w) l[(K.ABC.indexOf(c) + 1) % 26].querySelector('input').focus(); }); return h('label', {}, c, e); });
    const sagt = h('p', { class: 'kr-doppelt', role: 'status' });
    const doppelt = (abgelehnt = '') => { const da = new Map(); for (const [von, nach] of Object.entries(z().tausch).sort()) da.set(nach, [...(da.get(nach) ?? []), von]); for (const x of l) { const e = x.querySelector('input'); e.classList.toggle('doppelt', !!e.value && da.get(e.value)?.length > 1); } sagt.textContent = abgelehnt || [...da].filter(([, v]) => v.length > 1).map(([n, v]) => `${n} ist ${v.length > 2 ? `${v.length}-mal` : 'zweimal'} vergeben (für ${v.slice(0, -1).join(', ')} und ${v.at(-1)}).`).join(' '); }; doppelt();
    return h('div', { class: 'feld lang' }, 'Was steht wofür? Oben der Geheimtext, darunter dein Klartext.', h('div', { class: 'kr-tausch' }, l), sagt, h('div', {}, knopf('weg', 'Alle leeren', () => { z().tausch = {}; neu(); }, { klasse: 'still' })));
  }
  /*]*/

  // ---------------------------------------------------------------- Ergebnis und Bild
  function baue() {
    if (!gibtEs(s.offen)) { s.offen = 'caesar'; bank.setze('caesar'); } felder = {}; ergebnis = h('div', { class: 'kr-ergebnis', role: 'status' }); bild = h('div', { class: 'kr-bild' });
    blatt.replaceChildren(h('header', { class: 'wb-kopf' }, h('h2', {}, K.TITEL[s.offen]), h('p', {}, ERKLAERT[s.offen])), h('div', { class: 'wb-eingaben' }, eingaben().filter(Boolean)), ergebnis, bild); rechne();
  }
  /** Den Schlüssel beim Umschalten mitnehmen: dieselben Bytes, anders geschrieben. Zufallsbytes lassen sich nicht als Text schreiben. */
  const schluesselAls = (w) => {
    const q = z(), hex = w === 'hex'; let weg = false; if (hex === !!q.hex) return;
    if (hex) q.schluessel = K.hex(K.bytes(q.schluessel)); else { const b = K.liesHex(q.schluessel), t = b && K.textAus(b), geht = t !== null && !/[\u0000-\u001f\ufffd]/.test(t); weg = !geht; q.schluessel = geht ? t : ''; }
    q.hex = hex; neu(); if (weg) melde('Diese Bytes lassen sich nicht als Text schreiben, das Feld ist jetzt leer.', '', ['Rückgängig', () => hist.undo()]);
  };
  function weiter(r) {
    const a = s.offen, t = z().ent ? r.klar ?? r.ergebnis : r.ergebnis, l = [knopf('kopie', 'Kopieren', () => kopiere(t))];
    // RSA merkt sich, ob Zahlen verschlüsselt wurden: Dann kommen beim Entschlüsseln wieder Zahlen heraus, auch kleine
    if (a !== 'knacken') l.push(knopf('tausch', z().ent ? 'Wieder verschlüsseln' : 'Zurück entschlüsseln', () => { /*[k-zahlen*/ if (a === 'rsa' && !z().ent) z().zahlen = z().code !== 'ascii' && /^[\d\s,;]+$/.test(z().text); /*]*/ z().text = t; z().ent = !z().ent; i = 0; neu(); }));
    /*[k-knacken*/ if (!z().ent && ['caesar', 'vigenere', 'ersetzung'].includes(a)) l.push(knopf('lupe', 'Ohne Schlüssel knacken', () => { s.knacken = { ...K.leer().knacken, text: r.ergebnis, art: a, schluessel: '' }; s.offen = 'knacken'; neu(); })); /*]*/
    return h('div', { class: 'kr-weiter' }, l);
  }
  function rechne() {
    const a = s.offen, r = K.rechne(a, z()), f = r.fehler ?? r.fehler2, n = Z.stellen(a, z(), r); i = Math.min(i, Math.max(0, n - 1));
    const sag = z().ent || a === 'knacken' ? 'Klartext' : 'Geheimtext', leer = !r.ergebnis || (a !== 'dh' && !z().text);
    ergebnis.className = 'kr-ergebnis' + (f ? ' schlecht' : ''); ergebnis.hidden = ['dh', 'hash', 'signatur'].includes(a) ? !f : false;
    // RSA: Zahlen und Buchstaben bedeuten dasselbe, die jeweils andere Schreibweise steht darunter
    let auch = ''; /*[k-zahlen*/ if (r.buchstaben) auch = `Als Buchstaben (A = 0): ${r.buchstaben}`; else if (a === 'rsa' && r.klar) auch = `Als Zahlen: ${r.ergebnis}`; /*]*/
    // das betroffene Feld rot umranden; der Text dazu steht im Ergebniskasten darunter (ein noch leeres Feld bleibt, wie es ist)
    for (const [k, e] of Object.entries(felder)) if ((k === r.feld && (f || r.sigFehler) && e.value.trim())) e.setAttribute('aria-invalid', 'true'); else if (e.getAttribute('aria-invalid') && !e.closest('label')?.nextElementSibling?.classList.contains('feldfehler')) e.removeAttribute('aria-invalid');
    ergebnis.replaceChildren(...(f ? [h('p', {}, f)] : leer ? [h('b', {}, sag), h('p', { class: 'hilfe' }, a === 'knacken' ? (r.d ? 'Der Schlüssel ist gefunden. Füge oben einen Geheimtext ein, um ihn zu lesen.' : z().text ? 'Such unten den Schlüssel. Hier erscheint dann der Klartext.' : 'Füge oben einen Geheimtext ein.') : 'Schreib oben einen Text. Hier erscheint das Ergebnis.')] : [h('b', {}, sag), h('output', { class: 'mono' }, r.klar ?? r.ergebnis), auch && h('p', { class: 'hilfe' }, auch), r.hinweis && h('p', { class: 'kr-hinweis' }, r.hinweis), weiter(r)].filter(Boolean)));
    let t = ''; /*[k-knacken*/ if (a === 'knacken') t = z().art === 'rsa' ? '' : !K.nurAbc(z().text) ? '' : { caesar: Z.knackCaesar, ersetzung: Z.knackErsetzung, vigenere: Z.knackVigenere }[z().art](z()); /*[k-zahlen*/ if (a === 'knacken' && z().art === 'rsa') t = Z.knackRsa(z(), r); /*]*/ /*]*/
    if (a !== 'knacken') t = (n || !z().text || ['zaun', 'spalten', 'dh', 'hash', 'signatur'].includes(a) || f) && Z.verfahrenBild(a, z(), r, i); const offen = [...bild.querySelectorAll('details')].map((x) => x.open), rollt = [...bild.querySelectorAll('.kr-roll')].map((x) => x.scrollLeft); bild.innerHTML = t || ''; bild.querySelectorAll('details').forEach((x, j) => { if (j in offen) x.open = offen[j]; }); bild.querySelectorAll('.kr-roll').forEach((x, j) => zurMarke(x, rollt[j] ?? 0, n > 1));
    if (n > 1 && a !== 'aes' && !f) bild.prepend(h('div', { class: 'kr-stelle' }, knopf('zurueck', 'Vorige Stelle', () => geh(-1), { nurSymbol: true }), h('span', {}, `Stelle ${i + 1} von ${n}`), knopf('vor', 'Nächste Stelle', () => geh(1), { nurSymbol: true })));
  }
  /** Rollstand einer neu gezeichneten Tabelle behalten; beim Durchschalten kommt eine verdeckte Markierung in die Mitte */
  const zurMarke = (roll, alt, folgen) => { roll.scrollLeft = alt; const m = folgen && roll.querySelector('td.an, td.treffer'); if (!m) return; const a = m.getBoundingClientRect(), b = roll.getBoundingClientRect(), kopf = roll.querySelector('.kr-tafel th')?.offsetWidth ?? 0; if (a.left < b.left + kopf || a.right > b.right) roll.scrollLeft += a.left - b.left - (roll.clientWidth - a.width) / 2; };
  // Die Knöpfe entstehen beim Zeichnen neu, der Fokus geht danach an denselben zurück
  const geh = (d) => { const n = Z.stellen(s.offen, z(), K.rechne(s.offen, z())); i = K.mod(i + d, n); rechne(); bild.querySelectorAll('.kr-stelle button')[d < 0 ? 0 : 1]?.focus({ preventScroll: true }); };
  blatt.addEventListener('click', (e) => {
    const q = e.target.closest('[data-i], [data-k], [data-n], [data-g]'); if (!q || !bild.contains(q)) return; const d = q.dataset;
    if (d.i) { i = +d.i; rechne(); bild.querySelector(`button[data-i="${i}"]`)?.focus({ preventScroll: true }); return; }
    /*[k-knacken*/ if (d.k) { z().schluessel = d.k; if (felder.schluessel) felder.schluessel.value = d.k; } if (d.n) { if (felder.text) feldFehler(felder.text, ''); z().laenge = +d.n; z().schluessel = K.nurAbc(z().schluessel).slice(0, +d.n); if (felder.schluessel) felder.schluessel.value = z().schluessel; }
    if (d.g) { const k = [...K.nurAbc(z().schluessel).padEnd(z().laenge, 'A')]; k[+d.g] = K.ABC[K.mod(K.ABC.indexOf(k[+d.g]) + +d.d, 26)]; z().schluessel = k.join(''); felder.schluessel.value = z().schluessel; }
    hist.merke(); ctx.geaendert(); rechne(); const wo = d.g ? `[data-g="${d.g}"][data-d="${d.d}"]` : d.k ? `[data-k="${d.k}"]` : `[data-n="${d.n}"]`; bild.querySelector(wo)?.focus({ preventScroll: true }); /*]*/
  });
  baue(); hist.neu?.();
  return { holen: () => s, setzen(n) { s = K.voll(n); i = 0; bank.setze(s.offen); baue(); hist.neu?.(); }, weg() { window.removeEventListener('keydown', tasten); } };
}
