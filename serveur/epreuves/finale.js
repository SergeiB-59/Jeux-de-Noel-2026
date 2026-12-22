const { tirer, echelle } = require('../contenu/reserve');
const { preparer, qcm, reveler, melanger } = require('./commun');
const MISES = [
  { id: 'prudent', nom: 'Prudent', plus: 150, moins: 50 },
  { id: 'hardi', nom: 'Hardi', plus: 350, moins: 250 },
  { id: 'fou', nom: 'Tout feu tout flamme', plus: 700, moins: 600 },
];
module.exports = {
  MISES,
  async jouer(jeu) {
    jeu.surEntree = null;
    // Cérémonie : chaque éclat vaut 100 points, l'étoile complète en vaut 500 de plus.
    const lignes = [];
    for (const j of jeu.classes().reverse()) {
      const complet = jeu.themes.every((t) => j.eclats.includes(t.id));
      const pts = jeu.gagner(j, j.eclats.length * 100 + (complet ? 500 : 0));
      lignes.push({ id: j.id, eclats: j.eclats, complet, pts });
    }
    const d = 5000 + lignes.length * 1700;
    jeu.attente('Les étoiles se rallument', 'Chaque éclat vaut 100 points');
    jeu.tele('etoiles', { heure: jeu.heure, themes: jeu.themes, lignes }, d);
    await jeu.attendre(d, { passable: true });
    jeu.diffuserJoueurs();

    jeu.attente('Le dernier carillon', 'Mise en secret, puis réponds juste', true);
    jeu.tele('annonce', { type: 'finale', nom: 'Le dernier carillon', famille: 'finale', theme: 'joker', regle: 'Cinq questions avant minuit. Avant chacune, tu mises en secret : prudent, hardi, ou tout feu tout flamme. À partir de la troisième, les scores disparaissent.' }, 12000);
    await jeu.attendre(12000, { passable: true });

    const themes = melanger(jeu.themes).slice(0, 5);
    const niveaux = echelle(jeu.config.difficulte, 5);
    for (let n = 0; n < 5; n++) {
      if (n === 2) { jeu.masque = true; jeu.diffuserJoueurs(); }
      jeu.heure = 23 * 60 + 55 + n;
      const theme = themes[n];
      const mises = {};
      const duree = 14000;
      jeu.surEntree = (j, m) => {
        const x = m.a === 'mise' && !mises[j.id] && MISES.find((y) => y.id === m.id);
        if (!x) return;
        mises[j.id] = x;
        jeu.majTele({ repondus: Object.keys(mises) }); jeu.fx('valide', { j: j.id });
        jeu.ecran(j, 'attente', { titre: x.nom, texte: `+${x.plus} ou −${x.moins}` });
      };
      jeu.tele('mises', { heure: jeu.heure, num: n + 1, sur: 5, theme: theme.id, mises: MISES, masque: jeu.masque, repondus: [] }, duree);
      jeu.ecrans('mise', { mises: MISES, theme: jeu.themes.find((t) => t.id === theme.id).nom }, duree);
      await jeu.attendreTous(duree, (j) => mises[j.id]);
      const question = tirer(jeu.registre, theme.id, 1, [niveaux[n]])[0], qp = preparer(question);
      const rep = await qcm(jeu, qp, { duree: 16000, entete: { titre: 'Le dernier carillon', theme: theme.id, num: n + 1, sur: 5, niv: question.niv, finale: true, heure: jeu.heure } });
      const gains = {};
      for (const j of jeu.joueurs) {
        const x = mises[j.id] || MISES[0]; const r = rep[j.id];
        gains[j.id] = jeu.gagner(j, r && r.i === qp.bonne ? x.plus : -x.moins);
      }
      jeu.majTele({ mises: Object.fromEntries(jeu.joueurs.map((j) => [j.id, (mises[j.id] || MISES[0]).id])) });
      await reveler(jeu, qp, rep, gains, 5500);
    }
  },
};
