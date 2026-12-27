const { PLACES } = require('./commun');
module.exports = {
  nom: '1, 2, 3, Minuit !', famille: 'arcade', theme: 'joker',
  accroche: 'Avance sans te faire voir',
  regle: 'Maintiens ton écran pour avancer vers les cadeaux. Lâche avant que le maître de cérémonie se retourne, sinon tu recules et tu restes figé.',
  consigne: 'Maintiens pour avancer, lâche pour te figer.',
  async jouer(jeu) {
    const e = Object.fromEntries(jeu.joueurs.map((j) => [j.id, { x: 0, tient: false, vu: false, fini: 0 }]));
    const arrivee = [];
    let etat = 'dos';
    jeu.solution = () => etat;
    jeu.attente('Prépare ton pouce', 'Maintiens pour avancer');
    jeu.tele('soleil', { phase: 'pret' });
    await jeu.attendre(3500);
    jeu.surEntree = (j, m) => { if (m.a === 'tient') e[j.id].tient = !!m.v; if (m.a === 'parti') e[j.id].tient = false; };
    const duree = 60000, fin = jeu.t + duree;
    jeu.majTele({ phase: 'jeu' }, duree);
    jeu.ecrans('maintenir', {}, duree);
    let change = jeu.t + 2500, depuis = jeu.t, avant = jeu.t, n = 0;
    while (jeu.t < fin && arrivee.length < jeu.joueurs.length) {
      await jeu.attendre(40);
      const dt = (jeu.t - avant) / 1000; avant = jeu.t;
      if (jeu.t >= change) {
        depuis = jeu.t;
        if (etat === 'dos') { etat = Math.random() < 0.28 && n > 0 ? 'feinte' : 'tourne'; change = jeu.t + (etat === 'feinte' ? 500 : 650); jeu.fx('tourne'); }
        else if (etat === 'tourne') { etat = 'regarde'; change = jeu.t + 1300 + Math.random() * 1500; n++; }
        else { etat = 'dos'; for (const x of Object.values(e)) x.vu = false; change = jeu.t + 1100 + Math.random() * 3200; }
      }
      for (const j of jeu.joueurs) {
        const p = e[j.id];
        if (p.fini) continue;
        if (etat === 'regarde' && p.tient && !p.vu && jeu.t - depuis > 180) {
          p.vu = true; p.x = Math.max(0, p.x - 0.2); jeu.vibrer(j, [200, 80, 200]); jeu.fx('vu', { j: j.id });
          jeu.envoyer(j.ws, { t: 'vu' });
        }
        if (p.tient && !p.vu) {
          p.x += dt / (j.enfant ? 14 : 17);
          if (p.x >= 1) { p.x = 1; p.fini = arrivee.push(j.id); jeu.fx('arriveeCourse', { j: j.id }); jeu.ecran(j, 'attente', { titre: p.fini === 1 ? 'Premier arrivé !' : `Arrivé ${p.fini}e`, texte: '' }); }
        }
      }
      jeu.flux({ etat, p: jeu.joueurs.map((j) => [j.id, +e[j.id].x.toFixed(3), e[j.id].tient ? 1 : 0, e[j.id].vu ? 1 : 0]) });
    }
    jeu.surEntree = null;
    const ordre = [...arrivee, ...jeu.joueurs.filter((j) => !e[j.id].fini).sort((a, b) => e[b.id].x - e[a.id].x).map((j) => j.id)];
    const gains = {};
    ordre.forEach((id, i) => { gains[id] = jeu.gagner(jeu.joueur(id), e[id].fini ? PLACES[i] + 60 : e[id].x > 0.05 ? PLACES[i] * e[id].x : 0); });
    jeu.majTele({ phase: 'fini', ordre, gains }, null);
    jeu.diffuserJoueurs();
    for (const j of jeu.joueurs) jeu.ecran(j, 'resultat', { ok: ordre[0] === j.id, points: gains[j.id], titre: `${ordre.indexOf(j.id) + 1}${ordre[0] === j.id ? 'er' : 'e'}`, texte: '' });
    await jeu.attendre(5000, { passable: true });
  },
};
