// Thèmes du blind test. Les genres, les artistes et le palmarès sont tirés au hasard en direct dans le
// catalogue en ligne ; les films, séries, jeux vidéo, etc. viennent de listes vérifiées une par une.
const fs = require('fs'), path = require('path');
const { CHANSONS, melanger, hasard } = require('./reserve');
const { nettoyer, cleTitre, ECARTE, GROSSIER, NOEL } = require('./titres');
const { piste, succes, palmares } = require('../extraits');

const blocs = (fichier) => {
  const r = [];
  for (const l of fs.readFileSync(path.join(__dirname, 'tables', fichier), 'utf8').split(/\r?\n/)) {
    if (!l || l.startsWith('//')) continue;
    if (l.startsWith('# ')) r.push({ tete: l.slice(2).split('|'), lignes: [] }); else r.at(-1).lignes.push(l.split('|'));
  }
  return r;
};
const THEMES = [];
const EPOQUES = [['a50', 'Années 50 et 60', 0, 1969], ['a70', 'Années 70', 1970, 1979], ['a80', 'Années 80', 1980, 1989], ['a90', 'Années 90', 1990, 1999], ['a00', 'Années 2000', 2000, 2009], ['a10', 'Années 2010', 2010, 2019], ['a20', 'Années 2020', 2020, 2100]];
const titreChanson = (c) => c[1].replace(/\s*\(«.*?»\)/, '');
const chanson = (c) => ({ reponse: `${titreChanson(c)}, ${c[2]}`, titre: titreChanson(c), artiste: c[2], id: c[5], langue: c[3] });

THEMES.push({ id: 'palmares', famille: 'Époques', nom: 'Le top du moment', type: 'palmares' });
for (const [id, nom, de, a] of EPOQUES) THEMES.push({ id, famille: 'Époques', nom, type: 'liste', titres: CHANSONS.filter((c) => c[4] >= de && c[4] <= a).map(chanson) });
const parNom = new Map();
for (const { tete: [id, nom], lignes } of blocs('artistes.txt')) {
  const artistes = lignes.map(([n, num, nb, ...ex]) => ({ nom: n, id: +num, nb: +nb, exemples: ex.filter((x) => !NOEL.test(x) && !GROSSIER.test(x)) }));
  artistes.forEach((a) => parNom.set(a.nom, a));
  const epoque = THEMES.find((t) => t.id === id);
  if (epoque) epoque.artistes = artistes; else THEMES.push({ id, famille: 'Genres', nom, type: 'artistes', artistes });
}
for (const { tete: [id, famille, nom, question], lignes } of blocs('musique.txt')) {
  THEMES.push({ id, famille, nom, type: 'liste', question, titres: lignes.map(([reponse, titre, artiste, num]) => ({ reponse, titre, artiste, id: +num })) });
}
const VEDETTES = 'Johnny Hallyday;Jean-Jacques Goldman;Céline Dion;Francis Cabrel;Michel Sardou;Mylène Farmer;Renaud;Claude François;Dalida;Indochine;Stromae;Jacques Brel;Charles Aznavour;Édith Piaf;Georges Brassens;Serge Gainsbourg;Angèle;Soprano;Orelsan;Gims;Jul;Queen;The Beatles;Michael Jackson;Madonna;ABBA;Elton John;U2;Coldplay;The Rolling Stones;AC/DC;Daft Punk;David Guetta;Beyoncé;Rihanna;Taylor Swift;Lady Gaga;Bruno Mars;Ed Sheeran;Eminem;Bob Marley & The Wailers;Elvis Presley'.split(';');
for (const n of VEDETTES) { const a = parNom.get(n); THEMES.push({ id: 'art-' + a.id, famille: 'Un seul artiste', nom: n, type: 'vedette', artiste: a, question: `Quel est ce titre de ${n} ?` }); }

const parId = new Map(THEMES.map((t) => [t.id, t]));
const existe = (id) => parId.has(id);
// Tout mélangé : chaque famille a sa part, pour passer d'un tube à un générique ou à un air classique.
const PARTS = [['Genres', 34], ['Époques', 20], ['Films et dessins animés', 15], ['Séries et télé', 9], ['Fêtes et ambiances', 13], ['Scène et classique', 4], ['Jeux vidéo', 3], ['Sport', 2]];
function auSort() {
  let x = Math.random() * PARTS.reduce((s, p) => s + p[1], 0);
  const [famille] = PARTS.find((p) => (x -= p[1]) < 0) || PARTS[0];
  return hasard(THEMES.filter((t) => t.famille === famille));
}

