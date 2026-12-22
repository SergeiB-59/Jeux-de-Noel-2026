// La glace craque : des blocs solides, des pièges. Tout le monde saute en même temps, en secret.
const { PIEGES, melanger } = require('../contenu/reserve');
const GAINS = [60, 90, 130, 180];
module.exports = {
  nom: 'La glace craque', famille: 'savoir', theme: 'joker',
  accroche: 'Saute sur les bonnes réponses, évite les pièges',
  regle: 'Six blocs de glace portent une bonne réponse, trois sont des pièges. À chaque tour, tout le monde choisit un bloc en secret. Un piège, et c’est le plongeon : éliminé de la liste ! Plus tu tiens, plus ça rapporte.',
  consigne: 'Choisis un bloc solide, sans montrer ton écran.',
  async jouer(jeu, { nb = 2 } = {}) {
    const listes = jeu.registre.piocher('pieges', PIEGES, nb, (p) => p.titre);
    for (let n = 0; n < listes.length; n++) {
      const l = listes[n];
      const blocs = melanger([...melanger(l.bons).slice(0, 6).map((t) => ({ t, ok: true })), ...melanger(l.faux).slice(0, 3).map((t) => ({ t, ok: false }))]);
      const etat = blocs.map(() => null); // null | 'solide' | 'piege'
      const tombes = new Set(), total = {};
      jeu.surEntree = null; jeu.attente('Lis bien la consigne', l.titre);
      jeu.tele('intrus', { titre: 'La glace craque', num: n + 1, sur: listes.length, consigne: l.titre, blocs: blocs.map((b) => b.t), etat, tour: 0, phase: 'lecture', tombes: [], repondus: [] });
      await jeu.attendre(4200);
      for (let tour = 0; tour < 4; tour++) {
        const debout = () => jeu.actifs().filter((j) => !tombes.has(j.id));
        const libres = blocs.map((b, i) => i).filter((i) => !etat[i]);
        if (!debout().length || !libres.some((i) => blocs[i].ok) || !libres.some((i) => !blocs[i].ok)) break;
        const choix = {}, duree = 14000;
        const solides = libres.filter((i) => blocs[i].ok); jeu.solution = { solides, libres };
        jeu.surEntree = (j, m) => {
          if (m.a !== 'bloc' || choix[j.id] != null || tombes.has(j.id) || !libres.includes(m.i)) return;
          choix[j.id] = m.i; jeu.majTele({ repondus: Object.keys(choix) }); jeu.fx('valide', { j: j.id });
          jeu.ecran(j, 'attente', { titre: 'Tu as sauté…', texte: blocs[m.i].t });
        };
        jeu.majTele({ phase: 'saut', tour, gain: GAINS[tour], repondus: [], choix: null }, duree);
        for (const j of jeu.joueurs) {
          if (tombes.has(j.id)) jeu.ecran(j, 'attente', { titre: 'Dans l’eau glacée', texte: 'Tu remontes à la prochaine liste.' });
          else jeu.ecran(j, 'blocs', { consigne: l.titre, blocs: blocs.map((b, i) => ({ i, t: b.t, libre: !etat[i] })), gain: GAINS[tour] }, duree);
        }
        await jeu.attendre(duree, { cond: () => debout().every((j) => choix[j.id] != null) });
        jeu.surEntree = null; jeu.attente('Ça craque…', 'Regarde la télé');
        const gains = {};
        for (const j of jeu.joueurs) {
          if (tombes.has(j.id)) continue;
          const i = choix[j.id];
          if (i == null || !blocs[i].ok) tombes.add(j.id);
          else { gains[j.id] = jeu.gagner(j, GAINS[tour]); total[j.id] = (total[j.id] || 0) + gains[j.id]; j.stats.bonnes++; }
        }
        for (const i of new Set(Object.values(choix))) etat[i] = blocs[i].ok ? 'solide' : 'piege';
        jeu.majTele({ phase: 'revele', choix, etat: [...etat], tombes: [...tombes], gains }, null);
        await jeu.attendre(2600); jeu.diffuserJoueurs(); await jeu.attendre(2200);
      }
      jeu.majTele({ phase: 'fin', etat: blocs.map((b) => (b.ok ? 'solide' : 'piege')), choix: null }, null);
      for (const j of jeu.joueurs) jeu.ecran(j, 'resultat', { ok: !tombes.has(j.id), points: total[j.id] || 0, titre: tombes.has(j.id) ? 'Plouf !' : 'Resté au sec !', texte: `Les pièges : ${blocs.filter((b) => !b.ok).map((b) => b.t).join(', ')}` });
      await jeu.attendre(6000, { passable: true });
    }
  },
};
