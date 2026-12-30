'use strict';
// Alles, was auf die Leinwand kommt
const KAM = { x:0, y:0, s:1, mx:.5 };
let sagT = 0;
let DPRMAX = 2, DPR = 1, muster = {}, vignette = null;
function groesse(){ DPR = Math.min(DPRMAX, devicePixelRatio||1); feld.width = innerWidth*DPR; feld.height = innerHeight*DPR;
  vignette = leinwand(256, 256); const g = vignette.getContext('2d'), v = g.createRadialGradient(128,128,40,128,128,180); v.addColorStop(0,'#060a0900'); v.addColorStop(1,'#060a09d8'); g.fillStyle = v; g.fillRect(0,0,256,256); }
addEventListener('resize', groesse); groesse();
const licht = leinwand(128, 128); { const g = licht.getContext('2d'), v = g.createRadialGradient(64,64,4,64,64,64); v.addColorStop(0,'#ffd9a0aa'); v.addColorStop(1,'#ffb26b00'); g.fillStyle = v; g.fillRect(0,0,128,128); }
const thema = () => R.d.typ === 'lager' ? LAGER : EBENEN[reich()];
function boden(t){
  if(muster[t.name]) return muster[t.name]; const m = leinwand(384, 384), g = m.getContext('2d'); g.fillStyle = t.fuge; g.fillRect(0,0,384,384);
  let s = 7; const z = () => (s = s*16807%2147483647)/2147483647;
  for(let j=0;j<4;j++) for(let i=-1;i<4;i++){ const holz = t === LAGER, x = i*96+(j%2)*48, y = j*96; g.fillStyle = t.boden[Math.floor(z()*3)];
    if(holz){ for(let k=0;k<3;k++){ g.fillStyle = t.boden[Math.floor(z()*3)]; g.fillRect(x+1, y+k*32+1, 94, 30); } }
    else { g.beginPath(); g.roundRect(x+2, y+2, 92, 92, 7); g.fill(); g.strokeStyle = '#ffffff0d'; g.lineWidth = 2; g.beginPath(); g.moveTo(x+6,y+88); g.lineTo(x+6,y+6); g.lineTo(x+88,y+6); g.stroke();
      if(z() < .35){ g.strokeStyle = t.fuge; g.beginPath(); g.moveTo(x+20+z()*50,y+4); g.lineTo(x+30+z()*30,y+40); g.lineTo(x+20+z()*50,y+60+z()*20); g.stroke(); } } }
  return muster[t.name] = c.createPattern(m, 'repeat');
}
function ellipse(x, y, r, ry, f){ c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill(); }
// Weicher Lichtschein, hellt auf, was darunter liegt
const SCHEIN = {};
let effekte = +speicher.hol('tw-effekte') || 1, fxa = 1; // wie kräftig die eigenen Skills leuchten
function glanz(x, y, r, f, a = 1){
  if(!SCHEIN[f]){ const l = SCHEIN[f] = leinwand(64, 64), g = l.getContext('2d'), v = g.createRadialGradient(32,32,1,32,32,32); v.addColorStop(0, f); v.addColorStop(.35, f+'88'); v.addColorStop(1, f+'00'); g.fillStyle = v; g.fillRect(0,0,64,64); }
  const o = c.globalAlpha, m = c.globalCompositeOperation; c.globalAlpha = o*a*fxa; c.globalCompositeOperation = 'lighter'; c.drawImage(SCHEIN[f], x-r, y-r, r*2, r*2); c.globalAlpha = o; c.globalCompositeOperation = m;
}
// Einfarbige Fassung einer Figur, für leuchtende Umrisse
const FARBIG = {};
function farbig(typ, i, f){ const k = typ+i+f; if(!FARBIG[k]){ const l = FARBIG[k] = leinwand(220, 220), g = l.getContext('2d'); g.drawImage(BILD[typ][i].n, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = f; g.fillRect(0,0,220,220); } return FARBIG[k]; }
function symbol(n, x, y, g){ if(ICON[n].complete) c.drawImage(ICON[n], x-g/2, y-g/2, g, g); }

// Wie kräftig die eigenen Skills gerade gezeichnet werden. Je mehr Bildfläche sie bedecken, desto durchsichtiger.
// Droht etwas auf dem Boden, treten sie noch weiter zurück. Der Übergang ist weich, damit nichts flackert.
let sichtW = 1;
function sicht(welt){
  let r2 = 0; const dazu = (r, n=1) => { r2 += n*Math.min(welt/3.14, r*r); };
  if(aktiv('wirbel')){ const w = wert('wirbel'); dazu(w.m.aussen ? aussenRing(w) : w.r); } if(aktiv('feuer')) dazu(wert('feuer').r); if(aktiv('atem')) dazu(wert('atem').r*.5);
  if(R.schatten.length) dazu(wert('schatten').r, R.schatten.length); for(const f of R.felder) if(f.id !== 'gift') dazu(f.r, f.id === 'loch' ? 1 : .4);
  const gefahr = R.zonen.some(z => z.t < z.warn+z.nach), ziel = klemm(1.15-.9*r2*3.14/welt, .35, 1)*(gefahr ? .5 : R.boss ? .8 : 1);
  sichtW += (ziel-sichtW)*(ziel < sichtW ? .2 : .05); return Math.max(.16, sichtW*effekte);
}
// Bodenwarnungen liegen über allen eigenen Effekten: getönte Fläche, dunkler Rand, helle Linie
function warnungOben(z){
  if(z.t >= z.warn+z.nach || z.nur && z.t >= z.warn) return; const eis = R.boss?.bossNr === 1, f = z.gift ? '#c8ff5a' : eis ? '#d8f6ff' : '#ff8a5a', jetzt = z.t >= z.warn; c.save(); c.beginPath(); c.rect(0,0,R.w,R.h); c.clip();
  const strich = (g, b) => { c.strokeStyle = g; c.lineWidth = b; c.stroke(); };
  if(z.art === 'welle'){ c.beginPath(); c.arc(z.x, z.y, jetzt ? z.r : 70, z.a+z.o/2, z.a-z.o/2+6.283); strich('#0a0f0ecc', jetzt ? 26 : 10); strich(f, jetzt ? 14 : 5); }
  else {
    zonePfad(z); c.fillStyle = z.gift ? '#5a9a1a' : eis ? '#2f8fc0' : '#d8260a'; c.globalAlpha = jetzt ? .3 : .12+.16*z.t/z.warn; c.fill('evenodd'); c.globalAlpha = 1; strich('#0a0f0ecc', 9); if(!jetzt){ c.setLineDash([16,8]); c.lineDashOffset = -zeit*40; } strich(f, 4); c.setLineDash([]);
    if(z.wandert || !jetzt && ['ring','sicher','blick'].includes(z.art)) sichereStellen(z);
  }
  c.restore();
}

function male(){
  if(!R) return; const b = innerWidth, h = innerHeight;
  if(modus === 'start' && startSeite === 0) return torBild(b, h);
  const klein = Math.min(b, h) < 520; let s = Math.sqrt(b*h/(1180*760))*(klein ? 1.18 : 1); if(R.boss) s *= klein ? .9 : .82; s = klemm(s, .5, 2); KAM.s += (s-KAM.s)*(KAM.neu ? .08 : 1); KAM.neu = 1; s = KAM.s;
  KAM.mx = modus === 'start' && b > 900 ? .72 : .5;
  const hb = b/s/2, hh = h/s/2, rand = 130, kx = R.w+2*rand < b/s && modus !== 'start' ? R.w/2 : modus === 'start' ? P.x : klemm(P.x, hb-rand, R.w-hb+rand), ky = R.h+2*rand+60 < h/s ? R.h/2-30 : klemm(P.y, hh-rand-60, R.h-hh+rand);
  KAM.x = kx; KAM.y = ky; const w = ruhigeBilder ? 0 : schuettel;
  c.setTransform(DPR,0,0,DPR,0,0); c.fillStyle = '#0a0f0e'; c.fillRect(0,0,b,h);
  c.translate(b*KAM.mx+zf(w,-w), h/2+zf(w,-w)); c.scale(s, s); c.translate(-kx, -ky);
  raum(); 
  if(R.riss2){ const q = R.riss2, k = Math.min(1, (zeit-q.t)*1.4); c.lineJoin = 'round'; glanz(q.x, q.y, 420*k, q.f, .28+.08*Math.sin(zeit*2.4)); c.globalAlpha = k; c.strokeStyle = '#06080a'; c.lineWidth = 13; c.stroke(q.p); c.globalAlpha = k*(.55+.2*Math.sin(zeit*3)); c.strokeStyle = q.f; c.lineWidth = 5; c.stroke(q.p); c.globalAlpha = 1; }
  const fxJetzt = sicht(b*h/s/s); fxa = fxJetzt; skillsUnten(); fxa = 1;
  for(const z of R.zonen) zoneBild(z);
  for(const m of R.marken){ c.strokeStyle = m.elite || m.bonus ? ELITEN[m.elite?.[0] || m.bonus].f : '#ff6a3d'; c.lineWidth = 3; const r = (m.elite ? 40 : 18)*Math.max(.1, 1-m.t); c.globalAlpha = .8; c.beginPath(); c.ellipse(m.x, m.y, r, r*.6, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
  for(const e of R.gegner) if(kann(e, 'eis')){ glanz(e.x, e.y, EISRADIUS*1.25, '#3f9fc4', .35); c.strokeStyle = '#a9ecff'; c.lineWidth = 3; c.globalAlpha = .6; c.setLineDash([16,12]); c.lineDashOffset = -zeit*30; c.beginPath(); c.arc(e.x, e.y, EISRADIUS, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  for(const n of R.netze){ const f = n.t < 0; if(f){ const k = 1+n.t*2; ellipse(n.x0+(n.x-n.x0)*k, n.y0+(n.y-n.y0)*k-Math.sin(k*3.14)*60, 9, 9, '#e8ecf4'); continue; } const r = n.r*Math.min(1, n.t*6); c.globalAlpha = Math.min(1, 5-n.t)*.85; ellipse(n.x, n.y, r, r*.9, '#c9d2e622'); c.strokeStyle = '#dfe6f4'; c.lineWidth = 2; c.beginPath(); for(let i=0;i<8;i++){ const a = i*.785; c.moveTo(n.x, n.y); c.lineTo(n.x+Math.cos(a)*r, n.y+Math.sin(a)*r*.9); } for(const q of [.35,.65,.95]) for(let i=0;i<=8;i++){ const a = i*.785, x = n.x+Math.cos(a)*r*q, y = n.y+Math.sin(a)*r*q*.9; i ? c.quadraticCurveTo(n.x+Math.cos(a-.39)*r*q*.82, n.y+Math.sin(a-.39)*r*q*.74, x, y) : c.moveTo(x, y); } c.stroke(); c.globalAlpha = 1; }
  for(const e of R.gegner) if(e.typ === 'heiler' || e.typ === 'rufer' || e.typ === 'trommler'){ const f = { heiler:'#4fe08a', rufer:'#b46cff', trommler:'#ff8a3a' }[e.typ], p = Math.max(0, e.puls||0); if(e.typ !== 'rufer'){ c.strokeStyle = f; c.globalAlpha = .35+p*.6; c.lineWidth = 3; c.setLineDash([6,10]); c.beginPath(); c.arc(e.x, e.y, 230, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; } glanz(e.x, e.y-10, 70+p*140, f, .45+p*.4); }
  for(const d of R.dinge) ding(d);
  if(L.schule && modus === 'spiel') for(const [x, y] of schuleJetzt()?.ziel?.() || []){ const q = y-Math.abs(Math.sin(zeit*4))*14; c.fillStyle = '#ffd84a'; c.strokeStyle = '#0a0f0e'; c.lineWidth = 6; c.beginPath(); c.moveTo(x-22, q-34); c.lineTo(x+22, q-34); c.lineTo(x, q); c.closePath(); c.stroke(); c.fill(); }
  for(const k of R.kugeln){ const y = k.y-8+Math.sin(zeit*5+k.x)*2; if(k.art === 'xp'){ c.fillStyle = '#7fe0c8'; c.beginPath(); c.moveTo(k.x,y-8); c.lineTo(k.x+6,y); c.lineTo(k.x,y+8); c.lineTo(k.x-6,y); c.fill(); c.fillStyle = '#e4fff6'; c.fillRect(k.x-3,y-3,3,3); } else if(k.art === 'fund'){ const f = RANG[k.w.ab].f; glanz(k.x, y, 60, f, .9); c.fillStyle = f+'55'; c.fillRect(k.x-3, y-150, 6, 150); c.save(); c.translate(k.x-18, y-18); c.scale(.75, .75); c.fillStyle = f; c.strokeStyle = '#0a0f0e'; c.lineWidth = 5; const p = slotPfad(k.w.slot); c.stroke(p); c.fill(p, 'evenodd'); c.restore(); } else if(k.art === 'stufe'){ glanz(k.x, y, 50, '#8fe3a8', .8); symbol('stufe', k.x, y, 36); } else if(k.art === 'gold'){ ellipse(k.x,y,8,8,'#b9812a'); ellipse(k.x-1,y-1,6,6,'#f4c752'); } else { ellipse(k.x,y,10,10,'#2a0d0a'); ellipse(k.x,y,8,8,'#d8402f'); ellipse(k.x-3,y-3,2.5,2.5,'#ffd6cc'); } }
  const alle = [...R.gegner, P, ...teamAn().filter(id => TP[id]?.r === R).map(id => (TP[id].id = id, TP[id].team = true, TP[id])), ...R.pfeiler.map(p => (p.saeule = true, p))].sort((a, b) => a.y-b.y);
  for(const e of alle) e === P ? held() : e.team ? teamBild(e) : e.saeule ? saeule(e) : gegnerBild(e);
  for(const l of R.lichter || []){ const y = l.y-14+Math.sin(l.ph*4)*6; ellipse(l.x, l.y+10, 16, 7, '#0007'); glanz(l.x, y, 70, l.f, .9); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.globalAlpha = .5+.3*Math.sin(l.ph*6); c.beginPath(); c.arc(l.x, y, 27, 0, 7); c.stroke(); c.globalAlpha = 1; ellipse(l.x, y, 13, 13, l.f); ellipse(l.x-3, y-3, 6, 6, '#ffffff'); }
  if(R.strahlLicht && (R.strahlLicht.t -= 1/60) > 0){ const q = R.strahlLicht; c.globalAlpha = q.t/.35; for(const [f, w] of [[q.f, 14],['#ffffff', 5]]){ c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.zx, q.zy); c.stroke(); } c.globalAlpha = 1; }
  for(const z of R.zonen) if(z.wurf) wurfBild(z);
  fxa = fxJetzt; skillsOben(); for(const b of R.blitze) blitzBild(b); for(const p of R.teilchen) if(p.ring) ringBild(p); fxa = 1;
  for(const z of R.zonen) warnungOben(z);
  if(fxJetzt < .75){ c.strokeStyle = '#0a0f0eaa'; c.lineWidth = 7; c.beginPath(); c.ellipse(P.x, P.y+10, 25, 13, 0, 0, 7); c.stroke(); c.strokeStyle = '#8af4dc'; c.lineWidth = 3; c.stroke(); }   // Wo stehe ich? Ring um die Füße, sobald viel los ist
  for(const q of R.schuesse){ const f = '#ff5a3c'; ellipse(q.x, q.y+14, 7, 4, '#0006'); druck(schweif(f), q.x-q.vx*.09, q.y-q.vy*.09, 74, 40, Math.atan2(q.vy, q.vx), 1); glanz(q.x, q.y, 26, f, .9); ellipse(q.x, q.y, 9, 9, '#5a0a04'); ellipse(q.x, q.y, 7, 7, '#ff7a4a'); ellipse(q.x, q.y, 3.5, 3.5, '#fff3d8'); }
  for(const p of R.teilchen) if(!p.ring) { const a = Math.min(1, p.t*4); glanz(p.x, p.y, p.r*2.4, p.f, a*.7); c.globalAlpha = a; c.strokeStyle = p.f; c.lineWidth = p.r*.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x-p.vx*.035, p.y-p.vy*.035); c.stroke(); c.globalAlpha = 1; }
  c.textAlign = 'center'; for(const t of R.texte){ c.globalAlpha = Math.min(1, t.t*3); c.font = `800 ${sz(t.g)}px "Alegreya Sans",sans-serif`; c.lineWidth = 4; c.strokeStyle = '#0a0f0e'; c.strokeText(t.s, t.x, t.y); c.fillStyle = t.f; c.fillText(t.s, t.x, t.y); } c.globalAlpha = 1;
  c.setTransform(DPR,0,0,DPR,0,0); const px = b*KAM.mx+(P.x-kx)*s, py = h/2+(P.y-ky)*s, g = Math.max(b, h)*2; c.drawImage(vignette, px-g/2, py-g/2, g, g);
  if(los('nebel') && R.aktiv){ const v = c.createRadialGradient(px, py, 150*s, px, py, 330*s); v.addColorStop(0, '#05080700'); v.addColorStop(1, '#050807f2'); c.fillStyle = v; c.fillRect(0, 0, b, h); }
  if(R.sieg && R.sieg.t < 3.2 && modus === 'spiel'){ const t = R.sieg.t, a = Math.min(1, t*5, (3.2-t)*2), y0 = Math.max(h*.27, 145), g2 = Math.min(b*.12, 62)*(1+Math.max(0, .25-t)*2.4); c.globalAlpha = a; const v = c.createLinearGradient(0, 0, b, 0); v.addColorStop(0, '#0a0f0e00'); v.addColorStop(.5, '#0a0f0ee6'); v.addColorStop(1, '#0a0f0e00'); c.fillStyle = v; c.fillRect(0, y0-g2*1.05, b, g2*2.2); c.textAlign = 'center'; c.fillStyle = '#f4c752'; c.font = `700 ${g2}px "Grenze Gotisch",serif`; c.fillText('Besiegt!', b/2, y0+g2*.1); c.fillStyle = '#edf0df'; c.font = `700 ${Math.max(18, g2*.42)}px "Alegreya Sans",sans-serif`; c.fillText(R.sieg.n, b/2, y0+g2*.75); c.globalAlpha = 1; }
  // Pfeile am Rand zeigen, was außerhalb des Bildes liegt: Monster rot, sichere Stellen grün, Lichter in ihrer Farbe
  const pfeil = (zx, zy, f, g=1) => { const x = b/2+(zx-kx)*s, y = h/2+(zy-ky)*s; if(x >= 0 && y >= 0 && x <= b && y <= h) return; c.save(); c.translate(klemm(x, 26*g, b-26*g), klemm(y, 26*g, h-26*g)); c.rotate(Math.atan2(y-py, x-px)); c.scale(g, g); c.fillStyle = f; c.strokeStyle = '#0a0f0e'; c.lineWidth = 3; c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -11); c.lineTo(-8, 11); c.closePath(); c.stroke(); c.fill(); c.restore(); };
  if(modus === 'spiel' && R.aktiv){ if(R.gegner.length < 7 && !R.rest) for(const e of R.gegner) pfeil(e.x, e.y, '#ff6a3d'); for(const l of R.lichter || []) pfeil(l.x, l.y, l.f, 1.3);
    for(const z of R.zonen) if(z.t < z.warn+z.nach){ const ziele = z.art === 'sicher' ? z.inseln : z.art === 'blick' ? R.pfeiler : []; if(ziele.length && inZone(z, P.x, P.y)){ const n = ziele.reduce((a, q) => abst(q, P) < abst(a, P) ? q : a); pfeil(n.x, n.y, '#6dff9a', 1.9); } } }
  if(zeiger.an && !zeiger.maus && modus === 'spiel' && !pause){ c.strokeStyle = '#edf0df88'; c.lineWidth = 3; c.beginPath(); c.arc(zeiger.x0, zeiger.y0, 56, 0, 7); c.stroke(); ellipse(zeiger.x, zeiger.y, 22, 22, '#edf0df99'); }
  if(R.blende > 0){ c.fillStyle = `rgba(6,10,9,${R.blende})`; c.fillRect(0,0,b,h); }
}
function raum(){
  const t = thema(), { w, h } = R; c.fillStyle = t.wandS; c.fillRect(-44, -128, w+88, h+172); c.fillStyle = t.wandO; c.fillRect(-44, -128, w+88, 26); c.fillRect(-44, -128, 14, h+172); 
  c.fillStyle = t.wand; c.fillRect(0, -102, w, 102); c.fillStyle = t.wandS; for(let j=0;j<4;j++){ c.fillRect(0, -102+j*26, w, 3); for(let x=(j%2)*36; x<w; x+=72) c.fillRect(x, -102+j*26, 3, 26); }
  c.fillStyle = boden(t); c.fillRect(0, 0, w, h); c.fillStyle = '#0005'; c.fillRect(0, 0, w, 16); c.fillRect(0, 0, 10, h);
  if(R.d.typ === 'boss'){ c.strokeStyle = t.wandO+'55'; c.lineWidth = 8; for(const r of [180, 380]){ c.beginPath(); c.arc(w/2, h/2, r, 0, 7); c.stroke(); } }
  if(t === LAGER){
    c.fillStyle = '#7c2f2a'; c.beginPath(); c.roundRect(w*.22, h*.24, w*.56, h*.56, 10); c.fill(); c.strokeStyle = '#d6a85a'; c.lineWidth = 5; c.beginPath(); c.roundRect(w*.22+14, h*.24+14, w*.56-28, h*.56-28, 6); c.stroke();
    const f = ['#a83b2b','#2f7f74','#d6a85a','#5b6fa8','#8c5a86','#e6e8d6']; for(const x0 of [30, w/2+80]){ const b = w/2-150; if(b < 80) continue; c.fillStyle = '#2b1a10'; c.fillRect(x0, -112, b, 124); for(let j=0;j<3;j++){ let x = x0+7, i = j*3; while(x < x0+b-16){ const d = 9+(i*7%5)*2, e = 24+(i*5%4)*2; c.fillStyle = f[i*5%6]; c.fillRect(x, -106+j*39+(31-e), d, e); x += d+2; i++; } c.fillStyle = '#6b4a33'; c.fillRect(x0, -75+j*39, b, 6); } }
  } else for(let x=150; x<w-60; x+=260) if(Math.abs(x-w/2) > 90){ const y = -52, fl = Math.sin(zeit*13+x)*3; c.drawImage(licht, x-130, y-120, 260, 260); c.fillStyle = '#2a1c14'; c.fillRect(x-4, y, 8, 26); ellipse(x, y-6, 8, 13+fl, t.licht); ellipse(x, y-3, 4, 7+fl, '#fff3c4'); }
  for(const d in R.d.links){
    const o = tuerOffen(d) || modus === 'start', z = L.karte[R.d.links[d]], [gx, gy] = RI[d]; const x = w/2+gx*w/2, y = h/2+gy*h/2; c.fillStyle = o ? '#0a0f0e' : '#3b2a1d';
    if(d === 'n'){ c.beginPath(); c.moveTo(x-46,2); c.lineTo(x-46,-62); c.quadraticCurveTo(x,-112,x+46,-62); c.lineTo(x+46,2); c.fill(); c.strokeStyle = t.wandO; c.lineWidth = 8; c.stroke(); }
    else if(d === 's'){ c.fillRect(x-46, h-2, 92, 46); c.fillStyle = t.wandO; c.fillRect(x-56, h, 10, 44); c.fillRect(x+46, h, 10, 44); }
    else { const l = d === 'w' ? -44 : w-2; c.fillRect(l, y-46, 46, 92); c.fillStyle = t.wandO; c.fillRect(l, y-56, 46, 10); c.fillRect(l, y+46, 46, 10); }
    if(!o){ c.strokeStyle = '#8b8f86'; c.lineWidth = 5; c.beginPath(); for(let i=-1;i<2;i++) if(gy){ const y0 = d==='n'?-72:h, y1 = d==='n'?2:h+40; c.moveTo(x+i*24,y0); c.lineTo(x+i*24,y1); } else { const x0 = d==='w'?-40:w, x1 = x0+40; c.moveTo(x0,y+i*24); c.lineTo(x1,y+i*24); } c.stroke(); }
    if(modus === 'spiel'){ const sx = x-gx*2+(gx?gx*22-gx*0:0), sy = d==='n' ? -40 : d==='s' ? h+20 : y; if(o){ c.fillStyle = '#0a0f0eaa'; c.beginPath(); c.arc(sx, sy, 24, 0, 7); c.fill(); } symbol(z.typ, sx, sy, z.besucht && z.frei ? 26 : 34); if(!z.frei && z.typ !== 'lager') tuerSchild(z, x, y, d); }
  }
}
// Leute im Lager mit ihrem Arbeitsplatz
function mensch(d){
  const l = LEUTE[d.id], s = d.x < R.w/2 ? 1 : -1, x = d.x-s*44, y = d.y, neu = !kennt(d.id), nah = Math.hypot(P.x-d.x, P.y-d.y) < 170, wipp = Math.sin(zeit*2+d.x)*1.2; ellipse(x+4, y+10, 34, 11, '#0006');
  const kiste = (x, y, b, h, f, g) => { c.fillStyle = f; c.beginPath(); c.roundRect(x-b/2, y-h, b, h, 4); c.fill(); c.fillStyle = g; c.fillRect(x-b/2+3, y-h+3, b-6, 5); };
  if(d.id === 'oskar'){ kiste(x, y+12, 26, 16, '#4a3324', '#6b4a34'); c.fillStyle = '#5c6870'; c.beginPath(); c.moveTo(x-34, y-22); c.lineTo(x+26, y-22); c.lineTo(x+22, y-10); c.lineTo(x+10, y-4); c.lineTo(x-12, y-4); c.lineTo(x-16, y-12); c.closePath(); c.fill(); c.fillStyle = '#a9b8c2'; c.fillRect(x-32, y-23, 58, 4); c.fillStyle = '#ff8a3a'; c.fillRect(x-14, y-27, 26, 5); glanz(x, y-24, 46, '#ff8a2a', .5+.2*Math.sin(zeit*9)); }
  if(d.id === 'rosa'){ for(const [q, w] of [[-14, 0],[12, 6]]){ kiste(x+q, y+10+w, 28, 36, '#7a4a28', '#a06a3c'); c.fillStyle = '#3a4448'; c.fillRect(x+q-14, y-4+w, 28, 4); c.fillRect(x+q-14, y-18+w, 28, 4); } }
  if(d.id === 'frieda'){ ['#a83b2b','#2f7f74','#d6a85a','#5b6fa8'].forEach((f, i) => { c.fillStyle = f; c.fillRect(x-22+(i%2)*5, y+4-i*10, 40, 9); c.fillStyle = '#efe6cc'; c.fillRect(x-20+(i%2)*5, y+6-i*10, 3, 5); }); glanz(x, y-36, 34, '#8fb8ff', .5); }
  if(d.id === 'kaja'){ c.fillStyle = '#6b4327'; c.fillRect(x-3, y-52, 6, 62); c.fillRect(x-24, y-38, 48, 6); ellipse(x, y-22, 15, 20, '#c8a060'); ellipse(x, y-56, 11, 11, '#d8b474'); c.strokeStyle = '#8a4a2a'; c.lineWidth = 2; for(const r of [5, 10]){ c.beginPath(); c.arc(x, y-22, r, 0, 7); c.stroke(); } }
  if(d.id === 'anselm'){ c.fillStyle = '#5a3a24'; c.fillRect(x-5, y-26, 10, 34); for(const [a, b, r] of [[-15,-38,16],[14,-40,15],[0,-54,18]]) ellipse(x+a, y+b, r, r*.9, '#3a7a3e'); for(const [a, b] of [[-14,-42],[10,-36],[2,-58]]) glanz(x+a, y+b, 12, '#d8ff8a', .7+.3*Math.sin(zeit*3+a)); }
  if(d.id === 'morla'){ ellipse(x, y-8, 27, 20, '#22262e'); ellipse(x, y-21, 24, 8, '#3a404c'); ellipse(x, y-21, 20, 6, '#7ae04a'); for(let i=0;i<4;i++){ const q = (zeit*.6+i/4)%1; c.globalAlpha = 1-q; ellipse(x-12+i*8, y-24-q*34, 4-q*2, 4-q*2, '#a8ff6a'); } c.globalAlpha = 1; glanz(x, y-26, 60, '#7ae04a', .45); }
  glanz(d.x, y-20, 46, l.f, neu ? .5+.2*Math.sin(zeit*4) : .2); c.save(); c.translate(d.x, y+8); c.scale(P.x < d.x ? -1 : 1, 1); c.drawImage(teamLeinwand(d.id, 6), -46, -74-wipp*.4, 89, 89); c.restore();
  c.textAlign = 'center'; if(neu){ const h = Math.abs(Math.sin(zeit*4))*7; c.font = `800 ${sz(38)}px "Alegreya Sans",sans-serif`; c.lineWidth = 7; c.strokeStyle = '#0a0f0e'; c.strokeText('!', d.x, y-72-h); c.fillStyle = '#f4c752'; c.fillText('!', d.x, y-72-h); }
  if(neu || nah){ c.font = `700 ${sz(17)}px "Alegreya Sans",sans-serif`; c.lineWidth = 4; c.strokeStyle = '#0a0f0e'; c.strokeText(`${l.name}, ${l.art}`, d.x, y+32); c.fillStyle = '#edf0df'; c.fillText(`${l.name}, ${l.art}`, d.x, y+32); }
}
// Schrift im Spielfeld: bleibt auch auf dem Handy lesbar
const sz = g => Math.round(g*Math.max(1, .82/KAM.s));
const PFADE = {}, slotPfad = s => PFADE[s] ||= new Path2D(SLOTPFAD[s]);
const lohnText = r => { const b = BEUTE[r.typ]; return [`${SLOTS[r.art][0]}, startet ${FARBE[Math.min(3, b.ab+(L.ebene > 3 ? 1 : 0))]}`, r.extra === 'gold' ? 'Gold' : r.extra === 'stufe' ? 'Skillstufe' : '', EREIGNIS[r.ereignis]?.n, fluchDa(r) ? 'Fluch möglich' : ''].filter(Boolean).join(', '); };
// Vor der Tür steht, was dahinter wartet
function tuerSchild(z, x, y, d){
  const nah = Math.hypot(P.x-x, P.y-y) < 300, f = RANG[Math.min(3, BEUTE[z.typ].ab+(L.ebene > 3 ? 1 : 0))].f, t = { n:[x, 34], s:[x, R.h-78], w:[96, y+4], o:[R.w-96, y+4] }[d], zusatz = [z.extra, fluchDa(z) && 'fluch'].filter(Boolean), l = 1+zusatz.length;
  for(let i=0;i<l;i++){ const ix = t[0]+(i-(l-1)/2)*34, iy = t[1]; ellipse(ix, iy, 17, 17, '#0a0f0ecc'); if(i) symbol(zusatz[i-1], ix, iy, 25); else { c.save(); c.translate(ix-12, iy-12); c.scale(.5, .5); c.fillStyle = f; c.fill(slotPfad(z.art), 'evenodd'); c.restore(); } }
  if(!nah || R.aktiv) return; const zeilen = [TYPNAME[z.typ], ...lohnText(z).split(', ').reduce((a, s, i) => (i === 1 ? a[0] += ', '+s : a.push(s), a), [])];
  c.textAlign = d === 'w' ? 'left' : d === 'o' ? 'right' : 'center'; const tx = d === 'w' ? 24 : d === 'o' ? R.w-24 : x, ty = d === 's' ? t[1]-26-(zeilen.length-1)*sz(20) : t[1]+20+sz(20); c.lineWidth = 5; c.strokeStyle = '#0a0f0e';
  zeilen.forEach((s, i) => { c.font = `${i ? 700 : 800} ${sz(i ? 17 : 20)}px "Alegreya Sans",sans-serif`; c.strokeText(s, tx, ty+i*sz(20)); c.fillStyle = i === 1 ? f : i ? '#cfd8cc' : '#edf0df'; c.fillText(s, tx, ty+i*sz(20)); });
}
function saeule(p){ if(p.eis){ const k = Math.min(1, (p.bis-zeit)*3); ellipse(p.x+8, p.y+10, 44*k, 24*k, '#0007'); glanz(p.x, p.y-24, 80, '#8fe0ff', .5); c.drawImage(BILD.kristall[0].n, p.x-62, p.y-104, 124, 124); return; } const t = thema(); ellipse(p.x+10, p.y+10, p.r*1.15, p.r*.75, '#0006'); c.fillStyle = t.wandS; c.fillRect(p.x-p.r*.8, p.y-88, p.r*1.6, 92); ellipse(p.x, p.y+4, p.r*.8, p.r*.45, t.wandS); c.fillStyle = t.wand; c.fillRect(p.x-p.r*.8, p.y-88, p.r*.95, 92); ellipse(p.x-p.r*.32, p.y+4, p.r*.47, p.r*.36, t.wand); c.fillStyle = t.wandO; c.fillRect(p.x-p.r*.8, p.y-88, 7, 90); ellipse(p.x, p.y-88, p.r, p.r*.55, t.wandS); ellipse(p.x, p.y-94, p.r, p.r*.55, t.wandO); }
const heldAus = () => { const a = {}; for(const p in L.items) if(L.items[p]) a[p] = L.items[p].rang; return a; };
function teamBild(o){
  const g = 81*(1+o.wirkt*.12), n = o.rennt ? Math.floor(o.ph*1.75%1*6) : 6, h = o.rennt ? 0 : Math.sin(o.ph*2.5)*1; if(o.wirkt > 0) glanz(o.x, o.y-22, 70, TEAM[o.id].f, o.wirkt*1.6); glanz(o.x, o.y-20, 40, TEAM[o.id].f, .22);
  c.save(); c.globalAlpha = R.aktiv ? .6 : 1; c.translate(o.x, o.y+8); c.scale(o.dir, 1); c.drawImage(teamLeinwand(o.id, n), -g*.517, -g*.833-h*.3, g, g); c.restore();
}
function held(){
  if(P.puffer > 0){ const k = P.puffer/(P.puffer0 || 1), a = Math.min(1, P.pufferT*2); glanz(P.x, P.y-16, 74, '#8fc8ff', .35*a*k+.15); c.save(); c.globalAlpha = (.18+.22*k)*a; ellipse(P.x, P.y-16, 42, 50, '#8fc8ff'); c.globalAlpha = a; c.lineWidth = 2+4*k; c.strokeStyle = '#d8ecff'; c.beginPath(); c.ellipse(P.x, P.y-16, 42, 50, 0, -1.571-3.1416*k, -1.571+3.1416*k); c.stroke(); c.restore(); }
  if(SW.igel) igelBild(SW.igel); if(SW.geist) for(let i=0;i<=(SW.geist.m.geister || 0);i++) geistBild(i);
  if(P.schild){ c.strokeStyle = '#dfe8e0'; c.lineWidth = 3; c.globalAlpha = .6; c.beginPath(); c.ellipse(P.x, P.y-16, 36, 44, 0, 0, 7); c.stroke(); if(P.schild > 1){ c.beginPath(); c.ellipse(P.x, P.y-16, 42, 50, 0, 0, 7); c.stroke(); } c.globalAlpha = 1; } if(P.trommel > zeit) glanz(P.x, P.y-10, 80, '#8fe36a', .6);
  for(const [x, y, t, d] of P.spur||[]){ c.globalAlpha = t*1.6; schattenHeld(x, y+12); c.globalAlpha = 1; } if(P.dash > 0) glanz(P.x, P.y-14, 80, '#7fd0c0', .9);
  glanz(P.x, P.y-10, 120, '#ffb26b', .3); if(P.lahm > 0) glanz(P.x, P.y-6, 60, '#7fd8ff', .8);
  if(R.segen){ const f = SCHREIN[R.segen.k].f, k = R.segen.t/R.segen.t0; glanz(P.x, P.y-10, 95, f, .8); c.strokeStyle = f; c.lineWidth = 5; c.beginPath(); c.arc(P.x, P.y, 46, -1.571, -1.571+6.283*k); c.stroke(); }
  if(P.unverwundbar > 0 && Math.sin(zeit*50) > .4) c.globalAlpha = .55; maleHeld(c, P.x, P.y+12, zeit, P.laeuft, P.dir, heldAus()); c.globalAlpha = 1;
}
function zonePfad(z, k=1){
  c.beginPath(); switch(z.art){
    case 'kreis': c.arc(z.x, z.y, z.r*k, 0, 7); break;
    case 'ring': c.rect(0,0,R.w,R.h); c.moveTo(z.x+z.r, z.y); c.arc(z.x, z.y, z.r, 0, 6.2832, true); break;
    case 'kegel': c.moveTo(z.x, z.y); c.arc(z.x, z.y, z.l*k, z.a-z.o/2, z.a+z.o/2); c.closePath(); break;
    case 'strahl': { const u = Math.cos(z.a), v = Math.sin(z.a), b = z.b/2, l = z.l*k; c.moveTo(z.x-v*b, z.y+u*b); c.lineTo(z.x+u*l-v*b, z.y+v*l+u*b); c.lineTo(z.x+u*l+v*b, z.y+v*l-u*b); c.lineTo(z.x+v*b, z.y-u*b); c.closePath(); break; }
    case 'feld': c.rect(z.x+4+(z.w-8)*(1-k)/2, z.y+4+(z.h-8)*(1-k)/2, (z.w-8)*k, (z.h-8)*k); break;
    case 'sicher': c.rect(0,0,R.w,R.h); for(const i of z.inseln){ c.moveTo(i.x+i.r, i.y); c.arc(i.x, i.y, i.r, 0, 6.2832, true); } break;
    case 'blick': c.rect(0,0,R.w,R.h); for(const p of R.pfeiler) schattenPfad(z, p); break;
  }
}
function schattenPfad(z, p){ const d = Math.hypot(p.x-z.x, p.y-z.y), a = Math.atan2(p.y-z.y, p.x-z.x), o = Math.asin(Math.min(1, (p.r+16)/d)), q = (w, l) => [z.x+Math.cos(w)*l, z.y+Math.sin(w)*l]; c.moveTo(...q(a-o, d)); c.lineTo(...q(a-o, 2200)); c.lineTo(...q(a+o, 2200)); c.lineTo(...q(a+o, d)); c.closePath(); }
// Sichere Stellen leuchten immer grün
function sichereStellen(z){ const p = .3+.1*Math.sin(zeit*7); c.fillStyle = `rgba(70,230,120,${p})`; c.strokeStyle = '#8dffae'; c.lineWidth = 7; c.beginPath(); if(z.art === 'sicher') for(const i of z.inseln){ c.moveTo(i.x+i.r, i.y); c.arc(i.x, i.y, i.r, 0, 7); } else if(z.art === 'ring'){ c.arc(z.x, z.y, z.r, 0, 7); } else for(const q of R.pfeiler) schattenPfad(z, q); c.fill(); c.stroke(); }
// Geworfenes fliegt im Bogen auf seinen Kreis zu
function wurfBild(z){ const k = z.t/z.warn; if(!z.wurf || k >= 1 || k < 0) return; const x = z.wurf.x+(z.x-z.wurf.x)*k, y = z.wurf.y+(z.y-z.wurf.y)*k-Math.sin(k*3.14)*190; if(z.wurf.art === 'bombe'){ glanz(x, y, 36, '#ff7a2a', .9); ellipse(x, y, 11, 11, '#1a1412'); ellipse(x-3, y-3, 4, 4, '#a89888'); druck(flamme(), x+6, y-15, 16, 24); } else { ellipse(x, y, 20, 18, '#2a2622'); ellipse(x-3, y-3, 15, 13, '#8a8278'); ellipse(x-6, y-7, 6, 5, '#c8c0b0'); } }
function zoneBild(z){
  const eis = R.boss?.bossNr === 1, f = z.gift ? '170,230,70' : eis ? '143,220,240' : '255,84,40', k = Math.min(1, z.t/z.warn), jetzt = z.t >= z.warn;
  if(z.nur && jetzt) return;
  c.save(); c.beginPath(); c.rect(0,0,R.w,R.h); c.clip();
  if(z.art === 'welle'){ if(!jetzt){ c.strokeStyle = `rgba(${f},.8)`; c.lineWidth = 5; c.setLineDash([14,10]); c.beginPath(); c.arc(z.x, z.y, 70, z.a+z.o/2, z.a-z.o/2+6.283); c.stroke(); } else for(const [l, a] of [[40,.3],[18,.95]]){ c.strokeStyle = `rgba(${f},${a})`; c.lineWidth = l; c.beginPath(); c.arc(z.x, z.y, z.r, z.a+z.o/2, z.a-z.o/2+6.283); c.stroke(); } }
  else if(!jetzt){ zonePfad(z); c.fillStyle = `rgba(${f},.17)`; c.fill('evenodd'); c.strokeStyle = `rgba(${f},.95)`; c.lineWidth = 4; c.stroke(); const ganz = z.art === 'ring' || z.art === 'sicher' || z.art === 'blick'; if(!ganz) zonePfad(z, k); c.fillStyle = `rgba(${f},${ganz ? k*.4 : .3})`; c.fill('evenodd'); if(ganz) sichereStellen(z); }
  else { zonePfad(z); const an = z.t < z.warn+z.nach; c.fillStyle = `rgba(${f},${an ? .55+.12*Math.sin(zeit*20) : .85*Math.max(0, 1-(z.t-z.warn-z.nach)/.22)})`; c.fill('evenodd'); if(z.wandert && an) sichereStellen(z); if(an && !z.wandert){ c.strokeStyle = z.gift ? '#e4ff9a' : eis ? '#f2fdff' : '#ffd07a'; c.lineWidth = 5; c.stroke(); } if(z.art === 'kreis' && !z.gift && z.t < z.warn+.25) druck(knall(eis ? '#6ad8ff' : '#ff6a2a'), z.x, z.y, z.r*2.4, z.r*2.4, z.r, 1-(z.t-z.warn)*4); if(z.art === 'strahl') druck(lichtband(eis ? '#6ad8ff' : '#ff5a2a'), z.x+Math.cos(z.a)*z.l/2, z.y+Math.sin(z.a)*z.l/2, z.l, z.b*2, z.a, an ? .9 : 1-(z.t-z.warn-z.nach)/.22); }
  c.restore();
}
// Laufbild je Sekunde
const SCHRITT = { maus:2.6, spinne:2, kaefer:2.4, dieb:2.2, trommler:.9, oger:.8, gallert:.8, pilz:.5, spaeher:.7, wurm:.8, brocken:.9, kristall:.6, boss2c:.7, boss3c:.7 }, FLUG = { maus:16, spaeher:14, phantom:8, boss1b:12, boss2b:16, boss3b:24, boss1c:18 };
function gegnerBild(e){
  if(e.unter){ const b = e.steigt > 0 ? zf(3,-3) : 0; ellipse(e.x+b, e.y+3, 30, 15, '#120c08aa'); ellipse(e.x+b, e.y-2, 24, 12, '#4a3422'); ellipse(e.x-3+b, e.y-5, 17, 7, '#6e5034'); for(let i=0;i<7;i++){ const k = (zeit*2.4+i*.143)%1, w = i*2.4; ellipse(e.x+Math.cos(w)*(12+k*20), e.y+Math.sin(w)*(6+k*9)-Math.sin(k*3.14)*16, 4.5*(1-k*.7), 3.6*(1-k*.7), i%2 ? '#8a6440' : '#3a281a'); } return; }
  if(e.weg > 0){ for(const [x, y, k] of [[e.x, e.y, e.weg/.95],[e.zx, e.zy, 1-e.weg/.95]]){ glanz(x, y-14, 60, '#7a7aff', k*.8); druck(BILD.phantom[0].n, x, y-22, e.r*3*k, e.r*3, 0, k*.6); } return; }
  const boss = e === R.boss, flug = FLUG[e.typ] || e.hoch || 0, sch = e.typ === 'schleim' || e.typ === 'gallert', welle = Math.abs(Math.sin(e.ph*(sch ? 5 : 8))), h = welle*(sch ? 7 : 3), g = e.r*(boss ? e.form && e.typ !== 'boss3e' && (e.form > 1 || !(e.wandel > WANDEL_DA)) ? 3.9 : 3.1 : 2.75), i = Math.floor((e.ph*(SCHRITT[e.typ] || 1.4)*(e.lauf > 0 ? 2.5 : 1)%1)*BILDER);
  const wa = boss && e.wandel > 0 ? e.wandel : 0, da = wa > WANDEL_DA ? 1+.05*Math.sin(zeit*55)-.25*(WANDEL-wa)/(WANDEL-WANDEL_DA) : wa ? 1+.4*wa/WANDEL_DA : boss ? 1 : Math.min(1, (e.da||0)*4), f = e.elite ? ELITEN[e.elite[Math.floor(zeit*1.2)%e.elite.length]].f : e.bonus ? ELITEN[e.bonus].f : null;
  ellipse(e.x+e.r*.2, e.y+e.r*.55, e.r*1.05*da, e.r*.5*da, '#0008');
  if(f) glanz(e.x, e.y, e.r*(e.elite ? 3.1 : 1.9), f, e.elite ? .55+.15*Math.sin(zeit*5) : .5);
  if(e.lauf > 0) druck(schweif('#ff8a4a'), e.x-Math.cos(e.ziel)*60, e.y-Math.sin(e.ziel)*60, 170, 110, e.ziel, .9); if(e.eil > zeit) glanz(e.x, e.y, e.r*1.7, '#ff7a2a', .5); if(e.typ === 'dieb') glanz(e.x, e.y-12, 60, '#ffd84a', .6+.2*Math.sin(zeit*8));
  if(boss) glanz(e.x, e.y-20, 190, e.form ? gestalt(e).f : ['#a8457c','#3fa9c4','#ff5a2b'][e.bossNr], .6+.12*Math.sin(zeit*3));
  if(e.elite){ c.strokeStyle = f; c.lineWidth = 3; for(let k=0;k<2;k++){ const a = zeit*(k ? -1.4 : 1.1); c.beginPath(); for(let n=0;n<3;n++){ const w = a+n*2.094, q = e.r*(1.45+k*.28); c.moveTo(e.x+Math.cos(w)*q, e.y+e.r*.5+Math.sin(w)*q*.55); c.ellipse(e.x, e.y+e.r*.5, q, q*.55, 0, w, w+1.35); } c.stroke(); } }
  c.save(); c.translate(e.x, e.y+e.r*.6-h-flug); c.scale(e.dir < 0 ? -1 : 1, 1); if(e.ansatz > 0 || e.holt > 0) c.translate(zf(2.5,-2.5), 0); if(e.matt > 0) c.rotate(Math.sin(zeit*9)*.12); if(e.typ === 'stachler' && e.holt > 0) c.scale(1.18, .86); c.scale(da*(sch ? 1.08-.14*welle : 1), da*(sch ? .92+.16*welle : 1));
  const b = BILD[e.typ][i], x = -g*.55, y = -g*1.02, w = g*1.1;
  if(f){ const u = farbig(e.typ, i, f), q = e.elite ? 3.5 : 2; for(const [a, d] of [[-q,0],[q,0],[0,-q],[0,q]]) c.drawImage(u, x+a, y+d, w, w); }
  c.drawImage(b.n, x, y, w, w);
  if(kann(e, 'wut') && e.hp < e.max/2){ c.globalAlpha = .25+.15*Math.sin(zeit*16); c.drawImage(farbig(e.typ, i, '#ff3d1f'), x, y, w, w); c.globalAlpha = 1; }
  if(e.kalt > 0){ c.globalAlpha = .4; c.drawImage(farbig(e.typ, i, '#8fdcf0'), x, y, w, w); c.globalAlpha = 1; }
  if(wa){ c.globalAlpha = wa > WANDEL_DA ? Math.min(1, (WANDEL-wa)/(WANDEL-WANDEL_DA)) : wa/WANDEL_DA; c.drawImage(farbig(e.typ, i, '#ffffff'), x, y, w, w); c.globalAlpha = 1; }
  if(e.weiss > 0){ c.globalAlpha = .55; c.drawImage(farbig(e.typ, i, '#ffffff'), x, y, w, w); c.globalAlpha = 1; }
  c.restore();
  if(boss && e.schutz > 0){ const r = e.r*1.75+Math.sin(zeit*6)*3; for(const k of e.wachen || []) if(!k.tot){ c.strokeStyle = '#ff4a7855'; c.lineWidth = 12; c.beginPath(); c.moveTo(k.x, k.y-24); c.lineTo(e.x, e.y-e.r*.6); c.stroke(); c.strokeStyle = '#ffd0e0'; c.lineWidth = 3; c.stroke(); } glanz(e.x, e.y-e.r*.6, r*1.5, '#8fe0ff', .6); c.fillStyle = '#a8ecfa22'; c.strokeStyle = '#d8f8ff'; c.lineWidth = 4; c.beginPath(); c.arc(e.x, e.y-e.r*.6, r, 0, 7); c.fill(); c.stroke(); }
  if(boss && e.matt > 0) for(let k=0;k<4;k++){ const a = zeit*3+k*1.571; glanz(e.x+Math.cos(a)*e.r*1.1, e.y-g*.85+Math.sin(a)*14, 16, '#ffe04a', 1); }
  if(e.typ === 'schild'){ const a = e.blick, x = e.x+Math.cos(a)*e.r*.95, y = e.y-e.r*.35+Math.sin(a)*e.r*.55, b = e.block > 0; if(b) glanz(x, y, e.r*1.6, '#bfe0ff', .9); c.save(); c.translate(x, y); c.scale(Math.max(.35, Math.abs(Math.sin(a))*.6+.4), 1); form(c, new Path2D(`M0 ${-e.r*.85} L${e.r*.62} ${-e.r*.55} L${e.r*.55} ${e.r*.35} L0 ${e.r*.95} L${-e.r*.55} ${e.r*.35} L${-e.r*.62} ${-e.r*.55}Z`), b ? '#dcecff' : '#7f96b0', '#4a5c74', '#d5e4f5', 3, 3); c.fillStyle = '#f4c752'; c.beginPath(); c.arc(0, 0, e.r*.17, 0, 7); c.fill(); c.restore(); }
  if(e.elite){
    const l = e.r*2.6, o = e.y-g*1.08; for(let k=0;k<3;k++){ const a = zeit*2+k*2.094, z = (zeit*.9+k/3)%1; glanz(e.x+Math.cos(a)*e.r, e.y+e.r*.4-z*e.r*2.4, 9, f, 1-z); }
    c.fillStyle = '#0a0f0e'; c.fillRect(e.x-l/2-2, o-2, l+4, 10); c.fillStyle = '#e2503c'; c.fillRect(e.x-l/2, o, l*Math.max(0, e.hp/e.max), 6);
    c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#0a0f0e'; const t = `${GEGNER[e.typ].name}: ${e.elite.map(k => ELITEN[k].name).join(', ')}`; c.font = `700 ${sz(16)}px "Alegreya Sans",sans-serif`; const q = c.measureText(t).width/2+8, hb = innerWidth/KAM.s/2, x = q > hb ? KAM.x : klemm(e.x, KAM.x-hb+q, KAM.x+hb-q); if(Math.abs(e.x-KAM.x) < hb+40){ c.strokeText(t, x, o-8); c.fillStyle = ELITEN[e.elite[0]].f; c.fillText(t, x, o-8); }
  }
}
function ding(d){
  const s = Math.sin(zeit*2.5)*4;
  if(d.art === 'mensch') return mensch(d);
  if(d.art === 'pult'){ ellipse(d.x+6, d.y+14, 46, 20, '#0006'); c.fillStyle = '#3b2414'; c.fillRect(d.x-14, d.y-34, 28, 46); c.fillStyle = '#6b4327'; c.fillRect(d.x-14, d.y-34, 16, 46); ellipse(d.x, d.y+12, 30, 11, '#6b4327'); c.drawImage(licht, d.x-120, d.y-190+s, 240, 240); symbol('frage', d.x, d.y-68+s, 78); }
  if(d.art === 'schrein'){ const f = SCHREIN[d.k].f; glanz(d.x, d.y-40, 150+s*4, f, .8); ellipse(d.x+6, d.y+18, 42, 15, '#0007'); c.fillStyle = '#4d5f56'; c.fillRect(d.x-26, d.y-6, 52, 22); c.fillStyle = '#6d8276'; c.fillRect(d.x-26, d.y-10, 52, 8); c.fillStyle = f; c.strokeStyle = '#0a0f0e'; c.lineWidth = 4; c.beginPath(); c.moveTo(d.x, d.y-82+s); c.lineTo(d.x+17, d.y-50+s); c.lineTo(d.x, d.y-18+s); c.lineTo(d.x-17, d.y-50+s); c.closePath(); c.stroke(); c.fill(); c.fillStyle = '#ffffff88'; c.beginPath(); c.moveTo(d.x, d.y-82+s); c.lineTo(d.x-17, d.y-50+s); c.lineTo(d.x-4, d.y-50+s); c.fill(); if(abst(d, P) < 330){ c.textAlign = 'center'; c.font = `700 ${sz(17)}px "Alegreya Sans",sans-serif`; c.lineWidth = 4; c.strokeText(SCHREIN[d.k].name, d.x, d.y-98); c.fillStyle = f; c.fillText(SCHREIN[d.k].name, d.x, d.y-98); } }
  if(d.art === 'truhe'){ const x = d.x, y = d.y, voll = L.truhe?.length; ellipse(x+5, y+16, 46, 15, '#0007'); c.fillStyle = '#6b3f22'; c.beginPath(); c.roundRect(x-36, y-18, 72, 34, 5); c.fill(); c.fillStyle = '#8a5530'; c.fillRect(x-36, y-18, 72, 8); c.fillStyle = '#9c6236'; c.beginPath(); c.moveTo(x-38, y-16); c.quadraticCurveTo(x-36, y-46, x, y-46); c.quadraticCurveTo(x+36, y-46, x+38, y-16); c.closePath(); c.fill(); c.fillStyle = '#c0803f'; c.beginPath(); c.ellipse(x, y-37, 26, 5, 0, 0, 7); c.fill(); c.fillStyle = '#d9a441'; for(const q of [-26, 19]){ c.fillRect(x+q, y-41, 7, 57); } c.fillRect(x-38, y-20, 76, 5); c.fillStyle = '#ffd86a'; c.beginPath(); c.roundRect(x-8, y-25, 16, 17, 3); c.fill(); c.fillStyle = '#4a2a14'; c.beginPath(); c.arc(x, y-18, 2.6, 0, 7); c.fill(); c.fillRect(x-1.2, y-18, 2.4, 6); if(voll) glanz(x, y-30, 60, '#ffd86a', .3+.1*Math.sin(zeit*3)); }
  if(d.art === 'gong'){ const x = d.x, y = d.y, w = Math.sin(zeit*2)*2; ellipse(x+6, y+30, 56, 14, '#0007'); c.lineCap = 'round'; for(const [f, b] of [['#2e1a0c',13],['#7a4d2c',8]]){ c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.moveTo(x-46, y+28); c.lineTo(x-42, y-54); c.moveTo(x+46, y+28); c.lineTo(x+42, y-54); c.moveTo(x-58, y-54); c.quadraticCurveTo(x, y-64, x+58, y-54); c.stroke(); } c.strokeStyle = '#d8c8a0'; c.lineWidth = 2; c.beginPath(); c.moveTo(x-14, y-56); c.lineTo(x-12+w, y-36); c.moveTo(x+14, y-56); c.lineTo(x+12+w, y-36); c.stroke();
    ellipse(x+w+2, y-7, 32, 33, '#5e3c10'); ellipse(x+w, y-9, 31, 32, '#c58f34'); c.strokeStyle = '#7d5614'; c.lineWidth = 2.5; for(const r of [24, 17]){ c.beginPath(); c.ellipse(x+w, y-9, r, r+1, 0, 0, 7); c.stroke(); } ellipse(x+w, y-9, 9, 9.500, '#eec866'); c.strokeStyle = '#fff0b8'; c.lineWidth = 2.5; c.beginPath(); c.arc(x+w, y-9, 28, 3.4, 4.7); c.stroke();
    c.save(); c.translate(x+62, y+8); c.rotate(.35); c.strokeStyle = '#7a4d2c'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 20); c.lineTo(0, -22); c.stroke(); ellipse(0, -26, 9, 8, '#c23b2a'); c.restore(); c.lineCap = 'butt'; }
  if(d.art === 'treppe'){ c.fillStyle = '#0a0705'; c.fillRect(d.x-52, d.y-44, 104, 92); for(let i=0;i<5;i++){ c.fillStyle = ['#8d6546','#74523a','#5a3f2c','#40291b','#2b1c13'][i]; c.fillRect(d.x-46+i*5, d.y-40+i*17, 92-i*10, 14); } }
}
/* ---------- Karte klein ---------- */
const TYPNAME = { kampf:'Horde', elite:'Elite', mini:'Miniboss', boss:'Boss', lager:'Lager' };
const bekannt = r => r.besucht || Object.values(r.links).some(i => L.karte[i].besucht);
function kleineKarte(){
  const m = document.getElementById('mini'), g = m.getContext('2d'), k = L.karte.filter(bekannt), xs = k.map(r => r.x), ys = k.map(r => r.y), x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.max(...xs)-x0+1, ny = Math.max(...ys)-y0+1, z = Math.min(290/nx, 210/ny*1.3, 64), zh = z*.76, ox = (300-nx*z)/2, oy = (220-ny*zh)/2;
  g.clearRect(0,0,300,220);
  for(const r of k){ const x = ox+(r.x-x0)*z, y = oy+(r.y-y0)*zh; g.fillStyle = '#a9b8ad'; for(const d in r.links) if(r.besucht || L.karte[r.links[d]].besucht){ const [a, b] = RI[d]; g.fillRect(x+z/2-3+(a>0?0:a*z/2), y+zh/2-3+(b>0?0:b*zh/2), a?z/2+3:6, b?zh/2+3:6); } }
  for(const r of k){ const x = ox+(r.x-x0)*z, y = oy+(r.y-y0)*zh, hier = r.id === L.ort; g.fillStyle = hier ? '#2f7f74' : r.besucht ? '#4d5f56' : '#1d2825'; g.fillRect(x+4, y+4, z-8, zh-8); if(!hier){ g.strokeStyle = '#6d8276'; g.lineWidth = 2; g.strokeRect(x+4, y+4, z-8, zh-8); } if(ICON[r.typ].complete && (hier || !r.frei)) g.drawImage(ICON[r.typ], x+z/2-zh*.33, y+zh*.17, zh*.66, zh*.66); }
}
