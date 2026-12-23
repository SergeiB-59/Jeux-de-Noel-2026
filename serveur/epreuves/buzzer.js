const { tirer, echelle } = require('../contenu/reserve');
const { preparer, barrer } = require('./commun');

// Une suite de questions au buzzer. `manches` : un tableau de { qp, scene }, ou { nb, prendre(rate) } quand
// les questions arrivent une par une (rate : la précédente n'a pas pu être jouée). Rend le nombre de questions jouées.
async function partieBuzzer(jeu, manches, { entete, dureeEcoute, msReponse = 9000 }) {
  const nb = manches.nb || manches.length;
  let rate = false;
  for (let n = 0; n < nb; n++) {
    const manche = manches.prendre ? await manches.prendre(rate) : manches[n];
    if (!manche) return n;
    rate = false;
    const { qp, scene } = manche;
    const elimines = new Set();
    let gagnant = null, ecoule = 0, buzzeur = null, points = 0;
    jeu.solution = qp.bonne; jeu.extraitKo = false;
    jeu.surEntree = null;
    jeu.attente('Doigt au-dessus du buzzer…', 'Ça arrive');
    jeu.tele('buzzer', { ...entete, ...scene, num: n + 1, sur: nb, phase: 'pret', elimines: [], ecoute: dureeEcoute(qp) });
    await jeu.attendre(2200);
    const total = dureeEcoute(qp) + 7000;
    const restants = () => jeu.actifs().filter((j) => !elimines.has(j.id));
    while (gagnant == null && ecoule < total && restants().length && !jeu.extraitKo) {
      buzzeur = null;
      jeu.surEntree = (j, m) => { if (m.a === 'buzz' && !buzzeur && !elimines.has(j.id)) buzzeur = j; };
      const valeur = () => Math.round(300 - 180 * Math.min(1, ecoule / total));
      jeu.majTele({ phase: 'ecoute', buzzeur: null, ecoule, elimines: [...elimines], valeur: valeur() }, total - ecoule);
      jeu.ecrans('buzzer', (j) => ({ actif: !elimines.has(j.id), n, reprise: ecoule > 0 }), total - ecoule);
      const t0 = jeu.t;
      await jeu.attendre(total - ecoule, { cond: () => buzzeur || !restants().length || jeu.extraitKo });
      ecoule += jeu.t - t0;
      if (!buzzeur) break;
      const b = buzzeur;
      points = valeur();
      let choix = null;
      jeu.surEntree = (j, m) => { if (j === b && m.a === 'rep' && choix == null && m.i >= 0 && m.i < 4) choix = Math.floor(m.i); };
      jeu.majTele({ phase: 'reponse', buzzeur: b.id, ecoule, options: qp.options, valeur: points }, msReponse);
      for (const j of jeu.joueurs) {
        if (j === b) jeu.ecran(j, 'qcm', { q: qp.court || qp.q, options: qp.options, barre: barrer(j, qp), presse: true }, msReponse);
        else jeu.ecran(j, 'attente', { titre: `${b.nom} a la main`, texte: elimines.has(j.id) ? '' : 'Reste prêt, tu peux récupérer la question.' });
      }
      jeu.vibrer(b, 120);
      await jeu.attendre(msReponse, { cond: () => choix != null || !b.connecte });
      if (choix === qp.bonne) { gagnant = b; break; }
      elimines.add(b.id);
      const perte = jeu.gagner(b, -75);
      jeu.diffuserJoueurs();
      jeu.majTele({ phase: 'erreur', elimines: [...elimines], perte, mauvais: choix }, null);
      jeu.ecran(b, 'resultat', { ok: false, points: perte, titre: choix == null ? 'Trop lent !' : 'Raté !', texte: 'Tu es hors jeu pour cette question.' });
      await jeu.attendre(1900);
    }
    jeu.surEntree = null;
    if (jeu.extraitKo && gagnant == null) { rate = true; n--; continue; } // extrait illisible : un autre morceau prend sa place
    const gains = {};
    if (gagnant) { gains[gagnant.id] = jeu.gagner(gagnant, points); gagnant.stats.buzz++; gagnant.stats.bonnes++; }
    jeu.diffuserJoueurs();
    jeu.majTele({ phase: 'revele', buzzeur: gagnant && gagnant.id, options: qp.options, bonne: qp.bonne, info: qp.info, gains }, null);
    for (const j of jeu.joueurs) {
      jeu.ecran(j, 'resultat', j === gagnant ? { ok: true, points: gains[j.id], titre: 'Dans le mille !', texte: '' }
        : { ok: false, neutre: true, points: 0, titre: gagnant ? `Point pour ${gagnant.nom}` : 'Personne !', texte: `Réponse : ${qp.options[qp.bonne]}` });
    }
    await jeu.attendre(5500, { passable: true });
  }
  return nb;
}

module.exports = {
  partieBuzzer,
  nom: 'Le grand buzzer', famille: 'savoir', theme: '*',
  accroche: 'Le premier qui buzze a la main',
  regle: 'La question s’écrit petit à petit. Buzze dès que tu sais : plus c’est tôt, plus ça rapporte. Une erreur coûte 75 points et t’élimine de la question.',
  consigne: 'Ton téléphone devient un buzzer géant.',
  async jouer(jeu, { theme }) {
    const qs = tirer(jeu.registre, theme, 4, echelle(jeu.config.difficulte, 4));
    await partieBuzzer(jeu, qs.map((q) => { const qp = preparer(q); return { qp, scene: { q: qp.q, niv: q.niv } }; }), {
      entete: { titre: 'Le grand buzzer', theme, mode: 'texte' },
      dureeEcoute: (qp) => 1500 + qp.q.length * 75,
    });
  },
};
