// Illustrationen der Startseite und die kleinen Zeichen in den Listen.
const svg = (vb, s) => `<svg class="szene" viewBox="${vb}" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">${s}</svg>`;
const T = 'font-family="PlexMono,monospace" font-weight="600"';

function automaten() {
  const i = '#1d1600', z = (x, y, n, end, akt) => `<circle cx="${x}" cy="${y}" r="46" fill="${akt ? i : '#fff'}" stroke="${i}" stroke-width="5"/>${end ? `<circle cx="${x}" cy="${y}" r="36" fill="none" stroke="${akt ? '#ffc629' : i}" stroke-width="4"/>` : ''}<text x="${x}" y="${y + 10}" text-anchor="middle" font-size="30" ${T} fill="${akt ? '#ffc629' : i}">${n}</text>`;
  const p = (d) => `<path d="${d}" fill="none" stroke="${i}" stroke-width="5" marker-end="url(#ka)"/>`, t = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="28" ${T} fill="${i}">${s}</text>`;
  const band = [...'abba'].map((c, k) => `<rect x="${182 + k * 62}" y="304" width="62" height="62" fill="${k === 3 ? i : '#fff'}" stroke="${i}" stroke-width="5"/><text x="${213 + k * 62}" y="345" text-anchor="middle" font-size="30" ${T} fill="${k === 3 ? '#ffc629' : i}">${c}</text>`).join('');
  return svg('0 0 640 400', `<defs><marker id="ka" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4.4" markerHeight="4.4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${i}"/></marker></defs>
  <circle cx="520" cy="90" r="250" fill="#ffd866"/><circle cx="70" cy="410" r="160" fill="#f5b400"/>
  ${p('M20 200H66')}${p('M158 176C205 140 235 140 282 174')}${p('M284 226C240 262 200 262 160 226')}${p('M372 176C420 140 450 140 500 174')}${p('M88 164C60 92 168 92 142 160')}${p('M522 160C500 80 600 80 574 156')}
  ${z(115, 200, 'q0')}${z(328, 200, 'q1')}${z(546, 200, 'q2', true, true)}${t(220, 134, 'a')}${t(222, 284, 'b')}${t(438, 134, 'b')}${t(116, 92, 'b')}${t(548, 82, 'a, b')}${band}`);
}
function netz() {
  const c = '#bff3ee', d = '#063b3e';
  const pc = (x, y, f) => `<g transform="translate(${x} ${y})"><rect x="-44" y="-36" width="88" height="60" rx="6" fill="#fff"/><rect x="-37" y="-29" width="74" height="46" rx="2" fill="${f}"/><path d="M-8 24h16l5 14h-26z" fill="#fff"/><rect x="-26" y="36" width="52" height="7" rx="3" fill="#fff"/></g>`;
  const nb = (x, y, f) => `<g transform="translate(${x} ${y})"><rect x="-38" y="-32" width="76" height="50" rx="5" fill="#fff"/><rect x="-32" y="-26" width="64" height="38" fill="${f}"/><path d="M-50 20H50L42 32H-42z" fill="#fff"/></g>`;
  const post = (x, y, w) => `<g transform="translate(${x} ${y}) rotate(${w})"><rect x="-25" y="-17" width="50" height="34" rx="3" fill="#ffc629"/><path d="M-25-15L0 5L25-15" fill="none" stroke="${d}" stroke-width="4"/></g>`;
  const kabel = [[100, 90, 230, 200], [90, 300, 230, 200], [230, 200, 380, 200], [380, 200, 530, 110], [380, 200, 535, 300]].map(([a, b, e, f]) => `<path d="M${a} ${b}L${e} ${f}" stroke="${c}" stroke-width="6"/>`).join('');
  return svg('0 0 640 400', `<path d="M330-20H660V420H250z" fill="#0e6d71"/>${kabel}
  <g transform="translate(230 200)"><rect x="-58" y="-24" width="116" height="48" rx="8" fill="${c}"/>${[-40, -18, 4, 26].map((x) => `<rect x="${x}" y="-6" width="15" height="13" fill="${d}"/>`).join('')}</g>
  <g transform="translate(380 200)"><ellipse cy="12" rx="54" ry="24" fill="#7fd6cf"/><path d="M-54-8v20h108v-20z" fill="#7fd6cf"/><ellipse cy="-8" rx="54" ry="24" fill="#fff"/><path d="M-26-8h52M0-20v24M-26-8l9-5M-26-8l9 5M26-8l-9-5M26-8l-9 5" stroke="${d}" stroke-width="4" fill="none"/></g>
  ${pc(100, 86, '#f0532d')}${nb(92, 304, '#ffc629')}
  <g transform="translate(540 106)"><rect x="-36" y="-56" width="72" height="112" rx="6" fill="#fff"/>${[-42, -16, 10].map((y, k) => `<rect x="-27" y="${y}" width="54" height="18" rx="3" fill="${d}"/><circle cx="17" cy="${y + 9}" r="4" fill="${k ? '#7fe0a0' : '#ffc629'}"/>`).join('')}</g>
  ${pc(545, 304, '#7fe0a0')}${post(306, 176, 0)}${post(462, 238, 32)}`);
}
function python() {
  const blatt = Array.from({ length: 12 }, (_, k) => `<rect x="0" y="0" width="74" height="74" transform="rotate(${k * 30})" fill="none" stroke="${['#ffc629', '#ffffff', '#ff8a66'][k % 3]}" stroke-width="4"/>`).join('');
  const z = [['for', ' i ', 'in', ' range(12):'], ['    quadrat(80)'], ['    right(30)']];
  return svg('0 0 640 400', `<circle cx="120" cy="60" r="230" fill="#365ce8"/><g transform="translate(50 62)"><rect width="370" height="236" rx="12" fill="#101b45"/><path d="M0 12a12 12 0 0 1 12-12h346a12 12 0 0 1 12 12v26H0z" fill="#fff"/><path d="M20 11l15 8.5-15 8.5z" fill="#f0532d"/><rect x="50" y="12" width="15" height="15" fill="#2a50d8"/>
  <text x="20" y="84" font-size="23" ${T} fill="#fff" xml:space="preserve"><tspan fill="#ffc629">from</tspan> turtle <tspan fill="#ffc629">import</tspan> *</text>
  ${z.map((t, k) => `<text x="20" y="${128 + k * 38}" font-size="23" ${T} fill="#fff" xml:space="preserve">${t.length > 1 ? `<tspan fill="#ffc629">for</tspan> i <tspan fill="#ffc629">in</tspan> range(12):` : t[0]}</text>`).join('')}</g>
  <g transform="translate(486 222)"><circle r="142" fill="#1c3aa8"/>${blatt}<g transform="rotate(15) translate(0 -112)"><ellipse rx="15" ry="19" fill="#7fe0a0"/><circle cy="-24" r="8" fill="#7fe0a0"/><circle cx="-15" cy="-11" r="5" fill="#7fe0a0"/><circle cx="15" cy="-11" r="5" fill="#7fe0a0"/><circle cx="-14" cy="13" r="5" fill="#7fe0a0"/><circle cx="14" cy="13" r="5" fill="#7fe0a0"/></g></g>`);
}
function logik() {
  const an = '#ffe27a', aus = '#7a1c06', w = (d, a) => `<path d="${d}" fill="none" stroke="${a ? an : aus}" stroke-width="7" stroke-linejoin="round"/>`;
  const g = (x, y, s, n) => `<rect x="${x}" y="${y}" width="84" height="104" rx="4" fill="#fff"/><text x="${x + 42}" y="${y + 40}" text-anchor="middle" font-size="31" ${T} fill="#3a0d02">${s}</text>${n ? `<circle cx="${x + 95}" cy="${y + 52}" r="9" fill="#fff"/>` : ''}`;
  const s = (y, a) => `<rect x="30" y="${y}" width="76" height="42" rx="21" fill="${a ? an : aus}"/><circle cx="${a ? 85 : 51}" cy="${y + 21}" r="15" fill="#fff"/>`;
  return svg('0 0 640 400', `<path d="M400-20H660V420H470z" fill="#ec5a34"/><g transform="translate(-6 10) scale(.95)">${w('M106 91H230', 1)}${w('M106 171H170V150H230', 1)}${w('M106 301H230', 0)}${w('M170 171V262H230', 1)}${w('M314 120H360V176H410', 1)}${w('M330 280H360V226H410', 1)}${w('M494 200H560', 1)}
  <circle cx="170" cy="171" r="9" fill="${an}"/>${s(70, 1)}${s(150, 1)}${s(280, 0)}${g(230, 68, '&amp;')}${g(230, 228, '&amp;', 1)}${g(410, 148, '≥1')}
  <g transform="translate(574 200)">${Array.from({ length: 12 }, (_, k) => `<path d="M0-58V-78" stroke="${an}" stroke-width="7" stroke-linecap="round" transform="rotate(${k * 30})"/>`).join('')}<circle r="44" fill="${an}"/><circle r="44" fill="none" stroke="#fff" stroke-width="6"/></g></g>`);
}
function daten() {
  const zeile = (x, y, b, l, hell) => `<text x="${x + 14}" y="${y}" font-size="20" ${T} fill="${hell ? '#5b1f4d' : '#2b1026'}"${hell ? ' font-weight="600"' : ''}>${l}</text>`;
  const tab = (x, y, b, titel, l, marke) => `<g><rect x="${x}" y="${y}" width="${b}" height="${46 + l.length * 36}" rx="6" fill="#fff"/><path d="M${x} ${y + 6}a6 6 0 0 1 6-6h${b - 12}a6 6 0 0 1 6 6v34h${-b}z" fill="#ffc629"/><text x="${x + 14}" y="${y + 27}" font-size="20" font-weight="700" ${T} fill="#2b1026">${titel}</text>${l.map((t, i) => `${i === marke ? `<rect x="${x}" y="${y + 44 + i * 36}" width="${b}" height="34" fill="#f6dcef"/>` : ''}${zeile(x, y + 68 + i * 36, b, t, i === marke)}`).join('')}</g>`;
  return svg('0 0 640 400', `<circle cx="470" cy="300" r="250" fill="#722a61"/><path d="M262 144C330 144 300 248 372 248M262 180C340 180 300 284 372 284" fill="none" stroke="#ff9ad6" stroke-width="6"/>${tab(52, 60, 210, 'Kursnote', ['note', '↑s_id', '↑k_id'], 1)}${tab(372, 168, 220, 'Schüler', ['name', 's_id', 'vorname'], 1)}<g transform="translate(70 276)"><rect width="270" height="66" rx="8" fill="#2b1026"/><text x="16" y="28" font-size="18" ${T} fill="#fff"><tspan fill="#ffc629">SELECT</tspan> AVG(note)</text><text x="16" y="52" font-size="18" ${T} fill="#fff"><tspan fill="#ffc629">FROM</tspan> Kursnote;</text></g>`);
}
function diagramme() {
  const i = '#0c3521', w = '#fff', li = (d) => `<path d="${d}" fill="none" stroke="${w}" stroke-width="6" stroke-linejoin="round"/>`, t = (x, y, s, g = 26, f = i, u = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${g}" ${T} fill="${f}"${u}>${s}</text>`;
  return svg('0 0 640 400', `<circle cx="560" cy="330" r="240" fill="#2b8f5d"/><g transform="translate(46 22) scale(.92)">${li('M196 110H424M118 110V44M500 136V262')}
  <rect x="40" y="74" width="156" height="72" fill="${w}"/>${t(118, 119, 'Gericht')}<path d="M310 58L392 110L310 162L228 110z" fill="#ffc629"/>${t(310, 118, 'enthält', 22)}<rect x="424" y="74" width="156" height="72" fill="${w}"/>${t(502, 119, 'Zutat')}${t(212, 98, 'n', 26, w)}${t(408, 98, 'm', 26, w)}
  <ellipse cx="118" cy="30" rx="66" ry="24" fill="#bfe8d0"/>${t(118, 37, 'Nr', 22, i, ' text-decoration="underline"')}
  <rect x="404" y="262" width="192" height="112" fill="${w}"/><path d="M404 262h192v36h-192z" fill="#bfe8d0"/><path d="M404 298h192M404 336h192" stroke="${i}" stroke-width="4"/><rect x="404" y="262" width="192" height="112" fill="none" stroke="${i}" stroke-width="5"/>${t(500, 288, 'Zutat', 22)}${t(500, 324, 'name', 20)}${t(500, 362, 'kochen()', 20)}
  <g stroke="${i}" stroke-width="5"><rect x="70" y="214" width="258" height="160" fill="${w}"/><path d="M70 214h258L200 280z" fill="#ffc629"/><path d="M70 214V280H328V214M200 280v94M70 326h258" fill="none"/></g>${t(200, 240, 'x &gt; 0', 20)}${t(135, 311, 'x ← 1', 20)}${t(264, 311, 'x ← 2', 20)}</g>`);
}
function bloecke() {
  const i = '#380b20', bl = (x, y, b, f, s, h = 44) => `<path d="M${x} ${y + 8}a8 8 0 0 1 8-8h14l6 8h20l6-8h${b - 62}a8 8 0 0 1 8 8v${h - 16}a8 8 0 0 1-8 8H${x + 54}l-6 8h-20l-6-8h-14a8 8 0 0 1-8-8z" fill="${f}"/><text x="${x + 20}" y="${y + h / 2 + 8}" font-size="22" ${T} fill="#fff">${s}</text>`, feld = (x, y, s) => `<rect x="${x}" y="${y}" width="44" height="28" rx="14" fill="#fff"/><text x="${x + 22}" y="${y + 21}" text-anchor="middle" font-size="20" ${T} fill="${i}">${s}</text>`;
  return svg('0 0 640 400', `<circle cx="500" cy="120" r="230" fill="#ffb3cf"/><circle cx="90" cy="400" r="150" fill="#ff78a8"/>
  <path d="M60 116h26v160h-26z" fill="#a34f00"/>${bl(60, 72, 330, '#b85c00', 'wiederhole')}${feld(212, 80, '4')}<text x="268" y="102" font-size="22" ${T} fill="#fff">mal</text>${bl(86, 120, 250, '#2a5fc4', 'gehe vor')}${bl(86, 168, 290, '#2a5fc4', 'drehe dich')}<path d="M86 216h236v16h-236z" fill="none"/>${bl(60, 222, 236, '#b85c00', '', 34)}${bl(60, 260, 290, '#46505f', 'sage Fertig!')}
  <g transform="translate(486 236)"><path d="M-84-84H84V84H-84z" fill="#fff"/><path d="M-84-28H84M-84 28H84M-28-84V84M28-84V84" stroke="#ffc9dc" stroke-width="4"/><g transform="translate(-56 56)"><circle cx="-7" cy="3" r="11" fill="#c81e3a"/><circle cx="8" cy="0" r="11" fill="#e0304c"/></g><g transform="translate(56 -56)"><path d="M-6 10h12v14h-12z" fill="#7a4a22"/><circle r="23" cy="-5" fill="#1f7a3d"/></g><g transform="scale(2.1)"><circle cx="11" r="7" fill="${i}"/><ellipse cx="-2" rx="14" ry="12" fill="#e2382a"/><path d="M-16 0H11" stroke="${i}" stroke-width="2"/><circle cx="-8" cy="-6" r="2.600" fill="${i}"/><circle cx="-8" cy="6" r="2.600" fill="${i}"/><circle cx="1" cy="-6" r="2.400" fill="${i}"/><circle cx="1" cy="6" r="2.400" fill="${i}"/></g></g>`);
}
export const szene = { automaten, netz, python, logik, daten, diagramme, bloecke };
const Z = {
  automaten: '<circle cx="9" cy="16" r="5.5"/><circle cx="23" cy="16" r="5.5"/><circle cx="23" cy="16" r="2.5"/><path d="M11 10.5C14 6 18 6 21 10"/>',
  netz: '<rect x="4" y="5" width="9" height="7"/><rect x="19" y="5" width="9" height="7"/><rect x="11.5" y="20" width="9" height="7"/><path d="M8.5 12v4h15v-4M16 16v4"/>',
  python: '<path d="M11 9l-7 7 7 7M21 9l7 7-7 7M18 6l-4 20"/>',
  logik: '<path d="M4 11h7M4 21h7M22 16h6"/><rect x="11" y="6" width="11" height="20"/><path d="M14.5 13h4"/>',
  diagramme: '<rect x="3" y="5" width="10" height="7"/><path d="M16 21l6-5 6 5-6 5zM13 8.5h9V16M8 12v9h8"/>',
  daten: '<ellipse cx="16" cy="8" rx="10" ry="4"/><path d="M6 8v16c0 2.2 4.5 4 10 4s10-1.8 10-4V8M6 16c0 2.2 4.5 4 10 4s10-1.8 10-4"/>',
  bloecke: '<path d="M4 7h4l2 2h4l2-2h8v7H4zM9 14h19v6H9zM4 14v13h16v-7"/>',
};
export const zeichen = (app) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Z[app]}</svg>`;
