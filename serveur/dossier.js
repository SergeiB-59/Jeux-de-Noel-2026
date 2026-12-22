// Où vivent le classement, l'historique des questions vues et les thèmes personnels.
// Hors du dossier du jeu, pour qu'ils suivent d'une version à l'autre.
const fs = require('fs'), os = require('os'), path = require('path');

function dossierPersonnel() {
  const m = os.homedir();
  if (process.platform === 'win32') return path.join(process.env.APPDATA || path.join(m, 'AppData', 'Roaming'), 'Minuit moins une');
  if (process.platform === 'darwin') return path.join(m, 'Library', 'Application Support', 'Minuit moins une');
  return path.join(process.env.XDG_DATA_HOME || path.join(m, '.local', 'share'), 'minuit-moins-une');
}
const sousDossiers = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(d, e.name)); } catch { return []; } };

// Anciennes versions : les données étaient dans le dossier « donnees » du jeu. On cherche la plus récente
// à côté de ce jeu et dans Téléchargements, Bureau et Documents, seulement dans les dossiers « Minuit moins une ».
function anciennes(racine) {
  const m = os.homedir(), un = process.env.OneDrive;
  const bases = [racine, path.dirname(racine), path.dirname(path.dirname(racine))];
  for (const b of [m, un]) if (b) for (const n of ['Downloads', 'Téléchargements', 'Desktop', 'Bureau', 'Documents']) bases.push(path.join(b, n));
  const jeux = new Set([racine]);
  for (const b of new Set(bases)) for (const d of sousDossiers(b)) if (/minuit[-_ ]?moins/i.test(path.basename(d))) { jeux.add(d); for (const e of sousDossiers(d)) if (/minuit[-_ ]?moins/i.test(path.basename(e))) jeux.add(e); }
  return [...jeux].map((d) => path.join(d, 'donnees', 'classement.json'))
    .map((f) => { try { JSON.parse(fs.readFileSync(f, 'utf8')); return { f, t: fs.statSync(f).mtimeMs }; } catch { return null; } })
    .filter(Boolean).sort((a, b) => b.t - a.t);
}

function preparerDossier(racine) {
  const d = dossierPersonnel(), cible = path.join(d, 'classement.json');
  try {
    fs.mkdirSync(d, { recursive: true });
    if (!fs.existsSync(cible)) {
      const [a] = anciennes(racine);
      if (a) { fs.copyFileSync(a.f, cible); console.log('  Classement et historique récupérés depuis la version précédente.'); }
    }
    return d;
  } catch (e) { console.error('Dossier personnel inaccessible, données gardées dans le dossier du jeu :', e.message); return path.join(racine, 'donnees'); }
}
module.exports = { preparerDossier };
