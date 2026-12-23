// Nettoyage des titres venus d'un catalogue de musique en ligne : « Song (Remastered 2009) » devient « Song ».
const PARASITE = /remaster|\bfeat\b|\bft\b|\bwith\b|from |tiré|extrait|version|edit\b|bande originale|soundtrack|single|album|explicit|original|official|deluxe|bonus|\bmix\b|theme|\bprod\b|\blive\b|mono|stereo|7”|7"|12"|anniversary|recording|\bBOF\b|réenregistr|^\d{4}/i;
const ECARTE = /karaok|tribute|remix|\blive\b|acoust|instrumental|medley|\bdub\b|\bdemo\b|extended|commentary|reprise|a cappella|sped up|slowed|8.?bit|club mix|radio mix|\btour\b|colors show|a colors|le film\)|\bskit\b|\bintro\b|\binterlude\b/i;
const GROSSIER = /fuck|ni\*|bitch|nigg|pussy|\bdick\b|\bass\b|\bsex|baise|pute|salope|encul|nique|\bbite\b|\bcul\b|merde/i;
const NOEL = /christmas|xmas|no[eë]l|santa|navidad|snow|jingle|holy night|silent night|mistletoe|sleigh|bethlehem|reindeer|winter wonderland|vive le vent|sapin|faithful|tannenbaum|manger|merry|rudolph|drummer boy|yule|saint nick|midwinter|angels sing|caroling|santa/i;
const nettoyer = (t) => {
  let s = String(t).replace(/\s*[[(]([^\])]*)[\])]?/g, (tout, dedans) => (PARASITE.test(dedans) ? '' : tout));
  s = s.replace(/\s+-\s+(.*)$/, (tout, fin) => (PARASITE.test(fin) || ECARTE.test(fin) ? '' : tout)).replace(/\s+(feat|ft)\.? .*$/i, '');
  return s.replace(/\s{2,}/g, ' ').replace(/''|"/g, '').replace(/'/g, '’').replace(/’ (?=\p{L})/gu, '’').trim();
};
const cleTitre = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
module.exports = { nettoyer, cleTitre, ECARTE, GROSSIER, NOEL };
