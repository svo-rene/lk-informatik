'use strict';
// Spiellogik: L = gespeicherter Lauf, R = aktueller Raum, P = Spielfigur, S = berechnete Werte
let L = null, R = null, S = null, modus = 'start', pause = false, zeit = 0, FRAGEN = { themen:[], fragen:[] };
const P = { x:0, y:0, r:16, hp:100, dx:0, dy:0, dir:1, laeuft:false, laufzeit:0, unverwundbar:0, blitz:0 };
const T = {};                                    // Zeitgeber der Skills
const zf = (a=1, b=0) => b + Math.random()*(a-b), zi = n => Math.floor(Math.random()*n), aus = a => a[zi(a.length)];
const abst = (a, b) => Math.hypot(a.x-b.x, a.y-b.y);
const mische = a => { a = [...a]; for(let i=a.length-1;i>0;i--){ const j = zi(i+1); [a[i],a[j]] = [a[j],a[i]]; } return a; };
const ruhigeBilder = matchMedia('(prefers-reduced-motion: reduce)').matches;
const speicher = { hol(k, s){ try{ return JSON.parse(localStorage.getItem(k)) ?? s; }catch{ return s; } }, setz(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch{} } };

/* ---------- Ton ---------- */
let audio = null, stumm = speicher.hol('tw-stumm', false);
function ton(f, d=.1, art='sine', laut=.08, ziel=f){
  if(stumm || !audio || modus !== 'spiel') return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = art; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, ziel), t+d);
  g.gain.setValueAtTime(laut*1.5, t); g.gain.exponentialRampToValueAtTime(.0001, t+d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t+d);
}
const klang = { dash:()=>ton(260, .12, 'triangle', .08), xp:()=>ton(700+zf(200), .05, 'sine', .025), stufe:()=>[523,659,784].forEach((f,i)=>setTimeout(()=>ton(f,.2,'triangle',.1), i*90)), gut:()=>[660,880].forEach((f,i)=>setTimeout(()=>ton(f,.16,'triangle',.12), i*90)),
  falsch:()=>ton(200,.3,'triangle',.13,120), weh:()=>ton(150,.14,'square',.05,70), schlag:()=>ton(90,.3,'sawtooth',.07,35), gold:()=>ton(1100,.12,'triangle',.06,1500), tuer:()=>ton(180,.25,'triangle',.1,260), sprung:()=>{ ton(240,.35,'sine',.09,900); setTimeout(()=>ton(900,.3,'triangle',.06,1300), 160); } };

/* ---------- Werte aus Talenten und Items ---------- */
let KA = new Set();                               // krasse Talente, die gerade einen Platz haben
const tal = id => TALENT[id].krass ? +KA.has(id) : L.talente[id] || 0;
const inEbene = e => TALENTE[e].k.reduce((s, t) => s+(L.talente[t.id] || 0), 0);
const ebeneAuf = e => TALENTE.slice(0, e).every((x, i) => x.nimm || inEbene(i) >= EBENE_AB);
const krasse = () => Object.keys(L.talente).filter(id => TALENT[id].krass);
const krassPlaetze = () => Math.max(0, TALENTE.filter((e, i) => e.krass && ebeneAuf(i)).length + (L.weg === 'viel' ? 1 : L.weg === 'spez' ? -1 : 0));
const nimmMax = e => TALENTE[e].krass && L.weg === 'viel' ? 2 : TALENTE[e].nimm;
const gewaehlt = e => TALENTE[e].k.filter(t => L.talente[t.id]);
// Warum geht dieses Talent gerade nicht? Leer heißt: es geht. „tausch“ heißt: nur im Tausch gegen ein anderes derselben Ebene.
function sperre(t){
  const r = L.talente[t.id] || 0; if(r >= t.max) return 'gelernt';
  if(!ebeneAuf(t.ebene)){ const e = TALENTE.findIndex((x, i) => !x.nimm && inEbene(i) < EBENE_AB); return `Erst ${EBENE_AB-inEbene(e)} ${EBENE_AB-inEbene(e) === 1 ? 'Punkt' : 'Punkte'} mehr in Ebene ${e+1}`; }
  if(t.nimm && gewaehlt(t.ebene).length >= nimmMax(t.ebene)) return 'tausch'; if(t.krass && krasse().length >= krassPlaetze()) return krassPlaetze() ? 'Du hast schon alle krassen Talente vergeben' : 'Als Spezialist fehlt dir der Platz für ein krasses Talent'; return L.punkte ? '' : 'Kein Punkt frei';
}
const hat = id => Object.values(L.items).some(i => i && (i.leg === id || i.leg2 === id));
// Rechnet alle Werte des Helden aus, ohne etwas zu verändern. So lassen sich auch Vergleiche anstellen.
function werteJetzt(){
  KA = new Set(krasse().slice(0, krassPlaetze())); berechneSkills();
  const M = { schaden:1, leben:1, flaeche:1, tempo:1, takt:1, erlitten:1 }, dazu = (m, n=1) => { for(const k in m) M[k] *= Math.pow(1+m[k], n); };
  const s = { schaden:0, leben:100 + (L.level-1)*5, flaeche:0, tempo:0, takt:0, krit:.05, regen:1, panzer:0 };
  for(const id in L.talente){ const n = tal(id), t = TALENT[id]; if(!n) continue; for(const k in t.w) s[k] += n*t.w[k]; dazu(t.m, n); } if(L.weg) dazu(WEG[L.weg][2]);
  for(const id of teamAn()){ for(const [k, v] of Object.entries(TEAM[id].gabe[1])) s[k] += v; const a = L.team[id].aura; if(a) for(const [k, v] of Object.entries(auraWerte(a))) s[k] += v; }
  const trag = tal('traeger') ? 1.6 : 1; for(const i of Object.values(L.items)) if(i) for(const [k, v] of i.werte) s[k] += v*trag;
  if(tal('asket')){ const leer = Object.keys(PLAETZE).filter(p => !L.items[p]).length; M.schaden *= 1+.12*leer; M.erlitten *= 1-.03*leer; }
  let mal = 1, keineHeilung = !!tal('raub'); for(const p of L.plaetze) if(wirkt(p)){ mal += SM[p.skill].leben; s.tempo += SM[p.skill].lauf; s.panzer += SM[p.skill].hart || 0; s.regen *= 1+(SM[p.skill].frisch2 || 0); M.erlitten *= 1+(SM[p.skill].mehrweh || 0); if(SM[p.skill].wenigheil) keineHeilung = true; } mal = Math.max(.3, mal);
  if(hat('sturmstiefel') && aktiv('wirbel')) s.tempo += .5;
  if(hat('overclock')) s.tempo += .1*Math.min(5, L.serie);
  if(hat('schnecke')) s.tempo -= .1; if(hat('taschen')) s.tempo -= .1; if(hat('schildkroete')){ s.tempo -= .2; M.erlitten *= .6; } if(hat('wildaxt')) M.erlitten *= 1.6;
  if(hat('steinherz')) s.tempo -= .1; if(hat('ritter')) s.tempo -= .1; if(hat('rennschuhe')) M.leben *= .85; if(hat('quellamulett')) M.leben *= .85;
  if(hat('baerenfell')){ M.leben *= 1.6; keineHeilung = true; } if(hat('sprung')) M.leben *= .85; if(hat('goldhand')) M.leben *= .85; if(hat('herzring')) s.regen *= .5;
  if(R?.segen) for(const k in SCHREIN[R.segen.k].w) s[k] += SCHREIN[R.segen.k].w[k];
  s.leben = Math.max(20, Math.round(s.leben*mal*M.leben)); if(tal('koloss')) M.schaden *= 1+Math.min(1.2, s.leben*.002); if(keineHeilung) s.regen = 0;
  for(const k of ['schaden','flaeche','tempo','takt']) s[k] = (1+s[k])*M[k]-1; s.panzer = Math.min(.85, 1-(1-Math.min(.7, s.panzer))*M.erlitten); s.krit = Math.min(.8, s.krit); s.tempo = klemm(s.tempo, -.5, 1.5);
  return s;
}
function berechne(){
  const vorher = S ? S.leben : 0; S = werteJetzt();
  if(vorher && S.leben > vorher) P.hp += S.leben - vorher;
  P.hp = Math.min(P.hp, S.leben);
}
// Wie ändern sich die Werte, wenn man etwas tut? tue() darf L verändern, danach wird alles zurückgesetzt.
function vorherNachher(tue){
  const a = werteJetzt(), merk = JSON.stringify({ i:L.items, t:L.talente, p:L.plaetze, w:L.wahl, g:L.weg, u:L.punkte }); tue(); const b = werteJetzt();
  const m = JSON.parse(merk); L.items = m.i; L.talente = m.t; L.plaetze = m.p; L.wahl = m.w; L.weg = m.g; L.punkte = m.u; werteJetzt();
  a.flaeche = weitung(a.flaeche); b.flaeche = weitung(b.flaeche);   // gezeigt wird, was wirklich ankommt
  return Object.keys(EIGEN).filter(k => EIGEN[k].f(a[k]) !== EIGEN[k].f(b[k])).map(k => ({ k, a:a[k], b:b[k], gut:b[k] > a[k] })).sort((x, y) => y.gut-x.gut);
}
const plaetzeFuer = i => i.slot === 'ring' ? ['ring1','ring2'] : [i.slot];
function kraft(){                                // alles, was den Schaden gerade verändert
  let m = (1 + S.schaden);
  if(P.laufzeit > .8) m += tal('schwung')*.07;
  if(tal('wind')) m += Math.max(0, S.tempo);
  if(hat('stapel')) m += Math.min(1, R.siege*.02);
  if(hat('rechner')) m += Math.min(1, L.gold/1000);
  if(tal('meute')) m += Math.min(.4, R.gegner.length*.01);
  if(tal('einklang')) m += .12*KN.size;
  if(hat('atlas')) m += klemm((S.leben-100)*.002, 0, .8);
  if(hat('perpetuum')) m += Math.min(.8, P.laufzeit*.1);
  // Faktoren der Entweder-oder-Talente
  m *= 1+(R?.mut || 0); if(hat('wildaxt')) m *= 2; if(hat('engel')) m *= .85; if(hat('schatzhelm')) m *= .85;
  if(tal('nachhall')) m *= P.nachhall > zeit ? 1.6 : .9;
  if(P.trommel > zeit) m *= 1+P.trommelK;
  if(tal('sturm')) m *= P.laeuft || P.dash > 0 ? 1.6 : .4;
  if(tal('wurzel')) m *= P.laeuft ? .65 : 2;
  if(tal('abgrund') && P.hp < S.leben*.5) m *= 1.5;
  if(tal('bluete')) m *= P.hp > S.leben*.9 ? 1.35 : .9;
  if(tal('rache') && P.rache > zeit) m *= 1.6;
  if(tal('lauf')) m *= L.serie ? 1+Math.min(.48, L.serie*.06) : .9;
  if(tal('rausch')) m *= 1+Math.min(.5, L.gold/4000);
  if(tal('fluch')) m *= fluchZahl() ? 1+Math.min(.72, .09*fluchZahl()) : .92;
  return m;
}
const xpBedarf = l => 45 + 30*(l-1);

/* ---------- Ebene als Karte aus Räumen ---------- */
const RI = { n:[0,-1,'s'], o:[1,0,'w'], s:[0,1,'n'], w:[-1,0,'o'] };
function baueEbene(n){
  const k = [], bei = (x, y) => k.find(r => r.x === x && r.y === y);
  const neu = (x, y, typ) => { const r = { id:k.length, x, y, typ, links:{}, tiefe:0, besucht:false, frei:false }; k.push(r); return r; };
  const verbinde = (a, d, b) => { a.links[d] = b.id; b.links[RI[d][2]] = a.id; };
  const freie = r => Object.keys(RI).filter(d => !bei(r.x+RI[d][0], r.y+RI[d][1]));
  neu(0, 0, 'lager');
  while(k.length < 12){
    const r = aus(k), d = aus(freie(r)); if(!d || Object.keys(r.links).length > 2) continue;
    const x = r.x+RI[d][0], y = r.y+RI[d][1]; if(Math.abs(x) > 3 || Math.abs(y) > 2) continue;
    verbinde(r, d, neu(x, y, 'kampf'));
  }
  for(const r of k) for(const d of ['o','s']){ const b = bei(r.x+RI[d][0], r.y+RI[d][1]); if(b && r.links[d] === undefined && Math.random() < .3) verbinde(r, d, b); }
  const weit = {0:0}, reihe = [0];
  for(const i of reihe) for(const j of Object.values(k[i].links)) if(!(j in weit)){ weit[j] = weit[i]+1; reihe.push(j); }
  // Boss an den entferntesten Raum
  for(const i of [...reihe].reverse()){
    const d = aus(freie(k[i])); if(!d || i === 0) continue;
    const b = neu(k[i].x+RI[d][0], k[i].y+RI[d][1], 'boss'); verbinde(k[i], d, b); weit[b.id] = 6; break;
  }
  const ferne = mische(k.filter(r => r.typ === 'kampf' && weit[r.id] >= 2));
  ferne.sort((a, b) => Object.keys(a.links).length - Object.keys(b.links).length);
  const minis = n > 3 ? mische([0,1,2,3,4,5,6,7,8]).slice(0, 3) : mische([0,1,2]).slice(0, 2).map(i => ((n-1)%3)*3+i); // im Endlosmodus drei aus allen Ebenen
  ferne.slice(0, minis.length).forEach((r, i) => { r.typ = 'mini'; r.mini = minis[i]; }); mische(ferne.slice(minis.length)).slice(0, 3).forEach(r => r.typ = 'elite');
  for(const r of k){ r.tiefe = (n-1)*TIEFE_JE_EBENE + Math.max(0, Math.min(5, weit[r.id]-1));
    richteEin(r); }
  if(!k.some(r => r.typ === 'boss') || k.filter(r => r.typ === 'mini').length < 2) return baueEbene(n);
  return k;
}
// Was es in einem Raum zu holen gibt, steht schon fest, bevor man ihn betritt: Die Türen zeigen es.
function richteEin(r, nochmal){
  if(r.typ === 'lager') return;
  r.art = zufallsArt(); r.extra = nochmal ? null : r.typ === 'boss' ? 'stufe' : Math.random() < .28 ? 'gold' : Math.random() < .25 ? 'stufe' : null;
  r.fluch = r.typ !== 'boss' && !nochmal && r.tiefe > 0 && Math.random() < .6 ? flueche() : null;
  r.schrein = (r.typ === 'kampf' || r.typ === 'elite') && Math.random() < .45 ? aus(Object.keys(SCHREIN)) : null;
  r.ereignis = (r.typ === 'kampf' || r.typ === 'elite') && Math.random() < (r.tiefe >= 18 ? .55 : r.tiefe >= 6 ? .3 : 0) ? aus(Object.keys(EREIGNIS)) : null;
}
const reich = () => L.reich ?? (L.ebene-1)%3, los = k => modus === 'spiel' && R.d.ereignis === k;
function flueche(){ const f = mische(Object.keys(FLUCH)), l = mische(Object.keys(LOHN)); return [[f[0], l[0]], [f[1], l[1]]]; }
// leere und schwache Plätze kommen öfter dran
const zufallsArt = () => PLAETZE[aus(Object.keys(PLAETZE).flatMap(p => Array(L?.items?.[p] ? 5-(L.items[p].rang || 0) : 7).fill(p)))];
// L.pakte = [[Fluch, Bonus], …], L.last sind die festen Flüche einer Endlos-Ebene
const verflucht = f => (L.pakte || []).filter(p => p[0] === f).length+(L.last || []).filter(x => x === f).length;
const bonus = l => (L.pakte || []).filter(p => p[1] === l).length;
const mehrDurch = k => 1+PAKT[k]*(k in FLUCH ? verflucht(k) : bonus(k));
const anstieg = k => modus !== 'spiel' ? 1 : 1+(ANSTIEG[k][L.ebene] || 0)*(R.d.typ === 'boss' ? ANSTIEG.boss[L.ebene] || 0 : 1)*Math.max(ANSTIEG.start[L.ebene] || 0, L.karte.filter(r => r.frei && r.typ !== 'lager').length-ANSTIEG.ab);
const fluchLast = () => 1+FLUCHLAST.je*Math.max(0, (L.pakte?.length || 0)-FLUCHLAST.ab);
const fluchZahl = () => (L.pakte?.length || 0)+(L.last?.length || 0);
const stapel = x => Math.floor(x)+(Math.random() < x%1 ? 1 : 0);
// Leute im Lager: da heißt angekommen, kennt heißt angesprochen
const istDa = id => !!L.leute?.[id] || !!LEUTE[id].ab(L);
const kennt = id => !!L.leute?.[id];
const neueLeute = () => modus === 'spiel' ? Object.keys(LEUTE).filter(id => istDa(id) && !kennt(id)) : [];
const imLager = () => R.d.typ === 'lager';
const fluchDa = r => r.fluch && kennt('morla');
const wachs = (b, t) => Math.pow(b, Math.min(t, 17))*Math.pow(1+(b-1)*.5, Math.max(0, t-17)); // im Endlosmodus flacher
function neuerLauf(themen, skill){
  L = { v:5, pakte:[], leute:{}, weg:null, team:{}, teamAn:[], hs:{}, ebene:1, karte:baueEbene(1), ort:0, funde:[], frei:0, joker:0, last:[], hp:100, gold:0, xp:0, level:1, punkte:0, talente:{}, plaetze:[{ skill, stufe:1, an:true }], wahl:{}, items:{}, serie:0, best:0, geschafft:0, themen, tode:0, siege:0, richtig:0, falsch:0, zeit:0, gewonnen:false };
  L.funde.push(neuerFund('waffe', 0, 3)); S = null; P.hp = 100; berechne(); modus = 'spiel'; betrete(0); sichere();
}
// Was noch am Boden liegt, gehört schon zum Spielstand. Sonst ginge es beim Neuladen verloren.
const stand = () => { L.hp = P.hp; const k = R ? R.kugeln.filter(k => !k.weg && ['fund','stufe','gold'].includes(k.art)) : [], n = a => k.filter(x => x.art === a);
  return k.length ? { ...L, funde:[...L.funde, ...n('fund').map(x => x.w)], frei:(L.frei || 0)+n('stufe').length, gold:L.gold+n('gold').reduce((s, x) => s+x.w, 0) } : L; };
