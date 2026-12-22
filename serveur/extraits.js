// Blind test « tubes » : l'écran télé joue l'extrait de 30 secondes que Deezer ou Apple Music
// proposent publiquement en écoute. Rien n'est enregistré ni inclus dans le jeu. Sans internet,
// le blind test se joue entièrement au carillon.
const net = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const DEEZER = process.env.URL_DEEZER || 'https://api.deezer.com', ITUNES = process.env.URL_ITUNES || 'https://itunes.apple.com';
const propre = (t) => t.replace(/\s*\(«.*?»\)/, '');
async function lire(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(3500) });
  if (!r.ok) throw new Error('Réponse ' + r.status);
  return r.json();
}
// On écarte karaokés, reprises et remix : le titre et l'interprète doivent correspondre.
const convient = (titre, artiste, t, a) => {
  const x = net(t), y = net(titre), i = net(a), w = net(artiste).split(' et ')[0];
  return !/karaoke|tribute|cover|made famous|instrumental|remix|8 bit/.test((t + ' ' + a).toLowerCase()) && (x.startsWith(y) || y.startsWith(x)) && x.length > 1 && (i.includes(w) || w.includes(i)) && i.length > 1;
};
async function chercher({ titre, artiste }) {
  const t = propre(titre), a = artiste.split(' et ')[0], q = encodeURIComponent(`${a} ${t.replace(/\(.*?\)/g, '')}`);
  try {
    const l = (await lire(`${DEEZER}/search?q=${q}&limit=15`)).data || [];
    const m = l.find((x) => x.preview && convient(t, a, x.title || '', (x.artist || {}).name || ''));
    if (m) return m.preview;
  } catch {}
  try {
    const l = (await lire(`${ITUNES}/search?term=${q}&entity=song&country=FR&limit=15`)).results || [];
    const m = l.find((x) => x.previewUrl && convient(t, a, x.trackName || '', x.artistName || ''));
    if (m) return m.previewUrl;
  } catch {}
  return null;
}
module.exports = { chercher, convient };
