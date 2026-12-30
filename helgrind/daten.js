'use strict';
// Alle Spielwerte an einem Ort. Zum Balancieren reicht diese Datei.

// Schwierigkeit: hier drehen, wenn das Spiel zu leicht oder zu schwer ist
const SCHWER = {
  leben:2, lebenJeTiefe:1.35,        // Gegnerleben und Wachstum je Tiefe
  schaden:2.2, schadenJeTiefe:1.14,   // Gegnerschaden und Wachstum je Tiefe
  anzahl:90, anzahlJeTiefe:15, gleichzeitig:70, gleichzeitigJeTiefe:6,
  boden:32, bodenJeTiefe:1.05,         // Schaden der Bodenzeichen
  boss:19500, mini:7000, xp:.62, gold:19
};
// Sanfter Einstieg auf Ebene 1: Anteil der Monster, ihres Schadens und Lebens im ersten, zweiten, dritten … Raum.
// In den ersten retter Räumen übersteht man außerdem einmal je Raum einen tödlichen Treffer, vor Raum elite+1 kommen in normalen Räumen keine Elitegegner. Jede Niederlage in einem Raum macht seine Monster dort 15 % schwächer.
// Danach läuft die Hilfe aus: Bis Raum halb rettet sie noch, aber mit weniger Leben. boss: Leben des ersten Bosses.
const ANFANG = { menge:[.35,.45,.55,.65,.75,.82,.88,.94], schaden:[.18,.24,.32,.42,.5,.58,.66,.74,.82,.9], leben:[1,1,1,.75,.8,.85,.9,.95], retter:6, halb:10, elite:4, boss:.8 };
// Ebene 2 und 3 beginnen wie gehabt. Ab dem vierten Raum wird jeder weitere etwas schwerer. Es zählt, wie viele Räume der Ebene schon geschafft sind. Bei Bossen gilt nur der Anteil boss. start -1: Der allererste Raum ist noch leichter.
const ANSTIEG = { ab:2, leben:{ 2:.15, 3:.13 }, schaden:{ 2:.175, 3:.15 }, boss:{ 2:.4, 3:.2 }, start:{ 2:-1, 3:0 } };
// Bosse und Minibosse: Was über anteil ihres Lebens pro Sekunde hinausgeht, wirkt immer schwächer. So zeigen sie ihre Angriffe auch bei starken Helden.
const DECKEL = { boss:1/30, mini:1/14, rest:.25 };
// Ab dem fünften Fluch werden alle Monster zusätzlich stärker, je weiterem Fluch um so viel
const FLUCHLAST = { ab:4, je:.08 };
// So viele Funde nimmt Frieda auf einmal
const STAPEL_MAX = 6;

