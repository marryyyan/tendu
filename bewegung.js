// Bewegungssprache von Tendu: Alles federt gleich, Berührungen leuchten am Finger auf.
// Bei „Bewegung reduzieren“ passiert nichts davon.
export const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const FEDER = CSS.supports?.('transition-timing-function', 'linear(0, 1)') ? 'linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)' : 'cubic-bezier(.3,1.5,.5,1)';
const WEICH = 'cubic-bezier(.2,.8,.2,1)', spiel = (e, k, o) => (ruhig.matches || !e?.animate ? null : e.animate(k, { easing: WEICH, ...o }));
document.documentElement.style.setProperty('--feder', FEDER);
export const finger = { x: innerWidth / 2, y: innerHeight * .7 };

let schalter; // kleines Vibrieren: iPhones geben es beim Umlegen eines Schalters
export function tick() { try { if (navigator.vibrate) return void navigator.vibrate(8); if (!schalter) { schalter = document.createElement('label'); schalter.setAttribute('aria-hidden', 'true'); schalter.style.display = 'none'; schalter.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.head.append(schalter); } schalter.click(); } catch { /* nur Zugabe */ } }

// ---------- Berührung ----------
const LICHT = '.btn,.chip,.duo button,.tc .t,.ban,.ex .t,.picks button,.gpick button,.tile,.opt,.plan>.t,.go,.ctl .sq,.ffoto,.naech,.leise,.segm button,.urteil button';
function licht(b, e) {
  const r = b.getBoundingClientRect(), h = document.createElement('span'); h.className = 'licht'; h.setAttribute('aria-hidden', 'true'); const g = Math.min(420, Math.max(r.width, r.height) * 2.2);
  h.innerHTML = `<i style="left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${g}px;height:${g}px"></i>`; if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.append(h);
  const a = spiel(h.firstChild, [{ transform: 'translate(-50%,-50%) scale(.08)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 650 }); if (a) a.onfinish = a.oncancel = () => h.remove(); else h.remove();
}
export function beruehrung({ wach }) {
  addEventListener('pointerdown', (e) => { finger.x = e.clientX; finger.y = e.clientY; }, true);
  addEventListener('click', (e) => { // erst beim echten Antippen, nicht wenn der Finger beim Scrollen darüberstreicht
    if (ruhig.matches || !e.detail) return; const b = e.target.closest?.('button,a.btn,label.btn'); if (!b || b.disabled || b.matches('.main,.grip,.tb,.mitte')) return;
    const gross = b.offsetWidth > 150; spiel(b, [{ transform: 'none' }, { transform: `scale(${gross ? .965 : .9})`, offset: .16, easing: FEDER }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
    if (b.matches(LICHT)) licht(b, e);
  }, true);
  for (const t of ['pointerup', 'touchend']) addEventListener(t, () => wach(), true); // Ton darf auf dem iPhone erst beim Loslassen beginnen
}

// ---------- Übergänge ----------
export function oeffne(el, { x, y } = finger) { // wächst aus dem Finger heraus
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); spiel(el, [{ clipPath: `circle(20px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: 620, easing: 'cubic-bezier(.6,0,.15,1)' });
}
export function auftritt(main, seite = 0) { // Inhalte kommen nacheinander, Zahlen zählen, Balken laufen
  if (ruhig.matches) return; const h = innerHeight; let i = 0;
  const teile = [...main.children].flatMap((k) => (k.children.length && !k.matches('header,.hero,.sec,.karte,.lib,.head,.leise') && k.offsetHeight > h * .8 ? [...k.children] : [k]));
  for (const k of teile) { const r = k.getBoundingClientRect(); if (r.top > h || r.bottom < 0 || !r.height || getComputedStyle(k).position === 'fixed') continue; spiel(k, [{ transform: `translate(${seite * 34}px,${seite ? 10 : 26}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: Math.min(i++, 7) * 55, fill: 'backwards' }); }
  main.querySelectorAll('.hs').forEach((s) => { if (s.getBoundingClientRect().top < h) [...s.children].slice(0, 4).forEach((k, j) => spiel(k, [{ transform: 'translateX(70px) scale(.94)' }, { transform: 'none' }], { duration: 760, delay: 120 + j * 70, fill: 'backwards' })); });
  main.querySelectorAll('.pbar>i,.fp>i').forEach((b) => spiel(b, [{ width: '0%' }, { width: b.style.width }], { duration: 1000, delay: 260, fill: 'backwards' }));
  main.querySelectorAll('.wk ol i,.days span').forEach((b, j) => spiel(b, b.closest('.days') ? [{ transform: 'scaleY(0)', transformOrigin: 'bottom' }, { transform: 'none', transformOrigin: 'bottom' }] : [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 700, delay: 220 + j * 55, easing: FEDER, fill: 'backwards' }));
  main.querySelectorAll('.wk p b,.zahl b').forEach(zaehle);
}
function zaehle(b) { const t = b.firstChild, z = +t?.data; if (!(z > 1) || b.childNodes.length > 1) return; const s = t.data, a = performance.now(); const f = () => { const p = Math.min(1, (performance.now() - a) / 800); if (!b.isConnected) return; t.data = p < 1 ? String(Math.round(z * (1 - (1 - p) ** 3))) : s; if (p < 1) requestAnimationFrame(f); }; f(); }
export const blatt = (dlg) => { [...(dlg.querySelector('.body')?.children || [])].slice(0, 9).forEach((k, i) => spiel(k, [{ transform: 'translateY(22px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: 70 + i * 40, fill: 'backwards' })); };
export const wechsel = (pan) => { pan.querySelectorAll('.t h2,.lage,.clock').forEach((k, i) => spiel(k, [{ transform: 'translateX(46px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: i * 60, fill: 'backwards' })); };
export function ziffern(el, neu, eilig) { // nur die Ziffer, die sich ändert, rollt weiter
  if (ruhig.matches) { el.textContent = neu; return; }
  if (el.children.length !== neu.length) el.innerHTML = [...neu].map((z) => `<span class="zi">${z}</span>`).join('');
  else [...neu].forEach((z, i) => { const s = el.children[i]; if (s.textContent === z) return; s.textContent = z; spiel(s, [{ transform: 'translateY(-38%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 }); });
  if (eilig) spiel(el, [{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 520 });
}
export const huepf = (el) => spiel(el, [{ transform: 'scale(.7)' }, { transform: 'none' }], { duration: 700, easing: FEDER });

// ---------- Ping-Pong ----------
// Der Ball fliegt unter der Zahl hin und her und berührt die Schläger genau auf dem Schlag der Musik. Ohne Musik schwingt er ruhig weiter.
export function pingpong(el, { schlag, laeuft }) { // el() liefert das aktuelle Feld oder null, false beendet
  let ph = 0, t = performance.now(), an = null, seite = -1; if (ruhig.matches) return;
  const f = (n) => {
    const e = el(); if (e === false) return; requestAnimationFrame(f); const dt = Math.min(.1, (n - t) / 1000); t = n; if (!e) return;
    if (laeuft()) { const s = schlag(); ph += dt / (s?.d || 1); if (s) { const d = ((s.n - ph + 1) % 2 + 2) % 2 - 1; ph += Math.abs(d) < .04 ? d : d * Math.min(1, dt * 5); } }
    const i = Math.floor(ph), p = ph - i, hin = i % 2 === 0, w = e.clientWidth - 40, x = (hin ? p : 1 - p) * w, y = -4 * p * (1 - p) * (e.clientHeight - 16), q = Math.max(0, 1 - Math.min(p, 1 - p) * 14);
    e.children[1].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(1 - q * .22).toFixed(3)},${(1 + q * .14).toFixed(3)})`;
    if (an !== e) { an = e; seite = i; } else if (i !== seite) { seite = i; spiel(e.children[hin ? 0 : 2], [{ transform: `translateX(${hin ? -5 : 5}px) scaleY(1.12)`, backgroundColor: 'var(--pop)' }, { transform: 'none' }], { duration: 420 }); }
  };
  requestAnimationFrame(f);
}
