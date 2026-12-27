// « Meurtre à minuit » : une affaire, des cartes d'alibi, un coupable et parfois un complice qui ne se connaissent pas.
// Tout ce qui part vers la télé est public. Les secrets ne partent que vers le téléphone concerné.
const { melanger, hasard } = require('../contenu/reserve');
const { image } = require('../photos');
const { AFFAIRES, parId } = require('./affaires');
const { Cerveau, NIVEAUX, cle } = require('./cerveau');
const { nettoyer } = require('../../public/commun/figurines');

const DEBUT = 22 * 60, FIN = 24 * 60;
const POINTS = { premier: 500, second: 400, faux: -150, cavale: 600, allie: 200, equipe: 150, nom: 150, detail: 75 };
const SERVICES = ['a coupé la lumière au bon moment', 'a laissé une porte ouverte', 'a éloigné les témoins', 'a fait disparaître une clé', 'a monté le son de la musique'];
const MOTS = ['{S} ment depuis le début.', 'Quelqu’un a vu {S} courir {L}.', 'Cherchez {L}, vous comprendrez.', 'Je sais tout, mais j’ai peur de parler.', '{S} est trop calme pour être honnête.', 'Vous accusez la mauvaise personne.', 'On s’est disputé {L} juste avant le drame.'];
const texteLibre = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

class Enquete {
  constructor(jeu, nb) {
    this.jeu = jeu; this.nb = nb;
    const c = jeu.config.enquete;
    this.affaire = parId(c.affaire) || hasard(AFFAIRES.filter((a) => a.id !== jeu.derniereAffaire));
    jeu.derniereAffaire = this.affaire.id;
    this.joueurs = [...jeu.joueurs]; this.alliance = this.joueurs.length < 5 ? 'non' : c.alliance;
    this.manche = 0; this.phase = 1; this.mancheDemasque = 0; this.fouillees = []; this.ecartees = []; this.journal = [];
    this.solution = null; this.sieges = []; this.tour = null; this.surPrive = null; this.coupure = false; this.numero = 0; this.mots = [];
  }
  taille(t) { return t === 's' ? this.sieges.length : t === 'a' ? this.affaire.armes.length : this.affaire.pieces.length; }
  nbCoupablesAnnonce() { return this.phase === 2 ? 1 : this.alliance === 'oui' ? 2 : this.alliance === 'non' ? 1 : null; }
  nomCarte(c) { return c.t === 's' ? this.sieges[c.i].nom : c.t === 'a' ? this.affaire.armes[c.i].nom : this.affaire.pieces[c.i].nom; }
  heure() { return this.manche > this.nb ? FIN - 1 : Math.round(DEBUT + ((FIN - DEBUT) * Math.max(0, this.manche - 1)) / this.nb); }
  humain(s) { return !s.j.bot && s.j.connecte; }

  // ───── Distribution des rôles à l'écran : choix et retouche des personnages ─────
  async casting() {
    const { jeu, affaire } = this, choix = {}; // joueur → { perso, look, nom, pret }
    const persos = affaire.persos, pris = () => Object.fromEntries(Object.entries(choix).map(([id, c]) => [c.perso, id]));
    const humains = this.joueurs.filter((j) => !j.bot);
    const donnees = () => ({ affaire: { titre: affaire.titre, lieu: affaire.lieu, accroche: affaire.accroche, fond: affaire.fond }, persos: persos.map((x, i) => { const id = pris()[i], c = choix[id]; return { nom: c ? c.nom : x.nom, metier: x.metier, teinte: x.teinte, look: c ? c.look : x.look, joueur: id || null, pret: !!(c && c.pret) }; }), attendus: humains.filter((j) => j.connecte).length, prets: Object.values(choix).filter((c) => c.pret).length });
    const duree = 240000, fin = jeu.t + duree;
    const montrer = (j) => { const c = choix[j.id], p = pris(); jeu.ecran(j, 'casting', { titre: affaire.titre, persos: persos.map((x, i) => ({ nom: x.nom, metier: x.metier, teinte: x.teinte, look: x.look, libre: !p[i] || p[i] === j.id })), moi: c ? { ...c } : null, photo: image(j.avatar), images: jeu.photos.places.filter(Boolean) }, fin - jeu.t); };
    jeu.tele('casting', donnees(), duree);
    jeu.surEntree = (j, m) => {
      if (j.bot || m.a === 'parti') return;
      const c = choix[j.id];
      if (m.a === 'enq-perso' && Number.isInteger(m.i) && persos[m.i] && (!pris()[m.i] || pris()[m.i] === j.id)) {
        // La photo du joueur, s'il en a une, devient la tête de son personnage. Il peut la retirer.
        choix[j.id] = { perso: m.i, nom: persos[m.i].nom, look: { ...persos[m.i].look, tete: c ? c.look.tete : image(j.avatar) }, pret: false };
        jeu.fx('valide'); humains.forEach(montrer);
      } else if (m.a === 'enq-changer' && c) { delete choix[j.id]; humains.forEach(montrer); }
      else if (m.a === 'enq-look' && c && m.look && typeof m.look === 'object') {
        const l = nettoyer(m.look, c.look);
        if (m.photo) { const id = jeu.photos.garder(m.photo); if (!id) return jeu.envoyer(j.ws, { t: 'erreur', texte: 'Cette photo n’est pas passée. Essaie avec une autre.' }); jeu.diffuserPhoto(id); l.tete = id; }
        else if (m.look.tete === null) l.tete = null;
        else if (typeof m.look.tete === 'string' && jeu.photos.lire(m.look.tete)) l.tete = m.look.tete;
        c.look = l; if (m.nom != null) c.nom = texteLibre(m.nom, 24) || persos[c.perso].nom;
        if (m.photo) montrer(j);
      } else if (m.a === 'enq-pret' && c) { c.pret = m.v !== false; jeu.fx('valide'); montrer(j); } else return;
      jeu.majTele(donnees());
    };
    jeu.joueurs.forEach((j) => { if (!j.bot) montrer(j); });
    await jeu.attendre(duree, { cond: () => { const l = humains.filter((j) => j.connecte); return l.length > 0 && l.every((j) => choix[j.id] && choix[j.id].pret); } });
    jeu.surEntree = null;
    // Les personnages restants vont aux retardataires, puis à l'ordinateur, avec les images du PC en guise de têtes.
    const libres = melanger(persos.map((_, i) => i).filter((i) => !pris()[i]));
    const utilisees = new Set([...Object.values(choix).map((c) => c.look.tete), ...this.joueurs.map((j) => image(j.avatar))]);
    const tetes = melanger([...new Set(jeu.photos.places)].filter((x) => x && !utilisees.has(x)));
    for (const j of this.joueurs) if (!choix[j.id]) { const i = libres.pop(); choix[j.id] = { perso: i, nom: persos[i].nom, look: { ...persos[i].look, tete: j.bot ? tetes.pop() || null : image(j.avatar) } }; }
    // Ordre de jeu au hasard : les vrais joueurs et l'ordinateur sont mélangés.
    this.sieges = melanger(this.joueurs).map((j, i) => {
      const c = choix[j.id], x = persos[c.perso];
      return { i, j, nom: c.nom, metier: x.metier, genre: x.genre, mobile: x.mobile, teinte: x.teinte, look: c.look, main: [], role: null, piece: Math.floor(Math.random() * 9), discredite: false, demasque: false, bloque: false, pouvoirs: {}, objets: {}, montrees: new Set(), marques: {}, avis: [], notes: [], action: null, points: 0 };
    });
    jeu.majTele(donnees());
  }