// Ein Baum für alle, von oben nach unten: Auf eine Ebene mit einfachen Talenten folgt eine mit starken.
// Die nächste Ebene öffnet sich, wenn in jeder einfachen Ebene darüber EBENE_AB Punkte stecken. nimm: so viele starke Talente darf man hier höchstens haben.
// Was zur Wahl steht, hängt nie davon ab, was man vorher genommen hat. T_(id, Name, Bild, Ränge, Werte, Faktoren, Wirkung, Nachteil)
// Werte werden addiert, Faktoren malgenommen: { schaden:.3, takt:-.15 } heißt 30 % mehr Schaden und 15 % weniger Angriffstempo.
const T_ = (id, name, bild, max, w={}, m={}, gut='', schlecht='') => ({ id, name, bild, max, w, m, gut, schlecht });
const TALENTE = [
  { k:[
    T_('wucht','Wucht','schwert',5,{schaden:.08}),
    T_('leicht','Leichtfuß','stiefel',5,{tempo:.04}),
    T_('weite','Weite','kreis',5,{flaeche:.04}),
    T_('zaeh','Standfest','herz',5,{leben:14}),
    T_('hand','Flinke Hände','uhr',5,{takt:.04}) ] },
  { nimm:2, k:[
    T_('windhund','Windhund','fluegel',1,{},{tempo:.3,flaeche:-.1}),
    T_('weitblick','Weitblick','kreis',1,{},{flaeche:.3,tempo:-.1}),
    T_('schwer','Schwere Hiebe','hammer',1,{},{schaden:.3,takt:-.15}),
    T_('flink','Schnelle Hiebe','blitz',1,{},{takt:.3,schaden:-.1}),
    T_('fell','Dickes Fell','herz',1,{},{leben:.35,tempo:-.1}),
    T_('haendler','Guter Handel','muenze',1,{},{},'Doppeltes Gold aus Fragen','−8 % Chance auf die nächste Farbe') ] },
  { k:[
    T_('praezision','Gut gezielt','ziel',3,{krit:.05,schaden:.03}),
    T_('panzer','Panzer','schild',3,{panzer:.05,leben:5}),
    T_('feder','Sprungfeder','pfeil',3,{tempo:.02},{},'Dash lädt 15 % schneller'),
    T_('quelle','Quelle','tropfen',3,{regen:.8,leben:5}),
    T_('schwung','Schwung','fluegel',3,{tempo:.02},{},'+7 % Schaden, solange du läufst'),
    T_('nase','Goldnase','muenze',5,{schaden:.02},{},'+10 % Gold aus Fragen') ] },
  { nimm:2, k:[
    T_('breit','Weiter Schwung','kreis',1,{},{flaeche:.35,takt:-.1}),
    T_('gepaeck','Leichtes Gepäck','stiefel',1,{},{tempo:.15,takt:.15,leben:-.15}),
    T_('raub','Raubtier','totenkopf',1,{},{},'Besiegte Gegner heilen dich um 0,6 %','Deine Heilung pro Sekunde fällt aus'),
    T_('nachbrand','Feuerteufel','flamme',1,{},{},'Brand macht doppelten Schaden','Direkte Treffer machen 8 % weniger Schaden'),
    T_('satz','Riesensprung','pfeil',1,{},{},'Dein Dash reicht doppelt so weit','Er lädt 40 % langsamer'),
    T_('gruendlich','Gründlich','lupe',1,{},{},'+10 % Chance auf die nächste Farbe','40 % weniger Gold aus Fragen') ] },
  { k:[
    T_('vollstrecker','Bossbezwinger','krone',3,{schaden:.03},{},'+10 % Schaden an Elite und Bossen'),
    T_('funke','Funkenflug','flamme',3,{schaden:.03},{},'Treffer setzen Gegner mit 3 % Chance in Brand'),
    T_('blut','Kleine Stärkung','tropfen',3,{leben:8},{},'Besiegte Gegner heilen dich um 0,2 %'),
    T_('magnet','Magnet','magnet',3,{tempo:.02},{},'+35 % Sammelradius'),
    T_('lehre','Schnell gelernt','buch',5,{leben:5},{},'+6 % XP'),
    T_('joker','Joker','stern',3,{leben:8},{},'+1 Joker je geräumtem Raum') ] },
  { nimm:1, krass:1, k:[
    T_('sturm','Sturmläufer','fluegel',1,{},{},'60 % mehr Schaden, solange du läufst','60 % weniger, wenn du stehst'),
    T_('wurzel','Wurzeln schlagen','berg',1,{},{},'Stehst du still, machst du doppelten Schaden und erleidest 40 % weniger','Im Laufen 35 % weniger Schaden'),
    T_('welt','Alles brennt','flamme',1,{},{},'Jeder Treffer setzt in Brand, und Brand macht dreifachen Schaden','Direkte Treffer machen 30 % weniger Schaden'),
    T_('glas','Glaskanone','bombe',1,{},{schaden:.7,leben:-.45}),
    T_('einzel','Einzelkämpfer','ziel',1,{},{},'Für jeden stillgelegten Skill macht der letzte 90 % mehr Schaden','Nur dein Skill mit der höchsten Stufe wirkt') ] },
  { k:[
    T_('kette','Kettenreaktion','kette',1,{schaden:.08},{},'Jeder vierte besiegte Gegner explodiert'),
    T_('stachel','Stachelhaut','bombe',1,{leben:20},{},'Wer dich trifft, löst eine Explosion aus'),
    T_('sturmdash','Sturmdash','pfeil',1,{schaden:.06},{},'Dein Dash verletzt alle Gegner auf dem Weg'),
    T_('meister','Meisterschüler','buch',1,{schaden:.06},{},'Je Fund ein zweiter Versuch'),
    T_('reif','Klirrende Kälte','flocke',3,{flaeche:.02},{},'Gebremste Gegner erleiden +10 % Schaden'),
    T_('ladung','Unter Strom','blitz',3,{takt:.03},{},'Treffer schocken Gegner mit 2 % Chance') ] },
  { nimm:2, k:[
    T_('jagd','Bossjäger','krone',1,{},{},'60 % mehr Schaden an Elite und Bossen','15 % weniger Schaden an allen anderen'),
    T_('schnitter','Rudelschreck','totenkopf',1,{},{},'35 % mehr Schaden an gewöhnlichen Gegnern','25 % weniger an Elite und Bossen'),
    T_('tiefkalt','Tiefkühlung','flocke',1,{},{},'30 % mehr Schaden an gebremsten Gegnern','10 % weniger an allen anderen'),
    T_('eisen','Eiserne Haut','schild',1,{},{erlitten:-.25,takt:-.08}),
    T_('haken','Haken schlagen','stiefel',1,{},{},'Dein Dash lädt in der halben Zeit','Er reicht 30 % weniger weit'),
    T_('sammler','Sammelfieber','beutel',1,{},{},'30 % Chance auf einen Fund mehr je Raum','Funde haben einen Versuch weniger') ] },
  { k:[
    T_('klinge','Scharfe Klinge','schwert',3,{krit:.04,schaden:.02}),
    T_('baer','Bärenherz','herz',3,{leben:12,regen:.4}),
    T_('ausdauer','Ausdauer','uhr',3,{flaeche:.02},{},'Felder und Minen halten 15 % länger'),
    T_('fluechtig','Schwer zu fassen','schild',3,{tempo:.02,panzer:.03}),
    T_('glueck','Glückshand','wuerfel',3,{krit:.02},{},'+4 % Chance auf die nächste Farbe'),
    T_('schmiede','Schmiedekunst','hammer',3,{leben:8},{},'Schmieden kostet 12 % weniger') ] },
  { nimm:2, k:[
    T_('wuerfel','Würfelspieler','wuerfel',1,{},{},'Jeder Treffer macht zufällig bis zu 100 % mehr Schaden','oder bis zu 60 % weniger'),
    T_('nachhall','Dash-Attacke','schwert',1,{},{},'2 Sekunden nach einem Dash 60 % mehr Schaden','Sonst 10 % weniger'),
    T_('ueberspannt','Starkstrom','blitz',1,{},{flaeche:-.1},'Geschockte Gegner erleiden 60 % statt 25 % mehr Schaden'),
    T_('abgrund','Jetzt erst recht','totenkopf',1,{},{},'Unter halbem Leben 50 % mehr Schaden','Heilung pro Sekunde endet bei halbem Leben'),
    T_('lauf','Siegesserie','stern',1,{},{},'6 % mehr Schaden je richtiger Antwort in Folge, höchstens 48 %','10 % weniger nach einer falschen'),
    T_('felder','Dauerwirkung','uhr',1,{},{takt:-.12},'Felder und Minen halten 60 % länger') ] },
  { k:[
    T_('wind','Windläufer','fluegel',1,{tempo:.04},{},'Dein Lauftempo zählt auch als Schaden'),
    T_('meute','Allein gegen alle','totenkopf',1,{flaeche:.04},{},'+1 % Schaden je Gegner im Raum, höchstens 40 %'),
    T_('einklang','Perfekte Kombi','kette',1,{schaden:.05},{},'+12 % Schaden je laufender Kombi'),
    T_('chance','Zweite Chance','fluegel',1,{leben:25},{},'Überlebe einmal je Raum einen tödlichen Treffer'),
    T_('glut','Großes Feuer','flamme',3,{flaeche:.03,schaden:.03}),
    T_('auge','Sammlerauge','lupe',3,{flaeche:.03},{},'10 % Chance, dass ein Fund eine Farbe höher startet') ] },
  { nimm:1, krass:1, k:[
    T_('blutmagie','Gefährliche Kraft','tropfen',1,{},{schaden:.8},'','Im Kampf verlierst du 2,5 % Leben pro Sekunde'),
    T_('eiszeit','Eiszeit','flocke',1,{},{tempo:-.2},'Alle Gegner im Raum sind dauerhaft gebremst. Bosse auch'),
    T_('alles','Alles oder nichts','wuerfel',1,{krit:.1},{},'Kritische Treffer machen 3,5-mal statt doppelt so viel Schaden','Alle anderen Treffer machen 40 % weniger'),
    T_('nah','Ganz nah dran','faust',1,{},{},'70 % mehr Schaden an Gegnern dicht bei dir','40 % weniger an allen anderen'),
    T_('asket','Weniger ist mehr','berg',1,{},{},'Je leerem Ausrüstungsplatz 12 % mehr Schaden und 3 % weniger erlittener Schaden','Du kämpfst fast ohne Items') ] },
  { k:[
    T_('frosthaut','Frosthaut','schild',1,{leben:20},{},'Wer dich berührt, erstarrt kurz'),
    T_('kettenbrand','Kettenbrand','kette',1,{schaden:.05},{},'Brennende Gegner explodieren, wenn sie fallen'),
    T_('richter','Endspurt','ziel',1,{schaden:.06},{},'50 % mehr Schaden an Gegnern unter 25 % Leben'),
    T_('mut','Letzter Mut','schild',1,{leben:25},{},'Unter 35 % Leben erleidest du 40 % weniger Schaden'),
    T_('nebel','Nebelschritt','kreis',1,{},{},'Nach einem Dash bist du eine Sekunde lang unverwundbar'),
    T_('mehr','Feinarbeit','hammer',2,{schaden:.04},{},'Funde haben einen Versuch mehr') ] },
  { nimm:2, k:[
    T_('bluete','Topfit','herz',1,{},{},'Über 90 % Leben 35 % mehr Schaden','Darunter 10 % weniger'),
    T_('rache','Revanche','faust',1,{},{erlitten:.15},'4 Sekunden nach einem Treffer 60 % mehr Schaden'),
    T_('spreng','Sprengmeister','bombe',1,{},{flaeche:-.1},'Explosionen machen 2,5-mal so viel Schaden'),
    T_('roh','Rohe Kraft','faust',1,{},{schaden:.3},'','Deine Treffer entzünden, bremsen und schocken nicht mehr'),
    T_('rausch','Goldschatz','muenze',1,{},{},'1 % mehr Schaden je 40 Gold, das du behältst, höchstens 50 %','Skillstufen kosten 20 % mehr'),
    T_('fluch','Fluchjäger','totenkopf',1,{},{},'9 % mehr Schaden je Fluch, höchstens 72 %','8 % weniger ohne Fluch') ] },
  { k:[
    T_('spaeh','Falkenauge','lupe',3,{flaeche:.04,krit:.03}),
    T_('rausch3','Kampfgeist','tropfen',3,{takt:.05,schaden:.03}),
    T_('wuchs','Riesenwuchs','faust',3,{leben:15,schaden:.03}),
    T_('kurz','Kurzschluss','blitz',3,{takt:.04,krit:.02}),
    T_('ernte','Siegeszug','totenkopf',3,{tempo:.03,schaden:.04}),
    T_('schrein','Schreinfreund','stern',2,{takt:.04},{},'Schreine wirken 5 Sekunden länger') ] },
  { nimm:1, krass:1, k:[
    T_('tanz','Dash-Feuerwerk','schwert',1,{},{takt:-.2},'Jeder Dash löst alle deine Skills sofort aus'),
    T_('koloss','Koloss','faust',1,{},{leben:.25,takt:-.2},'Je 10 Leben 2 % mehr Schaden, höchstens 120 %'),
    T_('fels','Fels in der Brandung','berg',1,{},{erlitten:-.5,schaden:.15,tempo:-.3}),
    T_('chaos','Feuer, Eis, Blitz','wuerfel',1,{},{leben:-.25},'Jeder fünfte Treffer entzündet, bremst oder schockt'),
    T_('traeger','Schatzträger','krone',1,{},{schaden:-.15},'Alle Werte deiner Items zählen 60 % mehr'),
    T_('risiko','Volles Risiko','wuerfel',1,{},{},'+20 % Chance auf die nächste Farbe','Eine falsche Antwort beim Aufwerten zerstört das Item') ] },
  { k:[
    T_('u0','Unendliche Wucht','unendlich',Infinity,{schaden:.05}),
    T_('u1','Unendlicher Schwung','unendlich',Infinity,{takt:.02,tempo:.005}),
    T_('u2','Unendliche Ausdauer','unendlich',Infinity,{leben:14}),
    T_('u3','Unendliche Weite','unendlich',Infinity,{flaeche:.012,schaden:.02}),
    T_('u4','Unendliche Neugier','unendlich',Infinity,{schaden:.03,leben:5}) ] }
];
const EBENE_AB = 5, TALENT = {}; TALENTE.forEach((e, ebene) => e.k.forEach(t => { TALENT[t.id] = Object.assign(t, { ebene, nimm:e.nimm || 0, krass:!!e.krass }); }));
// Dein Weg: ein krasses Talent mehr oder mehr Schaden
const WEG = { viel:['Vielseitig','Ein krasses Talent mehr',{schaden:-.25}], spez:['Spezialist','Ein krasses Talent weniger',{schaden:.25}] };
const WEG_AB = 20;
const FAKTOR = { schaden:['Schaden',1], leben:['Leben',1], flaeche:['Reichweite',1], tempo:['Lauftempo',1], takt:['Angriffstempo',1], erlitten:['erlittener Schaden',-1] };

