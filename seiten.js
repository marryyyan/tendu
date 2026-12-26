// Weitere Seiten: Einstellungen, Programm, Wissen (Lexikon, Quiz, erste Stunde), Messen, Fotos, Meilensteine
import { BY, EX, LEVELS, EQUIP } from './exercises.js';
import { planTime } from './plans.js';
import { list, get, put, del, uid, status } from './store.js';
import { I, T } from './icons.js';
import { THEMES } from './logo.js';
import { PROGRAMS, tag, total, stand } from './programm.js';
import { LEX, GR, STUNDE, fragen } from './lexikon.js';
import { abgleich } from './abgleich.js';
import { musik } from './musik.js';
import * as F from './fotos.js';

const DAY = 864e5, mid = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
const datum = (t, o = { day: 'numeric', month: 'long' }) => new Date(t).toLocaleDateString('de-DE', o);
export const MESS = {
  spagat: { n: 'Längsspagat', bild: 'laengsspagat', wo: 'Becken bis Boden', wie: 'Wärm dich erst auf. Geh so weit, wie es sich gut anfühlt, stütz dich mit den Händen ab und miss den Abstand vom Becken zum Boden.' },
  quer: { n: 'Querspagat', bild: 'querspagat', wo: 'Becken bis Boden', wie: 'Wärm dich erst auf. Lass die Beine zur Seite gleiten, stütz dich mit den Händen ab und miss den Abstand vom Becken zum Boden.' },
  vor: { n: 'Vorbeuge', bild: 'vorbeugestand', wo: 'Fingerspitzen bis Boden', wie: 'Steh mit gestreckten Knien und lass den Oberkörper hängen. Miss den Abstand von den Fingerspitzen zum Boden. 0 heißt, du berührst ihn.' },
};
export const MOTIV = { fuss: ['Fuß gestreckt', 'pointflex', 'Setz dich hin, streck den Fuß und fotografiere ihn von der Seite.'], spagat: ['Längsspagat', 'laengsspagat', 'Von der Seite, Kamera auf Hüfthöhe.'], quer: ['Querspagat', 'querspagat', 'Von vorn, Kamera auf Hüfthöhe.'], vor: ['Vorbeuge', 'vorbeugestand', 'Von der Seite, mit gestreckten Knien.'], arabesque: ['Arabesque', 'arabesque', 'Von der Seite, der ganze Körper ist im Bild.'] };

