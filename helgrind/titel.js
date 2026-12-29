// Startbild: das Tor Helgrind. Auf dem Bogen steht der Name in Runen, vier links und vier rechts vom Schädel.
const RUNEN = [ // je Rune eine Liste von Linienzügen, x und y von -1 bis 1
  [[-.6,-1,-.6,1],[.6,-1,.6,1],[-.6,-.35,.6,.35]], [[-.65,1,-.65,-1,0,-.3,.65,-1,.65,1]], [[-.35,1,-.35,-1,.55,-.35]], [[-.75,-1,.75,1],[.75,-1,-.75,1]],
  [[-.5,1,-.5,-1,.5,-.5,-.5,0,.6,1]], [[0,-1,0,1]], [[0,-1,0,1],[-.55,-.35,.55,.35]], [[-.75,1,-.75,-1,.75,1,.75,-1,-.75,1]]
];
let torCache = null;
const torLage = (b, h) => b > h*1.15 ? { x:b*(b > 900 ? .72 : .8), y:h*.85, s:h*.8/610 } : { x:b/2, y:h*.49, s:Math.min(h*.45/610, b/620) };
const torOeffnung = g => { g.beginPath(); g.moveTo(-150, 0); g.lineTo(-150, -320); g.arc(0, -320, 150, Math.PI, 0); g.lineTo(150, 0); g.closePath(); };
const torStein = i => ['#34423f','#3b4a46','#2f3c39','#3f4e49'][(i*7+3)%4];

