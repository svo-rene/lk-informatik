'use strict';
// Skills: vier Reihen mit je fünf Skills. Pro Reihe ist einer aktiv.
const REIHEN = [1, 5, 11, 18];                    // Heldenlevel, ab dem eine Reihe offen ist
const JE_STUFE = 1.17, JE_SPAET = 1.1;            // Schaden wächst je Skillstufe um 17 %, ab Stufe 11 um 10 %. Eine Obergrenze gibt es nicht.
const preisStufe = (n, reihe) => Math.round(45*Math.pow(1.53, Math.min(n, 10)-1)*Math.pow(1.14, Math.max(0, n-10))*(1+.35*reihe)*(tal('rausch') ? 1.2 : 1)/5)*5;
const preisWechsel = reihe => Math.round((reihe+1)*(25+12*L.level)/5)*5;

/* Wirkungen (m) einer Verbesserung. Der Text entsteht daraus von selbst.
   d Schaden, f Reichweite, t Angriffstempo, leben und lauf: Leben und Tempo des Helden, n Anzahl, l Dauer, krit, elite: Anteile (0.3 = +30 %)
   brenn, kalt, schock, knall, stoss, heil: besondere Treffer */
const SKILLS = {
  wirbel:{ reihe:0, name:'Wirbelsturm', text:'Klingen kreisen dicht um dich und treffen alles in deiner Nähe.', schaden:46, radius:108,
    spezial:[['Blutdurst',{d:.15, heil:1}],['Lange Klingen',{f:.3}],['Sog der Klingen',{schock:1, d:.15}]] },
  feuer:{ reihe:0, name:'Heiliges Feuer', text:'Eine Feueraura verbrennt alles ringsum und langsam auch dich.', schaden:27, radius:145,
    spezial:[['Innere Glut',{innen:1, d:.15}],['Nachbrennen',{d:.15, brenn:1}],['Scheiterhaufen',{d:.15, knall:1}]] },
  frost:{ reihe:0, name:'Frostwirbel', text:'Unter dir entstehen Eiswirbel, die schaden und bremsen.', schaden:38, radius:120, takt:2.4, dauer:3, n:1, was:'Wirbel',
    spezial:[['Doppelwirbel',{n:1}],['Splittereis',{d:.15, knall:1}],['Ewiges Eis',{l:.7, f:.1}]] },
  blitz:{ reihe:0, name:'Kettenblitz', text:'Ein Blitz springt von Gegner zu Gegner.', schaden:36, radius:310, takt:1.1, n:5, was:'Sprünge',
    spezial:[['Lange Kette',{n:4}],['Schock',{d:.15, schock:1}],['Überladung',{t:.4}]] },
  gift:{ reihe:0, name:'Giftspur', text:'Wo du läufst, bleibt ätzendes Gift zurück.', schaden:48, radius:42, dauer:3,
    spezial:[['Zäher Schleim',{d:.15, l:1, kalt:1}],['Breite Spur',{f:.41}],['Seuche',{d:.15, knall:1}]] },

  sterne:{ reihe:1, name:'Sternenkreis', text:'Sterne ziehen in weitem Kreis um dich und rammen Gegner.', schaden:50, radius:155, n:3, was:'Sterne',
    spezial:[['Mehr Sterne',{n:2}],['Schwere Sterne',{d:.4, stoss:1}],['Sternenstaub',{d:.15, brenn:1}]] },
  pfeile:{ reihe:1, name:'Zauberpfeile', text:'Pfeile suchen sich selbst den nächsten Gegner.', schaden:40, radius:46, takt:1, n:3, was:'Pfeile',
    spezial:[['Salve',{n:2}],['Sprengpfeile',{f:.58}],['Frostpfeile',{kalt:1, d:.2}]] },
  donner:{ reihe:1, name:'Donnerschritt', text:'Alle paar Schritte bebt unter dir der Boden.', schaden:62, radius:135, takt:.95,
    spezial:[['Leichte Füße',{t:.45}],['Erdriss',{f:.3}],['Betäubender Schlag',{d:.15, schock:1, stoss:1}]] },
  nova:{ reihe:1, name:'Eisnova', text:'Ein Frostring breitet sich aus und bremst alles, was er trifft.', schaden:88, radius:195, takt:3, kalt:1,
    spezial:[['Nachbeben',{t:.5}],['Tiefer Winter',{f:.26}],['Eissplitter',{d:.15, knall:1}]] },
  bumerang:{ reihe:1, name:'Bumerang', text:'Fliegt in deine Laufrichtung und kommt zurück. Trifft auf beiden Wegen.', schaden:62, radius:38, takt:1.5, n:1, was:'Bumerang',
    spezial:[['Zwillingswurf',{n:1}],['Riesenbumerang',{f:.48}],['Blutige Kante',{heil:1, d:.15}]] },

  meteor:{ reihe:2, name:'Meteor', text:'Ein Meteor stürzt dorthin, wo die meisten Gegner stehen.', schaden:190, radius:125, takt:2.6, n:1, was:'Meteor',
    spezial:[['Meteorschauer',{n:1}],['Weltenbrand',{brenn:1, d:.15}],['Großer Brocken',{f:.38}]] },
  loch:{ reihe:2, name:'Schwarzes Loch', text:'Saugt Gegner zusammen und zermalmt sie.', schaden:86, radius:180, takt:6, dauer:3, n:1, was:'Loch',
    spezial:[['Ereignishorizont',{f:.26}],['Zweites Loch',{n:1}],['Kollaps',{d:.15, knall:1, schock:1}]] },
  strahl:{ reihe:2, name:'Lichtstrahl', text:'Ein Strahl dreht sich um dich und schneidet durch alles hindurch.', schaden:60, radius:340, n:1, was:'Strahl',
    spezial:[['Gegenstrahl',{n:1}],['Sengendes Licht',{d:.15, brenn:1}],['Heilendes Licht',{heil:1, d:.15}]] },
  wolf:{ reihe:2, name:'Geisterwolf', text:'Ein Wolf jagt neben dir und reißt Gegner auf eigene Faust.', schaden:88, radius:62, n:1, was:'Wolf',
    spezial:[['Rudelführer',{n:1}],['Blutspur',{heil:1, d:.15}],['Reißer',{d:.15, krit:.25, elite:.4}]] },
  minen:{ reihe:2, name:'Minenleger', text:'Beim Laufen legst du Minen, die bei Berührung explodieren.', schaden:195, radius:100, takt:.8, dauer:12,
    spezial:[['Minenfeld',{t:.45}],['Sprengladung',{f:.3}],['Splitterminen',{d:.15, schock:1, stoss:1}]] },

  atem:{ reihe:3, name:'Drachenatem', text:'Du speist Feuer in deine Laufrichtung.', schaden:170, radius:275,
    spezial:[['Nachglühen',{d:.15, brenn:1}],['Breites Maul',{f:.3}],['Drachenblut',{heil:1, d:.15}]] },
  gewitter:{ reihe:3, name:'Gewittersturm', text:'Ununterbrochen schlagen Blitze in Gegner ringsum ein.', schaden:130, radius:62, takt:.4, n:1, was:'Blitz',
    spezial:[['Dichte Wolken',{n:1}],['Hochspannung',{schock:1, d:.15}],['Kugelblitze',{f:.48}]] },
  zeit:{ reihe:3, name:'Zeitriss', text:'Hält Gegner ringsum fast an und trifft sie alle auf einmal.', schaden:560, radius:560, takt:7, kalt:1,
    spezial:[['Schneller Zeiger',{t:.45}],['Bruchstelle',{d:.15, schock:1}],['Letzte Sekunde',{d:.15, elite:.8}]] },
  schatten:{ reihe:3, name:'Schattenzwilling', text:'Dein Schatten läuft dir hinterher und zerschneidet alles auf deiner Spur.', schaden:175, radius:135, n:1, was:'Schatten',
    spezial:[['Dritter Mann',{n:1}],['Lange Schatten',{f:.3}],['Seelenraub',{d:.15, heil:1, knall:1}]] },
  flut:{ reihe:3, name:'Flutwelle', text:'Eine breite Welle rollt in deine Laufrichtung und reißt alles mit.', schaden:420, radius:170, takt:3.4, n:1, was:'Welle',
    spezial:[['Rückströmung',{n:1}],['Eiskaltes Wasser',{kalt:1, d:.2}],['Springflut',{t:.4}]] }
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
  { a:'feuer', b:'atem', name:'Drachenherz', text:'Heiliges Feuer reicht 25 % weiter, Drachenatem macht +30 % Schaden.', m:{ feuer:{ f:.25 }, atem:{ d:.3 } } },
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
// Auswahl bei den gewöhnlichen Stufen
const STATTE = { kraft:['Kraft',{d:.28}], weite:['Weite',{f:.16}], tempo:['Schnelle Hände',{t:.18}], leben:['Lebenskraft',{leben:.1, d:.08}], lauf:['Flinke Füße',{lauf:.05, d:.08}], auge:['Scharfes Auge',{krit:.12, d:.08}], jaeger:['Großwildjäger',{elite:.4, d:.08}], saft:['Lebenssaft',{heil:.4, d:.1}], m0:['Meister der Kraft',{d:.7}], m1:['Meister der Weite',{f:.4, d:.15}], m2:['Meister des Tempos',{t:.45}],
  brand:['Rune des Feuers',{brenn:1, d:.2}], eis:['Rune des Eises',{kalt:1, d:.2}], blitz:['Rune des Blitzes',{schock:1, d:.2}], knall:['Rune der Zerstörung',{knall:1, d:.2}], stoss:['Rune des Windes',{stoss:1, f:.15}], dauer:['Langer Atem',{l:.35, d:.1}], mehr:['Vervielfachen',{n:1}], bund:['Lebensbund',{leben:.15, heil:.3}], eile:['Sturmschritt',{lauf:.08, t:.1}], toedlich:['Tödliche Genauigkeit',{krit:.2, elite:.2}],
  // mit Nachteil: dafür stärker
  wuchtig:['Wuchtig',{d:.6, t:-.2}], hastig:['Hastig',{t:.45, d:-.12}], riesig:['Riesig',{f:.4, t:-.15}], dicht:['Verdichtet',{d:.55, f:-.18}], opfer:['Opfergabe',{d:.7, leben:-.12}], schwer:['Schwere Last',{d:.55, lauf:-.08}] };
const ANGEBOT = { 2:['kraft','weite','leben'], 3:['kraft','tempo','lauf'], 5:['weite','leben','auge'], 6:['kraft','lauf','jaeger'], 8:['wuchtig','hastig','riesig'], 9:['kraft','lauf','saft'], 10:['m0','m1','m2'],
  11:['kraft','bund','eile'], 12:['brand','eis','blitz'], 13:['dauer','opfer','schwer'], 15:['mehr','kraft','tempo'], 16:['knall','stoss','bund'], 17:['dicht','riesig','hastig'], 18:['wuchtig','toedlich','jaeger'], 19:['kraft','bund','saft'], 20:['m0','m1','m2'] };
const pr = plus;
function modText(id, m){
  const k = SKILLS[id], a = [];
  if(m.n) a.push(`+${m.n} ${m.n > 1 || k.was !== 'Blitz' ? k.was : 'Blitz je Schlag'}`); if(m.d) a.push(pr(m.d)+' Schaden'); if(m.f) a.push(pr(m.f)+' Reichweite'); if(m.t) a.push(pr(m.t)+' Angriffstempo'); if(m.l) a.push(pr(m.l)+' Dauer');
  if(m.leben) a.push(pr(m.leben)+' Leben'); if(m.lauf) a.push(pr(m.lauf)+' Lauftempo');
  if(m.krit) a.push(pr(m.krit)+' Krit-Chance'); if(m.elite) a.push(pr(m.elite)+' Schaden an Elite und Bossen'); if(m.innen) a.push('verletzt dich nicht mehr'); if(m.brenn) a.push('Getroffene brennen nach'); if(m.kalt) a.push('Getroffene werden gebremst');
  if(m.schock) a.push('Getroffene erleiden 25 % mehr Schaden'); if(m.knall) a.push('Besiegte Gegner explodieren'); if(m.stoss) a.push('stößt Gegner zurück'); if(m.heil) a.push(m.heil < 1 ? 'Treffer heilen dich etwas' : 'Treffer heilen dich');
  return a.join(', ');
}
const verbesserung = (id, w) => /^s\d$/.test(w) ? SKILLS[id].spezial[w[1]] : STATTE[w];
// Was steht für die nächste offene Wahl zur Auswahl? Stufe 4 und 7 bringen die besonderen Verbesserungen.
function angebot(id){ const w = L.wahl[id] || [], st = w.length+2; if(st === 4 || st === 7) return ['s0','s1','s2'].filter(x => !w.includes(x)); if(st === 14) return [...['s0','s1','s2'].filter(x => !w.includes(x)), 'm0', 'm2'].slice(0, 3);
  const a = ANGEBOT[st] || ANGEBOT[[11,12,13,15,16,17,18,19,20][(st-21)%9]], k = SKILLS[id]; return a.map(x => x === 'mehr' && !k.was ? 'm1' : x === 'dauer' && !k.dauer ? 'm0' : x); }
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
    const m = SM[p.skill] = { d:0, f:0, t:0, n:0, l:0, krit:0, elite:0, heil:0, leben:0, lauf:0, nx:1, kalt:SKILLS[p.skill].kalt || 0 };
    const dazu = q => { for(const k in q) if(k === 'nx') m.nx *= q.nx; else m[k] = (m[k] || 0)+q[k]; };
    for(const w of (L.wahl[p.skill] || []).slice(0, p.stufe-1)) dazu(verbesserung(p.skill, w)[1]);
    for(const i of Object.values(L.items)) if(i) for(const l of [i.leg, i.leg2]) if(LEGENDEN[l]?.skill === p.skill && LEGENDEN[l].m) dazu(LEGENDEN[l].m);
    for(const k of KOMBI) if(k.m?.[p.skill] && KN.has(k.name)) dazu(k.m[p.skill]);
  }
}
function wert(id){
  const k = SKILLS[id], m = SM[id], st = platzVon(id).stufe, rate = S.takt+m.t;
  return { m, d:k.schaden*Math.pow(JE_STUFE, Math.min(st, 10)-1)*Math.pow(JE_SPAET, Math.max(0, st-10))*(1+m.d)*(tal('einzel') ? 1+.9*(L.plaetze.filter(p => p?.an).length-1) : 1)*kraft()*(k.takt ? 1 : 1+rate*.8), r:k.radius*(1+S.flaeche+m.f), takt:(k.takt || 0)/(1+rate), n:((k.n || 0)+m.n)*m.nx, dauer:(k.dauer || 0)*(1+m.l+.15*tal('ausdauer')+.6*tal('felder')) };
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
  if((m.kalt || chaos === 1) && !roh) e.kalt = Math.max(e.kalt || 0, id === 'zeit' ? 3 : id === 'nova' ? 2 : .8), e.starr = id === 'zeit' ? 3 : e.starr;
  if(!roh) if(m.schock || chaos === 2 || Math.random() < .02*tal('ladung')*Math.min(1, stark*2)) e.schock = 2.5;
  if(!roh && (m.brenn || tal('welt') || chaos === 3 || Math.random() < .03*tal('funke')*Math.min(1, stark*2))){ e.brenn = 2.5; e.brennD = brand; }
  if(e.kalt > 0) d *= 1+.1*tal('reif');
  if(m.heil){ const h = Math.min(heilRest, S.leben*.0016*m.heil*(stark < 1 ? 1 : 2)); heilRest -= h; P.hp = Math.min(S.leben, P.hp+h); }
  if(m.stoss && stark === 1 && e !== R.boss){ const a = Math.atan2(e.y-P.y, e.x-P.x), s = e.elite ? 6 : 26; e.x += Math.cos(a)*s; e.y += Math.sin(a)*s; }
  if(m.knall) e.knall = Math.max(e.knall || 0, id === 'schatten' || id === 'loch' ? 90 : 45);
  treffe(e, d);
}
function schlag(x, y, r, d, id){ for(const e of [...R.gegner]) if(!e.tot && Math.hypot(e.x-x, e.y-y) < r+e.r) triff(e, d, id); }
const ring = (x, y, r, f, t=.3) => R.teilchen.push({ x, y, ring:r, t, f });
function dichtester(max=600){ let b = null, m = -1; for(let i=0;i<9;i++){ const e = aus(R.gegner); if(!e || abst(e, P) > max) continue; let n = e.elite || e === R.boss ? 5 : 0; for(const o of R.gegner) if(Math.abs(o.x-e.x) < 110 && Math.abs(o.y-e.y) < 110) n++; if(n > m){ m = n; b = e; } } return b; }
const blick = () => Math.atan2(P.zy ?? 0, P.zx ?? 1);