  distribuer() {
    const { sieges } = this, n = sieges.length;
    const [c, k] = melanger(sieges), complice = this.alliance === 'oui' || (this.alliance === 'surprise' && Math.random() < 0.65);
    this.solution = { s: c.i, complice: complice ? k.i : null, a: Math.floor(Math.random() * 6), l: Math.floor(Math.random() * 9) };
    c.role = 'coupable'; if (complice) k.role = 'complice';
    sieges.forEach((s) => { s.pouvoirs = { anonyme: true, ...(s.role ? { mensonge: true, coupure: true } : {}) }; });
    const paquet = melanger([...sieges.filter((s) => !s.role).map((s) => ({ t: 's', i: s.i })), ...this.affaire.armes.map((_, i) => ({ t: 'a', i })).filter((x) => x.i !== this.solution.a), ...this.affaire.pieces.map((_, i) => ({ t: 'l', i })).filter((x) => x.i !== this.solution.l)]);
    // Premières constatations, connues de tous : plus la partie est courte, plus il y en a.
    const ouvertes = this.nb <= 5 ? 4 : this.nb <= 7 ? 2 : 0;
    for (let i = 0; i < ouvertes; i++) this.ecartees.push(paquet.splice(paquet.findIndex((x) => x.t === (i % 3 === 1 ? 'a' : 'l')), 1)[0]);
    const depart = Math.floor(Math.random() * n);
    paquet.forEach((x, i) => sieges[(depart + i) % n].main.push(x));
    // Personne ne garde son propre alibi : il ne lui apprendrait rien.
    for (const s of sieges) { const q = s.main.findIndex((x) => x.t === 's' && x.i === s.i); if (q >= 0) { const o = hasard(sieges.filter((x) => x !== s && x.main.length)), r = o.main.findIndex((x) => !(x.t === 's' && x.i === o.i)); [s.main[q], o.main[r]] = [o.main[r], s.main[q]]; } }
    this.vues = sieges.map(() => ({})); // siège → carte → chez qui elle a été vue
    sieges.forEach((s) => { s.main.forEach((x) => { this.vues[s.i][cle(x)] = s.i; }); });
    sieges.forEach((s) => { s.cerveau = new Cerveau(this, s); this.ecartees.forEach((x) => { s.cerveau.apprendre(x, true); }); });
  }

  // ───── Écrans ─────
  siegesPublics() { return this.sieges.map((s) => ({ i: s.i, id: s.j.id, nom: s.nom, metier: s.metier, teinte: s.teinte, look: s.look, joueur: s.j.bot ? null : s.j.nom, piece: s.piece, discredite: s.discredite, demasque: s.demasque, bloque: s.bloque })); }
  etat() { return { sieges: this.siegesPublics(), tour: this.tour, manche: this.manche, nb: this.nb, heure: this.heure(), phase: this.phase, fouillees: this.fouillees, ecartees: this.ecartees }; }
  maj(patch = {}, duree) { this.jeu.majTele({ ...this.etat(), ...patch }, duree); }
  dire(msg, patch = {}, duree) { this.maj({ msg, ...patch }, duree); }
  // L'écran d'un joueur : sa demande en cours, ses cartes, son carnet et son secret.
  montrer(s) {
    if (s.j.bot) return;
    const a = s.action, allie = this.solution.complice != null;
    this.jeu.ecran(s.j, 'enquete', {
      e: { affaire: this.fiche || (this.fiche = this.affaireFiche()), sieges: this.siegesPublics() },
      moi: s.i, manche: this.manche, nb: this.nb, heure: this.heure(), phase: this.phase, tour: this.tour, fouillees: this.fouillees, ecartees: this.ecartees,
      main: s.main, vues: Object.entries(this.vues[s.i]).filter(([, h]) => h !== s.i).map(([c, h]) => [c, h]), marques: s.marques, notes: s.notes.slice(-40), avis: s.avis[0] || null,
      secret: { role: s.role, arme: s.role === 'coupable' ? this.solution.a : null, piece: s.role === 'coupable' ? this.solution.l : null, allie: !!s.role && allie && this.phase === 1 && !s.demasque, demasque: s.demasque },
      pouvoirs: s.pouvoirs, objets: s.objets, discredite: s.discredite, action: a ? a.vue : null,
    }, a && a.fin ? a.fin - this.jeu.t : null);
  }
  montrerTous() { this.sieges.forEach((s) => this.montrer(s)); }
  affaireFiche() { const a = this.affaire; return { id: a.id, titre: a.titre, lieu: a.lieu, fond: a.fond, victime: a.victime, armes: a.armes, pieces: a.pieces, portes: a.portes, secrets: a.secrets, nomSecret: a.nomSecret || 'par un passage secret' }; }
  // Message privé, à refermer par le joueur. Il reste ensuite dans son carnet.
  avertir(s, titre, texte, cartes = []) { s.avis.push({ n: ++this.numero, titre, texte, cartes }); s.notes.push({ h: this.heure(), titre, texte, cartes, prive: true }); if (s.avis.length > 4) s.avis.shift(); this.montrer(s); }
  noter(texte, cartes = []) { this.sieges.forEach((s) => s.notes.push({ h: this.heure(), texte, cartes })); }
  voir(s, c, h, sur = false) { this.vues[s.i][cle(c)] = h; s.cerveau.apprendre(c, sur); }

