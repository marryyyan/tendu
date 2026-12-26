// Ruhige Klaviermusik, live erzeugt: langsamer Walzer mit gedämpftem Klang und Hall. Braucht keine Tondateien und läuft offline.
const CH = [[43, 59, 62, 66], [40, 59, 62, 67], [48, 60, 64, 67], [38, 57, 62, 66], [43, 59, 62, 69], [47, 59, 62, 66], [45, 60, 64, 67], [38, 60, 62, 66]]; // G, Em7, C, D, G9, Bm, Am7, D7
const SKALA = [71, 74, 76, 78, 79, 81, 83, 86], BEAT = .92, hz = (m) => 440 * 2 ** ((m - 69) / 12);
let ac, out, wet, wave, iv = 0, bar = 0, at = 0, mel = 3, vol = .5, low = 1, back = 0;
function setup(c) {
  if (ac === c) return; ac = c; out = c.createGain(); out.gain.value = 0; out.connect(c.destination);
  wet = c.createConvolver(); const n = c.sampleRate * 2.6, b = c.createBuffer(2, n, c.sampleRate);
  for (const ch of [0, 1]) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * (1 - i / n) ** 2.6; } }
  wet.buffer = b; const g = c.createGain(); g.gain.value = .5; wet.connect(g).connect(out);
  wave = c.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, .42, .2, .1, .05, .03, .015]));
}
function note(m, t, v, len) {
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), d = Math.min(5, len * (1.5 - (m - 60) * .018));
  o.setPeriodicWave(wave); o.frequency.value = hz(m); o.detune.value = Math.random() * 4 - 2;
  f.type = 'lowpass'; f.frequency.setValueAtTime(900 + v * 5200, t); f.frequency.exponentialRampToValueAtTime(420, t + d * .7);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .014); g.gain.exponentialRampToValueAtTime(v * .32, t + d * .3); g.gain.exponentialRampToValueAtTime(.0004, t + d);
  o.connect(f).connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + d + .05);
}
function takt() { // drei Schläge: Bass, dann zwei leise Akkorde, darüber eine sparsame Melodie
  const [bass, ...c] = CH[bar % CH.length], h = () => Math.random() * .022, B = BEAT;
  note(bass, at + h(), .15, 3.4); for (const b of [1, 2]) c.forEach((m, i) => note(m, at + b * B + i * .02 + h(), .045 + Math.random() * .012, 1.9));
  const ruhe = bar % 8 === 7;
  if (!ruhe) for (const b of [0, 1, 2]) if (b === 0 ? Math.random() < .85 : Math.random() < .34) {
    mel = Math.max(0, Math.min(SKALA.length - 1, mel + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
    let m = SKALA[mel]; if (b === 0) m = SKALA.reduce((a, s) => (c.some((x) => (s - x) % 12 === 0) && Math.abs(s - m) < Math.abs(a - m) ? s : a), 99); // Schwerpunkt auf einem Akkordton
    if (m === 99) m = SKALA[mel]; mel = SKALA.indexOf(m); note(m, at + b * B + h(), .1 + Math.random() * .03, 2.8);
  }
  bar++; at += 3 * B;
}
const set = (s = .5) => { if (!ac) return; const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(iv ? vol * 1.5 * low : 0, t, s / 3); };
export const musik = {
  get an() { return !!iv; },
  start(c, v) { if (!c) return; setup(c); vol = v; clearTimeout(back); low = 1; if (!iv) { at = Math.max(at, c.currentTime + .15); iv = setInterval(() => { if (at < ac.currentTime) at = ac.currentTime + .1; while (at < ac.currentTime + 1.6) takt(); }, 300); } set(1.6); },
  stop(s = .7) { if (!iv) return; clearInterval(iv); iv = 0; clearTimeout(back); set(s); },
  volume(v) { vol = v; set(.2); },
  leise(sek) { if (!iv) return; low = .28; set(.7); clearTimeout(back); back = setTimeout(() => { low = 1; set(1.8); }, sek * 1000); }, // für Wechsel und Ansagen
  get pegel() { return iv ? low : 0; },
};
