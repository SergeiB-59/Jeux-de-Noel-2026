// Moteur de la soirée : joueurs, horloge du jeu, enchaînement des manches.
const crypto = require('crypto');
const { Registre } = require('./classement');
const { reagir, NOMS_LUTINS } = require('./lutins');
const EPREUVES = require('./epreuves');
const FINALE = require('./epreuves/finale');
const RESERVE = require('./contenu/reserve');
const { melanger, hasard: auHasard } = RESERVE;
const { Photos, base, image } = require('./photos');
const ASCENSION = require('./epreuves/ascension');

const AVATARS = ['lutin', 'renne', 'bonhomme', 'pingouin', 'ours', 'biscuit', 'soldat', 'renard'];
const HUIT = require('./cartes/huit');
const DOUZE = require('./cartes/douze');
const ENQUETE = require('./enquete/partie');
const MUSIQUE = require('./contenu/musique');
const { enLigne } = require('./extraits');
// Modes de jeu proposés au salon. nb : quantité selon la durée choisie.
const MODES = {
  enquete: { nom: 'Meurtre à minuit', accroche: 'Une affaire, deux coupables qui s’ignorent, 2 à 4 joueurs et l’IA', icone: 'enquete', temps: ['5 tours', '7 tours', '9 tours'], nb: { courte: 5, normale: 7, grande: 9 }, regle: 'Trouvez qui a frappé, avec quelle arme et dans quelle pièce. Déplacez-vous, interrogez la table, fouillez, puis accusez. Mais attention : un coupable se cache peut-être sur votre propre téléphone.' },
  soiree: { nom: 'La grande soirée', accroche: 'Toutes les épreuves, l’étoile et la finale', icone: 'finale', temps: ['20 min', '35 min', '50 min'] },
  plateau: { nom: 'Le grand plateau', accroche: 'Rafales, buzzers et indices, façon jeux télé', icone: 'rafale', temps: ['5 épreuves', '8 épreuves', '11 épreuves'], nb: { courte: 5, normale: 8, grande: 11 }, regle: 'Un vrai plateau de jeux télévisés : questions en rafale, buzzers, indices, estimations et glace qui craque. L’ordre et les thèmes changent à chaque partie.' },
  ascension: { nom: 'L’ascension du sapin', accroche: 'Des questions de plus en plus dures', icone: 'ascension', temps: ['9 questions', '12 questions', '14 questions'], nb: { courte: 9, normale: 12, grande: 14 }, regle: 'Chaque bonne réponse te fait grimper d’une branche, et les questions sont de plus en plus dures. Une erreur te fait tomber jusqu’à la dernière cabane. Ton grappin te sauve une seule fois.' },
  defendu: { nom: 'Le mot défendu', accroche: 'Fais deviner sans dire les mots interdits', icone: 'defendu', humains: true, temps: ['1 tour', '2 tours', '3 tours'], nb: { courte: 1, normale: 2, grande: 3 }, regle: 'Chacun son tour fait deviner un maximum de mots en une minute, à voix haute, sans dire le mot, un mot de la même famille ou l’un des quatre mots interdits. Les autres crient leurs réponses !' },
  atelier: { nom: 'Mimes & croquis', accroche: 'Dessine, mime et accuse tes voisins', icone: 'croquis', humains: true, temps: ['3 épreuves', '5 épreuves', '7 épreuves'], nb: { courte: 3, normale: 5, grande: 7 }, regle: 'On pose les questions et on s’amuse : dessins en direct sur la télé, mimes sans un bruit et votes au tribunal du réveillon.' },
  blind: { nom: 'Blind test', accroche: 'Titre ou artiste ? Le plus rapide gagne plus de points', icone: 'blind', temps: ['8 titres', '14 titres', '20 titres'], nb: { courte: 8, normale: 14, grande: 20 }, regle: EPREUVES.blind.regle },
  geo: { nom: 'Tour du monde', accroche: 'Monuments et pays à placer sur la carte', icone: 'voyages', temps: ['6 lieux', '10 lieux', '16 lieux'], nb: { courte: 6, normale: 10, grande: 16 }, regle: 'Un monument dans la tempête ou la silhouette d’un pays : plante ton drapeau au bon endroit sur la carte. Plus c’est près et plus c’est rapide, plus ça rapporte.' },
  logos: { nom: 'Logo mystère', accroche: 'Reconnais la marque avant les autres', icone: 'logos', temps: ['8 logos', '14 logos', '20 logos'], nb: { courte: 8, normale: 14, grande: 20 }, regle: 'Un logo se dévoile petit à petit. Buzze dès que tu le reconnais. Une erreur coûte 75 points.' },
  arcade: { nom: 'Arcade du réveillon', accroche: 'Les mini-jeux d’action à la suite', icone: 'neige', temps: ['5 jeux', '8 jeux', '10 jeux'], nb: { courte: 5, normale: 8, grande: 10 }, regle: 'Que des mini-jeux d’action, les uns après les autres. Gardez vos pouces au chaud.' },
  huit: { nom: 'Dernière carte', accroche: 'Couleurs, +2, jokers : vide ta main', icone: 'cartes', temps: ['1 manche', '2 manches', '3 manches'], nb: { courte: 1, normale: 2, grande: 3 }, regle: 'Pose une carte de la même couleur ou du même symbole. À ton avant-dernière carte, appuie sur « Dernière carte ! », sinon les autres peuvent te contrer. Le premier à vider sa main gagne.' },
  douze: { nom: 'Douze flocons', accroche: 'Le plus petit total gagne', icone: 'grille', temps: ['1 manche', '2 manches', '3 manches'], nb: { courte: 1, normale: 2, grande: 3 }, regle: 'Douze cartes cachées devant toi. Pioche ou prends la défausse, puis échange pour avoir le plus petit total. Trois cartes identiques en colonne disparaissent. Quand un joueur a tout retourné, dernier tour !' },
};
const THEMES_MUSIQUE = MUSIQUE.THEMES.map((t) => ({ id: t.id, nom: t.nom, famille: t.famille }));
const DUREES = { courte: 8, normale: 14, grande: 20 };
const MAX = 8, HUMAINS_ENQUETE = 4;
// Réglages du mode enquête : l'affaire, le nombre de personnages à table, et la présence d'un complice.
const reglerEnquete = (m, avant) => ({
  affaire: m && (m.affaire === 'hasard' || ENQUETE.LISTE.some((a) => a.id === m.affaire)) ? m.affaire : avant.affaire,
  table: m && Number.isInteger(m.table) && m.table >= 4 && m.table <= MAX ? m.table : avant.table,
  alliance: m && ['oui', 'non', 'surprise'].includes(m.alliance) ? m.alliance : avant.alliance,
});
// Six thèmes au hasard, dont toujours celui du Nouvel An.
const themesAuSort = () => { const l = RESERVE.themesDeSaison(), fete = l.filter((t) => t.id === 'nouvelan'); return melanger([...fete, ...melanger(l.filter((t) => t.id !== 'nouvelan')).slice(0, 6 - fete.length)]); };
const reglerBlind = (m, avant) => ({
  nb: m && EPREUVES.blind.MANCHES.includes(m.nb) ? m.nb : avant.nb,
  delai: m && EPREUVES.blind.DELAIS.includes(m.delai) ? m.delai : avant.delai,
});
// Espaces insécables de la typographie française, pour qu'un « ! » ne passe jamais seul à la ligne.
const typo = (s) => s.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

