// Fait jouer des parties complètes par l'ordinateur, en accéléré, et vérifie qu'elles vont au bout.
const fs = require('fs'), os = require('os'), path = require('path');
process.env.VITESSE = '25';
process.env.URL_DEEZER = process.env.URL_ITUNES = require('./faux-catalogue').demarrer();
const { Jeu } = require('../serveur/jeu');
const { reagir } = require('../serveur/lutins');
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
  await EPREUVES[type].jouer(jeu, { type, theme: 'nouvelan' }); clearInterval(jeu.battement);
  const s = jeu.joueurs.map((j) => j.score); if (s.some((x) => !Number.isFinite(x))) throw new Error('Score invalide : ' + type);
  console.log(`✓ ${type} à ${nb} : ${((jeu.t - t) / 1000).toFixed(0)} s, scores ${s.join(' / ')}`);
}
// Un seul vrai joueur : l'ordinateur complète la table (4, ou 6 pour l'enquête), repartent à la fin, et rien n'est compté au classement.
async function solo(mode, essai, humains = 1) {
  const jeu = new Jeu({ dossier: fs.mkdtempSync(path.join(os.tmpdir(), 'mmu-')), vitesse: 25 });
  jeu.config.duree = 'courte'; if (mode) jeu.config.mode = mode;
  const moi = Array.from({ length: humains }, (_, i) => jeu.creerJoueur({ nom: 'Moi' + i })); moi.forEach((j) => { j.connecte = true; });
  const ecran = jeu.ecran.bind(jeu); jeu.ecran = (j, n, d, x) => { ecran(j, n, d, x); if (moi.includes(j)) reagir(jeu, j, n, j.ecran.data); };
  const vues = new Set(), tele = jeu.tele.bind(jeu); let nb = 0; jeu.tele = (n, d, x) => { vues.add(n); nb = Math.max(nb, jeu.joueurs.length); tele(n, d, x); };
  jeu.commande(essai ? { a: 'essai', type: essai } : { a: 'lancer' });
  while (jeu.phase !== 'salon') await new Promise((r) => setTimeout(r, 50));
  clearInterval(jeu.battement);
  if (!vues.has(essai ? 'bilan' : 'podium')) throw new Error('Partie solo interrompue : ' + (essai || mode));
  if (nb !== (mode === 'enquete' ? 6 : 4) || jeu.joueurs.length !== humains || (humains === 1 && jeu.registre.liste().length)) throw new Error('Salon solo mal rangé : ' + (essai || mode));
  console.log(`✓ ${humains > 1 ? humains + ' vrais joueurs' : 'solo'}, ${essai ? 'essai ' + essai : mode}`);
}
const solos = () => Promise.all([...['soiree', 'geo', 'logos', 'arcade', 'huit', 'douze', 'plateau', 'ascension', 'defendu', 'atelier', 'blind', 'enquete'].map((m) => solo(m)), ...[2, 3, 4].map((n) => solo('enquete', null, n)), ...Object.keys(EPREUVES).map((e) => solo(null, e))]);
(async () => {
  if (process.argv[2] === 'enquete') { delete process.env.VITESSE; await Promise.all([1, 2, 3, 4].map((n) => solo('enquete', null, n))); process.exit(0); }
  if (process.argv[2] === 'solo') { delete process.env.VITESSE; await solos(); process.exit(0); }
  await Promise.all(Object.keys(EPREUVES).flatMap((t) => [epreuve(t, 2), epreuve(t, 8)]));
  await Promise.all([partie(2, 'courte'), partie(5, 'normale'), partie(8, 'grande'),
    ...['geo', 'logos', 'arcade', 'huit', 'douze', 'plateau', 'ascension', 'defendu', 'atelier', 'blind'].flatMap((m) => [partie(2, 'courte', m), partie(8, 'normale', m)])]);
  delete process.env.VITESSE; // règles réelles : les joueurs du PC ne parlent pas et ne dessinent pas
  await solos();
  process.exit(0);
})().catch((e) => { console.error('✗', e); process.exit(1); });