// Mithelden. L.team[id] = { support, aura }, L.hs[skill] = { st:Stufe, z:[gekaufte Zusätze] }
const teamPlaetze = () => 1+(L.platz || 0);
const teamAn = () => (L.teamAn || []).slice(0, teamPlaetze());
const traeger = k => Object.keys(L.team).find(id => L.team[id][HSKILL[k].art] === k);
const mitDabei = k => { const id = traeger(k); return id && teamAn().includes(id) ? L.hs[k].st : 0; };
const zusatz = (k, z) => !!L.hs[k]?.z.includes(z);
const teamK = n => 1+.25*(n-1);
function auraWerte(k, st = L.hs[k]?.st || 1){ const h = HSKILL[k], w = {}, m = teamK(st)*(zusatz(k, 'stark') ? 1.5 : 1); for(const q in h.w) w[q] = h.w[q]*m; for(const z of L.hs[k]?.z || []) for(const [q, v] of Object.entries(h.z[z][2] || {})) w[q] = (w[q] || 0)+v; return w; }
const preisHeld = () => TEAM_PREIS[Object.keys(L.team).length] || 1500;
const preisLernen = () => 80;
const preisHStufe = k => Math.round(50*Math.pow(1.32, L.hs[k].st-1)/5)*5;
const preisZusatz = k => [150, 300, 500][L.hs[k].z.length];
const TT = {}, TP = {};                           // Takte und Orte der Mithelden
const teamKraft = k => (L.teamAn.includes('mira') ? 1.25 : 1)*Math.pow(1.13, (L.hs[k]?.st || 1)-1)*(1+L.level*.05)*kraft();
function teamSchritt(dt){
  const an = teamAn(), kampf = R.gegner.length > 0;
  an.forEach((id, i) => {
    const z = [[-54,22],[54,22],[-34,62],[34,62],[0,84]][i], o = TP[id] ||= { x:P.x, y:P.y, dir:1, ph:i, cd:i*.3 }; if(o.r !== R){ o.r = R; o.x = P.x+z[0]; o.y = P.y+z[1]; }
    const zx = klemm(P.x+z[0], 20, R.w-20), zy = klemm(P.y+z[1], 24, R.h-16), d = Math.hypot(zx-o.x, zy-o.y), v = Math.min(1, dt*(d > 160 ? 9 : 5)); if(d > 14){ o.x += (zx-o.x)*v; o.y += (zy-o.y)*v; if(Math.abs(zx-o.x) > 3) o.dir = zx < o.x ? -1 : 1; } o.rennt = d > 22; o.ph += dt; o.wirkt = Math.max(0, (o.wirkt || 0)-dt);
    if(kampf && (o.cd -= dt) <= 0){ o.cd = 1.2; const e = naechster(o.x, o.y, 460); if(e){ if(!o.rennt) o.dir = e.x < o.x ? -1 : 1; R.geschosse.push({ art:'funke', f:TEAM[id].f, x:o.x, y:o.y-24, a:Math.atan2(e.y-e.r*.5-o.y+24, e.x-o.x), v:560, r:8, d:8*(1+L.level*.05)*kraft(), id:'team', t:.8, hat:new Set() }); } }
    const k = L.team[id].support; if(!k || (TT[k] = (TT[k] ?? 1)-dt) > 0 || !kampf && k !== 'sammeln') return;
    const h = HSKILL[k], hz = z => zusatz(k, z), m = teamK(L.hs[k].st); TT[k] = h.takt*(an.includes('tilo') ? .85 : 1)*(hz('eil') ? .7 : 1)/(k === 'schild' ? Math.min(2.5, m) : 1); o.wirkt = .45; if(h.takt > 3 && kampf) R.texte.push({ x:o.x, y:o.y-58, s:h.name, f:TEAM[id].f, t:.9, g:15 }); TWIRKT[k](o, m, hz, (h.schaden || 0)*teamKraft(k));
  });
}
const TWIRKT = {
  heilen(o, m, hz){ if(P.hp >= S.leben) return; P.hp = Math.min(S.leben, P.hp+S.leben*Math.min(.16, .04*m)*(hz('not') && P.hp < S.leben/2 ? 2 : 1)); if(hz('segen')) P.unverwundbar = Math.max(P.unverwundbar, 1); funken(P.x, P.y-20, '#8fe3a8', 12); ring(P.x, P.y, 70, '#5fe08a', .4); },
  ball(o, m, hz, d){ const w = []; for(let i=0;i<(hz('drei') ? 3 : 1);i++){ const e = naechster(o.x, o.y, 520, new Set(w)); if(!e) break; w.push(e); if(hz('brand')){ e.brenn = 2.5; e.brennD = Math.max(e.brennD || 0, d*.4); } R.geschosse.push({ art:'feuerball', x:o.x, y:o.y-26, a:Math.atan2(e.y-e.r*.5-o.y+26, e.x-o.x), v:460, r:13, d, id:'team', t:1.3, hat:new Set() }); } },
  frost(o, m, hz, d){ const r = 210*(hz('weit') ? 1.5 : 1); ring(P.x, P.y, r, '#8fdcf0', .4); for(const e of [...R.gegner]) if(abst(e, P) < r+e.r){ e.kalt = Math.max(e.kalt || 0, 2); if(hz('starr')) e.starr = Math.max(e.starr || 0, 1); treffe(e, d); } },
  beben(o, m, hz, d){ const e = dichtester(520); if(!e) return; const r = 120*(hz('weit') ? 1.5 : 1); R.knalle.push([e.x, e.y, r, 0, '#ffb04a']); const los = () => { flecken(e.x, e.y, r*.7, '', true); ring(e.x, e.y, r, '#ffb04a', .35); for(const g of [...R.gegner]) if(abst(g, e) < r+g.r) treffe(g, d); }; los(); if(hz('doppelt')) R.plan.push({ t:.5, f:los, immer:true }); },
  schild(o, m, hz){ P.schild = hz('zwei') ? 2 : 1; ring(P.x, P.y, 60, '#dfe8e0', .35); },
  mal(o, m, hz){ let n = Math.round(4*m+2)+(hz('mehr') ? 6 : 0); for(const e of [...R.gegner].sort((a, b) => b.max-a.max)) if(abst(e, P) < 620 && n-- > 0){ e.schock = Math.max(e.schock || 0, 3); funken(e.x, e.y-e.r, '#c9a6ff', 4); if(hz('biss')) treffe(e, e === R.boss ? e.max*.004 : e.hp*(e.elite ? .02 : .08)); } },
  ruf(o, m, hz){ P.trommel = zeit+(hz('lang') ? 8 : 4); P.trommelK = Math.min(.8, .2*m); ring(o.x, o.y, 90, '#ffd84a', .4); if(hz('mut')) P.hp = Math.min(S.leben, P.hp+S.leben*.05); },
  sammeln(){ for(const q of R.kugeln) if(!(q.warte > 0)) q.zu = true; }
};
function sichere(){ if(modus === 'spiel' && L){ speicher.setz('tw-lauf', stand()); trageEin(); } }
// Bestenliste in diesem Browser: jeder Lauf hat einen Eintrag, der mitwächst
const PUNKTE = { ebene:1000, richtig:50, falsch:-20, monster:1 };
const punkteStand = l => Math.max(0, (l.ebene-1)*PUNKTE.ebene+l.richtig*PUNKTE.richtig+l.falsch*PUNKTE.falsch+l.siege*PUNKTE.monster);
const bestenliste = () => { const l = speicher.hol('tw-liste', []); return Array.isArray(l) ? l : []; };
function trageEin(){
  if(!L.id) return; const p = punkteStand(L), l = bestenliste().filter(x => x.id !== L.id);
  if(p > 0) l.push({ id:L.id, name:L.name, p, ebene:L.ebene, level:L.level, richtig:L.richtig, falsch:L.falsch, fach:L.fach, klasse:L.klasse, schulart:L.schulart });
  speicher.setz('tw-liste', l.sort((a, b) => b.p-a.p).slice(0, 50));
}

