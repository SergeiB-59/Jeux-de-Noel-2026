// Imite le catalogue de musique en ligne pour les tests : mêmes adresses, titres inventés, un simple « la » en guise d'extrait.
// Seul : node outils/faux-catalogue.js <port> [casse], où un extrait sur « casse » est illisible (1 : tous).
const http = require('http');
const N = 8000 * 30, SON = Buffer.alloc(44 + N, 128);
SON.write('RIFF', 0); SON.writeUInt32LE(36 + N, 4); SON.write('WAVEfmt ', 8); SON.writeUInt32LE(16, 16); SON.writeUInt16LE(1, 20); SON.writeUInt16LE(1, 22);
SON.writeUInt32LE(8000, 24); SON.writeUInt32LE(8000, 28); SON.writeUInt16LE(1, 32); SON.writeUInt16LE(8, 34); SON.write('data', 36); SON.writeUInt32LE(N, 40);
for (let i = 0; i < N; i++) SON[44 + i] = 128 + 60 * Math.sin((i * 440 * 2 * Math.PI) / 8000);

function demarrer(port = 20000 + Math.floor(Math.random() * 20000), casse = 0) {
  let n = 0;
  const extrait = () => `http://localhost:${port}/${casse && ++n % casse === 0 ? 'absent' : 'son'}.wav`;
  const morceau = (titre, id = 1, nom = 'Artiste ' + id) => ({ title: titre, artist: { id, name: nom }, preview: extrait() });
  http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), json = (o) => r.end(JSON.stringify(o)); let m;
    if (u.pathname === '/son.wav') {
      const de = Number((/bytes=(\d+)-/.exec(q.headers.range || '') || [0, 0])[1]);
      r.writeHead(q.headers.range ? 206 : 200, { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Content-Length': SON.length - de, ...(q.headers.range ? { 'Content-Range': `bytes ${de}-${SON.length - 1}/${SON.length}` } : {}) });
      r.end(SON.subarray(de));
    } else if ((m = /^\/artist\/(\d+)\/top/.exec(u.pathname))) json({ data: Array.from({ length: 25 }, (_, i) => morceau(`Chanson ${i + 1} du numéro ${m[1]}`, +m[1])) });
    else if ((m = /^\/playlist\/(\d+)/.exec(u.pathname))) json({ data: Array.from({ length: 50 }, (_, i) => morceau(`Succès ${i + 1}`, i + 1)) });
    else if (/^\/track\/\d+/.test(u.pathname)) json(morceau('Morceau'));
    else if (u.pathname === '/search') json({ data: [], results: [] });
    else r.writeHead(404).end();
  }).listen(port).unref();
  return `http://localhost:${port}`;
}
module.exports = { demarrer };
if (require.main === module) { console.log(demarrer(+process.argv[2] || 2901, +process.argv[3] || 0)); setInterval(() => {}, 1e6); }
