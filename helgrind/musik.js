'use strict';
/* Musik: Jedes Stück liegt als zwei oder drei gleich lange Spuren in musik/ (erzeugt mit tools/musik.py). Sie laufen immer gleichzeitig, hier wird nur geregelt, wie laut jede ist:
   a = Beat, Bass und Fläche, b = Melodie und volles Schlagzeug, c = nur Bosse, ab der zweiten Gestalt. Fehlt eine Datei, bleibt es still. */
const MUSIK = { lager:[92, 16, 'ab'], ebene1:[144, 32, 'ab'], ebene2:[150, 32, 'ab'], ebene3:[156, 32, 'ab'], mini:[156, 16, 'ab'], boss1:[160, 32, 'abc'], boss2:[154, 32, 'abc'], boss3:[168, 32, 'abc'] };   // Schläge pro Minute, Takte, Spuren
const MUSIKRAND = .1, MUSIKTON = 1.0595;          // Die Datei hat an beiden Enden Überlappung. MUSIKTON: einen Halbton höher und etwas schneller
let musikLaut = speicher.hol('tw-musik', 1), musikWeg = null, musikStueck = null, musikLaedt = '', musikFehlt = {};
const musikDatei = {};                            // geladene, noch gepackte Dateien. Entpackt liegt immer nur das laufende Stück im Speicher.
const MUSIKSTUFEN = [[1, 'an'], [.45, 'leise'], [0, 'aus']];

// Weg des Tons: Spuren → Filter (dumpf im Menü) → Lautstärke → Begrenzer
function musikAufbau(){
  if(musikWeg || !audio) return; const f = audio.createBiquadFilter(), g = audio.createGain(), k = audio.createDynamicsCompressor(); f.type = 'lowpass'; f.frequency.value = 18000; f.Q.value = .4; g.gain.value = 0;
  k.threshold.value = -9; k.ratio.value = 6; k.attack.value = .004; k.release.value = .18; f.connect(g).connect(k).connect(audio.destination); musikWeg = { f, g };
}
// Was soll gerade laufen? n = Stück, b und c = Lautstärke der Spuren, dumpf = Grenze des Filters, laut, hoch = einen Halbton höher
function musikWunsch(){
  const menue = !huelle.hidden || pause; if(modus !== 'spiel' || !R?.d) return { n:'lager', b:1, c:0, dumpf:18000, laut:.8 };
  if(imLager()) return { n:'lager', b:1, c:0, dumpf:menue ? 5000 : 18000, laut:menue ? .6 : .85 };
  const b = R.boss, i = (L.ebene-1)%3+1, w = { n:'ebene'+i, b:1, c:0, dumpf:18000, laut:1 };
  if(b && R.aktiv){ w.n = b.mini ? 'mini' : 'boss'+i; const form = b.form || 0; w.c = form ? 1 : 0; w.hoch = b.mini ? b.hp < b.max/2 : form > 1; if(b.wandel > WANDEL_DA){ w.dumpf = 320; w.b = w.c = 0; } }
  else if(!R.aktiv){ w.b = 0; w.dumpf = 2600; w.laut = .75; }      // Raum geschafft: nur noch der Beat, wie von nebenan
  if(menue){ w.dumpf = Math.min(w.dumpf, 900); w.laut *= .55; }
  return w;
}
const musikHin = (p, z, t) => { const j = audio.currentTime; p.cancelScheduledValues(j); p.setTargetAtTime(z, j, t); };
function musikHole(n){ return musikDatei[n] ||= Promise.all([...MUSIK[n][2]].map(async k => { const r = await fetch(`musik/${n}${k}.mp3`); if(!r.ok) throw new Error(r.status); return r.arrayBuffer(); })); }
async function musikLade(n){ const roh = await musikHole(n); return Promise.all(roh.map(x => audio.decodeAudioData(x.slice(0))));
}
function musikEnde(s, t){ if(!s) return; musikHin(s.g.gain, 0, t/3); for(const q of s.q) q.stop(audio.currentTime+t*1.6); }
async function musikWechsel(n){
  musikLaedt = n; let teile;
  try{ teile = await musikLade(n); }catch{ delete musikDatei[n]; musikFehlt[n] = performance.now(); if(musikLaedt === n) musikLaedt = ''; return; }
  if(musikLaedt !== n) return; musikLaedt = ''; if(musikWunsch().n !== n || !musikLaut || stumm) return;
  const [bpm, takte, sp] = MUSIK[n], l = takte*240/bpm, w = musikWunsch(), hart = n !== 'lager' && n.slice(0, 5) !== 'ebene', t0 = audio.currentTime+.06, g = audio.createGain(); g.connect(musikWeg.f);
  musikEnde(musikStueck, hart ? .35 : 1.4); g.gain.setValueAtTime(hart ? 1 : 0, audio.currentTime); if(!hart) g.gain.setTargetAtTime(1, t0, .4);
  const s = musikStueck = { n, g, q:[], sp:{}, hoch:false };
  teile.forEach((puffer, i) => { const q = audio.createBufferSource(), v = audio.createGain(); q.buffer = puffer; q.loop = true; q.loopStart = MUSIKRAND; q.loopEnd = MUSIKRAND+l; v.gain.value = i ? w[sp[i]] : 1; q.connect(v).connect(g); q.start(t0, MUSIKRAND+.1); s.q.push(q); s.sp[sp[i]] = v; });
  s.stand = '';
  // Mini- und Bossmusik der Ebene schon einmal holen, damit sie beim Kampf sofort da ist
  if(n.startsWith('ebene')) setTimeout(() => { for(const x of ['mini', 'boss'+n.slice(5)]) musikHole(x).catch(() => delete musikDatei[x]); }, 4000);
}
// Läuft mit der Anzeige zehnmal je Sekunde
function musikTakt(){
  if(!audio || window.TEST && !window.MUSIKTEST) return; musikAufbau(); const aus = stumm || !musikLaut || document.hidden, w = musikWunsch();
  if(aus){ if(musikStueck){ musikEnde(musikStueck, .3); musikStueck = null; } musikLaedt = ''; return; }
  if(musikStueck?.n !== w.n && musikLaedt !== w.n && !(performance.now()-(musikFehlt[w.n] || -1e9) < 20000)) musikWechsel(w.n);
  const s = musikStueck, stand = [w.b, w.c, w.dumpf, w.laut, w.hoch, musikLaut, s?.n].join(); if(!s || s.stand === stand) return; s.stand = stand;
  const passt = s.n === w.n; if(passt){ musikHin(s.sp.b.gain, w.b, w.b ? .12 : .5); if(s.sp.c) musikHin(s.sp.c.gain, w.c, .12); if(!!w.hoch !== s.hoch){ s.hoch = !!w.hoch; for(const q of s.q) q.playbackRate.setValueAtTime(s.hoch ? MUSIKTON : 1, audio.currentTime); } }
  musikHin(musikWeg.f.frequency, w.dumpf, w.dumpf > 5000 ? .1 : .2); musikHin(musikWeg.g.gain, .42*w.laut*musikLaut, .15);
}
document.addEventListener('visibilitychange', () => { if(!audio) return; if(document.hidden) audio.suspend(); else audio.resume(); });