const CADEAUX = {
  double: { nom: 'Grelot d’or', texte: 'Tes points sont doublés pendant la prochaine épreuve.', cible: false },
  vol: { nom: 'Main dans le sac', texte: 'Vole 150 points à un adversaire.', cible: true },
  gel: { nom: 'Souffle du blizzard', texte: 'Gèle le téléphone d’un adversaire au début de l’épreuve.', cible: true },
  bouclier: { nom: 'Boule à neige', texte: 'Te protège automatiquement du prochain mauvais coup.', cible: false, passif: true },
};
// Écrans sur lesquels le givre a du sens.
const INTERACTIFS = new Set(['qcm', 'buzzer', 'blind', 'rafale', 'blocs', 'devine', 'carte', 'nombre', 'texte', 'vote', 'maintenir', 'joystick', 'pile', 'simon', 'curseur']);

class PartieAnnulee extends Error {}

class Jeu {
  constructor({ dossier, vitesse = 1 }) {
    this.vitesse = vitesse;
    this.registre = new Registre(dossier);
    this.photos = new Photos(dossier);
    this.photos.ranger(this.registre.liste(Infinity).map((f) => image(f.avatar)));
    this.teles = new Set();
    this.joueurs = [];
    this.adresses = [];
    this.config = { mode: 'soiree', duree: 'normale', auto: true, difficulte: 'melange', musique: [], blind: { nb: 15, delai: 20 }, enquete: { affaire: 'hasard', table: 6, alliance: 'oui' }, themes: RESERVE.themesDeSaison().slice(0, 6).map((t) => t.id) };
    this.registre.chargerPreferences(this.config, MODES, DUREES);
    this.config.enquete = reglerEnquete(this.registre.donnees.config && this.registre.donnees.config.enquete, this.config.enquete);
    this.config.blind = reglerBlind(this.registre.donnees.config && this.registre.donnees.config.blind, this.config.blind);
    RESERVE.chargerPerso(this.registre.lirePerso());
    this.phase = 'salon';
    this.partie = 0;
    this.pause = false;
    this.t = 0;
    this.minuteurs = new Set();
    this.scene = { nom: 'salon', data: {}, fin: null };
    this.surEntree = null;
    this.masque = false;
    let avant = Date.now();
    this.battement = setInterval(() => {
      const n = Date.now();
      const dt = Math.min(250, n - avant); avant = n;
      if (!this.pause) this.avancer(dt * this.vitesse);
    }, 16);
  }

  // ───── Horloge du jeu (s'arrête pendant la pause) ─────
  avancer(dt) {
    this.t += dt;
    for (const m of [...this.minuteurs]) {
      if (this.t >= m.a || (m.cond && m.cond())) { this.minuteurs.delete(m); m.ok(); }
    }
  }
  // Attend ms, ou moins si la condition devient vraie, ou si le meneur passe la scène.
  attendre(ms, { cond = null, passable = false } = {}) {
    return new Promise((ok, non) => this.minuteurs.add({ a: this.t + ms, cond, passable, ok, non }));
  }
  // Attend une réponse extérieure (Internet) sans bloquer la partie : null si elle tarde trop.
  async patienter(promesse, ms) {
    let fini = false, valeur = null; const t0 = Date.now();
    promesse.then((v) => { valeur = v; fini = true; }, () => { fini = true; });
    do await this.attendre(200, { cond: () => fini }); while (!fini && Date.now() - t0 < ms);
    return valeur;
  }
  plusTard(ms, fn) {
    const partie = this.partie;
    this.attendre(ms).then(() => { if (partie === this.partie) fn(); }, () => {});
  }
  passer() { for (const m of [...this.minuteurs]) if (m.passable) { this.minuteurs.delete(m); m.ok(); } }
  annulerTout() { const l = [...this.minuteurs]; this.minuteurs.clear(); for (const m of l) m.non(new PartieAnnulee()); }

  // ───── Envois ─────
  envoyer(ws, o) { if (ws && ws.readyState === 1) ws.send(typo(JSON.stringify(o))); }
  versTele(o) { const s = typo(JSON.stringify(o)); for (const ws of this.teles) if (ws.readyState === 1) ws.send(s); }
  temps(x) { return x.fin == null ? null : { reste: Math.max(0, x.fin - this.t) / this.vitesse, total: x.total / this.vitesse }; }

  tele(nom, data = {}, duree = null) {
    this.scene = { nom, data, fin: duree == null ? null : this.t + duree, total: duree };
    this.versTele({ t: 'scene', nom, data, temps: this.temps(this.scene) });
  }
  majTele(patch, duree) {
    Object.assign(this.scene.data, patch);
    if (duree !== undefined) { this.scene.fin = duree == null ? null : this.t + duree; this.scene.total = duree; }
    this.versTele({ t: 'maj', patch, temps: this.temps(this.scene) });
  }
  fx(type, d = {}) { this.versTele({ t: 'fx', type, d }); }
  flux(d) { this.versTele({ t: 'flux', d }); }

