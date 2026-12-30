'use strict';
// Zeichnet alle Figuren in sechs Bewegungsbildern vor und legt sie als kleine Leinwände ab. Licht kommt von links oben.
function leinwand(b, h){ const c = document.createElement('canvas'); c.width = b; c.height = h; return c; }
const hexZahl = f => { if(f.length < 6) f = '#'+[...f.slice(1, 4)].map(x => x+x).join(''); return [1,3,5].map(i => parseInt(f.slice(i, i+2), 16)); };
const misch = (a, b, k) => { const x = hexZahl(a), y = hexZahl(b); return '#'+x.map((v, i) => Math.round(v+(y[i]-v)*k).toString(16).padStart(2, '0')).join(''); };

// Form mit Farbverlauf, weicher Schattenseite, heller Kante und dunkel getöntem Umriss
function form(c, pfad, grund, schatten, licht, vx = 7, vy = 6){
  const p = typeof pfad === 'string' ? new Path2D(pfad) : pfad, v = c.createLinearGradient(18, -4, 74, 100);
  v.addColorStop(0, misch(grund, licht || '#ffffff', .4)); v.addColorStop(.45, grund); v.addColorStop(1, misch(grund, schatten, .85));
  c.save(); c.fillStyle = schatten; c.fill(p); c.clip(p);
  c.globalAlpha = .55; c.translate(-vx*.5, -vy*.5); c.fillStyle = v; c.fill(p); c.globalAlpha = 1; c.translate(-vx*.5, -vy*.5); c.fill(p); c.translate(vx, vy);
  if(licht){ c.translate(2.2, 2.2); c.strokeStyle = licht; c.lineWidth = 2.4; c.globalAlpha = .85; c.stroke(p); }
  c.restore();
  c.strokeStyle = misch(schatten, '#050807', .78); c.lineWidth = 2.8; c.lineJoin = 'round'; c.stroke(p);
}
function kreisPfad(x, y, r, ry = r){ const p = new Path2D(); p.ellipse(x, y, r, ry, 0, 0, 7); return p; }
function auge(c, x, y, r, f){ c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
// Leuchtpunkt mit Schein
function leucht(c, x, y, r, f, kern = '#ffffff'){ c.save(); c.globalCompositeOperation = 'lighter'; const v = c.createRadialGradient(x, y, 0, x, y, r*3); v.addColorStop(0, f+'cc'); v.addColorStop(.4, f+'55'); v.addColorStop(1, f+'00'); c.fillStyle = v; c.beginPath(); c.arc(x, y, r*3, 0, 7); c.fill(); c.restore(); auge(c, x, y, r, f); auge(c, x, y, r*.5, kern); }
// Böse Augen: schräge, leuchtende Schlitze
function schlitz(c, x, y, g, f, s = 1){ leucht(c, x, y, g*.55, f); c.fillStyle = f; c.beginPath(); c.moveTo(x-g*s, y-g*.75); c.lineTo(x+g*s, y+g*.15); c.quadraticCurveTo(x, y+g*.9, x-g*.8*s, y+g*.2); c.fill(); auge(c, x, y+g*.08, g*.28, '#ffffff'); }
function glied(c, punkte, dick, f, dunkel){ c.lineCap = c.lineJoin = 'round'; for(const [w, k, d] of [[dick+5, misch(dunkel, '#050807', .78), 0], [dick, dunkel, 0], [dick*.55, f, -dick*.15]]){ c.lineWidth = w; c.strokeStyle = k; c.beginPath(); punkte.forEach(([x, y], i) => i ? c.lineTo(x+d, y+d) : c.moveTo(x+d, y+d)); c.stroke(); } }
function linie(c, d, f, w, a = 1){ c.save(); c.globalAlpha = a; c.strokeStyle = f; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)); c.restore(); }
// Glühender Riss
function riss(c, d, f, w = 2.4){ c.save(); c.globalCompositeOperation = 'lighter'; linie(c, d, f, w*3.2, .3); c.restore(); linie(c, d, f, w); linie(c, d, '#fff3d0', w*.4); }
function flaeche(c, d, f, a = 1){ c.save(); c.globalAlpha = a; c.fillStyle = f; c.fill(new Path2D(d)); c.restore(); }

