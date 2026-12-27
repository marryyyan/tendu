// Kamera mit Selbstauslöser für die Vergleichsfotos. Das letzte Foto liegt auf Wunsch durchsichtig darüber, damit Platz und Haltung gleich sind.
import { I } from './icons.js';
import * as F from './fotos.js';
const esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const kamera = { offen: false };
export function kameraAuf({ motive, start, prefs, setPrefs, ton = () => {}, zu = () => {} }) {
  if (kamera.offen) return; kamera.offen = true;
  const el = document.createElement('section'), vor = document.activeElement, still = ['main', 'nav', 'player'].map((i) => document.getElementById(i)).filter((x) => !x.inert);
  el.id = 'kam'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Foto machen'); still.forEach((x) => { x.inert = true; });
  let m = motive[start] ? start : Object.keys(motive)[0], seite = prefs().kam === 'environment' ? 'environment' : 'user', sek = [0, 3, 10].includes(prefs().ktim) ? prefs().ktim : 10, hilfe = prefs().khilfe !== false;
  let strom = null, bild = null, bildUrl = '', iv = 0, tok = 0, fehler = false, alle = [], weg = false, speichert = false; const neu = new Set(); let zahl = 0;
  const q = (s) => el.querySelector(s), letztes = () => alle.filter((f) => f.m === m).at(-1), sag = (t) => { q('#kst').textContent = t; };
  el.innerHTML = `<div class="ko"><button class="ic" data-k="zu" aria-label="Kamera schließen">${I('x')}</button><h1 tabindex="-1"></h1><button class="kf" data-k="zu" hidden>Fertig</button></div>
    <div class="km" role="group" aria-label="Motiv">${Object.entries(motive).map(([k, x]) => `<button data-k="m" data-v="${k}">${I('ok')}${esc(x[0])}</button>`).join('')}</div>
    <div class="kb"><video playsinline muted autoplay aria-hidden="true"></video><img class="kg" alt="" hidden><img class="kv" alt="Dein neues Foto" hidden><p class="kz" aria-hidden="true" hidden></p><div class="kx" hidden><p>Die Kamera ist nicht freigegeben. Du kannst sie in den iPhone-Einstellungen für Tendu oder Safari erlauben oder hier die Kamera-App nehmen.</p><label class="btn">${I('foto')}Kamera-App öffnen<input type="file" accept="image/*" capture="environment" class="vh" id="kfile"></label></div></div>
    <p class="kt"></p><div class="ku"></div><div id="kst" class="vh" role="status" aria-live="polite"></div>`;
  document.body.append(el); el.querySelector('video').muted = true;
  function zeig() {
    const g = letztes(), zaehlt = !!iv; q('h1').textContent = motive[m][0]; q('.kf').hidden = !zahl;
    el.querySelectorAll('[data-k=m]').forEach((b) => { const an = b.dataset.v === m; b.setAttribute('aria-pressed', an); b.classList.toggle('da', neu.has(b.dataset.v)); b.disabled = zaehlt || speichert; });
    q('video').classList.toggle('sp', seite === 'user'); q('.kg').classList.toggle('sp', seite === 'user'); q('.kg').hidden = !g || !hilfe || !!bild || fehler; if (g) q('.kg').src = F.url(g);
    q('.kv').hidden = !bild; if (bild) q('.kv').src = bildUrl; q('.kx').hidden = !fehler || !!bild;
    q('.kt').textContent = bild ? 'Gefällt dir das Foto?' : g && hilfe && !fehler ? 'Dein letztes Foto scheint durch. Stell dich genauso hin.' : motive[m][2];
    q('.ku').innerHTML = bild ? `<div class="acts"><button class="btn o" data-k="noch" ${speichert ? 'disabled' : ''}>Noch einmal</button><button class="btn" data-k="ja" ${speichert ? 'disabled' : ''}>Speichern</button></div>` : fehler ? '' : zaehlt ? '<button class="btn o" data-k="halt">Abbrechen</button>'
      : `<button class="kn" data-k="zeit" aria-label="Selbstauslöser: ${sek ? `${sek} Sekunden` : 'aus'}. Ändern">${I('timer')}<span>${sek ? `${sek} s` : 'Aus'}</span></button><button class="kr" data-k="los" aria-label="Foto machen"><i></i></button><div>${g ? `<button class="kn" data-k="hilfe" aria-pressed="${hilfe}" aria-label="Letztes Foto durchscheinen lassen">${I('umriss')}<span>Vorlage</span></button>` : ''}<button class="kn" data-k="seite" aria-label="Kamera wechseln">${I('tausch')}<span>Drehen</span></button></div>`;
  }
  const aus = () => { strom?.getTracks().forEach((t) => t.stop()); strom = null; };
  async function an() {
    const t = ++tok; aus(); fehler = false;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: seite, width: { ideal: 1920 }, height: { ideal: 1440 } } });
      if (t !== tok || weg) return s.getTracks().forEach((x) => x.stop()); strom = s; const v = q('video'); v.srcObject = s; await v.play().catch(() => {});
    } catch { if (t !== tok || weg) return; fehler = true; }
    zeig();
  }
  const halt = () => { clearInterval(iv); iv = 0; q('.kz').hidden = true; };
  function los() {
    if (!strom || iv) return; if (!sek) return knips(); let n = sek; const z = q('.kz'), ende = performance.now() + sek * 1000; z.hidden = false; z.textContent = n; sag(`Foto in ${n} Sekunden`); ton(440);
    iv = setInterval(() => { const r = Math.ceil((ende - performance.now()) / 1000); if (r <= 0) { halt(); knips(); } else if (r !== n) { n = r; z.textContent = n; ton(n <= 3 ? 660 : 440); if (n === 3) sag('Noch 3 Sekunden'); } }, 100); zeig(); q('[data-k=halt]').focus();
  }
  const nimm = (b) => { if (bildUrl) URL.revokeObjectURL(bildUrl); bild = b; bildUrl = b ? URL.createObjectURL(b) : ''; };
  async function knips() { // genau der Ausschnitt, der zu sehen war, aber nicht gespiegelt
    const v = q('video'), W = v.videoWidth, H = v.videoHeight; if (!W) { zeig(); return sag('Die Kamera ist noch nicht bereit'); }
    const w = Math.min(W, H * .75), h = w / .75, c = document.createElement('canvas'), k = Math.min(1, 1400 / h); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(v, (W - w) / 2, (H - h) / 2, w, h, 0, 0, c.width, c.height); ton(990);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', .9)); if (weg) return; if (!b) { zeig(); return sag('Das hat nicht geklappt'); } nimm(b); zeig(); sag('Foto gemacht'); q('[data-k=ja]').focus();
  }
  async function sichern() {
    if (speichert) return; speichert = true; zeig(); let ok = false;
    try { alle.push(await F.neu(bild, m)); neu.add(m); zahl++; navigator.storage?.persist?.(); ok = true; } catch { /* Meldung unten */ }
    speichert = false; if (weg) return; if (ok) nimm(null); zeig(); const t = ok ? `${motive[m][0]} gespeichert. Wähle oben das nächste Motiv oder tippe auf Fertig.` : 'Das Foto ließ sich nicht speichern. Vielleicht ist der Speicher voll.'; q('.kt').textContent = t; sag(t); (ok ? q('.kf') : q('[data-k=ja]')).focus();
  }
  function schluss() {
    if (weg) return; weg = true; tok++; halt(); aus(); nimm(null); el.remove(); kamera.offen = false; still.forEach((x) => { x.inert = false; });
    document.removeEventListener('visibilitychange', sicht); document.removeEventListener('keydown', taste, true); removeEventListener('popstate', schluss); if (vor?.isConnected) vor.focus({ preventScroll: true }); zu(zahl);
  }
  const sicht = () => { if (document.hidden) { halt(); aus(); zeig(); } else if (!bild && !fehler) an(); };
  const taste = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (iv) { halt(); zeig(); } else schluss(); }
  };
  document.addEventListener('visibilitychange', sicht); document.addEventListener('keydown', taste, true); addEventListener('popstate', schluss);
  el.addEventListener('change', (e) => { if (e.target.id === 'kfile' && e.target.files[0]) { nimm(e.target.files[0]); e.target.value = ''; zeig(); } });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b || b.disabled) return; const k = b.dataset.k;
    ({ zu: schluss, los, halt: () => { halt(); zeig(); q('[data-k=los]').focus(); }, ja: sichern,
      m: () => { m = b.dataset.v; nimm(null); if (!strom && !fehler) an(); zeig(); b.scrollIntoView({ inline: 'center', block: 'nearest' }); },
      noch: () => { nimm(null); if (!strom && !fehler) an(); zeig(); q('[data-k=los]')?.focus(); },
      zeit: () => { sek = { 0: 3, 3: 10, 10: 0 }[sek]; setPrefs({ ktim: sek }); zeig(); q('[data-k=zeit]').focus(); },
      hilfe: () => { hilfe = !hilfe; setPrefs({ khilfe: hilfe }); zeig(); q('[data-k=hilfe]').focus(); },
      seite: () => { seite = seite === 'user' ? 'environment' : 'user'; setPrefs({ kam: seite }); an(); q('[data-k=seite]').focus(); } })[k]();
  });
  zeig(); q('h1').focus(); q(`[data-v="${m}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }); an(); F.fotos().then((l) => { alle = [...l, ...alle]; if (!weg && !iv) zeig(); }).catch(() => {});
}