  ecran(j, nom, data = {}, duree = null) {
    if (INTERACTIFS.has(nom) && j.gele && !(nom === 'buzzer' && !data.actif)) { data = { ...data, gele: true }; j.gele = false; }
    j.ecran = { nom, data, fin: duree == null ? null : this.t + duree, total: duree };
    this.envoyer(j.ws, { t: 'ecran', nom, data, temps: this.temps(j.ecran) });
    if (j.bot) reagir(this, j, nom, data);
  }
  ecrans(nom, data, duree) { for (const j of this.joueurs) this.ecran(j, nom, typeof data === 'function' ? data(j) : { ...data }, duree); }
  attente(titre = 'Regarde la télé', texte = '', passable = false) { this.ecrans('attente', { titre, texte, passable }); }
  vibrer(j, motif) { this.envoyer(j.ws, { t: 'vibre', motif }); }

  resume() {
    const chef = this.chef();
    return this.joueurs.map((j) => ({
      id: j.id, nom: j.nom, avatar: j.avatar, enfant: j.enfant, bot: !!j.bot, connecte: j.connecte,
      score: this.masque ? null : j.score, eclats: j.eclats, cadeaux: j.cadeaux.length, chef: chef === j, double: j.double,
    }));
  }
  diffuserJoueurs() {
    const liste = this.resume();
    this.versTele({ t: 'joueurs', liste });
    for (const j of this.joueurs) this.envoyer(j.ws, { t: 'moi', moi: liste.find((x) => x.id === j.id), cadeaux: this.cadeauxDe(j), phase: this.phase, pause: this.pause });
  }
  cadeauxDe(j) { return j.cadeaux.map((c) => ({ id: c, ...CADEAUX[c] })); }
  etatSalon() {
    return { affaires: ENQUETE.LISTE, modes: MODES, reglagesBlind: { manches: EPREUVES.blind.MANCHES, delais: EPREUVES.blind.DELAIS }, adresses: this.adresses, config: this.config, musique: THEMES_MUSIQUE, themes: RESERVE.themes(), reserve: RESERVE.compter(), classement: this.registre.liste(), images: this.photos.places, epreuves: Object.entries(EPREUVES).map(([id, e]) => ({ id, nom: e.nom, accroche: e.accroche })) };
  }
  diffuserSalon() {
    if (this.phase !== 'salon') return;
    this.tele('salon', this.etatSalon());
    for (const j of this.joueurs) this.ecran(j, 'salon', { chef: this.chef() === j, nb: this.joueurs.length, mode: MODES[this.config.mode].nom, solo: this.enSolo() });
    for (const ws of this.visiteurs()) this.accueillir(ws);
  }
  visiteurs() { return this._visiteurs || (this._visiteurs = new Set()); }
  chef() { return this.joueurs.find((j) => !j.bot && j.connecte) || null; }
  // Un seul vrai joueur : tout reste jouable, avec les lutins du PC, et rien ne compte au classement général.
  enSolo() { return this.joueurs.filter((j) => !j.bot && j.connecte).length === 1; }
  envoyerPhotos(ws, ids) { const l = {}; for (const id of ids) { const d = id && this.photos.lire(id); if (d) l[id] = d; } if (Object.keys(l).length) this.envoyer(ws, { t: 'photos', photos: l }); }
  photosUtiles() { return [...new Set([...this.photos.places, ...this.joueurs.map((j) => image(j.avatar))])]; }
  diffuserPhoto(id) { for (const ws of [...this.teles, ...this.visiteurs(), ...this.joueurs.map((j) => j.ws)]) this.envoyerPhotos(ws, [id]); }
  joueur(id) { return this.joueurs.find((j) => j.id === id); }
  actifs() { return this.joueurs.filter((j) => j.connecte); }

  // ───── Connexions ─────
  accueillir(ws) {
    this.envoyer(ws, {
      t: 'accueil', enCours: this.phase !== 'salon', plein: this.joueurs.length >= MAX,
      avatars: [...AVATARS.map((a) => ({ id: a, pris: this.joueurs.some((j) => base(j.avatar) === a) })), ...[...new Set(this.photos.places.filter(Boolean))].map((a) => ({ id: a, pris: this.joueurs.some((j) => image(j.avatar) === a) }))],
      places: this.joueurs.filter((j) => !j.connecte && !j.bot).map((j) => ({ id: j.id, nom: j.nom, avatar: j.avatar })),
    });
  }
  deconnexion(ws) {
    this.teles.delete(ws); this.visiteurs().delete(ws);
    const j = this.joueurs.find((x) => x.ws === ws);
    if (!j) return;
    j.ws = null; j.connecte = false;
    if (this.surEntree) { try { this.surEntree(j, { a: 'parti' }); } catch {} }
    if (this.phase === 'salon') {
      // Laisse 20 s pour revenir (écran verrouillé) avant de libérer la place.
      setTimeout(() => {
        if (!j.connecte && this.phase === 'salon' && this.joueurs.includes(j)) { this.retirer(j); }
      }, 20000);
    }
    this.diffuserJoueurs();
    if (this.phase === 'salon') this.diffuserSalon();
    for (const v of this.visiteurs()) this.accueillir(v);
  }
  retirer(j) { this.joueurs = this.joueurs.filter((x) => x !== j); this.diffuserJoueurs(); this.diffuserSalon(); }
  brancher(ws, j) {
    if (j.ws && j.ws !== ws) { const ancien = j.ws; j.ws = null; ancien.close(4001, 'remplacé'); }
    j.ws = ws; j.connecte = true;
    this.visiteurs().delete(ws);
    this.envoyer(ws, { t: 'bienvenue', jeton: j.jeton, id: j.id });
    this.diffuserJoueurs();
    if (this.phase === 'salon') this.diffuserSalon();
    else if (j.ecran) this.envoyer(ws, { t: 'ecran', nom: j.ecran.nom, data: j.ecran.data, temps: this.temps(j.ecran), retour: true });
  }
  creerJoueur({ nom, avatar, enfant = false, bot = false }) {
    const libres = AVATARS.filter((a) => !this.joueurs.some((j) => base(j.avatar) === a));
    if (this.photos.lire(avatar) && !this.joueurs.some((j) => image(j.avatar) === avatar)) avatar = `${avatar}~${auHasard(libres)}`;
    else if (!libres.includes(avatar)) avatar = libres[0];
    const j = { id: crypto.randomBytes(4).toString('hex'), jeton: crypto.randomBytes(12).toString('hex'), nom, avatar, enfant, bot, ws: null, connecte: bot };
    this.remettreAZero(j);
    this.joueurs.push(j);
    return j;
  }
  remettreAZero(j) {
    Object.assign(j, { programme: false, paroles: 0, score: 0, eclats: [], cadeaux: [], double: false, gele: false, gainManche: 0, ecran: null,
      stats: { bonnes: 0, buzz: 0, meilleurTemps: null, km: null, dupes: 0, touches: 0, vols: 0, arcade: 0, geo: 0 } });
  }

