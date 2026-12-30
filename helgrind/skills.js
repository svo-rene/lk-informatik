'use strict';
// Skills: vier Reihen mit je fünf Skills. Pro Reihe ist einer aktiv.
const REIHEN = [1, 5, 11, 18];                    // Heldenlevel, ab dem eine Reihe offen ist
const EIGEN_D = .15;                              // so viel Schaden gibt jede eigene Verbesserung nebenbei, damit sie auch gegen einzelne Bosse hilft
const JE_STUFE = 1.17, JE_SPAET = 1.1;            // Schaden wächst je Skillstufe um 17 %, ab Stufe 11 um 10 %. Eine Obergrenze gibt es nicht.
const preisStufe = (n, reihe) => Math.round(45*Math.pow(1.53, Math.min(n, 10)-1)*Math.pow(1.14, Math.max(0, n-10))*(1+.35*reihe)*(tal('rausch') ? 1.2 : 1)/5)*5;
const preisWechsel = reihe => Math.round((reihe+1)*(25+12*L.level)/5)*5;

/* Wirkungen (m) einer Verbesserung. Der Text entsteht daraus von selbst.
   d Schaden, f Reichweite, t Angriffstempo, leben und lauf: Leben und Tempo des Helden, n Anzahl, l Dauer, krit, elite: Anteile (0.3 = +30 %)
   brenn, kalt, schock, knall, stoss, heil: besondere Treffer
   Alles Weitere gehört zu den eigenen Verbesserungen eines Skills, dort steht der Text als drittes dabei:
   Treffer henk, frisch, stapel, masse, not · Besiegte split, orb, pfuetze, rausch, seelen · Auslösen jede, nach, dash · alle paar Sekunden wurf, puls, baelle, blasen */