/* ---------- Raum betreten ---------- */
const GROESSE = { kampf:[1700,1250], elite:[1700,1250], mini:[1300,1000], boss:[1380,1080], lager:[900,660] };
const MASSE = { kampf:1, elite:1 };                // Räume mit vielen Monstern
function nimmAlles(){ if(R && modus === 'spiel') for(const k of R.kugeln) if(!k.weg){ if(k.art === 'fund') L.funde.push(k.w); if(k.art === 'stufe') L.frei++; if(k.art === 'gold') L.gold += k.w; k.weg = true; } }
function betrete(id, her){
  sagT = 0; $('hinweis').textContent = '';
  nimmAlles();
  if(id === 0 && R && R.d.id && R.d === L.karte[R.d.id]) L.her = R.d.id;   // dorthin führt der Knopf „Zurück in den Dungeon“
  const d = L.karte[id], segen = R?.segen; let [w, h] = GROESSE[d.typ]; if(d.typ === 'lager' && innerHeight > innerWidth*1.2) [w, h] = [640, 880];
  if(MASSE[d.typ]){ w = 1450 + (id*137%5)*110; h = 1050 + (id*89%4)*110; }
  L.ort = id; L.durch = her || null; d.besucht = true; if(id) L.offen = null;
  R = { d, w, h, her, frei:d.typ === 'lager' || d.frei, aktiv:false, rest:0, elite:0, siege:0, gegner:[], marken:[], schuesse:[], zonen:[], felder:[], geschosse:[], spaeter:[], fallend:[], minen:[], woelfe:[], netze:[], sterne:[], strahlen:[], schatten:[], haemmer:[], tuerme:[], pfad:[], schritte:0, riss:0, kugeln:[], teilchen:[], texte:[], blitze:[], knalle:[], plan:[], pfeiler:[], dinge:[], blende:1, boss:null, dot:0, spawn:0, chance:tal('chance') > 0, retter:modus !== 'spiel' || L.ebene > 1 ? 0 : (L.geschafft ?? 99) < ANFANG.retter ? .6 : (L.geschafft ?? 99) < ANFANG.halb ? .35 : 0 };
  if(segen) berechne();
  if(MASSE[d.typ]) for(const [x, y] of [[[.25,.3],[.75,.3],[.25,.7],[.75,.7]],[[.3,.5],[.7,.5]],[[.2,.25],[.5,.32],[.8,.25],[.35,.72],[.65,.72]],[[.5,.25],[.5,.75],[.22,.5],[.78,.5]]][id%4]) R.pfeiler.push({ x:x*w, y:y*h, r:38 });
  const start = { n:[w/2,64], s:[w/2,h-64], w:[64,h/2], o:[w-64,h/2] }[her] || [w/2, h*.62]; [P.x, P.y] = start;
  P.laufzeit = 0; P.unverwundbar = Math.max(P.unverwundbar, .6);
  if(d.typ === 'lager'){ R.dinge.push({ art:'pult', x:w/2, y:h*.42, r:40, nah:false }, { art:'truhe', x:w*.32, y:h*.66, r:30, nah:true }); if(modus === 'spiel') for(const id in LEUTE) if(istDa(id)) R.dinge.push({ art:'mensch', id, x:w*(.5+(LEUTE[id].wo[0]-.5)*(w < 700 ? .86 : 1)), y:h*LEUTE[id].wo[1], r:24, nah:true }); P.hp = S.leben; }
  else if(!d.frei){ if(modus === 'spiel' && fluchDa(d)){ R.wartet = true; zeigeFluch(); } else starteRaum(); }
  else raumRuhig();
  if(d.typ === 'lager' && modus === 'spiel') sag(neueLeute().length ? neueLeute().length > 1 ? 'Neue Leute im Lager! Sprich alle an, die ein Ausrufezeichen haben.' : `${LEUTE[neueLeute()[0]].name} ist neu im Lager. Geh hin und sprich mit ${['kaja','frieda','rosa','morla'].includes(neueLeute()[0]) ? 'ihr' : 'ihm'}.` : L.funde.length ? 'Lauf zum Buch und untersuche deine Funde' : 'Im Lager bist du sicher. Such dir eine Tür aus.', 4);
  klang.tuer(); if(modus === 'spiel'){ hud(true); sichere(); }
}
// Geräumter Raum: Gong für neue Monster, beim Boss die Treppe
function raumRuhig(){
  const boss = R.d.typ === 'boss'; R.dinge.push(boss ? { art:'treppe', x:R.w/2, y:R.h*.3, r:44, nah:false, ab:zeit+4 } : { art:'gong', x:R.w/2, y:R.h/2, r:36, nah:true, ab:zeit+3 });
}
const sanft = k => modus === 'spiel' && L.ebene === 1 ? ANFANG[k][L.geschafft ?? 9] ?? 1 : 1;
function starteRaum(pakt){
  const d = R.d, t = d.tiefe; R.wartet = false; if(modus === 'spiel'){ if(pakt) (L.pakte ||= []).push(pakt); d.fluch = null; berechne(); } R.aktiv = true; R.frei = !!d.frei; R.dinge = R.dinge.filter(d => d.art !== 'gong');
  if(d.schrein){ const [x, y] = [[.5,.5],[.3,.32],[.7,.68],[.68,.3]][d.id%4]; R.dinge.push({ art:'schrein', k:d.schrein, x:x*R.w, y:y*R.h, r:34 }); R.pfeiler = R.pfeiler.filter(p => Math.hypot(p.x-x*R.w, p.y-y*R.h) > 110); }
  if(d.typ === 'boss') return starteBoss(); if(d.typ === 'mini') return starteMini();
  const e = d.typ === 'elite', m = mehrDurch('masse');
  R.rest = R.gesamt = Math.round((SCHWER.anzahl + Math.min(12, t)*SCHWER.anzahlJeTiefe)*(e ? .5 : 1)*m*sanft('menge')*Math.max(.4, 1-.18*(d.pech || 0))); R.max = Math.min(130, SCHWER.gleichzeitig + t*SCHWER.gleichzeitigJeTiefe);
  R.elite = !e && L.ebene === 1 && (L.geschafft ?? 9) < ANFANG.elite && modus === 'spiel' ? verflucht('elite') : (e ? 3+Math.min(3, Math.floor(t/5)) : t < 1 ? 0 : Math.min(4, 1+Math.floor(t/5))) + verflucht('elite'); R.eliteBei = R.elite;
  if(los('ueberfall')){ R.gesamt = R.rest = Math.round(R.rest*.7); R.max = 130; } if(los('riesen')) R.gesamt = R.rest = Math.round(R.rest*.5); if(los('schatz')) for(let i=0;i<3;i++) R.marken.push({ ...punktFern(200, 420), typ:'dieb', t:.6+i*.2 }); R.uhr = 0; R.fels = 2;
  for(let i=0;i<(los('ueberfall') ? 14 : 3);i++) if(R.rest > 0) rudel();
  if(d.pech) sag('Ein Teil der Monster ist geflohen. Diesmal wird es leichter.', 4); else if(EREIGNIS[d.ereignis] && modus === 'spiel') sag(`${EREIGNIS[d.ereignis].n}: ${EREIGNIS[d.ereignis].t}`, 4.5); else sag(R.elite ? `${R.gesamt} Monster, ${R.elite} Elite` : `${R.gesamt} Monster`, 2.5);
}
function punktFern(min=330, max=640){
  for(let i=0;i<30;i++){ const a = zf(6.283), r = zf(max, min), x = P.x+Math.cos(a)*r, y = P.y+Math.sin(a)*r; if(x>60&&y>60&&x<R.w-60&&y<R.h-60&&!R.pfeiler.some(p=>Math.hypot(p.x-x,p.y-y)<80)) return { x, y }; }
  return { x:P.x < R.w/2 ? R.w-100 : 100, y:P.y < R.h/2 ? R.h-100 : 100 };
}
// Jeder Raum hat seine eigene Mischung: zwei Sorten in Massen und dazu einige besondere, neue bevorzugt
function raumArten(t){
  const da = Object.keys(GEGNER).filter(k => GEGNER[k].ab <= t), viel = mische(da.filter(k => GEGNER[k].masse)).slice(0, 2), rest = mische(da.filter(k => !GEGNER[k].masse)).sort((a, b) => (GEGNER[b].ab >= t-1)-(GEGNER[a].ab >= t-1));
  // Höchstens zwei Sorten je Raum, die man noch nie gesehen hat
  const fremd = k => modus === 'spiel' && !L.gesehen?.[k]; let neu = 2-viel.filter(fremd).length;
  return [...viel, ...viel, ...rest.filter(k => !fremd(k) || neu-- > 0).slice(0, Math.min(6, 1+Math.floor(t*.75)))];
}
function rudel(){
  const t = R.d.tiefe, arten = (R.arten ||= raumArten(t)).filter(k => !GEGNER[k].allein || !R.gegner.some(e => e.typ === k)), typ = aus(arten), g = GEGNER[typ], bonus = t > 0 && Math.random() < Math.min(.4, .12+.03*t) ? aus(RUDELBONUS) : null, m = punktFern();
  const z = Math.random(), wuchs = g.allein ? null : los('riesen') ? WUCHS.riesig : t < 2 ? null : z < WUCHS.riesig[2] ? WUCHS.riesig : z > 1-WUCHS.winzig[2] ? WUCHS.winzig : null, n = Math.min(R.rest, Math.max(1, Math.round((g.n || 8+zi(7))*(wuchs ? los('riesen') ? .7 : wuchs[1] : 1))));
  for(let i=0;i<n;i++) R.marken.push({ x:klemm(m.x+zf(90,-90), 30, R.w-30), y:klemm(m.y+zf(90,-90), 30, R.h-30), typ, bonus, wuchs:wuchs?.[0], t:.7+i*.03 });
  R.rest -= n; if(t > 0 && !R.dieb && !R.boss && modus === 'spiel' && Math.random() < .02){ R.dieb = true; R.marken.push({ ...punktFern(200, 330), typ:'dieb', t:.6 }); klang.gold(); }
}
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
const wuerfleBoni = t => mische(Object.keys(ELITEN)).slice(0, Math.min(t > 17 ? 4 : 3, 1 + Math.floor(t/3)));
const kann = (e, k) => e.bonus === k || !!e.elite && e.elite.includes(k);
function macheGegner(typ, x, y, elite, bonus, wuchs=1){
  const g = GEGNER[typ], t = R.d.tiefe, e = { typ, x, y, r:g.r, v:g.v*zf(1.12,.9), hp:g.hp*(hat('abenteuer') ? 1.5 : 1)*SCHWER.leben*wachs(SCHWER.lebenJeTiefe, t)*mehrDurch('zaeh')*fluchLast()*anstieg('leben')*sanft('leben'), d:g.d*SCHWER.schaden*wachs(SCHWER.schadenJeTiefe, t)*mehrDurch('wucht')*fluchLast()*anstieg('schaden'), xp:g.xp*SCHWER.xp*(1+.16*t)/mehrDurch('masse'), cd:zf(2,.5), slow:0, brenn:0, schock:0, zahl:0, zt:0, weiss:0, ph:zf(6), dir:1, da:0, takt:{} }, k = wuchs*zf(1.1,.92);
  e.r *= k; e.hp *= k**2.2; e.d *= k**.6; e.v /= k**.35; e.xp *= k**2; if(typ === 'wurm') e.unter = true, e.tief = 0;
  if(elite){ e.elite = elite; e.r *= 1.65; e.hp *= 11; e.d *= 1.35; e.xp *= 9+2*elite.length; e.v *= .95; }
  if(bonus){ e.bonus = bonus; e.r *= 1.12; e.xp *= 1.6; }
  e.v *= 1+Math.min(.8, .1*verflucht('eile')); if(kann(e, 'flink')) e.v *= elite ? 1.45 : 1.3; if(kann(e, 'stark')) e.d *= elite ? 1.6 : 1.4;
  if(modus === 'spiel' && !(EREIGNIS[R.d.ereignis] && R.uhr < 5) && !(L.gesehen ||= {})[typ]){ L.gesehen[typ] = 1; if(GEGNERTIPP[typ]) (R.tipps ||= []).push(GEGNERTIPP[typ]); }
  e.max = e.hp; e.blick = Math.atan2(P.y-y, P.x-x); R.gegner.push(e); return e;
}
function setzeBoss(mehr, leben){
  const t = R.d.tiefe; R.boss = { bossNr:EBENEN[reich()].bild ?? reich(), x:R.w/2, y:R.h*.36, r:52, v:74*(1+Math.min(.8, .1*verflucht('eile'))), d:15*SCHWER.schaden*wachs(SCHWER.schadenJeTiefe, t)*mehrDurch('wucht')*fluchLast()*anstieg('schaden'), xp:0, cd:2.4, slow:0, brenn:0, schock:0, zahl:0, zt:0, weiss:0, ph:0, dir:1, letzte:-1, steht:0, blick:Math.PI/2, takt:{}, ...mehr };
  if(L.ebene > 3){ R.boss.bonus = aus(['eis','vampir','wut','glut','diener','zaeh','strahl']); R.boss.name += `, ${ELITEN[R.boss.bonus].name}`; }
  R.boss.hp = R.boss.max = leben*(hat('abenteuer') ? 1.5 : 1)*wachs(SCHWER.lebenJeTiefe, t)*mehrDurch('zaeh')*fluchLast()*anstieg('leben')*(L.ebene === 1 && !R.boss.mini ? ANFANG.boss : 1); R.gegner.push(R.boss); sag(R.boss.name, 2.5);
}
// Im Endlosmodus lernt jeder Boss zwei Angriffe von den anderen
function starteBoss(){ const e = EBENEN[reich()], n = e.bild ?? reich(); setzeBoss({ typ:'boss'+(n+1), name:e.boss, extra:L.ebene > 3 ? mische([0,1,2].filter(i => i !== n).flatMap(i => [...ANGRIFFE[i], ...LETZTE[i]])).slice(0, 2) : [] }, SCHWER.boss); }
function starteMini(){
  const [typ, name] = MINIBOSSE.flat()[R.d.mini || 0]; R.rest = R.gesamt = 26; rudel(); rudel(); R.rest = 0;
  setzeBoss({ typ, name, mini:true, r:40, v:88 }, SCHWER.mini);
}
function raumFrei(){
  const d = R.d, erstes = !d.frei, b = BEUTE[d.typ], o = R.letzter || P; R.frei = true; R.aktiv = false; d.frei = true;
  L.best = Math.max(L.best, d.tiefe); L.geschafft = (L.geschafft ?? 9)+1; d.pech = 0; R.schuesse = []; R.zonen = []; for(const k of R.kugeln) k.zu = true;
  P.hp = Math.min(S.leben, P.hp + S.leben*.25); if(erstes) L.joker = tal('joker')+(mitDabei('aklug') ? 1 : 0);
  // Beute: Erster Durchgang wie an der Tür gezeigt, Wiederholungen starten eine Farbe tiefer
  const n = b.n+(erstes ? bonus('fund') : 0)+(Math.random() < .3*tal('sammler') ? 1 : 0)+(hat('taschen') && Math.random() < .4 ? 1 : 0)+(los('eile') && R.uhr < 60 ? 1 : 0), ab = b.ab-(erstes ? 0 : 1)+(L.ebene > 3 ? 1 : 0), lege = (art, w, i) => R.kugeln.push({ x:klemm(o.x+zf(70,-70), 40, R.w-40), y:klemm(o.y+zf(70,-70), 40, R.h-40), art, w, warte:.9+i*.25 });
  for(let i=0;i<n;i++) lege('fund', neuerFund(i ? zufallsArt() : d.art, klemm(ab+(erstes ? bonus('farbe') : 0)+(Math.random() < .1*tal('auge') ? 1 : 0), 0, 3), b.mal+bonus('mal')+tal('mehr')-tal('sammler')), i);
  const gold = 50*(1+.2*d.tiefe); for(const g of [erstes && d.extra === 'gold', d.typ === 'mini' || d.typ === 'boss']) if(g) for(let i=0;i<5;i++) lege('gold', Math.round(gold*zf(.24,.16)), i*.3);
  if(erstes && d.extra === 'stufe') lege('stufe', 1, n);
  if(R.segen){ R.segen = null; berechne(); } R.dinge = R.dinge.filter(d => d.art !== 'schrein');
  richteEin(d, true); raumRuhig(); sag(neueLeute().length ? `Geschafft! Im Lager wartet ${neueLeute().map(k => LEUTE[k].name).join(', ').replace(/, ([^,]*)$/, ' und $1')} auf dich.` : d.typ === 'boss' ? 'Geschafft! Die Treppe ist frei.' : 'Geschafft! Die Türen sind offen.', 4); klang.stufe(); hud(true); sichere();
}
const TODTIPP = ['Tipp: Über die Karte springst du sofort in jeden Raum, in dem du schon warst.', 'Tipp: Lauf im Kreis um die Monster, statt stehen zu bleiben.', 'Tipp: Beim Dash trifft dich nichts. Nutz ihn, wenn du umzingelt bist.', 'Tipp: Mit Gold steigerst du deinen Skill. Das hilft am schnellsten.', 'Tipp: Werte deine Funde mit Fragen auf.', 'Tipp: Ausrüstung, die du behalten willst, legst du in die Truhe im Lager.', 'Tipp: Schreine im Raum geben dir kurz einen starken Bonus.'];
function tod(){
  if(modus === 'start'){ P.hp = S.leben; return; }
  const leer = !L.funde.length; if(leer) L.funde.push(neuerFund(zufallsArt(), 0, 3));
  L.tode++; R.d.pech = (R.d.pech || 0)+1; const wo = R.d.typ, weg = L.pakte?.length; L.pakte = []; berechne(); const raum = R.d.id; betrete(0); L.her = raum; klang.falsch();
  sag(`Besiegt! ${weg ? `${weg > 1 ? weg+' Flüche und Boni sind' : 'Dein Fluch und dein Bonus sind'} weg. ` : ''}${leer ? 'Im Lager liegt ein Fund für dich. ' : ''}${L.punkte && kennt('anselm') && L.tode%2 ? 'Tipp: Du hast noch Talentpunkte frei.' : (wo === 'boss' || wo === 'mini') && L.tode%3 ? 'Tipp: Rote Flächen am Boden schlagen gleich ein. Lauf vorher hinaus.' : TODTIPP[(L.tode-1)%TODTIPP.length]}`, 9); schuettel = 0;
}
function naechsteEbene(){ nimmAlles(); const reich2 = reich();
  L.ebene++; L.reich = L.ebene > 3 ? aus(EBENEN.map((_, i) => i).filter(i => i !== reich2)) : L.ebene-1; L.last = L.ebene > 3 ? mische(['eile','wucht','zaeh','masse']).slice(0, Math.min(4, L.ebene-3)).flatMap(f => [f, f]) : []; L.karte = baueEbene(L.ebene); L.her = null; betrete(0);
  speicher.setz('tw-rekord', Math.max(L.ebene, speicher.hol('tw-rekord', 0)));
  sag(`Ebene ${L.ebene}: ${EBENEN[reich()].name}${L.last.length ? `. ${[...new Set(L.last)].map(f => FLUCH[f](2)).join(', ')}` : ''}`, 6);
}

/* ---------- Schaden ---------- */
// Nach jeder Niederlage in einem Raum treffen seine Monster dort schwächer
const leichter = () => L.ebene > 3 ? 1 : Math.max(L.ebene === 1 ? .4 : .7, 1-(L.ebene === 1 ? .15 : .08)*(R.d.pech || 0));
let schuettel = 0;
function verletze(d, flaeche){
  if(!flaeche && P.unverwundbar > 0 || R.segen?.k === 'schild') return; if(P.schild){ P.schild--; P.unverwundbar = .5; if(!P.schild && zusatz('schild', 'dorn')) R.knalle.push([P.x, P.y, 170, 60*teamKraft('schild')/kraft()/Math.pow(1.14, R.d.tiefe), '#dfe8e0']); ring(P.x, P.y, 80, '#dfe8e0', .3); return klang.schlag(); }
  P.unverwundbar = .38; R.getroffen = zeit; d *= (1 - S.panzer)*(1-(R.schutz || 0))*sanft('schaden')*leichter(); if(L.ebene < 3 && modus === 'spiel') d = Math.min(d, S.leben*(L.ebene === 1 ? .38 : .5)); if(tal('mut') && P.hp < S.leben*.35) d *= .6; if(tal('wurzel') && !P.laeuft) d *= .6; d = schutzWirkt(d, flaeche); if(d <= 0){ ring(P.x, P.y-14, 54, '#8fc8ff', .2); return klang.schlag(); } P.rache = zeit+4; P.hp -= d; P.blitz = .2; schuettel = Math.min(9, 3+d*.15); klang.weh();
  if(!R.gewarnt && P.hp < S.leben*.6 && sanft('schaden') < 1){ R.gewarnt = true; sag('Die Monster tun weh, wenn sie dich berühren. Lauf im Kreis um sie herum, deine Skills treffen trotzdem.', 5); }
  R.texte.push({ x:P.x, y:P.y-50, s:'−'+Math.max(1, Math.round(d)), f:'#ff8d7a', t:.8, g:22 });
  if(hat('ableiter') && aktiv('blitz') && !T.rueck){ T.rueck = .4; blitzschlag(wert('blitz')); }
  if(tal('stachel') && !T.stachel){ T.stachel = .8; R.knalle.push([P.x, P.y, 140, 70, '#ffb27a']); }
  if(hat('frosthelm') && !T.frosthelm){ T.frosthelm = 5; ring(P.x, P.y, 240, '#8fdcf0', .5); ring(P.x, P.y, 160, '#ffffff', .35); for(const e of R.gegner) if(e !== R.boss && abst(e, P) < 240+e.r){ e.kalt = Math.max(e.kalt || 0, 2); e.starr = Math.max(e.starr || 0, 2); } }
  if(hat('dornen') && !T.dornen){ T.dornen = .6; R.knalle.push([P.x, P.y, 190, 110, '#8fe3a8']); }
  pruefeTod();
}
function pruefeTod(){ if(P.hp > 0) return;
  if(R.retter){ // Anfangshilfe: Die Monster fliegen zurück und frieren kurz ein, dann geht es weiter
    P.hp = S.leben*R.retter; R.retter = 0; P.unverwundbar = 2.5; ring(P.x, P.y, 320, '#8af4dc', .6); for(const e of R.gegner) if(e !== R.boss){ const w = Math.atan2(e.y-P.y, e.x-P.x), l = Math.max(0, 300-abst(e, P)); e.x = klemm(e.x+Math.cos(w)*l, 30, R.w-30); e.y = klemm(e.y+Math.sin(w)*l, 30, R.h-30); e.kalt = Math.max(e.kalt || 0, 3); e.starr = Math.max(e.starr || 0, 1.5); }
    return sag('Fast besiegt! Am Anfang rettet dich das Spiel einmal je Raum. Lauf weg von den Monstern und weich ihnen aus.', 6); }
  if(SW.geist?.m.rettung && !R.gerettet){ R.gerettet = true; P.hp = S.leben*.3; P.unverwundbar = 1.5; ring(P.x, P.y, 180, '#c0f0ff', .6); return sag('Dein Schutzgeist hat dich gerettet!', 2.5); }
  if(hat('engel') && !R.engel){ R.engel = true; P.hp = S.leben*.5; P.unverwundbar = 1.5; ring(P.x, P.y, 200, '#fff3c4', .6); return sag('Dein Schutzengel hat dich gerettet!', 2.5); }
  if(R.chance){ R.chance = false; P.hp = S.leben*.4; P.unverwundbar = 1.5; sag('Zweite Chance!', 2); } else P.stirbt = true; }
