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
    spezial:[['Heilende Klingen',{d:.15, heil:1}],['Lange Klingen',{f:.3}],['Schwachstelle',{schock:1, d:.15}],
      ['Klingenwurf',{wurf:6}, 'Alle 2 Sekunden fliegen sechs Klingen nach außen'],['Zweiter Ring',{aussen:1}, 'Weiter außen dreht sich ein zweiter Klingenring mit'],['Rückenwind',{wind:.45}, 'Beim Laufen bekommt der Wirbel bis zu +45 % Reichweite'],['Strudel',{zug:1}, 'Zieht Gegner in die Klingen hinein'],['Letzter Hieb',{henk:.25}, 'Gegner unter 25 % Leben sind sofort besiegt'],['Immer schneller',{rausch:.02}, 'Jeder Besiegte beschleunigt die Klingen kurz, bis zu +60 %']] },
  feuer:{ reihe:0, name:'Heiliges Feuer', text:'Eine Feueraura verbrennt alles ringsum und langsam auch dich.', schaden:27, radius:145,
    spezial:[['Feuerfest',{innen:1, d:.15}],['Nachbrennen',{d:.15, brenn:1}],['Feuerwerk',{d:.15, knall:1}],
      ['Brennende Sohlen',{spur:1}, 'Beim Laufen hinterlässt du eine Feuerspur'],['Feuerbälle',{baelle:2}, 'Jede Sekunde schießen zwei Feuerbälle aus der Aura'],['Feuerring',{puls:1}, 'Alle 3 Sekunden rollt ein Feuerring nach außen'],['Heißer Kern',{kern:.7}, 'Je näher ein Gegner bei dir steht, desto mehr Schaden, bis zu +70 %'],['Hitzestau',{stapel:.2}, 'Je länger ein Gegner im Feuer steht, desto mehr Schaden, bis zu +100 %'],['Lebensfunken',{orb:.05}, 'Manche Besiegte lassen Leben fallen']] },
  frost:{ reihe:0, name:'Frostwirbel', text:'Unter dir entstehen Eiswirbel, die schaden und bremsen.', schaden:38, radius:120, takt:2.4, dauer:3, n:1, was:'Wirbel',
    spezial:[['Doppelwirbel',{n:1}],['Splittereis',{d:.15, knall:1}],['Ewiges Eis',{l:.7, f:.1}],
      ['Wandernde Wirbel',{folgt:1}, 'Die Wirbel wandern den Gegnern hinterher'],['Eisbombe',{bersten:1}, 'Jeder Wirbel explodiert am Ende'],['Lawine',{wachs:.7}, 'Wirbel wachsen und bekommen dabei bis zu +70 % Reichweite'],['Eiswall',{schutz:.35}, 'Solange du in einem Wirbel stehst, bekommst du 35 % weniger Schaden'],['Festgefroren',{frier:1.2}, 'Wer länger in einem Wirbel steht, friert für 1,5 Sekunden fest. Bosse nicht'],['Auge des Wirbels',{auge:.3}, 'Solange du in einem Wirbel stehst, greifen alle deine Skills 30 % schneller an']] },
  blitz:{ reihe:0, name:'Kettenblitz', text:'Ein Blitz springt von Gegner zu Gegner.', schaden:36, radius:310, takt:1.1, n:5, was:'Sprünge',
    spezial:[['Lange Kette',{n:4}],['Schock',{d:.15, schock:1}],['Schnelle Blitze',{t:.4}],
      ['Gabelblitz',{gabel:1}, 'Ein zweiter, halb so langer Blitz schlägt gleichzeitig ein'],['Knall am Ende',{ende:1}, 'Der letzte Sprung endet in einer Explosion'],['Hin und zurück',{rueck:1}, 'Die Kette läuft noch einmal zurück und trifft alle erneut'],['Wachsende Spannung',{anstieg:.09}, 'Jeder Sprung trifft härter als der davor'],['Geballte Ladung',{bogen:.25}, 'Findet der Blitz keinen neuen Gegner, entladen sich die übrigen Sprünge im stärksten getroffenen. Gut gegen Bosse'],['Riesenblitz',{jede:4}, 'Jeder vierte Blitz ist ein riesiger mit mehr als doppeltem Schaden']] },
  gift:{ reihe:0, name:'Giftspur', text:'Wo du läufst, bleibt ätzendes Gift zurück.', schaden:48, radius:42, dauer:3,
    spezial:[['Zäher Schleim',{d:.15, l:1, kalt:1}],['Breite Spur',{f:.41}],['Giftexplosion',{d:.15, knall:1}],
      ['Giftpfützen',{pfuetze:1}, 'Aus manchen Besiegten läuft Gift aus'],['Starkes Gift',{stapel:.2}, 'Je länger das Gift wirkt, desto mehr Schaden, bis zu +100 %'],['Giftblasen',{blasen:2}, 'Alle 1,5 Sekunden platzen zwei Giftblasen unter Gegnern'],['Stinkbombe',{dash:1}, 'Dein Dash hinterlässt eine riesige Pfütze'],['Schwächegift',{schwach:.25}, 'Vergiftete Gegner fügen dir bei Berührung 25 % weniger Schaden zu'],['Ansteckung',{split:2}, 'Aus Besiegten spritzt Gift auf zwei andere']] },

  sterne:{ reihe:1, name:'Sternenkreis', text:'Sterne ziehen in weitem Kreis um dich und rammen Gegner.', schaden:50, radius:155, n:3, was:'Sterne',
    spezial:[['Mehr Sterne',{n:2}],['Schwere Sterne',{d:.4, stoss:1}],['Sternenstaub',{d:.15, brenn:1}],
      ['Sternwurf',{wurf:5}, 'Alle 2 Sekunden schießen fünf Sterne nach außen'],['Innere Bahn',{aussen:1}, 'Dicht um dich kreisen halb so viele Sterne noch einmal'],['Supernova',{voll:30}, 'Nach je 30 Treffern explodieren alle Sterne auf einmal'],['Schneller Lauf',{dreh:.45}, 'Die Sterne kreisen viel schneller und treffen öfter'],['Sternenschild',{fang:1}, 'Deine Sterne fangen gegnerische Geschosse ab'],['Pendelbahn',{pendel:1}, 'Die Sterne schwingen nach innen und außen und treffen so Gegner in jeder Entfernung']] },
  pfeile:{ reihe:1, name:'Zauberpfeile', text:'Pfeile suchen sich selbst den nächsten Gegner.', schaden:40, radius:46, takt:1, n:3, was:'Pfeile',
    spezial:[['Mehr Pfeile',{n:2}],['Sprengpfeile',{f:.58}],['Frostpfeile',{kalt:1, d:.2}],
      ['Weiterflug',{durch:1}, 'Jeder Pfeil fliegt nach dem Treffer zum nächsten Gegner weiter'],['Splitterpfeile',{split:2}, 'Aus Besiegten schießen zwei Splitter'],['Erster Schuss',{frisch:.7}, '+70 % Schaden an unverletzten Gegnern'],['Erst die Großen',{ziel:1, elite:.5}, 'Pfeile fliegen zuerst auf Elite und Bosse und treffen sie 50 % härter'],['Doppelschuss',{nochmal:.35}, 'Jeder Schuss hat 35 % Chance, sofort noch einmal zu fliegen'],['Schnellfeuer',{rausch:.02}, 'Jeder Besiegte lässt dich kurz schneller schießen, bis zu +60 %']] },
  donner:{ reihe:1, name:'Donnerschritt', text:'Alle paar Schritte bebt unter dir der Boden.', schaden:62, radius:135, takt:.95,
    spezial:[['Leichte Füße',{t:.45}],['Weites Beben',{f:.3}],['Erschütterung',{d:.15, schock:1, stoss:1}],
      ['Echo der Erde',{welle:1}, 'Auf jedes Beben folgt eine größere Welle'],['Lavaspalte',{glut:1}, 'Jedes Beben lässt glühenden Boden zurück'],['Steinschlag',{stein:2}, 'Bei jedem Beben fallen zwei Felsen auf Gegner'],['Unaufhaltsam',{unberuehrt:1}, 'Solange dich nichts trifft, werden die Beben stärker, nach 8 Sekunden doppelt so stark'],['Harte Landung',{dash:1}, 'Dein Dash löst sofort ein Beben aus'],['Mittendrin',{masse:.02}, 'Je mehr Gegner um dich sind, desto mehr Schaden, bis zu +60 %']] },
  nova:{ reihe:1, name:'Eisnova', text:'Ein Frostring breitet sich aus und bremst alles, was er trifft.', schaden:88, radius:195, takt:3, kalt:1,
    spezial:[['Schneller Frost',{t:.5}],['Tiefer Winter',{f:.26}],['Splitternde Kälte',{d:.15, knall:1}],
      ['Doppelring',{welle:1}, 'Ein zweiter, größerer Ring folgt sofort'],['Eiszapfen',{zapfen:8}, 'Aus dem Ring schießen acht Eiszapfen'],['Gefrorener Boden',{eisfeld:1}, 'Unter dir bleibt ein Eisfeld zurück'],['Schockfrost',{henk:.3}, 'Gegner unter 30 % Leben zerspringen sofort'],['Eispanzer',{panzer:9}, 'Alle 9 Sekunden umhüllt dich die Eisnova mit einem Schild, das einen Treffer abhält'],['Eisiger Sog',{saug:1}, 'Der Ring zieht getroffene Gegner in deine Nähe, wo die anderen Skills sie treffen']] },
  bumerang:{ reihe:1, name:'Bumerang', text:'Fliegt in deine Laufrichtung und kommt zurück. Trifft auf beiden Wegen.', schaden:62, radius:38, takt:1.5, n:1, was:'Bumerang',
    spezial:[['Zwillingswurf',{n:1}],['Riesenbumerang',{f:.48}],['Heilender Wurf',{heil:1, d:.15}],
      ['Kreissäge',{verweil:1}, 'Der Bumerang kreist am Wendepunkt und trifft dort alles mehrmals'],['Brennender Flug',{glutspur:1}, 'Er zieht eine Feuerspur hinter sich her'],['Zugabe',{runde:.6}, 'Kaum ist er zurück, fliegt er noch einmal los, mit 60 % Schaden'],['Schwung holen',{anstieg:.1}, 'Mit jedem getroffenen Gegner trifft er härter, bis zu +100 %'],['Meisterwurf',{jede:3}, 'Jeder dritte Wurf ist riesig und trifft mehr als doppelt so hart'],['Fangnetz',{mitzieh:1}, 'Auf dem Rückweg schleift er Gegner mit und sammelt sie in deiner Nähe']] },

  meteor:{ reihe:2, name:'Meteor', text:'Ein Meteor stürzt dorthin, wo die meisten Gegner stehen.', schaden:190, radius:125, takt:2.6, n:1, was:'Meteor',
    spezial:[['Meteorschauer',{n:1}],['Brennender Schweif',{brenn:1, d:.15}],['Großer Brocken',{f:.38}],
      ['Krater',{glut:1}, 'Jeder Einschlag lässt Lava zurück'],['Trümmerregen',{truemmer:4}, 'Der Meteor zerbricht in vier kleine Brocken'],['Einschlagswelle',{welle:1}, 'Auf den Einschlag folgt eine große Druckwelle'],['Schwerkraft',{zieh:1}, 'Der fallende Meteor zieht Gegner an'],['Punktlandung',{einsam:1}, 'Trifft ein Meteor nur einen einzigen Gegner, macht er doppelten Schaden. Gut gegen Bosse'],['Wunschstern',{seelen:20}, 'Je 20 Besiegte fällt sofort ein weiterer Meteor']] },
  loch:{ reihe:2, name:'Schwarzes Loch', text:'Saugt Gegner zusammen und zermalmt sie.', schaden:86, radius:180, takt:6, dauer:3, n:1, was:'Loch',
    spezial:[['Riesenloch',{f:.26}],['Zweites Loch',{n:1}],['Einsturz',{d:.15, knall:1, schock:1}],
      ['Hungriges Loch',{folgt:1}, 'Das Loch wandert zu den Gegnern'],['Großer Knall',{bersten:1}, 'Am Ende explodiert es'],['Nimmersatt',{nahrung:1}, 'Jeder, der darin stirbt, macht das Loch größer und hält es länger offen'],['Starker Druck',{stapel:.2}, 'Je länger ein Gegner darin steckt, desto mehr Schaden, bis zu +100 %'],['Gedränge',{gedraenge:.1}, 'Je mehr Gegner im Loch stecken, desto mehr Schaden, bis zu +100 %'],['Noch ein Loch',{seelen:25}, 'Je 25 Besiegte öffnet sich sofort ein weiteres Loch']] },
  strahl:{ reihe:2, name:'Lichtstrahl', text:'Ein Strahl dreht sich um dich und schneidet durch alles hindurch.', schaden:60, radius:340, n:1, was:'Strahl',
    spezial:[['Zweiter Strahl',{n:1}],['Heißes Licht',{d:.15, brenn:1}],['Heilendes Licht',{heil:1, d:.15}],
      ['Glühender Boden',{glutspur:1}, 'Wo der Strahl endet, brennt der Boden'],['Im Brennpunkt',{stapel:.2}, 'Jeder Treffer am selben Gegner wird stärker, bis zu +100 %'],['Brennglas',{lupe:1, elite:.3}, 'Auf Elite und Bossen dreht sich der Strahl langsamer und trifft sie 30 % härter'],['Wirbelndes Licht',{dreh:.45}, 'Der Strahl dreht sich viel schneller und trifft öfter'],['Lichtscherben',{split:2}, 'Aus Besiegten schießen zwei Lichtscherben'],['Fernlicht',{fern:.8}, 'Je weiter weg ein Gegner steht, desto mehr Schaden, bis zu +80 %']] },
  wolf:{ reihe:2, name:'Geisterwolf', text:'Ein Wolf jagt neben dir und reißt Gegner auf eigene Faust.', schaden:88, radius:62, n:1, was:'Wolf',
    spezial:[['Zweiter Wolf',{n:1}],['Treuer Freund',{heil:1, d:.15}],['Scharfe Zähne',{d:.15, krit:.25, elite:.4}],
      ['Heulen',{puls:1}, 'Alle 3 Sekunden heult der Wolf und trifft alles um sich'],['Rudelruf',{welpen:12}, 'Je 12 Besiegte jagt 10 Sekunden lang ein weiterer Wolf mit, höchstens drei'],['Wilde Jagd',{hetze:1}, 'Der Wolf rennt schneller, und nach jedem erlegten Gegner beißt er sofort wieder zu'],['Wachhund',{huet:1, stoss:1}, 'Der Wolf greift immer den Gegner an, der dir am nächsten ist, und wirft ihn zurück'],['Bei Fuß',{dash:1}, 'Dein Dash ruft den Wolf zu dir, und er beißt alle ringsum'],['Futter',{orb:.05}, 'Manche Besiegte lassen Leben fallen']] },
  minen:{ reihe:2, name:'Minenleger', text:'Beim Laufen legst du Minen, die bei Berührung explodieren.', schaden:195, radius:100, takt:.8, dauer:12,
    spezial:[['Minenfeld',{t:.45}],['Große Minen',{f:.3}],['Stoßminen',{d:.15, schock:1, stoss:1}],
      ['Mini-Minen',{truemmer:3}, 'Jede Mine wirft drei kleine Minen aus'],['Feuerminen',{glut:1}, 'Jede Explosion lässt Feuer zurück'],['Magnetminen',{zieh:1}, 'Minen ziehen Gegner an'],['Kettenzünder',{zuender:1}, 'Eine Mine zündet die Minen daneben, und die treffen härter'],['Rollminen',{rollt:1}, 'Scharfe Minen rollen von selbst auf Gegner zu'],['Gut vergraben',{reift:1.5}, 'Je länger eine Mine liegt, desto stärker wird sie, bis zu +150 % nach 6 Sekunden']] },

  atem:{ reihe:3, name:'Drachenatem', text:'Du speist Feuer auf den nächsten Gegner, auch wenn du wegläufst.', schaden:170, radius:275,
    spezial:[['Nachglühen',{d:.15, brenn:1}],['Weiter Atem',{f:.3}],['Heilende Flammen',{heil:1, d:.15}],
      ['Zweiter Kopf',{kopf:1}, 'Du speist auch nach hinten Feuer'],['Breites Maul',{breit:.6}, 'Der Feuerkegel ist 60 % breiter'],['Glühender Weg',{glutspur:1}, 'Der Boden vor dir brennt weiter'],['Aus der Nähe',{kern:.8}, 'Je näher ein Gegner bei dir steht, desto mehr Schaden, bis zu +80 %'],['Feuerkugel',{kugel:5}, 'Alle 5 Sekunden stürzt eine riesige Feuerkugel auf die größte Gruppe'],['Drachenzorn',{not:.9}, 'Unter halbem Leben machst du 90 % mehr Schaden']] },
  gewitter:{ reihe:3, name:'Gewittersturm', text:'Ununterbrochen schlagen Blitze in Gegner ringsum ein.', schaden:130, radius:62, takt:.4, n:1, was:'Blitz',
    spezial:[['Dichte Wolken',{n:1}],['Hochspannung',{schock:1, d:.15}],['Kugelblitze',{f:.48}],
      ['Springende Blitze',{ketten:2}, 'Jeder Einschlag springt auf zwei weitere Gegner über'],['Höchster Punkt',{staerkst:1}, 'Jeder zweite Blitz trifft den Gegner mit dem meisten Leben'],['Rollender Donner',{welle:1}, 'Auf jeden Einschlag folgt eine Druckwelle'],['Blitzbrand',{glut:1}, 'Manche Einschläge setzen den Boden in Brand'],['Auge des Sturms',{masse:.02}, 'Je mehr Gegner um dich sind, desto mehr Schaden, bis zu +60 %'],['Ruhe vor dem Sturm',{unberuehrt:.8}, 'Solange dich nichts trifft, werden die Blitze stärker, nach 8 Sekunden +80 %']] },
  zeit:{ reihe:3, name:'Zeitriss', text:'Hält Gegner ringsum fast an und trifft sie alle auf einmal.', schaden:560, radius:560, takt:7, kalt:1,
    spezial:[['Schneller Zeiger',{t:.45}],['Aus dem Takt',{d:.15, schock:1}],['Letzte Sekunde',{d:.15, elite:.8}],
      ['Zweiter Glockenschlag',{nach:1}, 'Kurz danach trifft der Zeitriss noch einmal mit halber Kraft'],['Abgelaufen',{henk:.35}, 'Gegner unter 35 % Leben sind sofort besiegt'],['Zeitschleife',{seelen:40}, 'Je 40 Besiegte löst er sofort noch einmal aus'],['Zurückgedreht',{dashlad:1, d:.15}, '+15 % Schaden, und dein Dash ist danach sofort wieder bereit'],['Überraschung',{frisch:.7}, '+70 % Schaden an unverletzten Gegnern'],['Geschenkte Zeit',{heil:1, d:.15}, '+15 % Schaden, und Treffer heilen dich']] },
  schatten:{ reihe:3, name:'Schattenzwilling', text:'Dein Schatten läuft dir hinterher und zerschneidet alles auf deiner Spur.', schaden:175, radius:135, n:1, was:'Schatten',
    spezial:[['Noch ein Schatten',{n:1}],['Lange Schatten',{f:.3}],['Dunkle Kraft',{d:.15, heil:1, knall:1}],
      ['Schattenklingen',{wurf:6}, 'Alle 2 Sekunden wirft er sechs Klingen nach außen'],['Dunkle Welle',{puls:1}, 'Alle 3 Sekunden bricht Dunkelheit aus ihm heraus'],['Aus dem Hinterhalt',{frisch:.7}, '+70 % Schaden an unverletzten Gegnern'],['Schattensprung',{dash:1}, 'Dein Dash lässt den Schatten explodieren'],['Schattenknall',{seelen:15}, 'Je 15 Besiegte explodiert der Schatten'],['Schattenjagd',{rausch:.02}, 'Jeder Besiegte macht den Schatten kurz stärker, bis zu +60 %']] },
  flut:{ reihe:3, name:'Flutwelle', text:'Eine breite Welle rollt in deine Laufrichtung und reißt alles mit.', schaden:420, radius:170, takt:3.4, n:1, was:'Welle',
    spezial:[['Doppelwelle',{n:1}],['Eiskaltes Wasser',{kalt:1, d:.2}],['Schnelle Flut',{t:.4}],
      ['Seitenwellen',{seiten:1}, 'Zwei schmalere Wellen rollen zur Seite'],['Nachwelle',{nach:1}, 'Eine zweite Welle mit halber Kraft folgt sofort'],['Ebbe',{ebbe:.5}, 'Am Ende kehrt die Welle um und rollt mit halber Kraft zurück'],['An die Wand',{wand:.8}, 'Wen die Welle gegen eine Wand spült, den trifft sie noch einmal mit 80 % Schaden'],['Zufrierender See',{eisfeld:1}, 'Wo die Welle endet, bleibt ein Eisfeld'],['Wellenreiter',{dash:1}, 'Dein Dash löst sofort eine kleine Welle aus']] }
};
// Kombis: sind beide Skills aktiv, kommt eine Wirkung dazu.
// m: Verbesserungen je Skill. knall: b lässt Gegner explodieren, die a kurz vorher getroffen hat. mehr: b macht an solchen Gegnern mehr Schaden.
const KOMBI = [
  { a:'gift', b:'atem', name:'Giftfeuer', text:'Drachenatem lässt vergiftete Gegner explodieren.', knall:80, f:'#b4dc58' },
  { a:'frost', b:'nova', name:'Eisbruch', text:'Die Eisnova lässt Gegner aus den Frostwirbeln zersplittern.', knall:110, f:'#8fdcf0' },
  { a:'frost', b:'flut', name:'Eisflut', text:'Die Flutwelle lässt Gegner aus den Frostwirbeln zersplittern.', knall:120, f:'#8fdcf0' },
  { a:'loch', b:'wirbel', name:'Klingenstrudel', text:'Wirbelsturm macht an Gegnern im Schwarzen Loch doppelten Schaden.', mehr:1 },
  { a:'pfeile', b:'wolf', name:'Jagdfieber', text:'Der Geisterwolf macht an Gegnern, die ein Pfeil traf, +80 % Schaden.', mehr:.8 },
  { a:'nova', b:'zeit', name:'Stillstand', text:'Der Zeitriss trifft Gegner, die von der Eisnova gebremst sind, doppelt so hart.', mehr:1, zeit:3.5 },
  { a:'feuer', b:'meteor', name:'Feuerregen', text:'Ein Meteor mehr, und Getroffene brennen nach.', m:{ meteor:{ n:1, brenn:1 } } },
  { a:'feuer', b:'atem', name:'Drachenherz', text:'Heiliges Feuer reicht 15 % weiter, Drachenatem macht +30 % Schaden.', m:{ feuer:{ rx:1.15 }, atem:{ d:.3 } } },
  { a:'blitz', b:'gewitter', name:'Blitz und Donner', text:'Kettenblitz springt viermal öfter, und das Gewitter schlägt 30 % schneller ein.', m:{ blitz:{ n:4 }, gewitter:{ t:.3 } } },
  { a:'blitz', b:'donner', name:'Donnerwetter', text:'Jeder Donnerschritt löst einen Kettenblitz aus.' },
  { a:'wirbel', b:'schatten', name:'Klingentanz', text:'Ein zweiter Schatten tanzt mit.', m:{ schatten:{ n:1 } } },
  { a:'sterne', b:'strahl', name:'Sternbild', text:'Ein Lichtstrahl und zwei Sterne mehr.', m:{ strahl:{ n:1 }, sterne:{ n:2 } } },
  { a:'sterne', b:'meteor', name:'Sternschnuppen', text:'Meteore fallen 50 % schneller, dazu kommt ein Stern mehr.', m:{ meteor:{ t:.5 }, sterne:{ n:1 } } },
  { a:'bumerang', b:'flut', name:'Brandung', text:'Ein Bumerang mehr, und die Flutwelle kommt 40 % schneller.', m:{ bumerang:{ n:1 }, flut:{ t:.4 } } },
  { a:'donner', b:'minen', name:'Kettenbeben', text:'Donnerschritt sprengt alle Minen in Reichweite sofort.' },
  { a:'gift', b:'minen', name:'Giftminen', text:'Explodierende Minen hinterlassen eine große Giftwolke.' }
];
let KB = {}, KV = new Set(), KN = new Set();      // laufende Kombis: nach zweitem Skill, erste Skills, Namen
// Verbesserungen mit reinen Werten, für alle Skills. Manche haben einen Nachteil und sind dafür stärker.
const STATTE = { kraft:['Kraft',{d:.28}], weite:['Mehr Reichweite',{f:.16}], tempo:['Schnelle Hände',{t:.18}], leben:['Lebenskraft',{leben:.1, d:.08}], lauf:['Flinke Füße',{lauf:.05, d:.08}], auge:['Scharfes Auge',{krit:.12, d:.08}], jaeger:['Riesenbezwinger',{elite:.4, d:.08}], saft:['Lebenssaft',{heil:.4, d:.1}], m0:['Meister der Kraft',{d:.45}], m1:['Meister der Weite',{f:.35, d:.1}], m2:['Meister des Tempos',{t:.35}],
  brand:['Rune des Feuers',{brenn:1, d:.2}], eis:['Rune des Eises',{kalt:1, d:.2}], blitz:['Rune des Blitzes',{schock:1, d:.2}], knall:['Rune der Explosion',{knall:1, d:.2}], stoss:['Rune des Windes',{stoss:1, f:.15}], dauer:['Hält länger',{l:.35, d:.1}], mehr:['Eins mehr',{n:1}], bund:['Starkes Herz',{leben:.15, heil:.3}], eile:['Sturmschritt',{lauf:.08, t:.1}], toedlich:['Volltreffer',{krit:.2, elite:.2}],
  wuchtig:['Wuchtig',{d:.6, t:-.2}], hastig:['Hastig',{t:.45, d:-.12}], riesig:['Riesig',{f:.4, t:-.15}], dicht:['Klein, aber stark',{d:.55, f:-.18}], opfer:['Riskante Kraft',{d:.7, leben:-.12}], schwer:['Schwere Last',{d:.55, lauf:-.08}] };
