// Le croquis givré : on dessine sur le téléphone, le dessin apparaît sur la télé, les autres tapent leur réponse.
const { SCENES } = require('../contenu/reserve');
const { orateurs } = require('./defendu');
const net = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\b(le|la|les|l|un|une|des|du|de|d)\b/g, ' ').replace(/\s+/g, ' ').trim();
// Une faute de frappe est pardonnée sur les mots de cinq lettres et plus.
function distance(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let av = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, av + (a[i - 1] === b[j - 1] ? 0 : 1)); av = t; } }
  return d[b.length];
}
const juste = (essai, mot) => { const a = net(essai).replace(/s\b/g, ''), b = net(mot).replace(/s\b/g, ''); return !!a && (a === b || (b.length >= 5 && distance(a, b) <= 1)); };
module.exports = {
  juste,
  nom: 'Le croquis givré', famille: 'decouverte', theme: 'joker', humains: true,
  accroche: 'Dessine sur ton téléphone, les autres devinent',
  regle: 'Un joueur choisit un mot et le dessine du bout du doigt : le croquis apparaît en direct sur la télé. Les autres tapent leur réponse. Plus on trouve vite, plus ça rapporte, au dessinateur aussi.',
  consigne: 'Ni lettres ni chiffres dans le dessin !',
  async jouer(jeu, { nb = 3 } = {}) {
    const artistes = orateurs(jeu, nb);
    for (let n = 0; n < artistes.length; n++) {
      const o = artistes[n]; if (!o.connecte) continue;
      const autres = jeu.joueurs.filter((j) => j !== o);
      const choix = jeu.registre.piocher('dessins', SCENES.dessins, 3, (x) => x);
      let mot = null;
      jeu.surEntree = (j, m) => { if (j === o && m.a === 'rep' && !mot && choix[m.i]) mot = choix[m.i]; };
      jeu.solution = 0;
      jeu.tele('croquis', { titre: 'Le croquis givré', num: n + 1, sur: artistes.length, artiste: o.id, phase: 'choix', essais: [], trouve: [], traits: [] }, 15000);
      autres.forEach((j) => jeu.ecran(j, 'attente', { titre: `${o.nom} prépare ses crayons`, texte: 'Regarde bien la télé.' }));
      jeu.ecran(o, 'vote', { q: 'Que veux-tu dessiner ?', options: choix.map((texte, i) => ({ i, texte })) }, 15000);
      await jeu.attendre(15000, { cond: () => mot || !o.connecte });
      mot = mot || choix[0];
      const duree = 70000, debut = jeu.t, trouve = [], gains = {}, essais = [];
      let traits = [];
      jeu.croquis = { mot }; jeu.solution = mot;
      const lettres = [...mot].map((c) => (/[\p{L}\d]/u.test(c) ? '_' : c)).join('');
      jeu.surEntree = (j, m) => {
        if (j === o) {
          if (m.a === 'trait' && Array.isArray(m.p) && m.p.length <= 80 && traits.length < 2500) {
            const t = { n: m.n | 0, c: Math.max(0, Math.min(5, m.c | 0)), e: Math.max(0, Math.min(2, m.e | 0)), p: m.p.map((v) => Math.max(0, Math.min(1000, Math.round(+v) || 0))) };
            traits.push(t); jeu.scene.data.traits = traits; if (o.ecran) o.ecran.data.traits = traits; jeu.flux(t);
          }
          if (m.a === 'gomme') { traits = m.tout ? [] : traits.filter((t) => t.n !== (traits.at(-1) || {}).n); if (o.ecran) o.ecran.data.traits = traits; jeu.majTele({ traits }); }
          return;
        }
        if (m.a !== 'texte' || trouve.includes(j.id)) return;
        const v = String(m.v || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 30); if (!v) return;
        if (juste(v, mot)) {
          const u = 1 - (jeu.t - debut) / duree;
          trouve.push(j.id);
          gains[j.id] = jeu.gagner(j, 100 + 200 * u); j.stats.bonnes++;
          const p = jeu.gagner(o, 60 + 40 * u); gains[o.id] = (gains[o.id] || 0) + p;
          jeu.fx('bon'); jeu.diffuserJoueurs(); jeu.majTele({ trouve: [...trouve], repondus: [...trouve] });
          jeu.ecran(j, 'attente', { titre: 'Trouvé !', texte: `C’était bien : ${mot}. Chut !` });
        } else {
          essais.push({ j: j.id, t: v }); jeu.majTele({ essais: essais.slice(-7) });
          jeu.envoyer(j.ws, { t: 'essai', ok: false });
          if (j.bot) jeu.ecran(j, 'devine', { indice: lettres }, duree - (jeu.t - debut));
        }
      };
      jeu.majTele({ phase: 'dessin', lettres }, duree);
      jeu.ecran(o, 'dessin', { mot }, duree);
      autres.forEach((j) => jeu.ecran(j, 'devine', { indice: lettres }, duree));
      await jeu.attendre(duree, { cond: () => !o.connecte || autres.filter((j) => j.connecte).every((j) => trouve.includes(j.id)) });
      jeu.surEntree = null; jeu.croquis = null;
      jeu.majTele({ phase: 'revele', mot, gains, traits }, null);
      for (const j of jeu.joueurs) jeu.ecran(j, 'resultat', { ok: (gains[j.id] || 0) > 0, points: gains[j.id] || 0, titre: j === o ? (trouve.length ? 'Bel artiste !' : 'Art incompris') : gains[j.id] ? 'Bien vu !' : 'Pas trouvé', texte: `C’était : ${mot}` });
      await jeu.attendre(6000, { passable: true });
    }
  },
};