  message(ws, m) {
    if (m.a === 'tele') {
      this.teles.add(ws);
      this.envoyerPhotos(ws, [...this.photosUtiles(), ...this.registre.liste().map((f) => image(f.avatar))]);
      this.envoyer(ws, { t: 'joueurs', liste: this.resume() });
      this.envoyer(ws, { t: 'pause', pause: this.pause });
      if (this.phase === 'salon') this.diffuserSalon();
      else this.envoyer(ws, { t: 'scene', nom: this.scene.nom, data: this.scene.data, temps: this.temps(this.scene) });
      return;
    }
    if (m.a === 'bonjour') {
      this.envoyerPhotos(ws, this.photosUtiles());
      const j = m.jeton && this.joueurs.find((x) => x.jeton === m.jeton);
      if (j) this.brancher(ws, j); else { this.visiteurs().add(ws); this.accueillir(ws); }
      return;
    }
    if (typeof m.a === 'string' && m.a.startsWith('ed-')) return this.editeur(ws, m);
    const estTele = this.teles.has(ws);
    const j = this.joueurs.find((x) => x.ws === ws);
    if (!j && !estTele) {
      if (m.a === 'rejoindre') return this.rejoindre(ws, m);
      if (m.a === 'reprendre') {
        const place = this.joueurs.find((x) => x.id === m.id && !x.connecte && !x.bot);
        if (place) this.brancher(ws, place); else this.accueillir(ws);
      }
      return;
    }
    if (estTele && m.a === 'extrait-ko') { this.extraitKo = true; return; }
    if (estTele || j === this.chef()) if (this.commande(m)) return;
    if (j && m.a === 'quitter' && this.phase === 'salon') { this.retirer(j); this.visiteurs().add(ws); this.accueillir(ws); return; }
    if (j && m.a === 'emote' && typeof m.e === 'string') {
      const n = Date.now();
      if (n - (j.derniereEmote || 0) > 700 && ['joie', 'rire', 'peur', 'coeur'].includes(m.e)) { j.derniereEmote = n; this.fx('emote', { j: j.id, e: m.e }); }
      return;
    }
    if (j && this.surEntree && !this.pause) this.surEntree(j, m);
  }
  rejoindre(ws, m) {
    const nom = String(m.nom || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12);
    const erreur = (texte) => this.envoyer(ws, { t: 'erreur', texte });
    if (this.phase !== 'salon') return erreur('La partie est déjà lancée. Tu pourras jouer la suivante.');
    if (this.joueurs.length >= MAX) return erreur('Il y a déjà 8 joueurs.');
    if (!nom) return erreur('Écris ton prénom.');
    if (this.joueurs.some((j) => j.nom.toLowerCase() === nom.toLowerCase())) return erreur('Ce prénom est déjà pris.');
    let avatar = m.avatar;
    if (m.photo) { avatar = this.photos.garder(m.photo); if (!avatar) return erreur('Cette photo n’est pas passée. Essaie avec une autre.'); this.diffuserPhoto(avatar); }
    const j = this.creerJoueur({ nom, avatar, enfant: !!m.enfant });
    this.fx('arrivee', { id: j.id });
    this.brancher(ws, j);
  }
  // ───── Éditeur de thèmes et de questions (page /editeur) ─────
  editeur(ws, m) {
    const p = RESERVE.perso();
    const texte = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
    const existe = (id) => [...RESERVE.THEMES, ...p.themes].some((t) => t.id === id);
    const etat = (erreur) => this.envoyer(ws, { t: 'editeur', erreur, themes: RESERVE.THEMES.map((t) => ({ ...t, nb: RESERVE.QUESTIONS[t.id].length })), perso: p.themes, ajouts: p.ajouts });
    if (m.a === 'ed-theme') {
      const nom = texte(m.nom, 24), id = m.id && p.themes.some((t) => t.id === m.id) ? m.id : null;
      if (!nom) return etat('Donne un nom au thème.');
      if ([...RESERVE.THEMES, ...p.themes].some((t) => t.id !== id && t.nom.toLowerCase() === nom.toLowerCase())) return etat('Ce thème existe déjà.');
      const couleur = /^#[0-9a-f]{6}$/i.test(m.couleur) ? m.couleur : '#8a5a34';
      if (id) Object.assign(p.themes.find((t) => t.id === id), { nom, couleur });
      else if (p.themes.length >= 30) return etat('Trente thèmes personnels au maximum.');
      else p.themes.push({ id: 'perso-' + crypto.randomBytes(4).toString('hex'), nom, couleur, perso: true });
    } else if (m.a === 'ed-theme-suppr') {
      p.themes = p.themes.filter((t) => t.id !== m.id); if (String(m.id).startsWith('perso-')) delete p.ajouts[m.id];
      this.config.themes = this.config.themes.filter((t) => t !== m.id);
    } else if (m.a === 'ed-ajout') {
      if (!existe(m.theme) || !Array.isArray(m.questions)) return etat('Choisis un thème.');
      const l = (p.ajouts[m.theme] = p.ajouts[m.theme] || []);
      let refus = 0;
      for (const x of m.questions.slice(0, 500)) {
        const q = { q: texte(x.q, 180), b: texte(x.b, 60), f: (Array.isArray(x.f) ? x.f : []).map((y) => texte(y, 60)).filter(Boolean).slice(0, 3), niv: [1, 2, 3].includes(x.niv) ? x.niv : 2, info: texte(x.info, 200) };
        if (!q.q || !q.b || q.f.length < 3 || new Set([q.b, ...q.f].map((y) => y.toLowerCase())).size < 4 || l.length >= 1000) { refus++; continue; }
        const i = l.findIndex((y) => y.q === (texte(x.remplace, 180) || q.q)); if (i >= 0) l[i] = q; else l.push(q);
      }
      if (refus) { this.registre.ecrirePerso(p); this.diffuserSalon(); return etat(refus === 1 ? 'Une question n’a pas été gardée : il faut un énoncé, une bonne réponse et trois mauvaises, toutes différentes.' : `${refus} questions n’ont pas été gardées : il faut une bonne réponse et trois mauvaises, toutes différentes.`); }
    } else if (m.a === 'ed-suppr') {
      if (p.ajouts[m.theme]) p.ajouts[m.theme] = p.ajouts[m.theme].filter((x) => x.q !== texte(m.q, 180));
    } else if (m.a !== 'ed-lire') return;
    if (m.a !== 'ed-lire') { this.registre.ecrirePerso(p); this.diffuserSalon(); }
    etat();
  }
  commande(m) {
    switch (m.a) {
      case 'lancer':
        if (this.phase === 'salon' && (this.joueurs.length >= 2 || this.enSolo())) {
          this.solo = this.enSolo();
          // Seul dans le salon : trois lutins du PC viennent jouer, le temps de la partie.
          if (this.joueurs.length === 1) for (let i = 0; i < 3; i++) this.ajouterLutin().renfort = true;
          if (MODES[this.config.mode].humains && !process.env.VITESSE && !this.chef()) { this.fx('refus', { texte: 'Ce mode se joue à voix haute : il faut au moins un vrai joueur.' }); return true; }
          if (this.config.mode === 'enquete' && !this.essai) {
            const n = this.joueurs.filter((j) => !j.bot).length;
            if (n > HUMAINS_ENQUETE) { this.fx('refus', { texte: 'L’enquête se joue de 2 à 4 vrais joueurs. L’ordinateur complète la table.' }); return true; }
            if (!n && !process.env.VITESSE) { this.fx('refus', { texte: 'Connecte d’abord un téléphone.' }); return true; }
            while (this.joueurs.length < this.config.enquete.table) this.ajouterLutin().renfort = true;
          }
          this.lancer();
        }
        return true;
      case 'lutin':
        if (this.phase === 'salon' && this.joueurs.length < MAX) {
          this.ajouterLutin();
          this.diffuserJoueurs(); this.diffuserSalon();
        }
        return true;
      case 'retirer': { const j = this.joueur(m.id); if (j && this.phase === 'salon') { const ws = j.ws; this.retirer(j); if (ws) { this.visiteurs().add(ws); this.accueillir(ws); } } return true; }
      case 'config':
        if (this.phase !== 'salon') return true;
        if (Object.hasOwn(MODES, m.mode)) this.config.mode = m.mode;
        if (Object.hasOwn(DUREES, m.duree)) this.config.duree = m.duree;
        if (Array.isArray(m.themes)) {
          const t = [...new Set(m.themes)].filter((x) => RESERVE.themes().some((y) => y.id === x));
          if (t.length === 6) { this.config.themes = t; this.config.auto = false; }
        }
        if (Array.isArray(m.musique)) this.config.musique = [...new Set(m.musique)].filter(MUSIQUE.existe);
        this.config.blind = reglerBlind(m.blind, this.config.blind);
        this.config.enquete = reglerEnquete(m.enquete, this.config.enquete);
        if (typeof m.auto === 'boolean') this.config.auto = m.auto;
        if (['facile', 'melange', 'corse'].includes(m.difficulte)) this.config.difficulte = m.difficulte;
        this.registre.noterPreferences(this.config);
        this.diffuserSalon(); return true;
      case 'pause': if (this.phase !== 'salon') { this.pause = !this.pause; this.versTele({ t: 'pause', pause: this.pause }); this.diffuserJoueurs(); } return true;
      case 'passer': if (!this.pause) this.passer(); return true;
      case 'arreter': if (this.phase !== 'salon') this.retourSalon(); return true;
      case 'essai': // une seule épreuve, pour la découvrir ou la montrer
        if (this.phase === 'salon' && Object.hasOwn(EPREUVES, m.type)) {
          if (!this.chef()) { this.fx('refus', { texte: 'Connecte d’abord un téléphone.' }); return true; }
          this.essai = m.type; this.commande({ a: 'lancer' });
        }
        return true;
      case 'image': {
        if (this.phase !== 'salon' || !(m.i >= 0 && m.i < this.photos.places.length)) return true;
        const id = m.photo ? this.photos.garder(m.photo) : null;
        if (m.photo && !id) { this.fx('refus', { texte: 'Cette image n’est pas passée. Essaie avec une autre.' }); return true; }
        this.photos.placer(m.i, id); if (id) this.diffuserPhoto(id);
        this.diffuserSalon(); return true;
      }
      case 'effacer': if (this.phase === 'salon') { this.registre.effacer(); this.diffuserSalon(); } return true;
    }
    return false;
  }

