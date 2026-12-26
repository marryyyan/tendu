// Vergleichsfotos liegen nur auf diesem Gerät (IndexedDB), nie im Konto und nicht in der Sicherung
let db; const urls = new Map();
const open = () => (db ||= new Promise((ok, no) => { const r = indexedDB.open('tendu-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch((e) => { db = null; throw e; }));
const tx = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('f', mode), r = f(t.objectStore('f')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const fotos = async () => (await tx('readonly', (s) => s.getAll())).sort((a, b) => a.t - b.t);
export const weg = (id) => { const u = urls.get(id); if (u) { URL.revokeObjectURL(u); urls.delete(id); } return tx('readwrite', (s) => s.delete(id)); };
export const alleWeg = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); return tx('readwrite', (s) => s.clear()); };
export const zurueck = (f) => tx('readwrite', (s) => s.put(f));
export const url = (f) => { if (!urls.has(f.id)) urls.set(f.id, URL.createObjectURL(new Blob([f.b], { type: 'image/jpeg' }))); return urls.get(f.id); };
export async function neu(file, m) { // verkleinern, damit der Speicher reicht
  const u = URL.createObjectURL(file), i = new Image(); i.src = u;
  try { await i.decode(); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
  const k = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', .85)); if (!b) throw new Error('bild');
  const f = { id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, m, t: Date.now(), b: await b.arrayBuffer() }; await zurueck(f); return f;
}
