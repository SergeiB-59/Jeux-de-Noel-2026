// « Douze flocons » : douze cartes cachées, le plus petit total gagne. Trois cartes identiques en colonne disparaissent.
const { melanger, finManche } = require('./commun');
const paquet = () => { const p = []; const n = (v, k) => { for (let i = 0; i < k; i++) p.push(v); }; n(-2, 5); n(-1, 10); n(0, 15); for (let v = 1; v <= 12; v++) n(v, 10); return melanger(p); };

async function manche(jeu, num, sur) {
  const js = jeu.joueurs; let pioche = paquet(); const g = {};
  // Grille de 12 : { v, vu } ou null quand la colonne a disparu. Colonnes : i % 4.
  for (const j of js) g[j.id] = pioche.splice(0, 12).map((v) => ({ v, vu: false }));
  const defausse = [pioche.pop()];
  const total = (id, tout = false) => g[id].reduce((s, c) => s + (c && (tout || c.vu) ? c.v : 0), 0);
  let ordre = [...js], tour = 0, tenue = null, source = null, fini = null, jeton = 0, message = 'Chacun retourne deux cartes';
  let phase = 'depart'; const actuel = () => ordre[tour];
  const vue = (id) => g[id].map((c) => (!c ? 'x' : c.vu ? c.v : null));
  const etat = () => ({ phase, grilles: Object.fromEntries(js.map((j) => [j.id, vue(j.id)])), totaux: Object.fromEntries(js.map((j) => [j.id, total(j.id)])), tour: phase === 'depart' ? null : actuel().id, dessus: defausse[defausse.length - 1], tenue: source === 'pioche' ? tenue : null, message, dernier: fini && fini.id });
  const duree = 40000;
  const montrer = (j) => {
    const aMoi = phase === 'jeu' && j === actuel(), n = g[j.id].filter((c) => c && c.vu).length;
    jeu.ecran(j, 'douze', { grille: vue(j.id), total: total(j.id), dessus: defausse[defausse.length - 1], aMoi, depart: phase === 'depart' ? Math.max(0, 2 - n) : 0, joueur: phase === 'jeu' ? actuel().nom : '', tenue: aMoi ? tenue : null, source: aMoi ? source : null, dernier: !!fini }, aMoi || phase === 'depart' ? duree : null);
  };
  const tout = () => js.forEach(montrer);
  const colonnes = (j) => { for (let c = 0; c < 4; c++) { const k = [c, c + 4, c + 8], l = k.map((i) => g[j.id][i]); if (l.every((x) => x && x.vu) && l[0].v === l[1].v && l[1].v === l[2].v) { defausse.push(l[0].v); k.forEach((i) => { g[j.id][i] = null; }); message = `${j.nom} fait disparaître une colonne !`; jeu.fx('attrape', { k: 'etoile' }); } } };
  const finTour = (j) => {
    tenue = source = null; colonnes(j);
    if (!fini && g[j.id].every((c) => !c || c.vu)) { fini = j; message = `${j.nom} a tout retourné : dernier tour !`; jeu.fx('gong'); }
    tour = (tour + 1) % ordre.length; jeton++;
  };
  jeu.surEntree = (j, m) => {
    const i = Math.floor(m.i), c = g[j.id][i];
    if (phase === 'depart') {
      if (m.a === 'case' && c && !c.vu && g[j.id].filter((x) => x.vu).length < 2) { c.vu = true; jeu.fx('carte'); jeu.majTele(etat()); montrer(j); }
      return;
    }
    if (phase !== 'jeu' || j !== actuel()) return;
    message = '';
    if (m.a === 'prendre' && tenue == null) {
      if (m.s === 'defausse') { tenue = defausse.pop(); source = 'defausse'; }
      else { if (!pioche.length) { const t = defausse.pop(); pioche = melanger(defausse.splice(0)); defausse.push(t); } tenue = pioche.pop(); source = 'pioche'; }
      if (!defausse.length) defausse.push(pioche.pop());
      jeu.fx('carte'); jeu.majTele(etat()); montrer(j);
    } else if (m.a === 'jeter' && tenue != null && source === 'pioche') { defausse.push(tenue); tenue = null; source = 'retourne'; jeu.fx('carte'); jeu.majTele(etat()); montrer(j); }
    else if (m.a === 'case' && c) {
      if (source === 'retourne') { if (c.vu) return; c.vu = true; jeu.fx('carte'); finTour(j); }
      else if (tenue != null) { defausse.push(c.v); g[j.id][i] = { v: tenue, vu: true }; jeu.fx('carte'); finTour(j); }
    }
  };
  const auto = (j) => {
    const l = g[j.id], cachees = l.map((c, i) => (c && !c.vu ? i : -1)).filter((i) => i >= 0);
    if (phase === 'depart') { while (l.filter((c) => c.vu).length < 2) jeu.surEntree(j, { a: 'case', i: melanger(l.map((c, i) => (c.vu ? -1 : i)).filter((i) => i >= 0))[0] }); return; }
    const pire = l.map((c, i) => [c && c.vu ? c.v : -9, i]).sort((a, b) => b[0] - a[0])[0];
    if (tenue == null && source !== 'retourne') jeu.surEntree(j, { a: 'prendre', s: defausse[defausse.length - 1] <= 3 ? 'defausse' : 'pioche' });
    if (source === 'retourne') { jeu.surEntree(j, { a: 'case', i: cachees[0] }); return; }
    if (tenue <= 4 || source === 'defausse' || tenue < pire[0] - 2) jeu.surEntree(j, { a: 'case', i: pire[0] > Math.max(5, tenue) || !cachees.length ? pire[1] : cachees[0] });
    else if (cachees.length) { jeu.surEntree(j, { a: 'jeter' }); jeu.surEntree(j, { a: 'case', i: cachees[0] }); }
    else jeu.surEntree(j, { a: 'case', i: pire[1] });
  };
  jeu.cartes = { lutin: (j) => {
    if (j.programme || (phase === 'jeu' && j !== actuel()) || phase === 'fini') return; j.programme = true;
    jeu.plusTard(1200 + Math.random() * 1800, () => { j.programme = false; if (jeu.cartes && jeu.surEntree && (phase === 'depart' || (phase === 'jeu' && j === actuel()))) auto(j); });
  } };
  jeu.tele('douze', { titre: 'Douze flocons', num, sur, ...etat() }, duree); tout();
  const pret = (j) => g[j.id].filter((c) => c.vu).length >= 2;
  await jeu.attendreTous(duree, pret);
  js.forEach((j) => { if (!pret(j)) auto(j); });
  // Commence celui dont les deux cartes visibles sont les plus fortes.
  const premier = [...js].sort((a, b) => total(b.id) - total(a.id))[0]; tour = ordre.indexOf(premier);
  phase = 'jeu'; message = `${premier.nom} commence`;
  let tours = 0;
  while (tours++ < 600 && !(fini && actuel() === fini)) {
    const t = jeton, j = actuel();
    jeu.majTele(etat(), duree); tout();
    await jeu.attendre(duree, { cond: () => jeton !== t || !j.connecte });
    if (jeton === t && !j.connecte) await jeu.attendre(1500, { cond: () => j.connecte });
    if (jeton === t) auto(j);
  }
  jeu.surEntree = null; jeu.cartes = null; js.forEach((j) => { j.programme = false; });
  js.forEach((j) => { g[j.id].forEach((c) => { if (c) c.vu = true; }); colonnes(j); });
  const pts = Object.fromEntries(js.map((j) => [j.id, total(j.id, true)]));
  // Celui qui a terminé double ses points s'il n'a pas strictement le plus petit total.
  let puni = false;
  if (fini && pts[fini.id] > 0 && js.some((j) => j !== fini && pts[j.id] <= pts[fini.id])) { pts[fini.id] *= 2; puni = true; }
  const cl = [...js].sort((a, b) => pts[a.id] - pts[b.id]);
  message = 'On retourne tout !'; jeu.majTele({ ...etat(), tour: null, totaux: pts }, null); jeu.attente('On retourne tout !', 'Le plus petit total gagne');
  await jeu.attendre(5000);
  await finManche(jeu, cl, { titre: `${cl[0].nom} a le plus petit total !`, detail: (j) => `Total ${pts[j.id]}${puni && j === fini ? ' (doublé)' : ''}` });
}
module.exports = { manche };
