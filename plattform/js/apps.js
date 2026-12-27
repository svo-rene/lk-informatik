// Verzeichnis der Werkzeuge. Eine neue App braucht einen Eintrag hier, ein Bild in bilder.js und apps/<name>/ansicht.js.
export const NAME = 'Informatiklabor';
export const APPS = {
  /*[app-bloecke*/ bloecke: { titel: 'Blöcke', text: 'Programme aus Blöcken bauen: Käfer und Schildkröte steuern, eigene Spiele entwickeln, daneben das Struktogramm und Python', kurz: 'Programme aus Blöcken bauen', k: '#ff92bb', ki: '#380b20' }, /*]*/
  /*[app-python*/ python: { titel: 'Python', text: 'Programmieren mit Debugger, Turtle, Kara, Fenstern und GUI-Designer', kurz: 'Programme schreiben und ausführen', k: '#2a50d8', ki: '#ffffff' }, /*]*/
  /*[app-web*/ web: { titel: 'Webseiten', text: 'Seiten mit HTML, CSS und JavaScript schreiben und das Ergebnis sofort daneben sehen', kurz: 'Seiten mit HTML und CSS schreiben', k: '#86d6f2', ki: '#06283a' }, /*]*/
  /*[app-zahlen*/ zahlen: { titel: 'Zahlen', text: 'Binär- und Hexadezimalzahlen, Rechnen im Zweierkomplement, Kommazahlen, Zeichen, Pixelbilder und Speichergrößen', kurz: 'Zahlen, Zeichen und Bilder als Bits', k: '#bfdc4f', ki: '#1b2400' }, /*]*/
  /*[app-logik*/ logik: { titel: 'Logik', text: 'Schaltungen aus Gattern und Flipflops bauen, Wahrheitstabellen und Formeln ablesen', kurz: 'Schaltungen aus Gattern und Flipflops bauen', k: '#d63f1a', ki: '#ffffff' }, /*]*/
  /*[app-rechner*/ rechner: { titel: 'Modellrechner', text: 'Ein kleiner Von-Neumann-Rechner: Programme in Assembler schreiben und jeden Takt in Registern und Speicher verfolgen', kurz: 'Assembler und Prozessor Takt für Takt', k: '#6a4fd0', ki: '#ffffff' }, /*]*/
  /*[app-netz*/ netz: { titel: 'Netzwerke', text: 'Rechner verkabeln, Adressen vergeben, Server einrichten und die Pakete dabei beobachten', kurz: 'Rechner verkabeln und Netze einrichten', k: '#0b5a5e', ki: '#ffffff' }, /*]*/
  /*[app-krypto*/ krypto: { titel: 'Verschlüsseln', text: 'Von Cäsar und Vigenère bis RSA und Diffie-Hellman: verschlüsseln, unterschreiben und Geheimtexte knacken', kurz: 'Geheimtexte schreiben und knacken', k: '#232836', ki: '#ffffff' }, /*]*/
  /*[app-daten*/ daten: { titel: 'Datenbank', text: 'SQLite-Datenbanken öffnen oder selbst anlegen, Daten ansehen, SQL-Abfragen schreiben und Beziehungen zwischen Tabellen zeigen', kurz: 'Daten ansehen und mit SQL abfragen', k: '#5b1f4d', ki: '#ffffff' }, /*]*/
  /*[app-diagramme*/ diagramme: { titel: 'Diagramme', text: 'ER-Modelle, Klassendiagramme, Struktogramme, Ablaufpläne, Netzpläne und mehr zeichnen und umwandeln', kurz: 'Modelle und Abläufe zeichnen', k: '#1f7a4d', ki: '#ffffff' }, /*]*/
  /*[app-automaten*/ automaten: { titel: 'Automaten', text: 'Endliche Automaten, Kellerautomaten, Turingmaschinen, Grammatiken und reguläre Ausdrücke', kurz: 'Automaten zeichnen', k: '#ffc629', ki: '#1d1600' }, /*]*/
  /*[app-ki*/ ki: { titel: 'KI', text: 'Einen Computer mit eigenen Daten trainieren: k nächste Nachbarn, Entscheidungsbaum, neuronales Netz und Clustern', kurz: 'Mit eigenen Daten trainieren', k: '#ff9c40', ki: '#2b1300' }, /*]*/
};
/** Die eigenen Apps des Labors, in der Reihenfolge der Startseite. */
export const KERN = Object.keys(APPS);
/** Simulationen der Kursseite: trägt bauen.py beim Einbinden ein. Sie öffnen sich wie eine App, haben aber keinen Stand. */
export const SIMULATIONEN = JSON.parse(globalThis.document?.querySelector('#simulationen')?.textContent || '[]');
for (const s of SIMULATIONEN) APPS[s.slug] = { ...s, extern: true };
const rahmen = (s) => ({ leer: () => ({}), bild: () => '', pruefe: () => [], mount(el) {
  const f = document.createElement('iframe'); f.className = 'simulation'; f.title = s.titel; f.src = s.link + '?vollseite'; f.allow = 'fullscreen'; el.append(f);
  return { holen: () => ({}), setzen() {}, weg() { f.remove(); } };
} });
const geladen = {}, LADER = {
  /*[app-automaten*/ automaten: () => import('../apps/automaten/ansicht.js'), /*]*/
  /*[app-netz*/ netz: () => import('../apps/netz/ansicht.js'), /*]*/
  /*[app-python*/ python: () => import('../apps/python/ansicht.js'), /*]*/
  /*[app-logik*/ logik: () => import('../apps/logik/ansicht.js'), /*]*/
  /*[app-daten*/ daten: () => import('../apps/daten/ansicht.js'), /*]*/
  /*[app-diagramme*/ diagramme: () => import('../apps/diagramme/ansicht.js'), /*]*/
  /*[app-bloecke*/ bloecke: () => import('../apps/bloecke/ansicht.js'), /*]*/
  /*[app-krypto*/ krypto: () => import('../apps/krypto/ansicht.js'), /*]*/
  /*[app-web*/ web: () => import('../apps/web/ansicht.js'), /*]*/
  /*[app-zahlen*/ zahlen: () => import('../apps/zahlen/ansicht.js'), /*]*/
  /*[app-rechner*/ rechner: () => import('../apps/rechner/ansicht.js'), /*]*/
  /*[app-ki*/ ki: () => import('../apps/ki/ansicht.js'), /*]*/
};
/** Ansicht einer App nachladen: { leer(), mount(el, ctx), bild(stand), pruefe(stand, spec) } */
export const ladeApp = (name) => (geladen[name] ??= APPS[name].extern ? Promise.resolve(rahmen(APPS[name])) : LADER[name]().then((m) => m.default));
