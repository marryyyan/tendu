import { EX, BY, ORTE, GYM, GROUPS, GOALS, MUSCLES, EQUIP, LEVELS, LEVEL_INFO, WORDS } from './exercises.js';
import { TEMPLATES, KURZ, planTime, secs, item, generate, swap, SWITCH } from './plans.js';
import { S, list, get, put, del, uid, connect, status, backup, restore } from './store.js';
import { THEMES, paint, mark } from './logo.js';
import { P, I, T } from './icons.js';
import { seiten, neueErfolge, MOTIV } from './seiten.js';
import { musik } from './musik.js';
import { PROGRAMS } from './programm.js';
import { abgleich } from './abgleich.js';
import { loader, gestures, haltFest } from './flow.js';
import { laut, wach, ruhe } from './ton.js';
import { kamera, kameraAuf } from './kamera.js';
import { beruehrung, finger, oeffne, auftritt, blatt, wechsel, ziffern, tropfen, TROPFEN, tick as ruck, huepf } from './bewegung.js';
import { drehen } from './drehen.js';
import { abz, neigen } from './abzeichen.js';
import { tabbar } from './tabbar.js';
import { autoUpdate, restored } from './update.js';
import { GESICHT, HAUT, HAAR, AUGE, FRISUR, look, kennung, vorlage, STANDARD } from './look.js';
import { eigen, standard, lade, erzeuge, KOPF } from './bilder.js';
import { STELLEN, schone, belastet } from './schonen.js';
import { LEN, sound, accord, off, replay } from './intro.js';

const $ = (q, r = document) => r.querySelector(q);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pic = (id) => `${eigen(id) || `thumbs/${farbe()}/${id}.webp`}#f=${id}`; // die Standard-Tänzerin liegt je Farbwelt bereit, andere zeichnet das Handy selbst
const img = (id, spaet) => `<img src="${pic(id)}" alt=""${spaet ? ' loading="lazy"' : ''}>`; // spaet nur in der langen Übungsliste
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const mins = (s) => `${Math.max(1, Math.round(s / 60))} Min.`;
const amount = (it) => (BY[it.e].ty === 't' ? `${it.v} s` : `${it.v} ×`) + (BY[it.e].s ? ' je Seite' : '');
const prefs = () => ({ fav: [], sound: true, voice: false, auto: { min: 20, goals: [], lv: 2, eq: [], hold: 1, kraft: true }, ...(get('prefs') || {}) });
const setPrefs = (p) => put('prefs', { ...prefs(), ...p, k: 'prefs' });
const level = () => prefs().level ?? null; // 0–3, null = noch nicht gewählt
const autoOpts = () => { const a = prefs().auto; return { ...a, lv: level() ?? a.lv, last: faktor(), ohne: zw().length ? (e) => belastet(e, zw()) : null }; };
const faktor = () => Math.min(1.5, Math.max(.6, +prefs().last || 1)); // wächst oder sinkt mit den Bewertungen nach dem Training
const zw = () => { const z = prefs().zwickt; return z && z.t === +day(Date.now()) && Array.isArray(z.s) ? z.s.filter((s) => STELLEN[s]) : []; }; // gilt nur heute
const figur = () => kennung(prefs().look);
const namen = (a) => a.map((s) => STELLEN[s][0]).join(', ').replace(/, ([^,]*)$/, ' und $1');
const fav = () => new Set(prefs().fav);

// ---------- Zustand ----------
const gym = () => prefs().ort === 'gym', eqName = (k, o = prefs().ort) => (o === 'gym' && GYM.name[k]) || EQUIP[k];
const ortWechsel = (o, war, eq, eqs = {}) => { const e = { ...eqs, [war || 'zuhause']: eq }; return { eqs: e, eq: e[o] ?? (o === 'gym' ? [...GYM.eq] : []) }; }; // jeder Ort merkt sich seine Hilfsmittel
const setOrt = (o) => { const p = prefs(); if (p.ort === o) return; const x = p.ort || o === 'gym' ? ortWechsel(o, p.ort, p.auto.eq, p.eqs) : { eqs: p.eqs, eq: p.auto.eq }; setPrefs({ ort: o, eqs: x.eqs, auto: { ...p.auto, eq: x.eq } }); };
const gymTipp = (e) => { const t = gym() ? e.eq.map((k) => GYM.tipp[k]).filter(Boolean) : []; return t.length ? `<div class="tip"><b>Im Gym</b>${t.join(' ')}</div>` : ''; };
const F0 = () => ({ q: '', z: '', m: [], lv: [], eq: [], ty: '', g: '', fav: false, mine: level() !== null });
let V = { tab: 'training', page: '', id: '' }, F = F0(), auto = null, pickTo = null, sheet = '';
const TABS = { training: ['Heute', 'haus'], uebungen: ['Training', 'schwer'], wissen: ['Wissen', 'wissen'], verlauf: ['Fortschritt', 'stat'] };
const toastEl = $('#toast'), main = $('#main'), dlg = $('#sheet');

