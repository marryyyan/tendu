// Ballett-Lexikon: Wort, Aussprache, Bedeutung, Bild (Vorschaubild der Tänzerin), passende Übungen, Gruppe
export const GR = { basis: 'Haltung und Positionen', stange: 'An der Stange', mitte: 'In der Mitte', sprung: 'Schritte und Sprünge', stunde: 'Rund um die Stunde' };
const L = (g, l) => l.map(([w, a, t, bild, ex = '', sp]) => ({ g, w, a, t, bild, ex: ex ? ex.split(' ') : [], sp: sp || w }));
export const LEX = [
  ...L('basis', [
    ['En dehors', 'ang dö-OR', 'Nach außen gedreht. Die Beine drehen aus der Hüfte, nicht aus Knie oder Fuß.', 'demiplie', 'drehliegend muschel schmetterling'],
    ['En dedans', 'ang dö-DANG', 'Nach innen. So heißt auch eine Drehung in Richtung des Standbeins.', 'passebalance'],
    ['1. Position', 'prö-MJÄR', 'Fersen zusammen, die Zehen zeigen nach außen. Die Arme sind rund vor dem Bauch.', 'l_eins', 'demiplie', 'première position'],
    ['2. Position', 'sö-GONGD', 'Die Füße stehen weit und ausgedreht, die Arme sind zur Seite geöffnet.', 'l_echappe', 'grandplie', 'seconde position'],
    ['5. Position', 'ßäng-KJÄM', 'Die Füße liegen eng gekreuzt voreinander. Die Arme sind rund über dem Kopf.', 'l_fuenf', 'portdebras', 'cinquième position'],
    ['Port de bras', 'por dö BRA', 'Die fließende Führung der Arme, oft mit Bewegung im Oberkörper.', 'portdebras', 'portdebras'],
    ['Épaulement', 'e-pol-MANG', 'Eine leichte Drehung von Schultern und Kopf, die eine Pose lebendig macht.', 'l_croise'],
    ['Aplomb', 'a-PLONG', 'Sicher und aufrecht in der eigenen Achse stehen.', 'l_aplomb', 'einbein'],
    ['Devant', 'dö-WANG', 'Nach vorn oder vor dem Körper.', 'l_devant', 'stangevor'],
    ['À la seconde', 'a la sö-GONGD', 'Zur Seite.', 'l_develop', 'stangeseit secondebalance'],
    ['Derrière', 'de-RJÄR', 'Nach hinten oder hinter dem Körper.', 'l_derriere', 'vierarabesque'],
    ['Spann (Arch)', 'aartsch', 'Der Bogen des Fußes, der beim Strecken sichtbar wird.', 'spannhand', 'spannhand pointflex fersensitz', 'arch'],
  ]),
  ...L('stange', [
    ['Barre', 'BAR', 'Die Ballettstange. Hier beginnt fast jede Stunde.', 'releve', '', 'la barre'],
    ['Plié', 'pli-EH', 'Knie beugen. Die Knie gehen dabei über die Zehen.', 'demiplie', 'demiplie grandplie'],
    ['Demi-plié', 'dö-mi pli-EH', 'Halbe Kniebeuge. Die Fersen bleiben am Boden.', 'demiplie', 'demiplie'],
    ['Grand plié', 'grang pli-EH', 'Tiefe Kniebeuge. In der 2. Position bleiben die Fersen unten.', 'grandplie', 'grandplie'],
    ['Tendu', 'tang-DÜ', 'Gestreckt. Der Fuß gleitet am Boden, bis nur noch die Zehenspitze ihn berührt. Daher hat die App ihren Namen.', 'l_tendu', 'pointflex'],
    ['Dégagé', 'de-ga-SCHEH', 'Wie ein Tendu, aber der Fuß löst sich ein Stück vom Boden.', 'l_degage'],
    ['Rond de jambe', 'rong dö SCHAMB', 'Das Bein zeichnet einen Halbkreis, am Boden oder in der Luft.', 'l_rond'],
    ['Fondu', 'fong-DÜ', 'Geschmolzen. Beide Knie beugen und strecken sich weich zugleich.', 'l_fondu'],
    ['Frappé', 'fra-PEH', 'Geschlagen. Der Fuß schnellt kräftig nach außen.', 'l_frappe'],
    ['Développé', 'de-wlo-PEH', 'Das Bein über das gebeugte Knie langsam ausstrecken.', 'l_develop', 'developpe'],
    ['Grand battement', 'grang bat-MANG', 'Das gestreckte Bein hoch schwingen und kontrolliert senken.', 'pendelvor', 'battementliegend pendelvor'],
    ['Relevé', 'rö-lö-WEH', 'Auf die Fußballen hochsteigen.', 'releve', 'fersenwand releve'],
    ['Halbe Spitze', 'dö-mi PÖNGT', 'Stand auf dem Fußballen, die Fersen sind oben. Auf Französisch demi-pointe.', 'l_bourree', 'fersenwand passebalance', 'demi-pointe'],
    ['Passé oder Retiré', 'pa-SSEH, rö-ti-REH', 'Die Fußspitze liegt am Knie des Standbeins.', 'l_passe', 'passeliegend passebalance', 'passé, retiré'],
    ['Coupé', 'ku-PEH', 'Der Fuß liegt am Knöchel des Standbeins.', 'l_coupe'],
    ['Cambré', 'kam-BREH', 'Den Oberkörper aus der Taille beugen, zur Seite oder nach hinten.', 'cambreseit', 'cambreseit cambrehinten'],
  ]),
  ...L('mitte', [
    ['Adagio', 'a-DA-dscho', 'Langsame, getragene Bewegungen für Kraft und Balance.', 'secondebalance', 'einbein passebalance'],
    ['Arabesque', 'a-ra-BÄSK', 'Stand auf einem Bein, das andere ist gestreckt nach hinten gehoben.', 'arabesque', 'vierarabesque arabesque'],
    ['Attitude', 'a-ti-TÜD', 'Wie eine Arabesque, aber das gehobene Bein ist gebeugt.', 'attitude', 'attitude'],
    ['Penché', 'pang-SCHEH', 'Geneigt. Der Oberkörper senkt sich, das hintere Bein steigt hoch.', 'penche', 'penche'],
    ['Pirouette', 'pi-ru-ÄTT', 'Eine Drehung auf einem Bein.', 'passebalance', 'passebalance'],
    ['En pointe', 'ang PÖNGT', 'Auf der Zehenspitze im Spitzenschuh. Das kommt erst nach Jahren Training und mit Lehrkraft.', 'l_spitze'],
  ]),
  ...L('sprung', [
    ['Allegro', 'a-LE-gro', 'Der schnelle Teil der Stunde mit Sprüngen.', 'l_chat'],
    ['Sauté', 'ßo-TEH', 'Gesprungen.', 'l_saute'],
    ['Changement', 'schang-sch-MANG', 'Sprung, bei dem die Füße in der Luft die Plätze tauschen.', 'l_saute'],
    ['Échappé', 'e-scha-PEH', 'Entwischt. Die Füße öffnen sich aus der engen in eine weite Position.', 'l_echappe'],
    ['Chassé', 'scha-SSEH', 'Gejagt. Ein Fuß gleitet und schiebt den anderen weiter.', 'l_chasse'],
    ['Pas de bourrée', 'pa dö bu-REH', 'Drei kleine Verbindungsschritte.', 'l_bourree'],
    ['Glissade', 'gli-SSAD', 'Ein gleitender Schritt zur Seite, oft vor einem großen Sprung.', 'l_glissade'],
    ['Pas de chat', 'pa dö SCHA', 'Katzenschritt. Ein Sprung, bei dem beide Knie nacheinander hochkommen.', 'l_chat'],
    ['Grand jeté', 'grang sch-TEH', 'Großer Sprung von einem Bein auf das andere, fast wie ein Spagat in der Luft.', 'l_jete', 'halbspagat'],
  ]),
  ...L('stunde', [
    ['Révérence', 're-we-RANGS', 'Die Verbeugung am Ende der Stunde, ein Dank an Lehrkraft und Musik.', 'l_knicks'],
    ['Spotting', 'SPOT-ting', 'Beim Drehen bleibt der Blick so lange wie möglich auf einem Punkt.', 'nacken', 'nacken'],
    ['Port de tête', 'por dö TÄT', 'Die Haltung und Bewegung des Kopfes.', 'nacken', 'nacken'],
    ['Croisé', 'kro-a-SEH', 'Schräg zum Publikum, die Beine wirken gekreuzt.', 'l_croise'],
  ]),
];
export const STUNDE = {
  an: [['Enge Leggings oder Strumpfhose und ein Trikot oder enges Oberteil', 'Die Lehrkraft muss sehen, wie du stehst.'], ['Schläppchen, für die Probestunde meist auch Socken', 'Spitzenschuhe brauchst du nicht.'], ['Haare zusammengebunden', 'Ein Zopf oder Dutt, der nicht stört.'], ['Trinkflasche und eine Jacke zum Warmhalten', ''], ['Langen Schmuck zu Hause lassen', '']],
  ab: [['uhr', 'Ankommen', 'Sei zehn Minuten früher da und sag, dass es deine erste Stunde ist.'], ['stange', 'An der Stange', 'Etwa die Hälfte der Zeit. Pliés, Tendus und andere Übungen, immer rechts und links.'], ['mitte', 'In der Mitte', 'Die gleichen Bewegungen ohne Stange, dazu Balance und Arme.'], ['schuh', 'Durch den Raum', 'Schritte und kleine Sprünge, meist in Gruppen nacheinander.'], ['heart', 'Révérence', 'Verbeugung und Applaus, dann ist die Stunde vorbei.']],
  tipps: ['Stell dich an der Stange in die Mitte. So siehst du in beide Richtungen jemanden, dem du folgen kannst.', 'Du musst dir nicht alles merken. Mach zuerst die Beine mit, die Arme kommen später.', 'Dehne nur, soweit es sich gut anfühlt. Bei Schmerz hörst du auf und sagst Bescheid.', 'Frag vorher nach einem Kurs für Erwachsene ohne Vorkenntnisse und nach einer Probestunde.'],
  worte: ['Barre', 'Plié', 'Tendu', 'Relevé', '1. Position', 'Port de bras', 'Devant', 'À la seconde', 'Derrière', 'Révérence'],
};
/** n Fragen: abwechselnd Wort → Bedeutung und Bedeutung → Wort, drei falsche Antworten aus möglichst derselben Gruppe */
export function fragen(n = 6, rnd = Math.random) {
  const mix = (a) => a.map((x) => [rnd(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), gleich = (a, b) => a.t === b.t || a.w === b.w || (/plié/i.test(a.w) && /plié/i.test(b.w));
  return mix(LEX).slice(0, n).map((l, i) => { const f = mix(LEX.filter((x) => !gleich(x, l))).sort((a, b) => (b.g === l.g) - (a.g === l.g)).slice(0, 3); return { l, art: i % 2 ? 'wort' : 'sinn', a: mix([l, ...f]) }; });
}
