// Ladeanimation: Ring, in dem die Tänzerin eine Bewegungsfolge zeigt, Fortschritt und Schritten. Die Schritte dürfen echte Arbeit mitbringen (run).
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg>';
export function loader(box, { title, steps, ms }) {
  const R = 118, C = 2 * Math.PI * R;
  box.innerHTML = `<div class="load"><div class="ring"><svg viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="${R}"/><circle class="v" cx="125" cy="125" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg><div class="tanz"></div></div>
  <div class="pc" role="progressbar" aria-label="${title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">0 %</div><h1 tabindex="-1">${title}</h1><ul>${steps.map((s) => `<li>${TICK}<span>${s.t}</span></li>`).join('')}</ul></div>`;
  const q = (s) => box.querySelector(s), v = q('.v'), tz = q('.tanz'), t0 = performance.now(), pc = q('.pc'), li = [...box.querySelectorAll('li')];
  q('h1').focus({ preventScroll: true });
  const ready = steps.map((s) => !s.run); steps.forEach((s, i) => { if (s.run) Promise.race([Promise.resolve().then(s.run), new Promise((r) => setTimeout(r, 8000))]).catch(() => {}).finally(() => { ready[i] = true; }); });
  return new Promise((done) => {
    let x = 0, last = performance.now(), shown = -1; const n = steps.length, len = calm.matches ? ms / 2 : ms;
    const tick = () => {
      if (!v.isConnected) return done(false);
      const now = performance.now(), dt = Math.min(100, now - last); last = now;
      const k = ready.findIndex((r) => !r), cap = k < 0 ? 1 : (k + .85) / n; // wartet, bis die echte Arbeit fertig ist
      x = Math.min(cap, x + dt / len * (.55 + .9 * Math.abs(Math.sin(x * 9))));
      const p = Math.round(x * 100), a = Math.min(n, Math.floor(x * n + 1e-6));
      v.style.strokeDashoffset = C * (1 - x); if (pc.textContent !== `${p} %`) { pc.textContent = `${p} %`; pc.setAttribute('aria-valuenow', p); }
      if (a !== shown) { shown = a; li.forEach((l, i) => { l.className = i < a ? 'ok' : i === a ? 'now' : ''; }); }
      if (!calm.matches) { const f = Math.floor((now - t0) / 48) % 98; tz.style.backgroundPosition = `${(f % 14) / 13 * 100}% ${Math.floor(f / 14) / 6 * 100}%`; } // 7 Reihen mit je 14 Bildern
      if (x >= 1) setTimeout(() => done(true), 380); else setTimeout(tick, 16);
    };
    tick();
  });
}
// iOS-Gesten: Blatt nach unten wischen, vom linken Rand zurück
export function gestures({ dlg, closed, main, canBack, back }) {
  let g = null;
  dlg.addEventListener('touchstart', (e) => { g = e.touches.length === 1 && dlg.scrollTop <= 0 && !e.target.closest('canvas,input,textarea,.chips:not(.wrap)') ? { y: e.touches[0].clientY, x: e.touches[0].clientX, t: performance.now(), d: 0 } : null; }, { passive: true });
  dlg.addEventListener('touchmove', (e) => {
    if (!g) return; const d = e.touches[0].clientY - g.y; if (!g.on && (d < 6 || Math.abs(e.touches[0].clientX - g.x) > d)) { if (d < -4) g = null; return; }
    g.on = true; g.d = Math.max(0, d); if (e.cancelable) e.preventDefault(); dlg.style.transform = `translateY(${g.d}px)`;
  }, { passive: false });
  const up = () => { if (!g) return; const { d, on, t } = g; g = null; if (!on) return; if (d > 120 || (d > 40 && d / (performance.now() - t) > .5)) closed(d); else { dlg.style.transition = 'transform .25s'; dlg.style.transform = ''; setTimeout(() => { dlg.style.transition = ''; }, 260); } };
  dlg.addEventListener('touchend', up); dlg.addEventListener('touchcancel', up);
  let b = null;
  addEventListener('touchstart', (e) => { b = e.touches[0].clientX < 22 && canBack() ? { x: e.touches[0].clientX, d: 0 } : null; }, { passive: true });
  addEventListener('touchmove', (e) => { if (!b) return; b.d = Math.max(0, e.touches[0].clientX - b.x); main.style.transform = `translateX(${b.d}px)`; }, { passive: true });
  const end = () => { if (!b) return; const { d } = b; b = null; main.style.transform = ''; if (d > 90) back(); };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
}

// Wischen bewegt nur, was wirklich länger ist als der Bildschirm. Alles andere steht fest, auch das Nachfedern der ganzen Seite auf dem iPhone
export function haltFest() {
  const UEBER = '#splash,#flow,#player,#kam,dialog,#nav', SP = 6; let frei = true;
  const rollt = (e) => { const s = getComputedStyle(e), ja = (o) => o === 'auto' || o === 'scroll'; return (ja(s.overflowY) && e.scrollHeight > e.clientHeight + SP) || (ja(s.overflowX) && e.scrollWidth > e.clientWidth + SP); };
  const darf = (t) => {
    if (t.closest?.('input,textarea,select')) return true;
    for (let e = t; e && e !== document.body && e !== document.documentElement; e = e.parentElement) { if (rollt(e)) return true; if (e.matches(UEBER)) return false; }
    return !document.querySelector('#splash:not(.off),#flow:not([hidden]),#player:not([hidden]),#kam,dialog[open]') && document.documentElement.scrollHeight > innerHeight + SP;
  };
  document.addEventListener('touchstart', (e) => { frei = e.touches.length > 1 || darf(e.target); }, { passive: true, capture: true });
  document.addEventListener('touchmove', (e) => { if (!frei && e.touches.length === 1 && e.cancelable) e.preventDefault(); }, { passive: false });
}
