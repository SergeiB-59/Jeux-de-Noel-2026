// Tables de jeu : « Dernière carte » et « Douze flocons ».
(() => {
  const $ = (s, r) => r.querySelector(s);
  const tete = (d) => `<header class="entete"><h2>${esc(d.titre)}</h2>${d.sur > 1 ? `<span class="num">Manche ${d.num} / ${d.sur}</span>` : ''}</header>`;
  const fini = (el, d) => { if (d.phase === 'fini' && !$('.arrivee', el)) { resultatsJeu(el, d, esc(d.titreFin)); Son.dire(d.titreFin); el.querySelectorAll('.arrivee li').forEach((li, i) => { li.querySelector('.pastille').insertAdjacentHTML('afterend', `<small>${esc(d.detail[d.ordre[i]])}</small>`); }); } };
  Scenes.huit = (el, d) => {
    Son.ambiance('choix');
    el.innerHTML = tete(d) + '<p class="msg"></p><div class="table-c"><div class="sens"></div><div class="halo"></div><div class="centre-t"></div><div class="sieges"></div></div>';
    let cle = '', msg = '';
    const rendre = () => {
      if (d.phase === 'fini') return fini(el, d);
      const t = $('.table-c', el); t.style.setProperty('--k', TEINTES[d.couleur]);
      if (d.message !== msg) { msg = d.message; $('.msg', el).textContent = msg; }
      const k = d.dessus.id + '-' + d.couleur;
      if (k !== cle) { cle = k; $('.centre-t', el).innerHTML = `<div class="ch dos"></div>${carteHuit(d.dessus)}<div class="couleur-d">${forme(d.couleur)}${FORMES[d.couleur]}</div>`; }
      const N = d.ordre.length;
      $('.sieges', el).innerHTML = d.ordre.map((id, i) => {
        const a = Math.PI / 2 + (i / N) * Math.PI * 2, n = d.nb[id];
        return `<div class="siege ${d.tour === id ? 'actif' : ''}" style="left:${960 + Math.cos(a) * 700}px;top:${350 + Math.sin(a) * 272}px">${pastille(id)}<div class="eventail">${'<div class="ch dos"></div>'.repeat(Math.min(n, 9))}</div><b>${n} carte${n > 1 ? 's' : ''}</b>${d.annonces.includes(id) && n === 1 ? '<span class="une">Dernière carte !</span>' : ''}</div>`;
      }).join('') + `<span class="fleche" style="position:absolute;left:1240px;top:560px;font-size:34px;font-weight:800">${d.sens > 0 ? '↻' : '↺'}</span>`;
    };
    rendre(); return { maj: rendre };
  };
  Scenes.douze = (el, d) => {
    Son.ambiance('choix');
    el.innerHTML = tete(d) + '<p class="msg"></p><div class="grilles"></div>';
    const rendre = () => {
      if (d.phase === 'fini') return fini(el, d);
      const n = J.length, l = n <= 2 ? 104 : n <= 4 ? 84 : n <= 6 ? 62 : 58;
      $('.msg', el).textContent = d.message || (d.tour ? `Tour de ${joueur(d.tour).nom}` : '');
      const g = Object.entries(d.grilles).map(([id, c]) => `<div class="g-j ${d.tour === id ? 'actif' : ''}" style="--l:${l}px"><header>${pastille(id)}<b>${d.totaux[id]}</b></header><div class="douze">${c.map((v) => carteDouze(v)).join('')}</div></div>`);
      g.splice(Math.ceil(n / 2) > 3 ? 2 : Math.ceil(n / 2), 0, `<div class="piles"><div class="cd dos"></div>${carteDouze(d.dessus)}${d.tenue != null ? `<span>Piochée</span>${carteDouze(d.tenue)}` : '<span>Défausse</span>'}</div>`);
      $('.grilles', el).innerHTML = g.join('');
    };
    rendre(); return { maj: rendre };
  };
})();
