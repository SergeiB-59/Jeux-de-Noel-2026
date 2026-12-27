// Les personnages de « Meurtre à minuit » : un buste dessiné, composé de pièces au choix. La tête peut être une photo.
// Utilisé par la télé, les téléphones et le serveur (qui vérifie les choix reçus).
(function (sortie) {
  const COULEURS = ['#cf4634', '#e39a2b', '#e9cf57', '#2f8f66', '#2b9aa0', '#2f6fb0', '#6a4fc0', '#c9568f', '#2a3350', '#ece4d2'];
  const NOMS_COULEURS = ['rouge', 'ambre', 'jaune', 'vert', 'turquoise', 'bleu', 'violet', 'rose', 'nuit', 'ivoire'];
  const PEAUX = ['#f9d7bb', '#f1bf97', '#dba173', '#b97a4e', '#8c5633', '#5f3a24'];
  const CHEVEUX = ['#3b2a20', '#1d1b22', '#a8482a', '#7a4a28', '#e5bd62', '#d9dde2', '#8f5bb5', '#46b3c9'];
  const OPTIONS = {
    tenue: { smoking: 'Smoking', robe: 'Robe de soirée', paillettes: 'Paillettes', uniforme: 'Uniforme', trench: 'Imperméable', gilet: 'Gilet', blouse: 'Blouse', pull: 'Gros pull', mariniere: 'Marinière' },
    coiffure: { chauve: 'Crâne lisse', court: 'Court', raie: 'Raie de côté', boucles: 'Boucles', afro: 'Afro', carre: 'Carré', long: 'Long', chignon: 'Chignon', crete: 'Crête' },
    chapeau: { aucun: 'Rien', hautdeforme: 'Haut-de-forme', feutre: 'Feutre', beret: 'Béret', casquette: 'Casquette', plume: 'Bandeau à plume', cone: 'Chapeau de fête', couronne: 'Couronne', toque: 'Toque', bonnet: 'Bonnet' },
    accessoire: { aucun: 'Rien', lunettes: 'Lunettes', fete: 'Lunettes de fête', monocle: 'Monocle', loup: 'Loup', moustache: 'Moustache', barbe: 'Barbe', collier: 'Collier', boa: 'Boa' },
    visage: { sourire: 'Souriant', malice: 'Malicieux', serieux: 'Sérieux', surpris: 'Surpris' },
  };
  const N = { couleur: COULEURS.length, peau: PEAUX.length, cheveux: CHEVEUX.length };
  // Ne garde d'un personnage reçu que des choix qui existent. La tête est vérifiée à part.
  const nettoyer = (l, defaut) => {
    const r = { ...defaut };
    for (const c of Object.keys(OPTIONS)) if (l && Object.prototype.hasOwnProperty.call(OPTIONS[c], l[c])) r[c] = l[c];
    for (const c of Object.keys(N)) if (l && Number.isInteger(l[c]) && l[c] >= 0 && l[c] < N[c]) r[c] = l[c];
    return r;
  };

  const ENCRE = '#1b2436', OR = '#f4c45a';
  const TENUES = {
    smoking: (c) => `<path d="M8 122c0-28 14-42 42-42s42 14 42 42z" fill="${c}"/><path d="M50 82l-15 3 15 37 15-37z" fill="#fffaf0"/><path d="M35 82l-10 12 25 28zM65 82l10 12-25 28z" fill="${c}"/><path d="M35 82l-10 12 25 28zM65 82l10 12-25 28z" fill="#000" opacity=".28"/><path d="M50 90l-11-6v12zM50 90l11-6v12z" fill="${ENCRE}"/>`,
    robe: (c, s) => `<path d="M14 122c0-24 10-38 36-38s36 14 36 38z" fill="${s}"/><path d="M20 122c-2-16 4-22 12-20 8 3 12 3 18 0 6 3 10 3 18 0 8-2 14 4 12 20z" fill="${c}"/><path d="M32 102c8 3 12 3 18 0 6 3 10 3 18 0" fill="none" stroke="#fff" stroke-width="2" opacity=".45"/>`,
    paillettes: (c) => `<path d="M8 122c0-28 14-42 42-42s42 14 42 42z" fill="${c}"/><path d="M36 82l14 16 14-16 8 4-22 26-22-26z" fill="#fff" opacity=".3"/>${[[18, 108], [28, 98], [26, 114], [38, 110], [62, 110], [72, 98], [74, 114], [82, 108], [50, 116]].map(([x, y]) => `<path d="M${x} ${y - 5}l1.500 3.500 3.500 1.500-3.500 1.500-1.500 3.500-1.500-3.500-3.500-1.500 3.500-1.500z" fill="#fff6d0"/>`).join('')}`,
    uniforme: (c) => `<path d="M8 122c0-28 14-42 42-42s42 14 42 42z" fill="${c}"/><path d="M10 98q8-14 24-16l3 8q-16 2-25 12zM90 98q-8-14-24-16l-3 8q16 2 25 12z" fill="${OR}"/><path d="M36 81h28v10q-14 7-28 0z" fill="#000" opacity=".25"/><path d="M50 94v28" stroke="#000" stroke-width="2" opacity=".3"/>${[98, 108, 118].map((y) => `<circle cx="43" cy="${y}" r="2.400" fill="${OR}"/><circle cx="57" cy="${y}" r="2.400" fill="${OR}"/>`).join('')}<path d="M70 104h10v4H70zM72 108h6l-3 8z" fill="#fff6d0"/>`,
    trench: (c) => `<path d="M7 122c0-28 14-42 43-42s43 14 43 42z" fill="${c}"/><path d="M50 122V94L32 78 20 96l18 8zM50 122V94l18-16 12 18-18 8z" fill="${c}"/><path d="M50 122V94L32 78 20 96l18 8zM50 122V94l18-16 12 18-18 8z" fill="#000" opacity=".2"/><path d="M42 84l8 12 8-12z" fill="#fffaf0"/><path d="M47 92h6l2 30H45z" fill="${ENCRE}"/>`,
    gilet: (c) => `<path d="M8 122c0-28 14-42 42-42s42 14 42 42z" fill="#fffaf0"/><path d="M27 85l23 28 23-28 7 6-2 31H22l-2-31z" fill="${c}"/><path d="M50 113v9" stroke="#000" stroke-width="2" opacity=".3"/><path d="M38 82l12 12 12-12-4 16h-16z" fill="#fffaf0"/><path d="M8 122q0-14 6-24M92 122q0-14-6-24" stroke="#0002" stroke-width="3" fill="none"/>`,
    blouse: (c) => `<path d="M8 122c0-28 14-42 42-42s42 14 42 42z" fill="#fbfaf4"/><path d="M36 82l14 22 14-22z" fill="${c === '#ece4d2' ? '#7fb3c9' : c}"/><path d="M36 81l-8 12 22 29V104zM64 81l8 12-22 29V104z" fill="#e3e6e6"/><path d="M66 106h14v10H66z" fill="none" stroke="#b9c2c8" stroke-width="2"/><path d="M71 101v9" stroke="${c}" stroke-width="3"/>`,
    pull: (c) => `<path d="M8 122c0-28 14-42 42-42s42 14 42 42z" fill="${c}"/><path d="M34 78q16 10 32 0l2 9q-18 10-36 0z" fill="${c}"/><path d="M34 78q16 10 32 0l2 9q-18 10-36 0z" fill="#fff" opacity=".28"/><path d="M12 106l8-7 8 7 8-7 8 7 6-7 8 7 8-7 8 7 8-7 6 5" fill="none" stroke="#fff" stroke-width="3" opacity=".75"/><path d="M12 115h76" stroke="#fff" stroke-width="2" stroke-dasharray="4 5" opacity=".6"/>`,
    mariniere: (c) => `<path d="M8 122c0-28 14-42 42-42s42 14 42 42z" fill="#fbfaf4"/><path d="M18 97h64M12 107h76M9 117h82" stroke="${c}" stroke-width="5"/><path d="M34 81q16 9 32 0l1 5q-17 9-34 0z" fill="${c}"/>`,
  };
  const COIFFURES = { // [derrière la tête, devant]
    chauve: () => ['', '<path d="M36 26q8-8 20-7" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".45"/>'],
    court: (c) => ['', `<path d="M26 44c-3-20 8-31 24-31s27 11 24 31c-2-8-5-13-10-15-10 3-24 3-31-1-4 4-6 9-7 16z" fill="${c}"/>`],
    raie: (c) => ['', `<path d="M26 45c-4-22 9-33 25-33 17 0 26 12 23 33-2-9-6-14-10-17-12 3-22 0-28-8-1 8-7 13-10 25z" fill="${c}"/><path d="M36 20q9 8 26 8" stroke="#000" stroke-width="1.500" fill="none" opacity=".25"/>`],
    boucles: (c) => ['', `<g fill="${c}"><circle cx="29" cy="37" r="8"/><circle cx="33" cy="25" r="9"/><circle cx="44" cy="18" r="9"/><circle cx="57" cy="18" r="9"/><circle cx="67" cy="25" r="9"/><circle cx="71" cy="37" r="8"/><circle cx="50" cy="24" r="8"/><circle cx="26" cy="47" r="6"/><circle cx="74" cy="47" r="6"/></g>`],
    afro: (c) => [`<circle cx="50" cy="37" r="35" fill="${c}"/>`, `<path d="M27 40c0-14 10-22 23-22s23 8 23 22c-6-8-13-11-23-11s-17 3-23 11z" fill="${c}"/>`],
    carre: (c) => [`<path d="M21 66V40c0-19 13-28 29-28s29 9 29 28v26q-8 5-16 3H37q-8 2-16-3z" fill="${c}"/>`, `<path d="M27 42c0-16 9-25 23-25s23 9 23 25c-4-8-9-10-14-10H41c-5 0-10 2-14 10z" fill="${c}"/>`],
    long: (c) => [`<path d="M19 100V40c0-19 14-28 31-28s31 9 31 28v60q-9 5-18 0V60H37v40q-9 5-18 0z" fill="${c}"/>`, `<path d="M26 46c-2-19 8-31 24-31s26 12 24 31c-3-10-10-16-20-20-6 9-18 12-28 20z" fill="${c}"/>`],
    chignon: (c) => [`<circle cx="50" cy="10" r="11" fill="${c}"/>`, `<path d="M26 45c-3-20 8-32 24-32s27 12 24 32c-4-11-12-17-24-17s-20 6-24 17z" fill="${c}"/><path d="M42 13q8 5 16 0" stroke="#000" stroke-width="2" fill="none" opacity=".25"/>`],
    crete: (c) => ['', `<path d="M38 26c-3-10 0-20 8-26 0 5 3 7 5 2 3 5 5 4 8 2 5 7 6 15 3 23-7-3-16-3-24-1z" fill="${c}"/><path d="M27 42q1-8 6-12M73 42q-1-8-6-12" stroke="${c}" stroke-width="3" fill="none" opacity=".6"/>`],
  };
  const CHAPEAUX = {
    aucun: () => '',
    hautdeforme: () => `<path d="M32-14h36l-3 34H35z" fill="${ENCRE}"/><path d="M34 8h32v8H34z" fill="#cf4634"/><path d="M18 20q32-9 64 0 2 6-4 6-28-7-56 0-6 0-4-6z" fill="${ENCRE}"/><path d="M39-12l1 26" stroke="#fff" stroke-width="3" opacity=".18"/>`,
    feutre: () => `<path d="M30 20C30 0 38-4 50 0c12-4 20 0 20 20z" fill="#7a5a3a"/><path d="M29 13q21 7 42 0v8q-21 7-42 0z" fill="${ENCRE}"/><path d="M12 25q8-7 18-5 20 6 40 0 10-2 18 5-38 12-76 0z" fill="#8f6b47"/>`,
    beret: () => `<path d="M20 24C14 8 34 0 54 2c22 2 32 14 26 24q-30-10-60-2z" fill="#cf4634"/><path d="M54 2q0-5 4-7" stroke="#cf4634" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M27 23q23-7 46 2" stroke="#000" stroke-width="4" opacity=".2" fill="none"/>`,
    casquette: () => `<path d="M22 14C24 0 76 0 78 14l-6 10H28z" fill="#fbfaf4"/><path d="M27 17q23-7 46 0v9q-23-7-46 0z" fill="${ENCRE}"/><path d="M27 26q23-8 46 0 0 8-6 7-17-6-34 0-6 1-6-7z" fill="#0c1424"/><path d="M50 6l2.500 5 5 .7-3.700 3.600.9 5.200L50 18l-4.700 2.500.9-5.200-3.700-3.600 5-.7z" fill="${OR}"/>`,
    plume: () => `<path d="M26 27q24-9 48 0v7q-24-9-48 0z" fill="${ENCRE}"/><path d="M68 26C62 6 70-10 84-14c2 14-2 30-12 40z" fill="#46b3c9"/><path d="M70 24q2-20 12-34" stroke="#fff" stroke-width="1.500" fill="none" opacity=".7"/><circle cx="69" cy="28" r="5" fill="${OR}"/>`,
    cone: () => `<path d="M50-20L30 22q20 7 40 0z" fill="#6a4fc0"/><path d="M42-3l16 0M37 8l28 3" stroke="${OR}" stroke-width="5"/><path d="M30 22q20 7 40 0" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="50" cy="-20" r="6" fill="${OR}"/>`,
    couronne: () => `<path d="M27 24l-4-24 14 11L50-6l13 17L77 0l-4 24q-23-8-46 0z" fill="${OR}"/><path d="M27 24q23-8 46 0v-6q-23-8-46 0z" fill="#d99a2b"/><circle cx="50" cy="9" r="3.500" fill="#cf4634"/><circle cx="36" cy="13" r="2.500" fill="#46b3c9"/><circle cx="64" cy="13" r="2.500" fill="#46b3c9"/>`,
    toque: () => `<path d="M31 24V8C18 6 20-10 33-9 37-20 63-20 67-9c13-1 15 15 2 17v16q-19-6-38 0z" fill="#fff"/><path d="M31 24V14q19-6 38 0v10q-19-6-38 0z" fill="#dfe5e8"/><path d="M42 8V-4M58 8V-4" stroke="#cfd8dd" stroke-width="2"/>`,
    bonnet: () => `<path d="M25 26C22 2 36-6 50-6s28 8 25 32z" fill="#2f8f66"/><path d="M24 19q26-9 52 0v11q-26-9-52 0z" fill="#fbfaf4"/><circle cx="50" cy="-9" r="8" fill="#fbfaf4"/>`,
  };
  const poils = { moustache: 'M50 58c-5-5-13-4-18 2 7 5 14 4 18 0 4 4 11 5 18 0-5-6-13-7-18-2z' };
  const ACCESSOIRES = {
    aucun: () => '', boa: () => '', collier: () => '', barbe: () => '',
    lunettes: () => `<g fill="#fff" fill-opacity=".25" stroke="${ENCRE}" stroke-width="2.600"><circle cx="40" cy="46" r="8"/><circle cx="60" cy="46" r="8"/><path d="M48 45q2-2 4 0M32 44l-5-2M68 44l5-2" fill="none"/></g>`,
    fete: () => `<path d="M40 36l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1zM60 36l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#f05a8c" stroke="#fff" stroke-width="1.500"/><path d="M48 46h4" stroke="#f05a8c" stroke-width="3"/>`,
    monocle: () => `<circle cx="60" cy="46" r="8.500" fill="#fff" fill-opacity=".25" stroke="${OR}" stroke-width="2.600"/><path d="M67 51q6 14 2 32" stroke="${OR}" stroke-width="1.400" fill="none"/>`,
    loup: () => `<path d="M27 40q12-6 23 1 11-7 23-1 1 14-10 15-9 0-13-7-4 7-13 7-11-1-10-15z" fill="${ENCRE}"/><ellipse cx="39" cy="46" rx="5" ry="3.600" fill="#fff"/><ellipse cx="61" cy="46" rx="5" ry="3.600" fill="#fff"/><circle cx="40" cy="46" r="2.400" fill="${ENCRE}"/><circle cx="62" cy="46" r="2.400" fill="${ENCRE}"/><path d="M27 40q12-6 23 1 11-7 23-1" stroke="${OR}" stroke-width="1.800" fill="none"/>`,
    moustache: (c) => `<path d="${poils.moustache}" fill="${c}"/>`,
  };
  const yeux = (r = 3) => `<circle cx="41" cy="46" r="${r}" fill="${ENCRE}"/><circle cx="59" cy="46" r="${r}" fill="${ENCRE}"/><circle cx="42" cy="45" r="1" fill="#fff"/><circle cx="60" cy="45" r="1" fill="#fff"/>`;
  const trait = (d, l = 2.6) => `<path d="${d}" fill="none" stroke="${ENCRE}" stroke-width="${l}" stroke-linecap="round"/>`;
  const VISAGES = {
    sourire: () => yeux() + trait('M42 58q8 7 16 0') + trait('M37 38q4-3 8-1M55 37q4-2 8 1', 2),
    malice: () => yeux() + trait('M43 60q9 3 15-4') + trait('M36 37l9 3M64 35q-5-1-9 3', 2.2),
    serieux: () => yeux() + trait('M43 60h14') + trait('M36 38l9 2M64 38l-9 2', 2.4),
    surpris: () => yeux(3.6) + `<ellipse cx="50" cy="61" rx="4" ry="5" fill="${ENCRE}"/>` + trait('M36 35q4-4 8-2M56 33q4-2 8 2', 2),
  };
  const dents = [[22, 92], [32, 88], [42, 91], [50, 95], [58, 91], [68, 88], [78, 92]];
  let numero = 0;
  // photos : fonction qui donne l'adresse d'une image à partir de son identifiant.
  function dessiner(l, photo, cadre) {
    const c = COULEURS[l.couleur], s = PEAUX[l.peau], h = CHEVEUX[l.cheveux], [derriere, devant] = COIFFURES[l.coiffure](h);
    const perles = l.accessoire === 'collier' ? [34, 40, 46, 54, 60, 66].map((x, i) => `<circle cx="${x}" cy="${86 + [0, 4, 7, 7, 4, 0][i]}" r="3" fill="#fff8e8" stroke="#0002"/>`).join('') : '';
    const boa = l.accessoire === 'boa' ? dents.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" fill="${i % 2 ? '#c9568f' : '#e07aac'}"/>`).join('') : '';
    let tete;
    if (photo) {
      const n = 'fg' + ++numero;
      tete = `<clipPath id="${n}"><ellipse cx="50" cy="45" rx="27" ry="29"/></clipPath><ellipse cx="50" cy="45" rx="29.500" ry="31.500" fill="#fffaf0"/><image href="${photo}" x="20" y="15" width="60" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#${n})"/>`;
    } else {
      const barbe = l.accessoire === 'barbe' ? `<path d="M28 48c1 24 12 33 22 33s21-9 22-33c-4 8-10 9-15 7q-7-3-14 0c-5 2-11 1-15-7z" fill="${h}"/><path d="M44 62q6 4 12 0" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/>` : '';
      const visage = VISAGES[l.visage]();
      tete = `<circle cx="27" cy="47" r="5" fill="${s}"/><circle cx="73" cy="47" r="5" fill="${s}"/><ellipse cx="50" cy="44" rx="23" ry="27" fill="${s}"/><path d="M50 71c13 0 23-12 23-27-4 14-12 22-28 26z" fill="#000" opacity=".08"/><path d="M50 48l-2.500 6h4" fill="none" stroke="#000" stroke-width="1.800" opacity=".3" stroke-linecap="round" stroke-linejoin="round"/>${visage}${barbe}${devant}`;
    }
    const chapeau = l.chapeau === 'aucun' ? '' : `<g transform="translate(0 ${photo ? -3 : l.coiffure === 'afro' || l.coiffure === 'chignon' ? -2 : 1})">${CHAPEAUX[l.chapeau]()}</g>`;
    const cou = `<path d="M41 64h18v18q-9 7-18 0z" fill="${s}"/><path d="M41 68q9 8 18 2v5q-10 6-18-2z" fill="#000" opacity=".16"/>`;
    return `${photo ? '' : derriere}${l.tenue === 'robe' ? TENUES.robe(c, s) + cou : cou + TENUES[l.tenue](c, s)}${boa}${perles}${tete}${(ACCESSOIRES[l.accessoire] || ACCESSOIRES.aucun)(h)}${chapeau}`;
  }
  if (typeof window === 'undefined') { sortie.OPTIONS = OPTIONS; sortie.nettoyer = nettoyer; return; }
  const tete = (l) => (l.tete && window.photoSource ? window.photoSource(l.tete) : null);
  window.Figurines = { OPTIONS, COULEURS, NOMS_COULEURS, PEAUX, CHEVEUX };
  // Buste entier, ou médaillon rond centré sur la tête.
  window.figurine = (l, cls = '') => `<svg class="figurine ${cls}" viewBox="0 -22 100 144" aria-hidden="true">${dessiner(l, tete(l))}</svg>`;
  window.medaillon = (l, teinte, cls = '') => `<svg class="medaillon-p ${cls}" viewBox="-4 -20 108 124" aria-hidden="true"><circle cx="50" cy="52" r="49" fill="${teinte}"/><g clip-path="url(#rond-p)">${dessiner(l, tete(l))}</g><circle cx="50" cy="52" r="47" fill="none" stroke="${teinte}" stroke-width="5" clip-path="url(#bas-p)"/></svg>`;
  // Le médaillon laisse dépasser le chapeau en haut et coupe le buste en bas.
  const defs = document.createElement('div'); defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  defs.innerHTML = '<svg width="0" height="0"><clipPath id="rond-p"><path d="M-4-22h108v74h-7a47 47 0 0 1-94 0h-7z"/></clipPath><clipPath id="bas-p"><path d="M-4 60h108v50H-4z"/></clipPath></svg>';
  (document.body || document.documentElement).appendChild(defs);
})(typeof module === 'undefined' ? {} : module.exports);
