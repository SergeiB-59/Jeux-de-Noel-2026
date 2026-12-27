// Ce que sait et décide un personnage joué par l'ordinateur. Chacun reçoit un niveau au hasard :
// il oublie plus ou moins, déduit plus ou moins, et n'a pas le droit d'accuser en début de partie.
const { melanger, hasard } = require('../contenu/reserve');
const NIVEAUX = {
  1: { nom: 'Tête en l’air', memoire: 0.5, logique: false, flair: 0.45, preuve: 1.5, seuil: [0.75, 0.95], audace: 0.3 },
  2: { nom: 'Appliqué', memoire: 0.82, logique: false, flair: 0.8, preuve: 1.2, seuil: [0.65, 0.9], audace: 0.45 },
  3: { nom: 'Fin limier', memoire: 1, logique: true, flair: 1, preuve: 1, seuil: [0.6, 0.8], audace: 0.65 },
};
const alea = (a, b) => a + Math.random() * (b - a);
const cle = (c) => c.t + c.i;

class Cerveau {
  constructor(p, s, niveau = hasard([1, 1, 2, 2, 2, 3])) {
    this.p = p; this.s = s; this.niveau = niveau; this.N = NIVEAUX[niveau];
    this.exclus = new Set(); this.contraintes = []; this.soupcon = {};
    this.seuil = alea(...this.N.seuil);
    s.main.forEach((c) => this.exclus.add(cle(c)));
    if (!s.role) this.exclus.add('s' + s.i);
    if (s.role === 'coupable') for (const t of ['a', 'l']) for (let i = 0; i < p.taille(t); i++) if (i !== p.solution[t]) this.exclus.add(t + i);
  }
  // Une carte vue disculpe ce qu'elle montre. Une tête en l'air en oublie la moitié.
  apprendre(c, sur = false) { if (sur || Math.random() < this.N.memoire) { this.exclus.add(cle(c)); this.deduire(); } }
  // « h a montré une de ces trois cartes » : si deux sont ailleurs, c'est la troisième.
  observer(h, cartes) { if (this.N.logique && h !== this.s.i) { this.contraintes.push({ h, cartes }); this.deduire(); } }
  // Après sa propre question : une carte que personne n'a montrée est suspecte, surtout si peu de gens ont répondu.
  // Un mensonge le trompe, comme il tromperait un vrai joueur.
  conclure(cartes, nbMontres) {
    if (Math.random() > this.N.flair) return;
    for (const c of cartes) if (!this.exclus.has(cle(c))) this.soupcon[cle(c)] = (this.soupcon[cle(c)] || 0) + (nbMontres ? 1 / (1 + nbMontres * 0.5) : 1.2);
  }
  deduire() {
    if (!this.N.logique) return;
    for (const k of this.contraintes) {
      const reste = k.cartes.filter((c) => !this.vuChez(c, k.h));
      if (reste.length === 1) this.exclus.add(cle(reste[0]));
    }
  }
  vuChez(c, h) { const v = this.p.vues[this.s.i][cle(c)]; return this.s.main.some((m) => cle(m) === cle(c)) || (v != null && v !== h); }
  candidats(t) {
    const l = [];
    for (let i = 0; i < this.p.taille(t); i++) if (!this.exclus.has(t + i) && !(t === 's' && (i === this.s.i || this.p.sieges[i].demasque))) l.push(i);
    return l;
  }
  poids(t, i) { return this.soupcon[t + i] || 0; }
  // Le plus suspect d'abord.
  choisir(t) { const l = melanger(this.candidats(t)); if (!l.length) return null; return l.sort((a, b) => this.poids(t, b) - this.poids(t, a))[0]; }
  // Pour une question : ce dont il ne sait encore rien.
  aVerifier(t) { const l = melanger(this.candidats(t)); if (!l.length) return null; return l.sort((a, b) => this.poids(t, a) - this.poids(t, b))[0]; }
  // Ce qu'il tient pour vrai : le seul candidat restant, ou ceux qui sont restés sans réponse assez souvent.
  convictions(t) { const l = this.candidats(t), f = l.filter((i) => this.poids(t, i) >= this.N.preuve); return f.length ? f : l; }