  // Pose une question à un joueur. L'ordinateur, ou un absent, répond grâce à son « cerveau ».
  async demander(s, vue, ms, verifier, robot, delai = [1500, 3200]) {
    const { jeu } = this; let rep = null; s.annule = false;
    if (this.humain(s)) {
      s.action = { vue, fin: jeu.t + ms, recevoir: (m) => { if (rep) return; const r = verifier(m); if (r) { rep = r; s.action = null; this.montrer(s); } } };
      this.montrer(s);
      await jeu.attendre(ms, { cond: () => rep || !s.j.connecte || s.annule });
      s.action = null; if (!s.annule && !rep) this.montrer(s);
      if (s.annule) return null;
    } else await jeu.attendre(delai[0] + Math.random() * (delai[1] - delai[0]));
    return rep || robot();
  }
  entree(j, m) {
    const s = this.sieges.find((x) => x.j === j); if (!s) return;
    if (m.a === 'enq-vu') { if (s.avis[0] && s.avis[0].n === m.n) { s.avis.shift(); this.montrer(s); } return; }
    if (m.a === 'enq-marque') { if (typeof m.c === 'string' && /^[sal]\d$/.test(m.c)) { if (['x', '?', '!'].includes(m.v)) s.marques[m.c] = m.v; else delete s.marques[m.c]; this.montrer(s); } return; }
    if (m.a === 'enq-anonyme' && s.pouvoirs.anonyme && this.ouvert) { const t = texteLibre(m.texte, 90); if (t) { s.pouvoirs.anonyme = false; this.mots.push(t); this.montrer(s); } return; }
    if (m.a === 'enq-coupure' && s.pouvoirs.coupure && !s.demasque && this.ouvert && !this.coupure) { s.pouvoirs.coupure = false; this.coupure = true; this.montrer(s); return; }
    if (s.action && m.a === 'enq-rep') s.action.recevoir(m);
  }
  carteValide(t, i) { return Number.isInteger(i) && i >= 0 && i < this.taille(t); }

  // ───── Déroulé ─────
  async jouer() {
    const { jeu, affaire } = this;
    await this.casting();
    this.distribuer();
    jeu.surEntree = (j, m) => this.entree(j, m);
    this.sieges.forEach((s) => { if (!s.j.bot) jeu.ecran(s.j, 'attente', { titre: affaire.titre, texte: 'Écoute l’histoire sur la télé', passable: true }); });
    jeu.tele('prologue', { affaire: this.affaireFiche(), recit: affaire.recit, sieges: this.siegesPublics() }, 24000);
    await jeu.attendre(24000, { passable: true });
    await this.reveler();
    this.ouvert = true;
    jeu.tele('enquete', { affaire: this.affaireFiche(), alliance: this.alliance, msg: 'L’enquête commence', dossier: null, possibles: [], de: null, ...this.etat() });
    this.evenements = this.programmer();
    if (this.ecartees.length) { this.noter('Premières constatations : hors de cause.', this.ecartees); jeu.fx('indice'); await this.panneau({ type: 'evenement', titre: 'Premières constatations', texte: 'La police l’affirme : rien de tout cela n’a servi au crime.', icone: 'quisuisje', cartes: [...this.ecartees] }, 8000); }
    boucle: for (this.manche = 1; this.manche <= this.nb; this.manche++) {
      this.maj({ dossier: null }); jeu.fx('gong');
      await this.panneau({ type: 'heure', titre: this.libelleHeure(), texte: this.manche === this.nb ? 'Dernier tour avant minuit' : `Tour ${this.manche} sur ${this.nb}`, icone: 'pile' }, 3200);
      for (const s of this.sieges) { await this.jouerTour(s); if (this.fini) break boucle; }
      if (this.manche < this.nb) await this.evenement(this.evenements[this.manche - 1]);
    }
    this.ouvert = false; this.tour = null;
    if (!this.fini) await this.minuit();
    await this.denouement();
    jeu.surEntree = null; jeu.enquete = null;
  }
  libelleHeure() { const h = this.heure(); return `${Math.floor(h / 60)} h ${String(h % 60).padStart(2, '0')}`; }

