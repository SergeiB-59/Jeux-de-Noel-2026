const L = 1600, H = 780, SOL = 700;
module.exports = {
  nom: 'Pluie de cadeaux', famille: 'arcade', theme: 'joker',
  accroche: 'Attrape les cadeaux, évite le charbon',
  regle: 'Minuit approche et il pleut des cadeaux ! Glisse ton doigt pour déplacer ton traîneau, attrape les cadeaux avant les autres et évite le charbon. Les étoiles valent très cher.',
  consigne: 'Glisse ton doigt de gauche à droite.',
  async jouer(jeu) {
    const N = jeu.joueurs.length;
    const e = Object.fromEntries(jeu.joueurs.map((j, i) => [j.id, { j, x: ((i + 0.5) / N) * L, cible: (i + 0.5) / N, pts: 0, etourdi: 0 }]));
    const ps = Object.values(e);
    let objets = [], idO = 0;
    jeu.hotte = { e, L, objets: () => objets };
    const cadre = () => ({ p: ps.map((p) => [p.j.id, Math.round(p.x), p.pts, jeu.t < p.etourdi ? 1 : 0]), o: objets.map((o) => [o.id, o.k, Math.round(o.x), Math.round(o.y)]) });
    jeu.attente('Il pleut des cadeaux !', 'Glisse ton doigt pour te déplacer');
    jeu.tele('hotte', { phase: 'pret', L, H, sol: SOL });
    jeu.flux(cadre());
    await jeu.attendre(3500);
    jeu.surEntree = (j, m) => { if (m.a === 'pos') e[j.id].cible = Math.max(0, Math.min(1, Number(m.x) || 0)); };
    const duree = 45000, debut = jeu.t;
    jeu.majTele({ phase: 'jeu' }, duree);
    jeu.ecrans('curseur', (j) => ({ x: e[j.id].cible }), duree);
    let avant = jeu.t, prochain = jeu.t;
    while (jeu.t - debut < duree) {
      await jeu.attendre(30);
      const dt = Math.min(0.08, (jeu.t - avant) / 1000); avant = jeu.t;
      const avance = (jeu.t - debut) / duree;
      if (jeu.t >= prochain && avance < 0.95) {
        const h = Math.random();
        objets.push({ id: idO++, k: h < 0.07 ? 'etoile' : h < 0.32 ? 'charbon' : 'cadeau', x: 80 + Math.random() * (L - 160), y: -30, v: 230 + avance * 260 + Math.random() * 90 });
        prochain = jeu.t + Math.max(120, (900 - avance * 350) / Math.sqrt(N));
      }
      for (const p of ps) {
        if (jeu.t < p.etourdi) continue;
        const d = p.cible * L - p.x, max = 1100 * dt;
        p.x += Math.max(-max, Math.min(max, d));
      }
      for (const o of objets) o.y += o.v * dt;
      objets = objets.filter((o) => {
        if (o.y > SOL - 45 && o.y < SOL + 15) {
          const p = ps.filter((q) => jeu.t >= q.etourdi && Math.abs(q.x - o.x) < 62).sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x))[0];
          if (p) {
            if (o.k === 'charbon') { p.pts = Math.max(0, p.pts - 20); p.etourdi = jeu.t + 900; jeu.vibrer(p.j, 200); } else { p.pts += o.k === 'etoile' ? 60 : 20; jeu.vibrer(p.j, 25); }
            jeu.fx('attrape', { j: p.j.id, k: o.k, x: Math.round(o.x), y: Math.round(o.y) });
            return false;
          }
        }
        return o.y < H;
      });
      jeu.flux(cadre());
    }
    jeu.surEntree = null; jeu.hotte = null;
    const ordre = [...ps].sort((a, b) => b.pts - a.pts);
    const gains = {};
    // Les points attrapés dépendent du nombre de joueurs : on ramène le meilleur à 500.
    const haut = Math.max(1, ordre[0].pts);
    ordre.forEach((p) => { gains[p.j.id] = jeu.gagner(p.j, (p.pts / haut) * 500); });
    jeu.majTele({ phase: 'fini', ordre: ordre.map((p) => p.j.id), butin: Object.fromEntries(ps.map((p) => [p.j.id, p.pts])), gains }, null);
    jeu.diffuserJoueurs();
    ordre.forEach((p, i) => jeu.ecran(p.j, 'resultat', { ok: i === 0, points: gains[p.j.id], titre: i === 0 ? 'Le butin est à toi !' : `${i + 1}e`, texte: `Butin : ${p.pts}` }));
    await jeu.attendre(5500, { passable: true });
  },
};
