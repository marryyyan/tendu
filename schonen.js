// „Heute zwickt etwas“: Welche Übungen eine Stelle belasten und womit sie sich ersetzen lassen (ohne DOM, testbar mit node)
import { EX, BY } from './exercises.js';
const w = (s) => new Set(s.split(' '));
export const STELLEN = {
  nacken: ['Nacken', w('nacken schulterkreis bruecke kamel cambrehinten kobra bogen superman schulterbruecke plank hund abrollen')],
  schulter: ['Schulter', w('schulterkreis hund plank bruecke bogen kamel puppy bandueber stangeruecken trizeps brustoeffner portdebras attitude quadausfall cambreseit cambrehinten kobra ausfalldreh superman')],
  hand: ['Handgelenk', w('hund katzekuh vierarabesque bruecke kobra ausfalldreh halbspagat laengsspagat blockspagat querspagat frosch stangeruecken penche spannhand bandpoint')],
  ruecken: ['Rücken', w('abrollen hund kobra sphinx superman bogen bruecke kamel arabesque vierarabesque cambreseit cambrehinten attitude penche vorbeugesitz vorbeugestand pancake teaser plank drehsitz liegedreh ausfalldreh graetscheseit stangevor stangeseit stangeruecken laengsspagat ueberspagat blockspagat quadausfall developpe battementliegend beinnase pendelvor')],
  huefte: ['Hüfte', w('frosch liegefrosch taube figurvier muschel neunzig happybaby ausfall quadausfall ausfalldreh grandplie pendelvor pendelseit schmetterling graetschsitz pancake graetscheseit querspagat laengsspagat blockspagat ueberspagat halbspagat wandgraetsche developpe battementliegend penche arabesque vierarabesque seitheben secondebalance stangevor stangeseit passeliegend drehliegend teaser attitude passebalance bruecke kamel bogen drehsitz')],
  knie: ['Knie', w('demiplie grandplie spannkniend zehensitz fersensitz ausfall quadausfall ausfalldreh halbspagat taube neunzig frosch kamel katzekuh vierarabesque puppy kind attitude bogen laengsspagat blockspagat ueberspagat knieumarmen schmetterling soleus einbein passebalance bruecke happybaby spannhand')],
  fuss: ['Fuß', w('releve passebalance zehensitz spannkniend spannhand fersensitz bandpoint einbein fersenwand pointflex kurzerfuss zehenheben handtuch fussrolle wade soleus hund demiplie grandplie pendelvor pendelseit arabesque secondebalance penche attitude ausfalldreh plank bruecke')],
};
export const belastet = (e, a) => a.some((s) => STELLEN[s]?.[1].has(e));
/** Tauscht belastende Übungen gegen ähnliche, die passen. Was sich nicht ersetzen lässt, fällt weg. eq: vorhandene Hilfsmittel */
export function schone(p, a, { lv = 0, eq = [] } = {}) {
  const x = a.filter((s) => STELLEN[s]); if (!x.length) return { ...p, neu: 0, weg: 0 };
  const da = new Set(p.items.map((i) => i.e)), kann = new Set([...eq, ...p.items.flatMap((i) => BY[i.e].eq)]), max = Math.max(lv, ...p.items.map((i) => (belastet(i.e, x) ? 0 : BY[i.e].lv))), items = []; let neu = 0, weg = 0;
  for (const it of p.items) {
    if (!belastet(it.e, x)) { items.push({ ...it }); continue; }
    const o = BY[it.e], c = EX.filter((e) => e.ph === o.ph && !da.has(e.id) && e.lv <= max && !belastet(e.id, x) && e.eq.every((q) => kann.has(q)));
    const e = c.find((y) => y.m.some((m) => o.m.includes(m))) || c[0]; if (!e) { weg++; continue; }
    da.add(e.id); neu++; items.push({ e: e.id, v: e.ty === 't' ? (o.ty === 't' ? Math.min(it.v, Math.max(e.v, 30)) : e.v) : e.v });
  }
  return { ...p, items, neu, weg };
}
