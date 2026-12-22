// Classement général conservé d'une partie à l'autre dans donnees/classement.json
const fs = require('fs');
const path = require('path');
const BAREME = [10, 7, 5, 4, 3, 2, 1, 1];
const cle = (nom) => nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

class Registre {
  constructor(dossier) {
    this.dossier = dossier;
    this.fichier = path.join(dossier, 'classement.json');
    this.donnees = { joueurs: {}, parties: 0, vus: {} };
    try {
      const lu = JSON.parse(fs.readFileSync(this.fichier, 'utf8'));
      this.donnees = { ...this.donnees, ...lu };
    } catch (e) {
      if (e.code !== 'ENOENT') {
        // Fichier abîmé : on le garde de côté plutôt que de l'écraser.
        try { fs.renameSync(this.fichier, this.fichier + '.abime-' + Date.now()); } catch {}
      }
    }
  }
  sauver() {
    try {
      fs.mkdirSync(this.dossier, { recursive: true });
      fs.writeFileSync(this.fichier + '.tmp', JSON.stringify(this.donnees, null, 1));
      fs.renameSync(this.fichier + '.tmp', this.fichier);
    } catch (e) { console.error('Classement non sauvegardé :', e.message); }
  }
  // classes : joueurs triés du premier au dernier (les lutins de l'ordinateur ne comptent pas)
  enregistrer(classes) {
    classes.forEach((j, rang) => {
      if (j.bot) return;
      const f = Object.assign(Object.create(null), { nom: j.nom, points: 0, parties: 0, victoires: 0, record: 0, eclats: 0 }, this.donnees.joueurs[cle(j.nom)]);
      f.nom = j.nom; f.avatar = j.avatar; f.parties++;
      f.points += BAREME[rang] || 1;
      if (rang === 0) f.victoires++;
      f.record = Math.max(f.record, j.score);
      f.eclats += j.eclats.length;
      this.donnees.joueurs[cle(j.nom)] = f;
    });
    this.donnees.parties++;
    this.sauver();
  }
  liste() {
    return Object.values(this.donnees.joueurs)
      .sort((a, b) => b.points - a.points || b.victoires - a.victoires || b.record - a.record).slice(0, 12);
  }
  effacer() { this.donnees.joueurs = {}; this.donnees.parties = 0; this.sauver(); }

  // Pioche des éléments en évitant ceux déjà vus lors des parties précédentes.
  piocher(tas, elements, n, id) {
    let vus = new Set(this.donnees.vus[tas] || []);
    let dispo = elements.filter((e) => !vus.has(id(e)));
    const pris = [];
    while (pris.length < n && pris.length < elements.length) {
      if (!dispo.length) { vus = new Set(pris.map(id)); dispo = elements.filter((e) => !vus.has(id(e))); }
      const [e] = dispo.splice(Math.floor(Math.random() * dispo.length), 1);
      pris.push(e); vus.add(id(e));
    }
    this.donnees.vus[tas] = [...vus];
    this.sauver();
    return pris;
  }
}
module.exports = { Registre };