// Treffer der letzten Sekunde gegen das, was ein Boss je Sekunde voll abbekommt
function gedeckelt(b, d){ const grenze = b.max*(b.mini ? DECKEL.mini : DECKEL.boss); b.roh = (b.roh || 0)*Math.exp(-(zeit-(b.rohZ ?? zeit)))+d; b.rohZ = zeit; const x = b.roh/grenze; return x > 1 ? d*(1+DECKEL.rest*Math.log(x))/x : d; }
function treffe(e, d){
  if(e.tot || e.unter || e.weg > 0) return; if(kann(e, 'zaeh')) d *= .65; if(e.typ === 'schild' && winkelAb(e.blick, Math.atan2(P.y-e.y, P.x-e.x)) < 1){ d *= .25; e.block = .12; } if(Math.random() < S.krit) d *= tal('alles') ? 3.5 : 2; else if(tal('alles')) d *= .6; if(tal('richter') && e.hp < e.max*.25) d *= 1.5; if(e.schock > 0) d *= tal('ueberspannt') ? 1.6 : 1.25; if(R.boss !== e && !e.elite ? 0 : hat('jaegerring')) d *= 1.6; if(e.elite || e === R.boss) d *= 1+.1*tal('vollstrecker'); if(e.hp < e.max*.3 && hat('henker')) d *= 2;
  if(e === R.boss){ if(e.wandel > 0) return; if(e.schutz > 0) d *= .08; if(!e.ei) d = gedeckelt(e, d); if(e.matt > 0) d *= 1.5; if(e.ei){ e.ei.s += d; e.zahl += d; e.weiss = .07; return; } }
  e.hp -= d; e.zahl += d; e.weiss = .07; if(e === R.boss && !e.mini && (e.form || 0) < 2 && e.hp <= e.max*(2-(e.form || 0))/3) return e.typ === 'boss3b' ? legeEi(e) : verwandle(e);
  if(e.hp <= 0) besiegt(e);
}
function besiegt(e){
  e.tot = true; R.letzter = e; R.siege++; if(modus === 'spiel') L.siege++;
  const f = GEGNER[e.typ]?.f || '#f4c752'; flecken(e.x, e.y, e.r*(e === R.boss ? 2.4 : 1.25), f);
  funken(e.x, e.y-e.r*.6, f, e.elite || e.bossNr !== undefined ? 26 : 6);
  if(e === R.boss){ if(modus === 'spiel'){ R.sieg = { t:0, n:e.name || $('bossN').textContent, mini:!!e.mini }; ring(e.x, e.y, 260, '#f4c752', .9); ring(e.x, e.y, 420, '#ffffff', 1.2); funken(e.x, e.y-20, '#f4c752', 40); klang.stufe(); } R.boss = null; R.plan = []; R.zonen = []; schuettel = 14; klang.schlag(); for(const g of R.gegner){ g.hp = Math.min(g.hp, 1); if(g.wache) g.tot = true; } for(let i=0;i<(e.mini ? 12 : 24);i++) R.kugeln.push({ x:e.x+zf(90,-90), y:e.y+zf(90,-90), art:'xp', w:(9+1.6*R.d.tiefe) }); return; }
  if(R.kugeln.length < 160) R.kugeln.push({ x:e.x, y:e.y, art:'xp', w:e.xp }); else { const k = aus(R.kugeln); if(k.art === 'xp') k.w += e.xp; else gibXp(e.xp); }
  if(hat('goldhand') && Math.random() < .05) R.kugeln.push({ x:e.x-12, y:e.y, art:'gold', w:Math.round(4*(1+.2*R.d.tiefe)) });
  if(Math.random() < (hat('herzring') ? .066 : .022) || e.elite) R.kugeln.push({ x:e.x+14, y:e.y, art:'hp', w:.15 });
  if(e.elite) for(let i=0;i<2+e.elite.length;i++) R.kugeln.push({ x:e.x+zf(40,-40), y:e.y+zf(40,-40), art:'gold', w:Math.round(5*(1+.2*R.d.tiefe)) });
  if(e.typ === 'dieb') for(let i=0;i<8;i++) R.kugeln.push({ x:e.x+zf(50,-50), y:e.y+zf(50,-50), art:'gold', w:Math.round(10*(1+.25*R.d.tiefe)) });
  if(kann(e, 'teiler') || e.typ === 'gallert') for(let i=0;i<7;i++) R.marken.push({ x:klemm(e.x+zf(80,-80),30,R.w-30), y:klemm(e.y+zf(80,-80),30,R.h-30), typ:'schleim', t:.4 });
  if(tal('blut') || tal('raub')) P.hp = Math.min(S.leben, P.hp+S.leben*(.002*tal('blut')+.006*tal('raub')));
  if(tal('kette') && Math.random() < .25) R.knalle.push([e.x, e.y, 95, 45]);
  if(tal('kettenbrand') && e.brenn > 0) R.knalle.push([e.x, e.y, 90, 55, '#ff9a4a']);
  if(e.knall && Math.random() < .5) R.knalle.push([e.x, e.y, 85, e.knall]);
  if(hat('nullpunkt') && aktiv('frost') && e.kalt > 0) R.knalle.push([e.x, e.y, 90, 60]);
  if(hat('phoenix') && aktiv('feuer') && abst(e, P) < wert('feuer').r) P.hp = Math.min(S.leben, P.hp + S.leben*.02);
}
// Spuren auf dem Boden, verblassen nach einer Weile
function flecken(x, y, r, f, brand){ const l = R.flecken ||= []; l.push({ x, y, r, f, brand, w:zf(6.283), bis:zeit+(brand ? 9 : 6) }); if(l.length > (ruhigeBilder ? 14 : 46)) l.shift(); }
function funken(x, y, f, n){ if(ruhigeBilder) n = Math.min(n, 3); for(let i=0;i<n && R.teilchen.length<240;i++){ const a = zf(6.283), v = zf(190,40); R.teilchen.push({ x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v-60, f, t:zf(.6,.3), r:zf(5,2) }); } }
function naechster(x, y, max, ohne){ let b = null, m = max; for(const e of R.gegner){ if(e.tot || e.unter || e.weg > 0 || ohne?.has(e)) continue; const d = Math.hypot(e.x-x, e.y-y)-e.r; if(d < m){ m = d; b = e; } } return b; }

/* ---------- Bodenzeichen: warnen erst, treffen dann ---------- */
function zone(z){ z.t = 0; z.warn ??= 1; z.nach ??= 0; z.d ??= 1; R.zonen.push(z); return z; }
const winkelAb = (a, b) => Math.abs(Math.atan2(Math.sin(a-b), Math.cos(a-b)));
function inZone(z, x, y){
  const dx = x-z.x, dy = y-z.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  switch(z.art){
    case 'kreis': return d < z.r;
    case 'ring': return d > z.r;                                                     // sicher ist nur die Mitte
    case 'kegel': return d < z.l && winkelAb(a, z.a) < z.o/2;
    case 'strahl': { const u = dx*Math.cos(z.a)+dy*Math.sin(z.a), v = Math.abs(-dx*Math.sin(z.a)+dy*Math.cos(z.a)); return u > 0 && u < z.l && v < z.b/2; }
    case 'feld': return x > z.x && x < z.x+z.w && y > z.y && y < z.y+z.h;
    case 'sicher': return !z.inseln.some(i => Math.hypot(x-i.x, y-i.y) < i.r);         // sicher sind nur die Inseln
    case 'blick': return !versteckt(z, x, y);                                         // sicher ist man nur hinter etwas
    case 'welle': return Math.abs(d-z.r) < 20 && winkelAb(a, z.a) > z.o/2;
  }
}
function zonenSchritt(dt){
  const grund = (R.boss ? R.boss.mini ? .85 : R.boss.form ? 1.1+.1*R.boss.form : 1 : .65)*SCHWER.boden*wachs(SCHWER.bodenJeTiefe, R.d.tiefe)*mehrDurch('wucht');
  for(const z of R.zonen){
    z.t += dt; if(z.t < z.warn){ if(z.von?.tot) z.t = 99; continue; }
    if(z.art === 'welle') z.r += z.v*dt; if(z.dreh) z.a += z.dreh*dt; if(z.wandert) for(const i of z.inseln){ i.x += i.vx*dt; i.y += i.vy*dt; if(i.x < i.r || i.x > R.w-i.r) i.vx = Math.abs(i.vx)*(i.x < i.r ? 1 : -1); if(i.y < i.r || i.y > R.h-i.r) i.vy = Math.abs(i.vy)*(i.y < i.r ? 1 : -1); }
    if(!z.traf){ z.traf = true; z.tick = 0; if(!z.leise) klang.schlag(); if(!z.leise && !z.dreh && z.art !== 'welle') schuettel = Math.max(schuettel, 4); }
    z.tick -= dt; const aktiv = z.t < z.warn + Math.max(z.nach, .05);
    if(aktiv && !z.nur && z.tick <= 0 && inZone(z, P.x, P.y)){ verletze(grund*z.d*(z.nach && z.t > z.warn+.1 && z.art !== 'welle' ? .5 : 1), true); z.tick = z.art === 'welle' ? 9 : .5; }
  }
  R.zonen = R.zonen.filter(z => z.t < z.warn + z.nach + .22);
}
const spaeter = (t, f) => R.plan.push({ t, f });

/* ---------- Bausteine für Aufgaben im Bosskampf. Grün heißt immer: Hier bist du sicher ---------- */
const deckel = b => b.max*(3-(b.form || 0))/3;      // mehr Leben kann der Boss in dieser Gestalt nicht haben
const heile = (b, k) => { b.hp = Math.min(deckel(b), b.hp+b.max*k); ring(b.x, b.y, 150, '#ff5a4a', .5); };
// Schild, der hält, bis alle Wachen besiegt sind
function schild(b, typ, n, weit, k, t, wuchs){
  const w = zf(6.283); b.schutz = t; b.wachen = []; for(let i=0;i<n;i++){ const e = macheGegner(typ, klemm(b.x+Math.cos(w+i/n*6.283)*weit, 70, R.w-70), klemm(b.y+Math.sin(w+i/n*6.283)*weit, 80, R.h-70), null, null, wuchs); e.hp = e.max = b.max*k; e.wache = true; if(typ === 'kristall') e.v = 0; b.wachen.push(e); ring(e.x, e.y, 90, '#ff4a78', .5); }
}
// Lichter schweben zum Boss. Eingesammelt treffen sie ihn, sonst heilen sie ihn
function lichter(b, n, f){ const w = zf(6.283); R.lichter = Array.from({ length:n }, (_, i) => ({ x:klemm(b.x+Math.cos(w+i/n*6.283)*420, 50, R.w-50), y:klemm(b.y+Math.sin(w+i/n*6.283)*420, 60, R.h-50), f, ruhe:1.2, ph:i })); }
function lichterSchritt(dt){
  const b = R.boss; if(!R.lichter?.length) return; if(!b){ R.lichter = []; return; }
  for(const l of [...R.lichter]){ l.ph += dt; if((l.ruhe -= dt) > 0 && abst(l, P) > 40) continue; const d = abst(l, b)||1; l.x += (b.x-l.x)/d*46*dt; l.y += (b.y-l.y)/d*46*dt;
    if(abst(l, P) < 40){ R.lichter = R.lichter.filter(x => x !== l); klang.gold(); funken(l.x, l.y, l.f, 12); R.strahlLicht = { x:l.x, y:l.y, zx:b.x, zy:b.y-b.r*.6, f:l.f, t:.35 }; ring(b.x, b.y, 130, l.f, .4); treffe(b, b.max*.012); if(!R.lichter.length && R.boss === b && !(b.wandel > 0)) sag('Alle eingesammelt!', 1.5); }
    else if(d < b.r+10){ R.lichter = R.lichter.filter(x => x !== l); heile(b, .02); R.texte.push({ x:b.x, y:b.y-b.r*2, s:'geheilt', f:'#ff8d7a', t:1, g:20 }); } }
}
// Eisblöcke, hinter denen man sich vor dem Blick des Bosses versteckt
const versteckt = (z, x, y) => R.pfeiler.some(p => { const d = Math.hypot(p.x-z.x, p.y-z.y), e = Math.hypot(x-z.x, y-z.y); return e > d && winkelAb(Math.atan2(y-z.y, x-z.x), Math.atan2(p.y-z.y, p.x-z.x)) < Math.asin(Math.min(1, (p.r+16)/d)); });