  // Chacun découvre son rôle en secret. Le même geste pour tous : rien ne trahit un coupable.
  async reveler() {
    const { jeu } = this, vus = new Set(), h = this.sieges.filter((s) => !s.j.bot);
    jeu.tele('secrets', { sieges: this.siegesPublics(), prets: [], alliance: this.alliance }, 60000);
    await Promise.all(h.map(async (s) => { await this.demander(s, { type: 'secret' }, 60000, (m) => m.ok && { ok: true }, () => ({ ok: true })); vus.add(s.i); jeu.majTele({ prets: [...vus] }); jeu.fx('valide'); }));
    await jeu.attendre(900);
  }
  async panneau(d, ms, passable = true) { this.maj({ dossier: d, msg: '' }); this.montrerTous(); await this.jeu.attendre(ms, { passable }); this.maj({ dossier: null }); }

  voisines(i) { const l = []; for (const [a, b] of [...this.affaire.portes, ...this.affaire.secrets]) { if (a === i) l.push(b); if (b === i) l.push(a); } return l; }
  atteignables(i, pas) { let vus = new Set([i]), bord = [i]; for (let k = 0; k < pas; k++) { bord = bord.flatMap((x) => this.voisines(x)).filter((x) => !vus.has(x)); bord.forEach((x) => vus.add(x)); } return [...vus].sort((a, b) => a - b); }

  async publierMots() {
    while (this.mots.length) { const texte = this.mots.shift(); this.noter(`Mot anonyme : « ${texte} »`); this.jeu.fx('indice'); await this.panneau({ type: 'anonyme', titre: 'Un mot anonyme', texte }, 6500); }
  }
  // L'ordinateur glisse aussi des mots anonymes, pour qu'on ne sache jamais qui écrit.
  motRobot() {
    const l = this.sieges.filter((s) => s.j.bot && s.pouvoirs.anonyme && !s.demasque); if (!l.length || Math.random() > 0.13) return;
    const s = hasard(l), cible = hasard(this.sieges.filter((x) => x !== s && !x.demasque)); s.pouvoirs.anonyme = false;
    this.mots.push(hasard(MOTS).replace('{S}', cible.nom).replace('{L}', hasard(this.affaire.pieces).dans));
  }

  async jouerTour(s) {
    const { jeu } = this; this.motRobot(); await this.publierMots();
    // Un coupable de l'ordinateur coupe parfois le courant, une fois l'enquête bien avancée.
    for (const x of this.sieges) if (x.j.bot && x.role && !x.demasque && x.pouvoirs.coupure && !this.coupure && this.manche / this.nb > 0.35 && Math.random() < 0.05) { x.pouvoirs.coupure = false; this.coupure = true; }
    this.tour = s.i; const rapide = !this.humain(s);
    if (s.demasque) return this.gardeAVue(s);
    // Déplacement
    const de = s.bloque ? 0 : hasard([1, 1, 1, 2, 2, 3]); let possibles;
    if (s.objets.passe && !s.bloque) possibles = this.affaire.pieces.map((_, i) => i); else possibles = this.atteignables(s.piece, de);
    this.dire(s.bloque ? `${s.nom} est sous le choc et reste sur place` : `Au tour de ${s.nom}`, { dossier: null, de, possibles }, rapide ? null : 45000);
    this.montrerTous(); jeu.fx('de');
    const etaitBloque = s.bloque; s.bloque = false;
    if (possibles.length > 1) {
      const r = await this.demander(s, { type: 'aller', de, possibles, passe: !!s.objets.passe, ici: s.piece }, 45000, (m) => possibles.includes(m.i) && { i: m.i }, () => ({ i: s.cerveau.deplacer(possibles) }), [1300, 2200]);
      if (s.objets.passe && !this.atteignables(s.piece, de).includes(r.i)) s.objets.passe = false;
      s.piece = r.i;
    } else await jeu.attendre(etaitBloque ? 1600 : 800);
    this.dire(`${s.nom} est ${this.affaire.pieces[s.piece].dans}`, { possibles: [], de: null }, rapide ? null : 75000); jeu.fx('pas');
    await jeu.attendre(rapide ? 1100 : 500);
    // Action
    const a = await this.demander(s, { type: 'agir', piece: s.piece, fouille: !this.fouillees.includes(s.piece) }, 75000, (m) => this.verifierAction(s, m), () => (this.humain(s) ? { type: 'passer' } : s.cerveau.agir()), [900, 2000]);
    if (a.type === 'interroger') await this.interroger(s, a);
    else if (a.type === 'fouiller') await this.fouiller(s);
    else if (a.type === 'accuser') await this.accuser(s, a);
    else { this.dire(`${s.nom} observe et ne dit rien`, {}, null); await jeu.attendre(1500); }
  }
  verifierAction(s, m) {
    if (m.type === 'passer') return { type: 'passer' };
    if (m.type === 'fouiller') return !this.fouillees.includes(s.piece) && { type: 'fouiller' };
    if (m.type === 'interroger') {
      if (!this.carteValide('s', m.s)) return null;
      if (this.phase === 2) return this.carteValide('s', m.s2) && m.s2 !== m.s && { type: 'interroger', s: m.s, s2: m.s2 };
      return this.carteValide('a', m.arme) && { type: 'interroger', s: m.s, a: m.arme };
    }
    if (m.type === 'accuser') {
      if (s.discredite || !this.carteValide('s', m.s) || m.s === s.i || this.sieges[m.s].demasque) return null;
      if (this.phase === 2) return { type: 'accuser', s: m.s };
      return this.carteValide('a', m.arme) && this.carteValide('l', m.l) && { type: 'accuser', s: m.s, a: m.arme, l: m.l };
    }
    return null;
  }

