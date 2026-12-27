// Bewegungssprache von Tendu: Alles federt gleich, Berührungen leuchten am Finger auf, Wichtiges wird gehalten, Geschafftes wird gefeiert.
// Bei „Bewegung reduzieren“ passiert nichts davon, dann genügt überall ein Tippen.
export const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const FEDER = CSS.supports?.('transition-timing-function', 'linear(0, 1)') ? 'linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)' : 'cubic-bezier(.3,1.5,.5,1)';
const WEICH = 'cubic-bezier(.2,.8,.2,1)', spiel = (e, k, o) => (ruhig.matches || !e?.animate ? null : e.animate(k, { easing: WEICH, ...o }));
document.documentElement.style.setProperty('--feder', FEDER);
export const finger = { x: innerWidth / 2, y: innerHeight * .7 };

let schalter; // kleines Vibrieren: iPhones geben es beim Umlegen eines Schalters
export function tick() { try { if (navigator.vibrate) return void navigator.vibrate(8); if (!schalter) { schalter = document.createElement('label'); schalter.setAttribute('aria-hidden', 'true'); schalter.style.display = 'none'; schalter.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.head.append(schalter); } schalter.click(); } catch { /* nur Zugabe */ } }

// ---------- Halten ----------
let halt = null, frei = null, schonmal = -1e9;
const HALT = 700;
function haltStart(b, e) {
  const f = document.createElement('span'), r = b.getBoundingClientRect(); f.className = 'fuell'; f.setAttribute('aria-hidden', 'true');
  f.style.setProperty('--fx', `${e.clientX - r.left}px`); f.innerHTML = '<i></i>'; b.prepend(f); b.classList.add('haelt');
  halt = { b, f, id: e.pointerId, x: e.clientX, y: e.clientY, p: 0, l: performance.now(), t0: performance.now() }; const h = halt;
  const lauf = () => { if (halt !== h && !h.zurueck || h.fertig) return; const n = performance.now(), d = (n - h.l) / HALT; h.l = n; h.p = h.zurueck ? h.p - d * 2.4 : h.p + d;
    f.style.setProperty('--p', Math.max(0, Math.min(1, h.p)));
    if (h.zurueck && h.p <= 0) { f.remove(); if (halt !== h) b.classList.remove('haelt'); return; }
    if (h.fertig) return; if (!h.zurueck && h.p >= 1) return haltVoll(h);
    requestAnimationFrame(lauf); };
  requestAnimationFrame(lauf);
}
function haltVoll(h) {
  halt = null; h.fertig = true; h.b.classList.remove('haelt'); h.f.style.setProperty('--p', 1); tick(); spiel(h.b, [{ transform: 'scale(.95)' }, { transform: 'scale(1.05)', offset: .5 }, { transform: 'none' }], { duration: 260 });
  setTimeout(() => { h.f.remove(); frei = h.b; h.b.click(); frei = null; }, 110);
}
function haltEnde(tipp) {
  const h = halt; if (!h) return; if (tipp && performance.now() - h.t0 >= HALT) return haltVoll(h); /* es zählt die Zeit, auch wenn das Bild gerade ruckelt */ halt = null; h.zurueck = true; h.l = performance.now(); h.b.classList.remove('haelt'); if (!tipp) return;
  spiel(h.b, [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380, easing: 'ease-out' }); hinweis(h.b); schonmal = performance.now();
}
function hinweis(b) { let s = b.querySelector('.hinw'); if (!s) { s = document.createElement('span'); s.className = 'hinw'; s.textContent = 'Gedrückt halten'; b.append(s); } b.classList.add('sagt'); clearTimeout(b.hinw); b.hinw = setTimeout(() => { b.classList.remove('sagt'); s.remove(); }, 1500); }

