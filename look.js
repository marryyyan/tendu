// Aussehen der Tänzerin: Auswahl für Startfragen und Einstellungen. Bewusst ohne 3D-Bibliothek, damit die App schnell startet.
export const GESICHT = { mila: { n: 'Mila', haut: 'hell', haar: 'dunkelbraun', auge: 'gruen', fr: 'dutt' }, amara: { n: 'Amara', haut: 'braun', haar: 'schwarz', auge: 'braun', fr: 'locken' }, yuna: { n: 'Yuna', haut: 'sehrhell', haar: 'schwarz', auge: 'braun', fr: 'zwei' }, lina: { n: 'Lina', haut: 'sehrhell', haar: 'blond', auge: 'blau', fr: 'dutt' }, samira: { n: 'Samira', haut: 'bronze', haar: 'dunkelbraun', auge: 'braun', fr: 'tief' } };
export const HAUT = { // Haut, Lippen, Strumpfhose, Wangenröte
  sehrhell: ['Sehr hell', '#f6d2bc', '#cf6a6c', '#f7c6c6', .3], hell: ['Hell', '#efbea2', '#c4646a', '#f5bcbc', .3], mittel: ['Mittel', '#dba67f', '#b85f58', '#edb9a4', .27], bronze: ['Bronze', '#c08a62', '#ab5a52', '#d9a586', .24], braun: ['Braun', '#8a5438', '#8f3b40', '#9c6246', .22], dunkel: ['Dunkel', '#5e3726', '#7a3136', '#714634', .16] };
export const HAAR = { schwarz: ['Schwarz', '#17131a'], dunkelbraun: ['Dunkelbraun', '#3b2016'], braun: ['Braun', '#6b3d22'], blond: ['Blond', '#a87a45'], hellblond: ['Hellblond', '#cba76c'], kupfer: ['Kupfer', '#9a4520'], silber: ['Silber', '#a5a2ab', '#7a706a'] };
export const AUGE = { braun: ['Braun', '#4a2a18'], gruen: ['Grün', '#5b7a52'], blau: ['Blau', '#4c6f8c'], grau: ['Grau', '#6d747c'] };
export const FRISUR = { dutt: 'Dutt', tief: 'Tiefer Knoten', locken: 'Lockenknoten', zwei: 'Zwei Dutts' };
/** Gültige Auswahl, was fehlt oder unbekannt ist, wird ersetzt */
export function look(l) { const g = Object.hasOwn(GESICHT, l?.g) ? l.g : 'mila', v = GESICHT[g], ok = (o, x, d) => (Object.hasOwn(o, x) ? x : d); return { g, haut: ok(HAUT, l?.haut, v.haut), haar: ok(HAAR, l?.haar, v.haar), auge: ok(AUGE, l?.auge, v.auge), fr: ok(FRISUR, l?.fr, v.fr) }; }
export const kennung = (l) => { const x = look(l); return [x.g, x.haut, x.haar, x.auge, x.fr].join('-'); };
export const aus = (k) => { const [g, haut, haar, auge, fr] = String(k).split('-'); return look({ g, haut, haar, auge, fr }); };
export const STANDARD = kennung();
export const vorlage = (g) => look({ g });
export const farben = (l) => ({ haut: HAUT[l.haut][1], lippe: HAUT[l.haut][2], bein: HAUT[l.haut][3], rouge: HAUT[l.haut][4], haar: HAAR[l.haar][1], braue: HAAR[l.haar][2] || HAAR[l.haar][1], iris: AUGE[l.auge][1] });
export const beschreibung = (l) => `${FRISUR[l.fr]}, ${HAAR[l.haar][0]}`;
