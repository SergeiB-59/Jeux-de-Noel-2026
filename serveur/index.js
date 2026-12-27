// Minuit moins une — serveur du jeu (télé + téléphones sur le même réseau Wi-Fi)
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { WebSocketServer } = require('ws');
const { Jeu } = require('./jeu');
const { preparerDossier } = require('./dossier');
const { Voix } = require('./voix');

const PUBLIC = path.join(__dirname, '..', 'public');
const PORT_VOULU = Number(process.env.PORT) || 2412;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json',
};

// Adresses locales, les plus probables d'abord (les cartes virtuelles passent en dernier).
function adresses() {
  const liste = [];
  for (const [nom, infos] of Object.entries(os.networkInterfaces())) {
    for (const i of infos || []) {
      if ((i.family !== 'IPv4' && i.family !== 4) || i.internal || i.address.startsWith('169.254.')) continue;
      let note = 0;
      if (/^192\.168\./.test(i.address)) note += 3;
      else if (/^10\./.test(i.address)) note += 2;
      else if (/^172\.(1[6-9]|2\d|3[01])\./.test(i.address)) note += 1;
      if (/wi-?fi|wlan|wlp|^en\d|ethernet|^eth/i.test(nom)) note += 2;
      if (/virtual|vbox|vmware|vethernet|wsl|docker|hyper-v|tailscale|zerotier|vpn|^br-|^veth|loopback|bluetooth/i.test(nom)) note -= 10;
      liste.push({ nom, ip: i.address, note });
    }
  }
  return liste.sort((a, b) => b.note - a.note);
}

const voix = new Voix();
const serveur = http.createServer((req, res) => {
  let chemin;
  try { chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (chemin === '/voix') {
    const texte = (new URL(req.url, 'http://x').searchParams.get('t') || '').slice(0, 700).trim();
    // 501 : pas de voix sur ce PC, la page garde celle du navigateur.
    (texte ? voix.dire(texte) : Promise.resolve(null)).then((son) => (son ? res.writeHead(200, { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' }).end(son) : res.writeHead(voix.etat === 'absente' ? 501 : 503).end()));
    return;
  }
  if (chemin === '/') chemin = '/manette/index.html';
  if (chemin === '/tele' || chemin === '/tele/') chemin = '/tele/index.html';
  if (chemin === '/editeur' || chemin === '/editeur/') chemin = '/editeur/index.html';
  const fichier = path.normalize(path.join(PUBLIC, chemin));
  if (!fichier.startsWith(PUBLIC + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(fichier, (err, contenu) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Page introuvable'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control': /\.(jpg|woff2)$/.test(fichier) ? 'max-age=86400' : 'no-cache' });
    res.end(contenu);
  });
});

const jeu = new Jeu({
  dossier: process.env.DONNEES || preparerDossier(path.join(__dirname, '..')),
  vitesse: Number(process.env.VITESSE) || 1,
});
const wss = new WebSocketServer({ server: serveur, maxPayload: 262144 });
wss.on('error', () => {}); // les erreurs d'écoute sont traitées sur le serveur HTTP
wss.on('connection', (ws) => {
  ws.vivant = true;
  ws.on('pong', () => { ws.vivant = true; });
  ws.on('error', () => {});
  ws.on('message', (brut) => {
    let m;
    try { m = JSON.parse(brut); } catch { return; }
    if (!m || typeof m !== 'object') return;
    try { jeu.message(ws, m); } catch (e) { console.error('Message ignoré :', e); }
  });
  ws.on('close', () => jeu.deconnexion(ws));
});
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.vivant) { ws.terminate(); continue; }
    ws.vivant = false; ws.ping();
  }
}, 8000);

function ouvrirNavigateur(url) {
  if (process.env.SANS_NAVIGATEUR) return;
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  const p = spawn(cmd, args, { stdio: 'ignore', detached: true });
  p.on('error', () => {}); p.unref();
}

let port = PORT_VOULU;
serveur.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && port < PORT_VOULU + 10) { port++; serveur.listen(port, '0.0.0.0'); return; }
  console.error('Impossible de démarrer le jeu :', e.message); process.exit(1);
});
serveur.on('listening', () => {
  const maj = () => { jeu.adresses = adresses().map((a) => `http://${a.ip}:${port}`); };
  maj();
  setInterval(() => { const avant = jeu.adresses.join(); maj(); if (avant !== jeu.adresses.join()) jeu.diffuserSalon(); }, 5000);
  const tele = `http://localhost:${port}/tele`;
  console.log('\n  ★  MINUIT MOINS UNE, ÉDITION NOUVEL AN  ★\n');
  console.log(`  Écran télé  : ${tele}`);
  console.log(`  Téléphones  : ${jeu.adresses[0] || '(aucun réseau détecté : connecte le PC au Wi-Fi)'}`);
  console.log('\n  Garde cette fenêtre ouverte pendant la partie. Ferme-la pour arrêter le jeu.\n');
  ouvrirNavigateur(tele);
});
serveur.listen(port, '0.0.0.0');
module.exports = { jeu, serveur };
