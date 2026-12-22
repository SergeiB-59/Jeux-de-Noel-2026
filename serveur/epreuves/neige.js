const { PLACES } = require('./commun');
const L = 1600, H = 760;
const SAPINS = [[430, 270, 46], [1170, 490, 46], [800, 380, 58]];
module.exports = {
  nom: 'Bataille de boules de neige', famille: 'arcade', theme: 'joker',
  accroche: 'Joystick, boules de neige, 3 vies',
  regle: 'Déplace-toi sur le lac gelé avec le joystick et tire des boules de neige. Trois vies chacun, et la glace fond : ne tombe pas à l’eau.',
  consigne: 'Pouce gauche pour bouger, pouce droit pour tirer.',
  async jouer(jeu) {
    const N = jeu.joueurs.length;
    const e = {};
    jeu.joueurs.forEach((j, i) => {
      const a = (i / N) * Math.PI * 2 + 0.4;
      e[j.id] = { j, x: L / 2 + Math.cos(a) * 560, y: H / 2 + Math.sin(a) * 250, vx: 0, vy: 0, dx: 0, dy: 0, a: a + Math.PI, vies: 3, inv: 0, tir: 0, mort: 0, touches: 0 };
    });
    const ps = Object.values(e);
    let balles = [], idB = 0, r = 1, morts = 0;
    jeu.arene = { e, L, H, balles: () => balles, rayon: () => r };
    jeu.attente('Enfile tes moufles', 'Joystick à gauche, tir à droite');
    const cadre = () => ({ r: +r.toFixed(3), p: ps.map((p) => [p.j.id, Math.round(p.x), Math.round(p.y), +p.a.toFixed(2), p.vies, jeu.t < p.inv ? 1 : 0]), b: balles.map((b) => [b.id, Math.round(b.x), Math.round(b.y), b.de]) });
    jeu.tele('neige', { phase: 'pret', L, H, sapins: SAPINS });
    jeu.flux(cadre());
    await jeu.attendre(3500);
    const duree = 75000, debut = jeu.t;
    const tirer = (p) => {
      if (!p.vies || jeu.t < p.tir) return;
      p.tir = jeu.t + 550;
      // Aide à la visée : on vise l'adversaire le plus proche de la direction du regard.
      let a = p.a, mieux = 0.45;
      for (const q of ps) {
        if (q === p || !q.vies) continue;
        const d = Math.hypot(q.x - p.x, q.y - p.y), t = d / 900;
        const b = Math.atan2(q.y + q.vy * t * 0.6 - p.y, q.x + q.vx * t * 0.6 - p.x);
        const ecart = Math.abs(Math.atan2(Math.sin(b - p.a), Math.cos(b - p.a)));
        if (ecart < mieux) { mieux = ecart; a = b; }
      }
      balles.push({ id: idB++, x: p.x + Math.cos(a) * 40, y: p.y + Math.sin(a) * 40, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, de: p.j.id, vie: 1.1 });
      jeu.fx('tir');
    };
    jeu.surEntree = (j, m) => {
      const p = e[j.id];
      if (m.a === 'joy') {
        const x = Number(m.x) || 0, y = Number(m.y) || 0, n = Math.max(1, Math.hypot(x, y));
        p.dx = x / n; p.dy = y / n;
        if (Math.hypot(p.dx, p.dy) > 0.2) p.a = Math.atan2(p.dy, p.dx);
      }
      if (m.a === 'tir') tirer(p);
      if (m.a === 'parti') { p.dx = p.dy = 0; }
    };
    const blesser = (p, par, ang) => {
      p.vies--; p.inv = jeu.t + 1500;
      jeu.vibrer(p.j, 250); jeu.fx('touche', { j: p.j.id, par, x: Math.round(p.x), y: Math.round(p.y) });
      if (par) { e[par].touches++; p.vx += Math.cos(ang) * 500; p.vy += Math.sin(ang) * 500; }
      jeu.envoyer(p.j.ws, { t: 'vies', n: p.vies });
      if (!p.vies) { p.mort = ++morts; jeu.fx('mort', { j: p.j.id }); jeu.ecran(p.j, 'attente', { titre: 'Enseveli !', texte: 'Encourage ton dernier espoir.' }); }
    };
    jeu.majTele({ phase: 'jeu' }, duree);
    jeu.ecrans('joystick', { vies: 3 }, duree);
    let avant = jeu.t;
    const vivants = () => ps.filter((p) => p.vies);
    while (jeu.t - debut < duree && vivants().length > 1) {
      await jeu.attendre(30);
      const dt = Math.min(0.08, (jeu.t - avant) / 1000); avant = jeu.t;
      const s = (jeu.t - debut) / 1000;
      r = s < 20 ? 1 : Math.max(0.36, 1 - (s - 20) * 0.0125);
      for (const p of vivants()) {
        // Glisse : la vitesse rattrape doucement la consigne.
        const k = 1 - Math.exp(-dt * 5);
        p.vx += (p.dx * 330 - p.vx) * k; p.vy += (p.dy * 330 - p.vy) * k;
        p.x += p.vx * dt; p.y += p.vy * dt;
        for (const [sx, sy, sr] of SAPINS) {
          const d = Math.hypot(p.x - sx, p.y - sy) || 1;
          if (d < sr + 26) { p.x = sx + ((p.x - sx) / d) * (sr + 26); p.y = sy + ((p.y - sy) / d) * (sr + 26); }
        }
        const ex = (p.x - L / 2) / (760 * r), ey = (p.y - H / 2) / (350 * r);
        if (ex * ex + ey * ey > 1.02) {
          blesser(p, null, 0); jeu.fx('plouf', { x: Math.round(p.x), y: Math.round(p.y) });
          const a = Math.random() * 6.28; p.x = L / 2 + Math.cos(a) * 170 * r; p.y = H / 2 + Math.sin(a) * 130 * r; p.vx = p.vy = 0;
        }
      }
      balles = balles.filter((b) => {
        // Deux sous-pas pour qu'une boule rapide ne traverse personne.
        for (let k = 0; k < 2; k++) {
          b.x += (b.vx * dt) / 2; b.y += (b.vy * dt) / 2;
          if (SAPINS.some(([sx, sy, sr]) => Math.hypot(b.x - sx, b.y - sy) < sr)) { jeu.fx('poudre', { x: Math.round(b.x), y: Math.round(b.y) }); return false; }
          for (const p of vivants()) if (p.j.id !== b.de && jeu.t >= p.inv && Math.hypot(p.x - b.x, p.y - b.y) < 40) { blesser(p, b.de, Math.atan2(b.vy, b.vx)); return false; }
        }
        b.vie -= dt; return b.vie > 0;
      });
      jeu.flux(cadre());
    }
    jeu.surEntree = null; jeu.arene = null;
    const ordre = [...ps].sort((a, b) => (a.mort || 99) === (b.mort || 99) ? b.vies - a.vies || b.touches - a.touches : (b.mort || 99) - (a.mort || 99));
    const gains = {};
    ordre.forEach((p, i) => { p.j.stats.touches += p.touches; gains[p.j.id] = jeu.gagner(p.j, PLACES[i] + p.touches * 40); });
    jeu.majTele({ phase: 'fini', ordre: ordre.map((p) => p.j.id), touches: Object.fromEntries(ps.map((p) => [p.j.id, p.touches])), gains }, null);
    jeu.diffuserJoueurs();
    ordre.forEach((p, i) => jeu.ecran(p.j, 'resultat', { ok: i === 0, points: gains[p.j.id], titre: i === 0 ? 'Roi de la banquise !' : `${i + 1}e`, texte: p.touches ? `${p.touches} boule${p.touches > 1 ? 's' : ''} au but` : 'Aucune boule au but' }));
    await jeu.attendre(5500, { passable: true });
  },
};