  // Un démasqué reste à table : il ignore toujours qui est son allié, et ralentit quelqu'un à chaque tour.
  async gardeAVue(s) {
    const cibles = this.sieges.filter((x) => !x.demasque).map((x) => x.i);
    this.dire(`${s.nom} est en garde à vue et cherche quelqu’un à intimider`, { dossier: null, de: null, possibles: [] }, this.humain(s) ? 25000 : null); this.montrerTous();
    const r = await this.demander(s, { type: 'intimider', cibles }, 25000, (m) => cibles.includes(m.s) && { s: m.s }, () => ({ s: hasard(cibles) }));
    const c = this.sieges[r.s]; c.bloque = true;
    this.dire(`${s.nom} fait trembler ${c.nom}, qui ne bougera pas au prochain tour`, {}, null); this.jeu.fx('mauvais'); await this.jeu.attendre(3000);
  }

  async interroger(s, a) {
    const { jeu, sieges } = this;
    const cartes = this.phase === 1 ? [{ t: 's', i: a.s }, { t: 'a', i: a.a }, { t: 'l', i: s.piece }] : [{ t: 's', i: a.s }, { t: 's', i: a.s2 }];
    if (!sieges[a.s].demasque) sieges[a.s].piece = s.piece;
    const P = this.affaire.pieces[s.piece], question = this.phase === 1 ? `Et si c’était ${sieges[a.s].nom}, avec ${this.affaire.armes[a.a].avec}, ${P.dans} ?` : `Qui peut disculper ${sieges[a.s].nom} ou ${sieges[a.s2].nom} ?`;
    const dossier = { type: 'question', de: s.i, titre: question, cartes, reponses: [], fin: null };
    this.dire(`${s.nom} interroge la table`, { dossier }, null); jeu.fx('indice'); this.montrerTous();
    await jeu.attendre(2600);
    if (this.coupure && !s.objets.loupe) {
      this.coupure = false; dossier.fin = 'noir'; jeu.fx('noir'); this.maj({ dossier });
      this.noter(`${s.nom} : ${question} Une coupure de courant a empêché toute réponse.`, cartes);
      await jeu.attendre(5200); this.maj({ dossier: null }); return;
    }
    // Tout le monde répond en même temps sur son téléphone. La télé dévoile les réponses d'un coup, pour que personne
    // ne se trahisse en hésitant. Chacun montre une seule carte, même s'il en a plusieurs.
    const loupe = !!s.objets.loupe, suite = [...sieges.slice(s.i + 1), ...sieges.slice(0, s.i)], rep = {}; s.objets.loupe = false;
    dossier.prets = []; this.maj({ dossier }, 30000);
    await Promise.all(suite.map(async (x) => {
      const tient = x.main.filter((c) => cartes.some((k) => cle(k) === cle(c)));
      rep[x.i] = await this.demander(x, { type: 'refuter', de: s.i, cartes, tient, mentir: !!(x.pouvoirs.mensonge && tient.length && !x.demasque && !loupe), loupe }, 30000,
        (m) => (!tient.length || loupe ? m.rien && { rien: true } : m.mentir && x.pouvoirs.mensonge && !x.demasque ? { mentir: true } : tient.some((c) => cle(c) === m.c) && { carte: tient.find((c) => cle(c) === m.c) }),
        () => (tient.length && !loupe ? x.cerveau.refuter(tient) : { rien: true }), [700, 2600]);
      rep[x.i].cartes = loupe ? tient : rep[x.i].carte ? [rep[x.i].carte] : [];
      dossier.prets.push(x.i); this.maj({ dossier });
    }));
    this.maj({ dossier }, null); await jeu.attendre(500);
    const montres = [];
    for (const x of suite) {
      const r = rep[x.i]; if (r.mentir) x.pouvoirs.mensonge = false;
      if (r.cartes.length) { r.cartes.forEach((c) => { montres.push({ x, c }); x.montrees.add(cle(c)); this.voir(s, c, x.i); }); jeu.fx('carte'); } else jeu.fx('tic');
      dossier.reponses.push({ i: x.i, r: r.cartes.length ? 'montre' : 'rien' }); this.maj({ dossier }); await jeu.attendre(380);
    }
    const qui = [...new Set(montres.map((v) => v.x))]; dossier.fin = qui.length ? 'montre' : 'personne';
    if (qui.length) {
      this.avertir(s, qui.length > 1 ? 'On te montre des cartes' : `${qui[0].nom} te montre une carte`, montres.map((v) => `${this.nomCarte(v.c)} (chez ${v.x.nom})`).join(', ') + ' : hors de cause.', montres.map((v) => v.c));
      this.noter(`${s.nom} : ${question} Ont montré une carte : ${qui.map((x) => x.nom).join(', ')}.`, cartes);
      sieges.forEach((x) => { if (x !== s) for (const h of qui) if (x !== h) x.cerveau.observer(h.i, cartes); });
      // Oreille indiscrète : un autre joueur voit aussi les cartes.
      const espion = sieges.find((x) => x.objets.oreille && x !== s && !x.demasque && montres.some((v) => v.x !== x));
      if (espion) { const l = montres.filter((v) => v.x !== espion); espion.objets.oreille = false; l.forEach((v) => this.voir(espion, v.c, v.x.i)); this.avertir(espion, 'Tu as tendu l’oreille', `${s.nom} vient de voir ${l.length > 1 ? 'ces cartes' : 'cette carte'}.`, l.map((v) => v.c)); }
    } else { this.noter(`${s.nom} : ${question} Personne n’a rien montré.`, cartes); jeu.fx('mystere'); }
    s.cerveau.conclure(cartes, qui.length);
    this.maj({ dossier }, null); this.montrerTous();
    await jeu.attendre(this.humain(s) ? 4200 : 2800); this.maj({ dossier: null });
  }

