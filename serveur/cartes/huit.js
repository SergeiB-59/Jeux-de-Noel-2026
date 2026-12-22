// « Dernière carte » : on se débarrasse de sa main en suivant la couleur ou le symbole.
const { melanger, finManche } = require('./commun');
const COULEURS = 4;
function paquet() {
  const p = []; let id = 0; const c = (o) => p.push({ id: id++, ...o });
  for (let k = 0; k < COULEURS; k++) {
    c({ c: k, v: '0' });
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'passe', 'retour', '+2']) { c({ c: k, v }); c({ c: k, v }); }
  }
  for (let i = 0; i < 4; i++) { c({ c: null, v: 'joker' }); c({ c: null, v: '+4' }); }
  return melanger(p);
}
const valeur = (c) => (c.c == null ? 50 : /^\d$/.test(c.v) ? Number(c.v) : 20);
const jouable = (c, dessus, couleur) => c.c == null || c.c === couleur || c.v === dessus.v;

async function manche(jeu, num, sur) {
  const ordre = melanger(jeu.joueurs);
  let pioche = paquet(); const main = {};
  for (const j of ordre) main[j.id] = pioche.splice(0, 7);
  let i0 = pioche.findIndex((c) => /^\d$/.test(c.v)); const defausse = pioche.splice(i0, 1);
  let couleur = defausse[0].c, tour = 0, sens = 1, tirees = null, gagnant = null, message = '', exposes = null, jeton = 0, annonces = new Set();
  const dessus = () => defausse[defausse.length - 1];
  const actuel = () => ordre[tour];
  const tirer = (j, n) => {
    const l = [];
    for (let k = 0; k < n; k++) {
      if (!pioche.length) { const t = defausse.pop(); pioche = melanger(defausse.splice(0).map((c) => (c.v === 'joker' || c.v === '+4' ? { ...c, c: null } : c))); defausse.push(t); }
      if (pioche.length) l.push(pioche.pop());
    }
    main[j.id].push(...l); annonces.delete(j.id); return l;
  };
  const avancer = (n = 1) => { const N = ordre.length; tour = (((tour + sens * n) % N) + N) % N; };
  const duree = 35000;
  const etat = () => ({ ordre: ordre.map((j) => j.id), nb: Object.fromEntries(ordre.map((j) => [j.id, main[j.id].length])), dessus: dessus(), couleur, tour: actuel().id, sens, message, annonces: [...annonces], expose: exposes });
  const montrer = (j) => {
    const aMoi = j === actuel(); const m = main[j.id];
    jeu.ecran(j, 'huit', {
      main: [...m].sort((a, b) => (a.c ?? 9) - (b.c ?? 9) || a.v.localeCompare(b.v)).map((c) => ({ ...c, ok: aMoi && jouable(c, dessus(), couleur) && (!tirees || tirees.id === c.id) })),
      dessus: dessus(), couleur, aMoi, tireur: actuel().nom, tiree: aMoi && !!tirees, annoncer: m.length <= 2 && !annonces.has(j.id) && (m.length === 1 || aMoi), contre: exposes && exposes !== j.id ? jeu.joueur(exposes).nom : null,
    }, aMoi ? duree : null);
  };
  const tout = () => ordre.forEach(montrer);

  jeu.tele('huit', { titre: 'Dernière carte', num, sur, phase: 'jeu', ...etat() }, null);
  const poser = (j, id, choix) => {
    const m = main[j.id], k = m.findIndex((c) => c.id === id); if (k < 0) return false;
    const c = m[k]; if (!jouable(c, dessus(), couleur) || (tirees && tirees.id !== c.id)) return false;
    if (c.c == null && !(choix >= 0 && choix < COULEURS)) return false;
    m.splice(k, 1); defausse.push(c); couleur = c.c == null ? Math.floor(choix) : c.c; exposes = null; message = '';
    jeu.fx('carte', { j: j.id });
    if (!m.length) { gagnant = j; return true; }
    if (m.length === 1 && !annonces.has(j.id)) exposes = j.id;
    if (c.v === 'retour' && ordre.length > 2) { sens = -sens; message = 'Changement de sens !'; avancer(); }
    else if (c.v === 'passe' || c.v === 'retour') { avancer(); message = `${actuel().nom} passe son tour`; avancer(); }
    else if (c.v === '+2' || c.v === '+4') { avancer(); const n = Number(c.v.slice(1)); tirer(actuel(), n); message = `${actuel().nom} pioche ${n} cartes !`; jeu.vibrer(actuel(), [150, 60, 150]); jeu.fx('mort', {}); avancer(); }
    else avancer();
    tirees = null; return true;
  };
  jeu.surEntree = (j, m) => {
    if (gagnant) return;
    if (m.a === 'annonce' && main[j.id].length <= 2 && !annonces.has(j.id)) {
      annonces.add(j.id); if (exposes === j.id) exposes = null; message = `${j.nom} : dernière carte !`; jeu.fx('arrivee', {}); jeu.majTele(etat()); tout(); return;
    }
    if (m.a === 'contre' && exposes && exposes !== j.id) {
      const v = jeu.joueur(exposes); exposes = null; tirer(v, 2); message = `${j.nom} surprend ${v.nom} : 2 cartes de plus !`; jeu.vibrer(v, 300); jeu.fx('vu', {}); jeu.majTele(etat()); tout(); return;
    }
    if (j !== actuel()) return;
    if (m.a === 'carte' && poser(j, m.id, m.c)) jeton++;
    else if (m.a === 'pioche' && !tirees) {
      const [c] = tirer(j, 1); jeu.fx('carte', {});
      if (c && jouable(c, dessus(), couleur)) { tirees = c; montrer(j); jeu.majTele(etat()); } else { exposes = null; message = `${j.nom} pioche`; avancer(); jeton++; }
    } else if (m.a === 'garder' && tirees) { tirees = null; exposes = null; message = `${j.nom} pioche`; avancer(); jeton++; }
  };
  // Coup de l'ordinateur, aussi utilisé quand un joueur laisse filer son temps ou s'est déconnecté.
  const auto = (j) => {
    const m = main[j.id].filter((c) => jouable(c, dessus(), couleur) && (!tirees || c.id === tirees.id)).sort((a, b) => (a.c == null) - (b.c == null) || valeur(b) - valeur(a));
    if (!m.length) { jeu.surEntree(j, { a: tirees ? 'garder' : 'pioche' }); if (tirees && j === actuel()) auto(j); return; }
    const n = [0, 0, 0, 0]; for (const c of main[j.id]) if (c.c != null) n[c.c]++;
    jeu.surEntree(j, { a: 'carte', id: m[0].id, c: n.indexOf(Math.max(...n)) });
  };
  jeu.cartes = { lutin: (j, faire) => {
    if (gagnant) return; const t = jeton;
    if (j === actuel() && !j.programme) {
      j.programme = true;
      jeu.plusTard(1500 + Math.random() * 1800, () => { j.programme = false; if (gagnant || !jeu.cartes || j !== actuel()) return; if (main[j.id].length === 2 && Math.random() < 0.75) jeu.surEntree(j, { a: 'annonce' }); auto(j); });
    }
    if (exposes && exposes !== j.id && Math.random() < 0.12) { const v = exposes; jeu.plusTard(1300 + Math.random() * 1500, () => { if (t === jeton && exposes === v) jeu.surEntree(j, { a: 'contre' }); }); }
  } };
  let tours = 0;
  while (!gagnant && tours++ < 400) {
    const t = jeton, j = actuel();
    jeu.majTele(etat(), duree); tout();
    await jeu.attendre(duree, { cond: () => jeton !== t || gagnant || !j.connecte });
    if (jeton === t && !gagnant) { if (!j.connecte) await jeu.attendre(1500, { cond: () => j.connecte }); if (jeton === t && !j.connecte || jeton === t && jeu.t) auto(j); }
  }
  jeu.surEntree = null; jeu.cartes = null; ordre.forEach((j) => { j.programme = false; });
  const pts = (j) => main[j.id].reduce((s, c) => s + valeur(c), 0);
  const cl = [...ordre].sort((a, b) => (b === gagnant) - (a === gagnant) || pts(a) - pts(b));
  jeu.majTele(etat(), null);
  await jeu.attendre(900);
  await finManche(jeu, cl, { titre: `${cl[0].nom} pose sa dernière carte !`, detail: (j) => (j === gagnant ? 'Main vide' : `${main[j.id].length} carte${main[j.id].length > 1 ? 's' : ''} en main, valeur ${pts(j)}`) });
}
module.exports = { manche, paquet, jouable };
