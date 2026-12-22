module.exports = {
  nom: 'Minuit pile', famille: 'arcade', theme: 'joker',
  accroche: 'Arrête le chrono au bon moment, à l’aveugle',
  regle: 'Le chrono démarre, puis disparaît. Compte dans ta tête et appuie exactement au temps demandé. Trois essais, de plus en plus longs.',
  consigne: 'Compte dans ta tête, appuie une seule fois.',
  async jouer(jeu) {
    const cibles = [5, 8, 12].map((x) => x + Math.floor(Math.random() * 3));
    for (let n = 0; n < cibles.length; n++) {
      const cible = cibles[n] * 1000;
      const rep = {};
      jeu.solution = cible;
      jeu.surEntree = null;
      jeu.attente(`Objectif : ${cibles[n]} secondes`, 'Le chrono va partir');
      jeu.tele('pile', { phase: 'pret', cible, num: n + 1, sur: 3 });
      await jeu.attendre(4200);
      const debut = jeu.t;
      jeu.surEntree = (j, m) => {
        if (m.a !== 'stop' || rep[j.id] != null || jeu.t - debut < 300) return;
        rep[j.id] = Math.round(jeu.t - debut);
        jeu.majTele({ repondus: Object.keys(rep) }); jeu.fx('valide', { j: j.id });
        jeu.ecran(j, 'attente', { titre: 'Arrêté !', texte: 'Verdict dans un instant' });
      };
      jeu.majTele({ phase: 'jeu', visible: 2500, repondus: [], vitesse: jeu.vitesse });
      jeu.ecrans('pile', { cible: cibles[n] });
      await jeu.attendreTous(cible + 5000, (j) => rep[j.id] != null);
      jeu.surEntree = null;
      const tri = jeu.joueurs.filter((j) => rep[j.id] != null).sort((a, b) => Math.abs(rep[a.id] - cible) - Math.abs(rep[b.id] - cible));
      const gains = {};
      tri.forEach((j, i) => {
        const d = Math.abs(rep[j.id] - cible) / 1000;
        gains[j.id] = jeu.gagner(j, Math.max(0, 170 - d * 70) + (i === 0 ? 80 : 0) + (d < 0.1 ? 100 : 0));
      });
      jeu.majTele({ phase: 'revele', temps: tri.map((j) => ({ id: j.id, ms: rep[j.id] })), gains }, null);
      jeu.diffuserJoueurs();
      for (const j of jeu.joueurs) {
        const v = rep[j.id];
        jeu.ecran(j, 'resultat', { ok: tri[0] === j, points: gains[j.id] || 0, titre: v == null ? 'Endormi !' : (v / 1000).toFixed(2).replace('.', ',') + ' s', texte: `Objectif : ${cibles[n]} s` });
      }
      await jeu.attendre(5500, { passable: true });
    }
  },
};
