// Boule de neige : chacun répond à son rythme, chaque bonne réponse d'affilée fait grossir la boule.
const { tirer, melanger } = require('../contenu/reserve');
const { preparer, barrer } = require('./commun');
const PALIERS = [0, 30, 70, 120, 180, 250, 330, 420];
module.exports = {
  nom: 'Boule de neige', famille: 'savoir', theme: 'joker',
  accroche: '75 secondes de questions en rafale',
  regle: 'Des questions en rafale, chacun à son rythme. Chaque bonne réponse d’affilée fait grossir ta boule de neige. Une erreur et elle fond ! Appuie sur « À l’abri » pour garder tes points avant de craquer.',
  consigne: 'Réponds vite, et mets ta boule à l’abri à temps.',
  async jouer(jeu) {
    const themes = melanger(jeu.themes && jeu.themes.length ? jeu.themes : require('../contenu/reserve').themes()).slice(0, 6);
    const qs = [];
    for (let i = 0; i < 24; i++) qs.push(tirer(jeu.registre, themes[i % themes.length].id, 1, [i < 8 ? 1 : 2])[0]);
    const duree = 75000, fin = jeu.t + duree, e = {};
    for (const j of jeu.joueurs) e[j.id] = { n: 0, serie: 0, abri: 0, qp: null, bloque: 0 };
    const etat = () => Object.fromEntries(jeu.joueurs.map((j) => [j.id, { serie: e[j.id].serie, abri: e[j.id].abri }]));
    const poser = (j, flash = null) => {
      const x = e[j.id];
      x.qp = x.n < qs.length ? preparer(qs[x.n]) : null;
      if (!x.qp) { jeu.ecran(j, 'attente', { titre: 'Tout est répondu !', texte: `${x.abri} points à l’abri` }); return; }
      if (j.bot) jeu.solution = x.qp.bonne;
      jeu.ecran(j, 'rafale', { q: x.qp.q, options: x.qp.options, barre: barrer(j, x.qp), boule: PALIERS[x.serie], abri: x.abri, serie: x.serie, flash, total: duree }, fin - jeu.t);
    };
    jeu.tele('rafale', { titre: 'Boule de neige', paliers: PALIERS, etat: etat() }, duree);
    jeu.surEntree = (j, m) => {
      const x = e[j.id];
      if (jeu.t < x.bloque || !x.qp) return;
      if (m.a === 'abri' && x.serie) { x.abri += PALIERS[x.serie]; x.serie = 0; jeu.fx('abri', { j: j.id }); jeu.majTele({ etat: etat() }); poser(j, 'abri'); return; }
      if (m.a !== 'rep' || !(m.i >= 0 && m.i < 4)) return;
      const juste = Math.floor(m.i) === x.qp.bonne;
      if (juste) { x.serie = Math.min(PALIERS.length - 1, x.serie + 1); j.stats.bonnes++; } else x.serie = 0;
      const bonne = x.qp.options[x.qp.bonne];
      jeu.fx(juste ? 'grossit' : 'fond', { j: j.id });
      x.n++;
      // Boule au maximum : elle se met à l'abri toute seule.
      if (x.serie === PALIERS.length - 1) { x.abri += PALIERS[x.serie]; x.serie = 0; }
      jeu.majTele({ etat: etat() });
      if (juste) poser(j, 'bon');
      else { x.bloque = jeu.t + 1300; jeu.ecran(j, 'attente', { titre: 'La boule a fondu…', texte: `C’était : ${bonne}` }); jeu.plusTard(1300, () => { if (jeu.t < fin - 300 && jeu.surEntree) poser(j); }); }
    };
    jeu.joueurs.forEach((j) => poser(j));
    await jeu.attendre(duree, { cond: () => jeu.actifs().length > 0 && jeu.actifs().every((j) => e[j.id].n >= qs.length) });
    jeu.surEntree = null;
    const gains = {};
    for (const j of jeu.joueurs) gains[j.id] = jeu.gagner(j, e[j.id].abri);
    jeu.majTele({ fini: true, etat: etat(), gains }, null);
    jeu.diffuserJoueurs();
    for (const j of jeu.joueurs) jeu.ecran(j, 'resultat', { ok: e[j.id].abri > 0, points: gains[j.id], titre: e[j.id].abri ? 'Bien à l’abri !' : 'Tout a fondu', texte: e[j.id].serie ? 'La boule qui restait dehors est perdue.' : '' });
    await jeu.attendre(6500, { passable: true });
  },
};
