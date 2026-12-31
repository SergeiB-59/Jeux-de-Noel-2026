// Écran télé : connexion au serveur, mise à l'échelle, guirlande du temps, bandeau des joueurs.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const plateau = $('#plateau'), scene = $('#scene'), barre = $('#barre'), guirlande = $('#guirlande');
  window.J = []; // joueurs connus
  window.joueur = (id) => J.find((j) => j.id === id) || { nom: '?', avatar: 'lutin', eclats: [] };
  window.pastille = (id, cls = '') => { const j = joueur(id); return `<span class="pastille ${cls}" style="--c:${couleurDe(j.avatar)}">${avatar(j.avatar)}<b>${esc(j.nom)}</b></span>`; };
  let ws, courante = null, nomScene = '', data = {};

  const taille = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); plateau.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`; };
  addEventListener('resize', taille); taille();
  Decor.monter($('#decor')); Decor.heure(20 * 60);

  window.envoyer = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  function connecter() {
    ws = new WebSocket(`ws://${location.host}`);
    ws.onopen = () => { $('#coupure').hidden = true; envoyer({ a: 'tele' }); };
    ws.onclose = () => { $('#coupure').hidden = false; setTimeout(connecter, 1200); };
    ws.onmessage = (e) => recevoir(JSON.parse(e.data));
  }
  function recevoir(m) {
    if (m.t === 'photos') { recevoirPhotos(m.photos); if (courante && courante.photos) courante.photos(); }
    else if (m.t === 'joueurs') { const avant = J; J = m.liste; majBarre(avant); if (courante && courante.joueurs) courante.joueurs(); }
    else if (m.t === 'scene') changer(m.nom, m.data, m.temps);
    else if (m.t === 'maj') { Object.assign(data, m.patch); temps(m.temps); if (courante && courante.maj) courante.maj(m.patch, data); if (m.patch.repondus) marquer(m.patch.repondus); }
    else if (m.t === 'flux') { if (courante && courante.flux) courante.flux(m.d); }
    else if (m.t === 'fx') fx(m.type, m.d);
    else if (m.t === 'pause') { $('#pause').hidden = !m.pause; Son.pause(m.pause); enPause = m.pause; plateau.classList.toggle('en-pause', m.pause); }
  }
  // Scènes où le bandeau des joueurs reste masqué
  const SANS_BARRE = new Set(['salon', 'rafale', 'ascension', 'tribunal', 'intro', 'bilan', 'podium', 'etoiles', 'casting', 'prologue', 'secrets', 'enquete', 'minuit', 'verite']);
  const CADRE = { salon: 'salon', carrefour: 'tour', intro: 'recit', podium: 'fete', etoiles: 'ciel', bilan: 'ciel', annonce: 'ciel', ascension: 'ciel', tribunal: 'ciel', casting: 'ciel', secrets: 'ciel', enquete: 'ciel', minuit: 'tour', verite: 'ciel' };
  function changer(nom, d, t) {
    const memeSalon = nom === 'salon' && nomScene === 'salon';
    data = d;
    if (memeSalon) { courante.maj(d, d); return; }
    if (courante && courante.fin) courante.fin();
    Son.arreterExtrait(); Son.taire();
    nomScene = nom; scene.innerHTML = ''; delete scene.dataset.phase; delete scene.dataset.mode; scene.className = 'sc-' + nom;
    plateau.dataset.scene = nom;
    Decor.cadrer(CADRE[nom] || 'jeu'); Decor.vent(nom === 'traineau' ? 3 : nom === 'annonce' && d.doree ? 4 : 1);
    if (d.heure) Decor.heure(d.heure);
    barre.hidden = SANS_BARRE.has(nom);
    marquer(d.repondus || []);
    const f = Scenes[nom];
    courante = f ? f(scene, d) || {} : {};
    temps(t);
  }

  // ───── Guirlande : 24 ampoules qui s'éteignent avec le temps ─────
  let fin = null, total = 0, allumees = -1, enPause = false;
  guirlande.innerHTML = '<svg viewBox="0 0 1920 70"><path d="M0 8Q240 52 480 14T960 14T1440 14T1920 8" fill="none" stroke="#0a1526" stroke-width="4"/></svg>' + Array.from({ length: 24 }, (_, i) => `<i style="left:${40 + i * 80}px;top:${14 + Math.abs(Math.sin(((i * 80 + 40) / 480) * Math.PI)) * 17}px;--a:${['#f4b63f', '#fff3d2', '#e58fb8', '#8fc7ff'][i % 4]}"></i>`).join('');
  const amp = [...guirlande.querySelectorAll('i')];
  function temps(t) { if (!t) { fin = null; guirlande.hidden = true; return; } fin = performance.now() + t.reste; total = t.total; allumees = -1; guirlande.hidden = false; }
  let dernierT = performance.now();
  setInterval(() => {
    const n = performance.now(); if (enPause && fin) fin += n - dernierT; dernierT = n;
    if (!fin) return;
    const reste = Math.max(0, fin - n), k = Math.ceil((reste / total) * 24);
    if (k === allumees) { return; }
    const s = Math.ceil(reste / 1000);
    if (allumees !== -1 && s <= 5 && !['intro', 'annonce', 'bilan', 'etoiles', 'podium', 'soleil', 'hotte', 'salon', 'verite', 'prologue', 'casting', 'minuit'].includes(nomScene)) Son.joue(s <= 3 ? 'alerte' : 'tic');
    allumees = k; amp.forEach((a, i) => a.classList.toggle('off', i >= k)); guirlande.classList.toggle('urgent', reste < 5200);
  }, 60);

  // ───── Bandeau des joueurs ─────
  let themes = [];
  window.definirThemes = (t) => { themes = t; };
  window.lesThemes = () => themes;
  const affiches = {};
  function majBarre(avant) {
    const cles = J.map((j) => j.id).join();
    if (barre.dataset.cles !== cles) {
      barre.dataset.cles = cles;
      barre.innerHTML = J.map((j) => `<div class="joueur" data-id="${j.id}" style="--c:${couleurDe(j.avatar)}">${avatar(j.avatar)}<div><b>${esc(j.nom)}</b><span class="pts"></span><span class="et"></span></div><em class="ok">${icone('eclair')}</em></div>`).join('');
    }
    for (const j of J) {
      const el = barre.querySelector(`[data-id="${j.id}"]`); if (!el) continue;
      el.classList.toggle('absent', !j.connecte); el.classList.toggle('double', !!j.double);
      el.querySelector('.et').innerHTML = themes.length ? etoile(themes, j.eclats) : '';
      const pts = el.querySelector('.pts'), a = avant.find((x) => x.id === j.id), de = affiches[j.id] ?? 0;
      if (j.score == null) { pts.textContent = '? ? ?'; continue; }
      if (a && a.score != null && j.score !== a.score) {
        const d = j.score - a.score, b = document.createElement('i'); b.className = 'vol ' + (d < 0 ? 'moins' : ''); b.textContent = signe(d); el.appendChild(b); setTimeout(() => b.remove(), 2200);
      }
      compter(pts, de, j.score); affiches[j.id] = j.score;
    }
  }
  window.compter = (el, de, a, ms = 900) => {
    const t0 = performance.now(); el._c = t0;
    const f = (t) => { if (el._c !== t0) return; const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - k) ** 3; el.textContent = nb(Math.round(de + (a - de) * e)); if (k < 1) requestAnimationFrame(f); };
    if (de === a) el.textContent = nb(a); else requestAnimationFrame(f);
  };
  function marquer(l) { barre.querySelectorAll('.joueur').forEach((e) => e.classList.toggle('pret', l.includes(e.dataset.id))); }

  function avertir(texte) {
    document.getElementById('refus')?.remove();
    const p = document.createElement('p'); p.id = 'refus'; p.textContent = texte; $('#emotes').parentNode.appendChild(p); setTimeout(() => p.remove(), 5500);
  }
  function fx(type, d) {
    if (type === 'refus') return avertir(d.texte);
    if (type === 'emote') { emote(d); return; }
    if (type === 'attrape') Son.joue('attrape_' + d.k); else Son.joue(type);
    if (courante && courante.fx) courante.fx(type, d);
  }
  function emote({ j, e }) {
    const p = joueur(j), el = document.createElement('div'); el.className = 'emote'; el.style.setProperty('--c', couleurDe(p.avatar));
    el.style.left = 120 + Math.random() * 1680 + 'px'; el.innerHTML = `${icone(e)}<span>${esc(p.nom)}</span>`; $('#emotes').appendChild(el); Son.joue('emote'); setTimeout(() => el.remove(), 3000);
  }

  // ───── Commandes sur le PC ─────
  $('#allumer').onclick = () => { Son.demarrer(); document.documentElement.requestFullscreen?.().catch(() => {}); $('#rideau').classList.add('ouvert'); setTimeout(() => $('#rideau').remove(), 1400); Son.joue('porte'); };
  $('#b-musique').onclick = (e) => e.target.classList.toggle('coupe', !Son.basculerMusique());
  $('#b-voix').onclick = (e) => e.target.classList.toggle('coupe', !Son.basculerVoix());
  $('#b-pause').onclick = () => envoyer({ a: 'pause' });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) envoyer({ a: b.dataset.a, id: b.dataset.id }); });
  addEventListener('keydown', (e) => {
    if (e.code === 'Space' && nomScene !== 'salon') { e.preventDefault(); envoyer({ a: 'pause' }); }
    if (e.key === 'Enter' && !$('#rideau')) envoyer({ a: nomScene === 'salon' ? 'lancer' : 'passer' });
    if (e.key === 'f') document.documentElement.requestFullscreen?.().catch(() => {});
  });
  let souris; addEventListener('mousemove', () => { document.body.classList.add('souris'); clearTimeout(souris); souris = setTimeout(() => document.body.classList.remove('souris'), 2500); });
  connecter();
})();
