const { LIEUX } = require('../contenu/lieux');
const { PAYS } = require('../contenu/pays');
const FORMES = require('../contenu/pays-formes.json');
const rad = (d) => (d * Math.PI) / 180;
function km(a, b) {
  const s = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
}
// Distance d'un point à un pays : 0 à l'intérieur, sinon jusqu'au bord le plus proche.
function kmPays(p, id) {
  let mini = Infinity;
  for (const r of FORMES[id]) {
    for (const lon of [p.lon, p.lon + 360, p.lon - 360]) {
      let dedans = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        if (r[i][1] > p.lat !== r[j][1] > p.lat && lon < ((r[j][0] - r[i][0]) * (p.lat - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) dedans = !dedans;
      }
      if (dedans) return 0;
    }
    for (const [lon, lat] of r) mini = Math.min(mini, km(p, { lat, lon }));
  }
  return mini;
}
function enLieu([id, iso, nom, capitale, indice]) {
  const g = FORMES[id][0], c = [0, 1].map((k) => (Math.min(...g.map((p) => p[k])) + Math.max(...g.map((p) => p[k]))) / 2);
  return { id, iso, pays: '', nom, lat: c[1], lon: c[0] > 180 ? c[0] - 360 : c[0], info: `Capitale : ${capitale}.`, indices: [indice, { drapeau: iso }, `Capitale : ${capitale}`] };
}

module.exports = {
  km, kmPays,
  nom: 'Le traîneau perdu', famille: 'decouverte', theme: 'voyages',
  accroche: 'Retrouve un lieu célèbre sur la carte',
  regle: 'Le traîneau s’est posé près d’un lieu célèbre, caché par la tempête. La neige se lève, les indices tombent : plante ton drapeau sur la carte. Tôt et juste, c’est le jackpot.',
  consigne: 'Zoome sur la carte, pose ton drapeau, valide.',
  async jouer(jeu) { await this.serie(jeu, jeu.registre.piocher('lieux', LIEUX, 3, (l) => l.id), 'Le traîneau perdu'); },
  // Mode « Tour du monde » : monuments et silhouettes de pays en alternance.
  async tour(jeu, nb) {
    const l = jeu.registre.piocher('lieux', LIEUX, Math.floor(nb / 2), (x) => x.id), p = jeu.registre.piocher('pays', PAYS, Math.ceil(nb / 2), (x) => x[0]).map(enLieu);
    await this.serie(jeu, Array.from({ length: nb }, (_, i) => (i % 2 ? l : p)[Math.floor(i / 2)]), 'Tour du monde');
  },
  async serie(jeu, lieux, titre) {
    for (let n = 0; n < lieux.length; n++) {
      const l = lieux[n];
      const duree = 42000;
      const pose = {}; const final = {};
      jeu.solution = { lat: l.lat, lon: l.lon };
      const debut = jeu.t;
      jeu.surEntree = (j, m) => {
        if (final[j.id]) return;
        if (m.a === 'drapeau' && Math.abs(m.lat) <= 90 && Math.abs(m.lon) <= 180) pose[j.id] = { lat: +m.lat, lon: +m.lon };
        if (m.a === 'valider' && pose[j.id]) {
          final[j.id] = { ...pose[j.id], ms: jeu.t - debut };
          jeu.majTele({ repondus: Object.keys(final) }); jeu.fx('valide', { j: j.id });
          jeu.ecran(j, 'attente', { titre: 'Drapeau planté !', texte: 'Plus moyen de changer d’avis.' });
        }
      };
      jeu.tele('traineau', { titre, silhouette: !!l.iso, num: n + 1, sur: lieux.length, dessin: l.id, indices: [], nbIndices: l.indices.length, phase: 'cherche', repondus: [] }, duree);
      jeu.ecrans('carte', { n }, duree);
      let finie = false;
      l.indices.forEach((txt, i) => jeu.plusTard(2500 + i * 9000, () => { if (!finie) { jeu.majTele({ indices: l.indices.slice(0, i + 1) }); jeu.fx('indice'); } }));
      await jeu.attendreTous(duree, (j) => final[j.id]);
      finie = true;
      jeu.surEntree = null;
      const gains = {}; const resultats = [];
      for (const j of jeu.joueurs) {
        const p = final[j.id] || (pose[j.id] && { ...pose[j.id], ms: duree });
        if (!p) continue;
        const d = l.iso ? kmPays(p, l.id) : km(p, l);
        if (j.stats.km == null || d < j.stats.km) j.stats.km = d;
        const proche = Math.exp(-d / 1600);
        gains[j.id] = jeu.gagner(j, 300 * proche + 100 * proche * (1 - p.ms / duree) + (d < (l.iso ? 1 : 150) ? 50 : 0));
        resultats.push({ id: j.id, lat: p.lat, lon: p.lon, km: Math.round(d) });
      }
      resultats.sort((a, b) => b.km - a.km);
      jeu.attente('Regarde la carte !', 'Qui est le plus proche ?');
      jeu.majTele({ phase: 'revele', lieu: { id: l.id, nom: l.nom, pays: l.pays, lat: l.lat, lon: l.lon, info: l.info }, resultats, gains, indices: l.indices }, null);
      await jeu.attendre(3500 + resultats.length * 700);
      jeu.diffuserJoueurs();
      for (const j of jeu.joueurs) {
        const r = resultats.find((x) => x.id === j.id);
        jeu.ecran(j, 'resultat', { ok: !!r && r.km < 800, points: gains[j.id] || 0, titre: r && !r.km ? 'En plein dedans !' : r ? `À ${r.km.toLocaleString('fr-FR')} km` : 'Aucun drapeau', texte: l.pays ? `${l.nom}, ${l.pays}` : l.nom });
      }
      await jeu.attendre(5500, { passable: true });
    }
  },
};
