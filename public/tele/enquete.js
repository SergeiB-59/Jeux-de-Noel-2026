// « Meurtre à minuit » sur la télé : personnages, récit, plan animé, accusations, minuit et vérité.
// Le serveur n'envoie ici que ce que tout le monde a le droit de savoir.
(() => {
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
  const plusTard = (l, ms, f) => l.push(setTimeout(f, ms));
  const heure = (m) => `${Math.floor(m / 60) % 24}h${String(m % 60).padStart(2, '0')}`;

  Scenes.casting = (el, d) => {
    Son.ambiance('enquete');
    el.innerHTML = `<header class="eq-titre"><h1>${esc(d.affaire.titre)}</h1><p>${esc(d.affaire.lieu)}. ${esc(d.affaire.accroche)}.</p></header><div class="troupe">${d.persos.map((_, i) => `<div data-i="${i}"><div class="fig"></div><h3></h3><p></p><em></em></div>`).join('')}</div><p class="eq-bas"></p>`;
    Son.dire(`${d.affaire.titre}. Choisissez votre personnage sur votre téléphone, puis donnez-lui votre tête.`);
    const vus = [];
    const rendre = () => {
      d.persos.forEach((x, i) => {
        const c = $(`[data-i="${i}"]`, el), cle = JSON.stringify([x.look, x.nom, x.joueur, x.pret]); if (vus[i] === cle) return; vus[i] = cle;
        c.style.setProperty('--t', x.teinte); c.className = x.joueur ? (x.pret ? 'pris pret' : 'pris') : '';
        $('.fig', c).innerHTML = figurine(x.look); $('h3', c).textContent = x.nom; $('p', c).textContent = x.metier; $('em', c).textContent = x.joueur ? joueur(x.joueur).nom + (x.pret ? ', prêt' : '') : '';
      });
      $('.eq-bas', el).textContent = `${d.prets} ${d.prets > 1 ? 'prêts' : 'prêt'} sur ${d.attendus}. L’ordinateur jouera les personnages restants.`;
    };
    rendre(); return { maj: rendre, photos: () => { vus.length = 0; rendre(); } };
  };

  Scenes.prologue = (el, d) => {
    Son.ambiance('enquete'); const l = [];
    el.innerHTML = `<div class="affiche">${plan(d.affaire)}</div><div class="recit-eq"><h1>${esc(d.affaire.titre)}</h1>${d.recit.map((t) => `<p>${esc(t)}</p>`).join('')}</div><div class="suspects">${d.sieges.map((s) => `<div style="--t:${s.teinte}">${medaillon(s.look, s.teinte)}<b>${esc(s.nom)}</b></div>`).join('')}</div>`;
    $$('.recit-eq p', el).forEach((p, i) => plusTard(l, 900 + i * 6000, () => { p.classList.add('vu'); if (i === 1) Son.joue('gong'); }));
    plusTard(l, 700, () => Son.dire(d.recit.join(' ')));
    plusTard(l, 17500, () => { $('.suspects', el).classList.add('vu'); Son.joue('mystere'); });
    return { fin: () => l.forEach(clearTimeout) };
  };

  Scenes.secrets = (el, d) => {
    const texte = d.alliance === 'non' ? 'Un coupable se cache parmi vous.' : d.alliance === 'oui' ? 'Deux coupables se cachent parmi vous. Aucun ne sait qui est l’autre.' : 'Un coupable se cache parmi vous. Il a peut-être un complice, mais ils ne se connaissent pas.';
    el.innerHTML = `<header class="eq-titre"><h1>Chacun son secret</h1><p>${texte}</p></header><div class="ronde-s">${d.sieges.map((s) => `<div data-i="${s.i}" style="--t:${s.teinte}">${medaillon(s.look, s.teinte)}<b>${esc(s.nom)}</b><small>${s.joueur ? esc(s.joueur) : 'ordinateur'}</small></div>`).join('')}</div><p class="eq-bas">Cachez votre téléphone, puis gardez le doigt appuyé pour lire votre rôle.</p>`;
    Son.dire(texte + ' Cachez votre téléphone et lisez votre rôle.');
    const maj = () => $$('[data-i]', el).forEach((x) => x.classList.toggle('pret', d.prets.includes(+x.dataset.i) || !d.sieges[x.dataset.i].joueur)); maj();
    return { maj };
  };

  // ───── Le plan ─────
  Scenes.enquete = (el, d) => {
    Son.ambiance('enquete');
    const A = d.affaire;
    el.innerHTML = `<div class="plateau-e">${plan(A)}<div class="marques"></div><div class="pions"></div><div class="dossier" hidden></div><div class="nuit-e"></div></div>
      <aside class="cote"><div class="montre-e"><b></b><span></span></div><ol class="table-e"></ol><p class="fil-e"></p></aside>`;
    const D = $('.dossier', el), P = $('.pions', el); let vue = '', msg = '', dit = '', rep = 0;
    const siege = (i) => d.sieges[i];
    P.innerHTML = d.sieges.map((s) => `<div class="pion" data-i="${s.i}">${medaillon(s.look, s.teinte)}</div>`).join('');
    const placer = () => {
      const par = {}; d.sieges.forEach((s) => (par[s.piece] = par[s.piece] || []).push(s.i));
      d.sieges.forEach((s) => {
        const p = A.pieces[s.piece], l = par[s.piece], k = l.indexOf(s.i), n = l.length, col = Math.min(n, 4), lig = Math.ceil(n / 4), c = k % 4, r = Math.floor(k / 4), nl = r === lig - 1 ? n - r * 4 : col, pas = Math.min(84, (p.l - 30) / Math.max(1, nl));
        const e = $(`[data-i="${s.i}"]`, P); e.style.left = `${((p.x + p.l / 2 + (c - (nl - 1) / 2) * pas) / 1220) * 100}%`; e.style.top = `${((p.y + p.h * 0.6 + (r - (lig - 1) / 2) * 86) / 900) * 100}%`;
        e.classList.toggle('actif', d.tour === s.i); e.classList.toggle('pris', s.demasque);
      });
    };
    const table = () => {
      $('.table-e', el).innerHTML = d.sieges.map((s) => `<li class="${d.tour === s.i ? 'actif' : ''} ${s.demasque ? 'pris' : ''}" style="--t:${s.teinte}">${medaillon(s.look, s.teinte)}<div><b>${esc(s.nom)}</b><small>${s.demasque ? 'en garde à vue' : s.discredite ? 'ne peut plus accuser' : s.joueur ? esc(s.joueur) : 'ordinateur'}</small></div></li>`).join('');
    };
    const chips = (o) => `<ul class="reponses-e">${d.sieges.filter((s) => s.i !== o.de).map((s) => { const r = o.reponses.find((x) => x.i === s.i), pr = (o.prets || []).includes(s.i); return `<li class="${r ? r.r : pr ? 'pret' : 'attend'}" data-n="${s.i}">${medaillon(s.look, s.teinte)}<span>${r ? (r.r === 'montre' ? 'montre une carte' : 'n’a rien') : pr ? 'a répondu' : '…'}</span></li>`; }).join('')}</ul>`;
    const dossier = () => {
      const o = d.dossier; D.hidden = !o; el.classList.toggle('au-noir', !!(o && o.fin === 'noir'));
      if (!o) { vue = ''; dit = ''; return; }
      const cle = o.type + o.titre; D.className = 'dossier d-' + o.type + (o.icone === 'finale' ? ' grand' : '');
      const cartes = (o.cartes || []).map((c) => carteEnquete({ affaire: A, sieges: d.sieges }, c)).join('');
      if (cle !== vue) {
        vue = cle; rep = 0;
        const s = o.de != null ? siege(o.de) : null;
        D.innerHTML = `${s ? `<div class="orateur">${medaillon(s.look, s.teinte)}<b>${esc(s.nom)}</b></div>` : o.icone ? `<div class="sceau">${icone(o.icone)}</div>` : ''}<h2>${o.type === 'anonyme' ? '« ' + esc(o.texte) + ' »' : esc(o.titre)}</h2><div class="cartes-e"></div><div class="suite-e"></div>`;
        if (o.type === 'anonyme') D.insertAdjacentHTML('afterbegin', '<p class="sur">Un mot anonyme circule</p>');
        if (dit !== cle) { dit = cle; if (o.type !== 'fouille') Son.dire(o.type === 'anonyme' ? `Un mot anonyme : ${o.texte}` : o.titre + (o.type === 'evenement' || o.type === 'vote' || o.type === 'heure' ? '. ' + o.texte : '')); }
      }
      const ce = $('.cartes-e', D); if (ce.dataset.n !== String((o.cartes || []).length) || o.type === 'vote') { ce.dataset.n = (o.cartes || []).length; ce.innerHTML = o.type === 'fouille' ? `<div class="loupe-e ${o.trouve ? 'trouve' : ''}">${vignettePiece(A.pieces[o.piece])}<i>${icone('loupe')}</i></div>` : cartes; }
      const su = $('.suite-e', D);
      if (o.type === 'question') {
        su.innerHTML = o.fin === 'noir' ? '<p class="gros-e">Coupure de courant ! Personne ne peut répondre.</p>' : chips(o) + (o.fin ? `<p class="gros-e">${o.fin === 'personne' ? 'Personne n’a rien montré. Étrange…' : 'Ces cartes restent secrètes.'}</p>` : '');
        o.reponses.slice(rep).forEach((r) => { const e = $(`[data-n="${r.i}"]`, su); if (e) e.classList.add('neuf'); }); rep = o.reponses.length;
      } else if (o.type === 'accusation') {
        D.classList.toggle('juste', o.verdict === true); D.classList.toggle('faux', o.verdict === false);
        if (o.verdict != null && !$('.tampon', D)) { const c = siege(o.cartes[0].i); su.innerHTML = `<div class="tampon">${o.verdict ? 'Coupable !' : 'Faux !'}</div>${o.verdict ? `<p class="aveu">${esc(o.aveu)}</p>` : ''}<p class="gros-e">${esc(o.texte)}</p>`; Son.dire(o.verdict ? `${c.nom} avoue tout ! ${o.aveu} ${o.texte}` : `C’est faux ! ${o.texte}`); if (o.verdict) { const f = document.createElement('div'); f.className = 'eclats'; D.appendChild(f); } }
      } else if (o.type === 'vote') {
        su.innerHTML = o.fini ? `<p class="gros-e">${esc(o.texte)}</p><ul class="voix">${Object.entries(o.voix).sort((a, b) => b[1] - a[1]).map(([i, n]) => `<li>${medaillon(siege(i).look, siege(i).teinte)}<b>${n}</b></li>`).join('')}</ul>` : `<p class="gros-e">${esc(o.texte)}</p><p class="compte-e">${o.votes} / ${o.sur}</p>`;
      } else if (o.type !== 'fouille' && o.type !== 'anonyme') su.innerHTML = `<p class="gros-e">${esc(o.texte || '')}</p>`;
    };
    const rendre = () => {
      $('.montre-e b', el).textContent = heure(d.heure); $('.montre-e span', el).textContent = d.manche > d.nb ? 'Minuit approche' : d.manche ? `Tour ${d.manche} sur ${d.nb}` : 'L’enquête commence';
      if (d.msg !== msg) { msg = d.msg; const f = $('.fil-e', el); f.textContent = msg; f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; }
      const pos = d.possibles || []; $$('.piece', el).forEach((p) => { p.classList.toggle('ouverte', pos.includes(+p.dataset.p)); p.classList.toggle('loin', pos.length > 0 && !pos.includes(+p.dataset.p)); });
      $('.marques', el).innerHTML = (d.fouillees || []).map((i) => { const p = A.pieces[i]; return `<i style="left:${((p.x + 26) / 1220) * 100}%;top:${((p.y + p.h - 26) / 900) * 100}%">${icone('loupe')}</i>`; }).join('') + (d.de ? `<div class="de">${[...Array(d.de)].map(() => '<u></u>').join('')}</div>` : '');
      placer(); table(); dossier();
    };
    rendre();
    return { maj: rendre, photos: () => { P.innerHTML = d.sieges.map((s) => `<div class="pion" data-i="${s.i}">${medaillon(s.look, s.teinte)}</div>`).join(''); vue = ''; rendre(); } };
  };

  // ───── Les douze coups, puis le feu d'artifice ─────
  Scenes.minuit = (el, d) => {
    Son.ambiance(null); const l = []; let n = 10;
    el.innerHTML = '<div class="rebours"><b>10</b></div>'; Decor.heure(1439);
    const pas = () => { if (n > 0) { $('.rebours', el).innerHTML = `<b>${n}</b>`; Son.joue('compte'); n--; plusTard(l, 1000, pas); return; } el.innerHTML = `<div class="nouvel-an"><p>Bonne année</p><h1>${d.annee}</h1></div>`; Decor.heure(1440); Decor.fete(true); Son.joue('cymbale'); Son.joue('feu'); Son.ambiance('fete'); Son.dire(`Bonne année ${d.annee} ! Et maintenant, la vérité.`); confettis(el); };
    pas(); return { fin: () => { l.forEach(clearTimeout); Decor.fete(false); } };
  };

  Scenes.verite = (el, d) => {
    Son.ambiance('finale'); const l = [], c = d.sieges[d.coupable], k = d.complice == null ? null : d.sieges[d.complice], E = { affaire: d.affaire, sieges: d.sieges };
    el.innerHTML = `<header class="eq-titre"><h1>La vérité</h1></header><div class="verite-c"><div class="v v1">${carteEnquete(E, { t: 's', i: d.coupable }, 'geante')}<span>a frappé</span></div><div class="v v2">${carteEnquete(E, { t: 'a', i: d.arme }, 'geante')}<span>avec ceci</span></div><div class="v v3">${carteEnquete(E, { t: 'l', i: d.piece }, 'geante')}<span>ici</span></div>${k ? `<div class="v v4">${carteEnquete(E, { t: 's', i: d.complice }, 'geante')}<span>complice sans le savoir</span></div>` : ''}</div>
      <p class="mobile"></p><ul class="bilan-e">${d.lignes.map((x) => { const s = d.sieges[x.i]; return `<li style="--t:${s.teinte}">${medaillon(s.look, s.teinte)}<div><b>${esc(s.nom)}${s.joueur ? ` <i>${esc(s.joueur)}</i>` : ''}</b><small>${esc(x.detail)}${x.niveau ? `. Niveau : ${esc(x.niveau.toLowerCase())}` : ''}</small></div><strong>${nb(x.points)}</strong></li>`; }).join('')}</ul>`;
    [[900, '.v3'], [2700, '.v2'], [4600, '.v1']].forEach(([t, s]) => plusTard(l, t, () => { $(s, el).classList.add('vu'); Son.joue('carte'); }));
    plusTard(l, 3700, () => Son.joue('tambour'));
    plusTard(l, 4700, () => { Son.joue('cymbale'); $('.mobile', el).textContent = `${d.verite} ${d.mobile}`; Son.dire(`${d.verite} ${d.mobile} ${d.suite} ${d.resolue ? 'Affaire résolue !' : d.libres.length > 1 ? 'Les deux coupables s’en sortent !' : `${d.sieges[d.libres[0]].nom} s’en sort !`}`); });
    plusTard(l, 9000, () => { const v = $('.v4', el); if (v) { v.classList.add('vu'); Son.joue('mystere'); } $('.mobile', el).textContent = d.suite; });
    plusTard(l, 13500, () => { el.classList.add('points'); Son.joue('vlan'); });
    return { fin: () => l.forEach(clearTimeout) };
  };
})();
