// Startanimation: Die Stange schießt herein, der Kopf hüpft darauf, die Buchstaben strecken sich, dann öffnet sich der Kreis zur App.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), html = document.getElementById('splash')?.outerHTML;
export const LEN = 2050; // ms bis zum Ausblenden
let ac = null;
const ctx = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch { /* kein Ton möglich */ } return ac; };
// Klang aus Synthese: Schwung, zwei Holztöne, vier gezupfte Töne, Schlussakkord. from = schon vergangene Sekunden
function chime(from = 0) {
  const c = ac, t0 = c.currentTime + .03 - from, out = c.createGain(), lp = c.createBiquadFilter(), dl = c.createDelay(1), fb = c.createGain();
  out.gain.value = .5; lp.type = 'lowpass'; lp.frequency.value = 5200; dl.delayTime.value = .19; fb.gain.value = .24;
  out.connect(lp).connect(c.destination); out.connect(dl); dl.connect(fb).connect(dl); fb.connect(lp);
  const note = (f, at, g, d, h = 4) => { // Marimba: Grundton plus schnell verklingender Oberton
    if (at < from) return; const t = t0 + at;
    for (const [m, k, e] of [[1, g, d], [h, g * .28, d * .22]]) { const o = c.createOscillator(), v = c.createGain(); o.frequency.value = f * m; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(k, t + .006); v.gain.exponentialRampToValueAtTime(.0008, t + e); o.connect(v).connect(out); o.start(t); o.stop(t + e + .05); }
  };
  if (from < .05) {
    const n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * .5, c.sampleRate), x = b.getChannelData(0), f = c.createBiquadFilter(), v = c.createGain(); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    n.buffer = b; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(350, t0); f.frequency.exponentialRampToValueAtTime(2600, t0 + .38); v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(.16, t0 + .26); v.gain.linearRampToValueAtTime(0, t0 + .46); n.connect(f).connect(v).connect(out); n.start(t0);
  }
  note(196, .6, .5, .35); note(293.7, 1, .3, .3);
  [392, 493.9, 587.3, 740].forEach((f, i) => note(f, .72 + i * .12, .24, .5));
  const e = Math.max(1.42, from); [[196, .3], [392, .26], [587.3, .22], [784, .2], [987.8, .13]].forEach(([f, g], i) => note(f, e + i * .035, g, 1.7, 3));
}
export function sound(on, tap) { // Safari erlaubt Ton erst nach einer Berührung: Dann klingt er ab dieser Berührung
  const s = document.getElementById('splash'); if (!on || !s || !ctx()) return;
  const t0 = performance.now(), go = () => { if (s.dataset.klang || ac.state !== 'running') return; s.dataset.klang = 1; chime(Math.max(0, tap ? 0 : (performance.now() - t0) / 1000)); };
  const touch = () => ac.resume().then(go).catch(() => {});
  if (tap) return void touch();
  go(); ac.addEventListener('statechange', go, { once: true }); s.addEventListener('pointerup', touch); s.addEventListener('touchend', touch);
}
export const accord = () => { if (ctx()) ac.resume().then(() => chime(1.4)).catch(() => {}); };
export function off(min) {
  const s = document.getElementById('splash'); if (!s) return Promise.resolve();
  return new Promise((r) => setTimeout(() => {
    const d = s.querySelector('.wh')?.getBoundingClientRect(); if (d) { s.style.setProperty('--x', `${d.x + d.width / 2}px`); s.style.setProperty('--y', `${d.y + d.height / 2}px`); }
    s.classList.add('off'); setTimeout(() => s.remove(), calm.matches ? 200 : 620); r();
  }, Math.max(0, min)));
}
export async function replay(on) { if (document.getElementById('splash')) return; if (on) ctx()?.resume().catch(() => {}); // Ton noch in der Berührung freischalten
  for (let i = 0; i < 20 && document.querySelector('dialog[open]'); i++) await new Promise((r) => setTimeout(r, 50));
  document.body.insertAdjacentHTML('afterbegin', html); sound(on, true); return off(LEN + 250); }
