// Zeichnet alle Bilder einer Tänzerin in den Farben der aktuellen Farbwelt. Läuft im Werkzeug (Mila, liegt fertig bei) und auf dem Handy (alle anderen), dort bleiben die Bilder in IndexedDB.
export const STAND = 4; // erhöhen, wenn Figuren oder Posen neu aussehen: Das Handy zeichnet dann neu
export const KOPF = (POSEN) => ({ pose: POSEN.find((e) => e.id === 'l_eins').pose, cam: [24, 4], focus: 'kopf' });
export async function zeichne(person, fertig, { basis = './', nur, gross = 2 } = {}) { // fertig(id, canvas, anteil)
  const [{ loadBody, Stage, normalize }, { EX }, { POSEN }] = await Promise.all([import('./figure.js'), import('./exercises.js'), import('./posen.js')]);
  const c = document.createElement('canvas'), st = new Stage(c, await loadBody(basis, person), { px: 1, keep: true });
  const A = EX.find((e) => e.id === 'attitude'), L = [...POSEN, ...EX].map((e) => [e.id, e, 380, 340]); L.push(['_hero', { ...A, cam: [72, 3], zoom: 1.02 }, 760, 760]);
  const jobs = nur ? L.filter(([id]) => nur.includes(id)) : L, d = document.createElement('canvas'), x = d.getContext('2d'); let i = 0;
  try {
    for (const [id, e, w, h] of jobs) {
      const k = w > 400 && gross > 1 ? 1.5 : gross; st.set(e); st.view(Math.round(w * k), Math.round(h * k)); st.draw(1); d.width = w; d.height = h; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h);
      await fertig(id, d, ++i / (jobs.length + 8));
    }
    if (!nur || nur.includes('_tanz')) await fertig('_tanz', tanz(st, c, normalize), 1);
    if (nur?.includes('portraet')) { st.set(KOPF(POSEN)); st.view(480, 480); st.draw(1); d.width = d.height = 240; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 240, 240); await fertig('portraet', d, 1); }
  } finally { st.r.dispose(); st.r.forceContextLoss(); }
}
function tanz(st, c, normalize) { // Tanzfolge für die Ladeanimation als Bildraster
  const up = [[0, 1, 0], [0, 0, 1]], m = (o) => { const r = {}; for (const k in o) r[k] = [-o[k][0], o[k][1], o[k][2]]; return r; };
  const st1 = { t: [.07, -1, 0], s: [.03, -1, 0], f: [.8, -.02, .6], fu: [0, 1, 0] }, rel = { t: [.05, -1, 0], s: [.03, -1, 0], f: [.35, -.85, .4], fu: [.55, .5, .7] };
  const second = { u: [1, -.12, .3], f: [.95, -.12, .55] }, low = { u: [.45, -1, .25], f: [-.2, -1, .5] }, high = { u: [.5, 1, .15], f: [-.35, 1, .25] }, first = { u: [.6, -.45, .6], f: [-.6, -.05, .8] };
  const P = (L, R, l, r, c = up, h = c) => normalize({ p: up, c, h, L, R, l, r });
  const K = [
    P(st1, m(st1), low, m(low)),
    P({ t: [.8, -.85, .4], s: [-.62, -1, -.28], f: [.8, -.02, .6], fu: [0, 1, 0] }, m({ t: [.8, -.85, .4], s: [-.62, -1, -.28], f: [.8, -.02, .6], fu: [0, 1, 0] }), second, m(second)),
    P(rel, m(rel), high, m(high)),
    P(st1, m({ t: [.62, -1, .05], s: [.6, -1, .05], f: [.7, -.85, .1], fu: [.6, .5, .6] }), second, m(second)),
    P(st1, m({ t: [1, .12, .1], s: [1, .12, .08], f: [1, .02, .1], fu: [0, .6, .8] }), high, m(second), [[.1, 1, 0], [0, 0, 1]]),
    P(st1, m({ t: [.9, -.5, .3], s: [-.8, -.75, -.1], f: [-.55, -.85, .05], fu: [.5, -.3, .8] }), first, m(first)),
    P(st1, m(st1), low, m(high), [[.5, 1, .02], [0, 0, 1]], [[.62, 1, .05], [0, 0, 1]])];
  st.set({ pose: K[4], from: K[2], cam: [14, 4], zoom: 1.06 });
  const W = 280, N = 14, d = document.createElement('canvas'); d.width = W * N; d.height = W * K.length; const x = d.getContext('2d'); x.imageSmoothingQuality = 'high';
  st.pts.push(...[1, 3, 6].flatMap((i) => { const q = []; st.d.pose(K[i]); st.d.skin(29, null, q); return q; })); st.view(W * 2, W * 2);
  for (let i = 0; i < K.length; i++) for (let j = 0; j < N; j++) { st.a = K[i]; st.b = K[(i + 1) % K.length]; const t = Math.min(1, j / (N - 2)); st.draw(t * t * (3 - 2 * t)); x.drawImage(c, j * W, i * W, W, W); } // kurz halten, dann weiter
  return d;
}

