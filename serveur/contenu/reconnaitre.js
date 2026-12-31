// Reconnaît un titre ou un artiste tapé à la hâte : accents, articles, petites fautes et noms abrégés sont pardonnés.
const net = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toLowerCase().replace(/&/g, ' et ').replace(/\$/g, 's').replace(/!(?=\w)/g, 'i').replace(/[^a-z0-9\u0400-\u04ff\u3040-\u9fff]+/g, ' ').trim();
const ARTICLES = /^(?:(?:le|la|les|l|un|une|the|a|an) )+(?=\S)/;
const nu = (s) => net(s).replace(ARTICLES, '').replace(/ /g, '');
function distance(a, b) {
  let d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const e = [i]; for (let j = 1; j <= b.length; j++) e[j] = Math.min(d[j] + 1, e[j - 1] + 1, d[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); d = e; }
  return d[b.length];
}
const SURNOMS = { 'johnny hallyday': ['johnny'], 'jean jacques goldman': ['jjg'], 'michael jackson': ['mj', 'bambi'], 'the notorious b i g': ['biggie'], 'edith piaf': ['la mome'], 'maitre gims': ['gims'], 'elvis presley': ['elvis'], 'the black eyed peas': ['bep'], 'red hot chili peppers': ['rhcp', 'red hot'] };
const uniques = (l) => [...new Set(l.map(nu).filter(Boolean))];
// Toutes les façons admises d'écrire une réponse.
function formes(texte, genre) {
  const t = String(texte), sans = t.replace(/\s*[([].*?[)\]]/g, ' ').trim(), l = [t, sans];
  if (genre === 'artiste') {
    l.push(...(SURNOMS[net(sans)] || []));
    for (const n of sans.split(/\s*(?:&|,|\/|\+| et | feat\.? | ft\.? | and | x )\s*/i)) {
      const mots = net(n).split(' '); if (nu(n).length >= 3) l.push(n);
      if ((mots.length === 2 || mots.length === 3) && mots.at(-1).length >= 4) l.push(mots.at(-1)); // le nom de famille suffit
    }
  } else for (const m of t.matchAll(/[([](.*?)[)\]]/g)) if (nu(m[1]).length >= 6) l.push(m[1]);
  return uniques(l);
}
function reconnait(essai, texte, genre) {
  const e = nu(essai), brut = net(essai).replace(/ /g, ''); if (!e && !brut) return false;
  return formes(texte, genre).some((f) => {
    if (e === f || brut === f || (f.length > 1 && net(essai).split(' ').includes(f))) return true;
    // Une faute à partir de cinq lettres, deux à partir de neuf, trois à partir de quinze.
    const marge = f.length < 5 ? 0 : f.length < 9 ? 1 : f.length < 15 ? 2 : 3;
    if (Math.abs(e.length - f.length) <= marge && distance(e, f) <= marge) return true;
    // Titre et artiste tapés d'un coup, ou presque tout le titre.
    if (f.length >= 5 && brut.includes(f)) return true;
    return genre !== 'artiste' && e.length >= 6 && e.length >= f.length * 0.6 && f.includes(e);
  });
}
module.exports = { reconnait };