// Alles, was stillsteht, wird nur einmal gemalt
function torFest(b, h){
  if(torCache?.b === b && torCache.h === h && torCache.d === DPR) return torCache.bild;
  const l = document.createElement('canvas'), g = l.getContext('2d'), o = torLage(b, h), z = zufallTor(5); l.width = b*DPR; l.height = h*DPR; g.scale(DPR, DPR);
  g.fillStyle = '#080c0d'; g.fillRect(0, 0, b, h); g.translate(o.x, o.y); g.scale(o.s, o.s);
  const li = -o.x/o.s, re = (b-o.x)/o.s, ob = -o.y/o.s;
  for(let y=0, j=0; y > ob-60; y-=58, j++) for(let x=li-z()*110; x < re; ){ const w = 80+z()*90, n = Math.max(0, 1-Math.hypot(x+w/2, y+260)/760); g.fillStyle = `rgb(${14+n*22+z()*5},${20+n*29+z()*5},${21+n*28+z()*5})`; g.beginPath(); g.roundRect(x+2, y-56, w-4, 54, 7); g.fill(); g.fillStyle = `rgba(150,190,180,${.05*n})`; g.fillRect(x+7, y-54, w-14, 4); x += w; }
  for(let i=0;i<9;i++){ const w = 500+i*74, y = i*30; g.fillStyle = `rgb(${50-i*4},${62-i*5},${59-i*5})`; g.fillRect(-w/2, y, w, 9); g.fillStyle = `rgb(${28-i*2},${36-i*3},${35-i*3})`; g.fillRect(-w/2, y+9, w, 21); }
  // Pfosten und Bogen
  g.strokeStyle = '#0a0f0e'; g.lineWidth = 5; g.lineJoin = 'round';
  for(const s of [-1, 1]){ for(let j=0;j<5;j++){ g.fillStyle = torStein(j+(s > 0 ? 2 : 0)); g.beginPath(); g.roundRect(s > 0 ? 150 : -220, -64*(j+1), 70, 64, 5); g.fill(); g.stroke(); g.fillStyle = '#ffffff12'; g.fillRect(s > 0 ? 155 : -215, -64*(j+1)+4, 60, 5); } g.fillStyle = '#46564f'; g.beginPath(); g.roundRect(s > 0 ? 140 : -232, -14, 92, 26, 5); g.fill(); g.stroke(); }
  for(let i=0;i<9;i++){ const a = Math.PI+i*Math.PI/9, e = a+Math.PI/9, r = i === 4 ? 246 : 226; g.fillStyle = i === 4 ? '#4d5f58' : torStein(i); g.beginPath(); g.arc(0, -320, r, a, e); g.arc(0, -320, 150, e, a, true); g.closePath(); g.fill(); g.stroke(); }
  for(const s of [-1, 1]) for(let i=0;i<4;i++){ const a = -Math.PI/2+s*(.42+i*.33), x = Math.cos(a)*222, y = -320+Math.sin(a)*222, q = 46-i*7; g.save(); g.translate(x, y); g.rotate(a+Math.PI/2+s*.2); g.fillStyle = '#1b2423'; g.beginPath(); g.moveTo(-13, 6); g.quadraticCurveTo(-4*s, -q*.5, s*9, -q); g.quadraticCurveTo(12, -q*.3, 13, 6); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  // Schädel mit Hörnern als Schlussstein
  g.save(); g.translate(0, -520); g.fillStyle = '#b9c2ae'; g.lineWidth = 6;
  for(const s of [-1, 1]){ g.fillStyle = '#8b937f'; g.beginPath(); g.moveTo(s*24, -26); g.bezierCurveTo(s*66, -34, s*88, -66, s*74, -108); g.bezierCurveTo(s*66, -76, s*44, -58, s*14, -46); g.closePath(); g.stroke(); g.fill(); }
  g.fillStyle = '#d4dac6'; g.beginPath(); g.moveTo(-40, -12); g.bezierCurveTo(-46, -62, 46, -62, 40, -12); g.lineTo(30, 12); g.lineTo(22, 14); g.lineTo(20, 38); g.lineTo(-20, 38); g.lineTo(-22, 14); g.lineTo(-30, 12); g.closePath(); g.stroke(); g.fill();
  g.fillStyle = '#0a0f0e'; for(const s of [-1, 1]){ g.beginPath(); g.moveTo(s*8, -6); g.lineTo(s*31, -20); g.lineTo(s*27, 2); g.lineTo(s*13, 6); g.closePath(); g.fill(); } g.beginPath(); g.moveTo(0, 4); g.lineTo(6, 16); g.lineTo(-6, 16); g.closePath(); g.fill(); for(const x of [-10, 0, 10]) g.fillRect(x-1.5, 22, 3, 16); g.restore();
  // Feuerschalen
  for(const s of [-1, 1]){ const x = s*272; g.fillStyle = '#1d2726'; g.lineWidth = 5; g.beginPath(); g.moveTo(x-9, -78); g.lineTo(x+9, -78); g.lineTo(x+22, 14); g.lineTo(x-22, 14); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#33423f'; g.beginPath(); g.moveTo(x-36, -104); g.lineTo(x+36, -104); g.quadraticCurveTo(x+26, -72, x, -72); g.quadraticCurveTo(x-26, -72, x-36, -104); g.closePath(); g.stroke(); g.fill(); }
  torCache = { b, h, d:DPR, bild:l }; return l;
}
function zufallTor(s){ return () => ((s = s*16807%2147483647)-1)/2147483646; }

function torBild(b, h){
  const t = ruhigeBilder ? 1 : zeit, o = torLage(b, h), an = .82+.1*Math.sin(t*1.7)+.05*Math.sin(t*5.3);
  c.setTransform(DPR,0,0,DPR,0,0); c.drawImage(torFest(b, h), 0, 0, b, h); c.translate(o.x, o.y); c.scale(o.s, o.s);
  // Glut hinter dem Tor
  c.save(); torOeffnung(c); c.clip(); let v = c.createRadialGradient(0, -120, 10, 0, -170, 330); v.addColorStop(0, '#fff0b8'); v.addColorStop(.2, '#ffab4e'); v.addColorStop(.5, '#e2481c'); v.addColorStop(1, '#3a0c08'); c.fillStyle = v; c.fillRect(-160, -480, 320, 490);
  c.globalAlpha = .5; for(let i=0;i<6;i++){ const q = (t*.11+i/6)%1; ellipse(Math.sin(i*2.1+t*.4)*46, -20-q*420, 34+q*40, 46+q*40, `rgba(60,10,6,${.16*(1-q)})`); } c.globalAlpha = 1;
  // Zwei Eisenflügel, einen Spalt offen
  const auf = 62+3*Math.sin(t*.8);
  for(const s of [-1, 1]){
    c.beginPath(); c.moveTo(s*152, -480); c.lineTo(s*auf, -452); c.lineTo(s*auf, 16); c.lineTo(s*152, 4); c.closePath(); v = c.createLinearGradient(s*152, 0, s*auf, 0); v.addColorStop(0, '#101817'); v.addColorStop(.8, '#2a3937'); v.addColorStop(1, '#5a3a2a'); c.fillStyle = v; c.fill();
    c.strokeStyle = '#0a0f0e'; c.lineWidth = 4; c.beginPath(); for(const x of [92, 122]){ c.moveTo(s*x, -480); c.lineTo(s*x, 10); } c.stroke();
    for(const y of [-370, -215, -60]){ c.fillStyle = '#141d1c'; c.beginPath(); c.moveTo(s*152, y); c.lineTo(s*auf, y-3); c.lineTo(s*auf, y+27); c.lineTo(s*152, y+24); c.fill(); for(const x of [78, 107, 137]){ ellipse(s*x, y+12, 5, 5, '#5b6e68'); ellipse(s*x-1, y+10, 2, 2, '#a9b8ad'); } }
    c.strokeStyle = '#8b7a4e'; c.lineWidth = 6; c.beginPath(); c.arc(s*(auf+20), -138, 14, 0, 7); c.stroke(); ellipse(s*(auf+20), -154, 6, 6, '#b89c5a');
    c.strokeStyle = '#ffb35a'; c.lineWidth = 4; c.beginPath(); c.moveTo(s*auf, -470); c.lineTo(s*auf, 16); c.stroke();
  }
  c.restore(); c.strokeStyle = '#0a0f0e'; c.lineWidth = 6; torOeffnung(c); c.stroke();
  // Lichtschein auf Stufen und Bogen
  c.save(); c.globalCompositeOperation = 'lighter'; v = c.createLinearGradient(0, 0, 0, 210); v.addColorStop(0, `rgba(255,140,60,${.6*an})`); v.addColorStop(1, 'rgba(255,80,30,0)'); c.fillStyle = v; c.beginPath(); c.moveTo(-auf, 2); c.lineTo(auf, 2); c.lineTo(230, 210); c.lineTo(-230, 210); c.fill(); c.restore(); glanz(0, -150, 420, '#ff6a2a', .32*an);
  // Runen: leuchten nacheinander auf
  RUNEN.forEach((r, i) => { const k = i < 4 ? i : i+1, a = Math.PI+(k+.5)*Math.PI/9, x = Math.cos(a)*188, y = -320+Math.sin(a)*188, w = .55+.45*Math.max(0, Math.sin(t*1.3-i*.55)); glanz(x, y, 46, '#ff7a2a', w*.8); c.save(); c.translate(x, y); c.rotate(a+Math.PI/2); c.lineCap = c.lineJoin = 'round'; for(const [f, l] of [['#0a0f0e', 10],['#ff8a3a', 5.5],['#ffe2a8', 2]]){ c.strokeStyle = f; c.lineWidth = l; c.globalAlpha = f === '#0a0f0e' ? .8 : w; c.beginPath(); for(const p of r) for(let j=0;j<p.length;j+=2) c[j ? 'lineTo' : 'moveTo'](p[j]*14, p[j+1]*19); c.stroke(); } c.restore(); });
  for(const s of [-1, 1]) glanz(s*20, -528, 26, '#ff5a1a', an);
  for(const s of [-1, 1]){ const x = s*272, f = Math.sin(t*11+s)*4; glanz(x, -130, 170, '#ff9a3a', .5*an); druck(flamme(), x, -136-f/2, 62, 96+f*2); druck(flamme(), x-15, -118, 34, 56-f*2); druck(flamme(), x+15, -118, 34, 56+f*2); }
  for(let i=0;i<34;i++){ const q = (t*(.05+i%5*.014)+i*.618)%1, x = Math.sin(i*12.9)*70+Math.sin(t*.9+i)*30+q*Math.sin(i*4.1)*240, y = 20-q*560; c.globalAlpha = Math.min(1, q*8, (1-q)*2)*.9; glanz(x, y, 12, '#ff8a3a', .8); ellipse(x, y, 2.4, 2.4, '#ffe0a0'); } c.globalAlpha = 1;
  // Der Held vor dem Spalt
  ellipse(0, 40, 46, 13, '#000a'); c.save(); c.translate(0, 46); c.scale(1.7, 1.7); maleHeld(c, 0, 0, t, false, 1, heldAus()); c.restore();
}
