const { tirer, echelle } = require('../contenu/reserve');
const { preparer, qcm, reveler } = require('./commun');
module.exports = {
  nom: 'Quiz éclair', famille: 'savoir', theme: '*',
  accroche: '4 questions, tout le monde répond',
  regle: 'Quatre questions. Tout le monde répond en même temps sur son téléphone : plus tu es rapide, plus tu gagnes.',
  consigne: 'Quatre réponses, une seule bonne. Vite !',
  async jouer(jeu, { theme }) {
    const qs = tirer(jeu.registre, theme, 4, echelle(jeu.config.difficulte, 4));
    const serie = {};
    for (let n = 0; n < qs.length; n++) {
      const qp = preparer(qs[n]);
      const duree = 15000;
      const rep = await qcm(jeu, qp, { duree, entete: { titre: 'Quiz éclair', theme, num: n + 1, sur: qs.length, niv: qs[n].niv } });
      const gains = {};
      for (const j of jeu.joueurs) {
        const r = rep[j.id];
        if (r && r.i === qp.bonne) {
          serie[j.id] = (serie[j.id] || 0) + 1;
          gains[j.id] = jeu.gagner(j, 100 + 100 * (1 - r.ms / duree) + (serie[j.id] - 1) * 25);
        } else serie[j.id] = 0;
      }
      await reveler(jeu, qp, rep, gains);
    }
  },
};