// Jede Karte einer Auswahl geht in eine andere Richtung. Darum stehen zum Beispiel „Kraft“ und „Riskante Kraft“ nie nebeneinander, und keine Karte ist einfach nur besser als eine andere.
const WERTE = { wucht:['kraft','wuchtig','dicht','opfer','schwer'], weite:['weite','riesig'], tempo:['tempo','hastig'], zaeh:['leben','saft'], lauf:['lauf'], gross:['jaeger','auge'] };
const WERTE_SPAET = { wucht:['m0','wuchtig','dicht','opfer','schwer'], weite:['m1','riesig'], tempo:['m2','hastig'], zaeh:['bund','saft'], lauf:['eile'], gross:['jaeger','toedlich'], rune:['brand','eis','blitz','knall','stoss'], dauer:['dauer'], zahl:['mehr'] };
// Richtung einer eigenen Verbesserung, nach ihrer wichtigsten Wirkung
const RICHTUNG = { zahl:'n aussen kopf gabel seiten welpen runde nochmal nach durch', weite:'f wind breit wachs pendel', tempo:'t dreh auge hetze', dauer:'l nahrung', zaeh:'heil orb innen schutz schwach panzer fang huet', gross:'elite ziel lupe einsam bogen staerkst krit', rune:'brenn kalt schock knall frier',
  uhr:'wurf puls baelle blasen kugel voll stein zapfen', tod:'split pfuetze rausch seelen', treffer:'stapel frisch masse not kern fern henk unberuehrt gedraenge reift anstieg jede', boden:'glut spur glutspur eisfeld', folge:'welle bersten ende rueck truemmer ketten ebbe wand zuender', zug:'zug zieh saug mitzieh folgt verweil rollt stoss', dash:'dash dashlad' };