// Mithelden: Man heuert sie an, sie laufen mit und kämpfen. Jeder trägt einen Support-Skill und eine Aura, die man frei vergibt.
const PLATZ_PREIS = [0, 300, 800, 1800, 4000], TEAM_PREIS = [80, 180, 320, 500, 700, 900, 1100, 1300];  // Preis des nächsten Teamplatzes und des nächsten Helden
const TEAM = {
  mira:{ gabe:['Schaden aller Support-Skills +25 %',{}], name:'Mira', art:'Feuermagierin', f:'#ff8a4a', stil:{ u:'#8a2436', k:'#b8402e', s:'#f4b43a', kopf:'hut', h:'#e8622a', haut:'#f0c09a', waffe:'stab', f:'#ff8a2a' } },
  bruno:{ gabe:['+4 % Schutz',{panzer:.04}], name:'Bruno', art:'Schmied', f:'#c8a07a', stil:{ u:'#5a3a24', k:'#7a5a3a', s:'#4a7ab8', kopf:'bart', h:'#a8541e', haut:'#e0a47a', waffe:'hammer', f:'#ffb04a' } },
  lin:{ gabe:['+4 % Krit-Chance',{krit:.04}], name:'Lin', art:'Bogenschützin', f:'#8fe36a', stil:{ u:'#2a5a2c', k:'#4a8a3c', s:'#e8dca0', kopf:'zopf', h:'#1e1a24', haut:'#f0cda4', waffe:'bogen', f:'#a8ff6a' } },
  samir:{ gabe:['+10 % XP',{}], name:'Samir', art:'Gelehrter', f:'#8fb8ff', stil:{ u:'#28407e', k:'#3a5cae', s:'#f0e4c0', kopf:'kurz', h:'#241812', haut:'#b87a4e', waffe:'buch', f:'#6ab0ff' } },
  freya:{ gabe:['+30 Leben',{leben:30}], name:'Freya', art:'Schildmaid', f:'#e6e8f0', stil:{ u:'#40506a', k:'#6a7c94', s:'#d83a4a', kopf:'helm', h:'#f0d078', haut:'#f4cdb0', waffe:'speer', f:'#ff6a6a' } },
  nyx:{ gabe:['+6 % Lauftempo',{tempo:.06}], name:'Nyx', art:'Schattenläuferin', f:'#c79bff', stil:{ u:'#321e54', k:'#4a2e78', s:'#b04aff', kopf:'lang', h:'#d8c8f4', haut:'#c89aa8', waffe:'dolche', f:'#c86aff' } },
  tilo:{ gabe:['Support-Skills wirken 15 % öfter',{}], name:'Tilo', art:'Barde', f:'#ffd86a', stil:{ u:'#8a5a14', k:'#2e8a8a', s:'#ff7ab0', kopf:'ohren', h:'#c8923a', haut:'#f0c8a0', waffe:'laute', f:'#ffe06a' } },
  zola:{ gabe:['+8 % Schaden',{schaden:.08}], name:'Zola', art:'Kriegerin', f:'#ff7a7a', stil:{ u:'#7a1e1e', k:'#a86a2a', s:'#3ab8a0', kopf:'zopf', h:'#2a1410', haut:'#8a5434', waffe:'axt', f:'#ff5a3a' } }
};
// Skills der Mithelden. takt: alle so viel Sekunden, w: dauerhafte Werte einer Aura, z: Zusätze zum Kaufen { Name, Text, Werte }
const EIL = ['Flink','30 % öfter'], STARK = ['Kräftig','Die Aura wirkt anderthalbmal so stark'], je = (t, eil) => komma(t*(eil ? .7 : 1)).replace(',0', '');
const HSKILL = {
  heilen:{ name:'Heilwelle', art:'support', takt:6, text:(k, t) => `Heilt dich alle ${t} Sekunden um ${komma(Math.min(16, 4*k))} % Leben`, z:{ eil:EIL, not:['Notfall','Unter halbem Leben heilt sie doppelt'], segen:['Segen','Danach trifft dich eine Sekunde lang nichts'] } },
  ball:{ name:'Feuerball', art:'support', takt:1.6, text:(k, t) => `Wirft alle ${t} Sekunden einen Feuerball`, schaden:28, z:{ eil:EIL, drei:['Dreierwurf','Drei Feuerbälle auf einmal'], brand:['Heiße Flammen','Getroffene Gegner brennen'] } },
  frost:{ name:'Frostring', art:'support', takt:5, text:(k, t) => `Bremst alle ${t} Sekunden alle Gegner um dich herum`, schaden:16, z:{ eil:EIL, weit:['Kaltfront','50 % größer'], starr:['Eisblock','Gegner frieren eine Sekunde lang fest'] } },
  beben:{ name:'Beben', art:'support', takt:4, text:(k, t) => `Erschüttert alle ${t} Sekunden das dichteste Gedränge`, schaden:46, z:{ eil:EIL, weit:['Großes Beben','50 % größer'], doppelt:['Nachbeben','Schlägt ein zweites Mal zu'] } },
  schild:{ name:'Schutzschild', art:'support', takt:12, text:(k, t) => `Gibt dir alle ${t} Sekunden einen Schild, der einen Treffer schluckt`, schaden:60, stufe:'Der Schild lädt schneller', z:{ eil:EIL, zwei:['Doppelschild','Der Schild hält zwei Treffer'], dorn:['Splitter','Zerbricht der Schild, verletzt er alle ringsum'] } },
  mal:{ name:'Schwachpunkt', art:'support', takt:7, text:(k, t) => `Markiert alle ${t} Sekunden ${Math.round(4*k+2)} Gegner. Sie erleiden 25 % mehr Schaden`, z:{ eil:EIL, mehr:['Mehr Ziele','Sechs Gegner mehr'], biss:['Sofortschaden','Markierte verlieren sofort 8 % Leben'] } },
  ruf:{ name:'Kampfruf', art:'support', takt:10, text:(k, t) => `Gibt dir alle ${t} Sekunden 4 Sekunden lang ${Math.round(Math.min(80, 20*k))} % mehr Schaden`, z:{ eil:EIL, lang:['Langer Atem','Wirkt doppelt so lang'], mut:['Mut','Jeder Ruf heilt dich um 5 % Leben'] } },
  sammeln:{ name:'Schatzsuche', art:'support', takt:4, text:(k, t) => `Holt alle ${t} Sekunden, was herumliegt. Du findest ${Math.round(8*k)} % mehr Gold`, z:{ eil:EIL, gold:['Spürnase','15 % mehr Gold'], xp:['Erzähler','10 % mehr XP'] } },
  aleben:{ name:'Aura des Lebens', art:'aura', w:{leben:18}, z:{ stark:STARK, a:['Heilquelle','+1,5 Heilung pro Sekunde',{regen:1.5}], b:['Harte Schale','+3 % Schutz',{panzer:.03}] } },
  aschaden:{ name:'Aura der Kraft', art:'aura', w:{schaden:.07}, z:{ stark:STARK, a:['Scharfblick','+4 % Krit-Chance',{krit:.04}], b:['Reichweite','+5 % Reichweite',{flaeche:.05}] } },
  atempo:{ name:'Aura des Windes', art:'aura', w:{tempo:.05}, z:{ stark:STARK, a:['Schwung','+5 % Angriffstempo',{takt:.05}], b:['Ausdauer','+20 Leben',{leben:20}] } },
  atakt:{ name:'Aura der Eile', art:'aura', w:{takt:.06}, z:{ stark:STARK, a:['Wucht','+6 % Schaden',{schaden:.06}], b:['Beine','+4 % Lauftempo',{tempo:.04}] } },
  aflaeche:{ name:'Aura der Weite', art:'aura', w:{flaeche:.06}, z:{ stark:STARK, a:['Wucht','+6 % Schaden',{schaden:.06}], b:['Schneller','+5 % Angriffstempo',{takt:.05}] } },
  akrit:{ name:'Aura des Falken', art:'aura', w:{krit:.04}, z:{ stark:STARK, a:['Wucht','+6 % Schaden',{schaden:.06}], b:['Weitblick','+5 % Reichweite',{flaeche:.05}] } },
  apanzer:{ name:'Aura des Steins', art:'aura', w:{panzer:.03}, z:{ stark:STARK, a:['Herz','+25 Leben',{leben:25}], b:['Heilquelle','+1,5 Heilung pro Sekunde',{regen:1.5}] } },
  aklug:{ name:'Aura der Klugheit', art:'aura', w:{}, text:k => `+${Math.round(8*k)} % XP und ein Joker in jedem Raum`, z:{ stark:STARK, a:['Neugier','+5 % Angriffstempo',{takt:.05}], b:['Vorsicht','+3 % Schutz',{panzer:.03}] } }
};
// Arten von Ausrüstung: Name und mögliche Bezeichnungen. Ringe trägt man zwei.
const SLOTS = {
  waffe:['Waffe',['Klinge','Stab','Axt','Sichel','Kriegshammer','Säbel','Runenstab','Streitkolben','Speer','Zepter']], helm:['Helm',['Helm','Haube','Krone','Kapuze','Sturmhaube','Stirnreif']], schultern:['Schultern',['Schulterplatten','Mantelkragen','Umhang','Schuppenkragen']], brust:['Brust',['Brustpanzer','Robe','Weste','Kettenhemd','Lederharnisch','Schuppenpanzer']], arme:['Arme',['Handschuhe','Armschienen','Fäustlinge','Panzerhandschuhe']],
  beine:['Beine',['Beinschienen','Hose','Kettenhose','Kniebuckel']], fuesse:['Füße',['Stiefel','Sandalen','Schnürschuhe','Panzerstiefel']], amulett:['Amulett',['Amulett','Halskette','Talisman','Medaillon']], ohrring:['Ohrringe',['Ohrringe','Ohrstecker','Creolen','Perlen']], ring:['Ring',['Ring','Siegelring','Reif','Runenring']]
};
const PLAETZE = { waffe:'waffe', helm:'helm', schultern:'schultern', brust:'brust', arme:'arme', amulett:'amulett', ohrring:'ohrring', ring1:'ring', ring2:'ring', beine:'beine', fuesse:'fuesse' };
const PLATZNAME = p => p === 'ring1' ? 'Linker Ring' : p === 'ring2' ? 'Rechter Ring' : SLOTS[p][0];
// Eigenschaften: Grundwert auf Items, Zuwachs je Tiefe, Name, Namenszusatz, Darstellung
const prozent = v => { const x = Math.abs(v)*100; return String(x < 9.95 ? Math.round(x*10)/10 : Math.round(x)).replace('.', ',')+' %'; };  // kleine Werte mit einer Nachkommastelle
const plus = v => (v < 0 ? '−' : '+')+prozent(v);
const EIGEN = {
  schaden:{ w:.075, z:.11, name:'Schaden', n:['der Wucht','des Zorns','des Drachen','der Flamme'], f:plus },
  leben:{ w:11, z:.12, name:'Leben', n:['des Ochsen','des Bären','der Riesin','des Lebens'], f:v => ''+Math.round(v), g:v => '+'+Math.round(v) },
  flaeche:{ w:.035, z:.06, name:'Reichweite', n:['der Weite','des Horizonts','der Sterne'], f:plus },
  tempo:{ w:.045, z:.035, name:'Lauftempo', n:['des Windes','des Hirsches','der Schwalbe'], f:plus },
  takt:{ w:.045, z:.04, name:'Angriffstempo', n:['der Eile','des Sturms','des Wiesels'], f:plus },
  krit:{ w:.03, z:.05, name:'Krit-Chance', n:['des Falken','der Klarheit','der Viper'], f:pz },
  regen:{ w:.5, z:.10, name:'Heilung pro Sekunde', n:['der Quelle','des Morgens','der Linde'], f:v => v.toFixed(1).replace('.', ',') },
  panzer:{ w:.022, z:.04, name:'Schutz', n:['des Bollwerks','der Schildkröte','des Felsens'], f:pz }
};
const eigenText = (k, v) => `${(EIGEN[k].g || (v => { const t = EIGEN[k].f(v); return /^[+−]/.test(t) ? t : '+'+t; }))(v)} ${EIGEN[k].name}`;
// Der erste Wert ist immer dabei, damit jedes Item sofort etwas Verständliches bringt. Ringe würfeln ihren ersten Wert.
const HAUPT = ['schaden','leben','flaeche','tempo'];
const SLOTEIGEN = { waffe:['schaden','takt','krit','flaeche'], helm:['leben','flaeche','regen','takt'], schultern:['schaden','leben','panzer','krit'], brust:['leben','panzer','regen','schaden'], arme:['schaden','takt','krit','leben'], beine:['leben','tempo','panzer','regen'], fuesse:['tempo','leben','flaeche','panzer'], amulett:['flaeche','schaden','leben','regen'], ohrring:['flaeche','krit','takt','schaden'], ring:['schaden','leben','flaeche','tempo','krit','takt'] };
const RANG = [ {name:'Normal',f:'#b9c4bb',m:1,n:1}, {name:'Magisch',f:'#86b8ff',m:1.1,n:2}, {name:'Selten',f:'#f4e06a',m:1.25,n:3}, {name:'Episch',f:'#cf8dff',m:1.35,n:4}, {name:'Legendär',f:'#ff8d5c',m:1.45,n:4} ];
const FARBE = ['grau','blau','gelb','lila','orange'];
// Aufwerten: Stufe der Frage und Chance, mit einer richtigen Antwort diese Farbe zu erreichen. Jede Frage kostet einen Versuch, auch bei einer falschen Antwort.
const FRAGE_FUER = [1, 1, 2, 2, 3], CHANCE = [1, 1, .75, .42, .08], MEHR = .1, FUNKE = .02, SERIE = .02, SERIE_MAX = 10, TROST = 1.08;
// Schmiede: so oft lässt sich ein Item verstärken, um so viel je Erfolg und Fehlschlag
const SCHMIED = { mal:5, gut:1.15, schlecht:.95, stufe:[1,2,2,3,3], gold:55 };
// Verschmelzen: Chance nach richtiger Antwort, sonst zerbricht das schwächere Item. Nach einer falschen sind beide weg. Haben beide denselben Wert, zählt der kleinere zur Hälfte.
const SCHMELZ = { gut:.8, halb:.5 };

