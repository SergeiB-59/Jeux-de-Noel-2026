// Le tribunal des lutins : on vote pour un joueur, et l'on gagne à penser comme les autres.
const { SCENES } = require('../contenu/reserve');
module.exports = {
  nom: 'Le tribunal du réveillon', famille: 'decouverte', theme: 'joker',
  accroche: 'Qui de vous est le plus…',
  regle: 'Une question sur vous, un vote secret. Tu gagnes des points si tu votes comme la majorité. Le plus désigné reçoit un lot de consolation. Et oui, on peut voter pour soi.',
  consigne: 'Vote en secret, avec bienveillance. Ou presque.',
  async jouer(jeu, { nb = 4 } = {}) {
    const qs = jeu.registre.piocher('tribunal', SCENES.tribunal, nb, (q) => q);
    for (let n = 0; n < qs.length; n++) {
      const votes = {}, duree = 18000;
      jeu.solution = Math.floor(Math.random() * jeu.joueurs.length);
      jeu.surEntree = (j, m) => {
        const c = jeu.joueurs[m.i];
        if (m.a !== 'rep' || votes[j.id] || !c) return;
        votes[j.id] = c.id; jeu.majTele({ repondus: Object.keys(votes) }); jeu.fx('valide', { j: j.id });
        jeu.ecran(j, 'attente', { titre: 'Vote enregistré', texte: 'Garde ton air innocent.' });
      };
      jeu.tele('tribunal', { titre: 'Le tribunal du réveillon', num: n + 1, sur: qs.length, q: qs[n], phase: 'vote', repondus: [] }, duree);
      jeu.ecrans('vote', () => ({ q: qs[n], options: jeu.joueurs.map((x, i) => ({ i, texte: x.nom, avatar: x.avatar })) }), duree);
      await jeu.attendreTous(duree, (j) => votes[j.id]);
      jeu.surEntree = null;
      const nbVoix = {}; for (const v of Object.values(votes)) nbVoix[v] = (nbVoix[v] || 0) + 1;
      const max = Math.max(0, ...Object.values(nbVoix)), elus = Object.keys(nbVoix).filter((k) => nbVoix[k] === max);
      const gains = {};
      for (const j of jeu.joueurs) {
        const pts = (max && elus.includes(votes[j.id]) ? 100 : 0) + (elus.includes(j.id) ? 60 : 0);
        if (pts) gains[j.id] = jeu.gagner(j, pts);
      }
      jeu.attente('Le tribunal délibère', 'Regarde la télé');
      jeu.majTele({ phase: 'revele', votes, elus, gains }, null);
      await jeu.attendre(3200); jeu.diffuserJoueurs();
      for (const j of jeu.joueurs) jeu.ecran(j, 'resultat', { ok: !!gains[j.id], points: gains[j.id] || 0, titre: elus.includes(j.id) ? 'C’est toi l’élu !' : gains[j.id] ? 'Avec la majorité' : 'Seul contre tous', texte: '' });
      await jeu.attendre(4300, { passable: true });
    }
  },
};