/* ---------- Bosse ---------- */
const zuP = b => Math.atan2(P.y-b.y, P.x-b.x);
const ANGRIFFE = [
  [ // Knochenkönig
    { n:'Grabfelder', dauer:3, f(b, w){ for(let i=0;i<(w?8:5);i++) spaeter(i*(w?.32:.45), () => zone({ art:'kreis', x:P.x, y:P.y, r:92, warn:.95 })); } },
    { n:'Königshieb', dauer:2.4, f(b, w){ const a = zuP(b); b.steht = w ? 2.4 : 1.4; zone({ art:'kegel', x:b.x, y:b.y, a, o:2.5, l:470, warn:1.15, d:1.3 }); if(w) spaeter(1, () => zone({ art:'kegel', x:b.x, y:b.y, a:a+Math.PI, o:3.7, l:470, warn:1, d:1.3 })); } },
    { n:'Knochenkreuz', dauer:3.2, f(b, w){ const a = zuP(b); b.steht = 2.6; for(let k=0;k<(w?3:2);k++) spaeter(k*.95, () => { for(let i=0;i<4;i++) zone({ art:'strahl', x:b.x, y:b.y, a:a+k*.785+i*1.571, l:900, b:84, warn:1.1, leise:i }); }); } },
    { n:'Erhebt euch!', dauer:3, f(b, w){ for(let i=0;i<(w?16:10);i++){ const a = i/(w?16:10)*6.283; R.marken.push({ x:klemm(P.x+Math.cos(a)*300,40,R.w-40), y:klemm(P.y+Math.sin(a)*300,40,R.h-40), typ:'skelett', t:1 }); } } },
    { n:'Leibwache: Besiege erst seine Wachen!', mech:1, schild:1, dauer:3, f(b){ schild(b, 'skelett', 4, 200, .012, 16, 2); } }
  ],
  [ // Gletscherherz
    { n:'Schachbrett', dauer:4, f(b, w){ const fw = R.w/4, fh = R.h/3; for(let k=0;k<(w?3:2);k++) spaeter(k*1.45, () => { for(let i=0;i<4;i++) for(let j=0;j<3;j++) if((i+j+k)%2) zone({ art:'feld', x:i*fw, y:j*fh, w:fw, h:fh, warn:1.45, leise:i+j>1 }); }); } },
    { n:'Außen, dann innen', dauer:4.2, f(b, w){ b.steht = 3.6; zone({ art:'ring', x:b.x, y:b.y, r:215, warn:2, d:1.2 }); spaeter(1.7, () => zone({ art:'kreis', x:b.x, y:b.y, r:250, warn:1.35, d:1.2 })); } },
    { n:'Eisräder', dauer:6, f(b, w){ b.steht = 6; const a = zuP(b)+.6, n = w?4:3, s = Math.random()<.5?-1:1; for(let i=0;i<n;i++) zone({ art:'strahl', x:b.x, y:b.y, a:a+i/n*6.283, l:900, b:58, warn:1.2, nach:4.6, dreh:s*(w?.55:.45), leise:i }); } },
    { n:'Eiswand', dauer:3.6, f(b, w){ const s = Math.random()<.5, n = 6, fw = R.w/n; for(let i=0;i<n;i++) spaeter(i*(w?.3:.4), () => zone({ art:'feld', x:(s?i:n-1-i)*fw, y:0, w:fw, h:R.h, warn:1.2, leise:i%2 })); } },
    { n:'Frostnova: Rette dich in den grünen Kreis!', mech:1, dauer:4.4, f(b){ b.steht = 4; zone({ art:'sicher', x:0, y:0, inseln:inseln(1, 115, 400), warn:3.1, d:1.9 }); } }
  ],
  [ // Aschefürst
    { n:'Feuersturm: Rette dich in die Kreise!', dauer:3.6, f(b, w){ const p = []; const a = zf(6.283); p.push({ x:klemm(P.x+Math.cos(a)*280,130,R.w-130), y:klemm(P.y+Math.sin(a)*280,130,R.h-130), r:w?95:120 }); for(let i=0, v=0;i<2 && v<60;v++){ const q = { x:zf(R.w-130,130), y:zf(R.h-130,130), r:w?95:120 }; if(p.every(o => abst(o, q) > 330)){ p.push(q); i++; } } zone({ art:'sicher', x:0, y:0, inseln:p, warn:2.4, d:1.7 }); } },
    { n:'Druckwellen: Lauf durch die Lücke!', dauer:5, f(b, w){ b.steht = 3; let a = zuP(b); for(let i=0;i<(w?4:3);i++) spaeter(i*1.05, () => { a += zf(1.1,-1.1); zone({ art:'welle', x:b.x, y:b.y, a, o:1.15, r:50, v:285, warn:.8, nach:3.6, d:1.1 }); }); } },
    { n:'Meteore', dauer:3.6, f(b, w){ for(let i=0;i<(w?16:11);i++) spaeter(i*.16, () => { const nah = i%3 === 0; zone({ art:'kreis', x:nah?P.x:zf(R.w-60,60), y:nah?P.y:zf(R.h-60,60), r:82, warn:1.15, nach:2.6, leise:i%3 }); }); } },
    { n:'Flammenfächer', dauer:3.4, f(b, w){ b.steht = 3; const a = zuP(b); for(let k=0;k<(w?4:2);k++) spaeter(k*.8, () => { for(let i=0;i<3;i++) zone({ art:'kegel', x:b.x, y:b.y, a:a+i*2.094+k*1.047, o:1.047, l:620, warn:1.05, leise:i }); }); } },
    { n:'Glutsteine: Sammle sie ein, bevor er sie frisst!', mech:1, dauer:6.5, f(b){ b.steht = 6.4; lichter(b, 5, '#ffb03a'); for(let i=0;i<4;i++) spaeter(1.6+i*1.2, () => zone({ art:'kreis', x:P.x, y:P.y, r:72, warn:1.1, leise:true })); } }
  ]
];
// Minibosse: je drei Angriffe. fahre() bewegt sie an eine Stelle, hoch lässt sie springen.
const um = (n, r, f) => { const w = zf(6.283); for(let i=0;i<n;i++) f(klemm(P.x+Math.cos(w+i/n*6.283)*r, 40, R.w-40), klemm(P.y+Math.sin(w+i/n*6.283)*r, 40, R.h-40), i); };
const fahre = (b, x, y, d, hoch=0) => { b.fahrt = { t:0, d, x0:b.x, y0:b.y, x1:klemm(x, 60, R.w-60), y1:klemm(y, 60, R.h-60), hoch }; };
const MINI = {
  brocken:[
    { n:'Erdstoß', dauer:2, f(b, w){ b.steht = 1.6; zone({ art:'kreis', x:b.x, y:b.y, r:w ? 290 : 240, warn:1.15, d:1.3 }); } },
    { n:'Felsregen', dauer:2.6, f(b, w){ for(let i=0;i<(w ? 8 : 5);i++) spaeter(i*.3, () => zone({ art:'kreis', x:P.x+zf(60,-60), y:P.y+zf(60,-60), r:80, warn:1, leise:i%2 })); } },
    { n:'Bebenspur', dauer:2.4, f(b, w){ b.steht = 1.6; const a = zuP(b); for(let i=0;i<(w ? 5 : 3);i++) zone({ art:'strahl', x:b.x, y:b.y, a:a+(i-(w ? 2 : 1))*.5, l:760, b:74, warn:1.1, leise:i }); } } ],
  spinne:[
    { n:'Netzregen', dauer:2, f(b, w){ um(w ? 7 : 5, 120, (x, y, i) => R.netze.push({ x, y, x0:b.x, y0:b.y, r:70, t:-.5-i*.08 })); } },
    { n:'Die Brut schlüpft!', dauer:3, f(b, w){ um(w ? 9 : 6, 260, (x, y, i) => R.marken.push({ x, y, typ:i%3 ? 'maus' : 'spinne', t:.9 })); } },
    { n:'Giftfäden', dauer:3, f(b, w){ b.steht = 2.4; const a = zuP(b); for(let k=0;k<2;k++) spaeter(k*1, () => { for(let i=0;i<6;i++) zone({ art:'strahl', x:b.x, y:b.y, a:a+k*.52+i*1.047, l:800, b:w ? 72 : 58, warn:1.05, leise:i }); }); } } ],
  schild:[
    { n:'Ansturm', dauer:3, f(b, w){ for(let k=0;k<(w ? 3 : 2);k++) spaeter(k*1.35, () => { const a = zuP(b); b.steht = 1.3; b.blick = a; zone({ art:'strahl', x:b.x, y:b.y, a, l:560, b:96, warn:.8, d:1.2 }); spaeter(.8, () => fahre(b, b.x+Math.cos(a)*540, b.y+Math.sin(a)*540, .35)); }); } },
    { n:'Schildhieb', dauer:1.8, f(b, w){ b.steht = 1.3; zone({ art:'kegel', x:b.x, y:b.y, a:zuP(b), o:w ? 2.8 : 2.1, l:360, warn:.95, d:1.2 }); } },
    { n:'Eisschollen', dauer:2.4, f(b, w){ um(w ? 6 : 4, 150, (x, y, i) => zone({ art:'kreis', x, y, r:85, warn:1.1, nach:2.4, leise:i })); } } ],
  rufer:[
    { n:'Frostspirale', dauer:4.2, f(b, w){ b.steht = 4; const a = zuP(b)+.7, s = Math.random() < .5 ? -1 : 1; for(let i=0;i<(w ? 4 : 3);i++) zone({ art:'strahl', x:b.x, y:b.y, a:a+i/(w ? 4 : 3)*6.283, l:800, b:54, warn:1.1, nach:2.8, dreh:s*.55, leise:i }); } },
    { n:'Totenwache', dauer:3, f(b, w){ um(w ? 12 : 8, 270, (x, y) => R.marken.push({ x, y, typ:'skelett', t:1 })); } },
    { n:'Frostfalle: Bleib im Kreis!', dauer:2.8, f(b, w){ zone({ art:'ring', x:P.x, y:P.y, r:w ? 120 : 155, warn:1.6, nach:.6, d:1.1 }); } } ],
  oger:[
    { n:'Keulenschwung', dauer:2.6, f(b, w){ b.steht = w ? 2.4 : 1.3; const a = zuP(b); zone({ art:'kegel', x:b.x, y:b.y, a, o:2.4, l:360, warn:1.05, d:1.4 }); if(w) spaeter(1, () => zone({ art:'kegel', x:b.x, y:b.y, a:zuP(b), o:2.4, l:360, warn:.9, d:1.4 })); } },
    { n:'Er springt!', dauer:3, f(b, w){ for(let k=0;k<(w ? 3 : 2);k++) spaeter(k*1.25, () => { const x = P.x, y = P.y; b.steht = 1.2; fahre(b, x, y, 1, 170); zone({ art:'kreis', x, y, r:165, warn:1, d:1.4 }); spaeter(1, () => zone({ art:'welle', x:b.x, y:b.y, a:zuP(b)+zf(1.2,-1.2), o:1.4, r:60, v:270, warn:.35, nach:2.4 })); }); } },
    { n:'Felswurf', dauer:2.8, f(b, w){ for(let i=0;i<(w ? 9 : 6);i++) spaeter(i*.28, () => zone({ art:'kreis', x:P.x+P.dx*90+zf(70,-70), y:P.y+P.dy*90+zf(70,-70), r:86, warn:1.1, leise:i%2, wurf:{ x:b.x, y:b.y-80, art:'fels' } })); } } ],
  spaeher:[
    { n:'Der Blick folgt dir', dauer:4.4, f(b, w){ b.steht = 4; const s = Math.random() < .5 ? -1 : 1; for(let i=0;i<(w ? 2 : 1);i++) zone({ art:'strahl', x:b.x, y:b.y, a:zuP(b)-s*.9+i*3.1416, l:950, b:70, warn:1.1, nach:3, dreh:s*.75, leise:i }); } },
    { n:'Strahlengitter', dauer:3.6, f(b, w){ for(let k=0;k<(w ? 3 : 2);k++) spaeter(k*1.1, () => { for(let i=0;i<5;i++){ const q = k%2, u = (i+.5)/5; zone({ art:'strahl', x:q ? 0 : u*R.w, y:q ? u*R.h : 0, a:q ? 0 : 1.571, l:q ? R.w : R.h, b:62, warn:1.15, leise:i }); } }); } },
    { n:'Tausend Augen', dauer:3, f(b, w){ for(let k=0;k<(w ? 4 : 2);k++) spaeter(k*.6, () => { for(let i=0;i<14;i++) schuss(b, i*.449+k*.22, 190, '#ff7aa8', 5); }); } } ],
  stier:[
    { n:'Er stürmt!', dauer:3.6, f(b, w){ for(let k=0;k<(w ? 4 : 3);k++) spaeter(k*1.05, () => { const a = zuP(b); b.steht = 1; zone({ art:'strahl', x:b.x, y:b.y, a, l:700, b:104, warn:.7, d:1.3 }); spaeter(.7, () => fahre(b, b.x+Math.cos(a)*680, b.y+Math.sin(a)*680, .32)); }); } },
    { n:'Hornwirbel', dauer:2.2, f(b, w){ b.steht = 1.8; zone({ art:'kreis', x:b.x, y:b.y, r:w ? 260 : 215, warn:1, d:1.3 }); if(w) spaeter(.9, () => zone({ art:'ring', x:b.x, y:b.y, r:200, warn:1, d:1.1 })); } },
    { n:'Bebender Boden', dauer:3, f(b, w){ b.steht = 1.4; const a = zuP(b); for(let i=1;i<7;i++) for(const s of w ? [-.6,0,.6] : [-.35,.35]) spaeter(i*.16, () => zone({ art:'kreis', x:b.x+Math.cos(a+s)*i*125, y:b.y+Math.sin(a+s)*i*125, r:66, warn:.9, nach:1, leise:i%3 })); } } ],
  springer:[
    { n:'Sprungserie', dauer:3.6, f(b, w){ for(let k=0;k<(w ? 5 : 3);k++) spaeter(k*.85, () => { const x = klemm(P.x, 60, R.w-60), y = klemm(P.y, 60, R.h-60); b.steht = .9; fahre(b, x, y, .8, 150); zone({ art:'kreis', x, y, r:135, warn:.8, d:1.2 }); }); } },
    { n:'Druckwelle: Lauf durch die Lücke!', dauer:3.2, f(b, w){ b.steht = 1.6; for(let i=0;i<(w ? 3 : 2);i++) spaeter(i*.9, () => zone({ art:'welle', x:b.x, y:b.y, a:zuP(b)+zf(.8,-.8), o:1.25, r:50, v:290, warn:.7, nach:3 })); } },
    { n:'Flohzirkus', dauer:3, f(b, w){ um(w ? 7 : 4, 280, (x, y) => R.marken.push({ x, y, typ:'springer', t:1 })); } } ],
  zuender:[
    { n:'Bombenteppich', dauer:3, f(b, w){ const a = zuP(b), k0 = w ? 2 : 1; for(let k=0;k<k0;k++) for(let i=1;i<8;i++) spaeter(i*.14+k*.9, () => { const q = a+k*.6; zone({ art:'kreis', x:b.x+Math.cos(q)*i*115, y:b.y+Math.sin(q)*i*115, r:78, warn:.95, nach:.8, leise:i%2 }); }); } },
    { n:'Lebende Bomben', dauer:3, f(b, w){ um(w ? 12 : 8, 330, (x, y) => R.marken.push({ x, y, typ:'zuender', t:1 })); } },
    { n:'Feuerkranz', dauer:2.8, f(b, w){ um(8, 185, (x, y, i) => i && zone({ art:'kreis', x, y, r:70, warn:1.1, nach:2, leise:i })); if(w) spaeter(1.3, () => zone({ art:'kreis', x:P.x, y:P.y, r:90, warn:.9 })); } } ]
};
// Neue Angriffe, wenn es eng wird: Bosse lernen einen bei halbem und einen bei einem Viertel Leben, Minibosse einen bei 40 %.
const inseln = (n, r, nah) => { const p = []; if(nah){ const a = zf(6.283); p.push({ x:klemm(P.x+Math.cos(a)*nah, 130, R.w-130), y:klemm(P.y+Math.sin(a)*nah, 130, R.h-130), r }); } for(let v=0;p.length<n && v<80;v++){ const q = { x:zf(R.w-130,130), y:zf(R.h-130,130), r }; if(p.every(o => abst(o, q) > r*2.4)) p.push(q); } return p; };
const LETZTE = [
  [ { n:'Grabreihen: Lauf durch die Lücken!', dauer:5, f(b){ const h = R.h/7, lw = 210; let g = klemm(P.x-lw/2, 0, R.w-lw); for(let i=0;i<7;i++) spaeter(i*.5, () => { g = klemm(g+zf(260,-260), 0, R.w-lw); zone({ art:'feld', x:0, y:i*h, w:g, h, warn:1.25, leise:i%2 }); zone({ art:'feld', x:g+lw, y:i*h, w:R.w-g-lw, h, warn:1.25, leise:1 }); }); } },
    { n:'Totentanz', dauer:6, f(b){ b.steht = 5; const s = Math.random() < .5 ? -1 : 1, a = zuP(b)+.8; for(let i=0;i<4;i++) zone({ art:'strahl', x:b.x, y:b.y, a:a+i*1.571, l:900, b:62, warn:1.2, nach:4, dreh:s*.5, leise:i }); um(8, 330, (x, y) => R.marken.push({ x, y, typ:'skelett', t:1.4 })); } } ],
  [ { n:'Splitterstern', dauer:4, f(b){ b.steht = 3.4; for(let k=0;k<6;k++) spaeter(.5+k*.5, () => { for(let i=0;i<12;i++) schuss(b, i*.524+k*.26, 205, '#a9ecff', 5); }); } },
    { n:'Eiszeit: Spring von Scholle zu Scholle!', dauer:6, f(b){ for(let k=0;k<3;k++) spaeter(k*1.8, () => zone({ art:'sicher', x:0, y:0, inseln:inseln(4, 125, 210), warn:1.7, d:1.4 })); } } ],
  [ { n:'Lavaflut: Wechsel die Seite!', dauer:6, f(b){ const quer = Math.random() < .5; let s = quer ? P.y < R.h/2 : P.x < R.w/2; for(let k=0;k<3;k++) spaeter(k*1.8, () => { zone(quer ? { art:'feld', x:0, y:s ? 0 : R.h/2, w:R.w, h:R.h/2, warn:1.7, nach:.5, d:1.2 } : { art:'feld', x:s ? 0 : R.w/2, y:0, w:R.w/2, h:R.h, warn:1.7, nach:.5, d:1.2 }); s = !s; }); } },
    { n:'Weltenbrand', dauer:6, f(b){ b.steht = 5; const s = Math.random() < .5 ? -1 : 1, a = zuP(b)+1; for(let i=0;i<3;i++) zone({ art:'strahl', x:b.x, y:b.y, a:a+i*2.094, l:900, b:66, warn:1.2, nach:4, dreh:s*.5, leise:i }); for(let i=0;i<7;i++) spaeter(1+i*.6, () => zone({ art:'kreis', x:P.x, y:P.y, r:78, warn:1.1, nach:.8, leise:i%2 })); } } ]
];
const LETZTE_MINI = {
  brocken:{ n:'Steinkessel: Raus aus der Mitte!', dauer:3.4, f(b){ const x = P.x, y = P.y; zone({ art:'kreis', x, y, r:190, warn:1.2, d:1.2 }); spaeter(1, () => { for(let i=0;i<10;i++) zone({ art:'kreis', x:x+Math.cos(i*.628)*290, y:y+Math.sin(i*.628)*290, r:82, warn:1.2, leise:i }); }); } },
  spinne:{ n:'Kokon: Bleib im Kreis!', dauer:3.6, f(b){ zone({ art:'ring', x:P.x, y:P.y, r:170, warn:1.8, nach:.6, d:1.1 }); um(6, 230, (x, y) => R.marken.push({ x, y, typ:'spinne', t:1.8 })); } },
  schild:{ n:'Eiskreuz', dauer:3.6, f(b){ b.steht = 3; const a = zuP(b); for(let k=0;k<2;k++) spaeter(k*1.2, () => { for(let i=0;i<4;i++) zone({ art:'strahl', x:b.x, y:b.y, a:a+k*.785+i*1.571, l:900, b:92, warn:1.15, leise:i }); }); } },
  rufer:{ n:'Schneesturm', dauer:3.8, f(b){ b.steht = 3; for(let k=0;k<5;k++) spaeter(k*.55, () => { for(let i=0;i<10;i++) schuss(b, i*.628+k*.31, 195, '#a9ecff', 5); }); } },
  oger:{ n:'Er tobt!', dauer:4.4, f(b){ for(let k=0;k<5;k++) spaeter(k*.75, () => { const x = P.x, y = P.y; b.steht = .8; fahre(b, x, y, .7, 120); zone({ art:'kreis', x, y, r:120, warn:.75, d:1.2 }); }); } },
  spaeher:{ n:'Blinzeln', dauer:4.4, f(b){ const w = R.w/4, h = R.h/3; for(let k=0;k<3;k++) spaeter(k*1.3, () => { for(let i=0;i<4;i++) for(let j=0;j<3;j++) if((i+j+k)%2) zone({ art:'feld', x:i*w, y:j*h, w, h, warn:1.3, leise:i+j }); }); } },
  stier:{ n:'Stampede: Such dir eine freie Bahn!', dauer:4.4, f(b){ const h = R.h/6; for(let k=0;k<2;k++) spaeter(k*1.8, () => { const frei = [zi(3), 3+zi(3)]; for(let i=0;i<6;i++) if(!frei.includes(i)) zone({ art:'feld', x:0, y:i*h, w:R.w, h, warn:1.6, d:1.2, leise:i }); }); } },
  springer:{ n:'Riesensprung', dauer:3.6, f(b){ const x = R.w/2, y = R.h/2; b.steht = 3; fahre(b, x, y, 1.6, 300); zone({ art:'kreis', x, y, r:300, warn:1.6, d:1.5 }); spaeter(1.6, () => { for(let i=0;i<2;i++) zone({ art:'welle', x, y, a:zuP(b)+zf(.7,-.7), o:1.3, r:60, v:270+i*70, warn:.5+i*.7, nach:2.6 }); }); } },
  zuender:{ n:'Kettenreaktion', dauer:3.8, f(b){ b.steht = 3; const s = zf(1); for(let r=1;r<6;r++) spaeter(r*.3, () => { for(let i=0;i<6;i++) zone({ art:'kreis', x:b.x+Math.cos(s+i*1.047+r*.25)*r*115, y:b.y+Math.sin(s+i*1.047+r*.25)*r*115, r:64, warn:1, leise:i }); }); } }
};
function bossSchritt(b, dt){
  if(b.typ === 'schild'){ const w = zuP(b)-b.blick; b.blick += klemm(Math.atan2(Math.sin(w), Math.cos(w)), -1.3*dt, 1.3*dt); b.block -= dt; }
  if(b.fahrt){ const f = b.fahrt; f.t += dt/f.d; const k = Math.min(1, f.t); b.x = f.x0+(f.x1-f.x0)*k; b.y = f.y0+(f.y1-f.y0)*k; b.hoch = Math.sin(k*Math.PI)*f.hoch; if(k >= 1){ b.fahrt = null; b.hoch = 0; } }
  if(!b.mini && wandelSchritt(b, dt)) return;
  const n = b.bossNr, wut = b.form || b.hp < b.max/2; b.gelernt ??= 0;
  if(b.mini && !b.gelernt && b.hp < b.max*.4 && !b.fahrt){ // Minibosse werden wütend und lernen einen Angriff dazu
    b.gelernt = 1; b.neu = LETZTE_MINI[b.typ]; b.cd = b.steht = 1.6; b.r *= 1.15; R.zonen = []; R.plan = []; R.schuesse = []; schuettel = 12; ring(b.x, b.y, 320, '#ff5a4a', .7); funken(b.x, b.y-20, '#ffb04a', 26); klang.stufe(); sag(`${b.name} wird wütend!`, 1.5); }
  b.cd -= dt; b.steht -= dt;
  if(b.cd <= 0){
    const eigene = b.mini ? [...MINI[b.typ], ...(b.gelernt ? [LETZTE_MINI[b.typ]] : [])] : b.form ? [...gestalt(b).neu, ...gestalt(b).alt.map(i => ANGRIFFE[n][i]), ...(b.form > 1 ? LETZTE[n] : [])] : ANGRIFFE[n], A = [...eigene, ...(b.extra || [])].filter(x => !(x.schild && b.schutz > 0));
    let g = b.neu; b.neu = null; b.zug = (b.zug || 0)+1; if(!g && b.zug === 2 && !b.mini) g = A.find(x => x.mech); while(!g || g === b.letzte && A.length > 1) g = aus(A); b.letzte = g; sag(g.n, 1.8); g.f(b, wut); b.cd = g.dauer + (b.form ? .55 : wut ? .3 : 1.1);
  }
}

