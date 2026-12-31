// Toutes les scènes « posées » de la télé (les mini-jeux d'action sont dans arcade.js).
window.Scenes = {};
(() => {
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
  const theme = (id) => lesThemes().find((t) => t.id === id);
  const etiq = (id, info) => { const t = info || theme(id); return t ? `<span class="etiq" style="--t:${t.couleur}">${icone(t.id)}${esc(t.nom)}</span>` : ''; };
  const entete = (d) => `<header class="entete"><h2>${esc(d.titre)}</h2>${etiq(d.theme, d.themeInfo)}${d.niv ? `<span class="niv">${[1, 2, 3].map((i) => `<i class="${i <= d.niv ? 'on' : ''}"></i>`).join('')}${['', 'facile', 'moyen', 'difficile'][d.niv]}</span>` : ''}${d.sur ? `<span class="num">${d.num} / ${d.sur}</span>` : ''}</header>`;
  window.enteteScene = entete;
  const plusTard = (l, ms, f) => l.push(setTimeout(f, ms));

  // Fin décembre, on fête déjà l'année suivante.
  const anneeQuiVient = () => { const t = new Date(); return t.getFullYear() + (t.getMonth() === 11 ? 1 : 0); };
  // ───── Salon ─────
  Scenes.salon = (el, d) => {
    Son.ambiance('salon'); Decor.heure(20 * 60);
    el.innerHTML = `<div class="titre-salon"><h1>Minuit moins une</h1><p class="an">Nouvel An<b>${anneeQuiVient()}</b></p></div>
      <section class="invit"><div class="qr"></div><div><h2>Rejoins la partie</h2><ol><li>Connecte ton téléphone au même Wi-Fi que ce PC</li><li>Scanne le code avec l’appareil photo</li></ol><p class="adr"></p></div></section>
      <section class="invites"></section>
      <section class="options"></section>`;
    let ip = 0;
    const rendre = (d) => {
      definirThemes(d.themes.filter((t) => d.config.themes.includes(t.id)));
      const url = d.adresses[ip % Math.max(1, d.adresses.length)];
      if (url) {
        const q = qrcode(0, 'M'); q.addData(url); q.make();
        $('.qr', el).innerHTML = q.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
        $('.adr', el).innerHTML = `ou tape <b>${esc(url.replace('http://', ''))}</b>${d.adresses.length > 1 ? '<button class="lien autre">Ça ne marche pas ? Essayer une autre adresse</button>' : ''}`;
        const b = $('.autre', el); if (b) b.onclick = () => { ip++; rendre(d); };
      } else { $('.qr', el).innerHTML = ''; $('.adr', el).textContent = 'Aucun réseau détecté : connecte ce PC au Wi-Fi de la maison.'; }
      const C = d.config, M = d.modes[C.mode], avecThemes = ['soiree', 'plateau'].includes(C.mode);
      const quiz = ['soiree', 'plateau', 'defendu', 'blind'].includes(C.mode), choisisT = d.themes.filter((t) => C.themes.includes(t.id));
      $('.options', el).innerHTML = `<div class="opt"><h3>Mode de jeu</h3><div class="choix modes">${Object.entries(d.modes).map(([k, m]) => `<button data-mode="${k}" class="${C.mode === k ? 'on' : ''}">${icone(m.icone)}<span>${esc(m.nom)}</span></button>`).join('')}</div><p class="accroche">${esc(M.accroche)}</p></div>
        <div class="opt" ${C.mode === 'blind' ? 'hidden' : ''}><h3>Durée</h3><div class="choix">${[['courte', 'Courte'], ['normale', 'Normale'], ['grande', 'Grande veillée']].map(([k, n], i) => `<button data-duree="${k}" class="${C.duree === k ? 'on' : ''}">${n}<small>${M.temps[i]}</small></button>`).join('')}</div></div>
        <div class="opt" ${quiz ? '' : 'hidden'}><h3>Difficulté</h3><div class="choix">${[['facile', 'Facile'], ['melange', 'Mélangée'], ['corse', 'Corsée']].map(([k, n]) => `<button data-diff="${k}" class="${C.difficulte === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        <div class="opt" ${avecThemes ? '' : 'hidden'}><h3>Thèmes</h3><div class="outils-s"><button data-auto class="${C.auto ? 'on' : ''}">Au hasard à chaque partie</button><button data-choisir class="${C.auto ? '' : 'on'}">Je choisis</button></div>${C.auto ? '' : `<div class="resume-themes" style="margin-top:10px"><div class="pictos">${choisisT.map((t) => `<span style="--t:${t.couleur}" title="${esc(t.nom)}">${icone(t.id)}</span>`).join('')}</div></div>`}</div>
        ${C.mode === 'enquete' ? `<div class="opt"><h3>Affaire</h3><div class="outils-s"><button data-hasard class="${C.enquete.affaire === 'hasard' ? 'on' : ''}">Au hasard</button><button data-affaires class="une-ligne ${C.enquete.affaire === 'hasard' ? '' : 'on'}">${C.enquete.affaire === 'hasard' ? `Choisir parmi ${d.affaires.length}` : esc(d.affaires.find((a) => a.id === C.enquete.affaire).titre)}</button></div></div><div class="opt"><h3>Personnages à table</h3><div class="choix">${[4, 5, 6, 7, 8].map((n) => `<button data-table="${n}" class="${C.enquete.table === n ? 'on' : ''}">${n}</button>`).join('')}</div></div><div class="opt"><h3>Coupables</h3><div class="choix">${[['non', 'Un seul'], ['oui', 'Alliance secrète'], ['surprise', 'Surprise']].map(([k, n]) => `<button data-alliance="${k}" class="${(C.enquete.table < 5 ? 'non' : C.enquete.alliance) === k ? 'on' : ''}" ${C.enquete.table < 5 && k !== 'non' ? 'disabled title="À partir de 5 personnages"' : ''}>${n}</button>`).join('')}</div></div>` : ''}
        ${C.mode === 'blind' ? `<div class="opt"><h3>Catégories de musique</h3><div class="outils-s trois"><button data-tout class="${C.musique.length ? '' : 'on'}">Tout mélangé</button><button data-nouvelan class="${C.musique.join() === 'nouvelan' ? 'on' : ''}">Nouvel An</button><button data-musique class="une-ligne ${C.musique.length && C.musique.join() !== 'nouvelan' ? 'on' : ''}">${C.musique.length > 1 ? `${C.musique.length} choisies` : C.musique.length && C.musique[0] !== 'nouvelan' ? esc(d.musique.find((t) => t.id === C.musique[0]).nom) : `Choisir (${d.musique.length})`}</button></div></div>
          <div class="opt"><h3>Nombre de manches</h3><div class="choix">${d.reglagesBlind.manches.map((n) => `<button data-nb="${n}" class="${C.blind.nb === n ? 'on' : ''}">${n}</button>`).join('')}</div></div><div class="opt"><h3>Temps pour trouver</h3><div class="choix">${d.reglagesBlind.delais.map((n) => `<button data-delai="${n}" class="${C.blind.delai === n ? 'on' : ''}">${n} s</button>`).join('')}</div></div>` : ''}
        <div class="opt outils-s"><button data-essai ${['enquete', 'blind'].includes(C.mode) ? 'hidden' : ''}>Essayer une épreuve</button><button data-images>Mes images</button><a href="/editeur" target="_blank" ${['enquete', 'blind'].includes(C.mode) ? 'hidden' : ''}>Mes questions</a><button data-general>Classement</button></div>`;
      $('[data-essai]', el).onclick = () => { const v = volet(`<h2>Essayer une épreuve</h2><p class="aide">Une seule épreuve, puis retour ici. Rien ne compte au classement général.</p><div class="grille-t">${d.epreuves.map((e) => `<button data-ep="${e.id}" style="--t:#f4b63f">${icone(e.id)}${esc(e.nom)}</button>`).join('')}</div>`); $$('[data-ep]', v).forEach((b) => { b.onclick = () => { v.remove(); envoyer({ a: 'essai', type: b.dataset.ep }); }; }); };
      $('[data-images]', el).onclick = () => voletImages(d);
      if ($('.volet.images', el)) voletImages(d);
      $$('[data-mode]', el).forEach((b) => { b.onclick = () => envoyer({ a: 'config', mode: b.dataset.mode }); });
      $$('[data-duree]', el).forEach((b) => { b.onclick = () => envoyer({ a: 'config', duree: b.dataset.duree }); });
      $$('[data-diff]', el).forEach((b) => { b.onclick = () => envoyer({ a: 'config', difficulte: b.dataset.diff }); });
      if (C.mode === 'enquete') {
        $('[data-hasard]', el).onclick = () => envoyer({ a: 'config', enquete: { affaire: 'hasard' } });
        $('[data-affaires]', el).onclick = () => { const v = volet(`<h2>Les affaires</h2><div class="affiches">${d.affaires.map((a) => `<button data-aff="${a.id}" class="${C.enquete.affaire === a.id ? 'on' : ''}">${plan(a)}<b>${esc(a.titre)}</b><span>${esc(a.lieu)}</span></button>`).join('')}</div>`); $$('[data-aff]', v).forEach((b) => { b.onclick = () => { v.remove(); envoyer({ a: 'config', enquete: { affaire: b.dataset.aff } }); }; }); };
      }
      $$('[data-table]', el).forEach((b) => { b.onclick = () => envoyer({ a: 'config', enquete: { table: +b.dataset.table } }); });
      $$('[data-alliance]', el).forEach((b) => { b.onclick = () => envoyer({ a: 'config', enquete: { alliance: b.dataset.alliance } }); });
      $('[data-auto]', el).onclick = () => envoyer({ a: 'config', auto: true });
      if (C.mode === 'blind') { $('[data-tout]', el).onclick = () => envoyer({ a: 'config', musique: [] }); $('[data-nouvelan]', el).onclick = () => envoyer({ a: 'config', musique: ['nouvelan'] }); $$('[data-nb]', el).forEach((b) => { b.onclick = () => envoyer({ a: 'config', blind: { nb: +b.dataset.nb } }); }); $$('[data-delai]', el).forEach((b) => { b.onclick = () => envoyer({ a: 'config', blind: { delai: +b.dataset.delai } }); }); $('[data-musique]', el).onclick = () => voletMusique(d); }
      $('[data-choisir]', el).onclick = () => voletThemes(d);
      $('[data-general]', el).onclick = () => volet(`<h2>Classement général</h2><div class="general-fin">${d.classement.length ? `<table><tr><th></th><th></th><th>Points</th><th>Victoires</th><th>Parties</th></tr>${d.classement.slice(0, 9).map((c, i) => `<tr><td>${i + 1}</td><td>${avatar(c.avatar)}${esc(c.nom)}</td><td><b>${nb(c.points)}</b></td><td>${c.victoires}</td><td>${c.parties}</td></tr>`).join('')}</table>` : '<p>Personne pour l’instant. La première partie ouvre le bal.</p>'}</div>`, d.classement.length ? '<button class="second" data-zero>Remettre à zéro</button>' : '') && $('[data-zero]', el) && ($('[data-zero]', el).onclick = (e) => { const b = e.currentTarget; if (b.dataset.sur) { envoyer({ a: 'effacer' }); $('.volet', el).remove(); } else { b.dataset.sur = 1; b.textContent = 'Vraiment tout effacer ?'; } });
    };
    const erreur = (texte) => { $('#refus', el)?.remove(); const p = document.createElement('p'); p.id = 'refus'; p.textContent = texte; el.appendChild(p); setTimeout(() => p.remove(), 4500); };
    const voletImages = (d) => {
      const v = volet(`<h2>Mes images</h2><p class="aide">Quatre images à toi, proposées à tous avec les autres personnages. Elles restent sur ce PC.</p><div class="mes-images">${d.images.map((id, i) => `<div><button data-choix="${i}" aria-label="Image ${i + 1}">${id ? avatar(id) : '<i>+</i>'}</button>${id ? `<button class="second" data-vider="${i}">Retirer</button>` : '<span>Choisir une image</span>'}</div>`).join('')}</div><p class="note-i">Chacun peut aussi mettre sa propre photo depuis son téléphone, en rejoignant la partie.</p>`); v.classList.add('images');
      $$('[data-choix]', v).forEach((b) => { b.onclick = () => choisirPhoto((photo) => envoyer({ a: 'image', i: +b.dataset.choix, photo }), erreur); });
      $$('[data-vider]', v).forEach((b) => { b.onclick = () => envoyer({ a: 'image', i: +b.dataset.vider }); });
    };
    const volet = (html, bas = '') => { $('.volet', el)?.remove(); const v = document.createElement('div'); v.className = 'volet'; v.innerHTML = html + `<div class="bas">${bas}<button class="second" data-fermer>Fermer</button></div>`; el.appendChild(v); $('[data-fermer]', v).onclick = () => v.remove(); return v; };
    // Les thèmes du blind test, rangés par famille. Aucun choix : tout est mélangé.
    const voletMusique = (d) => {
      const choisis = new Set(d.config.musique), familles = [...new Set(d.musique.map((t) => t.famille))];
      const v = volet(`<h2>Quelles musiques pour le blind test ?</h2><p class="aide"></p><div class="rayons">${familles.map((f) => `<section><h3><button data-f="${esc(f)}" title="Tout prendre">${esc(f)}</button></h3><div>${d.musique.filter((t) => t.famille === f).map((t) => `<button data-m="${t.id}">${esc(t.nom)}</button>`).join('')}</div></section>`).join('')}</div>`, '<button class="second" data-vide>Tout décocher</button><button class="gros" data-ok></button>');
      const rendre = () => { const n = choisis.size; $$('[data-m]', v).forEach((b) => b.classList.toggle('on', choisis.has(b.dataset.m))); $('.aide', v).textContent = n ? `${n} catégorie${n > 1 ? 's' : ''} : les morceaux seront tirés au hasard dedans.` : 'Prends une catégorie ou autant que tu veux. Un clic sur un titre jaune prend toute la famille.'; $('[data-ok]', v).textContent = n ? 'Garder ce choix' : 'Tout mélanger'; };
      $$('[data-m]', v).forEach((b) => { b.onclick = () => { const t = b.dataset.m; if (!choisis.delete(t)) choisis.add(t); rendre(); }; });
      $$('[data-f]', v).forEach((b) => { b.onclick = () => { const l = d.musique.filter((t) => t.famille === b.dataset.f).map((t) => t.id), tous = l.every((t) => choisis.has(t)); l.forEach((t) => (tous ? choisis.delete(t) : choisis.add(t))); rendre(); }; });
      $('[data-vide]', v).onclick = () => { choisis.clear(); rendre(); };
      $('[data-ok]', v).onclick = () => { envoyer({ a: 'config', musique: [...choisis] }); v.remove(); }; rendre();
    };
    const voletThemes = (d) => {
      let choisis = d.config.themes.filter((t) => d.themes.some((x) => x.id === t));
      const v = volet(`<h2>Les six thèmes de la partie</h2><p class="aide"></p><div class="grille-t">${d.themes.map((t) => `<button data-t="${t.id}" style="--t:${t.couleur}">${icone(t.id)}${esc(t.nom)}</button>`).join('')}</div>`, '<button class="gros" data-ok>Jouer avec ces thèmes</button>');
      const rendre = () => { $$('[data-t]', v).forEach((b) => b.classList.toggle('on', choisis.includes(b.dataset.t))); const n = choisis.length; $('.aide', v).textContent = n === 6 ? 'Six thèmes, c’est parfait.' : n < 6 ? `Encore ${6 - n} à choisir` : `${n - 6} de trop`; $('[data-ok]', v).disabled = n !== 6; };
      $$('[data-t]', v).forEach((b) => { b.onclick = () => { const t = b.dataset.t; choisis = choisis.includes(t) ? choisis.filter((x) => x !== t) : [...choisis, t]; rendre(); }; });
      $('[data-ok]', v).onclick = () => { envoyer({ a: 'config', themes: choisis }); v.remove(); }; rendre();
    };
    const joueurs = () => {
      const n = J.length;
      $('.invites', el).innerHTML = J.map((j) => `<div class="invite" style="--c:${couleurDe(j.avatar)}">${avatar(j.avatar)}<b>${esc(j.nom)}</b><small>${j.bot ? 'ordinateur' : j.chef ? 'meneur' : j.enfant ? 'joueur junior' : '&nbsp;'}</small><button data-a="retirer" data-id="${j.id}" title="Retirer" aria-label="Retirer ${esc(j.nom)}">×</button></div>`).join('')
        + (n < 8 ? `<button class="invite vide" data-a="lutin"><i>+</i><b>Ajouter un joueur</b><small>joué par le PC</small></button>` : '')
        + `<div class="depart"><button class="gros" data-a="lancer" ${n ? '' : 'disabled'}>${n === 1 ? 'Jouer seul' : 'Lancer la partie'}</button><small>${!n ? 'Connecte un premier téléphone' : n === 1 ? 'avec trois joueurs du PC' : `${n} joueurs, c’est parti ?`}</small></div>`;
    };
    rendre(d); joueurs();
    return { maj: (_, x) => rendre(x), joueurs };
  };

  // ───── Introduction ─────
  Scenes.intro = (el, d) => {
    definirThemes(d.themes); Son.ambiance('choix');
    const l = [];
    el.innerHTML = `<div class="recit"><p class="p1">Le 31 décembre, 20 heures.</p><p class="p2">L’étoile de l’horloge s’est brisée en six éclats.</p><p class="p3">Rassemblez-les avant minuit.</p></div><div class="grande-etoile">${etoile(d.themes, d.themes.map((t) => t.id))}</div>
      <ul class="legende">${d.themes.map((t) => `<li style="--t:${t.couleur}">${icone(t.id)}${esc(t.nom)}</li>`).join('')}</ul><p class="regle">Le meilleur de chaque manche gagne un éclat. ${d.manches} manches, puis la finale.</p>`;
    plusTard(l, 600, () => Son.dire('Le 31 décembre, 20 heures. L’étoile de l’horloge s’est brisée en six éclats. Rassemblez-les avant minuit !'));
    plusTard(l, 4300, () => { el.classList.add('brise'); Son.joue('grille'); });
    return { fin: () => l.forEach(clearTimeout) };
  };

  // ───── Carrefour : trois portes ─────
  Scenes.carrefour = (el, d) => {
    Son.ambiance('choix'); Son.joue('gong');
    const h = Math.floor(d.heure / 60), m = String(d.heure % 60).padStart(2, '0');
    const c = joueur(d.capitaine);
    el.innerHTML = `<div class="heure"><span>Manche ${d.manche} sur ${d.nb}</span><b>${h}h${m}</b>${d.doree ? '<em>Heure dorée : points doublés</em>' : ''}</div>
      <div class="capitaine">${pastille(d.capitaine, 'grande')}<p>choisit une porte sur son téléphone</p></div>
      <div class="portes">${d.portes.map((p, i) => `<div class="porte f-${p.famille}" data-i="${i}"><div class="cadre"><div class="lueur">${icone(p.type)}</div><div class="battant"><div class="couronne"></div>${icone(p.type)}<i class="poignee"></i></div></div><div class="plaque"><h3>${esc(p.nom)}</h3><p>${esc(p.accroche)}</p>${etiq(p.theme) || '<span class="etiq joker">Éclat au hasard</span>'}</div></div>`).join('')}</div><div class="coups"></div>`;
    Son.dire(`${h} heures${d.heure % 60 ? ' ' + (d.heure % 60) : ''}. ${c.nom}, choisis une porte.${d.doree ? ' Attention, heure dorée : les points comptent double !' : ''}`);
    const coup = (x) => {
      const p = document.createElement('p'); const de = esc(joueur(x.de).nom), ci = x.cible && esc(joueur(x.cible).nom);
      p.innerHTML = icone(x.id) + (x.bloque ? `<span>La boule à neige de <b>${ci}</b> bloque l’attaque de <b>${de}</b> !</span>` : x.id === 'double' ? `<span><b>${de}</b> agite son grelot d’or : points doublés</span>` : x.id === 'vol' ? `<span><b>${de}</b> vole ${x.points} points à <b>${ci}</b></span>` : `<span><b>${de}</b> gèle le téléphone de <b>${ci}</b></span>`);
      $('.coups', el).appendChild(p); setTimeout(() => p.classList.add('part'), 5200);
    };
    const choisir = (i) => { el.classList.add('choisi'); $$('.porte', el).forEach((p, k) => p.classList.toggle('ouverte', k === i)); Son.joue('porte'); };
    if (d.choisi != null) choisir(d.choisi);
    return { maj: (p) => { if (p.choisi != null) choisir(p.choisi); }, fx: (t, x) => { if (t === 'cadeau') coup(x); } };
  };

  Scenes.annonce = (el, d) => {
    if (d.mode) definirThemes([]);
    Son.joue('vlan'); Son.ambiance(d.famille === 'finale' ? 'finale' : d.famille === 'arcade' ? 'action' : 'choix');
    el.innerHTML = `<div class="carton f-${d.famille}"><div class="medaillon">${icone(d.type)}</div><h1>${esc(d.nom)}</h1><p>${esc(d.regle)}</p>${etiq(d.theme, d.themeInfo)}${d.doree ? '<span class="etiq or">Heure dorée ×2</span>' : ''}</div>`;
    Son.dire(d.nom + '. ' + d.regle);
  };

  // ───── Réponses en quatre étiquettes ─────
  const tuiles = (o) => o.map((t, i) => `<div class="tuile" data-i="${i}" style="--t:${TEINTES[i]}">${forme(i)}<span>${esc(t)}</span><div class="qui"></div></div>`).join('');
  function devoiler(el, d) {
    $$('.tuile', el).forEach((t, i) => {
      t.classList.add(i === d.bonne ? 'bonne' : 'fausse');
      if (d.choix) $('.qui', t).innerHTML = J.filter((j) => d.choix[j.id] === i).map((j) => `<span title="${esc(j.nom)}" style="--c:${couleurDe(j.avatar)}">${avatar(j.avatar)}</span>`).join('');
    });
    if (d.info) { const p = document.createElement('p'); p.className = 'info'; p.textContent = d.info; el.appendChild(p); }
    const l = J.length && d.choix ? Object.values(d.choix).some((x) => x === d.bonne) : !!d.buzzeur;
    Son.joue(l ? 'bon' : 'mauvais');
  }
  Scenes.question = (el, d) => {
    Son.ambiance(d.finale ? 'finale' : 'reflexion');
    el.innerHTML = entete(d) + `<h1 class="enonce ${d.q.length > 75 ? 'long' : ''}">${esc(d.q)}</h1><div class="tuiles"></div>`;
    Son.dire(d.q);
    const phase = () => {
      if (d.phase !== 'lecture' && d.options && !$('.tuile', el)) { $('.tuiles', el).innerHTML = tuiles(d.options); Son.joue('carte'); }
      if (d.phase === 'revele' && !$('.bonne', el)) {
        devoiler(el, d);
        if (d.mises) $$('.qui span', el).forEach(() => {});
      }
    };
    phase(); return { maj: phase };
  };

  // ───── Blind test : tout le monde cherche en même temps ─────
  Scenes.blind = (el, d) => {
    Son.preparerExtrait(d.extrait, () => envoyer({ a: 'extrait-ko' })); Son.ambiance(null);
    const l = []; let boucle, phase0 = '', t0 = 0;
    el.innerHTML = entete(d) + `<p class="rayon">${esc(d.rayon)}</p><div class="vinyle"></div><h1 class="bt-q">${esc(d.question)}</h1><div class="bt-temps" hidden><b></b><span>secondes</span></div><div class="bt-pts" hidden><b></b><span>points</span></div><ul class="bt-joueurs"></ul><div class="bt-rep" hidden></div>`;
    const tic = () => {
      if (d.phase === 'ecoute') { const ms = Math.min(d.duree, performance.now() - t0); $('.bt-temps b', el).textContent = Math.ceil((d.duree - ms) / 1000); $('.bt-pts b', el).textContent = Math.round(200 - 100 * (ms / d.duree)); el.classList.toggle('presse', d.duree - ms < 5000); }
      boucle = requestAnimationFrame(tic);
    };
    const etats = () => { $('.bt-joueurs', el).innerHTML = Object.entries(d.etats).map(([id, e]) => `<li class="${e.fini ? 'fini' : ''} ${e.n ? 'trouve' : ''}">${pastille(id)}<span>${d.cherche.map((_, i) => `<i class="${i < e.n ? 'ok' : ''}">${i < e.n ? '✓' : ''}</i>`).join('')}</span><small>${e.n === d.cherche.length ? 'tout trouvé' : e.aide ? 'propositions' : e.n ? 'cherche encore' : ''}</small></li>`).join(''); };
    const rendre = () => {
      el.dataset.phase = d.phase;
      if (d.phase !== 'revele') etats();
      if (d.phase === phase0) return; phase0 = d.phase;
      if (d.phase === 'ecoute') { t0 = performance.now(); Son.jouerExtrait(0); $('.bt-temps', el).hidden = $('.bt-pts', el).hidden = false; }
      if (d.phase === 'revele') {
        $('.bt-temps', el).hidden = $('.bt-pts', el).hidden = true; $('.bt-joueurs', el).innerHTML = ''; el.classList.remove('presse');
        const r = $('.bt-rep', el); r.hidden = false; Son.joue(d.lignes.length ? 'bon' : 'mauvais'); Son.jouerExtrait();
        r.innerHTML = `<div class="bt-carte">${d.reponses.map((x) => `<small>${esc(x.nom)}</small><h2>${esc(x.texte)}</h2>`).join('')}${d.info ? `<p>${esc(d.info)}</p>` : ''}</div><ol>${d.lignes.length ? d.lignes.map((x, i) => `<li style="animation-delay:${0.25 + i * 0.12}s">${pastille(x.id)}<span>${x.deux ? 'les deux' : esc(x.trouve[0].toLowerCase())}${x.premier ? ', le plus rapide' : ''}${x.aide ? ', avec propositions' : ''}</span><b>+${nb(x.gain)}</b></li>`).join('') : '<li class="vide">Personne n’a trouvé…</li>'}</ol>`;
      }
    };
    tic(); rendre(); return { maj: rendre, fin: () => { cancelAnimationFrame(boucle); l.forEach(clearTimeout); Son.arreterExtrait(); } };
  };

  // ───── Buzzer ─────
  Scenes.buzzer = (el, d) => {
    const son = d.mode === 'son', logo = d.mode === 'logo', ind = d.mode === 'indices';
    el.dataset.mode = d.mode;
    if (son) Son.preparerExtrait(d.extrait, () => envoyer({ a: 'extrait-ko' }));
    Son.ambiance(son ? null : 'reflexion');
    el.innerHTML = entete(d) + (son ? `<div class="vinyle"></div><h1 class="enonce">${esc(d.question)}</h1><p class="rayon">${esc(d.rayon)}</p>` : ind ? `<ol class="quatre">${d.indices.map((t, i) => `<li><b>${i + 1}</b>${esc(t)}</li>`).join('')}</ol>` : logo ? `<div class="logo-m e-${d.effet}"><svg viewBox="0 0 24 24"><path d="${LOGOS[d.logo].p}"/></svg><div class="caches">${'<i></i>'.repeat(60)}</div></div>` : `<h1 class="enonce lettre"></h1>`)
      + `<div class="valeur" hidden><b></b><span>points</span></div><div class="main" hidden></div><div class="tuiles"></div>`;
    const en = $('.enonce', el); let boucle, ecoule = 0, t0 = 0, actif = false, phase0 = '';
    const lettres = son || logo || ind ? null : [...d.q];
    if (lettres) en.innerHTML = lettres.join('').split(' ').map((m) => `<span class="mot">${[...m].map((c) => `<i>${esc(c)}</i>`).join('')}</span>`).join(' ');
    const li = lettres ? $$('i', en) : [];
    // Logo : trois façons de se dévoiler (zoom arrière, tuiles qui tombent, rotation dans le brouillard).
    const im = logo && $('.logo-m svg', el), ca = logo ? $$('.caches i', el) : [];
    let g = d.graine || 1; const hasard = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
    const rang = ca.map((_, i) => [hasard(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), vx = 25 + hasard() * 50, vy = 25 + hasard() * 50;
    const devoile = (u) => {
      if (d.effet === 'zoom') { im.style.transformOrigin = `${vx}% ${vy}%`; im.style.transform = `scale(${1 + 9 * (1 - u) ** 1.7})`; }
      else if (d.effet === 'tuiles') rang.forEach((k, i) => ca[k].classList.toggle('part', i < u * 60));
      else { im.style.transform = `rotate(${(1 - u) * 540}deg) scale(${0.5 + u * 0.5})`; im.style.filter = `blur(${(1 - u) ** 1.4 * 26}px)`; }
    };
    if (logo) devoile(0);
    let dits = -1; const indices = (ms) => { const n = Math.min(3, Math.floor(ms / (d.ecoute / 4))); $$('.quatre li', el).forEach((x, i) => x.classList.toggle('vu', i <= n)); if (n > dits) { dits = n; if (actif) { Son.joue('indice'); Son.dire(d.indices[n]); } } };
    const duree = d.ecoute + 7000;
    const montrer = (ms) => { const n = Math.floor((ms / d.ecoute) * li.length); li.forEach((x, i) => x.classList.toggle('vue', i < n)); if (logo) devoile(Math.min(1, ms / d.ecoute)); if (ind) indices(ms); $('.valeur b', el).textContent = Math.round(300 - 180 * Math.min(1, ms / duree)); };
    const tic = () => { if (actif) montrer(ecoule + performance.now() - t0); boucle = requestAnimationFrame(tic); };
    tic();
    const rendre = () => {
      if (d.phase === phase0 && d.phase !== 'ecoute') return; phase0 = d.phase;
      el.dataset.phase = d.phase;
      const main = $('.main', el); $('.valeur', el).hidden = !['ecoute', 'reponse'].includes(d.phase);
      if (d.phase === 'ecoute') {
        ecoule = d.ecoule; t0 = performance.now(); actif = true; main.hidden = true; $('.tuiles', el).innerHTML = '';
        if (son) Son.jouerExtrait(d.ecoule / 1000); else if (!d.ecoule && !logo && !ind) Son.dire(d.q);
      } else { actif = false; if (d.phase !== 'revele' || !son) Son.arreterExtrait(); Son.taire(); }
      if (d.phase === 'reponse') { montrer(d.ecoule); Son.joue('buzz'); main.hidden = false; main.innerHTML = pastille(d.buzzeur, 'grande') + '<p>a la main !</p>'; $('.tuiles', el).innerHTML = tuiles(d.options); }
      if (d.phase === 'erreur') { Son.joue('mauvais'); main.innerHTML = pastille(d.buzzeur, 'grande') + `<p>${d.mauvais == null ? 'trop lent' : 'raté'} ! ${signe(d.perte)}</p>`; $('.tuiles', el).innerHTML = ''; }
      if (d.phase === 'revele') {
        li.forEach((x) => x.classList.add('vue')); if (logo) { devoile(1); im.style.fill = LOGOS[d.logo].c; $('.logo-m', el).classList.add('fini'); } $('.tuiles', el).innerHTML = tuiles(d.options); devoiler(el, d);
        main.hidden = false; main.innerHTML = d.buzzeur ? pastille(d.buzzeur, 'grande') + `<p>${signe(d.gains[d.buzzeur])} points</p>` : '<p>Personne n’a trouvé…</p>';
        if (ind) $$('.quatre li', el).forEach((x) => x.classList.add('vu')); if (son) Son.jouerExtrait();
      }
    };
    rendre(); return { maj: rendre, fin: () => { cancelAnimationFrame(boucle); Son.arreterExtrait(); } };
  };

  // ───── Estimation ─────
  Scenes.estimation = (el, d) => {
    Son.ambiance('reflexion'); const l = [];
    el.innerHTML = entete(d) + `<h1 class="enonce ${d.q.length > 75 ? 'long' : ''}">${esc(d.q)}</h1><div class="regle-graduee" hidden></div><p class="patience">Chacun note son estimation…</p>`;
    Son.dire(d.q);
    const phase = () => {
      if (d.phase !== 'revele') return;
      $('.patience', el).remove(); Son.joue('tambour');
      const vals = [...d.propositions.map((p) => p.v), d.reponse], min = Math.min(...vals), max = Math.max(...vals), ec = max - min || 1;
      // On resserre autour de la réponse pour que les valeurs extravagantes n'écrasent pas l'axe.
      const loin = Math.max(1, ...d.propositions.map((p) => Math.abs(p.v - d.reponse)));
      const pos = (v) => 50 + Math.sign(v - d.reponse) * Math.sqrt(Math.abs(v - d.reponse) / loin) * 43;
      const r = $('.regle-graduee', el); r.hidden = false;
      const tri = [...d.propositions].sort((a, b) => a.v - b.v);
      r.innerHTML = '<div class="axe"></div>' + tri.map((p, i) => `<div class="prop" data-id="${p.id}" style="left:${pos(p.v)}%;--n:${i % 4}">${pastille(p.id)}<b>${nb(p.v)}</b></div>`).join('') + `<div class="verite"><b>${nb(d.reponse)}</b><span>${esc(d.unite)}</span></div>`;
      plusTard(l, 2900, () => { r.classList.add('montre'); Son.joue('cymbale'); Son.dire(`${d.reponse} ${d.unite}`); if (d.propositions[0]) $(`[data-id="${d.propositions[0].id}"]`, r).classList.add('gagnant'); const p = document.createElement('p'); p.className = 'info'; p.textContent = d.info; el.appendChild(p); });
    };
    phase(); return { maj: phase, fin: () => l.forEach(clearTimeout) };
  };

  // ───── Le traîneau perdu ─────
  const CX = (lon) => (lon + 180) * 10, CY = (lat) => (84 - lat) * 10;
  Scenes.traineau = (el, d) => {
    Son.ambiance('reflexion'); const l = [];
    el.innerHTML = entete(d) + `<div class="fenetre"><svg viewBox="0 0 800 500">${d.silhouette ? `<path d="${PAYS[d.dessin].d}" class="silhouette" fill-rule="evenodd"/>` : dessinLieu(d.dessin)}</svg><canvas width="400" height="250"></canvas></div><ol class="indices"></ol>`;
    const c = $('canvas', el), x = c.getContext('2d'); let vue = 0, boucle;
    const f = Array.from({ length: 46 }, () => ({ x: Math.random() * 400, y: Math.random() * 250, r: 55 + Math.random() * 60, v: 0.2 + Math.random() * 0.8 }));
    const fl = Array.from({ length: 130 }, () => ({ x: Math.random() * 400, y: Math.random() * 250, v: 2 + Math.random() * 4 }));
    const debut = performance.now() - (d.indices.length ? d.indices.length * 9000 : 0);
    const brouille = (t) => {
      // La tempête se lève peu à peu : opacité de 0,98 à 0,1 en 38 secondes.
      vue = d.phase === 'revele' ? 1 : Math.min(1, (t - debut) / 38000);
      x.clearRect(0, 0, 400, 250);
      const o = (d.silhouette ? 0.8 : 0.98) * (1 - vue) ** (d.silhouette ? 2 : 0.8);
      x.globalAlpha = Math.max(0, o * 0.86); x.fillStyle = '#b9cbdc'; x.fillRect(0, 0, 400, 250);
      for (const b of f) { b.x += b.v; if (b.x > 400 + b.r) b.x = -b.r; const g = x.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); g.addColorStop(0, 'rgba(240,246,250,.9)'); g.addColorStop(1, 'rgba(240,246,250,0)'); x.globalAlpha = o * 0.5; x.fillStyle = g; x.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); }
      x.globalAlpha = 0.8; x.fillStyle = '#fff'; for (const n of fl) { n.x += n.v * 1.4; n.y += n.v * 0.6; if (n.x > 400) n.x = -4; if (n.y > 250) n.y = -4; x.fillRect(n.x, n.y, 2, 2); }
      boucle = requestAnimationFrame(brouille);
    };
    boucle = requestAnimationFrame(brouille);
    const indices = () => { const o = $('.indices', el); if (!o) return; for (let i = o.children.length; i < d.indices.length; i++) { const li = document.createElement('li'); const t = d.indices[i]; if (t.drapeau) { li.className = 'drap'; li.innerHTML = `<img src="/commun/drapeaux/${t.drapeau}.svg" alt="">`; } else li.textContent = t; o.appendChild(li); if (i === d.indices.length - 1 && !t.drapeau) Son.dire(t); } };
    indices();
    const phase = () => {
      if (d.phase !== 'revele') { indices(); return; }
      if ($('.monde', el)) return;
      cancelAnimationFrame(boucle); $('canvas', el).remove();
      const L = d.lieu, p = [...d.resultats.map((r) => [CX(r.lon), CY(r.lat)]), [CX(L.lon), CY(L.lat)]];
      let x0 = Math.min(...p.map((a) => a[0])) - 160, x1 = Math.max(...p.map((a) => a[0])) + 160, y0 = Math.min(...p.map((a) => a[1])) - 130, y1 = Math.max(...p.map((a) => a[1])) + 130;
      // Marge à droite et en bas : la liste des distances et le nom du lieu y sont posés.
      x1 = x0 + (x1 - x0) / 0.74; y1 = y0 + (y1 - y0) / 0.64;
      const ratio = 1720 / 760; let w = Math.max(520, x1 - x0, (y1 - y0) * ratio); w = Math.min(w, 3600); const h = w / ratio;
      let vx = (x0 + x1 - w) / 2, vy = (y0 + y1 - h) / 2; vx = Math.max(0, Math.min(3600 - w, vx)); vy = h >= CARTE.h ? (CARTE.h - h) / 2 : Math.max(0, Math.min(CARTE.h - h, vy));
      const k = w / 1720, bx = CX(L.lon), by = CY(L.lat);
      $('.fenetre', el).classList.add('petite'); $('.indices', el).remove();
      const m = document.createElement('div'); m.className = 'monde';
      m.innerHTML = `<svg viewBox="${vx} ${vy} ${w} ${h}"><image href="/commun/monde.jpg" width="3600" height="1420" preserveAspectRatio="none"/><path d="${CARTE.terres}" class="terre" style="stroke-width:${1.4 * k}"/>${d.silhouette ? `<path d="${PAYS[d.dessin].carte}" class="pays-cible" fill-rule="evenodd"/>` : ''}<path d="${CARTE.frontieres}" class="front" style="stroke-width:${1.1 * k}"/>${d.resultats.map((r, i) => `<g class="pose" data-n="${i}"><path class="fil" style="stroke-width:${4 * k};stroke:${couleurDe(joueur(r.id).avatar)}" d="M${CX(r.lon)} ${CY(r.lat)}L${bx} ${by}"/><g transform="translate(${CX(r.lon)} ${CY(r.lat)}) scale(${k})"><circle r="9" fill="${couleurDe(joueur(r.id).avatar)}" stroke="#0d1c33" stroke-width="3"/><path d="M0 0V-40" stroke="#fff" stroke-width="4"/><g transform="translate(-27 -92) scale(.54)"><circle cx="50" cy="50" r="52" fill="${couleurDe(joueur(r.id).avatar)}"/>${avatar(joueur(r.id).avatar).replace('<svg', '<svg width="100" height="100"')}</g></g></g>`).join('')}<g class="cible" transform="translate(${bx} ${by}) scale(${k})"><circle r="34" class="onde"/><path d="M0-30l8 18 20 2-15 13 4 20-17-10-17 10 4-20-15-13 20-2z" fill="#f4b63f" stroke="#7a4a10" stroke-width="3"/></g></svg><ol class="distances">${[...d.resultats].reverse().map((r, i) => `<li data-n="${d.resultats.length - 1 - i}">${pastille(r.id)}<b>${nb(r.km)} km</b><i>${signe(d.gains[r.id] || 0)}</i></li>`).join('')}</ol>`;
      el.appendChild(m);
      d.resultats.forEach((r, i) => plusTard(l, 700 + i * 700, () => { $$(`[data-n="${i}"]`, m).forEach((q) => q.classList.add('vu')); Son.joue('drapeau'); }));
      plusTard(l, 1100 + d.resultats.length * 700, () => { m.classList.add('fini'); Son.joue('cymbale'); const n = document.createElement('div'); n.className = 'nom-lieu'; n.innerHTML = `<h1>${esc(L.nom)}</h1><p>${L.pays ? esc(L.pays) + '. ' : ''}${esc(L.info)}</p>`; el.appendChild(n); Son.dire(`C’était ${L.nom}${L.pays ? ', ' + L.pays : ''}.`); });
    };
    if (d.phase === 'revele') phase();
    return { maj: phase, fin: () => { cancelAnimationFrame(boucle); l.forEach(clearTimeout); } };
  };

  // ───── Bluff ─────
  Scenes.bluff = (el, d) => {
    Son.ambiance('choix'); const l = [];
    const q = () => esc(d.q).replace('___', '<u></u>');
    el.innerHTML = entete(d) + `<h1 class="enonce long">${q()}</h1><p class="patience">Inventez une réponse crédible sur vos téléphones…</p><div class="props"></div>`;
    Son.dire(d.q);
    let ph = '';
    const phase = () => {
      if (ph === d.phase) return; ph = d.phase;
      const p = $('.props', el), pa = $('.patience', el);
      if (d.phase === 'vote') { pa.textContent = 'Où est la vérité ? Votez !'; p.innerHTML = d.props.map((t, i) => `<div class="prop-b" style="animation-delay:${i * 0.12}s"><span>${esc(t)}</span></div>`).join(''); p.dataset.n = d.props.length; Son.dire('Où est la vérité ? ' + d.props.join('. ')); }
      if (d.phase === 'revele') {
        pa.textContent = ''; p.dataset.n = d.revele.length;
        p.innerHTML = d.revele.map((r, i) => `<div class="prop-b" data-i="${i}"><span>${esc(r.texte)}</span><div class="votants">${r.votes.map((v) => pastille(v)).join('')}</div><em>${r.vrai ? 'La vérité !' : r.auteurs.length ? 'Mensonge de ' + r.auteurs.map((a) => esc(joueur(a).nom)).join(' et ') : 'Mensonge de l’ordinateur'}</em></div>`).join('');
        let t = 1200;
        d.revele.forEach((r, i) => { if (!r.vrai && r.votes.length) { plusTard(l, t, () => { $(`[data-i="${i}"]`, p).classList.add('faux'); Son.joue('mauvais'); }); t += 2200; } });
        plusTard(l, t, () => { d.revele.forEach((r, i) => $(`[data-i="${i}"]`, p).classList.add(r.vrai ? 'vrai' : 'faux')); Son.joue('cymbale'); pa.textContent = d.info; pa.classList.add('info'); Son.dire(d.revele.find((r) => r.vrai).texte + '. ' + d.info); });
      }
    };
    phase(); return { maj: phase, fin: () => l.forEach(clearTimeout) };
  };

  // ───── Bilan de manche ─────
  Scenes.bilan = (el, d) => {
    Son.ambiance('choix'); const l = [], H = Math.min(104, 780 / d.lignes.length);
    const h = Math.floor(d.heure / 60), m = String(d.heure % 60).padStart(2, '0');
    el.innerHTML = `<h1 class="t-bilan">${d.heure ? `Classement à ${h}h${m}` : 'Classement'}</h1><div class="table" style="height:${H * d.lignes.length}px">${d.lignes.map((x) => { const j = joueur(x.id); return `<div class="ligne" data-id="${x.id}" style="--c:${couleurDe(j.avatar)};height:${H - 10}px;top:${x.rangAvant * H}px"><b class="rang">${x.rangAvant + 1}</b>${avatar(j.avatar)}<span class="nom">${esc(j.nom)}</span><span class="et">${etoile(lesThemes(), j.eclats.filter((e) => !d.eclats.some((g) => g.j === x.id && g.theme === e)))}</span><i class="gain ${x.gain < 0 ? 'moins' : ''}">${signe(x.gain) || '0'}</i><span class="pts">${nb(x.avant)}</span>${d.cadeaux.some((c) => c.j === x.id) ? `<em class="cad">${icone('hotte')}</em>` : ''}</div>`; }).join('')}</div>`;
    plusTard(l, 1200, () => { Son.joue('vlan'); d.lignes.forEach((x) => { const e = $(`[data-id="${x.id}"]`, el); e.style.top = x.rang * H + 'px'; e.classList.toggle('tete', x.rang === 0); compter($('.pts', e), x.avant, x.score, 1400); $('.rang', e).textContent = x.rang + 1; }); });
    d.eclats.forEach((g, i) => plusTard(l, 3300 + i * 1200, () => { const t = theme(g.theme); $(`[data-id="${g.j}"] .et`, el).innerHTML = etoile(lesThemes(), joueur(g.j).eclats, 'neuve'); Son.joue('attrape_etoile'); const p = document.createElement('p'); p.className = 'gagne-eclat'; p.style.setProperty('--t', t.couleur); p.innerHTML = `${icone(t.id)}<span><b>${esc(joueur(g.j).nom)}</b> gagne l’éclat « ${esc(t.nom)} »</span>`; el.appendChild(p); p.style.bottom = 40 + i * 74 + 'px'; Son.dire(`${joueur(g.j).nom} gagne un éclat d’étoile.`); }));
    if (d.cadeaux.length) plusTard(l, 3300 + d.eclats.length * 1200, () => { el.classList.add('offre'); Son.joue('cadeau'); });
    return { fin: () => l.forEach(clearTimeout) };
  };

  // ───── Finale ─────
  Scenes.etoiles = (el, d) => {
    Son.ambiance('finale'); definirThemes(d.themes); const l = [];
    el.innerHTML = `<h1 class="t-bilan">Les étoiles se rallument</h1><p class="sous">100 points par éclat, 500 de plus pour une étoile complète</p><div class="ciel-etoiles" data-n="${d.lignes.length}">${d.lignes.map((x) => `<div class="astre" data-id="${x.id}">${etoile(d.themes, x.eclats)}${pastille(x.id)}<b>${signe(x.pts) || '0'}</b></div>`).join('')}</div>`;
    d.lignes.forEach((x, i) => plusTard(l, 1500 + i * 1500, () => { const e = $(`[data-id="${x.id}"]`, el); e.classList.add('allume'); if (x.complet) e.classList.add('complete'); Son.joue(x.eclats.length ? 'attrape_etoile' : 'valide'); }));
    return { fin: () => l.forEach(clearTimeout) };
  };
  Scenes.mises = (el, d) => {
    Son.ambiance('finale'); Son.joue('gong'); const t = theme(d.theme);
    const reste = 24 * 60 - d.heure;
    el.innerHTML = `<div class="mises"><p class="compte">Minuit dans ${reste} minute${reste > 1 ? 's' : ''}</p><h1 style="--t:${t.couleur}">${icone(t.id)}${esc(t.nom)}</h1><p>Question ${d.num} sur ${d.sur}. Quelle est ta mise ?</p><div class="trois">${d.mises.map((m) => `<div><h3>${esc(m.nom)}</h3><b>+${m.plus}</b><i>−${m.moins}</i></div>`).join('')}</div>${d.masque ? '<p class="masque">Les scores sont cachés jusqu’à minuit.</p>' : ''}</div>`;
    Son.dire(`${t.nom}. Faites vos mises.`);
  };

  Scenes.podium = (el, d) => {
    Son.ambiance(null); Decor.heure(1440); const l = [], N = d.lignes.length;
    for (let i = 0; i < 4; i++) plusTard(l, i * 650, () => Son.joue('gong'));
    Son.dire('Minuit !');
    const h = (r) => (r === 0 ? 420 : r === 1 ? 330 : r === 2 ? 260 : 205 - (r - 3) * 14);
    const ordre = [6, 4, 2, 0, 1, 3, 5, 7].filter((r) => r < N);
    el.innerHTML = `<h1 class="t-podium">Minuit !</h1><div class="podium">${ordre.map((r) => { const x = d.lignes[r], j = joueur(x.id); return `<div class="marche r${r}" data-r="${r}" style="--c:${couleurDe(j.avatar)}"><div class="tete">${avatar(j.avatar)}</div><b>${esc(j.nom)}</b><span>${nb(x.score)}</span><div class="bloc" style="height:${h(r)}px">${r + 1}</div></div>`; }).join('')}</div>`;
    const montrer = (r) => $(`[data-r="${r}"]`, el).classList.add('vu');
    const gagnant = () => { const j = joueur(d.lignes[0].id); $('.t-podium', el).textContent = `${j.nom} sauve l’année !`; el.classList.add('fete'); Son.joue('cymbale'); Son.ambiance('fete'); Son.dire(`Et le grand gagnant est ${j.nom} ! Bonne année !`); confettis(el); };
    if (d.etape === 'devoile') {
      for (let r = N - 1; r >= 0; r--) plusTard(l, 3200 + (N - 1 - r) * 2200, () => { if (r === 0) { gagnant(); } else Son.joue('tambour'); montrer(r); });
    } else { d.lignes.forEach((_, r) => montrer(r)); gagnant(); }
    const phase = () => {
      if (d.etape === 'recompenses' && !$('.recomp', el) && d.recompenses.length) { const s = document.createElement('div'); s.className = 'recomp'; s.innerHTML = d.recompenses.map((r, i) => `<div style="animation-delay:${i * 0.5}s">${avatar(joueur(r.j).avatar)}<p><b>${esc(r.titre)}</b>${esc(joueur(r.j).nom)}, ${esc(r.detail)}</p></div>`).join(''); el.appendChild(s); }
      if (d.etape === 'general') { el.innerHTML = `<h1 class="t-bilan">Classement général</h1><div class="general-fin">${d.classement.length ? `<table><tr><th></th><th></th><th>Points</th><th>Victoires</th><th>Parties</th><th>Record</th></tr>${d.classement.slice(0, 8).map((c, i) => `<tr><td>${i + 1}</td><td>${avatar(c.avatar)}${esc(c.nom)}</td><td><b>${nb(c.points)}</b></td><td>${c.victoires}</td><td>${c.parties}</td><td>${nb(c.record)}</td></tr>`).join('')}</table>` : '<p>Seuls les vrais joueurs y entrent, pas les joueurs du PC.</p>'}<button class="gros" data-a="passer">Retour au salon</button></div>`; }
    };
    if (d.etape !== 'devoile') phase();
    return { maj: phase, fin: () => l.forEach(clearTimeout) };
  };
  window.confettis = confettis;
  function confettis(el) {
    const c = document.createElement('div'); c.className = 'confettis';
    c.innerHTML = Array.from({ length: 90 }, (_, i) => `<i style="left:${Math.random() * 100}%;--d:${(Math.random() * 3).toFixed(2)}s;--v:${(3 + Math.random() * 3).toFixed(2)}s;--x:${(Math.random() * 240 - 120).toFixed(0)}px;background:${['#d8402f', '#f4b63f', '#2f9a6f', '#4ba3d6', '#f6ecd8'][i % 5]}"></i>`).join(''); el.appendChild(c);
  }
})();
