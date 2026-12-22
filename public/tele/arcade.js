// Rendu des mini-jeux en temps réel. Le serveur calcule, la télé dessine.
(() => {
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
  const images = {};
  // Convertit un avatar SVG en image pour le canvas.
  function image(id) {
    if (!images[id]) { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(avatar(id).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"')); images[id] = i; }
    return images[id];
  }
  const resultats = (el, d, texte) => { const s = document.createElement('div'); s.className = 'arrivee'; s.innerHTML = `<h1>${texte}</h1><ol>${d.ordre.map((id, i) => `<li style="animation-delay:${i * 0.12}s"><b>${i + 1}</b>${pastille(id)}<i>${signe(d.gains[id] || 0) || '0'}</i></li>`).join('')}</ol>`; el.appendChild(s); Son.joue('cymbale'); };
  window.resultatsJeu = resultats;
  const compte = (el) => { const c = document.createElement('div'); c.className = 'decompte'; el.appendChild(c); const l = [3, 2, 1].map((n, i) => setTimeout(() => { c.innerHTML = `<b>${n}</b>`; Son.joue('valide'); }, i * 1000 + 200)); l.push(setTimeout(() => { c.innerHTML = '<b>Partez !</b>'; Son.joue('arrivee'); setTimeout(() => c.remove(), 700); }, 3250)); return () => l.forEach(clearTimeout); };

  // ───── 1, 2, 3, Père Noël ─────
  const PERE = `<svg viewBox="0 0 300 380"><g class="dos"><path d="M40 380c0-130 40-190 110-190s110 60 110 190z" fill="#c4372a"/><path d="M150 190c70 0 110 60 110 190h-60c10-90-10-150-50-190z" fill="#9e2a22"/><path d="M36 352h228v28H36z" fill="#f6ecd8"/><circle cx="150" cy="140" r="66" fill="#f6ecd8"/><path d="M80 130C90 60 130 30 200 20c-4 14 0 20 10 30-14 4-14 14-6 24 12 16 16 36 16 56z" fill="#d8402f"/><path d="M76 118q74-26 148 0v26q-74-24-148 0z" fill="#fff"/><circle cx="206" cy="22" r="16" fill="#fff"/></g>
    <g class="face"><path d="M40 380c0-130 40-190 110-190s110 60 110 190z" fill="#d8402f"/><path d="M134 200h32v180h-32z" fill="#f6ecd8"/><path d="M36 352h228v28H36z" fill="#f6ecd8"/><path d="M44 300h212v24H44z" fill="#23304a"/><path d="M130 294h40v36h-40z" fill="none" stroke="#f4b63f" stroke-width="8"/><circle cx="150" cy="140" r="62" fill="#f7c9a3"/><path d="M84 146c4 100 40 120 66 124 26-4 62-24 66-124-20 24-40 14-66 14s-46 10-66-14z" fill="#fff"/><path d="M80 130C90 60 130 30 200 20c-4 14 0 20 10 30-14 4-14 14-6 24 12 16 16 36 16 56z" fill="#d8402f"/><path d="M76 104q74-26 148 0v26q-74-24-148 0z" fill="#fff"/><circle cx="206" cy="22" r="16" fill="#fff"/><circle cx="150" cy="156" r="11" fill="#e8705f"/><g class="regard"><circle cx="126" cy="140" r="8" fill="#1b2436"/><circle cx="174" cy="140" r="8" fill="#1b2436"/><path d="M110 122l28 10M190 122l-28 10" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g></g></svg>`;
  Scenes.soleil = (el, d) => {
    Son.ambiance('action');
    const n = J.length, H = Math.min(100, 760 / n);
    el.innerHTML = `<div class="piste">${J.map((j) => `<div class="couloir" style="height:${H - 8}px;--c:${couleurDe(j.avatar)}"><div class="coureur" data-id="${j.id}">${avatar(j.avatar)}</div></div>`).join('')}</div><div class="pere" data-etat="dos">${PERE}</div><span class="alerte">!</span><div class="etat-pere">Avancez…</div>`;
    const fin = d.phase === 'pret' ? compte(el) : null;
    const T = { dos: 'Avancez…', feinte: 'Attention !', tourne: 'Attention !', regarde: 'Plus un geste !' };
    let etat = 'dos';
    const cs = Object.fromEntries($$('.coureur', el).map((c) => [c.dataset.id, c]));
    return {
      flux: (f) => {
        if (f.etat !== etat) { etat = f.etat; $('.pere', el).dataset.etat = etat; $('.alerte', el).classList.toggle('vu', etat === 'tourne' || etat === 'feinte'); const e = $('.etat-pere', el); e.textContent = T[etat]; e.dataset.etat = etat; }
        for (const [id, x, tient, vu] of f.p) { const c = cs[id]; if (!c) continue; c.style.left = `calc(${x} * (100% - ${H}px))`; c.classList.toggle('court', !!tient && !vu); c.classList.toggle('vu', !!vu); }
      },
      maj: () => { if (d.phase === 'fini') resultats(el, d, 'Arrivée !'); }, fin: () => fin && fin(),
    };
  };

  // ───── Bataille de boules de neige ─────
  Scenes.neige = (el, d) => {
    Son.ambiance('action');
    el.innerHTML = `<canvas class="arene" width="1760" height="850"></canvas><div class="vies">${J.map((j) => `<div data-id="${j.id}" style="--c:${couleurDe(j.avatar)}">${avatar(j.avatar)}<span></span></div>`).join('')}</div>`;
    const c = $('canvas', el), x = c.getContext('2d'), X = (v) => v + 80, Y = (v) => v + 60;
    let a = null, b = null, tb = 0, boucle, parts = [], traces = [];
    J.forEach((j) => image(j.avatar));
    const fin = d.phase === 'pret' ? compte(el) : null;
    const eclat = (px, py, coul, n) => { for (let i = 0; i < n; i++) { const g = Math.random() * 6.28, v = 60 + Math.random() * 260; parts.push({ x: X(px), y: Y(py), vx: Math.cos(g) * v, vy: Math.sin(g) * v - 60, r: 3 + Math.random() * 7, vie: 0.7, c: coul }); } };
    let avant = performance.now();
    const dessiner = (t) => {
      boucle = requestAnimationFrame(dessiner); const dt = Math.min(0.05, (t - avant) / 1000); avant = t;
      x.clearRect(0, 0, c.width, c.height); if (!b) return;
      const k = Math.min(1, (t - tb) / 45), mix = (u, v) => u + (v - u) * k;
      const cx = X(d.L / 2), cy = Y(d.H / 2), r = b.r;
      x.fillStyle = '#1d4d78'; x.beginPath(); x.ellipse(cx, cy + 16, 790, 380, 0, 0, 7); x.fill();
      x.fillStyle = '#9fc6dc'; x.beginPath(); x.ellipse(cx, cy + 16, 770 * r, 362 * r, 0, 0, 7); x.fill();
      x.fillStyle = '#e4f1f7'; x.beginPath(); x.ellipse(cx, cy, 770 * r, 360 * r, 0, 0, 7); x.fill();
      x.strokeStyle = 'rgba(120,170,200,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 420 * r, cy - 60); x.lineTo(cx - 250 * r, cy - 10); x.lineTo(cx - 290 * r, cy + 90 * r); x.moveTo(cx + 300 * r, cy - 170 * r); x.lineTo(cx + 380 * r, cy - 40); x.lineTo(cx + 520 * r, cy + 10); x.stroke();
      const obj = [];
      for (const [sx, sy, sr] of d.sapins) obj.push([sy, () => { const px = X(sx), py = Y(sy) + 20, z = sr / 46; x.fillStyle = 'rgba(20,41,74,.25)'; x.beginPath(); x.ellipse(px, py, 52 * z, 20 * z, 0, 0, 7); x.fill(); for (const [w, y0, h] of [[60, 0, 62], [48, -36, 60], [34, -72, 56]]) { x.fillStyle = '#1e5a49'; x.beginPath(); x.moveTo(px - w * z, py + y0 * z); x.lineTo(px, py + (y0 - h) * z); x.lineTo(px + w * z, py + y0 * z); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px - w * 0.4 * z, py + (y0 - h * 0.6) * z); x.lineTo(px, py + (y0 - h) * z); x.lineTo(px + w * 0.4 * z, py + (y0 - h * 0.6) * z); x.fill(); } }]);
      for (const [id, qx, qy, ang, vies, inv] of b.p) {
        if (!vies) continue; const p0 = a && a.p.find((q) => q[0] === id) || [id, qx, qy]; const saut = Math.hypot(qx - p0[1], qy - p0[2]) > 120;
        const px = X(saut ? qx : mix(p0[1], qx)), py = Y(saut ? qy : mix(p0[2], qy)), j = joueur(id), col = couleurDe(j.avatar);
        obj.push([qy, () => {
          if (inv && Math.floor(t / 90) % 2) return;
          x.fillStyle = 'rgba(20,41,74,.25)'; x.beginPath(); x.ellipse(px, py + 26, 34, 13, 0, 0, 7); x.fill();
          x.fillStyle = col; x.beginPath(); x.arc(px, py, 40, 0, 7); x.fill();
          x.save(); x.translate(px, py); x.rotate(ang); x.beginPath(); x.moveTo(60, 0); x.lineTo(40, -15); x.lineTo(40, 15); x.fill(); x.restore();
          x.drawImage(image(j.avatar), px - 36, py - 40, 72, 72);
          x.font = '700 24px Bricolage'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#e4f1f7'; x.strokeText(j.nom, px, py - 52); x.fillStyle = '#14294a'; x.fillText(j.nom, px, py - 52);
        }]);
      }
      obj.sort((u, v) => u[0] - v[0]).forEach((o) => o[1]());
      for (const [id, bx, by] of b.b) { const o = a && a.b.find((q) => q[0] === id) || [id, bx, by]; const px = X(mix(o[1], bx)), py = Y(mix(o[2], by)); x.fillStyle = 'rgba(20,41,74,.2)'; x.beginPath(); x.ellipse(px, py + 26, 10, 5, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.strokeStyle = '#7fb0cc'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 13, 0, 7); x.fill(); x.stroke(); }
      parts = parts.filter((p) => (p.vie -= dt) > 0); for (const p of parts) { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = Math.min(1, p.vie * 2); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); } x.globalAlpha = 1;
    };
    boucle = requestAnimationFrame(dessiner);
    const vies = Object.fromEntries($$('.vies [data-id]', el).map((v) => [v.dataset.id, v]));
    return {
      flux: (f) => { a = b || f; b = f; tb = performance.now(); for (const [id, , , , v] of f.p) { const e = vies[id]; if (e && e.dataset.v !== String(v)) { e.dataset.v = v; $('span', e).innerHTML = '<i></i>'.repeat(v); e.classList.toggle('ko', !v); } } },
      fx: (t, q) => { if (t === 'touche') { eclat(q.x, q.y, '#fff', 26); el.classList.remove('secoue'); void el.offsetWidth; el.classList.add('secoue'); } if (t === 'poudre') eclat(q.x, q.y, '#fff', 9); if (t === 'plouf') eclat(q.x, q.y, '#4ba3d6', 30); },
      maj: () => { if (d.phase === 'fini') resultats(el, d, `${joueur(d.ordre[0]).nom} tient la glace !`); }, fin: () => { cancelAnimationFrame(boucle); if (fin) fin(); },
    };
  };

  // ───── Minuit pile ─────
  Scenes.pile = (el, d) => {
    Son.ambiance(null); let boucle, t0;
    const s = d.cible / 1000;
    el.innerHTML = `<header class="entete"><h2>Minuit pile</h2><span class="num">${d.num} / ${d.sur}</span></header><p class="objectif">Appuie à exactement <b>${s} secondes</b></p><div class="chrono">0,00</div><div class="temps-j"></div>`;
    Son.dire(`Objectif : ${s} secondes.`);
    const c = $('.chrono', el), f = (ms) => (ms / 1000).toFixed(2).replace('.', ',');
    let ph = 'pret';
    const maj = () => {
      if (ph === d.phase) return; ph = d.phase;
      if (d.phase === 'jeu') { t0 = performance.now(); Son.joue('gong'); const tic = () => { const ms = (performance.now() - t0) * (d.vitesse || 1); if (ms < d.visible) { c.textContent = f(ms); boucle = requestAnimationFrame(tic); } else { c.textContent = '? ? ?'; c.classList.add('cache'); } }; tic(); }
      if (d.phase === 'revele') { cancelAnimationFrame(boucle); c.className = 'chrono fini'; c.textContent = f(d.cible); $('.temps-j', el).innerHTML = d.temps.map((t, i) => `<div style="animation-delay:${i * 0.25}s" class="${i ? '' : 'premier'}">${pastille(t.id)}<b>${f(t.ms)} s</b><small>${t.ms >= d.cible ? '+' : '−'}${f(Math.abs(t.ms - d.cible))}</small><i>${signe(d.gains[t.id] || 0) || '0'}</i></div>`).join('') || '<p>Personne n’a appuyé !</p>'; Son.joue('cymbale'); }
    };
    maj(); return { maj, fin: () => cancelAnimationFrame(boucle) };
  };

  // ───── Le sapin fou ─────
  Scenes.memoire = (el, d) => {
    Son.ambiance(null); const l = [];
    el.innerHTML = `<header class="entete"><h2>Le sapin fou</h2><span class="num">Tour ${d.tour}</span></header><div class="sapin-fou"><svg viewBox="0 0 700 720"><path d="M320 620h60v80h-60z" fill="#5b3b28"/><path d="M350 30l150 200h-60l120 170h-70l130 220H80l130-220h-70l120-170h-60z" fill="#1e5a49"/><path d="M350 30l150 200h-60l120 170h-70l130 220H350z" fill="#17483b"/></svg>${[0, 1, 2, 3].map((i) => `<div class="boule-s b${i}" style="--t:${TEINTES[i]}">${forme(i)}</div>`).join('')}</div><p class="consigne-s">Regardez bien…</p><div class="surv"></div>`;
    const b = $$('.boule-s', el);
    const surv = () => { $('.surv', el).innerHTML = J.map((j) => `<span class="${d.survivants.includes(j.id) ? '' : 'ko'} ${(d.finis || []).includes(j.id) && d.survivants.includes(j.id) ? 'fait' : ''}" style="--c:${couleurDe(j.avatar)}">${avatar(j.avatar)}</span>`).join(''); };
    surv();
    if (d.phase === 'montre') d.suite.forEach((n, i) => l.push(setTimeout(() => { Son.boule(n); b[n].classList.add('on'); setTimeout(() => b[n].classList.remove('on'), d.pas * 0.62); }, 1400 + i * d.pas)));
    return { maj: () => { surv(); $('.consigne-s', el).textContent = { joue: 'À vous de jouer\u00a0!', point: `Encore ${d.survivants.length} en course`, montre: 'Regardez bien…', fini: '' }[d.phase]; if (d.phase === 'fini' && !$('.arrivee', el)) { d.ordre = J.map((j) => j.id).sort((x, y) => (d.gains[y] || 0) - (d.gains[x] || 0)); resultats(el, d, 'Quelle mémoire !'); } }, fin: () => l.forEach(clearTimeout) };
  };

  // ───── La hotte percée ─────
  Scenes.hotte = (el, d) => {
    Son.ambiance('action');
    el.innerHTML = `<canvas class="arene" width="1760" height="850"></canvas>`;
    const c = $('canvas', el), x = c.getContext('2d'); let a = null, b = null, tb = 0, boucle, textes = [];
    J.forEach((j) => image(j.avatar)); const fin = d.phase === 'pret' ? compte(el) : null;
    const COUL = ['#d8402f', '#2f9a6f', '#4ba3d6', '#e2739a'];
    const objet = (k, id, px, py, t) => {
      x.save(); x.translate(px, py); x.rotate(Math.sin(t / 260 + id) * 0.25);
      if (k === 'cadeau') { x.fillStyle = COUL[id % 4]; x.fillRect(-28, -24, 56, 50); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(6, -24, 22, 50); x.fillStyle = '#f6ecd8'; x.fillRect(-6, -24, 12, 50); x.fillRect(-28, -5, 56, 11); x.beginPath(); x.ellipse(-12, -31, 13, 8, 0.5, 0, 7); x.ellipse(12, -31, 13, 8, -0.5, 0, 7); x.fill(); }
      else if (k === 'charbon') { x.fillStyle = '#39415c'; x.beginPath(); x.moveTo(-28, 8); x.lineTo(-16, -20); x.lineTo(10, -26); x.lineTo(30, -4); x.lineTo(20, 22); x.lineTo(-14, 25); x.fill(); x.fillStyle = '#6d7897'; x.beginPath(); x.moveTo(-16, -20); x.lineTo(10, -26); x.lineTo(2, -6); x.lineTo(-20, 0); x.fill(); x.beginPath(); x.moveTo(-28, 8); x.lineTo(-16, -20); x.lineTo(10, -26); x.lineTo(30, -4); x.lineTo(20, 22); x.lineTo(-14, 25); x.closePath(); x.strokeStyle = '#ff7a66'; x.lineWidth = 4; x.stroke(); }
      else { x.fillStyle = '#f4b63f'; x.shadowColor = '#ffd873'; x.shadowBlur = 30; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 15 : 36, g = (i * Math.PI) / 5 - Math.PI / 2; x.lineTo(Math.cos(g) * r, Math.sin(g) * r); } x.fill(); }
      x.restore();
    };
    const dessiner = (t) => {
      boucle = requestAnimationFrame(dessiner); x.clearRect(0, 0, c.width, c.height); if (!b) return;
      const k = Math.min(1, (t - tb) / 45);
      for (const [id, g, ox, oy] of b.o) { const p = a.o.find((q) => q[0] === id); objet(g, id, ox + 80, (p ? p[3] + (oy - p[3]) * k : oy) + 40, t); }
      b.p.forEach(([id, px, pts, et], i) => {
        const p = a.p.find((q) => q[0] === id), X = (p ? p[1] + (px - p[1]) * k : px) + 80, Y = d.sol + 62 + (i % 2) * 14, j = joueur(id), col = couleurDe(j.avatar);
        x.save(); x.translate(X, Y); if (et) x.rotate(Math.sin(t / 40) * 0.12);
        x.fillStyle = 'rgba(20,41,74,.25)'; x.beginPath(); x.ellipse(0, 42, 66, 10, 0, 0, 7); x.fill();
        x.drawImage(image(j.avatar), -32, -66, 64, 64);
        x.fillStyle = col; x.beginPath(); x.moveTo(-62, -14); x.quadraticCurveTo(0, 8, 62, -14); x.lineTo(48, 24); x.lineTo(-48, 24); x.fill(); x.strokeStyle = '#7a4a26'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(-60, 36); x.lineTo(52, 36); x.quadraticCurveTo(70, 34, 68, 18); x.stroke();
        x.fillStyle = '#14294a'; x.font = '800 24px Bricolage'; x.textAlign = 'center'; x.fillText(pts, 0, 20); if (et) { x.fillStyle = '#f4b63f'; x.font = '800 34px Bricolage'; x.fillText('✶ ✶', 0, -76); } x.restore();
      });
      textes = textes.filter((q) => t - q.t < 900); for (const q of textes) { const u = (t - q.t) / 900; x.globalAlpha = 1 - u; x.fillStyle = q.c; x.font = '800 44px Bricolage'; x.textAlign = 'center'; x.fillText(q.s, q.x, q.y - u * 80); } x.globalAlpha = 1;
    };
    boucle = requestAnimationFrame(dessiner);
    return {
      flux: (f) => { a = b || f; b = f; tb = performance.now(); },
      fx: (t, q) => { if (t === 'attrape') textes.push({ t: performance.now(), x: q.x + 80, y: q.y, s: { cadeau: '+20', etoile: '+60', charbon: '−20' }[q.k], c: q.k === 'charbon' ? '#ff8a7a' : '#ffd873' }); },
      maj: () => { if (d.phase === 'fini') resultats(el, d, `${joueur(d.ordre[0]).nom} remplit sa hotte !`); }, fin: () => { cancelAnimationFrame(boucle); if (fin) fin(); },
    };
  };
})();