/* ---------- Skills mit Takt: was passiert beim Auslösen ---------- */
const LOS = {
  frost(w){ feldNeu('frost', P.x, P.y, w); for(let i=1;i<w.n;i++){ const e = aus(R.gegner); if(e && abst(e, P) < 520) feldNeu('frost', e.x, e.y, w); } ton(420,.25,'sine',.03,160); },
  blitz(w){ blitzschlag(w); },
  pfeile(w){ for(let i=0;i<w.n;i++) R.geschosse.push({ art:'pfeil', id:'pfeile', x:P.x, y:P.y-24, a:blick()+(i-(w.n-1)/2)*.8+Math.PI*(i%2), v:430, r:w.r, d:w.d, t:2.2 }); ton(760,.07,'triangle',.02,1100); },
  nova(w){ schlag(P.x, P.y, w.r, w.d, 'nova'); ring(P.x, P.y, w.r, '#8fdcf0', .4); ring(P.x, P.y, w.r*.7, '#e4fbff', .35); ton(300,.3,'triangle',.05,900); },
  bumerang(w){ const e = naechster(P.x, P.y, 420), a = P.laeuft || !e ? blick() : Math.atan2(e.y-P.y, e.x-P.x); for(let i=0;i<w.n;i++) R.geschosse.push({ art:'bumerang', id:'bumerang', x:P.x, y:P.y, a:a+i*6.283/w.n, v:520, r:w.r, d:w.d, t:3, zurueck:false, hat:new Set() }); },
  meteor(w){ for(let i=0;i<w.n;i++){ const e = dichtester(); if(e) R.fallend.push({ x:e.x+(i ? zf(70,-70) : 0), y:e.y+(i ? zf(70,-70) : 0), t:.6+i*.15, t0:.6+i*.15, r:w.r, d:w.d }); } },
  loch(w){ for(let i=0;i<w.n;i++){ const e = dichtester(460); if(e) feldNeu('loch', e.x, e.y, w); } ton(120,.5,'sine',.06,50); },
  gewitter(w){ for(let i=0;i<w.n;i++){ const nah = R.gegner.filter(e => !e.tot && abst(e, P) < 640); if(!nah.length) return; const e = aus(nah); R.blitze.push({ pf:[[e.x+zf(40,-40), e.y-420],[e.x, e.y]], t:.14 }); schlag(e.x, e.y, w.r, w.d, 'gewitter'); ring(e.x, e.y, w.r, '#ffe97a', .2); } ton(500,.05,'sawtooth',.012,150); },
  zeit(w){ schlag(P.x, P.y, w.r, w.d, 'zeit'); ring(P.x, P.y, w.r, '#e6c8ff', .5); R.riss = .5; ton(900,.5,'sine',.06,90); },
  flut(w){ for(let i=0;i<w.n;i++) R.geschosse.push({ art:'welle', id:'flut', x:P.x, y:P.y, a:blick()+i*6.283/w.n, v:430, r:w.r, d:w.d, t:1.5, hat:new Set() }); ton(140,.4,'sawtooth',.03,60); }
};
const feldNeu = (id, x, y, w, gen=0) => { if(R.felder.length < 190) R.felder.push({ id, x, y, r:w.r, t:w.dauer, t0:w.dauer, gen, d:w.d, s:zf(6) }); };
function blitzschlag(w){
  const weg = new Set(); let n = w.n, x = P.x, y = P.y-24, r = w.r; const pf = [[x, y]];
  while(n-- > 0){ const e = naechster(x, y, r, weg); if(!e) break; weg.add(e); x = e.x; y = e.y-e.r*.6; pf.push([x, y]); triff(e, w.d, 'blitz'); r = 190; }
  if(pf.length > 1){ R.blitze.push({ pf, t:.16 }); ton(900,.06,'sawtooth',.015,300); }
}
const strecke = (e, a, l, b) => { const dx = e.x-P.x, dy = e.y-P.y, u = dx*Math.cos(a)+dy*Math.sin(a), v = Math.abs(-dx*Math.sin(a)+dy*Math.cos(a)); return u > 0 && u < l+e.r && v < b+e.r; };

