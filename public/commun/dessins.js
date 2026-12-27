// Personnages, icônes et petites formes : tout est dessiné en SVG, rien à télécharger.
(() => {
  const COULEURS = { lutin: '#45b06f', renne: '#a678d8', bonhomme: '#f4f1e6', pingouin: '#4d86d9', ours: '#74d3d9', biscuit: '#f4b63f', soldat: '#e0452f', renard: '#f07f2f' };
  const yeux = (x1, x2, y, r = 4.5, c = '#1b2436') => `<circle cx="${x1}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x1 + 1.5}" cy="${y - 1.5}" r="${r / 3}" fill="#fff"/><circle cx="${x2 + 1.5}" cy="${y - 1.5}" r="${r / 3}" fill="#fff"/>`;
  const joues = (x1, x2, y, c = '#e8705f') => `<circle cx="${x1}" cy="${y}" r="5" fill="${c}" opacity=".45"/><circle cx="${x2}" cy="${y}" r="5" fill="${c}" opacity=".45"/>`;
  const sourire = (y = 68, l = 9, c = '#1b2436') => `<path d="M${50 - l} ${y}q${l} ${l} ${2 * l} 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
  const TETES = {
    lutin: `<path d="M8 58l20-9v18zM92 58l-20-9v18z" fill="#efb68f"/><circle cx="50" cy="60" r="28" fill="#f7c9a3"/><path d="M21 52C24 22 44 12 74 6c-3 8-1 10 4 14-8 1-9 6-8 12 5 6 8 12 9 20-18-9-40-9-58 0z" fill="#2c8a55"/><path d="M19 48q31-13 62 0v9q-31-12-62 0z" fill="#d8402f"/><circle cx="76" cy="9" r="6.5" fill="#f4b63f"/>${yeux(40, 60, 63)}${joues(32, 68, 71)}${sourire(74)}`,
    renne: `<path d="M34 30C22 28 16 18 18 6M23 20C16 21 11 17 9 11M66 30c12-2 18-12 16-24M77 20c7 1 12-3 14-9" fill="none" stroke="#d9b98c" stroke-width="5" stroke-linecap="round"/><path d="M12 42l18-4 2 14zM88 42l-18-4-2 14z" fill="#80522f"/><path d="M26 46c0-14 10-20 24-20s24 6 24 20c0 10-4 14-6 24-2 12-8 20-18 20s-16-8-18-20c-2-10-6-14-6-24z" fill="#a06a41"/><ellipse cx="50" cy="74" rx="17" ry="15" fill="#cf9d6e"/><circle cx="50" cy="67" r="9" fill="#e0452f"/><circle cx="47" cy="64" r="2.6" fill="#fff" opacity=".8"/>${yeux(39, 61, 48)}${sourire(80, 7)}`,
    bonhomme: `<circle cx="50" cy="60" r="31" fill="#f8f7f1"/><path d="M50 91a31 31 0 0 0 29-42 34 34 0 0 1-48 35 31 31 0 0 0 19 7z" fill="#d5dde6"/><path d="M31 8h38v22H31z" fill="#27324a"/><path d="M31 22h38v8H31z" fill="#d8402f"/><path d="M20 28h60v7H20z" fill="#27324a"/><path d="M50 58l26 7-26 5z" fill="#f07f2f"/>${yeux(39, 61, 52)}<g fill="#1b2436"><circle cx="36" cy="72" r="2.4"/><circle cx="42" cy="77" r="2.4"/><circle cx="50" cy="79" r="2.4"/><circle cx="58" cy="77" r="2.4"/><circle cx="64" cy="72" r="2.4"/></g>`,
    pingouin: `<path d="M18 60c0-26 14-42 32-42s32 16 32 42-14 32-32 32-32-6-32-32z" fill="#35528c"/><path d="M50 48c5-10 22-10 24 6 2 18-8 32-24 32S24 72 26 54c2-16 19-16 24-6z" fill="#fbfaf4"/><path d="M41 62h18l-9 11z" fill="#f4a52f"/><path d="M24 24c12-12 40-12 52 0l-3 8c-14-8-32-8-46 0z" fill="#d8402f"/><circle cx="50" cy="12" r="7" fill="#fbfaf4"/>${yeux(39, 61, 55)}${joues(33, 67, 65)}`,
    ours: `<circle cx="24" cy="32" r="11" fill="#dfeaf0"/><circle cx="76" cy="32" r="11" fill="#dfeaf0"/><circle cx="24" cy="32" r="5" fill="#9db9c9"/><circle cx="76" cy="32" r="5" fill="#9db9c9"/><circle cx="50" cy="55" r="32" fill="#f3f7f8"/><ellipse cx="50" cy="68" rx="15" ry="12" fill="#dfeaf0"/><ellipse cx="50" cy="62" rx="6.5" ry="4.8" fill="#1b2436"/><path d="M50 66v6" stroke="#1b2436" stroke-width="3"/>${sourire(71, 7)}${yeux(38, 62, 50)}<path d="M20 80q30 18 60 0l3 9q-33 18-66 0z" fill="#2aa7ae"/>`,
    biscuit: `<circle cx="50" cy="54" r="34" fill="#c47a35"/><circle cx="50" cy="52" r="33" fill="#d98f45"/><path d="M22 40q5-7 9 0t9 0 10 0 10 0 9 0 9 0" fill="none" stroke="#fff8e8" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>${yeux(39, 61, 54)}${joues(30, 70, 64)}<path d="M36 68q14 14 28 0" fill="none" stroke="#fff8e8" stroke-width="4.5" stroke-linecap="round"/><circle cx="50" cy="26" r="4.5" fill="#d8402f"/>`,
    soldat: `<path d="M26 8h48v36H26z" fill="#3a5290"/><path d="M26 34h48v8H26z" fill="#f4b63f"/><path d="M50 12l4 7 8 1-6 6 2 8-8-4-8 4 2-8-6-6 8-1z" fill="#f4b63f"/><path d="M28 42h44v32a22 18 0 0 1-44 0z" fill="#f7d1ae"/><path d="M34 74h32v14a16 8 0 0 1-32 0z" fill="#f4f1e6"/><path d="M34 80h32M42 75v14M50 75v16M58 75v14" stroke="#b8ad95" stroke-width="2"/><path d="M50 66c-6-5-14-4-19 2 8 4 14 4 19 0 5 4 11 4 19 0-5-6-13-7-19-2z" fill="#3b2a20"/>${yeux(40, 60, 54)}${joues(33, 67, 62)}`,
    renard: `<path d="M16 14l24 16-20 20zM84 14L60 30l20 20z" fill="#d9621b"/><path d="M21 21l13 10-11 11zM79 21L66 31l11 11z" fill="#3a2a2a"/><path d="M14 50c4-18 20-26 36-26s32 8 36 26c-6 20-22 38-36 40-14-2-30-20-36-40z" fill="#f07f2f"/><path d="M14 50c12-2 24 4 30 18l6 22C36 88 20 70 14 50zM86 50c-12-2-24 4-30 18l-6 22c14-2 30-20 36-40z" fill="#fdf3e2"/><ellipse cx="50" cy="84" rx="6" ry="5" fill="#1b2436"/>${yeux(37, 63, 54)}`,
  };
  // Photos : le serveur envoie les images, l'avatar s'écrit « img-…~personnage ».
  const PHOTOS = {}; let numero = 0;
  window.recevoirPhotos = (l) => Object.assign(PHOTOS, l);
  window.photoSource = (id) => PHOTOS[id] || null;
  const photo = (id) => { const [img, perso] = String(id).split('~'), src = PHOTOS[img]; if (!src) return TETES[perso] || null; const n = 'ph' + ++numero; return `<clipPath id="${n}"><circle cx="50" cy="50" r="46"/></clipPath><circle cx="50" cy="50" r="50" fill="${COULEURS[perso] || '#fff'}"/><image href="${src}" x="4" y="4" width="92" height="92" preserveAspectRatio="xMidYMid slice" clip-path="url(#${n})"/>`; };
  window.avatar = (id, cls = '') => `<svg class="avatar ${cls}" viewBox="0 0 100 100" aria-hidden="true">${TETES[id] || photo(id) || TETES.lutin}</svg>`;
  window.couleurDe = (id) => COULEURS[id] || COULEURS[String(id).split('~')[1]] || '#fff';

  // Icônes au trait, sur une grille de 48
  const P = {
    // thèmes
    nouvelan: '<path d="M14 5h12l-2 15a5 5 0 0 1-8 0zM20 23v18M13 43h14M34 6v8M34 20v8M23 17h0M27 17h4M37 17h8M29 12l3 3M39 12l-3 3M29 22l3-3M39 22l-3-3"/>',
    noel: '<path d="M24 5l11 14h-6l9 11h-7l8 10H9l8-10h-7l9-11h-6z"/><path d="M24 40v5"/>',
    ecrans: '<path d="M6 18h36v24H6zM6 18l3-9 34 0-1 9M15 9l-4 9M25 9l-4 9M35 9l-4 9"/><path d="M20 25l10 5-10 6z"/>',
    musique: '<path d="M17 37V10l23-5v27"/><ellipse cx="11.500" cy="37" rx="5.500" ry="4.500"/><ellipse cx="34.500" cy="32" rx="5.500" ry="4.500"/>',
    voyages: '<circle cx="24" cy="24" r="18"/><path d="M6 24h36M24 6c-13 12-13 24 0 36 13-12 13-24 0-36z"/>',
    savoirs: '<path d="M19 6h10M21 6v13L9 38a3 3 0 0 0 3 5h24a3 3 0 0 0 3-5L27 19V6M14 31h20"/>',
    gourmandises: '<path d="M9 27h30c0 9-6 15-15 15S9 36 9 27zM11 27c0-9 5-14 13-14s13 5 13 14M24 13c0-4 3-7 7-7"/>',
    sport: '<path d="M14 6h20v14a10 10 0 0 1-20 0zM14 10H6c0 8 3 11 9 12M34 10h8c0 8-3 11-9 12M24 30v7M15 42h18l-3-5H18z"/>',
    enfance: '<circle cx="24" cy="27" r="14"/><circle cx="11" cy="13" r="6"/><circle cx="37" cy="13" r="6"/><path d="M19 25v.5M29 25v.5M20 33q4 4 8 0"/>',
    histoire: '<path d="M8 42h32M11 42V20M19 42V20M29 42V20M37 42V20M6 20h36L24 7z"/>',
    animaux: '<ellipse cx="24" cy="32" rx="10" ry="9"/><circle cx="10" cy="22" r="4"/><circle cx="19" cy="12" r="4"/><circle cx="29" cy="12" r="4"/><circle cx="38" cy="22" r="4"/>',
    mots: '<path d="M6 8h36v25H22l-10 9v-9H6z"/><path d="M18 27l6-14 6 14M20 23h8"/>',
    livres: '<path d="M24 12c-5-4-12-5-18-4v30c6-1 13 0 18 4 5-4 12-5 18-4V8c-6-1-13 0-18 4zM24 12v30"/>',
    france: '<path d="M25 5l5 5 11 5-3 8 2 10-8 6-8-1-3 4-8-2 1-12-9-8 9-3 1-6z"/>',
    jeuxvideo: '<path d="M14 15h20c8 0 11 21 6 23-4 1-7-7-10-7H18c-3 0-6 8-10 7-5-2-2-23 6-23z"/><path d="M16 20v7M12.500 23.500h7M31 21v.5M35 26v.5"/>',
    mythes: '<path d="M12 5h24M16 5c0 10-6 9-6 19 0 9 6 14 14 14s14-5 14-14c0-10-6-9-6-19M16 43h16M11 20h26M13 29h22"/>',
    nostalgie: '<path d="M5 11h38v27H5zM13 38l3-8h16l3 8"/><circle cx="16" cy="21" r="4"/><circle cx="32" cy="21" r="4"/>',
    arts: '<path d="M24 6C12 6 5 14 5 24s8 18 17 18c4 0 4-3 3-6s0-6 5-6h6c5 0 7-3 7-7C43 13 35 6 24 6z"/><path d="M14 20v.5M21 13v.5M31 14v.5M13 29v.5"/>',
    techno: '<path d="M17 35c0-6-7-8-7-17a14 14 0 0 1 28 0c0 9-7 11-7 17zM18 42h12M24 35V23M19 19l5 4 5-4"/>',
    insolite: '<path d="M16 17c0-6 4-10 9-10s9 4 9 9c0 7-9 7-9 14M25 39v.5"/>',
    corps: '<path d="M4 25h9l4-11 7 22 6-15 3 4h11"/>',
    celebrites: '<path d="M24 4l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1zM12 44l5-9M36 44l-5-9"/>',
    rafale: '<circle cx="30" cy="28" r="13"/><path d="M4 12l12 6M4 24h10M4 36l12-2M24 23q4-4 9-2"/>',
    quisuisje: '<circle cx="24" cy="16" r="9"/><path d="M7 43c1-11 8-15 17-15s16 4 17 15M21 14c0-4 6-4 6 0 0 2-3 2-3 4"/>',
    intrus: '<path d="M5 17l12-9 14 3 12 8-3 14-14 8-15-4z"/><path d="M17 8l6 12-7 6 8 14M23 20l12 3"/>',
    defendu: '<path d="M6 8h36v24H23l-10 9v-9H6z"/><path d="M17 14l13 12M30 14L17 26"/>',
    mime: '<circle cx="24" cy="10" r="6"/><path d="M24 16v14M24 20L9 13M24 20l15-7M24 30l-9 13M24 30l9 13"/>',
    croquis: '<path d="M8 40l3-11L33 7l8 8-22 22zM28 12l8 8M8 40l11-3"/>',
    tribunal: '<path d="M10 20l12-12 9 9-12 12zM25 22l16 16M6 42h20"/>',
    ascension: '<path d="M24 4l9 12h-5l8 10h-5l8 11H9l8-11h-5l8-10h-5zM24 37v7"/><path d="M41 18V6M37 10l4-4 4 4"/>',
    photo: '<path d="M5 14h9l4-6h12l4 6h9v26H5z"/><circle cx="24" cy="26" r="8"/>',
    enquete: '<circle cx="20" cy="20" r="13"/><path d="M30 30l13 13M16 16c0-5 8-5 8 0 0 3-4 3-4 6M20 26v.5"/>',
    loupe: '<circle cx="20" cy="20" r="13"/><path d="M30 30l13 13M13 18q2-5 7-6"/>',
    joker: '<path d="M24 5l5.500 13L43 19 32.500 28 36 42 24 34 12 42l3.500-14L5 19l13.500-1z"/>',
    // épreuves
    eclair: '<path d="M27 4L10 27h12l-3 17 19-25H25z"/>',
    buzzer: '<path d="M8 34h32v8H8zM12 34c0-10 5-16 12-16s12 6 12 16M24 5v6M9 10l4 5M39 10l-4 5"/>',
    estimation: '<path d="M5 33L33 5l10 10-28 28zM12 26l4 4M18 20l6 6M24 14l4 4"/>',
    traineau: '<path d="M8 12h7l4 13h17l4-9M12 33l-1-6M32 33v-7M5 33h32c5 0 7-3 6-7"/>',
    bluff: '<path d="M6 12c12 5 24 5 36 0 1 17-6 28-18 31C12 40 5 29 6 12z"/><path d="M13 21q4-3 7 1M28 22q4-3 7-1M16 32q8 4 17-2"/>',
    blind: '<path d="M24 6c-9 0-12 7-12 15 0 7-2 10-5 13h34c-3-3-5-6-5-13 0-8-3-15-12-15zM19 34a5 5 0 0 0 10 0M24 3v3"/>',
    soleil: '<path d="M4 24c10-14 30-14 40 0-10 14-30 14-40 0z"/><circle cx="24" cy="24" r="6"/>',
    neige: '<circle cx="31" cy="18" r="12"/><path d="M4 30h9M7 37h12M5 22h7"/>',
    pile: '<circle cx="24" cy="27" r="16"/><path d="M24 17v10l6 4M19 5h10M24 5v6"/>',
    memoire: '<path d="M4 9c10 9 30 9 40 0"/><path d="M13 15l-3 9a4 4 0 0 0 7 0zM24 17l-3 9a4 4 0 0 0 7 0zM35 15l-3 9a4 4 0 0 0 7 0z"/>',
    hotte: '<path d="M7 18h34v24H7zM5 11h38v7H5zM24 11v31M24 11c-4-8-13-7-11-1 1 1 5 1 11 1zM24 11c4-8 13-7 11-1-1 1-5 1-11 1z"/>',
    finale: '<circle cx="24" cy="24" r="19"/><path d="M24 24V9M24 24l-4-9"/><path d="M24 5v2M43 24h-2M24 43v-2M5 24h2"/>',
    logos: '<path d="M6 24L24 6h16v16L22 42z"/><circle cx="33" cy="15" r="3"/>',
    cartes: '<path d="M16 10l20 4-5 28-20-4z"/><path d="M11 33L6 13l10-3M22 22l5 6-7 4z"/>',
    grille: '<path d="M6 6h10v14H6zM19 6h10v14H19zM32 6h10v14H32zM6 26h10v14H6zM19 26h10v14H19zM32 26h10v14H32z"/>',
    // cadeaux surprises
    double: '<path d="M24 6c-9 0-13 6-13 14 0 8-1 11-5 14h36c-4-3-5-6-5-14 0-8-4-14-13-14z"/><circle cx="24" cy="39" r="4"/>',
    vol: '<path d="M14 42V26l-5-9c-2-4 3-6 5-3l4 6V9c0-4 6-4 6 0v9-11c0-4 6-4 6 0v12-9c0-4 6-4 6 0v17c0 9-3 12-6 15z"/>',
    gel: '<path d="M24 4v40M7 14l34 20M41 14L7 34M18 7l6 6 6-6M18 41l6-6 6 6M6 21l8-2-2-8M42 27l-8 2 2 8M42 21l-8-2 2-8M6 27l8 2-2 8"/>',
    bouclier: '<circle cx="24" cy="21" r="16"/><path d="M10 34l-3 9h34l-3-9M24 11l6 9h-3l5 8H16l5-8h-3z"/>',
    // réactions
    joie: '<circle cx="24" cy="24" r="18"/><path d="M17 19v2M31 19v2M15 28q9 10 18 0z"/>',
    rire: '<circle cx="24" cy="24" r="18"/><path d="M13 20l7 2M35 20l-7 2M14 27h20c-1 7-5 10-10 10s-9-3-10-10z"/>',
    peur: '<circle cx="24" cy="24" r="18"/><circle cx="17" cy="20" r="3"/><circle cx="31" cy="20" r="3"/><ellipse cx="24" cy="33" rx="4" ry="6"/>',
    coeur: '<path d="M24 41C8 30 5 22 8 15c3-7 12-7 16 0 4-7 13-7 16 0 3 7 0 15-16 26z"/>',
  };
  window.icone = (id, cls = '') => `<svg class="icone ${cls}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${P[id] || P.joker}</svg>`;

  // Quatre réponses : une couleur ET une forme, pour ne jamais dépendre de la couleur seule.
  const F = [
    '<path d="M24 4l6 13 14 2-10 10 3 15-13-7-13 7 3-15L4 19l14-2z"/>',
    '<circle cx="24" cy="27" r="17"/><path d="M19 3h10v8H19z"/>',
    '<path d="M24 3l18 40H6z"/>',
    '<path d="M6 14h36v29H6z"/><path d="M13 3l11 9L35 3l3 8H10z"/>',
  ];
  window.FORMES = ['Étoile', 'Boule', 'Sapin', 'Cadeau'];
  window.TEINTES = ['#d8402f', '#f4b63f', '#2f9a6f', '#4ba3d6'];
  window.forme = (i, cls = '') => `<svg class="forme ${cls}" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${F[i]}</svg>`;

  // Cartes de « Dernière carte » (couleur + symbole) et de « Douze flocons » (nombres)
  const SYMB = { passe: '<svg class="icone" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="6"><circle cx="24" cy="24" r="17"/><path d="M12 36L36 12"/></svg>', retour: '<svg class="icone" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M10 20h26l-8-9M38 30H12l8 9"/></svg>', joker: '✶' };
  window.carteHuit = (c, cls = '') => `<div class="ch ${c.c == null ? 'joker' : ''} ${cls}" style="--t:${c.c == null ? '#23304a' : TEINTES[c.c]}">${c.c == null ? '' : forme(c.c) + forme(c.c, 'bas')}<b>${SYMB[c.v] || c.v}</b></div>`;
  window.carteDouze = (v, cls = '') => v === 'x' ? `<div class="cd vide ${cls}"></div>` : v == null ? `<div class="cd dos ${cls}"></div>` : `<div class="cd ${cls}" style="--t:${v < 0 ? '#5a45a5' : v === 0 ? '#3c93c9' : v < 5 ? '#2f9a6f' : v < 9 ? '#dd9a1f' : '#d8402f'}"><b>${v < 0 ? '−' + -v : v}</b></div>`;

  // L'étoile à six éclats : une branche par thème, allumée quand elle est gagnée.
  window.etoile = (themes, gagnes, cls = '') => {
    let s = '';
    themes.forEach((t, i) => {
      const ok = gagnes.includes(t.id);
      s += `<g transform="rotate(${i * 60} 50 50)"><path class="${ok ? 'gagne' : ''}" d="M50 50L39 31 50 4l11 27z" fill="${ok ? t.couleur : 'rgba(255,255,255,.10)'}" stroke="${ok ? '#fff6dc' : 'rgba(255,255,255,.35)'}" stroke-width="1.500"/>${ok ? '<path d="M50 50V4l11 27z" fill="#fff" opacity=".22"/>' : ''}</g>`;
    });
    return `<svg class="etoile ${cls}" viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
  };
  window.esc = (s) => String(s == null ? '' : s).replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.nb = (n) => Number(n).toLocaleString('fr-FR');
  window.signe = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + nb(Math.abs(n));
})();
