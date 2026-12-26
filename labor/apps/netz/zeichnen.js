// Netzplan als SVG-Text zeichnen (Symbole selbst gezeichnet, nicht aus Filius).
import { esc } from '../../js/kern.js';
import { istRechner } from './modell.js';

const S = 'font-family="IBM Plex Sans, Plex, sans-serif"', D = '#0b3f42', W = 'light-dark(#fff,#dfe6e8)', R = 'light-dark(#0b3f42,#7fb9bb)';
export const FARBE = { ARP: '#ffc629', ICMP: '#3aa655', TCP: '#8a92a0', DNS: '#8b5cf6', DHCP: '#f0532d', HTTP: '#2a50d8', SMTP: '#d1397f', POP3: '#d1397f', UDP: '#8a92a0' };
const B = {
  rechner: `<rect x="-32" y="-29" width="64" height="44" rx="5" fill="${W}" stroke="${R}" stroke-width="2.500"/><rect x="-26" y="-23" width="52" height="32" rx="2" fill="#2f9ea3"/><path d="M-20-17h16M-20-11h24M-20-5h12" stroke="#d9f5f3" stroke-width="2.500"/><path d="M-6 15h12l4 9h-20z" fill="${W}" stroke="${R}" stroke-width="2.500" stroke-linejoin="round"/>`,
  notebook: `<rect x="-27" y="-24" width="54" height="37" rx="4" fill="${W}" stroke="${R}" stroke-width="2.500"/><rect x="-21" y="-18" width="42" height="26" fill="#ffc629"/><path d="M-37 14H37L31 23H-31z" fill="${W}" stroke="${R}" stroke-width="2.500" stroke-linejoin="round"/>`,
  switch: `<rect x="-42" y="-15" width="84" height="30" rx="5" fill="${D}" stroke="${R}" stroke-width="2.500"/>${[-32, -19, -6, 7].map((x) => `<rect x="${x}" y="-5" width="10" height="9" fill="#bff3ee"/>`).join('')}<circle cx="28" cy="0" r="4" fill="#7fe0a0"/>`,
  router: `<path d="M-36-8v18a36 14 0 0 0 72 0v-18z" fill="#2f9ea3" stroke="${R}" stroke-width="2.500"/><ellipse cy="-8" rx="36" ry="14" fill="${W}" stroke="${R}" stroke-width="2.500"/><path d="M-19-8h38M0-16v16M-19-8l6-3M-19-8l6 3M19-8l-6-3M19-8l-6 3" fill="none" stroke="${D}" stroke-width="2.500"/>`,
};
for (const k of Object.keys(B)) B[k] = B[k].replaceAll('.500', '.5');
export const symbol = (art) => `<svg viewBox="-46 -34 92 66" aria-hidden="true">${art === 'kabel' ? `<path d="M-34 16C-10 16 10-16 34-16" fill="none" stroke="${R}" stroke-width="4"/><rect x="-44" y="8" width="16" height="16" rx="3" fill="#2f9ea3"/><rect x="28" y="-24" width="16" height="16" rx="3" fill="#2f9ea3"/>` : B[art]}</svg>`;

export const ort = (plan, id) => plan.knoten.find((k) => k.id === id);
export function plan(p, { wahl = null, netz = null, ziehen = null, griffe = false, wartet = null } = {}) {
  const o = [];
  p.kabel.forEach((c, i) => { const a = ort(p, c.a[0]), b = ort(p, c.b[0]); if (!a || !b) return; o.push(`<g data-c="${i}">${griffe ? `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="transparent" stroke-width="18"/>` : ''}<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${wahl === 'c' + i ? '#2a50d8' : 'light-dark(#5b6770,#8f9ba5)'}" stroke-width="${wahl === 'c' + i ? 5 : 3}"/></g>`); });
  o.push('<g class="pakete"></g>');
  for (const k of p.knoten) {
    const g = netz?.geraet(k.id), ip = istRechner(k) ? (g ? g.nics[0].ip : k.dhcp ? 'DHCP' : k.nics[0].ip) : k.art === 'router' ? k.nics.map((c) => c.ip).join(' · ') : '', gew = wahl === k.id || wartet === k.id;
    o.push(`<g data-n="${esc(k.id)}" transform="translate(${k.x} ${k.y})" style="cursor:${netz ? 'pointer' : 'grab'}"><rect x="-46" y="-36" width="92" height="88" fill="transparent"/>${gew ? `<rect x="-50" y="-40" width="100" height="70" rx="9" fill="#2a50d822" stroke="#2a50d8" stroke-width="2.5"/>` : ''}${B[k.art]}<g text-anchor="middle" ${S} stroke="var(--bg,#fff)" stroke-width="4" paint-order="stroke" stroke-linejoin="round"><text y="45" font-size="15" font-weight="600" fill="var(--ink,#15181d)">${esc(k.name)}</text>${ip ? `<text y="61" font-size="13" fill="var(--ink2,#4a505a)">${esc(ip)}</text>` : ''}</g></g>`);
    if (wahl === k.id && griffe && !ziehen) o.push(`<g data-griff="${esc(k.id)}" style="cursor:crosshair"><title>Ziehen für ein Kabel</title><circle cx="${k.x + 50}" cy="${k.y - 40}" r="20" fill="transparent"/><circle cx="${k.x + 50}" cy="${k.y - 40}" r="11" fill="#2a50d8"/><path d="M${k.x + 45} ${k.y - 35}l9-9m-6 0h6v6" fill="none" stroke="#fff" stroke-width="2"/></g>`);
  }
  if (ziehen) o.push(`<path d="M${ziehen[0]} ${ziehen[1]}L${ziehen[2]} ${ziehen[3]}" stroke="#2a50d8" stroke-width="3" stroke-dasharray="7 5" pointer-events="none"/>`);
  return o.join('');
}
export const paket = (x, y, protokoll) => { const f = FARBE[protokoll] ?? '#8a92a0'; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-13" y="-9" width="26" height="18" rx="2.5" fill="${f}" stroke="#fff" stroke-width="1.5"/><path d="M-12-7L0 3L12-7" fill="none" stroke="#fff" stroke-width="2"/></g>`; };
export function kasten(p) { if (!p.knoten.length) return null; const x = p.knoten.map((k) => k.x), y = p.knoten.map((k) => k.y); return [Math.min(...x) - 70, Math.min(...y) - 50, Math.max(...x) + 70, Math.max(...y) + 70]; }
export function planBild(p) { const k = kasten(p); return k ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${k[0]} ${k[1]} ${k[2] - k[0]} ${k[3] - k[1]}" width="${k[2] - k[0]}" height="${k[3] - k[1]}" role="img" aria-label="Netzplan">${plan(p)}</svg>` : ''; }
