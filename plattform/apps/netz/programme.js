// Die Programme auf den simulierten Rechnern. Jede Funktion bekommt { inhalt, netz, g, ctx } und liefert { frisch?(), zu?() }.
import { h, knopf, eingabe, frage, melde, meldeWeg, klartext, feldFehler, waehleDatei, esc, speichereDatei } from '../../js/kern.js';
import { APPS, DIENSTE, installiere, nameVon, nurBeschriftung, regelFehler } from './modell.js';
import { webFehler, portFehler, serverFehler, mailFehler, domainFehler, kontoFehler, dnsNameFehler, dnsWertFehler } from './adressen.js';
import { adressFeld, mitBeschriftung } from './adressfeld.js';
import { fuehreAus, BEFEHLE } from './terminal.js';

export const SYMBOL = { dhcp: 'liste', terminal: 'code', browser: 'auge', webserver: 'anlegen', dns: 'liste', mailprogramm: 'stift', mailserver: 'kasten', dateien: 'oeffnen', firewall: 'stopp', client: 'link', echo: 'undo' };
const zeit = (ms) => (ms / 1000).toFixed(1).replace('.', ',') + ' s';

function logBox(g, name) {
  const e = h('div', { class: 'dienstlog', 'aria-label': 'Protokoll' });
  let n = -1;
  return [e, () => { const l = g.dienstlog[name] ?? []; if (l.length === n) return; n = l.length; e.textContent = l.length ? l.slice(-200).map((x) => `${zeit(x.zeit)}  ${x.text}`).join('\n') : 'Noch keine Zugriffe.'; e.scrollTop = e.scrollHeight; }];
}
function anAus({ netz, g, ctx }, name) {
  const k = h('input', { type: 'checkbox', checked: g.k.apps[name].aktiv, onchange: () => { g.k.apps[name].aktiv = k.checked; if (k.checked) netz.starteDienst(g, name); else netz.stoppeDienst(g, name); ctx.geaendert(); } });
  return h('label', { class: 'haken', style: 'font-weight:600' }, k, 'Dienst läuft');
}
const feld = (text, wert, setzen, mehr = {}) => h('label', { class: 'feld' }, text, h('input', { type: 'text', value: wert ?? '', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: (e) => setzen(e.target.value.trim()), ...mehr }));