const ZU = {}; for(const r in RICHTUNG) for(const k of RICHTUNG[r].split(' ')) ZU[k] = r;
const kern = m => Object.keys(m).find(k => k !== 'd') || 'd', richtungVon = m => ZU[kern(m)] || 'wucht';
// Ausbau: Ab Stufe 11 lassen sich gewählte eigene Verbesserungen einmal verstärken, wenn sie hier stehen
const AUSBAU = { wurf:[4,'Vier Geschosse mehr'], baelle:[2,'Zwei Feuerbälle mehr'], split:[2,'Zwei Splitter mehr'], blasen:[2,'Zwei Giftblasen mehr'], stein:[2,'Zwei Felsen mehr'], truemmer:[2,'Zwei Brocken mehr'], zapfen:[8,'Acht Eiszapfen mehr'], ketten:[2,'Springt auf zwei weitere Gegner über'], durch:[1,'Jeder Pfeil fliegt noch einen Gegner weiter'], puls:[.8,'80 % mehr Schaden mit jedem Puls'],
  henk:[.1,'Die Grenze steigt um 10 Prozentpunkte'], stapel:[.12,'Steigt jetzt bis +160 %'], rausch:[.015,'Steigt jetzt bis +105 %'], masse:[.015,'Steigt jetzt bis +105 %'], frisch:[.6,'Weitere +60 % Schaden an unverletzten Gegnern'], not:[.6,'Weitere +60 % Schaden unter halbem Leben'], kern:[.5,'Aus der Nähe bis zu +50 % Schaden mehr'], fern:[.5,'Aus der Ferne bis zu +50 % Schaden mehr'], unberuehrt:[.6,'Nach 8 Sekunden ohne Treffer noch einmal +60 %'],
  reift:[1,'Reift jetzt weitere +100 %'], gedraenge:[.06,'Im Gedränge bis zu +60 % Schaden mehr'], anstieg:[.06,'Jeder Schritt steigert den Schaden noch stärker'], jede:[-1,'Kommt einen Schlag früher'], seelen:[-6,'Braucht sechs Besiegte weniger'], welpen:[-4,'Braucht vier Besiegte weniger'], voll:[-10,'Schon nach zehn Treffern weniger'], panzer:[-3,'Das Schild kommt drei Sekunden früher'], kugel:[-1.5,'Kommt anderthalb Sekunden früher'],
  schutz:[.15,'Weitere 15 % weniger Schaden'], schwach:[.15,'Weitere 15 % weniger Schaden'], auge:[.15,'Weitere +15 % Angriffstempo für alle Skills'], nochmal:[.25,'Die Chance steigt um 25 Prozentpunkte'], runde:[.4,'Der zweite Flug trifft mit vollem Schaden'], bogen:[.12,'Jeder übrige Sprung entlädt sich stärker'], einsam:[1,'Der Treffer macht sogar dreifachen Schaden'], ebbe:[.5,'Die Welle kommt mit voller Kraft zurück'], wand:[.7,'Der Aufprall macht fast doppelt so viel Schaden'], wind:[.35,'Weitere +35 % Reichweite beim Laufen'], wachs:[.5,'Wächst weiter, noch einmal bis +50 %'], breit:[.4,'Der Kegel wird weitere 40 % breiter'], dreh:[.3,'Dreht sich noch schneller'], orb:[.04,'Leben fällt fast doppelt so oft'] };