// Une partie de blind test : donne les morceaux un par un, sans jamais redonner le même.
class Tirage {
  constructor(registre, ids, difficulte = 'melange') {
    this.registre = registre; this.difficulte = difficulte;
    this.themes = (ids || []).map((id) => parId.get(id)).filter(Boolean);
    this.pile = []; this.pris = new Set(); this.artistes = new Set(); this.cache = new Map();
  }
  theme() {
    if (!this.themes.length) return auSort();
    if (!this.pile.length) this.pile = melanger(this.themes);
    return this.pile.pop();
  }
  // Rend { theme, titre, artiste, extrait, options, bonne, info } ou null si rien ne répond.
  async suivant() {
    for (let essai = 0; essai < 5; essai++) {
      const t = this.theme();
      try { const m = await this.dans(t); if (m) return { theme: t, ...m }; } catch {}
    }
    return null;
  }
  async dans(t) {
    if (t.type === 'liste' && (!t.artistes || Math.random() < 0.5)) return this.liste(t);
    if (t.type === 'liste' || t.type === 'artistes') return this.artiste(t);
    if (!this.cache.has(t.id)) this.cache.set(t.id, t.type === 'palmares' ? await palmares() : await succes(t.artiste.id, 100));
    return this.choisir(t, this.cache.get(t.id), t.type === 'vedette' ? { facile: 12, melange: 20, corse: 60 }[this.difficulte] : 100);
  }
  // Nouveaux morceaux d'abord ; s'il n'y en a plus, on reprend ceux des soirées précédentes.
  neufs(l, cle) {
    const vus = this.registre.vus('musique'), libres = l.filter((x) => !this.pris.has(cle(x)));
    const jamais = libres.filter((x) => !vus.has(cle(x)));
    return jamais.length ? jamais : libres;
  }
  noter(cle) { this.pris.add(cle); this.registre.noterUneFois('musique', cle); }
  async liste(t) {
    const cle = (m) => cleTitre(m.titre) + '|' + cleTitre(m.artiste).slice(0, 12), l = this.neufs(t.titres, cle);
    if (!l.length) return null;
    const m = hasard(l); this.pris.add(cle(m));
    const extrait = await piste(m);
    if (!extrait) return null;
    this.noter(cle(m));
    const memes = t.titres.filter((x) => x.langue && x.langue === m.langue), reponses = (x) => melanger([...new Set(x.map((y) => y.reponse))].filter((r) => r !== m.reponse));
    return this.question(m.reponse, [...reponses(memes), ...reponses(t.titres)], extrait, t.question && t.id !== 'hymnes' && m.titre.length < 60 ? `${m.titre}, ${m.artiste}` : '');
  }
  async artiste(t) {
    let l = t.artistes.filter((a) => !this.artistes.has(a.id));
    if (!l.length) { t.artistes.forEach((a) => this.artistes.delete(a.id)); l = t.artistes; }
    const a = hasard(l); this.artistes.add(a.id);
    return this.choisir(t, await succes(a.id), Math.max(3, Math.round(a.nb * { facile: 0.5, melange: 1, corse: 2 }[this.difficulte])), a);
  }
  choisir(t, morceaux, profondeur, artiste) {
    const vedette = t.type === 'vedette', rap = /^rap/.test(t.id), l = new Map();
    for (const m of morceaux) {
      if (ECARTE.test(m.titre) || GROSSIER.test(m.titre) || (NOEL.test(m.titre) && t.type !== 'palmares') || (m.cru && !rap && !vedette)) continue;
      const titre = nettoyer(m.titre), k = cleTitre(titre);
      if (k && !l.has(k)) l.set(k, { ...m, titre, artiste: (artiste || t.artiste || { nom: m.artiste }).nom });
    }
    const tous = [...l.values()], cle = (m) => cleTitre(m.titre) + '|' + cleTitre(m.artiste).slice(0, 12), libres = this.neufs(tous.slice(0, profondeur), cle);
    if (!libres.length) return null;
    const m = hasard(libres); this.noter(cle(m));
    const nom = (x) => (vedette ? x.titre : `${x.titre}, ${x.artiste}`), autres = melanger(tous.filter((x) => x !== m)).map(nom);
    let leurres = autres;
    if (t.artistes) {
      const voisins = melanger(t.artistes.filter((a) => a !== artiste && a.exemples.length)).map((a) => `${hasard(a.exemples)}, ${a.nom}`);
      // Un piège du même artiste, sauf en facile.
      leurres = [...(this.difficulte === 'corse' || (this.difficulte === 'melange' && Math.random() < 0.4) ? autres.slice(0, 1) : []), ...voisins];
    }
    return this.question(nom(m), leurres, m.extrait, '');
  }
  question(juste, leurres, extrait, info) {
    const faux = [...new Set(leurres)].filter((x) => cleTitre(x) !== cleTitre(juste)).slice(0, 3);
    if (faux.length < 3) return null;
    const options = melanger([juste, ...faux]);
    return { extrait, options, bonne: options.indexOf(juste), info };
  }
}
module.exports = { THEMES, existe, Tirage, compter: () => THEMES.length };
