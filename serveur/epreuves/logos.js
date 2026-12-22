const { LOGOS } = require('../contenu/logos');
const { melanger } = require('./commun');
const { partieBuzzer } = require('./buzzer');
module.exports = {
  nom: 'Logo mystère', famille: 'decouverte', theme: 'joker',
  accroche: 'Un logo apparaît peu à peu, buzze !',
  regle: 'Un logo célèbre se dévoile petit à petit. Buzze dès que tu le reconnais. Plus tu attends, moins ça rapporte.',
  consigne: 'L’œil sur la télé, le doigt sur le buzzer.',
  async jouer(jeu, { nb = 4 } = {}) {
    const ls = jeu.registre.piocher('logos', LOGOS, nb, (l) => l[0]);
    const manches = ls.map(([id, nom, fam], i) => {
      const autres = LOGOS.filter((l) => l[0] !== id);
      const leurres = [...melanger(autres.filter((l) => l[2] === fam)), ...melanger(autres.filter((l) => l[2] !== fam))].slice(0, 3).map((l) => l[1]);
      const options = melanger([nom, ...leurres]);
      return { qp: { q: 'Quelle est cette marque ?', options, bonne: options.indexOf(nom), info: '' }, scene: { logo: id, effet: ['zoom', 'tuiles', 'tourne'][i % 3], graine: Math.floor(Math.random() * 1e6) } };
    });
    await partieBuzzer(jeu, manches, { entete: { titre: 'Logo mystère', theme: 'joker', mode: 'logo' }, dureeEcoute: () => 15000 });
  },
};
