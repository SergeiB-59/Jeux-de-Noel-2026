// La réserve de contenus : lit tous les fichiers de questions, y ajoute les thèmes personnels,
// et tire au hasard en évitant ce qui a déjà été vu lors des parties précédentes.
const fs = require('fs');
const path = require('path');
const { THEMES } = require('./themes');
const ANCIENNES = require('./questions').QUESTIONS;
const ANCIENNES_EST = require('./estimations').ESTIMATIONS;
const ANCIENS_BLUFFS = require('./bluffs').BLUFFS;

const hasard = (t) => t[Math.floor(Math.random() * t.length)];
const melanger = (t) => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lignes = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.split('|').map((x) => x.trim()));

// Une question : { id, niv: 1 facile | 2 moyen | 3 difficile, serie?, faire() → [énoncé, bonne, [3 fausses], anecdote] }
const QUESTIONS = Object.fromEntries(THEMES.map((t) => [t.id, []]));
const fixe = (q, niv) => ({ id: q[0] + '|' + q[1], niv, faire: () => q });
for (const t of THEMES) {
  for (const q of ANCIENNES[t.id] || []) QUESTIONS[t.id].push(fixe(q, ['noel', 'gourmandises', 'enfance', 'sport'].includes(t.id) ? 1 : 2));
  for (const [niv, q, b, f1, f2, f3, info] of lignes(`questions/${t.id}.txt`)) QUESTIONS[t.id].push(fixe([q, b, [f1, f2, f3], info || ''], +niv));
}

// Tables : chaque ligne donne une question dont les leurres viennent de lignes voisines.
const maj = (s) => s[0].toUpperCase() + s.slice(1);
const autres = (table, ligne, col, groupe) => {
  const vals = (l) => [...new Set(l.map((x) => x[col]).filter((v) => v !== ligne[col]))];
  const pris = melanger(vals(table.filter((x) => groupe == null || x[groupe] === ligne[groupe]))).slice(0, 3);
  return [...pris, ...melanger(vals(table).filter((v) => !pris.includes(v)))].slice(0, 3);
};
function serie(theme, nom, table, cle, faire) {
  // Si une question écrite à la main porte déjà sur la même œuvre, on ne la pose pas deux fois.
  const deja = QUESTIONS[theme].filter((q) => !q.serie).map((q) => q.id);
  for (const l of table) if (!deja.some((q) => q.includes(`« ${l[cle]} »`))) QUESTIONS[theme].push({ id: `${nom}:${l[cle]}`, niv: +l[0], serie: nom, faire: () => faire(l) });
}
const de = (p) => (p.startsWith('le ') ? 'du ' + p.slice(3) : p.startsWith('les ') ? 'des ' + p.slice(4) : /^(la |l’)/.test(p) ? 'de ' + p : /^[AEIOUYHÉ]/.test(p) ? 'd’' + p : 'de ' + p);
const CAPITALES = lignes('tables/capitales.txt'), PREFECTURES = lignes('tables/prefectures.txt'), FILMS = lignes('tables/films.txt');
const AUTEURS = lignes('tables/auteurs.txt'), SYMBOLES = lignes('tables/symboles.txt'), CHANSONS = lignes('tables/chansons.txt');
serie('voyages', 'capitale', CAPITALES, 1, (l) => (Math.random() < 0.6
  ? [`Quelle est la capitale ${de(l[1])} ?`, l[2], autres(CAPITALES, l, 2, 3), '']
  : [`Quel pays a pour capitale ${l[2]} ?`, maj(l[1]), autres(CAPITALES, l, 1, 3).map(maj), '']));
serie('france', 'prefecture', PREFECTURES, 2, (l) => (Math.random() < 0.7
  ? [`Quelle est la préfecture ${l[1]} ?`, l[2], autres(PREFECTURES, l, 2), `C’est le département ${l[3]}.`]
  : [`Quel numéro porte le département ${l[1]} ?`, l[3], autres(PREFECTURES, l, 3), `Sa préfecture est ${l[2]}.`]));
serie('ecrans', 'film', FILMS, 1, (l) => [`Qui a réalisé « ${l[1]} » ?`, l[2], autres(FILMS, l, 2, 3), '']);
serie('livres', 'auteur', AUTEURS, 1, (l) => [`Qui a écrit « ${l[1]} » ?`, l[2], autres(AUTEURS, l, 2, 3), '']);
serie('savoirs', 'symbole', SYMBOLES, 1, (l) => (Math.random() < 0.6
  ? [`Quel est le symbole chimique ${de(l[1])} ?`, l[2], autres(SYMBOLES, l, 2), '']
  : [`Quel élément chimique a pour symbole ${l[2]} ?`, maj(l[1]), autres(SYMBOLES, l, 1).map(maj), '']));
serie('musique', 'chanson', CHANSONS, 1, (l) => [`Qui chante « ${l[1]} » ?`, l[2], autres(CHANSONS, l, 2, 3), '']);