  // Chaque pièce ne se fouille qu'une fois : une preuve, ou un objet utile.
  async fouiller(s) {
    const { jeu } = this, P = this.affaire.pieces[s.piece]; this.fouillees.push(s.piece);
    this.dire(`${s.nom} fouille ${P.dans}…`, { dossier: { type: 'fouille', de: s.i, titre: `${s.nom} fouille ${P.dans}`, piece: s.piece } }, null); jeu.fx('tambourin'); this.montrerTous();
    await jeu.attendre(2400);
    const inconnues = this.sieges.filter((x) => x !== s).flatMap((x) => x.main.map((c) => ({ c, x }))).filter(({ c }) => this.vues[s.i][cle(c)] == null && !this.ecartees.some((e) => cle(e) === cle(c)));
    let texte;
    if (inconnues.length && Math.random() < 0.6) {
      const { c, x } = hasard(inconnues); this.voir(s, c, x.i, true); texte = 'trouve une preuve et la garde pour soi';
      this.avertir(s, 'Tu trouves une preuve !', `${this.nomCarte(c)} : hors de cause. C’est ${x.nom} qui a cette carte.`, [c]);
    } else {
      const o = hasard(['loupe', 'passe', 'oreille'].filter((k) => !s.objets[k])) || 'loupe'; s.objets[o] = true; texte = 'empoche un objet';
      this.avertir(s, { loupe: 'Tu trouves une loupe', passe: 'Tu trouves un passe-partout', oreille: 'Tu trouves un cornet acoustique' }[o], { loupe: 'À ta prochaine question, chacun te montre toutes ses cartes concernées, et personne ne peut mentir.', passe: 'Tu pourras aller une fois dans n’importe quelle pièce.', oreille: 'Les prochaines cartes montrées à un autre, tu les verras aussi.' }[o]);
    }
    this.noter(`${s.nom} a fouillé ${P.dans} et ${texte}.`);
    this.dire(`${s.nom} ${texte}`, { dossier: { type: 'fouille', de: s.i, titre: `${s.nom} ${texte}`, piece: s.piece, trouve: true } }, null); jeu.fx('bon');
    await jeu.attendre(2800); this.maj({ dossier: null });
  }

  async accuser(s, a) {
    const { jeu, solution: S } = this, cible = this.sieges[a.s], un = this.phase === 1;
    const cartes = un ? [{ t: 's', i: a.s }, { t: 'a', i: a.a }, { t: 'l', i: a.l }] : [{ t: 's', i: a.s }];
    const phrase = un ? `J’accuse ${cible.nom}, avec ${this.affaire.armes[a.a].avec}, ${this.affaire.pieces[a.l].dans} !` : `J’accuse ${cible.nom} d’être l’autre coupable !`;
    const dossier = { type: 'accusation', de: s.i, titre: phrase, cartes, verdict: null };
    this.dire(`${s.nom} porte une accusation`, { dossier }, null); this.montrerTous(); jeu.fx('accuse');
    await jeu.attendre(4200); jeu.fx('tambour'); await jeu.attendre(3000);
    const juste = !!cible.role && (!un || (a.a === S.a && a.l === S.l));
    dossier.verdict = juste; this.noter(`${s.nom} : ${phrase} ${juste ? 'C’était vrai.' : 'C’était faux.'}`, cartes);
    if (!juste) {
      s.discredite = true; s.points += POINTS.faux; dossier.texte = un ? 'Au moins un des trois éléments est faux. Accusation refusée !' : `${cible.nom} n’y est pour rien.`; jeu.fx('mauvais'); this.maj({ dossier });
      if (!un) { this.ecartees.push({ t: 's', i: a.s }); this.sieges.forEach((x) => x.cerveau.apprendre({ t: 's', i: a.s }, true)); }
      await jeu.attendre(5200); this.maj({ dossier: null }); return;
    }
    const reste = this.sieges.find((x) => x.role && !x.demasque && x !== cible);
    cible.demasque = true; cible.discredite = false; s.points += un ? POINTS.premier : POINTS.second; s.j.stats.demasques = (s.j.stats.demasques || 0) + 1;
    s.trahison = !!s.role; jeu.fx('cymbale');
    dossier.aveu = cible.mobile; dossier.reste = !!reste;
    dossier.texte = reste ? 'Mais quelqu’un d’autre est dans le coup, et personne ne sait qui.' : un ? 'Personne d’autre n’est en cause. Affaire classée !' : 'Les deux coupables sont tombés. Affaire classée !';
    if (reste) {
      this.phase = 2; this.mancheDemasque = this.manche; this.sieges.forEach((x) => { x.discredite = false; });
      if (s.role) this.avertir(s, 'Tu viens de livrer ton propre allié', 'Tu ne le savais pas. Personne d’autre ne le sait. À toi de tenir seul jusqu’à minuit.');
      else if (reste) this.avertir(reste, 'Ton allié vient de tomber', `C’était ${cible.nom}, qui ne sait toujours pas que c’est toi. Tiens jusqu’à minuit.`);
      this.noter(`${cible.nom} est démasqué${cible.genre === 'f' ? 'e' : ''}. L’autre coupable court toujours, et chacun peut de nouveau accuser.`);
    } else this.fini = true;
    this.maj({ dossier }); this.montrerTous();
    await jeu.attendre(9500, { passable: true }); this.maj({ dossier: null });
  }

