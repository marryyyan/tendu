// Abzeichen als geprägte Medaillen: Rand, Email mit feinem Linienmuster, Tänzerin, Schild mit Zahl und Glanz. Jede Art hat ihre Form, jede Stufe ihr Material.
const N = (v) => v.toFixed(1);
const rund = (r, n = 180) => { let d = ''; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, q = r(a); d += `${i ? 'L' : 'M'}${N(100 + q * Math.sin(a))} ${N(100 - q * Math.cos(a))}`; } return `${d}Z`; };
const FORM = {
  siegel: rund((a) => 86 + 4 * Math.cos(18 * a), 360), // Trainings
  bluete: rund((a) => 82 + 8 * Math.cos(8 * a)), // Wochen und Stunden
  stern: rund((a) => 82 + 9 * Math.cos(5 * a)), // Programme
  sechs: rund((a) => { const s = Math.PI / 3, w = ((a % s) + s) % s - s / 2; return Math.min(92, 79 / Math.cos(w) + 3 - 5 * Math.abs(w / (s / 2)) ** 6); }), // Messen
  bogen: 'M100 10C146 10 178 44 178 90V146C178 176 158 190 128 190H72C42 190 22 176 22 146V90C22 44 54 10 100 10Z', // Wissen
};
// Form, Material, Zahl auf der Medaille
const ART = {
  eins: ['siegel', 'pop', '1'], drei: ['siegel', 'pop', '3'], zehn: ['siegel', 'silber', '10'], fuenfzig: ['siegel', 'holo', '50'],
  ziel: ['bluete', 'pop', ''], reihe: ['bluete', 'silber', '4'], stunden: ['bluete', 'silber', '5 h'],
  mess: ['sechs', 'pop', '0 cm'], cm5: ['sechs', 'holo', '5 cm'], quiz: ['bogen', 'silber', '6/6'], prog1: ['stern', 'pop', '7'], prog: ['stern', 'holo', ''],
};
// Gegenstände statt der Tänzerin, gerendert von tools/objekte.js
const OBJ = { eins: 'schuhe', ziel: 'krone', mess: 'massband', quiz: 'buch', zehn: 'tutu', reihe: 'flamme', stunden: 'sanduhr', fuenfzig: 'pokal' };
const skal = (k) => `transform="translate(100 100) scale(${k}) translate(-100 -100)"`;
export function abz(id, bild, { on, anteil = 0, gross = false } = {}) {
  if (OBJ[id]) bild = `abz/${OBJ[id]}.webp`;
  const o = OBJ[id] ? ' obj' : '', [f, m, z] = ART[id], d = FORM[f], b = 34 + z.length * 14, u = `abz-${id}${gross ? '-g' : ''}`;
  if (!on) return `<span class="abz zu${o}${gross ? ' gross' : ''}" aria-hidden="true"><svg viewBox="0 0 200 200"><path class="feld" d="${d}"/><path class="bahn" d="${d}" ${skal(.94)}/>${anteil > 0 ? `<path class="weit" d="${d}" pathLength="100" stroke-dasharray="${Math.max(3, anteil * 100)} 200" ${skal(.94)}/>` : ''}</svg><img src="${bild}" alt="" loading="lazy"></span>`;
  const muster = [.84, .74, .64, .54, .44, .34].map((k, i) => `<path d="${d}" transform="translate(100 100) rotate(${f === 'bogen' ? 0 : i * 5}) scale(${k}) translate(-100 -100)"/>`).join('');
  return `<span class="abz ${m}${o}${gross ? ' gross' : ''}" aria-hidden="true"><svg viewBox="0 0 200 200"><defs><linearGradient id="${u}-r" x1="0" y1="0" x2="1" y2="1">${[0, 1, 2, 3, 4].map((i) => `<stop class="r${i}" offset="${i * 25}%"/>`).join('')}</linearGradient>${m === 'holo'
    ? `<linearGradient id="${u}-e" x1="0" y1=".1" x2="1" y2=".9">${[0, 1, 2, 3, 4].map((i) => `<stop class="e${i}" offset="${i * 25}%"/>`).join('')}</linearGradient>` : `<radialGradient id="${u}-e" cx=".5" cy=".46" r=".56">${[0, 1, 2].map((i) => `<stop class="e${i}" offset="${[0, 52, 100][i]}%"/>`).join('')}</radialGradient>`}</defs>
  <path d="${d}" fill="url(#${u}-r)"/><path class="kante" d="${d}" fill="url(#${u}-e)" ${skal(.89)}/><g class="linien">${muster}</g></svg>
  <img src="${bild}" alt="" loading="lazy"><svg class="oben" viewBox="0 0 200 200"><defs><clipPath id="${u}-c"><path d="${d}"/></clipPath><linearGradient id="${u}-g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g clip-path="url(#${u}-c)"><rect class="glanz" x="-70" y="-40" width="70" height="280" fill="url(#${u}-g)"/></g>${z ? `<g class="schild"><rect x="${100 - b / 2}" y="160" width="${b}" height="36" rx="18" fill="url(#${u}-r)"/><rect x="${103 - b / 2}" y="163" width="${b - 6}" height="30" rx="15"/><text x="100" y="186">${z}</text></g>` : ''}</svg></span>`;
}
// Das große Abzeichen neigt sich mit dem Finger, der Glanz wandert mit
export function neigen() {
  let el = null; const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const setz = (x, y) => { el.style.setProperty('--ry', `${x * 32}deg`); el.style.setProperty('--rx', `${-y * 26}deg`); el.style.setProperty('--gl', `${(x + 1) * 135}px`); };
  const los = () => { if (!el) return; el.classList.remove('fasst'); ['--rx', '--ry', '--gl'].forEach((k) => el.style.removeProperty(k)); el = null; };
  const zieh = (e) => { if (!el?.isConnected) return los(); const r = el.parentElement.getBoundingClientRect(), k = (v) => Math.max(-1, Math.min(1, v)); setz(k((e.clientX - r.left - r.width / 2) / 110), k((e.clientY - r.top - r.height / 2) / 110)); };
  document.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('.abz.gross:not(.zu)'); if (!b || ruhig.matches) return; el = b; b.classList.add('fasst'); zieh(e); });
  document.addEventListener('pointermove', (e) => { if (el) zieh(e); }); document.addEventListener('pointerup', los); document.addEventListener('pointercancel', los);
}
