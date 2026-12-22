// L'ascension du sapin : des questions de plus en plus dures, une branche par bonne réponse.
const { tirer, melanger, themes } = require('../contenu/reserve');
const { preparer, qcm, reveler } = require('./commun');
const POINTS = [0, 50, 110, 180, 270, 380, 510, 660, 830, 1020, 1250, 1500, 1800, 2150, 2600];
module.exports = {
  async jouer(jeu, { nb = 12 } = {}) {
    const refuges = [Math.round(nb / 3), Math.round((2 * nb) / 3)];
    const ts = melanger(themes()).slice(0, nb);
    const haut = Object.fromEntries(jeu.joueurs.map((j) => [j.id, 0]));
    const vies = Object.fromEntries(jeu.joueurs.map((j) => [j.id, true])); // grappin : amortit une chute
    for (let n = 0; n < nb; n++) {
      const u = n / nb, niv = u < 0.34 ? 1 : u < 0.67 ? 2 : 3;
      const theme = ts[n % ts.length];
      const q = tirer(jeu.registre, theme.id, 1, [niv])[0], qp = preparer(q);
      const rep = await qcm(jeu, qp, { duree: 16000, entete: { titre: 'L’ascension du sapin', themeInfo: theme, num: n + 1, sur: nb, niv: q.niv } });
      const avant = { ...haut };
      for (const j of jeu.joueurs) {
        const r = rep[j.id];
        if (r && r.i === qp.bonne) haut[j.id]++;
        else if (haut[j.id] && vies[j.id]) { vies[j.id] = false; }
        else haut[j.id] = Math.max(0, ...refuges.filter((b) => b <= haut[j.id]));
      }
      await reveler(jeu, qp, rep, {}, 3200);
      jeu.tele('ascension', { nb, refuges, points: POINTS.slice(0, nb + 1), avant, haut: { ...haut }, vies: { ...vies }, num: n + 1 });
      for (const j of jeu.joueurs) jeu.ecran(j, 'attente', { titre: haut[j.id] > avant[j.id] ? 'Une branche de plus !' : haut[j.id] < avant[j.id] ? 'La chute…' : haut[j.id] ? 'Ton grappin t’a sauvé' : 'Toujours au pied du sapin', texte: `Branche ${haut[j.id]} sur ${nb}` });
      await jeu.attendre(5200, { passable: true });
    }
    for (const j of jeu.joueurs) jeu.gagner(j, POINTS[haut[j.id]]);
    jeu.diffuserJoueurs();
  },
};