  // ───── Événements entre deux tours ─────
  programmer() {
    const premiers = melanger(['temoignage', 'lettres', 'noir', 'vote', 'regards', 'indiscretion']), l = [];
    while (l.length < this.nb) l.push(...(l.length ? melanger(['temoignage', 'lettres', 'regards', 'vote', 'noir']) : premiers));
    return l;
  }
  async evenement(type) {
    const { jeu, sieges } = this; this.tour = null; jeu.fx('evenement');
    const annonce = (titre, texte, icone, ms = 6500, plus = {}) => { this.noter(`${titre}. ${texte}`, plus.cartes || []); return this.panneau({ type: 'evenement', titre, texte, icone, ...plus }, ms); };
    const cachees = () => sieges.flatMap((x) => x.main.map((c) => ({ c, x }))).filter(({ c }) => !this.ecartees.some((e) => cle(e) === cle(c)));
    if (type === 'temoignage') {
      const l = cachees().filter(({ c }) => c.t !== 's' && this.phase === 1), q = l.length ? hasard(l) : hasard(cachees());
      if (!q) return;
      this.ecartees.push(q.c); sieges.forEach((s) => { if (s !== q.x) this.voir(s, q.c, q.x.i, true); });
      return annonce(hasard(['Un témoin parle', 'Le rapport du médecin', 'Une photo oubliée']), `${this.nomCarte(q.c)} : hors de cause, c’est certain.`, 'quisuisje', 7000, { cartes: [q.c] });
    }
    if (type === 'lettres') {
      for (const s of sieges) { const l = cachees().filter(({ c, x }) => x !== s && this.vues[s.i][cle(c)] == null); if (!l.length) continue; const { c, x } = hasard(l); this.voir(s, c, x.i); this.avertir(s, 'Une lettre glissée sous ta porte', `${this.nomCarte(c)} : hors de cause. La carte est chez ${x.nom}.`, [c]); }
      return annonce('Des lettres sous les portes', 'Chacun reçoit une information secrète sur son téléphone.', 'bluff', 6500);
    }
    if (type === 'noir') {
      sieges.forEach((s) => { if (!s.demasque) s.piece = Math.floor(Math.random() * 9); }); jeu.fx('noir');
      return annonce('Tout s’éteint !', 'Quand la lumière revient, plus personne n’est à sa place.', 'eclair', 6000);
    }
    if (type === 'regards') {
      sieges.forEach((s, k) => { const v = sieges[(k + 1) % sieges.length], c = hasard(v.main); if (!c) return; this.voir(s, c, v.i); this.avertir(s, `Tu aperçois une carte de ${v.nom}`, `${this.nomCarte(c)} : hors de cause.`, [c]); });
      return annonce('Regards indiscrets', 'Chacun aperçoit une carte de son voisin suivant.', 'soleil', 6500);
    }
    if (type === 'indiscretion') {
      // Un mot pour chacun. Les coupables apprennent qui n'est pas leur allié, les autres reçoivent un alibi : même écran pour tous.
      for (const s of sieges) {
        const l = sieges.filter((x) => x !== s && !x.role && this.vues[s.i]['s' + x.i] == null && !x.demasque); if (!l.length) continue; const x = hasard(l);
        s.cerveau.apprendre({ t: 's', i: x.i }); s.marques['s' + x.i] = 'x';
        this.avertir(s, 'On te souffle un nom', s.role && this.solution.complice != null ? `${x.nom} n’est pas ton allié.` : `${x.nom} n’a rien à se reprocher.`, [{ t: 's', i: x.i }]);
      }
      return annonce('Des murmures dans le couloir', 'Chacun entend un nom, rien que pour lui.', 'mots', 6500);
    }
    return this.vote();
  }
  // Tout le monde vote en secret : le plus suspect montre une de ses cartes à toute la table.
  async vote() {
    const { jeu, sieges } = this, cibles = sieges.filter((x) => !x.demasque).map((x) => x.i), voix = {};
    const d = { type: 'vote', titre: 'Qui est le plus louche ?', texte: 'Votez en secret. Le plus suspect devra montrer une de ses cartes à tous.', icone: 'tribunal', votes: 0, sur: sieges.length };
    this.maj({ dossier: d, msg: '' }, 35000);
    await Promise.all(sieges.map(async (s) => { const r = await this.demander(s, { type: 'voter', cibles: cibles.filter((i) => i !== s.i) }, 35000, (m) => cibles.includes(m.s) && m.s !== s.i && { s: m.s }, () => ({ s: this.humain(s) ? null : s.cerveau.voter() }), [1500, 6000]); if (r.s != null) voix[r.s] = (voix[r.s] || 0) + 1; d.votes++; this.maj({ dossier: d }); }));
    const max = Math.max(0, ...Object.values(voix)), x = max ? sieges[+hasard(Object.keys(voix).filter((k) => voix[k] === max))] : null;
    if (!x) return this.maj({ dossier: null }, null);
    const l = x.main.filter((c) => !this.ecartees.some((e) => cle(e) === cle(c))), c = l.length ? hasard(l) : null;
    if (c) { this.ecartees.push(c); sieges.forEach((s) => { if (s !== x) this.voir(s, c, x.i, true); }); }
    this.noter(`Vote : ${x.nom} est le plus suspect.${c ? ` Sa carte : ${this.nomCarte(c)}, hors de cause.` : ''}`, c ? [c] : []);
    jeu.fx('gong'); this.maj({ dossier: { ...d, fini: true, elu: x.i, voix, titre: `${x.nom} a l’air louche`, texte: c ? 'Voici une de ses cartes. Elle est hors de cause.' : 'Mais il ne lui reste rien à montrer.', cartes: c ? [c] : [] } }, null); this.montrerTous();
    await jeu.attendre(7500, { passable: true }); this.maj({ dossier: null });
  }

