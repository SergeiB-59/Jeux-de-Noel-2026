// Plans des affaires, meubles vus de dessus, armes et cartes : tout est dessiné en papier découpé.
(() => {
  const E = '#1b2436', BOIS = '#8a5a34', BOIS2 = '#6b4327', OR = '#e9b949';
  const r = (x, y, l, h, f, rx = 4, plus = '') => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="${rx}" fill="${f}" ${plus}/>`;
  const o = (x, y, a, f, plus = '') => `<circle cx="${x}" cy="${y}" r="${a}" fill="${f}" ${plus}/>`;
  const t = (d, c = E, w = 3, plus = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${plus}/>`;
  const f = (d, c, plus = '') => `<path d="${d}" fill="${c}" ${plus}/>`;
  const suite = (n, g) => Array.from({ length: n }, (_, i) => g(i)).join('');
  const LIVRES = ['#cf4634', '#e39a2b', '#2f8f66', '#2f6fb0', '#c9568f', '#ece4d2', '#6a4fc0'];
  // Chaque meuble est dessiné dans une boîte l × h.
  const M = {
    tapis: (l, h) => r(0, 0, l, h, '#a63a35', 8) + r(8, 8, l - 16, h - 16, 'none', 5, `stroke="${OR}" stroke-width="4"`) + f(`M${l / 2} ${h * 0.25}l${l * 0.14} ${h * 0.25}-${l * 0.14} ${h * 0.25}-${l * 0.14}-${h * 0.25}z`, OR, 'opacity=".7"'),
    tapisr: (l) => o(l / 2, l / 2, l / 2, '#a63a35') + o(l / 2, l / 2, l / 2 - 10, 'none', `stroke="${OR}" stroke-width="5"`) + o(l / 2, l / 2, l / 2 - 24, 'none', 'stroke="#fff3d2" stroke-width="2" stroke-dasharray="6 8" opacity=".6"'),
    rayon: (l, h) => r(0, 0, l, h, BOIS2, 3) + (l > h ? suite(Math.floor((l - 8) / 10), (i) => r(5 + i * 10, 5, 8, h - 10 - ((i * 7) % 9), LIVRES[(i * 3) % 7], 1)) : suite(Math.floor((h - 8) / 10), (i) => r(5, 5 + i * 10, l - 10 - ((i * 7) % 9), 8, LIVRES[(i * 3) % 7], 1))),
    fauteuil: (l, h) => r(0, 0, l, h, '#2f6f62', 14) + r(l * 0.18, h * 0.28, l * 0.64, h * 0.62, '#43907f', 9),
    canape: (l, h) => r(0, 0, l, h, '#35528c', 14) + r(12, h * 0.3, l / 2 - 15, h * 0.62, '#4a6cae', 8) + r(l / 2 + 3, h * 0.3, l / 2 - 15, h * 0.62, '#4a6cae', 8),
    ronde: (l) => o(l / 2, l / 2, l / 2, '#fbf3df') + o(l / 2, l / 2, l / 2 - 5, 'none', 'stroke="#d8c69e" stroke-width="2"') + o(l * 0.38, l * 0.42, l * 0.11, '#e9b949') + o(l * 0.62, l * 0.6, l * 0.09, '#cf4634'),
    globe: (l) => o(l / 2, l / 2, l / 2, BOIS2) + o(l / 2, l / 2, l * 0.4, '#4ba3d6') + f(`M${l * 0.3} ${l * 0.3}q${l * 0.2}-${l * 0.12} ${l * 0.28} ${l * 0.06}t-${l * 0.1} ${l * 0.24}-${l * 0.18}-${l * 0.3}z`, '#5fae6b'),
    cheminee: (l, h) => r(0, 0, l, h, '#6f6a6a', 3) + r(l * 0.2, h * 0.3, l * 0.6, h * 0.7, '#20151a', 3) + f(`M${l * 0.36} ${h}q-4-14 8-20 2 8 8 4 0-8 4-12 12 10 8 28z`, '#f0852f') + f(`M${l * 0.45} ${h}q0-8 6-12 6 6 4 12z`, '#ffd873'),
    sapin: (l) => suite(3, (i) => f(etoile(l / 2, l / 2, l / 2 - i * l * 0.13, l * (0.36 - i * 0.09), 11), ['#1c5a45', '#256f56', '#2f8a69'][i])) + suite(7, (i) => o(l / 2 + Math.cos(i * 2.4) * l * (0.14 + i * 0.035), l / 2 + Math.sin(i * 2.4) * l * (0.14 + i * 0.035), 4, ['#cf4634', OR, '#fff'][i % 3])) + f(etoile(l / 2, l / 2, 9, 4, 5), OR),
    piano: (l, h) => f(`M0 0h${l}v${h * 0.5}q-6 ${h * 0.2}-${l * 0.3} ${h * 0.22}t-${l * 0.34} ${h * 0.28}H0z`, '#20202b') + r(4, 0, l - 8, h * 0.17, '#fffaf0', 2) + suite(Math.floor((l - 12) / 8), (i) => r(8 + i * 8, 0, 4, h * 0.1, E, 0)),
    plante: (l) => o(l / 2, l / 2, l * 0.3, '#a5603a') + suite(8, (i) => f(`M${l / 2} ${l / 2}q${l * 0.14}-${l * 0.24} 0-${l / 2}q-${l * 0.14} ${l * 0.26} 0 ${l / 2}`, i % 2 ? '#2f8f66' : '#3fae74', `transform="rotate(${i * 45} ${l / 2} ${l / 2})"`)),
    bassin: (l, h) => r(0, 0, l, h, '#d5cdb8', h / 2) + r(9, 9, l - 18, h - 18, '#4ba3d6', h / 2) + t(`M${l * 0.3} ${h * 0.45}q8-6 16 0t16 0`, '#fff', 2.5) + o(l * 0.62, h * 0.62, 7, '#5fae6b'),
    bureau: (l, h) => r(0, 0, l, h, BOIS, 5) + r(l * 0.32, h * 0.16, l * 0.36, h * 0.62, '#2f6f62', 3) + r(l * 0.4, h * 0.26, l * 0.2, h * 0.42, '#fffaf0', 1) + o(l * 0.86, h * 0.35, 7, OR) + r(8, 10, 18, 26, '#fffaf0', 1),
    coffre: (l, h) => r(0, 0, l, h, '#55606e', 5) + r(5, 5, l - 10, h - 10, '#6f7c8c', 4) + o(l / 2, h / 2, h * 0.22, '#aab4c0') + t(`M${l / 2} ${h * 0.32}v${h * 0.36}M${l * 0.33} ${h / 2}h${l * 0.34}`, '#39424e', 3),
    horloge: (l) => o(l / 2, l / 2, l / 2, BOIS2) + o(l / 2, l / 2, l * 0.42, '#fbf3df') + suite(12, (i) => r(l / 2 - 1.5, l * 0.12, 3, 8, E, 0, `transform="rotate(${i * 30} ${l / 2} ${l / 2})"`)) + t(`M${l / 2} ${l / 2}V${l * 0.2}`, '#cf4634', 4) + t(`M${l / 2} ${l / 2}L${l * 0.42} ${l * 0.28}`, E, 5),
    escalier: (l, h) => r(0, 0, l, h, BOIS2, 3) + suite(7, (i) => r(5, 5 + (i * (h - 8)) / 7, l - 10, (h - 8) / 7 - 4, i % 2 ? '#b5793f' : '#c98d52', 1)) + r(l * 0.3, 0, l * 0.4, h, '#a63a35', 0, 'opacity=".75"'),
    statue: (l) => r(0, 0, l, l, '#a9a493', 5) + r(6, 6, l - 12, l - 12, '#cfcabb', 4) + o(l / 2, l * 0.56, l * 0.26, '#f3efe3') + o(l / 2, l * 0.42, l * 0.15, '#fff'),
    billard: (l, h) => r(0, 0, l, h, BOIS2, 10) + r(10, 10, l - 20, h - 20, '#2f8a5f', 4) + suite(6, (i) => o(14 + (i % 3) * ((l - 28) / 2), i < 3 ? 13 : h - 13, 6, '#0c1424')) + suite(6, (i) => o(l * 0.62 + (i > 2 ? 24 : i ? 12 : 0), h / 2 + [0, -7, 7, -14, 0, 14][i], 6, LIVRES[i])) + o(l * 0.28, h / 2, 6, '#fff'),
    bar: (l, h) => r(0, 0, l, h, BOIS2, 8) + r(4, 4, l - 8, h - 14, '#c98d52', 6) + suite(Math.floor((l - 20) / 26), (i) => o(20 + i * 26, h / 2 - 3, 5, ['#2f8f66', '#cf4634', OR, '#fff'][i % 4])),
    fourneau: (l, h) => r(0, 0, l, h, '#3c4350', 4) + suite(3, (i) => o((l * (i + 0.5)) / 3, h / 2, h * 0.3, '#1b2028') + o((l * (i + 0.5)) / 3, h / 2, h * 0.18, 'none', `stroke="${i === 1 ? '#f0852f' : '#6f7c8c'}" stroke-width="3"`)),
    evier: (l, h) => r(0, 0, l, h, '#c7d0d6', 4) + r(8, 8, l * 0.4, h - 16, '#8fa2b0', 6) + r(l * 0.55, 8, l * 0.36, h - 16, '#8fa2b0', 6) + o(l / 2, 7, 4, '#55606e'),
    table: (l, h) => suite(3, (i) => r((l * (i + 0.5)) / 3 - 9, -9, 18, 14, '#a63a35', 5) + r((l * (i + 0.5)) / 3 - 9, h - 5, 18, 14, '#a63a35', 5)) + r(0, 0, l, h, '#fbf3df', 6) + r(6, 6, l - 12, h - 12, 'none', 4, 'stroke="#d8c69e" stroke-width="2"') + suite(3, (i) => o((l * (i + 0.5)) / 3, h / 2, h * 0.17, '#fff', 'stroke="#c9b27a" stroke-width="2"')),
    banquet: (l, h) => suite(5, (i) => r((l * (i + 0.5)) / 5 - 11, -9, 22, 14, '#a63a35', 5) + r((l * (i + 0.5)) / 5 - 11, h - 5, 22, 14, '#a63a35', 5)) + r(0, 0, l, h, '#fbf3df', 8) + r(l * 0.08, h * 0.42, l * 0.84, h * 0.16, '#a63a35', 3) + suite(5, (i) => o((l * (i + 0.5)) / 5, h * 0.24, 9, '#fff', 'stroke="#c9b27a" stroke-width="2"') + o((l * (i + 0.5)) / 5, h * 0.78, 9, '#fff', 'stroke="#c9b27a" stroke-width="2"')) + suite(3, (i) => o(l * (0.25 + i * 0.25), h / 2, 8, OR)),
    tonneau: (l) => o(l / 2, l / 2, l / 2, BOIS2) + o(l / 2, l / 2, l * 0.4, '#b5793f') + t(`M${l * 0.32} ${l * 0.2}v${l * 0.6}M${l / 2} ${l * 0.12}v${l * 0.76}M${l * 0.68} ${l * 0.2}v${l * 0.6}`, BOIS2, 2) + o(l / 2, l / 2, l * 0.4, 'none', 'stroke="#6f7c8c" stroke-width="3"'),
    caisses: (l, h) => r(0, h * 0.22, l * 0.62, h * 0.78, '#b5793f', 2) + t(`M4 ${h * 0.27}L${l * 0.58} ${h - 4}M${l * 0.58} ${h * 0.27}L4 ${h - 4}`, BOIS2, 3) + r(l * 0.5, 0, l * 0.5, h * 0.6, '#d29a56', 2) + r(l * 0.55, h * 0.06, l * 0.4, h * 0.48, 'none', 1, `stroke="${BOIS2}" stroke-width="3"`),
    chaudiere: (l, h) => r(0, 0, l, h, '#39424e', h / 2) + r(10, 10, l - 20, h * 0.34, '#55606e', h * 0.17) + suite(4, (i) => r(l * 0.18 + i * l * 0.18, 0, 6, h, OR, 0)) + o(l * 0.9, h / 2, h * 0.17, '#f0852f') + o(l * 0.9, h / 2, h * 0.09, '#ffd873'),
    charbon: (l, h) => r(0, 0, l, h, '#55606e', 6) + suite(15, (i) => o(14 + ((i * 37) % (l - 28)), 14 + ((i * 23) % (h - 28)), 9, i % 2 ? '#1b1f28' : '#2d3340')),
    levier: (l, h) => r(0, h * 0.3, l, h * 0.7, '#55606e', 6) + suite(3, (i) => t(`M${l * (0.22 + i * 0.28)} ${h * 0.75}L${l * (0.3 + i * 0.28)} ${h * 0.12}`, '#c7d0d6', 5) + o(l * (0.3 + i * 0.28), h * 0.12, 7, ['#cf4634', OR, '#3fae74'][i])),
    valises: (l, h) => r(0, h * 0.2, l * 0.45, h * 0.72, '#7a4a28', 7) + r(l * 0.15, h * 0.08, l * 0.15, h * 0.16, 'none', 4, `stroke="${E}" stroke-width="3"`) + r(l * 0.4, 0, l * 0.36, h * 0.6, '#2f6f62', 7) + r(l * 0.62, h * 0.4, l * 0.38, h * 0.6, '#a63a35', 7) + t(`M${l * 0.1} ${h * 0.2}v${h * 0.72}M${l * 0.34} ${h * 0.2}v${h * 0.72}M${l * 0.7} ${h * 0.4}v${h * 0.6}`, OR, 3),
    sacs: (l, h) => suite(3, (i) => f(`M${l * (0.04 + i * 0.3)} ${h * (0.9 - (i % 2) * 0.2)}q-6-${h * 0.5} ${l * 0.12}-${h * 0.5}l-4-9h20l-4 9q${l * 0.22} 0 ${l * 0.14} ${h * 0.5}z`, i % 2 ? '#d8c69e' : '#c2ab7c')) + t(`M${l * 0.1} ${h * 0.66}h14M${l * 0.7} ${h * 0.66}h14`, '#a63a35', 4),
    lit: (l, h) => r(0, 0, l, h, BOIS2, 6) + r(5, 5, l - 10, h - 10, '#fffaf0', 4) + r(10, 8, l - 20, h * 0.2, '#dfe5ee', 5) + r(5, h * 0.36, l - 10, h * 0.6, '#35528c', 4),
    grandlit: (l, h) => r(0, 0, l, h, BOIS2, 8) + r(6, 6, l - 12, h - 12, '#fffaf0', 6) + r(12, 12, l * 0.24, h / 2 - 16, '#dfe5ee', 6) + r(12, h / 2 + 4, l * 0.24, h / 2 - 16, '#dfe5ee', 6) + r(l * 0.38, 6, l * 0.56, h - 12, '#8a2f45', 6) + r(l * 0.38, 6, l * 0.1, h - 12, OR, 2),
    baignoire: (l, h) => r(0, 0, l, h, '#fff', h / 2) + r(8, 8, l - 16, h - 16, '#8fd0e6', h / 2 - 8) + suite(5, (i) => o(l * (0.3 + i * 0.1), h * (0.4 + (i % 2) * 0.2), 7, '#fff')) + o(l - 14, h / 2, 5, OR),
    miroir: (l, h) => r(0, 0, l, h, OR, l / 2) + r(6, 6, l - 12, h - 12, '#b9dbe8', l / 2) + t(`M${l * 0.35} ${h * 0.6}L${l * 0.65} ${h * 0.3}`, '#fff', 4),
    balustrade: (l, h) => r(0, 0, l, h, '#39424e', 3) + suite(8, (i) => o(l / 2, 12 + (i * (h - 24)) / 7, l * 0.36, '#aab4c0')),
    lanterne: (l) => o(l / 2, l / 2, l / 2, '#ffd873', 'opacity=".35"') + r(l * 0.28, l * 0.28, l * 0.44, l * 0.44, E, 5) + o(l / 2, l / 2, l * 0.13, '#ffd873'),
    cordage: (l) => suite(4, (i) => o(l / 2, l / 2, l / 2 - 3 - i * l * 0.11, 'none', `stroke="${i % 2 ? '#c2a06a' : '#a88650'}" stroke-width="${l * 0.09}"`)),
    telescope: (l) => t(`M${l * 0.2} ${l * 0.9}L${l / 2} ${l * 0.55}L${l * 0.85} ${l * 0.9}M${l / 2} ${l * 0.55}V${l * 0.95}`, BOIS2, 5) + t(`M${l * 0.25} ${l * 0.65}L${l * 0.8} ${l * 0.18}`, OR, 13),
    piscine: (l, h) => r(0, 0, l, h, '#fff', 20) + r(9, 9, l - 18, h - 18, '#3fa9d6', 14) + suite(4, (i) => t(`M24 ${28 + i * ((h - 40) / 4)}q10-7 20 0t20 0 20 0 20 0 20 0`, '#a9e0f2', 3, `transform="translate(${(i % 2) * 24} 0)"`)),
    transat: (l, h) => r(0, 0, l, h, BOIS, 5) + suite(5, (i) => r(4, 5 + (i * (h - 8)) / 5, l - 8, (h - 8) / 5 - 3, i % 2 ? '#fff' : '#cf4634', 2)),
    bouee: (l) => o(l / 2, l / 2, l * 0.36, 'none', `stroke="#fff" stroke-width="${l * 0.26}"`) + suite(4, (i) => t(`M${l / 2} ${l * 0.02}v${l * 0.24}`, '#cf4634', l * 0.18, `transform="rotate(${i * 90 + 45} ${l / 2} ${l / 2})" stroke-linecap="butt"`)),
    roue: (l) => suite(8, (i) => r(l / 2 - 4, 0, 8, l / 2, BOIS2, 4, `transform="rotate(${i * 45} ${l / 2} ${l / 2})"`)) + o(l / 2, l / 2, l * 0.32, 'none', `stroke="${BOIS}" stroke-width="9"`) + o(l / 2, l / 2, l * 0.1, OR),
    console: (l, h) => r(0, 0, l, h, '#39424e', 6) + suite(Math.floor((l - 16) / 18), (i) => (i % 4 === 3 ? r(10 + i * 18, h * 0.2, 12, h * 0.6, '#4ba3d6', 2) : o(16 + i * 18, h * (0.34 + (i % 2) * 0.32), 5, ['#cf4634', OR, '#3fae74'][i % 3]))),
    roulette: (l) => o(l / 2, l / 2, l / 2, BOIS2) + suite(16, (i) => f(`M${l / 2} ${l / 2}L${l / 2 + l * 0.42 * Math.cos((i * Math.PI) / 8)} ${l / 2 + l * 0.42 * Math.sin((i * Math.PI) / 8)}A${l * 0.42} ${l * 0.42} 0 0 1 ${l / 2 + l * 0.42 * Math.cos(((i + 1) * Math.PI) / 8)} ${l / 2 + l * 0.42 * Math.sin(((i + 1) * Math.PI) / 8)}z`, i ? (i % 2 ? '#cf4634' : '#20202b') : '#2f8f66')) + o(l / 2, l / 2, l * 0.2, OR) + o(l / 2, l / 2, l * 0.1, BOIS2),
    machinesous: (l, h) => suite(4, (i) => r((i * l) / 4 + 2, 0, l / 4 - 4, h, ['#cf4634', '#6a4fc0', '#2f8f66', '#e39a2b'][i], 4) + r((i * l) / 4 + 6, 6, l / 4 - 12, h - 14, '#fffaf0', 2)),
    scene: (l, h) => r(0, 0, l, h, BOIS, 4) + suite(8, (i) => f(`M${(i * l) / 8} 0h${l / 8}q-2 ${h * 0.7}-${l / 16} ${h * 0.7}t-${l / 16}-${h * 0.7}z`, i % 2 ? '#a63a35' : '#cf4634')),
    ancre: (l) => t(`M${l / 2} ${l * 0.18}V${l * 0.9}M${l * 0.28} ${l * 0.36}h${l * 0.44}M${l * 0.12} ${l * 0.58}q2 ${l * 0.32} ${l * 0.38} ${l * 0.32}t${l * 0.38}-${l * 0.32}`, '#39424e', 8) + o(l / 2, l * 0.12, l * 0.08, 'none', 'stroke="#39424e" stroke-width="6"'),
    canot: (l, h) => f(`M0 ${h * 0.12}h${l * 0.72}q${l * 0.22} ${h * 0.1} ${l * 0.28} ${h * 0.38}-${l * 0.06} ${h * 0.3}-${l * 0.28} ${h * 0.38}H0z`, '#fff') + f(`M8 ${h * 0.25}h${l * 0.62}q${l * 0.16} ${h * 0.05} ${l * 0.22} ${h * 0.25}-${l * 0.06} ${h * 0.2}-${l * 0.22} ${h * 0.25}H8z`, '#c98d52') + r(l * 0.2, h * 0.24, 10, h * 0.52, BOIS2, 0) + r(l * 0.48, h * 0.24, 10, h * 0.52, BOIS2, 0),
    machine: (l, h) => r(0, 0, l, h, '#55606e', 6) + suite(3, (i) => o(l * (0.2 + i * 0.3), h / 2, h * 0.3, '#39424e') + suite(6, (k) => r(l * (0.2 + i * 0.3) - 4, h * 0.14, 8, h * 0.72, i % 2 ? OR : '#aab4c0', 1, `transform="rotate(${k * 30} ${l * (0.2 + i * 0.3)} ${h / 2})"`)) + o(l * (0.2 + i * 0.3), h / 2, h * 0.12, '#39424e')),
    ecrans: (l, h) => suite(5, (i) => r((i * l) / 5 + 2, 0, l / 5 - 4, h, E, 3) + r((i * l) / 5 + 6, 4, l / 5 - 12, h - 10, ['#4ba3d6', '#c9568f', '#3fae74', '#e39a2b', '#6a4fc0'][i], 2)),
    coiffeuse: (l, h) => r(0, h * 0.35, l, h * 0.65, '#e07aac', 4) + r(l * 0.18, 0, l * 0.64, h * 0.42, '#b9dbe8', 3) + suite(7, (i) => o(l * (0.2 + i * 0.1), h * 0.42, 4, '#ffd873')) + o(l * 0.12, h * 0.68, 5, '#fff') + r(l * 0.84, h * 0.55, 8, 12, '#cf4634', 2),
    portant: (l, h) => t(`M0 ${h * 0.5}h${l}`, '#aab4c0', 5) + suite(Math.floor(l / 17), (i) => r(6 + i * 17, h * 0.08, 12, h * 0.84, LIVRES[(i * 2 + 1) % 7], 5)),
    podium: (l) => o(l / 2, l / 2, l / 2, '#2c1f4f') + o(l / 2, l / 2, l / 2 - 12, '#4a3288') + suite(24, (i) => o(l / 2 + (l / 2 - 6) * Math.cos((i * Math.PI) / 12), l / 2 + (l / 2 - 6) * Math.sin((i * Math.PI) / 12), 4, '#ffd873')) + f(etoile(l / 2, l / 2, l * 0.34, l * 0.15, 5), OR) + f(etoile(l / 2, l / 2, l * 0.24, l * 0.105, 5), '#fff3d2'),
    projo: (l) => o(l / 2, l / 2, l / 2, '#39424e') + o(l / 2, l / 2, l * 0.34, '#ffd873') + o(l / 2, l / 2, l * 0.18, '#fff'),
    camera: (l, h) => r(0, h * 0.2, l * 0.66, h * 0.6, '#39424e', 5) + f(`M${l * 0.66} ${h * 0.4}L${l} ${h * 0.16}v${h * 0.68}L${l * 0.66} ${h * 0.6}z`, '#55606e') + o(l * 0.2, h * 0.36, 6, '#cf4634'),
    rangs: (l, h) => suite(6, (i) => suite(8, (k) => r((i * l) / 6 + 4, (k * h) / 8 + 3, l / 6 - 12, h / 8 - 8, (i + k) % 3 ? '#a63a35' : '#cf4634', 6))),
    echelle: (l, h) => t(`M${l * 0.2} 0v${h}M${l * 0.8} 0v${h}${suite(6, (i) => `M${l * 0.2} ${h * (0.1 + i * 0.16)}h${l * 0.6}`)}`, '#c98d52', 6),
    fusees: (l, h) => r(0, h * 0.62, l, h * 0.38, BOIS2, 4) + suite(5, (i) => r(l * (0.07 + i * 0.19), h * 0.2, 13, h * 0.55, LIVRES[i], 2) + f(`M${l * (0.07 + i * 0.19) - 3} ${h * 0.2}l9.500-${h * 0.2} 9.500 ${h * 0.2}z`, OR)),
    antenne: (l) => o(l / 2, l / 2, l / 2, '#c7d0d6') + o(l / 2, l / 2, l * 0.36, '#fff') + t(`M${l / 2} ${l / 2}L${l * 0.8} ${l * 0.2}`, '#55606e', 5) + o(l * 0.8, l * 0.2, 6, '#cf4634'),
    sarcophage: (l, h) => f(`M${l * 0.25} 0h${l * 0.5}l${l * 0.25} ${h * 0.24}-${l * 0.14} ${h * 0.76}H${l * 0.14}L0 ${h * 0.24}z`, '#c8922f') + f(`M${l * 0.3} ${h * 0.05}h${l * 0.4}l${l * 0.17} ${h * 0.2}-${l * 0.12} ${h * 0.68}H${l * 0.25}L${l * 0.13} ${h * 0.25}z`, OR) + o(l / 2, h * 0.17, l * 0.17, '#f1bf97') + suite(4, (i) => r(l * 0.25, h * (0.38 + i * 0.12), l * 0.5, 6, i % 2 ? '#cf4634' : '#2f6fb0', 1)),
    pyramide: (l) => f(`M0 0h${l}L${l / 2} ${l / 2}z`, '#f0d694') + f(`M${l} 0v${l}L${l / 2} ${l / 2}z`, '#d2a950') + f(`M${l} ${l}H0L${l / 2} ${l / 2}z`, '#b88f3c') + f(`M0 ${l}V0l${l / 2} ${l / 2}z`, '#e2c070'),
    dino: (l, h) => t(`M${l * 0.02} ${h * 0.8}Q${l * 0.3} ${h * 0.7} ${l * 0.42} ${h * 0.5}T${l * 0.82} ${h * 0.26}`, '#f3efe3', 11) + suite(7, (i) => t(`M${l * (0.32 + i * 0.06)} ${h * (0.64 - i * 0.055)}q${l * 0.03} ${h * 0.12}-4 ${h * (0.26 - Math.abs(i - 3) * 0.02)}`, '#f3efe3', 5)) + t(`M${l * 0.42} ${h * 0.55}l-${l * 0.05} ${h * 0.28} ${l * 0.05} ${h * 0.15}M${l * 0.62} ${h * 0.42}l${l * 0.06} ${h * 0.24}-${l * 0.02} ${h * 0.2}`, '#f3efe3', 9) + f(`M${l * 0.78} ${h * 0.12}h${l * 0.12}l${l * 0.1} ${h * 0.14}-${l * 0.04} ${h * 0.12}-${l * 0.1}-${h * 0.03}-${l * 0.1} ${h * 0.05}z`, '#f3efe3') + o(l * 0.87, h * 0.2, 5, E),
    armure: (l) => r(0, 0, l, l, '#6b4327', 5) + o(l / 2, l * 0.6, l * 0.36, '#8f9caa') + o(l / 2, l * 0.42, l * 0.21, '#c7d0d6') + t(`M${l * 0.36} ${l * 0.42}h${l * 0.28}`, E, 4) + f(`M${l / 2} ${l * 0.24}q8-10 0-14-10 6 0 14`, '#cf4634'),
    vitrine: (l, h) => r(0, 0, l, h, BOIS2, 5) + r(6, 6, l - 12, h - 12, '#cfe6ee', 3) + suite(Math.max(3, Math.floor(l / 46)), (i) => (i % 2 ? o(28 + i * 40, h / 2, 9, OR) : f(`M${20 + i * 40} ${h / 2 + 9}l8-20 8 20z`, '#a678d8'))) + t(`M14 ${h - 14}L${h - 14} 14`, '#fff', 5, 'opacity=".8"'),
    diamant: (l) => r(l * 0.12, l * 0.12, l * 0.76, l * 0.76, '#23304a', 8, `transform="rotate(45 ${l / 2} ${l / 2})"`) + f(`M${l * 0.3} ${l * 0.32}h${l * 0.4}l${l * 0.14} ${l * 0.16}L${l / 2} ${l * 0.8} ${l * 0.16} ${l * 0.48}z`, '#9fe4f4') + f(`M${l * 0.3} ${l * 0.32}l${l * 0.08} ${l * 0.16}H${l * 0.16}zM${l * 0.62} ${l * 0.48}L${l / 2} ${l * 0.8}l-${l * 0.12}-${l * 0.32}z`, '#fff') + t(`M${l * 0.16} ${l * 0.48}h${l * 0.68}`, '#4ba3d6', 2),
    barriere: (l) => r(0, 0, l, l, 'none', l * 0.3, 'stroke="#cf4634" stroke-width="5" stroke-dasharray="16 7"') + suite(8, (i) => o(l / 2 + l * 0.49 * Math.cos((i * Math.PI) / 4 + 0.39), l / 2 + l * 0.49 * Math.sin((i * Math.PI) / 4 + 0.39), 7, OR)),
    tableaux: (l, h) => suite(6, (i) => r((i * l) / 6 + 5, 0, l / 6 - 10, h, OR, 2) + r((i * l) / 6 + 10, 5, l / 6 - 20, h - 10, ['#4ba3d6', '#cf4634', '#2f8f66', '#6a4fc0', '#e39a2b', '#2a3350'][i], 1)),
    banc: (l, h) => r(0, 0, l, h, '#a63a35', 8) + r(6, 6, l - 12, h - 12, '#cf4634', 6),
    chevalet: (l, h) => t(`M${l * 0.5} 0L${l * 0.1} ${h}M${l * 0.5} 0L${l * 0.9} ${h}`, BOIS2, 5) + r(l * 0.08, h * 0.18, l * 0.84, h * 0.55, '#fffaf0', 2) + f(`M${l * 0.14} ${h * 0.66}l${l * 0.2}-${h * 0.24} ${l * 0.16} ${h * 0.14} ${l * 0.14}-${h * 0.2} ${l * 0.22} ${h * 0.3}z`, '#3fae74') + o(l * 0.7, h * 0.3, 6, OR),
  };
  function etoile(cx, cy, a, b, n) { let d = ''; for (let i = 0; i < n * 2; i++) { const q = i % 2 ? b : a, g = (i * Math.PI) / n - Math.PI / 2; d += `${i ? 'L' : 'M'}${(cx + q * Math.cos(g)).toFixed(1)} ${(cy + q * Math.sin(g)).toFixed(1)}`; } return d + 'z'; }

  const SOLS = {
    parquet: ['#b98450', '<path d="M0 0h80v20H0zM0 20h40v20H0zM40 20h40v20H40z" fill="none" stroke="#9a6a3c" stroke-width="2"/>', 80, 40],
    chevron: ['#c4935c', '<path d="M0 0l20 20L40 0M0 20l20 20 20-20M20 0v40M0 0v40" fill="none" stroke="#a67742" stroke-width="2"/>', 40, 40],
    planches: ['#a2703f', '<path d="M0 0h120v24H0M70 0v24" fill="none" stroke="#855a30" stroke-width="2.500"/>', 120, 24],
    carreaux: ['#dfe7e2', '<path d="M0 0h36v36H0z" fill="none" stroke="#b9c9c4" stroke-width="2.500"/><path d="M18 11l7 7-7 7-7-7z" fill="#a9c6c0"/>', 36, 36],
    damier: ['#ece4d2', '<path d="M0 0h32v32H0zM32 32h32v32H32z" fill="#46536b"/>', 64, 64],
    moquette: ['#5b3560', '<path d="M20 8l8 12-8 12-8-12z" fill="#74477a"/>', 40, 40],
    metal: ['#7d8996', '<path d="M4 10l10-6M24 24l10-6M24 10l10 6M4 24l10 6" stroke="#97a3b0" stroke-width="3" stroke-linecap="round"/>', 40, 36],
    pierre: ['#8b8a90', '<path d="M0 0h70v30H0zM0 30h30v30H0zM30 30h40v30H30z" fill="none" stroke="#74737a" stroke-width="3"/>', 70, 60],
    pont: ['#cfa36a', '<path d="M0 0h140v18H0M90 0v18" fill="none" stroke="#a9804b" stroke-width="2.500"/>', 140, 18],
    sable: ['#dcc08a', '<circle cx="8" cy="8" r="1.800" fill="#c2a36a"/><circle cx="24" cy="20" r="1.800" fill="#c2a36a"/>', 34, 30],
    scene: ['#33235c', '<path d="M0 0h48v48H0z" fill="none" stroke="#453078" stroke-width="3"/>', 48, 48],
  };
  // Alentours du lieu, sous les pièces.
  const arbre = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${M.sapin(60).split('<circle')[0]}</g>`;
  const FONDS = {
    neige: () => r(0, 0, 1220, 900, '#dfe9f2', 26) + suite(14, (i) => o((i * 211) % 1220, (i * 137) % 900, 50 + (i % 4) * 16, '#f3f8fb')) + suite(9, (i) => arbre([4, 1162, 6, 1160, 380, 800, 1164, 2, 600][i], [120, 250, 500, 560, 0, 852, 830, 800, 856][i], 0.8)),
    rails: () => r(0, 0, 1220, 900, '#dfe9f2', 26) + suite(12, (i) => o((i * 193) % 1220, (i * 151) % 900, 60, '#f3f8fb')) + suite(3, (k) => { const y = 88 + k * 273; return suite(40, (i) => r(12 + i * 30, y - 6, 12, 192, '#7a5a40', 2)) + r(0, y + 14, 1220, 9, '#8794a2', 0) + r(0, y + 152, 1220, 9, '#8794a2', 0); }) + `<path d="M1180 190q60 140 0 260M40 460q-60 140 0 260" fill="none" stroke="#39424e" stroke-width="30"/>`,
    mer: () => r(0, 0, 1220, 900, '#1f5f8f', 26) + suite(26, (i) => t(`M${(i * 173) % 1160} ${20 + ((i * 97) % 860)}q12-9 24 0t24 0`, '#6fb4d9', 4)) + f('M70 92Q60 82 90 80H1010Q1130 190 1208 462Q1130 740 1010 848H90Q60 846 70 836Q10 464 70 92z', '#f3efe3') + f('M88 106Q84 100 100 100H1002Q1110 206 1180 462Q1110 722 1002 828H100Q84 828 88 822Q34 464 88 106z', '#b5793f') + t('M70 92Q10 464 70 836M1010 80Q1130 190 1208 462Q1130 740 1010 848', '#cf4634', 9),
    ville: () => r(0, 0, 1220, 900, '#18233f', 26) + suite(60, (i) => r((i * 83) % 1200, (i * 59) % 880, 16, 16, i % 3 ? '#26365c' : '#ffd46b', 2, 'opacity=".5"')) + r(36, 26, 1148, 848, '#2b2146', 18),
    parc: () => r(0, 0, 1220, 900, '#7fae84', 26) + suite(16, (i) => o((i * 229) % 1220, (i * 167) % 900, 46, '#8fbd92')) + suite(10, (i) => `<g transform="translate(${[2, 1166, 4, 1164, 6, 1166, 300, 860, 300, 860][i]} ${[60, 90, 320, 380, 640, 700, 2, 2, 858, 858][i]}) scale(.8)">${M.plante(60)}</g>`) + r(40, 40, 1140, 830, '#d5cdb8', 14),
  };
  let nid = 0;
  // Centre du passage entre deux pièces : milieu du bord qu'elles partagent.
  function passage(a, b) {
    const x1 = Math.max(a.x, b.x), x2 = Math.min(a.x + a.l, b.x + b.l), y1 = Math.max(a.y, b.y), y2 = Math.min(a.y + a.h, b.y + b.h);
    if (x2 - x1 > 40) return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, l: 74, h: Math.abs(y2 - y1) + 14, v: true };
    return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, l: Math.abs(x2 - x1) + 14, h: 74, v: false };
  }
  const sols = (n) => Object.entries(SOLS).map(([k, [c, d, l, h]]) => `<pattern id="${n}${k}" width="${l}" height="${h}" patternUnits="userSpaceOnUse"><path d="M0 0h${l}v${h}H0z" fill="${c}"/>${d}</pattern>`).join('');
  const dansPiece = (p, n) => `<rect width="${p.l}" height="${p.h}" fill="url(#${n}${p.sol})"/><path d="M0 0h${p.l}v14H14v${p.h - 14}H0z" fill="#000" opacity=".2"/>` + p.meubles.map(([m, x, y, l, h]) => `<g transform="translate(${x} ${y})">${m.startsWith('tapis') || m === 'barriere' ? '' : `<rect x="4" y="6" width="${l}" height="${h}" rx="${l === h ? l / 2 : 6}" fill="#000" opacity=".2"/>`}${M[m] ? M[m](l, h) : ''}</g>`).join('');

  window.plan = (a, { petit = false } = {}) => {
    const n = 'pl' + ++nid + '-';
    const portes = a.portes.map(([i, j]) => { const q = passage(a.pieces[i], a.pieces[j]); return `<rect x="${q.x - q.l / 2}" y="${q.y - q.h / 2}" width="${q.l}" height="${q.h}" fill="#e8c98a"/>` + (q.v ? `<path d="M${q.x - 37} ${q.y - q.h / 2}v${q.h}M${q.x + 37} ${q.y - q.h / 2}v${q.h}" stroke="#4a2f22" stroke-width="7"/>` : `<path d="M${q.x - q.l / 2} ${q.y - 37}h${q.l}M${q.x - q.l / 2} ${q.y + 37}h${q.l}" stroke="#4a2f22" stroke-width="7"/>`); }).join('');
    // Passages secrets : une trappe numérotée dans chaque pièce reliée.
    const nb = {}; const trappes = a.secrets.flatMap(([i, j], k) => [i, j].map((s) => { const p = a.pieces[s], q = (nb[s] = (nb[s] || 0) + 1) - 1; return `<g transform="translate(${p.x + p.l - 44 - q * 46} ${p.y + p.h - 44})"><rect width="36" height="36" rx="5" fill="#20151a" stroke="${OR}" stroke-width="3"/><text x="18" y="26" text-anchor="middle" font-size="23" font-weight="800" fill="${OR}" font-family="Bricolage, sans-serif">${'ABCD'[k]}</text></g>`; })).join('');
    return `<svg class="plan-a ${petit ? 'petit' : ''}" viewBox="0 0 1220 900"><defs>${sols(n)}</defs>${FONDS[a.fond]()}
      ${a.pieces.map((p) => `<rect x="${p.x - 11}" y="${p.y - 11}" width="${p.l + 22}" height="${p.h + 22}" rx="8" fill="#4a2f22"/>`).join('')}
      ${a.pieces.map((p, i) => `<g class="piece" data-p="${i}" transform="translate(${p.x} ${p.y})">${dansPiece(p, n)}<rect class="voile-p" width="${p.l}" height="${p.h}"/></g>`).join('')}${portes}${trappes}
      ${petit ? '' : a.pieces.map((p) => { const l = p.nom.length * 12.5 + 28; return `<g transform="translate(${p.x + p.l / 2} ${p.y + 1})"><rect x="${-l / 2}" y="-17" width="${l}" height="36" rx="6" fill="#f6ecd8" stroke="#4a2f22" stroke-width="3"/><text y="9" text-anchor="middle" font-size="23" font-weight="700" fill="#23304a" font-family="Bricolage, sans-serif">${esc(p.nom)}</text></g>`; }).join('')}</svg>`;
  };
  window.vignettePiece = (p) => { const n = 'vp' + ++nid + '-', c = Math.min(p.l, p.h * 1.25); return `<svg class="vignette" viewBox="${(p.l - c) / 2} 0 ${c} ${p.h}" preserveAspectRatio="xMidYMid slice"><defs>${sols(n)}</defs>${dansPiece(p, n)}</svg>`; };

  // ───── Armes, sur une grille de 100 ─────
  const A = {
    chandelier: f('M44 92h12l4-46H40z', '#c7d0d6') + f('M26 92h48v6H26z', '#8fa2b0') + t('M22 34v14q0 10 28 10t28-10V34M50 58V28', '#c7d0d6', 6) + suite(3, (i) => r(17 + i * 28, 14, 10, 20, '#fffaf0', 2) + f(`M${22 + i * 28} 2q7 8 0 12-7-4 0-12z`, '#f0852f')),
    tisonnier: t('M22 88L72 24', '#39424e', 7) + t('M72 24q10-12 16-2t-8 16', '#39424e', 7) + o(20, 90, 7, OR) + t('M28 80l8-10', OR, 9),
    dague: f('M50 4l9 14-4 44H45l-4-44z', '#c7d0d6') + f('M50 4l9 14-4 44h-5z', '#8fa2b0') + r(30, 60, 40, 9, OR, 4) + r(44, 68, 12, 22, '#a63a35', 3) + o(50, 93, 6, OR),
    corde: t('M20 40q-8-26 30-26t30 28-32 28-26-20 26-18 18 16-14 10', '#cf4634', 9) + t('M46 60q-6 14-14 18M56 70v14', '#cf4634', 9) + f('M24 76l14 6-10 14-12-8z', OR) + f('M48 82h16l2 14H46z', OR),
    poison: f('M40 10h20v20l16 40q4 22-18 24H42q-22-2-18-24l16-40z', '#cfe6ee') + f('M31 58h38l7 14q2 20-18 20H42q-20 0-18-20z', '#3fae74') + r(38, 4, 24, 12, BOIS, 3) + o(50, 72, 10, '#fffaf0') + o(46.500, 71, 2.500, E) + o(53.500, 71, 2.500, E) + r(45, 80, 10, 5, '#fffaf0', 1),
    buste: f('M22 98h56l-6-10H28z', '#a9a493') + f('M26 88c0-16 10-20 17-22v-8h14v8c7 2 17 6 17 22z', '#f3efe3') + f('M34 34c0-16 8-24 17-24s16 8 16 22l5 9-6 3c0 12-6 18-14 18s-18-10-18-28z', '#fff') + f('M34 36c-3-20 8-30 19-28 9 0 14 6 14 14-12-3-18 0-20 12-4-2-7 2-6 8z', '#cfcabb') + o(59, 34, 2, '#8a8474'),
    cle: t('M32 74L72 30', '#8fa2b0', 13) + f('M62 14l14-6-4 14 8 8 14-4-6 14c-8 8-20 6-26 0s-8-18 0-26z', '#aab4c0') + o(27, 79, 15, '#aab4c0') + o(27, 79, 7, '#39424e'),
    pelle: t('M74 14L44 56', BOIS, 8) + t('M64 8l20 14', BOIS2, 8) + f('M46 46l14 11c2 18-14 38-38 36-4-22 8-44 24-47z', '#55606e') + o(28, 78, 8, '#1b1f28') + o(38, 70, 7, '#2d3340'),
    couteau: f('M46 6c12 6 14 28 10 50H44c-2-20-4-38 2-50z', '#c7d0d6') + r(36, 54, 28, 8, OR, 4) + r(42, 60, 16, 32, BOIS2, 7) + o(50, 70, 2.500, OR) + o(50, 82, 2.500, OR),
    foulard: f('M12 24q20-16 38 0t38-4q6 18-10 24-14 4-28-4-16 8-30 4-12-6-8-20z', '#c9568f') + f('M56 40q14 24 2 54l20-6q8-26-6-46z', '#e07aac') + t('M20 28q16-8 30 4t30-4', '#fff', 3, 'stroke-dasharray="1 8"') + t('M66 50q8 18 2 36', '#fff', 3, 'stroke-dasharray="1 8"'),
    canne: t('M20 92L62 34', BOIS2, 9) + t('M62 34L84 4', '#c7d0d6', 5) + r(50, 30, 22, 9, OR, 4, 'transform="rotate(-54 61 34)"') + o(18, 94, 5, OR),
    valise: r(10, 30, 80, 58, '#7a4a28', 9) + t('M38 30V18h24v12', E, 6) + r(10, 50, 80, 9, OR, 0) + r(22, 30, 8, 58, BOIS2, 0) + r(70, 30, 8, 58, BOIS2, 0) + r(44, 46, 12, 16, '#ffd873', 3) + r(34, 66, 26, 14, '#fbf3df', 2),
    harpon: t('M14 90L70 32', BOIS, 7) + f('M66 38L92 6 78 44l-2-10-10 2z', '#aab4c0') + t('M20 84q-4 16 20 8t30 2', '#c2a06a', 4),
    ancre: t('M50 26v62M30 40h40M14 60q4 28 36 28t36-28', '#55606e', 9) + o(50, 16, 8, 'none', 'stroke="#55606e" stroke-width="7"') + f('M6 66l10-18 12 16zM94 66L84 48 72 64z', '#55606e'),
    champagne: f('M42 6h16v24c10 8 12 14 12 24v38q0 6-6 6H36q-6 0-6-6V54c0-10 2-16 12-24z', '#2f6f4f') + f('M41 4h18v26H41z', OR) + r(30, 58, 40, 24, '#fbf3df', 0) + t('M36 66h28M40 74h20', '#a63a35', 3),
    fusee: r(38, 26, 24, 56, '#cf4634', 4) + f('M36 28L50 4l14 24z', OR) + r(38, 44, 24, 10, '#fff', 0) + r(42, 82, 16, 8, E, 0) + t('M50 90v8M42 92l-6 6M58 92l6 6', '#f0852f', 5),
    cordage: `<g transform="translate(14 10)">${M.cordage(72)}</g>` + t('M76 70q14 6 10 24', '#a88650', 8),
    pic: f('M47 34h6l-3 62z', '#aab4c0') + r(38, 6, 24, 32, BOIS, 9) + r(38, 28, 24, 8, OR, 2) + f('M66 60l14-8 12 10-4 18-18 2-8-10z', '#bfe6f4') + t('M70 64l10 4 4 10', '#fff', 3),
    micro: o(50, 26, 20, OR) + t('M34 20h32M32 28h36M38 12h24M36 36h28M42 8v36M50 6v40M58 8v36', '#b8862a', 2) + f('M36 46h28l-7 44H43z', '#d9a63a') + r(36, 44, 28, 7, '#fff3d2', 2),
    projecteur: f('M20 30l44-14 12 34-44 16z', '#39424e') + f('M66 14l12 38 16 2L76 6z', '#ffd873') + t('M46 60l-14 34M46 60l18 34M46 60v34', '#55606e', 5) + r(16, 36, 12, 24, '#55606e', 3, 'transform="rotate(-18 22 48)"'),
    cable: t('M18 24q34-20 58 4t-14 40-44-6 14-26 38 8-6 40', '#20202b', 8) + r(8, 14, 16, 20, '#cf4634', 4) + t('M10 14V6M20 14V6', '#c7d0d6', 4) + t('M46 84v12M54 82l6 12M40 82l-8 10', '#f0852f', 3),
    trophee: f('M28 8h44v24q0 24-22 26Q28 56 28 32z', OR) + t('M28 14H14q0 24 18 26M72 14h14q0 24-18 26', OR, 6) + r(45, 56, 10, 18, '#b8862a', 0) + r(28, 74, 44, 10, OR, 2) + r(22, 84, 56, 12, BOIS2, 2) + f(etoile(50, 30, 13, 5.5, 5), '#fff3d2'),
    laque: r(32, 30, 36, 66, '#e07aac', 7) + r(32, 50, 36, 22, '#fbf3df', 0) + f('M38 30q0-10 12-10t12 10z', '#c7d0d6') + r(43, 8, 14, 13, '#c9568f', 2) + suite(5, (i) => o(70 + i * 6, 12 + ((i * 7) % 12), 3, '#bfe6f4')) + f(etoile(50, 61, 9, 4, 5), '#c9568f'),
    canon: f('M10 78L52 34l18 18-44 42z', '#6a4fc0') + t('M24 64l18 18M36 52l18 18', OR, 6) + suite(12, (i) => r(58 + ((i * 17) % 34), 6 + ((i * 13) % 40), 7, 7, LIVRES[i % 7], 1, `transform="rotate(${i * 31} ${60 + ((i * 17) % 34)} ${8 + ((i * 13) % 40)})"`)),
    sabre: f('M10 82Q52 60 88 8q-4 46-68 82z', '#c7d0d6') + t('M14 86Q54 62 86 12', '#fff', 2) + r(10, 74, 24, 9, OR, 4, 'transform="rotate(50 22 78)"') + t('M16 86L6 96', '#a63a35', 10),
    os: t('M28 72L72 28', '#cdbf9c', 16) + o(20, 70, 11, '#cdbf9c') + o(30, 82, 11, '#cdbf9c') + o(70, 18, 11, '#cdbf9c') + o(82, 30, 11, '#cdbf9c') + t('M40 66l22-22', '#a8976c', 4),
    sceptre: t('M28 94L58 36', OR, 8) + t('M34 84l6-12M44 64l6-12', '#2f6fb0', 8) + f('M50 40q-6-24 14-34 6 14 22 10-2 22-22 28z', OR) + o(66, 24, 6, '#cf4634') + o(26, 96, 5, OR),
    statuette: f('M30 98h40l-4-12H34z', '#6b4327') + f('M36 86V56q-10-8-4-20Q30 8 50 8t18 28q6 12-4 20v30z', '#3f7d6a') + o(43, 30, 5, '#ffd873') + o(57, 30, 5, '#ffd873') + o(43, 30, 2, E) + o(57, 30, 2, E) + f('M40 42h20l-3 9H43z', E) + t('M44 42v5M50 42v5M56 42v5', '#fff', 2.5) + t('M42 62h16M42 72h16', '#8fd0b5', 4),
    arbalete: t('M50 12v80', BOIS, 11) + t('M12 40Q50 2 88 40', '#55606e', 7) + t('M12 40L50 60 88 40', '#fbf3df', 2.5) + t('M50 6v50', '#c7d0d6', 4) + f('M50 0l7 12H43z', '#8fa2b0') + r(42, 66, 16, 8, OR, 2),
    cadre: r(12, 10, 76, 80, OR, 5) + r(18, 16, 64, 68, '#b8862a', 3) + r(25, 23, 50, 54, '#2b4a5a', 1) + o(50, 44, 12, '#f1bf97') + f('M32 77q0-20 18-20t18 20z', '#a63a35') + t('M42 49q8 6 16 0', E, 3) + f('M38 42q2-16 12-14 12 0 12 14-10-8-24 0z', E),
  };
  window.arme = (id, cls = '') => `<svg class="arme ${cls}" viewBox="0 0 100 100" aria-hidden="true">${A[id] || ''}</svg>`;
  // Une carte de l'enquête : personnage, arme ou pièce. « c » est donnée par le serveur : { t, i }.
  window.carteEnquete = (e, c, cls = '') => {
    if (!c) return `<div class="ce dos ${cls}"><i>?</i></div>`;
    if (c.t === 's') { const s = e.sieges[c.i]; return `<div class="ce suspect ${cls}" style="--t:${s.teinte}"><div>${figurine(s.look)}</div><b>${esc(s.nom)}</b></div>`; }
    if (c.t === 'a') { const a = e.affaire.armes[c.i]; return `<div class="ce ${cls}" style="--t:#6f7c8c"><div>${arme(a.id)}</div><b>${esc(a.nom)}</b></div>`; }
    const p = e.affaire.pieces[c.i]; return `<div class="ce lieu ${cls}" style="--t:#8a5a34"><div>${vignettePiece(p)}</div><b>${esc(p.nom)}</b></div>`;
  };
  window.PLANS_CONNUS = { meubles: Object.keys(M), armes: Object.keys(A), sols: Object.keys(SOLS), fonds: Object.keys(FONDS) };
})();