export const PROGRAMME = {
  terminal({ inhalt, netz, g, diagnose, markiere }) {
    const aus = h('pre'), ein = h('input', { type: 'text', 'aria-label': 'Befehl', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), alt = [];
    const wer = () => nameVon(g.k, g.nics[0]?.ip), hilfe = h('div', { style: 'margin:4px 0' });
    let i = 0, abbruch = null;
    // Während ein Befehl läuft, bleibt die Zeile unsichtbar, behält aber den Fokus: sonst käme Strg+C nirgends an.
    const laeuft = (ja) => { ein.readOnly = ja; zeile.style.opacity = ja ? '0' : ''; vorn.textContent = `${wer()}>`; };
    const vorn = h('span', {}, `${wer()}>`);
    const zeile = h('form', { onsubmit: async (e) => {
      e.preventDefault();
      if (abbruch) return;
      const b = ein.value; ein.value = ''; hilfe.replaceChildren(); schreibe(`${wer()}> ${b}\n`);
      if (b.trim()) { alt.push(b); i = alt.length; }
      if (/^\s*(clear|cls)\s*$/i.test(b)) { aus.textContent = ''; return; }
      const a = abbruch = { stopp: false }; laeuft(true);
      /*[pruefen*/ const zurSuche = (ziel) => { if (netz.plan.ohneHilfe) return; hilfe.replaceChildren(knopf('lupe', 'Wo bleibt das Paket?', () => diagnose(ziel), { style: 'color:var(--ink)' })); kon.scrollTop = kon.scrollHeight; }; a.nichtAngekommen = zurSuche; /*]*/
      let ergebnis;
      try { ergebnis = await fuehreAus(netz, g, b, (t) => { if (!a.stopp) schreibe(t); }, a); } catch (x) { schreibe(klartext(x, 'Der Befehl hat nicht geklappt.') + '\n'); }
      if (abbruch === a) {
        abbruch = null; laeuft(false); if (kon.isConnected) ein.focus({ preventScroll: true });
        /*[pruefen*/ if (ergebnis?.orte) markiere(ergebnis.orte); if (ergebnis?.fehlt) zurSuche(ergebnis.fehlt); /*]*/
      }
    } }, vorn, ein);
    const kon = h('div', { class: 'konsole', onclick: (e) => { if (!getSelection().toString() && !e.target.closest('button')) ein.focus({ preventScroll: true }); } }, aus, hilfe, zeile);
    const schreibe = (t) => { aus.textContent += t; kon.scrollTop = kon.scrollHeight; };
    const stopp = () => { if (abbruch) { abbruch.stopp = true; abbruch = null; schreibe('^C\n'); laeuft(false); ein.focus(); } };
    kon.addEventListener('keydown', (e) => { if (e.ctrlKey && e.key.toLowerCase() === 'c' && !getSelection().toString()) { e.preventDefault(); stopp(); } });
    ein.addEventListener('keydown', (e) => { if (abbruch) { if (['ArrowUp', 'ArrowDown', 'Tab'].includes(e.key)) e.preventDefault(); return; } if (e.key === 'ArrowUp' && i > 0) { ein.value = alt[--i]; e.preventDefault(); } if (e.key === 'ArrowDown') { i = Math.min(alt.length, i + 1); ein.value = alt[i] ?? ''; e.preventDefault(); } if (e.key === 'Tab') { const t = Object.keys(BEFEHLE).filter((b) => ein.value && b.startsWith(ein.value)); if (t.length === 1) { ein.value = t[0] + ' '; e.preventDefault(); } } });
    schreibe('Mit help bekommst du alle Befehle, zum Beispiel ping oder ipconfig.\n\n');
    inhalt.append(kon); ein.focus({ preventScroll: true });
    return { zu: stopp, kopf: knopf('stopp', 'Befehl abbrechen (Strg+C)', stopp, { nurSymbol: true }) };
  },

  browser({ inhalt, netz, g, diagnose }) {
    let hier = '', verlauf = [], lauf = 0;
    const url = h('input', { type: 'text', 'aria-label': 'Adresse', placeholder: 'http://', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const rahmen = h('iframe', { sandbox: 'allow-same-origin', title: 'Webseite' });
    const zeige = (html) => { rahmen.srcdoc = html; };
    const hilfe = h('div');
    const text = (t, u = '') => zeige(`<body style="font:16px sans-serif;padding:16px;color:#222"><h2 style="margin-top:0">${esc(t)}</h2><p>${esc(u)}</p></body>`);
    const basis = (u) => { const m = u.match(/^(?:https?:\/\/)?([^/]+)(\/.*)?$/i); return { host: m?.[1] ?? u, pfad: m?.[2] ?? '/' }; };
    const relativ = (u, von) => { if (/^https?:\/\//i.test(u)) return u; const b = basis(von); return 'http://' + b.host + (u.startsWith('/') ? u : b.pfad.replace(/[^/]*$/, '') + u.replace(/^\.\//, '')); };
    async function lade(u, merken = true) {
      const ich = ++lauf;
      u = u.trim(); if (!u) return;
      // Erst die Eingabe ansehen, dann http:// ergänzen: Sonst wird aus einem Tippfehler „http://http//…“.
      const falsch = webFehler(u);
      url.setAttribute('aria-invalid', String(!!falsch)); hilfe.replaceChildren();
      if (falsch) { url.value = u; text('Die Seite kann nicht angezeigt werden', falsch); return; }
      if (!/^http:\/\//i.test(u)) u = 'http://' + u;
      url.value = u; text('Wird geladen …');
      const r = await netz.hole(g, u);
      if (ich !== lauf) return;
      if (r.fehler) {
        text('Die Seite kann nicht angezeigt werden', r.fehler);
        /*[pruefen*/ if (!netz.plan.ohneHilfe && !nurBeschriftung(netz.plan, basis(u).host)) hilfe.replaceChildren(h('div', { style: 'margin-top:8px' }, knopf('lupe', 'Wo bleibt das Paket?', () => diagnose(u)))); /*]*/
        return;
      }
      if (merken && hier && hier !== u) verlauf.push(hier);
      hier = u;
      if (!/text\/html/.test(r.kopf)) { zeige(`<pre style="white-space:pre-wrap">${esc(r.text)}</pre>`); return; }
      const d = new DOMParser().parseFromString(r.text, 'text/html');
      for (const x of d.querySelectorAll('script,iframe,frame,object,embed,base,source,track,meta[http-equiv],link:not([rel=stylesheet])')) x.remove();
      // Die Seite darf nur aus dem simulierten Netz kommen: Verweise erst stilllegen, dann dort holen. Die CSP sperrt den Rest.
      const stile = [...d.querySelectorAll('link')].map((l) => { const s = d.createElement('style'); l.replaceWith(s); return [s, l.getAttribute('href')]; });
      const bilder = [...d.querySelectorAll('img')].flatMap((b) => { const z = b.getAttribute('src'); b.removeAttribute('srcset'); if (!z || z.startsWith('data:')) return []; b.removeAttribute('src'); return [[b, z]]; });
      d.head.prepend(Object.assign(d.createElement('meta'), { httpEquiv: 'Content-Security-Policy', content: "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:" }));
      zeige(d.documentElement.outerHTML);
      for (const [s, z] of stile) { if (!z) continue; const c = await netz.hole(g, relativ(z, u)); if (ich !== lauf) return; if (c.status === 200) s.textContent = c.text; }
      for (const [b, z] of bilder) { const c = await netz.hole(g, relativ(z, u)); if (ich !== lauf) return; if (c.status === 200 && c.text.startsWith('data:image/')) b.setAttribute('src', c.text); else b.replaceWith(d.createTextNode(`[Bild ${b.getAttribute('alt') || z}]`)); }
      zeige(d.documentElement.outerHTML);
    }
    rahmen.addEventListener('load', () => { const d = rahmen.contentDocument; d?.addEventListener('click', (e) => { const a = e.target.closest?.('a, area'), z = a?.getAttribute('href') ?? a?.getAttribute('xlink:href'); if (z == null) return; e.preventDefault(); /* auch <area> und SVG-Verweise: nie ins echte Netz */ if (!z.startsWith('#')) lade(relativ(z, hier)); }); d?.addEventListener('submit', (e) => e.preventDefault()); });
    url.addEventListener('input', () => url.removeAttribute('aria-invalid'));
    inhalt.classList.add('browser');
    inhalt.append(h('form', { class: 'zeile', style: 'flex-wrap:nowrap', onsubmit: (e) => { e.preventDefault(); lade(url.value); } }, knopf('zurueck2', 'Zurück', () => { if (verlauf.length) lade(verlauf.pop(), false); }, { nurSymbol: true }), url, h('button', { class: 'kn haupt', type: 'submit' }, 'Öffnen')), hilfe, rahmen);
    text('Webbrowser', 'Gib oben eine Adresse ein, zum Beispiel die IP-Adresse eines Webservers.');
    url.focus({ preventScroll: true });
    return { zu() { lauf++; } };
  },

  dhcp(x) {
    const c = x.g.k.dhcpServer, [log, protokoll] = logBox(x.g, 'dhcp'), tab = h('tbody');
    const frisch = () => { protokoll(); tab.replaceChildren(...[...x.g.leihen].map(([ip, mac]) => { const q = [...x.netz.geraete.values()].find((y) => y.nics.some((n) => n.mac === mac)); return h('tr', {}, h('td', {}, ip), h('td', { class: 'mono' }, mac), h('td', {}, q ? nameVon(q.k, q.nics[0].ip) : '')); })); if (!x.g.leihen.size) tab.append(h('tr', {}, h('td', { colspan: 3 }, 'Noch keine Adresse vergeben.'))); };
    x.inhalt.append(h('p', { class: 'hilfe' }, `Vergibt die Adressen ${c.von} bis ${c.bis}. Ändern kannst du das im Entwurf.`), h('div', { class: 'rollt', style: 'flex:none' }, h('table', { class: 'tab', style: 'width:100%' }, h('thead', {}, h('tr', {}, ['IP-Adresse', 'MAC-Adresse', 'Gerät'].map((t) => h('th', {}, t)))), tab)), log);
    frisch(); return { frisch };
  },
  webserver(x) {
    const [log, frisch] = logBox(x.g, 'webserver');
    x.inhalt.append(h('div', { class: 'zeile' }, anAus(x, 'webserver'), knopf('stift', 'Seiten bearbeiten', () => { installiere(x.g.k, 'dateien'); x.oeffne('dateien'); }, { klasse: 'weit' })), h('p', { class: 'hilfe', style: 'margin:6px 0 0' }, `Liefert die Dateien dieses Rechners über Port 80 aus. Ohne Dateinamen kommt index.html, also http://${x.g.nics[0].ip}/`), log);
    frisch(); return { frisch };
  },
  echo(x) { const [log, frisch] = logBox(x.g, 'echo'); x.inhalt.append(anAus(x, 'echo'), h('p', { class: 'hilfe' }, 'Schickt jede Nachricht zurück, die auf Port 55555 ankommt.'), log); frisch(); return { frisch }; },

  dns(x) {
    const k = x.g.k, [log, frisch] = logBox(x.g, 'dns'), tab = h('tbody');
    // Unter jedem Eintrag eine eigene Zeile für das, was an ihm nicht stimmt.
    const zeichne = () => tab.replaceChildren(...k.eintraege.flatMap((e, i) => {
      // Je ein Platz für Name und Wert, damit die Sätze in der Reihenfolge der Felder stehen.
      const platz = [h('span'), h('span')], feld = (w, art, pruefe, beschriftung, beispiel) => adressFeld({ wert: e[w], art, pruefe: () => pruefe(e), nimm: (v) => { e[w] = v; x.ctx.geaendert(); }, nach: platz[w === 'name' ? 0 : 1], 'aria-label': beschriftung, placeholder: beispiel });
      return [h('tr', {}, h('td', {}, h('select', { 'aria-label': 'Typ', onchange: (v) => { e.typ = v.target.value; x.ctx.geaendert(); zeichne(); } }, ['A', 'MX', 'NS'].map((t) => h('option', { selected: t === e.typ }, t)))), h('td', {}, feld('name', 'name', dnsNameFehler, 'Name', e.typ === 'A' ? 'www.schule.de' : 'schule.de')), h('td', {}, feld('wert', e.typ === 'A' ? 'ip' : 'server', dnsWertFehler, 'Wert', e.typ === 'A' ? '192.168.0.10' : 'mail.schule.de')), h('td', {}, knopf('weg', 'Eintrag löschen', () => { k.eintraege.splice(i, 1); x.ctx.geaendert(); zeichne(); }, { nurSymbol: true }))), h('tr', {}, h('td', { colspan: 4, class: 'meldezeile' }, ...platz))];
    }));
    x.inhalt.append(anAus(x, 'dns'), h('div', { class: 'rollt', style: 'flex:none' }, h('table', { class: 'tab', style: 'width:100%' }, h('thead', {}, h('tr', {}, h('th', { style: 'width:86px' }, 'Typ'), h('th', {}, 'Name'), h('th', {}, 'Wert'), h('th', { style: 'width:50px' }))), tab)), h('div', { class: 'zeile', style: 'margin-top:8px' }, knopf('plus', 'Eintrag', () => { k.eintraege.push({ typ: 'A', name: '', wert: '' }); x.ctx.geaendert(); zeichne(); tab.rows[tab.rows.length - 2].querySelector('input').focus(); })), h('p', { class: 'hilfe', style: 'margin:8px 0 0' }, 'A: Name zu IP-Adresse. MX: zuständiger Mailserver einer Domain. NS: anderer DNS-Server, der weiterfragt.'), log);
    zeichne(); frisch(); return { frisch };
  },

  dateien(x) {
    const k = x.g.k; let offen = null;
    const liste = () => {
      offen = null;
      x.inhalt.replaceChildren(h('div', { class: 'zeile' }, knopf('plus', 'Neue Datei', async () => { const n = (await eingabe('Neue Datei', 'Dateiname', 'seite2.html', { pruefe: (w) => (w.trim().replace(/^\/+/, '') ? '' : 'Gib einen Dateinamen ein, zum Beispiel seite2.html.') }))?.trim().replace(/^\/+/, ''); if (!n) return; k.dateien[n] ??= /\.html?$/.test(n) ? '<!DOCTYPE html>\n<html>\n<head>\n  <title>Neue Seite</title>\n</head>\n<body>\n  <h1>Neue Seite</h1>\n  <p><a href="index.html">Zur Startseite</a></p>\n</body>\n</html>\n' : ''; x.ctx.geaendert(); bearbeite(n); }, { klasse: 'haupt' }), knopf('oeffnen', 'Von diesem Gerät holen', async () => { const d = await waehleDatei('.html,.htm,.css,.txt,.svg,.png,.jpg,.jpeg,.gif'); if (!d) return; if (d.size > 300000) { melde(`„${d.name}“ ist zu groß, höchstens 300 kB gehen auf den simulierten Rechner.`, 'schlecht'); return; } meldeWeg(); k.dateien[d.name] = /^image\//.test(d.type) ? await new Promise((r) => { const l = new FileReader(); l.onload = () => r(l.result); l.readAsDataURL(d); }) : await d.text(); x.ctx.geaendert(); liste(); })),
        h('div', { class: 'dokumente', style: 'margin-top:10px' }, Object.keys(k.dateien).sort().map((n) => h('div', { class: 'dokument' }, h('button', { type: 'button', onclick: () => bearbeite(n) }, n, h('small', {}, `${k.dateien[n].length} Bytes`)), knopf('weg', `${n} löschen`, async () => { if (await frage('Datei löschen?', n, 'Löschen')) { delete k.dateien[n]; x.ctx.geaendert(); liste(); } }, { nurSymbol: true })))), Object.keys(k.dateien).length ? '' : h('p', { class: 'hilfe', style: 'margin-top:10px' }, 'Noch keine Dateien auf diesem Rechner.'));
    };
    const bearbeite = (n) => {
      offen = n;
      if (k.dateien[n].startsWith('data:image/')) { x.inhalt.replaceChildren(h('div', { class: 'zeile' }, knopf('zurueck2', 'Alle Dateien', liste), h('b', {}, n)), h('img', { src: k.dateien[n], alt: n, style: 'max-width:100%;margin-top:10px' })); return; }
      x.inhalt.replaceChildren(h('div', { class: 'zeile', style: 'margin-bottom:8px' }, knopf('zurueck2', 'Alle Dateien', liste), h('b', {}, n)), h('textarea', { class: 'mono', style: 'flex:1;font-size:14px;font-family:var(--code);resize:none', spellcheck: 'false', 'aria-label': n, value: k.dateien[n], oninput: (e) => { k.dateien[n] = e.target.value; x.ctx.geaendert(); } }));
    };
    if (k.dateien['index.html'] !== undefined && Object.keys(k.dateien).length === 1) bearbeite('index.html'); else liste();
    return {};
  },

  mailserver(x) {
    const k = x.g.k, [log, frisch] = logBox(x.g, 'mailserver'), tab = h('div');
    const zeichne = () => tab.replaceChildren(...k.mail.konten.map((c, i) => {
      const zeile = h('div', { class: 'zeile', style: 'flex-wrap:nowrap;margin-bottom:6px' });
      zeile.append(adressFeld({ wert: c.name, art: 'name', pruefe: kontoFehler, nimm: (v) => { c.name = v; x.ctx.geaendert(); }, nach: zeile, placeholder: 'Benutzer', 'aria-label': 'Benutzer' }), h('span', {}, '@' + k.mail.domain), h('input', { type: 'text', value: c.passwort, placeholder: 'Passwort', 'aria-label': 'Passwort', autocomplete: 'off', oninput: (e) => { c.passwort = e.target.value; x.ctx.geaendert(); } }), knopf('weg', 'Konto löschen', () => { k.mail.konten.splice(i, 1); x.ctx.geaendert(); zeichne(); }, { nurSymbol: true }));
      return h('div', {}, zeile);
    }), knopf('plus', 'Konto', () => { k.mail.konten.push({ name: '', passwort: '', post: [] }); x.ctx.geaendert(); zeichne(); }));
    x.inhalt.append(anAus(x, 'mailserver'), mitBeschriftung('Domain', adressFeld({ wert: k.mail.domain, art: 'name', pruefe: domainFehler, nimm: (v) => { k.mail.domain = v; x.ctx.geaendert(); }, fertig: () => zeichne() })), h('b', { style: 'font-size:14px;margin-bottom:6px' }, 'Konten'), tab, log);
    zeichne(); frisch(); return { frisch };
  },

  mailprogramm(x) {
    const { netz, g } = x, c = g.k.konto; let sicht = c.smtp ? 'eingang' : 'konto';
    const status = h('p', { class: 'hilfe', role: 'status', style: 'margin:8px 0 0' }), koerper = h('div', { style: 'flex:1;overflow:auto;margin-top:10px' });
    const reiter = Object.entries({ eingang: 'Eingang', neu: 'Schreiben', gesendet: 'Gesendet', konto: 'Konto' }).map(([w, t]) => h('button', { type: 'button', role: 'tab', 'data-w': w, onclick: () => { sicht = w; zeige(); } }, t));
    const lese = (roh) => { const [kopf, ...r] = roh.split('\n\n'); const o = Object.fromEntries(kopf.split('\n').map((z) => [z.slice(0, z.indexOf(':')), z.slice(z.indexOf(':') + 2)])); return { ...o, text: r.join('\n\n') }; };
    const post = (l, wer) => (l.length ? [...l].reverse().map((r) => { const m = lese(r); return h('details', { style: 'border-top:1px solid var(--linie)' }, h('summary', { style: 'padding:9px 0;cursor:pointer' }, h('b', {}, m.Betreff || 'ohne Betreff'), ` ${wer === 'Von' ? 'von' : 'an'} ${m[wer]}`), h('p', { style: 'white-space:pre-wrap;margin:0 0 10px' }, m.text), wer === 'Von' ? knopf(null, 'Antworten', () => { entwurf.an = m.Von; entwurf.betreff = 'Re: ' + m.Betreff.replace(/^Re: /, ''); entwurf.text = ''; sicht = 'neu'; zeige(); }) : ''); }) : [h('p', { class: 'hilfe' }, 'Keine Nachrichten.')]);
    const entwurf = { an: '', betreff: '', text: '' };
    /** Meldung über den Reitern; falsch: rot wie ein Fehler am Feld */
    const sage = (t, falsch = false) => { status.textContent = t; status.className = falsch ? 'feldfehler' : 'hilfe'; };
    const server = (v) => nurBeschriftung(netz.plan, v) || serverFehler(v);
    const PRUEFE = { adresse: mailFehler, smtp: server, pop3: server, benutzer: kontoFehler };
    const zeige = () => {
      for (const r of reiter) r.setAttribute('aria-selected', String(r.dataset.w === sicht));
      let an = null;
      koerper.replaceChildren(...[{
        eingang: () => [knopf('laden', 'Abrufen', async (e) => { const b = e.currentTarget; b.disabled = true; sage('Wird abgerufen …'); const r = await netz.holeMails(g); b.disabled = false; sage(r.fehler ? 'Abrufen ging nicht: ' + r.fehler : r.neu ? `${r.neu} neue Nachricht${r.neu > 1 ? 'en' : ''}.` : 'Keine neuen Nachrichten.', !!r.fehler); x.ctx.geaendert(); if (sicht === 'eingang') zeige(); }, { klasse: 'haupt' }), h('div', { style: 'height:8px' }), ...post(c.eingang, 'Von')],
        gesendet: () => post(c.gesendet, 'An'),
        neu: () => [mitBeschriftung('An', an = adressFeld({ wert: entwurf.an, art: 'name', pruefe: mailFehler, nimm: (v) => { entwurf.an = v; }, placeholder: 'name@schule.local' })), feld('Betreff', entwurf.betreff, (v) => { entwurf.betreff = v; }), h('label', { class: 'feld' }, 'Nachricht', h('textarea', { rows: 4, value: entwurf.text, oninput: (e) => { entwurf.text = e.target.value; } })), knopf('pfeil', 'Senden', async (e) => { if (feldFehler(an, mailFehler(entwurf.an, 'Wer soll die E-Mail bekommen? Gib eine Adresse ein, zum Beispiel ben@schule.local.'))) { sage(''); an.focus(); return; } const b = e.currentTarget; b.disabled = true; sage('Wird gesendet …'); const r = await netz.sendeMail(g, entwurf); b.disabled = false; sage(r === true ? 'Gesendet.' : 'Senden ging nicht: ' + r, r !== true); x.ctx.geaendert(); if (r === true) { Object.assign(entwurf, { an: '', betreff: '', text: '' }); sicht = 'gesendet'; zeige(); } }, { klasse: 'haupt' })],
        konto: () => [['adresse', 'E-Mail-Adresse', 'anna@schule.local'], ['smtp', 'Postausgang (SMTP-Server)', '192.168.0.20'], ['pop3', 'Posteingang (POP3-Server)', '192.168.0.20'], ['benutzer', 'Benutzername', 'anna'], ['passwort', 'Passwort', '']].map(([k, t, p]) => (PRUEFE[k] ? mitBeschriftung(t, adressFeld({ wert: c[k], art: k === 'smtp' || k === 'pop3' ? 'server' : 'name', pruefe: PRUEFE[k], nimm: (v) => { c[k] = v; x.ctx.geaendert(); }, placeholder: p })) : feld(t, c[k], (v) => { c[k] = v; x.ctx.geaendert(); }, { placeholder: p }))),
      }[sicht]()].flat());
    };
    x.inhalt.append(h('div', { class: 'reiter', style: 'margin:-12px -12px 0', role: 'tablist' }, reiter), status, koerper);
    zeige(); return {};
  },

  firewall(x) { const [log, frisch] = logBox(x.g, 'firewall'), box = h('div'); firewallFelder(box, x.g.k.firewall, x.ctx.geaendert); x.inhalt.append(box, h('b', { style: 'font-size:14px' }, 'Protokoll'), log); frisch(); return { frisch }; },

  client(x) {
    const { netz, g } = x; let s = null;
    const log = h('div', { class: 'dienstlog' }), sag = (t) => { log.textContent += t + '\n'; log.scrollTop = log.scrollHeight; };
    const zeile = h('div', { class: 'zeile', style: 'flex-wrap:nowrap' });
    // Unter der Zeile je ein Platz für Adresse und Port, damit die Sätze in der Reihenfolge der Felder stehen.
    const zuZiel = h('span'), zuPort = h('span');
    const ziel = adressFeld({ art: 'server', pruefe: (v) => (v ? nurBeschriftung(netz.plan, v) || serverFehler(v) : ''), nach: zuZiel, placeholder: '192.168.0.11', 'aria-label': 'Serveradresse', style: 'flex:1;min-width:0' }), port = adressFeld({ wert: '55555', art: 'port', pruefe: portFehler, nach: zuPort, 'aria-label': 'Port', style: 'width:86px;flex:none' }), text = h('input', { type: 'text', placeholder: 'Nachricht', 'aria-label': 'Nachricht', disabled: true });
    const verb = knopf('link', 'Verbinden', async () => {
      if (s) { await s.schliesse(); return; }
      // Beide Felder prüfen, damit beide markiert sind
      const falsch = [feldFehler(ziel, ziel.wert() ? nurBeschriftung(netz.plan, ziel.wert()) || serverFehler(ziel.wert()) : 'Gib die IP-Adresse oder den Namen des Servers ein.', { nach: zuZiel }), feldFehler(port, portFehler(port.wert(), 'Gib die Portnummer ein, der Echo-Server benutzt 55555.'), { nach: zuPort })];
      if (falsch.includes(true)) return;
      const ohne = netz.ohneAdresse(g, ziel.wert()); if (ohne) { sag(ohne); return; }
      const a = await netz.aufloesen(g, ziel.wert()); if (a.fehler) { sag(a.fehler); return; }
      sag(`Verbinde mit ${a.ip}, Port ${port.wert()} …`);
      const v = await netz.verbinde(g, a.ip, +port.wert()); if (v.fehler) { sag(`Keine Verbindung: ${v.fehler}.`); return; }
      s = v; sag('Verbunden.'); text.disabled = false; verb.lastChild.textContent = 'Trennen';
      for (let t; (t = await s.lies()) !== null;) sag('Server: ' + t);
      sag('Verbindung getrennt.'); s = null; text.disabled = true; verb.lastChild.textContent = 'Verbinden';
    }, { klasse: 'haupt' });
    zeile.append(ziel, port, verb);
    x.inhalt.append(zeile, h('div', {}, zuZiel, zuPort), log, h('form', { class: 'zeile', style: 'flex-wrap:nowrap;margin-top:8px', onsubmit: (e) => { e.preventDefault(); if (s && text.value) { sag('Ich: ' + text.value); s.sende(text.value); text.value = ''; } } }, text, h('button', { class: 'kn', type: 'submit' }, 'Senden')));
    return { zu() { s?.schliesse(); } };
  },
};

/** Regeln einer Firewall bearbeiten (Rechner und Router). */
export function firewallFelder(box, f, geaendert) {
  const zeichne = () => {
    const regel = (r, n) => {
      // Ein Satz je Regel, sobald ein Feld verlassen wird: Warum sie auf kein Paket passen kann.
      const felder = {}, satz = h('p', { class: 'feldfehler', role: 'alert' });
      const pruef = () => { const x = regelFehler(r); for (const [k, e] of Object.entries(felder)) e.setAttribute('aria-invalid', String(x?.feld === k)); satz.textContent = x ? `Regel ${n + 1} passt nie. ${x.text}` : ''; satz.hidden = !x; };
      const i = (k, t, p) => { felder[k] = adressFeld({ wert: r[k], art: k === 'port' ? 'port' : 'ip', nimm: (v) => { r[k] = v; geaendert(); }, fertig: pruef, placeholder: p }); felder[k].addEventListener('input', () => felder[k].removeAttribute('aria-invalid')); return h('label', { class: 'feld' }, t, felder[k]); };
      const w = (k, t, l) => h('label', { class: 'feld' }, t, h('select', { onchange: (e) => { r[k] = e.target.value; geaendert(); pruef(); } }, l.map(([v, m]) => h('option', { value: v, selected: r[k] === v }, m))));
      const zeile = h('div', { class: 'regel' }, i('quelle', `${n + 1}. Quelle`, 'alle'), i('qmaske', 'Maske', '255.255.255.255'), i('ziel', 'Ziel', 'alle'), i('zmaske', 'Maske', '255.255.255.255'), w('protokoll', 'Protokoll', [['*', 'alle'], ['TCP', 'TCP'], ['UDP', 'UDP'], ['ICMP', 'ICMP']]), i('port', 'Zielport', 'alle'), w('aktion', 'Aktion', [['zulassen', 'zulassen'], ['verwerfen', 'verwerfen']]), h('div', { class: 'zeile', style: 'flex-wrap:nowrap' }, n ? knopf(null, '↑', () => { f.regeln.splice(n - 1, 0, f.regeln.splice(n, 1)[0]); geaendert(); zeichne(); }, { titel: 'Regel nach oben' }) : '', knopf('weg', 'Regel löschen', () => { f.regeln.splice(n, 1); geaendert(); zeichne(); }, { nurSymbol: true })), satz);
      pruef();
      return zeile;
    };
    const aus = h('p', { class: 'hilfe', style: 'color:var(--achtung);font-weight:600;margin:4px 0' }, 'Die Firewall ist ausgeschaltet, die Regeln wirken noch nicht.'), schalter = () => { aus.hidden = f.aktiv || !f.regeln.length; };
    schalter();
    box.replaceChildren(h('label', { class: 'haken', style: 'font-weight:600' }, h('input', { type: 'checkbox', checked: f.aktiv, onchange: (e) => { f.aktiv = e.target.checked; geaendert(); schalter(); } }), 'Firewall ist eingeschaltet'), aus,
      ...f.regeln.map(regel),
      h('div', { class: 'zeile', style: 'margin:6px 0 10px' }, knopf('plus', 'Regel', () => { f.regeln.push({ quelle: '', qmaske: '', ziel: '', zmaske: '', protokoll: '*', port: '', aktion: 'zulassen' }); geaendert(); zeichne(); }), h('label', { class: 'zeile', style: 'font-size:14px;font-weight:600' }, 'Alles andere', h('select', { style: 'width:auto', onchange: (e) => { f.standard = e.target.value; geaendert(); } }, ['verwerfen', 'zulassen'].map((v) => h('option', { selected: f.standard === v }, v))))), h('p', { class: 'hilfe' }, 'Es gilt die erste passende Regel von oben. Antworten auf zugelassene Verbindungen kommen immer durch.'));
  };
  zeichne();
}
export { APPS, DIENSTE };
