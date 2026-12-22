const { melanger, PLACES } = require('../epreuves/commun');
// Fin d'une manche de cartes : points selon la place, écran de résultats.
async function finManche(jeu, ordre, { titre, detail }) {
  const gains = {};
  ordre.forEach((j, i) => { gains[j.id] = jeu.gagner(j, PLACES[i]); });
  jeu.majTele({ phase: 'fini', titreFin: titre, ordre: ordre.map((j) => j.id), detail: Object.fromEntries(ordre.map((j) => [j.id, detail(j)])), gains }, null);
  jeu.diffuserJoueurs();
  ordre.forEach((j, i) => jeu.ecran(j, 'resultat', { ok: i === 0, points: gains[j.id], titre: i === 0 ? 'Tu gagnes la manche !' : `${i + 1}e`, texte: detail(j) }));
  await jeu.attendre(9000, { passable: true });
}
module.exports = { melanger, finManche };
