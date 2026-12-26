// Die Programme auf den simulierten Rechnern. Jede Funktion bekommt { inhalt, netz, g, ctx } und liefert { frisch?(), zu?() }.
import { h, knopf, eingabe, frage, melde, waehleDatei, esc, speichereDatei } from '../../js/kern.js';
import { APPS, DIENSTE, istIp, installiere } from './modell.js';
import { fuehreAus, BEFEHLE } from './terminal.js';

export const SYMBOL = { terminal: 'code', browser: 'auge', webserver: 'anlegen', dns: 'liste', mailprogramm: 'stift', mailserver: 'kasten', dateien: 'oeffnen', firewall: 'stopp', client: 'link', echo: 'undo' };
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
  terminal({ inhalt, netz, g }) {
    const aus = h('pre'), ein = h('input', { type: 'text', 'aria-label': 'Befehl', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), alt = [];
    let i = 0, abbruch = null;
    const zeile = h('form', { onsubmit: async (e) => {
      e.preventDefault();
      const b = ein.value; ein.value = ''; schreibe(`${g.k.name}> ${b}\n`);
      if (b.trim()) { alt.push(b); i = alt.length; }
      if (/^\s*(clear|cls)\s*$/i.test(b)) { aus.textContent = ''; return; }
      const a = abbruch = { stopp: false }; zeile.style.visibility = 'hidden';
      try { await fuehreAus(netz, g, b, (t) => { if (!a.stopp) schreibe(t); }, a); } catch (x) { schreibe('Fehler: ' + x.message + '\n'); }
      if (abbruch === a) { abbruch = null; zeile.style.visibility = ''; if (kon.isConnected) ein.focus({ preventScroll: true }); }
    } }, h('span', {}, `${g.k.name}>`), ein);
    const kon = h('div', { class: 'konsole', onclick: () => { if (!getSelection().toString()) ein.focus({ preventScroll: true }); } }, aus, zeile);
    const schreibe = (t) => { aus.textContent += t; kon.scrollTop = kon.scrollHeight; };
    const stopp = () => { if (abbruch) { abbruch.stopp = true; abbruch = null; schreibe('^C\n'); zeile.style.visibility = ''; ein.focus(); } };
    kon.addEventListener('keydown', (e) => { if (e.ctrlKey && e.key.toLowerCase() === 'c' && !getSelection().toString()) stopp(); });
    ein.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' && i > 0) { ein.value = alt[--i]; e.preventDefault(); } if (e.key === 'ArrowDown') { i = Math.min(alt.length, i + 1); ein.value = alt[i] ?? ''; e.preventDefault(); } if (e.key === 'Tab') { const t = Object.keys(BEFEHLE).filter((b) => ein.value && b.startsWith(ein.value)); if (t.length === 1) { ein.value = t[0] + ' '; e.preventDefault(); } } });
    schreibe('Mit help bekommst du alle Befehle, zum Beispiel ping oder ipconfig.\n\n');
    inhalt.append(kon); ein.focus({ preventScroll: true });
    return { zu: stopp, kopf: knopf('stopp', 'Befehl abbrechen (Strg+C)', stopp, { nurSymbol: true }) };
  },

  browser({ inhalt, netz, g }) {
    let hier = '', verlauf = [], lauf = 0;
    const url = h('input', { type: 'text', 'aria-label': 'Adresse', placeholder: 'http://', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const rahmen = h('iframe', { sandbox: 'allow-same-origin', title: 'Webseite' });
    const zeige = (html) => { rahmen.srcdoc = html; };
    const text = (t, u = '') => zeige(`<body style="font:16px sans-serif;padding:16px;color:#222"><h2 style="margin-top:0">${esc(t)}</h2><p>${esc(u)}</p></body>`);
    const basis = (u) => { const m = u.match(/^(?:https?:\/\/)?([^/]+)(\/.*)?$/i); return { host: m?.[1] ?? u, pfad: m?.[2] ?? '/' }; };
    const relativ = (u, von) => { if (/^https?:\/\//i.test(u)) return u; const b = basis(von); return 'http://' + b.host + (u.startsWith('/') ? u : b.pfad.replace(/[^/]*$/, '') + u.replace(/^\.\//, '')); };
    async function lade(u, merken = true) {
      const ich = ++lauf;
      u = u.trim(); if (!u) return;
      if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
      url.value = u; text('Wird geladen …');
      const r = await netz.hole(g, u);
      if (ich !== lauf) return;
      if (r.fehler) { text('Die Seite kann nicht angezeigt werden', r.fehler); return; }
      if (merken && hier && hier !== u) verlauf.push(hier);
      hier = u;
      if (!/text\/html/.test(r.kopf)) { zeige(`<pre style="white-space:pre-wrap">${esc(r.text)}</pre>`); return; }
      const d = new DOMParser().parseFromString(r.text, 'text/html');
      for (const x of d.querySelectorAll('script,iframe,object,embed,base,meta[http-equiv]')) x.remove();
      zeige(d.documentElement.outerHTML);
      for (const l of d.querySelectorAll('link[rel=stylesheet][href]')) { const c = await netz.hole(g, relativ(l.getAttribute('href'), u)); if (ich !== lauf) return; if (c.status === 200) l.replaceWith(Object.assign(d.createElement('style'), { textContent: c.text })); }
      for (const b of d.querySelectorAll('img[src]')) { if (b.src.startsWith('data:')) continue; const c = await netz.hole(g, relativ(b.getAttribute('src'), u)); if (ich !== lauf) return; if (c.status === 200 && c.text.startsWith('data:image/')) b.setAttribute('src', c.text); else b.replaceWith(d.createTextNode(`[Bild ${b.getAttribute('alt') || b.getAttribute('src')}]`)); }
      zeige(d.documentElement.outerHTML);
    }
    rahmen.addEventListener('load', () => { const d = rahmen.contentDocument; d?.addEventListener('click', (e) => { const a = e.target.closest?.('a[href]'); if (!a) return; e.preventDefault(); const z = a.getAttribute('href'); if (!z.startsWith('#')) lade(relativ(z, hier)); }); d?.addEventListener('submit', (e) => e.preventDefault()); });
    inhalt.classList.add('browser');
    inhalt.append(h('form', { class: 'zeile', style: 'flex-wrap:nowrap', onsubmit: (e) => { e.preventDefault(); lade(url.value); } }, knopf('zurueck2', 'Zurück', () => { if (verlauf.length) lade(verlauf.pop(), false); }, { nurSymbol: true }), url, h('button', { class: 'kn haupt', type: 'submit' }, 'Öffnen')), rahmen);
    text('Webbrowser', 'Gib oben eine Adresse ein, zum Beispiel die IP-Adresse eines Webservers.');
    url.focus({ preventScroll: true });
    return { zu() { lauf++; } };
  },

  webserver(x) {
    const [log, frisch] = logBox(x.g, 'webserver');
    x.inhalt.append(h('div', { class: 'zeile' }, anAus(x, 'webserver'), knopf('stift', 'Seiten bearbeiten', () => { installiere(x.g.k, 'dateien'); x.oeffne('dateien'); }, { klasse: 'weit' })), h('p', { class: 'hilfe', style: 'margin:6px 0 0' }, `Liefert die Dateien dieses Rechners über Port 80 aus. Ohne Dateinamen kommt index.html, also http://${x.g.nics[0].ip}/`), log);
    frisch(); return { frisch };
  },
  echo(x) { const [log, frisch] = logBox(x.g, 'echo'); x.inhalt.append(anAus(x, 'echo'), h('p', { class: 'hilfe' }, 'Schickt jede Nachricht zurück, die auf Port 55555 ankommt.'), log); frisch(); return { frisch }; },

  dns(x) {
    const k = x.g.k, [log, frisch] = logBox(x.g, 'dns'), tab = h('tbody');
    const zeichne = () => tab.replaceChildren(...k.eintraege.map((e, i) => h('tr', {}, h('td', {}, h('select', { 'aria-label': 'Typ', onchange: (v) => { e.typ = v.target.value; x.ctx.geaendert(); } }, ['A', 'MX', 'NS'].map((t) => h('option', { selected: t === e.typ }, t)))), h('td', {}, h('input', { type: 'text', value: e.name, 'aria-label': 'Name', placeholder: e.typ === 'A' ? 'www.schule.de' : 'schule.de', oninput: (v) => { e.name = v.target.value.trim(); x.ctx.geaendert(); } })), h('td', {}, h('input', { type: 'text', value: e.wert, 'aria-label': 'Wert', placeholder: e.typ === 'A' ? '192.168.0.10' : 'mail.schule.de', oninput: (v) => { e.wert = v.target.value.trim(); x.ctx.geaendert(); } })), h('td', {}, knopf('weg', 'Eintrag löschen', () => { k.eintraege.splice(i, 1); x.ctx.geaendert(); zeichne(); }, { nurSymbol: true })))));
    x.inhalt.append(anAus(x, 'dns'), h('div', { class: 'rollt', style: 'flex:none' }, h('table', { class: 'tab', style: 'width:100%' }, h('thead', {}, h('tr', {}, h('th', { style: 'width:86px' }, 'Typ'), h('th', {}, 'Name'), h('th', {}, 'Wert'), h('th', { style: 'width:50px' }))), tab)), h('div', { class: 'zeile', style: 'margin-top:8px' }, knopf('plus', 'Eintrag', () => { k.eintraege.push({ typ: 'A', name: '', wert: '' }); x.ctx.geaendert(); zeichne(); tab.lastChild.querySelector('input').focus(); })), h('p', { class: 'hilfe', style: 'margin:8px 0 0' }, 'A: Name zu IP-Adresse. MX: zuständiger Mailserver einer Domain. NS: anderer DNS-Server, der weiterfragt.'), log);
    zeichne(); frisch(); return { frisch };
  },

  dateien(x) {
    const k = x.g.k; let offen = null;
    const liste = () => {
      offen = null;
      x.inhalt.replaceChildren(h('div', { class: 'zeile' }, knopf('plus', 'Neue Datei', async () => { const n = (await eingabe('Neue Datei', 'Dateiname', 'seite2.html'))?.trim().replace(/^\/+/, ''); if (!n) return; k.dateien[n] ??= /\.html?$/.test(n) ? '<!DOCTYPE html>\n<html>\n<head>\n  <title>Neue Seite</title>\n</head>\n<body>\n  <h1>Neue Seite</h1>\n  <p><a href="index.html">Zur Startseite</a></p>\n</body>\n</html>\n' : ''; x.ctx.geaendert(); bearbeite(n); }, { klasse: 'haupt' }), knopf('oeffnen', 'Von diesem Gerät holen', async () => { const d = await waehleDatei('.html,.htm,.css,.txt,.svg,.png,.jpg,.jpeg,.gif'); if (!d) return; if (d.size > 300000) { melde('Die Datei ist zu groß (höchstens 300 kB).', 'schlecht'); return; } k.dateien[d.name] = /^image\//.test(d.type) ? await new Promise((r) => { const l = new FileReader(); l.onload = () => r(l.result); l.readAsDataURL(d); }) : await d.text(); x.ctx.geaendert(); liste(); })),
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
    const zeichne = () => tab.replaceChildren(...k.mail.konten.map((c, i) => h('div', { class: 'zeile', style: 'flex-wrap:nowrap;margin-bottom:6px' }, h('input', { type: 'text', value: c.name, placeholder: 'Benutzer', 'aria-label': 'Benutzer', oninput: (e) => { c.name = e.target.value.trim(); x.ctx.geaendert(); } }), h('span', {}, '@' + k.mail.domain), h('input', { type: 'text', value: c.passwort, placeholder: 'Passwort', 'aria-label': 'Passwort', oninput: (e) => { c.passwort = e.target.value; x.ctx.geaendert(); } }), knopf('weg', 'Konto löschen', () => { k.mail.konten.splice(i, 1); x.ctx.geaendert(); zeichne(); }, { nurSymbol: true }))), knopf('plus', 'Konto', () => { k.mail.konten.push({ name: '', passwort: '', post: [] }); x.ctx.geaendert(); zeichne(); }));
    x.inhalt.append(anAus(x, 'mailserver'), feld('Domain', k.mail.domain, (v) => { k.mail.domain = v; x.ctx.geaendert(); }, { onchange: () => zeichne() }), h('b', { style: 'font-size:14px;margin-bottom:6px' }, 'Konten'), tab, log);
    zeichne(); frisch(); return { frisch };
  },

  mailprogramm(x) {
    const { netz, g } = x, c = g.k.konto; let sicht = c.smtp ? 'eingang' : 'konto';
    const status = h('p', { class: 'hilfe', role: 'status', style: 'margin:8px 0 0' }), koerper = h('div', { style: 'flex:1;overflow:auto;margin-top:10px' });
    const reiter = Object.entries({ eingang: 'Eingang', neu: 'Schreiben', gesendet: 'Gesendet', konto: 'Konto' }).map(([w, t]) => h('button', { type: 'button', role: 'tab', 'data-w': w, onclick: () => { sicht = w; zeige(); } }, t));
    const lese = (roh) => { const [kopf, ...r] = roh.split('\n\n'); const o = Object.fromEntries(kopf.split('\n').map((z) => [z.slice(0, z.indexOf(':')), z.slice(z.indexOf(':') + 2)])); return { ...o, text: r.join('\n\n') }; };
    const post = (l, wer) => (l.length ? [...l].reverse().map((r) => { const m = lese(r); return h('details', { style: 'border-top:1px solid var(--linie)' }, h('summary', { style: 'padding:9px 0;cursor:pointer' }, h('b', {}, m.Betreff || 'ohne Betreff'), ` ${wer === 'Von' ? 'von' : 'an'} ${m[wer]}`), h('p', { style: 'white-space:pre-wrap;margin:0 0 10px' }, m.text), wer === 'Von' ? knopf(null, 'Antworten', () => { entwurf.an = m.Von; entwurf.betreff = 'Re: ' + m.Betreff.replace(/^Re: /, ''); entwurf.text = ''; sicht = 'neu'; zeige(); }) : ''); }) : [h('p', { class: 'hilfe' }, 'Keine Nachrichten.')]);
    const entwurf = { an: '', betreff: '', text: '' };
    const zeige = () => {
      for (const r of reiter) r.setAttribute('aria-selected', String(r.dataset.w === sicht));
      koerper.replaceChildren(...[{
        eingang: () => [knopf('laden', 'Abrufen', async (e) => { const b = e.currentTarget; b.disabled = true; status.textContent = 'Wird abgerufen …'; const r = await netz.holeMails(g); b.disabled = false; status.textContent = r.fehler ? 'Abrufen ging nicht: ' + r.fehler : r.neu ? `${r.neu} neue Nachricht${r.neu > 1 ? 'en' : ''}.` : 'Keine neuen Nachrichten.'; x.ctx.geaendert(); if (sicht === 'eingang') zeige(); }, { klasse: 'haupt' }), h('div', { style: 'height:8px' }), ...post(c.eingang, 'Von')],
        gesendet: () => post(c.gesendet, 'An'),
        neu: () => [feld('An', entwurf.an, (v) => { entwurf.an = v; }, { placeholder: 'name@schule.local' }), feld('Betreff', entwurf.betreff, (v) => { entwurf.betreff = v; }), h('label', { class: 'feld' }, 'Nachricht', h('textarea', { rows: 4, value: entwurf.text, oninput: (e) => { entwurf.text = e.target.value; } })), knopf('pfeil', 'Senden', async (e) => { if (!/^\S+@\S+$/.test(entwurf.an)) { status.textContent = 'Die Empfängeradresse stimmt nicht.'; return; } const b = e.currentTarget; b.disabled = true; status.textContent = 'Wird gesendet …'; const r = await netz.sendeMail(g, entwurf); b.disabled = false; status.textContent = r === true ? 'Gesendet.' : 'Senden ging nicht: ' + r; x.ctx.geaendert(); if (r === true) { Object.assign(entwurf, { an: '', betreff: '', text: '' }); sicht = 'gesendet'; zeige(); } }, { klasse: 'haupt' })],
        konto: () => [['adresse', 'E-Mail-Adresse', 'anna@schule.local'], ['smtp', 'Postausgang (SMTP-Server)', '192.168.0.20'], ['pop3', 'Posteingang (POP3-Server)', '192.168.0.20'], ['benutzer', 'Benutzername', 'anna'], ['passwort', 'Passwort', '']].map(([k, t, p]) => feld(t, c[k], (v) => { c[k] = v; x.ctx.geaendert(); }, { placeholder: p })),
      }[sicht]()].flat());
    };
    x.inhalt.append(h('div', { class: 'reiter', style: 'margin:-12px -12px 0', role: 'tablist' }, reiter), status, koerper);
    zeige(); return {};
  },

  firewall(x) { const [log, frisch] = logBox(x.g, 'firewall'), box = h('div'); firewallFelder(box, x.g.k.firewall, x.ctx.geaendert); x.inhalt.append(box, h('b', { style: 'font-size:14px' }, 'Protokoll'), log); frisch(); return { frisch }; },

  client(x) {
    const { netz, g } = x; let s = null;
    const log = h('div', { class: 'dienstlog' }), sag = (t) => { log.textContent += t + '\n'; log.scrollTop = log.scrollHeight; };
    const ziel = h('input', { type: 'text', placeholder: '192.168.0.11', 'aria-label': 'Serveradresse' }), port = h('input', { type: 'text', value: '55555', 'aria-label': 'Port', style: 'width:86px;flex:none' }), text = h('input', { type: 'text', placeholder: 'Nachricht', 'aria-label': 'Nachricht', disabled: true });
    const verb = knopf('link', 'Verbinden', async () => {
      if (s) { await s.schliesse(); return; }
      const a = await netz.aufloesen(g, ziel.value.trim()); if (a.fehler) { sag(a.fehler); return; }
      sag(`Verbinde mit ${a.ip}, Port ${port.value} …`);
      const v = await netz.verbinde(g, a.ip, +port.value); if (v.fehler) { sag('Keine Verbindung: ' + v.fehler); return; }
      s = v; sag('Verbunden.'); text.disabled = false; verb.lastChild.textContent = 'Trennen';
      for (let t; (t = await s.lies()) !== null;) sag('Server: ' + t);
      sag('Verbindung getrennt.'); s = null; text.disabled = true; verb.lastChild.textContent = 'Verbinden';
    }, { klasse: 'haupt' });
    x.inhalt.append(h('div', { class: 'zeile', style: 'flex-wrap:nowrap' }, ziel, port, verb), log, h('form', { class: 'zeile', style: 'flex-wrap:nowrap;margin-top:8px', onsubmit: (e) => { e.preventDefault(); if (s && text.value) { sag('Ich: ' + text.value); s.sende(text.value); text.value = ''; } } }, text, h('button', { class: 'kn', type: 'submit' }, 'Senden')));
    return { zu() { s?.schliesse(); } };
  },
};

/** Regeln einer Firewall bearbeiten (Rechner und Vermittlungsrechner). */
export function firewallFelder(box, f, geaendert) {
  const zeichne = () => {
    const i = (r, k, t, p) => h('label', { class: 'feld' }, t, h('input', { type: 'text', value: r[k] ?? '', placeholder: p, oninput: (e) => { r[k] = e.target.value.trim(); if (k !== 'port') e.target.setAttribute('aria-invalid', String(!!r[k] && !istIp(r[k]))); geaendert(); } }));
    const w = (r, k, t, l) => h('label', { class: 'feld' }, t, h('select', { onchange: (e) => { r[k] = e.target.value; geaendert(); } }, l.map(([v, n]) => h('option', { value: v, selected: r[k] === v }, n))));
    box.replaceChildren(h('label', { class: 'haken', style: 'font-weight:600' }, h('input', { type: 'checkbox', checked: f.aktiv, onchange: (e) => { f.aktiv = e.target.checked; geaendert(); } }), 'Firewall ist eingeschaltet'),
      ...f.regeln.map((r, n) => h('div', { class: 'regel' }, i(r, 'quelle', `${n + 1}. Quelle`, 'alle'), i(r, 'qmaske', 'Maske', '255.255.255.255'), i(r, 'ziel', 'Ziel', 'alle'), i(r, 'zmaske', 'Maske', '255.255.255.255'), w(r, 'protokoll', 'Protokoll', [['*', 'alle'], ['TCP', 'TCP'], ['UDP', 'UDP'], ['ICMP', 'ICMP']]), i(r, 'port', 'Zielport', 'alle'), w(r, 'aktion', 'Aktion', [['zulassen', 'zulassen'], ['verwerfen', 'verwerfen']]), h('div', { class: 'zeile', style: 'flex-wrap:nowrap' }, n ? knopf(null, '↑', () => { f.regeln.splice(n - 1, 0, f.regeln.splice(n, 1)[0]); geaendert(); zeichne(); }, { titel: 'Regel nach oben' }) : '', knopf('weg', 'Regel löschen', () => { f.regeln.splice(n, 1); geaendert(); zeichne(); }, { nurSymbol: true })))),
      h('div', { class: 'zeile', style: 'margin:6px 0 10px' }, knopf('plus', 'Regel', () => { f.regeln.push({ quelle: '', qmaske: '', ziel: '', zmaske: '', protokoll: '*', port: '', aktion: 'zulassen' }); geaendert(); zeichne(); }), h('label', { class: 'zeile', style: 'font-size:14px;font-weight:600' }, 'Alles andere', h('select', { style: 'width:auto', onchange: (e) => { f.standard = e.target.value; geaendert(); } }, ['verwerfen', 'zulassen'].map((v) => h('option', { selected: f.standard === v }, v))))), h('p', { class: 'hilfe' }, 'Es gilt die erste passende Regel von oben. Antworten auf zugelassene Verbindungen kommen immer durch.'));
  };
  zeichne();
}
export { APPS, DIENSTE };
