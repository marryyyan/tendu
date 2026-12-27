// Tab-Leiste wie in iOS 26: Die Glaslinse folgt dem gedrückten Finger, vergrößert, was unter ihr liegt, und rastet beim Loslassen ein.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function tabbar(nav, echte, wahl, mitte) {
  const M = echte.length / 2, tabs = [...echte.slice(0, M), null, ...echte.slice(M)], platz = (i) => (i < M ? i : i + 1);
  const inhalt = (tag) => tabs.map((t) => { if (!t) return '<i></i>'; const [k, n, ic] = t; return `<${tag} class="tb"${tag === 'button' ? ` data-a="tab" data-v="${k}"` : ''}>${ic}<span>${n}</span></${tag}>`; }).join('');
  nav.innerHTML = `<div class="tabs glass"><div class="basis">${inhalt('button')}</div><div class="lens" aria-hidden="true"><div class="kopie">${inhalt('i')}</div></div>${mitte}</div>`;
  const box = nav.firstChild, basis = box.children[0], lens = box.children[1], kopie = lens.firstChild, N = tabs.length;
  let w = 0, x = 0, v = 0, ziel = 0, g = 0, gv = 0, an = 0, akt = 0, raf = 0, last = 0, z = null, eben = 0;
  const male = () => {
    const d = Math.min(.16, Math.abs(v) / (w || 1) * .016), sx = (1 + g * .17) * (1 + d), sy = (1 + g * .2) * (1 - d * .55), r = w * (sx - 1) / 2;
    lens.style.transform = `translate3d(${x}px,0,0) scale(${sx},${sy})`; const h = lens.offsetHeight;
    kopie.style.transform = `translate3d(${w / 2 - (x + w / 2) / sx}px,${h / 2 - h / 2 / sy}px,0) scale(${1 / sx},${1 / sy})`; // Kopie liegt deckungsgleich über dem Original
    for (let i = 0; i < N; i++) kopie.children[i].style.transform = `scale(${1 + g * .2 * Math.max(0, 1 - Math.abs(x - i * w) / (w * .62))})`; // je näher die Linse, desto größer das Symbol
    const m = `linear-gradient(90deg,#000 ${x - r + 9}px,#0000 ${x - r + 10}px,#0000 ${x + w + r - 10}px,#000 ${x + w + r - 9}px)`; basis.style.webkitMaskImage = m; basis.style.maskImage = m; // unter der Linse ist nur ihr vergrößertes Bild zu sehen
  };
  const schritt = (t) => {
    let dt = Math.min(.04, (t - last) / 1000); last = t; const k = z ? 1100 : 380, c = z ? 58 : 27;
    for (; dt > 0; dt -= .004) { const h = Math.min(.004, dt); v += ((ziel - x) * k - v * c) * h; x += v * h; gv += ((an - g) * 420 - gv * 30) * h; g += gv * h; }
    if (!z && Math.abs(ziel - x) < .2 && Math.abs(v) < 4 && Math.abs(an - g) < .004 && Math.abs(gv) < .05) { x = ziel; v = gv = 0; g = an; raf = 0; male(); return; }
    male(); raf = requestAnimationFrame(schritt);
  };
  const los = () => { if (calm.matches) { x = ziel; v = 0; g = 0; male(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(schritt); } };
  const masse = () => { const b = basis.clientWidth / N; if (!b || b === w) return; w = b; lens.style.width = `${w}px`; kopie.style.width = `${w * N}px`; if (!z) { ziel = x = akt * w; v = 0; } male(); };
  new ResizeObserver(masse).observe(basis);
  const folge = (e) => { const p = e.clientX - basis.getBoundingClientRect().left - w / 2, max = w * (N - 1); ziel = p < 0 ? Math.max(-7, p * .15) : p > max ? Math.min(max + 7, max + (p - max) * .15) : p; }; // an den Enden gibt sie leicht nach
  const ende = (e, ok) => { if (!z || e.pointerId !== z.id) return; const weit = Math.abs(e.clientY - z.y) > 110; z = null; an = 0; lens.classList.remove('zieh'); eben = performance.now(); const p = ziel / w; let i = Math.max(0, Math.min(N - 1, Math.round(p))); if (i === M) i = p < M || (p === M && akt < M) ? M - 1 : M + 1; // die Mitte ist kein Bereich
    ziel = (ok && !weit ? i : akt) * w; los(); if (ok && !weit) wahl(tabs[i][0]); };
  box.addEventListener('pointerdown', (e) => { if (e.button || z || e.target.closest('.mitte')) return; masse(); z = { id: e.pointerId, y: e.clientY }; try { box.setPointerCapture(e.pointerId); } catch { /* egal */ } nav.classList.remove('min'); lens.classList.add('zieh'); an = 1; folge(e); los(); });
  box.addEventListener('pointermove', (e) => { if (z && e.pointerId === z.id) { folge(e); los(); } });
  box.addEventListener('pointerup', (e) => ende(e, true)); box.addEventListener('pointercancel', (e) => ende(e, false));
  box.addEventListener('click', (e) => { if (!e.target.closest('.mitte') && e.detail && performance.now() - eben < 700) e.stopPropagation(); }, true); // Finger ist schon verarbeitet, Tastatur und Vorleser klicken weiter normal
  box.addEventListener('contextmenu', (e) => e.preventDefault());
  return { zeig: (i) => { akt = platz(i); masse(); if (!z) { ziel = akt * w; los(); } } };
}
