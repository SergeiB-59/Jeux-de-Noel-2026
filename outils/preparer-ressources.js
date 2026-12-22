// Régénère les ressources embarquées (carte du monde, polices, bibliothèques).
// À lancer seulement si on veut les mettre à jour : npm install && node outils/preparer-ressources.js
const fs = require('fs');
const path = require('path');
const topo = require('topojson-client');
const racine = path.join(__dirname, '..');
const nm = path.join(racine, 'node_modules');
const pub = path.join(racine, 'public');

// Carte : projection équirectangulaire, 10 unités par degré, de 84°N à 58°S.
const monde = JSON.parse(fs.readFileSync(path.join(nm, 'world-atlas/countries-50m.json')));
const pt = ([lon, lat]) => [Math.round((lon + 180) * 10), Math.round((84 - Math.max(-58, Math.min(84, lat))) * 10)];
// Déroule les longitudes pour qu'un contour qui franchit l'antiméridien (Russie, Fidji) reste d'un seul tenant.
function derouler(ligne) {
  let dec = 0;
  return ligne.map(([lon, lat], i) => {
    if (i) { const saut = lon - ligne[i - 1][0]; if (saut > 180) dec -= 360; else if (saut < -180) dec += 360; }
    return [lon + dec, lat];
  });
}
function traceUn(ligne, fermer, dx = 0) {
  let d = '', px, py, n = 0;
  for (const [lon, lat] of ligne) {
    const [x, y] = pt([lon + dx, lat]);
    if (n && x === px && y === py) continue;
    d += n === 0 ? `M${x} ${y}` : `l${x - px} ${y - py}`;
    px = x; py = y; n++;
  }
  return n < 3 && fermer ? '' : d + (fermer ? 'z' : '');
}
function trace(ligne, fermer) {
  const l = derouler(ligne), min = Math.min(...l.map((c) => c[0])), max = Math.max(...l.map((c) => c[0]));
  return traceUn(l, fermer) + (max > 180.05 ? traceUn(l, fermer, -360) : '') + (min < -180.05 ? traceUn(l, fermer, 360) : '');
}
const pays = topo.feature(monde, monde.objects.countries);
let terres = '';
for (const f of pays.features) {
  if (f.properties.name === 'Antarctica') continue;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) for (const r of p) terres += trace(r, true);
}
const front = topo.mesh(monde, monde.objects.countries, (a, b) => a !== b);
let frontieres = '';
for (const l of front.coordinates) frontieres += trace(l, false);
fs.writeFileSync(path.join(pub, 'commun/carte.js'),
  `// Généré par outils/preparer-ressources.js (Natural Earth, domaine public)\nwindow.CARTE=${JSON.stringify({ l: 3600, h: 1420, terres, frontieres })};\n`);

// Pays du mode « Tour du monde » : contours principaux, pour la silhouette (télé) et le calcul des distances (serveur).
const { PAYS } = require('../serveur/contenu/pays');
const aire = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const formes = {}, silhouettes = {};
fs.mkdirSync(path.join(pub, 'commun/drapeaux'), { recursive: true });
for (const [id, iso] of PAYS) {
  const f = pays.features.find((x) => String(x.id) === id);
  if (!f) throw new Error('Pays introuvable : ' + iso);
  let anneaux = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => derouler(p[0]));
  anneaux.sort((a, b) => aire(b) - aire(a));
  const g = anneaux[0], c = [0, 1].map((k) => (Math.min(...g.map((p) => p[k])) + Math.max(...g.map((p) => p[k]))) / 2);
  const demi = [0, 1].map((k) => (Math.max(...g.map((p) => p[k])) - Math.min(...g.map((p) => p[k]))) / 2);
  // On garde le bloc principal et les îles proches (pas les territoires lointains).
  anneaux = anneaux.filter((r) => aire(r) > aire(g) * 0.002 && Math.abs(r[0][0] - c[0]) < demi[0] * 1.6 + 6 && Math.abs(r[0][1] - c[1]) < demi[1] * 1.6 + 5);
  formes[id] = anneaux.map((r) => r.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)]));
  // Projection resserrée à la latitude du pays, cadrée dans 800 × 500.
  const cos = Math.cos((c[1] * Math.PI) / 180), pts = anneaux.flat().map(([x, y]) => [x * cos, -y]);
  const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
  const k = Math.min(700 / (x1 - x0), 420 / (y1 - y0)), ox = 400 - ((x0 + x1) / 2) * k, oy = 250 - ((y0 + y1) / 2) * k;
  silhouettes[id] = { d: anneaux.map((r) => 'M' + r.map(([x, y]) => `${(x * cos * k + ox).toFixed(1)} ${(-y * k + oy).toFixed(1)}`).join('L') + 'z').join(''), carte: anneaux.map((r) => traceUn(r, true)).join('') };
  fs.copyFileSync(path.join(nm, 'country-flag-icons/3x2', iso + '.svg'), path.join(pub, 'commun/drapeaux', iso + '.svg'));
}
fs.writeFileSync(path.join(racine, 'serveur/contenu/pays-formes.json'), JSON.stringify(formes));
fs.writeFileSync(path.join(pub, 'commun/pays.js'), `window.PAYS=${JSON.stringify(silhouettes)};\n`);

// Logos (Simple Icons, CC0 ; les marques restent la propriété de leurs détenteurs)
const { LOGOS } = require('../serveur/contenu/logos');
const icones = Object.values(require('simple-icons')).filter((i) => i && i.slug);
const logos = {};
for (const [id] of LOGOS) { const i = icones.find((x) => x.slug === id); if (!i) throw new Error('Logo introuvable : ' + id); logos[id] = { p: i.path, c: '#' + i.hex }; }
fs.writeFileSync(path.join(pub, 'commun/logos.js'), `window.LOGOS=${JSON.stringify(logos)};\n`);

const copie = (a, b) => fs.copyFileSync(path.join(nm, a), path.join(pub, b));
copie('nosleep.js/dist/NoSleep.min.js', 'commun/nosleep.js');
copie('qrcode-generator/dist/qrcode.js', 'commun/qrcode.js');
copie('@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2', 'polices/bricolage.woff2');
copie('@fontsource-variable/grenze-gotisch/files/grenze-gotisch-latin-wght-normal.woff2', 'polices/grenze.woff2');
console.log('Ressources prêtes.');
