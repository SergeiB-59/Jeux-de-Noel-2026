const { BLUFFS } = require('../contenu/reserve');
const { melanger } = require('./commun');
const net = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\b(le|la|les|un|une|des|du|de|d|l)\b/g, ' ').replace(/\s+/g, ' ').trim();
module.exports = {
  nom: 'Paroles de fêtard', famille: 'decouverte', theme: 'joker',
  accroche: 'Invente un mensonge, piège les autres',
  regle: 'Une histoire vraie, avec un trou. Invente une réponse crédible pour piéger les autres, puis retrouve la vérité au milieu des mensonges.',
  consigne: 'Mens bien.',
  async jouer(jeu) {
    const qs = jeu.registre.piocher('bluffs', BLUFFS, 2, (b) => b.q);
    for (let n = 0; n < qs.length; n++) {
      const b = qs[n];
      const textes = {};
      const entete = { titre: 'Paroles de fêtard', num: n + 1, sur: qs.length, q: b.q };
      let duree = 50000;
      jeu.solution = b.faux;
      jeu.surEntree = (j, m) => {
        if (m.a !== 'texte' || textes[j.id]) return;
        const s = String(m.v || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
        const c = net(s), v = net(b.r);
        if (!c) return;
        if (c === v || (c.length > 3 && (v.includes(c) || c.includes(v)))) return jeu.envoyer(j.ws, { t: 'erreur', texte: 'Trop proche de la vérité ! Invente autre chose.' });
        textes[j.id] = s;
        jeu.majTele({ repondus: Object.keys(textes) }); jeu.fx('valide', { j: j.id });
        jeu.ecran(j, 'attente', { titre: 'Mensonge enregistré', texte: s });
      };
      jeu.tele('bluff', { ...entete, phase: 'ecriture', repondus: [] }, duree);
      jeu.ecrans('texte', { q: b.q, max: 40 }, duree);
      await jeu.attendreTous(duree, (j) => textes[j.id]);
      // Assemble : la vérité, les mensonges des joueurs (doublons fusionnés), et des leurres pour avoir au moins 4 choix.
      const props = [{ texte: b.r, vrai: true, auteurs: [] }];
      for (const j of jeu.joueurs) {
        if (!textes[j.id]) continue;
        const p = props.find((x) => net(x.texte) === net(textes[j.id]));
        if (p) p.auteurs.push(j.id); else props.push({ texte: textes[j.id], auteurs: [j.id] });
      }
      for (const f of melanger(b.faux)) if (props.length < 4 && !props.some((p) => net(p.texte) === net(f))) props.push({ texte: f, auteurs: [] });
      const liste = melanger(props);
      jeu.solution = liste.findIndex((p) => p.vrai);
      const votes = {};
      duree = 28000;
      jeu.surEntree = (j, m) => {
        const p = liste[m.i];
        if (m.a !== 'rep' || votes[j.id] != null || !p || p.auteurs.includes(j.id)) return;
        votes[j.id] = m.i;
        jeu.majTele({ repondus: Object.keys(votes) }); jeu.fx('valide', { j: j.id });
        jeu.ecran(j, 'attente', { titre: 'Vote enregistré', texte: p.texte });
      };
      jeu.majTele({ phase: 'vote', props: liste.map((p) => p.texte), repondus: [] }, duree);
      jeu.ecrans('vote', (j) => ({ q: b.q, options: liste.map((p, i) => ({ i, texte: p.texte, moi: p.auteurs.includes(j.id) })) }), duree);
      await jeu.attendreTous(duree, (j) => votes[j.id] != null);
      jeu.surEntree = null;
      const gains = {}; const brut = {};
      for (const j of jeu.joueurs) {
        const p = liste[votes[j.id]];
        if (!p) continue;
        if (p.vrai) { brut[j.id] = (brut[j.id] || 0) + 250; j.stats.bonnes++; }
        else for (const a of p.auteurs) { brut[a] = (brut[a] || 0) + 125; jeu.joueur(a).stats.dupes++; }
      }
      for (const j of jeu.joueurs) if (brut[j.id]) gains[j.id] = jeu.gagner(j, brut[j.id]);
      jeu.attente('Qui a menti ?', 'La vérité arrive');
      const revele = liste.map((p, i) => ({ texte: p.texte, vrai: !!p.vrai, auteurs: p.auteurs, votes: Object.keys(votes).filter((k) => votes[k] === i) }));
      const etapes = revele.filter((p) => !p.vrai && p.votes.length).length;
      jeu.majTele({ phase: 'revele', revele, info: b.info, gains }, null);
      await jeu.attendre(2500 + etapes * 2200 + 2500);
      jeu.diffuserJoueurs();
      for (const j of jeu.joueurs) {
        const p = liste[votes[j.id]]; const d = revele.filter((x) => x.auteurs.includes(j.id)).reduce((s, x) => s + x.votes.length, 0);
        jeu.ecran(j, 'resultat', { ok: !!p && !!p.vrai, points: gains[j.id] || 0, titre: p && p.vrai ? 'Tu as flairé la vérité' : 'Tu t’es fait avoir', texte: d ? `Ton mensonge a piégé ${d} joueur${d > 1 ? 's' : ''}.` : '' });
      }
      await jeu.attendre(5500, { passable: true });
    }
  },
};
