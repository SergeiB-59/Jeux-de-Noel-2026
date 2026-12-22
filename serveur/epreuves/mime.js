const { tourDeRole, orateurs } = require('./defendu');
module.exports = {
  nom: 'Le mime givré', famille: 'arcade', theme: 'joker', humains: true,
  accroche: 'Pas un son, tout dans les gestes',
  regle: 'Un joueur se lève et mime un maximum de scènes en une minute, sans parler ni faire de bruit. Les autres crient ce qu’ils voient. Le mime et celui qui trouve marquent des points.',
  consigne: 'La scène à mimer s’affiche sur le téléphone du mime.',
  async jouer(jeu, { nb = 2 } = {}) { await tourDeRole(jeu, { type: 'mime', titre: 'Le mime givré', orateurs: orateurs(jeu, nb) }); },
};