/* ---------- Verwandlung: Nach jedem Drittel Leben nimmt der Boss eine neue Gestalt mit eigenen Angriffen an ---------- */
const gestalt = b => GESTALT[b.bossNr][Math.max(1, b.form)-1];
const GESTALT = [
  [{ typ:'boss1b', f:'#4affa8', r:58, v:80, vor:'Seine Knochen setzen sich neu zusammen …', alt:[0, 3], neu:[ // Knochendrache
    { n:'Knochenatem: Lauf vor ihm weg!', dauer:4, f(b){ b.steht = 3.9; const s = Math.random() < .5 ? -1 : 1; zone({ art:'kegel', x:b.x, y:b.y, a:zuP(b)-s*1.1, o:.8, l:640, warn:1.2, nach:2.6, dreh:s*.62, d:1.1 }); } },
    { n:'Sturzflug!', dauer:4.2, f(b){ for(let k=0;k<3;k++) spaeter(k*1.3, () => { const a = zuP(b), l = Math.min(760, abst(b, P)+240); b.steht = 1.35; b.blick = a; zone({ art:'strahl', x:b.x, y:b.y, a, l, b:124, warn:.95, d:1.3 }); spaeter(.8, () => fahre(b, b.x+Math.cos(a)*l, b.y+Math.sin(a)*l, .45, 90)); }); } },
    { n:'Flügelschlag: Lauf gegen den Wind!', mech:1, dauer:4, f(b){ b.steht = 3.6; b.wind = 3; zone({ art:'ring', x:b.x, y:b.y, r:285, warn:3, d:1.3 }); for(let i=0;i<4;i++) spaeter(.5+i*.6, () => { for(let k=0;k<8;k++) schuss(b, k*.785+i*.39, 170, '#efead0', 3); }); } } ] },
  { typ:'boss1c', f:'#b46cff', r:56, v:92, vor:'Der Drache zerfällt, doch etwas steigt aus ihm auf …', alt:[2], neu:[ // Totengeist: taucht neben dir auf und schwingt die Sense
    { n:'Seelenernte: Er taucht neben dir auf!', dauer:4.4, f(b){ for(let k=0;k<4;k++) spaeter(k*1.05, () => { const w = zf(6.283), x = klemm(P.x+Math.cos(w)*150, 90, R.w-90), y = klemm(P.y+Math.sin(w)*150, 110, R.h-80); funken(b.x, b.y-30, '#b46cff', 16); b.x = x; b.y = y; ring(x, y, 120, '#b46cff', .4); funken(x, y-30, '#b46cff', 16); b.steht = 1; zone({ art:'kegel', x, y, a:zuP(b), o:2.7, l:300, warn:.95, d:1.2 }); }); } },
    { n:'Geisterkreis: Brich aus!', dauer:4.2, f(b){ for(let k=0;k<2;k++) spaeter(k*2, () => { const x = P.x, y = P.y, w = zf(6.283); for(let i=0;i<9;i++) zone({ art:'kreis', x:x+Math.cos(w+i*.524)*235, y:y+Math.sin(w+i*.524)*235, r:62, warn:.8, nach:.7, leise:i }); zone({ art:'kreis', x, y, r:172, warn:1.75, d:1.4 }); }); } },
    { n:'Seelenstrom: Such die Lücke!', dauer:5, f(b){ const l = Math.random() < .5; for(let k=0;k<5;k++) spaeter(k*.9, () => { const g = klemm(P.y+zf(230,-230), 130, R.h-130); for(let y=30;y<R.h;y+=48) if(Math.abs(y-g) > 95) schuss({ x:l ? 8 : R.w-8, y, r:0, d:b.d }, l ? 0 : Math.PI, 215, '#c08aff', 9); }); } },
    { n:'Verlorene Seelen: Sammle sie ein!', mech:1, dauer:6.5, f(b){ b.steht = 6.4; lichter(b, 6, '#c08aff'); for(let k=0;k<5;k++) spaeter(1.4+k, () => { for(let i=0;i<10;i++) schuss(b, i*.628+k*.31, 160, '#c08aff', 4); }); } } ] }],
  [{ typ:'boss2b', f:'#ff4a78', r:50, v:96, vor:'Der Panzer zerspringt …', alt:[1, 2], neu:[ // Entfesseltes Herz
    { n:'Schutzschild: Zerstör die Kristalle!', schild:1, dauer:3, f(b){ schild(b, 'kristall', 3, 250, .02, 11, 1); } },
    { n:'Herzschlag: Lauf durch die Lücken!', dauer:4.8, f(b){ b.steht = 4; let a = zuP(b); for(let i=0;i<5;i++) spaeter(i*.7, () => { a += zf(.7, -.7); zone({ art:'welle', x:b.x, y:b.y, a, o:1.3, r:50, v:300, warn:.7, nach:3.4, d:.9 }); }); } },
    { n:'Scherbentanz', dauer:4.4, f(b){ b.steht = 3.6; const s = Math.random() < .5 ? -1 : 1; for(let k=0;k<20;k++) spaeter(.4+k*.16, () => { for(let i=0;i<4;i++) schuss(b, i*1.571+s*k*.21, 200, '#ff9ab8', 5); }); } } ] },
  { typ:'boss2c', f:'#5ad0ff', r:64, v:58, vor:'Das Eis kehrt zurück und wächst …', alt:[0], neu:[ // Eiskoloss: langsam, aber jeder Schlag bebt nach
    { n:'Eisfäuste: Pass auf die Risse auf!', dauer:4.8, f(b){ b.steht = 3.6; for(let k=0;k<4;k++) spaeter(k*1.05, () => { const x = P.x, y = P.y, w = k%2*.785; zone({ art:'kreis', x, y, r:112, warn:.95, d:1.3 }); spaeter(.9, () => { for(let i=0;i<4;i++) zone({ art:'strahl', x, y, a:w+i*1.571, l:430, b:46, warn:.8, leise:true }); }); }); } },
    { n:'Er springt!', dauer:4.6, f(b){ for(let k=0;k<3;k++) spaeter(k*1.4, () => { const x = P.x, y = P.y; b.steht = 1.4; fahre(b, x, y, 1, 230); zone({ art:'kreis', x, y, r:168, warn:1, d:1.4 }); spaeter(1, () => { schuettel = 12; for(let i=0;i<10;i++) schuss(b, i*.628+k*.3, 190, '#a9ecff', 4); }); }); } },
    { n:'Hagelsturm', dauer:4.4, f(b){ for(let i=0;i<30;i++) spaeter(i*.12, () => { const nah = i%5 === 0; zone({ art:'kreis', x:nah ? P.x : zf(R.w-50, 50), y:nah ? P.y : zf(R.h-50, 50), r:58, warn:1, leise:i%4 }); }); } },
    { n:'Eisiger Blick: Versteck dich hinter einem Eisblock!', mech:1, dauer:5, f(b){ const x = R.w/2, y = R.h*.46, w = zf(6.283); b.steht = 5; fahre(b, x, y, .6, 60);
      for(let i=0;i<3;i++) R.pfeiler.push({ x:x+Math.cos(w+i*2.094)*(230+zf(60)), y:y+Math.sin(w+i*2.094)*(200+zf(60)), r:36, eis:true, bis:zeit+4.6 }); spaeter(.65, () => zone({ art:'blick', x, y, warn:3, d:2, nach:.4 })); } } ] }],
  [{ typ:'boss3b', f:'#ffb02a', r:54, v:90, vor:'Er zerfällt zu Asche …', alt:[0, 2], neu:[ // Aschephönix
    { n:'Feuerflug!', dauer:4.6, f(b){ for(let k=0;k<3;k++) spaeter(k*1.35, () => { const a = zuP(b), l = abst(b, P)+300; b.steht = 1.4; zone({ art:'strahl', x:b.x, y:b.y, a, l, b:92, warn:1, nach:2.2, d:1.1 }); spaeter(.85, () => fahre(b, b.x+Math.cos(a)*l, b.y+Math.sin(a)*l, .45, 60)); }); } },
    { n:'Federsturm', dauer:4, f(b){ b.steht = 3.2; for(let k=0;k<5;k++) spaeter(.3+k*.55, () => { const a = zuP(b); for(let i=-3;i<4;i++) schuss(b, a+i*.24+(k%2 ? .12 : 0), 235, '#ffb03a', 4); }); } },
    { n:'Flammenschwingen: Bleib vor oder hinter ihm!', dauer:3.8, f(b){ b.steht = 3.4; for(let k=0;k<2;k++) spaeter(k*1.5, () => { const a = zuP(b); for(const s of [-1, 1]) zone({ art:'kegel', x:b.x, y:b.y, a:a+s*1.571, o:2.1, l:620, warn:1.2, nach:.4, leise:s > 0 }); zone({ art:'kreis', x:P.x, y:P.y, r:70, warn:1.2, leise:true }); }); } } ] },
  { typ:'boss3c', f:'#ff6a1f', r:64, v:60, vor:'Aus dem Ei bricht glühendes Gestein …', alt:[1], neu:[ // Lavatitan: Lava bleibt liegen
    { n:'Rein, raus, rein!', dauer:5.4, f(b){ b.steht = 5; for(let k=0;k<4;k++) spaeter(k*1.25, () => zone({ art:k%2 ? 'ring' : 'kreis', x:b.x, y:b.y, r:215, warn:1.2, d:1.2 })); } },
    { n:'Magmabrocken', dauer:4.4, f(b){ for(let k=0;k<6;k++) spaeter(k*.6, () => { const [x, y] = imRaum(P.x+P.dx*80, P.y+P.dy*80); zone({ art:'kreis', x, y, r:80, warn:1.1, nach:2.4, d:1.1, wurf:{ x:b.x, y:b.y-90, art:'fels' } }); spaeter(1.1, () => { for(let i=0;i<6;i++) schuss({ x, y, r:0, d:b.d }, i*1.047+k*.5, 165, '#ffb03a', 2.6); }); }); } },
    { n:'Lavaadern', dauer:4.6, f(b){ b.steht = 3.4; const s = Math.random() < .5 ? -1 : 1, w = zuP(b)+.5; for(let k=1;k<7;k++) spaeter(k*.3, () => { for(let i=0;i<5;i++){ const a = w+i*1.257+s*k*.2; zone({ art:'kreis', x:b.x+Math.cos(a)*(k*112+20), y:b.y+Math.sin(a)*(k*112+20), r:60, warn:1, nach:1.6, leise:i }); } }); } },
    { n:'Weltenglut: Bleib im grünen Licht, es wandert!', mech:1, dauer:8, f(b){ b.steht = 7.8; const [i] = inseln(1, 135, 330), w = zf(6.283); Object.assign(i, { vx:Math.cos(w)*105, vy:Math.sin(w)*105 }); const z = zone({ art:'sicher', x:0, y:0, inseln:[i], warn:2.8, nach:4.6, d:.9 }); spaeter(2.8, () => { z.wandert = true; }); } } ] }]
];
const WANDEL = 3, WANDEL_DA = 1.3;                 // so lange dauert die Verwandlung, und so lange vor dem Ende steht die neue Gestalt da
function raeume(b){ // Alles, was noch im Raum ist, fliegt in den Boss hinein
  R.zonen = []; R.plan = []; R.schuesse = []; R.netze = []; R.marken = []; R.lichter = []; R.pfeiler = R.pfeiler.filter(p => !p.eis);
  for(const g of R.gegner) if(g !== b && !g.tot){ g.tot = true; if(R.kugeln.length < 160) R.kugeln.push({ x:g.x, y:g.y, art:'xp', w:g.xp }); for(let i=0;i<3 && R.teilchen.length<240;i++) R.teilchen.push({ x:g.x, y:g.y-g.r, vx:(b.x-g.x)*zf(1.3,1), vy:(b.y-g.y)*zf(1.3,1), f:gestalt(b).f, t:.85, r:zf(6,3) }); }
}
function verwandle(b){
  b.form = (b.form || 0)+1; b.hp = b.max*(3-b.form)/3; b.wandel = WANDEL; b.wind = b.matt = b.zug = 0; b.ei = null; b.steht = WANDEL; b.cd = WANDEL+.4; b.fahrt = b.neu = null; b.hoch = 0; b.schutz = 0; raeume(b); klang.schlag(); sag(gestalt(b).vor, 2);
}
// Gibt true zurück, solange der Boss gerade nichts anderes tut
function wandelSchritt(b, dt){
  const G = gestalt(b), N = [EBENEN[reich()].boss, EBENEN[reich()].boss2, EBENEN[reich()].boss3];
  if(b.wandel > 0){
    const vorher = b.wandel; b.wandel -= dt; b.steht = .1; if(abst(b, P) < 190){ const d = abst(b, P)||1; P.x += (P.x-b.x)/d*330*dt; P.y += (P.y-b.y)/d*330*dt; }
    if(vorher > WANDEL_DA){ if(!ruhigeBilder) schuettel = Math.max(schuettel, 4); const w = zf(6.283); if(R.teilchen.length < 230) R.teilchen.push({ x:b.x+Math.cos(w)*150, y:b.y-30+Math.sin(w)*150, vx:-Math.cos(w)*260, vy:-Math.sin(w)*260, f:G.f, t:.5, r:zf(6,3) }); }
    if(vorher > WANDEL_DA && b.wandel <= WANDEL_DA){
      b.typ = G.typ; b.r = G.r; b.v *= G.v/(b.v1 || 74); b.v1 = G.v; b.name = b.name.replace(N[b.form-1], N[b.form]); b.cd = WANDEL_DA+.3; b.neu = G.neu[0]; R.riss2 = rissBoden(b, G.f); sag(`${b.name}!`, 2.2);
      for(const [r, t] of [[260,.6],[430,.9],[620,1.2]]) ring(b.x, b.y, r, G.f, t); funken(b.x, b.y-30, G.f, 44); schuettel = 14; klang.schlag(); klang.stufe(); for(let i=0;i<2;i++) R.kugeln.push({ x:b.x+(i ? 130 : -130), y:b.y+90, art:'hp', w:.2 });
      if(b.benommen){ b.benommen = 0; b.wandel = 0; betaeube(b, 3.4, `${b.name} ist noch benommen! Jetzt trifft alles härter.`); b.neu = G.neu[0]; }
    }
    return true;
  }
  if(b.wind > 0){ b.wind -= dt; const d = abst(b, P)||1; if(!(P.dash > 0)){ P.x += (P.x-b.x)/d*115*dt; P.y += (P.y-b.y)/d*115*dt; } if(R.teilchen.length < 200) R.teilchen.push({ x:b.x+zf(60,-60), y:b.y+zf(60,-60), vx:zf(520,-520), vy:zf(520,-520), f:'#dfe8e0', t:.7, r:3 }); }
  if(b.matt > 0){ b.matt -= dt; b.steht = .1; return true; }
  if(b.schutz > 0){ b.schutz -= dt; const da = b.wachen.filter(g => !g.tot);
    if(!da.length){ b.schutz = 0; betaeube(b, 3.2, 'Der Schild ist gebrochen! Jetzt trifft alles härter.'); return true; }
    if(b.schutz <= 0){ for(const k of da){ k.tot = true; funken(k.x, k.y-20, '#ff4a78', 14); } heile(b, .03); sag('Zu langsam, er hat sich geheilt.', 2); } }
  if(b.ei){ b.ei.t -= dt; b.steht = .1; if((b.ei.z -= dt) <= 0){ b.ei.z = 1.15; zone({ art:'kreis', x:P.x, y:P.y, r:82, warn:1.05, nach:.8, leise:true }); }
    const auf = b.ei.s >= b.max*.05; if(auf || b.ei.t <= 0){ b.benommen = auf; ring(b.x, b.y, 340, G.f, .8); funken(b.x, b.y-20, G.f, 36); verwandle(b); sag(auf ? 'Das Ei ist zerbrochen!' : 'Zu spät, er schlüpft!', 2); }
    return true; }
}
function betaeube(b, t, text){ b.matt = t; b.cd = .8; b.neu = null; R.plan = []; R.zonen = []; schuettel = 10; klang.stufe(); sag(text, 2.6); }
function legeEi(b){ b.hp = b.max/3; b.typ = 'boss3e'; b.ei = { t:7, z:.8, s:0 }; b.fahrt = b.neu = null; b.hoch = 0; b.wind = 0; raeume(b); klang.stufe(); sag('Er wird zum Ei: Zerbrich es, bevor er schlüpft!', 3); }
// Risse im Boden rund um die neue Gestalt
function rissBoden(b, f){ const p = new Path2D(); for(let i=0;i<9;i++){ let a = i*.698+zf(.3), x = b.x+Math.cos(a)*30, y = b.y+Math.sin(a)*20; p.moveTo(x, y); for(let k=0;k<9;k++){ a += zf(.5,-.5); x += Math.cos(a)*zf(75,45); y += Math.sin(a)*zf(75,45); if(x < 20 || y < 20 || x > R.w-20 || y > R.h-20) break; p.lineTo(x, y); if(k%3 === 1){ const q = a+(Math.random() < .5 ? .8 : -.8), l = zf(80,40); p.lineTo(klemm(x+Math.cos(q)*l, 10, R.w-10), klemm(y+Math.sin(q)*l, 10, R.h-10)); p.moveTo(x, y); } } } return { p, f, t:zeit, x:b.x, y:b.y }; }

