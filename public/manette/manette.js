// Manette téléphone : un écran par situation, tout tient dans la hauteur visible.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ecran = $('#ecran'), haut = $('#haut');
  let ws, moi = null, cadeaux = [], phase = 'salon', courant = '', nettoyer = null, temporaire = null, essais = 0;
  const memoire = { lire: (c) => { try { return localStorage.getItem(c); } catch { return null; } }, ecrire: (c, v) => { try { localStorage.setItem(c, v); } catch {} } };
  const env = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const vibre = (m) => { try { navigator.vibrate && navigator.vibrate(m); } catch {} };
  const veille = window.NoSleep ? new NoSleep() : null;
  const reveiller = () => { try { if (veille) Promise.resolve(veille.enable()).catch(() => {}); } catch {} };

  function connecter() {
    ws = new WebSocket(`ws://${location.host}`);
    ws.onopen = () => { essais = 0; $('#coupure').hidden = true; env({ a: 'bonjour', jeton: memoire.lire('mmu-jeton') }); };
    ws.onmessage = (e) => recevoir(JSON.parse(e.data));
    ws.onclose = (e) => { if (e.code === 4001) { message('Ouvert ailleurs', 'Cette partie continue dans un autre onglet.'); return; } if (++essais > 1) $('#coupure').hidden = false; setTimeout(connecter, Math.min(3000, 400 * essais)); };
  }

  function recevoir(m) {
    switch (m.t) {
      case 'accueil': moi = null; haut.hidden = true; accueil(m); break;
      case 'photos': recevoirPhotos(m.photos); if (E[courant] && E[courant].photos) E[courant].photos(); break;
      case 'bienvenue': memoire.ecrire('mmu-jeton', m.jeton); break;
      case 'moi': moi = m.moi; cadeaux = m.cadeaux; phase = m.phase; $('#paused').hidden = !m.pause; $('#reprendre').hidden = !moi.chef; entete(); break;
      case 'ecran': afficher(m.nom, m.data, m.temps); break;
      case 'vibre': vibre(m.motif); break;
      case 'essai': { const i = $('#mens'); if (i) { i.classList.remove('non'); void i.offsetWidth; i.classList.add('non'); vibre(60); } break; }
      case 'erreur': toast(m.texte); if (temporaire) temporaire(); break;
      case 'vu': document.body.classList.add('pris'); setTimeout(() => document.body.classList.remove('pris'), 700); break;
      case 'vies': { const v = $('.vies'); if (v) v.innerHTML = '<i></i>'.repeat(m.n); break; }
    }
  }
  const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('vu'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('vu'), 3200); };
  const message = (t, s) => { ecran.innerHTML = `<div class="centre"><h1>${esc(t)}</h1><p>${esc(s)}</p></div>`; };
  $('#reprendre').onclick = () => env({ a: 'pause' });

  // ───── Bandeau : qui je suis, mon score, mes cadeaux ─────
  function entete() {
    if (!moi) return; document.body.style.setProperty('--moi', couleurDe(moi.avatar));
    haut.hidden = phase === 'salon'; 
    haut.innerHTML = `${avatar(moi.avatar)}<b>${esc(moi.nom)}</b><span>${moi.score == null ? '? ? ?' : nb(moi.score)}</span><div class="poches">${cadeaux.map((c) => `<i title="${esc(c.nom)}">${icone(c.id)}</i>`).join('')}</div>${moi.chef ? '<button id="menu" aria-label="Pause">II</button>' : ''}`;
    const m = $('#menu'); if (m) m.onclick = () => env({ a: 'pause' });
  }

  // ───── Accueil ─────
  // Choix du personnage : sa propre photo d'abord, puis les personnages et les images du PC.
  let choisi = null, maPhoto = null;
  function persos(m) {
    const libres = m.avatars.filter((a) => !a.pris);
    if (choisi === 'photo' ? !maPhoto : !libres.some((a) => a.id === choisi)) choisi = maPhoto ? 'photo' : (libres[Math.floor(Math.random() * libres.length)] || {}).id;
    $('.persos').innerHTML = `<button class="ma-photo ${choisi === 'photo' ? 'on' : ''}">${maPhoto ? `<img src="${maPhoto}" alt=""><span>Ma photo</span>` : `${icone('photo')}<span>Mettre ma photo</span>`}</button>${maPhoto ? '<button class="autre-photo">Changer de photo</button>' : ''}`
      + m.avatars.map((a) => `<button class="perso ${a.id === choisi ? 'on' : ''}" data-id="${a.id}" style="--c:${couleurDe(a.id)}" ${a.pris ? 'disabled' : ''} aria-label="${a.id.startsWith('img-') ? 'image' : a.id}">${avatar(a.id)}</button>`).join('');
    const charger = () => choisirPhoto((d) => { maPhoto = d; memoire.ecrire('mmu-photo', d); choisi = 'photo'; if (courant === 'accueil') persos(m); }, toast);
    $('.ma-photo').onclick = () => { if (!maPhoto) return charger(); choisi = 'photo'; persos(m); };
    const b = $('.autre-photo'); if (b) b.onclick = charger;
    $$('.perso').forEach((x) => { x.onclick = () => { choisi = x.dataset.id; persos(m); }; });
  }
  function accueil(m) {
    if (courant === 'accueil' && $('#nom')) { persos(m); const e = $('#entrer'); e.disabled = m.enCours || m.plein; if (!m.enCours) $('.avis')?.remove(); return; }
    changer('accueil');
    choisi = memoire.lire('mmu-avatar'); maPhoto = memoire.lire('mmu-photo');
    ecran.innerHTML = `<div class="accueil"><h1>Minuit moins une</h1>
      ${m.places.length ? `<div class="places"><p>Tu jouais déjà ? Reprends ta place :</p>${m.places.map((p) => `<button data-p="${p.id}">${avatar(p.avatar)}${esc(p.nom)}</button>`).join('')}</div>` : ''}
      ${m.enCours ? '<p class="avis">Une partie est en cours. Reste ici, tu pourras rejoindre la prochaine.</p>' : ''}
      <label>Ton prénom<input id="nom" maxlength="12" autocomplete="off" enterkeyhint="done" value="${esc(memoire.lire('mmu-nom') || '')}"></label>
      <div class="persos"></div>
      <label class="case"><input type="checkbox" id="enfant" ${memoire.lire('mmu-enfant') ? 'checked' : ''}><span>Je suis un joueur junior<small>Pour les enfants : une mauvaise réponse est barrée</small></span></label>
      <button id="entrer" class="gros" ${m.enCours || m.plein ? 'disabled' : ''}>${m.plein && !m.enCours ? 'Partie complète' : 'Entrer dans la partie'}</button></div>`;
    persos(m);
    $$('[data-p]').forEach((b) => { b.onclick = () => { reveiller(); env({ a: 'reprendre', id: b.dataset.p }); }; });
    $('#entrer').onclick = () => {
      const nom = $('#nom').value.trim(), a = choisi, enfant = $('#enfant').checked;
      if (!nom) { $('#nom').focus(); return toast('Écris ton prénom.'); }
      memoire.ecrire('mmu-nom', nom); memoire.ecrire('mmu-avatar', a); memoire.ecrire('mmu-enfant', enfant ? '1' : '');
      reveiller(); env({ a: 'rejoindre', nom, avatar: a, enfant, photo: a === 'photo' ? maPhoto : undefined });
    };
  }

  // Garde-fou : un appui commencé sur l'écran précédent (doigt resté sur le buzzer) ou un
  // double appui réflexe ne doit jamais valider un bouton de l'écran qui vient d'apparaître.
  let appui = 0, ouvertA = 0;
  const armer = (ms) => { ouvertA = performance.now() + ms; };
  const bloquer = (e) => { e.stopImmediatePropagation(); e.preventDefault(); };
  addEventListener('pointerdown', (e) => { appui = performance.now(); if (appui < ouvertA && ecran.contains(e.target)) bloquer(e); }, true);
  addEventListener('click', (e) => { if (e.detail !== 0 && appui < ouvertA && ecran.contains(e.target)) bloquer(e); }, true);

  function changer(nom) { if (nettoyer) { try { nettoyer(); } catch {} } nettoyer = null; temporaire = null; $$('.recadre').forEach((v) => v.remove()); courant = nom; ecran.className = 'e-' + nom; ecran.innerHTML = ''; }
  function afficher(nom, d, temps) {
    if (nom === 'salon' && courant === 'salon') { E.salon(d); return; }
    if (nom === courant && E[nom].maj) { if (d.aMoi) armer(250); E[nom].maj(d, temps); return; }
    changer(nom); armer(d.presse ? 500 : ['buzzer', 'pile', 'maintenir', 'joystick', 'simon', 'curseur'].includes(nom) ? 0 : 150); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    nettoyer = (E[nom] || E.attente)(d, temps) || null;
    if (temps && d.total) temps.total = Math.max(temps.reste, d.total);
    if (temps && !['maintenir', 'joystick', 'curseur', 'buzzer', 'casting', 'enquete'].includes(nom)) { const b = document.createElement('div'); b.className = 'temps'; b.innerHTML = `<i style="animation-duration:${temps.total}ms;animation-delay:-${temps.total - temps.reste}ms"></i>`; ecran.prepend(b); }
    const g = $('#givre'); g.hidden = !d.gele; if (d.gele) geler(g);
  }
  function geler(g) {
    let n = 12; g.style.setProperty('--n', 1); vibre([60, 40, 60]);
    g.onpointerdown = (e) => { e.preventDefault(); n--; vibre(20); g.style.setProperty('--n', n / 12); g.classList.remove('coup'); void g.offsetWidth; g.classList.add('coup'); if (n <= 0) { g.hidden = true; vibre(120); } };
  }

  const boutonsEmotes = () => `<div class="emotes">${['joie', 'rire', 'peur', 'coeur'].map((e) => `<button data-e="${e}" aria-label="${e}">${icone(e)}</button>`).join('')}</div>`;
  const brancherEmotes = () => $$('[data-e]').forEach((b) => { b.onclick = () => { vibre(15); env({ a: 'emote', e: b.dataset.e }); b.classList.remove('saute'); void b.offsetWidth; b.classList.add('saute'); }; });
  const listeCadeaux = (d) => `<div class="sac"><h2>Tes cadeaux</h2>${d.cadeaux.map((c, i) => `<button data-c="${i}">${icone(c.id)}<span><b>${esc(c.nom)}</b>${esc(c.texte)}</span></button>`).join('')}</div>`;
  const brancherCadeaux = (d) => $$('[data-c]').forEach((b) => { b.onclick = () => {
    const c = d.cadeaux[b.dataset.c]; if (!c.cible) { env({ a: 'cadeau', id: c.id }); return; }
    const v = document.createElement('div'); v.className = 'voile'; v.innerHTML = `<h2>${esc(c.nom)}</h2><p>Sur qui ?</p><div class="cibles">${d.cibles.map((x) => `<button data-x="${x.id}" style="--c:${couleurDe(x.avatar)}">${avatar(x.avatar)}${esc(x.nom)}</button>`).join('')}</div><button class="annuler">Annuler</button>`;
    ecran.appendChild(v); $('.annuler', v).onclick = () => v.remove(); $$('[data-x]', v).forEach((y) => { y.onclick = () => { env({ a: 'cadeau', id: c.id, cible: y.dataset.x }); v.remove(); }; });
  }; });

  const E = {
    salon(d) {
      ecran.innerHTML = `<div class="centre salon"><div class="gros-avatar">${avatar(moi ? moi.avatar : 'lutin')}</div><h1>${esc(moi ? moi.nom : '')}</h1><p>${d.chef ? `Tu es le meneur. Au programme : ${esc(d.mode)}.` : 'Tu es dans la partie. Regarde la télé !'}</p>${d.chef ? `<button id="go" class="gros" >${d.nb < 2 ? 'Jouer seul' : 'Lancer la partie'}</button><small>${d.nb < 2 ? 'Trois joueurs du PC joueront avec toi.' : `${d.nb} joueurs`}</small><button id="lutin" class="second">Ajouter un joueur du PC</button>` : ''}${boutonsEmotes()}<button id="partir" class="lien">Changer de prénom ou de personnage</button></div>`;
      brancherEmotes(); if ($('#go')) { $('#go').onclick = () => { reveiller(); env({ a: 'lancer' }); }; $('#lutin').onclick = () => env({ a: 'lutin' }); }
      $('#partir').onclick = () => env({ a: 'quitter' });
    },
    attente(d) { ecran.innerHTML = `<div class="centre"><div class="gros-avatar">${avatar(moi ? moi.avatar : 'lutin')}</div><h1>${esc(d.titre || 'Regarde la télé')}</h1><p>${esc(d.texte || '')}</p></div>${boutonsEmotes()}${moi && moi.chef && d.passable ? '<button class="lien passer">Passer l’explication</button>' : ''}`; brancherEmotes(); const p = $('.passer'); if (p) p.onclick = () => env({ a: 'passer' }); },
    portes(d) {
      ecran.innerHTML = `<h1 class="t">À toi de choisir !</h1><div class="portes">${d.portes.map((p, i) => `<button class="f-${p.famille}" data-i="${i}">${icone(p.type)}<span><b>${esc(p.nom)}</b>${esc(p.accroche)}</span></button>`).join('')}</div>${d.cadeaux.length ? listeCadeaux(d) : ''}`;
      vibre([80, 50, 80]); $$('[data-i]').forEach((b) => { b.onclick = () => { vibre(40); env({ a: 'porte', i: +b.dataset.i }); }; }); brancherCadeaux(d);
    },
    cadeaux(d) { ecran.innerHTML = `<p class="t">${esc(d.capitaine)} choisit une porte. C’est le moment de jouer un cadeau, ou de le garder.</p>${listeCadeaux(d)}`; brancherCadeaux(d); },
    qcm(d) {
      ecran.innerHTML = `<p class="question">${esc(d.q)}</p><div class="reponses ${d.presse ? 'arrive' : ''}">${d.options.map((o, i) => `<button data-i="${i}" style="--t:${TEINTES[i]}" ${d.barre.includes(i) ? 'disabled' : ''}>${forme(i)}<span>${esc(o)}</span></button>`).join('')}</div>`;
      $$('[data-i]').forEach((b) => { b.onclick = () => { $$('[data-i]').forEach((x) => { x.disabled = true; }); b.classList.add('choisi'); vibre(30); env({ a: 'rep', i: +b.dataset.i }); }; });
    },
    buzzer(d) {
      ecran.innerHTML = d.actif ? `<button class="buzzer"><span>Buzz !</span></button>` : '<div class="centre"><h1>Hors jeu</h1><p>Prochaine question dans un instant.</p></div>';
      const b = $('.buzzer'); if (b) b.onpointerdown = (e) => { e.preventDefault(); b.classList.add('bas'); vibre(60); env({ a: 'buzz' }); };
    },
    // Blind test : on écrit le titre ou l'artiste, ou on demande les propositions. Le champ garde le clavier ouvert.
    blind(d, temps) {
      ecran.innerHTML = `${temps ? `<div class="temps"><i style="animation-duration:${temps.total}ms;animation-delay:-${temps.total - temps.reste}ms"></i></div>` : ''}<div class="bt"></div>`;
      const z = $('.bt');
      const cases = (d) => `<div class="bt-cases">${d.parts.map((p) => `<div class="${p.etat}"><small>${esc(p.nom)}</small><b>${p.etat === 'trouve' ? esc(p.texte) : p.etat === 'faux' ? 'raté' : '?'}</b></div>`).join('')}</div>`;
      const rendre = (d) => {
        const champ = $('#mens');
        if (d.fini) { z.innerHTML = `${cases(d)}<div class="centre"><h1>${d.parts.every((p) => p.etat === 'trouve') ? 'Tout trouvé !' : 'C’est noté'}</h1><p>On attend les autres.</p></div>`; return; }
        if (d.aide) {
          z.innerHTML = `${cases(d)}${d.parts.filter((p) => p.etat === 'cherche').map((p) => `<h3>${esc(p.nom)} ?</h3><div class="bt-choix">${p.options.map((o, i) => `<button data-k="${p.k}" data-i="${i}" ${p.barre.includes(i) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`).join('')}`;
          $$('[data-k]', z).forEach((b) => { b.onclick = () => { $$(`[data-k="${b.dataset.k}"]`, z).forEach((x) => { x.disabled = true; }); b.classList.add('choisi'); vibre(30); env({ a: 'rep', k: b.dataset.k, i: +b.dataset.i }); }; }); return;
        }
        if (champ) { $('.bt-cases', z).outerHTML = cases(d); champ.value = ''; champ.placeholder = `${d.parts.find((p) => p.etat === 'cherche').nom}…`; return; }
        z.innerHTML = `${cases(d)}<form><input id="mens" maxlength="80" placeholder="${d.parts.map((p) => esc(p.nom)).join(' ou ').replace(/ ou (.)/, (t, c) => ' ou ' + c.toLowerCase())}…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"><button class="gros">Valider</button></form><p class="petit">Essaie autant de fois que tu veux. Une petite faute passe.</p><button class="bt-aide">Voir les propositions<small>moitié moins de points</small></button>`;
        const i = $('#mens'); $('form', z).onsubmit = (e) => { e.preventDefault(); const v = i.value.trim(); if (v) { env({ a: 'texte', v }); i.select(); } i.focus(); };
        $('.bt .gros').onpointerdown = (e) => e.preventDefault(); // le clavier reste ouvert
        $('.bt-aide').onclick = () => { vibre(30); env({ a: 'aide' }); };
      };
      E.blind.maj = rendre; rendre(d);
    },
    nombre(d) {
      let v = ''; ecran.innerHTML = `<p class="question">${esc(d.q)}</p><div class="afficheur"><b>…</b><span>${esc(d.unite)}</span></div><div class="pave">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'OK'].map((k) => `<button data-k="${k}" class="${k === 'OK' ? 'ok' : ''}">${k}</button>`).join('')}</div>`;
      $$('[data-k]').forEach((b) => { b.onpointerdown = (e) => { e.preventDefault(); const k = b.dataset.k; vibre(12);
        if (k === 'OK') { if (v !== '') env({ a: 'nombre', v: Number(v) }); return; }
        v = k === '⌫' ? v.slice(0, -1) : (v === '0' ? '' : v).slice(0, 9) + k; $('.afficheur b').textContent = v === '' ? '…' : nb(v); }; });
    },
    texte(d) {
      ecran.innerHTML = `<p class="question">${esc(d.q).replace('___', '<u></u>')}</p><input id="mens" maxlength="${d.max}" placeholder="Ton mensonge…" autocomplete="off" enterkeyhint="send"><p class="petit">Écris-le comme si c’était vrai, sans majuscule ni point.</p><button class="gros">Envoyer</button>`;
      const b = $('.gros'), i = $('#mens'); const go = () => { const v = i.value.trim(); if (v) { b.disabled = true; env({ a: 'texte', v }); } }; b.onclick = go; i.onkeydown = (e) => { if (e.key === 'Enter') go(); }; temporaire = () => { b.disabled = false; };
    },
    vote(d) {
      ecran.innerHTML = `<p class="question">${esc(d.q).replace('___', '<u></u>')}</p><div class="votes">${d.options.map((o) => `<button data-i="${o.i}" ${o.moi ? 'disabled' : ''} class="${o.avatar ? 'av' : ''}">${o.avatar ? avatar(o.avatar) : ''}${esc(o.texte)}${o.moi ? '<small>ton mensonge</small>' : ''}</button>`).join('')}</div>`;
      $$('[data-i]').forEach((b) => { b.onclick = () => { vibre(30); env({ a: 'rep', i: +b.dataset.i }); }; });
    },
    mise(d) {
      ecran.innerHTML = `<h1 class="t">${esc(d.theme)}</h1><p class="t">Ta mise, en secret</p><div class="mises">${d.mises.map((m) => `<button data-m="${m.id}"><b>${esc(m.nom)}</b><span class="p">+${m.plus}</span><span class="m">−${m.moins}</span></button>`).join('')}</div>`;
      $$('[data-m]').forEach((b) => { b.onclick = () => { vibre(30); env({ a: 'mise', id: b.dataset.m }); }; });
    },
    carte() {
      ecran.innerHTML = '<div class="carte"></div><div class="zoom"><button data-z="1.7" aria-label="Zoomer">+</button><button data-z="0.6" aria-label="Dézoomer">−</button></div><button class="gros valider" disabled>Touche la carte</button>';
      const v = $('.valider'); const c = CarteTactile($('.carte'), (lat, lon) => { vibre(20); env({ a: 'drapeau', lat, lon }); v.disabled = false; v.textContent = 'Valider ma position'; });
      $$('[data-z]').forEach((b) => { b.onclick = () => c.zoom(+b.dataset.z); }); v.onclick = () => { vibre(40); env({ a: 'valider' }); }; return () => c.detruire();
    },
    resultat(d) { ecran.innerHTML = `<div class="centre resultat ${d.ok ? 'bon' : d.neutre ? '' : 'rate'}"><h1>${esc(d.titre)}</h1><b class="gain">${d.points ? signe(d.points) : d.ok || d.neutre ? '' : '0'}</b><p>${esc(d.texte || '')}</p></div>${boutonsEmotes()}`; brancherEmotes(); if (d.ok) vibre([40, 40, 90]); },
    bilan(d) { ecran.innerHTML = `<div class="centre bilan"><p>Tu es</p><h1 class="rang">${d.rang}<sup>${d.rang === 1 ? 'er' : 'e'}</sup></h1><p><b>${nb(d.score)}</b> points (${signe(d.gain) || '0'})</p>${d.eclat ? '<p class="eclat">Tu gagnes un éclat d’étoile !</p>' : ''}${d.cadeau ? `<div class="recu">${icone(d.cadeau.id)}<span><b>${esc(d.cadeau.nom)}</b>${esc(d.cadeau.texte)}</span></div>` : ''}</div>`; if (d.cadeau || d.eclat) vibre([60, 40, 60]); },
    fin(d) { ecran.innerHTML = `<div class="centre bilan"><p>Tu finis</p><h1 class="rang">${d.rang}<sup>${d.rang === 1 ? 'er' : 'e'}</sup></h1><p><b>${nb(d.score)}</b> points</p>${d.titre ? `<div class="recu">${icone('sport')}<span><b>${esc(d.titre)}</b>Ton titre de la soirée</span></div>` : ''}${moi && moi.chef ? '<button class="gros suite">Continuer</button>' : ''}</div>${boutonsEmotes()}`; brancherEmotes(); if ($('.suite')) $('.suite').onclick = () => env({ a: 'passer' }); },

    // ───── Épreuves de plateau ─────
    rafale(d) {
      ecran.innerHTML = `<div class="abri-m"><button class="mettre" ${d.boule ? '' : 'disabled'}>À l’abri <b>+${d.boule}</b></button><span><b>${nb(d.abri)}</b> à l’abri</span></div><p class="question ${d.flash === 'bon' ? 'flash-ok' : ''}">${esc(d.q)}</p><div class="reponses">${d.options.map((o, i) => `<button data-i="${i}" style="--t:${TEINTES[i]}" ${d.barre.includes(i) ? 'disabled' : ''}>${forme(i)}<span>${esc(o)}</span></button>`).join('')}</div>`;
      if (d.flash) vibre(d.flash === 'bon' ? 25 : [30, 30, 60]);
      $('.mettre').onclick = () => env({ a: 'abri' });
      $$('[data-i]').forEach((b) => { b.onclick = () => { $$('[data-i]').forEach((x) => { x.disabled = true; }); b.classList.add('choisi'); env({ a: 'rep', i: +b.dataset.i }); }; });
    },
    blocs(d) {
      ecran.innerHTML = `<p class="question">${esc(d.consigne)}</p><p class="petit">Bloc solide : ${d.gain} points. Trois blocs sont des pièges.</p><div class="blocs">${d.blocs.map((b) => `<button data-i="${b.i}" ${b.libre ? '' : 'disabled'}>${esc(b.t)}</button>`).join('')}</div>`;
      $$('[data-i]').forEach((b) => { b.onclick = () => { vibre(30); env({ a: 'bloc', i: +b.dataset.i }); }; });
    },
    orateur(d) {
      const mime = d.type === 'mime';
      if (d.phase === 'pret') { ecran.innerHTML = `<div class="centre"><h1>${mime ? 'À toi de mimer !' : 'À toi de parler !'}</h1><p>${mime ? 'Lève-toi. Pas un son, que des gestes.' : 'Fais deviner chaque mot à voix haute, sans dire les mots interdits ni un mot de la même famille.'}</p><p>Cache ton écran, puis touche le prénom de celui qui trouve.</p><button class="gros">Je suis prêt</button></div>`; vibre([80, 50, 80]); $('.gros').onclick = () => { reveiller(); env({ a: 'pret' }); }; return; }
      if (d.flash) vibre(d.flash === 'triche' ? 300 : 40);
      ecran.innerHTML = `${d.flash === 'triche' ? '<p class="alerte-m">Mot interdit, −50 !</p>' : ''}<div class="carte-mot"><h1>${esc(d.mot)}</h1>${d.interdits.length ? `<ul>${d.interdits.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div><p class="petit">${d.solo ? 'Tu joues seul : touche un joueur du PC pour dire qu’il a trouvé.' : 'Qui a trouvé ?'}</p><div class="trouveurs" data-n="${d.joueurs.length}">${d.joueurs.map((j) => `<button data-j="${j.id}" style="--c:${couleurDe(j.avatar)}">${avatar(j.avatar)}<span>${esc(j.nom)}</span></button>`).join('')}</div><button class="second passe">Passer ce mot</button>`;
      $$('[data-j]').forEach((b) => { b.onclick = () => env({ a: 'trouve', id: b.dataset.j }); }); $('.passe').onclick = () => env({ a: 'mot-passe' });
    },
    devineur(d) {
      ecran.innerHTML = `<div class="centre"><h1>Crie ta réponse !</h1><p>${d.type === 'mime' ? `${esc(d.orateur)} mime. Dis tout ce qui te passe par la tête.` : `Écoute ${esc(d.orateur)}. Un mot interdit t’a échappé dans l’oreille ? Dénonce !`}</p>${d.type === 'mime' ? '' : '<button class="denonce">Mot interdit !</button>'}</div>`;
      const b = $('.denonce'); if (b) b.onclick = () => { b.disabled = true; b.textContent = 'Signalé'; vibre(60); env({ a: 'conteste' }); };
    },
    devine(d) {
      ecran.innerHTML = `<p class="question">Que dessine-t-on ?</p><p class="indice-m">${[...d.indice].map((c) => (c === '_' ? '<i></i>' : c === ' ' ? '<s></s>' : esc(c))).join('')}</p><input id="mens" maxlength="30" placeholder="Ta réponse…" autocomplete="off" autocapitalize="off" enterkeyhint="send"><button class="gros">Proposer</button><p class="petit">Tu as droit à autant d’essais que tu veux.</p>`;
      const i = $('#mens'), go = () => { const v = i.value.trim(); if (v) { env({ a: 'texte', v }); i.value = ''; i.focus(); } }; $('.gros').onclick = go; i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    },
    dessin(d) {
      const C = ['#23304a', '#d8402f', '#e89a2e', '#2f9a6f', '#2f74a8', '#fffaf0'], T = [7, 16, 40];
      ecran.innerHTML = `<p class="mot-d">Dessine : <b>${esc(d.mot)}</b></p><div class="papier"><canvas width="1000" height="1000"></canvas></div><div class="palette">${C.map((c, i) => `<button data-c="${i}" class="${i ? '' : 'on'}" style="--c:${c}" aria-label="${i === 5 ? 'Gomme' : 'Couleur ' + (i + 1)}">${i === 5 ? 'Gomme' : ''}</button>`).join('')}</div><div class="palette"><button data-t="0" aria-label="Fin"><i style="--s:7px"></i></button><button data-t="1" class="on" aria-label="Moyen"><i style="--s:14px"></i></button><button data-t="2" aria-label="Large"><i style="--s:26px"></i></button><button class="txt annule">Annuler</button><button class="txt vide">Tout effacer</button></div>`;
      const cv = $('canvas'), x = cv.getContext('2d'); x.lineCap = x.lineJoin = 'round'; let c = 0, t = 1, n = 0, id = null, tampon = [], dernier = 0, der = null, traits = [...(d.traits || [])]; traits.forEach((q) => { n = Math.max(n, q.n); });
      const ligne = (p, q, cc, tt) => { x.strokeStyle = C[cc]; x.lineWidth = T[tt]; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0] + 0.1, q[1]); x.stroke(); };
      const refaire = () => { x.clearRect(0, 0, 1000, 1000); const b = {}; traits.forEach((q) => { let a = b[q.n]; for (let i = 0; i < q.p.length - 1; i += 2) { const p = [q.p[i], q.p[i + 1]]; ligne(a || p, p, q.c, q.e); a = p; } b[q.n] = a; }); };
      refaire();
      const pousser = (force) => { const m = performance.now(); if (!tampon.length || (!force && m - dernier < 45)) return; dernier = m; const q = { n, c, e: t, p: tampon.splice(0, 78) }; traits.push(q); env({ a: 'trait', ...q }); if (tampon.length) pousser(true); };
      const pt = (e) => { const r = cv.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1000)].map((v) => Math.max(0, Math.min(1000, v))); };
      cv.onpointerdown = (e) => { e.preventDefault(); if (id != null) return; id = e.pointerId; try { cv.setPointerCapture(id); } catch {} n++; der = pt(e); tampon.push(...der); ligne(der, der, c, t); pousser(true); };
      cv.onpointermove = (e) => { if (e.pointerId !== id) return; for (const k of e.getCoalescedEvents ? e.getCoalescedEvents() : [e]) { const p = pt(k); if (Math.hypot(p[0] - der[0], p[1] - der[1]) < 5) continue; ligne(der, p, c, t); der = p; tampon.push(...p); } pousser(); };
      cv.onpointerup = cv.onpointercancel = (e) => { if (e.pointerId !== id) return; id = null; pousser(true); };
      const relance = setInterval(() => pousser(true), 90);
      $$('[data-c]').forEach((b) => { b.onclick = () => { c = +b.dataset.c; $$('[data-c]').forEach((y) => y.classList.toggle('on', y === b)); }; });
      $$('[data-t]').forEach((b) => { b.onclick = () => { t = +b.dataset.t; $$('[data-t]').forEach((y) => y.classList.toggle('on', y === b)); }; });
      $('.annule').onclick = () => { const z = traits.at(-1); if (!z) return; traits = traits.filter((q) => q.n !== z.n); refaire(); env({ a: 'gomme' }); };
      $('.vide').onclick = () => { traits = []; refaire(); env({ a: 'gomme', tout: true }); };
      return () => clearInterval(relance);
    },

    // ───── Mini-jeux ─────
    maintenir() {
      ecran.innerHTML = '<div class="tenir"><span>Maintiens<br>pour avancer</span></div>'; const z = $('.tenir'); let t = false;
      const pose = (v) => (e) => { if (e) e.preventDefault(); if (t === v) return; t = v; z.classList.toggle('on', v); env({ a: 'tient', v }); if (v) vibre(15); };
      z.onpointerdown = pose(true); z.onpointerup = z.onpointercancel = z.onpointerleave = pose(false); const f = pose(false); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f);
    },
    joystick(d) {
      ecran.innerHTML = `<div class="vies">${'<i></i>'.repeat(d.vies)}</div><div class="zones"><div class="joy"><div class="base"><i></i></div><span>Bouger</span></div><button class="tir">${icone('neige')}<span>Tirer</span></button></div>`;
      const z = $('.joy'), b = $('.base'), p = $('i', b); let id = null, cx, cy, dernier = 0, vx = 0, vy = 0;
      const env2 = (force) => { const n = performance.now(); if (!force && n - dernier < 35) return; dernier = n; env({ a: 'joy', x: +vx.toFixed(2), y: +vy.toFixed(2) }); };
      z.onpointerdown = (e) => { e.preventDefault(); if (id != null) return; id = e.pointerId; z.setPointerCapture(id); const r = z.getBoundingClientRect(); cx = e.clientX; cy = e.clientY; b.style.left = cx - r.left + 'px'; b.style.top = cy - r.top + 'px'; };
      z.onpointermove = (e) => { if (e.pointerId !== id) return; const dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy), m = Math.min(1, 55 / (l || 1)); p.style.transform = `translate(${dx * m}px,${dy * m}px)`; vx = (dx * m) / 55; vy = (dy * m) / 55; env2(); };
      const lache = (e) => { if (e.pointerId !== id) return; id = null; vx = vy = 0; p.style.transform = ''; env2(true); }; z.onpointerup = z.onpointercancel = lache;
      const relance = setInterval(() => { if (id != null) env2(); }, 60);
      const t = $('.tir'); let auto; const tirer = () => { env({ a: 'tir' }); vibre(12); }; t.onpointerdown = (e) => { e.preventDefault(); t.classList.add('on'); tirer(); clearInterval(auto); auto = setInterval(tirer, 580); }; t.onpointerup = t.onpointercancel = t.onpointerleave = () => { t.classList.remove('on'); clearInterval(auto); };
      return () => { clearInterval(relance); clearInterval(auto); };
    },
    pile(d) { ecran.innerHTML = `<p class="t">Objectif : <b>${d.cible} secondes</b></p><button class="buzzer stop"><span>Stop</span></button>`; const b = $('.stop'); b.onpointerdown = (e) => { e.preventDefault(); b.classList.add('bas'); vibre(60); env({ a: 'stop' }); }; },
    simon(d) {
      let n = 0; ecran.innerHTML = `<p class="t">Reproduis les <b>${d.n}</b> lumières</p><div class="points">${'<i></i>'.repeat(d.n)}</div><div class="simon">${[0, 1, 2, 3].map((i) => `<button data-i="${i}" style="--t:${TEINTES[i]}" aria-label="${FORMES[i]}">${forme(i)}</button>`).join('')}</div>`;
      $$('[data-i]').forEach((b) => { b.onpointerdown = (e) => { e.preventDefault(); vibre(20); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); env({ a: 'boule', i: +b.dataset.i }); const p = $$('.points i')[n++]; if (p) p.className = 'on'; }; });
    },
    curseur(d) {
      ecran.innerHTML = `<div class="glisse"><div class="moi-t" style="left:calc(54px + ${d.x} * (100% - 108px))">${avatar(moi ? moi.avatar : 'lutin')}</div><span>Glisse ton doigt</span></div>`; const z = $('.glisse'), t = $('.moi-t'); let dernier = 0, x = d.x;
      const bouge = (e) => { if (e.type === 'pointermove' && e.pointerType === 'mouse' && !e.buttons) return; e.preventDefault(); const r = z.getBoundingClientRect(); x = Math.max(0, Math.min(1, (e.clientX - r.left - 54) / (r.width - 108))); t.style.left = `calc(54px + ${x} * (100% - 108px))`; const n = performance.now(); if (n - dernier > 30) { dernier = n; env({ a: 'pos', x: +x.toFixed(3) }); } };
      z.onpointerdown = (e) => { z.setPointerCapture(e.pointerId); bouge(e); }; z.onpointermove = bouge; const r = setInterval(() => env({ a: 'pos', x: +x.toFixed(3) }), 250); return () => clearInterval(r);
    },
  };
  // ───── Jeux de cartes ─────
  // Rappels de tour : une vibration quand c'est à moi, une seule fois.
  let monTour = false; const tourDe = (o) => { if (o && !monTour) vibre([60, 50, 60]); monTour = o; };
  function huit(d) {
    tourDe(d.aMoi); $('.voile', ecran)?.remove(); const defile = $('.main-h')?.scrollTop || 0;
    ecran.innerHTML = `<div class="tapis" style="--k:${TEINTES[d.couleur]}">${carteHuit(d.dessus)}<div><h2>${d.aMoi ? 'À toi !' : `Tour de ${esc(d.tireur)}`}</h2><p class="coul">${forme(d.couleur)} ${FORMES[d.couleur]}</p></div></div>
      <div class="actions">${d.contre ? `<button class="contre">Contrer ${esc(d.contre)} !</button>` : ''}${d.annoncer ? '<button class="une">Dernière carte !</button>' : ''}</div>
      <div class="main-h">${d.main.map((c) => `<button data-id="${c.id}" data-j="${c.c == null ? 1 : ''}" ${c.ok ? '' : 'disabled'} class="${c.ok ? 'ok' : ''}">${carteHuit(c)}</button>`).join('')}</div>
      ${d.aMoi ? `<button class="gros pioche">${d.tiree ? 'Garder la carte' : 'Piocher'}</button>` : ''}`;
    $('.main-h').scrollTop = defile;
    $$('[data-id]').forEach((b) => { b.onclick = () => {
      const id = +b.dataset.id; if (!b.dataset.j) { vibre(25); env({ a: 'carte', id }); return; }
      const v = document.createElement('div'); v.className = 'voile'; v.innerHTML = `<h2>Quelle couleur ?</h2><div class="simon">${[0, 1, 2, 3].map((i) => `<button data-k="${i}" style="--t:${TEINTES[i]}" aria-label="${FORMES[i]}">${forme(i)}</button>`).join('')}</div><button class="annuler">Annuler</button>`; ecran.appendChild(v);
      $('.annuler', v).onclick = () => v.remove(); $$('[data-k]', v).forEach((k) => { k.onclick = () => { env({ a: 'carte', id, c: +k.dataset.k }); v.remove(); }; });
    }; });
    const p = $('.pioche'); if (p) p.onclick = () => { vibre(15); env({ a: d.tiree ? 'garder' : 'pioche' }); };
    const u = $('.une'); if (u) u.onclick = () => { vibre(50); env({ a: 'annonce' }); }; const c = $('.contre'); if (c) c.onclick = () => { vibre(50); env({ a: 'contre' }); };
  }
  huit.maj = huit; E.huit = huit;
  function douze(d) {
    tourDe(d.aMoi); const retourne = d.source === 'retourne', choisir = d.depart > 0 || retourne || d.tenue != null;
    const aide = d.depart ? `Retourne ${d.depart} carte${d.depart > 1 ? 's' : ''}` : !d.joueur ? 'On attend les autres' : !d.aMoi ? `Tour de ${esc(d.joueur)}` : retourne ? 'Retourne une carte cachée' : d.tenue != null ? 'Touche la carte à remplacer' : 'Pioche ou prends la défausse';
    ecran.innerHTML = `<h2 class="t">${aide}</h2>${d.dernier ? '<p class="t der">Dernier tour !</p>' : ''}<div class="pioches">${d.tenue != null ? `<div>${carteDouze(d.tenue)}<small>En main</small></div>${d.source === 'pioche' ? '<button class="second jeter">Jeter et retourner une carte</button>' : ''}` : `<button data-s="pioche" ${d.aMoi && !retourne ? '' : 'disabled'}>${carteDouze(null)}<small>Pioche</small></button><button data-s="defausse" ${d.aMoi && !retourne ? '' : 'disabled'}>${carteDouze(d.dessus)}<small>Défausse</small></button>`}</div>
      <div class="ma-grille">${d.grille.map((v, i) => `<button data-i="${i}" ${v !== 'x' && choisir && (d.tenue != null || v == null) ? 'class="ok"' : 'disabled'}>${carteDouze(v)}</button>`).join('')}</div><p class="t">Total visible : <b>${d.total}</b></p>`;
    $$('[data-s]').forEach((b) => { b.onclick = () => { vibre(20); env({ a: 'prendre', s: b.dataset.s }); }; }); $$('[data-i]').forEach((b) => { b.onclick = () => { vibre(20); env({ a: 'case', i: +b.dataset.i }); }; }); const j = $('.jeter'); if (j) j.onclick = () => { vibre(20); env({ a: 'jeter' }); };
  }
  douze.maj = douze; E.douze = douze;

  window.Manette = { $, $$, E, ecran, env, vibre, toast, memoire, armer, moi: () => moi };

  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  connecter();
})();
