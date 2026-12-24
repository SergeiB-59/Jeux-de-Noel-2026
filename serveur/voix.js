// Voix du présentateur : la voix française de Windows fabrique un vrai son, que la page télé joue comme la musique.
// La voix du navigateur, elle, sort directement sur le PC et n'est pas transmise quand on diffuse l'onglet sur une télé.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
class Voix {
  constructor() {
    this.etat = 'absente'; this.n = 0; this.attente = 0; this.memoire = new Map(); this.relances = 0;
    // VOIX_COMMANDE remplace PowerShell pour les essais hors de Windows.
    this.commande = process.env.VOIX_COMMANDE || (process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe') : null);
    if (this.commande) this.demarrer();
  }
  demarrer() {
    try {
      this.etat = 'demarre';
      const dossier = this.dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'minuit-voix-'));
      const p = spawn(this.commande, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', process.env.VOIX_SCRIPT || path.join(__dirname, 'voix.ps1'), dossier, String(process.pid)], { stdio: 'ignore', windowsHide: true });
      let fini = false;
      const fin = (raison) => {
        if (fini) return; fini = true;
        const marche = this.etat === 'prete'; this.etat = 'absente';
        try { raison = fs.readFileSync(path.join(dossier, 'echec'), 'utf8'); } catch {}
        fs.rm(dossier, { recursive: true, force: true }, () => {});
        if (marche && this.relances++ < 3) return this.demarrer();
        console.log(`  Voix : celle du navigateur (${raison}).`);
      };
      p.on('error', (e) => fin(e.message)); p.on('exit', (c) => fin('arrêt ' + c));
      process.once('exit', () => { p.kill(); fs.rmSync(dossier, { recursive: true, force: true }); });
      const guette = setInterval(() => {
        if (fini) return clearInterval(guette);
        if (!fs.existsSync(path.join(dossier, 'pret'))) return;
        clearInterval(guette); this.etat = 'prete';
        console.log(`  Voix : ${fs.readFileSync(path.join(dossier, 'pret'), 'utf8') || 'Windows'}`);
      }, 100);
    } catch (e) { this.etat = 'absente'; console.log(`  Voix : celle du navigateur (${e.message}).`); }
  }
  // Rend le son (WAV) d'un texte, ou null si ce n'est pas possible.
  async dire(texte) {
    if (this.memoire.has(texte)) return this.memoire.get(texte);
    if (this.attente >= 6) return null;
    this.attente++;
    try {
      const t0 = Date.now();
      while (this.etat === 'demarre' && Date.now() - t0 < 3000) await pause(50);
      if (this.etat !== 'prete') return null;
      const base = path.join(this.dossier, String(++this.n).padStart(6, '0'));
      fs.writeFileSync(base + '.ecrit', texte); fs.renameSync(base + '.ecrit', base + '.txt');
      while (Date.now() - t0 < 6000) {
        if (fs.existsSync(base + '.wav')) {
          const son = fs.readFileSync(base + '.wav'); fs.rm(base + '.wav', { force: true }, () => {});
          this.memoire.set(texte, son); if (this.memoire.size > 30) this.memoire.delete(this.memoire.keys().next().value);
          return son;
        }
        if (this.etat !== 'prete' || fs.existsSync(base + '.non')) return null;
        await pause(20);
      }
      fs.rm(base + '.txt', { force: true }, () => {});
      return null;
    } catch { return null; } finally { this.attente--; }
  }
}
module.exports = { Voix };