  // ───── Minuit : dernier verdict secret, puis la vérité ─────
  async minuit() {
    const { jeu, sieges } = this; this.manche = this.nb + 1; this.verdicts = {};
    this.maj({ msg: '', dossier: { type: 'evenement', titre: 'Minuit moins une !', texte: 'Dernière chance. Écrivez votre verdict en secret sur vos téléphones.', icone: 'finale' } }, 50000); jeu.fx('gong');
    await Promise.all(sieges.map(async (s) => {
      if (s.demasque) return;
      this.verdicts[s.i] = await this.demander(s, { type: 'verdict' }, 50000, (m) => this.carteValide('s', m.s) && m.s !== s.i && (this.phase === 2 || (this.carteValide('a', m.arme) && this.carteValide('l', m.l))) && { s: m.s, a: m.arme, l: m.l }, () => (this.humain(s) ? {} : s.cerveau.verdict()), [1500, 6000]);
    }));
    this.sieges.forEach((s) => { if (!s.j.bot) jeu.ecran(s.j, 'attente', { titre: 'Minuit sonne…', texte: 'Regarde la télé' }); });
    jeu.tele('minuit', { annee: annee() }, null); await jeu.attendre(14500);
  }
  async denouement() {
    const { jeu, sieges, solution: S, affaire } = this, c = sieges[S.s], k = S.complice == null ? null : sieges[S.complice];
    const libres = [c, k].filter((x) => x && !x.demasque), lignes = [];
    const V = this.verdicts || {};
    for (const s of sieges) {
      const det = [];
      if (s.points) det.push(s.points > 0 ? 'a démasqué un coupable' : 'a accusé à tort');
      if (s.role) {
        if (!s.demasque) { s.points += POINTS.cavale; det.push('s’en sort sans être démasqué' + (s.genre === 'f' ? 'e' : '')); s.j.stats.cavale = 1; }
        const autre = s === c ? k : c; if (autre && !autre.demasque) { s.points += POINTS.allie; det.push('son allié court toujours'); }
        if (s.trahison) det.push('a livré son propre allié');
      } else {
        if (!libres.length) { s.points += POINTS.equipe; det.push('affaire résolue'); }
        const v = V[s.i];
        if (v) { let n = 0; if (v.s != null && sieges[v.s].role && !sieges[v.s].demasque) { s.points += POINTS.nom; n++; } if (this.phase === 1) { if (v.a === S.a) { s.points += POINTS.detail; n++; } if (v.l === S.l) { s.points += POINTS.detail; n++; } } if (n) det.push(`verdict juste sur ${n} point${n > 1 ? 's' : ''}`); }
      }
      lignes.push({ i: s.i, detail: det.join(', ') || 'n’a rien prouvé', niveau: s.j.bot ? NIVEAUX[s.cerveau.niveau].nom : null });
    }
    // Les pénalités ne descendent jamais sous zéro.
    for (const s of sieges) { s.points = Math.max(0, s.points); s.j.score = 0; jeu.gagner(s.j, s.points); }
    lignes.forEach((l) => { l.points = sieges[l.i].points; }); lignes.sort((a, b) => b.points - a.points);
    const verite = `${c.nom} a frappé avec ${affaire.armes[S.a].avec}, ${affaire.pieces[S.l].dans}.`;
    const suite = k ? `${k.nom} ${hasard(SERVICES)}, sans savoir pour qui.` : `${c.nom} a agi sans aucune aide.`;
    jeu.diffuserJoueurs();
    sieges.forEach((s) => { if (!s.j.bot) jeu.ecran(s.j, 'resultat', { ok: s.points > 0, points: s.points, titre: s.role ? (s.demasque ? 'Démasqué !' : 'Tu t’en sors !') : libres.length ? 'Le mystère t’a échappé' : 'Affaire résolue !', texte: verite }); });
    jeu.tele('verite', { affaire: this.affaireFiche(), sieges: this.siegesPublics(), coupable: c.i, complice: k ? k.i : null, arme: S.a, piece: S.l, mobile: c.mobile, verite, suite, resolue: !libres.length, libres: libres.map((x) => x.i), lignes, annee: annee() }, 30000);
    await jeu.attendre(30000, { passable: true });
  }
}
const annee = () => { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); };

// Réponses d'un joueur simulé, pour les essais automatiques : mêmes décisions que l'ordinateur, mais par le téléphone.
function simuler(jeu, j, nom, data, faire) {
  const p = jeu.enquete; if (!p) return;
  if (nom === 'casting') {
    if (!data.moi) { const l = data.persos.map((x, i) => (x.libre ? i : -1)).filter((i) => i >= 0); faire(600 + Math.random() * 800, { a: 'enq-perso', i: hasard(l) }); } else if (!data.moi.pret) { faire(300, { a: 'enq-look', look: { ...data.moi.look, chapeau: 'cone' }, nom: 'Test ' + j.nom }); faire(900, { a: 'enq-pret' }); }
    return;
  }
  const s = p.sieges.find((x) => x.j === j), a = data.action; if (data.avis) faire(300, { a: 'enq-vu', n: data.avis.n });
  if (!a || !s || s.simule === a) return; s.simule = a; const env = (m) => faire(700 + Math.random() * 900, { ...m, a: 'enq-rep' }), C = s.cerveau;
  if (a.type === 'secret') env({ ok: true });
  if (a.type === 'aller') env({ i: C.deplacer(a.possibles) });
  if (a.type === 'agir') { const x = C.agir(); env({ ...x, arme: x.a }); }
  if (a.type === 'refuter') { if (!a.tient.length) env({ rien: true }); else { const r = C.refuter(a.tient); env(r.mentir ? { mentir: true } : { c: cle(r.carte) }); } }
  if (a.type === 'intimider') env({ s: hasard(a.cibles) });
  if (a.type === 'voter') env({ s: hasard(a.cibles) });
  if (a.type === 'verdict') { const v = C.verdict(); env({ s: v.s, arme: v.a ?? 0, l: v.l ?? 0 }); }
}
async function jouer(jeu, { nb }) { jeu.enquete = new Enquete(jeu, nb); await jeu.enquete.jouer(); }
const LISTE = AFFAIRES.map((a) => ({ id: a.id, titre: a.titre, lieu: a.lieu, accroche: a.accroche, fond: a.fond, pieces: a.pieces, portes: a.portes, secrets: a.secrets }));
module.exports = { jouer, simuler, annee, LISTE, Enquete };
