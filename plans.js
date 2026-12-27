// Zeitberechnung, Vorlagen und automatische Planerstellung (ohne DOM, testbar mit node)
import { EX, BY } from './exercises.js';
export const PREP = 6, SWITCH = 6;
export const secs = (it) => { const e = BY[it.e]; return e.ty === 't' ? it.v : it.v * (e.sp || 4); };
export const itemTime = (it, rest) => (BY[it.e].s ? secs(it) * 2 + SWITCH : secs(it)) + rest;
export const planTime = (p) => Math.max(0, PREP + p.items.reduce((s, it) => s + itemTime(it, p.rest), 0) - (p.items.length ? p.rest : PREP));
export const item = (id, v) => ({ e: id, v: v || BY[id].v });
const T = (id, n, ids) => ({ id, n, lv: Math.max(...ids.map((x) => BY[Array.isArray(x) ? x[0] : x].lv)), rest: 8, items: ids.map((x) => (Array.isArray(x) ? item(...x) : item(x))) });
export const TEMPLATES = [
  T('v-start', 'Ballett-Vorbereitung', ['schulterkreis', ['katzekuh', 8], 'demiplie', 'kurzerfuss', 'drehliegend', ['schmetterling', 30], ['ausfall', 30], ['vorbeugesitz', 30], 'portdebras', 'kind']),
  T('v-arch', 'Arches aufbauen', ['pointflex', 'kurzerfuss', 'zehenheben', 'einbein', 'spannhand', 'fersensitz', ['zehensitz', 20], ['beinewand', 60]]),
  T('v-sanft', 'Beweglich werden, ganz sanft', [['katzekuh', 8], 'abrollen', ['hund', 10], ['ausfall', 30], 'figurvier', ['graetschsitz', 30], ['schmetterling', 40], 'sphinx', 'liegedreh', 'kind']),
  T('v-basis', 'Erste Schritte zum Spagat', ['pendelvor', 'hund', 'ausfall', 'halbspagat', 'vorbeugestand', 'graetschsitz', 'schmetterling', 'kind']),
  T('v-morgen', 'Geschmeidig in den Morgen', ['nacken', 'schulterkreis', ['katzekuh', 8], ['abrollen', 4], 'hund', 'sphinx', 'kind']),
  T('v-vor', 'Vor dem Balletttraining', ['schulterkreis', 'demiplie', 'grandplie', 'pendelvor', 'pendelseit', 'releve', 'ausfalldreh', 'battementliegend']),
  T('v-spagat', 'Weg zum Längsspagat', ['hund', 'ausfalldreh', 'battementliegend', 'ausfall', 'quadausfall', 'halbspagat', 'beinnase', 'blockspagat', 'laengsspagat', 'kind']),
  T('v-quer', 'Weg zum Querspagat', ['grandplie', 'katzekuh', 'seitheben', 'schmetterling', 'graetschsitz', 'graetscheseit', 'frosch', 'pancake', 'querspagat', 'wandgraetsche']),
  T('v-arabesque', 'Schöne Arabesque', ['katzekuh', 'superman', 'vierarabesque', 'ausfall', 'quadausfall', 'kobra', 'arabesque', 'cambrehinten', 'bogen', 'kind', 'liegedreh']),
  T('v-fuss', 'Spann und starke Füße', ['pointflex', 'releve', 'bandpoint', 'wade', 'soleus', 'zehensitz', 'spannkniend', ['beinewand', 60]]),
  T('v-abend', 'Abends loslassen', [['vorbeugesitz', 60], 'schmetterling', 'liegedreh', 'happybaby', 'knieumarmen', ['wandgraetsche', 120], 'ruhe']),
];
// Kurze Einheiten für zwischendurch, ohne Geräte und ohne Vorkenntnisse. zeit: wann sie besonders passen (Stunde von, bis)
const K = (zeit, ...a) => ({ ...T(...a), zeit });
export const KURZ = [
  { ...K([0, 0], 'k-gvor', 'Vor dem Krafttraining', ['schulterkreis', ['katzekuh', 8], ['abrollen', 4], ['hund', 8], ['ausfall', 20]]), ort: 'gym' },
  { ...K([0, 0], 'k-gnach', 'Nach dem Krafttraining', [['ausfall', 35], ['vorbeugesitz', 40], 'figurvier', 'sphinx', ['kind', 40]]), ort: 'gym' },
  K([5, 11], 'k-wach', 'Wach werden', ['nacken', 'schulterkreis', ['katzekuh', 8], ['abrollen', 4], ['hund', 8]]),
  K([12, 18], 'k-sitz', 'Nach dem Sitzen', ['nacken', ['katzekuh', 8], ['ausfall', 30], 'sphinx']),
  K([19, 29], 'k-schlaf', 'Vor dem Schlafen', [['vorbeugesitz', 40], 'liegedreh', 'knieumarmen', ['kind', 40]]),
  K([0, 0], 'k-fuss', 'Füße und Arches', ['pointflex', 'kurzerfuss', 'zehenheben', 'spannhand']),
  K([0, 0], 'k-huefte', 'Hüfte öffnen', [['schmetterling', 40], 'figurvier', ['graetschsitz', 40], 'kind']),
];

