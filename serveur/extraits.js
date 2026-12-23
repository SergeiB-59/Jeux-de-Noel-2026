// Blind test : l'écran télé joue les extraits de 30 secondes que Deezer ou Apple Music proposent
// publiquement en écoute. Rien n'est enregistré ni inclus dans le jeu : il faut donc Internet.
const net = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const DEEZER = process.env.URL_DEEZER || 'https://api.deezer.com', ITUNES = process.env.URL_ITUNES || 'https://itunes.apple.com';
const PALMARES = [1109890291, 3155776842]; // Top France et Top Monde, tenus à jour par Deezer
const propre = (t) => t.replace(/\s*\(«.*?»\)/, '');
async function lire(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(3500) });
  if (!r.ok) throw new Error('Réponse ' + r.status);
  const d = await r.json();
  if (d.error) throw new Error('Refus : ' + (d.error.message || d.error.code));
  return d;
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
// Un morceau connu par son numéro ; s'il n'est plus proposé à l'écoute, on le cherche par son nom.
async function piste({ id, titre, artiste }) {
  try { const m = await lire(`${DEEZER}/track/${id}`); if (m.preview) return m.preview; } catch {}
  return chercher({ titre, artiste });
}
const morceaux = (l, artiste) => (l.data || []).filter((x) => x.preview && x.artist && (!artiste || x.artist.id === artiste)).map((x) => ({ titre: x.title, artiste: x.artist.name, extrait: x.preview, cru: !!x.explicit_lyrics }));
// Les titres les plus écoutés d'un artiste en ce moment, du plus au moins populaire.
const succes = async (id, n = 25) => morceaux(await lire(`${DEEZER}/artist/${id}/top?limit=${n}`), id);
const palmares = async () => (await Promise.all(PALMARES.map((p) => lire(`${DEEZER}/playlist/${p}/tracks?limit=60`).then((l) => morceaux(l), () => [])))).flat();

// La musique en ligne répond-elle ? Réponse gardée une minute.
let etat = { t: 0, ok: false, promesse: null };
function enLigne() {
  if (etat.promesse) return etat.promesse;
  if (etat.t && Date.now() - etat.t < (etat.ok ? 60000 : 8000)) return Promise.resolve(etat.ok);
  etat.promesse = Promise.any([lire(`${DEEZER}/track/3135556`), lire(`${ITUNES}/search?term=queen&entity=song&limit=1`)]).then(() => true, () => false).then((ok) => { etat = { t: Date.now(), ok, promesse: null }; return ok; });
  return etat.promesse;
}
module.exports = { chercher, convient, piste, succes, palmares, enLigne };