// m wirkt wie eine Skillverbesserung (siehe skills.js) auf den genannten Skill
const LEGENDEN = {
  sturmstiefel:{ slot:'fuesse', skill:'wirbel', name:'Sturmstiefel', text:'+50 % Tempo mit Wirbelsturm. Stehenbleiben kostet Leben.' },
  sonne:{ slot:'amulett', skill:'feuer', name:'Herz der Sonne', text:'Heiliges Feuer reicht 50 % weiter, verbrennt dich aber doppelt so schnell.', m:{ rx:1.5 } },
  nullpunkt:{ slot:'ring', skill:'frost', name:'Ring des Frostkönigs', text:'Frostwirbel saugen Gegner ein. Gebremste Gegner explodieren beim Tod.' },
  rekursion:{ slot:'waffe', skill:'frost', name:'Stab der tausend Wirbel', text:'Jeder Frostwirbel hinterlässt einen kleineren, der wieder einen kleineren hinterlässt.' },
  ableiter:{ slot:'arme', skill:'blitz', name:'Blitzableiter', text:'Kettenblitz springt doppelt so oft. Wirst du getroffen, schlägt sofort ein Blitz zurück.', m:{ nx:2 } },
  schnecke:{ slot:'fuesse', skill:'gift', name:'Schneckenkönig', text:'Giftspur hat +40 % Reichweite und hält dreimal so lange. 10 % weniger Tempo.', m:{ rx:1.4, l:2 } },
  phoenix:{ slot:'brust', skill:'feuer', name:'Phönixmantel', text:'Stirbt ein Gegner im Heiligen Feuer, heilt dich das um 2 % deines Lebens.' },
  krone:{ slot:'helm', skill:'sterne', name:'Sternenkrone', text:'Doppelt so viele Sterne im Sternenkreis.', m:{ nx:2 } },
  koecher:{ slot:'schultern', skill:'pfeile', name:'Endloser Köcher', text:'Zauberpfeile fliegen doppelt so oft.', m:{ t:1 } },
  beben:{ slot:'fuesse', skill:'donner', name:'Bebenstiefel', text:'Donnerschritt bebt doppelt so oft und hat +25 % Reichweite.', m:{ t:1, rx:1.25 } },
  meteorkern:{ slot:'amulett', skill:'meteor', name:'Meteorkern', text:'Zwei zusätzliche Meteore bei jedem Einschlag.', m:{ n:2 } },
  prisma:{ slot:'waffe', skill:'strahl', name:'Regenbogenklinge', text:'Zwei zusätzliche Lichtstrahlen.', m:{ n:2 } },
  leitwolf:{ slot:'ring', skill:'wolf', name:'Ring des Leitwolfs', text:'Zwei zusätzliche Geisterwölfe.', m:{ n:2 } },
  drache:{ slot:'brust', skill:'atem', name:'Drachenschuppe', text:'Drachenatem trifft ringsum statt nur nach vorn, dort mit 60 % Schaden.', m:{ rund:1 } },
  overclock:{ slot:'helm', name:'Turbohelm', text:'Jede richtige Antwort in Folge gibt +10 % Tempo, höchstens 50 %. Ein Fehler setzt den Bonus zurück.' },
  stapel:{ slot:'waffe', name:'Hungrige Klinge', text:'Jeder besiegte Gegner gibt +2 % Schaden bis zum Ende des Raums, höchstens 100 %.' },
  rechner:{ slot:'amulett', name:'Amulett des Goldkönigs', text:'+1 % Schaden je 10 Gold, die du besitzt, höchstens 100 %.' },
  echo:{ slot:'ohrring', name:'Echo-Ohrringe', text:'Skills, die in festem Takt auslösen, lösen jedes Mal doppelt aus.' },
  atlas:{ slot:'schultern', name:'Schultern des Riesen', text:'Je 10 Leben über 100 machst du +2 % Schaden, höchstens 80 %.' },
  henker:{ slot:'arme', name:'Eisenfäuste', text:'Gegner unter 30 % Leben erleiden doppelten Schaden.' },
  jaegerring:{ slot:'ring', name:'Ring der Riesenjagd', text:'+60 % Schaden an Elitegegnern, Minibossen und Bossen.' },
  dornen:{ slot:'brust', name:'Dornenpanzer', text:'Wirst du getroffen, explodieren Dornen rings um dich.' },
  perpetuum:{ slot:'beine', name:'Hose des Dauerläufers', text:'Solange du läufst, wächst dein Schaden um bis zu 80 %. Stehenbleiben setzt ihn zurück.' },
  winterkrone:{ slot:'schultern', skill:'nova', name:'Mantel der Eiskönigin', text:'Eisnova löst mehr als doppelt so oft aus, reicht aber 30 % weniger weit.', m:{ tx:.45, rx:.7 } },
  faenger:{ slot:'arme', skill:'bumerang', name:'Fängerhandschuhe', text:'Zwei Bumerangs mehr, aber jeder macht 25 % weniger Schaden.', m:{ n:2, dx:.75 } },
  leere:{ slot:'ohrring', skill:'loch', name:'Ohrringe der Leere', text:'Das Schwarze Loch reicht 70 % weiter und hält länger, öffnet sich aber seltener.', m:{ rx:1.7, l:.5, tx:1.5 } },
  knallhose:{ slot:'beine', skill:'minen', name:'Knallhose', text:'Minen machen zweieinhalbfachen Schaden. Stehst du zu nah an der Explosion, tut es dir auch weh.', m:{ dx:2.5 } },
  donnergott:{ slot:'schultern', skill:'gewitter', name:'Schultern des Donnergottes', text:'Jeder Blitz ist riesig und trifft mehr als dreimal so hart, aber es blitzt nur halb so oft.', m:{ dx:3.6, rx:1.4, tx:2 } },
  sanduhr:{ slot:'amulett', skill:'zeit', name:'Goldene Sanduhr', text:'Der Zeitriss kommt doppelt so oft. Dafür hast du 15 % weniger Leben.', m:{ tx:.5, leben:-.15 } },
  schattentanz:{ slot:'beine', skill:'schatten', name:'Hose des Schattentänzers', text:'Zwei Schatten mehr, aber du bekommst 25 % mehr Schaden ab.', m:{ n:2, mehrweh:.25 } },
  dreizack:{ slot:'waffe', skill:'flut', name:'Dreizack des Meeres', text:'Die Flutwelle rollt in alle vier Richtungen, macht aber 30 % weniger Schaden.', m:{ n:3, dx:.7 } },
  waldring:{ slot:'ring', skill:'ranken', name:'Ring des Waldes', text:'Drei Ranken mehr, und sie halten doppelt so lange. Du läufst 10 % langsamer.', m:{ n:3, l:1, lauf:-.1 } },
  riesenhammer:{ slot:'waffe', skill:'hammer', name:'Hammer der Riesen', text:'Der Riesenhammer macht dreifachen Schaden und ist viel größer, schlägt aber 40 % seltener zu.', m:{ dx:3, rx:1.35, tx:1.67 } },
  baumeister:{ slot:'helm', skill:'turm', name:'Helm des Baumeisters', text:'Zwei Zaubertürme mehr, aber sie schießen 30 % weniger weit.', m:{ n:2, rx:.7 } },
  flatterhose:{ slot:'beine', skill:'tornado', name:'Flatterhose', text:'Ein Tornado mehr, und alle halten 30 % länger. Du bekommst 15 % mehr Schaden ab.', m:{ n:1, l:.3, mehrweh:.15 } },
  engel:{ slot:'amulett', name:'Schutzengel', text:'Einmal je Raum rettet er dich mit halbem Leben. Du machst 15 % weniger Schaden.' },
  schildkroete:{ slot:'brust', name:'Schildkrötenpanzer', text:'Du bekommst 40 % weniger Schaden ab, läufst aber 20 % langsamer.' },
  frosthelm:{ slot:'helm', name:'Eiskalter Helm', text:'Wirst du getroffen, frieren alle Gegner ringsum für 2 Sekunden ein. Höchstens alle 5 Sekunden.' },
  blase:{ slot:'ring', name:'Seifenblasenring', text:'Alle 10 Sekunden umhüllt dich eine Blase, die einen Treffer abhält.' },
  herzring:{ slot:'ring', name:'Ring der Herzen', text:'Leben fällt dreimal so oft und heilt doppelt so viel. Deine Heilung pro Sekunde halbiert sich.' },
  wildaxt:{ slot:'waffe', name:'Wilde Axt', text:'Doppelter Schaden mit allen Skills. Du bekommst selbst 60 % mehr ab.' },
  baerenfell:{ slot:'schultern', name:'Bärenfell', text:'+60 % Leben, aber deine Heilung pro Sekunde fällt aus.' },
  sprung:{ slot:'fuesse', name:'Känguru-Stiefel', text:'Dein Dash lädt doppelt so schnell. Dafür hast du 15 % weniger Leben.' },
  schatzhelm:{ slot:'helm', name:'Helm des Schatzsuchers', text:'Du bekommst doppelt so viel Gold, machst aber 15 % weniger Schaden.' },
  weise:{ slot:'ohrring', name:'Ohrringe der Weisheit', text:'+50 % XP, aber 25 % weniger Gold.' },
  goldhand:{ slot:'arme', name:'Goldene Handschuhe', text:'Manche besiegte Gegner lassen Gold fallen. Dafür hast du 15 % weniger Leben.' },
  klee:{ slot:'ohrring', name:'Glücksklee-Ohrringe', text:'+8 % Chance auf die nächste Farbe beim Aufwerten. 20 % weniger Gold.' },
  taschen:{ slot:'beine', name:'Hose mit tausend Taschen', text:'Räume geben oft einen Fund mehr. Du läufst 10 % langsamer.' },
  magnetumhang:{ slot:'schultern', name:'Magnetumhang', text:'XP, Gold und Leben fliegen aus dem ganzen Raum zu dir. Dazu +15 % XP.' },
  abenteuer:{ slot:'ohrring', name:'Ohrringe des Abenteurers', text:'Alle Gegner haben 50 % mehr Leben, geben dir aber 70 % mehr XP und Gold.' },
  ritterschild:{ slot:'arme', skill:'schild', name:'Schild des Königs', text:'Das Schutzschild schluckt 80 % mehr Schaden. Du läufst 10 % langsamer.', m:{ sx:1.8, lauf:-.1 } },
  igelweste:{ slot:'brust', skill:'igel', name:'Igelweste', text:'Die Stacheln machen dreifachen Schaden und reichen weiter. Du hast 10 % weniger Leben.', m:{ dx:3, rx:1.3, leben:-.1 } },
  blumenkrone:{ slot:'helm', skill:'heilkreis', name:'Blumenkrone', text:'Heilkreise entstehen doppelt so oft. Deine Heilung pro Sekunde fällt dafür aus.', m:{ tx:.5, wenigheil:1 } },
  schleichschuhe:{ slot:'fuesse', skill:'rauch', name:'Schleichschuhe', text:'Rauchwolken sind viel größer und halten 60 % länger. Du hast 10 % weniger Leben.', m:{ rx:1.4, l:.6, leben:-.1 } },
  windhose:{ slot:'beine', skill:'wind', name:'Windhose', text:'Der Windstoß weht doppelt so oft. Du bekommst 10 % mehr Schaden ab.', m:{ tx:.5, mehrweh:.1 } },
  laterne:{ slot:'amulett', skill:'geist', name:'Geisterlaterne', text:'Zwei Schutzgeister mehr. Du hast 10 % weniger Leben.', m:{ geister:2, leben:-.1 } },
  steinherz:{ slot:'brust', name:'Rüstung des Riesen', text:'Skills, die mit Leben stärker werden, wachsen doppelt so schnell. Du läufst 10 % langsamer.' },
  rennschuhe:{ slot:'fuesse', name:'Rennschuhe', text:'Skills, die mit Lauftempo stärker werden, wachsen doppelt so schnell. Du hast 15 % weniger Leben.' },
  ritter:{ slot:'arme', name:'Ritterhandschuhe', text:'Skills, die mit Schutz stärker werden, wachsen doppelt so schnell. Du läufst 10 % langsamer.' },
  quellamulett:{ slot:'amulett', name:'Amulett der Quelle', text:'Skills, die mit Heilung stärker werden, wachsen doppelt so schnell. Du hast 15 % weniger Leben.' },
  vielfalt:{ slot:'ohrring', name:'Ohrringe des Riesen', text:'Alle Skills werden zusätzlich mit Leben stärker, halb so schnell wie Heiliges Feuer.' }
};