const SKILLS = {
  wirbel:{ reihe:0, name:'Wirbelsturm', text:'Klingen kreisen dicht um dich und treffen alles in deiner Nähe.', schaden:46, radius:108,
    spezial:[['Blutdurst',{d:.15, heil:1}],['Lange Klingen',{f:.3}],['Sog der Klingen',{schock:1, d:.15}],
      ['Klingenwurf',{wurf:6}, 'Alle 2 Sekunden fliegen sechs Klingen nach außen'],['Zweiter Ring',{aussen:1}, 'Weiter außen dreht sich ein zweiter Klingenring mit'],['Rückenwind',{wind:.45}, 'Beim Laufen bekommt der Wirbel bis zu +45 % Reichweite'],['Strudel',{zug:1}, 'Zieht Gegner in die Klingen hinein'],['Enthauptung',{henk:.25}, 'Gegner unter 25 % Leben sterben sofort'],['Klingenrausch',{rausch:.02}, 'Jeder Besiegte beschleunigt die Klingen kurz, bis zu +60 %']] },
  feuer:{ reihe:0, name:'Heiliges Feuer', text:'Eine Feueraura verbrennt alles ringsum und langsam auch dich.', schaden:27, radius:145,
    spezial:[['Innere Glut',{innen:1, d:.15}],['Nachbrennen',{d:.15, brenn:1}],['Scheiterhaufen',{d:.15, knall:1}],
      ['Brennende Sohlen',{spur:1}, 'Beim Laufen hinterlässt du eine Feuerspur'],['Feuerbälle',{baelle:2}, 'Jede Sekunde schießen zwei Feuerbälle aus der Aura'],['Feuerring',{puls:1}, 'Alle 3 Sekunden rollt ein Feuerring nach außen'],['Stichflamme',{dash:1}, 'Dein Dash löst eine Explosion aus'],['Hitzestau',{stapel:.2}, 'Je länger ein Gegner im Feuer steht, desto mehr Schaden, bis zu +100 %'],['Warme Asche',{orb:.05}, 'Manche Besiegte lassen Leben fallen']] },
  frost:{ reihe:0, name:'Frostwirbel', text:'Unter dir entstehen Eiswirbel, die schaden und bremsen.', schaden:38, radius:120, takt:2.4, dauer:3, n:1, was:'Wirbel',
    spezial:[['Doppelwirbel',{n:1}],['Splittereis',{d:.15, knall:1}],['Ewiges Eis',{l:.7, f:.1}],
      ['Wandernde Wirbel',{folgt:1}, 'Die Wirbel wandern den Gegnern hinterher'],['Berstendes Eis',{bersten:1}, 'Jeder Wirbel explodiert am Ende'],['Lawine',{wachs:.7}, 'Wirbel wachsen und bekommen dabei bis zu +70 % Reichweite'],['Eissplitter',{split:2}, 'Aus Besiegten schießen zwei Eissplitter'],['Kältetod',{henk:.28}, 'Gegner unter 28 % Leben erfrieren sofort'],['Eisige Flucht',{dash:1}, 'Dein Dash setzt sofort neue Wirbel']] },
  blitz:{ reihe:0, name:'Kettenblitz', text:'Ein Blitz springt von Gegner zu Gegner.', schaden:36, radius:310, takt:1.1, n:5, was:'Sprünge',
    spezial:[['Lange Kette',{n:4}],['Schock',{d:.15, schock:1}],['Überladung',{t:.4}],
      ['Gabelblitz',{gabel:1}, 'Ein zweiter, halb so langer Blitz schlägt gleichzeitig ein'],['Entladung',{ende:1}, 'Der letzte Sprung endet in einer Explosion'],['Rückschlag',{rueck:1}, 'Die Kette läuft noch einmal zurück und trifft alle erneut'],['Lawine aus Licht',{anstieg:.09}, 'Jeder Sprung trifft härter als der davor'],['Blitzstart',{dash:1}, 'Dein Dash löst sofort einen Kettenblitz aus'],['Donnerkeil',{jede:4}, 'Jeder vierte Blitz ist ein riesiger mit mehr als doppeltem Schaden']] },
  gift:{ reihe:0, name:'Giftspur', text:'Wo du läufst, bleibt ätzendes Gift zurück.', schaden:48, radius:42, dauer:3,
    spezial:[['Zäher Schleim',{d:.15, l:1, kalt:1}],['Breite Spur',{f:.41}],['Seuche',{d:.15, knall:1}],
      ['Giftleichen',{pfuetze:1}, 'Aus manchen Besiegten läuft Gift aus'],['Tief im Blut',{stapel:.2}, 'Je länger das Gift wirkt, desto mehr Schaden, bis zu +100 %'],['Giftblasen',{blasen:2}, 'Alle 1,5 Sekunden platzen zwei Giftblasen unter Gegnern'],['Stinkbombe',{dash:1}, 'Dein Dash hinterlässt eine riesige Pfütze'],['Letzte Zuckung',{henk:.25}, 'Gegner unter 25 % Leben sterben sofort'],['Ansteckung',{split:2}, 'Aus Besiegten spritzt Gift auf zwei andere']] },

  sterne:{ reihe:1, name:'Sternenkreis', text:'Sterne ziehen in weitem Kreis um dich und rammen Gegner.', schaden:50, radius:155, n:3, was:'Sterne',
    spezial:[['Mehr Sterne',{n:2}],['Schwere Sterne',{d:.4, stoss:1}],['Sternenstaub',{d:.15, brenn:1}],
      ['Sternschnuppen',{wurf:5}, 'Alle 2 Sekunden schießen fünf Sterne nach außen'],['Innere Bahn',{aussen:1}, 'Dicht um dich kreisen halb so viele Sterne noch einmal'],['Supernova',{puls:1}, 'Alle 3 Sekunden leuchtet der Kreis auf und trifft alles'],['Schneller Lauf',{dreh:.45}, 'Die Sterne kreisen viel schneller und treffen öfter'],['Sternsplitter',{split:2}, 'Aus Besiegten schießen zwei Splitter'],['Glücksstern',{orb:.05}, 'Manche Besiegte lassen Leben fallen']] },
  pfeile:{ reihe:1, name:'Zauberpfeile', text:'Pfeile suchen sich selbst den nächsten Gegner.', schaden:40, radius:46, takt:1, n:3, was:'Pfeile',
    spezial:[['Salve',{n:2}],['Sprengpfeile',{f:.58}],['Frostpfeile',{kalt:1, d:.2}],
      ['Durchschlag',{durch:1}, 'Jeder Pfeil fliegt nach dem Treffer zum nächsten Gegner weiter'],['Splitterpfeile',{split:2}, 'Aus Besiegten schießen zwei Splitter'],['Erster Schuss',{frisch:.7}, '+70 % Schaden an unverletzten Gegnern'],['Volle Salve',{jede:4}, 'Jede vierte Salve trifft mehr als doppelt so hart'],['Schuss im Sprung',{dash:1}, 'Dein Dash feuert sofort eine Salve ab'],['Schnellfeuer',{rausch:.02}, 'Jeder Besiegte lässt dich kurz schneller schießen, bis zu +60 %']] },
  donner:{ reihe:1, name:'Donnerschritt', text:'Alle paar Schritte bebt unter dir der Boden.', schaden:62, radius:135, takt:.95,
    spezial:[['Leichte Füße',{t:.45}],['Erdriss',{f:.3}],['Betäubender Schlag',{d:.15, schock:1, stoss:1}],
      ['Echo der Erde',{welle:1}, 'Auf jedes Beben folgt eine größere Welle'],['Magmaspalte',{glut:1}, 'Jedes Beben lässt glühenden Boden zurück'],['Steinschlag',{stein:2}, 'Bei jedem Beben fallen zwei Felsen auf Gegner'],['Riesenschritt',{jede:4}, 'Jedes vierte Beben ist riesig und trifft mehr als doppelt so hart'],['Harte Landung',{dash:1}, 'Dein Dash löst sofort ein Beben aus'],['Mittendrin',{masse:.02}, 'Je mehr Gegner um dich sind, desto mehr Schaden, bis zu +60 %']] },
  nova:{ reihe:1, name:'Eisnova', text:'Ein Frostring breitet sich aus und bremst alles, was er trifft.', schaden:88, radius:195, takt:3, kalt:1,
    spezial:[['Nachbeben',{t:.5}],['Tiefer Winter',{f:.26}],['Eissplitter',{d:.15, knall:1}],
      ['Doppelring',{welle:1}, 'Ein zweiter, größerer Ring folgt sofort'],['Eiszapfen',{zapfen:8}, 'Aus dem Ring schießen acht Eiszapfen'],['Gefrorener Boden',{eisfeld:1}, 'Unter dir bleibt ein Eisfeld zurück'],['Schockfrost',{henk:.3}, 'Gegner unter 30 % Leben zerspringen sofort'],['Frostsprung',{dash:1}, 'Dein Dash löst eine kleine Eisnova aus'],['Kälteeinbruch',{jede:3}, 'Jede dritte Eisnova ist riesig und trifft mehr als doppelt so hart']] },
  bumerang:{ reihe:1, name:'Bumerang', text:'Fliegt in deine Laufrichtung und kommt zurück. Trifft auf beiden Wegen.', schaden:62, radius:38, takt:1.5, n:1, was:'Bumerang',
    spezial:[['Zwillingswurf',{n:1}],['Riesenbumerang',{f:.48}],['Blutige Kante',{heil:1, d:.15}],
      ['Kreissäge',{verweil:1}, 'Der Bumerang kreist am Wendepunkt und zersägt dort alles'],['Brennender Flug',{glutspur:1}, 'Er zieht eine Feuerspur hinter sich her'],['Holzsplitter',{split:2}, 'Aus Besiegten schießen zwei Splitter'],['Schwung holen',{anstieg:.1}, 'Mit jedem getroffenen Gegner trifft er härter, bis zu +100 %'],['Meisterwurf',{jede:3}, 'Jeder dritte Wurf ist riesig und trifft mehr als doppelt so hart'],['Wurf im Sprung',{dash:1}, 'Dein Dash wirft sofort einen weiteren']] },

  meteor:{ reihe:2, name:'Meteor', text:'Ein Meteor stürzt dorthin, wo die meisten Gegner stehen.', schaden:190, radius:125, takt:2.6, n:1, was:'Meteor',
    spezial:[['Meteorschauer',{n:1}],['Weltenbrand',{brenn:1, d:.15}],['Großer Brocken',{f:.38}],
      ['Krater',{glut:1}, 'Jeder Einschlag lässt Lava zurück'],['Trümmerregen',{truemmer:4}, 'Der Meteor zerbricht in vier kleine Brocken'],['Einschlagswelle',{welle:1}, 'Auf den Einschlag folgt eine große Druckwelle'],['Schwerkraft',{zieh:1}, 'Der fallende Meteor zieht Gegner an'],['Weltuntergang',{jede:3}, 'Jeder dritte Meteor ist riesig und trifft mehr als doppelt so hart'],['Wunschstern',{seelen:20}, 'Je 20 Besiegte fällt sofort ein weiterer Meteor']] },
  loch:{ reihe:2, name:'Schwarzes Loch', text:'Saugt Gegner zusammen und zermalmt sie.', schaden:86, radius:180, takt:6, dauer:3, n:1, was:'Loch',
    spezial:[['Ereignishorizont',{f:.26}],['Zweites Loch',{n:1}],['Kollaps',{d:.15, knall:1, schock:1}],
      ['Hungriges Loch',{folgt:1}, 'Das Loch wandert zu den Gegnern'],['Ausbruch',{bersten:1}, 'Am Ende explodiert es'],['Es wächst',{wachs:.7}, 'Das Loch wächst und bekommt dabei bis zu +70 % Reichweite'],['Zerreißen',{stapel:.2}, 'Je länger ein Gegner darin steckt, desto mehr Schaden, bis zu +100 %'],['Verschlingen',{henk:.3}, 'Gegner unter 30 % Leben verschwinden sofort'],['Seelenhunger',{seelen:25}, 'Je 25 Besiegte öffnet sich sofort ein weiteres Loch']] },
  strahl:{ reihe:2, name:'Lichtstrahl', text:'Ein Strahl dreht sich um dich und schneidet durch alles hindurch.', schaden:60, radius:340, n:1, was:'Strahl',
    spezial:[['Gegenstrahl',{n:1}],['Sengendes Licht',{d:.15, brenn:1}],['Heilendes Licht',{heil:1, d:.15}],
      ['Glühender Boden',{glutspur:1}, 'Wo der Strahl endet, brennt der Boden'],['Im Brennpunkt',{stapel:.2}, 'Jeder Treffer am selben Gegner wird stärker, bis zu +100 %'],['Lichtblitz',{puls:1}, 'Alle 3 Sekunden trifft ein Lichtblitz alles um dich'],['Wirbelndes Licht',{dreh:.45}, 'Der Strahl dreht sich viel schneller und trifft öfter'],['Lichtscherben',{split:2}, 'Aus Besiegten schießen zwei Lichtscherben'],['Leuchtfeuer',{baelle:2}, 'Jede Sekunde springen zwei Feuerbälle auf Gegner']] },
  wolf:{ reihe:2, name:'Geisterwolf', text:'Ein Wolf jagt neben dir und reißt Gegner auf eigene Faust.', schaden:88, radius:62, n:1, was:'Wolf',
    spezial:[['Rudelführer',{n:1}],['Blutspur',{heil:1, d:.15}],['Reißer',{d:.15, krit:.25, elite:.4}],
      ['Heulen',{puls:1}, 'Alle 3 Sekunden heult der Wolf und trifft alles um sich'],['Alphabiss',{jede:4}, 'Jeder vierte Biss ist riesig und trifft mehr als doppelt so hart'],['Jagdfieber',{rausch:.02}, 'Jeder Besiegte macht den Wolf kurz stärker, bis zu +60 %'],['An die Kehle',{henk:.3}, 'Gegner unter 30 % Leben sterben sofort'],['Bei Fuß',{dash:1}, 'Dein Dash ruft den Wolf zu dir, und er beißt alle ringsum'],['Futter',{orb:.05}, 'Manche Besiegte lassen Leben fallen']] },
  minen:{ reihe:2, name:'Minenleger', text:'Beim Laufen legst du Minen, die bei Berührung explodieren.', schaden:195, radius:100, takt:.8, dauer:12,
    spezial:[['Minenfeld',{t:.45}],['Sprengladung',{f:.3}],['Splitterminen',{d:.15, schock:1, stoss:1}],
      ['Streuminen',{truemmer:3}, 'Jede Mine wirft drei kleine Minen aus'],['Brandsatz',{glut:1}, 'Jede Explosion lässt Feuer zurück'],['Magnetminen',{zieh:1}, 'Minen ziehen Gegner an'],['Kettenzünder',{zuender:1}, 'Eine Mine zündet die Minen daneben, und die treffen härter'],['Eilige Fracht',{dash:1}, 'Dein Dash wirft drei Minen aus'],['Große Bombe',{jede:4}, 'Jede vierte Mine ist riesig und trifft mehr als doppelt so hart']] },

  atem:{ reihe:3, name:'Drachenatem', text:'Du speist Feuer auf den nächsten Gegner, auch wenn du wegläufst.', schaden:170, radius:275,
    spezial:[['Nachglühen',{d:.15, brenn:1}],['Breites Maul',{f:.3}],['Drachenblut',{heil:1, d:.15}],
      ['Zweiter Kopf',{kopf:1}, 'Du speist auch nach hinten Feuer'],['Feuerbälle',{baelle:2}, 'Jede Sekunde fliegen zwei Feuerbälle mit'],['Verbrannte Erde',{glutspur:1}, 'Der Boden vor dir brennt weiter'],['Drachenblick',{stapel:.2}, 'Je länger ein Gegner im Feuer steht, desto mehr Schaden, bis zu +100 %'],['Flügelschlag',{dash:1}, 'Dein Dash löst eine Feuerwelle aus'],['Drachenzorn',{not:.9}, 'Unter halbem Leben machst du 90 % mehr Schaden']] },
  gewitter:{ reihe:3, name:'Gewittersturm', text:'Ununterbrochen schlagen Blitze in Gegner ringsum ein.', schaden:130, radius:62, takt:.4, n:1, was:'Blitz',
    spezial:[['Dichte Wolken',{n:1}],['Hochspannung',{schock:1, d:.15}],['Kugelblitze',{f:.48}],
      ['Überschlag',{ketten:2}, 'Jeder Einschlag springt auf zwei weitere Gegner über'],['Großer Donner',{jede:5}, 'Jeder fünfte Einschlag ist riesig und trifft mehr als doppelt so hart'],['Rollender Donner',{welle:1}, 'Auf jeden Einschlag folgt eine Druckwelle'],['Schwelbrand',{glut:1}, 'Manche Einschläge setzen den Boden in Brand'],['Auge des Sturms',{masse:.02}, 'Je mehr Gegner um dich sind, desto mehr Schaden, bis zu +60 %'],['Wetterleuchten',{dash:4}, 'Dein Dash löst sofort vier Einschläge aus']] },
  zeit:{ reihe:3, name:'Zeitriss', text:'Hält Gegner ringsum fast an und trifft sie alle auf einmal.', schaden:560, radius:560, takt:7, kalt:1,
    spezial:[['Schneller Zeiger',{t:.45}],['Bruchstelle',{d:.15, schock:1}],['Letzte Sekunde',{d:.15, elite:.8}],
      ['Zweiter Glockenschlag',{nach:1}, 'Kurz danach trifft der Zeitriss noch einmal mit halber Kraft'],['Stunde null',{henk:.35}, 'Gegner unter 35 % Leben sterben sofort'],['Zeitschleife',{seelen:40}, 'Je 40 Besiegte löst er sofort noch einmal aus'],['Zurückgedreht',{dashlad:1, d:.15}, '+15 % Schaden, und dein Dash ist danach sofort wieder bereit'],['Unverhofft',{frisch:.7}, '+70 % Schaden an unverletzten Gegnern'],['Geliehene Zeit',{heil:1, d:.15}, '+15 % Schaden, und Treffer heilen dich']] },
  schatten:{ reihe:3, name:'Schattenzwilling', text:'Dein Schatten läuft dir hinterher und zerschneidet alles auf deiner Spur.', schaden:175, radius:135, n:1, was:'Schatten',
    spezial:[['Dritter Mann',{n:1}],['Lange Schatten',{f:.3}],['Seelenraub',{d:.15, heil:1, knall:1}],
      ['Schattenklingen',{wurf:6}, 'Alle 2 Sekunden wirft er sechs Klingen nach außen'],['Dunkler Puls',{puls:1}, 'Alle 3 Sekunden bricht Dunkelheit aus ihm heraus'],['Aus dem Hinterhalt',{frisch:.7}, '+70 % Schaden an unverletzten Gegnern'],['Schattensprung',{dash:1}, 'Dein Dash lässt den Schatten explodieren'],['Seelenernte',{seelen:15}, 'Je 15 Besiegte explodiert der Schatten'],['Mordlust',{rausch:.02}, 'Jeder Besiegte macht den Schatten kurz stärker, bis zu +60 %']] },
  flut:{ reihe:3, name:'Flutwelle', text:'Eine breite Welle rollt in deine Laufrichtung und reißt alles mit.', schaden:420, radius:170, takt:3.4, n:1, was:'Welle',
    spezial:[['Rückströmung',{n:1}],['Eiskaltes Wasser',{kalt:1, d:.2}],['Springflut',{t:.4}],
      ['Kreuzsee',{seiten:1}, 'Zwei schmalere Wellen rollen zur Seite'],['Nachwelle',{nach:1}, 'Eine zweite Welle mit halber Kraft folgt sofort'],['Jahrhundertflut',{jede:3}, 'Jede dritte Welle ist riesig und trifft mehr als doppelt so hart'],['Gischt',{split:2}, 'Aus Besiegten spritzen zwei Wasserstrahlen'],['Zufrierender See',{eisfeld:1}, 'Wo die Welle endet, bleibt ein Eisfeld'],['Wellenreiter',{dash:1}, 'Dein Dash löst sofort eine kleine Welle aus']] }
};
// Kombis: sind beide Skills aktiv, kommt eine Wirkung dazu.
// m: Verbesserungen je Skill. knall: b lässt Gegner explodieren, die a kurz vorher getroffen hat. mehr: b macht an solchen Gegnern mehr Schaden.
const KOMBI = [
  { a:'gift', b:'atem', name:'Giftgasexplosion', text:'Drachenatem lässt vergiftete Gegner explodieren.', knall:80, f:'#b4dc58' },
  { a:'frost', b:'nova', name:'Eisbruch', text:'Die Eisnova lässt Gegner aus den Frostwirbeln zersplittern.', knall:110, f:'#8fdcf0' },
  { a:'frost', b:'flut', name:'Eisflut', text:'Die Flutwelle lässt Gegner aus den Frostwirbeln zersplittern.', knall:120, f:'#8fdcf0' },
  { a:'loch', b:'wirbel', name:'Mahlstrom', text:'Wirbelsturm macht an Gegnern im Schwarzen Loch doppelten Schaden.', mehr:1 },
  { a:'pfeile', b:'wolf', name:'Jagdtrieb', text:'Der Geisterwolf macht an Gegnern, die ein Pfeil traf, +80 % Schaden.', mehr:.8 },
  { a:'nova', b:'zeit', name:'Stillstand', text:'Der Zeitriss trifft Gegner, die von der Eisnova gebremst sind, doppelt so hart.', mehr:1, zeit:3.5 },
  { a:'feuer', b:'meteor', name:'Weltenfeuer', text:'Ein Meteor mehr, und Getroffene brennen nach.', m:{ meteor:{ n:1, brenn:1 } } },
  { a:'feuer', b:'atem', name:'Drachenherz', text:'Heiliges Feuer reicht 15 % weiter, Drachenatem macht +30 % Schaden.', m:{ feuer:{ rx:1.15 }, atem:{ d:.3 } } },
  { a:'blitz', b:'gewitter', name:'Überspannung', text:'Kettenblitz springt viermal öfter, und das Gewitter schlägt 30 % schneller ein.', m:{ blitz:{ n:4 }, gewitter:{ t:.3 } } },
  { a:'blitz', b:'donner', name:'Donnerwetter', text:'Jeder Donnerschritt löst einen Kettenblitz aus.' },
  { a:'wirbel', b:'schatten', name:'Klingentanz', text:'Ein zweiter Schatten tanzt mit.', m:{ schatten:{ n:1 } } },
  { a:'sterne', b:'strahl', name:'Sternbild', text:'Ein Lichtstrahl und zwei Sterne mehr.', m:{ strahl:{ n:1 }, sterne:{ n:2 } } },
  { a:'sterne', b:'meteor', name:'Sternschnuppen', text:'Meteore fallen 50 % schneller, dazu kommt ein Stern mehr.', m:{ meteor:{ t:.5 }, sterne:{ n:1 } } },
  { a:'bumerang', b:'flut', name:'Brandung', text:'Ein Bumerang mehr, und die Flutwelle kommt 40 % schneller.', m:{ bumerang:{ n:1 }, flut:{ t:.4 } } },
  { a:'donner', b:'minen', name:'Kettenbeben', text:'Donnerschritt sprengt alle Minen in Reichweite sofort.' },
  { a:'gift', b:'minen', name:'Seuchenbomben', text:'Explodierende Minen hinterlassen eine große Giftwolke.' }
];
let KB = {}, KV = new Set(), KN = new Set();      // laufende Kombis: nach zweitem Skill, erste Skills, Namen
// Verbesserungen für alle Skills. ANGEBOT: Auswahl ab Stufe 11, wenn die eigenen vergeben sind
const STATTE = { kraft:['Kraft',{d:.28}], weite:['Weite',{f:.16}], tempo:['Schnelle Hände',{t:.18}], leben:['Lebenskraft',{leben:.1, d:.08}], lauf:['Flinke Füße',{lauf:.05, d:.08}], auge:['Scharfes Auge',{krit:.12, d:.08}], jaeger:['Großwildjäger',{elite:.4, d:.08}], saft:['Lebenssaft',{heil:.4, d:.1}], m0:['Meister der Kraft',{d:.7}], m1:['Meister der Weite',{f:.4, d:.15}], m2:['Meister des Tempos',{t:.45}],
  brand:['Rune des Feuers',{brenn:1, d:.2}], eis:['Rune des Eises',{kalt:1, d:.2}], blitz:['Rune des Blitzes',{schock:1, d:.2}], knall:['Rune der Zerstörung',{knall:1, d:.2}], stoss:['Rune des Windes',{stoss:1, f:.15}], dauer:['Langer Atem',{l:.35, d:.1}], mehr:['Vervielfachen',{n:1}], bund:['Lebensbund',{leben:.15, heil:.3}], eile:['Sturmschritt',{lauf:.08, t:.1}], toedlich:['Tödliche Genauigkeit',{krit:.2, elite:.2}],
  // mit Nachteil: dafür stärker
  wuchtig:['Wuchtig',{d:.6, t:-.2}], hastig:['Hastig',{t:.45, d:-.12}], riesig:['Riesig',{f:.4, t:-.15}], dicht:['Verdichtet',{d:.55, f:-.18}], opfer:['Opfergabe',{d:.7, leben:-.12}], schwer:['Schwere Last',{d:.55, lauf:-.08}] };