/* ---------- Ein Zeitschritt aller Skills ---------- */
function skillSchritt(dt){
  for(const k in T) T[k] = Math.max(0, T[k]-dt); const da = R.gegner.length > 0, W = {}; heilRest = Math.min(S.leben*.012, heilRest+S.leben*.045*dt);
  if(P.laeuft){ P.zx = P.dx; P.zy = P.dy; }
  R.pfad.push([P.x, P.y, zeit]); while(R.pfad.length > 400 || R.pfad[0] && zeit-R.pfad[0][2] > 5) R.pfad.shift();
  if(R.riss > 0) R.riss -= dt;
  for(const p of L.plaetze) if(wirkt(p)) W[p.skill] = wert(p.skill);
  // mit Takt
  for(const id in W) if(LOS[id] && !T[id] && da && (id !== 'blitz' || naechster(P.x, P.y, W[id].r))){ LOS[id](W[id]); if(hat('echo')) T['e_'+id] = .25; T[id] = W[id].takt; }
  if(hat('echo')) for(const id in W) if(T['e_'+id] === 0){ delete T['e_'+id]; if(da) LOS[id](W[id]); }
  // beim Laufen
  if(W.gift && P.laeuft && da && !T.gift){ feldNeu('gift', P.x, P.y, W.gift); T.gift = Math.max(.12, .14*W.gift.r/42); }
  if(W.minen && P.laeuft && da && !T.minen){ if(R.minen.length > 26) R.minen.shift(); R.minen.push({ x:P.x, y:P.y, r:W.minen.r, d:W.minen.d, t:W.minen.dauer, scharf:.35 }); T.minen = W.minen.takt; }
  if(W.donner && P.laeuft && da && (R.schritte += dt) >= W.donner.takt){ R.schritte = 0; schlag(P.x, P.y, W.donner.r, W.donner.d, 'donner'); ring(P.x, P.y, W.donner.r, '#d9a441', .3); funken(P.x, P.y, '#b9986a', 8); ton(80,.16,'square',.045,40); if(KN.has('Donnerwetter')) blitzschlag(W.blitz); if(KN.has('Kettenbeben')) for(const m of R.minen) if(Math.hypot(m.x-P.x, m.y-P.y) < W.donner.r) m.zuend = true; }
  // ununterbrochen, mit kurzer Pause je Gegner
  if(W.sterne){ const w = W.sterne; R.sterne = []; for(let i=0;i<w.n;i++){ const a = zeit*3+i/w.n*6.283; R.sterne.push([P.x+Math.cos(a)*w.r, P.y+Math.sin(a)*w.r*.92]); } const g = 22*w.r/155; for(const e of R.gegner) if((e.cs || 0) < zeit && Math.abs(abst(e, P)-w.r) < 60+e.r) for(const s of R.sterne) if(Math.hypot(e.x-s[0], e.y-s[1]) < g+e.r){ e.cs = zeit+.35; triff(e, w.d, 'sterne'); break; } } else R.sterne = [];
  if(W.strahl){ const w = W.strahl; R.strahlen = Array.from({ length:w.n }, (_, i) => [zeit*2+i/w.n*6.283, w.r]); for(const e of R.gegner) if((e.cl || 0) < zeit) for(const [a, l] of R.strahlen) if(strecke(e, a, l, 16)){ e.cl = zeit+.3; triff(e, w.d, 'strahl'); break; } } else R.strahlen = [];
  if(W.wolf) woelfe(W.wolf, dt); else R.woelfe = [];
  // Geschosse
  for(const g of R.geschosse){
    g.t -= dt;
    if(g.art === 'pfeil'){ const e = naechster(g.x, g.y, 700); if(e){ const z = Math.atan2(e.y-e.r*.5-g.y, e.x-g.x); g.a += klemm(Math.atan2(Math.sin(z-g.a), Math.cos(z-g.a)), -9*dt, 9*dt); if(Math.hypot(e.x-g.x, e.y-e.r*.5-g.y) < e.r+12){ schlag(g.x, g.y, g.r, g.d, g.id); ring(g.x, g.y, g.r, '#c9a6ff', .18); g.t = 0; } } }
    else {
      if(g.art === 'bumerang'){ if(!g.zurueck){ g.v -= 720*dt; if(g.v <= 0){ g.zurueck = true; g.hat.clear(); } } else { g.v = Math.min(620, g.v+900*dt); g.a = Math.atan2(P.y-g.y, P.x-g.x); if(Math.hypot(P.x-g.x, P.y-g.y) < 26) g.t = 0; } }
      for(const e of R.gegner) if(!e.tot && !g.hat.has(e)){ const dx = e.x-g.x, dy = e.y-g.y, q = g.art === 'welle' ? Math.abs(dx*Math.cos(g.a)+dy*Math.sin(g.a)) < 26+e.r && Math.abs(-dx*Math.sin(g.a)+dy*Math.cos(g.a)) < g.r+e.r : Math.hypot(dx, dy) < g.r+e.r; if(q){ g.hat.add(e); if(g.art === 'feuerball'){ g.t = 0; ring(g.x, g.y, 46, '#ff8a4a', .22); for(const n of [...R.gegner]) if(!n.tot && Math.hypot(n.x-g.x, n.y-g.y) < 46+n.r) treffe(n, g.d); break; } triff(e, g.d, g.id); if(g.art === 'welle' && e !== R.boss){ const s = e.elite ? 20 : 95; e.x += Math.cos(g.a)*s; e.y += Math.sin(g.a)*s; } } }
    }
    g.x += Math.cos(g.a)*g.v*dt; g.y += Math.sin(g.a)*g.v*dt;
  }
  R.geschosse = R.geschosse.filter(g => g.t > 0);
  for(const f of R.fallend){ f.t -= dt; if(f.t <= 0){ schlag(f.x, f.y, f.r, f.d, 'meteor'); ring(f.x, f.y, f.r, '#ff8a4a', .35); flecken(f.x, f.y, f.r*.9, '', true); funken(f.x, f.y, '#ffb640', 14); schuettel = Math.max(schuettel, 3); ton(70,.25,'sawtooth',.05,30); } } R.fallend = R.fallend.filter(f => f.t > 0);
  for(const m of R.minen){ m.t -= dt; m.scharf -= dt; if(m.zuend || m.scharf <= 0 && naechster(m.x, m.y, 20)){ if(KN.has('Seuchenbomben')) feldNeu('gift', m.x, m.y, { r:95, dauer:3, d:W.gift.d }); m.t = 0; schlag(m.x, m.y, m.r, m.d, 'minen'); ring(m.x, m.y, m.r, '#ffb640', .28); flecken(m.x, m.y, m.r*.6, '', true); funken(m.x, m.y, '#ff6a3d', 8); ton(110,.14,'sawtooth',.035,45); } } R.minen = R.minen.filter(m => m.t > 0);
  for(const f of R.felder){ f.t -= dt; if(f.t <= 0 && f.id === 'frost' && f.gen < 2 && hat('rekursion')) feldNeu('frost', f.x, f.y, { r:f.r*.72, dauer:f.t0, d:f.d*.8 }, f.gen+1); } R.felder = R.felder.filter(f => f.t > 0);

  // Flächenschaden fünfmal je Sekunde
  if((R.dot -= dt) > 0) return; R.dot = .2; const q = .2, gift = R.felder.filter(f => f.id === 'gift'), rest = R.felder.filter(f => f.id !== 'gift');
  R.schatten = W.schatten ? Array.from({ length:W.schatten.n }, (_, i) => { const z = zeit-.8*(i+1); return R.pfad.find(p => p[2] >= z) || [P.x, P.y]; }) : [];
  const atem = W.atem, ba = blick(), rund = atem?.m.rund;
  for(const e of [...R.gegner]){
    const d = abst(e, P)-e.r; e.kalt = tal('eiszeit') ? Math.max(.3, e.kalt || 0) : Math.max(0, (e.kalt || 0)-q); e.starr = Math.max(0, (e.starr || 0)-q); e.schock -= q;
    if(e.brenn > 0){ e.brenn -= q; treffe(e, (e.brennD || 0)*q); if(e.brenn <= 0) e.brennD = 0; }
    if(W.wirbel && d < W.wirbel.r) triff(e, W.wirbel.d*q, 'wirbel', q);
    if(W.feuer && d < W.feuer.r) triff(e, W.feuer.d*q, 'feuer', q);
    if(atem && d < atem.r && (rund || winkelAb(Math.atan2(e.y-P.y, e.x-P.x), ba) < .6)) triff(e, atem.d*q*(rund ? .6 : 1), 'atem', q);
    for(const s of R.schatten) if(Math.hypot(e.x-s[0], e.y-s[1]) < W.schatten.r+e.r){ triff(e, W.schatten.d*q, 'schatten', q); break; }
    for(const f of gift) if(Math.abs(e.x-f.x) < f.r+e.r && Math.hypot(e.x-f.x, e.y-f.y) < f.r+e.r*.7){ triff(e, f.d*q, 'gift', q); break; }
    for(const f of rest) if(Math.hypot(e.x-f.x, e.y-f.y) < f.r+e.r){
      triff(e, f.d*q, f.id, q); if(f.id === 'frost') e.kalt = Math.max(e.kalt, .6);
      if(e !== R.boss && (f.id === 'loch' || hat('nullpunkt'))){ const z = (e.elite ? .06 : .17)*(f.id === 'loch' ? 1.4 : 1); e.x += (f.x-e.x)*z; e.y += (f.y-e.y)*z; } }
  }
  for(const [x, y, r, d, f] of R.knalle.splice(0, 14)){ ring(x, y, r, f || '#ffb27a'); for(const e of [...R.gegner]) if(Math.hypot(e.x-x, e.y-y) < r+e.r) treffe(e, d*kraft()*Math.pow(1.14, R.d.tiefe)*(tal('spreng') ? 2.5 : 1)); }
}
function woelfe(w, dt){
  while(R.woelfe.length < w.n) R.woelfe.push({ x:P.x+zf(40,-40), y:P.y+zf(40,-40), cd:0, dir:1, ph:zf(6) }); R.woelfe.length = w.n;
  R.woelfe.forEach((o, i) => { let z = null, m = 1e9; for(const e of R.gegner){ if(e.tot) continue; const d = Math.hypot(e.x-o.x, e.y-o.y)+abst(e, P)*.6+(i ? (Math.sin(i*9+e.ph*0+e.max)*60) : 0); if(d < m && abst(e, P) < 560){ m = d; z = e; } }
    o.cd -= dt; o.ph += dt; const zx = z ? z.x : P.x-50+i*100, zy = z ? z.y : P.y+34, d = Math.hypot(zx-o.x, zy-o.y); if(d > (z ? z.r+16 : 12)){ const v = Math.min(d/dt, 390); o.x += (zx-o.x)/d*v*dt; o.y += (zy-o.y)/d*v*dt; o.dir = zx < o.x ? -1 : 1; o.rennt = true; } else { o.rennt = false; if(z && o.cd <= 0){ o.cd = .42; schlag(z.x, z.y, w.r*.6, w.d, 'wolf'); ring(z.x, z.y, w.r, '#9af0d8', .16); } } });
}