  accusation() {
    const { p, s } = this, reste = p.nbCoupablesAnnonce(); // null quand personne ne sait s'il y a un complice
    if (s.discredite || s.demasque) return null;
    const temps = p.manche / p.nb;
    if (temps < this.seuil) return null;
    if (p.phase === 2 && p.manche <= p.mancheDemasque) return null;
    const S = this.convictions('s'), A = p.phase === 1 ? this.convictions('a') : [0], L = p.phase === 1 ? this.convictions('l') : [0];
    if (!S.length || !A.length || !L.length) return null;
    // Un coupable préfère se taire. Il se trompe parfois exprès, pour brouiller les pistes.
    if (s.role) { if (temps > 0.7 && Math.random() < 0.08) return { s: hasard(S), a: hasard(A), l: hasard(L) }; return null; }
    const sur = A.length === 1 && L.length === 1 && S.length <= (reste || 1);
    const derniere = p.manche >= p.nb;
    if (sur ? Math.random() < this.N.audace : derniere && S.length * A.length * L.length <= 4 && Math.random() < 0.35) return { s: this.choisir('s'), a: this.choisir('a') ?? 0, l: this.choisir('l') ?? 0 };
    return null;
  }
  deplacer(possibles) {
    const ici = this.s.piece, voulues = this.p.phase === 1 ? this.candidats('l').filter((i) => !this.poids('l', i)) : [];
    const fouille = possibles.filter((i) => !this.p.fouillees.includes(i));
    const l = possibles.filter((i) => voulues.includes(i) && i !== ici);
    if (l.length && Math.random() < 0.3 + this.N.flair * 0.6) return hasard(l);
    if (fouille.length && Math.random() < 0.7) return hasard(fouille);
    return hasard(possibles);
  }
  agir() {
    const { p, s } = this;
    if (s.demasque) return { type: 'intimider', s: hasard(p.sieges.filter((x) => !x.demasque && x !== s)).i };
    const acc = this.accusation(); if (acc) return { type: 'accuser', ...acc };
    if (!p.fouillees.includes(s.piece) && Math.random() < (this.candidats('l').includes(s.piece) ? 0.25 : 0.6)) return { type: 'fouiller' };
    const flou = Math.random() > this.N.flair, tous = p.sieges.filter((x) => !x.demasque).map((x) => x.i);
    const s1 = flou ? hasard(tous) : this.aVerifier('s') ?? hasard(tous);
    if (p.phase === 2) { const autres = tous.filter((i) => i !== s1), l = this.candidats('s').filter((i) => i !== s1); return { type: 'interroger', s: s1, s2: l.length && !flou ? hasard(l) : hasard(autres) }; }
    return { type: 'interroger', s: s1, a: flou ? Math.floor(Math.random() * 6) : this.aVerifier('a') ?? Math.floor(Math.random() * 6) };
  }
  // Montre de préférence une carte déjà montrée. Un coupable ment quand la question le menace.
  refuter(cartes) {
    if (this.s.pouvoirs.mensonge && Math.random() < 0.16 + 0.3 * (this.p.manche / this.p.nb)) return { mentir: true };
    const deja = cartes.filter((c) => this.s.montrees.has(cle(c)));
    return { carte: hasard(deja.length && this.niveau > 1 ? deja : cartes) };
  }
  voter() { return this.choisir('s') ?? hasard(this.p.sieges.filter((x) => x !== this.s && !x.demasque)).i; }
  verdict() { const p = this.p; return { s: this.voter(), a: p.phase === 1 ? this.choisir('a') : null, l: p.phase === 1 ? this.choisir('l') : null }; }
}
module.exports = { Cerveau, NIVEAUX, cle };
