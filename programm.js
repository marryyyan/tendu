// Mehrwochenprogramme: Jeder Tag steht fest. Alle zwei Wochen kommen neue Übungen dazu, die Zeiten wachsen langsam (ohne DOM, testbar mit node)
import { BY } from './exercises.js';
import { item } from './plans.js';
const w = (s) => s.split(' ');
export const PROGRAMS = {
  stunde: { n: 'Bereit für die erste Ballettstunde', kurz: 'In 8 Wochen zur ersten Stunde', t: 'Füße, Hüfte, Haltung und Balance, ganz ohne Vorkenntnisse.', bild: 'l_tendu', weeks: 8, tage: ['Beine und Hüfte', 'Füße und Haltung', 'Ganzer Körper', 'Kurze Fußeinheit'],
    themen: ['Ankommen', 'In den Rhythmus finden', 'Füße aufwecken', 'Hüfte öffnen', 'Aufrecht stehen', 'Balance finden', 'Alles verbinden', 'Generalprobe'],
    b: [[w('schulterkreis katzekuh demiplie ausfall schmetterling vorbeugesitz kind'), w('nacken pointflex kurzerfuss zehenheben einbein sphinx liegedreh'), w('katzekuh hund drehliegend schulterbruecke graetschsitz portdebras kind'), w('pointflex zehenheben kurzerfuss')],
      [w('schulterkreis abrollen demiplie muschel ausfall liegefrosch vorbeugesitz kind'), w('pointflex kurzerfuss fersenwand einbein spannhand fersensitz superman sphinx'), w('katzekuh hund drehliegend vierarabesque schulterbruecke graetschsitz portdebras liegedreh'), w('pointflex fersenwand spannhand')],
      [w('abrollen demiplie muschel passeliegend ausfall halbspagat schmetterling kind'), w('pointflex kurzerfuss fersenwand einbein zehensitz spannhand vierarabesque puppy'), w('katzekuh hund seitheben superman vorbeugestand graetschsitz portdebras liegedreh'), w('fersenwand einbein spannhand portdebras')],
      [w('abrollen demiplie seitheben passeliegend ausfall halbspagat graetschsitz schmetterling kind'), w('pointflex fersenwand einbein zehensitz spannhand vierarabesque schulterbruecke puppy liegedreh'), w('schulterkreis demiplie pointflex fersenwand passeliegend vierarabesque vorbeugestand halbspagat portdebras ruhe'), w('fersenwand einbein spannhand portdebras')]] },
  arches: { n: 'Arches und starke Füße', kurz: 'In 6 Wochen zu starken Füßen', t: 'Mehr Kraft im Fußgewölbe und ein beweglicher Spann.', bild: 'spannhand', weeks: 6, tage: ['Kraft im Fuß', 'Spann dehnen', 'Fuß und Balance', 'Kurze Fußeinheit'],
    themen: ['Den Fuß spüren', 'Gewölbe aufbauen', 'Spann dehnen', 'Höher auf den Ballen', 'Balance', 'Stark und lang'],
    b: [[w('pointflex kurzerfuss zehenheben demiplie wade beinewand'), w('pointflex spannhand fersensitz zehensitz vorbeugesitz'), w('kurzerfuss zehenheben einbein soleus spannhand'), w('pointflex zehenheben')],
      [w('pointflex kurzerfuss zehenheben fersenwand wade soleus beinewand'), w('pointflex zehenheben spannhand fersensitz zehensitz hund vorbeugesitz'), w('kurzerfuss fersenwand einbein demiplie soleus spannhand'), w('pointflex kurzerfuss')],
      [w('pointflex kurzerfuss zehenheben fersenwand einbein wade soleus beinewand'), w('pointflex fersenwand spannhand fersensitz zehensitz hund vorbeugesitz kind'), w('kurzerfuss demiplie fersenwand einbein zehensitz soleus spannhand beinewand'), w('pointflex fersenwand spannhand')]] },
  spagat: { n: 'Grundlagen für den Spagat', kurz: 'In 8 Wochen dem Spagat näher', t: 'Hüfte und Beinrückseiten sanft und regelmäßig dehnen.', bild: 'halbspagat', weeks: 8, tage: ['Hüfte vorn', 'Beinrückseite', 'Grätsche und Innenseite', 'Kurz mobil bleiben'],
    themen: ['Sanft anfangen', 'Dranbleiben', 'Tiefer in den Ausfallschritt', 'Lange Beine', 'Halber Spagat', 'Kraft dazu', 'Ruhig länger halten', 'Zeig, was geht'],
    b: [[w('katzekuh demiplie schulterbruecke ausfall figurvier kind'), w('katzekuh hund abrollen vorbeugesitz liegedreh kind'), w('drehliegend schmetterling graetschsitz liegefrosch knieumarmen'), w('katzekuh ausfall')],
      [w('katzekuh hund schulterbruecke ausfall figurvier schmetterling kind'), w('abrollen hund muschel vorbeugesitz graetschsitz liegedreh kind'), w('drehliegend muschel schmetterling graetschsitz happybaby liegefrosch'), w('hund ausfall')],
      [w('katzekuh hund passeliegend ausfall halbspagat figurvier kind'), w('abrollen hund seitheben halbspagat vorbeugestand vorbeugesitz liegedreh'), w('drehliegend seitheben schmetterling graetschsitz happybaby liegefrosch'), w('hund ausfall halbspagat')],
      [w('katzekuh hund schulterbruecke passeliegend ausfall halbspagat figurvier schmetterling kind'), w('abrollen hund seitheben halbspagat vorbeugestand graetschsitz vorbeugesitz liegedreh'), w('drehliegend seitheben muschel schmetterling graetschsitz happybaby liegefrosch kind'), w('hund ausfall halbspagat')]] },
};
const WOCHE = [0, 3, 1, null, 2, 3, null]; // Training, kurz, Training, Ruhe, Training, kurz, Ruhe
const STEIG = [.65, .8, .75, .9, .85, 1, .95, 1.1];
/** Tag d (ab 0): null = Ruhetag, sonst { n, items, rest } */
export function tag(id, d, f = 1) { // f: Anpassung aus den Bewertungen nach dem Training
  const p = PROGRAMS[id], wk = Math.floor(d / 7), s = WOCHE[d % 7]; if (s === null) return null;
  return { n: p.tage[s], rest: 8, items: p.b[Math.floor(wk / 2)][s].map((e) => { const x = BY[e]; return item(e, x.ty === 't' ? Math.max(15, Math.round(x.v * STEIG[wk] * f / 5) * 5) : Math.max(4, Math.round(x.v * STEIG[wk] * f))); }) };
}
export const total = (id) => PROGRAMS[id].weeks * 7;
const mid = (t) => { const x = new Date(t); x.setHours(0, 0, 0, 0); return x; };
/** Wo steht das Programm? d = heutiger Tag, heute = schon erledigt. Ein Ruhetag vergeht von allein. */
export function stand(st, f = 1, now = Date.now()) {
  if (!st || !PROGRAMS[st.p]) return null;
  let d = st.n; const max = total(st.p), diff = st.t ? Math.round((mid(now) - mid(st.t)) / 864e5) : 99;
  if (d < max && diff >= 2 && !tag(st.p, d)) d++;
  if (d === max - 1 && !tag(st.p, d)) d = max; // auf den letzten Ruhetag muss niemand warten
  return { d, max, fertig: d >= max, heute: diff === 0, tag: d < max ? tag(st.p, d, f) : null };
}
