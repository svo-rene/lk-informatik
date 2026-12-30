'use strict';
// Anzeige über dem Spielfeld: Startbild, Bücher mit Fragen, Heldentafel, Karte
const $ = i => document.getElementById(i), huelle = $('huelle'), tafel = $('tafel');
const esc = s => String(s).replace(/[&<>"']/g, z => '&#' + z.charCodeAt(0) + ';');
const kn = (a, v, t, k='', mehr='') => `<button type="button" data-a="${a}" data-v="${esc(v)}" class="${k}" ${mehr}>${t}</button>`;
const HANDY = matchMedia('(pointer:coarse)').matches;
let art = '', reiter = 'karte', B = null, lern = speicher.hol('tw-lern', {});

let gemalt = 0, zurueckKauf = null;            // wann zuletzt neu gezeichnet wurde, was eben verkauft wurde
function zeige(html, k){ gemalt = performance.now(); art = k; pause = k !== 'start'; tasten.clear(); zeiger.an = false; if(modus === 'spiel'){ sagT = 0; $('hinweis').textContent = ''; } tafel.className = k; huelle.className = k; tafel.innerHTML = html; huelle.hidden = false; huelle.scrollTop = 0; if(k !== 'start') tafel.focus({ preventScroll:true }); }
function zu(){ if(R?.dinge) for(const d of R.dinge) if(d.art === 'gong' && abst(d, P) < d.r+P.r+14) d.nah = true; zurueckKauf = null; art = ''; huelle.hidden = true; pause = false; hud(true); sichere(); }
$('dashB').addEventListener('pointerdown', e => { e.preventDefault(); if(modus === 'spiel' && !pause) dash(); });
// leise: überschreibt nichts, was noch dasteht
function sag(t, d=3, leise){ if(modus !== 'spiel' || leise && sagT > .5) return; $('hinweis').textContent = t; sagT = d; }

/* ---------- Einführung im ersten Lauf ---------- */
// Jeder Hinweis bleibt stehen, bis man ihn befolgt hat. wann: passt er gerade, ok: ist er erledigt, ziel: Pfeil im Raum
const unbekannt = () => L.funde.some(f => !f.kennt);
const SCHULE = [
  { k:'leute', wann:() => imLager() && neueLeute().length > 0, ok:() => Object.keys(L.leute || {}).length > 0, t:() => `${LEUTE[neueLeute()[0]].name} ist neu im Lager. Geh hin oder tippe auf den gelben Knopf.`, ziel:() => R.dinge.filter(d => d.art === 'mensch' && !kennt(d.id)).slice(0, 1).map(d => [d.x, d.y-90]) },
  { k:'lauf', wann:imLager, ok:() => Math.hypot(P.x-R.w/2, P.y-R.h*.62) > 80, t:() => HANDY ? 'Leg einen Finger auf den Bildschirm und zieh, um zu laufen.' : 'Lauf mit WASD oder den Pfeiltasten. Du kannst auch die Maus gedrückt halten.' },
  { k:'buch', wann:() => imLager() && unbekannt(), ok:() => L.richtig+L.falsch > 0, t:() => 'Du hast einen unbekannten Fund. Lauf zum Buch, dort findest du heraus, was er kann.', ziel:() => R.dinge.filter(d => d.art === 'pult').map(d => [d.x, d.y-120]) },
  { k:'anlegen', wann:() => imLager() && L.funde.some(f => f.kennt), ok:() => Object.values(L.items).some(Boolean) || !L.funde.length && L.richtig+L.falsch > 0, t:() => 'Dein Item liegt noch beim Buch. Leg es an, erst dann macht es dich stärker.', ziel:() => R.dinge.filter(d => d.art === 'pult').map(d => [d.x, d.y-120]) },
  { k:'tuer', wann:imLager, ok:() => !imLager(), t:() => 'Geh durch eine Tür. Das Zeichen daneben zeigt, was für ein Item du dort bekommst.', ziel:() => Object.keys(R.d.links).map(d => [R.w/2+RI[d][0]*(R.w/2-46), R.h/2+RI[d][1]*(R.h/2-46)]) },
  { k:'kampf', wann:() => R.aktiv, ok:() => R.siege > 9, t:() => 'Deine Skills treffen von allein. Lauf im Kreis um die Monster und bleib nicht stehen.' },
  { k:'dash', wann:() => R.aktiv, ok:() => P.dash > 0, t:() => `Wird es eng? ${HANDY ? 'Tippe auf den Pfeilknopf' : 'Drück die Leertaste'}: Beim Dash trifft dich nichts.` },
  { k:'xp', wann:() => R.aktiv, ok:() => L.level > 1, t:() => 'Lauf über die leuchtenden Splitter. Sie bringen Erfahrung, damit steigst du im Level auf.' },
  { k:'fund', wann:() => ruhig() && !imLager() && unbekannt(), ok:() => L.geschafft > 0 && imLager(), t:() => 'Der Raum ist leer. Tippe oben auf den gelben Knopf: Im Lager untersuchst du deinen Fund.' },
  { k:'karte', wann:() => ruhig() && L.geschafft > 0, ok:() => sprungGenutzt || L.geschafft > 4, t:() => `${HANDY ? 'Tippe oben rechts auf die Karte' : 'Klick oben rechts auf die Karte oder drück M'}. Damit springst du sofort in jeden Raum, in dem du schon warst.` },
  { k:'weiter', wann:() => ruhig() && !imLager(), ok:() => R.aktiv && L.schule.karte, t:() => 'Weiter durch die nächste Tür! Räum erst ein paar Räume, dann schaffst du den Boss.' }
];
let sprungGenutzt = speicher.hol('tw-sprung', 0);    // solange das niemand ausprobiert hat, leuchtet die Karte
const schuleJetzt = () => SCHULE.find(s => !L.schule[s.k] && s.wann());
function schuleText(){
  for(const s of SCHULE) if(!L.schule[s.k] && s.ok()) L.schule[s.k] = 1;
  if(L.schule.weiter){ delete L.schule; speicher.setz('tw-schule', 1); return ''; }
  return schuleJetzt()?.t() || '';
}

/* ---------- Leisten ---------- */
let hudT = 0;
// Was der gelbe Knopf tut: ins Lager gehen, Funde zeigen oder zurück in den letzten Raum
const kannSpringen = () => ruhig() && L.karte.some(r => r.besucht && r.id !== L.ort);
const fundZiel = () => !ruhig() ? '' : imLager() && neueLeute().length ? 'leute' : !imLager() && (neueLeute().length || L.funde.some(offenF)) ? 'lager' : L.funde.length ? 'funde' : imLager() && L.her ? 'zurueck' : '';
// Nach einer Niederlage führt der Weg zurück in denselben Raum, dort ist es dann leichter
const heimText = () => { const r = L.karte[L.her]; return !r?.pech || r.frei ? 'Zurück in den Dungeon' : `Nochmal versuchen${L.ebene < 4 || r.typ === 'kampf' || r.typ === 'elite' ? ' (jetzt leichter)' : ''}`; };
function hud(alles){
  if(modus !== 'spiel') return; $('hud').hidden = false;
  $('hpB').style.transform = `scaleX(${klemm(P.hp/S.leben, 0, 1)})`; $('hpT').textContent = `${Math.ceil(P.hp)} / ${S.leben}`;
  $('xpB').style.transform = `scaleX(${L.xp/xpBedarf(L.level)})`; $('xpT').textContent = `Level ${L.level}${L.name ? ', '+L.name : ''}`; $('gold').textContent = L.gold;
  $('boss').hidden = !R.boss; if(R.boss){ $('bossN').textContent = R.boss.name; const b = R.boss, q = b.hp/b.max, voll = b.mini ? q : b.wandel > 0 ? b.wandel > WANDEL_DA ? 0 : 1-b.wandel/WANDEL_DA : q*3-2+(b.form || 0); $('boss').dataset.form = b.mini ? 0 : (b.form || 0)+1; $('bossB').style.transform = `scaleX(${klemm(voll, 0, 1)})`; }
  const n = (kennt('anselm') ? L.punkte : 0) + (kannKaufen() && kennt('kaja') ? 1 : 0), neu = imLager() ? [] : neueLeute(), offen = L.funde.some(offenF), ziel = fundZiel(), fb = $('fundB'); const pk = $('paktB'); pk.hidden = !fluchZahl(); if(+pk.dataset.n !== fluchZahl()){ pk.dataset.n = fluchZahl(); pk.innerHTML = `${zeichen('fluch')}<b>${fluchZahl()}</b>`; } fb.hidden = !ziel; if(ziel) fb.textContent = ziel === 'leute' ? `Sprich mit ${LEUTE[neueLeute()[0]].name}` : ziel === 'zurueck' ? heimText() : neu.length ? `Neu im Lager: ${LEUTE[neu[0]].name}` : `${L.funde.length} ${L.funde.length === 1 ? 'Fund' : 'Funde'} ${!offen ? 'ansehen' : imLager() ? 'untersuchen' : 'ins Lager bringen'}`; $('punkt').hidden = !n; $('punkt').textContent = n;
  if(R.aktiv && !R.boss) $('ort').textContent = `Noch ${R.rest + R.gegner.length + R.marken.length} Monster${los('eile') && R.uhr < 60 ? `, ${Math.ceil(60-R.uhr)} s` : ''}`; else $('ort').textContent = R.boss ? '' : R.d.typ === 'lager' ? 'Lager' : `Ebene ${L.ebene}: ${thema().name}`;
  $('miniB').className = kannSpringen() ? sprungGenutzt ? 'bereit' : 'bereit lockt' : '';
  $('dashB').lastElementChild.style.transform = `scaleY(${Math.max(0, P.dashPause||0)/(P.dashVoll||DASH.pause)})`;
  if(alles){ kleineKarte(); $('skills').innerHTML = L.plaetze.filter(Boolean).map(p => `<div title="${SKILLS[p.skill].name}" style="opacity:${p.an?1:.35}">${zeichen(p.skill)}<b>${p.stufe}</b></div>`).join(''); }
}
function kannKaufen(){ return REIHEN.some((lv, r) => { const p = L.plaetze[r]; return L.level >= lv && (!p || offeneWahl(p) > 0 || (L.frei || L.gold >= preisStufe(p.stufe, r))); }); }

/* ---------- Start ---------- */
let wahl = { schulart:'', klasse:0, fach:'', themen:[], skill:'wirbel', name:'' };
let leeren = false, startSeite = 0, vomLink = false, linkFehler = [];                // 0 Startbild, dann Fach, Klasse, Lernbereiche, Name und Skill, 5 ist die Bestenliste
const eindeutig = l => [...new Set(l)], artVon = t => t.schulart || 'Gymnasium';   // Themen ohne Angabe gehören zum Gymnasium
const faecher = () => eindeutig(FRAGEN.themen.map(t => t.fach));
// Alle Klassen eines Fachs nach Schulart, das Gymnasium zuerst
const schularten = fach => eindeutig(FRAGEN.themen.filter(t => t.fach === fach).map(artVon)).sort();
const klassenVon = (fach, s) => eindeutig(FRAGEN.themen.filter(t => t.fach === fach && artVon(t) === s).flatMap(t => t.klassen)).sort((a, b) => a-b);
const stufen = fach => schularten(fach).flatMap(schulart => klassenVon(fach, schulart).map(klasse => ({ schulart, klasse })));
const bereiche = w => FRAGEN.themen.filter(t => artVon(t) === w.schulart && t.fach === w.fach && t.klassen.includes(w.klasse));
// Themen mit "vorwahl": false stehen zur Auswahl, sind aber nicht von Anfang an angekreuzt
const vorwahl = w => bereiche(w).filter(t => t.vorwahl !== false).map(t => t.id);
// Macht aus Themen eine gültige Auswahl: die Schulart, Klasse und das Fach mit den meisten davon, k ist die gewünschte Klasse
function ordne(ids, k){
  const alle = faecher().flatMap(fach => stufen(fach).map(s => ({ fach, ...s }))), meine = w => bereiche(w).map(t => t.id).filter(id => ids.includes(id));
  const wert = w => meine(w).length*4+(w.klasse === k ? 2 : 0)+(w.schulart === 'Gymnasium' ? 1 : 0), w = alle.sort((a, b) => wert(b)-wert(a))[0], themen = meine(w);
  return { ...w, themen:themen.length ? themen : vorwahl(w) };
}
const anzahl = ids => FRAGEN.fragen.filter(f => ids.includes(f.thema)).length;
// Auswahl von Klasse und Themen, nach Fächern gruppiert. a ist der Vorsatz der Knöpfe: Startbild oder laufendes Spiel.
const istLK = s => s === 'Leistungskurs';   // hat keine einzelne Klasse, gilt für 11 und 12
const klassenName = w => istLK(w.schulart) ? 'Leistungskurs 11/12' : `Klasse ${+w.klasse}`;
const vonBis = k => k.length > 1 ? `Klasse ${k[0]} bis ${k.at(-1)}` : `Klasse ${k[0]}`;
const fachKnoepfe = (w, a) => `<div class="wahl gross">${faecher().map(x => kn(a+'fach', x, `${esc(x)}<small>${schularten(x).map(s => istLK(s) ? s : (s === 'Gymnasium' ? '' : s+', ')+vonBis(klassenVon(x, s))).join('<br>')}</small>`, '', `aria-pressed="${x === w.fach}"`)).join('')}</div>`;
const klassenKnoepfe = (w, a) => schularten(w.fach).map(s => `<h3>${esc(s)}</h3><div class="wahl">${klassenVon(w.fach, s).map(n => kn(a+'klasse', `${s} ${n}`, istLK(s) ? '11/12' : n, 'zahl', `aria-pressed="${n === w.klasse && s === w.schulart}" aria-label="${istLK(s) ? 'Leistungskurs, Klasse 11 und 12' : `${esc(s)}, Klasse ${n}`}"`)).join('')}</div>`).join('');
function bereichKnoepfe(w, a){
  const t = bereiche(w), ids = w.themen, alle = t.every(x => ids.includes(x.id)), an = x => `aria-pressed="${ids.includes(x.id)}"`, lbs = eindeutig(t.map(x => x.lehrplan));
  // Viele Themen (Leistungskurs) stehen nach Lernbereichen sortiert, die Überschrift schaltet alle Themen darunter
  const gruppen = t.length > 12 && lbs.map(lb => { const m = t.filter(x => x.lehrplan === lb), n = m.filter(x => ids.includes(x.id)).length; return `<div class="gruppe">${kn(a+'gruppe', lb, `<span>${esc(lb)}<small>${n === m.length ? 'alle Themen' : n ? `${n} von ${m.length} Themen` : 'kein Thema'}</small></span>`, '', `aria-pressed="${n === m.length ? 'true' : n ? 'mixed' : 'false'}"`)}<div class="wahl">${m.map(x => kn(a+'thema', x.id, esc(x.name), '', an(x))).join('')}</div></div>`; }).join('');
  const alleKn = t.length > 1 ? kn(a+'alle', '', alle ? 'Alle abwählen' : 'Alle auswählen', 'schlicht') : '', stand = `<span class="klein" role="status">${ids.length ? `${anzahl(ids)} Fragen, nur diese kommen im Spiel vor` : 'Wähle mindestens einen Lernbereich'}</span>`;
  return gruppen ? `<div class="reihe eng">${alleKn}${stand}</div><div class="gruppen">${gruppen}</div>` : `<div class="liste">${t.map(x => kn(a+'thema', x.id, `<span>${esc(x.name)}<small>${esc(x.lehrplan || '')}</small></span>`, '', an(x))).join('')}</div><div class="reihe eng">${alleKn}${stand}</div>`;
}
// Name für die Bestenliste, bleibt im Browser
const wuerfle = () => aus(['Funken','Nebel','Schatten','Sturm','Frost','Donner','Glut','Mond','Silber','Eisen'])+aus(['fuchs','wolf','rabe','falke','dachs','luchs','eule','drache','bär','otter']);
const nameFeld = n => `<div class="namen"><input id="name" value="${esc(n)}" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Dein Name im Spiel">${kn('wuerfeln', '', 'Zufall')}</div><p class="klein">Nimm am besten einen Fantasienamen. Er wird nur in diesem Browser gespeichert.</p>`;
const zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
function listeBild(id){
  const l = bestenliste(), zeile = (x, i) => `<li class="${x.id === id ? 'ich' : ''}"><i>${i+1}</i><div><b>${esc(x.name || 'Ohne Namen')}</b><span>${x.fach ? `${esc(x.fach)}, ${klassenName(x)}. ` : ''}Ebene ${+x.ebene}, ${+x.richtig} von ${x.richtig+x.falsch} Fragen richtig</span></div><strong>${zahl(x.p)}</strong></li>`, ich = l.findIndex(x => x.id === id);
  return `${l.length ? `<ol class="besten">${l.slice(0, 10).map(zeile).join('')}${ich > 9 ? zeile(l[ich], ich) : ''}</ol>` : '<p>Noch steht niemand hier. Mit der ersten richtigen Antwort kommst du auf die Liste.</p>'}<p class="klein">Punkte: ${zahl(PUNKTE.ebene)} für jede geschaffte Ebene, ${PUNKTE.richtig} für jede richtige Antwort, 1 für jedes Monster. Eine falsche Antwort kostet ${-PUNKTE.falsch}. Die Liste zeigt alle Läufe in diesem Browser.</p>`;
}
const themenText = w => { const t = bereiche(w); return t.length > 12 && w.themen.length > 6 ? w.themen.length === t.length ? `alle ${t.length} Themen` : `${w.themen.length} von ${t.length} Themen` : w.themen.map(id => esc(tName(id))).join(', '); };
const kurzWahl = w => `${esc(w.fach)}, ${klassenName(w)}${istLK(w.schulart) ? '' : ', '+esc(w.schulart)}`;
// Ändert Fach oder Klasse. Was danach noch passt, bleibt. Mit fuelle wird der Rest gleich ergänzt (im laufenden Spiel).
function stelle(w, neu, fuelle){
  if(Object.entries(neu).every(([k, v]) => w[k] === v)) return; Object.assign(w, neu);
  const l = stufen(w.fach); if(!l.some(s => s.schulart === w.schulart && s.klasse === w.klasse)) Object.assign(w, fuelle ? l.find(s => s.klasse === w.klasse) || l[0] : { schulart:'', klasse:0 });
  w.themen = w.klasse ? vorwahl(w) : [];
}
// Ein ganzer Lernbereich an oder aus, die Reihenfolge der Themen bleibt
const wechsleGruppe = (w, lb) => { const t = bereiche(w), m = t.filter(x => x.lehrplan === lb).map(x => x.id), voll = m.every(id => w.themen.includes(id)); return t.map(x => x.id).filter(id => m.includes(id) ? !voll : w.themen.includes(id)); };
const klassenWert = v => { const [schulart, klasse] = v.split(' '); return { schulart, klasse:+klasse }; };
const LBTEXT = 'LB ist die Nummer des Lernbereichs im sächsischen Lehrplan.';
// Erklärung vor dem ersten Lauf, im Spiel unter „Pause“
const hilfe = () => `<ol class="hilfe">${[
  ['wirbel', 'Lauf und weich aus', `Deine Skills treffen von allein. Du musst nur in Bewegung bleiben. ${HANDY ? 'Zieh mit einem Finger, um zu laufen. Der Pfeilknopf oder ein zweiter Finger löst einen Dash aus.' : 'Laufen: WASD, Pfeiltasten oder Maus gedrückt halten. Die Leertaste löst einen Dash aus.'} Dabei trifft dich nichts.`],
  ['fund', 'Sammle Funde', 'Ist ein Raum leer geräumt, bekommst du einen Fund: ein Item, von dem du noch nicht weißt, was es kann.'],
  ['sprung', 'Spring über die Karte', 'Ist der Raum leer, tippe oben rechts auf die Karte. Mit einem Tipp bist du in jedem Raum, in dem du schon warst, auch im Lager.'],
  ['frage', 'Beantworte Fragen', 'Deine Funde untersuchst du im Lager. Die erste Frage zeigt dir, was im Fund steckt. Mit jeder weiteren richtigen Antwort kann er eine bessere Farbe bekommen: grau, blau, gelb, lila, orange. Jeder Fund hat nur ein paar Versuche.'],
  ['gold', 'Werde stärker', 'Leg gute Items an. Mit Gold und Erfahrung bekommst du neue Skills und Talente. Im Lager triffst du nach und nach Leute, die dir dabei helfen.'],
  ['boss', 'Besiege den Boss', 'Auf jeder Ebene wartet einer. Er verwandelt sich zweimal und greift dann anders an. Danach geht es tiefer. Wirst du besiegt, wachst du im Lager auf und behältst deine Ausrüstung.']
].map(([z, t, x]) => `<li>${zeichen(z)}<div><b>${t}</b><span>${x}</span></div></li>`).join('')}</ol>`;
// So funktioniert das Aufwerten: vor der allerersten Frage, in den Funden und unter „Pause“
const aufwertHilfe = () => `<ul class="farben">${FARBE.map((f, r) => `<li style="--f:var(--r${r})"><b>${f}</b><span>${r === 4 ? '4 Werte und eine legendäre Kraft' : r ? `${r+1} Werte` : '1 Wert'}</span></li>`).join('')}</ul>
<ol class="hilfe">${[
  ['stufe', 'Was bringt das?', 'Jede bessere Farbe gibt deinem Item mehr und stärkere Werte, zum Beispiel mehr Schaden oder mehr Leben. Orange verändert sogar, wie deine Skills wirken.'],
  ['frage', 'Wie geht das?', 'Beantworte eine Frage. Ist sie richtig, hast du eine gute Chance auf die nächste Farbe. Klappt es nicht, werden die Werte trotzdem etwas besser.'],
  ['fund', 'Wie oft geht das?', `Das zeigen die Punkte: ${versuche({ mal:3, mal0:4 })} heißt, du hast noch 3 von 4 Versuchen. Jede Frage beim Aufwerten kostet einen, auch eine falsche Antwort.`],
  ['boss', 'Wo gibt es bessere Items?', 'Funde von Elitegegnern starten schon blau, Funde von Bossen und Minibossen gelb. Von dort ist es nicht mehr weit bis orange.']
].map(([z, t, x]) => `<li>${zeichen(z)}<div><b>${t}</b><span>${x}</span></div></li>`).join('')}</ol>`;
// Link mit der Auswahl, zum Weitergeben an eine Klasse
const anker = w => '#'+['klasse'+w.klasse, ...w.themen].join('-');
const linkKnopf = a => `<p class="wegzu" id="linkP"><span>Schick deiner Klasse genau diese Auswahl.</span>${kn(a+'link','','Link kopieren')}</p>`;
function kopiereLink(w){
  const link = location.href.split('#')[0]+anker(w), p = $('linkP'), zeig = () => { p.innerHTML = `<input readonly aria-label="Link zu dieser Auswahl" value="${esc(link)}">`; p.firstChild.select(); };
  if(!navigator.clipboard) return zeig(); navigator.clipboard.writeText(link).then(() => { p.firstChild.textContent = 'Kopiert! Wer den Link öffnet, bekommt genau diese Lernbereiche.'; p.firstChild.setAttribute('role', 'status'); }, zeig);
}
const wechsle = (ids, v) => ids.includes(v) ? ids.filter(x => x !== v) : [...ids, v];
function merkeWahl(){ speicher.setz('tw-wahl', { klasse:wahl.klasse, themen:wahl.themen }); try{ history.replaceState(null, '', anker(wahl)); }catch{} zeigeStart(); }
function zeigeStart(){
  const gleich = art === 'start' && +tafel.dataset.seite === startSeite, oben = gleich ? huelle.scrollTop : 0, fokus = document.activeElement?.dataset; modus = 'start'; $('hud').hidden = true; const alt = speicher.hol('tw-lauf', null), w = wahl;
  const kopf = (n, t, text) => `<div class="weg"><span class="klein">Schritt ${n} von 4</span><i style="--n:${n/4}"></i></div><h2>${t}</h2><p>${text}</p>`, zurueck = kn('seite', startSeite-1, 'Zurück');
  zeige([
    () => `<h1 class="logo">Helgrind</h1><p class="ruf">Wie tief kommst du?</p>
    ${linkFehler.length ? `<p class="warnung" role="alert">Im Link steht etwas, das es hier nicht gibt: ${linkFehler.map(esc).join(', ')}. ${vomLink ? 'Alles andere ist ausgewählt.' : 'Wähle deine Lernbereiche selbst aus.'}</p>` : ''}
    ${alt?.v ? vomLink && String([...w.themen].sort()) !== String([...(alt.themen || [])].sort()) ? `<div class="reihe">${kn('weiterMit','',`Weiterspielen mit: ${themenText(w)}`,'haupt')}${kn('weiter','','Weiterspielen wie bisher')}<span class="klein">Ebene ${+alt.ebene}, Level ${+alt.level}. Dein Held bleibt, nur die Fragen ändern sich.</span></div>` : `<div class="reihe">${kn('weiter','','Weiterspielen','haupt')}<span class="klein">Ebene ${+alt.ebene}, Level ${+alt.level}</span></div>` : ''}${speicher.hol('tw-rekord', 0) > 3 ? `<p class="klein" style="margin-top:8px">Dein Rekord: Ebene ${+speicher.hol('tw-rekord', 0)}</p>` : ''}
    <h3>So geht’s</h3>${hilfe()}
    <div class="reihe">${kn('seite', vomLink ? 4 : 1, alt ? 'Neuen Lauf beginnen' : 'Los geht’s', alt ? '' : 'haupt')}${bestenliste().length ? kn('seite', 5, 'Bestenliste') : ''}</div>`,
    () => `${kopf(1, 'Welches Fach?', 'Alle Fragen im Spiel kommen aus diesem Fach.')}${fachKnoepfe(w, '')}<div class="reihe">${zurueck}</div>`,
    () => `${kopf(2, 'Welche Klasse?', `${esc(w.fach)} nach dem sächsischen Lehrplan`)}${klassenKnoepfe(w, '')}<div class="reihe">${zurueck}</div>`,
    () => `${kopf(3, 'Welche Lernbereiche?', `${kurzWahl(w)}. Tippe weg, was du nicht üben willst. ${LBTEXT}`)}${bereichKnoepfe(w, '')}${w.themen.length ? linkKnopf('') : ''}<div class="reihe">${kn('seite', 4, 'Weiter', 'haupt', w.themen.length ? '' : 'disabled')}${zurueck}</div>`,
    () => `${kopf(4, 'Dein Held', 'Unter diesem Namen stehst du in der Bestenliste.')}${nameFeld(w.name ||= wuerfle())}<h3>Dein erster Skill</h3><div class="skillwahl">${Object.keys(SKILLS).filter(k => !SKILLS[k].reihe).map(k => kn('skill', k, zeichen(k)+SKILLS[k].name, '', `aria-pressed="${w.skill === k}"`)).join('')}</div>
    <p class="klein" style="margin-top:8px">${SKILLS[w.skill].text} Er greift von allein an und wird stärker mit ${SKAL[WAECHST[w.skill]].n}. Später kommen mehr Skills dazu.</p>
    <p class="zusammen"><b>${kurzWahl(w)}</b><span>${themenText(w)}</span>${vomLink ? kn('seite', 1, 'Ändern', 'schlicht') : ''}</p>
    <div class="reihe">${kn('neu', '', 'In den Dungeon', 'haupt')}${vomLink ? kn('seite', 0, 'Zurück') : zurueck}${alt?.v ? '<span class="klein">Dein alter Lauf wird dabei ersetzt.</span>' : ''}</div>`,
    () => `<h2>Bestenliste</h2>${listeBild(alt?.id)}<div class="reihe">${kn('seite', 0, 'Zurück', 'haupt')}${bestenliste().length ? kn('leeren', '', leeren ? 'Wirklich alles löschen?' : 'Liste leeren') : ''}</div>`
  ][startSeite](), 'start');
  tafel.dataset.seite = startSeite; huelle.scrollTop = oben; if(gleich && fokus?.a) tafel.querySelector(`[data-a="${fokus.a}"][data-v="${fokus.v}"]`)?.focus({ preventScroll:true });
}
function vorfuehrung(){ // Hintergrund des Startbilds: das Spiel spielt sich selbst
  L = { v:5, weg:null, team:{ mira:{ support:'ball' }, freya:{ support:'frost' } }, teamAn:['mira','freya'], platz:1, hs:{ ball:{ st:2, z:[] }, frost:{ st:2, z:[] } }, ebene:1, karte:baueEbene(1), ort:0, funde:[], frei:0, joker:0, last:[], gold:0, xp:0, level:20, punkte:0, talente:{}, plaetze:[{skill:'feuer',stufe:2,an:true},{skill:'sterne',stufe:2,an:true},{skill:'meteor',stufe:1,an:true},{skill:'schatten',stufe:1,an:false}], wahl:{ feuer:['tempo'], sterne:['tempo'] }, items:{ helm:{ werte:[['leben',900],['regen',40]] } }, serie:0, best:0, themen:[] };
  S = null; berechne(); P.hp = S.leben; const r = L.karte.find(r => r.typ === 'kampf'); r.tiefe = 4; r.frei = false; betrete(r.id);
}

/* ---------- Fragen ---------- */
let zuletzt = [];                                  // damit eine eben falsch beantwortete Frage nicht sofort wiederkommt
let themaZuletzt = [];
function waehleFrage(themen, stufe){
  // Falsch beantwortete Fragen kommen nach etwa zehn anderen wieder, aber höchstens jedes zweite Mal
  const nochmal = Math.random() < .5, wert = f => { const l = lern[f.id], neu = zuletzt.lastIndexOf(f.id), her = zuletzt.length-neu; if(l?.offen && neu >= 0 && her > 8) return (nochmal ? -3-her*.05 : 6)+Math.abs(f.stufe-stufe)*4; return (neu < 0 ? 0 : 10+neu) + (!l ? 1+Math.random() : l.offen ? Math.random() : 9 + l.z/1e13 + Math.random()*.0001) + Math.abs(f.stufe-stufe)*2; };
  // Themen reihum: das am längsten nicht gefragte Thema bekommt den Vorzug
  let b = null, m = 1e9; for(const f of FRAGEN.fragen) if(themen.includes(f.thema)){ const w = wert(f)+Math.max(0, themaZuletzt.indexOf(f.thema)+1)*1.5/Math.max(1, themaZuletzt.length); if(w < m){ m = w; b = f; } }
  // Etwa jede vierte Frage ist eine Aufgabe mit neuen Zahlen. War eine falsch, kommt sie bevorzugt wieder.
  const v = vorlagenFuer(themen, stufe).filter(([t, i]) => !zuletzt.slice(-10).includes(`v-${t}-${i}`)), alt = v.filter(([t, i]) => lern[`v-${t}-${i}`]?.offen), nur = v.filter(x => x[0] === b.thema), q = alt.length && Math.random() < .3 ? aus(alt) : nur.length && Math.random() < .3 ? aus(nur) : null; if(q) b = erzeuge(q[0], q[1]) || b;
  themaZuletzt = [...themaZuletzt.filter(t => t !== b.thema && themen.includes(t)), b.thema];
  zuletzt.push(b.id); if(zuletzt.length > 40) zuletzt.shift(); return b;
}
const tName = id => FRAGEN.themen.find(t => t.id === id)?.name || id;
const goldFuer = s => Math.round(goldMal()*SCHWER.gold*[0,1,1.5,2.1][s]*(1+.32*L.best)*(1+.05*Math.min(10, L.serie))*(1+.1*tal('nase'))*(tal('haendler') ? 2 : tal('gruendlich') ? .6 : 1));
const stufeFuer = i => FRAGE_FUER[i.kennt ? i.rang+1 : i.ab > 1 ? 2 : 1], offenF = i => !i.kennt || kannAufwerten(i);
const mitListe = () => L.funde.filter(i => offenF(i) && !nichtMit.has(i)).slice(0, STAPEL_MAX);
let nichtMit = new Set();   // beim gemeinsamen Untersuchen abgewählte Funde
const ruhig = () => !R.aktiv && !R.wartet && !R.gegner.length;
// zweck: fund (untersuchen und aufwerten), schmied (Item verstärken) oder kraft (legendäre Kraft übertragen)
function frage(zweck, item, stufe, mehr){
  const f = zumTippen(waehleFrage(L.themen, stufe)); B = { zweck, item, stufe, f, an:new Set(), weg:new Set(), ord:(f.sortiert ? x => x : mische)((f.antworten || f.teile).map((_, i) => i)), folge:[], fertig:null, tipp:'', seit:performance.now(), ...mehr }; merkeFrage(); maleFrage();
}
// Die offene Frage steht im Spielstand: Neu laden bringt dieselbe Frage zurück
function merkeFrage(){ const n = x => L.funde.indexOf(x); L.offen = { zweck:B.zweck, stufe:B.stufe, f:B.f, ord:B.ord, weg:[...B.weg], tipp:B.tipp, joker:B.joker, item:n(B.item), platz:B.platz, ziel:B.ziel, liste:B.liste?.map(n) }; sichere(); }
function holeFrage(){
  const o = L.offen, item = o.zweck === 'schmied' ? L.items[o.platz] : L.funde[o.item], liste = o.liste?.map(n => L.funde[n]);
  if(!item || !imLager() || !o.f?.frage || liste?.some(x => !x) || o.zweck === 'schmelz' && !L.items[o.platz] || o.zweck === 'kraft' && !L.items[o.ziel]){ L.offen = null; return; }
  B = { ...o, item, liste, an:new Set(), weg:new Set(o.weg), folge:[], fertig:null, seit:performance.now() }; maleFrage();
}
const schmelzChance = (vor=0) => Math.min(1, serienBonus(vor)+SCHMELZ.gut+.04*tal('glueck'));
const farbname = r => `<b style="color:var(--r${r})">${FARBE[r]}</b>`;
const serienText = () => (L.serie || 0) < 2 ? '' : `<p class="serie">${L.serie} richtig in Folge: +${Math.round(serienBonus()*100)} % Chance${L.serie >= SERIE_MAX ? ', mehr geht nicht' : ''}. Auf Orange zählt das halb.</p>`;
function einsatz(){ // worum es bei dieser Frage geht
  if(B.zweck === 'stapel'){ const n = B.liste.length, neu = B.liste.filter(i => !i.kennt).length; return `${n} Items auf einmal${neu && neu < n ? `, ${neu} davon unbekannt` : ''}. Richtig: ${neu ? 'Unbekannte werden erkannt' : ''}${neu && neu < n ? ', bekannte' : neu ? '' : 'Alle'}${neu < n ? ' haben die Chance auf die nächste Farbe' : ''}. Falsch: ${tal('risiko') ? 'Bekannte Items zerbrechen, die anderen verlieren' : 'Alle verlieren'} einen Versuch.`; }
  const i = B.item; if(B.zweck === 'schmied') return `${esc(i.name)} schmieden. Richtig: alle Werte +15 %. Falsch: Es geht schief, alle Werte −5 %.`;
  if(B.zweck === 'kraft') return `Kraft von ${esc(i.name)} übertragen. Falsch: Das Gold ist weg, sonst passiert nichts.`;
  if(B.zweck === 'schmelz') return `${esc(i.name)} und ${esc(L.items[B.platz].name)} verschmelzen. Richtig: ${Math.round(schmelzChance(1)*100)} % Chance, sonst zerbricht das schwächere. Falsch: beide zerbrechen.`;
  if(!i.kennt) return `Unbekannt: ${SLOTS[i.slot][0]}. Richtig: Du erkennst das Item. Falsch: Du erkennst es auch, aber ein Versuch ist weg. ${versuche(i)}`;
  return `${esc(i.name)}. Richtig: ${Math.round(chance(i, 1)*100)} % Chance auf ${farbname(i.rang+1)}${chance(i, 1) < 1 ? ', sonst Werte +8 %' : ''}. Falsch: ${tal('risiko') ? 'Das Item zerbricht' : 'Nur der Versuch ist weg'}. ${versuche(i)}`;
}
function maleFrage(){
  const y = art === 'buch' && B.gemalt && !B.fertig ? huelle.scrollTop : 0; B.gemalt = 1; const f = B.f, z = B.fertig, viele = f.richtig?.length > 1; let e = '';
  if(f.typ === 'auswahl') e = `<div class="antw ${!(z && !z.ok) && f.antworten.every(a => a.length < 15 && !/\n/.test(a)) ? 'kurz' : ''}">${B.ord.map((o, n) => z && !f.richtig.includes(o) && !B.an.has(o) ? '' : kn('antw', o, `<b>${n+1}</b>${esc(f.antworten[o])}${z && !z.ok ? `<em>${f.richtig.includes(o) ? B.an.has(o) ? 'richtig, von dir' : 'richtig' : 'deine Antwort'}</em>` : ''}`, z ? f.richtig.includes(o) ? 'gut' : B.an.has(o) ? 'schlecht' : '' : B.weg.has(o) ? 'weg' : B.an.has(o) ? 'an' : '', z || B.weg.has(o) ? 'disabled' : `aria-pressed="${B.an.has(o)}"`)).join('')}</div>`;
  if(f.typ === 'reihenfolge') e = `${z && !z.ok ? '<p><b>So ist es richtig:</b></p>' : ''}<div class="antw">${(z ? f.teile.map((_, i) => i) : B.ord).map(o => { const p = B.folge.indexOf(o); return kn('ordne', o, `<b>${z ? o+1 : p < 0 ? '·' : p+1}</b>${esc(f.teile[o])}${z && p !== o ? `<em>bei dir auf ${p+1}</em>` : ''}`, z ? p === o ? 'gut' : '' : p < 0 ? '' : 'an', z ? 'disabled' : ''); }).join('')}</div>`;
  const hinweis = { auswahl:viele ? 'Mehrere Antworten sind richtig.' : '', reihenfolge:'Tippe die Teile in der richtigen Reihenfolge an.' }[f.typ] || '';
  zeige(`${z ? '' : `<p class="einsatz">${einsatz()}</p>${['fund','stapel','schmelz'].includes(B.zweck) ? serienText() : ''}`}<h3>${esc(tName(f.thema))}, ${STUFENNAME[f.stufe]}</h3>
  <p class="frage">${esc(f.frage)}</p>${f.code ? `<pre>${esc(f.code)}</pre>` : ''}${hinweis && !z ? `<p class="wie">${hinweis}</p>` : ''}${e}
  ${B.tipp && !z ? `<p class="wie" style="margin-top:10px">${esc(B.tipp)}</p>` : ''}
  ${z ? `<div class="urteil ${z.ok ? '' : 'nein'}" role="status"><b>${z.ok ? `Richtig${z.gold ? `, +${z.gold} Gold` : ''}.` : viele && [...B.an].every(o => f.richtig.includes(o)) ? 'Nur zum Teil richtig, es fehlt noch etwas.' : 'Leider falsch.'}</b> ${esc(f.erklaerung)}${z.ok ? '' : [...B.an].filter(o => f.irrtum?.[o]).map(o => ` <span class="irrtum">${esc(f.irrtum[o])}</span>`).join('')}</div>${z.ok ? serienText() : ''}${ergebnis()}`
    : `<div class="reihe">${kn('pruefe','','Antworten','haupt')}${L.joker > 0 && !B.joker ? kn('joker','',`Joker (${L.joker})`) : ''}</div>`}`, 'buch');
  huelle.scrollTop = y; if(z?.lesen) lesePause(); else if(z) tafel.querySelector('.haupt')?.focus({ preventScroll:true });
}
// Wer mehrmals hintereinander blitzschnell falsch tippt, soll erst die Erklärung lesen
let geraten = 0;
function lesePause(){
  const k = [...tafel.querySelectorAll('button:not(:disabled)')], u = tafel.querySelector('.urteil'); for(const b of k) b.disabled = true; u.insertAdjacentHTML('beforeend', '<p class="lesen"><b>Lies kurz die Erklärung, gleich geht es weiter.</b></p>');
  setTimeout(() => { for(const b of k) b.disabled = false; tafel.querySelector('.lesen')?.remove(); if(art === 'buch') tafel.querySelector('.haupt')?.focus({ preventScroll:true }); }, 4000);
}
function pruefe(){ if(!B || B.fertig) return;
  const f = B.f, i = B.item; let ok;
  if(f.typ === 'auswahl'){ if(!B.an.size) return; ok = B.an.size === f.richtig.length && f.richtig.every(r => B.an.has(r)); }
  if(f.typ === 'reihenfolge'){ if(B.folge.length < f.teile.length) return; ok = B.folge.every((o, i) => o === i); }
  const viele = B.zweck === 'stapel' ? B.liste : null, fund = B.zweck === 'fund' || viele;
  if(!ok && fund && tal('meister') && !(viele || [i]).some(x => x.zweit)){ for(const x of viele || [i]) x.zweit = true; B.tipp = 'Das stimmt noch nicht. Als Meisterschüler hast du einen zweiten Versuch.'; if(f.typ === 'auswahl') for(const o of B.an) if(!f.richtig.includes(o)) B.weg.add(o); B.an.clear(); B.folge = []; klang.falsch(); merkeFrage(); return maleFrage(); }
  const l = lern[f.id] ||= { r:0, f:0, z:0 }, wieder = l.offen; ok ? l.r++ : l.f++; l.offen = !ok; l.z = Date.now(); speicher.setz('tw-lern', lern);
  const gold = ok && fund ? Math.round(goldFuer(f.stufe)*(wieder ? 1.5 : 1)*(viele ? Math.min(3, 1+.25*(viele.length-1)) : 1)) : 0; L.gold += gold; ok ? (L.richtig++, L.serie++) : (L.falsch++, L.serie = 0);
  let was = '';
  if(B.zweck === 'fund'){ was = werteAuf(i, ok); if(i.weg) L.funde = L.funde.filter(x => x !== i); }
  if(viele){ was = 'stapel'; B.folgen = viele.map(x => { const vor = x.kennt ? x.rang : -1; return [x, vor, werteAuf(x, ok)]; }); L.funde = L.funde.filter(x => !x.weg); }
  if(B.zweck === 'schmied'){ verstaerke(i, ok ? SCHMIED.gut : SCHMIED.schlecht); if(ok) i.schmied = (i.schmied || 0)+1; was = ok ? 'stark' : 'schief'; }
  if(B.zweck === 'kraft'){ if(ok){ const z = L.items[B.ziel]; z.leg = i.leg; z.rang = 4; L.funde = L.funde.filter(x => x !== i); } was = ok ? 'kraft' : 'kraftAus'; }
  if(B.zweck === 'schmelz'){ const p = B.platz; L.funde = L.funde.filter(x => x !== i); const a = L.items[p], besser = i.rang > a.rang ? i : a; if(!ok){ delete L.items[p]; was = 'weg'; } else if(Math.random() < schmelzChance()){ B.item = L.items[p] = verschmilz(a, i); was = 'eins'; } else { B.item = L.items[p] = besser; was = 'halb'; } }
  was === 'hoch' || was === 'kraft' || was === 'eins' || B.folgen?.some(x => x[2] === 'hoch') ? klang.stufe() : ok ? klang.gut() : klang.falsch();
  geraten = !ok && performance.now()-B.seit < 3500 ? geraten+1 : 0; L.offen = null; B.fertig = { ok, gold, was, lesen:geraten > 2 }; berechne(); sichere(); maleFrage();
}
function joker(){
  if(B.joker || !(L.joker > 0)) return; const f = B.f, falsch = f.typ === 'auswahl' ? B.ord.filter(o => !f.richtig.includes(o) && !B.weg.has(o)) : []; L.joker--; B.joker = 1;   // einer je Frage, eine falsche Antwort bleibt immer stehen
  if(f.typ === 'auswahl') mische(falsch).slice(0, Math.min(2, falsch.length-1)).forEach(o => { B.weg.add(o); B.an.delete(o); });
  if(f.typ === 'reihenfolge') B.tipp = `Es beginnt mit: ${f.teile[0]}, dann ${f.teile[1]}`;
  merkeFrage(); maleFrage();
}

/* ---------- Truhe ---------- */
// Hier liegt Ausrüstung, die man weder tragen noch verkaufen will. Sie bleibt auch nach einer Niederlage und auf neuen Ebenen erhalten.
const inTruhe = () => L.truhe ||= [];
const truhePlatz = () => TRUHE.platz+TRUHE.mehr*(L.truheMehr || 0), truheFrei = () => truhePlatz()-inTruhe().length;
const preisTruhe = () => TRUHE.preis[L.truheMehr || 0];
const truheKnopf = () => kn('reiter','truhe', `Truhe (${inTruhe().length} von ${truhePlatz()})`);
const fertigeFunde = () => L.funde.filter(i => i.kennt && !kannAufwerten(i));
function legeWeg(i){ if(!i?.kennt || truheFrei() < 1) return false; L.funde = L.funde.filter(x => x !== i); inTruhe().push(i); return true; }
/* ---------- Funde ---------- */
const WAS = { erkannt:'Erkannt! Du kannst es jetzt aufwerten.', erkanntAus:'Erkannt, aber ein Versuch ist weg.', aus:'Ein Versuch ist weg. Das Item bleibt, wie es ist.', zerstoert:'Volles Risiko, falsche Antwort: Das Item ist zerbrochen.', trost:'Die Farbe bleibt diesmal gleich, aber alle Werte steigen um 8 % und die nächste Chance ist größer.', stark:'Gelungen! Alle Werte steigen um 15 %.', schief:'Schiefgegangen. Alle Werte sinken um 5 %.', kraft:'Gelungen! Die legendäre Kraft steckt jetzt im neuen Item.', eins:'Verschmolzen! Alle Werte stecken jetzt in einem Item.', weg:'Falsche Antwort: Beide Items sind zerbrochen.', halb:'Richtig, aber Pech gehabt: Das schwächere Item ist zerbrochen, dieses bleibt dir.', kraftAus:'Schiefgegangen. Die Kraft bleibt, wo sie war.' };
const leiter = i => `<div class="leiter" aria-label="Farbe ${FARBE[i.rang]}">${FARBE.map((n, r) => `<i class="${r <= i.rang ? 'an' : ''} ${r === i.rang ? 'hier' : ''}" style="--r:var(--r${r})">${n}</i>`).join('')}</div>`;
const insLagerZeile = was => `<p class="wegzu"><span>${was}</span>${ruhig() ? kn('insLager', 'funde', 'Ins Lager') : ''}</p>`;
// Punkte für die Versuche: volle sind noch übrig
const versuche = i => { const n = Math.max(i.mal, i.mal0 || 0); return `<span class="versuche" role="img" aria-label="Noch ${i.mal} von ${n} Versuchen">${n > 1 ? 'Versuche' : 'Versuch'} ${Array.from({ length:n }, (_, k) => `<i class="${k < i.mal ? 'an' : ''}"></i>`).join('')}</span>`; };
// Was die nächste Farbe bringt: der neue Wert steht schon fest
function naechsteFarbe(i){ if(i.rang === 3) return 'bringt eine legendäre Kraft, alle Werte steigen'; const n = RANG[i.rang+1].n, neu = i.wurf?.[n-1]; return neu && n > RANG[i.rang].n ? `bringt ${eigenText(neu[0], neu[1]*RANG[i.rang+1].m*i.guete)} dazu, die anderen Werte steigen` : 'lässt alle Werte steigen'; }
const nochMal = i => kannAufwerten(i) && !imLager() ? insLagerZeile('Aufwerten geht nur im Lager.') : kannAufwerten(i) ? `<p class="naechste" style="--f:var(--r${i.rang+1})"><b>${FARBE[i.rang+1]}</b> ${naechsteFarbe(i)}</p>${kn('untersuche', L.funde.indexOf(i), 'Aufwerten', 'haupt')}<span class="klein">${versuche(i)} ${Math.round(chance(i, 1)*100)} % Chance bei richtiger Antwort, Frage: ${STUFENNAME[FRAGE_FUER[i.rang+1]]}</span>` : '';
const warumFertig = i => i.rang === 4 ? 'Mehr geht nicht: Dieses Item ist legendär.' : i.aus ? 'Dieses Item lässt sich nicht weiter aufwerten.' : 'Alle Versuche sind verbraucht.';
function ergebnis(){
  const i = B.item, w = B.fertig.was, z = B.zweck; if(z === 'stapel') return stapelErgebnis(); if(w === 'zerstoert') return `<p class="was">${WAS[w]}</p><div class="reihe">${kn('reiter','funde','Fertig','haupt')}</div>`;
  if(z !== 'fund') return `<p class="was ${w === 'eins' || B.fertig.ok && w !== 'weg' ? 'gut' : ''}">${WAS[w]}</p>${w === 'weg' ? '' : `<div class="items eins">${itemBild(z === 'kraft' && B.fertig.ok ? L.items[B.ziel] : i)}</div>`}<div class="reihe">${z === 'schmied' ? schmiedKnopf(B.platz) : ''}${kn('reiter', z === 'schmied' ? 'schmiede' : 'funde', 'Fertig', z === 'schmied' && kannSchmieden(i) ? '' : 'haupt')}</div>`;
  return `<p class="was ${w === 'hoch' ? 'gut' : ''}" style="--f:var(--r${i.rang})">${w === 'hoch' ? `Aufgewertet! Das Item ist jetzt <b>${FARBE[i.rang]}</b>.` : WAS[w]}</p>${fundTafel(i)}`;
}
// Ergebnis für alle Items der gemeinsamen Untersuchung
function stapelErgebnis(){
  const weiter = B.liste.filter(i => !i.weg && kannAufwerten(i)), st = Math.max(0, ...weiter.map(stufeFuer)), text = { erkannt:'erkannt', erkanntAus:'erkannt, ein Versuch weg', aus:'ein Versuch weg', zerstoert:'zerbrochen', trost:'Werte +8 %, Chance +10 %', hoch:'eine Farbe höher' };
  const zeile = ([i, vor, w]) => { const n = L.funde.indexOf(i), gut = n >= 0 && plaetzeFuer(i).some(p => besser(i, p)); return `<li style="--f:${RANG[i.rang].f}">${slotBild(i.slot)}<div><b>${esc(i.name)}</b><span class="klein">${w === 'hoch' ? `${FARBE[vor]} → ${FARBE[i.rang]}` : text[w]}</span></div>${n >= 0 ? `<em class="${gut ? 'plus' : ''}">${gut ? '▲ besser' : 'schwächer'}</em>` : ''}</li>`; };
  return `<ul class="stapel">${B.folgen.map(zeile).join('')}</ul><div class="reihe">${weiter.length ? kn('stapelWeiter','', `Weiter mit ${weiter.length === 1 ? 'einem Item' : weiter.length+' Items'}`, 'haupt') : ''}${kn('reiter','funde', weiter.length ? 'Aufhören' : 'Fertig', weiter.length ? '' : 'haupt')}${weiter.length ? `<span class="klein">Nächste Frage: ${STUFENNAME[st]}</span>` : ''}</div>`;
}
// Hilfe beim allerersten Item, bis es angelegt ist
const nieAngelegt = () => !Object.values(L.items).some(Boolean) && !L.tode && (L.geschafft ?? 9) < 2;
const trainer = i => !nieAngelegt() ? '' : `<p class="trainer">${kannAufwerten(i) ? `Dein Item ist jetzt ${farbname(i.rang)}. Werte es weiter auf, solange du Versuche hast. Jede Farbe macht dich stärker.` : 'Fertig! Leg das Item jetzt an, erst dann wirkt es. Die grünen Pfeile zeigen, was besser wird.'}</p>`;
function fundTafel(i){
  const n = L.funde.indexOf(i), ziele = i.leg && kennt('oskar') ? Object.keys(L.items).filter(p => L.items[p] && !L.items[p].leg) : [], g = preisKraft(), schmied = kennt('oskar'), partner = !schmied || i.verschmolzen ? [] : plaetzeFuer(i).filter(p => L.items[p] && !L.items[p].verschmolzen);
  return `${leiter(i)}${trainer(i)}<div class="reihe eng">${nochMal(i) || `<span class="klein">${warumFertig(i)}</span>`}</div><div class="items eins">${itemWahl(i, n)}</div>
  ${partner.length ? `<details class="uebertrag"><summary>Mit einem getragenen Item verschmelzen</summary>${wegZu('oskar','Verschmelzen kann nur Oskar im Lager.')}<p class="klein">Kostet ${g} Gold und eine Frage. Richtig: ${Math.round(schmelzChance(1)*100)} % Chance auf ein Item mit den Werten von beiden (gleiche Werte: der kleinere zählt halb), sonst zerbricht das schwächere. Falsch: beide zerbrechen.</p><div class="items">${partner.map(p => `<div class="item" style="--f:${RANG[verschmilz(L.items[p], i).rang].f}"><span class="klein">So sähe es aus, zusammen mit ${esc(L.items[p].name)}</span>${werteListe(verschmilz(L.items[p], i))}${kn('schmelze', n+'|'+p, `Verschmelzen <span class="g">${g}</span>`, '', L.gold >= g && imLager() ? '' : 'disabled')}</div>`).join('')}</div></details>` : ''}
  ${ziele.length ? `<details class="uebertrag"><summary>Kraft auf ein anderes Item übertragen</summary>${wegZu('oskar','Übertragen kann nur Oskar im Lager.')}<p class="klein">Kostet ${g} Gold und eine schwere Frage. Klappt es, geht dieses Item darin auf.</p><div class="wahl">${ziele.map(p => kn('kraft', n+'|'+p, `${PLATZNAME(p)}: ${esc(L.items[p].name)}`, '', L.gold >= g && imLager() ? '' : 'disabled')).join('')}</div></details>` : ''}
  ${plaetzeFuer(i).every(p => !L.items[p]) ? '' : `<div class="reihe altes"><span class="klein">Was du bisher trägst, wird beim Anlegen</span>${kn('altes','', 'verkauft', '', `aria-pressed="${!L.altTruhe}"`)}${kn('altes','1', 'in die Truhe gelegt', '', `aria-pressed="${!!L.altTruhe}"`)}</div>`}
  <div class="reihe">${kn('reiter','funde','Später entscheiden')}${kn('inTruhe', n, truheFrei() > 0 ? 'In die Truhe' : 'Truhe ist voll', '', truheFrei() > 0 ? '' : 'disabled')}${kn('verkaufe', n, `Verkaufen <span class="g">${preisItem(i)}</span>`)}</div>`;
}
const fundName = f => `Unbekannt: ${SLOTS[f.slot][0]}`;
const paktZeilen = () => { const z = (art, alle) => Object.keys(alle).map(k => [k, (art ? bonus : verflucht)(k)]).filter(x => x[1]).map(([k, n]) => `<li class="${art ? 'plus' : 'minus'}">${alle[k](n)}</li>`).join(''); return `<div class="pakte"><ul>${z(0, FLUCH)}${fluchLast() > 1 ? `<li class="minus">Viele Flüche: ${Math.round((fluchLast()-1)*100)} % mehr Leben und Schaden</li>` : ''}</ul><ul>${z(1, LOHN)}</ul></div>`; };
function zeigeFluch(){ // einmal je Raum: Fluch und Bonus bleiben, bis man besiegt wird
  const d = R.d; for(const f of d.fluch) if(f[1] === 'farbe' && bonus('farbe') > 1) f[1] = 'gold';   // höher als lila startet nichts
  zeige(`<h2>${TYPNAME[d.typ]}: Nimmst du einen Fluch an?</h2><p style="margin:8px 0 14px">Fluch und Bonus gelten ab jetzt in jedem Raum. Beide bleiben, bis du besiegt wirst.${(L.pakte?.length || 0) >= FLUCHLAST.ab ? ` Ab jetzt macht jeder weitere Fluch alle Monster zusätzlich ${Math.round(FLUCHLAST.je*100)} % stärker.` : ''}</p>
  <div class="wahl3">${d.fluch.map(([f, l], i) => { const alt = verflucht(f), ab = bonus(l); return kn('fluch', i, `<b class="minus">${FLUCH[f](alt+1)}</b><small class="plus">${LOHN[l](ab+1)}</small>`); }).join('')}</div><div class="reihe">${kn('fluch','x', fluchZahl() ? 'Keinen weiteren Fluch' : 'Ohne Fluch kämpfen','haupt')}</div>${fluchZahl() ? `<h3 style="margin-top:18px">Schon aktiv</h3>${paktZeilen()}` : ''}`, 'held');
}
function zeigeGong(){ const d = R.d, b = BEUTE[d.typ]; zeige(`<h2>Neue Monster rufen?</h2><p style="margin:8px 0 14px">Beute: 1 Fund (${SLOTS[d.art][0]}), startet ${FARBE[Math.max(0, b.ab-1)]}, ${b.mal} Versuche zum Aufwerten.${fluchZahl() ? ' Deine Flüche gelten auch hier. Boni auf Farbe und Zahl der Funde gibt es nur beim ersten Mal.' : ''}</p><div class="reihe">${kn('fluch','x','Kämpfen','haupt')}${kn('zu','','Doch nicht')}</div>`, 'held'); }
// Leute im Lager: beim ersten Mal stellen sie sich vor, danach geht es gleich los
function sprich(id){
  const l = LEUTE[id]; if(kennt(id)) return zeigeHeld(l.seite);
  (L.leute ||= {})[id] = 1; if(id === 'kaja') L.frei++; if(id === 'rosa') L.gold += 80; klang.stufe(); hud(true); sichere();
  zeige(`<div class="gast" style="--f:${l.f}"><canvas data-leute="${id}" width="240" height="240" aria-hidden="true"></canvas><div><h2>${l.name}</h2><span class="klein">${l.art}</span><p>${l.text}</p>${l.geschenk ? `<p class="pro">${l.geschenk}</p>` : ''}</div></div><div class="reihe">${kn('reiter', l.seite, 'Zeig mal', 'haupt')}${kn('zu','','Später')}</div>`, 'held');
  tafel.querySelector('[data-leute]').getContext('2d').drawImage(teamLeinwand(id, 6), 0, 0);
}
const wegZu = (id, was) => imLager() ? '' : kennt(id) ? `<p class="wegzu"><span>${was}</span>${ruhig() ? kn('insLager', LEUTE[id].seite, `Zu ${LEUTE[id].name}`) : ''}</p>` : '';
const werteListe = i => `<ul>${i.werte.map(([k, v]) => `<li>${eigenText(k, v)}</li>`).join('')}</ul>${[i.leg, i.leg2].filter(Boolean).map(l => `<span class="kraft">${LEGENDEN[l].text}</span>${LEGENDEN[l].skill && !platzVon(LEGENDEN[l].skill) ? `<span class="klein">Braucht ${SKILLS[LEGENDEN[l].skill].name}</span>` : ''}`).join('')}`;
// Vergleichszeilen: ▲ besser, ▼ schlechter
const itemBild = i => `<div class="item" style="--f:${RANG[i.rang].f}">${itemKopf(i)}</div>`;
const zeileV = (gut, name, a, b) => `<li class="${gut ? 'plus' : 'minus'}"><i>${gut ? '▲' : '▼'}</i><span>${name}</span><b>${a} → ${b}</b></li>`;
const vergleich = v => v.map(z => zeileV(z.gut, EIGEN[z.k].name, EIGEN[z.k].f(z.a), EIGEN[z.k].f(z.b))).join('');
function itemVergleich(i, platz){
  const alt = L.items[platz], S0 = S, staerkeJetzt = () => { const o = {}; for(const p of L.plaetze) if(wirkt(p)){ const w = wert(p.skill); o[p.skill] = SKILLS[p.skill].schutz ? w.s : w.d*Math.max(1, w.n)/(w.takt || 1); } return o; }; S = werteJetzt(); const sv = staerkeJetzt(); let sn; const v = vorherNachher(() => { L.items[platz] = i; S = werteJetzt(); sn = staerkeJetzt(); }); S = S0;
  const wie = Object.keys(sv).map(k => [k, sn[k]/sv[k]-1]).filter(([, x]) => Math.abs(x) >= .01).map(([k, x]) => `<li class="${x > 0 ? 'plus' : 'minus'}"><i>${x > 0 ? '▲' : '▼'}</i><span>${SKILLS[k].name}</span><b>${plus(x)}</b></li>`).join('');
  return `<div class="vgl"><span class="klein">${alt ? `Statt ${esc(alt.name)}` : `Platz noch frei: ${PLATZNAME(platz)}`}</span><ul>${vergleich(v)}${[alt?.leg, alt?.leg2].filter(l => l && l !== i.leg && l !== i.leg2).map(l => `<li class="minus weg"><i>▼</i><span>Du verlierst: ${LEGENDEN[l].text}</span></li>`).join('')}${v.length || alt?.leg ? '' : '<li>Kein Unterschied bei den Werten</li>'}</ul>${wie ? `<span class="klein">So stark werden deine Skills</span><ul>${wie}</ul>` : ''}</div>`;
}
const itemKopf = i => `<span class="klein">${RANG[i.rang].name}, ${SLOTS[i.slot][0]}</span><b>${i.name}</b>${werteListe(i)}`;
// Grobe Punktzahl eines Items, nur damit der Knopf bei schwächeren Items nicht leuchtet
const passend = k => L.plaetze.filter(p => p && wirkt(p) && WAECHST[p.skill] === k).length;   // so viele eigene Skills wachsen mit diesem Wert
const itemPunkte = i => i ? i.werte.reduce((s, [k, v]) => s+v/EIGEN[k].w*(1+.25*passend(k)), 0)+4*[i.leg, i.leg2].filter(Boolean).length : 0;
const besser = (i, platz) => itemPunkte(i) > itemPunkte(L.items[platz]);
// Fertige Funde, die schwächer sind als das Getragene, und solche, die besser sind. Legendäres entscheidet man selbst.
const fertigF = i => i.kennt && !kannAufwerten(i) && !i.leg;
const schwache = () => L.funde.filter(i => fertigF(i) && !plaetzeFuer(i).some(p => besser(i, p)));
const bessere = () => L.funde.filter(i => fertigF(i) && plaetzeFuer(i).some(p => besser(i, p) && !L.items[p]?.leg));
// Karte zum Auswählen. Sind beide Ringe belegt, wird mit beiden verglichen.
function itemWahl(i, n){
  let p = plaetzeFuer(i); const leer = p.find(x => !L.items[x]); if(leer) p = [leer];
  return `<div class="item" style="--f:${RANG[i.rang].f}">${itemKopf(i)}${[i.leg, i.leg2].filter(l => l && Object.entries(L.items).some(([q, a]) => a && !p.includes(q) && (a.leg === l || a.leg2 === l)) || l && p.length > 1 && hat(l)).slice(0, 1).map(() => '<span class="contra">Diese Kraft trägst du schon. Sie wirkt nur einmal.</span>').join('')}${p.map(x => `${itemVergleich(i, x)}${kannAufwerten(i) ? '<span class="klein">Nach dem Anlegen kannst du es nicht mehr aufwerten.</span>' : ''}${kn('nimm', n+'|'+x, p.length > 1 ? `${PLATZNAME(x).replace('r Ring', 'n Ring')} tauschen` : 'Anlegen', p.length < 2 && besser(i, x) && !kannAufwerten(i) ? 'haupt' : '')}`).join('')}</div>`;
}

/* ---------- Heldentafel ---------- */
function malePuppe(){ for(const k of tafel.querySelectorAll('[data-team]')){ const g = k.getContext('2d'); if(!L.team[k.dataset.team]) g.filter = 'grayscale(.8) brightness(.6)'; g.drawImage(teamLeinwand(k.dataset.team, 6), 34, 12, 180, 200, 0, 0, 180, 200); } const c = $('puppe'); if(!c) return; const g = c.getContext('2d'); g.drawImage(licht, -20, 10, 400, 400); g.scale(3.6, 3.6); maleHeld(g, 52, 92, 1.1, false, 1, heldAus()); }
function zeigeHeld(r){
  B = null; reiter = r || (L.funde.length && imLager() ? 'funde' : L.punkte && kennt('anselm') ? 'talente' : kannKaufen() && kennt('kaja') ? 'skills' : 'karte'); const T4 = { funde:`Funde${L.funde.length ? ` (${L.funde.length})` : ''}`, karte:'Karte', skills:`Skills${L.frei || REIHEN.some((lv, r) => L.level >= lv && (!L.plaetze[r] || offeneWahl(L.plaetze[r]) > 0)) ? ' (!)' : ''}`, talente:`Talente${L.punkte ? ` (${L.punkte})` : ''}`, items:'Ausrüstung', team:'Team', pause:'Pause' }; if(!kennt('kaja')) delete T4.skills; if(!kennt('anselm')) delete T4.talente; if(!kennt('rosa')) delete T4.team;
  const oben = huelle.scrollTop, gleich = art === 'held';
  zeige(`<div class="kopf"><div class="reiter" role="tablist">${Object.entries(T4).map(([k, t]) => kn('reiter', k, t, '', `role="tab" aria-selected="${k === reiter}"`)).join('')}</div><b class="g geld">${Math.floor(L.gold)}</b>${kn('zu','','Weiter','haupt')}</div>${SEITE[reiter]()}`, 'held'); if(gleich) huelle.scrollTop = oben; malePuppe();
}
const TBILD = { schwert:'M19 3l2 2-9 11-3 1-2 3-3-3 3-2 1-3z', ziel:'M12 3a9 9 0 100 18 9 9 0 000-18zm0 3a6 6 0 110 12 6 6 0 010-12zm0 3.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z', kreis:'M12 2l3 4h-2v4h4V8l4 4-4 4v-2h-4v4h2l-3 4-3-4h2v-4H7v2l-4-4 4-4v2h4V6H9z', krone:'M3 7l5 4 4-7 4 7 5-4-2 12H5z', hammer:'M4 5h12l4 4v3h-6V9l-1 1v11H9V10H4z', blitz:'M14 2L5 13h5l-2 9 10-12h-6z', bombe:'M10 8a7 7 0 107 7c0-2-1-4-2-5l2-2 2 1 1-2-4-3-3 3c-1 0-2 1-3 1z', totenkopf:'M12 3c-5 0-8 3-8 7 0 3 1 4 3 5v4h10v-4c2-1 3-2 3-5 0-4-3-7-8-7zM8.500 9a2 2 0 110 4 2 2 0 010-4zm7 0a2 2 0 110 4 2 2 0 010-4z', wuerfel:'M5 4h14v16H5zM9 7a1.500 1.500 0 100 3 1.500 1.500 0 000-3zm6 7a1.500 1.500 0 100 3 1.500 1.500 0 000-3zm-3-3.500a1.500 1.500 0 100 3 1.500 1.500 0 000-3z', flamme:'M13 2c1 4 6 6 6 12a7 7 0 01-14 0c0-3 2-5 3-6 0 2 1 3 2 3 2-2 1-6 3-9z', flocke:'M11 2h2v5l3-2 1 2-4 2v2l2-1 .5-4 2 .3-.3 2.700L21 8l1 2-3 1 2 2-1 2-4-2-2 1 2 1 4-2 1 2-2 2 1 2-2 1-3-3-2-1v7h-2v-7l-5 4-2-1 1-2-2-2 1-2 4 2 2-1-2-1-4 2-1-2 2-2-3-1 1-2 4 1.500 2 1.500V9L7 7l1-2 3 2z', uhr:'M12 2a10 10 0 100 20 10 10 0 000-20zm-1 4h2v6l4 2-1 2-5-3z', kette:'M8 7a5 5 0 000 10h3v-3H8a2 2 0 010-4h3V7zm5 0v3h3a2 2 0 010 4h-3v3h3a5 5 0 000-10zm-4 4h6v2H9z', schild:'M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5z', faust:'M5 9V6h3v3h1V4h3v5h1V5h3v5h1V7h3v8c0 4-3 6-7 6s-8-2-8-7z', stiefel:'M7 3h7v9l7 4v4H5v-5l2-2z', magnet:'M4 3h5v9a3 3 0 006 0V3h5v9a8 8 0 01-16 0zm0 3h5v2H4zm11 0h5v2h-5z', pfeil:'M3 9h9V4l9 8-9 8v-5H3z', fluegel:'M2 5c8 0 15 1 20 3-2 2-4 3-7 3 1 1 2 1 3 1-2 3-5 4-8 3v3C5 17 2 12 2 5z', berg:'M2 20L9 6l4 7 2-3 7 10z', herz:'M12 21C5 15 2 12 2 8a5 5 0 0110-2 5 5 0 0110 2c0 4-3 7-10 13z', tropfen:'M12 2c4 6 7 9 7 13a7 7 0 01-14 0c0-4 3-7 7-13z', muenze:'M12 2a10 10 0 100 20 10 10 0 000-20zm0 4l2 4 4 .5-3 3 1 4.500-4-2-4 2 1-4.500-3-3 4-.5z', buch:'M3 4c4 0 7 1 9 3 2-2 5-3 9-3v14c-4 0-7 1-9 3-2-2-5-3-9-3z', stern:'M12 2l3 7 7 .5-5.500 5L18 22l-6-4-6 4 1.500-7.500L2 9.500 9 9z', lupe:'M10 2a8 8 0 105 14l5 6 2-2-6-5a8 8 0 00-6-13zm0 3a5 5 0 110 10 5 5 0 010-10z', beutel:'M8 2h8l-2 5c5 3 7 7 7 10 0 3-3 5-9 5s-9-2-9-5c0-3 2-7 7-10z', unendlich:'M7 7a5 5 0 100 10c2 0 4-2 5-3 1 1 3 3 5 3a5 5 0 100-10c-2 0-4 2-5 3-1-1-3-3-5-3zm0 3c1 0 2 1 3 2-1 1-2 2-3 2a2 2 0 010-4zm10 0a2 2 0 010 4c-1 0-2-1-3-2 1-1 2-2 3-2z' };
const talentBild = b => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${TBILD[b]}"/></svg>`;
// „30 % mehr Reichweite“ grün, „10 % weniger Lauftempo“ rot
const faktoren = m => { const z = Object.entries(m).map(([k, v]) => [v*FAKTOR[k][1] > 0, `${Math.round(Math.abs(v)*100)} % ${v > 0 ? 'mehr' : 'weniger'} ${FAKTOR[k][0]}`]).sort((a, b) => b[0]-a[0]); return z.map(([g, t]) => `<span class="${g ? 'pro' : 'contra'}">${t}</span>`).join(''); };
function talentInfo(t){
  const r = L.talente[t.id] || 0, sp = sperre(t), inaktiv = t.krass && r && !tal(t.id), werte = Object.entries(t.w).map(([k, v]) => `<span class="pro">${eigenText(k, v)}</span>`).join('');
  const neu = weg => `<ul class="v">${vergleich(vorherNachher(() => { if(weg) delete L.talente[weg]; L.talente[t.id] = r+1; }))}</ul>`;
  return `<div class="tinfo"><b>${t.name}${t.max > 1 ? ` <small>${r}${t.max === Infinity ? '' : ' von '+t.max}</small>` : ''}</b>${t.gut ? `<span class="pro">${t.gut}</span>` : ''}${werte}${faktoren(t.m)}${t.schlecht ? `<span class="contra">${t.schlecht}</span>` : ''}
  ${inaktiv ? '<span class="contra">Wirkt gerade nicht, dafür fehlt der Platz</span>' : ''}${sp === '' ? neu()+kn('talent', t.id, r ? 'Verbessern' : 'Lernen', 'haupt')
    : sp === 'tausch' ? gewaehlt(t.ebene).map(a => kn('tausche', t.id+'|'+a.id, `Statt ${a.name} nehmen <span class="g">${preisTausch()}</span>`, 'haupt', L.gold < preisTausch() ? 'disabled' : '')).join('') : `<small>${sp === 'gelernt' ? 'Gelernt' : sp}</small>`}</div>`;
}
const teuer = p => L.gold < p || !imLager();
let teamWahl = { id:'', support:'', aura:'' };
function teamSkills(id, art){
  const eigen = L.team[id][art], k = HSKILL[teamWahl[art]]?.art === art ? teamWahl[art] : eigen || Object.keys(HSKILL).find(k => HSKILL[k].art === art && !traeger(k)), h = HSKILL[k], hs = L.hs[k], wer = traeger(k), g = hs ? 0 : preisLernen(), st = hs?.st || 1;
  const satz = n => h.w && !h.text ? Object.entries(auraWerte(k, n)).map(([q, v]) => eigenText(q, v)).join(', ') : h.text(teamK(n)*(zusatz(k, 'stark') ? 1.5 : 1), je(h.takt || 0, zusatz(k, 'eil')));
  const mehr = h.schaden ? `${Math.round(h.schaden*teamKraft(k))} → ${Math.round(h.schaden*teamKraft(k)*1.13)} Schaden` : h.w && !h.text ? `${satz(st+1)}` : satz(st+1);
  return `<h3>${art === 'support' ? 'Support-Skill' : 'Aura'}</h3><div class="hskills">${Object.keys(HSKILL).filter(q => HSKILL[q].art === art).map(q => { const t = traeger(q); return `<button data-a="teamSkill" data-v="${q}" aria-pressed="${q === k}" class="${t === id ? 'hab' : ''}">${HSKILL[q].name.replace('Aura ', '')}${L.hs[q] ? `<i>Stufe ${L.hs[q].st}${t && t !== id ? ', '+TEAM[t].name : ''}</i>` : ''}</button>`; }).join('')}</div>
  <div class="hdetail"><b>${h.name}${hs ? ` <small>Stufe ${st}</small>` : ''}</b><span class="pro">${satz(st)}${h.schaden && k !== 'schild' ? `. ${Math.round(h.schaden*teamKraft(k))} Schaden` : ''}</span>
  ${wer === id ? '' : kn('teamGib', id+'|'+k, hs ? wer ? `Von ${TEAM[wer].name} nehmen` : 'Geben' : `Lernen und geben <span class="g">${g}</span>`, 'haupt', g && teuer(g) ? 'disabled' : '')}
  ${hs ? `<div class="hkauf">${kn('teamStufe', k, `<b>Stufe ${st+1}</b><small>${k === 'schild' ? h.stufe : mehr}</small><span class="g">${preisHStufe(k)}</span>`, '', teuer(preisHStufe(k)) ? 'disabled' : '')}${Object.entries(h.z).map(([z, [n, t]]) => zusatz(k, z) ? `<div class="hat"><b>${n}</b><small>${t}</small></div>` : kn('teamZusatz', k+'|'+z, `<b>${n}</b><small>${t}</small><span class="g">${preisZusatz(k)}</span>`, '', teuer(preisZusatz(k)) ? 'disabled' : '')).join('')}</div>` : `<p class="klein">Dazu kannst du kaufen: ${Object.values(h.z).map(([n, t]) => `${n} (${t})`).join(', ')}.</p>`}</div>`;
}
const preisTausch = () => 20+5*L.level;
let talentWahl = '', ganzerBaum = false;                                      // gerade gezeigter Talentast
let schau = '';                                   // Skill, dessen Einzelheiten gerade offen sind
const komma = v => v.toFixed(1).replace('.', ',');
const einheit = k => SKILLS[k].takt ? 'je Treffer' : ['sterne','strahl','wolf'].includes(k) ? 'je Treffer' : 'je Sekunde';
function skillVergleich(k, tue){
  const a = wert(k); let b; const held = vorherNachher(() => { tue(); berechneSkills(); b = wert(k); }), z = [];
  const dazu = (n, x, y, f, kleiner) => { if(f(x) !== f(y)) z.push(zeileV(kleiner ? y < x : y > x, n, f(x), f(y))); }, ganz = v => ''+Math.round(v);
  if(SKILLS[k].schutz && schutzText(k, a) !== schutzText(k, b)) z.push(`<li class="${b.s > a.s ? 'plus' : 'minus'}"><i>${b.s > a.s ? '▲' : '▼'}</i><span>${schutzText(k, b)}</span></li>`);
  dazu('Schaden', a.d, b.d, ganz); dazu('Reichweite', a.r, b.r, ganz); dazu('Abstand in s', a.takt, b.takt, v => v.toFixed(2).replace('.', ','), true); dazu(SKILLS[k].was || 'Anzahl', a.n, b.n, ganz); dazu('Dauer in s', a.dauer, b.dauer, komma);
  return z.join('')+vergleich(held);
}
// Wechsel innerhalb einer Reihe: beide Skills nebeneinander, dazu die Änderungen am Helden
function skillTausch(neu, r){
  const alt = L.plaetze[r].skill, a = wert(alt); let b; const held = vorherNachher(() => { L.plaetze[r].skill = neu; berechneSkills(); b = wert(neu); });
  const t = (k, w) => [`${Math.round(w.d)} ${einheit(k)}`, w.takt ? `alle ${komma(w.takt)} s` : 'ununterbrochen', Math.round(w.r), SKILLS[k].was ? `${w.n} ${SKILLS[k].was}` : '–'], x = t(alt, a), y = t(neu, b);
  return `<table class="tausch"><tr><th></th><th>${SKILLS[alt].name}</th><th>${SKILLS[neu].name}</th></tr>${['Schaden','Takt','Reichweite','Anzahl'].map((n, i) => `<tr><td>${n}</td><td>${x[i]}</td><td>${y[i]}</td></tr>`).join('')}</table>${held.length ? `<ul class="v">${vergleich(held)}</ul>` : ''}`;
}
// Womit wächst dieser Skill, und wie viel bringt das gerade?
function skalZeile(k){ const q = SKAL[WAECHST[k]], h = SKILLS[k].schutz ? .5 : 1; return `<p class="klein waechst">Wird stärker mit <b>${q.n}</b>: ${q.t[0]} ${prozent(q.t[1]*h*skalMal(k))} mehr ${SKILLS[k].schutz ? 'Wirkung' : 'Schaden'}. Gerade <b>+${prozent(skal(k)*h)}</b>.${skal(k) > 1 ? ' Weil es schon so viel ist, zählt mehr davon nur noch halb.' : ''}</p>`; }
function skillDetail(k, p, offen, r){
  const d = SKILLS[k], hier = p?.skill === k, w = L.wahl[k] || []; let e = '';
  if(!offen) e = `<p class="klein">Diese Reihe öffnet sich mit Level ${REIHEN[r]}.</p>`;
  else if(!hier){ const g = p ? preisWechsel(r) : 0; e = `${p ? skillTausch(k, r) : ''}<div class="reihe">${kn('nimmSkill', k, p ? `Wechseln <span class="g">${g}</span>` : 'Kostenlos wählen', L.gold >= g ? 'haupt' : '', L.gold >= g ? '' : 'disabled')}${p ? `<span class="klein">${SKILLS[k].name} übernimmt Stufe ${p.stufe}. Die Verbesserungen wählst du ${w.length ? 'dort weiter, wo du warst' : 'neu'}.</span>` : ''}</div>`; }
  else {
    const x = wert(k), offenW = offeneWahl(p), g = L.frei ? 0 : preisStufe(p.stufe, r);
    if(offenW > 0) e += `<p><b>Wähle eine Verbesserung für Stufe ${w.length+2}${offenW > 1 ? ` (noch ${offenW} offen)` : ''}</b></p>${L.wahl[k]?.length ? '' : '<p class="klein">Die goldenen gibt es nur bei diesem Skill. Mit jeder Stufe kommen neue zur Auswahl.</p>'}<div class="wahl3">${angebot(k).map(o => { const ausbau = /^e\d/.test(o), eigen = ausbau || /^s\d/.test(o); return kn('verbessere', o, `<em>${ausbau ? 'Ausbau' : eigen ? 'Nur '+d.name : 'Werte'}</em><b>${verbesserung(k, o)[0]}</b><small>${vText(k, o)}</small><ul class="v">${skillVergleich(k, () => { (L.wahl[k] ||= []).push(o); })}</ul>`, eigen ? 'kann eigen' : 'kann'); }).join('')}</div>`;
    else e += `<div class="reihe">${kn('steigere', r, `Auf Stufe ${p.stufe+1} ${g ? `<span class="g">${g}</span>` : '(gratis)'}`, L.gold >= g ? 'haupt' : '', L.gold >= g ? '' : 'disabled')}<span class="klein">${d.schutz ? 'Stärker' : `+${p.stufe < 10 ? 17 : 10} % Schaden`} und eine Verbesserung deiner Wahl</span></div><ul class="v">${skillVergleich(k, () => { L.plaetze[r].stufe++; })}</ul>`;
    e += `<p class="klein" style="margin-top:12px">${d.schutz ? schutzText(k, x)+'. ' : ''}Schaden ${Math.round(x.d)} ${einheit(k)}${d.takt ? `, alle ${komma(x.takt)} s` : ''}${x.r ? `, Reichweite ${Math.round(x.r)}` : ''}${d.was ? `, ${d.was}: ${x.n}` : ''}</p>`;
    const fest = L.wahl[k] || []; if(fest.length) e += `<ul class="gewaehlt">${fest.map((o, i) => { return `<li><b>${i+2}</b> ${verbesserung(k, o)[0]}: ${vText(k, o)}</li>`; }).join('')}</ul>`;
    e += `<div class="reihe">${kn('schalte', r, p.an ? 'Ausschalten' : 'Einschalten', '', p.an && greift(p) && L.plaetze.filter(greift).length < 2 ? 'disabled title="Ein Skill muss an bleiben"' : '')}${fest.length ? kn('neuwahl', k, `Verbesserungen neu wählen <span class="g">${preisWechsel(r)}</span>`, '', L.gold >= preisWechsel(r) ? '' : 'disabled') : ''}</div>`;
  }
  return `<div class="detail"><h3>${d.name}</h3><p>${d.text}</p>${skalZeile(k, p)}${e}${hier ? '' : `<details class="uebertrag"><summary>${d.spezial.length} besondere Verbesserungen ansehen</summary><ul class="gewaehlt">${d.spezial.map(([n], i) => `<li><b>${n}</b> ${vText(k, 's'+i)}</li>`).join('')}</ul></details>`}${kombiVon(k).map(x => { const o = x.a === k ? x.b : x.a; return `<p class="klein"><b class="${KN.has(x.name) ? 'plus' : ''}">Kombi mit ${SKILLS[o].name} (${SKILLS[o].reihe === 4 ? 'Schutz' : `Reihe ${SKILLS[o].reihe+1}`}), ${x.name}:</b> ${x.text}</p>`; }).join('')}</div>`;
}
// Schmiede: getragene Items mit Gold und einer richtigen Antwort verstärken
const kannSchmieden = i => (i.schmied || 0) < schmiedGrenze();
function schmiedKnopf(p){ const i = L.items[p], g = preisSchmied(i); return kannSchmieden(i) ? kn('schmiede', p, `Schmieden <span class="g">${g}</span>`, 'schmied', L.gold >= g && ruhig() && imLager() ? '' : 'disabled') : '<span class="klein">Fertig geschmiedet</span>'; }
const kombiVon = k => KOMBI.filter(x => x.a === k || x.b === k);
const SEITE = {
  funde(){
    const da = imLager(), heim = da && L.her ? `<div class="reihe">${kn('zurueck','',heimText())}</div>` : '', doch = zurueckKauf ? `<p class="wegzu"><span>${zurueckKauf.w.length > 1 ? `${zurueckKauf.w.length} Items` : zurueckKauf.w[0].kennt ? esc(zurueckKauf.w[0].name) : fundName(zurueckKauf.w[0])} für ${zurueckKauf.g} Gold verkauft</span>${kn('dochNicht','','Rückgängig','',L.gold < zurueckKauf.g ? 'disabled' : '')}</p>` : ''; if(!L.funde.length) return `${doch}<p>Hier landet alles, was Monster fallen lassen. Räume deinen nächsten Raum leer, dann gibt es etwas zu untersuchen.</p><div class="reihe">${truheKnopf()}</div>${heim}`;
    const offen = L.funde.filter(offenF), mit = mitListe(), weg = schwache(), plus = bessere(), rest = fertigeFunde();
    const box = offen.length > 1 && da && kennt('frieda') ? `<section class="sammel"><h3>Alle auf einmal untersuchen</h3><p>Jede Antwort zählt für alle, die leuchten. Tippe an, was nicht mit soll.${offen.length > STAPEL_MAX ? ` Höchstens ${STAPEL_MAX} auf einmal.` : ''}</p><div class="mitwahl">${L.funde.map((f, n) => offenF(f) ? `<button data-a="stapelWahl" data-v="${n}" aria-pressed="${mit.includes(f)}" aria-label="${f.kennt ? esc(f.name) : fundName(f)}" style="--f:${RANG[f.kennt ? f.rang : f.ab].f}">${slotBild(f.slot)}</button>` : '').join('')}</div><div class="reihe">${kn('stapel','', `${mit.length} Items untersuchen`, 'haupt', mit.length > 1 ? '' : 'disabled')}</div></section>` : '';
    const auf = `<div class="reihe eng">${truheKnopf()}${plus.length ? kn('allesAn','', `Bessere anlegen (${plus.length})`) : ''}${weg.length ? kn('allesWeg','', `Schwächere verkaufen (${weg.length}) <span class="g">${weg.reduce((s, i) => s+preisItem(i), 0)}</span>`) : ''}${rest.length > 1 && truheFrei() > 0 ? kn('alleTruhe','', `Fertige in die Truhe (${Math.min(rest.length, truheFrei())})`) : ''}</div>`;
    return `${doch}${box}${auf}${da ? `<p style="margin-bottom:14px">Mit richtigen Antworten wertest du Items auf. Die Punkte zeigen, wie viele Versuche ein Item noch hat. ${kn('reiter','aufwerten','Wie geht das?','schlicht')}</p>` : offen.length ? insLagerZeile('Untersuchen und aufwerten geht nur im Lager.') : ''}<div class="items">${L.funde.map((f, n) => `<div class="item fund" style="--f:${RANG[f.rang].f}">${slotBild(f.slot)}<span class="klein">${f.kennt ? `${RANG[f.rang].name}, ${SLOTS[f.slot][0]}` : `startet ${FARBE[f.ab]}`}</span><b>${f.kennt ? esc(f.name) : fundName(f)}</b><span class="klein">${f.kennt && !kannAufwerten(f) ? 'fertig aufgewertet' : versuche(f)}</span>${f.kennt ? kn('zeigeFund', n, 'Ansehen', 'haupt')+kn('inTruhe', n, 'In die Truhe', '', truheFrei() > 0 ? '' : 'disabled') : da ? kn('untersuche', n, 'Untersuchen', box ? '' : 'haupt') : ''}${kn('verkaufe', n, `Verkaufen <span class="g">${preisItem(f)}</span>`)}</div>`).join('')}</div>${heim}`;
  },
  truhe(){
    const alle = inTruhe(), art = Object.keys(SLOTS), l = alle.map((i, n) => [i, n]).sort(([a], [b]) => art.indexOf(a.slot)-art.indexOf(b.slot) || itemPunkte(b)-itemPunkte(a)), g = preisTruhe();
    return `<h2>Truhe</h2><p style="margin:8px 0 12px">${alle.length} von ${truhePlatz()} Plätzen belegt. Hier bleibt deine Ausrüstung sicher liegen, auch wenn du besiegt wirst.</p><div class="reihe eng">${kn('reiter','funde', `Zu den Funden (${L.funde.length})`)}${g ? kn('truheMehr','', `${TRUHE.mehr} Plätze mehr <span class="g">${g}</span>`, '', L.gold >= g ? '' : 'disabled') : ''}</div>
    <div class="items">${l.map(([i, n]) => { const gut = plaetzeFuer(i).some(p => besser(i, p)); return `<div class="item fund lager" style="--f:${RANG[i.rang].f}">${slotBild(i.slot)}<span class="klein">${RANG[i.rang].name}, ${SLOTS[i.slot][0]}</span><b>${esc(i.name)}</b><span class="klein ${gut ? 'plus' : ''}">${gut ? '▲ besser als dein Item' : 'schwächer als dein Item'}</span>${werteListe(i)}${kn('ausTruhe', n, 'Herausnehmen')}</div>`; }).join('') || '<p>Noch leer. Tippe bei einem Fund auf „In die Truhe“, dann liegt er hier.</p>'}</div>`;
  },
  schmiede(){
    const da = Object.keys(PLAETZE).filter(p => L.items[p]), g = preisKraft(), mix = L.funde.filter(i => i.kennt && (!i.verschmolzen && plaetzeFuer(i).some(p => L.items[p] && !L.items[p].verschmolzen) || i.leg));
    return `<h2>Schmiede</h2>${wegZu('oskar','Oskar arbeitet nur im Lager.')}<h3 style="margin-top:12px">Verstärken</h3><p class="klein">Eine Frage je Versuch. Richtig: alle Werte +15 %, höchstens ${schmiedGrenze()}-mal. Falsch: alle Werte −5 %.</p><div class="items">${da.map(p => { const i = L.items[p]; return `<div class="item" style="--f:${RANG[i.rang].f}"><span class="klein">${PLATZNAME(p)}${i.schmied ? `, ${i.schmied}-mal geschmiedet` : ''}</span><b>${esc(i.name)}</b>${werteListe(i)}${schmiedKnopf(p)}</div>`; }).join('') || '<p>Leg zuerst Ausrüstung an.</p>'}</div>
    <h3 style="margin-top:18px">Verschmelzen und Kraft übertragen</h3><p class="klein">Kostet je ${g} Gold und eine Frage. Wähle einen Fund, dann siehst du, was möglich ist.</p><div class="wahl">${mix.map(i => kn('zeigeFund', L.funde.indexOf(i), esc(i.name), '', ruhig() ? '' : 'disabled')).join('') || '<p class="klein">Dafür brauchst du einen untersuchten Fund, der zu deiner Ausrüstung passt.</p>'}${inTruhe().length ? truheKnopf() : ''}</div>`;
  },
  flueche(){ return `<h2>Flüche und Boni</h2><p style="margin:8px 0 12px">${fluchZahl() ? 'Das gilt gerade in jedem Raum. Wirst du besiegt, ist alles weg, was du selbst angenommen hast.' : 'Gerade liegt kein Fluch auf dir. Vor manchen Räumen kannst du einen annehmen, einmal je Raum.'}</p>${paktZeilen()}${L.pakte?.length && imLager() ? `<div class="reihe">${kn('ablegen','','Alles ablegen')}<span class="klein">Auch die Boni sind dann weg.</span></div>` : ''}`; },
  karte(){
    const kn0 = L.karte.filter(bekannt), xs = kn0.map(r => r.x), ys = kn0.map(r => r.y), x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.max(...xs)-x0+1, ny = Math.max(...ys)-y0+1, frei = ruhig(), geht = kannSpringen();
    const kopf = !frei ? ['Hier wird noch gekämpft', 'Besiege erst alle Monster. Danach springst du von hier aus sofort in jeden Raum, in dem du schon warst.'] : geht ? ['Wohin willst du springen?', 'Tippe auf einen Raum mit Portal, und du bist sofort dort. So sparst du dir den Weg zurück.'] : ['Karte', 'Sobald du mehr Räume gesehen hast, springst du von hier aus sofort dorthin.'];
    return `<h2>${kopf[0]}</h2><p id="kartenText" role="status">${kopf[1]}</p><p class="legende"><span class="hier">Du bist hier</span>${geht ? `<span class="ziel">${zeichen('sprung')}Hierhin springen</span>` : ''}<span class="neu">Noch nicht besucht</span></p><div class="karte" style="--nx:${nx};--ny:${ny}">${kn0.map(r => {
      const g = d => r.links[d] !== undefined && (r.besucht || L.karte[r.links[d]].besucht) ? `<u class="${d}"></u>` : '', hier = r.id === L.ort, art = hier ? 'hier' : !r.besucht ? 'neu' : geht ? 'ziel' : 'war', name = r.typ === 'lager' ? 'Lager' : TYPNAME[r.typ];
      return `<div class="feld" style="grid-area:${r.y-y0+1}/${r.x-x0+1}">${kn('reise', r.id, `<span>${zeichen(hier ? 'hier' : r.typ)}<b>${hier ? 'Du bist hier' : name}</b>${art === 'neu' ? `<small>${lohnText(r)}</small>` : ''}</span>${art === 'ziel' ? `<em>${zeichen('sprung')}</em>` : art === 'neu' ? `<em>${slotBild(r.art)}</em>` : ''}`, art, `aria-label="${name}: ${{ hier:'Du bist hier', ziel:'hierhin springen', war:'schon besucht' }[art] || `noch nicht besucht, ${lohnText(r)}`}"`)}${g('o')}${g('s')}</div>`; }).join('')}</div>
    <p class="klein" style="margin-top:14px">Ebene ${L.ebene}: ${EBENEN[reich()].name}. Willst du mehr Beute, spring in einen geräumten Raum und schlag den Gong. Dann kommen neue Monster.</p>`;
  },
  skills(){
    if(!SKILLS[schau]) schau = (L.plaetze.find(p => offeneWahl(p) > 0) || L.plaetze[0]).skill; const auf = SKILLS[schau].reihe;
    return REIHEN.map((lv, r) => { const p = L.plaetze[r], offen = L.level >= lv; return `${r ? '' : `<p class="kombis">${KN.size ? KOMBI.filter(k => KN.has(k.name)).map(k => `<b>Kombi ${k.name}:</b> ${k.text}`).join('<br>') : 'Bestimmte Skills aus verschiedenen Reihen ergeben zusammen eine Kombi. Bei jedem Skill steht, zu wem er passt.'}</p>`}<section class="reihe5"><h3>${r === 4 ? 'Schutz' : `Reihe ${r+1}`}<small>${offen ? p ? `${SKILLS[p.skill].name}, Stufe ${p.stufe}` : 'Wähle einen Skill, der erste ist kostenlos' : `ab Level ${lv}`}</small></h3>
      <div class="fuenf">${Object.keys(SKILLS).filter(k => SKILLS[k].reihe === r).map(k => kn('schau', k, `${zeichen(k)}<span>${SKILLS[k].name}</span><small>${SKAL[WAECHST[k]].n}</small>`, (p?.skill === k ? 'aktiv ' : '')+(offen ? '' : 'zu'), `aria-pressed="${k === schau}"`)).join('')}</div>${r === auf ? skillDetail(schau, p, offen, r) : ''}</section>`; }).join('');
  },
  talente(){
    const alle = Object.values(TALENT), offen = TALENTE.findLastIndex((_, i) => ebeneAuf(i)), t = TALENT[talentWahl] || TALENTE[offen].k.find(t => !sperre(t)) || alle.find(t => !sperre(t)) || TALENTE[offen].k[0], pl = krassPlaetze(), kr = krasse().length, bis = ganzerBaum ? TALENTE.length : offen+3;
    const knopf = x => { const r = L.talente[x.id] || 0, sp = sperre(x); return `<button data-a="knoten" data-v="${x.id}" class="tk ${r ? 'hab' : ''} ${sp === '' ? 'kann' : ''} ${!r && sp ? 'zu' : ''}" aria-pressed="${x === t}">${talentBild(x.bild)}<span>${x.name}</span>${x.max > 1 ? `<i>${r}${x.max === Infinity ? '' : '/'+x.max}</i>` : ''}</button>`; };
    const kopf = (e, i) => { const n = inEbene(i); return e.krass ? `Krass: nimm ${nimmMax(i) > 1 ? 'bis zu 2' : 'eins'} (${gewaehlt(i).length})` : e.nimm ? `Nimm höchstens ${e.nimm} (${gewaehlt(i).length})` : i === TALENTE.length-1 ? 'Ohne Ende' : `Verteile ${EBENE_AB} Punkte (${Math.min(n, EBENE_AB)} von ${EBENE_AB})`; };
    return `<p class="tstand"><b>${L.punkte} ${L.punkte === 1 ? 'Punkt' : 'Punkte'} frei</b>${pl || kr ? `<span>Krasse Talente: ${Math.min(kr, pl)} von ${pl}</span>` : ''}</p>
    <div class="tseite"><div class="tbaum">${TALENTE.slice(0, bis).map((e, i) => `<div class="treihe ${ebeneAuf(i) ? 'auf' : ''} ${e.krass ? 'krass' : e.nimm ? 'wahl' : ''}" data-ebene="${i}"><p><b>Ebene ${i+1}</b> ${kopf(e, i)}</p><div>${e.k.map(knopf).join('')}</div></div>`).join('')}${bis < TALENTE.length ? kn('ganz', '', `Alle ${TALENTE.length} Ebenen zeigen`) : ''}</div>
    ${talentInfo(t)}</div>
    <h3>Dein Weg</h3>${L.level < WEG_AB ? `<p class="klein">Ab Level ${WEG_AB} entscheidest du: ein krasses Talent mehr oder mehr Schaden.</p>` : `<div class="wege">${Object.entries(WEG).map(([k, [name, text, m]]) => kn('weg', k, `<b>${name}</b><small>${text}</small>${faktoren(m)}`, 'knoten', `aria-pressed="${L.weg === k}"`)).join('')}</div>`}
    <div class="reihe">${kn('vergiss','','Alle Talente zurücksetzen (50 Gold)','',L.gold < 50 || !Object.keys(L.talente).length ? 'disabled' : '')}</div>`;
  },
  items(){
    const p = x => { const i = L.items[x]; return `<div class="item platz${i ? '' : ' leer'}" style="grid-area:${x};${i ? `--f:${RANG[i.rang].f}` : ''}">${slotBild(PLAETZE[x])}<div>${i ? `<span class="klein">${PLATZNAME(x)}${i.schmied ? `, ${i.schmied}-mal geschmiedet` : ''}${i.verschmolzen ? ', verschmolzen' : ''}</span><b>${esc(i.name)}</b>${werteListe(i)}` : `<span>${PLATZNAME(x)}</span><span class="klein">noch leer</span>`}</div></div>`; };
    const wachs1 = {}; for(const x of L.plaetze) if(x && wirkt(x)) (wachs1[WAECHST[x.skill]] ||= []).push(SKILLS[x.skill].name);
    return `<p class="klein waechst" style="margin-bottom:12px">Deine Skills werden stärker mit ${Object.entries(wachs1).map(([k, l]) => `<b>${SKAL[k].n}</b> (${l.join(', ')})`).join(', ')}. Items mit diesen Werten lohnen sich doppelt.</p><div class="puppe">${Object.keys(PLAETZE).map(p).join('')}<div class="mitte"><canvas id="puppe" width="360" height="400" aria-hidden="true"></canvas><ul class="summe">${Object.keys(EIGEN).map(k => `<li><span>${EIGEN[k].name}</span><b>${EIGEN[k].f(k === 'flaeche' ? weitung(S[k]) : S[k])}</b></li>`).join('')}</ul></div></div>${S.flaeche > .3 ? `<p class="klein">Reichweite: Je mehr du schon hast, desto weniger bringt jeder weitere Punkt. Zusammen sind es ${prozent(S.flaeche)}, davon wirken ${prozent(weitung(S.flaeche))}.</p>` : ''}${kennt('oskar') ? `<p class="wegzu"><span>Oskar macht deine Ausrüstung stärker.</span>${ruhig() ? kn(imLager() ? 'reiter' : 'insLager', 'schmiede', 'Zur Schmiede') : ''}</p>` : ''}`;
  },
  team(){
    const pl = teamPlaetze(), an = teamAn(), next = PLATZ_PREIS[pl], id = TEAM[teamWahl.id] ? teamWahl.id : an[0] || 'mira', h = TEAM[id], da = L.team[id], mit = an.includes(id);
    return `${wegZu('rosa','Anheuern und Ausbauen geht bei Rosa im Lager.')}<p class="tstand"><span>Mithelden kämpfen neben dir.<br>Teamplätze: ${an.length} von ${pl} besetzt</span>${next ? kn('teamPlatz', '', `Platz ${pl+1} kaufen <span class="g">${next}</span>`, 'klein2', teuer(next) ? 'disabled' : '') : ''}</p>
    <div class="helden">${Object.entries(TEAM).map(([k, t]) => `<button data-a="teamHeld" data-v="${k}" aria-pressed="${k === id}" class="${an.includes(k) ? 'dabei' : L.team[k] ? '' : 'fremd'}" style="--f:${t.f}"><canvas data-team="${k}" width="180" height="180" aria-hidden="true"></canvas><span>${t.name}</span></button>`).join('')}</div>
    <section class="mitheld" style="--f:${h.f}"><div class="mkopf"><div><b>${h.name}</b><span class="pro">${h.gabe[0]}</span><span class="klein">${h.art}${da ? mit ? ', ist dabei' : ', ruht sich aus' : ''}</span></div>${da ? kn('teamRolle', id, mit ? 'Ausruhen' : 'Mitnehmen', mit ? '' : 'haupt', !mit && an.length >= pl ? 'disabled' : '') : kn('teamKauf', id, `Anheuern <span class="g">${preisHeld()}</span>`, 'haupt', teuer(preisHeld()) ? 'disabled' : '')}</div>
    ${da ? teamSkills(id, 'support')+(da.support ? teamSkills(id, 'aura') : '<p class="klein" style="margin-top:12px">Danach kannst du auch eine Aura vergeben.</p>') : `<p class="klein">Jeder Mitheld schießt von Anfang an mit. Dazu gibst du einen Support-Skill und eine Aura, beides wählst du frei.</p>`}</section>`;
  },
  fragen(){ return `<p>Hier kannst du die Fragen auch mitten im Lauf ändern. Dein Fortschritt bleibt.</p><h3>Fach</h3>${fachKnoepfe(L, 'l')}${klassenKnoepfe(L, 'l')}<h3>Lernbereiche</h3><p class="klein" style="margin-bottom:8px">${LBTEXT}</p>${bereichKnoepfe(L, 'l')}${linkKnopf('l')}${lernstand()}`; },
  liste(){ trageEin(); return `<h2>Bestenliste</h2><p style="margin:6px 0 12px">${esc(L.name)}, du hast gerade <b>${zahl(punkteStand(L))} Punkte</b>.</p>${listeBild(L.id)}<h3 style="margin-top:18px">Dein Name</h3>${nameFeld(L.name)}`; },
  hilfe(){ return `<h2>So geht’s</h2>${hilfe()}<h2 style="margin-top:26px">Items aufwerten</h2>${aufwertHilfe()}`; },
  aufwerten(){ return `<h2>Items aufwerten</h2>${aufwertHilfe()}<div class="reihe">${kn('reiter','funde','Zu den Funden','haupt')}</div>`; },
  pause(){ return `<div class="reihe">${kn('reiter','liste','Bestenliste')}${kn('reiter','fragen','Fragen auswählen')}${kn('reiter','hilfe','So geht’s')}${L.schule ? kn('ohneSchule','','Hinweise ausschalten') : ''}${kn('ton','', stumm ? 'Ton einschalten' : 'Ton ausschalten')}${stumm ? '' : kn('musik','', `Musik: ${(MUSIKSTUFEN.find(x => x[0] === musikLaut) || MUSIKSTUFEN[0])[1]}`)}${kn('effekte','', effekte < 1 ? 'Skill-Effekte kräftiger' : 'Skill-Effekte schwächer')}${document.fullscreenEnabled ? kn('vollbild','', document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild') : ''}${kn('ende','','Zum Startbild')}</div><p class="klein" style="margin-top:14px">${HANDY ? 'Zieh mit einem Finger, um zu laufen. Ein zweiter Finger oder der Pfeilknopf löst den Dash aus.' : 'Tasten: WASD oder Pfeile laufen, Leertaste macht einen Dash, F zeigt deine Funde, E öffnet diese Tafel, M die Karte, Esc schließt.'} Der Lauf wird in diesem Browser gespeichert.</p>${lernstand()}${bilanz()}`; }
};
// Lernstand je Thema: r richtige von n Antworten, offen sind Fragen, deren letzte Antwort falsch war. Zählt alles, was in diesem Browser beantwortet wurde.
function themaStand(id){
  const l = Object.entries(lern).filter(([k]) => k.startsWith('v-'+id+'-')).map(x => x[1]).concat(FRAGEN.fragen.filter(f => f.thema === id).map(f => lern[f.id]).filter(Boolean));
  const r = l.reduce((s, x) => s+x.r, 0), n = r+l.reduce((s, x) => s+x.f, 0); return { id, r, n, offen:l.filter(x => x.offen).length };
}
const alleStaende = () => L.themen.map(themaStand).sort((a, b) => !a.n-!b.n || a.r/a.n-b.r/b.n || b.n-a.n);   // das Schwächste zuerst
const standZeile = t => `<li><span>${esc(tName(t.id))}</span><b>${t.n ? `${t.r} von ${t.n} richtig${t.offen ? `, ${t.offen} zum Wiederholen` : ''}` : 'noch keine Frage'}</b><i style="--k:${t.n ? t.r/t.n : 0}"></i></li>`;
function offeneFragen(){
  const l = FRAGEN.fragen.filter(f => L.themen.includes(f.thema) && lern[f.id]?.offen).sort((a, b) => lern[b.id].z-lern[a.id].z); if(!l.length) return '';
  const lsg = f => f.antworten ? f.richtig.map(i => f.antworten[i]).join(' / ') : f.teile ? f.teile.join(' → ') : `${String(f.loesung).replace('.', ',')} ${f.einheit || ''}`;
  return `<details class="uebertrag"><summary>Zuletzt falsch beantwortet (${l.length})</summary><ul class="falsche">${l.slice(0, 20).map(f => `<li><span class="klein">${esc(tName(f.thema))}</span>${esc(f.frage)}${f.code ? `<pre>${esc(f.code)}</pre>` : ''}<b>${esc(lsg(f))}</b></li>`).join('')}</ul></details>`;
}
function lernstand(){ return `<h3 style="margin-top:20px">Dein Lernstand</h3><p class="klein">Was du noch üben solltest, steht oben. Falsch beantwortete Fragen kommen nach etwa zehn anderen wieder und bringen dann mehr Gold.</p><ul class="stand">${alleStaende().map(standZeile).join('')}</ul>${offeneFragen()}`; }
// Kurzfassung für das Ende eines Laufs
function lernBilanz(){
  const l = alleStaende().filter(t => t.n), r = l.reduce((s, t) => s+t.r, 0), n = l.reduce((s, t) => s+t.n, 0), schwach = l.filter(t => t.r < t.n*.8).slice(0, 5), gut = l.filter(t => t.n > 2 && t.r >= t.n*.8).slice(-3).reverse(); if(!n) return '';
  return `<h3 style="margin-top:20px">Was sitzt, was fehlt?</h3><p class="klein">${kurzWahl(L)}: ${r} von ${n} Antworten richtig (${Math.round(100*r/n)} %)</p>${schwach.length ? `<p><b>Das übst du am besten noch</b></p><ul class="stand">${schwach.map(standZeile).join('')}</ul>` : ''}${gut.length ? `<p><b>Das kannst du schon gut</b></p><ul class="stand">${gut.map(standZeile).join('')}</ul>` : ''}${offeneFragen()}`;
}
function bilanz(){ const m = Math.floor(L.zeit/60); return `<div class="zahlen">${[[L.siege,'Monster besiegt'],[L.richtig,'Fragen richtig'],[L.falsch,'Fragen falsch'],[L.tode,'Mal aufgewacht'],[m,'Minuten im Kampf']].map(([z, t]) => `<div><b>${z}</b>${t}</div>`).join('')}</div>`; }
function zeigeSieg(){ zeige(`<h1>Bezwungen!</h1><p>Der Lavatitan ist gefallen. Du hast alle drei Ebenen geschafft. Jetzt beginnt der Endlosmodus: Es gibt neue Welten, die Bosse lernen Angriffe voneinander, und alle Funde starten eine Farbe höher. Dafür liegen auf jeder Ebene feste Flüche. Wie tief kommst du?</p><p style="margin:10px 0"><b>${esc(L.name)}: ${zahl(punkteStand(L))} Punkte</b></p>${bilanz()}${lernBilanz()}<div class="reihe">${kn('tiefer','','In den Endlosmodus','haupt')}${kn('ende','','Zum Startbild')}</div>`, 'held'); }

/* ---------- Knöpfe ---------- */
// Fund anlegen. Das alte Item wird verkauft oder kommt in die Truhe, Legendäres kommt immer dorthin. Ist sie voll, liegt es wieder bei den Funden.
function legeAn(i, p){ const alt = L.items[p], bleibt = alt && (L.altTruhe || alt.leg), voll = truheFrei() < 1, g = alt && !bleibt ? preisItem(alt) : 0; L.funde = L.funde.filter(x => x !== i); if(bleibt) (voll ? L.funde : inTruhe()).push(Object.assign(alt, { kennt:true, ab:alt.rang, mal:0, mal0:0 })); for(const k of ['wurf','ab','mal','mal0','aus','zweit','guete','kennt']) delete i[k]; L.items[p] = i; L.gold += g; return bleibt ? voll ? 'voll' : 'truhe' : g; }
const tu = {
  seite(v){ startSeite = +v; leeren = false; zeigeStart(); },
  wuerfeln(){ merkeName(wuerfle()); $('name').value = modus === 'spiel' ? L.name : wahl.name; },
  leeren(){ if(leeren) speicher.setz('tw-liste', []); leeren = !leeren; zeigeStart(); },
  fach(v){ stelle(wahl, { fach:v }); startSeite = 2; zeigeStart(); },
  klasse(v){ stelle(wahl, klassenWert(v)); startSeite = 3; merkeWahl(); },
  thema(v){ wahl.themen = wechsle(wahl.themen, v); merkeWahl(); },
  gruppe(v){ wahl.themen = wechsleGruppe(wahl, v); merkeWahl(); },
  alle(){ const t = bereiche(wahl).map(t => t.id); wahl.themen = wahl.themen.length === t.length ? [] : t; merkeWahl(); },
  // dieselbe Auswahl im laufenden Spiel; ganz leer darf sie dort nicht werden
  lfach(v){ stelle(L, { fach:v }, true); zeigeHeld('fragen'); },
  lklasse(v){ stelle(L, klassenWert(v), true); zeigeHeld('fragen'); },
  lthema(v){ const t = wechsle(L.themen, v); if(t.length) L.themen = t; zeigeHeld('fragen'); },
  lgruppe(v){ const t = wechsleGruppe(L, v); if(t.length) L.themen = t; zeigeHeld('fragen'); },
  lalle(){ const t = bereiche(L).map(t => t.id); L.themen = L.themen.length === t.length ? t.slice(0, 1) : t; zeigeHeld('fragen'); },
  ohneSchule(){ delete L.schule; speicher.setz('tw-schule', 1); zeigeHeld('pause'); },
  link(){ kopiereLink(wahl); }, llink(){ kopiereLink(L); },
  skill(v){ wahl.skill = v; zeigeStart(); },
  neu(){ tonAn(); neuerLauf([...wahl.themen], wahl.skill); for(const k of ['schulart', 'klasse', 'fach']) L[k] = wahl[k]; merkeName(wahl.name.trim() || wuerfle()); L.id = neueKennung(); L.name = wahl.name; if(!speicher.hol('tw-schule', 0)) L.schule = {}; sichere(); zu(); if(L.schule) sagT = 0; else sag('Lauf zum Buch und untersuche deinen ersten Fund', 5); },
  weiter(){ tonAn(); setzeFort(speicher.hol('tw-lauf', null)); },
  weiterMit(){ const l = speicher.hol('tw-lauf', null); if(!l?.v) return; tonAn(); if(l.offen) l.offen = null; Object.assign(l, { schulart:wahl.schulart, klasse:wahl.klasse, fach:wahl.fach, themen:[...wahl.themen] }); setzeFort(l); sichere(); sag(`Ab jetzt kommen Fragen zu: ${themenText(L).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n))}`, 5); },
  pruefe, joker, zu,
  untersuche(n){ const i = L.funde[+n]; if(!i || !imLager() || !ruhig() || i.kennt && !kannAufwerten(i)) return; if(nieAngelegt() && !L.erklaert){ L.erklaert = 1; return zeige(`<h2>So wird deine Ausrüstung stark</h2>${aufwertHilfe()}<div class="reihe">${kn('untersuche', n, 'Verstanden, erste Frage', 'haupt')}</div>`, 'held'); } frage('fund', i, FRAGE_FUER[i.kennt ? i.rang+1 : i.ab > 1 ? 2 : 1]); },
  zeigeFund(n){ const i = L.funde[+n]; if(i) zeige(`<h2>${esc(i.name)}</h2>${fundTafel(i)}`, 'held'); },
  stapelWahl(n){ const i = L.funde[+n], an = mitListe(); for(const x of L.funde) if(!an.includes(x)) nichtMit.add(x); if(an.includes(i)) nichtMit.add(i); else { if(an.length >= STAPEL_MAX) nichtMit.add(an.at(-1)); nichtMit.delete(i); } const y = huelle.scrollTop; zeigeHeld('funde'); huelle.scrollTop = y; },
  stapel(){ if(!ruhig() || !imLager()) return; const liste = mitListe(); if(liste.length < 2) return; frage('stapel', liste[0], Math.max(...liste.map(stufeFuer)), { liste }); },
  stapelWeiter(){ const liste = B.liste.filter(i => !i.weg && kannAufwerten(i)); if(liste.length) frage('stapel', liste[0], Math.max(...liste.map(stufeFuer)), { liste }); },
  allesWeg(){ const w = schwache(); if(!w.length) return; const g = w.reduce((s, i) => s+preisItem(i), 0); L.gold += g; zurueckKauf = { w, g }; L.funde = L.funde.filter(i => !w.includes(i)); klang.gold(); zeigeHeld('funde'); },
  allesAn(){ for(let i; i = bessere().sort((a, b) => itemPunkte(b)-itemPunkte(a))[0];){ const p = plaetzeFuer(i).filter(p => besser(i, p) && !L.items[p]?.leg).sort((a, b) => itemPunkte(L.items[a])-itemPunkte(L.items[b]))[0]; legeAn(i, p); } berechne(); klang.stufe(); zeigeHeld('funde'); },
  verkaufe(n){ const i = L.funde[+n]; if(!i) return; const g = preisItem(i); L.gold += g; zurueckKauf = { w:[i], g }; L.funde.splice(+n, 1); klang.gold(); zeigeHeld('funde'); },
  dochNicht(){ const z = zurueckKauf; if(!z || L.gold < z.g) return; L.gold -= z.g; L.funde.push(...z.w); zurueckKauf = null; klang.stufe(); zeigeHeld('funde'); },
  schmiede(p){ const i = L.items[p]; if(!i || !imLager() || !ruhig() || !kannSchmieden(i)) return; const g = preisSchmied(i); if(L.gold < g) return; L.gold -= g; frage('schmied', i, SCHMIED.stufe[Math.min(4, i.schmied || 0)], { platz:p }); },
  schmelze(v){ const [n, p] = v.split('|'), i = L.funde[+n], g = preisKraft(); if(!i?.kennt || i.verschmolzen || !L.items[p] || L.items[p].verschmolzen || !plaetzeFuer(i).includes(p) || !ruhig() || !imLager() || L.gold < g) return; L.gold -= g; frage('schmelz', i, Math.max(i.rang, L.items[p].rang) > 2 ? 3 : 2, { platz:p }); },
  kraft(v){ const [n, p] = v.split('|'), i = L.funde[+n], g = preisKraft(); if(!i?.leg || !L.items[p] || !ruhig() || !imLager() || L.gold < g) return; L.gold -= g; frage('kraft', i, 3, { ziel:p }); },
  fluch(v){ const f = R.d.fluch?.[+v] || null; zu(); starteRaum(f); if(f) sag(FLUCH[f[0]](verflucht(f[0])), 3); hud(true); },
  insLager(v){ if(!ruhig()) return; betrete(0); zeigeHeld(v); },
  zurueck(){ if(!imLager() || !L.her) return; betrete(L.her); zu(); },
  ablegen(){ L.pakte = []; berechne(); klang.gold(); zeigeHeld('flueche'); },
  antw(v){ v = +v; const viele = B.f.richtig.length > 1; if(!viele) B.an.clear(); B.an.has(v) ? B.an.delete(v) : B.an.add(v); maleFrage(); },
  ordne(v){ v = +v; const p = B.folge.indexOf(v); p < 0 ? B.folge.push(v) : B.folge.splice(p); const rest = B.ord.filter(o => !B.folge.includes(o)); if(p < 0 && rest.length === 1) B.folge.push(rest[0]); maleFrage(); },
  nimm(v){ const [n, p] = v.split('|'), i = L.funde[+n]; if(!i || !plaetzeFuer(i).includes(p)) return; const g = legeAn(i, p); B = null; zurueckKauf = null; berechne(); klang.stufe(); if(L.funde.length) zeigeHeld('funde'); else zu(); sag(`${i.name} angelegt${g === 'truhe' ? ', altes Item liegt in der Truhe' : g === 'voll' ? '. Die Truhe ist voll, dein altes Item liegt bei den Funden' : g ? `, altes Item für ${g} Gold verkauft` : ''}`, 3); },
  altes(v){ L.altTruhe = !!v; const y = huelle.scrollTop; for(const k of tafel.querySelectorAll('[data-a=altes]')) k.setAttribute('aria-pressed', !!k.dataset.v === L.altTruhe); huelle.scrollTop = y; },
  inTruhe(n){ if(!legeWeg(L.funde[+n])) return; klang.stufe(); zeigeHeld('funde'); },
  alleTruhe(){ for(const i of fertigeFunde()) legeWeg(i); klang.stufe(); zeigeHeld('funde'); },
  ausTruhe(n){ const i = inTruhe().splice(+n, 1)[0]; if(!i) return; L.funde.push(i); klang.stufe(); tu.zeigeFund(L.funde.length-1); },
  truheMehr(){ const g = preisTruhe(); if(!g || L.gold < g) return; L.gold -= g; L.truheMehr = (L.truheMehr || 0)+1; klang.gold(); zeigeHeld('truhe'); },
  reiter(v){ if(v === 'talente') talentWahl = ''; zeigeHeld(v); if(v === 'talente') zurEbene(); },
  reise(v){
    const r = L.karte[+v], t = $('kartenText'), sagen = x => { if(!t) return; t.textContent = x; t.className = 'wink'; };
    if(+v === L.ort) return sagen('Hier bist du gerade.');
    if(!ruhig()) return sagen('Springen geht erst, wenn alle Monster in diesem Raum besiegt sind.');
    if(!r.besucht) return sagen('Dort warst du noch nicht. Spring in den Raum daneben und geh durch die Tür.');
    if(!sprungGenutzt) speicher.setz('tw-sprung', sprungGenutzt = 1);
    betrete(+v); zu(); klang.sprung(); ring(P.x, P.y, 130, '#7fe8d4', .55); ring(P.x, P.y, 70, '#edf0df', .4); funken(P.x, P.y, '#7fe8d4', 26);
    if(r.typ !== 'lager') sag(r.frei ? 'Hier ist es leer. Schlag den Gong, wenn du neue Monster willst.' : TYPNAME[r.typ], 3);
  },
  schau(v){ schau = v; zeigeHeld('skills'); },
  nimmSkill(k){ const r = SKILLS[k].reihe, p = L.plaetze[r], g = p ? preisWechsel(r) : 0; if(L.gold < g || L.level < REIHEN[r]) return; L.gold -= g; L.plaetze[r] = { skill:k, stufe:p ? p.stufe : 1, an:true }; for(let i=0;i<r;i++) L.plaetze[i] ??= null; for(const x of ['felder','geschosse','fallend','minen','woelfe']) R[x] = []; kauf(); },
  steigere(r){ const p = L.plaetze[+r], g = L.frei ? 0 : preisStufe(p.stufe, +r); if(L.gold < g || offeneWahl(p) > 0) return; if(L.frei) L.frei--; L.gold -= g; p.stufe++; kauf(); },
  verbessere(o){ if(!angebot(schau)?.includes(o) || !(offeneWahl(platzVon(schau)) > 0)) return; (L.wahl[schau] ||= []).push(o); kauf(); },
  neuwahl(k){ const g = preisWechsel(SKILLS[k].reihe); if(L.gold < g) return; L.gold -= g; L.wahl[k] = []; kauf(); },
  schalte(r){ const p = L.plaetze[+r]; if(greift(p) && L.plaetze.filter(greift).length < 2) return; p.an = !p.an; berechne(); zeigeHeld('skills'); },
talent(v){ const t = TALENT[v]; if(sperre(t)) return; L.punkte--; L.talente[v] = (L.talente[v] || 0)+1; if(v === 'joker') L.joker++; talentWahl = L.talente[v] < t.max ? v : ''; berechne(); t.nimm ? klang.stufe() : klang.gold(); neuTalente(); },
tausche(v){ const [n, a] = v.split('|'), t = TALENT[n]; if(sperre(t) !== 'tausch' || !L.talente[a] || TALENT[a].ebene !== t.ebene || L.gold < preisTausch()) return; L.gold -= preisTausch(); delete L.talente[a]; L.talente[n] = 1; talentWahl = n; berechne(); klang.stufe(); neuTalente(); },
  ganz(){ ganzerBaum = true; neuTalente(); },
  knoten(v){ talentWahl = v; neuTalente(); },
  teamPlatz(){ const p = PLATZ_PREIS[teamPlaetze()]; if(!p || teuer(p)) return; L.gold -= p; L.platz = (L.platz || 0)+1; const wer = Object.keys(L.team).find(id => !L.teamAn.includes(id)); if(wer) L.teamAn.push(wer); berechne(); klang.stufe(); neuTeam(); },
  teamHeld(id){ teamWahl = { id, support:'', aura:'' }; neuTeam(); },
  teamSkill(k){ teamWahl[HSKILL[k].art] = k; neuTeam(); },
  teamKauf(id){ const p = preisHeld(); if(L.team[id] || teuer(p)) return; L.gold -= p; L.team[id] = { support:null, aura:null }; teamWahl.id = id; if(teamAn().length < teamPlaetze()) L.teamAn.push(id); berechne(); klang.stufe(); neuTeam(); },
  teamRolle(id){ L.teamAn = teamAn().includes(id) ? L.teamAn.filter(x => x !== id) : [...teamAn(), id]; teamWahl.id = id; berechne(); neuTeam(); },
  teamGib(v){ const [id, k] = v.split('|'), g = L.hs[k] ? 0 : preisLernen(), t = L.team[id]; if(!t || g && teuer(g)) return; L.gold -= g; L.hs[k] ||= { st:1, z:[] }; const a = traeger(k), art = HSKILL[k].art; if(a) L.team[a][art] = t[art]; t[art] = k; berechne(); klang.stufe(); neuTeam(); },
  teamStufe(k){ const p = preisHStufe(k); if(teuer(p)) return; L.gold -= p; L.hs[k].st++; berechne(); klang.gold(); neuTeam(); },
  teamZusatz(v){ const [k, z] = v.split('|'), p = preisZusatz(k); if(zusatz(k, z) || teuer(p)) return; L.gold -= p; L.hs[k].z.push(z); berechne(); klang.stufe(); neuTeam(); },
  weg(v){ if(L.level < WEG_AB) return; L.weg = L.weg === v ? null : v; berechne(); klang.gold(); neuTalente(); },
  vergiss(){ if(L.gold < 50) return; L.gold -= 50; for(const k in L.talente) L.punkte += L.talente[k]; L.talente = {}; talentWahl = ''; berechne(); zeigeHeld('talente'); },
  vollbild(){ document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); setTimeout(() => zeigeHeld('pause'), 300); },
  effekte(){ effekte = effekte < 1 ? 1 : .45; speicher.setz('tw-effekte', effekte); zeigeHeld('pause'); },
  musik(){ tonAn(); const i = MUSIKSTUFEN.findIndex(x => x[0] === musikLaut); musikLaut = MUSIKSTUFEN[(i+1)%MUSIKSTUFEN.length][0]; speicher.setz('tw-musik', musikLaut); musikTakt(); zeigeHeld('pause'); },
  ton(){ tonAn(); stumm = !stumm; speicher.setz('tw-stumm', stumm); zeigeHeld('pause'); },
  ende(){ sichere(); modus = 'start'; startSeite = 0; vorfuehrung(); zeigeStart(); },
  tiefer(){ zu(); naechsteEbene(); }
};
// neu malen, ohne dass der Baum springt
function neuTeam(){ const y = huelle.scrollTop; zeigeHeld('team'); huelle.scrollTop = y; }
function neuTalente(){ const y = huelle.scrollTop; zeigeHeld('talente'); huelle.scrollTop = y; }
// beim Öffnen zur tiefsten offenen Ebene
function zurEbene(){ const o = tafel.querySelectorAll('.treihe.auf'), z = o[o.length-1]; if(z && o.length > 1) huelle.scrollTop += z.getBoundingClientRect().top-Math.min(210, innerHeight*.3); }
function kauf(){ berechne(); klang.gold(); zeigeHeld('skills'); }
function setzeFort(l){ if(!l?.v) return; L = hebeAn(l); pruefeThemen(); L.id ||= neueKennung(); L.name ||= wahl.name || wuerfle(); S = null; P.hp = l.hp; berechne(); modus = 'spiel'; betrete(L.ort, L.durch); if(!R.wartet) zu(); if(L.offen) holeFrage(); }
// Spielstände der ersten Fassung: der beste alte Skill bleibt, für die anderen gibt es Gold zurück
function hebeAn(l){
  for(const i of [...Object.values(l.items || {}), ...(l.funde || []), ...(l.truhe || [])]) if(LEG_ALT[i?.name]) i.name = LEGENDEN[LEG_ALT[i.name]].name;
  if(l.v === 1){ const a = Object.entries(l.skills).filter(([k]) => SKILLS[k]).sort((x, y) => y[1].stufe-x[1].stufe); l.plaetze = [{ skill:a[0]?.[0] || 'wirbel', stufe:a[0]?.[1].stufe || 1, an:true }]; l.wahl = {}; for(const [, s] of a.slice(1)){ l.gold += 150; for(let i=1;i<s.stufe;i++) l.gold += preisStufe(i, 0); } delete l.skills; l.v = 2; }
  // Fassung 2 kannte nur sechs Plätze
  if(l.v === 2){ const n = { ruestung:'brust', stiefel:'fuesse', ring:'ring1' }, neu = {}; for(const [k, i] of Object.entries(l.items)) if(i){ if(i.slot !== 'ring') i.slot = n[i.slot] || i.slot; neu[n[k] || k] = i; } l.items = neu; l.v = 3; }
  // Fassung 3 hatte Bibliotheken und Schatzkammern statt Funden
  if(l.v === 3){ for(const i of Object.values(l.items)) if(i?.rang === 3) i.rang = 4; Object.assign(l, { funde:[], frei:0, joker:l.talente.joker || 0, last:[] }); L = l;
    let mini = 0; for(const r of l.karte){ const alt = r.typ; r.typ = r.id === 0 ? 'lager' : { frage:'kampf', truhe:'mini', schatz:'elite' }[alt] || alt; if(r.typ === 'mini') r.mini = mini++; if(alt === 'frage' || alt === 'schatz' || r.id === 0) r.frei = false; delete r.buch; delete r.truhe; richteEin(r); }
    l.funde.push(neuerFund(zufallsArt(), 0, 3)); l.ort = 0; l.v = 4; }
  // Fassung 4 hatte andere Talente: alle Punkte zurück
  if(l.v === 4){ for(const k in l.talente) l.punkte += l.talente[k]; l.talente = {}; l.weg = null; l.team = {}; l.teamAn = []; l.v = 5; } l.hs ||= {}; if(l.pakte) l.pakte = l.pakte.filter(([f, b]) => FLUCH[f] && LOHN[b]); if(l.last) l.last = l.last.map(f => FLUCH[f] ? f : 'masse'); for(const r of l.karte) if(r.fluch?.some(([f, b]) => !FLUCH[f] || !LOHN[b])) r.fluch = null; if(!l.pakte){ l.pakte = []; for(const r of l.karte) r.fluch = null; l.leute = l.ebene > 1 || l.level > 3 || (l.geschafft ?? 9) > 1 ? Object.fromEntries(Object.keys(LEUTE).map(k => [k, 1])) : {}; }
  return l;
}
// ältere Spielstände kennen noch keine Klasse, und Themen können aus der Fragendatei verschwinden
function pruefeThemen(){ Object.assign(L, ordne(L.themen, L.klasse)); }
const neueKennung = () => Date.now().toString(36)+Math.random().toString(36).slice(2, 6);
function merkeName(n){ n = n.replace(/\s+/g, ' ').slice(0, 16); wahl.name = n; if(n.trim()) speicher.setz('tw-name', n.trim()); if(modus === 'spiel' && n.trim()){ L.name = n.trim(); sichere(); } }
huelle.addEventListener('input', e => { if(e.target.id === 'name') merkeName(e.target.value); });
function tonAn(){ try{ audio ||= new AudioContext(); audio.resume(); }catch{} }
// Ein zweiter Tipp auf dieselbe Stelle, gleich nachdem sich das Bild geändert hat, war nicht so gemeint
const OFT = ['antw','ordne','thema','lthema','gruppe','lgruppe','wuerfeln','stapelWahl','skill']; let tipp = { t:-1e9, x:0, y:0 };
huelle.addEventListener('click', e => {
  const k = e.target.closest('[data-a]'), t = performance.now(), doppelt = e.detail && t-tipp.t < 380 && gemalt >= tipp.t && Math.hypot(e.clientX-tipp.x, e.clientY-tipp.y) < 24; if(!k || k.disabled || doppelt && !OFT.includes(k.dataset.a)) return;
  if(e.detail) tipp = { t, x:e.clientX, y:e.clientY }; tu[k.dataset.a](k.dataset.v);
});
$('fundB').onclick = () => { tonAn(); const z = fundZiel(); if(z === 'leute') sprich(neueLeute()[0]); else if(z === 'zurueck') tu.zurueck(); else if(z === 'lager') neueLeute().length ? betrete(0) : tu.insLager('funde'); else if(z) zeigeHeld('funde'); }; $('paktB').onclick = () => zeigeHeld('flueche'); $('heldB').onclick = () => { tonAn(); zeigeHeld(); }; $('miniI').innerHTML = zeichen('sprung'); $('miniB').onclick = () => { tonAn(); zeigeHeld('karte'); };
function taste(e){
  if(e.repeat || modus !== 'spiel' || e.ctrlKey || e.metaKey) return;
  if(art === 'buch'){ if(/^[1-9]$/.test(e.key) && B && !B.fertig){ const k = tafel.querySelectorAll('.antw button')[e.key-1]; k && !k.disabled && k.click(); } if(e.key === 'Escape' && (!B || B.fertig)) zeigeHeld('funde'); return; }
  if(e.target.tagName === 'INPUT' && e.key !== 'Escape') return;
  if(art === 'held'){ if((e.code === 'KeyE' || e.code === 'KeyM' || e.key === 'Escape') && !B && tafel.querySelector('[data-a=zu]')) zu(); return; }
  if(e.code === 'KeyE' || e.key === 'Escape') zeigeHeld(e.key === 'Escape' ? 'pause' : undefined); if(e.code === 'KeyM') zeigeHeld('karte'); if(e.code === 'KeyF') zeigeHeld('funde');
}
addEventListener('keydown', e => { if(e.key === 'Enter' && art === 'buch' && e.target.tagName !== 'BUTTON'){ e.preventDefault(); tafel.querySelector('.haupt')?.click(); } });
document.addEventListener('visibilitychange', () => { if(document.hidden && modus === 'spiel'){ sichere(); if(!pause && R.aktiv) zeigeHeld('pause'); } });

/* ---------- Los ---------- */
let alt = 0, traege = 0;
function lauf(t){ requestAnimationFrame(lauf); const dt = Math.min(.045, (t-alt)/1000||0); alt = t;
  if(dt > .001 && !document.hidden){ traege = traege*.98 + (dt > .026 ? .02 : 0); if(traege > .6 && DPR > 1){ DPRMAX = Math.max(1, DPR-.5); groesse(); traege = 0; } }
  if(!pause && !(modus === 'start' && ruhigeBilder && zeit > 4)){ if(R.sieg) R.sieg.t += dt; schritt(R.sieg?.t < .9 ? dt*.3 : dt); if((sagT -= dt) < 0){ const t = L.schule ? schuleText(dt) : ''; if($('hinweis').textContent !== t) $('hinweis').textContent = t; } }
  if((hudT -= dt) < 0){ hudT = .1; hud(); musikTakt(); } male(); }
async function start(d){
  FRAGEN = await (await fetch('fragen.json')).json(); // Vorauswahl aus der Adresse (#klasse9-sql-ki), sonst die letzte Auswahl, sonst die erste Klasse
  const teile = location.hash.slice(1).split('-'), hk = +(teile[0].match(/^klasse(\d+)$/)?.[1] || 0), ht = teile.filter(id => FRAGEN.themen.some(t => t.id === id)), alt = speicher.hol('tw-wahl', null); linkFehler = teile.filter(id => id && !/^klasse\d+$/.test(id) && !ht.includes(id)).slice(0, 5).map(x => x.slice(0, 30));
  wahl.name = String(speicher.hol('tw-name', '') || '').slice(0, 16); if(hk || ht.length || alt?.themen?.length){ const link = hk || ht.length, w = link ? { klasse:hk, themen:ht } : alt; vomLink = !!ht.length && String(w.themen) !== String(alt?.themen); Object.assign(wahl, ordne(w.themen, w.klasse)); }
  modus = 'start'; vorfuehrung(); if(!window.TEST) for(let i=0;i<150;i++) schritt(.033); zeigeStart(); if(d?.L) setzeFort(d.L); requestAnimationFrame(lauf);
}
{ const hot = window.claude?.hot; hot?.snapshot?.(() => modus === 'spiel' ? { L:JSON.parse(JSON.stringify(stand())) } : {});
  const los = d => start(d).catch(() => { tafel.innerHTML = '<h2>Die Fragen konnten nicht geladen werden</h2><p>Bitte lade die Seite neu.</p>'; });
  hot?.ready ? hot.ready(los) : los(hot?.data ?? {}); }
