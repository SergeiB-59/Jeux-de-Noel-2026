// Photos des joueurs et images choisies depuis le PC. Elles restent dans le dossier de données du jeu.
// Un avatar photo s'écrit « img-<empreinte>~<personnage> » : le personnage donne sa couleur au joueur.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PLACES = 4, POIDS_MAX = 150000;
const base = (a) => String(a).split('~')[1] || a;
const image = (a) => (String(a).startsWith('img-') ? String(a).split('~')[0] : null);

class Photos {
  constructor(dossier) {
    this.dossier = path.join(dossier, 'photos'); this.places = Array(PLACES).fill(null); this.donnees = {};
    try { const l = JSON.parse(fs.readFileSync(path.join(this.dossier, 'places.json'), 'utf8')); if (Array.isArray(l)) this.places = this.places.map((_, i) => (this.lire(l[i]) ? l[i] : null)); } catch {}
  }
  valide(id) { return /^img-[0-9a-f]{12}$/.test(id); }
  // Renvoie l'image sous forme d'adresse « data: », ou null.
  lire(id) {
    if (!this.valide(id)) return null;
    if (!this.donnees[id]) { try { this.donnees[id] = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(this.dossier, id + '.jpg')).toString('base64'); } catch { return null; } }
    return this.donnees[id];
  }
  // N'accepte que de petites images JPEG, déjà recadrées par le navigateur.
  garder(data) {
    const m = typeof data === 'string' && data.length < POIDS_MAX && /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(data); if (!m) return null;
    const octets = Buffer.from(m[1], 'base64'); if (octets.length < 100 || octets[0] !== 0xff || octets[1] !== 0xd8) return null;
    const id = 'img-' + crypto.createHash('sha256').update(octets).digest('hex').slice(0, 12);
    this.donnees[id] = data;
    try { fs.mkdirSync(this.dossier, { recursive: true }); fs.writeFileSync(path.join(this.dossier, id + '.jpg'), octets); } catch (e) { console.error('Photo non sauvegardée :', e.message); }
    return id;
  }
  placer(i, id) {
    if (!(i >= 0 && i < PLACES)) return; this.places[Math.floor(i)] = id;
    try { fs.mkdirSync(this.dossier, { recursive: true }); fs.writeFileSync(path.join(this.dossier, 'places.json'), JSON.stringify(this.places)); } catch (e) { console.error('Images non sauvegardées :', e.message); }
  }
  // Efface les photos qui ne servent plus à personne.
  ranger(utiles) {
    const garde = new Set([...this.places, ...utiles]); let l = []; try { l = fs.readdirSync(this.dossier); } catch { return; }
    for (const f of l) { const id = f.replace(/\.jpg$/, ''); if (this.valide(id) && !garde.has(id)) { try { fs.unlinkSync(path.join(this.dossier, f)); } catch {} delete this.donnees[id]; } }
  }
}
module.exports = { Photos, base, image };