/* ---------- Eingabe ---------- */
const tasten = new Set(), zeiger = { an:false, x:0, y:0, x0:0, y0:0, maus:false };
const TASTE = { KeyW:'n', ArrowUp:'n', KeyS:'s', ArrowDown:'s', KeyA:'w', ArrowLeft:'w', KeyD:'o', ArrowRight:'o' };
addEventListener('keydown', e => {
  if(e.target.matches?.('input')) return;
  if(TASTE[e.code] && modus === 'spiel' && !pause){ tasten.add(TASTE[e.code]); e.preventDefault(); }
  if((e.code === 'Space' || e.code.startsWith('Shift')) && modus === 'spiel' && !pause){ e.preventDefault(); if(!e.repeat) dash(); return; }
  taste(e);
});
addEventListener('keyup', e => tasten.delete(TASTE[e.code]));
addEventListener('blur', () => { tasten.clear(); zeiger.an = false; });
const feld = document.getElementById('feld'), c = feld.getContext('2d');
feld.addEventListener('pointerdown', e => { if(zeiger.an && e.pointerId !== zeiger.id){ if(modus === 'spiel' && !pause) dash(); return; } Object.assign(zeiger, { an:true, id:e.pointerId, maus:e.pointerType === 'mouse', x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY }); try{ feld.setPointerCapture(e.pointerId); }catch{} });
feld.addEventListener('pointermove', e => { if(e.pointerId !== zeiger.id) return; zeiger.x = e.clientX; zeiger.y = e.clientY; });
for(const n of ['pointerup','pointercancel']) feld.addEventListener(n, e => { if(e.pointerId === zeiger.id) zeiger.an = false; });
function richtung(){
  if(modus === 'start' || window.BOT) return bot();
  let x = tasten.has('o') - tasten.has('w'), y = tasten.has('s') - tasten.has('n');
  if(!x && !y && zeiger.an){
    if(zeiger.maus){ x = (zeiger.x-innerWidth*KAM.mx)/KAM.s + KAM.x - P.x; y = (zeiger.y-innerHeight/2)/KAM.s + KAM.y - P.y; if(Math.hypot(x, y) < 14) x = y = 0; }
    else { x = zeiger.x-zeiger.x0; y = zeiger.y-zeiger.y0; const d = Math.hypot(x, y); if(d > 60){ zeiger.x0 += x*(1-60/d); zeiger.y0 += y*(1-60/d); } if(d < 9) x = y = 0; }
  }
  const d = Math.hypot(x, y); return d ? [x/d, y/d] : [0, 0];
}
// Selbstläufer für den Startbildschirm: hält Abstand, umkreist die Horde, weicht Bodenzeichen aus
function bot(){
  if(modus === 'spiel' && R.zonen.some(z => z.t > z.warn-.25 && z.t < z.warn && inZone(z, P.x, P.y))) dash();
  let b = [0,0], best = -1e9;
  for(let i=0;i<16;i++){
    const a = i/16*6.283, vx = Math.cos(a), vy = Math.sin(a), x = P.x+vx*75, y = P.y+vy*75; let w = (vx*P.dx+vy*P.dy)*14;
    if(x<50||y<50||x>R.w-50||y>R.h-50) w -= 260;
    w -= Math.hypot(x-R.w/2, y-R.h/2)*.09;
    for(const e of R.gegner){ const d = Math.hypot(e.x-x, e.y-y)-e.r; if(d < 62) w -= (62-d)*1.5; else if(d < 260) w += .5; }
    for(const s of R.schuesse){ const d = Math.hypot(s.x+s.vx*.3-x, s.y+s.vy*.3-y); if(d < 55) w -= 50; }
    for(const z of R.zonen) if(inZone(z, x, y)) w -= z.t > z.warn-.9 ? 320 : 90;
    for(const k of R.kugeln){ const d = Math.hypot(k.x-x, k.y-y); if(d < 260) w += (k.art === 'xp' ? 4 : 14)*(1-d/260); }
    if(R.boss){ const d = Math.hypot(R.boss.x-x, R.boss.y-y); w -= Math.abs(d-120)*.25; }
    for(const l of R.lichter || []) w += 60*(1-Math.min(1, Math.hypot(l.x-x, l.y-y)/500));
    for(const z of R.zonen) if(z.art === 'sicher') w += 260*(1-Math.min(1, Math.min(...z.inseln.map(i => Math.hypot(i.x-x, i.y-y)))/700)); else if(z.art === 'blick') w += 260*(1-Math.min(1, Math.min(...R.pfeiler.map(p => { const a = Math.atan2(p.y-z.y, p.x-z.x); return Math.hypot(p.x+Math.cos(a)*70-x, p.y+Math.sin(a)*70-y); }))/700));
    for(const p of R.pfeiler) if(Math.hypot(p.x-x, p.y-y) < p.r+20) w -= 200;
    if(w > best){ best = w; b = [vx, vy]; }
  }
  return b;
}