const round5 = (x) => Math.max(10, Math.round(x / 5) * 5);
const SHARE = { warm: .2, aktiv: .2, dehn: .48, cool: .12 };
const ORDER = { warm: 0, aktiv: 1, dehn: 2, cool: 3 };
/** o: {min, goals[], lv, eq[], hold: .75|1|1.4, kraft: bool, fav: Set} */
export function generate(o, rnd = Math.random) {
  const total = o.min * 60, rest = o.min <= 10 ? 5 : 8;
  const share = { ...SHARE }; if (!o.kraft) { share.dehn += share.aktiv; share.aktiv = 0; }
  const ok = (e) => !o.ohne?.(e.id) && e.lv <= o.lv && e.eq.every((q) => o.eq.includes(q)) && (o.kraft || e.ph !== 'aktiv');
  const hit = (e) => !o.goals.length || e.z.some((z) => o.goals.includes(z));
  const used = new Set(), mus = {}, items = [];
  const val = (e) => (e.ty === 't' ? round5(e.v * o.hold * (o.last || 1) * (o.lv ? 1 : .8)) : e.v);
  const pick = (ph, budget) => {
    let t = 0;
    for (;;) {
      const c = EX.filter((e) => e.ph === ph && ok(e) && !used.has(e.id) && t + itemTime(item(e.id, val(e)), rest) <= budget * (t ? 1.12 : 1.9));
      if (!c.length) break;
      const s = c.map((e) => [e, (hit(e) ? 4 : 0) + (e.lv === o.lv ? 1.2 : 0) + (o.fav?.has(e.id) ? 1.5 : 0) - e.m.reduce((a, m) => a + (mus[m] || 0), 0) * .45 + rnd() * 2.6]).sort((a, b) => b[1] - a[1]);
      const e = s[0][0]; used.add(e.id); e.m.forEach((m) => { mus[m] = (mus[m] || 0) + 1; });
      const it = item(e.id, val(e)); items.push(it); t += itemTime(it, rest);
      if (t >= budget * .9) break;
    }
    return t;
  };
  let carry = 0;
  for (const ph of ['warm', 'aktiv', 'cool', 'dehn']) { const b = total * share[ph] + carry; if (b <= 0 || (!share[ph])) continue; carry = b - pick(ph, b); }
  // Reicht die Auswahl nicht für die Zeit, wichtigste Dehnungen ein zweites Mal
  const time = () => planTime({ items, rest });
  const again = items.filter((i) => BY[i.e].ph === 'dehn' && hit(BY[i.e]));
  for (let k = 0; k < 40 && again.length && total - time() > 60; k++) items.push({ ...again[k % again.length], again: 1 + Math.floor(k / again.length) });
  const cap = o.lv ? 180 : 60; // ohne Vorerfahrung lieber kurz halten und wiederholen
  const pos = new Map(EX.map((e, i) => [e.id, i]));
  items.sort((a, b) => { const A = BY[a.e], B = BY[b.e]; return ORDER[A.ph] - ORDER[B.ph] || (a.again || 0) - (b.again || 0) || (A.ph === 'dehn' ? A.lv - B.lv : 0) || pos.get(a.e) - pos.get(b.e); });
  items.forEach((i) => { delete i.again; });
  // Haltezeiten so strecken oder kürzen, dass die Wunschzeit passt
  for (let k = 0; k < 6; k++) {
    const d = total - time(), hold = items.filter((i) => BY[i.e].ty === 't'), sum = hold.reduce((a, i) => a + i.v * (BY[i.e].s ? 2 : 1), 0);
    if (Math.abs(d) < 15 || !sum) break;
    const f = Math.min(1.5, Math.max(.6, 1 + d / sum)); hold.forEach((i) => { i.v = Math.min(BY[i.e].ph === 'cool' ? 180 : cap, Math.max(15, round5(i.v * f))); });
  }
  return { rest, items };
}
/** andere Übung derselben Phase für Position i */
export function swap(plan, i, o, rnd = Math.random) {
  const cur = BY[plan.items[i].e], has = new Set(plan.items.map((x) => x.e));
  const c = EX.filter((e) => e.ph === cur.ph && !has.has(e.id) && !o.ohne?.(e.id) && e.lv <= o.lv && e.eq.every((q) => o.eq.includes(q)));
  if (!c.length) return false;
  const best = c.filter((e) => e.m.some((m) => cur.m.includes(m))), l = best.length ? best : c, e = l[Math.floor(rnd() * l.length)];
  plan.items[i] = item(e.id); return true;
}
