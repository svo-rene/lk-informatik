// Netzplan als SVG-Text zeichnen (Symbole selbst gezeichnet, nicht aus Filius).
import { esc } from '../../js/kern.js';
import { istRechner, vlanAn, nameVon } from './modell.js';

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
/** Enden eines Kabels. Mehrere Kabel zwischen denselben Geräten liegen nebeneinander. */
export function linie(p, c) { const a = ort(p, c.a[0]), b = ort(p, c.b[0]); if (!a || !b) return null; const l = p.kabel.filter((x) => (x.a[0] === a.id && x.b[0] === b.id) || (x.a[0] === b.id && x.b[0] === a.id)), v = (l.indexOf(c) - (l.length - 1) / 2) * 22, um = a.id > b.id ? -1 : 1, d = Math.hypot(b.x - a.x, b.y - a.y) || 1, x = (-(b.y - a.y) / d) * v * um, y = ((b.x - a.x) / d) * v * um; return [{ x: a.x + x, y: a.y + y }, { x: b.x + x, y: b.y + y }]; }
const VFARBE = ['#2a50d8', '#c4263f', '#1d7f43', '#a35a00', '#7a3fc4', '#00747e'];
/** Schild am Switch: Nummer des VLANs oder T für Trunk */
function schild(p, c, m, z) { const l = linie(p, c), [s, e] = m === c.a ? l : [l[1], l[0]], k = ort(p, m[0]), v = vlanAn(k, m[1]), d = Math.hypot(e.x - s.x, e.y - s.y) || 1, dx = (e.x - s.x) / d, dy = (e.y - s.y) / d, r = Math.min(d / 2, dy > 0.35 ? 80 : Math.min(66 / (Math.abs(dx) || 0.01), 34 / (Math.abs(dy) || 0.01))), t = v === 'trunk' ? 'Trunk' : String(v), w = t.length * 7.5 + 12, f = v === 'trunk' ? '#4a505a' : VFARBE[z.indexOf(v) % VFARBE.length]; return `<g transform="translate(${(s.x + dx * r).toFixed(1)} ${(s.y + dy * r).toFixed(1)})"><rect x="${-w / 2}" y="-10" width="${w}" height="20" rx="10" fill="${f}" stroke="var(--bg,#fff)" stroke-width="2"/><text y="4.500" text-anchor="middle" ${S} font-size="12.500" font-weight="600" fill="#fff">${t}</text></g>`.replaceAll('.500', '.5'); }
export function plan(p, { wahl = null, netz = null, ziehen = null, griffe = false, wartet = null, marke = [] } = {}) {
  const o = [];
  p.kabel.forEach((c, i) => { const l = linie(p, c); if (!l) return; const [a, b] = l; o.push(`<g data-c="${i}">${griffe ? `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="transparent" stroke-width="18"/>` : ''}<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${wahl === 'c' + i ? '#2a50d8' : 'light-dark(#5b6770,#8f9ba5)'}" stroke-width="${wahl === 'c' + i ? 5 : 3}"/></g>`); });
  const nummern = [...new Set(p.kabel.flatMap((c) => [c.a, c.b]).map(([id, n]) => { const k = ort(p, id); return k?.vlan ? vlanAn(k, n) : 0; }).filter((v) => v && v !== 'trunk'))].sort((a, b) => a - b);
  for (const k of p.knoten) {
    const g = netz?.geraet(k.id), ip = istRechner(k) ? (g ? g.nics[0].ip : k.dhcp ? 'DHCP' : k.nics[0].ip) : k.art === 'router' ? k.nics.map((c) => c.ip).filter(Boolean).join(' · ') : '', gew = wahl === k.id || wartet === k.id;
    const name = nameVon(k, istRechner(k) ? ip : ''), fund = marke.includes(k.id);
    o.push(`<g data-n="${esc(k.id)}" transform="translate(${k.x} ${k.y})" style="cursor:${netz ? 'pointer' : 'grab'}"><rect x="-46" y="-36" width="92" height="88" fill="transparent"/>${gew ? `<rect x="-50" y="-40" width="100" height="70" rx="9" fill="#2a50d822" stroke="#2a50d8" stroke-width="2.5"/>` : ''}${fund ? `<rect class="fund" x="-52" y="-42" width="104" height="112" rx="11" fill="#c4263f1a" stroke="#c4263f" stroke-width="3" stroke-dasharray="8 5"/>` : ''}${B[k.art]}<g text-anchor="middle" ${S} stroke="var(--bg,#fff)" stroke-width="4" paint-order="stroke" stroke-linejoin="round"><text y="45" font-size="15" font-weight="600" fill="var(--ink,#15181d)">${esc(name)}</text>${ip && ip !== name ? `<text y="61" font-size="13" fill="var(--ink2,#4a505a)">${esc(ip)}</text>` : ''}</g></g>`);
  }
  for (const c of p.kabel) for (const m of [c.a, c.b]) if (ort(p, m[0])?.vlan && linie(p, c)) o.push(schild(p, c, m, nummern));
  for (const k of p.knoten) if (wahl === k.id && griffe && !ziehen) o.push(`<g data-griff="${esc(k.id)}" style="cursor:crosshair"><title>Ziehen für ein Kabel</title><circle cx="${k.x + 50}" cy="${k.y - 40}" r="20" fill="transparent"/><circle cx="${k.x + 50}" cy="${k.y - 40}" r="11" fill="#2a50d8"/><path d="M${k.x + 45} ${k.y - 35}l9-9m-6 0h6v6" fill="none" stroke="#fff" stroke-width="2"/></g>`);
  o.push('<g class="pakete"></g>');
  if (ziehen) o.push(`<path d="M${ziehen[0]} ${ziehen[1]}L${ziehen[2]} ${ziehen[3]}" stroke="#2a50d8" stroke-width="3" stroke-dasharray="7 5" pointer-events="none"/>`);
  return o.join('');
}
export const paket = (x, y, protokoll, vlan) => { const f = FARBE[protokoll] ?? '#8a92a0'; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-13" y="-9" width="26" height="18" rx="2.5" fill="${f}" stroke="#fff" stroke-width="1.5"/><path d="M-12-7L0 3L12-7" fill="none" stroke="#fff" stroke-width="2"/>${vlan ? `<g transform="translate(0 -17)"><rect x="-14" y="-8" width="28" height="15" rx="3" fill="#15181d"/><text y="4" text-anchor="middle" ${S} font-size="11" font-weight="600" fill="#fff">${vlan}</text></g>` : ''}</g>`; };
export function kasten(p) { if (!p.knoten.length) return null; const x = p.knoten.map((k) => k.x), y = p.knoten.map((k) => k.y); return [Math.min(...x) - 70, Math.min(...y) - 50, Math.max(...x) + 70, Math.max(...y) + 70]; }
export function planBild(p) { const k = kasten(p); return k ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${k[0]} ${k[1]} ${k[2] - k[0]} ${k[3] - k[1]}" width="${k[2] - k[0]}" height="${k[3] - k[1]}" role="img" aria-label="Netzplan">${plan(p)}</svg>` : ''; }
