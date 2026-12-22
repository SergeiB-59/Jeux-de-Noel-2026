module.exports = {
  nom: 'Le sapin fou', famille: 'arcade', theme: 'joker',
  accroche: 'Mémorise la guirlande, elle s’allonge',
  regle: 'Les boules du sapin s’allument dans un ordre précis. Reproduis-le sur ton téléphone. À chaque tour la suite s’allonge, et une erreur t’élimine.',
  consigne: 'Regarde, retiens, reproduis.',
  async jouer(jeu) {
    const suite = [0, 1, 2].map(() => Math.floor(Math.random() * 4));
    const survivants = new Set(jeu.joueurs.map((j) => j.id));
    const total = {}; const tenus = {};
    for (let tour = 0; tour < 8 && survivants.size > (tour && jeu.joueurs.length > 1 ? 1 : 0); tour++) {
      if (tour) suite.push(Math.floor(Math.random() * 4));
      jeu.solution = [...suite];
      const pas = Math.max(430, 760 - tour * 50);
      jeu.attente('Regarde bien le sapin', `${suite.length} lumières`);
      jeu.tele('memoire', { phase: 'montre', suite: [...suite], pas: pas / jeu.vitesse, tour: tour + 1, survivants: [...survivants] });
      await jeu.attendre(1400 + suite.length * pas + 300);
      const faits = {}; const finis = new Set();
      const duree = 4000 + suite.length * 1300;
      jeu.surEntree = (j, m) => {
        if (m.a !== 'boule' || !survivants.has(j.id) || finis.has(j.id)) return;
        const f = (faits[j.id] = faits[j.id] || []);
        f.push(m.i);
        if (m.i !== suite[f.length - 1]) {
          finis.add(j.id); survivants.delete(j.id); jeu.vibrer(j, 400);
          jeu.fx('grille', { j: j.id }); jeu.ecran(j, 'resultat', { ok: false, points: total[j.id] || 0, titre: 'Court-circuit !', texte: `Tu as tenu ${tour} tour${tour > 1 ? 's' : ''}.` });
        } else if (f.length === suite.length) {
          finis.add(j.id); tenus[j.id] = tour + 1; total[j.id] = (total[j.id] || 0) + jeu.gagner(j, 40 + tour * 15);
          jeu.fx('valide', { j: j.id }); jeu.ecran(j, 'attente', { titre: 'Sans faute !', texte: 'Attends les autres' });
        }
        jeu.majTele({ finis: [...finis], survivants: [...survivants] });
      };
      jeu.majTele({ phase: 'joue', finis: [] }, duree);
      for (const j of jeu.joueurs) {
        if (survivants.has(j.id)) jeu.ecran(j, 'simon', { n: suite.length }, duree);
        else jeu.ecran(j, 'attente', { titre: 'Éliminé', texte: 'Tu peux souffler de mauvaises réponses aux autres.' });
      }
      await jeu.attendre(duree, { cond: () => jeu.joueurs.every((j) => !survivants.has(j.id) || finis.has(j.id) || !j.connecte) });
      jeu.surEntree = null;
      for (const id of [...survivants]) if (!finis.has(id)) { survivants.delete(id); jeu.ecran(jeu.joueur(id), 'resultat', { ok: false, points: total[id] || 0, titre: 'Trop lent !', texte: '' }); }
      jeu.diffuserJoueurs();
      jeu.majTele({ phase: 'point', survivants: [...survivants] }, null);
      await jeu.attendre(1800);
    }
    // Les plus endurants se partagent le bonus.
    const max = Math.max(0, ...Object.values(tenus));
    const gagnants = jeu.joueurs.filter((j) => max && tenus[j.id] === max);
    gagnants.forEach((j) => { total[j.id] = (total[j.id] || 0) + jeu.gagner(j, 200); });
    jeu.diffuserJoueurs();
    jeu.majTele({ phase: 'fini', gagnants: gagnants.map((j) => j.id), gains: total }, null);
    for (const j of jeu.joueurs) jeu.ecran(j, 'resultat', { ok: gagnants.includes(j), points: total[j.id] || 0, titre: gagnants.includes(j) ? 'Mémoire d’éléphant !' : 'Bien tenté', texte: `${tenus[j.id] || 0} tour${tenus[j.id] > 1 ? 's' : ''} sans faute` });
    await jeu.attendre(5000, { passable: true });
  },
};
