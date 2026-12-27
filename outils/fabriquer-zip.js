// Fabrique dist/Minuit-moins-une-Nouvel-An-Windows.zip : le jeu et Node.js portable, sans rien à installer.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const DOSSIER = 'Minuit moins une - Nouvel An';
const VERSION = 'v22.20.0', racine = path.join(__dirname, '..'), dist = path.join(racine, 'dist'), but = path.join(dist, DOSSIER);
const curl = (url, f) => execFileSync('curl', ['-fsSL', '-o', f, url]);
fs.rmSync(but, { recursive: true, force: true }); fs.mkdirSync(path.join(but, 'moteur'), { recursive: true });
const exe = path.join(dist, `node-${VERSION}.exe`), base = `https://nodejs.org/dist/${VERSION}`;
if (!fs.existsSync(exe)) curl(`${base}/win-x64/node.exe`, exe);
curl(`${base}/SHASUMS256.txt`, path.join(dist, 'sommes.txt'));
const attendu = fs.readFileSync(path.join(dist, 'sommes.txt'), 'utf8').split('\n').find((l) => l.endsWith('  win-x64/node.exe')).split(' ')[0];
if (crypto.createHash('sha256').update(fs.readFileSync(exe)).digest('hex') !== attendu) { fs.rmSync(exe); throw new Error('Téléchargement de Node.js corrompu'); }
fs.copyFileSync(exe, path.join(but, 'moteur/node.exe'));
for (const d of ['serveur', 'public', 'node_modules/ws']) fs.cpSync(path.join(racine, d), path.join(but, d), { recursive: true });
fs.copyFileSync(path.join(racine, 'package.json'), path.join(but, 'package.json'));
fs.writeFileSync(path.join(but, 'Lancer le jeu.bat'), fs.readFileSync(path.join(racine, 'Lancer le jeu.bat'), 'utf8').replace(/\r?\n/g, '\r\n'));
fs.writeFileSync(path.join(but, 'LISEZ-MOI.txt'), '\ufeff' + fs.readFileSync(path.join(racine, 'README.md'), 'utf8').split('\n## Développement')[0].replace(/\r?\n/g, '\r\n'));
const zip = path.join(dist, 'Minuit-moins-une-Nouvel-An-Windows.zip'); fs.rmSync(zip, { force: true });
execFileSync('zip', ['-qr', zip, DOSSIER], { cwd: dist });
console.log(zip, (fs.statSync(zip).size / 1e6).toFixed(0) + ' Mo');