  ajouterLutin() { return this.creerJoueur({ nom: NOMS_LUTINS.find((n) => !this.joueurs.some((j) => j.nom.toLowerCase() === n.toLowerCase())), bot: true }); }

  // ───── Points ─────
  gagner(j, pts) {
    pts = Math.round(pts);
    if (pts > 0) pts = pts * (this.doree ? 2 : 1) * (j.double ? 2 : 1);
    else pts = -Math.min(j.score, -pts);
    j.score += pts; j.gainManche += pts;
    return pts;
  }
  classes() { return [...this.joueurs].sort((a, b) => b.score - a.score); }
  // Attend que tous les joueurs connectés aient répondu (ou la fin du temps).
  attendreTous(ms, fait) {
    return this.attendre(ms, { cond: () => { const a = this.actifs(); return a.length > 0 && a.every(fait); } });
  }

  // ───── Déroulé d'une partie ─────
  async lancer() {
    const partie = ++this.partie;
    this.phase = 'jeu'; this.masque = false; this.doree = false;
    this.joueurs.forEach((j) => this.remettreAZero(j));
    try {
      this.musiqueOk = await this.patienter(enLigne(), 4000);
      if (!this.musiqueOk && (this.essai ? this.essai === 'blind' : this.config.mode === 'blind')) {
        this.retourSalon();
        this.fx('refus', { texte: 'Le blind test a besoin d’Internet. Vérifie la connexion de ce PC, puis réessaie.' });
        return;
      }
      await this.derouler();
    } catch (e) {
      if (e instanceof PartieAnnulee) return;
      console.error('Erreur pendant la partie :', e);
      if (process.env.VITESSE) throw e;
    }
    if (partie === this.partie) this.retourSalon();
  }
  retourSalon() {
    this.partie++; this.annulerTout();
    this.essai = null; this.solo = false;
    this.phase = 'salon'; this.pause = false; this.masque = false; this.doree = false; this.surEntree = null; this.cartes = null; this.enquete = null;
    this.joueurs = this.joueurs.filter((j) => j.connecte && !j.renfort);
    this.joueurs.forEach((j) => this.remettreAZero(j));
    this.versTele({ t: 'pause', pause: false });
    this.diffuserJoueurs(); this.diffuserSalon();
  }

