// Scènes des épreuves façon plateau télé : rafale, glace qui craque, tribunal, mot défendu, croquis, ascension.
(() => {
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
  const plusTard = (l, ms, f) => l.push(setTimeout(f, ms));
  const entete = (d) => window.enteteScene(d);

  // ───── Boule de neige ─────
  Scenes.rafale = (el, d) => {
    Son.ambiance('action');
    el.innerHTML = entete(d) + `<div class="pente" data-n="${J.length}">${J.map((j) => `<div class="couloir" data-id="${j.id}" style="--c:${couleurDe(j.avatar)}"><div class="abri"><b>0</b><span>à l’abri</span></div><div class="zone"><div class="bouboule"><i></i></div><strong></strong></div>${pastille(j.id)}</div>`).join('')}</div>`;
    Son.dire('Boule de neige ! Soixante-quinze secondes. C’est parti !');
    const rendre = () => {
      for (const j of J) {
        const e = d.etat[j.id], c = $(`[data-id="${j.id}"]`, el); if (!e || !c) continue;
        const v = d.paliers[e.serie]; c.style.setProperty('--r', e.serie / (d.paliers.length - 1));
        $('strong', c).textContent = v ? '+' + v : ''; $('.abri b', c).textContent = nb(e.abri); c.classList.toggle('vide', !e.serie);
      }
      if (d.fini) { el.classList.add('fini'); const m = Math.max(...J.map((j) => (d.etat[j.id] || {}).abri || 0)); if (m) J.forEach((j) => $(`[data-id="${j.id}"]`, el).classList.toggle('meilleur', (d.etat[j.id] || {}).abri === m)); }
    };
    rendre();
    const anim = (id, cls) => { const c = $(`[data-id="${id}"]`, el); if (!c) return; c.classList.remove('fond', 'garde', 'saute'); void c.offsetWidth; c.classList.add(cls); };
    return { maj: rendre, fx: (t, x) => { if (t === 'fond') anim(x.j, 'fond'); if (t === 'abri') anim(x.j, 'garde'); if (t === 'grossit') anim(x.j, 'saute'); } };
  };

  // ───── La glace craque ─────
  Scenes.intrus = (el, d) => {
    Son.ambiance('reflexion');
    el.innerHTML = entete(d) + `<h1 class="consigne-g">${esc(d.consigne)}</h1><div class="banquise">${d.blocs.map((t, i) => `<div class="glacon" data-i="${i}" style="--d:${(i * 37) % 9}"><span>${esc(t)}</span><div class="dessus"></div></div>`).join('')}</div><p class="etat-g"></p>`;
    Son.dire(d.consigne + '. Attention, trois pièges !');
    const rendre = () => {
      d.etat.forEach((e, i) => { const g = $(`[data-i="${i}"]`, el); g.classList.toggle('solide', e === 'solide'); g.classList.toggle('piege', e === 'piege'); });
      const p = $('.etat-g', el);
      if (d.phase === 'saut') { p.textContent = `Saut n° ${d.tour + 1} : ${d.gain} points pour les blocs solides`; $$('.dessus', el).forEach((x) => { x.innerHTML = ''; }); if (d.tour && !d.repondus.length) Son.joue('gong'); }
      if (d.phase === 'revele' && d.choix) {
        for (const [id, i] of Object.entries(d.choix)) { const z = $(`[data-i="${i}"] .dessus`, el); if (z && !z.querySelector(`[data-j="${id}"]`)) z.insertAdjacentHTML('beforeend', `<span data-j="${id}" style="--c:${couleurDe(joueur(id).avatar)}">${avatar(joueur(id).avatar)}</span>`); }
        const plouf = Object.values(d.choix).some((i) => d.etat[i] === 'piege'); Son.joue('grille'); setTimeout(() => Son.joue(plouf ? 'plouf' : 'bon'), 450);
        const t = d.tombes.map((x) => joueur(x).nom); p.textContent = t.length ? `Dans l’eau : ${t.join(', ')}` : 'Tout le monde tient bon !';
      }
      if (d.phase === 'fin') { $$('.dessus', el).forEach((x) => { x.innerHTML = ''; }); p.textContent = 'Voilà les trois pièges.'; Son.joue('cymbale'); }
    };
    rendre();
    let ph = d.phase + d.tour; return { maj: (q) => { const n = d.phase + d.tour; if (n !== ph || q.etat) { ph = n; rendre(); } } };
  };

  // ───── Le tribunal des lutins ─────
  Scenes.tribunal = (el, d) => {
    Son.ambiance('choix'); const l = [];
    el.innerHTML = entete(d) + `<h1 class="enonce long">${esc(d.q)}</h1><div class="accuses">${J.map((j) => `<div class="accuse" data-id="${j.id}" style="--c:${couleurDe(j.avatar)}"><div class="voix"></div>${avatar(j.avatar)}<b>${esc(j.nom)}</b></div>`).join('')}</div>`;
    Son.dire(d.q);
    let fait = false;
    const phase = () => {
      if (d.phase !== 'revele' || fait) return; fait = true; Son.joue('tambour');
      Object.entries(d.votes).forEach(([de, a], i) => plusTard(l, 300 + i * 260, () => { const z = $(`[data-id="${a}"] .voix`, el); if (z) z.insertAdjacentHTML('beforeend', `<span style="--c:${couleurDe(joueur(de).avatar)}">${avatar(joueur(de).avatar)}</span>`); Son.joue('drapeau'); }));
      plusTard(l, 700 + Object.keys(d.votes).length * 260, () => { el.classList.add('juge'); d.elus.forEach((x) => $(`[data-id="${x}"]`, el)?.classList.add('elu')); Son.joue('cymbale'); if (d.elus.length) Son.dire(d.elus.map((x) => joueur(x).nom).join(' et ') + ' !'); });
    };
    phase(); return { maj: phase, fin: () => l.forEach(clearTimeout) };
  };

  // ───── Le mot défendu et le mime ─────
  Scenes.defendu = (el, d) => {
    const mime = d.type === 'mime'; Son.ambiance('choix');
    const o = joueur(d.orateur);
    el.innerHTML = entete(d) + `<div class="orateur"><div class="grand-av" style="--c:${couleurDe(o.avatar)}">${avatar(o.avatar)}</div><h1>${esc(o.nom)}</h1><p></p></div><div class="compteur"><b>0</b><span>mot trouvé</span></div><ul class="trouves"></ul><div class="annonce-mot"></div>`;
    Son.dire(`${o.nom}, ${mime ? 'lève-toi, c’est à toi de mimer !' : 'c’est à toi de parler ! Attention aux mots interdits.'}`);
    let ph = '', nb0 = 0, l = [];
    const rendre = (q = {}) => {
      if (ph !== d.phase) {
        ph = d.phase; el.dataset.phase = ph;
        $('.orateur p', el).textContent = ph === 'pret' ? (mime ? 'Lève-toi, puis appuie sur « Je suis prêt ».' : 'Prends ton téléphone, puis appuie sur « Je suis prêt ».') : ph === 'jeu' ? (mime ? 'Pas un son ! Criez ce que vous voyez.' : 'Criez vos réponses !') : 'Terminé !';
        if (ph === 'jeu') { Son.joue('gong'); Son.ambiance('action'); }
        if (ph === 'fin') { Son.joue('cymbale'); Son.ambiance('choix'); Son.dire(d.trouves.length > 1 ? `${d.trouves.length} mots trouvés !` : d.trouves.length ? 'Un mot trouvé !' : 'Aucun mot trouvé. Ça arrive aux meilleurs.'); }
      }
      const n = d.trouves.length; $('.compteur b', el).textContent = n; $('.compteur span', el).textContent = (mime ? 'scène' : 'mot') + (n > 1 ? 's' : '') + ' trouvé' + (mime ? 'e' : '') + (n > 1 ? 's' : '');
      if (n !== nb0) { nb0 = n; const c = $('.compteur', el); c.classList.remove('saute'); void c.offsetWidth; c.classList.add('saute'); }
      $('.trouves', el).innerHTML = d.trouves.slice(-6).map((t) => `<li><b>${esc(t.mot)}</b>${pastille(t.par)}</li>`).join('');
      if (q.dernier) { const a = $('.annonce-mot', el), t = q.dernier; a.className = 'annonce-mot ' + (t.triche ? 'triche' : t.passe ? 'passe' : 'ok'); a.innerHTML = t.triche ? `Mot interdit ! C’était « ${esc(t.mot)} »` : t.passe ? `C’était « ${esc(t.mot)} »` : `« ${esc(t.mot)} », bravo ${esc(joueur(t.par).nom)} !`; void a.offsetWidth; a.classList.add('vu'); l.forEach(clearTimeout); l = [setTimeout(() => a.classList.remove('vu'), 2600)]; }
    };
    rendre(); return { maj: rendre, fx: (t) => { if (t === 'conteste') Son.joue('alerte'); }, fin: () => l.forEach(clearTimeout) };
  };

  // ───── Le croquis givré ─────
  const COULEURS = ['#23304a', '#d8402f', '#e89a2e', '#2f9a6f', '#2f74a8', '#fffaf0'], TAILLES = [7, 16, 40];
  Scenes.croquis = (el, d) => {
    Son.ambiance('choix'); const o = joueur(d.artiste);
    el.innerHTML = entete(d) + `<div class="toile"><canvas width="1000" height="1000"></canvas><p class="attente-t">${esc(o.nom)} choisit son mot…</p></div><aside class="cote">${pastille(d.artiste, 'grande')}<p class="lettres"></p><ul class="essais"></ul></aside>`;
    Son.dire(`${o.nom} prend le crayon.`);
    const x = $('canvas', el).getContext('2d'); x.lineCap = x.lineJoin = 'round'; const bouts = {};
    const trait = (t) => {
      x.strokeStyle = COULEURS[t.c]; x.lineWidth = TAILLES[t.e]; x.beginPath(); const b = bouts[t.n]; let i = 0;
      if (b) x.moveTo(b[0], b[1]); else { x.moveTo(t.p[0], t.p[1]); if (t.p.length === 2) x.lineTo(t.p[0] + 0.1, t.p[1]); i = 2; }
      for (; i < t.p.length - 1; i += 2) x.lineTo(t.p[i], t.p[i + 1]);
      x.stroke(); bouts[t.n] = t.p.slice(-2);
    };
    const tout = () => { x.clearRect(0, 0, 1000, 1000); for (const k in bouts) delete bouts[k]; d.traits.forEach(trait); };
    tout();
    let ph = '';
    const rendre = (q = {}) => {
      if (q.traits) tout();
      if (ph !== d.phase) {
        ph = d.phase; el.dataset.phase = ph; $('.attente-t', el).hidden = ph !== 'choix';
        if (ph === 'dessin') { Son.joue('gong'); Son.ambiance('reflexion'); $('.lettres', el).innerHTML = [...d.lettres].map((c) => (c === '_' ? '<i></i>' : c === ' ' ? '<s></s>' : esc(c))).join(''); }
        if (ph === 'revele') { $('.lettres', el).innerHTML = `<b>${esc(d.mot)}</b>`; Son.joue(d.trouve.length ? 'cymbale' : 'mauvais'); Son.dire(`C’était : ${d.mot}.`); }
      }
      $('.essais', el).innerHTML = [...d.trouve.map((id) => `<li class="ok">${pastille(id)}<b>a trouvé !</b></li>`), ...d.essais.slice(-6 + Math.min(5, d.trouve.length)).map((e) => `<li>${pastille(e.j)}<span>${esc(e.t)}</span></li>`)].join('');
    };
    rendre(); return { maj: rendre, flux: trait };
  };

  // ───── L'ascension du sapin ─────
  Scenes.ascension = (el, d) => {
    Son.ambiance('choix'); const l = [];
    const bas = 905, haut = 150, y = (n) => bas - ((bas - haut) * n) / d.nb, larg = (n) => 640 - (520 * n) / d.nb;
    const etages = Array.from({ length: d.nb }, (_, i) => { const a = y(i) + 6, b = y(i + 1), w = larg(i), v = larg(i + 1) * 0.72; return `<path d="M960 ${b - 16}L${960 + w} ${a}Q960 ${a + 46} ${960 - w} ${a}Z" fill="${i % 2 ? '#2b7f63' : '#256f56'}"/><path d="M960 ${b - 16}L${960 + w} ${a}Q${960 + w / 2} ${a + 24} 960 ${a + 23}Z" fill="#0b2a2433"/><path d="M${960 - v} ${b + (a - b) * 0.62}" />`; }).join('');
    el.innerHTML = `<svg class="grand-sapin" viewBox="0 0 1920 1080"><path d="M925 900h70v80h-70z" fill="#6b4a2f"/>${etages}<path d="M960 60l15 34 37 4-28 25 8 37-32-19-32 19 8-37-28-25 37-4z" fill="#f4b63f"/>${d.refuges.map((r) => `<g transform="translate(960 ${y(r) - 4})"><path d="M-34 0v-30h68V0z" fill="#8a5a34"/><path d="M-46-26L0-62l46 36z" fill="#fff"/><path d="M-9 0v-18h18V0z" fill="#ffd873"/></g>`).join('')}</svg>
      <h2 class="t-asc">Question ${d.num} sur ${d.nb}</h2><div class="echelle">${d.points.map((p, i) => (i ? `<span style="top:${y(i)}px" class="${d.refuges.includes(i) ? 'ref' : ''}">${nb(p)}</span>` : '')).join('')}</div>
      <div class="grimpeurs"></div>`;
    const z = $('.grimpeurs', el);
    const place = (h) => { const par = {}; J.forEach((j) => { const n = h[j.id] || 0; (par[n] = par[n] || []).push(j.id); }); J.forEach((j) => { const n = h[j.id] || 0, rang = par[n].indexOf(j.id), nbr = par[n].length, g = $(`[data-id="${j.id}"]`, z); g.style.top = y(n) - 74 + 'px'; g.style.left = 960 + (rang - (nbr - 1) / 2) * 112 + (d.refuges.includes(n) && nbr % 2 ? 0 : 0) - 45 + 'px'; }); };
    z.innerHTML = J.map((j) => `<div class="grimpeur" data-id="${j.id}" style="--c:${couleurDe(j.avatar)}">${avatar(j.avatar)}<b>${esc(j.nom)}</b>${d.vies[j.id] ? '<i title="grappin"></i>' : ''}</div>`).join('');
    place(d.avant);
    plusTard(l, 900, () => { place(d.haut); const m = J.some((j) => d.haut[j.id] > d.avant[j.id]), c = J.filter((j) => d.haut[j.id] < d.avant[j.id]); Son.joue(m ? 'bon' : 'mauvais'); c.forEach((j) => $(`[data-id="${j.id}"]`, z).classList.add('chute')); if (c.length) setTimeout(() => Son.joue('mort'), 300); });
    return { fin: () => l.forEach(clearTimeout) };
  };
})();