// ---------- Meilensteine ----------
const montag = (t) => { const d = new Date(mid(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return mid(d); };
function zahlen(ziel) {
  const l = list('log'), wo = {}; l.forEach((x) => { const m = montag(x.t); wo[m] = (wo[m] || 0) + 1; });
  const ks = Object.keys(wo).map(Number).sort((a, b) => a - b); let best = 0, run = 0; ks.forEach((x, i) => { run = i && Math.round((x - ks[i - 1]) / DAY) === 7 ? run + 1 : 1; best = Math.max(best, run); });
  const plus = Math.max(0, ...Object.keys(MESS).map((m) => { const r = werte(m); return r.length ? r[0].v - Math.min(...r.map((x) => x.v)) : 0; })), pr = list('prog');
  return { n: l.length, min: l.reduce((a, x) => a + x.s, 0) / 60, ziel: ziel ? Math.max(0, ...Object.values(wo)) >= ziel : false, reihe: best, mess: list('mess').length, plus, quiz: list('quiz').some((q) => q.ok === q.von), woche: Math.max(0, ...pr.map((x) => x.max || x.n)), fertig: pr.some((x) => (x.max || x.n) >= total(x.p) - 1) };
}
export const ERF = [
  ['eins', 'Der Anfang', 'Erstes Training geschafft', 'l_eins', (z) => z.n >= 1], ['drei', 'Dranbleiben', '3 Trainings', 'l_tendu', (z) => z.n >= 3], ['ziel', 'Wochenziel', 'Einmal dein Wochenziel erreicht', 'l_fuenf', (z) => z.ziel],
  ['mess', 'Startpunkt', 'Zum ersten Mal gemessen', 'graetschsitz', (z) => z.mess >= 1], ['quiz', 'Gut aufgepasst', 'Ein Quiz ohne Fehler', 'l_passe', (z) => z.quiz], ['prog1', 'Erste Woche', 'Eine Programmwoche geschafft', 'l_coupe', (z) => z.woche >= 7],
  ['zehn', 'Zehn Mal', '10 Trainings', 'l_degage', (z) => z.n >= 10], ['reihe', 'Vier in Folge', '4 Wochen hintereinander geübt', 'l_fondu', (z) => z.reihe >= 4], ['cm5', 'Fünf Zentimeter', '5 cm beweglicher als am Anfang', 'halbspagat', (z) => z.plus >= 5],
  ['stunden', 'Fünf Stunden', '5 Stunden Training insgesamt', 'l_develop', (z) => z.min >= 300], ['fuenfzig', 'Fünfzig Mal', '50 Trainings', 'l_chat', (z) => z.n >= 50], ['prog', 'Durchgezogen', 'Ein ganzes Programm geschafft', 'l_jete', (z) => z.fertig],
];
export function neueErfolge(ziel) { const z = zahlen(ziel), n = ERF.filter(([id, , , , f]) => !get(`erfolg-${id}`) && f(z)); n.forEach(([id]) => put(`erfolg-${id}`, { k: 'erfolg', t: Date.now() })); return n; }
const werte = (m) => list('mess').filter((x) => x.m === m).sort((a, b) => a.t - b.t);

export function seiten(H) {
  const { open, toast, go, render, prefs, setPrefs, esc, img, pic, mins, close, soft, $ } = H;
  const kopf = (t, a = 'leave') => `<div class="head"><button class="ic" data-a="${a}" aria-label="Zurück">${I('back')}</button></div><div class="w"><h1>${t}</h1>`;
  const zeile = (a, ic, t, s = '', v = '') => `<button class="opt st" data-a="${a}"${v ? ` data-v="${v}"` : ''}>${T(ic)}<span>${t}${s ? `<small>${s}</small>` : ''}</span>${I('chev')}</button>`;
  const schalter = (k, ic, t, s, on) => `<button role="switch" data-a="ton" data-v="${k}" aria-checked="${on}">${T(ic)}<span>${t}${s ? `<small>${s}</small>` : ''}</span><i aria-hidden="true"></i></button>`;
  const vol = () => prefs().mvol ?? 50, mus = () => prefs().musik !== false;
  const toene = () => { const p = prefs(); return `<div class="sw">${schalter('musik', 'musik', 'Klaviermusik', 'Wird vor jedem Wechsel leiser', mus())}${mus() ? `<label class="vol">${I('laut')}<input type="range" class="rng" id="mvol" min="10" max="100" step="5" value="${vol()}" style="--p:${(vol() - 10) / .9}%" aria-label="Lautstärke der Musik">${I('snd')}</label>` : ''}${schalter('sound', 'glocke', 'Signaltöne', 'Beim Start und kurz vor dem Ende', p.sound)}${schalter('voice', 'ansage', 'Ansage', 'Sagt die nächste Übung an', p.voice)}</div>`; };

  // ---------- Einstellungen ----------
  const settings = () => { const p = prefs(), lv = H.level(), s = stand(get('prog')), pn = s && PROGRAMS[get('prog').p]; return `${kopf('Einstellungen')}
  <section><h2 class="gh">Training</h2><div class="group">${zeile('lvl', 'level', 'Mein Level', lv === null ? 'Noch nicht gewählt' : LEVELS[lv])}${zeile('wgoal', 'ziel', 'Wochenziel', p.week ? (p.week === 7 ? 'Jeden Tag' : `${p.week} Einheiten`) : 'Keins')}${zeile('prog', 'weg', 'Programm', pn ? pn.n : 'Keins gestartet')}${zeile('again', 'frage', 'Startfragen neu beantworten')}</div></section>
  <section><h2 class="gh">Ton im Training</h2>${toene()}<p class="soft sm hint">Auch im Training über das Lautsprecher-Symbol erreichbar. Hörst du nichts, prüf den Stummschalter am Handy.</p></section>
  <section><h2 class="gh">Aussehen und Start</h2><div class="group">${zeile('farbe', 'farbe', 'Farbwelt', THEMES[H.farbe()][0])}${zeile('replay', 'start', 'Startanimation abspielen')}</div><div class="sw" style="margin-top:10px">${schalter('jingle', 'glocke', 'Ton beim Öffnen', 'Manche iPhones spielen ihn erst, wenn du tippst', p.jingle !== false)}</div></section>
  <section><h2 class="gh">Deine Daten</h2><div class="group">${zeile('bcopy', 'raus', 'Sicherung kopieren', 'Pläne, Verlauf, Messungen und Programm')}${zeile('bin', 'rein', 'Sicherung einfügen')}${zeile('fweg', 'bin', 'Alle Vergleichsfotos löschen')}</div><p class="soft sm hint">${status.cloud ? 'Pläne und Verlauf sind privat in deinem Konto gesichert. Fotos bleiben auf diesem Gerät.' : status.local ? 'Alles liegt nur auf diesem Gerät. Fotos sind nicht in der Sicherung enthalten.' : 'Dieser Browser erlaubt kein Speichern. Alles geht beim Schließen verloren.'}${H.offline() ? ' Die App ist offline bereit.' : ''}</p></section>
  <section><h2 class="gh">Über Tendu</h2><div class="group"><div class="opt st">${T('info')}<span>${EX.length} Übungen, ${LEX.length} Ballettwörter<small>Aktualisiert sich von selbst</small></span></div></div><p class="soft sm hint">Die Tänzerin basiert auf MakeHuman, die Schriften sind Unbounded und Figtree, die Icons kommen von Lucide. Tendu ersetzt keine ärztliche Beratung. Bei Schmerzen hör auf.</p></section></div>`; };

  // ---------- Programm ----------
  const st = () => get('prog'), tagName = (d) => `Woche ${Math.floor(d / 7) + 1}, Tag ${d % 7 + 1}`;
  const hero = () => { // ersetzt auf „Heute“ den Plan, solange ein Programm läuft
    const s = st(), x = stand(s); if (!x || x.fertig) return null; const morgen = x.heute && x.tag;
    if (x.heute || !x.tag) return { h: x.heute ? 'Für heute geschafft' : 'Heute ist Ruhetag', t: x.heute ? (morgen ? `Morgen: ${x.tag.n}` : 'Morgen ist Ruhetag') : 'Pausen gehören zum Training dazu.', b: `<button class="btn" data-a="prog">${I('weg')}Programm ansehen</button>`, a: 'prog' };
    return { h: x.tag.n, t: `${tagName(x.d)}, ${mins(planTime(x.tag))}`, b: `<button class="btn" data-a="ptag" data-v="${x.d}">${I('play')}Training starten</button>`, a: 'prog' };
  };
  const banner = () => (st() && !stand(st())?.fertig ? '' : `<section class="sec"><button class="ban" data-a="prog"><span><b>In 8 Wochen bereit für die erste Ballettstunde</b><small>Programme mit festem Plan für jeden Tag</small></span><img src="${pic('l_tendu')}" alt=""></button></section>`);
  function progPage() {
    const s = st(), x = stand(s);
    if (!x) return `${kopf('Programme')}<p class="soft" style="padding:8px 0 18px">Jeder Tag steht fest, und es wird langsam schwerer. Du brauchst nur eine Matte und eine Wand.</p>${Object.entries(PROGRAMS).map(([k, p]) => `<div class="pcard"><img src="${pic(p.bild)}" alt=""><div><h2>${p.n}</h2><p class="soft">${p.weeks} Wochen, 5 Tage pro Woche. ${p.t}</p><button class="btn full" data-a="pstart" data-v="${k}">Programm beginnen</button></div></div>`).join('')}</div>`;
    const p = PROGRAMS[s.p], done = Math.min(x.d, x.max), wk = Math.min(p.weeks - 1, Math.floor(x.d / 7));
    const wochen = p.themen.map((t, w) => { const ds = [...Array(7)].map((_, i) => w * 7 + i); return `<details class="pw" ${w === wk ? 'open' : ''}><summary><span><b>Woche ${w + 1}: ${t}</b><small>${w < wk || x.fertig ? 'Geschafft' : w === wk ? 'Diese Woche' : 'Kommt noch'}</small></span><span class="pd" aria-hidden="true">${ds.map((d) => `<i class="${d < done ? 'on' : d === x.d && !x.heute ? 'now' : ''}"></i>`).join('')}</span></summary>${ds.map((d) => { const y = tag(s.p, d), da = d < done; return y ? `<button class="opt" data-a="pinfo" data-v="${d}"><span>Tag ${d % 7 + 1}: ${y.n}<small>${mins(planTime(y))}${da ? ', erledigt' : ''}</small></span>${da ? I('ok', 'okg') : I('chev')}</button>` : `<div class="opt soft"><span>Tag ${d % 7 + 1}: Ruhetag</span>${da ? I('ok', 'okg') : ''}</div>`; }).join('')}</details>`; }).join('');
    const h = hero(); return `${kopf(p.n)}<div class="pbar" role="progressbar" aria-label="Fortschritt im Programm" aria-valuemin="0" aria-valuemax="${x.max}" aria-valuenow="${done}"><i style="width:${done / x.max * 100}%"></i></div>
    <div class="ptop">${x.fertig ? '<h2>Geschafft! Du hast das ganze Programm durchgezogen.</h2><button class="btn full" data-a="pende">Neues Programm wählen</button>' : `<h2>${h.h}</h2><p class="soft">${h.t}</p>${x.tag && !x.heute ? h.b.replace('"btn"', '"btn full"') : ''}`}</div>${wochen}${x.fertig ? '' : '<p style="padding-top:20px"><button class="lnk" data-a="pende">Programm beenden</button></p>'}</div>`;
  }

  // ---------- Fortschritt ----------
  let mm = 'spagat', punkt = -1;
  const cm = (v) => `${v} cm`;
  function kurve(m) {
    const r = werte(m), M = MESS[m]; if (!r.length) return `<div class="empty"><p>Miss alle zwei Wochen, wie weit du kommst. Ab der zweiten Messung siehst du hier deine Kurve.</p><button class="btn" data-a="mess" data-v="${m}">Zum ersten Mal messen</button></div>`;
    const W = 340, Hh = 190, l = 34, b = 160, t0 = r[0].t, t1 = r.at(-1).t, max = Math.max(10, Math.ceil(Math.max(...r.map((x) => x.v)) / 10) * 10), X = (t) => (t1 > t0 ? l + 10 + (t - t0) / (t1 - t0) * (W - l - 34) : (W + l) / 2), Y = (v) => b - v / max * 140, i = punkt >= 0 && punkt < r.length ? punkt : r.length - 1, d = r[0].v - r[i].v;
    const pts = r.map((x) => [X(x.t), Y(x.v)]);
    return `<div class="kopfz"><b>${cm(r[i].v)}</b><span class="soft">${datum(r[i].t)}${i ? `, ${d > 0 ? `${cm(d)} näher am Boden` : d < 0 ? `${cm(-d)} weiter weg` : 'unverändert'} seit dem Start` : ', dein Startwert'}</span></div>
    ${r.length > 1 ? `<svg class="kurve" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${M.n}: ${r.length} Messungen, zuerst ${cm(r[0].v)}, zuletzt ${cm(r.at(-1).v)}">${[0, max / 2, max].map((v) => `<line x1="${l}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="${v ? 'gr' : 'nu'}"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}<line class="kz" x1="${pts[i][0]}" x2="${pts[i][0]}" y1="16" y2="${b}"/><path class="li" d="M${pts.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}"/>${pts.map(([x, y], j) => `<circle class="${j === i ? 'an' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${j === i ? 6 : 4.5}"/>`).join('')}<text x="${pts[0][0]}" y="${b + 20}" text-anchor="middle">${datum(t0, { day: 'numeric', month: 'numeric' })}</text>${pts.at(-1)[0] - pts[0][0] > 50 ? `<text x="${pts.at(-1)[0]}" y="${b + 20}" text-anchor="middle">${datum(t1, { day: 'numeric', month: 'numeric' })}</text>` : ''}</svg><p class="soft sm">Abstand ${M.wo} in Zentimetern. Je tiefer die Linie, desto beweglicher bist du.</p>` : ''}
    <div class="acts" style="margin-top:12px"><button class="btn o" data-a="mliste" data-v="${m}">Alle Werte</button><button class="btn" data-a="mess" data-v="${m}">Neu messen</button></div>`;
  }
  const faellig = () => { const l = list('mess').map((x) => x.t); return l.length && Date.now() - Math.max(...l) > 14 * DAY; };
  const messBanner = () => (faellig() ? `<section class="sec"><button class="ban kl" data-a="mfort">${T('mass')}<span><b>Zeit zum Messen</b><small>Deine letzte Messung ist über zwei Wochen her</small></span>${I('chev')}</button></section>` : '');
  const erfolge = () => { const n = ERF.filter(([id]) => get(`erfolg-${id}`)).length; return `<section class="sec"><header><h2>Meilensteine</h2><span class="soft">${n} von ${ERF.length}</span></header><div class="erf">${ERF.map(([id, t, s, b]) => { const g = get(`erfolg-${id}`); return `<div class="${g ? 'on' : ''}"><img src="${pic(b)}" alt="" loading="lazy"><b>${t}</b><small>${g ? `Geschafft am ${datum(g.t)}` : s}</small></div>`; }).join('')}</div></section>`; };
  const fort = () => `<section class="sec" id="mbox"><header><h2>Beweglichkeit</h2></header><div class="chips wrap" style="padding:0 0 14px">${Object.entries(MESS).map(([k, x]) => `<button class="chip" data-a="mwahl" data-v="${k}" aria-pressed="${mm === k}">${x.n}</button>`).join('')}</div>${kurve(mm)}</section>
  <section class="sec"><header><h2>Fotovergleich</h2></header><button class="ban kl" data-a="fotos">${T('foto')}<span><b>Vorher und nachher</b><small>Die Fotos bleiben nur auf deinem Handy</small></span>${I('chev')}</button></section>${erfolge()}`;

  // ---------- Fotos ----------
  let fm = 'fuss', fl = [], fa = '', fb = '';
  const fotoPage = () => { const l = fl.filter((f) => f.m === fm), a = l.find((f) => f.id === fa) || l[0], b = l.find((f) => f.id === fb) || l.at(-1), [n, bild, wie] = MOTIV[fm];
    const seite = (f, t) => `<figure><img src="${F.url(f)}" alt="${n}, ${t}, ${datum(f.t)}"><figcaption><b>${t}</b>${datum(f.t, { day: 'numeric', month: 'short', year: 'numeric' })}</figcaption></figure>`;
    return `${kopf('Fotovergleich')}<div class="chips wrap" style="padding:14px 0 18px">${Object.entries(MOTIV).map(([k, x]) => `<button class="chip" data-a="fmot" data-v="${k}" aria-pressed="${fm === k}">${x[0]}</button>`).join('')}</div>
    ${!l.length ? `<div class="empty"><img src="${pic(bild)}" alt="" style="width:min(100%,260px);margin:auto"><h2>Dein erstes Foto</h2><p>${wie} Nimm jedes Mal denselben Platz, dann siehst du den Unterschied am besten.</p></div>` : l.length === 1 ? `<div class="vgl eins">${seite(a, 'Vorher')}</div><p class="soft" style="padding-top:12px">Mach in ein paar Wochen das nächste Foto. Dann stehen beide hier nebeneinander.</p>` : `<div class="vgl">${seite(a, 'Vorher')}${seite(b, 'Nachher')}</div>`}
    <label class="btn full" style="margin-top:16px">${I('foto')}Foto hinzufügen<input type="file" accept="image/*" id="finput" class="vh"></label>
    ${l.length ? `<h2 style="padding-top:28px">Alle Fotos</h2><div class="flist">${l.map((f) => `<button data-a="fopt" data-v="${f.id}" aria-label="Foto vom ${datum(f.t)}, Aktionen"><img src="${F.url(f)}" alt=""><small>${datum(f.t, { day: 'numeric', month: 'short' })}</small></button>`).join('')}</div>` : ''}<p class="soft sm hint">Deine Fotos bleiben nur auf diesem Gerät. Löschst du die App, sind sie weg. Sichere wichtige Bilder deshalb auch in deiner Fotos-App.</p></div>`; };
  const ladFotos = async () => { try { fl = await F.fotos(); } catch { fl = []; toast('Fotos lassen sich in diesem Browser nicht speichern'); } if (H.V().page === 'fotos') render(true); };

  // ---------- Wissen ----------
  let lq = '', q = null;
  const wissen = () => `<header class="large"><h1>Wissen</h1></header><div class="w"><button class="ban gross" data-a="stunde"><span><b>Deine erste Ballettstunde</b><small>Was du anziehst, wie sie abläuft und welche Wörter du kennen solltest</small></span><img src="${pic('l_knicks')}" alt=""></button>
  <button class="ban kl" data-a="quiz" style="margin-top:10px">${T('frage')}<span><b>Quiz</b><small>${(() => { const l = list('quiz').sort((a, b) => b.t - a.t)[0]; return l ? `Zuletzt ${l.ok} von ${l.von} richtig` : '6 kurze Fragen zu den Ballettwörtern'; })()}</small></span>${I('chev')}</button></div>
  <section class="sec"><header><h2>Ballett-Lexikon</h2><span class="soft">${LEX.length} Wörter</span></header><div class="find" style="margin:0 0 6px">${I('find')}<input id="lq" type="search" placeholder="Wort suchen" aria-label="Lexikon durchsuchen" value="${esc(lq)}" autocomplete="off"></div><div id="lex">${lexListe()}</div></section>`;
  const glatt = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const lexListe = () => { const x = glatt(lq.trim()), l = LEX.filter((e) => !x || glatt(`${e.w} ${e.sp} ${e.t}`).includes(x)); return l.length ? Object.entries(GR).map(([g, n]) => { const y = l.filter((e) => e.g === g); return y.length ? `<h3 class="gh">${n}</h3>${y.map((e) => `<button class="lx" data-a="wort" data-v="${esc(e.w)}"><span class="pic">${img(e.bild)}</span><span><b>${e.w}</b><small>${e.a}</small></span>${I('chev')}</button>`).join('')}` : ''; }).join('') : '<p class="soft" style="padding:20px 0">Dieses Wort ist noch nicht im Lexikon.</p>'; };
  const wort = (w) => { const e = LEX.find((x) => x.w === w); open(`<div class="body"><img class="wbild" src="${pic(e.bild)}" alt="Tänzerin zeigt: ${esc(e.w)}"><div><h2>${e.w}</h2><p class="soft">Sprich: ${e.a}</p></div><p>${e.t}</p>${'speechSynthesis' in window ? `<button class="btn o full" data-a="sprich" data-v="${esc(w)}">${I('snd')}Anhören</button>` : ''}${e.ex.length ? `<div><h3>Passende Übungen</h3>${e.ex.map((x) => `<button class="opt" data-a="ex" data-v="${x}">${BY[x].n}${I('chev')}</button>`).join('')}</div>` : ''}</div>`, 'wort'); };
  const stunde = () => { const pk = prefs().pack || []; return `${kopf('Deine erste Ballettstunde')}<img class="wbild" src="${pic('l_knicks')}" alt="">
  <h2>Das nimmst du mit</h2><div class="picks" style="margin-top:12px">${STUNDE.an.map(([t, s], i) => `<button data-a="pack" data-v="${i}" aria-pressed="${pk.includes(i)}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><i aria-hidden="true">${I('ok')}</i></button>`).join('')}</div>
  <h2 class="ab">So läuft sie ab</h2><ol class="ablauf">${STUNDE.ab.map(([ic, t, s]) => `<li>${T(ic)}<span><b>${t}</b><small>${s}</small></span></li>`).join('')}</ol>
  <h2 class="ab">Diese Wörter hörst du bestimmt</h2><div class="chips wrap">${STUNDE.worte.map((x) => `<button class="chip" data-a="wort" data-v="${x}">${x}</button>`).join('')}</div>
  <h2 class="ab">Gut zu wissen</h2><ul class="tipps">${STUNDE.tipps.map((t) => `<li>${I('ok')}<span>${t}</span></li>`).join('')}</ul>${st() && !stand(st())?.fertig ? '' : `<button class="btn full" style="margin-top:24px" data-a="prog">In 8 Wochen vorbereiten</button>`}</div>`; };
  function quiz() {
    if (!q) q = { f: fragen(), i: 0, ok: 0, w: null };
    if (q.i >= q.f.length) return `${kopf(q.ok === q.f.length ? 'Alles richtig!' : `${q.ok} von ${q.f.length} richtig`, 'qleave')}<img class="wbild" src="${pic(q.ok === q.f.length ? 'l_jete' : 'l_tendu')}" alt="">${q.neu?.length ? `<p class="soft" style="padding-bottom:12px">Neuer Meilenstein: ${q.neu.map((e) => e[1]).join(', ')}</p>` : ''}${q.falsch?.length ? `<h2>Schau dir das noch einmal an</h2>${q.falsch.map((e) => `<button class="lx" data-a="wort" data-v="${esc(e.w)}"><span class="pic">${img(e.bild)}</span><span><b>${e.w}</b><small>${e.t}</small></span>${I('chev')}</button>`).join('')}` : ''}<div class="acts" style="margin-top:20px"><button class="btn o" data-a="qleave">Fertig</button><button class="btn" data-a="qneu">Noch einmal</button></div></div>`;
    const f = q.f[q.i], w = q.w !== null, r = f.a.indexOf(f.l);
    return `<div class="head"><button class="ic" data-a="qleave" aria-label="Quiz beenden">${I('x')}</button><div class="fp" role="progressbar" aria-label="Frage ${q.i + 1} von ${q.f.length}" aria-valuemin="0" aria-valuemax="${q.f.length}" aria-valuenow="${q.i + 1}"><i style="width:${(q.i + 1) / q.f.length * 100}%"></i></div></div><div class="w">${f.art === 'sinn' ? `<h1>Was bedeutet „${f.l.w}“?</h1>` : `<h1>Wie heißt das?</h1><p style="padding-top:8px">${f.l.t.replace(/ (Daher|Auf Französisch) .*/, '')}</p>`}
    ${f.art === 'wort' || w ? `<img class="wbild kl" src="${pic(f.l.bild)}" alt="">` : ''}<div class="picks" style="margin-top:16px">${f.a.map((x, i) => `<button data-a="qw" data-v="${i}" ${w ? 'aria-disabled="true"' : ''} class="${w ? (i === r ? 'ri' : i === q.w ? 'fa2' : 'aus') : ''}"><span>${f.art === 'sinn' ? x.t.replace(/ (Daher|Auf Französisch) .*/, '') : `<b>${x.w}</b>`}${w && (i === r || i === q.w) ? `<small>${i === r ? 'Richtig' : 'Deine Antwort'}</small>` : ''}</span>${w && i === r ? I('ok') : w && i === q.w ? I('x') : ''}</button>`).join('')}</div></div>${w ? `<div class="bar"><button class="btn" data-a="qw2">${q.i + 1 === q.f.length ? 'Ergebnis ansehen' : 'Weiter'}</button></div>` : ''}`;
  }

  const A = {
    set: () => go({ page: 'settings' }), prog: () => { close(); go({ page: 'prog' }); }, stunde: () => go({ page: 'stunde' }), fotos: () => { go({ page: 'fotos' }); ladFotos(); }, wort, mfort: () => { go({ tab: 'verlauf', page: '' }); $('#mbox').scrollIntoView({ block: 'start' }); },
    ton: (k) => { const p = prefs(), alt = k === 'musik' ? mus() : k === 'jingle' ? p.jingle !== false : p[k]; setPrefs({ [k]: !alt }); if (k === 'musik') H.musikAn(); if (k === 'voice' && !alt) H.say('Ansage an'); A.tonNeu(); },
    tonNeu: (auf) => { if (auf || H.dlg.open) open(`<div class="body"><h2>Ton</h2>${toene()}</div>`, 'ton'); else render(true); H.fokus(); },
    pstart: (k) => { const s = st(); put('prog', { k: 'prog', p: k, n: 0, t: 0, s: Date.now(), max: s?.max || 0 }); render(); toast('Dein Programm beginnt heute'); },
    pende: () => { const s = st(); if (stand(s)?.fertig) { put(uid('prog-'), { ...s, k: 'prog' }); del('prog'); return render(); } del('prog'); render(); toast('Programm beendet', () => { put('prog', s); render(); }); },
    ptag: (d) => { const s = st(), y = tag(s.p, +d); H.start({ n: y.n, rest: y.rest, items: y.items, prog: +d }); },
    pinfo: (d) => { const y = tag(st().p, +d), x = stand(st()); open(`<div class="body"><div><h2>${y.n}</h2><p class="soft">${tagName(+d)}, ${mins(planTime(y))}</p></div><div>${y.items.map((it) => `<div class="plan" style="grid-template-columns:64px 1fr auto;padding:7px 0"><span class="pic" style="height:58px">${img(it.e)}</span><b>${BY[it.e].n}</b><span class="soft sm">${H.amount(it)}</span></div>`).join('')}</div><button class="btn full" data-a="ptag" data-v="${d}">${I('play')}${+d === x.d && !x.heute ? 'Starten' : 'Trotzdem jetzt üben'}</button></div>`, 'pinfo'); },
    mwahl: (k) => { mm = k; punkt = -1; render(true); },
    mess: (k) => { const l = werte(k).at(-1), v = l ? l.v : 30; open(`<div class="body"><h2>${MESS[k].n} messen</h2><img class="wbild kl" src="${pic(MESS[k].bild)}" alt=""><p>${MESS[k].wie}</p><div class="mins" style="margin:0"><p aria-hidden="true"><span id="mnum">${v}</span> cm</p><p class="soft" style="font-weight:400;font-size:1rem">${MESS[k].wo}</p><input type="range" class="rng" id="mval" min="0" max="${k === 'vor' ? 50 : 90}" step="1" value="${v}" style="--p:${v / (k === 'vor' ? 50 : 90) * 100}%" aria-label="Abstand in Zentimetern"></div><button class="btn full" data-a="mok" data-v="${k}">Speichern</button></div>`, 'mess'); },
    mok: (k) => { const v = +$('#mval').value, h = werte(k).find((x) => mid(x.t) === mid(Date.now())), alt = werte(k)[0]; put(h?.id || uid('mess-'), { k: 'mess', m: k, v, t: h?.t || Date.now() }); mm = k; punkt = -1; const n = H.pruef(); soft(); toast(n.length ? `Neuer Meilenstein: ${n[0][1]}` : alt && alt.v > v ? `${alt.v - v} cm weiter als am Anfang` : 'Messung gespeichert'); },
    mliste: (k) => open(`<div class="body"><h2>${MESS[k].n}</h2>${werte(k).length ? `<table class="tab"><caption class="vh">Alle Messungen</caption><thead><tr><th>Datum</th><th>${MESS[k].wo}</th><th><span class="vh">Löschen</span></th></tr></thead><tbody>${werte(k).reverse().map((x) => `<tr><td>${datum(x.t, { day: 'numeric', month: 'long', year: 'numeric' })}</td><td>${cm(x.v)}</td><td><button class="ic soft" data-a="mdel" data-v="${esc(x.id)}" aria-label="Messung vom ${datum(x.t)} löschen">${I('bin')}</button></td></tr>`).join('')}</tbody></table>` : '<p class="soft">Keine Messungen.</p>'}</div>`, 'mliste'),
    mdel: (id) => { const x = del(id); punkt = -1; A.mliste(x.m); toast('Messung gelöscht', () => { put(x.id, x); if (H.dlg.open) A.mliste(x.m); else render(true); }); },
    fmot: (k) => { fm = k; fa = fb = ''; render(true); },
    fopt: (id) => { const f = fl.find((x) => x.id === id); open(`<div class="body"><h2>Foto vom ${datum(f.t)}</h2><img src="${F.url(f)}" alt="" style="max-height:44vh;max-width:100%;margin:auto;border-radius:16px"><div><button class="opt" data-a="fvor" data-v="${id}">Als „Vorher“ zeigen</button><button class="opt" data-a="fnach" data-v="${id}">Als „Nachher“ zeigen</button><button class="opt" style="color:var(--red)" data-a="fdel" data-v="${id}">Foto löschen</button></div></div>`, 'fopt'); },
    fvor: (id) => { fa = id; soft(); }, fnach: (id) => { fb = id; soft(); },
    fdel: async (id) => { const f = fl.find((x) => x.id === id); await F.weg(id); close(); await ladFotos(); toast('Foto gelöscht', async () => { await F.zurueck(f); ladFotos(); }); },
    fweg: () => open('<div class="body"><h2>Alle Vergleichsfotos löschen?</h2><p class="soft">Das lässt sich nicht rückgängig machen. Fotos in deiner Fotos-App bleiben erhalten.</p><div class="acts"><button class="btn o" data-a="close">Behalten</button><button class="btn" data-a="fwegja">Alle löschen</button></div></div>', 'fweg'),
    fwegja: async () => { try { await F.alleWeg(); fl = []; close(); toast('Alle Vergleichsfotos gelöscht'); } catch { close(); toast('Das hat nicht geklappt'); } },
    sprich: (w) => { try { const u = new SpeechSynthesisUtterance(LEX.find((x) => x.w === w).sp); u.lang = w === 'Spotting' || w === 'Spann (Arch)' ? 'en-US' : /^(Adagio|Allegro)$/.test(w) ? 'it-IT' : 'fr-FR'; u.rate = .8; const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').startsWith(u.lang.slice(0, 2))); if (v) u.voice = v; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { toast('Vorlesen klappt auf diesem Gerät nicht'); } },
    pack: (i) => { const p = prefs().pack || []; setPrefs({ pack: p.includes(+i) ? p.filter((x) => x !== +i) : [...p, +i] }); render(true); },
    quiz: () => { q = null; go({ page: 'quiz' }); }, qneu: () => { q = null; render(); }, qleave: () => { q = null; go({ page: '' }); },
    qw: (i) => { if (q.w !== null) return; const f = q.f[q.i]; q.w = +i; if (f.a[q.w] === f.l) q.ok++; else (q.falsch ||= []).push(f.l); render(true); H.live(f.a[q.w] === f.l ? 'Richtig' : `Leider falsch. Richtig ist: ${f.art === 'sinn' ? f.l.t : f.l.w}`); $('[data-a=qw2]').focus({ preventScroll: true }); },
    qw2: () => { q.i++; q.w = null; if (q.i >= q.f.length) { put(uid('quiz-'), { k: 'quiz', t: Date.now(), ok: q.ok, von: q.f.length }); q.neu = H.pruef(); } render(); },
  };
  document.addEventListener('input', (e) => {
    const t = e.target; if (t.id === 'lq') { lq = t.value; abgleich($('#lex'), lexListe()); }
    if (t.id === 'mval') { $('#mnum').textContent = t.value; t.style.setProperty('--p', `${t.value / t.max * 100}%`); t.setAttribute('aria-valuetext', `${t.value} Zentimeter`); }
    if (t.id === 'mvol') { t.style.setProperty('--p', `${(t.value - 10) / .9}%`); setPrefs({ mvol: +t.value }); musik.volume(t.value / 100); }
  });
  document.addEventListener('change', async (e) => { if (e.target.id !== 'finput' || !e.target.files[0]) return; try { const f = await F.neu(e.target.files[0], fm); fb = f.id; toast('Foto gespeichert'); } catch { toast('Das Foto ließ sich nicht speichern. Versuch ein anderes.'); } ladFotos(); });
  document.addEventListener('pointerdown', (e) => { const s = e.target.closest?.('.kurve'); if (!s) return; const zieh = (ev) => { const b = s.isConnected ? s : $('.kurve'); if (!b) return; const r = b.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 340, c = [...b.querySelectorAll('circle')].map((k) => Math.abs(k.getAttribute('cx') - x)), i = c.indexOf(Math.min(...c)); if (i !== punkt) { punkt = i; render(true); } }; zieh(e); const ab = () => { removeEventListener('pointermove', zieh); }; addEventListener('pointermove', zieh); addEventListener('pointerup', ab, { once: true }); addEventListener('pointercancel', ab, { once: true }); });
  return {
    pages: { settings, prog: progPage, stunde, quiz, fotos: fotoPage }, wissen, fort, hero, banner, messBanner, A, vol: () => vol() / 100, mus,
    ladFotos, // Tag im Programm abhaken, wenn mindestens die Hälfte der Übungen gemacht ist
    fertig: (R) => { const s = st(), x = stand(s); if (R.p.prog === undefined || !x || x.heute || R.p.prog !== x.d || R.done.size * 2 < R.p.items.length) return false; put('prog', { ...s, n: x.d + 1, t: Date.now(), max: Math.max(s.max || 0, x.d + 1) }); return true; },
  };
}