  async derouler() {
    if (this.essai) return this.deroulerEssai(this.essai);
    if (this.config.mode !== 'soiree') return this.deroulerMode(this.config.mode);
    const nb = DUREES[this.config.duree];
    const tous = RESERVE.themes();
    this.themes = this.config.auto ? themesAuSort() : tous.filter((t) => this.config.themes.includes(t.id));
    if (this.themes.length < 6) this.themes = [...this.themes, ...melanger(RESERVE.themesDeSaison().filter((t) => !this.themes.includes(t)))].slice(0, 6);
    this.pioches = { savoir: [], decouverte: [], arcade: [] };
    this.themesJoues = [];
    const ordre = melanger(this.joueurs);
    const dorees = new Set([Math.floor(nb / 2), nb - 1]);
    this.heure = 20 * 60;
    this.diffuserJoueurs();
    this.attente('C’est parti !', 'Pose les yeux sur la télé', true);
    this.tele('intro', { themes: this.themes, manches: nb }, 15000);
    await this.attendre(15000, { passable: true });

    for (let n = 0; n < nb; n++) {
      this.manche = n; this.doree = dorees.has(n);
      this.heure = 20 * 60 + Math.round((n * 235) / nb);
      const capitaine = this.prochainCapitaine(ordre, n);
      const choix = await this.carrefour(capitaine, n, nb);
      const ep = EPREUVES[choix.type];
      this.surEntree = null;
      this.attente(ep.nom, ep.consigne, true);
      this.tele('annonce', { type: choix.type, nom: ep.nom, regle: ep.regle, theme: choix.theme, doree: this.doree, famille: ep.famille }, 8500);
      await this.attendre(8500, { passable: true });
      this.joueurs.forEach((j) => { j.gainManche = 0; });
      const avant = Object.fromEntries(this.classes().map((j, i) => [j.id, i]));
      const scoresAvant = Object.fromEntries(this.joueurs.map((j) => [j.id, j.score]));
      await ep.jouer(this, choix);
      this.surEntree = null;
      await this.bilan(choix, avant, scoresAvant, n === nb - 1);
    }
    this.doree = false;
    this.joueurs.forEach((j) => { j.double = false; j.gele = false; });
    this.heure = 23 * 60 + 55;
    await FINALE.jouer(this);
    await this.podium();
  }

  // Une seule épreuve choisie dans la liste, puis retour au salon. Rien ne compte au classement général.
  async deroulerEssai(type) {
    const ep = EPREUVES[type], t = auHasard(RESERVE.themesDeSaison()), choix = { type, theme: ep.theme === '*' ? t.id : 'joker' };
    this.themes = [t]; this.heure = null; this.diffuserJoueurs();
    this.attente(ep.nom, ep.consigne, true);
    this.tele('annonce', { type, nom: ep.nom, regle: ep.regle, theme: null, themeInfo: ep.theme === '*' ? t : undefined, famille: ep.famille }, 8500);
    await this.attendre(8500, { passable: true });
    await ep.jouer(this, choix);
    this.surEntree = null;
    await this.bilan({ theme: 'joker' }, Object.fromEntries(this.joueurs.map((j, i) => [j.id, i])), Object.fromEntries(this.joueurs.map((j) => [j.id, 0])), true);
  }