// Alle Figuren passen in ein Feld von 100 x 100, Füße bei y = 92. p läuft in einem Bewegungsablauf von 0 bis 1.
const MALER = {
  schleim(c, p){
    const w = Math.sin(p*6.283), h = w*5, b = -w*3;
    form(c, `M${7-b} 88 Q${3-b} ${52+h} 24 ${42+h} Q34 ${26+h} 52 ${28+h} Q72 ${26+h} 78 ${44+h} Q${97+b} ${54+h} ${93+b} 88 Q84 95 76 90 Q66 97 54 91 Q42 97 32 91 Q18 96 ${7-b} 88Z`, '#6fbf3f', '#2c6a2a', '#d6ff9a');
    c.save(); c.globalAlpha = .5; form(c, kreisPfad(52, 74+h*.4, 25, 13), '#3f8a30', '#1f5522', null, 3, 3); c.restore();
    flaeche(c, `M46 ${70+h*.4} q6 -7 13 0 q1 6 -3 7 l0 4 -7 0 0 -4 q-4 -1 -3 -7z`, '#e8f5c8', .55); auge(c, 50, 72+h*.4, 1.6, '#1f4a1c'); auge(c, 56, 72+h*.4, 1.6, '#1f4a1c');
    flaeche(c, `M20 ${54+h} Q27 ${40+h} 42 ${36+h} Q34 ${46+h} 27 ${56+h}Z`, '#f4ffd6', .85); for(const [x, y, r] of [[80,66,3.4],[74,56,2],[22,74,2.6],[30,80,1.6]]) { auge(c, x, y+h*.6, r, '#a8e86a'); auge(c, x-.8, y+h*.6-.8, r*.4, '#f4ffd6'); }
    schlitz(c, 40, 56+h, 7, '#fff27a'); schlitz(c, 65, 56+h, 7, '#fff27a', -1);
  },
  maus(c, p){
    const w = Math.sin(p*6.283), y = 44+w*26, z = 52+w*10;
    for(const s of [-1, 1]){ const X = v => 50+s*v; form(c, `M${X(6)} 50 Q${X(22)} ${y-20} ${X(48)} ${y-8} Q${X(41)} ${y+4} ${X(43)} ${y+17} Q${X(35)} ${y+9} ${X(30)} ${y+21} Q${X(24)} ${z+8} ${X(17)} ${z+20} Q${X(12)} ${z+10} ${X(4)} 66Z`, s < 0 ? '#7a3f8c' : '#693579', '#331640', s < 0 ? '#d58ae8' : null);
      linie(c, `M${X(8)} 52 Q${X(22)} ${y-12} ${X(43)} ${y+14} M${X(14)} ${(50+y)/2-5} Q${X(26)} ${y} ${X(30)} ${y+19}`, '#c987dc', 1.6, .6); }
    form(c, 'M34 40 L31 18 L45 32 L55 32 L69 18 L66 40 Q74 66 50 78 Q26 66 34 40Z', '#8d4f9f', '#401f4e', '#e2a5f2');
    flaeche(c, 'M36 34 L34 24 L42 32Z M64 34 L66 24 L58 32Z', '#ff9ec0', .8); flaeche(c, 'M42 60 Q50 72 58 60 Q50 74 42 60Z', '#f0c8ff', .4);
    schlitz(c, 42, 45, 5.5, '#ffcf3a'); schlitz(c, 58, 45, 5.5, '#ffcf3a', -1); flaeche(c, 'M41 56 Q50 60 59 56 Q56 66 50 66 Q44 66 41 56Z', '#1c0a22'); flaeche(c, 'M43 57 l2.500 7 2.500 -6z M57 57 l-2.500 7 -2.500 -6z', '#fff');
  },
  skelett(c, p){
    const w = Math.sin(p*6.283), s = w*7;
    form(c, `M34 46 Q22 66 ${20-s*.6} 88 L${28-s*.4} 82 L${32-s*.4} 90 L40 80 L62 50Z`, '#7d2430', '#3d0f18', '#c84c56');
    glied(c, [[44,74],[42+s,83],[39+s,91]], 6, '#e4e2c8', '#8f8d74'); glied(c, [[57,74],[59-s,83],[62-s,91]], 6, '#e4e2c8', '#8f8d74'); glied(c, [[36,55],[24,62+s*.5],[20,70+s*.7]], 5.500, '#e4e2c8', '#8f8d74');
    form(c, 'M37 50 L63 50 L59 77 L41 77Z', '#3a2a26', '#1c1412', null); linie(c, 'M40 55 Q50 59 60 55 M41 62 Q50 66 59 62 M42 69 Q50 73 58 69 M50 52 L50 78', '#e9e7cf', 3);
    glied(c, [[64,55],[76,60-s*.5]], 5.500, '#e4e2c8', '#8f8d74'); c.save(); c.translate(77, 60-s*.5); c.rotate(.32-w*.12); form(c, 'M-3 2 L-4 -36 L0 -46 L4 -36 L3 2Z', '#cfdfe4', '#5f7f8c', '#fff', 3, 1); linie(c, 'M0 -2 L0 -36', '#7f9aa4', 1.4); form(c, 'M-9 1 L9 1 L8 6 L-8 6Z', '#c08a34', '#6a4412', '#ffd98a', 1, 2); form(c, 'M-2.500 6 L2.500 6 L2 14 L-2 14Z', '#5a3420', '#2c170c', null, 1, 1); c.restore();
    form(c, 'M28 32 Q28 12 50 12 Q72 12 72 32 Q72 42 64 45 L62 54 L38 54 L36 45 Q28 42 28 32Z', '#efeeda', '#9a977c', '#ffffff');
    form(c, 'M26 27 Q26 5 50 5 Q74 5 74 27 L68 23 L54 21 L50 27 L46 21 L32 23Z', '#7b858c', '#363f46', '#cfdbe2'); form(c, 'M29 20 Q14 18 13 1 Q24 9 33 12Z M71 20 Q86 18 87 1 Q76 9 67 12Z', '#d9c99a', '#7a6a42', '#fff3cc', 3, 3);
    auge(c, 41, 34, 6.500, '#150d0c'); auge(c, 59, 34, 6.500, '#150d0c'); leucht(c, 42, 34, 2.800, '#ff5a2a'); leucht(c, 59, 34, 2.800, '#ff5a2a'); flaeche(c, 'M48 42 L50 37 L52 42Z', '#150d0c'); linie(c, 'M42 48 L42 53 M47 48 L47 54 M53 48 L53 54 M58 48 L58 53', '#5a5642', 2); linie(c, 'M62 26 L58 31 L64 34', '#8a866c', 1.6);
  },
  schuetze(c, p){
    const w = Math.sin(p*6.283), o = 56+w*3;
    form(c, `M50 4 Q74 14 73 42 Q88 66 ${86+w*2} 92 L76 88 L68 94 L58 88 L48 94 L38 88 L28 94 L22 88 L${14+w*2} 92 Q12 66 27 42 Q26 14 50 4Z`, '#2f5f86', '#122b44', '#8fd0f4');
    linie(c, 'M50 52 L50 90 M36 56 Q30 72 30 90 M66 56 Q72 72 70 90', '#17324c', 2.5, .8); linie(c, 'M20 78 Q50 90 80 78', '#e8b84a', 3); linie(c, 'M20 78 Q50 90 80 78', '#fff0b8', 1);
    form(c, 'M50 12 Q68 20 66 42 Q50 56 34 42 Q32 20 50 12Z', '#0a1420', '#04080e', null); linie(c, 'M50 12 Q68 20 66 42 M50 12 Q32 20 34 42', '#e8b84a', 2.4);
    schlitz(c, 43, 34, 5, '#6af0ff'); schlitz(c, 58, 34, 5, '#6af0ff', -1); form(c, kreisPfad(50, 54, 5), '#e8b84a', '#7d5410', '#fff0b8', 2, 2); auge(c, 50, 54, 2, '#6af0ff');
    form(c, `M30 56 Q36 ${o+10} 47 ${o+12} L46 ${o+18} Q32 ${o+20} 24 68Z M70 56 Q64 ${o+10} 55 ${o+12} L56 ${o+18} Q70 ${o+20} 76 68Z`, '#3a6f98', '#17324c', '#8fd0f4', 3, 3);
    leucht(c, 51, o+10, 7.5+w, '#4adcff'); c.save(); c.translate(51, o+10); c.rotate(p*2.094); linie(c, 'M0 -13 L11 6.500 L-11 6.500Z', '#b8f6ff', 1.6, .9); c.restore();
  },
  brocken(c, p){
    const w = Math.sin(p*6.283)*4;
    form(c, `M32 78 L46 78 L46 93 L28 93Z M54 78 L68 78 L72 93 L54 93Z`, '#6a6f74', '#2f3438', '#aab4ba', 4, 4);
    for(const s of [-1, 1]){ const X = v => 50+s*v, y = s*w; form(c, `M${X(26)} ${36+y*.3} L${X(43)} ${40+y*.5} L${X(45)} ${58+y} L${X(33)} ${60+y}Z`, '#7b8388', '#363c41', s < 0 ? '#c4d0d6' : null, 4, 4); form(c, `M${X(29)} ${60+y} L${X(47)} ${58+y} L${X(50)} ${74+y} L${X(41)} ${84+y} L${X(29)} ${78+y}Z`, '#8b9499', '#3d444a', s < 0 ? '#d4e0e6' : null, 5, 5); riss(c, `M${X(33)} ${68+y} L${X(39)} ${72+y} L${X(43)} ${67+y}`, '#ff8a2a', 2); }
    form(c, 'M22 34 L34 26 L66 26 L78 34 L82 58 L70 82 L30 82 L18 58Z', '#868f94', '#383f45', '#d0dce2'); form(c, 'M34 28 L38 10 L52 5 L64 11 L67 28 L58 38 L42 38Z', '#959ea3', '#444c52', '#e0eaee', 5, 5);
    linie(c, 'M24 44 L38 50 L34 62 M76 46 L66 52', '#3d444a', 2.4, .8); riss(c, 'M50 46 L42 56 L50 64 L58 56Z M50 64 L50 76 M42 56 L32 58 M58 56 L69 60', '#ff8a2a', 2.6);
    leucht(c, 50, 55, 4, '#ffb03a'); schlitz(c, 44, 24, 5, '#ffb03a'); schlitz(c, 58, 24, 5, '#ffb03a', -1); flaeche(c, 'M36 13 Q42 3 54 4 Q48 8 46 13 Q40 11 36 13Z M20 38 Q28 26 38 27 Q30 32 28 40Z', '#5f9a44'); flaeche(c, 'M38 11 Q44 5 51 5 Q45 8 44 11Z', '#a4dc74');
  },
  zuender(c, p){
    const w = Math.sin(p*6.283), y = Math.abs(w)*-3;
    glied(c, [[40,82],[36+w*5,90]], 6, '#c86a3a', '#5a2210'); glied(c, [[60,82],[64+w*5,90]], 6, '#c86a3a', '#5a2210');
    c.save(); c.translate(0, y); form(c, kreisPfad(50, 57, 31, 30), '#5a2f34', '#1e0e12', '#c98088'); form(c, 'M40 31 L43 20 L57 20 L60 31 Q50 35 40 31Z', '#6e6a68', '#2b2827', '#c4bdb8', 3, 3);
    riss(c, 'M22 62 L32 66 L30 76 L40 82 M78 50 L69 55 L73 66 L66 74 M60 32 L58 40 L66 44', '#ff6a1f', 2.4); for(const [x, z] of [[27,46],[73,40],[50,86]]) { auge(c, x, z, 2.6, '#1a0c0e'); auge(c, x-.6, z-.6, 1.3, '#d8a0a4'); }
    linie(c, 'M50 20 Q52 6 66 9', '#3a2a18', 6); linie(c, 'M50 20 Q52 6 66 9', '#e2c98c', 3); leucht(c, 68, 9, 5+w*1.5, '#ffb02a'); for(let i=0;i<4;i++){ const a = p*6.283+i*1.571; linie(c, `M${68+Math.cos(a)*8} ${9+Math.sin(a)*8} L${68+Math.cos(a)*12} ${9+Math.sin(a)*12}`, '#ffe08a', 2); }
    schlitz(c, 39, 53, 7.5, '#ffd23a'); schlitz(c, 63, 53, 7.5, '#ffd23a', -1); flaeche(c, 'M34 68 L40 65 L45 69 L51 65 L57 69 L62 65 L68 68 Q51 84 34 68Z', '#12060a'); flaeche(c, 'M40 69 l3 5 3 -5z M52 69 l3 5 3 -5z M46 76 l3 -5 3 5z', '#ffe9c0'); flaeche(c, 'M30 42 Q34 32 44 31 Q36 38 33 46Z', '#ffd9dc', .7); c.restore();
  },
  schild(c, p){
    const w = Math.sin(p*6.283), s = w*5;
    glied(c, [[42,76],[39+s,90]], 9, '#7d93b4', '#2a3850'); glied(c, [[58,76],[61-s,90]], 9, '#7d93b4', '#2a3850'); form(c, `M30 44 Q18 66 ${18-s} 86 L30 82 L70 82 L${82-s} 86 Q82 66 70 44Z`, '#3b2a6a', '#190f36', '#8d78d0');
    form(c, 'M32 46 Q50 38 68 46 L66 70 L58 82 L42 82 L34 70Z', '#6f86aa', '#273450', '#cfe2ff'); linie(c, 'M50 44 L50 80 M36 60 Q50 66 64 60', '#2a3850', 2); form(c, 'M44 52 L50 47 L56 52 L50 64Z', '#f0c04a', '#8a5a10', '#fff2b8', 2, 2);
    for(const s2 of [-1, 1]) form(c, `M${50+s2*14} 44 Q${50+s2*20} 34 ${50+s2*32} 40 L${50+s2*36} 34 L${50+s2*35} 54 Q${50+s2*24} 58 ${50+s2*15} 54Z`, '#8299bd', '#2f3f60', s2 < 0 ? '#e2f0ff' : null, 4, 4);
    form(c, 'M48 8 Q50 -10 74 -4 Q86 2 84 16 Q74 6 58 12Z', '#d8323a', '#6a1018', '#ff9a90', 3, 3); form(c, 'M32 34 Q31 7 50 7 Q69 7 68 34 L62 45 L50 50 L38 45Z', '#8ea6ca', '#33456a', '#eef7ff');
    flaeche(c, 'M35 26 L48 29 L48 34 L36 32Z M65 26 L52 29 L52 34 L64 32Z M48.500 34 L51.500 34 L51 46 L49 46Z', '#070b12'); leucht(c, 42, 30, 2.3, '#ff7a3a'); leucht(c, 58, 30, 2.3, '#ff7a3a'); linie(c, 'M50 8 L50 27', '#e2f0ff', 2.5, .8);
  },
  spinne(c, p){
    for(let i=0;i<4;i++) for(const d of [-1, 1]){ const z = Math.sin(p*6.283+i*1.571+(d > 0 ? 3.142 : 0))*5; glied(c, [[50+d*14, 58+i*3], [50+d*(32+i*2), 34+i*12+z], [50+d*(44+i), 62+i*10+z*.6]], 3.6, '#8f6fb4', '#3a2454'); }
    form(c, kreisPfad(50, 46, 27, 25), '#5b3a7c', '#22103a', '#c49aec'); form(c, 'M50 26 L58 40 L53 46 L59 58 L50 66 L41 58 L47 46 L42 40Z', '#ff4a4a', '#8a1220', '#ffb0a0', 3, 3); linie(c, 'M28 36 L24 31 M33 28 L30 22 M67 28 L70 22 M72 36 L76 31 M26 50 L20 50 M74 50 L80 50', '#a884cc', 2);
    form(c, kreisPfad(50, 74, 17, 13), '#74509a', '#2e1848', '#d8b4f8'); for(const [x, y, r] of [[43,73,3.8],[57,73,3.8],[47,66,2.2],[53,66,2.2],[37,70,1.8],[63,70,1.8]]) leucht(c, x, y, r, '#ff5a5a');
    form(c, 'M44 82 Q41 90 46 95 Q48 88 48 83Z M56 82 Q59 90 54 95 Q52 88 52 83Z', '#f0e6c8', '#8a7a50', null, 2, 2); auge(c, 46, 95, 1.6, '#8aff5a'); auge(c, 54, 95, 1.6, '#8aff5a');
  },
  springer(c, p){
    const h = Math.sin(p*6.283)*3+2;
    for(const s of [-1, 1]){ const X = v => 50+s*v; form(c, `M${X(44)} 91 Q${X(52)} ${60+h} ${X(30)} ${54+h} L${X(16)} 90Z`, '#a05a1c', '#4a240a', s < 0 ? '#f0a85a' : null); form(c, `M${X(46)} 92 L${X(40)} 85 L${X(22)} 87 L${X(18)} 93Z`, '#c87a2a', '#5a2e0c', null, 3, 3); }
    form(c, `M38 ${40+h} L42 ${22+h} L47 ${36+h} L50 ${17+h} L54 ${36+h} L59 ${22+h} L62 ${40+h}Z`, '#e8dcb0', '#84744a', '#fff8dc', 3, 3);
    form(c, `M16 ${70+h} Q15 ${39+h} 50 ${36+h} Q85 ${39+h} 84 ${70+h} Q76 93 50 93 Q24 93 16 ${70+h}Z`, '#d98a2c', '#6e3a0c', '#ffd98a'); form(c, `M30 ${76+h} Q50 ${66+h} 70 ${76+h} Q66 92 50 92 Q34 92 30 ${76+h}Z`, '#f4d89a', '#b08040', null, 3, 3);
    for(const [x, y, r] of [[26,60,3],[33,51,2.2],[74,62,3.2],[68,50,2],[50,48,2.4]]){ auge(c, x, y+h, r, '#8a4a10'); auge(c, x-.7, y+h-.7, r*.55, '#ffcf7a'); }
    for(const s of [-1, 1]){ const x = 50+s*18; form(c, kreisPfad(x, 41+h, 11), '#c87a24', '#5e300a', '#ffd08a', 3, 3); auge(c, x, 41+h, 7.5, '#fff0a0'); leucht(c, x, 41+h, 4, '#ffb01a', '#ffe9a0'); c.fillStyle = '#1c0c02'; c.beginPath(); c.ellipse(x, 41+h, 5.5, 1.8, s*.25, 0, 7); c.fill(); }
    flaeche(c, `M24 ${66+h} Q50 ${80+h} 76 ${66+h} Q50 ${88+h} 24 ${66+h}Z`, '#3a1204'); flaeche(c, `M34 ${71+h} l3 6 3 -4z M66 ${71+h} l-3 6 -3 -4z`, '#fff6d8');
  },
  heiler(c, p){
    const w = Math.sin(p*6.283);
    form(c, 'M83 94 L79 94 L81 26 L87 26Z', '#8a5a30', '#3e2410', '#d8a468', 2, 2); form(c, 'M84 28 Q72 22 76 8 Q79 17 85 18 Q91 17 94 8 Q98 22 84 28Z', '#c8a468', '#6a4a1c', '#fff0c0', 2, 2); leucht(c, 85, 12+w, 6.5+w, '#4affa0');
    form(c, `M50 10 Q74 20 73 48 Q88 70 ${84+w*2} 93 L74 87 L66 94 L57 88 L49 94 L40 88 L32 94 L25 88 L${15+w*2} 93 Q12 70 27 48 Q26 20 50 10Z`, '#2f7a4c', '#0f3320', '#8af0b0');
    for(const [x, y, a] of [[30,62,.5],[40,70,.2],[60,70,-.2],[70,62,-.5],[50,76,0]]){ c.save(); c.translate(x, y); c.rotate(a); form(c, 'M0 -8 Q7 0 0 10 Q-7 0 0 -8Z', '#5cb04a', '#22581c', '#c8ff9a', 2, 2); c.restore(); }
    linie(c, 'M34 22 Q20 16 18 2 M25 13 Q16 14 10 8 M66 22 Q80 16 82 2 M75 13 Q84 14 90 8', '#3a2c14', 6.5); linie(c, 'M34 22 Q20 16 18 2 M25 13 Q16 14 10 8 M66 22 Q80 16 82 2 M75 13 Q84 14 90 8', '#e0cc94', 3.4);
    form(c, 'M33 24 Q50 12 67 24 L63 48 L50 62 L37 48Z', '#efe4c0', '#9c8450', '#ffffff'); auge(c, 42, 35, 5.5, '#0c1a10'); auge(c, 58, 35, 5.5, '#0c1a10'); leucht(c, 42, 35, 2.6, '#5affa0'); leucht(c, 58, 35, 2.6, '#5affa0'); linie(c, 'M36 44 L45 47 M64 44 L55 47 M50 18 L50 28', '#d8323a', 3); linie(c, 'M46 53 L54 53 M47.500 57 L52.500 57', '#6a5628', 1.6);
  },
  rufer(c, p){
    const w = Math.sin(p*6.283), y = w*2.5; c.save(); c.translate(0, y-2);
    form(c, `M50 2 Q80 14 76 46 Q94 72 ${90+w*3} 92 L78 82 L${70+w*2} 95 L60 83 L${50+w*2} 97 L40 83 L${30+w*2} 95 L22 82 L${10+w*3} 92 Q6 72 24 46 Q20 14 50 2Z`, '#4a2470', '#170828', '#b878ec');
    linie(c, 'M50 50 L50 88 M34 54 Q26 70 24 84 M66 54 Q74 70 76 84', '#1c0a30', 2.4, .8); form(c, 'M50 9 Q71 18 69 40 Q50 56 31 40 Q29 18 50 9Z', '#12061e', '#07020c', null);
    form(c, 'M35 32 Q35 17 50 17 Q65 17 65 32 Q65 41 59 43 L57 50 L43 50 L41 43 Q35 41 35 32Z', '#e8e2d0', '#8d8468', '#ffffff', 4, 4); auge(c, 43.500, 32, 5, '#12061e'); auge(c, 56.500, 32, 5, '#12061e'); leucht(c, 43.500, 32, 2.6, '#c46aff'); leucht(c, 56.500, 32, 2.6, '#c46aff'); flaeche(c, 'M48.500 40 L50 36 L51.500 40Z', '#12061e'); linie(c, 'M46 45 L46 50 M50 45 L50 50 M54 45 L54 50', '#5a5238', 1.8); form(c, 'M39 20 L41 9 L46 15 L50 6 L54 15 L59 9 L61 20 Q50 15 39 20Z', '#caa64a', '#6a4c10', '#fff0b0', 2, 2);
    for(const s of [-1, 1]){ const x = 50+s*35, z = 58+s*w*3; glied(c, [[50+s*24,58],[x, z+6]], 4, '#e8e2d0', '#8d8468'); linie(c, `M${x} ${z+5} l${s*6} -4 M${x} ${z+5} l${s*2} -8 M${x} ${z+5} l${-s*4} -6`, '#e8e2d0', 2.4); leucht(c, x+s*2, z-7, 5.5+w*s, '#b04aff'); flaeche(c, `M${x-3} ${z-6} Q${x} ${z-22-w*3} ${x+s*3} ${z-26} Q${x+7} ${z-14} ${x+5} ${z-5}Z`, '#d89aff', .7); } c.restore();
  },
  kaefer(c, p){ const w = Math.sin(p*12.566)*4; for(let i=0;i<3;i++) for(const d of [-1, 1]) glied(c, [[50+d*20, 58+i*9], [50+d*38, 50+i*12+w*(i%2 ? 1 : -1)], [50+d*46, 62+i*12+w*(i%2 ? 1 : -1)]], 4, '#5a7a8a', '#1a2a34'); form(c, kreisPfad(50, 34, 16, 13), '#3f5a6a', '#141f28', '#a8d0e0'); linie(c, 'M42 24 Q34 10 24 14 M58 24 Q66 10 76 14', '#6a8a9a', 3.4); form(c, kreisPfad(50, 64, 30, 28), '#2f8a9c', '#0c2c3a', '#8af4ff'); linie(c, 'M50 38 L50 91', '#0a222c', 3.4); for(const [x, y, r] of [[36,56,5],[64,56,5],[33,72,4],[67,72,4]]) leucht(c, x, y, r, '#ffc04a'); schlitz(c, 43, 33, 5, '#ff5a4a'); schlitz(c, 57, 33, 5, '#ff5a4a', -1); },
  stier(c, p){ const w = Math.sin(p*6.283), s = w*6;
    glied(c, [[30,72],[27+s,90]], 8, '#6a3c2a', '#28120c'); glied(c, [[70,72],[73-s,90]], 8, '#6a3c2a', '#28120c'); form(c, `M14 60 Q12 30 42 26 L62 26 Q90 32 86 62 Q80 84 50 84 Q20 84 14 60Z`, '#8a4a34', '#34140e', '#e8a080'); form(c, `M24 34 L30 ${16+w} L38 28 L46 ${11+w} L52 27 L60 ${13+w} L66 30 L74 ${20+w} L76 38 Q50 26 24 34Z`, '#3a1c18', '#160806', '#8a5448', 3, 3);
    form(c, 'M30 46 Q50 36 70 46 L66 70 L58 84 L42 84 L34 70Z', '#a05a3e', '#42190e', '#ffc09a'); for(const d of [-1, 1]) form(c, `M${50+d*18} 48 Q${50+d*40} 50 ${50+d*46} 24 Q${50+d*52} 58 ${50+d*22} 60Z`, '#f0e2bc', '#8a744a', d < 0 ? '#ffffff' : null, 4, 4); form(c, 'M40 70 L60 70 L62 82 Q50 90 38 82Z', '#d89878', '#7a3c28', null, 3, 3); auge(c, 45, 77, 2.4, '#2a0c08'); auge(c, 55, 77, 2.4, '#2a0c08'); linie(c, 'M44 82 a6 5 0 1 0 12 0', '#f4c752', 2.6); schlitz(c, 42, 57, 6, '#ff4a2a'); schlitz(c, 58, 57, 6, '#ff4a2a', -1); riss(c, 'M50 40 L46 48 L53 54 L50 62', '#ff6a2a', 2); },
  oger(c, p){ const w = Math.sin(p*6.283), y = w*2, s = w*4;
    glied(c, [[38,76],[35+s,91]], 12, '#6f8a52', '#28381c'); glied(c, [[62,76],[65-s,91]], 12, '#6f8a52', '#28381c'); c.save(); c.translate(86, 60+y); c.rotate(.25+w*.08); form(c, 'M-4 14 L-9 -38 Q-8 -52 2 -52 Q13 -50 11 -38 L4 14Z', '#7a5232', '#2e1a0c', '#c89a68', 4, 3); for(const [a, b] of [[-9,-40],[11,-34],[-7,-26],[9,-46]]) form(c, `M${a} ${b-4} L${a+(a < 0 ? -9 : 9)} ${b} L${a} ${b+4}Z`, '#d8dcd0', '#6a7068', null, 1, 1); c.restore();
    form(c, `M16 54 Q14 28 50 26 Q86 28 84 54 Q88 84 50 86 Q12 84 16 54Z`, '#7f9c5c', '#2e4020', '#d4f0a0'); form(c, 'M30 56 Q50 48 70 56 Q74 80 50 84 Q26 80 30 56Z', '#a8bc80', '#5e7440', null, 3, 3); auge(c, 50, 70, 2, '#4a5c30'); form(c, 'M22 74 Q50 88 78 74 L80 86 L68 92 L60 85 L50 94 L40 85 L32 92 L20 86Z', '#8a4a2c', '#38180a', '#d8946a', 3, 3); linie(c, 'M22 42 L76 74', '#5a3018', 6); linie(c, 'M22 42 L76 74', '#a8683c', 3); form(c, kreisPfad(50, 58, 6), '#e8e2cc', '#8a826a', '#fff', 2, 2); auge(c, 48, 58, 1.4, '#1a1410'); auge(c, 52, 58, 1.4, '#1a1410');
    glied(c, [[20,46],[10,60+y],[12,72+y]], 11, '#7f9c5c', '#2e4020'); glied(c, [[80,46],[90,56+y],[84,66+y]], 11, '#7f9c5c', '#2e4020');
    form(c, 'M32 24 Q32 6 50 6 Q68 6 68 24 Q70 40 50 42 Q30 40 32 24Z', '#8aaa64', '#344a24', '#dcf8a8', 5, 5); form(c, 'M32 20 L20 14 L30 30Z M68 20 L80 14 L70 30Z', '#8aaa64', '#344a24', null, 2, 2); schlitz(c, 43, 21, 5, '#ffd23a'); schlitz(c, 57, 21, 5, '#ffd23a', -1); flaeche(c, 'M38 31 Q50 28 62 31 Q60 39 50 39 Q40 39 38 31Z', '#1a200e'); form(c, 'M40 37 L41 25 L46 36Z M60 37 L59 25 L54 36Z', '#f8f0d4', '#a89868', null, 1, 1); },
  gallert(c, p){ const w = Math.sin(p*6.283), h = w*4, b = -w*3;
    c.save(); c.globalAlpha = .86; form(c, `M${10-b} ${28+h} Q50 ${16+h} ${90+b} ${28+h} Q${98+b} 60 ${93+b} 90 Q50 98 ${7-b} 90 Q${2-b} 60 ${10-b} ${28+h}Z`, '#3fb8a8', '#0e4a52', '#c8fff0'); c.restore();
    c.save(); c.globalAlpha = .7; form(c, `M30 ${62+h*.5} Q30 ${48+h*.5} 42 ${48+h*.5} Q54 ${48+h*.5} 54 ${62+h*.5} L49 ${68+h*.5} L35 ${68+h*.5}Z`, '#f0ecd4', '#8a8464', null, 2, 2); auge(c, 38, 60+h*.5, 3, '#0e3238'); auge(c, 47, 60+h*.5, 3, '#0e3238'); c.translate(70, 66+h*.4); c.rotate(.6); form(c, 'M-2.500 10 L-2.500 -16 L0 -21 L2.500 -16 L2.500 10Z', '#d8e4e8', '#6a7c84', null, 1, 1); form(c, 'M-8 9 L8 9 L8 13 L-8 13Z', '#d8a43a', '#6a4a10', null, 1, 1); c.restore();
    for(const [x, y, r] of [[24,42,4],[78,44,3],[62,80,4.500],[22,78,3],[56,34,2.500]]){ auge(c, x, y+h*.6, r, '#8af0dc88'); auge(c, x-1, y+h*.6-1, r*.4, '#ffffff'); } flaeche(c, `M16 ${50+h} Q15 ${34+h} 34 ${29+h} Q24 ${38+h} 23 ${50+h}Z`, '#ffffff', .75); schlitz(c, 40, 42+h, 7, '#f4ff8a'); schlitz(c, 62, 42+h, 7, '#f4ff8a', -1); },
  pilz(c, p){ const w = Math.sin(p*6.283), y = w*2;
    form(c, 'M34 52 L66 52 Q64 76 72 91 Q50 97 28 91 Q36 76 34 52Z', '#d8c8a4', '#6e5c3c', '#fff6dc'); linie(c, 'M42 60 L40 86 M58 60 L60 86', '#a08c64', 1.8, .7); form(c, `M4 ${54+y} Q2 ${12+y} 50 ${8+y} Q98 ${12+y} 96 ${54+y} Q72 ${64+y} 50 ${62+y} Q28 ${64+y} 4 ${54+y}Z`, '#a83a8c', '#3e0e3c', '#ff9ae0'); flaeche(c, `M10 ${55+y} Q50 ${66+y} 90 ${55+y} Q72 ${64+y} 50 ${62+y} Q28 ${64+y} 10 ${55+y}Z`, '#f0c8a0', .8); for(const [x, z, r] of [[28,32,7],[52,20,6],[74,36,8],[50,44,5],[16,46,4]]) leucht(c, x, z+y, r*.7, '#c8ff5a');
    schlitz(c, 42, 68, 5, '#c8ff5a'); schlitz(c, 58, 68, 5, '#c8ff5a', -1); flaeche(c, 'M42 78 Q50 74 58 78 Q56 86 50 86 Q44 86 42 78Z', '#2e1a14'); for(let i=0;i<4;i++){ const q = (p+i/4)%1; c.globalAlpha = 1-q; auge(c, 14+i*24, 10-q*14+y, 2.4, '#c8ff5a'); } c.globalAlpha = 1; },
  spaeher(c, p){ const w = Math.sin(p*6.283), y = w*3-6;
    for(let i=0;i<5;i++) linie(c, `M${30+i*10} ${74+y} Q${26+i*10+w*6} ${86+y} ${32+i*10-w*7} ${98+y}`, '#4a1c34', 6.5); for(let i=0;i<5;i++) linie(c, `M${30+i*10} ${74+y} Q${26+i*10+w*6} ${86+y} ${32+i*10-w*7} ${98+y}`, '#c04a70', 3.2); for(const [x, a] of [[24,-8],[40,-3],[60,3],[76,8]]){ linie(c, `M${x} ${26+y} Q${x+a} ${16+y} ${x+a*1.3+w*2} ${8+y}`, '#4a1c34', 6); linie(c, `M${x} ${26+y} Q${x+a} ${16+y} ${x+a*1.3+w*2} ${8+y}`, '#c04a70', 3); leucht(c, x+a*1.3+w*2, 7+y, 3, '#ffd24a'); }
    form(c, kreisPfad(50, 50+y, 34, 32), '#b03a62', '#3c0c24', '#ff9ab4'); form(c, kreisPfad(50, 50+y, 24, 23), '#f8eee0', '#b89a90', '#ffffff', 4, 4); linie(c, `M28 ${46+y} l7 2 3 -3 M72 ${52+y} l-7 1 -3 4 M34 ${64+y} l6 -4 M66 ${36+y} l-6 4`, '#e0405a', 1.6, .8); leucht(c, 51, 51+y, 12, '#ff9a2a', '#ff9a2a'); auge(c, 51, 51+y, 11, '#ffb02a'); auge(c, 51, 51+y, 7, '#c03a0c'); c.fillStyle = '#180404'; c.beginPath(); c.ellipse(51, 51+y, 2.8, 7.5, 0, 0, 7); c.fill(); auge(c, 46, 45+y, 3, '#ffffff'); flaeche(c, `M18 ${44+y} Q50 ${14+y} 82 ${44+y} Q50 ${27+y} 18 ${44+y}Z`, '#7a2044'); },
  moerser(c, p){ const w = Math.sin(p*6.283), y = Math.abs(w)*-2;
    glied(c, [[40,78],[38+w*4,91]], 7, '#7aa844', '#2a4214'); glied(c, [[58,78],[60-w*4,91]], 7, '#7aa844', '#2a4214'); c.save(); c.translate(0, y); c.save(); c.translate(56, 44); c.rotate(.75); form(c, 'M-13 24 L-11 -30 L11 -30 L13 24 Q0 32 -13 24Z', '#5c646c', '#1c2228', '#b8c8d4'); form(c, 'M-14 -36 L14 -36 L14 -28 L-14 -28Z', '#d8a03a', '#6a4408', '#ffe8a0', 2, 2); form(c, 'M-13 0 L13 0 L13 6 L-13 6Z', '#d8a03a', '#6a4408', null, 1, 1); leucht(c, 0, -34, 4+w, '#ff7a2a'); c.restore();
    form(c, 'M28 52 Q44 44 62 52 L60 82 L32 82Z', '#7a4a2a', '#301a0a', '#c8906a'); linie(c, 'M30 54 L58 80', '#d8a03a', 3.5); form(c, 'M22 34 Q22 16 40 16 Q58 16 58 34 Q58 50 40 52 Q22 50 22 34Z', '#8abc4c', '#36561a', '#dcffa0'); form(c, 'M24 32 L4 22 L22 44Z M56 32 L70 20 L58 42Z', '#8abc4c', '#36561a', '#dcffa0', 3, 3); form(c, 'M20 28 Q24 10 42 10 Q60 12 60 26 L52 24 L28 26Z', '#8a5230', '#3a1c0c', '#d89a70', 3, 3); form(c, kreisPfad(33, 34, 7), '#c8a04a', '#6a4c10', null, 2, 2); leucht(c, 33, 34, 4, '#ff8a3a'); schlitz(c, 49, 35, 4.5, '#ffe04a', -1); flaeche(c, 'M32 43 Q42 48 52 42 Q46 50 38 49Z', '#1e2c0a'); c.restore(); },
  stachler(c, p){ const w = Math.sin(p*6.283), y = Math.abs(w)*-2;
    for(const [r, f, g] of [[46,'#6a4a34','#241408'],[39,'#a87a50','#4a2c14']]){ let d = ''; for(let i=0;i<=22;i++){ const a = 2.75+i*.2708, q = i%2 ? r-16 : r+w; d += `${i ? 'L' : 'M'}${(50+Math.cos(a)*q).toFixed(1)} ${(58+y+Math.sin(a)*q*.95).toFixed(1)} `; } form(c, d+'Z', f, g, '#f0c898'); }
    glied(c, [[36,82],[33+w*4,91]], 6, '#c89468', '#5a3418'); glied(c, [[64,82],[67+w*4,91]], 6, '#c89468', '#5a3418'); form(c, `M26 ${66+y} Q28 ${46+y} 50 ${46+y} Q72 ${46+y} 74 ${66+y} Q70 ${86+y} 50 ${86+y} Q30 ${86+y} 26 ${66+y}Z`, '#e0b484', '#7a5028', '#fff0d0'); schlitz(c, 40, 63+y, 6, '#ff6a2a'); schlitz(c, 60, 63+y, 6, '#ff6a2a', -1); form(c, kreisPfad(50, 72+y, 5, 4), '#3a2018', '#140806', '#9a7a6a', 1, 1); linie(c, `M42 ${79+y} L46 ${77+y} L50 ${80+y} L54 ${77+y} L58 ${79+y}`, '#4a2a14', 2); },
  phantom(c, p){ const w = Math.sin(p*6.283), y = w*3; c.save(); c.translate(0, y); c.globalAlpha = .9;
    form(c, `M50 4 Q78 8 76 40 Q92 54 ${88+w*5} 78 L76 70 Q78 86 ${64+w*6} 96 Q60 84 50 82 Q44 92 ${30+w*6} 96 Q32 82 26 72 L${12+w*5} 80 Q10 54 24 40 Q22 8 50 4Z`, '#3a3a78', '#0c0c2c', '#a8a8ff'); c.globalAlpha = 1; form(c, 'M34 30 Q34 14 50 14 Q66 14 66 30 Q64 48 50 52 Q36 48 34 30Z', '#0c0a20', '#04030c', null); schlitz(c, 42, 30, 7, '#8af4ff'); schlitz(c, 58, 30, 7, '#8af4ff', -1); linie(c, 'M42 42 L46 40 L50 43 L54 40 L58 42', '#8af4ff', 1.8);
    for(const d of [-1, 1]){ c.save(); c.translate(50+d*36, 60-w*3*d); c.rotate(d*(.5+w*.15)); form(c, 'M-3 8 L-4 -14 Q0 -34 14 -36 Q4 -24 5 8Z', '#c8d8ff', '#4a5a9a', '#ffffff', 2, 1); c.restore(); } linie(c, 'M38 56 Q50 62 62 56 M36 64 Q50 72 64 64', '#7a7ad8', 2, .7); c.restore(); },
  wurm(c, p){ const w = Math.sin(p*6.283), s = w*4;
    form(c, 'M12 92 Q22 78 36 82 Q50 76 64 82 Q80 78 88 92 Q50 99 12 92Z', '#7a5836', '#2e1c0c', '#c89a68', 3, 3); for(let i=0;i<4;i++) form(c, `M${34-i+s*i*.3} ${84-i*13} Q${50+s*i*.3} ${90-i*13} ${66+i+s*i*.3} ${84-i*13} L${68+i+s*i*.4} ${66-i*13} Q${50+s*i*.4} ${74-i*13} ${32-i+s*i*.4} ${66-i*13}Z`, i%2 ? '#b86a5a' : '#c87a66', '#4e1e1a', '#ffc0a8', 5, 4);
    const x = s*1.4; form(c, `M${22+x} 26 Q${22+x} 2 ${50+x} 2 Q${78+x} 2 ${78+x} 26 Q${76+x} 44 ${50+x} 46 Q${24+x} 44 ${22+x} 26Z`, '#d08470', '#5a221c', '#ffd0b8'); auge(c, 50+x, 25, 17, '#3a0c10'); leucht(c, 50+x, 27, 6, '#a8f04a', '#e8ffb0'); for(let i=0;i<10;i++){ const a = i*.628+p; c.save(); c.translate(50+x+Math.cos(a)*17, 25+Math.sin(a)*17); c.rotate(a+1.571); form(c, 'M-3.500 0 L0 10 L3.500 0Z', '#fff4d8', '#a08a5a', null, .5, .5); c.restore(); } },
  trommler(c, p){ const w = Math.sin(p*12.566)*7;
    glied(c, [[38,78],[36,91]], 9, '#8a5a3a', '#341c0e'); glied(c, [[62,78],[64,91]], 9, '#8a5a3a', '#341c0e'); form(c, 'M22 44 Q50 32 78 44 L74 82 L26 82Z', '#8a5a3a', '#341c0e', '#e0a478'); form(c, 'M30 28 Q30 10 50 10 Q70 10 70 28 Q70 44 50 46 Q30 44 30 28Z', '#a06a44', '#42220e', '#f0ba8c'); form(c, 'M30 22 Q8 22 8 2 Q20 14 34 13Z M70 22 Q92 22 92 2 Q80 14 66 13Z', '#f0e0b4', '#8a7444', '#fffbe8', 3, 3); linie(c, 'M36 34 L46 31 M64 34 L54 31 M50 16 L50 26', '#ff6a2a', 3); schlitz(c, 42, 28, 5, '#ffb02a'); schlitz(c, 58, 28, 5, '#ffb02a', -1); flaeche(c, 'M42 38 L58 38 L55 43 L45 43Z', '#1e0c06');
    form(c, 'M20 58 L80 58 L74 88 L26 88Z', '#a82e24', '#3e0a08', '#ff9a80'); linie(c, 'M22 60 L34 86 L46 60 L58 86 L70 60 L78 80', '#f4c04a', 2.6); form(c, kreisPfad(50, 58, 31, 9), '#f0dcb4', '#a88a58', '#fff', 2, 2); leucht(c, 50, 58, 4, '#ff8a2a'); glied(c, [[20,48],[12,36+w],[34,54+w*.4]], 5, '#a06a44', '#42220e'); glied(c, [[80,48],[88,36-w],[66,54-w*.4]], 5, '#a06a44', '#42220e'); auge(c, 35, 54+w*.4, 5, '#f4ecd0'); auge(c, 65, 54-w*.4, 5, '#f4ecd0'); },
  dieb(c, p){ const w = Math.sin(p*6.283), y = Math.abs(w)*-4;
    glied(c, [[44,78],[44+w*12,91]], 6, '#d8b23a', '#5e4208'); glied(c, [[56,78],[56-w*12,91]], 6, '#d8b23a', '#5e4208'); c.save(); c.translate(0, y); form(c, 'M34 26 Q6 28 4 56 Q6 82 34 80 Q52 76 50 52 Q48 30 34 26Z', '#b07a3c', '#4a2c0c', '#f0c890'); form(c, 'M30 30 L24 16 L34 20 L42 14 L42 30Z', '#c89250', '#5a380e', null, 2, 2); linie(c, 'M28 29 Q36 33 44 30', '#ff5a3a', 3.4); for(const [x, z] of [[26,14],[34,11],[42,15]]){ auge(c, x, z, 5, '#8a5a08'); auge(c, x-.6, z-.6, 3.8, '#ffd84a'); } flaeche(c, 'M20 52 l8 -8 8 8 -8 12z', '#ffd84a', .9);
    form(c, 'M42 50 Q56 44 66 52 L64 80 L42 80Z', '#7a2e8a', '#2c0a34', '#e09af0'); form(c, 'M46 34 Q46 16 62 16 Q80 16 80 34 Q78 50 62 50 Q46 50 46 34Z', '#f0c84a', '#7a540c', '#fff6b8'); form(c, 'M50 30 L34 18 L46 42Z M78 30 L96 20 L80 42Z', '#f0c84a', '#7a540c', '#fff6b8', 3, 3); auge(c, 58, 32, 5.5, '#fff'); auge(c, 71, 32, 5, '#fff'); auge(c, 60, 32, 2.6, '#2a0a30'); auge(c, 73, 32, 2.4, '#2a0a30'); flaeche(c, 'M56 40 Q66 48 76 39 Q70 50 62 48Z', '#5a1420'); glied(c, [[62,58],[74,62+w*4]], 5, '#d8b23a', '#5e4208'); c.restore(); },
  boss1(c, p){ // Knochenkönig
    const w = Math.sin(p*6.283);
    form(c, `M24 42 Q4 64 ${2+w} 95 L14 89 L26 96 L74 96 L86 89 L${98+w} 95 Q96 64 76 42Z`, '#7d1f3e', '#30081a', '#e86a8c'); linie(c, 'M10 88 Q50 100 90 88', '#f0c04a', 3.5); linie(c, 'M10 88 Q50 100 90 88', '#fff2b8', 1.2);
    form(c, 'M36 46 L64 46 L61 95 L39 95Z', '#2c1c1c', '#120a0a', null); linie(c, 'M39 54 Q50 59 61 54 M40 62 Q50 67 60 62 M41 70 Q50 75 59 70 M42 78 Q50 83 58 78 M50 48 L50 92', '#eeead2', 3.8); leucht(c, 50, 66, 4.5+w, '#ff5a2a');
    for(const s of [-1, 1]){ form(c, `M${50+s*15} 45 Q${50+s*22} 32 ${50+s*36} 38 L${50+s*43} 28 L${50+s*40} 54 Q${50+s*26} 58 ${50+s*17} 54Z`, '#d8b04a', '#6a4408', s < 0 ? '#fff2b0' : null, 5, 5); auge(c, 50+s*29, 45, 3, '#e0284a'); auge(c, 50+s*29-1, 44, 1.2, '#ffc0c8'); }
    form(c, 'M28 30 Q28 12 50 12 Q72 12 72 30 Q72 41 64 44 L62 54 L38 54 L36 44 Q28 41 28 30Z', '#f4f2de', '#9c977a', '#ffffff'); form(c, 'M26 18 L21 -5 L34 6 L41 -9 L50 5 L59 -9 L66 6 L79 -5 L74 18 Q50 11 26 18Z', '#f7c840', '#94600c', '#fff6c0'); for(const [x, f] of [[36,'#e0284a'],[50,'#4adcff'],[64,'#e0284a']]){ auge(c, x, 11, 2.8, f); auge(c, x-.8, 10.2, 1, '#fff'); }
    auge(c, 40.500, 32, 7.5, '#160a0a'); auge(c, 59.500, 32, 7.5, '#160a0a'); leucht(c, 41, 32, 3.6, '#ff5a1f', '#fff0a0'); leucht(c, 59, 32, 3.6, '#ff5a1f', '#fff0a0'); flaeche(c, 'M47.500 42 L50 36 L52.500 42Z', '#160a0a'); linie(c, 'M42 47 L42 53 M46 47 L46 54 M50 47 L50 54 M54 47 L54 54 M58 47 L58 53', '#5c573e', 2); linie(c, 'M66 20 L61 26 L66 30 L63 35', '#8c876a', 1.8);
    c.save(); c.translate(87, 70); c.rotate(.1+w*.05); form(c, 'M-6 4 L-6 -50 L0 -64 L6 -50 L6 4Z', '#d4e8f0', '#4a6a7c', '#ffffff', 4, 1); riss(c, 'M0 -2 L-1 -16 L2 -26 L-1 -38 L0 -50', '#ff5a2a', 1.8); form(c, 'M-14 3 L14 3 L12 10 L-12 10Z', '#f7c840', '#8a5a0c', '#fff6c0', 2, 3); form(c, 'M-3 10 L3 10 L3 22 L-3 22Z', '#5a2a1c', '#28100a', null, 1, 1); c.restore();
  },
  boss2(c, p){ // Gletscherherz
    const w = Math.sin(p*6.283), y = w*2.5; leucht(c, 50, 60, 9, '#3fb8e0', '#3fb8e0');
    for(const s of [-1, 1]){ const X = v => 50+s*v, z = y*s; form(c, `M${X(46)} ${22+z} L${X(26)} ${32+z} L${X(18)} ${60+z} L${X(36)} ${74+z} L${X(49)} ${52+z}Z`, '#8fdcf2', '#1f6a90', s < 0 ? '#f0fdff' : null); form(c, `M${X(48)} ${50+z} L${X(38)} ${70+z} L${X(44)} ${92+z} L${X(51)} ${72+z}Z`, '#a8e8f8', '#2a7a9c', null, 3, 3); linie(c, `M${X(44)} ${26+z} L${X(30)} ${52+z} L${X(36)} ${72+z}`, '#e8fbff', 1.6, .7); }
    form(c, 'M50 -9 L62 14 L58 30 L42 30 L38 14Z M28 4 L40 20 L36 34 L26 28Z M72 4 L60 20 L64 34 L74 28Z', '#c4f2fc', '#4a9cbc', '#ffffff'); form(c, 'M26 38 L38 24 L62 24 L74 38 L80 66 L64 95 L36 95 L20 66Z', '#7ccfe8', '#1c5f84', '#e4fbff');
    linie(c, 'M38 24 L44 44 L26 38 M62 24 L56 44 L74 38 M44 44 L56 44 M20 66 L36 70 L36 95 M80 66 L64 70 L64 95', '#d8f8ff', 1.6, .65); form(c, 'M50 46 L66 62 L50 88 L34 62Z', '#ff3f6a', '#6a0a2c', '#ffc4d2'); linie(c, 'M34 62 L50 58 L66 62 M50 46 L50 58 L44 74 M50 58 L56 74', '#ffd6e0', 1.6, .8); leucht(c, 50, 64, 5+w*1.5, '#ff4a78', '#fff0f4'); schlitz(c, 40, 37, 7, '#eaffff'); schlitz(c, 60, 37, 7, '#eaffff', -1);
  },
  boss3(c, p){ // Aschefürst
    const w = Math.sin(p*6.283);
    for(let i=0;i<7;i++){ const x = 14+i*12, h = 16+Math.sin(p*6.283+i*2.1)*8; flaeche(c, `M${x-7} 46 Q${x-4} ${40-h} ${x+2} ${30-h} Q${x+9} ${42-h*.6} ${x+7} 46Z`, i%2 ? '#ff6a1f' : '#ffb03a', .75); }
    for(const s of [-1, 1]){ const X = v => 50+s*v; form(c, `M${X(18)} 28 Q${X(38)} 26 ${X(33)} 2 Q${X(48)} 14 ${X(42)} 32 Q${X(34)} 44 ${X(18)} 40Z`, '#5c4a44', '#1c1210', s < 0 ? '#c0a094' : null, 5, 5); form(c, `M${X(16)} 40 Q${X(30)} 30 ${X(46)} 44 L${X(50)} 62 L${X(38)} 70 L${X(24)} 60Z`, '#4c3a36', '#1a0f0d', s < 0 ? '#a08278' : null); riss(c, `M${X(28)} 46 L${X(36)} 52 L${X(34)} 62`, '#ff6a1f', 2.2); }
    form(c, 'M24 42 Q50 30 76 42 L90 95 L74 90 L62 96 L38 96 L26 90 L10 95Z', '#3c2a28', '#120908', '#8c665c'); form(c, 'M35 52 L50 44 L65 52 L69 95 L31 95Z', '#ff7a2a', '#a82408', '#ffe08a'); linie(c, 'M50 46 L45 60 L55 72 L47 84 L51 95 M38 62 L45 60 M62 74 L55 72 M36 86 L47 84', '#3a0e06', 3); leucht(c, 50, 64, 6+w*2, '#ffc03a', '#fff6d0');
    form(c, 'M31 22 Q50 6 69 22 L68 40 L58 50 L50 54 L42 50 L32 40Z', '#54403a', '#1e1210', '#b8988c'); schlitz(c, 41, 32, 8, '#ffc83a'); schlitz(c, 59, 32, 8, '#ffc83a', -1); riss(c, 'M41 44 L45 47 L50 45 L55 47 L59 44', '#ff7a2a', 2.2); riss(c, 'M50 12 L48 20 L51 25', '#ff6a1f', 1.8);
  },
  // Zweite Gestalten der Bosse
  boss1b(c, p){ // Knochendrache
    const w = Math.sin(p*6.283), z = w*7, K = ['#efead0', '#8d8768'];
    for(const s of [-1, 1]){ const X = v => 50+s*v;
      form(c, `M${X(9)} 46 L${X(25)} ${11+z} L${X(53)} ${1+z} Q${X(47)} ${20+z} ${X(51)} ${40+z} Q${X(42)} ${36+z} ${X(40)} ${57+z*.7} Q${X(31)} ${48+z*.5} ${X(24)} 68 Q${X(17)} 58 ${X(9)} 64Z`, '#5a2350', '#1c0818', s < 0 ? '#c46a9c' : null, 5, 5);
      linie(c, `M${X(9)} 46 L${X(25)} ${11+z} L${X(53)} ${1+z} M${X(25)} ${11+z} L${X(51)} ${40+z} M${X(25)} ${11+z} L${X(40)} ${57+z*.7} M${X(25)} ${11+z} L${X(24)} 68`, '#2a1a1c', 6); linie(c, `M${X(9)} 46 L${X(25)} ${11+z} L${X(53)} ${1+z} M${X(25)} ${11+z} L${X(51)} ${40+z} M${X(25)} ${11+z} L${X(40)} ${57+z*.7} M${X(25)} ${11+z} L${X(24)} 68`, K[0], 3.2);
      glied(c, [[X(9),76],[X(19),84],[X(14),94]], 7, K[0], K[1]); linie(c, `M${X(14)} 94 L${X(7)} 96 M${X(14)} 94 L${X(14)} 97 M${X(14)} 94 L${X(21)} 96`, K[0], 2.6); }
    form(c, 'M35 46 Q50 36 65 46 L61 82 L50 93 L39 82Z', '#241318', '#0c0608', null); leucht(c, 50, 64, 9+w*2, '#4affa8', '#d8ffe8'); linie(c, 'M37 52 Q50 58 63 52 M38 60 Q50 66 62 60 M39 68 Q50 74 61 68 M41 76 Q50 81 59 76 M50 46 L50 90', K[0], 3.8);
    for(const s of [-1, 1]){ const X = v => 50+s*v; form(c, `M${X(11)} 12 Q${X(27)} 12 ${X(31)} -10 Q${X(40)} 8 ${X(17)} 23Z`, '#b8a878', '#4a3e20', s < 0 ? '#fff6d0' : null, 4, 4); }
    form(c, 'M32 20 Q32 2 50 1 Q68 2 68 20 L62 32 L59 47 Q50 54 41 47 L38 32Z', '#f6f3de', '#9c977a', '#ffffff'); form(c, 'M39 5 L35 -10 L43 -3 L50 -12 L57 -3 L65 -10 L61 5 Q50 1 39 5Z', '#f7c840', '#94600c', '#fff6c0', 3, 3);
    for(const x of [41, 59]) auge(c, x, 22, 6.500, '#10140e'); schlitz(c, 41, 22, 6, '#4affa8'); schlitz(c, 59, 22, 6, '#4affa8', -1); auge(c, 46.500, 37, 1.6, '#1c1810'); auge(c, 53.500, 37, 1.6, '#1c1810'); linie(c, 'M41 43 L44 49 L46 43 L48.500 50 L50 44 L51.500 50 L54 43 L56 49 L59 43', '#4a4530', 1.8);
  },
  boss2b(c, p){ // Entfesseltes Herz
    const w = Math.sin(p*6.283), splitter = vorn => { for(let i=0;i<8;i++){ const a = (i+p)*.785, y = Math.sin(a); if((y > 0) !== vorn) continue; c.save(); c.translate(50+Math.cos(a)*44, 50+y*30); c.rotate(a+.6); const g = vorn ? 1.15 : .85; c.scale(g, g); form(c, 'M0 -13 L6 0 L0 12 L-6 -1Z', '#a8ecfa', '#2f86a8', '#ffffff', 3, 3); c.restore(); } };
    leucht(c, 50, 50, 17+w*2, '#ff2f62', '#ff2f62'); splitter(false); c.save(); c.translate(50, 50); c.scale(1+w*.055, 1+w*.055); c.translate(-50, -50);
    form(c, 'M50 88 L21 54 L17 34 L30 20 L43 21 L50 32 L57 21 L70 20 L83 34 L79 54Z', '#f0335f', '#5c0826', '#ffc4d4'); linie(c, 'M50 32 L38 46 L21 54 M50 32 L62 46 L79 54 M38 46 L62 46 L50 88 L38 46 L30 20 M62 46 L70 20 M17 34 L38 46 M83 34 L62 46', '#ffb0c4', 1.6, .7);
    schlitz(c, 39, 41, 7, '#ffffff'); schlitz(c, 61, 41, 7, '#ffffff', -1); riss(c, 'M50 32 L47 52 L54 62 L49 74 L51 84', '#ffd0e0', 2.2); leucht(c, 50, 62, 6+w*2, '#ff9ab8', '#fff6fa'); c.restore(); form(c, 'M34 16 L38 -8 L44 14Z M56 14 L63 -10 L67 16Z M45 12 L50 -4 L55 12Z', '#c4f2fc', '#4a9cbc', '#ffffff', 3, 3); splitter(true);
  },
  boss3b(c, p){ // Aschephönix
    const w = Math.sin(p*6.283), z = w*8; leucht(c, 50, 50, 16, '#ff7a1f', '#ff7a1f');
    for(let i=0;i<5;i++){ const x = 34+i*8, h = 97-Math.abs(i-2)*6+Math.sin(p*6.283+i*1.7)*2; flaeche(c, `M46 66 Q${x-6} 80 ${x} ${h} Q${x+6} 80 54 66Z`, i%2 ? '#ff6a1f' : '#ffc04a', .9); }
    for(const s of [-1, 1]){ const X = v => 50+s*v; form(c, `M${X(7)} 42 Q${X(22)} ${12+z} ${X(54)} ${1+z} Q${X(47)} ${14+z} ${X(54)} ${23+z} Q${X(44)} ${27+z} ${X(49)} ${41+z} Q${X(37)} ${40+z} ${X(38)} ${55+z*.6} Q${X(24)} ${50+z*.3} ${X(8)} 63Z`, '#e8431a', '#6e1206', s < 0 ? '#ffc87a' : null, 6, 6);
      flaeche(c, `M${X(9)} 45 Q${X(20)} ${22+z} ${X(42)} ${13+z} Q${X(36)} ${22+z} ${X(40)} ${29+z} Q${X(30)} ${32+z} ${X(31)} ${42+z*.7} Q${X(20)} ${42+z*.4} ${X(9)} 55Z`, '#ffb03a', .9); linie(c, `M${X(10)} 48 Q${X(22)} ${26+z} ${X(46)} ${8+z} M${X(12)} 51 Q${X(26)} ${36+z} ${X(44)} ${26+z} M${X(13)} 55 Q${X(24)} ${46+z*.6} ${X(34)} ${42+z*.7}`, '#fff0b0', 1.8, .8); }
    form(c, 'M50 28 Q68 40 62 64 Q57 80 50 82 Q43 80 38 64 Q32 40 50 28Z', '#ff8a2a', '#a02206', '#ffeaa0'); linie(c, 'M42 48 L46 53 L50 48 L54 53 L58 48 M43 58 L47 63 L50 58 L53 63 L57 58 M45 68 L50 73 L55 68', '#7a1a06', 2.2); leucht(c, 50, 55, 6+w*2, '#ffd86a', '#fffbe8');
    for(let i=0;i<3;i++) flaeche(c, `M${44+i*3} 12 Q${36+i*9+w*2} 0 ${40+i*10+w*3} -12 Q${50+i*5} -2 ${50+i*3} 12Z`, i === 1 ? '#fff0a0' : '#ff9a2a', .95); form(c, 'M37 22 Q37 7 50 6 Q63 7 63 22 Q62 35 50 37 Q38 35 37 22Z', '#ff9a34', '#a82a08', '#fff0b0', 4, 4); form(c, 'M43 27 Q50 23 57 27 L50 43Z', '#ffe88a', '#a8690c', '#ffffff', 2, 2); schlitz(c, 43, 20, 6, '#ffffff'); schlitz(c, 57, 20, 6, '#ffffff', -1);
  },
  // Dritte Gestalten
  boss1c(c, p){ // Totengeist
    const w = Math.sin(p*6.283), v = Math.cos(p*6.283); leucht(c, 50, 52, 16, '#8a4aff', '#8a4aff');
    c.save(); c.translate(82, 46); c.rotate(.22+w*.08); linie(c, 'M0 50 L0 -50', '#160c1c', 7); linie(c, 'M0 50 L0 -50', '#8a6a4a', 4); form(c, 'M4 -52 Q-34 -66 -62 -34 Q-32 -48 -2 -38Z', '#dff4ff', '#4a5a86', '#ffffff', 2, 3); linie(c, 'M-56 -36 Q-30 -52 -2 -42', '#b48aff', 1.8); c.restore();
    form(c, `M50 6 Q76 12 80 44 Q86 66 ${84+w*3} 88 L${74+w*3} 80 L${67-v*2} 97 L${58+w*2} 82 L${50+v*2} 98 L${41+w*2} 82 L${33-v*2} 97 L${26+w*3} 80 L${16+w*3} 88 Q14 66 20 44 Q24 12 50 6Z`, '#33215c', '#0e0620', '#a884ff'); flaeche(c, 'M50 40 Q62 46 64 70 L58 82 L50 74 L42 82 L36 70 Q38 46 50 40Z', '#0a0414', .7);
    linie(c, 'M42 56 Q50 61 58 56 M41 63 Q50 68 59 63 M43 70 Q50 74 57 70 M50 50 L50 76', '#c8b8ff', 2.6, .75); form(c, 'M29 34 Q28 12 50 11 Q72 12 71 34 Q68 48 50 50 Q32 48 29 34Z', '#07030e', '#020106', null); form(c, 'M35 30 Q35 17 50 17 Q65 17 65 30 Q65 38 59 40 L57 47 L43 47 L41 40 Q35 38 35 30Z', '#e6defa', '#7a6ab0', '#ffffff', 4, 4);
    form(c, 'M34 14 L30 -8 L40 3 L50 -12 L60 3 L70 -8 L66 14 Q50 7 34 14Z', '#b88aff', '#4a2090', '#f0e4ff', 3, 3); auge(c, 43, 31, 5.5, '#12061e'); auge(c, 57, 31, 5.5, '#12061e'); leucht(c, 43, 31, 3.4, '#c04aff'); leucht(c, 57, 31, 3.4, '#c04aff'); linie(c, 'M45 41 L45 46 M50 41 L50 47 M55 41 L55 46', '#4a3a72', 1.8); glied(c, [[24,46],[36,60+w*2],[72,54]], 6, '#d8ccf4', '#6a5a9a'); auge(c, 74, 53, 5, '#e6defa');
  },
  boss2c(c, p){ // Eiskoloss
    const w = Math.sin(p*6.283), K = ['#7cc4e0', '#174f72', '#e8fbff'];
    for(const s of [-1, 1]){ const X = v => 50+s*v; form(c, `M${X(8)} 74 L${X(26)} 72 L${X(28)} 96 L${X(6)} 96Z`, '#5aa4c4', '#123f5c', null, 4, 4); }
    form(c, 'M22 30 L38 18 L62 18 L78 30 L74 64 L62 80 L38 80 L26 64Z', ...K); linie(c, 'M38 18 L42 34 L22 30 M62 18 L58 34 L78 30 M42 34 L58 34 M26 64 L36 62 L38 80 M74 64 L64 62 L62 80', '#e4faff', 1.6, .6);
    form(c, 'M50 72 L36 56 L35 46 L42 40 L50 47 L58 40 L65 46 L64 56Z', '#f0335f', '#5c0826', '#ffc4d4', 3, 3); leucht(c, 50, 55, 7+w*2, '#ff4a78', '#fff0f4');
    for(const s of [-1, 1]){ const X = v => 50+s*v, z = w*s*4; form(c, `M${X(22)} 16 L${X(34)} -4 L${X(38)} 14 L${X(49)} 8 L${X(50)} 34 L${X(34)} 44 L${X(22)} 34Z`, '#a4e4f6', '#2a7a9c', s < 0 ? '#ffffff' : null, 5, 5); form(c, `M${X(36)} ${40+z} L${X(50)} ${38+z} L${X(49)} ${58+z} L${X(37)} ${58+z}Z`, '#5aa4c4', '#123f5c', null, 3, 3); form(c, `M${X(32)} ${56+z} L${X(52)} ${54+z} L${X(54)} ${72+z} L${X(46)} ${82+z} L${X(32)} ${78+z}Z`, '#8fd6ec', '#1c5f84', s < 0 ? '#ffffff' : null, 5, 5); linie(c, `M${X(38)} ${80+z} L${X(39)} ${68+z} M${X(45)} ${81+z} L${X(45)} ${68+z}`, '#d8f8ff', 1.6, .7); }
    form(c, 'M37 22 L36 4 L44 -5 L56 -5 L64 4 L63 22 L50 28Z', '#a8e8f8', '#2f7ea0', '#ffffff', 4, 4); form(c, 'M40 -2 L36 -13 L45 -5 L50 -13 L55 -5 L64 -13 L60 -2Z', '#dffaff', '#5aaccc', null, 2, 2); schlitz(c, 43, 10, 6, '#ff5a86'); schlitz(c, 57, 10, 6, '#ff5a86', -1); linie(c, 'M43 20 L47 18 L50 20 L53 18 L57 20', '#174f72', 2);
  },
  boss3c(c, p){ // Lavatitan
    const w = Math.sin(p*6.283); leucht(c, 50, 88, 15, '#ff5a1f', '#ff5a1f'); for(let i=0;i<8;i++){ const x = 14+i*10.300, h = 9+Math.sin(p*6.283+i*1.9)*5; flaeche(c, `M${x-7} 97 Q${x-3} ${90-h} ${x} ${84-h} Q${x+5} ${92-h*.5} ${x+7} 97Z`, i%2 ? '#ff5a1a' : '#ffa42a', .9); }
    form(c, 'M18 34 Q50 14 82 34 L76 70 L64 94 L36 94 L24 70Z', '#463430', '#140a08', '#a07c6c'); form(c, 'M36 44 L50 38 L64 44 L62 66 L50 78 L38 66Z', '#ff8a2a', '#a82408', '#ffe89a', 3, 3); linie(c, 'M38 50 L62 50 M37 58 L63 58 M41 67 L59 67', '#3a0e06', 3.4); leucht(c, 50, 58, 8+w*2, '#ffc03a', '#fff6d0'); riss(c, 'M30 40 L34 54 L28 66 M70 40 L66 52 L73 64 M44 82 L48 90 M60 80 L55 90', '#ff6a1f', 2.4);
    for(const s of [-1, 1]){ const X = v => 50+s*v, z = -w*s*4; form(c, `M${X(20)} 34 Q${X(24)} 10 ${X(42)} 16 Q${X(54)} 24 ${X(50)} 42 L${X(34)} 48Z`, '#5a443c', '#1c100d', s < 0 ? '#c0a090' : null, 6, 6); flaeche(c, `M${X(30)} 18 Q${X(30)} ${4+w*2} ${X(36)} ${-4+w*2} Q${X(42)} 8 ${X(42)} 18Z`, '#ff7a1f', .85); form(c, `M${X(36)} ${42+z} L${X(51)} ${40+z} L${X(50)} ${60+z} L${X(37)} ${60+z}Z`, '#3e2d28', '#120908', null, 3, 3); riss(c, `M${X(44)} ${42+z} L${X(41)} ${51+z} L${X(46)} ${60+z}`, '#ff7a1f', 2.2); form(c, `M${X(30)} ${60+z} Q${X(42)} ${52+z} ${X(54)} ${60+z} L${X(54)} ${76+z} Q${X(42)} ${88+z} ${X(31)} ${78+z}Z`, '#5e463c', '#1c100d', s < 0 ? '#c8a896' : null, 5, 5); riss(c, `M${X(37)} ${80+z} L${X(38)} ${69+z} M${X(45)} ${81+z} L${X(45)} ${69+z}`, '#ff8a2a', 2.2); }
    for(const s of [-1, 1]){ const X = v => 50+s*v; form(c, `M${X(10)} 6 Q${X(26)} 6 ${X(25)} -13 Q${X(36)} 2 ${X(17)} 17Z`, '#2c1c18', '#0c0605', s < 0 ? '#8a6a5c' : null, 3, 3); } form(c, 'M34 12 Q36 -1 50 -2 Q64 -1 66 12 L63 30 L50 36 L37 30Z', '#5a443c', '#1c100d', '#c0a090', 4, 4); schlitz(c, 42, 12, 6.5, '#ffd84a'); schlitz(c, 58, 12, 6.5, '#ffd84a', -1); flaeche(c, 'M40 23 L60 23 L57 31 L43 31Z', '#ff8a2a'); linie(c, 'M42 23 L44 28 L47 23 L50 28 L53 23 L56 28 L58 23', '#1c100d', 2.4);
  },
  boss3e(c, p){ const w = Math.sin(p*6.283); leucht(c, 50, 60, 17+w*3, '#ff6a1f', '#ff6a1f'); for(let i=0;i<7;i++){ const x = 18+i*10.500, h = 12+Math.sin(p*6.283+i*2)*6; flaeche(c, `M${x-7} 95 Q${x-4} ${88-h} ${x} ${80-h} Q${x+6} ${90-h*.5} ${x+7} 95Z`, i%2 ? '#ff6a1f' : '#ffb03a', .8); }
    form(c, 'M50 14 Q76 28 78 60 Q76 93 50 95 Q24 93 22 60 Q24 28 50 14Z', '#54382e', '#1a0c08', '#c89a80'); riss(c, 'M48 16 L43 30 L54 42 L44 56 L52 70 L47 86 M54 42 L68 38 L74 50 M44 56 L30 52 L25 62 M52 70 L66 74 L70 84 M44 56 L36 72', '#ff8a2a', 2.6+w*.6); leucht(c, 50, 56, 8+w*3, '#ffb03a', '#fff0c0'); },
  kristall(c, p){ const w = Math.sin(p*6.283); leucht(c, 50, 50, 13+w*2, '#ff6a94', '#ff6a94'); form(c, 'M26 94 L20 62 L32 44 L42 94Z M74 94 L82 58 L68 40 L58 94Z', '#7ccfe8', '#1c5f84', '#e4fbff', 4, 4); form(c, 'M32 95 L28 34 L50 0 L72 34 L68 95Z', '#a8ecfa', '#2a7a9c', '#ffffff'); linie(c, 'M50 0 L44 38 L28 34 M44 38 L58 40 L72 34 M44 38 L42 95 M58 40 L60 95 M50 0 L58 40', '#ffffff', 1.8, .75); leucht(c, 50, 60, 5+w*1.5, '#ff4a78', '#fff0f4'); }
};
const BILDER = 6, BILD = {};
// Kantenlicht von rechts hinten, damit sich die Figuren vom Boden abheben
function kante(k, f){
  const b = k.width, r = leinwand(b, b), g = r.getContext('2d'); g.drawImage(k, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(k, -3.5, 3); g.globalCompositeOperation = 'source-in'; g.fillStyle = f; g.fillRect(0, 0, b, b);
  const h = k.getContext('2d'); h.setTransform(1,0,0,1,0,0); h.globalCompositeOperation = 'source-atop'; h.globalAlpha = .75; h.drawImage(r, 0, 0); h.globalAlpha = 1;
  const v = h.createLinearGradient(0, b*.55, 0, b*.95); v.addColorStop(0, '#05080700'); v.addColorStop(1, '#0508076b'); h.fillStyle = v; h.fillRect(0, 0, b, b);
}
const KANTE = { schleim:'#e6ffb0', maus:'#ffb0f0', skelett:'#9ad8ff', schuetze:'#9af0ff', brocken:'#ffc27a', zuender:'#ff9a5a', schild:'#b0d4ff', spinne:'#ff9ac8', springer:'#ffe08a', heiler:'#a0ffc8', stier:'#ffb08a', oger:'#e0ff9a', gallert:'#d0fff4', pilz:'#ffa8f0', spaeher:'#ffa0c0', moerser:'#e0ff8a', stachler:'#ffd8a0', phantom:'#a8b8ff', wurm:'#ffc0a8', trommler:'#ffb080', dieb:'#fff2a0', kaefer:'#a0f4ff', rufer:'#e0a0ff', boss1:'#ff9ab0', boss2:'#e8ffff', boss3:'#ffb04a', boss1b:'#8affc8', boss2b:'#ffd0e0', boss3b:'#fff0a0', boss3e:'#ffb04a', boss1c:'#d8b0ff', boss2c:'#ffb0c8', boss3c:'#ffb04a' };
for(const n in MALER) BILD[n] = Array.from({ length:BILDER }, (_, i) => ({ get n(){
  const c = leinwand(220, 220), g = c.getContext('2d'); g.scale(2, 2); g.translate(5, 13); const q = { oger:.88, phantom:.88, dieb:.94 }[n]; if(q){ g.translate(50, 92); g.scale(q, q); g.translate(-50, -92); } MALER[n](g, i/BILDER); kante(c, KANTE[n] || '#e8fbff'); Object.defineProperty(this, 'n', { value:c }); return c; } }));

// Köpfe und Waffen der Mithelden
function KOPF(c, st, z, w){
  const h = st.h, d = misch(h, '#080406', .65), l = misch(h, '#ffffff', .5), q = st.kopf;
  if(q === 'zopf') form(c, `M-8 -88 Q${-30-z*.6} ${-88+w} ${-34-z} ${-66+w*1.6} Q${-30-z*.6} ${-52+w} ${-22-z*.4} ${-58+w} Q-24 -72 -8 -72Z`, h, d, l, 3, 3); if(q === 'lang') form(c, `M-12 -92 Q-24 -74 ${-20-z*.3} ${-44+w} L-4 -52 L20 -56 L24 -86Z`, h, d, l, 3, 3);
  form(c, 'M6 -96 Q25 -95 25 -76 Q24 -60 8 -59 Q-10 -60 -11 -76 Q-10 -95 6 -96Z', st.haut, misch(st.haut, '#3a1408', .5), misch(st.haut, '#ffffff', .5), 4, 4); if(q === 'ohren') form(c, 'M-6 -80 L-24 -90 L-9 -70Z', st.haut, misch(st.haut, '#3a1408', .5), null, 2, 2);
  for(const x of [5, 17]){ c.fillStyle = '#1a1012'; c.beginPath(); c.ellipse(x, -75, 2.7, 4.2, 0, 0, 7); c.fill(); auge(c, x+.9, -76.6, 1.2, '#ffffff'); } linie(c, 'M1 -82 L8 -82.500 M14 -82.500 L21 -82', d, 2); linie(c, 'M8 -66 Q12 -63.500 16 -66', '#5a2018', 1.8);
  if(q === 'zopf' || q === 'lang') form(c, 'M-13 -72 Q-17 -100 7 -103 Q30 -101 27 -76 Q22 -88 10 -90 Q4 -82 -7 -81 Q-10 -76 -13 -72Z', h, d, l, 4, 4);
  if(q === 'kurz') form(c, 'M-13 -74 L-19 -86 L-12 -87 L-15 -99 L-4 -96 L0 -108 L8 -98 L18 -106 L20 -96 L30 -96 L26 -80 L20 -88 L12 -86 L4 -90 L-6 -82Z', h, d, l, 4, 4);
  if(q === 'ohren') form(c, 'M-12 -76 Q-16 -102 8 -103 Q28 -101 26 -82 L18 -92 L14 -86 L6 -93 L0 -85 L-6 -88Z', h, d, l, 4, 4);
  if(q === 'hut'){ form(c, 'M-13 -70 Q-14 -84 -6 -88 L24 -86 L27 -74 L20 -82 L-4 -80Z', h, d, l, 3, 3); form(c, `M-24 -84 Q4 -96 36 -85 Q26 -92 20 -94 L${8-z*.4} ${-118+w*.4} L${-14-z*.6} ${-128+w} L-7 -104 L-10 -93Z`, st.u, misch(st.u, '#04090c', .65), misch(st.u, '#ffffff', .5), 4, 4); linie(c, 'M-9 -92 Q6 -98 20 -94', '#f4c752', 3.4); }
  if(q === 'bart'){ form(c, 'M-11 -76 Q-10 -48 9 -40 Q26 -50 25 -76 Q18 -68 9 -70 Q-2 -68 -11 -76Z', h, d, l, 4, 4); linie(c, 'M5 -65 Q10 -62 15 -65', '#3a1408', 2); form(c, 'M-14 -80 Q-14 -104 7 -105 Q28 -104 28 -80 L20 -85 L7 -87 L-6 -85Z', '#8a99a4', '#2a343c', '#ffffff', 4, 4); form(c, 'M-10 -92 L-22 -108 L-2 -101Z M22 -92 L34 -108 L16 -101Z', '#f0e4c0', '#84704a', null, 2, 2); }
  if(q === 'helm'){ form(c, 'M-14 -72 Q-16 -105 7 -106 Q30 -104 28 -72 L22 -70 L20 -84 L10 -87 L10 -70 L7 -70 L6 -87 L-5 -84 L-7 -66Z', '#a9bccb', '#33444f', '#ffffff', 4, 4); form(c, `M4 -104 Q${-14-z*.5} ${-126+w} ${-32-z} ${-106+w} Q-16 -108 -8 -96Z`, st.s, misch(st.s, '#04090c', .5), misch(st.s, '#ffffff', .5), 3, 3); }
}
const WAFFE = {
  krug(c){ form(c, 'M-9 -16 L9 -16 L8 6 L-8 6Z', '#c88a4a', '#5a3214', '#ffd8a0', 2, 2); linie(c, 'M9 -12 Q18 -10 16 -3 Q14 2 8 1', '#8a5a2a', 3); form(c, 'M-10 -16 Q-10 -23 -4 -21 Q0 -26 4 -21 Q11 -22 10 -15Z', '#fff6e0', '#d8c8a0', null, 1, 1); },
  stab(c, f){ form(c, 'M-2.500 16 L-2.500 -46 L2.500 -46 L2.500 16Z', '#7a5230', '#2e1a0c', '#d8a468', 1, 1); form(c, 'M-3 -44 Q-15 -52 -9 -66 Q-6 -56 0 -55 Q6 -56 9 -66 Q15 -52 3 -44Z', '#e8b84a', '#7d5410', '#fff0b8', 2, 2); leucht(c, 0, -63, 6, f); },
  bogen(c, f){ linie(c, 'M-6 -42 L-6 34', '#e8e2d0', 1.4); form(c, 'M-6 -44 Q16 -30 11 -4 Q16 22 -6 36 Q8 20 5 -4 Q8 -28 -6 -44Z', '#9a6236', '#3e2410', '#f0c08a', 2, 2); linie(c, 'M-14 -4 L16 -4', '#d8c8a0', 2.4); leucht(c, 18, -4, 3, f); },
  hammer(c, f, r){ form(c, 'M-2.500 16 L-2.500 -34 L2.500 -34 L2.500 16Z', '#7a5230', '#2e1a0c', '#d8a468', 1, 1); form(c, 'M-17 -50 L15 -52 L18 -44 L15 -32 L-17 -34Z', '#93a6b2', '#2c3a44', '#ffffff', 4, 4); riss(c, 'M-10 -42 L-3 -45 L2 -39 L10 -43', f, 2); },
  speer(c, f){ form(c, 'M-2 26 L-2 -46 L2 -46 L2 26Z', '#7a5230', '#2e1a0c', '#d8a468', 1, 1); form(c, 'M-6 -44 L0 -70 L6 -44 L0 -38Z', '#d8e8f0', '#4a6a7c', '#ffffff', 3, 1); form(c, 'M-3 -40 Q-14 -34 -12 -22 L-3 -30Z', f, misch(f, '#04090c', .5), null, 1, 1); },
  dolche(c, f){ form(c, 'M-4 -4 L-5 -24 L0 -34 L4 -24 L3 -4Z', '#d8e8f0', '#4a6a7c', '#ffffff', 3, 1); linie(c, 'M0 -6 L0 -26', f, 2); form(c, 'M-8 -5 L8 -5 L7 0 L-7 0Z', '#e8b84a', '#7d5410', null, 1, 1); form(c, 'M-46 8 L-52 -10 L-50 -20 L-43 -11 L-39 6Z', '#d8e8f0', '#4a6a7c', '#ffffff', 3, 1); },
  laute(c, f){ c.rotate(.5); form(c, 'M-2.500 -10 L-2.500 -46 L2.500 -46 L2.500 -10Z', '#5a3420', '#1e0e06', '#a87850', 1, 1); form(c, 'M0 -16 Q14 -10 12 4 Q9 18 0 18 Q-9 18 -12 4 Q-14 -10 0 -16Z', '#d8944a', '#6a3a10', '#ffe0a8', 4, 4); auge(c, 0, 2, 4, '#3a1c08'); linie(c, 'M-1 12 L-1 -44 M1.500 12 L1.500 -44', '#fff6d8', .9); leucht(c, 0, -48, 3, f); },
  buch(c, f){ form(c, 'M-15 -12 Q-7 -18 0 -12 Q7 -18 15 -12 L15 8 Q7 3 0 8 Q-7 3 -15 8Z', '#f4ecd4', '#a89468', '#ffffff', 2, 2); linie(c, 'M0 -12 L0 8 M-11 -8 L-4 -9 M-11 -3 L-4 -4 M4 -9 L11 -8 M4 -4 L11 -3', '#8a744a', 1.4); leucht(c, 0, -24, 5, f); for(const x of [-8, 8]) leucht(c, x, -32, 1.8, f); },
  axt(c, f){ form(c, 'M-2.500 16 L-2.500 -44 L2.500 -44 L2.500 16Z', '#7a5230', '#2e1a0c', '#d8a468', 1, 1); form(c, 'M2 -42 Q20 -52 24 -34 Q22 -16 2 -24Z M-2 -40 Q-14 -44 -16 -33 Q-14 -22 -2 -26Z', '#c8d8e0', '#3a4c58', '#ffffff', 3, 2); linie(c, 'M20 -45 Q26 -34 20 -22', f, 2.4); }
};
// Mithelden vorgezeichnet: Bild 0 bis 5 laufen, 6 steht
const TEAMBILD = {};
function teamLeinwand(id, i){ return (TEAMBILD[id] ||= [])[i] ||= (() => { const l = leinwand(240, 240), g = l.getContext('2d'); g.scale(2, 2); maleHeld(g, 62, 100, i === 6 ? 1.1 : i/6*6.283/11, i < 6, 1, {}, (TEAM[id] || LEUTE[id]).stil); return l; })(); }

// Held: wird live gezeichnet, damit Schal und Umhang mitschwingen.
// aus: Rang je Ausrüstungsplatz (0 bis 4). Angelegte Items sieht man an ihm, ab Rang 3 leuchten sie.
const STAHL = '#6d8794', HELDFARBE = r => ['#b9c4bb','#5f9dff','#f0cf3a','#b868ff','#ff7a3a'][r];
// stil: Farben, Kopf und Waffe. Ohne Angabe ist es der eigene Held.
const HELDSTIL = { u:'#1f6e6c', k:'#2a7c72', s:'#ff5a2a', kopf:'kapuze', waffe:'schwert' };
function maleHeld(c, x, y, zeit, laeuft, dir, aus = {}, stil = HELDSTIL){
  const { u:um1, k:kl, s:sch } = stil, tief = (f, k=.6) => misch(f, '#04090c', k), hell = f => misch(f, '#ffffff', .55);
  const t = laeuft ? Math.sin(zeit*11) : 0, h = laeuft ? Math.abs(Math.cos(zeit*11))*4 : Math.sin(zeit*2.5)*1.2, w = Math.sin(zeit*8)*5, w2 = Math.sin(zeit*8+1.2)*5, z = laeuft ? 15 : 0;
  const hat = s => aus[s] !== undefined, f = (s, sonst) => hat(s) ? HELDFARBE(aus[s]) : sonst, met = s => hat(s) ? misch(STAHL, HELDFARBE(aus[s]), .42) : STAHL, stark = s => aus[s] >= 3, best = Math.max(0, ...Object.values(aus)), rand = HELDFARBE(best || 2);
  c.fillStyle = '#0008'; c.beginPath(); c.ellipse(x+4, y+3, 21, 8.5, 0, 0, 7); c.fill();
  if(best === 4){ c.save(); c.translate(x, y+1); c.scale(1, .45); c.rotate(zeit*.6); c.globalAlpha *= .55; c.strokeStyle = '#ffb06a'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 30, 0, 7); c.moveTo(24,0); for(let i=1;i<=6;i++) c.lineTo(Math.cos(i*2.094)*24, Math.sin(i*2.094)*24); c.stroke(); c.restore(); }
  c.save(); c.translate(x, y); c.scale(dir < 0 ? -.68 : .68, .68);
  // Umhang, zwei Lagen
  form(c, `M-13 ${-58-h} Q-34 ${-38-h} ${-34-z} ${-8+w} L${-26-z*.8} ${-13+w2} L${-18-z*.5} ${-3+w} L-8 ${-8+w2*.5} L6 ${-4-h} L12 ${-56-h}Z`, misch(um1, '#04101a', .4), tief(um1, .8), misch(um1, '#ffffff', .25));
  form(c, `M-12 ${-60-h} Q-30 ${-44-h} ${-28-z*1.1} ${-18+w2} L${-20-z*.8} ${-14+w} L-6 ${-20-h} L8 ${-58-h}Z`, um1, tief(um1), hell(um1), 4, 4);
  // Beine und Stiefel
  const bein = misch('#2d4148', f('beine', '#2d4148'), .3), schuh = misch('#6a4128', f('fuesse', '#6a4128'), .5);
  for(const [bx, s] of [[-7, -t],[8, t]]){ const fx = bx+s*9, fy = -Math.max(0, s)*7; glied(c, [[bx, -28-h],[bx+s*5+2, -15+fy*.5],[fx, -6+fy]], 8, bein, misch(bein, '#050a0c', .6)); form(c, `M${fx-6} ${-13+fy} L${fx+5} ${-13+fy} L${fx+6} ${-5+fy} Q${fx+13} ${-4+fy} ${fx+12} ${1+fy} L${fx-7} ${1+fy}Z`, schuh, misch(schuh, '#100804', .65), '#e8b88a', 3, 2); if(stark('fuesse')) leucht(c, fx+2, -9+fy, 2, HELDFARBE(aus.fuesse)); }
  c.translate(0, -h);
  // hinterer Arm
  glied(c, [[-14,-52],[-20-t*3,-42],[-15-t*8,-33]], 7, kl, tief(kl)); form(c, kreisPfad(-15-t*8, -32, 5), met('arme'), '#26343c', '#eaf6fc', 2, 2);
  // Rumpf: Waffenrock, Brustpanzer, Gürtel
  form(c, `M-14 -34 L14 -34 L${17+t*2} -14 L8 -17 L${3+t} -9 L-5 -16 L${-15+t*2} -13Z`, kl, tief(kl), hell(kl)); linie(c, `M${17+t*2} -14 L8 -17 L${3+t} -9 L-5 -16 L${-15+t*2} -13`, rand, 2);
  form(c, 'M-16 -59 Q0 -65 17 -59 L15 -42 L11 -32 L-11 -32 L-14 -42Z', met('brust'), '#22313a', '#f0faff'); linie(c, 'M1 -59 L1 -34 M-12 -46 Q1 -39 14 -46', '#22313a', 1.8, .8); form(c, 'M1 -56 L7 -49 L1 -41 L-5 -49Z', f('amulett', '#3fd8c4'), misch(f('amulett', '#3fd8c4'), '#04100e', .6), '#ffffff', 2, 2); leucht(c, 1, -49, stark('amulett') || stark('brust') ? 3.4 : 2.2, f('amulett', '#5ff0dc'));
  form(c, 'M-13 -36 L14 -36 L14 -30 L-13 -30Z', '#6b4327', '#26140a', '#d09a64', 2, 1); form(c, 'M-3 -38 L6 -38 L6 -28 L-3 -28Z', rand, misch(rand, '#1a1008', .65), '#ffffff', 2, 2);
  // Schal, flattert nach hinten
  form(c, `M-10 -62 Q-30 ${-68+w} ${-44-z} ${-58+w} L${-56-z*1.3} ${-60+w2*1.6} L${-48-z*1.2} ${-51+w2} L${-55-z*1.2} ${-44+w2*1.4} Q-28 ${-48+w} -9 -53Z`, sch, tief(sch, .5), hell(sch), 3, 4);
  // Waffe in der vorderen Hand
  const wf = f('waffe', '#8ae8ff'), ax = 21+t*7, ay = -36+Math.abs(t)*2; c.save(); c.translate(ax, ay); c.rotate(.42+t*.16+(laeuft ? .2 : Math.sin(zeit*2.5)*.03));
  if(aus.waffe >= 2){ c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= .5; c.strokeStyle = wf; c.lineCap = 'round'; for(const b of [17, 10]){ c.lineWidth = b; c.globalAlpha *= .6; c.beginPath(); c.moveTo(0,-10); c.lineTo(0,-46); c.stroke(); } c.restore(); }
  if(stil.waffe === 'schwert'){
  form(c, 'M-4.500 -6 L-5.500 -40 L0 -55 L5.500 -40 L4.500 -6Z', '#d4e8f0', '#4a7488', '#ffffff', 4, 1); linie(c, 'M0 -9 L0 -44', wf, 2.4); linie(c, 'M0 -9 L0 -44', '#ffffff', .9);
  form(c, 'M-11 -8 Q0 -3 11 -8 L10 -2 Q0 3 -10 -2Z', rand, misch(rand, '#1a1008', .65), '#ffffff', 2, 2); form(c, 'M-2.500 -1 L2.500 -1 L2.500 11 L-2.500 11Z', '#5a3420', '#1e0e06', null, 1, 1); auge(c, 0, 12, 3, wf);
  } else WAFFE[stil.waffe](c, stil.f, rand);
  c.restore();
  glied(c, [[15,-53],[23+t*2,-44],[ax,ay]], 7, misch(kl, '#ffffff', .06), tief(kl)); form(c, kreisPfad(ax, ay, 5.5), met('arme'), '#26343c', '#ffffff', 2, 2); if(stark('arme')) leucht(c, ax, ay, 2, HELDFARBE(aus.arme));
  // Schulterplatten
  for(const s of [-1, 1]){ const m = met('schultern'), X = v => 1+s*v; form(c, `M${X(8)} -63 Q${X(20)} -70 ${X(27)} -58 L${X(24)} -49 Q${X(16)} -47 ${X(11)} -53Z`, m, misch(m, '#0a1418', .65), s < 0 ? '#f4fcff' : misch(m, '#ffffff', .4), 3, 3); linie(c, `M${X(13)} -52 Q${X(18)} -49 ${X(24)} -51`, f('schultern', '#e8b84a'), 2); if(aus.schultern >= 2) form(c, `M${X(20)} -65 L${X(29)} -76 L${X(27)} -60Z`, '#f0e4c0', '#84704a', null, 2, 2); }
  // Kopf: Kapuze, dunkles Gesicht, leuchtende Augen
  if(stil.kopf === 'kapuze'){
  form(c, `M-4 -101 Q26 -102 28 -76 Q28 -61 12 -58 Q-9 -56 -18 -65 Q-23 -79 -15 -90 Q-15 -97 ${-29-z*.4} ${-101+w*.6} Q-16 -108 -4 -101Z`, misch(um1, '#4affe0', .2), tief(um1), '#b0fff0');
  form(c, 'M8 -93 Q25 -91 24 -75 Q22 -63 9 -62 Q-6 -63 -7 -76 Q-6 -90 8 -93Z', '#081211', '#020505', null); linie(c, 'M8 -93 Q25 -91 24 -75 Q22 -63 9 -62 Q-6 -63 -7 -76 Q-6 -90 8 -93Z', rand, 2.6);
  schlitz(c, 4, -76, 4.4, '#ffe06a'); schlitz(c, 16, -76, 4.4, '#ffe06a', -1); flaeche(c, 'M-3 -68 Q9 -63 22 -68 Q18 -60 9 -60 Q0 -60 -3 -68Z', '#1c4f4a');
  } else KOPF(c, stil, z, w);
  if(hat('helm')){ const m = met('helm'); form(c, 'M-11 -86 Q8 -96 27 -84 L25 -78 Q8 -88 -10 -80Z', m, misch(m, '#0a1418', .65), '#ffffff', 2, 2); form(c, 'M4 -90 L9 -104 L14 -89 L9 -83Z', HELDFARBE(aus.helm), misch(HELDFARBE(aus.helm), '#100808', .6), '#ffffff', 2, 2); if(aus.helm >= 2) form(c, 'M-9 -86 Q-24 -92 -22 -108 Q-13 -100 -3 -92Z M25 -85 Q36 -92 33 -107 Q27 -99 19 -91Z', '#f0e4c0', '#84704a', '#ffffff', 2, 2); if(stark('helm')) leucht(c, 9, -92, 3, HELDFARBE(aus.helm)); }
  form(c, 'M-15 -63 Q4 -53 24 -62 L23 -54 Q4 -45 -16 -54Z', misch(sch, '#ffffff', .06), tief(sch, .5), hell(sch), 3, 3);
  c.restore();
}

