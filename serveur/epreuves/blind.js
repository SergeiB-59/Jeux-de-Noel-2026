const { Tirage } = require('../contenu/musique');
const { reconnait } = require('../contenu/reconnaitre');
const { enLigne } = require('../extraits');
const { barrer } = require('./commun');

const MANCHES = [5, 10, 15, 20, 25, 30], DELAIS = [5, 10, 15, 20, 30];
// Une réponse vaut de 200 points (tout de suite) à 100 (à la dernière seconde), et moitié moins avec les propositions.
const POINTS = { max: 200, min: 100, aide: 0.5, deux: 100, premier: 50 };
const valeur = (ms, duree) => POINTS.max - (POINTS.max - POINTS.min) * Math.min(1, ms / duree);

// Un morceau : tout le monde cherche en même temps, sur son téléphone. Rend false si l'extrait n'a pas pu être lu.
async function manche(jeu, m, { num, sur, duree }) {
  const parts = m.parts, etats = {}, ordre = [];
  for (const j of jeu.joueurs) etats[j.id] = { trouve: {}, faux: {}, aide: false };
  const fini = (j) => { const e = etats[j.id]; return !e || parts.every((p) => e.trouve[p.k] || e.faux[p.k]); };
  const publics = () => Object.fromEntries(jeu.joueurs.filter((j) => etats[j.id]).map((j) => { const e = etats[j.id]; return [j.id, { n: Object.keys(e.trouve).length, aide: e.aide, fini: fini(j) }]; }));
  jeu.solution = parts.map((p) => ({ k: p.k, texte: p.options[p.bonne], bonne: p.bonne })); jeu.extraitKo = false; jeu.surEntree = null;
  jeu.attente('Tends l’oreille…', 'La musique arrive');
  jeu.tele('blind', { titre: 'Blind test', theme: 'musique', num, sur, extrait: m.extrait, question: m.question, rayon: m.rayon, cherche: parts.map((p) => p.nom), duree, phase: 'pret', etats: publics() });
  await jeu.attendre(2200);
  const debut = jeu.t;
  const montrer = (j) => {
    const e = etats[j.id];
    jeu.ecran(j, 'blind', {
      n: num, question: m.question, aide: e.aide, fini: fini(j), duree,
      parts: parts.map((p) => ({ k: p.k, nom: p.nom, etat: e.trouve[p.k] ? 'trouve' : e.faux[p.k] ? 'faux' : 'cherche', texte: e.trouve[p.k] ? p.options[p.bonne] : '', options: e.aide ? p.options : null, barre: e.aide ? e.barre[p.k] : [] })),
    }, Math.max(1, duree - (jeu.t - debut)));
  };
  const dire = () => jeu.majTele({ etats: publics(), repondus: jeu.joueurs.filter(fini).map((j) => j.id) });
  const trouver = (j, p) => { const e = etats[j.id]; e.trouve[p.k] = { ms: jeu.t - debut, aide: e.aide }; if (!ordre.includes(j.id)) ordre.push(j.id); };
  jeu.surEntree = (j, x) => {
    const e = etats[j.id]; if (!e || fini(j)) return;
    const reste = parts.filter((p) => !e.trouve[p.k] && !e.faux[p.k]);
    if (x.a === 'texte' && !e.aide) {
      const bons = reste.filter((p) => reconnait(String(x.v || '').slice(0, 80), p.options[p.bonne], p.k));
      if (!bons.length) return jeu.envoyer(j.ws, { t: 'essai', ok: false });
      bons.forEach((p) => trouver(j, p));
    } else if (x.a === 'aide' && !e.aide) { e.aide = true; e.barre = Object.fromEntries(parts.map((p) => [p.k, barrer(j, p)])); }
    else if (x.a === 'rep' && e.aide) {
      const p = reste.find((y) => y.k === x.k); if (!p || !Number.isInteger(x.i) || x.i < 0 || x.i > 3) return;
      if (x.i === p.bonne) trouver(j, p); else e.faux[p.k] = true;
    } else return;
    montrer(j); dire(); if (Object.keys(e.trouve).length) jeu.fx('valide', { j: j.id });
  };
  jeu.majTele({ phase: 'ecoute' }, duree);
  jeu.joueurs.forEach((j) => { if (etats[j.id]) montrer(j); });
  await jeu.attendre(duree, { cond: () => { const a = jeu.actifs(); return jeu.extraitKo || (a.length > 0 && a.every(fini)); } });
  jeu.surEntree = null;
  if (jeu.extraitKo && !ordre.length) return false; // extrait illisible : un autre morceau prend sa place
  const lignes = [];
  for (const j of jeu.joueurs) {
    const e = etats[j.id]; if (!e) continue;
    const t = parts.filter((p) => e.trouve[p.k]); let pts = 0;
    for (const p of t) pts += valeur(e.trouve[p.k].ms, duree) * (e.trouve[p.k].aide ? POINTS.aide : 1);
    const deux = parts.length > 1 && t.length === parts.length, premier = ordre[0] === j.id;
    if (deux) pts += POINTS.deux * (t.some((p) => e.trouve[p.k].aide) ? POINTS.aide : 1);
    if (premier) pts += POINTS.premier;
    const gain = pts ? jeu.gagner(j, pts) : 0;
    if (t.length) j.stats.bonnes++;
    if (premier) j.stats.buzz++;
    if (t.length) lignes.push({ id: j.id, gain, trouve: t.map((p) => p.nom), deux, premier, aide: e.aide, ms: Math.min(...t.map((p) => e.trouve[p.k].ms)) });
    jeu.ecran(j, 'resultat', { ok: t.length > 0, neutre: !t.length, points: gain, titre: deux ? 'Les deux !' : premier ? 'Le plus rapide !' : t.length ? 'Bien joué !' : 'Pas trouvé', texte: parts.map((p) => p.options[p.bonne]).join(', ') });
  }
  lignes.sort((a, b) => b.gain - a.gain);
  jeu.diffuserJoueurs();
  jeu.majTele({ phase: 'revele', reponses: parts.map((p) => ({ nom: p.nom, texte: p.options[p.bonne] })), info: m.info, lignes }, null);
  await jeu.attendre(6500, { passable: true });
  return true;
}

