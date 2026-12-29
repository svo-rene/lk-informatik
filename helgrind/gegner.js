'use strict';
// Was die Gegner können. Werte (Leben, Tempo, ab welcher Tiefe) stehen in daten.js unter GEGNER.
// Jede Funktion bekommt den Gegner e, die Bewegung o (o.v Tempo, o.a Richtung; darf sie ändern), die Zeit dt und den Abstand d zum Helden.
const schuss = (e, a, v, f, t=4) => R.schuesse.push({ x:e.x, y:e.y-e.r*.7, vx:Math.cos(a)*v, vy:Math.sin(a)*v, d:e.d, t, f });
const abstandHalten = (o, d, nah, fern) => { if(d < nah) o.a += Math.PI; else if(d < fern) o.v = 0; };
const imRaum = (x, y) => [klemm(x, 40, R.w-40), klemm(y, 40, R.h-40)];
const VERHALTEN = {
  // Sturmbock: zeigt seine Bahn, rennt los und ist danach kurz benommen
  stier(e, o, dt, d){
    if(e.lauf > 0){ e.lauf -= dt; o.v = 640; o.a = e.ziel; if(e.lauf <= 0){ e.matt = 1.1; e.cd = zf(3.2,2); } return; }
    if(e.matt > 0){ e.matt -= dt; o.v = 0; return; }
    if(e.ansatz > 0){ o.v = 0; if((e.ansatz -= dt) <= 0) e.lauf = .7; return; }
    if((e.cd -= dt) <= 0 && d < 480){ e.ziel = Math.atan2(P.y-e.y, P.x-e.x); e.ansatz = .85; zone({ art:'strahl', x:e.x, y:e.y, a:e.ziel, l:450, b:e.r*2, warn:.85, nur:true, leise:true, von:e }); }
  },
  // Oger: riesig und langsam, schlägt mit der Keule einen weiten Bogen
  oger(e, o, dt, d){
    if(e.holt > 0){ e.holt -= dt; o.v = 0; return; }
    if((e.cd -= dt) <= 0 && d < 190){ e.cd = 2.6; e.holt = 1.15; e.schlag = zeit+1; zone({ art:'kegel', x:e.x, y:e.y, a:Math.atan2(P.y-e.y, P.x-e.x), o:2.1, l:230, warn:1, d:1.5, von:e }); }
    else if(e.cd <= 0 && d > 330 && d < 640){ e.cd = 3.4; e.holt = .8; zone({ art:'kreis', x:P.x, y:P.y, r:88, warn:1.2, d:1.1, leise:true, von:e, wurf:{ x:e.x, y:e.y-70, art:'fels' } }); }
  },
  // Sporenpilz: steht fest und stößt Giftwolken aus
  pilz(e, o, dt, d){ o.v = 0; if((e.cd -= dt) <= 0 && d < 420){ e.cd = zf(5,3.6); e.puls = .6; zone({ art:'kreis', x:e.x+(P.x-e.x)*.6, y:e.y+(P.y-e.y)*.6, r:e.elite ? 135 : 92, warn:1.1, nach:2.6, d:.6, leise:true, gift:true, von:e }); } e.puls -= dt; },
  // Allauge: hält Abstand und zielt mit einem Strahl
  spaeher(e, o, dt, d){ if(e.holt > 0){ e.holt -= dt; o.v = 0; return; } abstandHalten(o, d, 260, 400); if((e.cd -= dt) <= 0 && d < 600){ e.cd = zf(4.2,3); e.holt = 1.35; zone({ art:'strahl', x:e.x, y:e.y-e.r*.6, a:Math.atan2(P.y-e.y+e.r*.6, P.x-e.x), l:760, b:e.elite ? 70 : 40, warn:1.15, nach:.18, d:1, leise:true, von:e }); } },
  // Mörserkobold: wirft Bomben dorthin, wo du gleich bist
  moerser(e, o, dt, d){ abstandHalten(o, d, 300, 460); if((e.cd -= dt) <= 0 && d < 680){ e.cd = zf(4,2.8); const [x, y] = imRaum(P.x+P.dx*130, P.y+P.dy*130); zone({ art:'kreis', x, y, r:78, warn:1.25, d:1, leise:true, wurf:{ x:e.x, y:e.y-e.r, art:'bombe' } }); } },
  // Stachler: igelt sich ein und verschießt rundum Stacheln
  stachler(e, o, dt, d){ if(e.holt > 0){ o.v = 0; if((e.holt -= dt) <= 0){ const n = e.elite ? 14 : 8, w = zf(1); for(let i=0;i<n;i++) schuss(e, w+i/n*6.283, 175, '#ffc06a', 2.4); } return; } if((e.cd -= dt) <= 0 && d < 380){ e.cd = zf(4.6,3.4); e.holt = .75; } },
  // Phantom: verschwindet und taucht neben dir wieder auf
  phantom(e, o, dt, d){
    if(e.weg > 0){ o.v = 0; if((e.weg -= dt) <= 0){ e.x = e.zx; e.y = e.zy; e.da = 0; e.cd = zf(4.5,3); } return; }
    if((e.cd -= dt) <= 0 && d < 700){ const w = zf(6.283); [e.zx, e.zy] = imRaum(P.x+Math.cos(w)*70, P.y+Math.sin(w)*70); e.weg = .95; funken(e.x, e.y-10, '#b0a4ff', 8); zone({ art:'kreis', x:e.zx, y:e.zy, r:84, warn:.95, d:.9, leise:true, von:e }); }
  },
  // Grabwurm: gräbt sich zu dir und bricht unter dir hervor
  wurm(e, o, dt, d){
    if(e.steigt > 0){ o.v = 0; if((e.steigt -= dt) <= 0){ e.unter = false; e.da = 0; e.cd = 3.2; e.spuck = 1; funken(e.x, e.y, '#a8794a', 12); } return; }
    if(e.unter){ o.v = 235; e.tief += dt; if(d < 26 || e.tief > 3){ e.steigt = .85; zone({ art:'kreis', x:e.x, y:e.y, r:74, warn:.85, d:1, leise:true, von:e }); } return; }
    o.v = 0; if((e.spuck -= dt) <= 0 && d < 520){ e.spuck = 9; const a = Math.atan2(P.y-e.y, P.x-e.x); for(const k of [-.28,0,.28]) schuss(e, a+k, 210, '#b8f04a'); }
    if((e.cd -= dt) <= 0){ e.unter = true; e.tief = 0; funken(e.x, e.y, '#a8794a', 10); }
  },
  // Kriegstrommler: Monster in seinem Kreis rennen schneller
  trommler(e, o, dt, d){ abstandHalten(o, d, 240, 340); if((e.cd -= dt) <= 0){ e.cd = .8; e.puls = .5; for(const x of R.gegner) if(x !== e && x !== R.boss && abst(x, e) < 240) x.eil = zeit+1; } e.puls -= dt; },
  // Schatzgoblin: rennt weg und verschwindet, wenn du ihn nicht rechtzeitig erwischst
  dieb(e, o, dt, d){
    e.frist = (e.frist ?? 15)-dt; const zurMitte = Math.atan2(R.h/2-e.y, R.w/2-e.x), rand = Math.min(e.x, e.y, R.w-e.x, R.h-e.y);
    if(d > 420) o.v *= .35; o.a += Math.PI; if(rand < 130) o.a = zurMitte+(d < 200 ? Math.sign(Math.sin(o.a-zurMitte))*.9 : 0); o.a += Math.sin(e.ph*2.2)*.5;
    if(e.frist <= 0){ e.tot = true; R.siege++; ring(e.x, e.y, 60, '#c79bff', .4); sag('Der Schatzgoblin ist entkommen.', 2); }
  },
  kaefer(e, o){ o.a += Math.sin(e.ph*7)*.55; }
};
