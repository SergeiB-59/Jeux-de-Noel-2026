const { Tirage } = require('../contenu/musique');
const { enLigne } = require('../extraits');
const { partieBuzzer } = require('./buzzer');

module.exports = {
  nom: 'Blind test', famille: 'decouverte', theme: 'musique', internet: true,
  accroche: 'De vraies musiques, buzze en premier',
  regle: 'Tubes, films, séries, jeux vidéo : un extrait démarre, tiré au hasard. Buzze dès que tu le reconnais, puis choisis la bonne réponse.',
  consigne: 'Tends l’oreille, le doigt sur le buzzer.',
  // Rend le nombre de morceaux joués.
  async jouer(jeu, { nb = 5, themes = [], seul = false } = {}) {
    jeu.attente('On choisit la musique…', 'Ça commence dans un instant');
    const tirage = new Tirage(jeu.registre, themes, jeu.config.difficulte);
    const tirer = () => ({ t: Date.now(), promesse: tirage.suivant() });
    // Le morceau suivant se prépare pendant qu'on joue. Les adresses des extraits ne valent qu'un quart d'heure.
    let prochain = tirer(), rates = 0;
    const source = {
      nb,
      async prendre(rate) {
        rates = rate ? rates + 1 : 0;
        for (let essai = 0; essai < 2 && rates < 4; essai++) {
          if (Date.now() - prochain.t > 600000) prochain = tirer();
          const m = await jeu.patienter(prochain.promesse, 15000);
          prochain = tirer();
          if (m) return { qp: { q: m.theme.question || 'Quelle est cette chanson ?', options: m.options, bonne: m.bonne, info: m.info }, scene: { extrait: m.extrait, question: m.theme.question || 'Quelle est cette chanson ?', rayon: m.theme.nom } };
        }
        return null;
      },
    };
    const joues = (await jeu.patienter(enLigne(), 5000)) ? await partieBuzzer(jeu, source, { entete: { titre: 'Blind test', theme: 'musique', mode: 'son' }, dureeEcoute: () => 16000 }) : 0;
    if (joues < nb) jeu.fx('refus', { texte: joues ? 'La musique en ligne ne répond plus. Le blind test s’arrête là.' : 'Pas de musique sans Internet. Vérifie la connexion de ce PC.' });
    // Au milieu d'une soirée, une autre épreuve prend la place : personne ne perd sa manche.
    if (!joues && !seul) await require('./quisuisje').jouer(jeu, { theme: 'joker' });
    return joues;
  },
};
