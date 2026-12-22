const { ESTIMATIONS } = require('../contenu/estimations');
module.exports = {
  nom: 'À vue de nez', famille: 'savoir', theme: '*',
  accroche: 'Le nombre le plus proche gagne',
  regle: 'La réponse est un nombre et personne ne la connaît vraiment. Le plus proche empoche le gros lot.',
  consigne: 'Tape ton estimation et valide.',
  async jouer(jeu, { theme }) {
    const qs = jeu.registre.piocher('est-' + theme, ESTIMATIONS[theme], 3, (q) => q[0]);
    for (let n = 0; n < qs.length; n++) {
      const [q, reponse, unite, info] = qs[n];
      const rep = {};
      jeu.solution = reponse;
      const duree = 32000;
      jeu.surEntree = (j, m) => {
        const v = Number(m.v);
        if (m.a !== 'nombre' || rep[j.id] != null || !Number.isFinite(v) || v < 0 || v > 1e12) return;
        rep[j.id] = v;
        jeu.majTele({ repondus: Object.keys(rep) }); jeu.fx('valide', { j: j.id });
        jeu.ecran(j, 'attente', { titre: v.toLocaleString('fr-FR') + (unite ? ' ' + unite : ''), texte: 'C’est noté. On croise les doigts.' });
      };
      jeu.tele('estimation', { titre: 'À vue de nez', theme, num: n + 1, sur: qs.length, q, unite, phase: 'reponses', repondus: [] }, duree);
      jeu.ecrans('nombre', { q, unite }, duree);
      await jeu.attendreTous(duree, (j) => rep[j.id] != null);
      jeu.surEntree = null;
      const tri = jeu.joueurs.filter((j) => rep[j.id] != null).sort((a, b) => Math.abs(rep[a.id] - reponse) - Math.abs(rep[b.id] - reponse));
      const bareme = [250, 150, 90, 50, 30, 20, 10, 0];
      const gains = {};
      let rang = 0;
      tri.forEach((j, i) => {
        if (i && Math.abs(rep[j.id] - reponse) !== Math.abs(rep[tri[i - 1].id] - reponse)) rang = i;
        const exact = rep[j.id] === reponse;
        gains[j.id] = jeu.gagner(j, bareme[rang] + (exact ? 150 : 0));
        if (rang === 0) j.stats.bonnes++;
      });
      jeu.majTele({ phase: 'revele', reponse, info, propositions: tri.map((j) => ({ id: j.id, v: rep[j.id] })), gains }, null);
      jeu.attente('Roulement de tambour…');
      await jeu.attendre(3200);
      jeu.diffuserJoueurs();
      for (const j of jeu.joueurs) {
        const i = tri.indexOf(j);
        jeu.ecran(j, 'resultat', { ok: i === 0, points: gains[j.id] || 0, titre: rep[j.id] == null ? 'Pas de réponse' : rep[j.id] === reponse ? 'Pile dessus !' : i === 0 ? 'Le plus proche !' : `${i + 1}e plus proche`, texte: `Réponse : ${reponse.toLocaleString('fr-FR')} ${unite}` });
      }
      await jeu.attendre(5500, { passable: true });
    }
  },
};
