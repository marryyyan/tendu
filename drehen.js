// Jede größere Figur lässt sich mit dem Finger drehen. Aus dem Bild wird beim Wischen an Ort und Stelle die 3D-Figur,
// danach steht sie so, wie man sie losgelassen hat. Es gibt nur eine Bühne: Wird eine andere gedreht, wird die vorige wieder zum Bild.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FIG = 'img[src*="#f="]', MIN = 84; // kleinere Vorschaubilder nur antippen
export function drehen(stage, figur) { // figur(id) liefert die Pose wie im Bild
  let g = null, sperre = 0, raf = 0;
  const um = (d) => { stage.ein = 0; stage.st.yaw -= d * (stage.box?.classList.contains('mir') ? -1 : 1); stage.st.view(); if (!stage.run) stage.frame(); };
  const flaeche = (im) => { // genau dort, wo das Bild die Figur zeigt
    const s = getComputedStyle(im), px = (k) => parseFloat(s[k]) || 0, W = im.clientWidth - px('paddingLeft') - px('paddingRight'), H = im.clientHeight - px('paddingTop') - px('paddingBottom'), k = Math.min(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    const b = document.createElement('span'); b.className = 'dreh'; b.setAttribute('aria-hidden', 'true');
    b.style.cssText = `left:${im.offsetLeft + im.clientLeft + px('paddingLeft') + (W - w) / 2}px;top:${im.offsetTop + im.clientTop + px('paddingTop') + (H - h) / 2}px;width:${w}px;height:${h}px;filter:${s.filter};border-radius:${s.borderRadius}`; return b;
  };
  async function heben(im, z) {
    const ex = await figur(decodeURIComponent(im.src.split('#f=')[1])); if (!ex || !im.isConnected || !im.naturalWidth) return;
    const b = flaeche(im); b.bild = im; im.parentNode.append(b);
    if (!await stage.show(b, ex, { still: true })) return b.remove();
    im.style.objectPosition = '-9999px 0'; z.bereit = true; if (z.rest) { um(z.rest * .5); z.rest = 0; } if (!g) schwung(z);
  }
  const schwung = (z) => { // läuft nach dem Loslassen weich aus
    let v = z.v, t = performance.now(); if (calm.matches || Math.abs(v) < .04 || performance.now() - z.t > 90) return; const b = stage.box;
    const f = (n) => { const d = Math.min(40, n - t); t = n; if (stage.box !== b || !b) return; um(v * d * .5); v *= .996 ** d; if (Math.abs(v) > .02) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
  };
  document.addEventListener('pointerdown', (e) => {
    sperre = 0; if (g || e.button || !e.isPrimary) return; const b = e.target.closest?.('.stage'), c = stage.box && (e.target === stage.c || (b === stage.box && !e.target.closest('button'))), im = !b && !c && e.target.closest?.(FIG); // in einer Bühne dreht sich immer die Figur selbst, nie das Standbild darüber
    if (!c && (!im || im.clientWidth < MIN || im.closest('.hs,.abz') || e.clientX < 24)) return; // Karussells wischen, der Rand geht zurück
    cancelAnimationFrame(raf); g = { id: e.pointerId, x: e.clientX, y: e.clientY, l: e.clientX, im, bereit: c, an: false, rest: 0, v: 0, t: performance.now() };
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.an) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; if (Math.abs(dx) <= Math.abs(dy)) { g = null; return; } g.an = true; g.l = e.clientX; if (g.im) heben(g.im, g).catch(() => {}); return; }
    const d = e.clientX - g.l, n = performance.now(); g.l = e.clientX; g.v = g.v * .6 + d / Math.max(8, n - g.t) * .4; g.t = n; if (g.bereit && stage.box) um(d * .5); else g.rest += d;
  }, true);
  const ende = (e) => { if (!g || e.pointerId !== g.id) return; const z = g; g = null; if (!z.an) return; sperre = performance.now(); if (z.bereit) schwung(z); };
  document.addEventListener('pointerup', ende, true); document.addEventListener('pointercancel', ende, true);
  document.addEventListener('click', (e) => { if (sperre && performance.now() - sperre < 400) { e.stopPropagation(); e.preventDefault(); } sperre = 0; }, true); // Drehen ist kein Tippen
  document.addEventListener('dragstart', (e) => { if (e.target.matches?.(FIG)) e.preventDefault(); });
}