  // Modes « un seul jeu » : une annonce, le jeu, le podium.
  async deroulerMode(mode) {
    const M = MODES[mode], nb = M.nb[this.config.duree];
    this.themes = []; this.heure = null;
    this.diffuserJoueurs();
    this.attente(M.nom, 'Écoute les règles sur la télé', true);
    this.tele('annonce', { mode, type: M.icone, nom: M.nom, regle: M.regle, theme: null, famille: mode === 'arcade' ? 'arcade' : 'decouverte' }, 13000);
    await this.attendre(13000, { passable: true });
    if (mode === 'enquete') await ENQUETE.jouer(this, { nb });
    if (mode === 'geo') await EPREUVES.traineau.tour(this, nb);
    if (mode === 'logos') await EPREUVES.logos.jouer(this, { nb });
    if (mode === 'huit') for (let n = 0; n < nb; n++) await HUIT.manche(this, n + 1, nb);
    if (mode === 'douze') for (let n = 0; n < nb; n++) await DOUZE.manche(this, n + 1, nb);
    if (mode === 'blind' && !(await EPREUVES.blind.jouer(this, { nb: this.config.blind.nb, seul: true }))) return this.attendre(4000);
    if (mode === 'ascension') await ASCENSION.jouer(this, { nb });
    if (mode === 'defendu') for (let n = 0; n < nb; n++) await EPREUVES.defendu.jouer(this, { nb: 0 });
    if (['arcade', 'plateau', 'atelier'].includes(mode)) {
      const types = mode === 'arcade' ? this.jouables('arcade').filter((t) => !EPREUVES[t].humains) : mode === 'atelier' ? ['croquis', 'mime', 'tribunal'] : ['rafale', 'buzzer', 'quisuisje', 'intrus', 'estimation', 'eclair', 'logos'];
      if (mode !== 'arcade') this.themes = this.config.auto ? themesAuSort() : RESERVE.themes().filter((t) => this.config.themes.includes(t.id));
      const suite = [];
      while (suite.length < nb) { const l = melanger(types); if (l[0] === suite.at(-1)) l.push(l.shift()); suite.push(...l); }
      const themes = melanger(this.themes);
      for (let n = 0; n < nb; n++) {
        const ep = EPREUVES[suite[n]];
        this.surEntree = null; this.attente(ep.nom, ep.consigne, true);
        const theme = ep.theme === '*' ? themes[n % themes.length].id : 'joker';
        this.tele('annonce', { mode, type: suite[n], nom: ep.nom, regle: ep.regle, theme: null, themeInfo: this.themes.find((t) => t.id === theme), famille: ep.famille }, 8500);
        await this.attendre(8500, { passable: true });
        this.joueurs.forEach((j) => { j.gainManche = 0; });
        const avant = Object.fromEntries(this.classes().map((j, i) => [j.id, i])), scores = Object.fromEntries(this.joueurs.map((j) => [j.id, j.score]));
        await ep.jouer(this, { type: suite[n], theme });
        await this.bilan({ theme: 'joker' }, avant, scores, true);
      }
    }
    this.surEntree = null; this.cartes = null;
    await this.podium();
  }

  prochainCapitaine(ordre, n) {
    for (let k = 0; k < ordre.length; k++) { const j = ordre[(n + k) % ordre.length]; if (j.connecte) return j; }
    return ordre[n % ordre.length];
  }

  // Les épreuves à voix haute ou au dessin demandent au moins deux vrais joueurs.
  jouables(famille) {
    const humains = this.joueurs.filter((j) => !j.bot && j.connecte).length;
    return Object.keys(EPREUVES).filter((t) => (!famille || EPREUVES[t].famille === famille) && (!EPREUVES[t].internet || this.musiqueOk) && (!EPREUVES[t].humains || humains >= 2 || this.solo));
  }
  tirerPortes() {
    return melanger(['savoir', 'decouverte', 'arcade']).map((famille) => {
      const tous = this.jouables(famille);
      if (!this.pioches[famille].length) this.pioches[famille] = melanger(tous.filter((t) => t !== this.derniere));
      const type = this.pioches[famille][0];
      // Un thème libre : on privilégie ceux qui n'ont pas encore été joués.
      let theme = EPREUVES[type].theme;
      if (theme === '*') {
        const min = Math.min(...this.themes.map((t) => this.themesJoues.filter((x) => x === t.id).length));
        theme = auHasard(this.themes.filter((t) => this.themesJoues.filter((x) => x === t.id).length === min)).id;
      } else if (!this.themes.some((t) => t.id === theme)) theme = 'joker';
      return { type, famille, theme, nom: EPREUVES[type].nom, accroche: EPREUVES[type].accroche };
    });
  }

  async carrefour(cap, n, nb) {
    const portes = this.tirerPortes();
    let choisi = null;
    const duree = 22000;
    const scene = { capitaine: cap.id, portes, heure: this.heure, manche: n + 1, nb, doree: this.doree, choisi: null, coups: [] };
    this.tele('carrefour', scene, duree);
    const montrer = (j) => {
      const cadeaux = this.cadeauxDe(j).filter((c) => !c.passif);
      const cibles = this.joueurs.filter((x) => x !== j).map((x) => ({ id: x.id, nom: x.nom, avatar: x.avatar }));
      if (j === cap && choisi == null) this.ecran(j, 'portes', { portes, cadeaux, cibles }, duree);
      else if (cadeaux.length) this.ecran(j, 'cadeaux', { cadeaux, cibles, capitaine: cap.nom });
      else this.ecran(j, 'attente', { titre: j === cap ? 'Porte choisie !' : `${cap.nom} choisit une porte`, texte: j === cap ? '' : 'Influence son choix, tu as le droit de crier.' });
    };
    this.surEntree = (j, m) => {
      if (m.a === 'porte' && j === cap && choisi == null && portes[m.i]) { choisi = m.i; montrer(j); }
      if (m.a === 'cadeau') { const coup = this.jouerCadeau(j, m.id, m.cible); if (coup) { scene.coups.push(coup); this.fx('cadeau', coup); this.diffuserJoueurs(); montrer(j); } }
    };
    this.joueurs.forEach(montrer);
    await this.attendre(duree, { cond: () => choisi != null || !cap.connecte });
    if (choisi == null) choisi = Math.floor(Math.random() * 3);
    this.majTele({ choisi }, null);
    await this.attendre(3400);
    const c = portes[choisi];
    this.pioches[c.famille] = this.pioches[c.famille].filter((t) => t !== c.type);
    this.derniere = c.type;
    this.themesJoues.push(c.theme);
    return c;
  }

