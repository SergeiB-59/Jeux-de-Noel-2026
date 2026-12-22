// Fait jouer des parties complètes par l'ordinateur, en accéléré, et vérifie qu'elles vont au bout.
const fs = require('fs'), os = require('os'), path = require('path');
process.env.VITESSE = '25';
const { Jeu } = require('../serveur/jeu');
const EPREUVES = require('../serveur/epreuves');
async function partie(nb, duree, mode = 'soiree') {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'mmu-'));
  const jeu = new Jeu({ dossier, vitesse: 25 });
  jeu.config.duree = duree; jeu.config.mode = mode;
  for (let i = 0; i < nb; i++) jeu.commande({ a: 'lutin' });
  while (jeu.joueurs.length < nb) jeu.creerJoueur({ nom: 'Test' + jeu.joueurs.length, bot: true });
  const scenes = new Set(); const env = jeu.versTele.bind(jeu);
  jeu.versTele = (o) => { if (o.t === 'scene') { scenes.add(o.nom); JSON.stringify(o); } env(o); };
  let t0 = null, fini = null; const tele = jeu.tele.bind(jeu);
  jeu.tele = (n, d, x) => { if (t0 == null && (n === 'intro' || n === 'annonce')) t0 = jeu.t; if (n === 'podium') fini = { min: (jeu.t - t0) / 60000, scores: d.lignes.map((l) => l.score) }; tele(n, d, x); };
  await jeu.lancer(); clearInterval(jeu.battement);
  if (!fini) throw new Error('La partie n’est pas allée jusqu’au podium');
  if (jeu.phase !== 'salon') throw new Error('Pas de retour au salon');
  console.log(`✓ ${mode}, ${nb} joueurs, ${duree} : ${fini.min.toFixed(0)} min de jeu, scores ${fini.scores.join(' / ')}`);
  return scenes;
}
async function epreuve(type, nb) {
  const jeu = new Jeu({ dossier: fs.mkdtempSync(path.join(os.tmpdir(), 'mmu-')), vitesse: 25 });
  for (let i = 0; i < nb; i++) jeu.creerJoueur({ nom: 'L' + i, bot: true });
  jeu.themes = require('../serveur/contenu/themes').THEMES.slice(0, 6); jeu.phase = 'jeu'; const t = jeu.t;
  await EPREUVES[type].jouer(jeu, { type, theme: 'noel' }); clearInterval(jeu.battement);
  const s = jeu.joueurs.map((j) => j.score); if (s.some((x) => !Number.isFinite(x))) throw new Error('Score invalide : ' + type);
  console.log(`✓ ${type} à ${nb} : ${((jeu.t - t) / 1000).toFixed(0)} s, scores ${s.join(' / ')}`);
}
(async () => {
  await Promise.all(Object.keys(EPREUVES).flatMap((t) => [epreuve(t, 2), epreuve(t, 8)]));
  await Promise.all([partie(2, 'courte'), partie(5, 'normale'), partie(8, 'grande'),
    ...['geo', 'logos', 'arcade', 'huit', 'douze', 'plateau', 'ascension', 'defendu', 'atelier', 'blind'].flatMap((m) => [partie(2, 'courte', m), partie(8, 'normale', m)])]);
  process.exit(0);
})().catch((e) => { console.error('✗', e); process.exit(1); });
