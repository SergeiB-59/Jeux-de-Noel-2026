const { MELODIES } = require('../contenu/melodies');
const { melanger } = require('./commun');
const { partieBuzzer } = require('./buzzer');
module.exports = {
  nom: 'Blind test du carillon', famille: 'decouverte', theme: 'musique',
  accroche: 'Un air au carillon, buzze en premier',
  regle: 'Le carillon du village joue un air connu. Buzze dès que tu le reconnais, puis choisis le bon titre.',
  consigne: 'Tends l’oreille, le doigt sur le buzzer.',
  async jouer(jeu) {
    const ms = jeu.registre.piocher('melodies', MELODIES, 4, (m) => m.titre);
    const manches = ms.map((m) => {
      // Les leurres viennent de la même famille, pour que ce ne soit pas trop facile.
      const autres = MELODIES.filter((x) => x !== m);
      const proches = melanger(autres.filter((x) => x.genre === m.genre)); const loin = melanger(autres.filter((x) => x.genre !== m.genre));
      const options = melanger([m.titre, ...[...proches, ...loin].slice(0, 3).map((x) => x.titre)]);
      return { qp: { q: 'Quel est cet air ?', options, bonne: options.indexOf(m.titre), info: m.info }, scene: { melodie: { notes: m.notes, tempo: m.tempo } } };
    });
    await partieBuzzer(jeu, manches, { entete: { titre: 'Blind test', theme: 'musique', mode: 'son' }, dureeEcoute: () => 15000 });
  },
};