// Frühere Namen, damit Items aus alten Spielständen den neuen bekommen
const LEG_ALT = { 'Nullpunkt':'nullpunkt', 'Rekursion':'rekursion', 'Prisma':'prisma', 'Overclock':'overclock', 'Stapelüberlauf':'stapel', 'Goldener Taschenrechner':'rechner', 'Schultern des Atlas':'atlas', 'Henkershände':'henker', 'Ring des Großwildjägers':'jaegerring', 'Perpetuum mobile':'perpetuum' };

const EBENEN = [
  { name:'Katakomben', boss:'Der Knochenkönig', boss2:'Der Knochendrache', boss3:'Der Totengeist', boden:['#2b3833','#25312d','#303e38'], fuge:'#19221f', wand:'#4d5f56', wandO:'#6d8276', wandS:'#2f3d37', licht:'#ffb26b' },
  { name:'Gletschergruft', boss:'Das Gletscherherz', boss2:'Das entfesselte Herz', boss3:'Der Eiskoloss', boden:['#2c4048','#263940','#334a52'], fuge:'#18262b', wand:'#5b7f8a', wandO:'#8cb4bd', wandS:'#365059', licht:'#a9ecff' },
  { name:'Glutkern', boss:'Der Aschefürst', boss2:'Der Aschephönix', boss3:'Der Lavatitan', boden:['#3c2925','#34231f','#46302a'], fuge:'#1f1210', wand:'#74483a', wandO:'#a0654e', wandS:'#472a22', licht:'#ff8a4a' },
  // Nur im Endlosmodus. bild: welcher der drei Bosse dahintersteckt
  { name:'Versunkener Tempel', boss:'Der ertrunkene König', boss2:'Der Tiefseedrache', boss3:'Der Fluch der Tiefe', bild:0, boden:['#1f3d42','#1a353a','#27474b'], fuge:'#102428', wand:'#3f7a74', wandO:'#63a596', wandS:'#24504e', licht:'#8dffe0' },
  { name:'Kristallmine', boss:'Das Herz der Mine', boss2:'Das blutende Kristallherz', boss3:'Der Kristallkoloss', bild:1, boden:['#352c48','#2e263f','#3e3454'], fuge:'#1c1629', wand:'#66508a', wandO:'#9478bd', wandS:'#3f305a', licht:'#e2a8ff' },
  { name:'Pilzgarten', boss:'Der Moderfürst', boss2:'Die Moderschwinge', boss3:'Der Pilztitan', bild:2, boden:['#33402a','#2b3723','#3c4931'], fuge:'#1b2415', wand:'#6d5a3a', wandO:'#97824f', wandS:'#433722', licht:'#c8ff7a' },
  { name:'Sternwarte', boss:'Der gefallene Stern', boss2:'Die Supernova', boss3:'Der Sternenkoloss', bild:1, boden:['#262c4a','#20253f','#2e3557'], fuge:'#141829', wand:'#4a5590', wandO:'#7684c4', wandS:'#2c345e', licht:'#fff0a8' }
];
// Besondere Räume ab Ebene 2. Der Name steht an der Tür, wenn man näher kommt.
const EREIGNIS = {
  nebel:{ n:'Dunkelheit', t:'Du siehst nur, was nah bei dir ist.' }, meteor:{ n:'Steinschlag', t:'Von der Decke fallen Felsen. Achte auf den Boden!' },
  ueberfall:{ n:'Hinterhalt', t:'Alle Monster kommen auf einmal, dafür sind es weniger.' }, riesen:{ n:'Riesenreich', t:'Hier sind alle Monster riesig, dafür sind es weniger.' },
  schatz:{ n:'Goldrausch', t:'Drei Goldkobolde sind hier. Fang sie, bevor sie entkommen!' }, eile:{ n:'Wettlauf', t:'Räumst du den Raum in 60 Sekunden, bekommst du einen Fund mehr.' }
};
const LAGER = { name:'Lager', boden:['#4a3426','#432e21','#52392a'], fuge:'#2b1c13', wand:'#6b4a33', wandO:'#8d6546', wandS:'#40291b', licht:'#ffd48a' };
const TIEFE_JE_EBENE = 6;                              // so viel stärker werden Gegner von Ebene zu Ebene
// Boni der Elitegegner. Je tiefer der Raum, desto mehr davon trägt einer gleichzeitig (1 bis 3).
const ELITEN = {
  flink:{ name:'flink', f:'#ffe97a' },                 // 45 % schneller
  stark:{ name:'stark', f:'#ff5a4a' },                 // 60 % mehr Schaden
  zaeh:{ name:'gepanzert', f:'#c9d2cc' },              // nimmt 35 % weniger Schaden
  diener:{ name:'ruft Diener', f:'#c79bff' },          // beschwört regelmäßig ein kleines Rudel
  eis:{ name:'eisig', f:'#7fd8ff' },                   // bremst dich in seiner Nähe
  vampir:{ name:'Blutsauger', f:'#e0385e' },           // heilt sich, wenn er dich trifft
  wut:{ name:'rasend', f:'#ff9a3d' },                  // unter halbem Leben viel schneller
  glut:{ name:'glühend', f:'#ff6a3d' },                // lässt Feuerkreise unter dir entstehen
  teiler:{ name:'berstend', f:'#a8d84a' },             // zerfällt beim Tod in Schleime
  strahl:{ name:'strahlend', f:'#8fdcf0' }             // schießt ein Kreuz aus Strahlen
};
const EISRADIUS = 200, RUDELBONUS = ['flink','stark','zaeh']; // diese Boni kann auch ein ganzes normales Rudel haben