  jouerCadeau(j, id, cibleId) {
    const c = CADEAUX[id];
    if (!c || c.passif || !j.cadeaux.includes(id)) return null;
    const cible = c.cible ? this.joueur(cibleId) : null;
    if (c.cible && (!cible || cible === j)) return null;
    j.cadeaux.splice(j.cadeaux.indexOf(id), 1);
    const coup = { id, nom: c.nom, de: j.id, cible: cible && cible.id, bloque: false };
    if (cible && cible.cadeaux.includes('bouclier')) {
      cible.cadeaux.splice(cible.cadeaux.indexOf('bouclier'), 1); coup.bloque = true; return coup;
    }
    if (id === 'double') j.double = true;
    if (id === 'gel') { cible.gele = true; this.vibrer(cible, [80, 60, 80]); }
    if (id === 'vol') { const p = Math.min(150, cible.score); cible.score -= p; j.score += p; j.stats.vols++; coup.points = p; this.vibrer(cible, 300); }
    return coup;
  }

  async bilan(choix, avant, scoresAvant, derniere) {
    this.joueurs.forEach((j) => { j.double = false; j.gele = false; });
    // Éclat d'étoile pour le meilleur de la manche (les deux meilleurs à partir de 5 joueurs).
    const eclats = [];
    const meilleurs = [...this.joueurs].sort((a, b) => b.gainManche - a.gainManche).filter((j) => j.gainManche > 0).slice(0, this.joueurs.length >= 5 ? 2 : 1);
    for (const j of meilleurs) {
      const manque = this.themes.map((t) => t.id).filter((t) => !j.eclats.includes(t));
      const theme = choix.theme !== 'joker' && manque.includes(choix.theme) ? choix.theme : auHasard(manque);
      if (theme) { j.eclats.push(theme); eclats.push({ j: j.id, theme }); }
    }
    const classes = this.classes();
    // Un cadeau pour ceux qui sont derrière.
    const cadeaux = [];
    if (!derniere) {
      const nbC = this.joueurs.length >= 6 ? 3 : this.joueurs.length >= 4 ? 2 : 1;
      for (const j of classes.slice(-nbC)) {
        if (j.cadeaux.length >= 3) continue;
        const c = auHasard(['double', 'double', 'vol', 'vol', 'gel', 'gel', 'bouclier']);
        j.cadeaux.push(c); cadeaux.push({ j: j.id, c, nom: CADEAUX[c].nom });
      }
    }
    this.diffuserJoueurs();
    const duree = 9000 + eclats.length * 1200;
    this.tele('bilan', {
      heure: this.heure, doree: this.doree, eclats, cadeaux: cadeaux.map((c) => ({ j: c.j })),
      lignes: classes.map((j, i) => ({ id: j.id, avant: scoresAvant[j.id], score: j.score, gain: j.gainManche, rang: i, rangAvant: avant[j.id] })),
    }, duree);
    for (const j of this.joueurs) {
      const c = cadeaux.find((x) => x.j === j.id);
      const e = eclats.find((x) => x.j === j.id);
      this.ecran(j, 'bilan', { rang: classes.indexOf(j) + 1, nb: classes.length, gain: j.gainManche, score: j.score, eclat: e ? e.theme : null, cadeau: c ? { id: c.c, ...CADEAUX[c.c] } : null });
    }
    await this.attendre(duree, { passable: true });
  }

  async podium() {
    const classes = this.classes();
    this.surEntree = null;
    const recompenses = this.recompenses();
    if (!this.solo) this.registre.enregistrer(classes);
    this.heure = 24 * 60;
    this.attente('Et le vainqueur est…', 'Roulement de tambour');
    const duree = 4000 + classes.length * 2200;
    this.tele('podium', {
      heure: this.heure, etape: 'devoile', recompenses, classement: this.registre.liste(),
      lignes: classes.map((j, i) => ({ id: j.id, score: j.score, rang: i, eclats: j.eclats.length })),
    }, duree);
    await this.attendre(duree);
    this.masque = false; this.diffuserJoueurs();
    for (const j of this.joueurs) {
      const r = recompenses.find((x) => x.j === j.id);
      this.ecran(j, 'fin', { rang: classes.indexOf(j) + 1, nb: classes.length, score: j.score, titre: r ? r.titre : null });
    }
    this.majTele({ etape: 'recompenses' }, null);
    await this.attendre(14000, { passable: true });
    this.majTele({ etape: 'general' });
    // Le meneur relance depuis son téléphone ou la télé.
    await this.attendre(180000, { passable: true });
  }

  recompenses() {
    const js = this.joueurs; const r = []; const deja = new Set();
    const donner = (titre, detail, val, inverse = false) => {
      const c = js.filter((j) => !deja.has(j.id) && val(j) != null && (inverse || val(j) > 0)).sort((a, b) => (inverse ? val(a) - val(b) : val(b) - val(a)))[0];
      if (c) { deja.add(c.id); r.push({ j: c.id, titre, detail: detail(c.stats) }); }
    };
    donner('Fin limier de la soirée', (s) => `${s.demasques} coupable${s.demasques > 1 ? 's' : ''} démasqué${s.demasques > 1 ? 's' : ''}`, (j) => j.stats.demasques);
    donner('Fantôme de minuit', () => 'jamais démasqué', (j) => j.stats.cavale);
    donner('Doigt le plus rapide de la soirée', (s) => `${s.buzz} buzz gagnants`, (j) => j.stats.buzz);
    donner('Boussole vivante', (s) => `à ${Math.round(s.km).toLocaleString('fr-FR')} km au plus près`, (j) => j.stats.km, true);
    donner('Menteur de compétition', (s) => `${s.dupes} victime${s.dupes > 1 ? 's' : ''} du bluff`, (j) => j.stats.dupes);
    donner('Tireur d’élite des neiges', (s) => `${s.touches} boule${s.touches > 1 ? 's' : ''} au but`, (j) => j.stats.touches);
    donner('Encyclopédie à moufles', (s) => `${s.bonnes} bonnes réponses`, (j) => j.stats.bonnes);
    donner('Pickpocket du réveillon', (s) => `${s.vols} vol${s.vols > 1 ? 's' : ''} assumé${s.vols > 1 ? 's' : ''}`, (j) => j.stats.vols);
    donner('Réflexes de lynx', (s) => `réponse juste en ${(s.meilleurTemps / 1000).toFixed(1).replace('.', ',')} s`, (j) => j.stats.meilleurTemps, true);
    return r.slice(0, 6);
  }
}
module.exports = { Jeu, melanger, auHasard };
