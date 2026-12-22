// Joueurs contrôlés par l'ordinateur : pour essayer le jeu seul, ou compléter une petite tablée.
const NOMS_LUTINS = ['Grelot', 'Cannelle', 'Pompon', 'Verglas', 'Noisette', 'Flocon', 'Tambour'];
const alea = (a, b) => a + Math.random() * (b - a);

function reagir(jeu, j, nom, data) {
  const faire = (ms, m) => jeu.plusTard(ms, () => { if (jeu.surEntree) jeu.surEntree(j, m); });
  // Boucle tant que le lutin est sur le même écran.
  const boucle = (ms, fn) => { const ecran = j.ecran; const tour = () => { if (j.ecran !== ecran || !jeu.surEntree) return; fn(); jeu.plusTard(ms, tour); }; jeu.plusTard(ms, tour); };
  const s = jeu.solution;
  switch (nom) {
    case 'huit': case 'douze': jeu.cartes && jeu.cartes.lutin(j, faire); break;
    case 'portes': faire(alea(2500, 5000), { a: 'porte', i: Math.floor(Math.random() * 3) }); break;
    case 'cadeaux':
      if (Math.random() < 0.5) { const c = data.cadeaux[0]; faire(alea(1500, 5000), { a: 'cadeau', id: c.id, cible: data.cibles[Math.floor(Math.random() * data.cibles.length)].id }); }
      break;
    case 'qcm': faire(alea(1800, 8000) * (data.presse ? 0.5 : 1), { a: 'rep', i: Math.random() < 0.58 ? s : Math.floor(Math.random() * 4) }); break;
    case 'buzzer': if (data.actif && Math.random() < 0.7) faire(alea(3500, 13000), { a: 'buzz' }); break;
    case 'carte': {
      const e = Math.random() < 0.5 ? 6 : 45;
      const lat = Math.max(-55, Math.min(75, s.lat + alea(-e, e) / 2)), lon = Math.max(-179, Math.min(179, s.lon + alea(-e, e)));
      const ms = alea(9000, 32000); faire(ms - 300, { a: 'drapeau', lat, lon }); faire(ms, { a: 'valider' }); break;
    }
    case 'nombre': faire(alea(4000, 14000), { a: 'nombre', v: Math.round(s * alea(0.55, 1.5)) }); break;
    case 'texte': faire(alea(5000, 12000), { a: 'texte', v: s[Math.floor(Math.random() * s.length)] }); break;
    case 'vote': { const c = data.options.filter((o) => !o.moi); const i = Math.random() < 0.4 ? s : c[Math.floor(Math.random() * c.length)].i; faire(alea(3000, 10000), { a: 'rep', i }); break; }
    case 'mise': faire(alea(1500, 6000), { a: 'mise', id: ['prudent', 'hardi', 'hardi', 'fou'][Math.floor(Math.random() * 4)] }); break;
    case 'pile': faire(s + alea(-1200, 1200), { a: 'stop' }); break;
    case 'simon': s.forEach((b, i) => faire(900 + i * alea(450, 650), { a: 'boule', i: Math.random() < 0.95 ? b : (b + 1) % 4 })); break;
    case 'maintenir': {
      let lache = 0;
      boucle(120, () => {
        const etat = s();
        if (etat === 'dos') { lache = 0; if (Math.random() < 0.35) jeu.surEntree(j, { a: 'tient', v: true }); }
        else if (Math.random() < 0.42 || lache++ > 7) jeu.surEntree(j, { a: 'tient', v: false });
      });
      break;
    }
    case 'joystick': {
      let sens = 1;
      boucle(170, () => {
        const ar = jeu.arene; if (!ar) return;
        const moi = ar.e[j.id]; if (!moi.vies) return;
        const autres = Object.values(ar.e).filter((p) => p !== moi && p.vies).sort((a, b) => Math.hypot(a.x - moi.x, a.y - moi.y) - Math.hypot(b.x - moi.x, b.y - moi.y));
        if (!autres[0]) return;
        const dx = autres[0].x - moi.x, dy = autres[0].y - moi.y, d = Math.hypot(dx, dy) || 1;
        if (Math.random() < 0.08) sens = -sens;
        const cx = (ar.L / 2 - moi.x) / (700 * ar.rayon()), cy = (ar.H / 2 - moi.y) / (300 * ar.rayon());
        const bord = Math.hypot(cx, cy) > 0.7;
        const viser = Math.random() < 0.13;
        let x = dx / d, y = dy / d;
        if (!viser) { x = bord ? cx : x * (d > 420 ? 0.8 : -0.2) - (dy / d) * sens * 0.8; y = bord ? cy : y * (d > 420 ? 0.8 : -0.2) + (dx / d) * sens * 0.8; }
        jeu.surEntree(j, { a: 'joy', x, y });
        if (viser && d < 850) jeu.surEntree(j, { a: 'tir' });
      });
      break;
    }
    case 'curseur':
      boucle(260, () => {
        const h = jeu.hotte; if (!h) return;
        const moi = h.e[j.id];
        // Chaque lutin suit sa propre cible, pour qu'ils ne se collent pas tous au même endroit.
        const visibles = h.objets().filter((q) => q.k !== 'charbon' && q.y > 60 && q.y < 660);
        let o = visibles.find((q) => q.id === moi.but);
        if (!o) { o = visibles[Math.floor(Math.random() * visibles.length)]; moi.but = o && o.id; }
        if (o) jeu.surEntree(j, { a: 'pos', x: (o.x + alea(-45, 45)) / h.L });
      });
      break;
  }
}
module.exports = { reagir, NOMS_LUTINS };