// Kleine Zeichen für Karte und Leisten
const ZEICHEN = {
  hier:'<path d="M24 45C12 30 9 25 9 18a15 15 0 0 1 30 0c0 7-3 12-15 27z" fill="#ff6a3d"/><circle cx="24" cy="18" r="6" fill="#edf0df"/>',
  sprung:'<g fill="none" stroke-linecap="round"><ellipse cx="24" cy="24" rx="14" ry="19" stroke="#7fe8d4" stroke-width="5"/><path d="M24 14c6 2 7 10 2 14-4 3-8 0-7-4 1-3 5-3 6 0" stroke="#edf0df" stroke-width="4"/></g>',
  wirbel:'<path d="M24 6a18 18 0 0 1 17 13l-9-2A12 12 0 0 0 20 12zM42 27a18 18 0 0 1-20 15l6-7a12 12 0 0 0 9-10zM9 36A18 18 0 0 1 11 11l3 9a12 12 0 0 0 3 13z" fill="#edf0df"/><circle cx="24" cy="24" r="4" fill="#7fd0c0"/>',
  feuer:'<path d="M25 3c3 9 14 13 14 26a15 15 0 0 1-30 0c0-7 4-10 6-16 3 2 4 5 4 8 4-4 7-10 6-18z" fill="#ff6a3d"/><path d="M24 23c2 5 7 7 7 13a7 7 0 0 1-14 0c0-5 5-7 7-13z" fill="#ffd97a"/>',
  frost:'<g stroke="#8fdcf0" stroke-width="4" stroke-linecap="round" fill="none"><path d="M24 5v38M7.500 14.500l33 19M40.500 14.500l-33 19"/><path d="M18 8l6 6 6-6M18 40l6-6 6 6"/></g>',
  blitz:'<path d="M29 2L9 27h12l-4 19 22-27H26z" fill="#ffe97a"/>',
  gift:'<path d="M6 32c0-9 9-7 12-13s5-13 11-9 0 10 6 13 9 5 7 12-10 8-19 8S6 41 6 32z" fill="#a8d84a"/><circle cx="19" cy="31" r="4" fill="#4d6b1c"/><circle cx="31" cy="34" r="3" fill="#4d6b1c"/><circle cx="28" cy="20" r="2.500" fill="#4d6b1c"/>',
  sterne:'<circle cx="24" cy="24" r="17" stroke="#8a7440" stroke-width="2.500" fill="none"/><path d="M24 1l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1zM10 26l3 5 5 1-4 4 1 6-5-3-5 3 1-6-4-4 5-1zM38 26l3 5 5 1-4 4 1 6-5-3-5 3 1-6-4-4 5-1z" fill="#f4c752"/>',
  pfeile:'<path d="M5 11l24 1-5-8 20 13-20 12 5-8-24-2zM3 31l16 1-4-6 15 9-15 9 4-6-16-1z" fill="#c9a6ff"/>',
  donner:'<path d="M17 2h13l-2 15 12 5v6H14z" fill="#b98a52"/><path d="M3 33h11l4 5 5-7 6 9 4-7h12v4H35l-6 9-6-9-5 7-6-7H3z" fill="#f4c752"/>',
  nova:'<circle cx="24" cy="24" r="19" stroke="#8fdcf0" stroke-width="4" fill="none"/><circle cx="24" cy="24" r="11" stroke="#e4fbff" stroke-width="2.500" fill="none"/><path d="M24 1l3 9h-6zM24 47l3-9h-6zM1 24l9-3v6zM47 24l-9-3v6z" fill="#e4fbff"/>',
  bumerang:'<path d="M6 40L22 8q3-4 6 0l15 32q-7 5-10 0L25 22 16 41q-5 4-10-1z" fill="#c98a4b"/><path d="M12 38L25 13l12 25" stroke="#f0c890" stroke-width="2.500" fill="none"/>',
  meteor:'<path d="M46 2L30 34 14 18z" fill="#ff8a4a"/><path d="M40 8L26 32 16 22z" fill="#ffe08a"/><circle cx="16" cy="32" r="13" fill="#7a4a3a"/><circle cx="12" cy="29" r="3.500" fill="#4a2a22"/><circle cx="20" cy="36" r="2.500" fill="#4a2a22"/>',
  loch:'<g fill="none" stroke-width="4" stroke-linecap="round"><path d="M24 4c14 0 20 10 18 20M44 28c-4 13-16 17-25 14M14 40C2 34 2 20 8 13" stroke="#c79bff"/><path d="M24 12c8 0 12 6 11 12M34 30c-4 6-12 6-16 3M13 27c-1-6 2-10 5-12" stroke="#7a4bd0"/></g><circle cx="24" cy="24" r="7" fill="#08040f" stroke="#e6c8ff" stroke-width="2"/>',
  strahl:'<path d="M12 36L46 2" stroke="#ffe97a" stroke-width="9" stroke-linecap="round"/><path d="M12 36L46 2" stroke="#fffdf0" stroke-width="3"/><circle cx="12" cy="36" r="9" fill="#f4c752"/><circle cx="12" cy="36" r="4.500" fill="#fffdf0"/>',
  wolf:'<path d="M6 4l11 10h14L42 4l-1 21-8 9-5 11h-8l-5-11-8-9z" fill="#9fecd8"/><path d="M24 14v31h4l5-11 8-9 1-21-11 10z" fill="#559f90"/><path d="M13 23l7 3-6 2zM35 23l-7 3 6 2zM21 38h6l-3 4z" fill="#12302a"/>',
  minen:'<path d="M24 3v42M3 24h42M9 9l30 30M39 9L9 39" stroke="#8b8f86" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="24" r="14" fill="#4a4a48"/><circle cx="20" cy="20" r="7" fill="#77766f"/><circle cx="24" cy="24" r="4.500" fill="#ff6a3d"/>',
  atem:'<path d="M2 16l14-8 4 6 8 2-2 8-10 3-12-3z" fill="#a83b2b"/><circle cx="15" cy="15" r="2" fill="#ffe08a"/><path d="M22 26c10-4 16-14 25-14-4 5-2 7 0 9-5 1-5 4-1 8-6 0-8 3-6 9-7-2-14-4-18-12z" fill="#ff8a3d"/><path d="M24 26c7-2 11-6 16-7-3 4-3 7-1 12-6-1-11-1-15-5z" fill="#ffe08a"/>',
  schild:'<path d="M24 2l18 6v14c0 12-8 20-18 24C14 42 6 34 6 22V8z" fill="#5a8fc8"/><path d="M24 2v44C14 42 6 34 6 22V8z" fill="#8fc8ff"/><path d="M21 12h6v8h8v6h-8v11h-6V26h-8v-6h8z" fill="#fff"/>',
  igel:'<path d="M4 30L2 20l8 3-1-11 8 6 3-12 6 9 7-9 1 12 9-3-3 9 7 3-6 5z" fill="#a8743a"/><path d="M6 32c2-9 10-13 19-13s16 5 18 13c1 6-3 8-8 8H14c-6 0-9-3-8-8z" fill="#e0b070"/><path d="M34 26c5 0 10 4 12 8-3 5-8 6-13 5z" fill="#f4dcb4"/><circle cx="37" cy="31" r="2" fill="#221408"/><circle cx="46" cy="34" r="2.500" fill="#221408"/>',
  heilkreis:'<ellipse cx="24" cy="36" rx="21" ry="9" fill="none" stroke="#5fe08a" stroke-width="4"/><ellipse cx="24" cy="36" rx="12" ry="4.500" fill="#5fe08a55"/><path d="M24 32C10 23 9 14 13 9c4-4 9-2 11 3 2-5 7-7 11-3 4 5 3 14-11 23z" fill="#8ff0a0"/><path d="M22 12h4v4h4v4h-4v4h-4v-4h-4v-4h4z" fill="#fff"/>',
  rauch:'<circle cx="15" cy="29" r="12" fill="#6e6684"/><circle cx="33" cy="30" r="12" fill="#8a82a0"/><circle cx="24" cy="18" r="13" fill="#b8b0c8"/><circle cx="19" cy="34" r="9" fill="#a8a0ba"/><path d="M17 20l6 2-6 3zM31 20l-6 2 6 3z" fill="#241c38"/>',
  wind:'<g fill="none" stroke-linecap="round" stroke-width="5"><path d="M4 17h25c9 0 9-12 1-12-4 0-6 3-5 6" stroke="#d8f0ff"/><path d="M8 26h32c8 0 8 13 0 13-4 0-6-3-5-6" stroke="#8fc8e8"/><path d="M3 35h19c6 0 6 9 0 9" stroke="#b8e0f4"/></g>',
  geist:'<path d="M8 44V20C8 9 15 3 24 3s16 6 16 17v24l-6-5-5 5-5-5-5 5-5-5z" fill="#eafcff"/><path d="M30 5c6 3 10 8 10 15v24l-6-5-3 3z" fill="#a8dcec"/><circle cx="18" cy="20" r="3.500" fill="#1a3038"/><circle cx="30" cy="20" r="3.500" fill="#1a3038"/><path d="M20 28q4 4 8 0" stroke="#1a3038" stroke-width="2.500" fill="none" stroke-linecap="round"/><circle cx="13" cy="26" r="2.500" fill="#ff9ab0"/><circle cx="35" cy="26" r="2.500" fill="#ff9ab0"/>',
  ranken:'<path d="M8 46C6 34 18 32 16 22S24 8 34 4c-6 8-8 12-7 19s-8 11-6 23z" fill="#4f9a3a"/><path d="M26 46c0-9 10-9 10-18 0-6 4-9 9-11-3 5-3 8-3 12 0 8-7 9-7 17z" fill="#7fd45a"/><path d="M15 27L5 24l9-3zM25 15l-9-5 11 0zM35 34l9 2-8 4zM36 24l-8-3 9-2z" fill="#e4ffd0"/><circle cx="34" cy="5" r="4" fill="#ff8ab0"/>',
  hammer:'<path d="M21 20h7v26h-7z" fill="#a8683a"/><path d="M21 30h7v4h-7zM21 39h7v4h-7z" fill="#6e3f20"/><path d="M5 4h36l3 4v12l-3 4H5l-3-4V8z" fill="#aab6b8"/><path d="M5 4h36l3 4H2z" fill="#edf4f2"/><path d="M12 4h5v20h-5zM31 4h5v20h-5z" fill="#ffd08a"/>',
  turm:'<path d="M14 20h20l4 26H10z" fill="#8a7fa8"/><path d="M24 20h10l4 26H24z" fill="#5f5580"/><path d="M10 12h6v4h5v-4h6v4h5v-4h6v10H10z" fill="#b8aed6"/><path d="M20 46v-9q4-6 8 0v9z" fill="#241c38"/><path d="M24 0l4 6-4 6-4-6z" fill="#ff9ae0"/><circle cx="24" cy="6" r="1.800" fill="#fff"/>',
  tornado:'<path d="M3 8c0-8 42-8 42 0 0 6-42 6-42 0z" fill="#d8f4ee"/><path d="M8 17c4 5 30 4 34-2-1 9-26 11-34 2z" fill="#a6d8d0"/><path d="M13 26c4 4 20 3 24-2-1 8-18 10-24 2z" fill="#7fb8b2"/><path d="M19 34c3 3 11 2 14-1-2 6-10 7-14 1z" fill="#5f9a96"/><path d="M23 41c2 2 5 1 7-1-1 5-4 7-9 7 2-2 3-4 2-6z" fill="#4a807e"/>',
  gewitter:'<path d="M12 24a9 9 0 0 1 1-18 12 12 0 0 1 22 2 8 8 0 0 1 1 16z" fill="#a9b8c4"/><path d="M18 22l-7 13h6l-3 12 13-17h-7l4-8zM33 23l-5 9h5l-2 9 9-13h-5l3-5z" fill="#ffe97a"/>',
  zeit:'<path d="M9 3h30v5H9zM9 40h30v5H9z" fill="#c98a4b"/><path d="M13 9h22c0 9-7 11-7 15s7 6 7 15H13c0-9 7-11 7-15s-7-6-7-15z" fill="#e6c8ff"/><path d="M17 38c1-6 5-7 7-9 2 2 6 3 7 9zM19 17h10l-5 6z" fill="#8a5bc0"/>',
  schatten:'<path d="M32 4q10 5 9 18l4 21H22l3-21Q23 9 32 4z" fill="#4a2f6e"/><path d="M17 5q10 5 9 17l5 22H3l5-22Q7 10 17 5z" fill="#9b6fd6"/><path d="M12 17l5 2-4 2zM22 17l-5 2 4 2z" fill="#fff"/>',
  flut:'<path d="M2 40C2 20 14 6 30 8c9 1 14 8 13 15-3-6-11-7-14-2-4 7 3 16 17 16v5H2z" fill="#4fb4cf"/><path d="M8 38C9 23 18 12 30 13c-9 3-12 15-3 25z" fill="#e4fbff"/>',
  kampf:'<path d="M8 6l20 22-4 4L6 12zM40 6L20 28l4 4 18-20z" fill="#dfe6dc"/><path d="M8 34l6-6 6 6-8 8zM40 34l-6-6-6 6 8 8z" fill="#ff6a3d"/>',
  lager:'<path d="M8 40l32-10M8 30l32 10" stroke="#8a5a34" stroke-width="6" stroke-linecap="round"/><path d="M24 4c3 8 12 11 12 21a12 12 0 0 1-24 0c0-5 3-8 5-11 1 3 3 4 4 4 0-5 0-9 3-14z" fill="#ff8a3d"/><path d="M24 18c2 4 6 6 6 11a6 6 0 0 1-12 0c0-4 4-6 6-11z" fill="#ffd86a"/>',
  elite:'<path d="M9 28c0-9 6-13 15-13s15 4 15 13c0 6-3 8-6 9l-1 8H16l-1-8c-3-1-6-3-6-9z" fill="#edf0df"/><path d="M10 20C4 17 3 10 5 4c3 5 7 6 12 11zM38 20c6-3 7-10 5-16-3 5-7 6-12 11z" fill="#c79bff"/><circle cx="18" cy="29" r="4" fill="#8a4fe0"/><circle cx="30" cy="29" r="4" fill="#8a4fe0"/>',
  mini:'<path d="M12 14L9 5l9 5 6-7 6 7 9-5-3 9z" fill="#cfd6d0"/><path d="M9 28c0-8 6-11 15-11s15 3 15 11c0 6-3 8-6 9l-1 8H16l-1-8c-3-1-6-3-6-9z" fill="#edf0df"/><path d="M13 26l8 3-4 4zM35 26l-8 3 4 4z" fill="#ff8a3d"/>',
  fund:'<path d="M16 13h16l8 20c2 7-3 11-8 11H16c-5 0-10-4-8-11z" fill="#8a5a34"/><path d="M14 6h20l-4 8H18z" fill="#b9814f"/><path d="M20 26c0-6 9-6 9 0 0 4-4 3-4 7M25 37v2" stroke="#fff3c4" stroke-width="3.500" fill="none" stroke-linecap="round"/>',
  gold:'<ellipse cx="18" cy="34" rx="13" ry="7" fill="#b9812a"/><ellipse cx="18" cy="30" rx="13" ry="7" fill="#f4c752"/><ellipse cx="30" cy="20" rx="13" ry="7" fill="#b9812a"/><ellipse cx="30" cy="16" rx="13" ry="7" fill="#f4c752"/>',
  stufe:'<path d="M24 4l17 17H31v10H17V21H7z" fill="#8fe3a8"/><path d="M17 36h14v7H17z" fill="#4fae7a"/>',
  fluch:'<path d="M24 3l5 13 14-3-9 11 9 11-14-3-5 13-5-13-14 3 9-11-9-11 14 3z" fill="#b0305a"/><circle cx="24" cy="24" r="6" fill="#1a0a12"/><circle cx="24" cy="24" r="2.500" fill="#ff9ab8"/>',
  frage:'<path d="M4 9c8-3 14-2 20 2 6-4 12-5 20-2v29c-8-3-14-2-20 2-6-4-12-5-20-2z" fill="#f1eddb"/><path d="M24 11v29" stroke="#7a5b3c" stroke-width="3"/><path d="M9 17h10M9 24h10M29 17h10M29 24h10" stroke="#7a5b3c" stroke-width="2.500"/>',
  boss:'<path d="M7 16L4 3l10 7L24 1l10 9 10-7-3 13z" fill="#f4c752"/><path d="M9 28c0-8 6-11 15-11s15 3 15 11c0 6-3 8-6 9l-1 8H16l-1-8c-3-1-6-3-6-9z" fill="#edf0df"/><circle cx="18" cy="29" r="4" fill="#d8402f"/><circle cx="30" cy="29" r="4" fill="#d8402f"/>',
  truhe:'<path d="M5 22C5 10 12 8 24 8s19 2 19 14z" fill="#a5683a"/><path d="M5 24h38v17H5z" fill="#83502b"/><path d="M20 20h8v10h-8z" fill="#f4c752"/>',
  schatz:'<path d="M12 8h24l9 12-21 24L3 20z" fill="#ff8d5c"/><path d="M12 8l5 12 7 24 7-24 5-12M3 20h42" stroke="#7d2c12" stroke-width="2.500" fill="none"/>'
};
const zeichen = n => `<svg viewBox="0 0 48 48" aria-hidden="true">${ZEICHEN[n]}</svg>`;

