const melanger = (t) => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Question [énoncé, bonne réponse, 3 mauvaises, anecdote] → options mélangées
function preparer([q, bonne, faux, info]) {
  const options = melanger([bonne, ...faux]);
  return { q, options, bonne: options.indexOf(bonne), info: info || '' };
}
// Aide « petit lutin » : une mauvaise réponse est barrée sur le téléphone des enfants.
function barrer(j, qp) {
  if (!j.enfant) return [];
  return [melanger([0, 1, 2, 3].filter((i) => i !== qp.bonne))[0]];
}

// Pose un QCM à tout le monde. Rend { id: { i, ms } }.
async function qcm(jeu, qp, { duree = 15000, entete = {} } = {}) {
  const rep = {};
  jeu.solution = qp.bonne;
  jeu.surEntree = null;
  jeu.attente('Lis la question', 'Les réponses arrivent');
  jeu.tele('question', { ...entete, q: qp.q, phase: 'lecture' });
  await jeu.attendre(2200 + qp.q.length * 18);
  const debut = jeu.t;
  jeu.surEntree = (j, m) => {
    if (m.a !== 'rep' || rep[j.id] || !(m.i >= 0 && m.i < 4)) return;
    rep[j.id] = { i: Math.floor(m.i), ms: jeu.t - debut };
    jeu.majTele({ repondus: Object.keys(rep) });
    jeu.fx('valide', { j: j.id });
    jeu.ecran(j, 'attente', { titre: 'Réponse envoyée', texte: qp.options[Math.floor(m.i)] });
  };
  jeu.majTele({ phase: 'reponses', options: qp.options, repondus: [] }, duree);
  jeu.ecrans('qcm', (j) => ({ q: qp.q, options: qp.options, barre: barrer(j, qp) }), duree);
  await jeu.attendreTous(duree, (j) => rep[j.id]);
  jeu.surEntree = null;
  return rep;
}
// Montre la bonne réponse et le résultat de chacun.
async function reveler(jeu, qp, rep, gains, ms = 5200) {
  for (const j of jeu.joueurs) {
    const r = rep[j.id]; const ok = !!r && r.i === qp.bonne;
    if (ok) {
      j.stats.bonnes++;
      if (j.stats.meilleurTemps == null || r.ms < j.stats.meilleurTemps) j.stats.meilleurTemps = r.ms;
    }
    jeu.ecran(j, 'resultat', { ok, points: gains[j.id] || 0, titre: ok ? 'Bien joué !' : r ? 'Raté…' : 'Trop tard', texte: ok ? '' : `C’était : ${qp.options[qp.bonne]}` });
  }
  jeu.majTele({ phase: 'revele', bonne: qp.bonne, info: qp.info, choix: Object.fromEntries(Object.entries(rep).map(([k, v]) => [k, v.i])), gains }, null);
  jeu.diffuserJoueurs();
  await jeu.attendre(ms + (qp.info ? 1500 : 0), { passable: true });
}
// Points selon la place dans un classement d'épreuve
const PLACES = [400, 280, 200, 150, 110, 80, 60, 40];
module.exports = { melanger, preparer, barrer, qcm, reveler, PLACES };