/* ---------- Ein Zeitschritt ---------- */
function schritt(dt){
  zeit += dt; if(modus === 'spiel') L.zeit += dt; R.blende = Math.max(0, R.blende-dt*3.2);
  const [mx, my] = richtung(), v = 215*(1+S.tempo+(R.schub || 0)+(R.schubS || 0))*(P.lahm > 0 ? .65 : 1);
  P.laeuft = !!(mx || my); P.laufzeit = P.laeuft ? P.laufzeit+dt : 0; P.dx = mx; P.dy = my; if(Math.abs(mx) > .2) P.dir = mx;
  if(P.dash > 0){ P.dash -= dt; P.x += P.dashX*DASH.tempo*dt; P.y += P.dashY*DASH.tempo*dt; (P.spur ||= []).push([P.x, P.y, .25, P.dir]); }
  else { P.x += mx*v*dt; P.y += my*v*dt; }
  if(P.dashPause > 0) P.dashPause -= dt; if(P.spur) P.spur = P.spur.filter(s => (s[2] -= dt) > 0); P.unverwundbar -= dt; P.blitz -= dt; P.lahm = (P.lahm||0)-dt; schuettel = Math.max(0, schuettel-dt*22);
  for(const p of R.pfeiler) schiebe(P, p, P.r);
  const wechsel = tuer(mx, my); if(wechsel) return betrete(...wechsel);
  P.x = klemm(P.x, P.r, R.w-P.r); P.y = klemm(P.y, P.r+6, R.h-P.r);
  // Leben
  const kampf = R.gegner.length > 0; if(!tal('abgrund') || P.hp < S.leben*.5) P.hp = Math.min(S.leben, P.hp + S.regen*dt);
  if(tal('blutmagie') && kampf) P.hp = Math.max(1, P.hp - S.leben*.025*dt);
  if(aktiv('feuer') && (!SM.feuer.innen || SM.feuer.wild) && kampf){ P.hp = Math.max(1, P.hp - S.leben*.014*(hat('sonne') ? 2 : 1)*(SM.feuer.wild ? (SM.feuer.innen ? 1 : 2) : 1)*dt); }
  if(hat('blase') && kampf && !P.schild && !T.blase){ T.blase = 10; P.schild = 1; ring(P.x, P.y, 60, '#c8f0ff', .4); }
  if(hat('sturmstiefel') && !P.laeuft && kampf) P.hp = Math.max(1, P.hp - S.leben*.04*dt);
  // Nachschub
  if(R.aktiv && !R.boss){
    R.uhr += dt; if(los('meteor') && (R.fels -= dt) <= 0){ R.fels = 1.5; for(let i=0;i<3;i++) zone({ art:'kreis', x:P.x+(i ? zf(420,-420) : P.dx*60), y:P.y+(i ? zf(420,-420) : P.dy*60), r:80, warn:1.2, d:.8, leise:i }); }
    R.spawn -= dt; const lebend = R.gegner.length + R.marken.length;
    if(R.rest > 0 && lebend < R.max && R.spawn <= 0){ rudel(); R.spawn = lebend < 30 ? .2 : .6; }
    const fort = 1 - R.rest/R.gesamt; if(R.elite > 0 && fort > 1 - R.elite/(R.eliteBei+1)+ -.0001){ R.elite--; const p = punktFern(); R.marken.push({ ...p, typ:aus(['schleim','skelett','schuetze','brocken','stier','stachler','oger','spaeher','phantom'].filter(k => GEGNER[k].ab <= Math.max(1, R.d.tiefe))), elite:wuerfleBoni(R.d.tiefe), t:1.2 }); }
  }
  for(const m of R.marken){ m.t -= dt; if(m.t <= 0) macheGegner(m.typ, m.x, m.y, m.elite, m.bonus, m.wuchs); } R.marken = R.marken.filter(m => m.t > 0);
  for(const p of R.plan){ p.t -= dt; if(p.t <= 0 && (R.boss || p.immer)) p.f(); } R.plan = R.plan.filter(p => p.t > 0);
  lichterSchritt(dt); if(R.pfeiler.some(p => p.bis < zeit)) R.pfeiler = R.pfeiler.filter(p => { if(p.bis < zeit) funken(p.x, p.y-30, '#a9ecff', 10); return !(p.bis < zeit); });
  skillSchritt(dt); teamSchritt(dt); gegnerSchritt(dt); zonenSchritt(dt); kleinkram(dt);
  if(R.segen && (R.segen.t -= dt) <= 0){ R.segen = null; berechne(); }
  if(R.tipps?.length && sagT < .3) sag(R.tipps.shift(), 4);
  if(P.stirbt){ P.stirbt = false; return tod(); }
  if(R.aktiv && !R.boss && !R.rest && !R.elite && !R.gegner.length && !R.marken.length){ if(modus === 'start') starteRaum(); else raumFrei(); }
}
// Kurzer Satz in Laufrichtung. Solange er dauert, trifft dich nichts.
function dash(){
  if(P.dashPause > 0 || P.dash > 0) return; let x = P.dx, y = P.dy; if(!x && !y){ x = P.dir < 0 ? -1 : 1; y = 0; }
  P.dashX = x; P.dashY = y; P.dash = DASH.weg*(tal('satz') ? 2 : tal('haken') ? .7 : 1); P.dashPause = P.dashVoll = DASH.pause*(hat('sprung') ? .5 : 1)*(1-.15*tal('feder'))*(tal('satz') ? 1.4 : tal('haken') ? .5 : 1); P.nachhall = zeit+2; if(tal('sturmdash')) for(let i=0;i<3;i++) R.knalle.push([P.x+x*i*75, P.y+y*i*75, 85, 90, '#7fd0c0']); P.unverwundbar = Math.max(P.unverwundbar, P.dash+.12+tal('nebel')); if(tal('tanz')) for(const id in LOS) T[id] = 0; P.lahm = 0; if(modus === 'spiel' && R.aktiv) dashSkills(); klang.dash?.();
}
function schiebe(a, p, r){ const d = Math.hypot(a.x-p.x, a.y-p.y), m = p.r+r; if(d < m && d > 0){ a.x = p.x+(a.x-p.x)/d*m; a.y = p.y+(a.y-p.y)/d*m; } }
const tuerOffen = d => R.frei || d === R.her;
function tuer(mx, my){
  if(modus !== 'spiel') return;
  for(const d in R.d.links){ if(!tuerOffen(d)) continue; const g = RI[d], quer = g[0] ? Math.abs(P.y-R.h/2) : Math.abs(P.x-R.w/2), rand = { n:P.y, s:R.h-P.y, w:P.x, o:R.w-P.x }[d];
    if(quer < 52 && rand < P.r+8 && mx*g[0]+my*g[1] > .4) return [R.d.links[d], g[2]]; }
}
function gegnerSchritt(dt){
  const G = R.gegner = R.gegner.filter(e => !e.tot);
  for(let i=0;i<G.length;i++){
    const e = G[i], dx = P.x-e.x, dy = P.y-e.y, d = Math.hypot(dx, dy)||1; let v = e.v, a = Math.atan2(dy, dx); e.ph += dt; e.da += dt; e.weiss -= dt; e.dir = dx < 0 ? -1 : 1;
    if(e.kalt > 0) v *= e === R.boss ? .8 : e.starr > 0 ? .1 : .5;
    if(e === R.boss){ bossSchritt(e, dt); if(R.boss !== e) continue; if(e.steht > 0 || d < 85) v = 0; }
    else if(e.typ === 'schuetze' && !e.elite){ if(d < 230) a += Math.PI; else if(d < 330) v = 0; e.cd -= dt; if(e.cd <= 0 && d < 520){ e.cd = zf(3.4,2.4); R.schuesse.push({ x:e.x, y:e.y-14, vx:dx/d*200, vy:dy/d*200, d:e.d, t:4 }); } }
    else if(e.typ === 'schild'){ const w = Math.atan2(Math.sin(a-e.blick), Math.cos(a-e.blick)); e.blick += klemm(w, -1.15*dt, 1.15*dt); e.block -= dt; }
    else if(e.typ === 'spinne'){ if((e.cd -= dt) <= 0 && d < 430){ e.cd = zf(5,3.5); R.netze.push({ x:P.x+P.dx*70, y:P.y+P.dy*70, x0:e.x, y0:e.y, r:66, t:-.5 }); } }
    else if(e.typ === 'springer'){ if(e.satz){ e.satz.t += dt/.85; const k = Math.min(1, e.satz.t); e.x = e.satz.x+(e.satz.zx-e.satz.x)*k; e.y = e.satz.y+(e.satz.zy-e.satz.y)*k; e.hoch = Math.sin(k*Math.PI)*90; if(k >= 1){ e.satz = null; e.hoch = 0; e.cd = zf(2.2,1.1); } }
      else if((e.cd -= dt) <= 0 && d < 620){ const l = Math.min(1, 330/d), zx = klemm(e.x+dx*l+zf(40,-40), 30, R.w-30), zy = klemm(e.y+dy*l+zf(40,-40), 30, R.h-30); e.satz = { t:0, x:e.x, y:e.y, zx, zy }; zone({ art:'kreis', x:zx, y:zy, r:e.elite ? 90 : 58, warn:.85, d:.8, leise:true }); } }
    else if(e.typ === 'heiler' || e.typ === 'rufer'){ if(d < 300) a += Math.PI; else if(d < 420) v = 0; e.cd -= dt;
      if(e.cd <= 0 && e.typ === 'heiler'){ e.cd = 2.6; e.puls = .7; for(const o of G) if(o !== e && o !== R.boss && abst(o, e) < 230) o.hp = Math.min(o.max, o.hp+o.max*(o.elite ? .05 : .3)); }
      if(e.cd <= 0 && e.typ === 'rufer'){ e.cd = 4.5; e.puls = .7; if(G.length < 130) for(let k=0;k<4;k++){ const w = k*1.571+zf(.6); R.marken.push({ x:klemm(e.x+Math.cos(w)*85, 30, R.w-30), y:klemm(e.y+Math.sin(w)*85, 30, R.h-30), typ:'skelett', t:.8 }); } } e.puls -= dt; }
    else if(e.typ === 'maus') a += Math.sin(e.ph*4)*.7;
    else if(VERHALTEN[e.typ]){ const o = { v, a }; VERHALTEN[e.typ](e, o, dt, d); if(e.tot) continue; v = o.v; a = o.a; }
    else if(e.typ === 'zuender' && !e.elite){ if(e.zuend === undefined && d < 85){ e.zuend = .75; zone({ art:'kreis', x:e.x, y:e.y, r:88, warn:.75, d:1.2 }); } if(e.zuend !== undefined){ v = 0; if((e.zuend -= dt) <= 0){ e.tot = true; R.siege++; funken(e.x, e.y, '#ffb640', 12); R.kugeln.push({ x:e.x, y:e.y, art:'xp', w:e.xp }); continue; } } }
    if(kann(e, 'wut') && e.hp < e.max/2) v *= 1.6; if(e.eil > zeit) v *= 1.4;
    if(kann(e, 'eis') && d < EISRADIUS) P.lahm = .15;
    const reif = (k, s) => { e.takt[k] = (e.takt[k] ?? s*.6)-dt; if(e.takt[k] > 0) return false; e.takt[k] = s; return true; };
    if(kann(e, 'diener') && G.length < 130 && reif('diener', 5.5)) for(let k=0;k<5;k++) R.marken.push({ x:klemm(e.x+zf(90,-90), 30, R.w-30), y:klemm(e.y+zf(90,-90), 30, R.h-30), typ:e.typ === 'schleim' ? 'schleim' : 'skelett', t:.7 });
    if(kann(e, 'glut') && reif('glut', 2.5)){ zone({ art:'kreis', x:P.x, y:P.y, r:84, warn:1.05, nach:1.5 }); }
    if(kann(e, 'strahl') && reif('strahl', 3.6)){ const w = zf(1.5); for(let k=0;k<4;k++) zone({ art:'strahl', x:e.x, y:e.y, a:w+k*1.571, l:400, b:48, warn:1.1, leise:k }); }
    e.x += Math.cos(a)*v*dt; e.y += Math.sin(a)*v*dt;
    for(let j=i+1;j<G.length;j++){ const o = G[j], x = o.x-e.x, y = o.y-e.y, m = (e.r+o.r)*.86; if(Math.abs(x) < m && Math.abs(y) < m){ const q = Math.hypot(x, y)||.1; if(q < m){ const s = (m-q)/q*.25, ge = e === R.boss || e.elite ? .1 : 1, go = o === R.boss || o.elite ? .1 : 1; e.x -= x*s*ge; e.y -= y*s*ge; o.x += x*s*go; o.y += y*s*go; } } }
    for(const p of R.pfeiler) schiebe(e, p, e.r*.7);
    e.x = klemm(e.x, e.r*.6, R.w-e.r*.6); e.y = klemm(e.y, e.r*.6, R.h-e.r*.6);
    if(d < e.r+P.r-3 && !(e.hoch > 25) && !e.unter && !(e.weg > 0) && e.typ !== 'dieb'){ if(kann(e, 'vampir') && P.unverwundbar <= 0) { e.hp = Math.min(e.max, e.hp + e.max*.06); R.texte.push({ x:e.x, y:e.y-e.r*2, s:'saugt Leben', f:'#ff8da6', t:.8, g:17 }); } verletze(e.d*(e.schwach?.[0] > zeit ? 1-e.schwach[1] : 1)); if(tal('frosthaut') && e !== R.boss) e.kalt = e.starr = 1.2; }
    if(e.zahl > 0 && (e.zt -= dt) <= 0){ if(R.texte.length < 50) R.texte.push({ x:e.x+zf(10,-10), y:e.y-e.r*1.9, s:Math.max(1, Math.round(e.zahl)), f:'#fbf7dc', t:.55, g:15+Math.min(9, e.zahl/60) }); e.zahl = 0; e.zt = .45; }
  }
  for(const s of R.schuesse){ s.x += s.vx*dt; s.y += s.vy*dt; s.t -= dt; if(Math.hypot(s.x-P.x, s.y-P.y+14) < 19){ s.t = 0; verletze(s.d); } if(s.x<0||s.y<0||s.x>R.w||s.y>R.h) s.t = 0; } R.schuesse = R.schuesse.filter(s => s.t > 0);
  for(const n of R.netze){ n.t += dt; if(n.t > 0 && n.t < 5 && !(P.dash > 0) && Math.hypot(n.x-P.x, n.y-P.y) < n.r) P.lahm = .12; } R.netze = R.netze.filter(n => n.t < 5);
}
function kleinkram(dt){
  const m = hat('magnetumhang') ? 1e4 : 95*(1+tal('magnet')*.35);
  for(const k of R.kugeln){
    if(k.warte > 0){ if((k.warte -= dt) <= 0) k.zu = true; continue; }
    const d = abst(k, P); if(d < m) k.zu = true;
    if(k.zu){ k.v = (k.v||160)+900*dt; k.x += (P.x-k.x)/(d||1)*k.v*dt; k.y += (P.y-k.y)/(d||1)*k.v*dt; if(d < 24+k.v*dt){ k.weg = true; if(k.art === 'xp') gibXp(k.w); else if(k.art === 'gold') gibGold(k.w); else if(k.art === 'fund'){ L.funde.push(k.w); klang.stufe(); R.texte.push({ x:P.x, y:P.y-60-24*R.texte.filter(t => t.g === 20).length, s:`Unbekannt: ${SLOTS[k.w.slot][0]}`, f:RANG[k.w.ab].f, t:1.6, g:20 }); sag(`${L.funde.length > 1 ? L.funde.length+' Funde warten' : 'Ein Fund wartet'} darauf, untersucht zu werden`, 4, true); hud(true); sichere(); } else if(k.art === 'stufe'){ L.frei++; klang.stufe(); R.texte.push({ x:P.x, y:P.y-80, s:'Skillstufe gratis!', f:'#8fe3a8', t:1.6, g:20 }); hud(true); sichere(); } else P.hp = Math.min(S.leben, P.hp+S.leben*k.w*(hat('herzring') ? 2 : 1)); } }
  }
  R.kugeln = R.kugeln.filter(k => !k.weg);
  for(const p of R.teilchen){ p.t -= dt; if(!p.ring){ p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 420*dt; } } R.teilchen = R.teilchen.filter(p => p.t > 0);
  for(const t of R.texte){ t.t -= dt; t.y -= 34*dt; } R.texte = R.texte.filter(t => t.t > 0);
  for(const b of R.blitze) b.t -= dt; R.blitze = R.blitze.filter(b => b.t > 0);
  for(const d of R.dinge){
    const nah = abst(d, P) < d.r+P.r+14; if(!nah){ d.nah = false; continue; } if(d.nah) continue; if(d.ab > zeit){ if(d.art === 'gong') d.nah = true; continue; } d.nah = true;
    if(d.art === 'schrein'){ if(!R.aktiv) continue; const s = SCHREIN[d.k]; d.weg = true; const lang = s.t+5*tal('schrein'); R.segen = { k:d.k, t:lang, t0:lang }; berechne(); funken(d.x, d.y, s.f, 24); ring(P.x, P.y, 160, s.f, .5); klang.stufe(); sag(`${s.name}: ${s.text} für ${s.t+5*tal('schrein')} Sekunden`, 3); }
    if(d.art === 'gong'){ klang.schlag(); zeigeGong(); }
    if(d.art === 'mensch') sprich(d.id);
    if(d.art === 'pult'){ L.funde.length ? zeigeHeld('funde') : sag('Keine Funde da. Besiegte Räume bringen neue.', 3); }
    if(d.art === 'truhe') zeigeHeld('truhe');
    if(d.art === 'treppe'){ if(L.ebene === 3 && !L.gewonnen){ L.gewonnen = true; zeigeSieg(); } else naechsteEbene(); return; }
  }
  R.dinge = R.dinge.filter(d => !d.weg);
}
function gibXp(n){ if(modus !== 'spiel') return; klang.xp(); L.xp += n*mehrDurch('xp')*(hat('weise') ? 1.5 : 1)*(hat('abenteuer') ? 1.7 : 1)*(hat('magnetumhang') ? 1.15 : 1)*(1+.06*tal('lehre'))*(1+(teamAn().includes('samir') ? .1 : 0)+(mitDabei('aklug') ? .08*teamK(L.hs.aklug.st)*(zusatz('aklug', 'stark') ? 1.5 : 1) : 0)+(mitDabei('sammeln') && zusatz('sammeln', 'xp') ? .1 : 0)); while(L.xp >= xpBedarf(L.level)){ L.xp -= xpBedarf(L.level); L.level++; L.punkte++; berechne(); P.hp = Math.min(S.leben, P.hp+S.leben*.3); klang.stufe(); sag(L.level === REIHEN[4] ? `Level ${L.level}: Schutz-Skills frei! Öffne „Held“.` : REIHEN.includes(L.level) ? `Level ${L.level}: neue Skill-Reihe frei! Öffne „Held“.` : `Level ${L.level}: +5 Leben und ein Talentpunkt`, REIHEN.includes(L.level) ? 6 : 2.5); R.teilchen.push({ x:P.x, y:P.y, ring:130, t:.5, f:'#fff3c4' }); } }
const goldMal = () => (hat('schatzhelm') ? 2 : 1)*(hat('weise') ? .75 : 1)*(hat('klee') ? .8 : 1)*(hat('abenteuer') ? 1.7 : 1);
function gibGold(n){ if(modus === 'spiel'){ L.gold += Math.round(n*goldMal()*mehrDurch('gold')*(mitDabei('sammeln') ? 1+.08*teamK(L.hs.sammeln.st)+(zusatz('sammeln', 'gold') ? .15 : 0) : 1)); klang.gold(); } }

/* ---------- Items ---------- */
// Ein Fund ist ein Item, das man noch nicht kennt. slot: Art, ab: Farbe zu Beginn, mal: Versuche zum Aufwerten, mal0: wie viele es am Anfang waren.
function neuerFund(slot, ab, mal){
  const alle = SLOTEIGEN[slot], erst = slot === 'ring' ? aus(HAUPT) : alle[0], tiefe = L?.best || 0;
  const wurf = [erst, ...mische(alle.filter(k => k !== erst))].slice(0, 4).map((k, i) => [k, EIGEN[k].w*(1+EIGEN[k].z*tiefe)*(i ? .85 : 1.15)*zf(1.12, .9)]);
  return { slot, ab, mal, mal0:mal, tiefe, wurf, kennt:false, rang:ab, guete:1, name:`${aus(SLOTS[slot][1])} ${aus(EIGEN[wurf[0][0]].n)}` };
}
// Rechnet die Werte eines Items aus Wurf, Farbe und Güte neu aus
function forme(i){
  if(i.rang === 4 && !i.leg){ // passende legendäre Kraft: für eigene Skills oder ohne Bedingung
    const schon = new Set([...L.funde, ...(L.truhe || [])].flatMap(x => x === i ? [] : [x.leg, x.leg2])), frei = Object.keys(LEGENDEN).filter(k => LEGENDEN[k].slot === i.slot && !hat(k)), neu = frei.filter(k => !schon.has(k)), alle = neu.length ? neu : frei, gut = alle.filter(k => !LEGENDEN[k].skill || platzVon(LEGENDEN[k].skill));
    i.leg = aus(gut.length ? gut : alle.length ? alle : Object.keys(LEGENDEN).filter(k => LEGENDEN[k].slot === i.slot)); i.name = LEGENDEN[i.leg].name;
  }
  i.werte = i.wurf.slice(0, RANG[i.rang].n).map(([k, v]) => [k, v*RANG[i.rang].m*i.guete]); return i;
}
const verstaerke = (i, f) => { i.werte = i.werte.map(([k, v]) => [k, v*f]); };
// Jede richtige Antwort in Folge erhöht die Chance. vor = 1 rechnet die Antwort schon mit, um die es gerade geht.
// Auf Orange zählt beides nur halb, damit Legendäres etwas Besonderes bleibt.
const serienBonus = (vor=0) => SERIE*Math.min(SERIE_MAX, (L.serie || 0)+vor);
const chance = (i, vor=0) => Math.min(1, CHANCE[i.rang+1]+(serienBonus(vor)+MEHR*(i.plus || 0))*(i.rang === 3 ? .5 : 1)+(i.rang === 3 ? FUNKE*(L.funken || 0) : 0)+(hat('klee') ? .08 : 0)+.04*tal('glueck')+.1*tal('gruendlich')-.08*tal('haendler')+.2*tal('risiko'));
const kannAufwerten = i => i.rang < 4 && i.mal > 0 && !i.aus;
// Ergebnis einer Antwort beim Untersuchen. Gibt zurück, was passiert ist.
function werteAuf(i, ok, glueck=Math.random()){
  if(!i.kennt){ i.kennt = true; if(!ok) i.mal--; forme(i); return ok ? 'erkannt' : 'erkanntAus'; }
  i.mal--; if(!ok && tal('risiko')){ i.weg = true; return 'zerstoert'; } if(!ok) return 'aus';
  if(glueck < chance(i)){ i.rang++; i.plus = 0; if(i.rang === 4) L.funken = 0; forme(i); return 'hoch'; }
  // Ohne neue Farbe wächst die Chance: bei diesem Item stark, auf orange ein wenig auch bei allen anderen
  i.plus = (i.plus || 0)+1; if(i.rang === 3) L.funken = (L.funken || 0)+1; i.guete *= TROST; forme(i); return 'trost';
}
// Zwei Items für denselben Platz werden eins und behalten alle Werte und Kräfte
function verschmilz(a, b){
  const [i, j] = b.rang > a.rang ? [b, a] : [a, b], w = new Map(i.werte); for(const [k, v] of j.werte) w.set(k, w.has(k) ? Math.max(w.get(k), v)+Math.min(w.get(k), v)*SCHMELZ.halb : v);
  const legs = [...new Set([i.leg, j.leg].filter(Boolean))]; return { slot:i.slot, rang:i.rang, tiefe:i.tiefe, name:i.name, werte:[...w], leg:legs[0], leg2:legs[1], schmied:Math.max(i.schmied || 0, j.schmied || 0), verschmolzen:true };
}
const preisItem = i => Math.round((i.kennt === false ? .6 : 1)*SCHWER.gold*[.5,.9,1.6,2.6,4][i.kennt === false ? i.ab : i.rang]*(1+.2*L.best));
const preisSchmied = i => Math.round(SCHMIED.gold*(1+(i.schmied || 0)*.7)*(1+.15*L.best)*(1-.12*tal('schmiede'))/5)*5;
const preisKraft = () => Math.round(SCHMIED.gold*4*(1+.15*L.best)/5)*5;
const schmiedGrenze = () => SCHMIED.mal + Math.max(0, L.ebene-3);