// ---------- Ablage auf dem Handy ----------
let db, urls = null, roh = null, neuT = 0; const K = (p, f) => `${p}/${f}`;
const open = () => (db ||= new Promise((ok, no) => { const r = indexedDB.open('tendu-bilder', 1); r.onupgradeneeded = () => r.result.createObjectStore('b', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch((e) => { db = null; throw e; }));
const tx = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('b', mode), r = f(t.objectStore('b')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const eigen = (id) => urls?.[id];
// Das große Startbild steckt direkt in der Seite, so ist es ohne Umweg sofort da und kann nicht verloren gehen
const direkt = (v) => { const b = new Uint8Array(v.b); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return `data:${v.t};base64,${btoa(s)}`; };
function setze(bilder) {
  const alt = urls; roh = bilder; urls = bilder && Object.fromEntries(Object.entries(bilder).map(([k, v]) => [k, k === '_hero' ? direkt(v) : URL.createObjectURL(new Blob([v.b], { type: v.t }))]));
  const h = document.documentElement; if (urls?._tanz) { h.style.setProperty('--tanz', `url(${urls._tanz})`); h.dataset.eigen = ''; } else { h.style.removeProperty('--tanz'); delete h.dataset.eigen; }
  if (alt) setTimeout(() => Object.values(alt).forEach((u) => u.startsWith('blob:') && URL.revokeObjectURL(u)), 4000);
}
// iOS wirft im Hintergrund manchmal die Adressen der eigenen Bilder weg, dann bliebe die Figur leer. Aus den Daten im Arbeitsspeicher entstehen neue.
const kennt = (im) => decodeURIComponent((im.getAttribute('src') || '').split('#f=')[1] || ''), eigenes = (im) => (im.getAttribute('src') || '').startsWith('blob:') && kennt(im), fehl = new WeakMap();
function frisch() { neuT = performance.now(); setze(roh); document.querySelectorAll('img[src^="blob:"]').forEach((im) => { const id = eigenes(im); if (id && urls[id]) im.src = `${urls[id]}#f=${id}`; }); }
document.addEventListener('error', (e) => {
  const im = e.target, id = im.tagName === 'IMG' && eigenes(im); if (!id) return; const n = (fehl.get(im) || 0) + 1; fehl.set(im, n);
  if (n > 2 || !urls?.[id]) im.src = `thumbs/${document.documentElement.dataset.farbe}/${id}.webp#f=${id}`; // klappt es gar nicht, zeigt das mitgelieferte Bild die Figur
  else if (!im.getAttribute('src').startsWith(urls[id]) || performance.now() - neuT < 1500) im.src = `${urls[id]}#f=${id}`; else frisch();
}, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && urls?._tanz) fetch(urls._tanz).then((r) => r.blob()).catch(() => { if (urls) frisch(); }); });
// Ist das große Bild leer gespeichert worden (Grafikspeicher knapp), springt dieselbe Haltung aus dem kleinen Bild ein
async function heil(b) {
  if (!b?._hero || !b.attitude) return b; const im = new Image(); im.src = direkt(b._hero);
  try { await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; if (n > 20) return b; } catch { /* unlesbar */ }
  return { ...b, _hero: b.attitude };
}
export const bilderWeg = () => tx('readwrite', (s) => s.clear());
export const standard = () => setze(null);
export async function lade(p, f) { const r = await tx('readonly', (s) => s.get(K(p, f))); if (r?.stand !== STAND) return false; setze(await heil(r.b)); return true; }
export async function erzeuge(p, f, melde = () => {}) {
  const b = {}; let zuletzt = 0;
  await zeichne(p, async (id, c, a) => {
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', .86)); if (!blob) throw new Error('bild'); b[id] = { b: await blob.arrayBuffer(), t: blob.type };
    if (performance.now() - zuletzt > 60 || a === 1) { zuletzt = performance.now(); melde(a, c); await new Promise((r) => setTimeout(r, 0)); }
  }, { gross: 1.5 });
  b._hero = (await heil(b))._hero; setze(b); try { const alle = await tx('readonly', (s) => s.getAll()); if (alle.length > 3) { const w = alle.sort((x, y) => x.u - y.u)[0]; await tx('readwrite', (s) => s.delete(w.id)); } await tx('readwrite', (s) => s.put({ id: K(p, f), stand: STAND, u: Date.now(), b })); } catch { /* Speicher voll: gilt dann nur bis zum Schließen */ }
}