const pr = plus;
function modText(id, m){
  const k = SKILLS[id], a = [];
  if(m.n) a.push(`+${m.n} ${m.n > 1 || k.was !== 'Blitz' ? k.was : 'Blitz je Schlag'}`); if(m.d) a.push(pr(m.d)+' Schaden'); if(m.f) a.push(pr(m.f)+' Reichweite'); if(m.t) a.push(pr(m.t)+' Angriffstempo'); if(m.l) a.push(pr(m.l)+' Dauer');
  if(m.leben) a.push(pr(m.leben)+' Leben'); if(m.lauf) a.push(pr(m.lauf)+' Lauftempo');
  if(m.krit) a.push(pr(m.krit)+' Krit-Chance'); if(m.elite) a.push(pr(m.elite)+' Schaden an Elite und Bossen'); if(m.innen) a.push('verletzt dich nicht mehr'); if(m.brenn) a.push('Getroffene brennen nach'); if(m.kalt) a.push('Getroffene werden gebremst');
  if(m.schock) a.push('Getroffene erleiden 25 % mehr Schaden'); if(m.knall) a.push('Besiegte Gegner explodieren'); if(m.stoss) a.push('stößt Gegner zurück'); if(m.heil) a.push(m.heil < 1 ? 'Treffer heilen dich etwas' : 'Treffer heilen dich');
  return a.join(', ');
}
// s3: vierte eigene Verbesserung des Skills. e3: deren Ausbau. Sonst eine mit reinen Werten.
function verbesserung(id, w){
  if(/^s\d+$/.test(w)) return SKILLS[id].spezial[w.slice(1)]; if(!/^e\d+$/.test(w)) return STATTE[w];
  const [n, m] = SKILLS[id].spezial[w.slice(1)], k = kern(m), a = AUSBAU[k] || [0,'']; return [n+' II', { [k]:a[0], d:.2 }, `${a[1]}. Dazu +20 % Schaden`];
}
const vText = (id, w) => { const [, m, t] = verbesserung(id, w); return t || modText(id, m); };
// Immer dieselbe Reihenfolge für denselben Text: So ändert sich das Angebot nicht, wenn man die Tafel neu öffnet
function mischFest(l, text){ let h = 9; for(const z of text) h = Math.imul(h ^ z.charCodeAt(0), 16777619) >>> 0; const r = () => ((h = Math.imul(h ^ h >>> 15, 2246822519)+0x9e3779b9 >>> 0) >>> 8)/16777216; l = [...l]; for(let i=l.length-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
// Passt ein Wert zu diesem Skill? Ohne Takt wirkt Angriffstempo nur wie Schaden, und was ein Skill schon kann, braucht er nicht noch einmal.
function passt(id, w){
  const k = SKILLS[id], m = STATTE[w][1], hat1 = {}; for(const q of [{ kalt:k.kalt }, ...(L.wahl[id] || []).map(x => verbesserung(id, x)[1])]) for(const z in q) if(q[z]) hat1[z] = 1;
  if(m.t && !k.takt && !m.lauf || m.n && !k.was || m.l && !k.dauer || m.f && id === 'zeit') return false;
  return !['brenn','kalt','schock','knall','stoss'].some(z => m[z] && hat1[z]) && !(m.heil && hat1.heil);
}
// Kann Karte a alles, was Karte b kann, mindestens genauso gut? Dann wäre es keine echte Wahl.
function schlaegt(id, a, b){
  const v = o => { const m = { ...verbesserung(id, o)[1] }; if(/^s([3-9]|\d\d)$/.test(o)) m.d = (m.d || 0)+EIGEN_D; if(m.t && !SKILLS[id].takt){ m.d = (m.d || 0)+m.t*.8; delete m.t; } if(/^e/.test(o) && !STATTE[o]) for(const k in m) m[k] = Math.abs(m[k]); return m; }, A = v(a), B = v(b);
  return Object.keys({ ...A, ...B }).every(k => (A[k] || 0) >= (B[k] || 0)-1e-9);
}
// Drei Verbesserungen für die nächste offene Wahl, jede in eine andere Richtung. Eigene des Skills gehen vor, auf Stufe 4, 7 und 10 möglichst nur solche.
// Ab Stufe 11 ist ein Ausbau dabei. Was ein anderer Skill schon hat, kommt zuletzt.
function angebot(id){
  const w = L.wahl[id] || [], st = w.length+2, k = SKILLS[id], z = (L.id || '')+id+st, out = [], da = new Set();
  const fremd = new Set(L.plaetze.filter(p => p && p.skill !== id).flatMap(p => (L.wahl[p.skill] || []).filter(x => x[0] === 's' && x.slice(1) > 2 && SKILLS[p.skill].spezial[x.slice(1)]).map(x => kern(SKILLS[p.skill].spezial[x.slice(1)][1]))));
  const nimm = (liste, bis, auchGleich) => { for(const [x, r] of liste) if(out.length < bis && !out.includes(x) && (auchGleich || !da.has(r)) && !out.some(o => schlaegt(id, o, x) || schlaegt(id, x, o))){ out.push(x); da.add(r); } };
  const alle = mischFest(k.spezial.map((_, i) => 's'+i).filter(x => !w.includes(x)), z).map(x => [x, richtungVon(verbesserung(id, x)[1]), fremd.has(kern(verbesserung(id, x)[1]))]), eigene = [...alle.filter(x => !x[2]), ...alle.filter(x => x[2])], nur = [4,7,10].includes(st) ? 3 : 2;
  nimm(eigene, nur);
  if(st > 10) nimm(mischFest(w.filter(x => /^s([3-9]|\d\d)$/.test(x) && !w.includes('e'+x.slice(1)) && AUSBAU[kern(verbesserung(id, x)[1])]), z).map(x => ['e'+x.slice(1), 'ausbau']), Math.max(1, out.length)+(out.length ? 1 : 0));
  const T = st > 10 ? WERTE_SPAET : WERTE; nimm(mischFest(Object.keys(T).filter(r => r !== 'zahl' || st%4 === 0), z+'w').flatMap(r => mischFest(T[r].filter(x => passt(id, x) && (st > 10 || !w.includes(x))), z).map(x => [x, r])), 3);
  nimm(eigene, 3, true); return out;
}
const platzVon = id => L.plaetze.find(p => p?.skill === id);
const aktiv = id => { const p = platzVon(id); return wirkt(p); };
// „Einzelkämpfer“ legt alle Skills bis auf den mit der höchsten Stufe still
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
  const k = SKILLS[id], m = SM[id], st = platzVon(id).stufe, rausch = m.rausch && R.rausch?.[id]?.bis > zeit ? m.rausch*R.rausch[id].n : 0, rate = S.takt+m.t+rausch+(R.auge || 0), roh = S.flaeche+m.f+(m.wind || 0)*(R.wind || 0);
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
  if(m.masse) d *= 1+m.masse*Math.min(30, R.nahe || 0);
  if(m.not && P.hp < S.leben*.5) d *= 1+m.not;
  if(m.kern) d *= 1+m.kern*klemm(1.15-(abst(e, P)-e.r)/SW[id].r, 0, 1); if(m.fern) d *= 1+m.fern*klemm(abst(e, P)/SW[id].r*1.2, 0, 1);
  if(m.unberuehrt) d *= 1+m.unberuehrt*Math.min(1, (zeit-(R.getroffen ??= zeit))/8);
  if(m.schwach) e.schwach = [zeit+1.5, m.schwach]; if(m.frier && e !== R.boss && (e.frier = (e.frier || 0)+Math.min(stark, .4)) > m.frier){ e.frier = -1.5; e.starr = e.kalt = 1.5; ring(e.x, e.y, e.r+14, '#e4fbff', .3); }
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
  if(m.hetze) for(const o of R.woelfe) o.cd = 0;
  if(m.nahrung) for(const f of R.felder) if(f.id === id && Math.hypot(f.x-e.x, f.y-e.y) < f.r+e.r && (f.satt = (f.satt || 0)+1) < 13){ f.r *= 1.035; f.t += .2; }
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
function loese(id, w){ LOS[id](jedeVon(id, w)); if(w.m.nach) R.spaeter.push({ t:id === 'zeit' ? .7 : .35, tu:() => LOS[id]({ ...w, d:w.d*(id === 'flut' ? .35 : .5) }) }); if(w.m.dashlad) P.dashPause = 0; if(w.m.nochmal && Math.random() < w.m.nochmal) R.spaeter.push({ t:.16, tu:() => LOS[id](w) }); }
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
  if(R.sog && (R.sog.t -= dt) > 0) for(const e of R.gegner){ const d = abst(e, P); if(e !== R.boss && d < R.sog.r+e.r && d > 150){ const s = 460*(e.elite ? .3 : 1)*dt/d; e.x += (P.x-e.x)*s; e.y += (P.y-e.y)*s; } }
  for(const z of R.spaeter) if((z.t -= dt) <= 0) z.tu(); R.spaeter = R.spaeter.filter(z => z.t > 0);
  const da = R.gegner.length > 0, U = R.uhren ||= {}, jetzt = (k, s) => { if((U[k] ??= s) > 0) U[k] -= dt; if(U[k] > 0 || !da) return false; U[k] = s; return true; };
  for(const id in SW){ const w = SW[id], m = w.m, orte = id === 'schatten' ? R.schatten : id === 'wolf' ? R.woelfe.map(o => [o.x, o.y]) : [[P.x, P.y]], teil = Math.sqrt(Math.max(1, orte.length));
    if(m.wurf && jetzt(id+'w', 2)) for(const o of orte) kranz(id, o[0], o[1], m.wurf, w.d*.55/teil);
    if(m.puls && jetzt(id+'p', 3)) for(const o of orte) knallen(o[0], o[1], klemm(w.r*1.5, 130, 270), w.d*(id === 'wolf' ? 1.6 : .9)*m.puls/teil, id, .4);
    if(m.baelle && jetzt(id+'b', 1)) for(let i=0;i<m.baelle;i++){ const nah = R.gegner.filter(e => abst(e, P) < 420), e = nah.length && aus(nah); if(e) R.geschosse.push({ art:'feuerball', id, x:P.x, y:P.y-20, a:Math.atan2(e.y-e.r*.5-P.y+20, e.x-P.x), v:460, r:14, d:w.d*(id === 'atem' ? .16 : id === 'strahl' ? .9 : .5), t:1, hat:new Set() }); }
    if(m.blasen && jetzt(id+'g', 1.5)) for(let i=0;i<m.blasen;i++){ const e = dichtester(480); if(e){ feldNeu('gift', e.x+zf(30,-30), e.y+zf(30,-30), { r:78, dauer:2.2, d:w.d*.7 }); ring(e.x, e.y, 78, SF.gift, .25); } }
    if(m.spur && P.laeuft && jetzt(id+'s', .22)) glut(P.x, P.y, 46, 2, w.d*.75);
    if(m.glutspur && id === 'atem' && jetzt(id+'s', .35)) for(const k of [.45, .85]) glut(P.x+Math.cos(atemBlick())*w.r*k, P.y+Math.sin(atemBlick())*w.r*k, 34+58*k, 1.6, w.d*.18);
    if(m.glutspur && id === 'strahl' && jetzt(id+'s', .1)) for(const [a, l] of R.strahlen) glut(P.x+Math.cos(a)*l*.55, P.y+Math.sin(a)*l*.55, 44, .9, w.d);
    if(m.zug) zieheZu(P.x, P.y, w.r*2.1, 80, dt);
    if(m.kugel && jetzt(id+'k', m.kugel)){ const e = dichtester(560); if(e) R.fallend.push({ x:e.x, y:e.y, t:.6, t0:.6, r:150, d:w.d*1.5, id }); }
    if(m.welpen){ R.welpen = (R.welpen || []).filter(t => t > zeit); if(R.siege-(R.wz || 0) >= m.welpen){ R.wz = R.siege; if(R.welpen.length < 3) R.welpen.push(zeit+10); } }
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
  pfeile(w){ for(let i=0;i<w.n;i++) R.geschosse.push({ art:'pfeil', id:'pfeile', x:P.x, y:P.y-24, a:blick()+(i-(w.n-1)/2)*.8+Math.PI*(i%2), v:430, r:w.r, d:w.d, t:2.2, ziel:w.m.ziel, durch:w.m.durch || 0, hat:new Set() }); ton(760,.07,'triangle',.02,1100); },
  nova(w){ if(w.m.panzer && !P.schild && (P.panzerZ || 0) < zeit){ P.schild = 1; P.panzerZ = zeit+w.m.panzer; ring(P.x, P.y, 60, '#dfe8e0', .35); } if(w.m.saug) R.sog = { t:.5, r:w.r }; schlag(P.x, P.y, w.r, w.d, 'nova'); ring(P.x, P.y, w.r, '#8fdcf0', .4); ring(P.x, P.y, w.r*.7, '#e4fbff', .35); folgeWelle(P.x, P.y, w, 'nova'); if(w.m.zapfen) kranz('nova', P.x, P.y, w.m.zapfen, w.d*.45); if(w.m.eisfeld) feldNeu('frost', P.x, P.y, { r:w.r*.75, dauer:2.4, d:w.d*.22 }); ton(300,.3,'triangle',.05,900); },
  bumerang(w){ const e = naechster(P.x, P.y, 420), a = P.laeuft || !e ? blick() : Math.atan2(e.y-P.y, e.x-P.x); for(let i=0;i<w.n;i++) R.geschosse.push({ art:'bumerang', id:'bumerang', x:P.x, y:P.y, a:a+i*6.283/w.n, v:520, r:w.r, d:w.d, t:3, zurueck:false, m:w.m, n:0, hat:new Set() }); },
  meteor(w){ for(let i=0;i<w.n;i++){ const e = dichtester(); if(e) R.fallend.push({ x:e.x+(i ? zf(70,-70) : 0), y:e.y+(i ? zf(70,-70) : 0), t:.6+i*.15, t0:.6+i*.15, r:w.r, d:w.d, m:w.m, id:'meteor' }); } },
  loch(w){ for(let i=0;i<w.n;i++){ const e = dichtester(460); if(e) feldNeu('loch', e.x, e.y, w); } ton(120,.5,'sine',.06,50); },
  gewitter(w){ for(let i=0;i<w.n;i++){ const nah = R.gegner.filter(e => !e.tot && abst(e, P) < 640); if(!nah.length) return; const e = w.m.staerkst && (R.gz = (R.gz || 0)+1)%2 ? nah.reduce((a, b) => b.hp > a.hp ? b : a) : aus(nah); R.blitze.push({ pf:[[e.x+zf(40,-40), e.y-420],[e.x, e.y]], t:.14 }); schlag(e.x, e.y, w.r, w.d, 'gewitter'); ring(e.x, e.y, w.r, '#ffe97a', .2); folgeWelle(e.x, e.y, w, 'gewitter', .4); if(w.m.glut && Math.random() < .4) glut(e.x, e.y, w.r, 1.8, w.d*.6); if(w.m.ketten){ const weg = new Set([e]); let v = e; for(let q=0;q<w.m.ketten;q++){ const z = naechster(v.x, v.y, 200, weg); if(!z) break; weg.add(z); R.blitze.push({ pf:[[v.x, v.y-10],[z.x, z.y-10]], t:.14 }); KIND++; triff(z, w.d*.7, 'gewitter'); KIND--; v = z; } } } ton(500,.05,'sawtooth',.012,150); },
  zeit(w){ schlag(P.x, P.y, w.r, w.d, 'zeit'); ring(P.x, P.y, w.r, '#e6c8ff', .5); R.riss = .5; ton(900,.5,'sine',.06,90); },
  flut(w){ for(let i=0;i<w.n;i++) R.geschosse.push({ art:'welle', id:'flut', x:P.x, y:P.y, a:blick()+i*6.283/w.n, v:430, r:w.r, d:w.d, t:1.5, eis:w.m.eisfeld, ebbe:w.m.ebbe, wand:w.m.wand, hat:new Set() }); if(w.m.seiten) for(const s of [-1, 1]) R.geschosse.push({ art:'welle', id:'flut', x:P.x, y:P.y, a:blick()+s*1.571, v:430, r:w.r*.6, d:w.d*.35, t:1, hat:new Set() }); ton(140,.4,'sawtooth',.03,60); }
};
const feldNeu = (id, x, y, w, gen=0) => { if(R.felder.length < 190) R.felder.push({ id, x, y, r:w.r, r0:w.r, roh:w.roh, t:w.dauer, t0:w.dauer, gen, d:w.d, m:w.m || {}, s:zf(6) }); };
function blitzschlag(w){ const weg = new Set(); blitzKette(w, w.n, weg); if(w.m.gabel) blitzKette(w, Math.ceil(w.n/2), weg); }
function blitzKette(w, n, weg){
  const m = w.m, zuletzt = []; let x = P.x, y = P.y-24, r = w.r; const pf = [[x, y]];
  while(n-- > 0){ const e = naechster(x, y, r, weg); if(!e){ const da = zuletzt.filter(q => !q.tot), z = m.bogen && da.length && da.reduce((a, b) => b.hp > a.hp ? b : a); if(z){ KIND++; triff(z, w.d*m.bogen*(n+1), 'blitz'); KIND--; ring(z.x, z.y-z.r*.5, z.r+26, SF.blitz, .2); pf.push([z.x, z.y-z.r*.6]); } break; } weg.add(e); x = e.x; y = e.y-e.r*.6; pf.push([x, y]); triff(e, w.d*(1+(m.anstieg || 0)*zuletzt.length), 'blitz'); zuletzt.push(e); r = 190*(1+weitung(w.roh)); }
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
  if(W.minen && P.laeuft && da && !T.minen){ if(R.minen.length > 26) R.minen.shift(); const w = jedeVon('minen', W.minen); R.minen.push({ x:P.x, y:P.y, r:w.r, d:w.d, t:w.dauer, scharf:.35, seit:zeit, m:w.m, riesig:w !== W.minen }); T.minen = W.minen.takt; }
  if(W.donner && P.laeuft && da && (R.schritte += dt) >= W.donner.takt){ R.schritte = 0; beben(jedeVon('donner', W.donner)); if(KN.has('Donnerwetter')) blitzschlag(W.blitz); if(KN.has('Kettenbeben')) for(const m of R.minen) if(Math.hypot(m.x-P.x, m.y-P.y) < W.donner.r) m.zuend = true; }
  // ununterbrochen, mit kurzer Pause je Gegner
  if(W.sterne){ const w = W.sterne, v = 3*(1+(w.m.dreh || 0)), bahn = (n, r, u) => { for(let i=0;i<n;i++){ const a = zeit*u+i/n*6.283; R.sterne.push([P.x+Math.cos(a)*r, P.y+Math.sin(a)*r*.92, r, Math.sign(u)]); } }; R.sterne = []; bahn(w.n, w.r*(w.m.pendel ? .72+.45*Math.sin(zeit*1.7) : 1), v); if(w.m.aussen) bahn(Math.ceil(w.n/2), w.r*.5, -v*1.3); const g = 22*w.r/155; for(const e of R.gegner) if((e.cs || 0) < zeit && abst(e, P) < w.r+60+e.r) for(const s of R.sterne) if(Math.hypot(e.x-s[0], e.y-s[1]) < g+e.r){ e.cs = zeit+.35/(1+(w.m.dreh || 0)); triff(e, w.d, 'sterne'); R.voll = (R.voll || 0)+1; break; } if(w.m.voll && R.voll >= w.m.voll){ R.voll = 0; for(const s of R.sterne.slice(0, 9)) knallen(s[0], s[1], 95, w.d*.9, 'sterne'); } if(w.m.fang) for(const q of R.schuesse) if(q.t > 0 && R.sterne.some(s => Math.hypot(q.x-s[0], q.y-s[1]) < g+16)){ q.t = 0; ring(q.x, q.y, 24, '#ffe27a', .2); } } else R.sterne = [];
  if(W.strahl){ const w = W.strahl; const auf = w.m.lupe && R.gegner.some(e => (e.elite || e === R.boss) && R.strahlen.some(([a, l]) => strecke(e, a, l, 16))); R.strahlA = (R.strahlA || 0)+dt*2*(1+(w.m.dreh || 0))*(auf ? .3 : 1); R.strahlen = Array.from({ length:w.n }, (_, i) => [R.strahlA+i/w.n*6.283, w.r]); for(const e of R.gegner) if((e.cl || 0) < zeit) for(const [a, l] of R.strahlen) if(strecke(e, a, l, 16)){ e.cl = zeit+.3/(1+(w.m.dreh || 0)); triff(e, w.d, 'strahl'); break; } } else R.strahlen = [];
  if(W.wolf) woelfe(W.wolf, dt); else R.woelfe = [];
  // Geschosse
  for(const g of R.geschosse){
    g.t -= dt;
    if(g.art === 'pfeil'){ const e = g.ziel && R.gegner.filter(e => (e.elite || e === R.boss) && !e.tot && !e.unter && !(e.weg > 0) && !g.hat.has(e)).sort((a, b) => abst(a, g)-abst(b, g))[0] || naechster(g.x, g.y, 700, g.hat); if(e){ const z = Math.atan2(e.y-e.r*.5-g.y, e.x-g.x); g.a += klemm(Math.atan2(Math.sin(z-g.a), Math.cos(z-g.a)), -9*dt, 9*dt); if(Math.hypot(e.x-g.x, e.y-e.r*.5-g.y) < e.r+12){ schlag(g.x, g.y, g.r, g.d, g.id); ring(g.x, g.y, g.r, '#c9a6ff', .18); if(g.durch-- > 0){ g.hat.add(e); g.d *= .65; } else g.t = 0; } } }
    else {
      if(g.art === 'bumerang'){ if(g.halt > 0){ g.halt -= dt; g.v = 0; if((g.saege -= dt) <= 0){ g.saege = .2; g.hat.clear(); } if(g.halt <= 0){ g.zurueck = true; g.hat.clear(); } } else if(!g.zurueck){ g.v -= 720*dt; if(g.v <= 0){ if(g.m.verweil){ g.halt = .8; g.saege = .2; } else g.zurueck = true; g.hat.clear(); } } else { g.v = Math.min(620, g.v+900*dt); g.a = Math.atan2(P.y-g.y, P.x-g.x); if(g.m.mitzieh) for(const e of R.gegner) if(e !== R.boss && !e.tot && Math.hypot(e.x-g.x, e.y-g.y) < g.r+e.r+14 && abst(e, P) > 130){ const s = g.v*dt*(e.elite ? .35 : .95); e.x += Math.cos(g.a)*s; e.y += Math.sin(g.a)*s; } if(Math.hypot(P.x-g.x, P.y-g.y) < 26){ const z = g.m.runde && !g.zweite && naechster(P.x, P.y, 420); if(z){ g.zweite = 1; g.zurueck = false; g.v = 520; g.t = 3; g.n = 0; g.d *= g.m.runde; g.hat.clear(); g.a = Math.atan2(z.y-P.y, z.x-P.x); } else g.t = 0; } } if(g.m.glutspur && (g.spur = (g.spur || 0)-dt) <= 0){ g.spur = .09; glut(g.x, g.y, g.r*1.1, 1.3, g.d*.4); } }
      for(const e of R.gegner) if(!e.tot && !g.hat.has(e)){ const dx = e.x-g.x, dy = e.y-g.y, q = g.art === 'welle' ? Math.abs(dx*Math.cos(g.a)+dy*Math.sin(g.a)) < 26+e.r && Math.abs(-dx*Math.sin(g.a)+dy*Math.cos(g.a)) < g.r+e.r : Math.hypot(dx, dy) < g.r+e.r; if(q){ g.hat.add(e); if(g.art === 'feuerball'){ g.t = 0; ring(g.x, g.y, 46, '#ff8a4a', .22); for(const n of [...R.gegner]) if(!n.tot && Math.hypot(n.x-g.x, n.y-g.y) < 46+n.r) treffe(n, g.d); break; } if(g.art === 'splitter' || g.art === 'klinge'){ KIND++; triff(e, g.d, g.id); KIND--; if(g.art === 'splitter'){ g.t = 0; break; } continue; } triff(e, g.d*(g.m?.anstieg ? 1+g.m.anstieg*Math.min(10, g.n++) : 1)*(g.halt > 0 ? .22 : 1), g.id); if(g.art === 'welle' && e !== R.boss){ const s = e.elite ? 20 : 95; e.x += Math.cos(g.a)*s; e.y += Math.sin(g.a)*s; if(g.wand && !e.tot && (e.x < 60 || e.y < 80 || e.x > R.w-60 || e.y > R.h-60)){ KIND++; triff(e, g.d*g.wand, g.id); KIND--; ring(e.x, e.y, 50, '#d8f6ff', .25); } } } }
    }
    g.x += Math.cos(g.a)*g.v*dt; g.y += Math.sin(g.a)*g.v*dt;
  }
  for(const g of [...R.geschosse]) if(g.t <= 0 && g.ebbe) R.geschosse.push({ art:'welle', id:g.id, x:g.x, y:g.y, a:g.a+Math.PI, v:430, r:g.r, d:g.d*g.ebbe, t:1.5, wand:g.wand, hat:new Set() });
  for(const g of R.geschosse) if(g.t <= 0 && g.eis) feldNeu('frost', g.x, g.y, { r:110, dauer:2.6, d:g.d*.16 });
  R.geschosse = R.geschosse.filter(g => g.t > 0);
  const brocken = []; for(const f of R.fallend){ f.t -= dt; if(f.m?.zieh) zieheZu(f.x, f.y, f.r*2.2, 190, dt); if(f.t <= 0){ if(f.m?.einsam && R.gegner.filter(e => !e.tot && Math.hypot(e.x-f.x, e.y-f.y) < f.r+e.r).length === 1){ f.d *= 1+f.m.einsam; ring(f.x, f.y, f.r*1.3, '#ffe97a', .4); } schlag(f.x, f.y, f.r, f.d, f.id); folgeWelle(f.x, f.y, f, f.id, .4); if(f.m?.glut) glut(f.x, f.y, f.r*.9, 2.4, f.d*.2); for(let i=0;i<(f.m?.truemmer || 0);i++){ const a = i*1.571+zf(.8), t = .3+i*.07; brocken.push({ x:f.x+Math.cos(a)*f.r*1.1, y:f.y+Math.sin(a)*f.r*1.1, t, t0:t, r:f.r*.55, d:f.d*.32, id:f.id }); } ring(f.x, f.y, f.r, '#ff8a4a', .35); flecken(f.x, f.y, f.r*.9, '', true); funken(f.x, f.y, '#ffb640', 14); schuettel = Math.max(schuettel, 3); ton(70,.25,'sawtooth',.05,30); } } R.fallend = R.fallend.filter(f => f.t > 0).concat(brocken);
  const streu = []; for(const m of R.minen){ m.t -= dt; m.scharf -= dt; if(m.m?.zieh) zieheZu(m.x, m.y, 170, 75, dt); if(m.m?.rollt && m.scharf <= 0){ const e = naechster(m.x, m.y, 280); if(e){ const l = Math.hypot(e.x-m.x, e.y-m.y) || 1; m.x += (e.x-m.x)/l*85*dt; m.y += (e.y-m.y)/l*85*dt; } } if(m.zuend || m.scharf <= 0 && naechster(m.x, m.y, 20)){ if(m.m?.reift) m.d *= 1+m.m.reift*Math.min(1, (zeit-m.seit)/6); if(KN.has('Giftminen')) feldNeu('gift', m.x, m.y, { r:95, dauer:3, d:W.gift.d }); m.t = 0; if(m.m?.glut) glut(m.x, m.y, m.r*.75, 2.2, m.d*.22); if(m.m?.zuender) for(const o of R.minen) if(o.t > 0 && !o.zuend && Math.hypot(o.x-m.x, o.y-m.y) < 185){ o.zuend = true; o.d *= 2; } for(let i=0;i<(m.m?.truemmer || 0);i++){ const a = i*2.094+zf(1); streu.push({ x:m.x+Math.cos(a)*m.r*.9, y:m.y+Math.sin(a)*m.r*.9, r:m.r*.65, d:m.d*.3, t:4, scharf:.25 }); } schlag(m.x, m.y, m.r, m.d, 'minen'); ring(m.x, m.y, m.r, '#ffb640', .28); flecken(m.x, m.y, m.r*.6, '', true); funken(m.x, m.y, '#ff6a3d', 8); ton(110,.14,'sawtooth',.035,45); } } R.minen = R.minen.filter(m => m.t > 0).concat(streu).slice(-46);
  for(const f of R.felder){ f.t -= dt; if(f.m.wachs && f.roh !== undefined) f.r = f.r0*(1+weitung(f.roh+f.m.wachs*Math.min(1, 1.4*(1-f.t/f.t0))))/(1+weitung(f.roh)); if(f.m.folgt){ const e = naechster(f.x, f.y, 520); if(e){ const d = Math.hypot(e.x-f.x, e.y-f.y) || 1, v = Math.min(d, 95*dt)/d; f.x += (e.x-f.x)*v; f.y += (e.y-f.y)*v; } } if(f.t <= 0 && f.m.bersten) knallen(f.x, f.y, f.r*1.25, f.d*1.1, f.id, .4); if(f.t <= 0 && f.id === 'frost' && f.gen < 2 && hat('rekursion')) feldNeu('frost', f.x, f.y, { r:f.r*.72, dauer:f.t0, d:f.d*.8 }, f.gen+1); } R.felder = R.felder.filter(f => f.t > 0);

  // Flächenschaden fünfmal je Sekunde
  if((R.dot -= dt) > 0) return; R.dot = .2; const q = .2, gift = R.felder.filter(f => f.id === 'gift'), feuer = R.felder.filter(f => f.id === 'glut'), rest = R.felder.filter(f => f.id !== 'gift' && f.id !== 'glut');
  R.schatten = W.schatten ? Array.from({ length:W.schatten.n }, (_, i) => { const z = zeit-.8*(i+1); return R.pfad.find(p => p[2] >= z) || [P.x, P.y]; }) : [];
  for(const f of rest){ f.drin = f.neu || 0; f.neu = 0; } const nass = R.felder.filter(f => f.id === 'frost' && f.gen !== undefined && Math.hypot(P.x-f.x, P.y-f.y) < f.r); R.auge = Math.max(0, ...nass.map(f => f.m.auge || 0)); R.schutz = Math.max(0, ...nass.map(f => f.m.schutz || 0));
  const atem = W.atem, ba = atemBlick(), rund = atem?.m.rund;
  for(const e of [...R.gegner]){
    const d = abst(e, P)-e.r; e.kalt = tal('eiszeit') ? Math.max(.3, e.kalt || 0) : Math.max(0, (e.kalt || 0)-q); e.starr = Math.max(0, (e.starr || 0)-q); e.schock -= q;
    if(e.brenn > 0){ e.brenn -= q; treffe(e, (e.brennD || 0)*q); if(e.brenn <= 0) e.brennD = 0; }
    if(W.wirbel && d < W.wirbel.r) triff(e, W.wirbel.d*q, 'wirbel', q); else if(W.wirbel?.m.aussen && d < aussenRing(W.wirbel)) triff(e, W.wirbel.d*q*.5, 'wirbel', q);
    if(W.feuer && d < W.feuer.r) triff(e, W.feuer.d*q, 'feuer', q);
    if(atem && d < atem.r && (rund || winkelAb(Math.atan2(e.y-P.y, e.x-P.x), ba) < .6*(1+(atem.m.breit || 0)))) triff(e, atem.d*q*(rund ? .6 : 1), 'atem', q); else if(atem?.m.kopf && d < atem.r && winkelAb(Math.atan2(e.y-P.y, e.x-P.x), ba+Math.PI) < .6) triff(e, atem.d*q*.45, 'atem', q);
    for(const s of R.schatten) if(Math.hypot(e.x-s[0], e.y-s[1]) < W.schatten.r+e.r){ triff(e, W.schatten.d*q, 'schatten', q); break; }
    for(const f of gift) if(Math.abs(e.x-f.x) < f.r+e.r && Math.hypot(e.x-f.x, e.y-f.y) < f.r+e.r*.7){ triff(e, f.d*q, 'gift', q); break; }
    for(const f of feuer) if(Math.hypot(e.x-f.x, e.y-f.y) < f.r+e.r*.7){ treffe(e, f.d*q); break; }
    for(const f of rest) if(Math.hypot(e.x-f.x, e.y-f.y) < f.r+e.r){
      f.neu = (f.neu || 0)+1; triff(e, f.d*q*(1+(f.m.gedraenge || 0)*Math.min(10, f.drin)), f.id, q); if(f.id === 'frost') e.kalt = Math.max(e.kalt, .6);
      if(e !== R.boss && (f.id === 'loch' || hat('nullpunkt'))){ const z = (e.elite ? .06 : .17)*(f.id === 'loch' ? 1.4 : 1); e.x += (f.x-e.x)*z; e.y += (f.y-e.y)*z; } }
  }
  for(const [x, y, r, d, f] of R.knalle.splice(0, 14)){ ring(x, y, r, f || '#ffb27a'); for(const e of [...R.gegner]) if(Math.hypot(e.x-x, e.y-y) < r+e.r) treffe(e, d*kraft()*Math.pow(1.14, R.d.tiefe)*(tal('spreng') ? 2.5 : 1)); }
}
function woelfe(w, dt){
  w = { ...w, n:w.n+(R.welpen?.length || 0) }; while(R.woelfe.length < w.n) R.woelfe.push({ x:P.x+zf(40,-40), y:P.y+zf(40,-40), cd:0, dir:1, ph:zf(6) }); R.woelfe.length = w.n;
  R.woelfe.forEach((o, i) => { let z = null, m = 1e9; for(const e of R.gegner){ if(e.tot) continue; const d = Math.hypot(e.x-o.x, e.y-o.y)*(w.m.huet ? .15 : 1)+abst(e, P)*(w.m.huet ? 2 : .6)+(i ? (Math.sin(i*9+e.ph*0+e.max)*60) : 0); if(d < m && abst(e, P) < 560){ m = d; z = e; } }
    o.cd -= dt; o.ph += dt; const zx = z ? z.x : P.x-50+i*100, zy = z ? z.y : P.y+34, d = Math.hypot(zx-o.x, zy-o.y); if(d > (z ? z.r+16 : 12)){ const v = Math.min(d/dt, w.m.hetze ? 560 : 390); o.x += (zx-o.x)/d*v*dt; o.y += (zy-o.y)/d*v*dt; o.dir = zx < o.x ? -1 : 1; o.rennt = true; } else { o.rennt = false; if(z && o.cd <= 0){ o.cd = .42; const b = jedeVon('wolf', w); schlag(z.x, z.y, b.r*(b === w ? .6 : 1), b.d, 'wolf'); ring(z.x, z.y, b.r, '#9af0d8', b === w ? .16 : .3); } } });
}
