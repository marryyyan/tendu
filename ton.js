// Gemeinsamer Tonausgang. iOS behandelt Web-Ton wie einen Klingelton und schaltet ihn mit dem Stummschalter ab.
// Als „Wiedergabe“ angemeldet, klingt er wie in einer Musik-App immer.
let c = null, stille = null, t = 0;
export const ctx = () => { try { c ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { /* kein Ton möglich */ } return c; };
export function laut(an) { // an: unabhängig vom Stummschalter. aus: Musik aus anderen Apps darf weiterlaufen
  try {
    if (navigator.audioSession) { const art = an ? 'playback' : 'auto'; if (navigator.audioSession.type !== art) navigator.audioSession.type = art; return; }
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return;
    if (!an) return void stille?.pause();
    if (!stille) { // älteres iOS: eine lautlose Tonspur schaltet auf Wiedergabe um
      const n = 8000, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer), s = (o, x) => [...x].forEach((z, i) => d.setUint8(o + i, z.charCodeAt(0)));
      s(0, 'RIFF'); d.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); s(36, 'data'); d.setUint32(40, n, true);
      stille = document.createElement('audio'); stille.loop = true; stille.setAttribute('playsinline', ''); stille.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
    }
    stille.play().catch(() => {});
  } catch { /* dann eben mit Stummschalter */ }
}
export function wach(an = true) { clearTimeout(t); laut(an); if (ctx()) c.resume().catch(() => {}); return c; } // in einer Berührung aufrufen
export function ruhe(ms) { clearTimeout(t); t = setTimeout(() => { stille?.pause(); c?.suspend().catch(() => {}); laut(false); }, ms); } // gibt den Ton für andere Apps frei
