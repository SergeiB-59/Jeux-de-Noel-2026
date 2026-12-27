// Le mot défendu (à voix haute, mots interdits) et le mime : même mécanique, deux règles.
const { MOTS, SCENES, melanger } = require('../contenu/reserve');
const DIFFICULTE = { facile: [1], melange: [1, 2], corse: [2, 3] };

async function tourDeRole(jeu, { type, titre, orateurs, duree = 60000 }) {
  const mime = type === 'mime';
  const reserve = mime ? SCENES.mimes.map((mot) => ({ mot, interdits: [] })) : MOTS.filter((m) => (DIFFICULTE[jeu.config.difficulte] || [1, 2]).includes(m.niv));
  for (let n = 0; n < orateurs.length; n++) {
    const o = orateurs[n];
    if (!o.connecte) continue;
    const autres = jeu.joueurs.filter((j) => j !== o);
    const equipe = autres.map((j) => ({ id: j.id, nom: j.nom, avatar: j.avatar }));
    // Un temps pour que l'orateur se lève et que chacun sache qui parle.
    let pret = false;
    jeu.surEntree = (j, m) => { if (j === o && m.a === 'pret') pret = true; };
    jeu.tele('defendu', { type, titre, num: n + 1, sur: orateurs.length, orateur: o.id, phase: 'pret', trouves: [], passes: 0 }, 20000);
    for (const j of autres) jeu.ecran(j, 'attente', { titre: `${o.nom} ${mime ? 'va mimer' : 'va parler'}`, texte: mime ? 'Crie ce que tu vois !' : 'Crie ta réponse à voix haute !' });
    jeu.ecran(o, 'orateur', { type, phase: 'pret' }, 20000);
    await jeu.attendre(20000, { cond: () => pret || !o.connecte });
    const gains = {}, trouves = [], fin = jeu.t + duree;
    let passes = 0, mot = null, contestes = new Set(), pose = 0;
    const suivant = (flash) => {
      [mot] = jeu.registre.piocher(mime ? 'mimes' : 'mots', reserve, 1, (m) => m.mot);
      contestes = new Set(); pose = jeu.t;
      jeu.ecran(o, 'orateur', { type, phase: 'jeu', mot: mot.mot, interdits: mot.interdits, joueurs: equipe, flash, total: duree, solo: jeu.solo }, fin - jeu.t);
      autres.forEach((j) => jeu.ecran(j, 'devineur', { type, orateur: o.nom, total: duree }, fin - jeu.t));
    };
    const maj = (dernier) => jeu.majTele({ trouves: [...trouves], passes, dernier, contestes: contestes.size });
    jeu.surEntree = (j, m) => {
      if (j === o && m.a === 'trouve' && jeu.t - pose > 700) {
        const g = autres.find((x) => x.id === m.id); if (!g) return;
        const a = jeu.gagner(o, 70), b = jeu.gagner(g, 100);
        gains[o.id] = (gains[o.id] || 0) + a; gains[g.id] = (gains[g.id] || 0) + b; g.stats.bonnes++;
        trouves.push({ mot: mot.mot, par: g.id }); jeu.vibrer(g, [40, 40, 90]); jeu.fx('bon'); jeu.diffuserJoueurs();
        maj({ mot: mot.mot, par: g.id }); suivant('bon');
      } else if (j === o && m.a === 'mot-passe' && jeu.t - pose > 700) { passes++; maj({ mot: mot.mot, passe: true }); suivant('passe'); }
      else if (j !== o && m.a === 'conteste' && !mime && !contestes.has(j.id)) {
        // Un mot interdit prononcé : il faut la moitié des autres joueurs pour annuler le mot.
        contestes.add(j.id); jeu.fx('conteste', { j: j.id });
        if (contestes.size >= Math.max(1, Math.ceil(autres.filter((x) => x.connecte && !x.bot).length / 2))) {
          const p = jeu.gagner(o, -50); gains[o.id] = (gains[o.id] || 0) + p; jeu.vibrer(o, 300); jeu.fx('mauvais'); jeu.diffuserJoueurs();
          maj({ mot: mot.mot, triche: true }); suivant('triche');
        } else jeu.majTele({ contestes: contestes.size });
      }
    };
    jeu.majTele({ phase: 'jeu' }, duree);
    suivant();
    await jeu.attendre(duree, { cond: () => !o.connecte });
    jeu.surEntree = null;
    jeu.majTele({ phase: 'fin', gains, dernier: { mot: mot.mot, passe: true } }, null);
    for (const j of jeu.joueurs) jeu.ecran(j, 'resultat', { ok: (gains[j.id] || 0) > 0, points: gains[j.id] || 0, titre: j === o ? `${trouves.length} mot${trouves.length > 1 ? 's' : ''} trouvé${trouves.length > 1 ? 's' : ''}` : gains[j.id] ? 'Bonne oreille !' : 'Temps écoulé', texte: '' });
    await jeu.attendre(4500, { passable: true });
  }
}
// Qui parle : d'abord ceux qui ont le moins parlé pendant la soirée. Les joueurs du PC ne parlent pas.
function orateurs(jeu, nb) {
  const humains = melanger(jeu.actifs().filter((j) => !j.bot || process.env.VITESSE)).sort((a, b) => (a.paroles || 0) - (b.paroles || 0));
  const choisis = nb ? humains.slice(0, nb) : humains;
  choisis.forEach((j) => { j.paroles = (j.paroles || 0) + 1; });
  return choisis;
}
module.exports = {
  tourDeRole, orateurs,
  nom: 'Le mot défendu', famille: 'decouverte', theme: 'joker', humains: true,
  accroche: 'Fais deviner sans dire les mots interdits',
  regle: 'Un joueur fait deviner un maximum de mots, à voix haute, en une minute. Interdiction de dire le mot, un mot de la même famille ou l’un des quatre mots interdits. Les autres crient leurs réponses !',
  consigne: 'Le mot à faire deviner s’affiche sur le téléphone de l’orateur.',
  async jouer(jeu, { nb = 3 } = {}) { await tourDeRole(jeu, { type: 'mot', titre: 'Le mot défendu', orateurs: orateurs(jeu, nb) }); },
};
