const { MELODIES } = require('../contenu/melodies');
const { CHANSONS, melanger } = require('../contenu/reserve');
const { chercher } = require('../extraits');
const { partieBuzzer } = require('./buzzer');

function auCarillon(m) {
  // Les leurres viennent de la même famille, pour que ce ne soit pas trop facile.
  const autres = MELODIES.filter((x) => x !== m);
  const proches = melanger(autres.filter((x) => x.genre === m.genre)), loin = melanger(autres.filter((x) => x.genre !== m.genre));
  const options = melanger([m.titre, ...[...proches, ...loin].slice(0, 3).map((x) => x.titre)]);
  return { qp: { q: 'Quel est cet air ?', options, bonne: options.indexOf(m.titre), info: m.info }, scene: { melodie: { notes: m.notes, tempo: m.tempo }, extrait: null } };
}
function enTube([, titre, artiste, langue, annee], url) {
  const nom = (c) => `${c[1].replace(/\s*\(«.*?»\)/, '')}, ${c[2]}`;
  const pareils = melanger(CHANSONS.filter((c) => c[1] !== titre && c[3] === langue && Math.abs(c[4] - annee) < 16)), autres = melanger(CHANSONS.filter((c) => c[1] !== titre && !pareils.includes(c)));
  const moi = nom([0, titre, artiste]), options = melanger([moi, ...[...pareils, ...autres].slice(0, 3).map(nom)]);
  return { qp: { q: 'Quelle est cette chanson ?', options, bonne: options.indexOf(moi), info: '' }, scene: { melodie: null, extrait: url } };
}
module.exports = {
  nom: 'Blind test', famille: 'decouverte', theme: 'musique',
  accroche: 'Tubes et airs au carillon, buzze en premier',
  regle: 'Un tube ou un air célèbre joué au carillon du village. Buzze dès que tu le reconnais, puis choisis le bon titre.',
  consigne: 'Tends l’oreille, le doigt sur le buzzer.',
  async jouer(jeu, { nb = 5 } = {}) {
    const voulus = Math.ceil(nb * 0.6);
    jeu.attente('On accorde le carillon…', 'Ça commence dans un instant');
    // Deux titres de réserve, au cas où un extrait manquerait. Sans réseau, on n'insiste pas.
    const candidats = jeu.registre.piocher('chansons', CHANSONS, voulus + 2, (c) => c[1]);
    const urls = jeu.sansExtraits && jeu.sansExtraits > Date.now() ? [] : await Promise.all(candidats.map((c) => chercher({ titre: c[1], artiste: c[2] })));
    if (!urls.some(Boolean)) jeu.sansExtraits = Date.now() + 120000;
    const tubes = candidats.map((c, i) => [c, urls[i]]).filter((x) => x[1]).slice(0, voulus).map(([c, u]) => enTube(c, u));
    const airs = jeu.registre.piocher('melodies', MELODIES, nb - tubes.length, (m) => m.titre).map(auCarillon);
    await partieBuzzer(jeu, melanger([...tubes, ...airs]), { entete: { titre: 'Blind test', theme: 'musique', mode: 'son' }, dureeEcoute: () => 16000,
      secours: () => { jeu.sansExtraits = Date.now() + 120000; return jeu.registre.piocher('melodies', MELODIES, 1, (m) => m.titre).map(auCarillon)[0]; },
    });
  },
};
