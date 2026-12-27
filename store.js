// Speicher: sofort lokal im Browser, zusätzlich privat im Konto (claude.ai db), damit nichts verloren geht.
const KEY = 'dehnstudio.v1';
export const S = { items: {} };
try { S.items = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* privater Modus */ }
let col = null, onChange = () => {}; const busy = {}, dirty = new Set();
export const status = { cloud: false, local: true };
const local = () => { try { localStorage.setItem(KEY, JSON.stringify(S.items)); status.local = true; } catch { status.local = false; } };
export const list = (k) => Object.entries(S.items).filter(([, v]) => v.k === k && !v.del).map(([id, v]) => ({ ...v, id }));
export const get = (id) => (S.items[id] && !S.items[id].del ? { ...S.items[id], id } : null);
export const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function put(id, data) { const { id: _, ...d } = data; S.items[id] = { ...d, u: Date.now() }; local(); dirty.add(id); later(); }
export function del(id) { const o = S.items[id]; if (!o) return null; put(id, { k: o.k, del: 1 }); return { ...o, id }; }
let tm; const later = () => { clearTimeout(tm); tm = setTimeout(flush, 700); };
async function flush() {
  if (!col) return;
  for (const id of [...dirty]) {
    if (busy[id]) { later(); continue; }
    busy[id] = 1; dirty.delete(id);
    try { await col.doc(id).set(S.items[id]); status.cloud = true; } catch (e) { status.cloud = false; if (e?.code === 'unavailable' || e?.code === 'resource_exhausted') { dirty.add(id); setTimeout(later, 5000 + Math.random() * 3000); } }
    delete busy[id];
  }
}
addEventListener('pagehide', flush);
// Alles auf Anfang: danach muss die Seite neu geladen werden
export function leeren() { clearTimeout(tm); col = null; dirty.clear(); S.items = {}; try { [KEY, 'tendu.weiter'].forEach((k) => localStorage.removeItem(k)); sessionStorage.removeItem('tendu.neu'); } catch { /* privater Modus */ } }
// Sicherung als Text: zum Mitnehmen auf ein anderes Gerät oder in die installierte App
export const backup = () => JSON.stringify({ app: 'dehnstudio', items: Object.fromEntries(Object.entries(S.items).filter(([, v]) => !v.del)) });
export function restore(text, known) { // gibt { plan, log } zurück oder wirft bei fremdem Inhalt
  const d = JSON.parse(text.trim()), n = { plan: 0, log: 0 };
  if (d?.app !== 'dehnstudio' || typeof d.items !== 'object' || !d.items) throw new Error('fremd');
  for (const [id, v] of Object.entries(d.items)) {
    if (!/^[\w-]{1,60}$/.test(id) || !v || !['plan', 'log', 'prefs', 'mess', 'erfolg', 'quiz', 'prog'].includes(v.k)) continue;
    if (v.k === 'plan') { if (!Array.isArray(v.items)) continue; v.items = v.items.filter((i) => known(i?.e) && i.v > 0); v.n = String(v.n || 'Mein Plan'); }
    if (v.k === 'log' && !(v.t > 0 && v.s >= 0)) continue;
    if (v.k === 'mess' && !(v.t > 0 && v.v >= 0 && ['spagat', 'quer', 'vor'].includes(v.m))) continue;
    if (v.k === 'prog' && !(['stunde', 'arches', 'spagat'].includes(v.p) && v.n >= 0)) continue;
    const o = S.items[id]; if (o && !o.del && v.k !== 'prefs' && (o.u || 0) >= (v.u || 0)) continue;
    const { k, ...x } = v; put(id, { ...x, k }); if (k in n) n[k]++;
  }
  return n;
}
export async function connect(changed) {
  onChange = changed;
  try {
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]);
    const me = await user?.id(); if (!db || !me) return;
    const c = db.collection('data/users/' + me); let first = true;
    c.onSnapshot((snap) => {
      let ch = false;
      for (const d of snap.docs) { const v = d.data(), o = S.items[d.id]; if (v && (!o || (v.u || 0) > (o.u || 0))) { S.items[d.id] = JSON.parse(JSON.stringify(v)); ch = true; } }
      if (first && !snap.metadata.fromCache) { // Server hat geantwortet: nur Neueres von hier hochladen
        first = false; col = c; status.cloud = true;
        const srv = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()?.u || 0]));
        for (const id in S.items) if ((S.items[id].u || 0) > (srv[id] ?? -1)) dirty.add(id);
        if (dirty.size) later(); ch = true;
      }
      if (ch) { local(); onChange(); }
    }, () => { col = null; status.cloud = false; });
  } catch { /* ohne Konto-Speicher weiter */ }
}
