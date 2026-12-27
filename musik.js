// Klaviermusik, live erzeugt, in drei Stimmungen. Braucht keine Tondateien und läuft offline.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export const STILE = {
  walzer: { n: 'Walzer', beat: .92, zahl: 3, skala: [71, 74, 76, 78, 79, 81, 83, 86], hell: 900, ch: [[43, 59, 62, 66], [40, 59, 62, 67], [48, 60, 64, 67], [38, 57, 62, 66], [43, 59, 62, 69], [47, 59, 62, 66], [45, 60, 64, 67], [38, 60, 62, 66]] }, // G, Em7, C, D, G9, Bm, Am7, D7
  ruhig: { n: 'Sehr ruhig', beat: 1.12, zahl: 4, skala: [69, 72, 74, 76, 77, 81], hell: 560, ch: [[41, 57, 60, 64], [36, 55, 60, 64], [38, 57, 60, 65], [45, 57, 60, 64], [46, 58, 62, 65], [41, 57, 60, 65], [43, 58, 62, 65], [36, 58, 60, 64]] }, // F, C, Dm7, Am, B, F, Gm, C7
  flott: { n: 'Flotter', beat: .46, zahl: 4, skala: [74, 76, 78, 79, 81, 83, 86, 88], hell: 1500, ch: [[38, 62, 66, 69], [45, 61, 64, 69], [47, 62, 66, 71], [43, 62, 67, 71], [38, 62, 66, 69], [40, 59, 64, 67], [45, 61, 64, 67], [38, 62, 66, 69]] }, // D, A, Bm, G, D, Em, A7, D
};
let stil = STILE.walzer;
let ac, out, wet, wave, plan = [], n0 = 0, iv = 0, bar = 0, at = 0, mel = 3, vol = .5, low = 1, back = 0;
function setup(c) {
  if (ac === c) return; ac = c; out = c.createGain(); out.gain.value = 0; out.connect(c.destination);
  wet = c.createConvolver(); const n = c.sampleRate * 2.6, b = c.createBuffer(2, n, c.sampleRate);
  for (const ch of [0, 1]) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * (1 - i / n) ** 2.6; } }
  wet.buffer = b; const g = c.createGain(); g.gain.value = .5; wet.connect(g).connect(out);
  wave = c.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, .42, .2, .1, .05, .03, .015]));
}
function note(m, t, v, len, knapp = 0) {
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), d = knapp || Math.min(5, len * (1.5 - (m - 60) * .018));
  o.setPeriodicWave(wave); o.frequency.value = hz(m); o.detune.value = Math.random() * 4 - 2;
  f.type = 'lowpass'; f.frequency.setValueAtTime(stil.hell + v * 5200, t); f.frequency.exponentialRampToValueAtTime(420, t + d * .7);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .014); g.gain.exponentialRampToValueAtTime(v * .32, t + d * .3); g.gain.exponentialRampToValueAtTime(.0004, t + d);
  o.connect(f).connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + d + .05);
}
function melodie(b, c, wann, v, len, fest) { // sparsame Linie, Schwerpunkte liegen auf einem Akkordton
  const S = stil.skala; mel = Math.max(0, Math.min(S.length - 1, mel + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
  let m = S[mel]; if (fest) { const k = S.filter((s) => c.some((x) => (s - x) % 12 === 0)); if (k.length) m = k.reduce((a, s) => (Math.abs(s - m) < Math.abs(a - m) ? s : a)); } mel = S.indexOf(m); note(m, wann, v + Math.random() * .03, len);
}
function takt() {
  const [bass, ...c] = stil.ch[bar % 8], h = () => Math.random() * .022, B = stil.beat, ruhe = bar % 8 === 7;
  if (stil === STILE.ruhig) { // gebrochene Akkorde, viel Luft
    note(bass, at + h(), .14, 4); [c[0], c[1], c[2], c[1]].forEach((m, i) => note(m, at + (i + .5) * B + h(), .05 + Math.random() * .012, 3));
    if (!ruhe) for (const b of [0, 2]) if (Math.random() < (b ? .4 : .8)) melodie(b, c, at + b * B + h(), .085, 3.4, !b);
  } else if (stil === STILE.flott) { // leichter Zweier: Bass, Akkord, Bass, Akkord
    [0, 2].forEach((b) => note(bass + (b ? 7 : 0), at + b * B + h() * .5, .13, 0, .9)); [1, 3].forEach((b) => c.forEach((m, i) => note(m, at + b * B + i * .008 + h() * .4, .045, 0, .5)));
    if (!ruhe) for (const b of [0, 1, 2, 3]) if (Math.random() < [.95, .5, .8, .45][b]) melodie(b, c, at + b * B + h() * .5, .085, .8, !(b % 2));
  } else { // Walzer: Bass, dann zwei leise Akkorde
    note(bass, at + h(), .15, 3.4); for (const b of [1, 2]) c.forEach((m, i) => note(m, at + b * B + i * .02 + h(), .045 + Math.random() * .012, 1.9));
    if (!ruhe) for (const b of [0, 1, 2]) if (Math.random() < (b ? .34 : .85)) melodie(b, c, at + b * B + h(), .1, 2.8, !b);
  }
  const s = stil === STILE.ruhig ? 2 : stil.zahl; plan.push({ at, d: B * s, n: n0 }); if (plan.length > 8) plan.shift(); n0 += stil.zahl / s; // Schwünge fürs Auge: einer je Takt, bei sehr ruhiger Musik zwei
  bar++; at += stil.zahl * B;
}
const set = (s = .5) => { if (!ac) return; const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(iv ? vol * 1.5 * low : 0, t, s / 3); };
export const musik = {
  get an() { return !!iv; },
  stil(k) { const s = STILE[k] || STILE.walzer; if (s !== stil) { stil = s; bar = 0; mel = 3; } }, // gilt ab dem nächsten Takt
  start(c, v) { if (!c) return; setup(c); vol = v; clearTimeout(back); low = 1; if (!iv) { at = Math.max(at, c.currentTime + .15); iv = setInterval(() => { if (at < ac.currentTime) at = ac.currentTime + .1; while (at < ac.currentTime + 1.6) takt(); }, 300); } set(1.6); },
  stop(s = .7) { if (!iv) return; clearInterval(iv); iv = 0; clearTimeout(back); set(s); },
  volume(v) { vol = v; set(.2); },
  leise(sek) { if (!iv) return; low = .5; set(.5); clearTimeout(back); back = setTimeout(() => { low = 1; set(1); }, sek * 1000); }, // für Wechsel und Ansagen
  schlag() { // gerade hörbare Stelle in Schwüngen, z. B. 12,5 = mitten im Takt; null ohne Musik
    if (!iv || ac.state !== 'running') return null; const t = ac.currentTime - (ac.outputLatency || ac.baseLatency || 0); let p = null; for (const x of plan) if (x.at <= t) p = x; return p && t - p.at < p.d * 5 ? { n: p.n + (t - p.at) / p.d, d: p.d } : null;
  },
  get pegel() { return iv ? low : 0; },
};