// Gegner: Leben, Tempo, Schaden, Radius, XP, ab welcher Tiefe er vorkommt, wie viele in einem Rudel sind, Farbe. masse:1 heißt: kommt in großen Haufen. allein:1 heißt: nur einer gleichzeitig.
const GEGNER = {
  schleim:{ name:'Schleim', hp:34, v:78, d:8, r:19, xp:1, ab:0, masse:1, f:'#79b64a' },
  maus:{ name:'Fledermaus', hp:15, v:158, d:5, r:15, xp:1, ab:0, masse:1, f:'#8c5a86' },
  skelett:{ name:'Skelett', hp:46, v:104, d:9, r:19, xp:1.5, ab:1, masse:1, f:'#ecedde' },
  kaefer:{ name:'Grabkäfer', hp:9, v:142, d:4, r:10, xp:.6, ab:1, masse:1, n:18, f:'#4fb4c4' },
  schuetze:{ name:'Kultist', hp:32, v:88, d:9, r:18, xp:2, ab:2, n:4, f:'#3f6f84' },
  schild:{ name:'Schildwächter', hp:62, v:84, d:11, r:21, xp:2.5, ab:2, n:4, f:'#8aa0b8' },
  zuender:{ name:'Zünder', hp:26, v:132, d:20, r:16, xp:1.5, ab:3, n:6, f:'#a83b2b' },
  spinne:{ name:'Netzspinne', hp:40, v:100, d:8, r:19, xp:2, ab:3, n:4, f:'#5a4a6e' },
  pilz:{ name:'Sporenpilz', hp:85, v:0, d:9, r:23, xp:3, ab:3, n:3, f:'#a83a8c' },
  stier:{ name:'Sturmbock', hp:110, v:74, d:18, r:26, xp:4, ab:4, n:2, f:'#8a4a34' },
  brocken:{ name:'Golem', hp:150, v:58, d:17, r:31, xp:4, ab:4, n:3, f:'#8d998e' },
  springer:{ name:'Springer', hp:44, v:0, d:12, r:19, xp:2, ab:4, n:5, f:'#d8a13a' },
  heiler:{ name:'Schamane', hp:52, v:82, d:7, r:19, xp:5, ab:4, n:1, allein:1, f:'#4fae7a' },
  gallert:{ name:'Gallertwürfel', hp:210, v:50, d:12, r:36, xp:5, ab:5, n:2, f:'#3fb8a8' },
  stachler:{ name:'Stachler', hp:58, v:92, d:9, r:20, xp:2.5, ab:5, n:4, f:'#a87a50' },
  rufer:{ name:'Totenrufer', hp:80, v:70, d:8, r:21, xp:6, ab:5, n:1, allein:1, f:'#6d3f8a' },
  oger:{ name:'Oger', hp:460, v:54, d:24, r:46, xp:11, ab:8, n:1, f:'#7f9c5c' },
  moerser:{ name:'Mörserkobold', hp:42, v:92, d:9, r:18, xp:3, ab:6, n:3, f:'#8abc4c' },
  trommler:{ name:'Kriegstrommler', hp:95, v:78, d:10, r:23, xp:6, ab:7, n:1, allein:1, f:'#a82e24' },
  spaeher:{ name:'Allauge', hp:78, v:84, d:10, r:23, xp:4, ab:7, n:2, f:'#b03a62' },
  wurm:{ name:'Grabwurm', hp:120, v:0, d:16, r:25, xp:4.5, ab:8, n:3, f:'#c87a66' },
  phantom:{ name:'Phantom', hp:52, v:96, d:12, r:19, xp:3, ab:9, n:4, f:'#6a6ad0' },
  kristall:{ name:'Herzkristall', hp:100, v:0, d:6, r:26, xp:4, f:'#a8ecfa' },
  dieb:{ name:'Schatzgoblin', hp:190, v:172, d:0, r:18, xp:6, f:'#f0c84a' }
};
// Manche Rudel sind riesig, andere winzig: [Größe, Anteil der Anzahl, Chance]
const WUCHS = { riesig:[1.6, .4, .13], winzig:[.66, 1.7, .1] };
// Beim ersten Treffen erklärt ein Hinweis, was der Gegner kann
const GEGNERTIPP = {
  schuetze:'Kultisten schießen aus der Ferne.', zuender:'Zünder explodieren neben dir. Lauf oder dashe weg!', brocken:'Golems sind langsam, halten aber viel aus.',
  schild:'Schildwächter blocken von vorn fast alles. Lauf um sie herum!', spinne:'Netzspinnen werfen Netze, die dich bremsen.', springer:'Springer landen im roten Kreis. Weich aus!',
  heiler:'Schamanen heilen alle Monster in ihrem grünen Kreis. Erledige sie zuerst!', rufer:'Totenrufer holen immer neue Skelette. Erledige sie zuerst!',
  stier:'Der Sturmbock rennt geradeaus. Tritt aus seiner Bahn, danach ist er benommen.', pilz:'Sporenpilze stehen fest und stoßen Giftwolken aus.', gallert:'Der Gallertwürfel zerfällt beim Tod in viele Schleime.', stachler:'Igelt sich ein Stachler ein, fliegen gleich Stacheln in alle Richtungen.',
  oger:'Der Oger holt weit aus. Geh aus dem Bogen, bevor die Keule trifft!', moerser:'Mörserkobolde zielen dorthin, wo du hinläufst. Ändere die Richtung!', trommler:'In seinem Kreis treibt der Kriegstrommler alle Monster an. Erledige ihn zuerst!', spaeher:'Das Allauge zielt mit einem Strahl. Geh aus der Linie!',
  wurm:'Der Grabwurm gräbt sich zu dir. Bebt der Boden unter dir, lauf!', phantom:'Phantome verschwinden und tauchen neben dir wieder auf.', dieb:'Ein Schatzgoblin! Erwisch ihn, bevor er mit dem Gold verschwindet!'
};
// Räume: Anzahl der Funde, ihre Startfarbe und wie viele Versuche sie zum Aufwerten haben
const BEUTE = { kampf:{ n:1, ab:0, mal:4 }, elite:{ n:1, ab:1, mal:4 }, mini:{ n:1, ab:2, mal:5 }, boss:{ n:2, ab:2, mal:5 } };
// Flüche und Boni gibt es nur zusammen, höchstens einmal je Raum. Beide bleiben und stapeln sich, bis man besiegt wird. n ist die Anzahl.
// Fluch heißt: Die Monster werden stärker. Bonus heißt: Es gibt mehr zu holen. PAKT sagt, um wie viel je Fluch oder Bonus.
const PAKT = { wucht:.25, zaeh:.3, masse:.25, eile:.1, gold:.5, xp:.4 };
const paktProzent = (k, n) => `${Math.round(PAKT[k]*n*100)} %`;
const FLUCH = {
  wucht:n => `Monster machen ${paktProzent('wucht', n)} mehr Schaden`, zaeh:n => `Monster haben ${paktProzent('zaeh', n)} mehr Leben`, masse:n => `${paktProzent('masse', n)} mehr Monster`,
  eile:n => `Monster sind ${paktProzent('eile', Math.min(8, n))} schneller`, elite:n => n > 1 ? `${n} zusätzliche Elitegegner je Raum` : 'Ein zusätzlicher Elitegegner je Raum'
};
const LOHN = {
  gold:n => `${paktProzent('gold', n)} mehr Gold`, xp:n => `${paktProzent('xp', n)} mehr XP`, farbe:n => n > 1 ? `Funde starten ${n} Farben höher` : 'Funde starten eine Farbe höher',
  fund:n => n > 1 ? `${n} weitere Funde je Raum` : 'Ein weiterer Fund je Raum', mal:n => n > 1 ? `Funde haben ${n} Versuche mehr` : 'Funde haben einen Versuch mehr'
};
// Truhe im Lager: Plätze zu Beginn, Plätze je Ausbau und was die Ausbauten kosten
const TRUHE = { platz:12, mehr:6, preis:[150, 350, 700, 1200] };
// Leute, die nach und nach ins Lager kommen. ab: wann, seite: was man bei ihnen macht, wo: Platz im Lager
// Freigeräumte Räume auf einer Ebene: danach richtet sich, wann Schmied und Wirtin kommen
const weitGenug = (l, ebene, n) => l.ebene > ebene || l.ebene === ebene && l.karte.filter(r => r.frei && r.typ !== 'lager').length >= n;
const LEUTE = {
  kaja:{ name:'Kaja', art:'Fechtmeisterin', seite:'skills', ab:l => l.geschafft >= 1, wo:[.16,.3], f:'#ff8a6a', text:'Dein Skill gefällt mir. Mit Gold bringe ich ihn auf die nächste Stufe, und bei jeder Stufe suchst du dir eine Verbesserung aus.', geschenk:'Die erste Stufe schenke ich dir.', stil:{ u:'#7a2a3a', k:'#b04a3a', s:'#ffd86a', kopf:'zopf', h:'#5a2a1a', haut:'#f0c8a4', waffe:'schwert' } },
  anselm:{ name:'Anselm', art:'Einsiedler', seite:'talente', ab:l => l.geschafft >= 3, wo:[.84,.3], f:'#8fe3a8', text:'Mit jedem Level bekommst du einen Talentpunkt. Verteile ihn im Baum. Manche Ebenen verlangen eine echte Entscheidung.', stil:{ u:'#3a5a34', k:'#5a7a44', s:'#d8c88a', kopf:'hut', h:'#e8e4d8', haut:'#e8bc94', waffe:'stab', f:'#8fe36a' } },
  frieda:{ name:'Frieda', art:'Gelehrte', seite:'funde', ab:l => l.geschafft >= 2, wo:[.32,.2], f:'#8fb8ff', text:'Bring mir deine Funde! Du musst sie nicht mehr einzeln untersuchen. Such dir aus, welche ich zusammen nehmen soll, bis zu sechs auf einmal. Jede Antwort zählt dann für alle auf einmal, im Guten wie im Schlechten.', stil:{ u:'#2a4a8a', k:'#4a6ab0', s:'#f0e4c0', kopf:'lang', h:'#c8853a', haut:'#f4d0b0', waffe:'buch', f:'#6ab0ff' } },
  rosa:{ name:'Rosa', art:'Wirtin', seite:'team', ab:l => weitGenug(l, 3, 3), wo:[.68,.2], f:'#ff9ac0', text:'Bei mir sitzen Helden, die Arbeit suchen. Heuere sie an, gib ihnen einen Skill und eine Aura, dann kämpfen sie neben dir.', geschenk:'Den ersten bezahle ich: 80 Gold für dich.', stil:{ u:'#8a3a5a', k:'#c85a7a', s:'#f4ecd8', kopf:'zopf', h:'#a83a1a', haut:'#d8a07a', waffe:'krug' } },
  oskar:{ name:'Oskar', art:'Schmied', seite:'schmiede', ab:l => weitGenug(l, 2, 4), wo:[.16,.78], f:'#ffb04a', text:'Bring mir deine Ausrüstung. Ich verstärke sie, verschmelze zwei Items zu einem oder setze eine legendäre Kraft um. Dafür brauche ich Gold und eine richtige Antwort.', stil:{ u:'#4a3a34', k:'#7a5a3a', s:'#a84a2a', kopf:'bart', h:'#3a2a24', haut:'#c88a5a', waffe:'hammer', f:'#ffb04a' } },
  morla:{ name:'Morla', art:'Hexe', seite:'flueche', ab:l => l.ebene >= 2, wo:[.84,.78], f:'#c98aff', text:'Vor manchen Räumen biete ich dir ab jetzt einen Fluch an. Er macht die Monster stärker, dafür bekommst du mehr Gold, mehr XP oder bessere Funde. Beides bleibt und wird immer mehr, bis dich etwas besiegt. Dann ist alles weg.', stil:{ u:'#3a1a5a', k:'#5a2a8a', s:'#8fe36a', kopf:'hut', h:'#e8e4f4', haut:'#a8b88a', waffe:'stab', f:'#c86aff' } }
};
// Schreine wirken kurz, sobald man sie im Kampf berührt
const SCHREIN = {
  zorn:{ name:'Schrein des Zorns', text:'+80 % Schaden', f:'#ff5a4a', t:20, w:{ schaden:.8 } }, raserei:{ name:'Schrein der Raserei', text:'+60 % Angriffstempo', f:'#ffb640', t:20, w:{ takt:.6 } },
  eile:{ name:'Schrein der Eile', text:'+40 % Lauftempo', f:'#7fd0c0', t:20, w:{ tempo:.4 } }, weite:{ name:'Schrein der Weite', text:'+40 % Reichweite', f:'#b58cff', t:20, w:{ flaeche:.4 } }, schild:{ name:'Schrein des Schutzes', text:'Nichts verletzt dich', f:'#fff0a8', t:8, w:{} }
};
// Drei Minibosse je Ebene, zwei davon kommen vor. Was sie können, steht in spiel.js unter MINI.
const MINIBOSSE = [ [['brocken','Der Grabwächter'],['spinne','Die Webmutter'],['oger','Der Brückentroll']], [['schild','Der Eisritter'],['rufer','Die Frosthexe'],['spaeher','Das Allsehende Auge']], [['springer','Der Sprungfürst'],['zuender','Der Sprengmeister'],['stier','Der Minotaurus']] ];
const DASH = { weg:.17, tempo:950, pause:2.2 };          // Dauer in s, Tempo, Abklingzeit in s
const STUFENNAME = ['', 'leicht', 'mittel', 'schwer'];

function pz(v){ return Math.round(v*100) + ' %'; }
