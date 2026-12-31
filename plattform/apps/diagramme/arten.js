// Die Diagrammarten: welche Formen und Verbindungen es gibt und wie ein Blatt neu beginnt.
const verb = (titel, o = {}) => ({ titel, ...o });
export const GRUPPEN = ['Daten', 'Klassen und Objekte', 'Abläufe', 'Projekte', 'Weitere'];
export const ARTEN = {
  /*[art-erm*/ erm: { titel: 'ER-Modell', gruppe: 'Daten', formen: ['entitaet', 'beziehung', 'attribut', 'isa', 'notiz'], linie: 'gerade', kanten: { linie: verb('Linie', { fett: true }) }, info: 'Setze eine Entität (genauer: einen Entitätstyp) und zieh vom blauen Pfeil zu einer zweiten: Die Raute dazwischen, der Beziehungstyp, kommt von selbst.' }, /*]*/
  /*[art-relationen*/ relationen: { titel: 'Relationenmodell', gruppe: 'Daten', formen: ['tabelle', 'notiz'], linie: 'eckig', kanten: { fk: verb('Fremdschlüssel', { von: 'kraehe', nach: 'eins' }), einseins: verb('1:1', { von: 'eins', nach: 'eins' }), linie: verb('Linie') }, info: 'Setze eine Relation. Zieh vom blauen Pfeil zu einer anderen, dann entsteht dort der Fremdschlüssel.' }, /*]*/
  /*[art-klassen*/ klassen: { titel: 'Klassendiagramm', gruppe: 'Klassen und Objekte', formen: ['klasse', 'notiz'], linie: 'eckig', kanten: { assoziation: verb('Assoziation'), gerichtet: verb('Gerichtete Assoziation', { nach: 'offen' }), aggregation: verb('Aggregation', { von: 'raute' }), komposition: verb('Komposition', { von: 'vollraute' }), vererbung: verb('Vererbung', { nach: 'dreieck' }), realisierung: verb('Interface umsetzen', { nach: 'dreieck', dash: true }), abhaengig: verb('Abhängigkeit', { nach: 'offen', dash: true }) }, info: 'Setze eine Klasse. Verbindungen ziehst du am blauen Pfeil, die Art stellst du danach oben ein.' }, /*]*/
  /*[art-objekte*/ objekte: { titel: 'Objektdiagramm', gruppe: 'Klassen und Objekte', formen: ['objekt', 'notiz'], linie: 'eckig', kanten: { verweis: verb('Verweis', { nach: 'offen' }), linie: verb('Verbindung') }, info: 'Setze ein Objekt und trag seine Attributwerte ein.' }, /*]*/
  /*[art-sequenz*/ sequenz: { titel: 'Sequenzdiagramm', gruppe: 'Klassen und Objekte', eigen: true, info: 'Setze zwei Teilnehmer und zieh dann von einer Lebenslinie zur anderen.' }, /*]*/
  /*[art-anwendungsfall*/ anwendungsfall: { titel: 'Anwendungsfalldiagramm', gruppe: 'Klassen und Objekte', formen: ['akteur', 'fall', 'bereich', 'notiz'], linie: 'gerade', kanten: { linie: verb('Beziehung'), include: verb('«include»', { nach: 'offen', dash: true, stereo: '«include»' }), extend: verb('«extend»', { nach: 'offen', dash: true, stereo: '«extend»' }), vererbung: verb('Generalisierung', { nach: 'dreieck' }) }, info: 'Setze Akteure und Anwendungsfälle. Der Rahmen steht für das System.' }, /*]*/
  /*[art-aktivitaet*/ aktivitaet: { titel: 'Aktivitätsdiagramm', gruppe: 'Abläufe', formen: ['start', 'aktion', 'entscheidung', 'balken', 'ende', 'bahn', 'notiz'], linie: 'eckig', kanten: { fluss: verb('Kontrollfluss', { nach: 'pfeil' }) }, info: 'Beginne mit dem Startpunkt und zieh von dort zur ersten Aktion.' }, /*]*/
  /*[art-zustand*/ zustand: { titel: 'Zustandsdiagramm', gruppe: 'Abläufe', formen: ['start', 'zustand', 'ende', 'notiz'], linie: 'gerade', kanten: { uebergang: verb('Übergang', { nach: 'pfeil' }) }, info: 'Setze Zustände und verbinde sie mit Übergängen: Ereignis [Bedingung] / Aktion.' }, /*]*/
  /*[art-pap*/ pap: { titel: 'Programmablaufplan', gruppe: 'Abläufe', formen: ['grenze', 'anweisung', 'verzweigung', 'einaus', 'unterprogramm', 'verbinder', 'notiz'], linie: 'eckig', kanten: { fluss: verb('Ablauf', { nach: 'pfeil' }) }, info: 'Beginne mit „Start/Ende“ und zieh vom blauen Pfeil nach unten auf die freie Fläche.' }, /*]*/
  /*[art-struktogramm*/ struktogramm: { titel: 'Struktogramm', gruppe: 'Abläufe', eigen: true }, /*]*/
  /*[art-baum*/ baum: { titel: 'Baum', gruppe: 'Weitere', formen: ['kreis', 'blatt', 'notiz'], linie: 'gerade', kanten: { ast: verb('Kante'), pfeil: verb('Pfeil', { nach: 'pfeil' }) }, info: 'Setze die Wurzel. Tab fügt ein Kind an. Enter bestätigt den Text, noch einmal Enter fügt ein Geschwister an.' }, /*]*/
  /*[art-netzplan*/ netzplan: { titel: 'Netzplan', gruppe: 'Projekte', formen: ['paket', 'notiz'], linie: 'eckig', kanten: { folgt: verb('Nachfolger', { nach: 'pfeil' }) }, info: 'Setze Arbeitspakete mit Dauer und verbinde sie in der Reihenfolge. Zeiten, Puffer und kritischer Pfad werden gerechnet.' }, /*]*/
  /*[art-gantt*/ gantt: { titel: 'Gantt-Diagramm', gruppe: 'Projekte', eigen: true, info: 'Setze einen Vorgang. Den Balken verschiebst du mit der Maus oder dem Finger, am rechten Rand änderst du die Dauer.' }, /*]*/
  /*[art-kanban*/ kanban: { titel: 'Kanban-Board', gruppe: 'Projekte', eigen: true }, /*]*/
  /*[art-mindmap*/ mindmap: { titel: 'Mindmap', gruppe: 'Weitere', formen: ['thema'], linie: 'mind', kanten: { ast: verb('Ast') }, info: 'Setze das Thema. Tab fügt einen Ast an. Enter bestätigt den Text, noch einmal Enter fügt ein Geschwister an.' }, /*]*/
  /*[art-syntax*/ syntax: { titel: 'Syntaxdiagramm', gruppe: 'Weitere', eigen: true }, /*]*/
  /*[art-frei*/ frei: { titel: 'Freies Diagramm', gruppe: 'Weitere', formen: ['rechteck', 'rund', 'ellipse', 'raute', 'speicher', 'akteur', 'bereich', 'text', 'notiz'], linie: 'eckig', kanten: { pfeil: verb('Pfeil', { nach: 'pfeil' }), linie: verb('Linie'), doppelt: verb('Doppelpfeil', { von: 'pfeil', nach: 'pfeil' }), gestrichelt: verb('Gestrichelt', { nach: 'offen', dash: true }) }, info: 'Setze Formen aus der Leiste und verbinde sie am blauen Pfeil.' }, /*]*/
};
export const istGraph = (art) => !ARTEN[art].eigen;
export const NEUTEXT = { entitaet: 'Entität', beziehung: 'hat', attribut: 'Attribut', tabelle: 'Relation', klasse: 'Klasse', objekt: 'objekt: Klasse', akteur: 'Akteur', fall: 'Anwendungsfall', bereich: 'System', bahn: 'Bereich', aktion: 'Aktion', zustand: 'Zustand', grenze: 'Start', anweisung: 'Anweisung', verzweigung: 'Bedingung?', einaus: 'Eingabe: x', unterprogramm: 'Unterprogramm', verbinder: 'A', kreis: '1', blatt: 'Ergebnis', paket: 'Paket', thema: 'Thema', text: 'Text', notiz: 'Notiz' };
export function neuesBlatt(art, name) {
  const b = { art, name: name ?? ARTEN[art].titel };
  if (art === 'sequenz') return { ...b, teilnehmer: [], schritte: [] };
  if (art === 'struktogramm') return { ...b, titel: 'Hauptprogramm', block: [] };
  if (art === 'syntax') return { ...b, text: 'Zahl = [ "-" ] Ziffer { Ziffer } ;\nZiffer = "0" | "1" | "2" | "3" ;' };
  if (art === 'gantt') return { ...b, einheit: 'Tag', vorgaenge: [] };
  if (art === 'kanban') return { ...b, spalten: [{ id: 's1', titel: 'To Do' }, { id: 's2', titel: 'In Bearbeitung', limit: 3 }, { id: 's3', titel: 'Erledigt' }], karten: [] };
  return { ...b, knoten: [], kanten: [] };
}
export const leer = () => ({ offen: 0, blaetter: [neuesBlatt(Object.keys(ARTEN)[0])] });
