// Le village en papier découpé, son horloge et la neige.
window.Decor = (() => {
  const alea = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const maison = (x, y, l, h, mur, toit) => {
    let s = `<g><path d="M${x} ${y}v-${h}h${l}v${h}z" fill="${mur}"/><path d="M${x + l * 0.62} ${y}v-${h}h${l * 0.38}v${h}z" fill="#000" opacity=".14"/><path d="M${x - 14} ${y - h}l${l / 2 + 14}-${l * 0.5} ${l / 2 + 14} ${l * 0.5}z" fill="${toit}"/><path d="M${x - 14} ${y - h}l${l / 2 + 14}-${l * 0.5} ${l / 2 + 14} ${l * 0.5}-9 0-${l / 2 + 5}-${l * 0.36}-${l / 2 + 5} ${l * 0.36}z" fill="#eef4f8"/>`;
    const n = Math.max(1, Math.floor(l / 46)), e = Math.max(1, Math.floor(h / 62));
    for (let j = 0; j < e; j++) for (let i = 0; i < n; i++) {
      const fx = x + (l / n) * (i + 0.5) - 10, fy = y - h + 22 + j * 58, on = alea() < 0.72;
      s += `<path class="${on ? 'fen' : ''}" style="animation-delay:-${(alea() * 20).toFixed(1)}s" d="M${fx} ${fy}h20v28h-20z" fill="${on ? '#ffd46b' : '#22375a'}"/><path d="M${fx + 10} ${fy}v28M${fx} ${fy + 13}h20" stroke="${mur}" stroke-width="2.500"/>`;
    }
    return s + '</g>';
  };
  // Ampoules dorées tendues d'un toit à l'autre.
  const guirlande = (x1, y1, x2, y2) => {
    const creux = 46, n = Math.round((x2 - x1) / 34); let s = `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + creux * 2} ${x2} ${y2}" fill="none" stroke="#1a1838" stroke-width="3"/>`;
    for (let i = 1; i < n; i++) { const u = i / n, x = x1 + (x2 - x1) * u, y = (1 - u) ** 2 * y1 + 2 * u * (1 - u) * ((y1 + y2) / 2 + creux * 2) + u * u * y2; s += `<circle class="fen" style="animation-delay:-${(alea() * 20).toFixed(1)}s" cx="${x.toFixed(0)}" cy="${(y + 6).toFixed(0)}" r="6" fill="${['#ffd873', '#fff3d2', '#ff9ccf'][i % 3]}"/>`; }
    return s;
  };
  const jour = new Date(), annee = jour.getFullYear() + (jour.getMonth() === 11 ? 1 : 0);
  const sapin = (x, y, k, c = '#1e5a49') => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-7 0h14v-20h-14z" fill="#3b2a20"/><path d="M-52-18L0-88 52-18zM-42-58L0-122 42-58zM-30-98L0-152 30-98z" fill="${c}"/><path d="M0-152l30 54H12zM0-122l42 64H16zM0-88l52 70H20z" fill="#000" opacity=".16"/><path d="M-30-98L0-152 30-98q-15 9-30-3-15 12-30 3zM-42-58l14-21q14 10 28 0 14 10 28 0l14 21q-20 9-42-3-22 12-42 3z" fill="#eef4f8" opacity=".92"/></g>`;
  let etoiles = '';
  for (let i = 0; i < 120; i++) etoiles += `<circle cx="${(alea() * 1920).toFixed(0)}" cy="${(alea() * 640).toFixed(0)}" r="${(0.8 + alea() * 2).toFixed(1)}" opacity="${(0.25 + alea() * 0.65).toFixed(2)}"/>`;
  let chiffres = '';
  for (let i = 0; i < 12; i++) chiffres += `<path transform="rotate(${i * 30})" d="M${i % 3 ? -2.5 : -4}-78h${i % 3 ? 5 : 8}v${i % 3 ? 10 : 17}h-${i % 3 ? 5 : 8}z"/>`;
  const svg = `
  <svg id="ciel" viewBox="0 0 1920 1080"><defs>
    <linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1330"/><stop offset=".55" stop-color="#232a5e"/><stop offset="1" stop-color="#5a4a8c"/></linearGradient></defs>
    <path fill="url(#gc)" d="M0 0h1920v1080H0z"/><g fill="#fdf3d6">${etoiles}</g>
    <g id="lune"><circle cx="1180" cy="190" r="86" fill="#f8ecca"/><circle cx="1148" cy="172" r="15" fill="#e6d6ac"/><circle cx="1206" cy="222" r="21" fill="#e6d6ac"/><circle cx="1210" cy="156" r="9" fill="#e6d6ac"/></g>
  </svg>
  <svg class="plan" id="plan3" viewBox="0 0 1920 1080"><path d="M0 760Q240 610 520 700T1040 640T1560 690T1920 620H2500V1080H-500z" fill="#2a5080"/>${[60, 180, 420, 610, 760, 1330, 1500, 1690, 1850].map((x, i) => sapin(x, 735 - (i % 3) * 20, 0.55 + (i % 2) * 0.15, '#234a6e')).join('')}</svg>
  <svg class="plan" id="plan2" viewBox="0 0 1920 1080">
    <path d="M-700 850H0Q300 770 640 820T1240 800T1920 820H2700V1080H-700z" fill="#c5d6e4"/>
    ${maison(110, 850, 130, 130, '#b5533c', '#5a2f2a')}${maison(270, 846, 100, 180, '#c98a4b', '#6d3b28')}${maison(400, 842, 150, 115, '#8a5a78', '#432c46')}${maison(590, 838, 105, 165, '#3f7d86', '#22464f')}
    ${maison(1210, 838, 110, 160, '#c26a48', '#5a2f2a')}${maison(1350, 838, 150, 120, '#4c7a5e', '#254536')}${maison(1530, 842, 104, 190, '#d29a56', '#6d3b28')}${maison(1670, 846, 140, 130, '#a24a4a', '#4d2529')}
    <g id="tour"><path d="M868 850V430h184v420z" fill="#d6a868"/><path d="M968 850V430h84v420z" fill="#b98647"/><path d="M850 430h220v26H850zM850 640h220v18H850z" fill="#8d5f35"/>
      <path d="M838 432L960 226l122 206z" fill="#7a2f2c"/><path d="M960 226l122 206h-92z" fill="#5e2325"/><path d="M838 432L960 226l122 206h-20L960 262 858 432z" fill="#eef4f8"/><path d="M955 176h10v56h-10z" fill="#f4b63f"/><path d="M960 150l8 18 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z" fill="#f4b63f"/>
      <path d="M932 850v-96a28 28 0 0 1 56 0v96z" fill="#4a2f22"/><path class="fen" d="M902 690h26v36h-26zM992 690h26v36h-26z" fill="#ffd46b"/>
      <g transform="translate(960 546)"><circle r="86" fill="#8d5f35"/><circle r="76" fill="#fbf3df"/><g fill="#23304a" transform="scale(.9)">${chiffres}</g>
        <g id="aig-h"><path d="M-5 8L-3-40 0-48l3 8 2 48z" fill="#23304a"/></g><g id="aig-m"><path d="M-4 12L-2-60 0-68l2 8 2 72z" fill="#d8402f"/></g><circle r="7" fill="#23304a"/></g></g>
    ${guirlande(175, 720, 640, 672)}${guirlande(640, 672, 868, 640)}${guirlande(1052, 640, 1265, 672)}${guirlande(1265, 672, 1740, 712)}
    <g transform="translate(960 385)"><path d="M-104-30h208l-14 30 14 30h-208l14-30z" fill="#f4b63f"/><text text-anchor="middle" y="16" font-size="46" font-weight="850" fill="#2a1c4a" style="font-family:var(--titre)">${annee}</text></g>
    ${sapin(2010, 850, 1.1)}${maison(2120, 846, 120, 150, '#3f7d86', '#22464f')}${sapin(2330, 850, 0.95)}${sapin(740, 852, 0.95)}${sapin(1130, 850, 1.05)}
  </svg>
  <svg class="plan" id="plan1" viewBox="0 0 1920 1080"><path d="M0 960Q260 880 620 930T1300 920T1920 900H2500V1080H-500z" fill="#eaf1f6"/>${sapin(40, 1000, 1.7)}${sapin(1850, 990, 1.9)}${sapin(210, 1010, 1.05)}${sapin(1690, 1000, 1.1)}<path d="M0 1030Q500 970 1000 1010T1920 1000V1080H0z" fill="#fff"/></svg>`;
  let flocons = [], c, x, voulu = 1;
  function monter(hote) {
    hote.innerHTML = svg;
    c = document.createElement('canvas'); c.width = 960; c.height = 540; c.id = 'neige'; hote.appendChild(c); x = c.getContext('2d');
    for (let i = 0; i < 90; i++) flocons.push({ x: Math.random() * 960, y: Math.random() * 540, r: 0.6 + Math.random() * 2, v: 0.3 + Math.random() * 0.9, o: Math.random() * 6 });
    requestAnimationFrame(dessiner);
  }
  let avant = 0;
  function dessiner(t) {
    requestAnimationFrame(dessiner);
    const dt = Math.min(3, (t - avant) / 16.7); avant = t;
    x.clearRect(0, 0, 960, 540); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath();
    for (const f of flocons) {
      f.y += f.v * dt * voulu; f.x += (Math.sin(t / 1400 + f.o) * 0.3 + (voulu - 1) * 0.9) * dt;
      if (f.y > 545) { f.y = -5; f.x = Math.random() * 960; } if (f.x > 965) f.x = -5;
      x.moveTo(f.x + f.r, f.y); x.arc(f.x, f.y, f.r, 0, 6.3);
    }
    x.fill();
    feux(t, dt);
  }
  // Feux d'artifice : quelques-uns au loin sur les écrans de ciel, un bouquet à minuit.
  const TIRS = ['#ffd873', '#ff7a66', '#7fd8c0', '#8fb8ff', '#ff9ccf'];
  let etincelles = [], prochain = 0, enFete = false;
  function feux(t, dt) {
    const cadre = document.getElementById('decor').dataset.cadre, ciel = enFete || cadre === 'large' || cadre === 'salon' || cadre === 'fete' || cadre === 'recit';
    if (ciel && !calme && t > prochain) {
      prochain = t + (enFete || cadre === 'fete' ? 340 : cadre === 'salon' ? 1100 : 2600) * (0.6 + Math.random());
      const cx = 60 + Math.random() * 840, cy = 40 + Math.random() * (enFete ? 230 : 130), c = TIRS[Math.floor(Math.random() * 5)], n = enFete ? 58 : 34, f = enFete ? 1.25 : 0.8;
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, v = (1.6 + Math.random() * 0.9) * f; etincelles.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 1, c: i % 5 ? c : '#fff' }); }
    }
    if (!etincelles.length) return;
    for (const e of etincelles) { e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 0.975; e.vy = e.vy * 0.975 + 0.018 * dt; e.vie -= 0.012 * dt; x.globalAlpha = Math.max(0, e.vie); x.strokeStyle = e.c; x.lineWidth = 3; x.beginPath(); x.moveTo(e.x, e.y); x.lineTo(e.x - e.vx * 6, e.y - e.vy * 6); x.stroke(); }
    x.globalAlpha = 1; etincelles = etincelles.filter((e) => e.vie > 0);
  }
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function heure(min) {
    const h = document.getElementById('aig-h'), m = document.getElementById('aig-m'); if (!h) return;
    h.style.transform = `rotate(${min * 0.5}deg)`; m.style.transform = `rotate(${min * 6}deg)`;
  }
  return { monter, heure, fete: (v) => { enFete = v; }, vent: (v) => { voulu = v; }, cadrer: (n) => { document.getElementById('decor').dataset.cadre = n; } };
})();