const ANGEBOT = { 11:['kraft','bund','eile'], 12:['brand','eis','blitz'], 13:['dauer','opfer','schwer'], 15:['mehr','kraft','tempo'], 16:['knall','stoss','bund'], 17:['dicht','riesig','hastig'], 18:['wuchtig','toedlich','jaeger'], 19:['kraft','bund','saft'], 20:['m0','m1','m2'] };
const pr = plus;
function modText(id, m){
  const k = SKILLS[id], a = [];
  if(m.n) a.push(`+${m.n} ${m.n > 1 || k.was !== 'Blitz' ? k.was : 'Blitz je Schlag'}`); if(m.d) a.push(pr(m.d)+' Schaden'); if(m.f) a.push(pr(m.f)+' Reichweite'); if(m.t) a.push(pr(m.t)+' Angriffstempo'); if(m.l) a.push(pr(m.l)+' Dauer');
  if(m.leben) a.push(pr(m.leben)+' Leben'); if(m.lauf) a.push(pr(m.lauf)+' Lauftempo');
  if(m.krit) a.push(pr(m.krit)+' Krit-Chance'); if(m.elite) a.push(pr(m.elite)+' Schaden an Elite und Bossen'); if(m.innen) a.push('verletzt dich nicht mehr'); if(m.brenn) a.push('Getroffene brennen nach'); if(m.kalt) a.push('Getroffene werden gebremst');
  if(m.schock) a.push('Getroffene erleiden 25 % mehr Schaden'); if(m.knall) a.push('Besiegte Gegner explodieren'); if(m.stoss) a.push('stößt Gegner zurück'); if(m.heil) a.push(m.heil < 1 ? 'Treffer heilen dich etwas' : 'Treffer heilen dich');
  return a.join(', ');
}
const verbesserung = (id, w) => /^s\d+$/.test(w) ? SKILLS[id].spezial[w.slice(1)] : STATTE[w];
const vText = (id, w) => { const [, m, t] = verbesserung(id, w); return t || modText(id, m); };
// Immer dieselbe Reihenfolge für denselben Text: So ändert sich das Angebot nicht, wenn man die Tafel neu öffnet
function mischFest(l, text){ let h = 9; for(const z of text) h = Math.imul(h ^ z.charCodeAt(0), 16777619) >>> 0; const r = () => ((h = Math.imul(h ^ h >>> 15, 2246822519)+0x9e3779b9 >>> 0) >>> 8)/16777216; l = [...l]; for(let i=l.length-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
// Drei Verbesserungen für die nächste offene Wahl. Eigene des Skills gehen vor, eine mit reinen Werten darf dabei sein, auf Stufe 4, 7 und 10 keine.
const WERTE_WAHL = ['weite','tempo','lauf','auge','jaeger','saft','wuchtig','hastig','riesig','dicht','opfer','schwer','kraft','leben'];
function angebot(id){
  const w = L.wahl[id] || [], st = w.length+2, k = SKILLS[id], z = (L.id || '')+id+st, eigene = mischFest(k.spezial.map((_, i) => 's'+i).filter(x => !w.includes(x)), z).slice(0, [4,7,10].includes(st) ? 3 : 2);
  if(eigene.length > 2) return eigene;
  const rest = st < 11 ? mischFest(WERTE_WAHL.filter(x => !w.includes(x)), z) : (ANGEBOT[st] || ANGEBOT[[11,12,13,15,16,17,18,19,20][(st-21)%9]] || ['m0','m1','m2']).map(x => x === 'mehr' && !k.was ? 'm1' : x === 'dauer' && !k.dauer ? 'm0' : x);
  return [...eigene, ...rest].slice(0, 3);
}
const platzVon = id => L.plaetze.find(p => p?.skill === id);
const aktiv = id => { const p = platzVon(id); return wirkt(p); };
// „Der eine Weg“ legt alle Skills bis auf den mit der höchsten Stufe still
const einziger = () => L.plaetze.filter(p => p?.an).reduce((a, p) => !a || p.stufe > a.stufe ? p : a, null);
const wirkt = p => !!p?.an && (!tal('einzel') || p === einziger());
const offeneWahl = p => p ? p.stufe-1 - (L.wahl[p.skill]?.length || 0) : 0;

let SM = {};                                      // Summe aller Verbesserungen je aktivem Skill
function berechneSkills(){
  SM = {}; KB = {}; KV = new Set(); KN = new Set();
  for(const k of KOMBI) if(aktiv(k.a) && aktiv(k.b)){ KN.add(k.name); if(k.knall || k.mehr){ (KB[k.b] ||= []).push(k); KV.add(k.a); } }
  for(const p of L.plaetze) if(p){
    const m = SM[p.skill] = { d:0, f:0, t:0, n:0, l:0, krit:0, elite:0, heil:0, leben:0, lauf:0, nx:1, rx:1, kalt:SKILLS[p.skill].kalt || 0 };
    const dazu = q => { for(const k in q) if(k === 'nx' || k === 'rx') m[k] *= q[k]; else m[k] = (m[k] || 0)+q[k]; };
    for(const w of (L.wahl[p.skill] || []).slice(0, p.stufe-1)) { dazu(verbesserung(p.skill, w)[1]); if(/^s([3-9]|\d\d)$/.test(w)) m.d += EIGEN_D; }
    for(const i of Object.values(L.items)) if(i) for(const l of [i.leg, i.leg2]) if(LEGENDEN[l]?.skill === p.skill && LEGENDEN[l].m) dazu(LEGENDEN[l].m);
    for(const k of KOMBI) if(k.m?.[p.skill] && KN.has(k.name)) dazu(k.m[p.skill]);
  }
}
// Reichweite flacht ab: Die ersten Punkte zählen fast voll, danach bringt jeder weitere weniger. Eine Obergrenze gibt es nicht.
// Aus +30 % werden +25 %, aus +100 % werden +62 %, aus +300 % werden +117 %.
const WEIT_K = .7, weitung = b => b > 0 ? WEIT_K*Math.log(1+b/WEIT_K) : Math.max(-.6, b);
const aussenRing = w => w.r+65;                   // zweiter Klingenring: fester Abstand, damit er nicht noch einmal mitwächst
function wert(id){
  const k = SKILLS[id], m = SM[id], st = platzVon(id).stufe, rausch = m.rausch && R.rausch?.[id]?.bis > zeit ? m.rausch*R.rausch[id].n : 0, rate = S.takt+m.t+rausch, roh = S.flaeche+m.f+(m.wind || 0)*(R.wind || 0);
  return { m, d:k.schaden*Math.pow(JE_STUFE, Math.min(st, 10)-1)*Math.pow(JE_SPAET, Math.max(0, st-10))*(1+m.d)*(tal('einzel') ? 1+.9*(L.plaetze.filter(p => p?.an).length-1) : 1)*kraft()*(k.takt ? 1 : 1+rate*.8), roh, r:k.radius*(1+weitung(roh))*m.rx, takt:(k.takt || 0)/(1+rate), n:((k.n || 0)+m.n)*m.nx, dauer:(k.dauer || 0)*(1+m.l+.15*tal('ausdauer')+.6*tal('felder')) };
}

/* ---------- Treffer mit den Eigenschaften des Skills ---------- */
let heilRest = 0;
function triff(e, d, id, stark=1){
  if(e.tot) return; const m = SM[id]; if(!m) return treffe(e, d);
  if(KB[id]) for(const k of KB[id]) if(e.von?.[k.a] > zeit-(k.zeit || 1.5)){ if(k.mehr) d *= 1+k.mehr; else if((e.kz || 0) < zeit){ e.kz = zeit+1.4; R.knalle.push([e.x, e.y, 105, k.knall, k.f]); } }
  if(KV.has(id)) (e.von ||= {})[id] = zeit;
  const gross = e.elite || e === R.boss, roh = tal('roh'), chaos = tal('chaos') && Math.random() < .2*Math.min(1, stark*2) ? 1+Math.floor(Math.random()*3) : 0, brand = Math.max(e.brennD || 0, d*(stark < 1 ? 2 : .35)*(tal('welt') ? 3 : 1)*(1+tal('nachbrand')));
  if(tal('jagd')) d *= gross ? 1.6 : .85; if(tal('schnitter')) d *= gross ? .75 : 1.35; if(tal('wuerfel')) d *= .4+Math.random()*1.6;
  if(tal('nah')) d *= abst(e, P)-e.r < 170 ? 1.7 : .6; if(tal('tiefkalt')) d *= e.kalt > 0 ? 1.3 : .9; if(tal('nachbrand')) d *= .92; if(tal('welt')) d *= .7;
  if(m.elite && gross) d *= 1+m.elite;
  if(m.krit && Math.random() < m.krit) d *= 2;
  if(m.frisch && e.hp > e.max*.9) d *= 1+m.frisch;
  if(m.stapel){ const n = (e.stapel ||= {})[id] || 0; d *= 1+m.stapel*Math.min(5, n); e.stapel[id] = n+(stark < 1 ? stark*2 : 1); }
  if(m.masse) d *= 1+Math.min(.6, m.masse*(R.nahe || 0));
  if(m.not && P.hp < S.leben*.5) d *= 1+m.not;
  if(m.henk && e.hp < e.max*m.henk) d = gross ? d*2 : Math.max(d, e.hp*8);
  if((m.kalt || chaos === 1) && !roh) e.kalt = Math.max(e.kalt || 0, id === 'zeit' ? 3 : id === 'nova' ? 2 : .8), e.starr = id === 'zeit' ? 3 : e.starr;
  if(!roh) if(m.schock || chaos === 2 || Math.random() < .02*tal('ladung')*Math.min(1, stark*2)) e.schock = 2.5;
  if(!roh && (m.brenn || tal('welt') || chaos === 3 || Math.random() < .03*tal('funke')*Math.min(1, stark*2))){ e.brenn = 2.5; e.brennD = brand; }
  if(e.kalt > 0) d *= 1+.1*tal('reif');
  if(m.heil){ const h = Math.min(heilRest, S.leben*.0016*m.heil*(stark < 1 ? 1 : 2)); heilRest -= h; P.hp = Math.min(S.leben, P.hp+h); }
  if(m.stoss && stark === 1 && e !== R.boss){ const a = Math.atan2(e.y-P.y, e.x-P.x), s = e.elite ? 6 : 26; e.x += Math.cos(a)*s; e.y += Math.sin(a)*s; }
  if(m.knall) e.knall = Math.max(e.knall || 0, id === 'schatten' || id === 'loch' ? 90 : 45);
  treffe(e, d); if(e.tot && !KIND) gefallen(e, id, m);
}
/* ---------- Eigene Verbesserungen ---------- */
let KIND = 0, SW = {};                            // KIND: gerade läuft eine Folgewirkung, die selbst keine weiteren auslöst. SW: Werte der aktiven Skills
const SF = { wirbel:'#7ad8ff', feuer:'#ff8a3a', frost:'#8fdcf0', blitz:'#ffd23a', gift:'#b4dc58', sterne:'#ffe27a', pfeile:'#c9a6ff', donner:'#d9a441', nova:'#8fdcf0', bumerang:'#ffb04a', meteor:'#ff8a4a', loch:'#c08aff', strahl:'#ffe97a', wolf:'#9af0d8', minen:'#ffb640', atem:'#ff7a2a', gewitter:'#ffe97a', zeit:'#e6c8ff', schatten:'#a45aff', flut:'#5fd0f0' };
function knallen(x, y, r, d, id, t=.3){ ring(x, y, r, SF[id], t); KIND++; schlag(x, y, r, d, id); KIND--; }
function kranz(id, x, y, n, d, r=16){ const a = zf(6.283); for(let i=0;i<n && R.geschosse.length < 120;i++) R.geschosse.push({ art:'klinge', id, f:SF[id], x, y, a:a+i*6.283/n, v:440, r, d, t:.75, hat:new Set() }); }
// Ein Gegner fiel durch diesen Skill
function gefallen(e, id, m){
  const w = SW[id]; if(!w) return;
  if(m.split){ const weg = new Set([e]); for(let i=0;i<m.split && R.geschosse.length < 80;i++){ const z = naechster(e.x, e.y, 320, weg); if(z) weg.add(z); R.geschosse.push({ art:'splitter', id, f:SF[id], x:e.x, y:e.y-8, a:z ? Math.atan2(z.y-e.y, z.x-e.x) : zf(6.283), v:520, r:9, d:w.d*(id === 'flut' ? .25 : w.takt ? .5 : .6), t:.7, hat:new Set([e]) }); } }
  if(m.pfuetze && Math.random() < .3) feldNeu('gift', e.x, e.y, { r:w.r*1.4, dauer:2.4, d:w.d*.8 });
  if(m.orb && Math.random() < m.orb && R.kugeln.length < 160) R.kugeln.push({ x:e.x, y:e.y, art:'hp', w:.05 });
  if(m.rausch){ const q = (R.rausch ||= {})[id] ||= { n:0, bis:0 }; q.n = q.bis < zeit ? 1 : Math.min(30, q.n+1); q.bis = zeit+4; }
}
// Einen Skill sofort auslösen, ohne auf seinen Takt zu warten: beim Dash oder nach genug besiegten Gegnern
function sofort(id, k){
  const w = SW[id]; if(!w || !R.gegner.length) return; const v = { ...w, d:w.d*k };
  if(LOS[id]) return LOS[id](v);
  if(id === 'donner') return beben(v); if(id === 'gift') return feldNeu('gift', P.x, P.y, { r:120, dauer:3.5, d:w.d*k });
  if(id === 'minen'){ for(let i=0;i<3;i++) R.minen.push({ x:P.x+Math.cos(i*2.1)*44, y:P.y+Math.sin(i*2.1)*44, r:w.r, d:v.d, t:w.dauer, scharf:.2 }); return; }
  if(id === 'schatten') for(const s of R.schatten) knallen(s[0], s[1], w.r*1.3, v.d, id); else knallen(P.x, P.y, Math.min(260, w.r*1.35), v.d*(id === 'wolf' ? 1.4 : id === 'atem' ? .28 : 1), id);
  if(id === 'wolf') for(const o of R.woelfe){ o.x = P.x+zf(50,-50); o.y = P.y+zf(50,-50); }
}
function dashSkills(){ for(const id in SW) if(SW[id].m.dash) for(let i=0;i<(id === 'gewitter' ? SW[id].m.dash : 1);i++) sofort(id, SW[id].takt ? klemm(1/SW[id].takt, .25, 1) : 1); }
const jedeVon = (id, w) => { const z = R.zaehler ||= {}; return w.m.jede && (z[id] = (z[id] || 0)+1)%w.m.jede === 0 ? { ...w, d:w.d*2.2, r:w.r*1.4 } : w; };
function loese(id, w){ LOS[id](jedeVon(id, w)); if(w.m.nach) R.spaeter.push({ t:id === 'zeit' ? .7 : .35, tu:() => LOS[id]({ ...w, d:w.d*(id === 'flut' ? .35 : .5) }) }); if(w.m.dashlad) P.dashPause = 0; }
const folgeWelle = (x, y, w, id, k=.45) => { if(w.m?.welle) R.spaeter.push({ t:.2, tu:() => knallen(x, y, w.r*1.6, w.d*k, id) }); };
const glut = (x, y, r, dauer, d) => feldNeu('glut', x, y, { r, dauer, d });
function zieheZu(x, y, r, v, dt){ for(const e of R.gegner) if(e !== R.boss && !e.tot){ const dx = x-e.x, dy = y-e.y, d = Math.hypot(dx, dy); if(d < r && d > 12){ const s = Math.min(d, v*(e.elite ? .3 : 1)*dt)/d; e.x += dx*s; e.y += dy*s; } } }
function beben(w){
  schlag(P.x, P.y, w.r, w.d, 'donner'); ring(P.x, P.y, w.r, '#d9a441', .3); funken(P.x, P.y, '#b9986a', 8); ton(80,.16,'square',.045,40); folgeWelle(P.x, P.y, w, 'donner'); if(w.m.glut) glut(P.x, P.y, w.r*.7, 2, w.d*.32);
  for(let i=0;i<(w.m.stein || 0);i++){ const e = aus(R.gegner); if(e && abst(e, P) < 460) R.fallend.push({ x:e.x, y:e.y, t:.45+i*.1, t0:.45+i*.1, r:72, d:w.d*.7, id:'donner' }); }
}
// Verbesserungen, die alle paar Sekunden von selbst etwas tun
function eigene(dt){
  R.wind = klemm((R.wind || 0)+(P.laeuft ? dt/2 : -dt), 0, 1); R.nahe = 0; for(const e of R.gegner) if(abst(e, P) < 260) R.nahe++;
  for(const z of R.spaeter) if((z.t -= dt) <= 0) z.tu(); R.spaeter = R.spaeter.filter(z => z.t > 0);
  const da = R.gegner.length > 0, U = R.uhren ||= {}, jetzt = (k, s) => { if((U[k] ??= s) > 0) U[k] -= dt; if(U[k] > 0 || !da) return false; U[k] = s; return true; };
  for(const id in SW){ const w = SW[id], m = w.m, orte = id === 'schatten' ? R.schatten : id === 'wolf' ? R.woelfe.map(o => [o.x, o.y]) : [[P.x, P.y]], teil = Math.sqrt(Math.max(1, orte.length));
    if(m.wurf && jetzt(id+'w', 2)) for(const o of orte) kranz(id, o[0], o[1], m.wurf, w.d*.55/teil);
    if(m.puls && jetzt(id+'p', 3)) for(const o of orte) knallen(o[0], o[1], klemm(w.r*1.5, 130, 270), w.d*(id === 'wolf' ? 1.6 : .9)/teil, id, .4);
    if(m.baelle && jetzt(id+'b', 1)) for(let i=0;i<m.baelle;i++){ const nah = R.gegner.filter(e => abst(e, P) < 420), e = nah.length && aus(nah); if(e) R.geschosse.push({ art:'feuerball', id, x:P.x, y:P.y-20, a:Math.atan2(e.y-e.r*.5-P.y+20, e.x-P.x), v:460, r:14, d:w.d*(id === 'atem' ? .16 : id === 'strahl' ? .9 : .5), t:1, hat:new Set() }); }
    if(m.blasen && jetzt(id+'g', 1.5)) for(let i=0;i<m.blasen;i++){ const e = dichtester(480); if(e){ feldNeu('gift', e.x+zf(30,-30), e.y+zf(30,-30), { r:78, dauer:2.2, d:w.d*.7 }); ring(e.x, e.y, 78, SF.gift, .25); } }
    if(m.spur && P.laeuft && jetzt(id+'s', .22)) glut(P.x, P.y, 46, 2, w.d*.75);
    if(m.glutspur && id === 'atem' && jetzt(id+'s', .35)) for(const k of [.45, .85]) glut(P.x+Math.cos(atemBlick())*w.r*k, P.y+Math.sin(atemBlick())*w.r*k, 34+58*k, 1.6, w.d*.18);
    if(m.glutspur && id === 'strahl' && jetzt(id+'s', .1)) for(const [a, l] of R.strahlen) glut(P.x+Math.cos(a)*l*.55, P.y+Math.sin(a)*l*.55, 44, .9, w.d);
    if(m.zug) zieheZu(P.x, P.y, w.r*2.1, 80, dt);
    if(m.seelen){ const s = R.seelen ||= {}; if(R.siege-(s[id] || 0) >= m.seelen){ s[id] = R.siege; if(da) sofort(id, 1.2); } }
  }
}
function schlag(x, y, r, d, id){ for(const e of [...R.gegner]) if(!e.tot && Math.hypot(e.x-x, e.y-y) < r+e.r) triff(e, d, id); }
const ring = (x, y, r, f, t=.3) => R.teilchen.push({ x, y, ring:r, t, f });
function dichtester(max=600){ let b = null, m = -1; for(let i=0;i<9;i++){ const e = aus(R.gegner); if(!e || abst(e, P) > max) continue; let n = e.elite || e === R.boss ? 5 : 0; for(const o of R.gegner) if(Math.abs(o.x-e.x) < 110 && Math.abs(o.y-e.y) < 110) n++; if(n > m){ m = n; b = e; } } return b; }
const blick = () => Math.atan2(P.zy ?? 0, P.zx ?? 1);
// Drachenatem dreht sich zum nächsten Gegner
const atemBlick = () => R.atemA ?? blick();
function dreheAtem(w, dt){ const e = naechster(P.x, P.y, w.r+160), z = e ? Math.atan2(e.y-P.y, e.x-P.x) : blick(), a = atemBlick(); R.atemA = a+klemm(Math.atan2(Math.sin(z-a), Math.cos(z-a)), -7*dt, 7*dt); }

/* ---------- Skills mit Takt: was passiert beim Auslösen ---------- */
const LOS = {
  frost(w){ feldNeu('frost', P.x, P.y, w); for(let i=1;i<w.n;i++){ const e = aus(R.gegner); if(e && abst(e, P) < 520) feldNeu('frost', e.x, e.y, w); } ton(420,.25,'sine',.03,160); },
  blitz(w){ blitzschlag(w); },
  pfeile(w){ for(let i=0;i<w.n;i++) R.geschosse.push({ art:'pfeil', id:'pfeile', x:P.x, y:P.y-24, a:blick()+(i-(w.n-1)/2)*.8+Math.PI*(i%2), v:430, r:w.r, d:w.d, t:2.2, durch:w.m.durch || 0, hat:new Set() }); ton(760,.07,'triangle',.02,1100); },
  nova(w){ schlag(P.x, P.y, w.r, w.d, 'nova'); ring(P.x, P.y, w.r, '#8fdcf0', .4); ring(P.x, P.y, w.r*.7, '#e4fbff', .35); folgeWelle(P.x, P.y, w, 'nova'); if(w.m.zapfen) kranz('nova', P.x, P.y, w.m.zapfen, w.d*.45); if(w.m.eisfeld) feldNeu('frost', P.x, P.y, { r:w.r*.75, dauer:2.4, d:w.d*.22 }); ton(300,.3,'triangle',.05,900); },
  bumerang(w){ const e = naechster(P.x, P.y, 420), a = P.laeuft || !e ? blick() : Math.atan2(e.y-P.y, e.x-P.x); for(let i=0;i<w.n;i++) R.geschosse.push({ art:'bumerang', id:'bumerang', x:P.x, y:P.y, a:a+i*6.283/w.n, v:520, r:w.r, d:w.d, t:3, zurueck:false, m:w.m, n:0, hat:new Set() }); },
  meteor(w){ for(let i=0;i<w.n;i++){ const e = dichtester(); if(e) R.fallend.push({ x:e.x+(i ? zf(70,-70) : 0), y:e.y+(i ? zf(70,-70) : 0), t:.6+i*.15, t0:.6+i*.15, r:w.r, d:w.d, m:w.m, id:'meteor' }); } },
  loch(w){ for(let i=0;i<w.n;i++){ const e = dichtester(460); if(e) feldNeu('loch', e.x, e.y, w); } ton(120,.5,'sine',.06,50); },
  gewitter(w){ for(let i=0;i<w.n;i++){ const nah = R.gegner.filter(e => !e.tot && abst(e, P) < 640); if(!nah.length) return; const e = aus(nah); R.blitze.push({ pf:[[e.x+zf(40,-40), e.y-420],[e.x, e.y]], t:.14 }); schlag(e.x, e.y, w.r, w.d, 'gewitter'); ring(e.x, e.y, w.r, '#ffe97a', .2); folgeWelle(e.x, e.y, w, 'gewitter', .4); if(w.m.glut && Math.random() < .4) glut(e.x, e.y, w.r, 1.8, w.d*.6); if(w.m.ketten){ const weg = new Set([e]); let v = e; for(let q=0;q<w.m.ketten;q++){ const z = naechster(v.x, v.y, 200, weg); if(!z) break; weg.add(z); R.blitze.push({ pf:[[v.x, v.y-10],[z.x, z.y-10]], t:.14 }); KIND++; triff(z, w.d*.7, 'gewitter'); KIND--; v = z; } } } ton(500,.05,'sawtooth',.012,150); },
  zeit(w){ schlag(P.x, P.y, w.r, w.d, 'zeit'); ring(P.x, P.y, w.r, '#e6c8ff', .5); R.riss = .5; ton(900,.5,'sine',.06,90); },
  flut(w){ for(let i=0;i<w.n;i++) R.geschosse.push({ art:'welle', id:'flut', x:P.x, y:P.y, a:blick()+i*6.283/w.n, v:430, r:w.r, d:w.d, t:1.5, eis:w.m.eisfeld, hat:new Set() }); if(w.m.seiten) for(const s of [-1, 1]) R.geschosse.push({ art:'welle', id:'flut', x:P.x, y:P.y, a:blick()+s*1.571, v:430, r:w.r*.6, d:w.d*.35, t:1, hat:new Set() }); ton(140,.4,'sawtooth',.03,60); }
};
const feldNeu = (id, x, y, w, gen=0) => { if(R.felder.length < 190) R.felder.push({ id, x, y, r:w.r, r0:w.r, roh:w.roh, t:w.dauer, t0:w.dauer, gen, d:w.d, m:w.m || {}, s:zf(6) }); };
function blitzschlag(w){ const weg = new Set(); blitzKette(w, w.n, weg); if(w.m.gabel) blitzKette(w, Math.ceil(w.n/2), weg); }
function blitzKette(w, n, weg){
  const m = w.m, zuletzt = []; let x = P.x, y = P.y-24, r = w.r; const pf = [[x, y]];
  while(n-- > 0){ const e = naechster(x, y, r, weg); if(!e) break; weg.add(e); x = e.x; y = e.y-e.r*.6; pf.push([x, y]); triff(e, w.d*(1+(m.anstieg || 0)*zuletzt.length), 'blitz'); zuletzt.push(e); r = 190*(1+weitung(w.roh)); }
  if(!zuletzt.length) return; R.blitze.push({ pf, t:.16 }); ton(900,.06,'sawtooth',.015,300);
  if(m.ende) knallen(x, y, 85, w.d*.2, 'blitz');
  if(m.rueck) R.spaeter.push({ t:.22, tu:() => { R.blitze.push({ pf:[...pf].reverse(), t:.14, f:'#8fdcff' }); KIND++; for(const e of zuletzt) if(!e.tot) triff(e, w.d*.45, 'blitz'); KIND--; } });
}
const strecke = (e, a, l, b) => { const dx = e.x-P.x, dy = e.y-P.y, u = dx*Math.cos(a)+dy*Math.sin(a), v = Math.abs(-dx*Math.sin(a)+dy*Math.cos(a)); return u > 0 && u < l+e.r && v < b+e.r; };

/* ---------- Ein Zeitschritt aller Skills ---------- */
function skillSchritt(dt){
  for(const k in T) T[k] = Math.max(0, T[k]-dt); const da = R.gegner.length > 0, W = {}; heilRest = Math.min(S.leben*.012, heilRest+S.leben*.045*dt);
  if(P.laeuft){ P.zx = P.dx; P.zy = P.dy; }
  R.pfad.push([P.x, P.y, zeit]); while(R.pfad.length > 400 || R.pfad[0] && zeit-R.pfad[0][2] > 5) R.pfad.shift();
  if(R.riss > 0) R.riss -= dt;
  for(const p of L.plaetze) if(wirkt(p)) W[p.skill] = wert(p.skill);
  SW = W; if(W.atem) dreheAtem(W.atem, dt); eigene(dt);
  // mit Takt
  for(const id in W) if(LOS[id] && !T[id] && da && (id !== 'blitz' || naechster(P.x, P.y, W[id].r))){ loese(id, W[id]); if(hat('echo')) T['e_'+id] = .25; T[id] = W[id].takt; }
  if(hat('echo')) for(const id in W) if(T['e_'+id] === 0){ delete T['e_'+id]; if(da) LOS[id](W[id]); }
  // beim Laufen
  if(W.gift && P.laeuft && da && !T.gift){ feldNeu('gift', P.x, P.y, W.gift); T.gift = Math.max(.12, .14*W.gift.r/42); }
  if(W.minen && P.laeuft && da && !T.minen){ if(R.minen.length > 26) R.minen.shift(); const w = jedeVon('minen', W.minen); R.minen.push({ x:P.x, y:P.y, r:w.r, d:w.d, t:w.dauer, scharf:.35, m:w.m, riesig:w !== W.minen }); T.minen = W.minen.takt; }
  if(W.donner && P.laeuft && da && (R.schritte += dt) >= W.donner.takt){ R.schritte = 0; beben(jedeVon('donner', W.donner)); if(KN.has('Donnerwetter')) blitzschlag(W.blitz); if(KN.has('Kettenbeben')) for(const m of R.minen) if(Math.hypot(m.x-P.x, m.y-P.y) < W.donner.r) m.zuend = true; }
  // ununterbrochen, mit kurzer Pause je Gegner
  if(W.sterne){ const w = W.sterne, v = 3*(1+(w.m.dreh || 0)), bahn = (n, r, u) => { for(let i=0;i<n;i++){ const a = zeit*u+i/n*6.283; R.sterne.push([P.x+Math.cos(a)*r, P.y+Math.sin(a)*r*.92, r, Math.sign(u)]); } }; R.sterne = []; bahn(w.n, w.r, v); if(w.m.aussen) bahn(Math.ceil(w.n/2), w.r*.5, -v*1.3); const g = 22*w.r/155; for(const e of R.gegner) if((e.cs || 0) < zeit && abst(e, P) < w.r+60+e.r) for(const s of R.sterne) if(Math.hypot(e.x-s[0], e.y-s[1]) < g+e.r){ e.cs = zeit+.35/(1+(w.m.dreh || 0)); triff(e, w.d, 'sterne'); break; } } else R.sterne = [];
  if(W.strahl){ const w = W.strahl; R.strahlen = Array.from({ length:w.n }, (_, i) => [zeit*2*(1+(w.m.dreh || 0))+i/w.n*6.283, w.r]); for(const e of R.gegner) if((e.cl || 0) < zeit) for(const [a, l] of R.strahlen) if(strecke(e, a, l, 16)){ e.cl = zeit+.3/(1+(w.m.dreh || 0)); triff(e, w.d, 'strahl'); break; } } else R.strahlen = [];
  if(W.wolf) woelfe(W.wolf, dt); else R.woelfe = [];
  // Geschosse
  for(const g of R.geschosse){
    g.t -= dt;
    if(g.art === 'pfeil'){ const e = naechster(g.x, g.y, 700, g.hat); if(e){ const z = Math.atan2(e.y-e.r*.5-g.y, e.x-g.x); g.a += klemm(Math.atan2(Math.sin(z-g.a), Math.cos(z-g.a)), -9*dt, 9*dt); if(Math.hypot(e.x-g.x, e.y-e.r*.5-g.y) < e.r+12){ schlag(g.x, g.y, g.r, g.d, g.id); ring(g.x, g.y, g.r, '#c9a6ff', .18); if(g.durch-- > 0){ g.hat.add(e); g.d *= .65; } else g.t = 0; } } }
    else {
      if(g.art === 'bumerang'){ if(g.halt > 0){ g.halt -= dt; g.v = 0; if((g.saege -= dt) <= 0){ g.saege = .2; g.hat.clear(); } if(g.halt <= 0){ g.zurueck = true; g.hat.clear(); } } else if(!g.zurueck){ g.v -= 720*dt; if(g.v <= 0){ if(g.m.verweil){ g.halt = .8; g.saege = .2; } else g.zurueck = true; g.hat.clear(); } } else { g.v = Math.min(620, g.v+900*dt); g.a = Math.atan2(P.y-g.y, P.x-g.x); if(Math.hypot(P.x-g.x, P.y-g.y) < 26) g.t = 0; } if(g.m.glutspur && (g.spur = (g.spur || 0)-dt) <= 0){ g.spur = .09; glut(g.x, g.y, g.r*1.1, 1.3, g.d*.4); } }
      for(const e of R.gegner) if(!e.tot && !g.hat.has(e)){ const dx = e.x-g.x, dy = e.y-g.y, q = g.art === 'welle' ? Math.abs(dx*Math.cos(g.a)+dy*Math.sin(g.a)) < 26+e.r && Math.abs(-dx*Math.sin(g.a)+dy*Math.cos(g.a)) < g.r+e.r : Math.hypot(dx, dy) < g.r+e.r; if(q){ g.hat.add(e); if(g.art === 'feuerball'){ g.t = 0; ring(g.x, g.y, 46, '#ff8a4a', .22); for(const n of [...R.gegner]) if(!n.tot && Math.hypot(n.x-g.x, n.y-g.y) < 46+n.r) treffe(n, g.d); break; } if(g.art === 'splitter' || g.art === 'klinge'){ KIND++; triff(e, g.d, g.id); KIND--; if(g.art === 'splitter'){ g.t = 0; break; } continue; } triff(e, g.d*(g.m?.anstieg ? 1+g.m.anstieg*Math.min(10, g.n++) : 1)*(g.halt > 0 ? .22 : 1), g.id); if(g.art === 'welle' && e !== R.boss){ const s = e.elite ? 20 : 95; e.x += Math.cos(g.a)*s; e.y += Math.sin(g.a)*s; } } }
    }
    g.x += Math.cos(g.a)*g.v*dt; g.y += Math.sin(g.a)*g.v*dt;
  }
  for(const g of R.geschosse) if(g.t <= 0 && g.eis) feldNeu('frost', g.x, g.y, { r:110, dauer:2.6, d:g.d*.16 });
  R.geschosse = R.geschosse.filter(g => g.t > 0);
  const brocken = []; for(const f of R.fallend){ f.t -= dt; if(f.m?.zieh) zieheZu(f.x, f.y, f.r*2.2, 190, dt); if(f.t <= 0){ schlag(f.x, f.y, f.r, f.d, f.id); folgeWelle(f.x, f.y, f, f.id, .4); if(f.m?.glut) glut(f.x, f.y, f.r*.9, 2.4, f.d*.2); for(let i=0;i<(f.m?.truemmer || 0);i++){ const a = i*1.571+zf(.8), t = .3+i*.07; brocken.push({ x:f.x+Math.cos(a)*f.r*1.1, y:f.y+Math.sin(a)*f.r*1.1, t, t0:t, r:f.r*.55, d:f.d*.32, id:f.id }); } ring(f.x, f.y, f.r, '#ff8a4a', .35); flecken(f.x, f.y, f.r*.9, '', true); funken(f.x, f.y, '#ffb640', 14); schuettel = Math.max(schuettel, 3); ton(70,.25,'sawtooth',.05,30); } } R.fallend = R.fallend.filter(f => f.t > 0).concat(brocken);
  const streu = []; for(const m of R.minen){ m.t -= dt; m.scharf -= dt; if(m.m?.zieh) zieheZu(m.x, m.y, 170, 75, dt); if(m.zuend || m.scharf <= 0 && naechster(m.x, m.y, 20)){ if(KN.has('Seuchenbomben')) feldNeu('gift', m.x, m.y, { r:95, dauer:3, d:W.gift.d }); m.t = 0; if(m.m?.glut) glut(m.x, m.y, m.r*.75, 2.2, m.d*.22); if(m.m?.zuender) for(const o of R.minen) if(o.t > 0 && !o.zuend && Math.hypot(o.x-m.x, o.y-m.y) < 185){ o.zuend = true; o.d *= 2; } for(let i=0;i<(m.m?.truemmer || 0);i++){ const a = i*2.094+zf(1); streu.push({ x:m.x+Math.cos(a)*m.r*.9, y:m.y+Math.sin(a)*m.r*.9, r:m.r*.65, d:m.d*.3, t:4, scharf:.25 }); } schlag(m.x, m.y, m.r, m.d, 'minen'); ring(m.x, m.y, m.r, '#ffb640', .28); flecken(m.x, m.y, m.r*.6, '', true); funken(m.x, m.y, '#ff6a3d', 8); ton(110,.14,'sawtooth',.035,45); } } R.minen = R.minen.filter(m => m.t > 0).concat(streu).slice(-46);
  for(const f of R.felder){ f.t -= dt; if(f.m.wachs && f.roh !== undefined) f.r = f.r0*(1+weitung(f.roh+f.m.wachs*Math.min(1, 1.4*(1-f.t/f.t0))))/(1+weitung(f.roh)); if(f.m.folgt){ const e = naechster(f.x, f.y, 520); if(e){ const d = Math.hypot(e.x-f.x, e.y-f.y) || 1, v = Math.min(d, 95*dt)/d; f.x += (e.x-f.x)*v; f.y += (e.y-f.y)*v; } } if(f.t <= 0 && f.m.bersten) knallen(f.x, f.y, f.r*1.25, f.d*1.1, f.id, .4); if(f.t <= 0 && f.id === 'frost' && f.gen < 2 && hat('rekursion')) feldNeu('frost', f.x, f.y, { r:f.r*.72, dauer:f.t0, d:f.d*.8 }, f.gen+1); } R.felder = R.felder.filter(f => f.t > 0);

  // Flächenschaden fünfmal je Sekunde
  if((R.dot -= dt) > 0) return; R.dot = .2; const q = .2, gift = R.felder.filter(f => f.id === 'gift'), feuer = R.felder.filter(f => f.id === 'glut'), rest = R.felder.filter(f => f.id !== 'gift' && f.id !== 'glut');
  R.schatten = W.schatten ? Array.from({ length:W.schatten.n }, (_, i) => { const z = zeit-.8*(i+1); return R.pfad.find(p => p[2] >= z) || [P.x, P.y]; }) : [];
  const atem = W.atem, ba = atemBlick(), rund = atem?.m.rund;
  for(const e of [...R.gegner]){
    const d = abst(e, P)-e.r; e.kalt = tal('eiszeit') ? Math.max(.3, e.kalt || 0) : Math.max(0, (e.kalt || 0)-q); e.starr = Math.max(0, (e.starr || 0)-q); e.schock -= q;
    if(e.brenn > 0){ e.brenn -= q; treffe(e, (e.brennD || 0)*q); if(e.brenn <= 0) e.brennD = 0; }
    if(W.wirbel && d < W.wirbel.r) triff(e, W.wirbel.d*q, 'wirbel', q); else if(W.wirbel?.m.aussen && d < aussenRing(W.wirbel)) triff(e, W.wirbel.d*q*.5, 'wirbel', q);
    if(W.feuer && d < W.feuer.r) triff(e, W.feuer.d*q, 'feuer', q);
    if(atem && d < atem.r && (rund || winkelAb(Math.atan2(e.y-P.y, e.x-P.x), ba) < .6)) triff(e, atem.d*q*(rund ? .6 : 1), 'atem', q); else if(atem?.m.kopf && d < atem.r && winkelAb(Math.atan2(e.y-P.y, e.x-P.x), ba+Math.PI) < .6) triff(e, atem.d*q*.45, 'atem', q);
    for(const s of R.schatten) if(Math.hypot(e.x-s[0], e.y-s[1]) < W.schatten.r+e.r){ triff(e, W.schatten.d*q, 'schatten', q); break; }
    for(const f of gift) if(Math.abs(e.x-f.x) < f.r+e.r && Math.hypot(e.x-f.x, e.y-f.y) < f.r+e.r*.7){ triff(e, f.d*q, 'gift', q); break; }
    for(const f of feuer) if(Math.hypot(e.x-f.x, e.y-f.y) < f.r+e.r*.7){ treffe(e, f.d*q); break; }
    for(const f of rest) if(Math.hypot(e.x-f.x, e.y-f.y) < f.r+e.r){
      triff(e, f.d*q, f.id, q); if(f.id === 'frost') e.kalt = Math.max(e.kalt, .6);
      if(e !== R.boss && (f.id === 'loch' || hat('nullpunkt'))){ const z = (e.elite ? .06 : .17)*(f.id === 'loch' ? 1.4 : 1); e.x += (f.x-e.x)*z; e.y += (f.y-e.y)*z; } }
  }
  for(const [x, y, r, d, f] of R.knalle.splice(0, 14)){ ring(x, y, r, f || '#ffb27a'); for(const e of [...R.gegner]) if(Math.hypot(e.x-x, e.y-y) < r+e.r) treffe(e, d*kraft()*Math.pow(1.14, R.d.tiefe)*(tal('spreng') ? 2.5 : 1)); }
}
function woelfe(w, dt){
  while(R.woelfe.length < w.n) R.woelfe.push({ x:P.x+zf(40,-40), y:P.y+zf(40,-40), cd:0, dir:1, ph:zf(6) }); R.woelfe.length = w.n;
  R.woelfe.forEach((o, i) => { let z = null, m = 1e9; for(const e of R.gegner){ if(e.tot) continue; const d = Math.hypot(e.x-o.x, e.y-o.y)+abst(e, P)*.6+(i ? (Math.sin(i*9+e.ph*0+e.max)*60) : 0); if(d < m && abst(e, P) < 560){ m = d; z = e; } }
    o.cd -= dt; o.ph += dt; const zx = z ? z.x : P.x-50+i*100, zy = z ? z.y : P.y+34, d = Math.hypot(zx-o.x, zy-o.y); if(d > (z ? z.r+16 : 12)){ const v = Math.min(d/dt, 390); o.x += (zx-o.x)/d*v*dt; o.y += (zy-o.y)/d*v*dt; o.dir = zx < o.x ? -1 : 1; o.rennt = true; } else { o.rennt = false; if(z && o.cd <= 0){ o.cd = .42; const b = jedeVon('wolf', w); schlag(z.x, z.y, b.r*(b === w ? .6 : 1), b.d, 'wolf'); ring(z.x, z.y, b.r, '#9af0d8', b === w ? .16 : .3); } } });
}