module.exports = {
  MANCHES, DELAIS,
  nom: 'Blind test', famille: 'decouverte', theme: 'musique', internet: true,
  accroche: 'De vraies musiques, trouve le titre ou l’artiste',
  regle: 'Un extrait démarre : écris le titre ou l’artiste sur ton téléphone. Plus tu es rapide, plus ça rapporte, et trouver les deux donne un bonus. Bloqué ? Demande des propositions, pour moitié moins de points.',
  consigne: 'Tends l’oreille, le clavier prêt.',
  // Rend le nombre de morceaux joués.
  async jouer(jeu, { nb = 5, themes = jeu.config.musique, seul = false } = {}) {
    jeu.attente('On choisit la musique…', 'Ça commence dans un instant');
    const tirage = new Tirage(jeu.registre, themes, jeu.config.difficulte), duree = jeu.config.blind.delai * 1000;
    const tirer = () => ({ t: Date.now(), promesse: tirage.suivant() });
    // Le morceau suivant se prépare pendant qu'on joue. Les adresses des extraits ne valent qu'un quart d'heure.
    let prochain = tirer(), rates = 0, joues = 0;
    if (await jeu.patienter(enLigne(), 5000)) {
      while (joues < nb && rates < 4) {
        if (Date.now() - prochain.t > 600000) prochain = tirer();
        const m = await jeu.patienter(prochain.promesse, 15000);
        prochain = tirer();
        if (!m) { rates++; continue; }
        const question = m.parts.length > 1 ? `${m.parts[0].nom} ou ${m.parts[1].nom.toLowerCase()} ?` : m.theme.question || 'Quel est ce titre ?';
        if (await manche(jeu, { ...m, question, rayon: m.theme.nom }, { num: joues + 1, sur: nb, duree })) { joues++; rates = 0; } else rates++;
      }
    }
    if (joues < nb) jeu.fx('refus', { texte: joues ? 'La musique en ligne ne répond plus. Le blind test s’arrête là.' : 'Pas de musique sans Internet. Vérifie la connexion de ce PC.' });
    // Au milieu d'une soirée, une autre épreuve prend la place : personne ne perd sa manche.
    if (!joues && !seul) await require('./quisuisje').jouer(jeu, { theme: 'joker' });
    return joues;
  },
};
