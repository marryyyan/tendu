import { EX, BY, GROUPS, GOALS, MUSCLES, EQUIP, LEVELS, LEVEL_INFO, WORDS } from './exercises.js';
import { TEMPLATES, planTime, secs, item, generate, swap, SWITCH } from './plans.js';
import { S, list, get, put, del, uid, connect, status, backup, restore } from './store.js';
import { THEMES, paint, mark } from './logo.js';
import { loader, gestures } from './flow.js';
import { autoUpdate, restored } from './update.js';
import { LEN, sound, accord, off, replay } from './intro.js';

const $ = (q, r = document) => r.querySelector(q);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = { ok: '<path d="M5 12.5l4.500 4.500L19 7.500"/>', wand: '<path d="M5 19L15 9M17 3v4M15 5h4M19.500 11v3M18 12.500h3M8 4v3M6.500 5.500h3"/>', heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>', play: '<path d="M7 4.5v15l12-7.5z"/>', pause: '<path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M6 5l9 7-9 7zM18.5 5v14"/>', prev: '<path d="M18 5l-9 7 9 7zM5.5 5v14"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', filt: '<path d="M4 7h16M7 12h10M10 17h4"/>', grip: '<path d="M8 7h8M8 12h8M8 17h8"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>', bin: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>', turn: '<path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L20 9.5M20 4.5v5h-5M19.5 12a7.5 7.5 0 0 1-13 5.1L4 14.500M4 19.5v-5h5"/>', snd: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 10l4.500 4.500M20.500 10L16 14.500"/>', list: '<path d="M5 6h14M5 12h14M5 18h9"/>', stat: '<path d="M5 20v-7M12 20V5M19 20v-10"/>', bow: '<path d="M4 20h16M6 20c0-6 3-7 6-8s5-3 6-8M9.500 7a2 2 0 1 0 .01 0"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>' };
const I = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const pic = (id) => `thumbs/${farbe()}/${id}.webp`; // Bilder liegen je Farbwelt bereit
const img = (id) => `<img src="${pic(id)}" alt="" loading="lazy">`;
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const mins = (s) => `${Math.max(1, Math.round(s / 60))} Min.`;
const amount = (it) => (BY[it.e].ty === 't' ? `${it.v} s` : `${it.v} ×`) + (BY[it.e].s ? ' je Seite' : '');
const prefs = () => ({ fav: [], sound: true, voice: false, auto: { min: 20, goals: [], lv: 2, eq: [], hold: 1, kraft: true }, ...(get('prefs') || {}) });
const setPrefs = (p) => put('prefs', { ...prefs(), ...p, k: 'prefs' });
const level = () => prefs().level ?? null; // 0–3, null = noch nicht gewählt
const autoOpts = () => { const a = prefs().auto; return { ...a, lv: level() ?? a.lv }; };
const fav = () => new Set(prefs().fav);

// ---------- Zustand ----------
const F0 = () => ({ q: '', z: '', m: [], lv: [], eq: [], ty: '', g: '', fav: false, mine: level() !== null });
let V = { tab: 'training', page: '', id: '' }, F = F0(), auto = null, pickTo = null, sheet = '';
const TABS = { training: ['Training', 'bow'], uebungen: ['Übungen', 'list'], verlauf: ['Verlauf', 'stat'] };
const toastEl = $('#toast'), main = $('#main'), dlg = $('#sheet');

