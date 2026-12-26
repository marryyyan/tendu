// Monatsrückblick als Bild (Canvas), zum Sichern oder Teilen
import { list } from './store.js';
import { MESS, ERF } from './seiten.js';
import { THEMES, mark } from './logo.js';
const mon = (y, m) => [+new Date(y, m, 1), +new Date(y, m + 1, 1)];
export function monat(y, m) {
  const [a, b] = mon(y, m), im = (x) => x.t >= a && x.t < b, l = list('log').filter(im), tage = {};
  l.forEach((x) => { const d = new Date(x.t).getDate(); tage[d] = (tage[d] || 0) + x.s / 60; });
  const cm = Object.keys(MESS).map((k) => { const w = list('mess').filter((x) => x.m === k && x.t < b).sort((p, q) => p.t - q.t), i = w.filter(im); if (!i.length) return null; const vor = w.filter((x) => x.t < a).at(-1) || i[0]; return { n: MESS[k].n, d: vor.v - i.at(-1).v, v: i.at(-1).v }; }).filter(Boolean);
  const erf = list('erfolg').filter(im).map((x) => ERF.find((e) => `erfolg-${e[0]}` === x.id)).filter(Boolean);
  return { y, m, name: new Date(y, m, 1).toLocaleDateString('de-DE', { month: 'long' }), n: l.length, min: Math.round(l.reduce((s, x) => s + x.s, 0) / 60), tage, aktiv: Object.keys(tage).length, cm, erf };
}
export const text = (r) => `${r.name} ${r.y}: ${r.min} Minuten, ${r.n} ${r.n === 1 ? 'Training' : 'Trainings'} an ${r.aktiv} ${r.aktiv === 1 ? 'Tag' : 'Tagen'}.${r.cm.filter((c) => c.d > 0).map((c) => ` ${c.n}: ${c.d} Zentimeter beweglicher.`).join('')}${r.erf.length ? ` Meilensteine: ${r.erf.map((e) => e[1]).join(', ')}.` : ''}`;
const lade = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
export async function karte(r, farbe, held) {
  const [, , bg, fg, pop] = THEMES[farbe], W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  await Promise.all(['500 60px Unbounded', '600 34px Figtree', '400 34px Figtree'].map((f) => document.fonts.load(f).catch(() => {})));
  const [img, logo] = await Promise.all([lade(held), lade(`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="132" height="106" viewBox="-370 -960 1320 1060">${mark(fg, pop)}</svg>`)}`)]);
  const T = (t, px, py, f, col = fg, al = 'left', max) => { x.font = f; x.fillStyle = col; x.textAlign = al; x.fillText(t, px, py, max); }, box = (a, b, w, h, q, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(a, b, w, h, q); x.fill(); };
  x.fillStyle = bg; x.fillRect(0, 0, W, H); if (img) x.drawImage(img, 452, 60, 640, 640);
  T(r.name, 72, 150, '500 68px Unbounded'); T(String(r.y), 72, 205, '400 38px Figtree');
  T(String(r.min), 66, 400, `500 ${r.min > 999 ? 118 : 150}px Unbounded`); T(r.min === 1 ? 'Minute gedehnt' : 'Minuten gedehnt', 72, 455, '600 38px Figtree');
  T(`${r.n} ${r.n === 1 ? 'Training' : 'Trainings'}`, 72, 545, '600 38px Figtree'); T(`an ${r.aktiv} ${r.aktiv === 1 ? 'Tag' : 'Tagen'}`, 72, 592, '400 34px Figtree');
  box(48, 700, W - 96, 530, 44, '#ffffff');
  // Kalender
  const n = new Date(r.y, r.m + 1, 0).getDate(), s = (new Date(r.y, r.m, 1).getDay() + 6) % 7, g = 66, X0 = 122, Y0 = 822;
  ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach((d, i) => T(d, X0 + i * g, 768, '600 24px Figtree', fg, 'center'));
  for (let d = 1; d <= n; d++) { const i = s + d - 1, px = X0 + i % 7 * g, py = Y0 + Math.floor(i / 7) * 72; x.beginPath(); x.arc(px, py, 27, 0, 7); x.fillStyle = r.tage[d] ? fg : bg; x.globalAlpha = r.tage[d] ? 1 : .55; x.fill(); x.globalAlpha = 1; T(String(d), px, py + 9, '600 25px Figtree', r.tage[d] ? '#fff' : fg, 'center'); }
  // Rechte Spalte: Zentimeter und Meilensteine
  const R = 610, z = []; r.cm.filter((k) => k.d > 0).slice(0, 2).forEach((k) => z.push([`${k.d} cm beweglicher`, k.n])); r.erf.slice(0, 4 - z.length).forEach((e) => z.push([e[1], 'Meilenstein']));
  if (!z.length) z.push(r.n ? ['Schön, dass du', 'dranbleibst'] : ['Ein ruhiger Monat', 'Der nächste wartet schon']);
  z.forEach(([a, b], i) => { const y = 790 + i * 112; T(a, R + 20, y, '600 36px Figtree', fg, 'left', 380); T(b, R + 20, y + 42, '400 30px Figtree', fg, 'left', 380); });
  if (logo) x.drawImage(logo, 60, 1250, 88, 71); T('Tendu', 160, 1310, '500 34px Unbounded');
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('bild'))), 'image/png'));
}