// ---------- Berührung ----------
const LICHT = '.btn,.chip,.duo button,.tc .t,.ban,.ex .t,.picks button,.gpick button,.tile,.opt,.plan>.t,.go,.ctl .sq,.ffoto,.naech,.leise,.segm button,.urteil button';
function licht(b, e) {
  const r = b.getBoundingClientRect(), h = document.createElement('span'); h.className = 'licht'; h.setAttribute('aria-hidden', 'true'); const g = Math.min(420, Math.max(r.width, r.height) * 2.2);
  h.innerHTML = `<i style="left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${g}px;height:${g}px"></i>`; if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.append(h);
  const a = spiel(h.firstChild, [{ transform: 'translate(-50%,-50%) scale(.08)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 650 }); if (a) a.onfinish = a.oncancel = () => h.remove(); else h.remove();
}
export function beruehrung({ wach }) {
  addEventListener('pointerdown', (e) => {
    finger.x = e.clientX; finger.y = e.clientY; if (ruhig.matches || e.button || !e.isPrimary) return; const b = e.target.closest?.('button,label.btn'); if (!b || b.disabled) return;
    if (b.dataset.halt !== undefined) { if (performance.now() - schonmal < 3000) return; haltStart(b, e); } else if (b.matches(LICHT)) licht(b, e); // zweimal kurz tippen geht auch, für Vorleser und Schalterbedienung
  }, true);
  addEventListener('pointermove', (e) => { if (halt && e.pointerId === halt.id && Math.hypot(e.clientX - halt.x, e.clientY - halt.y) > 34) haltEnde(); }, true);
  const los = (e) => { if (halt && e.pointerId === halt.id) haltEnde(e.type === 'pointerup'); };
  addEventListener('pointerup', los, true); addEventListener('pointercancel', los, true);
  for (const t of ['pointerup', 'touchend']) addEventListener(t, () => wach(), true); // Ton darf auf dem iPhone erst beim Loslassen beginnen
  addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-halt]'); if (!b || b === frei || ruhig.matches || !e.detail) return; // Tastatur löst direkt aus
    if (performance.now() - schonmal < 3000 && performance.now() - schonmal > 60) { schonmal = -1e9; return; } e.stopPropagation(); e.preventDefault();
  }, true);
  addEventListener('contextmenu', (e) => { if (e.target.closest?.('[data-halt]')) e.preventDefault(); });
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

// ---------- Feiern ----------
const FARBEN = ['var(--pop)', 'var(--act)', 'var(--pale)', '#fff'];
function ebene() { const d = document.querySelector('dialog[open]') || document.body, l = document.createElement('div'); l.className = 'feier'; l.setAttribute('aria-hidden', 'true'); d.append(l); return l; }
export function funken(el, n = 14) { // springt aus einem Knopf
  if (ruhig.matches || !el) return; const r = el.getBoundingClientRect(), l = ebene(), o = l.getBoundingClientRect(), x = r.left + r.width / 2 - o.left, y = r.top + r.height / 2 - o.top, g = Math.min(70, r.width / 2);
  const ring = document.createElement('i'); ring.className = 'welle'; ring.style.cssText = `left:${x}px;top:${y}px;width:${g * 2}px;height:${g * 2}px`; l.append(ring); spiel(ring, [{ transform: 'translate(-50%,-50%) scale(.9)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(2.3)', opacity: 0 }], { duration: 620 });
  for (let i = 0; i < n; i++) { const p = document.createElement('i'), a = i / n * 6.283 + Math.random() * .4, w = g + 34 + Math.random() * 60; p.style.cssText = `left:${x}px;top:${y}px;width:${4 + Math.random() * 3}px;height:${12 + Math.random() * 10}px;background:${FARBEN[i % 3]}`; l.append(p); const dreh = `rotate(${a * 57.3 + 90}deg)`; spiel(p, [{ transform: `translate(-50%,-50%) translate(${Math.cos(a) * g * .8}px,${Math.sin(a) * g * .8}px) ${dreh} scaleY(.2)`, opacity: 1 }, { opacity: 1, offset: .55 }, { transform: `translate(-50%,-50%) translate(${Math.cos(a) * w}px,${Math.sin(a) * w}px) ${dreh} scaleY(.5)`, opacity: 0 }], { duration: 620 + Math.random() * 220 }); }
  setTimeout(() => l.remove(), 950);
}
export function baender(ziel) { // Satinbänder und Konfetti am Ende des Trainings
  if (ruhig.matches) return; const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, s = getComputedStyle(document.documentElement), F = ['--pop', '--wine', '--pale'].map((n) => s.getPropertyValue(n).trim());
  c.className = 'feier'; c.setAttribute('aria-hidden', 'true'); c.width = W * k; c.height = H * k; ziel.append(c); const x = c.getContext('2d'); x.scale(k, k); x.lineCap = 'round';
  const T = [...Array(64)].map((_, i) => { const links = i % 2, a = links ? -1.15 + Math.random() * .5 : -1.99 - Math.random() * .5, v = 520 + Math.random() * 620; return { x: links ? -10 : W + 10, y: H * .72, vx: Math.cos(a) * v * (W / 390), vy: Math.sin(a) * v, f: F[i % 3], l: i % 5 ? 0 : 60 + Math.random() * 50, d: Math.random() * 6, w: 5 + Math.random() * 5, s: 2 + Math.random() * 5 }; });
  let t = performance.now(); const start = t, f = () => { const n = performance.now(), d = Math.min(.04, (n - t) / 1000), alt = (n - start) / 1000; t = n; if (alt > 4.2 || !c.isConnected) return c.remove(); x.clearRect(0, 0, W, H); x.globalAlpha = Math.min(1, (4.2 - alt) / .9);
    for (const p of T) { p.vy += 620 * d; p.vx *= .985; if (p.vy > 170) p.vy = 170; p.x += p.vx * d + Math.sin(n / 260 + p.d) * .9; p.y += p.vy * d; p.d += p.s * d; x.fillStyle = x.strokeStyle = p.f;
      if (p.l) { x.lineWidth = 5; x.beginPath(); for (let j = 0; j <= 14; j++) { const q = j / 14, X = p.x + Math.sin(q * 7 + p.d * 1.6) * 11, Y = p.y - q * p.l; if (j) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); } else { x.save(); x.translate(p.x, p.y); x.rotate(p.d); x.scale(1, Math.cos(p.d * 1.7)); x.beginPath(); x.roundRect?.(-p.w / 2, -p.w * .8, p.w, p.w * 1.6, 2); x.fill(); x.restore(); } }
    requestAnimationFrame(f); }; f();
}