function render(keep) {
  const y = scrollY;
  $('#nav').hidden = !!V.page;
const nav = $('#nav'); if (!nav.firstChild) nav.innerHTML = `<div class="tabs glass"><i class="lens" aria-hidden="true"></i>${Object.entries(TABS).map(([k, [n, i]]) => `<button data-a="tab" data-v="${k}">${I(i)}<span>${n}</span></button>`).join('')}</div><button class="srch glass" data-a="srch" aria-label="Übungen suchen">${I('find')}</button>`;
  nav.style.setProperty('--i', Object.keys(TABS).indexOf(V.tab)); nav.classList.remove('min');
  nav.querySelectorAll('[data-a=tab]').forEach((b) => { if (b.dataset.v === V.tab && !V.page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  main.innerHTML = V.page === 'edit' ? edit() : V.page === 'auto' ? autoPage() : V.page === 'pick' ? library(true) : V.tab === 'uebungen' ? library() : V.tab === 'verlauf' ? history() : home();
  scrollTo(0, keep ? y : 0);
  if (keep) refocus(main); else { const h = $('h1', main); if (h && moved) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
// Nach jedem Neuzeichnen bleibt der Fokus auf demselben Bedienelement (Tastatur, Screenreader)
let last = null, moved = false;
function refocus(root) {
  if (dlg.open || !last || (document.activeElement && document.activeElement !== document.body)) return;
  [...root.querySelectorAll(`[data-a="${last.a}"]`)].find((b) => (b.dataset.v || '') === last.v && (b.dataset.x || '') === last.x)?.focus({ preventScroll: true });
}
const go = (v) => { toastEl.classList.remove('on'); const was = V; V = { ...V, ...v }; render(); slide(!was.page && V.page || was.page === 'edit' && V.page === 'pick' ? 'push' : was.page && !V.page || was.page === 'pick' ? 'pop' : 'fade'); };
const slide = (n) => { main.className = ''; void main.offsetWidth; main.className = n; };
main.addEventListener('animationend', (e) => { if (e.target === main) main.className = ''; });

// ---------- Training (Start) ----------
const planRow = (p, own) => `<div class="plan"><span class="pic">${p.items[0] ? img(p.items[Math.min(p.items.length - 1, Math.floor(p.items.length * .6))].e) : ''}</span>
  <button class="t" data-a="${own ? 'edit' : 'tpl'}" data-v="${esc(p.id)}"><h3>${esc(p.n)}</h3><span class="soft sm">${p.items.length ? `${mins(planTime(p))}, ${p.items.length} Übungen${own ? '' : `, ${LEVELS[p.lv]}`}` : 'Noch leer'}</span></button>
  <button class="go" data-a="start" data-v="${esc(p.id)}" aria-label="${esc(p.n)} starten" ${p.items.length ? '' : 'disabled style="opacity:.35"'}>${I('play')}</button></div>`;
const farbe = () => (THEMES[prefs().farbe] ? prefs().farbe : 'lavendel');
const farben = () => `<div class="farben">${Object.entries(THEMES).map(([k, [n, t, bg, fg, pop]]) => `<button data-a="setfarbe" data-v="${k}" aria-pressed="${farbe() === k}"><svg viewBox="-370 -960 1320 1060" style="background:${bg}" aria-hidden="true">${mark(fg, pop)}</svg><span><b>${n}</b><span>${t}</span></span>${farbe() === k ? '<span class="ok">Aktiv</span>' : ''}</button>`).join('')}</div>`;
const levelOpts = () => `<div class="lvls">${Object.entries(LEVELS).map(([k, n]) => `<button data-a="setlv" data-v="${k}" aria-pressed="${level() === +k}"><b>${n}</b><span>${LEVEL_INFO[k]}</span></button>`).join('')}</div>`;
const week = () => { // Mo–So mit Minuten je Tag
  const l = list('log'), now = day(Date.now()), mon = new Date(now); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
  const d = Array.from({ length: 7 }, (_, i) => { const x = new Date(mon); x.setDate(x.getDate() + i); return [x, l.filter((s) => +day(s.t) === +x).reduce((a, s) => a + s.s, 0) / 60]; });
  return { d, now, n: l.filter((s) => day(s.t) >= mon).length };
};
const goalText = (n) => { const g = prefs().week; return g ? (n >= g ? `Wochenziel geschafft: ${n} von ${g}` : `${n} von ${g} Einheiten`) : `${n} ${n === 1 ? 'Einheit' : 'Einheiten'}`; };
const tplCard = (p) => `<div class="tc"><button class="t" data-a="tpl" data-v="${p.id}"><span class="pic">${img(p.items[Math.floor(p.items.length * .6)].e)}</span><h3>${p.n}</h3><span class="soft sm">${mins(planTime(p))}, ${LEVELS[p.lv]}</span></button><button class="go" data-a="start" data-v="${p.id}" aria-label="${p.n} starten">${I('play')}</button></div>`;
function home() {
  const own = list('plan').sort((a, b) => b.u - a.u), lv = level(), fit = TEMPLATES.filter((t) => lv === null || t.lv <= lv).sort((a, b) => (lv === null ? 0 : b.lv - a.lv)), more = TEMPLATES.filter((t) => !fit.includes(t));
  const mine = own.find((p) => p.items.length), top = mine || fit[0], w = week();
  return `<header class="large"><p class="soft">${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>Heute</h1></header>
  <div class="hero"><img src="${pic('_hero')}" alt=""><button class="t" data-a="${mine ? 'edit' : 'tpl'}" data-v="${esc(top.id)}"><h2>${esc(top.n)}</h2><span>${mins(planTime(top))}, ${top.items.length} Übungen</span></button><button class="btn" data-a="start" data-v="${esc(top.id)}">${I('play')}Training starten</button></div>
  <section class="sec"><div class="wk"><b>${goalText(w.n)}</b><span class="soft sm">diese Woche</span><ol aria-hidden="true">${w.d.map(([x, m]) => `<li class="${m ? 'on' : ''}${+x === +w.now ? ' now' : ''}"><i></i>${x.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</li>`).join('')}</ol></div></section>
  ${lv === null ? `<section class="sec"><header><h2>Wo stehst du gerade?</h2></header>${levelOpts()}</section>` : ''}
  ${install()}
  <section class="sec"><header><h2>Neuer Plan</h2></header><div class="two"><button class="tile" data-a="auto">${I('wand')}<b>Automatisch</b><span>nach Zeit und Ziel</span></button><button class="tile" data-a="new">${I('list')}<b>Selbst wählen</b><span>Übung für Übung</span></button></div></section>
  <section class="sec"><header><h2>Meine Pläne</h2></header>
  ${own.length ? own.map((p) => planRow(p, true)).join('') : '<p class="soft">Hier erscheinen deine Pläne, sobald du einen erstellst oder eine Vorlage übernimmst.</p>'}</section>
  <section class="sec"><header><h2>${lv === null ? 'Vorlagen' : 'Vorlagen für dich'}</h2></header><div class="hs">${fit.map(tplCard).join('')}</div></section>
  ${more.length ? `<section class="sec"><header><h2>Für später</h2></header><div class="hs">${more.map(tplCard).join('')}</div></section>` : ''}
  <section class="sec"><header><h2>Einstellungen</h2></header><div class="group">${lv === null ? '' : `<button class="opt" data-a="lvl"><span>Mein Level: ${LEVELS[lv]}</span><span class="lnk" style="line-height:44px">Ändern</span></button>`}
  <button class="opt" data-a="wgoal"><span>Wochenziel: ${prefs().week ? `${prefs().week} Einheiten` : 'keins'}</span><span class="lnk" style="line-height:44px">Ändern</span></button><button class="opt" data-a="farbe"><span>Farbwelt: ${THEMES[farbe()][0]}</span><span class="lnk" style="line-height:44px">Ändern</span></button><button class="opt" data-a="start0"><span>Startanimation und Startton</span><span class="lnk" style="line-height:44px">Öffnen</span></button><button class="opt" data-a="again"><span>Startfragen neu beantworten</span></button></div></section>`;
}

// ---------- Einrichtung ----------
const flow = $('#flow'), GPIC = { spagat: ['laengsspagat', 'Ein Bein vorn, eins hinten'], quer: ['querspagat', 'Beide Beine zur Seite'], arabesque: ['arabesque', 'Rücken und Bein nach hinten'], dehors: ['schmetterling', 'Beine aus der Hüfte drehen'], spann: ['spannhand', 'Schöner Bogen im Fuß'], bras: ['portdebras', 'Weiche Arme, offene Schultern'] };
let ob = null;
// Icons der Startfragen: kleine Figuren wie im Logo (Kopf farbig), Hilfsmittel als Linien
const fig = (x, y, d) => `<svg class="pi" viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/><circle cx="${x}" cy="${y}" r="3"/></svg>`;
const LPIC = [fig(13, 7.5, 'M12.500 13.500C10.500 16 9 20 9 25.500H27.500M12.500 14.500L21 20.500'), fig(16, 5.5, 'M16 11V19.500M8.500 18C10 14.500 12.500 12 16 12S22 14.500 23.500 18M16 19.500L12.500 28.500H9M16 19.500L19.500 28.500H23'), fig(16, 7.5, 'M16 13V20V29M16 20L26.500 28M16 13.500C8 12.500 7.500 4.500 13 2.500M16 13.500C24 12.500 24.500 4.500 19 2.500'), fig(9.5, 7, 'M10.500 12.500C11 15.500 12.500 18 15 19.500V29.500M15 19.500C20 19 25 16 29 10.500M10.500 13L2.500 14')];
const EPIC = { stange: 'M3 8H21M6.500 8V20M17.500 8V20M4.500 20H8.500M15.500 20H19.500', wand: 'M4 5H20V19H4ZM4 9.700H20M4 14.300H20M10 5V9.700M15 9.700V14.300M9 14.300V19', block: 'M4 9L14 6L20 8.500V15.500L10 18.500L4 16ZM4 9L10 11.500L20 8.500M10 11.500V18.500', band: 'M12 12C9 6.500 3 7 3 12S9 17.500 12 12S21 7 21 12S15 17.500 12 12', stuhl: 'M7 3V21M7 13H17V21M7 4H10V13', ball: 'M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4M7.500 10C8.200 8.500 9.500 7.500 11 7.300' };
const eqPic = (k) => `<svg class="pi" viewBox="0 0 24 24" aria-hidden="true"><path d="${EPIC[k]}"/></svg>`;
const wkPic = (n) => `<svg class="pi wk" viewBox="0 0 32 32" aria-hidden="true">${[...Array(7)].map((_, i) => `<circle class="${i < n ? 'on' : ''}" cx="${i < 4 ? 5 + i * 7.3 : 8.700 + (i - 4) * 7.3}" cy="${i < 4 ? 12 : 20}" r="2.900"/>`).join('')}</svg>`;
const minInfo = (m) => (m <= 5 ? 'Kurz zwischendurch' : m <= 10 ? 'Guter Einstieg' : m <= 15 ? 'Mit Zeit für jede Seite' : m <= 25 ? 'Ausgewogen' : m <= 40 ? 'Ausführlich' : 'Volles Programm');
const pickRow = (k, v, on, t, s, ic = '') => `<button data-a="fsel" data-v="${k}:${v}" aria-pressed="${on}">${ic}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><i aria-hidden="true">${I('ok')}</i></button>`;
const STEPS = [
  () => `<div class="intro"><img src="${pic('_hero')}" alt="Tänzerin im stehenden Bogen"><h1>Beweglich werden, Schritt für Schritt</h1><p class="soft">Fünf kurze Fragen, dann stellen wir deinen ersten Plan zusammen.</p></div>`,
  () => `<h1>Wie viel Erfahrung hast du mit Ballett?</h1><div class="picks">${Object.entries(LEVELS).map(([k, n]) => pickRow('level', k, ob.level === +k, n, LEVEL_INFO[k], LPIC[k])).join('')}</div>`,
  () => `<h1>Was möchtest du erreichen?</h1><p class="soft">Wähle so viel du magst. Ohne Auswahl trainierst du den ganzen Körper.</p><div class="gpick">${Object.entries(GOALS).map(([k, n]) => `<button data-a="fsel" data-v="goals:${k}" aria-pressed="${ob.goals.includes(k)}"><img src="${pic(GPIC[k][0])}" alt=""><b>${n}</b><small>${GPIC[k][1]}</small><i aria-hidden="true">${I('ok')}</i></button>`).join('')}</div>`,
  () => `<h1>Wie lange möchtest du pro Einheit üben?</h1><div class="mins"><p aria-hidden="true"><span id="fnum">${ob.min}</span> Minuten</p><p class="soft" id="finf" aria-hidden="true">${minInfo(ob.min)}</p><input type="range" class="rng" id="fmin" min="5" max="60" step="5" value="${ob.min}" aria-label="Minuten pro Einheit"><div class="soft sm" aria-hidden="true"><span>5</span><span>20</span><span>40</span><span>60</span></div></div>`,
  () => `<h1>Wie oft pro Woche?</h1><p class="soft">Lieber regelmäßig und kurz als selten und lang. Das Ziel kannst du jederzeit ändern.</p><div class="picks">${[2, 3, 4, 5, 7].map((n) => pickRow('week', n, ob.week === n, n === 7 ? 'Jeden Tag' : `${n} Mal`, '', wkPic(n))).join('')}</div>`,
  () => `<h1>Was hast du zu Hause?</h1><p class="soft">Eine Matte oder ein Teppich reicht. Alles andere ist ein Extra.</p><div class="sw">${Object.entries(EQUIP).map(([k, n]) => `<button role="switch" data-a="fsel" data-v="eq:${k}" aria-checked="${ob.eq.includes(k)}">${eqPic(k)}<span>${n}</span><i aria-hidden="true"></i></button>`).join('')}</div>`,
];
const minFill = (r) => { r.style.setProperty('--p', `${(r.value - r.min) / (r.max - r.min) * 100}%`); r.setAttribute('aria-valuetext', `${r.value} Minuten, ${minInfo(+r.value)}`); };
const lock2 = (on) => { main.inert = $('#nav').inert = on; document.body.style.overflow = on ? 'hidden' : ''; };
function openFlow(step = 0) { const p = prefs(), a = p.auto; ob ||= { step, level: p.level ?? null, goals: [...a.goals], min: p.level != null ? a.min : 10, week: p.week || null, eq: [...a.eq] }; flow.hidden = false; lock2(true); drawFlow(''); }
function closeFlow() { flow.hidden = true; flow.innerHTML = ''; ob = null; lock2(false); }
function drawFlow(dir) {
  const s = ob.step, n = STEPS.length - 1, need = s === 1 ? ob.level === null : s === 4 ? !ob.week : false, y = $('.fb', flow)?.scrollTop || 0;
  flow.innerHTML = `<div class="ft">${s ? `<button class="ic" data-a="fback" aria-label="Zurück">${I('back')}</button><div class="fp" role="progressbar" aria-label="Frage ${s} von ${n}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${s}"><i style="width:${s / n * 100}%"></i></div><span class="soft sm" aria-hidden="true">${s} von ${n}</span>` : '<span class="sp"></span><button class="lnk" data-a="flater">Später</button>'}</div>
  <div class="fb ${dir}">${STEPS[s]()}</div><div class="fa"><button class="btn full" data-a="fnext" ${need ? 'disabled' : ''}>${s === 0 ? "Los geht’s" : s === n ? 'Plan erstellen' : 'Weiter'}</button></div>`;
  if ($('#fmin')) minFill($('#fmin'));
  if (dir || !moved) { const h = $('h1', flow); h.tabIndex = -1; h.focus({ preventScroll: true }); } else { $('.fb', flow).scrollTop = y; if (last) [...flow.querySelectorAll('[data-a]')].find((b) => b.dataset.a === last.a && (b.dataset.v || '') === last.v)?.focus({ preventScroll: true }); }
}
const preload = (ids) => Promise.all(ids.map((id) => { const i = new Image(); i.src = pic(id); return i.decode().catch(() => {}); }));
async function finishFlow() {
  const o = ob; setPrefs({ level: o.level, week: o.week, onb: 1, auto: { ...prefs().auto, min: o.min, goals: o.goals, eq: o.eq, lv: o.level } }); F = F0();
  const opt = { ...autoOpts(), fav: fav() }, n = EX.filter((e) => e.lv <= o.level && e.eq.every((q) => o.eq.includes(q))).length; let plan;
  const ok = await loader(flow, { title: 'Dein Plan wird zusammengestellt', ms: 4200, steps: [{ t: `Level „${LEVELS[o.level]}“ einstellen` }, { t: `Aus ${n} passenden Übungen auswählen`, run: () => { plan = generate(opt); } }, { t: 'Aufwärmen und Ausklang einplanen', run: () => preload(plan ? plan.items.map((i) => i.e) : []) }, { t: 'Tänzerin vorbereiten', run: () => stage.load() }] });
  if (!ok) return;
  const id = newPlan(freeName('Mein Startplan'), plan.items, plan.rest), p = get(id); V = { tab: 'training', page: '', id }; render(true);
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
  const card = (e) => `<div class="ex"><button class="t" data-a="ex" data-v="${e.id}"><span class="pic">${img(e.id)}</span><span><b>${e.n}</b><small>${LEVELS[e.lv]}, ${amount(item(e.id))}</small></span></button>
    ${pick ? `<button class="plus ${cnt[e.id] ? 'on' : ''}" data-a="padd" data-v="${e.id}" aria-label="${e.n} hinzufügen">${cnt[e.id] ? cnt[e.id] : '+'}</button>` : fv.has(e.id) ? `<svg class="fv" viewBox="0 0 24 24" aria-label="Favorit">${P.heart}</svg>` : ''}</div>`;
  return Object.keys(GROUPS).map((g) => { const x = l.filter((e) => e.g === g); return x.length ? `<section><h2 class="w" style="padding-top:26px">${GROUPS[g]}</h2><div class="grid">${x.map(card).join('')}</div></section>` : ''; }).join('');
}
function library(pick) {
  const p = pick && get(V.id);
  return `<div class="lib">${pick ? `<div class="head" style="padding-top:0"><button class="ic" data-a="edit" data-v="${esc(V.id)}" aria-label="Zurück zum Plan">${I('back')}</button><h1 style="font-size:1.5rem">Übungen wählen</h1></div>` : `<h1 class="w" style="padding-bottom:12px;padding-top:8px">${EX.filter((e) => !F.mine || level() === null || e.lv <= level()).length} Übungen</h1>`}
  <div class="find">${I('find')}<input id="q" type="search" placeholder="Name oder Körperteil" aria-label="Übungen suchen" value="${esc(F.q)}" autocomplete="off"><button class="ic" data-a="filter" aria-label="Alle Filter" ${nF() ? `data-n="${nF()}"` : ''}>${I('filt')}</button></div>
  <div class="chips">${level() !== null ? chip('fmine', '', 'Mein Level', F.mine) : ''}${chip('fz', '', 'Alle Ziele', !F.z && !F.fav)}${chip('ffav', '', 'Favoriten', F.fav)}${Object.entries(GOALS).map(([k, n]) => chip('fz', k, n, F.z === k)).join('')}</div></div>
  <div id="cards">${cards(pick)}</div>${pick ? `<div class="bar"><button class="btn" data-a="edit" data-v="${esc(V.id)}">Fertig, ${p.items.length} im Plan</button></div>` : ''}`;
}
const filterSheet = () => `<div class="body"><div class="plan" style="grid-template-columns:1fr 44px;border:0;padding:0"><h2>Filter</h2><button class="ic" data-a="close" aria-label="Schließen">${I('x')}</button></div>
  ${[['Bereich', 'g', GROUPS], ['Körperteil', 'm', MUSCLES], ['Niveau', 'lv', LEVELS], ['Hilfsmittel', 'eq', { ohne: 'Ohne', ...EQUIP }], ['Ablauf', 'ty', { t: 'Auf Zeit', r: 'Wiederholungen' }]].map(([n, k, o]) => `<div><h3>${n}</h3><div class="chips wrap">${Object.entries(o).map(([v, t]) => chip('fset', `${k}:${v}`, t, Array.isArray(F[k]) ? F[k].includes(v) : F[k] === v)).join('')}</div></div>`).join('')}
  <div class="acts"><button class="btn o" data-a="fclear">Zurücksetzen</button><button class="btn" data-a="close">${EX.filter(match).length} anzeigen</button></div></div>`;

// ---------- Dialoge ----------
let shut = null; // laufende Schließ-Animation
function open(html, name) { shut?.cancel(); shut = null; sheet = name; const y = dlg.open && dlg.dataset.n === name ? dlg.scrollTop : 0; dlg.dataset.n = name; dlg.innerHTML = html; if (!$('[data-a=close]', dlg)) dlg.insertAdjacentHTML('beforeend', `<button class="ic cl" data-a="close" aria-label="Schließen">${I('x')}</button>`); dlg.setAttribute('aria-label', $('h2', dlg)?.textContent || 'Dialog'); if (!dlg.open) dlg.showModal(); dlg.scrollTop = y; if (!y) { const h = $('h2', dlg); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } }
const close = () => { if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => { sheet = ''; dlg.style.transform = ''; if (player.hidden) stage.stop(); dlg.innerHTML = ''; render(true); });
const soft = (d = 0) => { if (!dlg.open || calm.matches || !dlg.animate) return close(); dlg.style.transform = ''; if (shut) return; const a = shut = dlg.animate([{ transform: `translateY(${d}px)` }, { transform: 'translateY(calc(100% + 24px))' }], { duration: 200, easing: 'ease-in' }); const end = () => { if (shut === a) { shut = null; close(); } }; a.onfinish = end; setTimeout(end, 300); };
dlg.addEventListener('click', (e) => { if (e.target === dlg) soft(); });
const words = (e) => { const t = [e.n, e.fr, ...e.d, e.tip].join(' '), w = WORDS.filter(([r]) => r.test(t)); return w.length ? `<dl class="words">${w.map(([, n, x]) => `<div><dt>${n}</dt><dd>${x}</dd></div>`).join('')}</dl>` : ''; };
function exSheet(id) {
  const e = BY[id];
  open(`<div class="stage"><img src="${pic(id)}" alt="${e.n}"><button class="ic" style="left:12px" data-a="fav" data-v="${id}" aria-label="Favorit" aria-pressed="${fav().has(id)}"><svg class="i" viewBox="0 0 24 24" ${fav().has(id) ? 'style="fill:var(--red);stroke:var(--red)"' : ''}>${P.heart}</svg></button><button class="ic" style="right:12px" data-a="close" aria-label="Schließen">${I('x')}</button><button class="ic low" style="left:12px" data-a="spin" aria-label="Figur drehen">${I('turn')}</button><button class="ic low" style="right:12px" data-a="hold" aria-label="Bewegung anhalten">${I('pause')}</button></div>
  <div class="body"><div><h2>${e.n}</h2><p class="meta">${e.fr ? `<span>${e.fr}</span>` : ''}<span>${LEVELS[e.lv]}</span><span>${amount(item(id))}</span><span>${e.eq.length ? e.eq.map((q) => EQUIP[q]).join(', ') : 'Ohne Hilfsmittel'}</span></p></div>
  <ol class="steps">${e.d.map((d) => `<li>${d}</li>`).join('')}</ol><div class="tip"><b>Darauf achten</b>${e.tip}</div>
  <p><b>Dehnt und fordert:</b> ${e.m.map((m) => MUSCLES[m]).join(', ')}${e.z.length ? `<br><b>Hilft bei:</b> ${e.z.map((z) => GOALS[z]).join(', ')}` : ''}</p>
  ${words(e)}<div class="acts"><button class="btn o" data-a="one" data-v="${id}">Jetzt üben</button><button class="btn" data-a="${V.page === 'pick' || V.page === 'edit' ? 'padd' : 'addto'}" data-v="${id}">Zum Plan</button></div></div>`, 'ex');
  stage.show($('.stage', dlg), e, { loop: true }).then((ok) => { if (!ok) dlg.querySelectorAll('.low').forEach((b) => { b.hidden = true; }); else holdBtn(); });
}
function addTo(id) {
  open(`<div class="body"><h2>${BY[id].n} hinzufügen</h2><div>${list('plan').sort((a, b) => b.u - a.u).map((p) => `<button class="opt" data-a="addp" data-v="${esc(p.id)}" data-x="${id}">${esc(p.n)}<span class="soft sm">${mins(planTime(p))}</span></button>`).join('')}<button class="opt" data-a="addp" data-v="" data-x="${id}">Neuer Plan ${I('list')}</button></div></div>`, 'add');
}
const holdBtn = () => { const b = $('[data-a=hold]', dlg); if (b) { b.innerHTML = I(stage.run ? 'pause' : 'play'); b.setAttribute('aria-label', stage.run ? 'Bewegung anhalten' : 'Bewegung abspielen'); } };
let toastT, undo;
function toast(t, u) { const b = toastEl; undo = u; b.classList.toggle('hi', V.page === 'pick' || V.page === 'edit' || V.page === 'auto'); b.innerHTML = `<span></span>${u ? '<button data-a="undo">Rückgängig</button>' : ''}`; b.firstChild.textContent = t; b.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => b.classList.remove('on'), u ? 10000 : 4000); if (dlg.open) dlg.append(b); else document.body.append(b); }

// ---------- Plan-Editor ----------
const newPlan = (n, items = [], rest = 8) => { const id = uid('plan-'); put(id, { k: 'plan', n, items, rest }); return id; };
const freeName = (n) => { const h = new Set(list('plan').map((p) => p.n)); let x = n, i = 2; while (h.has(x)) x = `${n} ${i++}`; return x; };
const rows = (p, a = '') => p.items.map((it, i) => { const e = BY[it.e]; return `<div class="row" data-i="${i}"><button class="grip" aria-label="${e.n} verschieben, Pfeiltasten nutzen" data-g="${i}">${I('grip')}</button><button class="pic" data-a="ex" data-v="${it.e}" aria-label="${e.n} ansehen">${img(it.e)}</button>
  <span class="nm">${e.n}</span><button class="ic more" data-a="rowm" data-v="${i}" aria-label="${e.n}: weitere Aktionen">${I('more')}</button>
  <span class="step" role="group" aria-label="${e.n}"><button data-a="val" data-v="${i}" data-x="-1" aria-label="Weniger">−</button><output aria-live="polite">${it.v}</output><button data-a="val" data-v="${i}" data-x="1" aria-label="Mehr">+</button><span class="unit">${e.ty === 't' ? (e.s ? 's je Seite' : 'Sek.') : e.s ? '× je Seite' : 'Mal'}</span></span></div>`; }).join('');
const cur = () => (V.page === 'auto' ? auto : get(V.id));
const save = (p) => { if (V.page === 'auto') auto = p; else put(p.id, p); };
function edit() {
  const p = get(V.id); if (!p) { V.page = ''; return home(); }
  return `<div class="head"><button class="ic" data-a="leave" aria-label="Zurück">${I('back')}</button><span class="sp"></span><button class="ic" data-a="pmenu" aria-label="Weitere Aktionen">${I('more')}</button></div>
  <div class="w"><h1 class="vh">Plan bearbeiten</h1><input class="name" id="pname" aria-label="Name des Plans" value="${esc(p.n)}" maxlength="60"><p class="soft" id="ptime" style="padding:8px 0 10px">${ptime(p)}</p>
  ${p.items.length ? `<div id="rows">${rows(p)}</div><div class="set"><span>Pause zwischen Übungen</span><span class="step"><button data-a="rest" data-x="-5" aria-label="Kürzere Pause">−</button><output>${p.rest} s</output><button data-a="rest" data-x="5" aria-label="Längere Pause">+</button></span></div><p style="padding-top:16px"><button class="btn o full" data-a="pick">Übungen hinzufügen</button></p>`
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
  <div class="bar" style="flex-wrap:wrap"><button class="btn o" data-a="gen">Neu mischen</button><button class="btn o" data-a="asave">Speichern</button><button class="btn" style="flex-basis:100%" data-a="astart">${I('play')}Jetzt starten</button></div>`
    : `<h1>Plan nach Zeit</h1><fieldset><legend>Wie lange?</legend><p style="display:flex;align-items:baseline;gap:10px;padding-top:8px"><span class="big" id="amin">${o.min}</span> Minuten</p><input type="range" class="rng" id="arange" style="--p:${(o.min - 5) / 55 * 100}%" min="5" max="60" step="5" value="${o.min}" aria-label="Minuten"></fieldset>
  <fieldset><legend>Worauf liegt der Fokus?</legend><div class="chips wrap">${chip('ag', '', 'Ganzer Körper', !o.goals.length)}${Object.entries(GOALS).map(([k, n]) => chip('ag', k, n, o.goals.includes(k))).join('')}</div></fieldset>
  <fieldset><legend>Dein Niveau</legend><div class="chips wrap">${Object.entries(LEVELS).map(([k, n]) => chip('al', k, n, o.lv === +k)).join('')}</div></fieldset>
  <fieldset><legend>Was hast du da?</legend><div class="chips wrap">${Object.entries(EQUIP).map(([k, n]) => chip('aq', k, n, o.eq.includes(k))).join('')}</div></fieldset>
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
  autoUpdate({ free: () => player.hidden && (flow.hidden || ob?.step === 0) && !dlg.open && !drag && !document.getElementById('splash') && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName), state: () => ({ V, F, auto, y: scrollY }) }).then(() => navigator.serviceWorker.ready).then(() => { offline = true; if (V.tab === 'verlauf' && !dlg.open && player.hidden) render(true); }).catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}
const install = () => (web && !standalone ? `<section class="sec" style="padding-top:18px"><div class="inst"><b>Als App auf den Home-Bildschirm</b><span>Tippe im Browser auf Teilen und dann auf „Zum Home-Bildschirm“. Öffne die App einmal mit Internet, danach läuft sie auch ohne.</span></div></section>` : '');
function history() {
  const l = list('log').sort((a, b) => b.t - a.t), { d, now, n } = week();
  const mx = Math.max(20, ...d.map((x) => x[1])), sum = d.reduce((a, x) => a + x[1], 0);
  return `<div class="week"><h1>${sum ? `${sum < 1.5 ? '1 Minute' : `${Math.round(sum)} Minuten`} diese Woche` : 'Diese Woche noch frei'}</h1><p class="soft">${goalText(n)}</p><div class="days">${d.map(([x, m]) => `<div class="${+x === +now ? 'now' : ''}"><em style="font-style:normal">${m ? Math.max(1, Math.round(m)) : ''}</em><span style="height:${m / mx * 100}%"></span>${x.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</div>`).join('')}</div></div>
  <section class="sec"><header><h2>Einheiten</h2></header>${l.length ? l.slice(0, 60).map((s) => `<div class="log"><span><b>${esc(s.n)}</b><br><span class="soft sm">${new Date(s.t).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}, ${s.c} ${s.c === 1 ? 'Übung' : 'Übungen'}</span></span><b>${mins(s.s)}</b><button class="ic soft" data-a="dlog" data-v="${esc(s.id)}" aria-label="Eintrag löschen">${I('bin')}</button></div>`).join('') : '<p class="soft">Nach deinem ersten Training steht hier, wann und wie lange du geübt hast.</p>'}</section>
  <section class="sec"><p class="soft sm">${status.cloud ? 'Pläne und Verlauf sind privat in deinem Konto gesichert.' : status.local ? (standalone ? 'Pläne und Verlauf liegen nur auf diesem Gerät.' : 'Pläne und Verlauf liegen gerade nur in diesem Browser.') : 'Dieser Browser erlaubt kein Speichern. Pläne gehen beim Schließen verloren.'}${offline ? ' Die App ist offline bereit.' : ''}</p>
  <div class="acts" style="margin-top:14px"><button class="btn o" data-a="bcopy">Sicherung kopieren</button><button class="btn o" data-a="bin">Sicherung einfügen</button></div></section>`;
}

// ---------- 3D-Bühne ----------
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const stage = {
  st: null, box: null, clock: 0, last: 0, run: false, raf: 0, opt: {}, tok: 0,
  async load() {
    if (!this.p) this.p = (async () => {
      const { loadBody, Stage } = await import('./figure.js'), body = await loadBody('./');
      this.c = document.createElement('canvas'); this.c.setAttribute('aria-hidden', 'true'); this.st = new Stage(this.c, body);
      let x = null; this.c.addEventListener('pointerdown', (e) => { x = e.clientX; this.c.setPointerCapture(e.pointerId); });
      this.c.addEventListener('pointermove', (e) => { if (x === null) return; const d = e.clientX - x; x = e.clientX; this.st.yaw -= d * .5 * (this.box?.classList.contains('mir') ? -1 : 1); this.st.view(); if (!this.run) this.frame(); });
      for (const k of ['pointerup', 'pointercancel']) this.c.addEventListener(k, () => { x = null; });
      this.c.addEventListener('webglcontextlost', () => { this.box?.classList.remove('on'); this.stop(); this.p = null; });
      this.ro = new ResizeObserver(() => { if (this.box && this.st) { this.st.view(); this.frame(); } });
    })().catch((e) => { this.p = null; throw e; });
    return this.p;
  },
  async show(box, ex, opt) {
    const k = ++this.tok; this.stop(); this.tok = k;
    try { await this.load(); } catch { return false; } // Standbild bleibt sichtbar
    if (k !== this.tok || !box.isConnected) return false;
    this.ro.disconnect(); this.box = box; this.opt = opt; this.clock = 0; this.force = false; box.prepend(this.c); this.st.set(ex); this.ro.observe(box);
    this.play(!calm.matches); this.frame(); box.classList.add('on'); return true;
  },
  level() { // 0 = Ausgangslage, 1 = volle Dehnung
    const s = this.clock, e = (x) => x * x * (3 - 2 * x), o = this.opt;
    if (calm.matches && !this.force) return 1;
    if (o.sp) return e((1 - Math.cos(s / o.sp * 2 * Math.PI)) / 2);
    if (o.loop) { const t = s % 9; return t < .6 ? 0 : t < 3 ? e((t - .6) / 2.4) : t < 6.8 ? 1 - .05 * (1 - Math.cos((t - 3) * 1.65)) / 2 : t < 8.6 ? 1 - e((t - 6.8) / 1.8) : 0; }
    return s < 2.6 ? e(s / 2.6) : 1 - .06 * (1 - Math.cos((s - 2.6) * 1.2)) / 2;
  },
  frame() { if (this.st && this.box) this.st.draw(this.level()); },
  play(on) { cancelAnimationFrame(this.raf); this.run = on; this.last = performance.now(); if (!on) return; const f = (n) => { this.raf = requestAnimationFrame(f); if (n - this.last < 28) return; this.clock += Math.min(.1, (n - this.last) / 1000); this.last = n; this.frame(); }; this.raf = requestAnimationFrame(f); },
  stop() { this.tok++; this.run = false; cancelAnimationFrame(this.raf); this.box?.classList.remove('on'); this.box = null; },
};

// ---------- Player ----------
const player = $('#player'); let R = null, ac = null, lock = null;
function tone(f, d = .16, g = .25, at = 0) { if (!ac || !prefs().sound) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d + .05); }
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* nicht verfügbar */ } };
const say = (t) => { if (!prefs().voice || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; speechSynthesis.speak(u); } catch { /* nicht verfügbar */ } };
async function wake(on) { try { if (on && !lock) { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } else if (!on) { await lock?.release(); lock = null; } } catch { lock = null; } }
function start(p) {
  if (!p?.items.length) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { ac = null; }
  const steps = []; p.items.forEach((it, i) => (BY[it.e].s ? [1, 2] : [0]).forEach((side) => steps.push({ it: { ...it }, i, side })));
  R = { p, steps, k: 0, ph: 'rest', left: 0, total: 0, paused: false, active: 0, done: new Set(), t: performance.now() };
  if (dlg.open) { dlg.removeAttribute('data-n'); dlg.close(); }
  toastEl.classList.remove('on'); player.hidden = false; leiste(false); main.inert = $('#nav').inert = true; document.body.style.overflow = 'hidden'; wake(true); enter(0, 'rest'); clearInterval(R.iv); R.iv = setInterval(tick, 100);
}
function enter(k, ph) {
  if (k >= R.steps.length) return finish();
  const s = R.steps[k], e = BY[s.it.e]; Object.assign(R, { k, ph, beep: 9 });
  if (ph === 'rest') { R.total = R.left = s.side === 2 ? SWITCH : k === 0 ? 6 : Math.max(5, R.p.rest); say(s.side === 2 ? 'Seite wechseln' : `${k ? 'Als Nächstes' : 'Los geht es mit'}: ${e.n}`); }
  else { R.total = R.left = e.ty === 't' ? s.it.v : 0; tone(660, .5, .22); tone(990, .7, .12, .05); buzz(80); if (e.ty === 'r') say(`${s.it.v} Wiederholungen`); }
  draw();
}
function tick() {
  if (!R || R.fin) return; const n = performance.now(), d = Math.min(1.5, (n - R.t) / 1000); R.t = n; if (R.paused) return;
  R.active += d; const s = R.steps[R.k], e = BY[s.it.e];
  if (R.ph === 'work' && e.ty === 'r') return;
  R.left -= d; const c = Math.ceil(R.left);
  if (c <= 3 && c > 0 && c < R.beep) { R.beep = c; tone(440, .12, .16); }
  if (R.left <= 0) { if (R.ph === 'rest') enter(R.k, 'work'); else done(); return; }
  const el = $('#clk'); if (el && el.textContent !== mmss(R.left)) el.textContent = mmss(R.left);
  const b = $('#pb'); if (b && R.ph === 'work') b.style.width = `${(1 - R.left / R.total) * 100}%`;
}
function done() { R.done.add(R.steps[R.k].i); tone(520, .7, .2); buzz([60, 60, 60]); enter(R.k + 1, 'rest'); }
const live = (t) => { $('#live').textContent = t; };
function draw() {
  const fk = player.contains(document.activeElement) ? document.activeElement.dataset.a : '';
  const s = R.steps[R.k], e = BY[s.it.e], rest = R.ph === 'rest', reps = e.ty === 'r', first = !player.querySelector('.stage') || R.shown !== `${R.k}${s.it.e}${s.side}`;
  const top = R.steps.length > 30 ? `<div class="prog"><i><b style="width:${R.k / R.steps.length * 100}%"></b></i></div>` : `<div class="prog">${R.steps.map((_, i) => `<i><b ${i === R.k ? 'id="pb"' : ''} style="width:${i < R.k ? 100 : 0}%"></b></i>`).join('')}</div>`;
  const pan = `<div class="t"><div><h2>${e.n}</h2><p class="soft">${rest ? (s.side === 2 ? 'Andere Seite vorbereiten' : R.k ? 'Gleich geht es weiter' : 'Mach dich bereit') : e.tip}</p></div>${s.side ? `<span class="side">Seite ${s.side} von 2</span>` : ''}</div>
  <div class="clock" role="timer">${rest || !reps ? `<span id="clk">${mmss(R.left)}</span>` : `<button class="ic" data-a="rv" data-x="-1" aria-label="Weniger Wiederholungen">−</button><span>${s.it.v}</span><small>Mal</small><button class="ic" data-a="rv" data-x="1" aria-label="Mehr Wiederholungen">+</button>`}</div>
  <div class="ctl"><div><button class="sq" data-a="snd" aria-label="${prefs().voice ? 'Töne und Ansage an' : prefs().sound ? 'Nur Signaltöne an' : 'Ton aus'}, umschalten">${I(prefs().sound ? 'snd' : 'mute')}</button><button class="sq" data-a="pv" aria-label="Zurück">${I('prev')}</button></div>
  ${rest ? '<button class="main" data-a="skip">Los</button>' : reps ? '<button class="main" data-a="ok">Fertig</button>' : `<button class="main" data-a="pp" aria-label="${R.paused ? 'Weiter' : 'Pause'}">${I(R.paused ? 'play' : 'pause')}</button>`}
  <div><button class="sq" data-a="nx" aria-label="Überspringen">${I('next')}</button>${rest || !reps ? '<button class="sq" data-a="p10" aria-label="10 Sekunden länger">+10 s</button>' : `<button class="sq" data-a="pp" aria-label="${R.paused ? 'Weiter' : 'Pause'}">${I(R.paused ? 'play' : 'pause')}</button>`}</div></div>`;
  player.classList.toggle('rest', rest);
  if (first) {
    stage.stop(); R.shown = `${R.k}${s.it.e}${s.side}`;
    player.innerHTML = `<div class="stage ${s.side === 2 ? 'mir' : ''}"><img src="${pic(e.id)}" alt="${e.n}">${top}<button class="ic" style="right:12px" data-a="quit" aria-label="Training beenden">${I('x')}</button><button class="ic" style="left:12px" data-a="spin" aria-label="Figur drehen">${I('turn')}</button></div><div class="pan"></div>`;
  } else $('.prog', player).outerHTML = top;
  $('.pan', player).innerHTML = pan;
  (fk && fk !== 'quit' && fk !== 'spin' && $(`[data-a="${fk}"]`, player) || (fk === 'quit' || fk === 'spin' ? $(`[data-a="${fk}"]`, player) : $('.main', player)))?.focus({ preventScroll: true });
  const msg = `${rest ? (s.side === 2 ? 'Seite wechseln' : 'Bereit machen') : R.paused ? 'Pause' : 'Los'}: ${e.n}${s.side ? `, Seite ${s.side} von 2` : ''}, ${reps ? `${s.it.v} Wiederholungen` : `${s.it.v} Sekunden`}`; if (R.msg !== msg) { R.msg = msg; live(msg); }
  const opt = rest ? { loop: true } : reps || e.move ? { sp: e.sp || 4 } : {};
  if (first) stage.show($('.stage', player), e, opt).then((ok) => { if (ok && R?.paused) stage.play(false); }); else if (stage.box && stage.opt.key !== R.ph) { stage.opt = { ...opt, key: R.ph }; stage.clock = 0; }
}
function pause(on) { if (!R || R.fin) return; R.paused = on; R.t = performance.now(); stage.play(!on && !calm.matches); wake(!on); draw(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (R && !R.fin && !R.paused) pause(true); } else if (R && !R.paused) wake(true); });
function log() { if (R.active > 30 && R.done.size) put(uid('log-'), { k: 'log', n: R.p.n, t: Date.now(), s: Math.round(R.active), c: R.done.size }); }
function finish() {
  R.fin = true; clearInterval(R.iv); stage.stop(); wake(false); log(); [523, 659, 784].forEach((f, i) => tone(f, .9, .16, i * .16)); say('Geschafft. Schön gemacht.');
  const own = !R.p.id || !get(R.p.id);
  player.className = ''; player.innerHTML = `<div class="fin"><img src="${pic('cambreseit')}" alt=""><h1 tabindex="-1">Schön getanzt!</h1><p>${esc(R.p.n)}: ${mins(R.active)}, ${R.done.size} ${R.done.size === 1 ? 'Übung' : 'Übungen'}.</p><button class="btn" data-a="bye">Fertig</button>${own && R.p.items.length > 1 ? '<button class="lnk" data-a="keep">Als eigenen Plan speichern</button>' : ''}</div>`; $('h1', player).focus();
}
// iOS liest die Farbe der Statusleiste nur an einem neuen Element frisch aus, daher wird der Streifen oben jedes Mal ersetzt
function leiste(on = true) { document.getElementById('leiste')?.remove(); if (on) { const e = document.createElement('div'); e.id = 'leiste'; document.body.append(e); } }
function bye() { leiste(); clearInterval(R?.iv); R = null; stage.stop(); wake(false); try { window.speechSynthesis?.cancel(); } catch { /* egal */ } player.hidden = true; player.innerHTML = ''; document.body.style.overflow = ''; main.inert = $('#nav').inert = false; render(true); }

// ---------- Aktionen ----------
const plan = (id) => get(id) || TEMPLATES.find((t) => t.id === id);
const A = {
  srch: () => { go({ tab: 'uebungen', page: '' }); $('#q').focus(); },
  bcopy: async () => { const t = backup(); try { await navigator.clipboard.writeText(t); toast('Sicherung kopiert. Jetzt in der anderen App einfügen.'); } catch { open(`<div class="body"><h2>Sicherung</h2><p class="soft">Markiere den ganzen Text und kopiere ihn.</p><textarea readonly aria-label="Sicherungstext">${esc(t)}</textarea></div>`, 'bk'); } },
  bin: () => open('<div class="body"><h2>Sicherung einfügen</h2><p class="soft">Füge hier den kopierten Text ein. Vorhandene Pläne bleiben erhalten.</p><textarea id="btext" aria-label="Sicherungstext"></textarea><p id="berr" role="alert" style="color:var(--red)"></p><button class="btn full" data-a="bok">Übernehmen</button></div>', 'bk'),
  bok: () => { try { const n = restore($('#btext').value, (e) => !!BY[e]); F = F0(); close(); render(true); toast(`Übernommen: ${n.plan} ${n.plan === 1 ? 'Plan' : 'Pläne'}, ${n.log} ${n.log === 1 ? 'Einheit' : 'Einheiten'}`); } catch { $('#berr').textContent = 'Das ist keine vollständige Sicherung. Kopiere sie noch einmal und füge den ganzen Text ein.'; } },
  spin: () => { if (!stage.st) return; stage.st.yaw += 45; stage.st.view(); stage.frame(); }, hold: () => { stage.force = !stage.run; stage.play(!stage.run); holdBtn(); }, up: (v) => move(+v, -1), down: (v) => move(+v, 1),
  lvl: () => open(`<div class="body"><h2>Mein Level</h2>${levelOpts()}</div>`, 'lvl'), setlv: (v) => { setPrefs({ level: +v }); F = F0(); if (dlg.open) soft(); else render(true); toast(`Level: ${LEVELS[v]}. Übungen und Pläne sind angepasst.`); },
  tab: (v) => go({ tab: v, page: '' }), auto: () => { auto = null; go({ page: 'auto' }); }, aback: () => { auto = null; render(); },
  new: () => { const id = newPlan(freeName('Mein Plan')); go({ page: 'edit', id }); }, edit: (v) => go({ page: 'edit', id: v }),
  leave: () => { const p = V.page === 'edit' && get(V.id); if (p && !p.items.length && /^Mein Plan( \d+)?$/.test(p.n)) del(p.id); go({ page: '' }); },
  tpl: (v) => { const t = plan(v); open(`<div class="body"><div><h2>${t.n}</h2><p class="soft">${ptime(t)}</p></div><div>${t.items.map((it) => `<div class="plan" style="grid-template-columns:64px 1fr auto;padding:7px 0"><span class="pic" style="height:58px">${img(it.e)}</span><b>${BY[it.e].n}</b><span class="soft sm">${amount(it)}</span></div>`).join('')}</div><div class="acts" style="position:sticky;bottom:0;background:var(--bg);padding-block:8px"><button class="btn o" data-a="copy" data-v="${v}">Übernehmen</button><button class="btn" data-a="start" data-v="${v}">${I('play')}Starten</button></div></div>`, 'tpl'); },
  copy: (v) => { const t = plan(v), id = newPlan(freeName(t.n), structuredClone(t.items), t.rest); close(); go({ page: 'edit', id }); toast('Plan übernommen, du kannst ihn frei ändern'); },
  start: (v) => start(structuredClone(plan(v))), one: (v) => start({ n: BY[v].n, rest: 8, items: [item(v)] }),
  close: () => soft(), ex: exSheet, fav: (v) => { const f = fav(); if (f.has(v)) f.delete(v); else f.add(v); setPrefs({ fav: [...f] }); const on = f.has(v), b = $('[data-a=fav]', dlg); b.setAttribute('aria-pressed', on); $('svg', b).style.cssText = on ? 'fill:var(--red);stroke:var(--red)' : ''; },
  addto: addTo, addp: (v, x) => { let id = v; if (!id) id = newPlan(freeName('Mein Plan')); const p = structuredClone(get(id)); p.items.push(item(x)); put(id, p); close(); toast(`Zu „${p.n}“ hinzugefügt`); },
  pick: () => { F = F0(); go({ page: 'pick' }); },
  padd: (v, x, b) => { const p = structuredClone(get(V.id)); p.items.push(item(v)); put(V.id, p); if (dlg.open) { close(); toast(`${BY[v].n} hinzugefügt`); return; } b.classList.add('on'); b.textContent = p.items.filter((i) => i.e === v).length; $('.bar .btn').textContent = `Fertig, ${p.items.length} im Plan`; toast(`${BY[v].n} hinzugefügt`, () => { const q = structuredClone(get(V.id)), i = q.items.map((y) => y.e).lastIndexOf(v); if (i >= 0) q.items.splice(i, 1); put(V.id, q); render(true); }); },
  filter: () => open(filterSheet(), 'filter'), fz: (v) => { F.z = v; F.fav = false; render(); }, ffav: () => { F.fav = !F.fav; F.z = ''; render(); },
  fset: (v) => { const [k, x] = v.split(':'); if (Array.isArray(F[k])) F[k] = F[k].includes(x) ? F[k].filter((y) => y !== x) : [...F[k], x]; else F[k] = F[k] === x ? '' : x; open(filterSheet(), 'filter'); },
  fmine: () => { F.mine = !F.mine; render(); }, fclear: () => { F = { ...F0(), mine: false }; if (dlg.open) open(filterSheet(), 'filter'); else render(); },
  val: (v, x, b) => { const p = structuredClone(cur()); bump(p, +v, +x); save(p); b.parentNode.querySelector('output').textContent = p.items[+v].v; $('#ptime').textContent = ptime(p); },
  rest: (v, x, b) => { const p = structuredClone(cur()); p.rest = Math.min(60, Math.max(5, Math.round((p.rest + +x) / 5) * 5)); save(p); b.parentNode.querySelector('output').textContent = `${p.rest} s`; $('#ptime').textContent = ptime(p); },
  rowm: (v) => { const p = cur(), e = BY[p.items[+v].e]; open(`<div class="body"><h2>${e.n}</h2><div><button class="opt" data-a="ex" data-v="${e.id}">Anleitung ansehen</button>${V.page === 'auto' ? `<button class="opt" data-a="swap" data-v="${v}">Gegen ähnliche Übung tauschen</button>` : `<button class="opt" data-a="dup" data-v="${v}">Verdoppeln</button>`}${+v ? `<button class="opt" data-a="up" data-v="${v}">Nach oben</button>` : ''}${+v < p.items.length - 1 ? `<button class="opt" data-a="down" data-v="${v}">Nach unten</button>` : ''}<button class="opt" style="color:var(--red)" data-a="rm" data-v="${v}">Aus dem Plan entfernen</button></div></div>`, 'row'); },
  rm: (v) => remove(+v), dup: (v) => { const p = structuredClone(cur()); p.items.splice(+v, 0, { ...p.items[+v] }); save(p); close(); },
  swap: (v) => { const p = structuredClone(auto); if (!swap(p, +v, autoOpts())) { close(); toast('Keine passende Alternative gefunden'); return; } auto = p; close(); toast(`Neu im Plan: ${BY[p.items[+v].e].n}`); },
  pmenu: () => open('<div class="body"><h2>Plan</h2><div><button class="opt" data-a="pdup">Plan duplizieren</button><button class="opt" style="color:var(--red)" data-a="pdel">Plan löschen</button></div></div>', 'pm'),
  pdup: () => { const p = get(V.id), id = newPlan(freeName(p.n), structuredClone(p.items), p.rest); V.id = id; close(); toast('Kopie erstellt'); },
  pdel: () => { const p = del(V.id); V.page = ''; close(); toast(`„${p.n}“ gelöscht`, () => { put(p.id, p); render(true); }); },
  ag: (v) => { const g = prefs().auto.goals; setAuto({ goals: !v ? [] : g.includes(v) ? g.filter((x) => x !== v) : [...g, v] }); }, al: (v) => { setPrefs({ level: +v }); F = F0(); render(true); }, ah: (v) => setAuto({ hold: +v }), ak: (v) => setAuto({ kraft: !!+v }),
  aq: (v) => { const q = prefs().auto.eq; setAuto({ eq: q.includes(v) ? q.filter((x) => x !== v) : [...q, v] }); },
  gen: async () => {
    const o = { ...autoOpts(), fav: fav() }; if (auto) { auto = generate(o); render(); slide('mix'); return; }
    let a; flow.hidden = false; lock2(true);
    const ok = await loader(flow, { title: 'Dein Plan wird erstellt', ms: 2400, steps: [{ t: `Übungen für ${o.min} Minuten auswählen`, run: () => { a = generate(o); } }, { t: 'Reihenfolge und Pausen abstimmen', run: () => preload(a ? a.items.map((i) => i.e) : []) }, { t: 'Aufwärmen und Ausklang einplanen' }] });
    flow.hidden = true; flow.innerHTML = ''; lock2(false); if (ok) { auto = a; render(); slide('push'); }
  },
  fsel: (v) => { const [k, x] = v.split(':'); if (Array.isArray(ob[k])) ob[k] = ob[k].includes(x) ? ob[k].filter((y) => y !== x) : [...ob[k], x]; else ob[k] = +x; drawFlow(''); },
  fnext: () => { if (ob.step === 0 && prefs().jingle !== false) accord(); if (ob.step === STEPS.length - 1) return finishFlow(); ob.step++; drawFlow('in'); }, fback: () => { ob.step--; drawFlow('out'); },
  flater: () => { setPrefs({ onb: 1 }); closeFlow(); render(); }, fhome: () => { closeFlow(); render(); }, fstart: (v) => { closeFlow(); A.start(v); }, again: () => { ob = null; openFlow(1); },
  start0: () => open(`<div class="body"><h2>Startanimation</h2><p class="soft">Manche iPhones spielen den Ton erst, wenn du beim Öffnen kurz auf den Bildschirm tippst. Im Stummmodus bleibt er aus.</p><div class="sw"><button role="switch" data-a="jingle" aria-checked="${prefs().jingle !== false}"><span>Ton beim Öffnen</span><i aria-hidden="true"></i></button></div><button class="btn full" data-a="replay">${I('play')}Abspielen</button></div>`, 'start0'), jingle: () => { setPrefs({ jingle: prefs().jingle === false }); A.start0(); }, replay: () => { soft(); replay(prefs().jingle !== false); },
  farbe: () => open(`<div class="body"><h2>Farbwelt</h2>${farben()}</div>`, 'farbe'), setfarbe: (v) => { setPrefs({ farbe: v }); paint(v); leiste(); render(true); soft(); toast(`Farbwelt: ${THEMES[v][0]}`); },
  wgoal: () => open(`<div class="body"><h2>Wochenziel</h2><div class="picks">${[2, 3, 4, 5, 7].map((n) => pickRow('w', n, prefs().week === n, n === 7 ? 'Jeden Tag' : `${n} Einheiten`).replace('fsel', 'wset')).join('')}</div></div>`, 'week'), wset: (v) => { setPrefs({ week: +v.split(':')[1] }); soft(); },
  asave: () => { const id = newPlan(autoName(), auto.items, auto.rest); auto = null; go({ page: 'edit', id }); toast('Plan gespeichert'); }, astart: () => start({ n: autoName(), ...structuredClone(auto) }),
  dlog: (v) => { const p = del(v); render(true); toast('Eintrag gelöscht', () => { put(p.id, p); render(true); }); },
  undo: () => { toastEl.classList.remove('on'); undo?.(); },
  // Player
  pp: () => pause(!R.paused), skip: () => { R.paused = false; stage.play(!calm.matches); enter(R.k, 'work'); }, ok: () => { R.paused = false; done(); },
  nx: () => { R.paused = false; if (R.ph === 'rest') enter(R.k + 1, 'rest'); else enter(R.k + 1, 'rest'); }, pv: () => { R.paused = false; enter(R.ph === 'work' ? R.k : Math.max(0, R.k - 1), 'rest'); },
  p10: () => { R.left += 10; R.total += 10; R.beep = 9; $('#clk').textContent = mmss(R.left); },
  rv: (v, x) => { const s = R.steps[R.k], n = Math.min(60, Math.max(1, s.it.v + +x)); R.steps.forEach((y) => { if (y.i === s.i) y.it.v = n; }); const p = R.p.id && get(R.p.id); if (p && p.items[s.i]?.e === s.it.e) { const q = structuredClone(p); q.items[s.i].v = n; put(q.id, q); } draw(); },
  snd: () => { const p = prefs(); if (p.sound && !p.voice) { setPrefs({ voice: true }); toast('Ton und Ansage an'); say('Ansage an'); } else if (p.sound) { setPrefs({ sound: false, voice: false }); toast('Ton aus'); } else { setPrefs({ sound: true, voice: false }); toast('Nur Signaltöne'); tone(660); } draw(); },
  quit: () => { pause(true); open(`<div class="body"><h2>Training beenden?</h2><p class="soft">${R.done.size ? 'Was du bis jetzt geschafft hast, kommt in deinen Verlauf.' : 'Du hast noch keine Übung abgeschlossen.'}</p><div class="acts"><button class="btn o" data-a="qyes">Beenden</button><button class="btn" data-a="qno">Weiter üben</button></div></div>`, 'quit'); },
  qyes: () => { log(); close(); bye(); }, qno: () => { close(); pause(false); }, bye, keep: () => { newPlan(freeName(R.p.n), R.p.items, R.p.rest); bye(); toast('Unter „Meine Pläne“ gespeichert'); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { if (!dlg.contains(b)) last = { a: b.dataset.a, v: b.dataset.v || '', x: b.dataset.x || '' }; moved = true; A[b.dataset.a]?.(b.dataset.v, b.dataset.x, b); } });
document.addEventListener('input', (e) => {
  if (e.target.id === 'q') { F.q = e.target.value; $('#cards').innerHTML = cards(V.page === 'pick'); }
  if (e.target.id === 'arange') { $('#amin').textContent = e.target.value; minFill(e.target); }
  if (e.target.id === 'fmin') { ob.min = +e.target.value; $('#fnum').textContent = ob.min; $('#finf').textContent = minInfo(ob.min); minFill(e.target); }
  if (e.target.id === 'pname') { const p = get(V.id); put(V.id, { ...p, n: e.target.value.trim() || 'Mein Plan' }); }
});
document.addEventListener('change', (e) => { if (e.target.id === 'arange') setPrefs({ auto: { ...prefs().auto, min: +e.target.value } }); });

// ---------- Start ----------
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ V, F, auto, ob }));
const boot = async (d) => {
  const t0 = performance.now(), klang = prefs().jingle !== false;
  paint(farbe()); if (d?.V) document.getElementById('splash')?.remove(); else sound(klang);
  if (d?.V) { V = d.V; F = { ...F0(), ...d.F }; auto = d.auto || null; }
  render(); if (d?.neu) { scrollTo(0, d.y || 0); toast('Tendu ist auf dem neuesten Stand'); }
  connect(() => { paint(farbe()); if (ob?.step === 0 && !moved && prefs().onb) closeFlow(); if (flow.hidden && player.hidden && !dlg.open && !drag && !/^(pname|q|arange)$/.test(document.activeElement?.id)) render(true); });
  if (window.claude && !prefs().onb) for (let i = 0; i < 25 && !status.cloud; i++) await new Promise((r) => setTimeout(r, 100)); // erst schauen, ob im Konto schon etwas liegt
  if (d?.ob) { ob = d.ob; openFlow(); } else if (!prefs().onb) openFlow();
  await off(LEN - (performance.now() - t0)); setTimeout(() => player.hidden && leiste(), 700);
  new Image().src = pic('_tanz');
  setTimeout(() => stage.load().catch(() => {}), 1200);
};
document.addEventListener('touchstart', () => {}, { passive: true }); // aktiviert :active auf iOS
// Leiste wird beim Herunterscrollen kleiner und kommt beim Hochscrollen zurück
let sy = 0; addEventListener('scroll', () => { const y = Math.max(0, scrollY), d = y - sy; if (Math.abs(d) < 8) return; sy = y; $('#nav').classList.toggle('min', d > 0 && y > 60 && y + innerHeight < document.body.scrollHeight - 40); }, { passive: true });
gestures({ dlg, closed: soft, main, canBack: () => standalone && !!V.page && !dlg.open && player.hidden && flow.hidden && !drag, back: () => { $('.head .ic', main)?.click(); } });
if (hot?.ready) hot.ready(boot); else { const r = hot?.data ? null : restored(); boot(hot?.data || (r && { ...r, neu: 1 })); }