let gezeigt = '', leisteUnten = null;
function render(keep) {
  const y = scrollY;
  $('#nav').hidden = !!V.page;
  const nav = $('#nav'); leisteUnten ||= tabbar(nav, Object.entries(TABS).map(([k, [n, i]]) => [k, n, I(i)]), (v) => { last = { a: 'tab', v, x: '' }; moved = true; A.tab(v); }, `<button class="mitte" data-a="play" aria-label="Training starten">${I('play', 'voll')}</button>`);
  leisteUnten.zeig(Object.keys(TABS).indexOf(V.tab)); nav.classList.remove('min');
  nav.querySelectorAll('[data-a=tab]').forEach((b) => { if (b.dataset.v === V.tab && !V.page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const wo = V.page ? V.page + V.id + !!auto : V.tab + (V.seg || ''), html = V.page === 'einheiten' ? alleEinheiten() : X.pages[V.page] ? X.pages[V.page]() : V.tab === 'wissen' && !V.page ? X.wissen() : V.page === 'edit' ? edit() : V.page === 'auto' ? autoPage() : V.page === 'pick' ? library(true) : V.tab === 'uebungen' ? training() : V.tab === 'verlauf' ? history() : home();
  if (keep && gezeigt === wo) abgleich(main, html); else main.innerHTML = html; // dieselbe Seite: nur Änderungen übernehmen
  gezeigt = wo;
  scrollTo(0, keep ? y : 0);
  if (keep) refocus(main); else { const h = $('h1', main); if (h && moved) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
// Nach jedem Neuzeichnen bleibt der Fokus auf demselben Bedienelement (Tastatur, Screenreader)
let last = null, moved = false;
function refocus(root) {
  if (dlg.open || !last || (document.activeElement && document.activeElement !== document.body)) return;
  [...root.querySelectorAll(`[data-a="${last.a}"]`)].find((b) => (b.dataset.v || '') === last.v && (b.dataset.x || '') === last.x)?.focus({ preventScroll: true });
}
const go = (v) => { toastEl.classList.remove('on'); const was = V, reihe = ['heute', 'training', 'wissen', 'verlauf']; V = { ...V, ...v }; render(); if (V.tab !== was.tab && !V.page) { requestAnimationFrame(() => auftritt(main, Math.sign(reihe.indexOf(V.tab) - reihe.indexOf(was.tab)))); return; } if (V.page && V.page !== was.page) requestAnimationFrame(() => auftritt(main)); slide(!was.page && V.page || was.page === 'edit' && V.page === 'pick' ? 'push' : was.page && !V.page || was.page === 'pick' ? 'pop' : 'fade'); };
const slide = (n) => { main.className = ''; void main.offsetWidth; main.className = n; };
main.addEventListener('animationend', (e) => { if (e.target === main) main.className = ''; });

// ---------- Training (Start) ----------
const planRow = (p, own) => `<div class="plan"><span class="pic">${p.items[0] ? img(p.items[Math.min(p.items.length - 1, Math.floor(p.items.length * .6))].e) : ''}</span>
  <button class="t" data-a="${own ? 'edit' : 'tpl'}" data-v="${esc(p.id)}"><h3>${esc(p.n)}</h3><span class="soft sm">${p.items.length ? `${mins(planTime(p))}, ${p.items.length} Übungen${own ? '' : `, ${LEVELS[p.lv]}`}` : 'Noch leer'}</span></button>
  <button class="go" data-a="start" data-v="${esc(p.id)}" aria-label="${esc(p.n)} starten" ${p.items.length ? '' : 'disabled style="opacity:.35"'}>${I('play')}</button></div>`;
const farbe = () => (THEMES[prefs().farbe] ? prefs().farbe : 'odile');
const farben = () => `<div class="farben">${Object.entries(THEMES).map(([k, [n, bg, fg, pop]]) => `<button data-a="setfarbe" data-v="${k}" aria-pressed="${farbe() === k}"><svg viewBox="-200 -984 1080 1080" style="background:${bg}" aria-hidden="true">${mark(fg, pop)}</svg><span><b>${n}</b></span>${farbe() === k ? '<span class="ok">Aktiv</span>' : ''}</button>`).join('')}</div>`;
const levelOpts = () => `<div class="lvls picks">${Object.entries(LEVELS).map(([k, n]) => `<button data-a="setlv" data-v="${k}" aria-pressed="${level() === +k}"><span><b>${n}</b><small>${LEVEL_INFO[k]}</small></span><i aria-hidden="true">${I('ok')}</i></button>`).join('')}</div>`;
const week = () => { // Mo–So mit Minuten je Tag
  const l = list('log'), now = day(Date.now()), mon = new Date(now); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
  const d = Array.from({ length: 7 }, (_, i) => { const x = new Date(mon); x.setDate(x.getDate() + i); return [x, l.filter((s) => +day(s.t) === +x).reduce((a, s) => a + s.s, 0) / 60]; });
  return { d, now, n: l.filter((s) => day(s.t) >= mon).length };
};
const pillen = (...l) => `<span class="pillen">${l.map(([i, t]) => `<span>${I(i)}${t}</span>`).join('<span class="vh">, </span>')}</span>`;
const goalText = (n) => { const g = prefs().week; return g ? (n >= g ? `Wochenziel geschafft: ${n} von ${g}` : `${n} von ${g} Trainings`) : `${n} ${n === 1 ? 'Training' : 'Trainings'}`; };
const tplCard = (p) => `<div class="tc"><button class="t" data-a="tpl" data-v="${p.id}"><span class="pic">${img(p.items[Math.floor(p.items.length * .6)].e)}</span><h3>${p.n}</h3><span class="soft sm">${mins(planTime(p))}, ${LEVELS[p.lv]}</span></button><button class="go" data-a="start" data-v="${p.id}" aria-label="${p.n} starten">${I('play')}</button></div>`;
const kopfzeile = (t, davor = '', extra = '') => `<header class="large">${davor ? `<p class="soft">${davor}</p>` : ''}<h1>${t}</h1>${extra}</header>`;
const kurz = () => { const h = new Date().getHours(), s = h < 5 ? h + 24 : h, p = (k) => (s >= k.zeit[0] && s <= k.zeit[1] ? 0 : 1); return KURZ.filter((k) => !k.ort || (k.ort === 'gym' && gym())).sort((a, b) => !!b.ort - !!a.ort || p(a) - p(b)); }; // was zur Tageszeit passt, zuerst
const heuteTag = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const uebungDesTages = () => { const l = EX.filter((e) => e.lv <= (level() ?? 0) && !e.eq.length && !belastet(e.id, zw())); return l[heuteTag() * (l.length % 37 ? 37 : 31) % l.length]; };
// „Heute“: der nächste Schritt, etwas Kurzes, die Woche, Übung und Wort des Tages, höchstens ein Vorschlag
function home() {
  const own = list('plan').sort((a, b) => b.u - a.u), lv = level(), mine = own.find((p) => p.items.length), top = mine || vorlagen()[0], w = week(), pr = X.hero(), of = !R && offen(), ziel = prefs().week, z = zw(), ue = uebungDesTages();
  const h = of ? { a: 'wfrag', k: 'Noch nicht fertig', h: esc(of.p.n), t: pillen(['ok', `${of.done.length} von ${of.p.items.length} Übungen`]), b: `<button class="btn" data-a="wja">${I('play')}Weitermachen</button>` }
    : pr ? { ...pr, k: PROGRAMS[get('prog').p].n } : { a: mine ? 'edit' : 'tpl', v: esc(top.id), h: esc(top.n), t: pillen(['uhr', mins(planTime(top)).replace('.', '')], ['schwer', `${top.items.length} ${top.items.length === 1 ? 'Übung' : 'Übungen'}`]), b: `<button class="btn" data-a="start" data-v="${esc(top.id)}">${I('play')}Training starten</button>` };
  const tipp = (prefs().ort ? '' : `<button class="ban kl" data-a="ort">${T('schwer')}<span><b>Wo trainierst du?</b><small>Im Gym oder zuhause, deine Pläne richten sich danach</small></span>${I('chev')}</button>`) || X.monatBanner() || X.messBanner() || install() || (!prefs().look && !prefs().lkneu ? `<button class="ban kl" data-a="figur">${T('person')}<span><b>Gestalte deine Tänzerin</b><small>Gesicht, Hautton, Frisur und Haarfarbe</small></span>${I('chev')}</button>` : '') || X.banner();
  return `${kopfzeile('Heute', new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }), `<button class="ic glass gear" data-a="set" aria-label="Einstellungen">${I('gear')}</button>`)}
  <div class="hero"><span class="hb"><img src="${pic('_hero')}" alt="" decoding="sync"></span><button class="t" data-a="${h.a}" ${h.v ? `data-v="${h.v}"` : ''}>${h.k ? `<small>${h.k}</small>` : ''}<h2>${h.h}</h2><span>${h.t}</span></button>${h.b}</div>
  <button class="leise" data-a="zwickt">${I('herz')}<span>${z.length ? `Heute geschont: ${namen(z)}` : 'Zwickt heute etwas?'}</span>${I('chev')}</button>
  ${lv === null ? `<section class="sec"><header><h2>Wo stehst du gerade?</h2></header>${levelOpts()}</section>` : ''}
  <section class="sec"><header><h2>Kurz zwischendurch</h2></header><div class="hs">${kurz().map(tplCard).join('')}</div></section>
  <section class="sec"><header><h2>Diese Woche</h2><button class="mehr" data-a="tab" data-v="verlauf">Fortschritt${I('chev')}</button></header><div class="karte wk"><p><b>${w.n}</b>${ziel ? ` von ${ziel} Trainings` : w.n === 1 ? ' Training' : ' Trainings'}</p>${ziel && w.n >= ziel ? `<span class="fertig">${I('ok')}Ziel geschafft</span>` : '<span></span>'}<ol aria-hidden="true">${w.d.map(([x, m]) => `<li class="${m ? 'on' : ''}${+x === +w.now ? ' now' : ''}"><i>${m ? I('ok') : ''}</i>${x.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</li>`).join('')}</ol>${X.naechster()}</div></section>
  <section class="sec"><header><h2>Entdecken</h2></header><div class="duo">${ue ? `<button data-a="ex" data-v="${ue.id}"><span class="pic">${img(ue.id)}</span><small>Übung des Tages</small><b>${ue.n}</b><em>${amount(item(ue.id))}</em></button>` : ''}${X.wortDesTages(heuteTag())}</div></section>
  ${tipp ? `<section class="sec"><header><h2>Vorschlag</h2></header>${tipp}</section>` : ''}`;
}
const vorlagen = () => { const lv = level(), d = (t) => (lv === null ? t.lv : t.lv <= lv ? lv - t.lv : 10 + t.lv); return [...TEMPLATES].sort((a, b) => d(a) - d(b)); }; // zuerst, was zum Level passt
// „Training“: Pläne und Übungen
const segment = (o, an) => `<div class="segm" role="group" aria-label="Ansicht" style="--n:${Object.keys(o).length};--i:${Object.keys(o).indexOf(an)}"><i aria-hidden="true"></i>${Object.entries(o).map(([k, n]) => `<button data-a="seg" data-v="${k}" aria-pressed="${k === an}">${n}</button>`).join('')}</div>`;
function training() {
  const seg = V.seg || 'plaene', own = list('plan').sort((a, b) => b.u - a.u), oben = `${kopfzeile('Training')}${segment({ plaene: 'Pläne', uebungen: 'Übungen' }, seg)}`;
  if (seg === 'uebungen') return oben + library();
  return `${oben}<section class="sec erste"><header><h2>Programm</h2></header>${X.progKarte()}</section>
  <section class="sec"><header><h2>Meine Pläne</h2><button class="mehr voll" data-a="neu">${I('plus')}Neu</button></header>${own.length ? `<div class="group">${own.map((p) => planRow(p, true)).join('')}</div>` : '<button class="ban kl" data-a="neu"><span><b>Erstelle deinen ersten Plan</b><small>Automatisch nach Zeit oder Übung für Übung</small></span></button>'}</section>
  <section class="sec"><header><h2>Vorlagen</h2></header><div class="hs">${vorlagen().map(tplCard).join('')}</div></section>`;
}

// ---------- Einrichtung ----------
const flow = $('#flow'), GPIC = { spagat: ['laengsspagat', 'Ein Bein vorn, eins hinten'], quer: ['querspagat', 'Beide Beine zur Seite'], arabesque: ['arabesque', 'Rücken und Bein nach hinten'], dehors: ['schmetterling', 'Beine aus der Hüfte drehen'], spann: ['spannhand', 'Schöner Bogen im Fuß'], bras: ['portdebras', 'Weiche Arme, offene Schultern'] };
let ob = null;
// Level zeigt die Tänzerin, Hilfsmittel und Wochentage sind Icons
const LPIC = ['schmetterling', 'l_tendu', 'l_develop', 'attitude'].map((b) => () => `<img class="lp" src="${pic(b)}" alt="">`);
const EPIC = { stange: 'stange', wand: 'mauer', block: 'block', band: 'band', stuhl: 'stuhl', ball: 'ball' }, eqPic = (k) => T(EPIC[k]);
const wkPic = (n) => `<svg class="pi wk" viewBox="0 0 32 32" aria-hidden="true">${[...Array(7)].map((_, i) => `<circle class="${i < n ? 'on' : ''}" cx="${i < 4 ? 5 + i * 7.3 : 8.700 + (i - 4) * 7.3}" cy="${i < 4 ? 12 : 20}" r="2.900"/>`).join('')}</svg>`;
const minInfo = (m) => (m <= 5 ? 'Kurz zwischendurch' : m <= 10 ? 'Guter Einstieg' : m <= 15 ? 'Mit Zeit für jede Seite' : m <= 25 ? 'Ausgewogen' : m <= 40 ? 'Ausführlich' : 'Volles Programm');
const pickRow = (k, v, on, t, s, ic = '') => `<button data-a="fsel" data-v="${k}:${v}" aria-pressed="${on}">${ic}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><i aria-hidden="true">${I('ok')}</i></button>`;
const STEPS = [
  () => `<div class="intro"><span class="hb"><img src="${pic('_hero')}" alt="Tänzerin im stehenden Bogen" decoding="sync"></span><h1>Beweglich werden, Schritt für Schritt</h1><p class="soft">Gestalte deine Tänzerin, beantworte ein paar kurze Fragen, und dein erster Plan ist fertig.</p></div>`,
  () => `<h1>Wie soll deine Tänzerin aussehen?</h1><p class="soft">Sie zeigt dir alle Übungen. Du kannst sie später jederzeit ändern.</p>${lookBox()}`,
  () => `<h1>Wie viel Erfahrung hast du mit Ballett?</h1><div class="picks">${Object.entries(LEVELS).map(([k, n]) => pickRow('level', k, ob.level === +k, n, LEVEL_INFO[k], LPIC[k]())).join('')}</div>`,
  () => `<h1>Was möchtest du erreichen?</h1><p class="soft">Wähle so viel du magst. Ohne Auswahl trainierst du den ganzen Körper.</p><div class="gpick">${Object.entries(GOALS).map(([k, n]) => `<button data-a="fsel" data-v="goals:${k}" aria-pressed="${ob.goals.includes(k)}"><img src="${pic(GPIC[k][0])}" alt=""><b>${n}</b><small>${GPIC[k][1]}</small><i aria-hidden="true">${I('ok')}</i></button>`).join('')}</div>`,
  () => `<h1>Wie lange möchtest du pro Training üben?</h1><div class="mins"><p aria-hidden="true"><span id="fnum">${ob.min}</span> Minuten</p><p class="soft" id="finf" aria-hidden="true">${minInfo(ob.min)}</p><input type="range" class="rng" id="fmin" min="5" max="60" step="5" value="${ob.min}" aria-label="Minuten pro Training"><div class="soft sm" aria-hidden="true"><span>5</span><span>20</span><span>40</span><span>60</span></div></div>`,
  () => `<h1>Wie oft pro Woche?</h1><p class="soft">Lieber regelmäßig und kurz als selten und lang. Das Ziel kannst du jederzeit ändern.</p><div class="picks">${[2, 3, 4, 5, 7].map((n) => pickRow('week', n, ob.week === n, n === 7 ? 'Jeden Tag' : `${n} Mal`, '', wkPic(n))).join('')}</div>`,
  () => `<h1>Wo trainierst du?</h1><div class="picks">${ortWahl('fort', ob.ort)}</div><h2 class="fh2">Was hast du dort?</h2><p class="soft">Eine Matte reicht. Alles andere ist ein Extra.</p><div class="sw">${Object.entries(EQUIP).map(([k, n]) => `<button role="switch" data-a="fsel" data-v="eq:${k}" aria-checked="${ob.eq.includes(k)}">${eqPic(k)}<span>${eqName(k, ob.ort)}</span><i aria-hidden="true"></i></button>`).join('')}</div>`,
];
const ortWahl = (a, da) => Object.entries(ORTE).map(([k, [n, s]]) => pickRow('ort', k, da === k, n, s, T(k === 'gym' ? 'schwer' : 'haus')).replace('data-a="fsel"', `data-a="${a}"`)).join('');
const minFill = (r) => { r.style.setProperty('--p', `${(r.value - r.min) / (r.max - r.min) * 100}%`); r.setAttribute('aria-valuetext', `${r.value} Minuten, ${minInfo(+r.value)}`); };
const lock2 = (on) => { main.inert = $('#nav').inert = on; document.body.style.overflow = on ? 'hidden' : ''; };
function openFlow(step = 0) { const p = prefs(), a = p.auto; ob ||= { step, level: p.level ?? null, goals: [...a.goals], min: p.level != null ? a.min : 10, week: p.week || null, ort: p.ort || 'zuhause', eqs: p.eqs, eq: [...a.eq] }; flow.hidden = false; lock2(true); drawFlow(''); }
function closeFlow() { flow.hidden = true; flow.innerHTML = ''; ob = null; stage.stop(); lock2(false); }
function drawFlow(dir) {
  const s = ob.step, n = STEPS.length - 1, need = s === 2 ? ob.level === null : s === 5 ? !ob.week : false, y = $('.fb', flow)?.scrollTop || 0;
  const html = `<div class="ft">${s ? `<button class="ic" data-a="fback" aria-label="Zurück">${I('back')}</button><div class="fp" role="progressbar" aria-label="Frage ${s} von ${n}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${s}"><i style="width:${s / n * 100}%"></i></div><span class="soft sm" aria-hidden="true">${s} von ${n}</span>` : '<span class="sp"></span><button class="lnk" data-a="flater">Später</button>'}</div>
  <div class="fb ${dir}">${STEPS[s]()}</div><div class="fa"><button class="btn full" data-a="fnext" ${need ? 'disabled' : ''}>${s === 0 ? "Los geht’s" : s === n ? 'Plan erstellen' : 'Weiter'}</button></div>`;
  if (!dir && $('.fb', flow)) abgleich(flow, html); else flow.innerHTML = html;
  if ($('#fmin')) minFill($('#fmin')); if (s === 1) { if (dir || !stage.box) lookZeig(); } else stage.stop();
  if (dir || !moved) { const h = $('h1', flow); h.tabIndex = -1; h.focus({ preventScroll: true }); } else { $('.fb', flow).scrollTop = y; if (last) [...flow.querySelectorAll('[data-a]')].find((b) => b.dataset.a === last.a && (b.dataset.v || '') === last.v)?.focus({ preventScroll: true }); }
}
const preload = (ids) => Promise.all(ids.map((id) => { const i = new Image(); i.src = pic(id); return i.decode().catch(() => {}); }));
async function finishFlow() {
  const o = ob; setPrefs({ level: o.level, week: o.week, onb: 1, ort: o.ort, eqs: o.eqs, auto: { ...prefs().auto, min: o.min, goals: o.goals, eq: o.eq, lv: o.level } }); F = F0(); if (!await tanzbereit()) return;
  const opt = { ...autoOpts(), fav: fav() }, n = EX.filter((e) => e.lv <= o.level && e.eq.every((q) => o.eq.includes(q))).length; let plan;
  const ok = await loader(flow, { title: 'Dein Plan wird zusammengestellt', ms: 4200, steps: [{ t: `Level „${LEVELS[o.level]}“ einstellen` }, { t: `Aus ${n} passenden Übungen auswählen`, run: () => { plan = generate(opt); } }, { t: 'Aufwärmen und Ausklang einplanen', run: () => preload(plan ? plan.items.map((i) => i.e) : []) }, { t: 'Tänzerin vorbereiten', run: () => stage.load() }] });
  if (!ok) return;
  const id = newPlan(freeName('Ballett-Basis'), plan.items, plan.rest), p = get(id); V = { tab: 'training', page: '', id }; render(true);
  flow.innerHTML = `<div class="fb in done"><span class="okc">${I('ok')}</span><h1>Dein Plan ist fertig</h1><p class="soft">${ptime(p)}, ${o.week === 7 ? 'jeden Tag' : `${o.week} Mal pro Woche`}</p><ol class="plist">${p.items.map((it) => `<li><span class="pic">${img(it.e)}</span><b>${BY[it.e].n}</b><span class="soft sm">${amount(it)}</span></li>`).join('')}</ol></div>
  <div class="fa"><button class="btn full" data-a="fstart" data-v="${id}">${I('play')}Jetzt starten</button><button class="btn o full" data-a="fhome">Zur Übersicht</button></div>`;
  const h = $('h1', flow); h.tabIndex = -1; h.focus({ preventScroll: true });
}

// ---------- Bibliothek ----------
const match = (e) => {
  const q = F.q.trim().toLowerCase();
  if (q && !`${e.n} ${e.fr || ''} ${GROUPS[e.g]} ${e.m.map((m) => MUSCLES[m]).join(' ')} ${e.z.map((z) => GOALS[z]).join(' ')}${e.z.includes('spann') ? ' spann gewölbe' : ''}`.toLowerCase().includes(q)) return false;
  if (F.mine && level() !== null && e.lv > level()) return false;
  return (!F.z || e.z.includes(F.z)) && (!F.g || e.g === F.g) && (!F.m.length || F.m.some((m) => e.m.includes(m))) && (!F.lv.length || F.lv.includes(String(e.lv)))
    && (!F.eq.length || F.eq.some((q2) => (q2 === 'ohne' ? !e.eq.length : e.eq.includes(q2)))) && (!F.ty || e.ty === F.ty) && (!F.fav || fav().has(e.id));
};
const nF = () => F.m.length + F.lv.length + F.eq.length + (F.ty ? 1 : 0) + (F.g ? 1 : 0);
const chip = (a, v, n, on) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${n}</button>`;
function cards(pick) {
  const l = EX.filter(match), fv = fav(), plan = pick && get(V.id), cnt = {};
  if (plan) plan.items.forEach((i) => { cnt[i.e] = (cnt[i.e] || 0) + 1; });
  if (!l.length) return `<div class="sec"><div class="empty"><h3>Keine Übung passt zu allen Filtern</h3><button class="btn" data-a="fclear">Filter zurücksetzen</button></div></div>`;
  const card = (e) => `<div class="ex"><button class="t" data-a="ex" data-v="${e.id}"><span class="pic">${img(e.id, 1)}</span><span><b>${e.n}</b><small>${LEVELS[e.lv]}, ${amount(item(e.id))}</small></span></button>
    ${pick ? `<button class="plus ${cnt[e.id] ? 'on' : ''}" data-a="padd" data-v="${e.id}" aria-label="${e.n} hinzufügen">${cnt[e.id] ? cnt[e.id] : I('plus')}</button>` : fv.has(e.id) ? `<svg class="fv" viewBox="0 0 24 24" aria-label="Favorit">${P.heart}</svg>` : ''}</div>`;
  return Object.keys(GROUPS).map((g) => { const x = l.filter((e) => e.g === g); return x.length ? `<section><h2 class="w" style="padding-top:26px">${GROUPS[g]}</h2><div class="grid">${x.map(card).join('')}</div></section>` : ''; }).join('');
}
function library(pick) {
  const p = pick && get(V.id);
  return `<div class="lib${pick ? '' : ' unter'}">${pick ? `<div class="head" style="padding-top:0"><button class="ic" data-a="edit" data-v="${esc(V.id)}" aria-label="Zurück zum Plan">${I('back')}</button><h1 style="font-size:1.5rem">Übungen wählen</h1></div>` : ''}
  <div class="find">${I('find')}<input id="q" type="search" placeholder="Übung suchen" aria-label="Übungen suchen" value="${esc(F.q)}" autocomplete="off"><button class="ic" data-a="filter" aria-label="Alle Filter" ${nF() ? `data-n="${nF()}"` : ''}>${I('filt')}</button></div>
  <div class="chips">${level() !== null ? chip('fmine', '', 'Mein Level', F.mine) : ''}${chip('fz', '', 'Alle Ziele', !F.z && !F.fav)}${chip('ffav', '', 'Favoriten', F.fav)}${Object.entries(GOALS).map(([k, n]) => chip('fz', k, n, F.z === k)).join('')}</div></div>
  <div id="cards">${cards(pick)}</div>${pick ? `<div class="bar"><button class="btn" data-a="edit" data-v="${esc(V.id)}">Fertig, ${p.items.length} im Plan</button></div>` : ''}`;
}
const filterSheet = () => `<div class="body"><div class="plan" style="grid-template-columns:1fr 44px;border:0;padding:0"><h2>Filter</h2><button class="ic" data-a="close" aria-label="Schließen">${I('x')}</button></div>
  ${[['Bereich', 'g', GROUPS], ['Körperteil', 'm', MUSCLES], ['Niveau', 'lv', LEVELS], ['Hilfsmittel', 'eq', { ohne: 'Ohne', ...EQUIP }], ['Ablauf', 'ty', { t: 'Auf Zeit', r: 'Wiederholungen' }]].map(([n, k, o]) => `<div><h3>${n}</h3><div class="chips wrap">${Object.entries(o).map(([v, t]) => chip('fset', `${k}:${v}`, t, Array.isArray(F[k]) ? F[k].includes(v) : F[k] === v)).join('')}</div></div>`).join('')}
  <div class="acts"><button class="btn o" data-a="fclear">Zurücksetzen</button><button class="btn" data-a="close">${EX.filter(match).length} anzeigen</button></div></div>`;

// ---------- Dialoge ----------
let shut = null; // laufende Schließ-Animation
function open(html, name) { shut?.cancel(); shut = null; sheet = name; const y = dlg.open && dlg.dataset.n === name ? dlg.scrollTop : 0; const selbes = dlg.open && dlg.dataset.n === name && name !== 'ex' && !dlg.contains(toastEl); dlg.dataset.n = name; if (!html.includes('aria-label="Schließen"')) html += `<button class="ic cl" data-a="close" aria-label="Schließen">${I('x')}</button>`; if (selbes) abgleich(dlg, html); else dlg.innerHTML = html; dlg.setAttribute('aria-label', $('h2', dlg)?.textContent || 'Dialog'); const auf = !dlg.open; if (auf) { dlg.showModal(); blatt(dlg); } dlg.scrollTop = y; if (!selbes) { const h = $('h2', dlg); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } }
const close = () => { if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => { if (R) { R.lesen = false; R.t = performance.now(); } if (dlg.open) return; /* schon das nächste Fenster offen */ sheet = ''; dlg.style.transform = ''; if (player.hidden) stage.stop(); dlg.innerHTML = ''; render(true); });
const soft = (d = 0) => { if (!dlg.open || calm.matches || !dlg.animate) return close(); dlg.style.transform = ''; if (shut) return; const a = shut = dlg.animate([{ transform: `translateY(${d}px)` }, { transform: 'translateY(calc(100% + 24px))' }], { duration: 200, easing: 'ease-in' }); const end = () => { if (shut === a) { shut = null; close(); } }; a.onfinish = end; setTimeout(end, 300); };
dlg.addEventListener('click', (e) => { if (e.target === dlg) soft(); });
const words = (e) => { const t = [e.n, e.fr, ...e.d, e.tip].join(' '), w = WORDS.filter(([r]) => r.test(t)); return w.length ? `<dl class="words">${w.map(([, n, x]) => `<div><dt>${n}</dt><dd>${x}</dd></div>`).join('')}</dl>` : ''; };
function exSheet(id) {
  const e = BY[id];
  open(`<div class="stage"><img src="${pic(id)}" alt="${e.n}"><button class="ic" style="left:12px" data-a="fav" data-v="${id}" aria-label="Favorit" aria-pressed="${fav().has(id)}"><svg class="i" viewBox="0 0 24 24" ${fav().has(id) ? 'style="fill:var(--red);stroke:var(--red)"' : ''}>${P.heart}</svg></button><button class="ic" style="right:12px" data-a="close" aria-label="Schließen">${I('x')}</button><button class="ic low" style="left:12px" data-a="spin" aria-label="Figur drehen">${I('turn')}</button><button class="ic low" style="right:12px" data-a="hold" aria-label="Bewegung anhalten">${I('pause')}</button></div>
  <div class="body"><div><h2>${e.n}</h2><p class="meta">${e.fr ? `<span>${e.fr}</span>` : ''}<span>${LEVELS[e.lv]}</span><span>${amount(item(id))}</span><span>${e.eq.length ? e.eq.map((q) => eqName(q)).join(', ') : 'Ohne Hilfsmittel'}</span></p></div>
  <ol class="steps">${e.d.map((d) => `<li>${d}</li>`).join('')}</ol>${zw().some((s) => belastet(id, [s])) ? `<div class="tip"><b>Heute lieber auslassen</b>Belastet: ${namen(zw().filter((s) => belastet(id, [s])))}</div>` : ''}<div class="tip"><b>Darauf achten</b>${e.tip}</div>${gymTipp(e)}${echt(e)}
  <p><b>Dehnt und fordert:</b> ${e.m.map((m) => MUSCLES[m]).join(', ')}${e.z.length ? `<br><b>Hilft bei:</b> ${e.z.map((z) => GOALS[z]).join(', ')}` : ''}</p>
  ${words(e)}<div class="acts"><button class="btn o" data-a="one" data-v="${id}">Jetzt üben</button><button class="btn" data-a="${V.page === 'pick' || V.page === 'edit' ? 'padd' : 'addto'}" data-v="${id}">Zum Plan</button></div></div>`, 'ex');
  stage.show($('.stage', dlg), e, { loop: true, rand: () => ({ o: 24, u: 24, s: 24, k: [62, 66] }) }).then((ok) => { if (!ok) dlg.querySelectorAll('.low').forEach((b) => { b.hidden = true; }); else holdBtn(); });
}
function addTo(id) {
  open(`<div class="body"><h2>${BY[id].n} hinzufügen</h2><div>${list('plan').sort((a, b) => b.u - a.u).map((p) => `<button class="opt" data-a="addp" data-v="${esc(p.id)}" data-x="${id}">${esc(p.n)}<span class="soft sm">${mins(planTime(p))}</span></button>`).join('')}<button class="opt" data-a="addp" data-v="" data-x="${id}">Neuer Plan ${I('plus')}</button></div></div>`, 'add');
}
const holdBtn = () => { const b = $('[data-a=hold]', dlg); if (b) { b.innerHTML = I(stage.run ? 'pause' : 'play'); b.setAttribute('aria-label', stage.run ? 'Bewegung anhalten' : 'Bewegung abspielen'); } };
let toastT, undo;
function toast(t, u) { const b = toastEl; undo = u; b.classList.toggle('hi', V.page === 'pick' || V.page === 'edit' || V.page === 'auto'); b.innerHTML = `<span></span>${u ? '<button data-a="undo">Rückgängig</button>' : ''}`; b.firstChild.textContent = t; b.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => b.classList.remove('on'), u ? 10000 : 4000); if (dlg.open) dlg.append(b); else document.body.append(b); }

// ---------- Plan-Editor ----------
const newPlan = (n, items = [], rest = 8) => { const id = uid('plan-'); put(id, { k: 'plan', n, items, rest }); return id; };
// Der erste Plan hieß bis 2.3 „Mein Startplan“
const neuName = (n) => (/^Mein Startplan( \d+)?$/.test(n) ? n.replace('Mein Startplan', 'Ballett-Basis') : n);
for (const v of Object.values(S.items)) if (v?.n && (v.k === 'plan' || v.k === 'log')) v.n = neuName(v.n);
const freeName = (n) => { const h = new Set(list('plan').map((p) => p.n)); let x = n, i = 2; while (h.has(x)) x = `${n} ${i++}`; return x; };
const rows = (p, a = '') => p.items.map((it, i) => { const e = BY[it.e]; return `<div class="row" data-i="${i}"><button class="grip" aria-label="${e.n} verschieben, Pfeiltasten nutzen" data-g="${i}">${I('grip')}</button><button class="pic" data-a="ex" data-v="${it.e}" aria-label="${e.n} ansehen">${img(it.e)}</button>
  <span class="nm">${e.n}</span><button class="ic more" data-a="rowm" data-v="${i}" aria-label="${e.n}: weitere Aktionen">${I('more')}</button>
  <span class="step" role="group" aria-label="${e.n}"><button data-a="val" data-v="${i}" data-x="-1" aria-label="Weniger">${I('minus')}</button><output aria-live="polite">${it.v}</output><button data-a="val" data-v="${i}" data-x="1" aria-label="Mehr">${I('plus')}</button><span class="unit">${e.ty === 't' ? (e.s ? 's je Seite' : 'Sek.') : e.s ? '× je Seite' : 'Mal'}</span></span></div>`; }).join('');
const cur = () => (V.page === 'auto' ? auto : get(V.id));
const save = (p) => { if (V.page === 'auto') auto = p; else put(p.id, p); };
function edit() {
  const p = get(V.id); if (!p) { V.page = ''; return home(); }
  return `<div class="head"><button class="ic" data-a="leave" aria-label="Zurück">${I('back')}</button><span class="sp"></span><button class="ic" data-a="pmenu" aria-label="Weitere Aktionen">${I('more')}</button></div>
  <div class="w"><h1 class="vh">Plan bearbeiten</h1><input class="name" id="pname" aria-label="Name des Plans" value="${esc(p.n)}" maxlength="60"><p class="soft" id="ptime" style="padding:8px 0 10px">${ptime(p)}</p>
  ${p.items.length ? `<div id="rows">${rows(p)}</div><div class="set"><span>Pause zwischen Übungen</span><span class="step"><button data-a="rest" data-x="-5" aria-label="Kürzere Pause">${I('minus')}</button><output>${p.rest} s</output><button data-a="rest" data-x="5" aria-label="Längere Pause">${I('plus')}</button></span></div><p style="padding-top:16px"><button class="btn o full" data-a="pick">Übungen hinzufügen</button></p>`
    : '<div class="empty"><h3>Womit fängst du an?</h3><p>Wähle Übungen aus der Bibliothek. Reihenfolge, Zeit und Wiederholungen kannst du danach frei ändern.</p><button class="btn" data-a="pick">Übungen aussuchen</button></div>'}</div>
  ${p.items.length ? `<div class="bar"><button class="btn" data-a="start" data-v="${esc(p.id)}">${I('play')}Plan starten</button></div>` : ''}`;
}
const ptime = (p) => (p.items.length ? `${mins(planTime(p))}, ${p.items.length} ${p.items.length === 1 ? 'Übung' : 'Übungen'}` : 'Noch keine Übungen');
function bump(p, i, d) { const it = p.items[i], t = BY[it.e].ty === 't'; it.v = t ? Math.min(300, Math.max(10, it.v + d * 5)) : Math.min(60, Math.max(1, it.v + d)); }
function move(i, d) { const p = structuredClone(cur()), j = i + d; [p.items[i], p.items[j]] = [p.items[j], p.items[i]]; save(p); close(); toast(`${BY[p.items[j].e].n}: jetzt an Stelle ${j + 1}`); }
function remove(i) { const p = structuredClone(cur()), x = p.items.splice(i, 1)[0]; save(p); close(); render(true); toast(`${BY[x.e].n} entfernt`, () => { const q = structuredClone(cur()); q.items.splice(i, 0, x); save(q); render(true); }); }

// Ziehen zum Sortieren
let drag = null;
main.addEventListener('pointerdown', (e) => { const g = e.target.closest('.grip'); if (!g) return; e.preventDefault(); const r = g.closest('.row'); drag = { r, y: e.clientY, id: e.pointerId }; g.setPointerCapture(e.pointerId); r.classList.add('drag'); });
main.addEventListener('pointermove', (e) => {
  if (!drag) return; const { r } = drag; let d = e.clientY - drag.y;
  const n = r.nextElementSibling, p = r.previousElementSibling;
  if (n && d > n.offsetHeight / 2) { drag.y += n.offsetHeight; d -= n.offsetHeight; n.after(r); } else if (p && d < -p.offsetHeight / 2) { drag.y -= p.offsetHeight; d += p.offsetHeight; p.before(r); }
  r.style.transform = `translateY(${d}px)`;
  if (e.clientY > innerHeight - 120) { scrollBy(0, 9); drag.y -= 9; } else if (e.clientY < 90 && scrollY > 0) { scrollBy(0, -9); drag.y += 9; }
});
const drop = () => { if (!drag) return; drag = null; const p = structuredClone(cur()), o = [...document.querySelectorAll('#rows .row')].map((r) => +r.dataset.i); p.items = o.map((i) => p.items[i]); save(p); render(true); };
main.addEventListener('pointerup', drop); main.addEventListener('pointercancel', drop);
main.addEventListener('keydown', (e) => {
  const g = e.target.closest?.('.grip'); if (!g || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault();
  const i = +g.dataset.g, j = i + (e.key === 'ArrowUp' ? -1 : 1), p = structuredClone(cur()); if (j < 0 || j >= p.items.length) return;
  [p.items[i], p.items[j]] = [p.items[j], p.items[i]]; save(p); render(true); $(`[data-g="${j}"]`).focus();
});

// ---------- Automatik ----------
function autoPage() {
  const o = autoOpts();
  return `<div class="head"><button class="ic" data-a="${auto ? 'aback' : 'leave'}" aria-label="Zurück">${I('back')}</button></div><div class="w">
  ${auto ? `<h1>Dein Plan</h1><p class="soft" id="ptime" style="padding:8px 0 10px">${ptime(auto)}</p><div id="rows">${rows(auto)}</div></div>
  <div class="bar zwei"><button class="btn o" data-a="gen">Neu mischen</button><button class="btn o" data-a="asave">Speichern</button><button class="btn" style="flex-basis:100%" data-a="astart">${I('play')}Jetzt starten</button></div>`
    : `<h1>Plan nach Zeit</h1><fieldset><legend>Wie lange?</legend><p style="display:flex;align-items:baseline;gap:10px;padding-top:8px"><span class="big" id="amin">${o.min}</span> Minuten</p><input type="range" class="rng" id="arange" style="--p:${(o.min - 5) / 55 * 100}%" min="5" max="60" step="5" value="${o.min}" aria-label="Minuten"></fieldset>
  <fieldset><legend>Worauf liegt der Fokus?</legend><div class="chips wrap">${chip('ag', '', 'Ganzer Körper', !o.goals.length)}${Object.entries(GOALS).map(([k, n]) => chip('ag', k, n, o.goals.includes(k))).join('')}</div></fieldset>
  <fieldset><legend>Dein Niveau</legend><div class="chips wrap">${Object.entries(LEVELS).map(([k, n]) => chip('al', k, n, o.lv === +k)).join('')}</div></fieldset>
  <fieldset><legend>Wo trainierst du?</legend><div class="chips wrap">${Object.entries(ORTE).map(([k, [n]]) => chip('aort', k, n, (prefs().ort || 'zuhause') === k)).join('')}</div></fieldset>
  <fieldset><legend>Was hast du da?</legend><div class="chips wrap">${Object.keys(EQUIP).map((k) => chip('aq', k, eqName(k), o.eq.includes(k))).join('')}</div></fieldset>
  <fieldset><legend>Wie lange halten?</legend><div class="chips wrap">${[[.75, 'Kürzer, mehr Übungen'], [1, 'Normal'], [1.4, 'Länger, weniger Übungen']].map(([k, n]) => chip('ah', k, n, o.hold === k)).join('')}</div></fieldset>
  <fieldset><legend>Kraft und Kontrolle</legend><div class="chips wrap">${chip('ak', 1, 'Mit aktiven Übungen', o.kraft)}${chip('ak', 0, 'Nur dehnen', !o.kraft)}</div></fieldset></div>
  <div class="bar"><button class="btn" data-a="gen">Plan erstellen</button></div>`}`;
}
const setAuto = (x) => { setPrefs({ auto: { ...prefs().auto, ...x } }); render(true); };
const autoName = () => { const o = prefs().auto; return freeName(`${o.goals.length ? o.goals.map((g) => GOALS[g]).slice(0, 2).join(' + ') : 'Ganzer Körper'}, ${o.min} Min.`); };

// ---------- Verlauf ----------
const day = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
// Als eigene App (außerhalb von claude.ai): offline über den Service Worker, Hinweis zum Installieren
const web = !window.claude && 'serviceWorker' in navigator, standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let offline = false;
if (web) {
  autoUpdate({ free: () => !kamera.offen && player.hidden && (flow.hidden || ob?.step === 0) && !dlg.open && !drag && !['fotos', 'quiz'].includes(V.page) && !document.getElementById('splash') && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName), state: () => ({ V, F, auto, y: scrollY }) }).then(() => navigator.serviceWorker.ready).then(() => { offline = true; if (V.page === 'settings' && !dlg.open && player.hidden) render(true); }).catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}
const install = () => (web && !standalone ? `<button class="ban kl" data-a="inst">${T('handy')}<span><b>Als App installieren</b><small>Auf den Home-Bildschirm, läuft auch offline</small></span>${I('chev')}</button>` : '');
const einheit = (s, weg) => `<div class="log"><span><b>${esc(s.n)}</b><small>${new Date(s.t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' })}, ${s.c} ${s.c === 1 ? 'Übung' : 'Übungen'}</small></span><span class="soft">${mins(s.s)}</span>${weg ? `<button class="ic soft" data-a="dlog" data-v="${esc(s.id)}" aria-label="Eintrag löschen">${I('bin')}</button>` : ''}</div>`;
const einheiten = () => list('log').sort((a, b) => b.t - a.t);
function history() {
  const l = einheiten(), { d, now, n } = week(), mx = Math.max(20, ...d.map((x) => x[1])), sum = d.reduce((a, x) => a + x[1], 0);
  return `${kopfzeile('Fortschritt')}<div class="w"><div class="karte week"><h2>Diese Woche</h2><p class="zahl"><b>${Math.round(sum)}</b> ${Math.round(sum) === 1 ? 'Minute' : 'Minuten'}</p><p class="soft">${goalText(n)}</p><div class="days">${d.map(([x, m]) => `<div class="${+x === +now ? 'now' : ''}"><em>${m ? Math.max(1, Math.round(m)) : ''}</em><span class="${m ? '' : 'leer'}" style="height:${m / mx * 100}%"></span>${x.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</div>`).join('')}</div></div></div>
  ${X.fort()}
  <section class="sec"><header><h2>Letzte Trainings</h2>${l.length > 3 ? `<button class="mehr" data-a="alleE">Alle ${l.length}${I('chev')}</button>` : ''}</header>${l.length ? `<div class="group">${l.slice(0, 3).map((s) => einheit(s, l.length < 4)).join('')}</div>` : '<p class="soft">Nach deinem ersten Training steht hier, wann und wie lange du geübt hast.</p>'}</section>`;
}
const alleEinheiten = () => `<div class="head"><button class="ic" data-a="leave" aria-label="Zurück">${I('back')}</button></div><div class="w"><h1 style="padding-bottom:16px">Alle Trainings</h1><div class="group">${einheiten().slice(0, 200).map((s) => einheit(s, true)).join('')}</div></div>`;

// ---------- 3D-Bühne ----------
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const stage = {
  st: null, box: null, clock: 0, last: 0, run: false, raf: 0, opt: {}, tok: 0,
  async load() {
    if (!this.p) this.p = (async () => {
      const { loadBody, Stage } = await import('./figure.js'), body = await loadBody('./', this.wer = figur());
      this.c = document.createElement('canvas'); this.c.setAttribute('aria-hidden', 'true'); this.st = new Stage(this.c, body);
      this.c.addEventListener('webglcontextlost', () => { const b = this.box, ex = this.st.ex, o = this.opt, y = this.st.yaw, lief = this.run; this.stop(); this.p = this.st = null; if (b?.isConnected && !b.bild) { b.classList.add('bild'); setTimeout(() => { if (!this.box && b.isConnected) this.show(b, ex, o).then((ok) => { if (!ok) return; this.st.yaw = y; this.st.view(); this.play(lief); this.frame(); }); }, 400); } });
      this.ro = new ResizeObserver(() => { if (this.box && this.st) { this.st.view(); this.frame(); } });
    })().catch((e) => { this.p = null; throw e; });
    return this.p;
  },
  async zieh(k) { if (this.wer === k) return; this.wer = k; const { loadBody } = await import('./figure.js'), b = await loadBody('./', k); if (this.wer === k) { this.st.person(b); if (this.box && !this.run) this.frame(); } }, // Aussehen wechseln
  async show(box, ex, opt) {
    const k = ++this.tok; this.stop(); this.tok = k;
    try { await this.load(); await this.zieh(opt.wer || figur()); } catch { return false; } // Standbild bleibt sichtbar
    if (k !== this.tok || !box.isConnected) return false;
    this.ro.disconnect(); this.box = box; this.opt = opt; this.clock = 0; this.von = null; this.force = false; box.prepend(this.c); this.st.rand = opt.rand || null; this.st.set(ex); this.ro.observe(box);
    this.ein = opt.still || opt.wer || calm.matches ? 0 : performance.now(); this.play(!calm.matches && !opt.still); this.frame(); void this.c.offsetWidth; box.classList.add('on');
    [60, 350, 900].forEach((t) => setTimeout(() => { if (this.box === box && !this.run) this.frame(); }, t)); return true; // Safari zeigt das erste stehende Bild sonst manchmal erst nach einer Berührung
  },
  wechsel(opt) { // andere Bewegung für dieselbe Figur: von der jetzigen Haltung aus weiter
    if (!this.box || JSON.stringify(opt) === JSON.stringify(this.opt)) return; this.von = this.stufe(); this.opt = opt; this.clock = 0;
  },
  stufe() { const z = this.level(), t = Math.min(1, this.clock / 1.2); return this.von === null || t >= 1 || calm.matches ? z : this.von + (z - this.von) * t * t * (3 - 2 * t); },
  level() { // 0 = Ausgangslage, 1 = volle Dehnung
    const s = this.clock, e = (x) => x * x * (3 - 2 * x), o = this.opt; if (o.still) return 1;
    if (calm.matches && !this.force) return 1;
    if (o.sp) return e((1 - Math.cos(s / o.sp * 2 * Math.PI)) / 2);
    if (o.loop) { const t = s % 9; return t < .6 ? 0 : t < 3 ? e((t - .6) / 2.4) : t < 6.8 ? 1 - .05 * (1 - Math.cos((t - 3) * 1.65)) / 2 : t < 8.6 ? 1 - e((t - 6.8) / 1.8) : 0; }
    return s < 2.6 ? e(s / 2.6) : 1 - .06 * (1 - Math.cos((s - 2.6) * 1.2)) / 2;
  },
  frame() { if (!this.st || !this.box) return; if (this.ein) { const p = Math.min(1, (performance.now() - this.ein) / 950); this.st.yaw = -62 * (1 - p) ** 3; if (p >= 1) this.ein = 0; this.st.view(); } this.st.draw(this.stufe()); }, // dreht sich zum Auftritt ein
  play(on) { if (!on && this.ein) { this.ein = 0; this.st.yaw = 0; this.st.view(); } cancelAnimationFrame(this.raf); this.run = on; this.last = performance.now(); if (!on) return; const f = (n) => { this.raf = requestAnimationFrame(f); if (n - this.last < 28) return; this.clock += Math.min(.1, (n - this.last) / 1000); this.last = n; this.frame(); }; this.raf = requestAnimationFrame(f); },
  stop() { this.tok++; this.run = false; cancelAnimationFrame(this.raf); const b = this.box; this.box = null; b?.classList.remove('on'); if (b?.bild) { b.bild.style.objectPosition = ''; b.remove(); } }, // gedrehtes Bild wird wieder zum Bild
};

neigen();
drehen(stage, async (id) => BY[id] || (id === '_hero' ? { ...BY.attitude, cam: [72, 3], zoom: 1.02 } : (await import('./posen.js')).POSEN.find((e) => e.id === id)));

// ---------- Player ----------
const player = $('#player'); let R = null, ac = null, lock = null;
function tone(f, d = .16, g = .25, at = 0) { if (!ac || !prefs().sound) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d + .05); }
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* nicht verfügbar */ } };
const say = (t) => { if (!prefs().voice || !window.speechSynthesis) return; try { laut(true); musik.leise(3); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; speechSynthesis.speak(u); } catch { /* nicht verfügbar */ } };
async function wake(on) { try { if (on && !lock) { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } else if (!on) { await lock?.release(); lock = null; } } catch { lock = null; } }
// Laufendes Training merken, damit es weitergeht, falls das Handy die App beendet
const WK = 'tendu.weiter';
const offen = () => { try { const w = JSON.parse(localStorage.getItem(WK)); if (w?.p?.n) w.p.n = neuName(w.p.n); return w && Array.isArray(w.p?.items) && w.p.items.length && w.p.items.every((i) => BY[i?.e] && i.v > 0) && Array.isArray(w.done) && w.k >= 0 ? w : null; } catch { return null; } };
const vergiss = () => { try { localStorage.removeItem(WK); } catch { /* egal */ } };
function merke() { if (!R || R.fin || (!R.k && !R.done.size)) return; const items = R.p.items.map((it, i) => ({ ...it, v: R.steps.find((s) => s.i === i).it.v })); try { localStorage.setItem(WK, JSON.stringify({ p: { ...R.p, items }, k: R.k, done: [...R.done], active: R.active, u: Date.now() })); } catch { /* egal */ } }
const eintrag = (w) => { if (w.active > 30 && w.done.length) { const id = uid('log-'); put(id, { k: 'log', n: String(w.p.n), t: w.u, s: Math.round(w.active), c: w.done.length }); return id; } };
function altes() { const w = offen(); if (!w) return vergiss(); if (Date.now() - w.u > 12 * 36e5) { eintrag(w); vergiss(); } } // nach 12 Stunden zählt es als beendet
function wfrag() {
  const w = offen(); if (!w) return render(true); let k = 0; for (const [i, it] of w.p.items.entries()) { if (k + (BY[it.e].s ? 2 : 1) > w.k) { k = i; break; } k += BY[it.e].s ? 2 : 1; if (i === w.p.items.length - 1) k = i; }
  open(`<div class="body"><h2>Weitermachen, wo du warst?</h2><div class="plan" style="grid-template-columns:84px 1fr;border:0"><span class="pic">${img(w.p.items[k].e)}</span><span><b>${esc(w.p.n)}</b><br><span class="soft">Übung ${k + 1} von ${w.p.items.length}: ${BY[w.p.items[k].e].n}</span></span></div><div class="acts"><button class="btn o" data-a="wnein">Beenden</button><button class="btn" data-a="wja">${I('play')}Weitermachen</button></div></div>`, 'weiter');
}
// Vor dem Start auf das Rücksicht nehmen, was heute zwickt
function start(p) {
  if (!p?.items.length) return; const z = zw(), q = schone(p, z, { lv: level() ?? 0, eq: prefs().auto.eq });
  if (!q.neu && !q.weg) return los(p);
  wahl = { p, q }; const t = [q.neu ? `${q.neu} ${q.neu === 1 ? 'Übung ist getauscht' : 'Übungen sind getauscht'}` : '', q.weg ? `${q.weg} ${q.weg === 1 ? 'fällt' : 'fallen'} heute weg` : ''].filter(Boolean).join(', ');
  const da = new Set(p.items.map((i) => i.e)), leer = !q.items.length || p.items.length === 1;
  open(leer ? `<div class="body"><h2>Heute lieber nicht</h2><p>Das belastet, was heute zwickt: ${namen(z)}.</p><div class="acts"><button class="btn o" data-a="losalt">Trotzdem üben</button><button class="btn" data-a="close">Auslassen</button></div></div>`
    : `<div class="body"><div><h2>Für heute angepasst</h2><p class="soft">Geschont: ${namen(z)}. ${t}.</p></div><div>${q.items.map((it) => `<div class="plan" style="grid-template-columns:64px 1fr auto;padding:7px 0"><span class="pic" style="height:58px">${img(it.e)}</span><span><b>${BY[it.e].n}</b>${da.has(it.e) ? '' : '<br><span class="soft sm">Neu für heute</span>'}</span><span class="soft sm">${amount(it)}</span></div>`).join('')}</div><div class="acts" style="position:sticky;bottom:0;background:var(--bg);padding-block:8px"><button class="btn o" data-a="losalt">Unverändert</button><button class="btn" data-a="losneu">${I('play')}Starten</button></div></div>`, 'schon');
}
let wahl = null;
function los(p, w) {
  if (!p?.items.length) return; clearTimeout(probeT);
  ac = wach(toeneAn());
  const steps = []; p.items.forEach((it, i) => (BY[it.e].s ? [1, 2] : [0]).forEach((side) => steps.push({ it: { ...it }, i, side })));
  R = { p, steps, k: 0, ph: 'rest', left: 0, total: 0, paused: false, active: w?.active || 0, done: new Set(w?.done), t: performance.now() }; if (!w) { const o = offen(); if (o) eintrag(o); vergiss(); }
  if (dlg.open) { dlg.removeAttribute('data-n'); dlg.close(); }
  toastEl.classList.remove('on'); player.hidden = false; player.className = ''; oeffne(player); leiste(false); main.inert = $('#nav').inert = true; document.body.style.overflow = 'hidden'; wake(true); musikAn(); enter(Math.min(w?.k || 0, steps.length - 1), 'rest'); clearInterval(R.iv); R.iv = setInterval(tick, 100); { const r = R; tropfen(() => (R !== r || r.fin ? false : $('.tropfen', player)), { schlag: () => musik.schlag(), laeuft: () => R.ph === 'work' && !R.paused && !R.lesen }); }
}
let probeT = 0;
const probe = () => { if (R) return; if (!(ac = wach())) return; clearTimeout(probeT); musik.start(ac, X.vol()); probeT = setTimeout(() => { if (!R) { musik.stop(2); ruhe(2500); } }, 8000); };
const toeneAn = () => prefs().sound || prefs().voice || X.mus();
const musikAn = () => { if (R && !R.fin && !R.paused) laut(toeneAn()); musik.stil(prefs().mstil); if (R && !R.fin && !R.paused && X.mus()) musik.start(ac, X.vol()); else musik.stop(); };
// Platz für die Figur im Training: unter der Fortschrittsleiste, über der Karte, links und rechts gleich viel
const rand = () => { const b = $('.stage', player).getBoundingClientRect(), p = $('.prog', player).getBoundingClientRect(), k = $('.stage [data-a=snd]', player).getBoundingClientRect(); return { o: p.bottom - b.top + 14, u: 22, s: 22, k: [k.right - b.left + 6, k.bottom - b.top + 8] }; };
const TROPF = `<svg class="tropfen" viewBox="0 0 108 108" aria-hidden="true">${Array.from({ length: TROPFEN }, (_, i) => `<circle cx="54" cy="4.8" r="${(4.6 - i * .13).toFixed(2)}"/>`).join('')}</svg>`;
function enter(k, ph, kurz = false) { // kurz: selbst weitergetippt, dann reicht 3, 2, 1
  if (k >= R.steps.length) return finish();
  const s = R.steps[k], e = BY[s.it.e]; Object.assign(R, { k, ph, beep: 9, seit: performance.now() }); merke();
  if (ph === 'rest') { R.kurz = kurz; R.total = R.left = kurz ? 3 : s.side === 2 ? SWITCH : k === 0 ? 6 : Math.max(5, R.p.rest); say(`${s.side === 2 ? 'Seite wechseln' : `${k ? 'Als Nächstes' : 'Los geht es mit'}: ${e.n}`}${kurz && e.ty === 'r' ? `, ${s.it.v} Wiederholungen` : ''}`); }
  else { R.total = R.left = e.ty === 't' ? s.it.v : 0; tone(660, .5, .22); tone(990, .7, .12, .05); buzz(80); if (e.ty === 'r' && !R.kurz) say(`${s.it.v} Wiederholungen`); } // nach kurzem Vorlauf schon mit angesagt
  draw();
}
function tick() {
  if (!R || R.fin) return; if (!R.paused && ac && ac.state !== 'running' && performance.now() - (R.wk || 0) > 1500) { R.wk = performance.now(); ac.resume().catch(() => {}); } // Ansage oder Anruf haben den Ton angehalten
  const n = performance.now(), d = Math.min(1.5, (n - R.t) / 1000); R.t = n; if (R.paused || R.lesen) return;
  R.active += d; const s = R.steps[R.k], e = BY[s.it.e];
  if (R.ph === 'work' && e.ty === 'r') return;
  R.left -= d; const c = Math.ceil(R.left);
  if (c <= 3 && c > 0 && c < R.beep) { R.beep = c; tone(440, .12, .16); }
  if (R.left <= 0) { if (R.ph === 'rest') enter(R.k, 'work'); else done(); return; }
  if (R.ph === 'rest') { $('.main', player)?.style.setProperty('--fort', R.left / R.total); const v = $('#vor'); if (v && v.textContent !== String(c)) ziffern(v, String(c), c <= 3); return; }
  const el = $('#clk'); if (el && el.textContent !== mmss(R.left)) ziffern(el, mmss(R.left), c <= 3 && c > 0);
  const b = $('#pb'); if (b && R.ph === 'work') b.style.width = `${(1 - R.left / R.total) * 100}%`;
}
const frisch = () => performance.now() - R.seit < 500; // Knöpfe haben gerade ihre Bedeutung gewechselt: ein Tipp auf den ablaufenden Countdown soll nicht pausieren
function done(getippt) { ruck(); R.done.add(R.steps[R.k].i); tone(520, .7, .2); buzz([60, 60, 60]); enter(R.k + 1, 'rest', getippt); }
const live = (t) => { $('#live').textContent = t; };
function draw() {
  const fk = player.contains(document.activeElement) ? document.activeElement.dataset.a : '';
  const s = R.steps[R.k], e = BY[s.it.e], rest = R.ph === 'rest', reps = e.ty === 'r', first = !player.querySelector('.stage') || R.shown !== `${R.k}${s.it.e}${s.side}`;
  const top = R.steps.length > 30 ? `<div class="prog"><i class="lang"><b style="width:${R.k / R.steps.length * 100}%"></b></i></div>` : `<div class="prog">${R.steps.map((_, i) => `<i${i === R.k ? ` class="jetzt${reps ? ' voll' : ''}"` : ''}><b ${i === R.k ? 'id="pb"' : ''} style="width:${i < R.k ? 100 : 0}%"></b></i>`).join('')}</div>`;
  const lage = R.paused ? 'Pause' : !rest ? '' : s.side === 2 ? 'Seite wechseln' : R.k ? 'Gleich geht es weiter' : 'Mach dich bereit';
  const cd = rest && !R.paused, dn = R.steps[R.k + 1]; // cd: Countdown läuft, dn: was danach kommt
  const pan = `<div class="t"><h2${e.n.length > 22 ? ' class="lang"' : ''}>${e.n}</h2><button class="ic" data-a="info" aria-label="Erklärung zu ${e.n}">${I('info')}</button></div>
  <p class="lage">${[lage, s.side && !(rest && s.side === 2 && !R.paused) ? `Seite ${s.side} von 2` : ''].filter(Boolean).join(', ') || (reps ? 'In deinem Tempo' : 'Halten und ruhig atmen')}</p>
  <div class="clock${cd ? ' los' : ''}" role="timer"${cd ? ' data-a="skip"' : ''}>${reps ? `<span>${s.it.v}</span><small>Mal</small>` : `<span id="clk">${mmss(rest ? s.it.v : R.left)}</span>`}</div>
  <div class="ctl"><button class="sq" data-a="pv" aria-label="Zurück">${I('prev')}</button>
  <button class="main ${cd ? 'gleich' : reps && !rest ? 'neben' : ''}" data-a="${rest && !R.paused ? 'skip' : 'pp'}" style="--fort:${rest ? R.left / R.total : 0}" aria-label="${R.paused ? 'Weiter' : rest ? 'Jetzt starten' : 'Pause'}">${cd ? '<svg class="vorlauf" viewBox="0 0 102 102" aria-hidden="true"><circle cx="51" cy="51" r="48"/><circle cx="51" cy="51" r="48" pathLength="100"/></svg>' : ''}${cd ? `<span class="zahl" id="vor" aria-hidden="true">${Math.ceil(R.left)}</span>` : (rest ? '' : TROPF) + I(R.paused ? 'play' : 'pause')}</button>
  <button class="sq" data-a="nx" aria-label="Überspringen">${I('next')}</button></div>
  <button class="alle${rest || !reps ? ' ruht' : ''}" data-a="ok">${dn ? `<span class="pic ${dn.side === 2 ? 'mir' : ''}"><img src="${pic(dn.it.e)}" alt=""></span>` : ''}<span><small>${dn ? 'Weiter mit' : 'Letzte Übung'}</small><b>${dn ? (s.side === 1 ? 'Andere Seite' : BY[dn.it.e].n) : 'Training abschließen'}</b></span><i class="knopf" aria-hidden="true">${I(dn ? 'chev' : 'ok')}</i></button>`; // steht auch beim Bereitmachen da, damit beim Start nichts verrutscht
  if (first) {
    stage.stop(); R.shown = `${R.k}${s.it.e}${s.side}`;
    player.innerHTML = `<div class="stage ${s.side === 2 ? 'mir' : ''} ${stage.st ? '' : 'bild'}"><img src="${pic(e.id)}" alt="${e.n}">${top}<button class="ic" style="right:12px" data-a="quit" aria-label="Training beenden">${I('x')}</button><button class="ic" style="left:12px" data-a="snd" aria-label="Ton einstellen">${I('snd')}</button></div><div class="pan"></div>`;
  } else $('.prog', player).outerHTML = top;
  const altN = $('.pan h2', player)?.textContent; $('.pan', player).innerHTML = pan; if (first && altN !== e.n) wechsel($('.pan', player)); else if (!first) huepf($('.main>:last-child', player));
  $('.stage [data-a=snd]', player).innerHTML = I(toeneAn() ? 'snd' : 'mute');
  (/^(quit|snd|info|pv|nx)$/.test(fk) && $(`[data-a="${fk}"]`, player) || $('.main', player))?.focus({ preventScroll: true });
  const msg = `${rest ? (s.side === 2 ? 'Seite wechseln' : 'Bereit machen') : R.paused ? 'Pause' : 'Los'}: ${e.n}${s.side ? `, Seite ${s.side} von 2` : ''}, ${reps ? `${s.it.v} Wiederholungen` : `${s.it.v} Sekunden`}`; if (R.msg !== msg) { R.msg = msg; live(msg); }
  const opt = reps || e.move ? { sp: e.sp || 4 } : {}; opt.rand = rand; // schon beim Bereitmachen dieselbe Bewegung, dann springt beim Start nichts
  if (first) stage.show($('.stage', player), e, opt).then((ok) => { if (!ok && R?.shown && !stage.box) $('.stage', player)?.classList.add('bild'); if (ok && R?.paused) stage.play(false); }); else stage.wechsel(opt);
}
const weiter = () => { if (R.paused) { R.paused = false; R.t = performance.now(); wach(toeneAn()); wake(true); musikAn(); stage.play(!calm.matches); } }; // jeder Knopf setzt auch Musik und Bewegung fort
player.addEventListener('pointerup', () => { if (R && !R.fin && !R.paused && ac && ac.state !== 'running') wach(toeneAn()); });
// Echte Menschen: öffnet passende Videos auf YouTube, dafür braucht es Internet
const echt = (e) => `<a class="btn o full" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.n} ${e.fr || ''} ${/dehn|cool/.test(e.ph) ? 'Dehnen' : 'Übung'} richtige Ausführung`.replace(/\s+/g, ' '))}">${I('film')}<span>Echte Videos ansehen</span><span class="vh"> auf YouTube, öffnet sich außerhalb von Tendu</span></a>`;
function info() {
  const e = BY[R.steps[R.k].it.e]; R.lesen = true;
  open(`<div class="body"><div><h2>${e.n}</h2>${e.fr ? `<p class="soft">${e.fr}</p>` : ''}</div><ol class="steps">${e.d.map((d) => `<li>${d}</li>`).join('')}</ol><div class="tip"><b>Darauf achten</b>${e.tip}</div>${gymTipp(e)}${echt(e)}<button class="btn o full" data-a="spin">${I('turn')}Figur drehen</button><button class="btn full" data-a="close">Weiter üben</button></div>`, 'info');
}
function pause(on) { if (!R || R.fin) return; R.paused = on; R.t = performance.now(); if (on) merke(); if (!on) wach(toeneAn()); stage.play(!on && !calm.matches); wake(!on); musikAn(); draw(); }
document.addEventListener('visibilitychange', () => { if (stage.box?.bild) stage.stop(); else if (!document.hidden) stage.frame(); if (document.hidden) { if (R && !R.fin && !R.paused) pause(true); } else if (R && !R.paused) wake(true); });
function log() { vergiss(); return eintrag({ p: R.p, active: R.active, done: [...R.done], u: Date.now() }); }
addEventListener('pagehide', merke);
const urteil = (v) => `<div class="urteil" role="group" aria-label="Wie war das Training?"><div>${[[1, 'leicht', 'Zu leicht'], [0, 'passt', 'Genau richtig'], [-1, 'schwer', 'Zu schwer']].map(([k, i, n]) => `<button data-a="urteil" data-v="${k}" aria-pressed="${v === k}">${I(i)}<span>${n}</span></button>`).join('')}</div><p id="utext">${v === undefined ? '' : v ? `Alles klar. Dein Programm und automatische Pläne werden ${v > 0 ? 'etwas länger' : 'etwas kürzer'} gehalten.` : 'Prima, dann bleibt es so.'}</p></div>`;
// Der Schluss kommt in zwei ruhigen Schritten: erst feiern, dann Rückmeldung und Fotos
function schluss(mitte, unten) {
  player.className = 'ende'; player.innerHTML = `<div class="fin"><div class="mitte">${mitte}</div><div class="unten">${unten}</div></div>`; leiste();
  [...player.querySelectorAll('.mitte>*,.unten')].forEach((k, i) => { k.style.setProperty('--i', i); }); $('h1', player).focus({ preventScroll: true });
}
function finish() {
  R.fin = true; clearInterval(R.iv); musik.stop(3); stage.stop(); wake(false); R.log = log(); R.last = faktor(); [523, 659, 784].forEach((f, i) => tone(f, .9, .16, i * .16)); say('Geschafft. Schön gemacht.');
  const tagOk = X.fertig(R), neu = neueErfolge(prefs().week);
  schluss(`${neu.length ? `<div class="buehne neuab">${abz(neu[0][0], pic(neu[0][3]), { on: true, gross: true })}</div>` : `<img src="${pic('cambreseit')}" alt="">`}<h1 tabindex="-1">Schön getanzt!</h1><p>${mins(R.active)}, ${R.done.size} ${R.done.size === 1 ? 'Übung' : 'Übungen'}${tagOk ? '. Dieser Tag ist im Programm abgehakt.' : ''}</p>${neu.length ? `<p class="nabz">Neues Abzeichen: <b>${neu[0][1]}</b>${neu.length > 1 ? ` und ${neu.length - 1} ${neu.length === 2 ? 'weiteres' : 'weitere'}` : ''}</p>` : ''}`, '<button class="btn full" data-a="danach">Weiter</button>');
}
function danach() {
  if (!R?.fin) return; const own = R.p.prog === undefined && (!R.p.id || !get(R.p.id));
  schluss(`<h1 tabindex="-1">${R.log ? 'Wie war es?' : 'Zum Schluss'}</h1>${R.log ? urteil() : ''}<button class="ffoto" data-a="knips">${I('foto')}<span><b>Fotos für deinen Vergleich</b><small>Jetzt bist du warm und gedehnt</small></span>${I('chev')}</button>`, `<button class="btn full" data-a="bye">Fertig</button>${own && R.p.items.length > 1 ? '<button class="lnk" data-a="keep">Als eigenen Plan speichern</button>' : ''}`);
}
// iOS liest die Farbe der Statusleiste nur an einem neuen Element frisch aus, daher wird der Streifen oben jedes Mal ersetzt
function leiste(on = true) { document.getElementById('leiste')?.remove(); if (on) { const e = document.createElement('div'); e.id = 'leiste'; document.body.append(e); } }
function bye() { leiste(); clearInterval(R?.iv); musik.stop(); ruhe(3000); R = null; stage.stop(); wake(false); try { window.speechSynthesis?.cancel(); } catch { /* egal */ } player.hidden = true; player.innerHTML = ''; document.body.style.overflow = ''; main.inert = $('#nav').inert = false; render(true); }

// ---------- Weitere Seiten ----------
const X = seiten({ open, toast, go, render, prefs, setPrefs, esc, img, pic, mins, close, soft, $, dlg, level, farbe, amount, say, musikAn, live: (t) => live(t), V: () => V, start: (p) => start(p), offline: () => offline, pruef: () => neueErfolge(prefs().week), last: faktor, figur, probe, teile, restore: (t) => { const n = restore(t, (e) => !!BY[e]); F = F0(); figurSicher(); paint(farbe()); return n; }, backup, fokus: () => { if (!last || !dlg.open) return; const b = [...dlg.querySelectorAll('[data-a]')].find((x) => x.dataset.a === last.a && (x.dataset.v || '') === last.v); b?.focus({ preventScroll: true }); } });
// ---------- Aktionen ----------
const stelle = {};
const oben = () => { render(true); { const l = $('.lib.unter'); scrollTo(0, l ? Math.min(scrollY, l.offsetTop) : 0); } }; // neue Auswahl von oben zeigen, Filterzeile bleibt stehen
// Datei sichern: Teilen-Blatt auf dem Handy, sonst als Download
async function teile(blob, name, titel) {
  const f = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: titel }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}
// Gewähltes Aussehen: Bilder aus dem Speicher holen oder einmalig hier auf dem Gerät zeichnen, gern auch nebenbei
let auftrag = null, malt = false;
function male(p, f, melde) {
  if (auftrag?.k === p + f) { auftrag.melde = melde || auftrag.melde; return auftrag.p; }
  if (auftrag) auftrag.ab = true; const a = auftrag = { k: p + f, melde };
  a.p = (async () => { if (p === STANDARD) return standard(); if (await lade(p, f).catch(() => false)) return; await erzeuge(p, f, (x, c) => { if (a.ab) throw new Error('abgelöst'); a.melde?.(x, c); }); })().finally(() => { if (auftrag === a) auftrag = null; });
  a.p.catch(() => {}); return a.p;
}
/** Zeigt den Fortschritt im Vollbild, falls noch gezeichnet wird. false: abgebrochen */
async function tanzbereit() {
  if (malt) return true; const p = figur(), f = farbe(); let fertig = false; const job = male(p, f); job.then(() => { fertig = true; }, () => { fertig = true; }); await Promise.race([job.catch(() => {}), new Promise((r) => setTimeout(r, 250))]);
  if (fertig) return true;
  malt = true; if (dlg.open) close(); const zu = flow.hidden, C = 2 * Math.PI * 118; flow.hidden = false; lock2(true);
  flow.innerHTML = `<div class="load"><div class="ring"><svg viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="118"/><circle class="v" cx="125" cy="125" r="118" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg><canvas class="malt" width="380" height="340" aria-hidden="true"></canvas></div><div class="pc" role="progressbar" aria-label="Fortschritt" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">0 %</div><h1 tabindex="-1">Deine Tänzerin lernt die Übungen</h1><p class="soft">Das passiert nur einmal für dieses Aussehen.</p></div>`;
  $('h1', flow).focus({ preventScroll: true }); const x = $('.malt', flow).getContext('2d'), v = $('.v', flow), pc = $('.pc', flow);
  try { await male(p, f, (a, c) => { const n = Math.round(a * 100); v.style.strokeDashoffset = C * (1 - a); pc.textContent = `${n} %`; pc.setAttribute('aria-valuenow', n); if (c.width === 380) { x.clearRect(0, 0, 380, 340); x.drawImage(c, 0, 0); } }); } catch { setPrefs({ look: look() }); standard(); toast('Das hat auf diesem Gerät nicht geklappt. Du siehst jetzt Mila.'); }
  malt = false; if (zu) { flow.hidden = true; flow.innerHTML = ''; lock2(false); } return true;
}
async function figurSicher() { await tanzbereit(); if (player.hidden) render(true); }
// Aussehen wählen, mit Vorschau zum Drehen
let lk = null;
const ueb = () => (flow.hidden ? 'h3' : 'h2');
const farbwahl = (k, n, o) => `<div class="fw"><${ueb()}>${n}<span class="soft" id="fw-${k}">${o[lk[k]][0]}</span></${ueb()}><div role="group" aria-label="${n}">${Object.entries(o).map(([v, [t, c]]) => `<button data-a="lk" data-v="${k}:${v}" aria-label="${t}" aria-pressed="${lk[k] === v}" style="--c:${c}"></button>`).join('')}</div></div>`;
const lookWahl = () => `<div class="fw"><${ueb()}>Gesicht<span class="soft">${GESICHT[lk.g].n}</span></${ueb()}><div class="gs" role="group" aria-label="Gesicht">${Object.entries(GESICHT).map(([k, g]) => `<button data-a="lkg" data-v="${k}" aria-label="${g.n}" aria-pressed="${lk.g === k}"><img src="thumbs/${farbe()}/p_${k}.webp" alt=""></button>`).join('')}</div></div>${farbwahl('haut', 'Hautton', HAUT)}<div class="fw"><${ueb()}>Frisur</${ueb()}><div class="chips wrap" role="group" aria-label="Frisur">${Object.entries(FRISUR).map(([k, n]) => chip('lk', `fr:${k}`, n, lk.fr === k)).join('')}</div></div>${farbwahl('haar', 'Haarfarbe', HAAR)}${farbwahl('auge', 'Augen', AUGE)}`;
const lookBox = () => { lk ||= look(prefs().look); return `<div class="lkb"><div class="stage" id="lkst"><img src="thumbs/${farbe()}/p_${lk.g}.webp" alt="Vorschau deiner Tänzerin"></div><div id="lkw">${lookWahl()}</div></div>`; };
const lookZeig = async () => { const b = $('#lkst'); if (!b) return; const { POSEN } = await import('./posen.js'); if (b.isConnected && await stage.show(b, KOPF(POSEN), { wer: kennung(lk) })) { stage.play(false); stage.zieh(kennung(lk)); } };
const lookNeu = () => { abgleich($('#lkw'), lookWahl()); if (stage.box?.id === 'lkst') stage.zieh(kennung(lk)).catch(() => {}); };
function lookNimm() { const alt = figur(); setPrefs({ look: { ...lk } }); lk = null; if (figur() !== alt || !eigen('_hero')) male(figur(), farbe()).then(() => { if (!flow.hidden && ob && ob.step > 1) drawFlow(''); }, () => {}); }
const plan = (id) => get(id) || [...TEMPLATES, ...KURZ].find((t) => t.id === id);
const A = {
  wfrag, wja: () => { const w = offen(); if (w) los(w.p, w); else close(); }, wnein: () => { const w = offen(); if (w) eintrag(w); vergiss(); soft(); if (w?.done.length) toast('Was du geschafft hast, steht im Verlauf'); },
  losalt: () => { const w = wahl; wahl = null; if (w) los(w.p); }, losneu: () => { const w = wahl; wahl = null; if (w) { const { neu, weg, ...p } = w.q; los({ ...p, id: undefined }); } },
  zwickt: () => open(`<div class="body"><div><h2>Was zwickt heute?</h2><p class="soft">Gilt nur für heute. Belastende Übungen werden getauscht oder fallen weg.</p></div><div class="chips wrap" style="padding:0">${Object.entries(STELLEN).map(([k, [n]]) => chip('zstelle', k, n, zw().includes(k))).join('')}</div><p class="soft sm">Bei starken, neuen oder bleibenden Schmerzen trainier nicht und lass es ärztlich abklären. Diese Auswahl ersetzt keine Untersuchung.</p><button class="btn full" data-a="close">Fertig</button></div>`, 'zwickt'),
  zstelle: (k) => { const z = zw(); setPrefs({ zwickt: { t: +day(Date.now()), s: z.includes(k) ? z.filter((x) => x !== k) : [...z, k] } }); A.zwickt(); },
  urteil: (v) => { v = +v; const o = R?.log && get(R.log); if (!o) return; put(R.log, { ...o, r: v }); setPrefs({ last: Math.min(1.5, Math.max(.6, Math.round(R.last * [.86, 1, 1.12][v + 1] * 100) / 100)) }); const u = $('.urteil', player); u.outerHTML = urteil(v); $(`[data-a=urteil][data-v="${v}"]`, player).focus({ preventScroll: true }); live($('#utext').textContent); },
  halten: () => { const l = Math.round((faktor() - 1) * 100); open(`<div class="body"><h2>Haltezeiten</h2><p>${l ? `Dein Programm und automatische Pläne werden gerade ${Math.abs(l)} % ${l > 0 ? 'länger' : 'kürzer'} gehalten.` : 'Gerade gelten die normalen Zeiten.'} Das passt sich an, wenn du nach dem Training sagst, wie es war. Eigene Pläne bleiben, wie du sie eingestellt hast.</p>${l ? '<button class="btn o full" data-a="hnull">Auf normal zurücksetzen</button>' : ''}</div>`, 'halten'); }, hnull: () => { setPrefs({ last: 1 }); soft(); toast('Haltezeiten sind wieder normal'); },
  figur: () => { lk = null; if (!prefs().look) setPrefs({ lkneu: 1 }); open(`<div class="body"><h2>Deine Tänzerin</h2>${lookBox()}<div class="acts kleb"><button class="btn o" data-a="close">Abbrechen</button><button class="btn" data-a="lkok">Übernehmen</button></div></div>`, 'figur'); lookZeig(); },
  lkg: (g) => { lk = vorlage(g); lookNeu(); }, lk: (v) => { const [k, x] = v.split(':'); lk = look({ ...lk, [k]: x }); lookNeu(); },
  lkok: async () => { lookNimm(); close(); await figurSicher(); toast('Deine Tänzerin ist bereit'); },
  bcopy: async () => { const t = backup(); try { await navigator.clipboard.writeText(t); toast('Sicherung kopiert. Jetzt in der anderen App einfügen.'); } catch { open(`<div class="body"><h2>Sicherung</h2><p class="soft">Markiere den ganzen Text und kopiere ihn.</p><textarea readonly aria-label="Sicherungstext">${esc(t)}</textarea></div>`, 'bk'); } },
  bin: () => open('<div class="body"><h2>Sicherung laden</h2><p class="soft">Vorhandene Pläne und Fotos bleiben erhalten.</p><label class="btn full">Datei auswählen<input type="file" id="bfile" class="vh" accept=".json,application/json"></label><p class="soft">Oder füge hier einen kopierten Text ein:</p><textarea id="btext" aria-label="Sicherungstext"></textarea><p id="berr" role="alert" style="color:var(--red)"></p><button class="btn full" data-a="bok">Übernehmen</button></div>', 'bk'),
  bok: () => { try { const n = restore($('#btext').value, (e) => !!BY[e]); F = F0(); close(); paint(farbe()); figurSicher(); render(true); toast(`Übernommen: ${n.plan} ${n.plan === 1 ? 'Plan' : 'Pläne'}, ${n.log} ${n.log === 1 ? 'Training' : 'Trainings'}`); } catch { $('#berr').textContent = 'Das ist keine vollständige Sicherung. Kopiere sie noch einmal und füge den ganzen Text ein.'; } },
  spin: () => { if (!stage.st) return; stage.st.yaw += 45; stage.st.view(); stage.frame(); }, hold: () => { stage.force = !stage.run; stage.play(!stage.run); holdBtn(); }, up: (v) => move(+v, -1), down: (v) => move(+v, 1),
  lvl: () => open(`<div class="body"><h2>Mein Level</h2>${levelOpts()}</div>`, 'lvl'), setlv: (v) => { setPrefs({ level: +v }); F = F0(); if (dlg.open) soft(); else render(true); toast(`Level: ${LEVELS[v]}. Übungen und Pläne sind angepasst.`); },
  tab: (v) => { if (v === V.tab && !V.page) { if (scrollY > 4) return scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); return; } stelle[V.tab + (V.seg || '')] = scrollY; go({ tab: v, page: '' }); scrollTo(0, stelle[v + (V.seg || '')] || 0); }, // jeder Bereich merkt sich seine Stelle
  seg: (v) => { if ((V.seg || 'plaene') === v) return; V.seg = v; render(true); scrollTo(0, 0); }, alleE: () => go({ page: 'einheiten' }),
  neu: () => open(`<div class="body"><h2>Neuer Plan</h2><div class="group"><button class="opt st" data-a="auto">${T('wand')}<span>Automatisch<small>Nach Zeit, Ziel und Level</small></span>${I('chev')}</button><button class="opt st" data-a="new">${T('hand')}<span>Selbst wählen<small>Übung für Übung</small></span>${I('chev')}</button></div></div>`, 'neu'),
  inst: () => open(`<div class="body"><h2>Als App installieren</h2><ol class="steps"><li>Tippe im Browser auf „Teilen“.</li><li>Wähle „Zum Home-Bildschirm“.</li><li>Öffne Tendu einmal mit Internet. Danach läuft es auch ohne.</li></ol><button class="btn full" data-a="close">Verstanden</button></div>`, 'inst'),
  auto: () => { auto = null; close(); go({ page: 'auto' }); }, aback: () => { auto = null; render(); },
  new: () => { close(); const id = newPlan(freeName('Mein Plan')); go({ page: 'edit', id }); }, edit: (v) => go({ page: 'edit', id: v }),
  leave: () => { const p = V.page === 'edit' && get(V.id); if (p && !p.items.length && /^Mein Plan( \d+)?$/.test(p.n)) del(p.id); go({ page: '' }); },
  tpl: (v) => { const t = plan(v); open(`<div class="body"><div><h2>${t.n}</h2><p class="soft">${ptime(t)}</p></div><div>${t.items.map((it) => `<div class="plan" style="grid-template-columns:64px 1fr auto;padding:7px 0"><span class="pic" style="height:58px">${img(it.e)}</span><b>${BY[it.e].n}</b><span class="soft sm">${amount(it)}</span></div>`).join('')}</div><div class="acts" style="position:sticky;bottom:0;background:var(--bg);padding-block:8px"><button class="btn o" data-a="copy" data-v="${v}">Übernehmen</button><button class="btn" data-a="start" data-v="${v}">${I('play')}Starten</button></div></div>`, 'tpl'); },
  copy: (v) => { const t = plan(v), id = newPlan(freeName(t.n), structuredClone(t.items), t.rest); close(); go({ page: 'edit', id }); toast('Plan übernommen, du kannst ihn frei ändern'); },
  play: () => { // Knopf in der Mitte der Leiste: immer der nächste Schritt
    const w = offen(), pr = X.hero(), p = list('plan').sort((a, b) => b.u - a.u).find((x) => x.items.length) || vorlagen()[0];
    if (w) return A.wja(); if (!pr) return start(structuredClone(p)); if (pr.tag !== undefined) return A.ptag(pr.tag);
    open(`<div class="body"><div><h2>${pr.h}</h2><p class="soft">${pr.t}</p></div><div class="plan" style="grid-template-columns:84px 1fr;border:0"><span class="pic">${img(p.items[0].e)}</span><span><b>${esc(p.n)}</b><br><span class="soft">${mins(planTime(p))}, ${p.items.length} Übungen</span></span></div><div class="acts"><button class="btn o" data-a="close">Heute nicht</button><button class="btn" data-a="start" data-v="${esc(p.id)}">${I('play')}Starten</button></div></div>`, 'play');
  },
  start: (v) => start(structuredClone(plan(v))), one: (v) => start({ n: BY[v].n, rest: 8, items: [item(v)] }),
  close: () => soft(), ex: exSheet, fav: (v) => { const f = fav(); if (f.has(v)) f.delete(v); else f.add(v); setPrefs({ fav: [...f] }); const on = f.has(v), b = $('[data-a=fav]', dlg); b.setAttribute('aria-pressed', on); $('svg', b).style.cssText = on ? 'fill:var(--red);stroke:var(--red)' : ''; },
  addto: addTo, addp: (v, x) => { let id = v; if (!id) id = newPlan(freeName('Mein Plan')); const p = structuredClone(get(id)); p.items.push(item(x)); put(id, p); close(); toast(`Zu „${p.n}“ hinzugefügt`); },
  pick: () => { F = F0(); go({ page: 'pick' }); },
  padd: (v, x, b) => { const p = structuredClone(get(V.id)); p.items.push(item(v)); put(V.id, p); if (dlg.open) { close(); toast(`${BY[v].n} hinzugefügt`); return; } b.classList.add('on'); b.textContent = p.items.filter((i) => i.e === v).length; $('.bar .btn').textContent = `Fertig, ${p.items.length} im Plan`; toast(`${BY[v].n} hinzugefügt`, () => { const q = structuredClone(get(V.id)), i = q.items.map((y) => y.e).lastIndexOf(v); if (i >= 0) q.items.splice(i, 1); put(V.id, q); render(true); }); },
  filter: () => open(filterSheet(), 'filter'), fz: (v) => { F.z = v; F.fav = false; oben(); }, ffav: () => { F.fav = !F.fav; F.z = ''; oben(); },
  fset: (v) => { const [k, x] = v.split(':'); if (Array.isArray(F[k])) F[k] = F[k].includes(x) ? F[k].filter((y) => y !== x) : [...F[k], x]; else F[k] = F[k] === x ? '' : x; open(filterSheet(), 'filter'); },
  fmine: () => { F.mine = !F.mine; oben(); }, fclear: () => { F = { ...F0(), mine: false }; if (dlg.open) open(filterSheet(), 'filter'); else oben(); },
  val: (v, x, b) => { const p = structuredClone(cur()); bump(p, +v, +x); save(p); b.parentNode.querySelector('output').textContent = p.items[+v].v; $('#ptime').textContent = ptime(p); },
  rest: (v, x, b) => { const p = structuredClone(cur()); p.rest = Math.min(60, Math.max(5, Math.round((p.rest + +x) / 5) * 5)); save(p); b.parentNode.querySelector('output').textContent = `${p.rest} s`; $('#ptime').textContent = ptime(p); },
  rowm: (v) => { const p = cur(), e = BY[p.items[+v].e]; open(`<div class="body"><h2>${e.n}</h2><div><button class="opt" data-a="ex" data-v="${e.id}">Anleitung ansehen</button>${V.page === 'auto' ? `<button class="opt" data-a="swap" data-v="${v}">Gegen ähnliche Übung tauschen</button>` : `<button class="opt" data-a="dup" data-v="${v}">Verdoppeln</button>`}${+v ? `<button class="opt" data-a="up" data-v="${v}">Nach oben</button>` : ''}${+v < p.items.length - 1 ? `<button class="opt" data-a="down" data-v="${v}">Nach unten</button>` : ''}<button class="opt" style="color:var(--red)" data-a="rm" data-v="${v}">Aus dem Plan entfernen</button></div></div>`, 'row'); },
  rm: (v) => remove(+v), dup: (v) => { const p = structuredClone(cur()); p.items.splice(+v, 0, { ...p.items[+v] }); save(p); close(); },
  swap: (v) => { const p = structuredClone(auto); if (!swap(p, +v, autoOpts())) { close(); toast('Keine passende Alternative gefunden'); return; } auto = p; close(); toast(`Neu im Plan: ${BY[p.items[+v].e].n}`); },
  pmenu: () => open('<div class="body"><h2>Plan</h2><div><button class="opt" data-a="pdup">Plan duplizieren</button><button class="opt" style="color:var(--red)" data-a="pdel">Plan löschen</button></div></div>', 'pm'),
  pdup: () => { const p = get(V.id), id = newPlan(freeName(p.n), structuredClone(p.items), p.rest); V.id = id; close(); toast('Kopie erstellt'); },
  pdel: () => { const p = del(V.id); V.page = ''; close(); toast(`„${p.n}“ gelöscht`, () => { put(p.id, p); render(true); }); },
  ag: (v) => { const g = prefs().auto.goals; setAuto({ goals: !v ? [] : g.includes(v) ? g.filter((x) => x !== v) : [...g, v] }); }, al: (v) => { setPrefs({ level: +v }); F = F0(); render(true); }, ah: (v) => setAuto({ hold: +v }), ak: (v) => setAuto({ kraft: !!+v }),
  aort: (v) => { setOrt(v); render(true); }, fort: (v) => { const o = v.split(':')[1]; if (o !== ob.ort) Object.assign(ob, ortWechsel(o, ob.ort, ob.eq, ob.eqs), { ort: o }); drawFlow(''); },
  ort: () => open(`<div class="body"><h2>Wo trainierst du?</h2><div class="picks">${ortWahl('ortset', prefs().ort)}</div>${prefs().ort ? `<h3>Was hast du dort?</h3><div class="sw">${Object.keys(EQUIP).map((k) => `<button role="switch" data-a="orteq" data-v="${k}" aria-checked="${prefs().auto.eq.includes(k)}">${eqPic(k)}<span>${eqName(k)}</span><i aria-hidden="true"></i></button>`).join('')}</div><p class="soft sm">Automatische Pläne nehmen nur Übungen, für die alles da ist. Jeder Ort merkt sich seine Auswahl.</p>` : ''}<button class="btn full" data-a="close">Fertig</button></div>`, 'ort'),
  ortset: (v) => { setOrt(v.split(':')[1]); render(true); A.ort(); }, orteq: (v) => { A.aq(v); A.ort(); },
  aq: (v) => { const q = prefs().auto.eq; setAuto({ eq: q.includes(v) ? q.filter((x) => x !== v) : [...q, v] }); },
  gen: async () => {
    const o = { ...autoOpts(), fav: fav() }; if (auto) { auto = generate(o); render(); slide('mix'); return; }
    let a; flow.hidden = false; lock2(true);
    const ok = await loader(flow, { title: 'Dein Plan wird erstellt', ms: 2400, steps: [{ t: `Übungen für ${o.min} Minuten auswählen`, run: () => { a = generate(o); } }, { t: 'Reihenfolge und Pausen abstimmen', run: () => preload(a ? a.items.map((i) => i.e) : []) }, { t: 'Aufwärmen und Ausklang einplanen' }] });
    flow.hidden = true; flow.innerHTML = ''; lock2(false); if (ok) { auto = a; render(); slide('push'); }
  },
  fsel: (v) => { const [k, x] = v.split(':'); if (Array.isArray(ob[k])) ob[k] = ob[k].includes(x) ? ob[k].filter((y) => y !== x) : [...ob[k], x]; else ob[k] = +x; drawFlow(''); },
  fnext: () => { if (ob.step === 1) lookNimm(); if (ob.step === 0 && prefs().jingle !== false) accord(); if (ob.step === STEPS.length - 1) return finishFlow(); ob.step++; drawFlow('in'); }, fback: () => { if (ob.step === 1) lookNimm(); ob.step--; drawFlow('out'); },
  flater: () => { setPrefs({ onb: 1 }); closeFlow(); render(); }, fhome: () => { closeFlow(); render(); }, fstart: (v) => { closeFlow(); A.start(v); }, again: () => { ob = null; openFlow(1); },
  replay: () => { soft(); replay(prefs().jingle !== false); },
  farbe: () => open(`<div class="body"><h2>Farbwelt</h2>${farben()}</div>`, 'farbe'), setfarbe: (v) => { setPrefs({ farbe: v }); paint(v); leiste(); if (figur() !== STANDARD) { close(); figurSicher(); return; } render(true); soft(); toast(`Farbwelt: ${THEMES[v][0]}`); },
  wgoal: () => open(`<div class="body"><h2>Wochenziel</h2><div class="picks">${[2, 3, 4, 5, 7].map((n) => pickRow('w', n, prefs().week === n, n === 7 ? 'Jeden Tag' : `${n} Trainings`).replace('fsel', 'wset')).join('')}</div></div>`, 'week'), wset: (v) => { setPrefs({ week: +v.split(':')[1] }); soft(); },
  asave: () => { const id = newPlan(autoName(), auto.items, auto.rest); auto = null; go({ page: 'edit', id }); toast('Plan gespeichert'); }, astart: () => start({ n: autoName(), ...structuredClone(auto) }),
  dlog: (v) => { const p = del(v); render(true); toast('Eintrag gelöscht', () => { put(p.id, p); render(true); }); },
  undo: () => { toastEl.classList.remove('on'); undo?.(); },
  // Player
  info, pp: () => { if (R.paused || !frisch()) pause(!R.paused); }, skip: () => { if (R.ph !== 'rest') return; weiter(); enter(R.k, 'work'); }, ok: () => { if (frisch()) return; if (R.ph !== 'work' || (BY[R.steps[R.k].it.e].ty === 't' && R.left > R.total / 2)) return A.nx(); /* Countdown oder noch nicht halb gehalten: überspringen, sonst zählt sie */ weiter(); done(true); },
  nx: () => { weiter(); enter(R.k + 1, 'rest', true); }, pv: () => { weiter(); enter(R.ph === 'work' ? R.k : Math.max(0, R.k - 1), 'rest', true); },
  snd: () => A.tonNeu(1),
  quit: () => { pause(true); open(`<div class="body"><h2>Training beenden?</h2><p class="soft">${R.done.size ? 'Was du bis jetzt geschafft hast, kommt in deinen Verlauf.' : 'Du hast noch keine Übung abgeschlossen.'}</p><div class="acts"><button class="btn o" data-a="qyes">Beenden</button><button class="btn" data-a="qno">Weiter üben</button></div></div>`, 'quit'); },
  qyes: () => { log(); if (R.done.size) { X.fertig(R); neueErfolge(prefs().week); } close(); bye(); }, qno: () => { close(); pause(false); }, bye, keep: () => { newPlan(freeName(R.p.n), R.p.items, R.p.rest); bye(); toast('Unter „Meine Pläne“ gespeichert'); },
  danach, knips: () => { // nach dem Training oder im Fotovergleich
    const da = R?.fin ? Object.keys(MOTIV).find((k) => R.p.items.some((i) => i.e === MOTIV[k][1])) : '', b = $('.ffoto', player); ac = wach(true);
    kameraAuf({ motive: MOTIV, start: da || X.motiv(), prefs, setPrefs, ton: (f) => tone(f, .14, .22), zu: (n) => { ruhe(1500); if (R?.fin) { if (n && b?.isConnected) { R.fotos = (R.fotos || 0) + n; b.querySelector('b').textContent = R.fotos === 1 ? '1 Foto gespeichert' : `${R.fotos} Fotos gespeichert`; b.querySelector('small').textContent = 'Du findest sie unter Fortschritt'; } } else X.ladFotos(); } });
  },
  ...X.A,
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { if (!dlg.contains(b) || b.dataset.a === 'ton') last = { a: b.dataset.a, v: b.dataset.v || '', x: b.dataset.x || '' }; moved = true; if (/^(tab|seg|chip|f[a-z]+|ton|mstil|lvl.*|urteil|pack|fav|padd|setfarbe)$/.test(b.dataset.a)) ruck(); A[b.dataset.a]?.(b.dataset.v, b.dataset.x, b); } });
document.addEventListener('input', (e) => {
  if (e.target.id === 'q') { F.q = e.target.value; abgleich($('#cards'), cards(V.page === 'pick')); }
  if (e.target.id === 'arange') { $('#amin').textContent = e.target.value; minFill(e.target); }
  if (e.target.id === 'fmin') { ob.min = +e.target.value; $('#fnum').textContent = ob.min; $('#finf').textContent = minInfo(ob.min); minFill(e.target); }
  if (e.target.id === 'pname') { const p = get(V.id); put(V.id, { ...p, n: e.target.value.trim() || 'Mein Plan' }); }
});
document.addEventListener('change', (e) => { if (e.target.id === 'arange') setPrefs({ auto: { ...prefs().auto, min: +e.target.value } }); });

// ---------- Start ----------
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ V, F, auto, ob }));
// Kommen die eigenen Bilder verspätet aus dem Speicher, tauscht die Seite sie sofort ein, nicht erst beim nächsten Tippen
const nachher = () => { if (flow.hidden && player.hidden && !dlg.open && !drag) render(true); };
// Der Vorhang öffnet sich erst, wenn die sichtbaren Bilder fertig sind (höchstens 2 Sekunden)
const bereit = (wo) => Promise.race([Promise.all([...wo.querySelectorAll('img')].filter((i) => i.getBoundingClientRect().top < innerHeight).map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 2000))]);
const boot = async (d) => {
  const t0 = performance.now(), klang = prefs().jingle !== false;
  paint(farbe()); if (d?.V) document.getElementById('splash')?.remove(); else sound(klang);
  if (d?.V) { V = d.V; F = { ...F0(), ...d.F }; auto = d.auto || null; }
  altes(); if (figur() !== STANDARD) { let da = false; const l = lade(figur(), farbe()).catch(() => false).then((ok) => { if (da && ok) nachher(); }); await Promise.race([l, new Promise((r) => setTimeout(r, 1500))]); da = true; }
  neueErfolge(prefs().week); if (V.page === 'fotos') X.ladFotos();
  render(); if (d?.neu) scrollTo(0, d.y || 0);
  connect(() => { paint(farbe()); if (ob?.step === 0 && !moved && prefs().onb) closeFlow(); if (flow.hidden && player.hidden && !dlg.open && !drag && !/^(pname|q|arange|lq|mvol)$/.test(document.activeElement?.id)) render(true); });
  if (window.claude && !prefs().onb) for (let i = 0; i < 25 && !status.cloud; i++) await new Promise((r) => setTimeout(r, 100)); // erst schauen, ob im Konto schon etwas liegt
  if (d?.ob) { ob = d.ob; openFlow(); } else if (!prefs().onb) openFlow();
  await bereit(main); await off(LEN - (performance.now() - t0)); setTimeout(() => player.hidden && leiste(), 700);
  if (figur() !== STANDARD && !eigen('_tanz') && flow.hidden) await figurSicher();
  if (prefs().onb && flow.hidden && player.hidden && !dlg.open && offen()) wfrag();
  new Image().src = pic('_tanz');
  setTimeout(() => stage.load().catch(() => {}), 1200);
};
beruehrung({ wach: () => { if (R && !R.fin && !R.paused && (!ac || ac.state !== 'running')) ac = wach(toeneAn()); } });
haltFest(); document.addEventListener('touchstart', () => {}, { passive: true }); // aktiviert :active auf iOS
// Leiste wird beim Herunterscrollen kleiner und kommt beim Hochscrollen zurück
let sy = 0; addEventListener('scroll', () => { const y = Math.max(0, scrollY), d = y - sy; if (Math.abs(d) < 8) return; sy = y; $('#nav').classList.toggle('min', d > 0 && y > 60 && y + innerHeight < document.body.scrollHeight - 40); }, { passive: true });
gestures({ dlg, closed: soft, main, canBack: () => standalone && !!V.page && !dlg.open && player.hidden && flow.hidden && !drag, back: () => { $('.head .ic', main)?.click(); } });
if (hot?.ready) hot.ready(boot); else { const r = hot?.data ? null : restored(); boot(hot?.data || (r && { ...r, neu: 1 })); }
