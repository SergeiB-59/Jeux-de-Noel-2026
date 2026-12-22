const { PERSONNAGES, melanger } = require('../contenu/reserve');
const { partieBuzzer } = require('./buzzer');
module.exports = {
  nom: 'Qui suis-je ?', famille: 'savoir', theme: 'joker',
  accroche: 'Quatre indices, un seul buzz gagnant',
  regle: 'Je suis un personnage, un lieu, un animal ou une chose. Quatre indices tombent, du plus vague au plus évident. Buzze dès que tu sais : le premier indice vaut de l’or, une erreur coûte 75 points.',
  consigne: 'Écoute bien les indices, le doigt sur le buzzer.',
  async jouer(jeu, { nb = 3 } = {}) {
    const ps = jeu.registre.piocher('personnages', PERSONNAGES, nb, (p) => p.nom);
    const manches = ps.map((p) => {
      const memes = melanger(PERSONNAGES.filter((x) => x !== p && x.genre === p.genre)), reste = melanger(PERSONNAGES.filter((x) => x.genre !== p.genre));
      const options = melanger([p.nom, ...[...memes, ...reste].slice(0, 3).map((x) => x.nom)]);
      return { qp: { q: 'Qui suis-je ?', options, bonne: options.indexOf(p.nom), info: '' }, scene: { indices: p.indices } };
    });
    await partieBuzzer(jeu, manches, { entete: { titre: 'Qui suis-je ?', theme: 'joker', mode: 'indices' }, dureeEcoute: () => 24000 });
  },
};