const ESTIMATIONS = Object.fromEntries(THEMES.map((t) => [t.id, [...(ANCIENNES_EST[t.id] || [])]]));
for (const [t, q, n, u, info] of lignes('estimations.txt')) ESTIMATIONS[t].push([q, Number(n), u || '', info || '']);
const BLUFFS = [...ANCIENS_BLUFFS, ...lignes('bluffs-plus.txt').map(([q, r, f, info]) => ({ q, r, faux: f.split(';'), info }))];
const PERSONNAGES = lignes('personnages.txt').map(([, nom, genre, ...indices]) => ({ nom, genre, indices }));
const MOTS = lignes('mots.txt').map(([niv, mot, ...interdits]) => ({ niv: +niv, mot, interdits }));
const PIEGES = lignes('pieges.txt').map(([titre, bons, faux]) => ({ titre, bons: bons.split(';'), faux: faux.split(';') }));
const SCENES = { mimes: lignes('mimes.txt').map((l) => l[0]), dessins: lignes('dessins.txt').map((l) => l[0]), tribunal: lignes('tribunal.txt').map((l) => l[0]) };

// ───── Thèmes personnels ─────
let perso = { themes: [], ajouts: {} };
const themes = () => [...THEMES, ...perso.themes.filter((t) => (perso.ajouts[t.id] || []).length >= 4)];
// Ceux que le hasard peut choisir en ce moment.
const themesDeSaison = () => themes().filter((t) => !t.horsSaison);
function chargerPerso(p) { perso = { themes: p.themes || [], ajouts: p.ajouts || {} }; }
const questions = (t) => [...(QUESTIONS[t] || []), ...(perso.ajouts[t] || []).map((p) => ({ id: p.q + '|' + p.b, niv: p.niv || 2, perso: true, faire: () => [p.q, p.b, p.f, p.info || ''] }))];
const estimations = (t) => (ESTIMATIONS[t] && ESTIMATIONS[t].length ? ESTIMATIONS[t] : Object.values(ESTIMATIONS).flat());

// ───── Tirage ─────
const NIVEAUX = { facile: [1, 1, 2, 1, 2], melange: [1, 2, 2, 3, 2], corse: [2, 3, 2, 3, 3] };
// Niveaux d'une manche de n questions, toujours de la plus facile à la plus dure.
function echelle(difficulte, n) {
  const base = NIVEAUX[difficulte] || NIVEAUX.melange;
  return Array.from({ length: n }, (_, i) => base[(i + Math.floor(Math.random() * base.length)) % base.length]).sort();
}
// Tire n questions d'un thème. On épuise tout ce qui n'a jamais été vu, tous niveaux confondus,
// avant de revoir une question ; une même série (capitales, préfectures…) ne sort qu'une fois par manche.
function tirer(registre, theme, n, niveaux) {
  const tout = questions(theme), tas = 'q-' + theme;
  let vus = registre.vus(tas);
  // Les parties jouées avec les premières versions notaient seulement l'énoncé.
  const vue = (e) => vus.has(e.id) || vus.has(e.id.split('|')[0]);
  const pris = [], series = new Set();
  for (let i = 0; i < n; i++) {
    let reste = tout.filter((e) => !pris.includes(e) && !vue(e));
    if (!reste.length) { registre.oublier(tas); vus = new Set(); reste = tout.filter((e) => !pris.includes(e)); }
    if (!reste.length) break;
    const voulu = niveaux ? niveaux[i % niveaux.length] : hasard([1, 2, 2, 3]);
    const ecart = Math.min(...reste.map((e) => Math.abs(e.niv - voulu)));
    let choix = reste.filter((e) => Math.abs(e.niv - voulu) === ecart);
    // Une série compte pour quelques billets seulement, sinon les capitales écraseraient tout le reste.
    const seules = choix.filter((e) => !e.serie), enSerie = choix.filter((e) => e.serie && !series.has(e.serie));
    if (seules.length && enSerie.length) choix = Math.random() < 0.2 ? enSerie : seules;
    else choix = seules.length ? seules : enSerie.length ? enSerie : choix;
    const e = hasard(choix);
    pris.push(e); if (e.serie) series.add(e.serie);
    registre.noter(tas, e.id);
  }
  registre.sauver();
  return pris.map((e) => Object.assign([...e.faire()], { niv: e.niv, perso: !!e.perso }));
}
const compter = () => ({
  questions: THEMES.reduce((s, t) => s + QUESTIONS[t.id].length, 0), estimations: Object.values(ESTIMATIONS).flat().length,
  autres: BLUFFS.length + PERSONNAGES.length + MOTS.length + PIEGES.length + SCENES.mimes.length + SCENES.dessins.length + SCENES.tribunal.length,
});
module.exports = { THEMES, QUESTIONS, themes, themesDeSaison, questions, estimations, chargerPerso, perso: () => perso, tirer, echelle, compter, melanger, hasard, BLUFFS, PERSONNAGES, MOTS, PIEGES, CHANSONS, SCENES };
