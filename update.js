// Neue Versionen von allein holen und einsetzen, aber nie mitten im Training, in einem Fenster oder während etwas bedient wird.
// free(): Ist gerade nichts offen?  state(): Was nach dem Neuladen wieder da sein soll
const sw = navigator.serviceWorker, KEY = 'tendu.neu';
export function restored() { try { const d = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); return d; } catch { return null; } }
export async function autoUpdate({ free, state }) {
  const reg = await sw.register('sw.js', { updateViaCache: 'none' });
  let idle = true, asked = false, last = Date.now(), waitT = 0; // idle: seit dem Öffnen oder Zurückkehren noch nichts berührt
  const apply = () => { if (asked || !reg.waiting || !sw.controller || !free() || !(document.hidden || idle)) return; asked = true; reg.waiting.postMessage('los'); setTimeout(() => { asked = false; }, 10000); };
  const check = () => { if (!navigator.onLine || Date.now() - last < 60000) return; last = Date.now(); reg.update().catch(() => {}); };
  const track = (w) => w?.addEventListener('statechange', () => { if (w.state === 'installed') apply(); });
  track(reg.installing); reg.addEventListener('updatefound', () => track(reg.installing));
  sw.addEventListener('controllerchange', () => { if (!asked) return; try { sessionStorage.setItem(KEY, JSON.stringify(state())); } catch { /* dann eben von vorn */ } location.reload(); });
  addEventListener('pointerdown', () => { idle = false; clearTimeout(waitT); waitT = setTimeout(() => { idle = true; }, 60000); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { idle = true; check(); } apply(); });
  addEventListener('online', check); setInterval(check, 15 * 60000); setInterval(apply, 1000); // apply tut nichts, solange keine neue Version wartet
}