const SLOTPFAD = {
  waffe:'M41 4l3 3-22 26 4 4-4 4-5-5-8 8-5-5 8-8-5-5 4-4 4 4z', helm:'M8 28C8 12 15 5 24 5s16 7 16 23v12H29V28H19v12H8z', schultern:'M22 14v22l-10 2C4 34 4 18 14 11zM26 14v22l10 2c8-4 8-20-2-27z', brust:'M13 6l6 5h10l6-5 8 8-6 8v20H11V22l-6-8z',
  arme:'M14 44V26L8 17l4-3 5 6V6h5v13h2V4h5v15h2V7h5v13h2v-7h4v14l-6 9v8z', beine:'M12 4h24l3 40H27l-3-24-3 24H9z', fuesse:'M14 4h13v22l14 8v9H12z', amulett:'M9 4c0 14 6 20 12 23a9 9 0 1 0 6 0C33 24 39 18 39 4h-4c0 11-5 17-11 20C18 21 13 15 13 4z',
  ohrring:'M14 4c6 0 9 8 3 11v5l6 9-8 13-8-13 6-9v-5h4c2-2 1-7-3-7zM35 4c6 0 9 8 3 11v5l6 9-8 13-8-13 6-9v-5h4c2-2 1-7-3-7z', ring:'M18 4h12l5 7-6 6a14 14 0 1 1-10 0l-6-6zM24 21a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'
};
const slotBild = s => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${SLOTPFAD[s]}" fill="var(--f,#6d8276)" fill-rule="evenodd"/></svg>`;
const ICON = {};
for(const n in ZEICHEN){ ICON[n] = new Image(); ICON[n].src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 48 48">${ZEICHEN[n]}</svg>`); }
