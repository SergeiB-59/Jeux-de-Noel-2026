// « Meurtre à minuit » sur le téléphone : choix et retouche du personnage, actions, carnet et secret.
(() => {
  const { $, $$, E, ecran, env, vibre, toast, memoire, armer } = window.Manette;
  const F = Figurines;

  // ───── Personnage ─────
  const RUBRIQUES = [['tete', 'Tête'], ['tenue', 'Tenue'], ['coiffure', 'Cheveux'], ['chapeau', 'Chapeau'], ['accessoire', 'Accessoire'], ['visage', 'Visage']];
  let P = null, look = null, rubrique = 'tete', nomP = '', envoi = 0;
  function casting(d) {
    P = d;
    if (!d.moi) {
      look = null;
      ecran.innerHTML = `<div class="eq-choix"><h1 class="t">Qui seras-tu ?</h1><p class="t">${esc(d.titre)}</p><div class="eq-troupe">${d.persos.map((x, i) => `<button data-i="${i}" style="--t:${x.teinte}" ${x.libre ? '' : 'disabled'}>${figurine(x.look)}<span><b>${esc(x.nom)}</b>${x.libre ? esc(x.metier) : 'déjà pris'}</span></button>`).join('')}</div></div>`;
      $$('[data-i]').forEach((b) => { b.onclick = () => { vibre(30); env({ a: 'enq-perso', i: +b.dataset.i }); }; });
      return;
    }
    if (d.moi.pret) {
      look = null;
      ecran.innerHTML = `<div class="centre">${figurine(d.moi.look, 'eq-grand')}<h1>${esc(d.moi.nom)}</h1><p>Tu es prêt. On attend les autres.</p><button class="second">Modifier encore</button></div>`;
      $('.second').onclick = () => env({ a: 'enq-pret', v: false }); return;
    }
    if (!look || look._p !== d.moi.perso) { look = { ...d.moi.look, _p: d.moi.perso }; nomP = d.moi.nom; rubrique = 'tete'; editeur(); } else if (look.tete !== d.moi.look.tete) { look.tete = d.moi.look.tete; editeur(); }
  }
  casting.maj = casting; casting.photos = () => { if (P) { if (look) { rendreApercu(); rendreOptions(); } else casting(P); } };
  const pousser = () => { clearTimeout(envoi); envoi = setTimeout(() => { const { _p, ...l } = look; env({ a: 'enq-look', look: l, nom: nomP }); }, 120); };
  const rendreApercu = () => { const a = $('.eq-apercu'); if (a) a.innerHTML = figurine(look); };
  function editeur() {
    const x = P.persos[P.moi.perso];
    ecran.innerHTML = `<div class="eq-atelier" style="--t:${x.teinte}"><div class="eq-haut"><div class="eq-apercu"></div><div><label>Son nom<input id="eq-nom" maxlength="24" autocomplete="off" enterkeyhint="done" value="${esc(nomP)}"></label><p>${esc(x.metier)}</p><button class="lien">Changer de personnage</button></div></div>
      <div class="eq-rub">${RUBRIQUES.map(([k, n]) => `<button data-r="${k}">${n}</button>`).join('')}</div><div class="eq-options"></div><button class="gros">C’est moi !</button></div>`;
    $('#eq-nom').oninput = (e) => { nomP = e.target.value; pousser(); }; $('#eq-nom').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };
    $('.lien').onclick = () => { look = null; env({ a: 'enq-changer' }); };
    $('.gros').onclick = () => { clearTimeout(envoi); const { _p, ...l } = look; env({ a: 'enq-look', look: l, nom: nomP }); vibre(50); env({ a: 'enq-pret' }); };
    $$('[data-r]').forEach((b) => { b.onclick = () => { rubrique = b.dataset.r; rendreOptions(); $('.eq-options').scrollTop = 0; }; });
    rendreApercu(); rendreOptions();
  }
  const mettre = (c) => { Object.assign(look, c); vibre(12); rendreApercu(); rendreOptions(); pousser(); };
  const pastilles = (titre, cle, l) => `<div class="eq-coul"><span>${titre}</span>${l.map((c, i) => `<button data-c="${cle}" data-v="${i}" class="${look[cle] === i ? 'on' : ''}" style="--c:${c}" aria-label="${titre} ${i + 1}"></button>`).join('')}</div>`;
  function rendreOptions() {
    const o = $('.eq-options'); if (!o) return; const pos = o.scrollTop;
    $$('[data-r]').forEach((b) => b.classList.toggle('on', b.dataset.r === rubrique));
    if (rubrique === 'tete') {
      const sources = [...new Set([look.tete, P.photo, ...P.images].filter(Boolean))];
      o.innerHTML = `<div class="eq-vign"><button data-photo>${icone('photo')}<b>${look.tete ? 'Une autre photo' : 'Mettre ma tête'}</b></button><button data-tete="" class="${look.tete ? '' : 'on'}">${figurine({ ...look, tete: null })}<b>Dessinée</b></button>${sources.map((s) => `<button data-tete="${s}" class="${look.tete === s ? 'on' : ''}">${figurine({ ...look, tete: s })}<b>Photo</b></button>`).join('')}</div>${look.tete ? '<p class="petit">Avec une photo, les lunettes et le chapeau se posent par-dessus.</p>' : ''}${pastilles('Peau', 'peau', F.PEAUX)}`;
      $('[data-photo]', o).onclick = () => choisirPhoto((photo) => { const { _p, ...l } = look; env({ a: 'enq-look', look: l, nom: nomP, photo }); }, toast);
      $$('[data-tete]', o).forEach((b) => { b.onclick = () => mettre({ tete: b.dataset.tete || null }); });
    } else {
      o.innerHTML = (rubrique === 'tenue' ? pastilles('Couleur', 'couleur', F.COULEURS) : rubrique === 'coiffure' || rubrique === 'accessoire' ? pastilles('Cheveux', 'cheveux', F.CHEVEUX) : '') + (look.tete && ['coiffure', 'visage'].includes(rubrique) ? '<p class="petit">Ta photo remplace la tête dessinée.</p>' : '')
        + `<div class="eq-vign">${Object.entries(F.OPTIONS[rubrique]).map(([k, n]) => `<button data-o="${k}" class="${look[rubrique] === k ? 'on' : ''}">${figurine({ ...look, [rubrique]: k })}<b>${n}</b></button>`).join('')}</div>`;
      $$('[data-o]', o).forEach((b) => { b.onclick = () => mettre({ [rubrique]: b.dataset.o }); });
    }
    $$('[data-c]', o).forEach((b) => { b.onclick = () => mettre({ [b.dataset.c]: +b.dataset.v }); });
    o.scrollTop = pos;
  }
  E.casting = casting;

  // ───── Enquête ─────
  let d = null, onglet = 'jouer', cleAction = '', sous = null, temps0 = null, avisVu = 0, devoile = false, cache = 0, coupe = '';
  const S = (i) => d.e.sieges[i], A = () => d.e.affaire;
  const nom = (c) => (c[0] === 's' ? S(+c[1]).nom : c[0] === 'a' ? A().armes[+c[1]].nom : A().pieces[+c[1]].nom);
  const carte = (c, cls) => carteEnquete(d.e, c, cls);
  const rond = (i) => medaillon(S(i).look, S(i).teinte);
  // Ce que ce joueur sait déjà d'une carte : { m: marque, t: pourquoi }.
  function savoir(c) {
    if (d.main.some((x) => x.t + x.i === c)) return { m: 'x', t: 'ta carte', sur: true };
    if (d.ecartees.some((x) => x.t + x.i === c)) return { m: 'x', t: 'innocenté par tous', sur: true };
    if (c === 's' + d.moi) return d.secret.role ? { m: '!', t: 'toi', sur: true } : { m: 'x', t: 'toi', sur: true };
    if (c[0] === 's' && S(+c[1]).demasque) return { m: '!', t: 'démasqué', sur: true };
    const v = d.vues.find(([x]) => x === c); if (v) return { m: 'x', t: `chez ${S(v[1]).nom}`, sur: true };
    return { m: d.marques[c] || '', t: '' };
  }
  const coche = (m) => `<i class="mq m-${m === 'x' ? 'x' : m === '!' ? 'c' : m === '?' ? 'q' : '0'}">${m === 'x' ? '✕' : m}</i>`;

  function enquete(n, temps) {
    d = n; document.body.classList.add('en-enquete');
    const a = d.action, cle = a ? a.type + d.manche + (a.de ?? '') + (a.cartes ? a.cartes.map((c) => c.t + c.i).join() : '') : '';
    if (cle !== cleAction) { cleAction = cle; sous = {}; temps0 = null; if (a) { onglet = 'jouer'; armer(300); vibre(a.type === 'refuter' ? 60 : [70, 50, 70]); } }
    if (a && temps) temps0 = { fin: performance.now() + temps.reste, total: Math.max(temps.total, temps.reste) };
    rendre();
  }
  function rendre() {
    const bouge = $('.eq-corps'), pos = bouge && bouge.dataset.o === onglet ? bouge.scrollTop : 0;
    const reste = d.action && temps0 ? temps0.fin - performance.now() : 0;
    ecran.innerHTML = `${reste > 0 ? `<div class="temps"><i style="animation-duration:${temps0.total}ms;animation-delay:-${temps0.total - reste}ms"></i></div>` : ''}<div class="eq-corps" data-o="${onglet}"></div>
      ${d.action && d.action.type === 'secret' ? '' : `<nav class="eq-nav">${[['jouer', 'Jouer', 'buzzer'], ['carnet', 'Carnet', 'livres'], ['secret', 'Mes cartes', 'cartes']].map(([k, t, i]) => `<button data-t="${k}" class="${onglet === k ? 'on' : ''} ${k === 'jouer' && d.action && onglet !== 'jouer' ? 'appel' : ''}">${icone(i)}${t}</button>`).join('')}</nav>`}`;
    $$('[data-t]').forEach((b) => { b.onclick = () => { onglet = b.dataset.t; devoile = false; rendre(); }; });
    const z = $('.eq-corps'); ({ jouer, carnet, secret })[onglet](z); z.scrollTop = pos;
    if (d.avis && d.avis.n > avisVu && !(d.action && d.action.type === 'secret')) avis(d.avis);
  }
  function avis(v) {
    if (!$('#eq-avis')) { vibre([40, 40, 90]); }
    const f = document.createElement('div'); f.id = 'eq-avis'; f.className = 'voile'; f.innerHTML = `<h2>${esc(v.titre)}</h2><div class="eq-cartes" data-n="${v.cartes.length}">${v.cartes.map((c) => carte(c)).join('')}</div><p>${esc(v.texte)}</p><button class="gros">Compris</button><small>C’est noté dans ton carnet.</small>`;
    ecran.appendChild(f); $('.gros', f).onclick = () => { avisVu = v.n; f.remove(); env({ a: 'enq-vu', n: v.n }); };
  }
  const envoyer = (m) => { vibre(35); env({ ...m, a: 'enq-rep' }); };

  // Grilles de choix : suspects, armes, pièces. « garde » filtre ce qui est permis.
  const choix = (t, cle, garde = () => true) => {
    const l = t === 's' ? d.e.sieges.map((s) => s.i) : t === 'a' ? A().armes.map((_, i) => i) : A().pieces.map((_, i) => i);
    return `<div class="eq-grille g-${t}">${l.filter(garde).map((i) => { const k = savoir(t + i); return `<button data-k="${cle}" data-v="${i}" class="${sous[cle] === i ? 'on' : ''} ${k.m === 'x' ? 'hors' : ''}">${t === 's' ? rond(i) : t === 'a' ? arme(A().armes[i].id) : icone(A().pieces[i].icone)}<span>${esc(nom(t + i))}</span>${k.m ? coche(k.m) : ''}</button>`; }).join('')}</div>`;
  };
  const brancherChoix = (z) => $$('[data-k]', z).forEach((b) => { b.onclick = () => { sous[b.dataset.k] = +b.dataset.v; vibre(12); rendre(); }; });
  const libre = (i) => !S(i).demasque;

  function jouer(z) {
    const a = d.action;
    if (!a) return attendre(z);
    if (a.type === 'secret') return decouvrir(z);
    if (a.type === 'aller') {
      const pas = a.de === 0 ? '' : `Tu peux traverser ${a.de} porte${a.de > 1 ? 's' : ''}.`;
      z.innerHTML = `<h1 class="t">Où vas-tu ?</h1><p class="t">${a.passe ? 'Ton passe-partout ouvre toutes les pièces.' : `${pas} Les lettres sont des raccourcis.`}</p><div class="eq-plan">${plan(A(), { petit: true })}</div><div class="eq-lieux">${a.possibles.map((i) => `<button data-k="i" data-v="${i}" class="${sous.i === i ? 'on' : ''}">${esc(A().pieces[i].nom)}${i === a.ici ? ' <small>(tu y es)</small>' : ''}${savoir('l' + i).m ? coche(savoir('l' + i).m) : ''}</button>`).join('')}</div><button class="gros" ${sous.i == null ? 'disabled' : ''}>${sous.i == null ? 'Choisis une pièce' : 'Y aller'}</button>`;
      $$('.piece', z).forEach((p) => { const i = +p.dataset.p, ok = a.possibles.includes(i); p.classList.toggle('loin', !ok); p.classList.toggle('ici', i === a.ici); p.classList.toggle('on', i === sous.i); if (ok) p.onclick = () => { sous.i = i; vibre(12); rendre(); }; });
      brancherChoix(z); $('.gros', z).onclick = () => envoyer({ i: sous.i }); return;
    }
    if (a.type === 'agir') return agir(z, a);
    if (a.type === 'refuter') {
      const t = a.tient.length, loupe = a.loupe && t;
      z.innerHTML = `<p class="t">${esc(S(a.de).nom)} demande :</p><div class="eq-cartes petites" data-n="${a.cartes.length}">${a.cartes.map((c) => carte(c)).join('')}</div>
        <h1 class="t">${loupe ? 'Sa loupe voit tout' : t ? 'Quelle carte lui montrer ?' : 'Tu n’as aucune de ces cartes'}</h1>
        ${t && !loupe ? `<div class="eq-lieux">${a.tient.map((c) => `<button data-m="${c.t}${c.i}" class="${sous.c === c.t + c.i ? 'on' : ''}">${esc(nom(c.t + c.i))}</button>`).join('')}${a.mentir ? `<button data-m="mentir" class="${sous.c === 'mentir' ? 'on' : ''}">Mentir : « je n’ai rien » <small>(une seule fois)</small></button>` : ''}</div>` : ''}
        <button class="gros" ${t && !loupe && !sous.c ? 'disabled' : ''}>${loupe ? 'Montrer mes cartes' : t ? 'Répondre' : 'Répondre « je n’ai rien »'}</button><p class="petit">Seul ${esc(S(a.de).nom)} verra ta carte.</p>`;
      $$('[data-m]', z).forEach((b) => { b.onclick = () => { sous.c = b.dataset.m; rendre(); }; });
      $('.gros', z).onclick = () => envoyer(!t || loupe ? { rien: true } : sous.c === 'mentir' ? { mentir: true } : { c: sous.c }); return;
    }
    if (a.type === 'voter' || a.type === 'intimider') {
      const v = a.type === 'voter';
      z.innerHTML = `<h1 class="t">${v ? 'Qui te paraît louche ?' : 'Qui veux-tu intimider ?'}</h1><p class="t">${v ? 'Vote secret. Le plus suspect montrera une carte à tous.' : 'Cette personne ne pourra pas bouger à son prochain tour.'}</p>${choix('s', 's', (i) => a.cibles.includes(i))}<button class="gros" ${sous.s == null ? 'disabled' : ''}>${v ? 'Voter' : 'Intimider'}</button>`;
      brancherChoix(z); $('.gros', z).onclick = () => envoyer({ s: sous.s }); return;
    }
    if (a.type === 'verdict') return formulaire(z, { titre: 'Ton dernier verdict', texte: d.phase === 1 ? 'En secret. Chaque bonne réponse rapporte des points.' : 'En secret. Qui est l’autre coupable ?', accuse: true, bouton: 'Sceller mon verdict', envoi: (x) => envoyer(x) });
  }
  function agir(z, a) {
    const P = A().pieces[a.piece];
    if (sous.faire === 'interroger') return formulaire(z, { titre: 'Ta question', texte: d.phase === 1 ? `Tout se passe ${P.dans}. Ceux qui ont une de ces cartes t’en montrent une.` : 'Choisis deux personnes. Ceux qui ont leur alibi te le montrent.', bouton: 'Poser la question', retour: true, envoi: (x) => envoyer({ type: 'interroger', ...x }) });
    if (sous.faire === 'accuser') return formulaire(z, { titre: 'J’accuse !', texte: d.phase === 1 ? 'Il faut les trois bonnes réponses. Si tu te trompes, tu perds 150 points et tu ne pourras plus accuser.' : 'Qui est l’autre coupable ? Une erreur coûte 150 points et te prive d’accusation.', bouton: 'Accuser devant tous', accuse: true, retour: true, envoi: (x) => envoyer({ type: 'accuser', ...x }) });
    z.innerHTML = `<h1 class="t">Tu es ${esc(P.dans)}</h1><div class="eq-actions">
      <button data-f="interroger">${icone('mots')}<span><b>Interroger la table</b>${d.phase === 1 ? 'Un suspect et une arme, dans cette pièce' : 'Qui a l’alibi de l’un ou de l’autre ?'}</span></button>
      <button data-f="fouiller" ${a.fouille ? '' : 'disabled'}>${icone('loupe')}<span><b>Fouiller la pièce</b>${a.fouille ? 'Une preuve ou un objet utile' : 'Cette pièce a déjà été fouillée'}</span></button>
      <button data-f="accuser" class="rouge" ${d.discredite ? 'disabled' : ''}>${icone('tribunal')}<span><b>Accuser</b>${d.discredite ? 'Tu t’es déjà trompé' : 'Quand tu es sûr de toi'}</span></button></div><button class="lien" data-f="passer">Ne rien faire</button>`;
    $$('[data-f]', z).forEach((b) => { b.onclick = () => { const f = b.dataset.f; if (f === 'fouiller' || f === 'passer') return envoyer({ type: f }); sous.faire = f; $('.eq-corps').scrollTop = 0; rendre(); }; });
  }
  function formulaire(z, o) {
    const deux = d.phase === 2, garde = o.accuse ? (i) => libre(i) && i !== d.moi : libre;
    const pret = deux ? sous.s != null && (o.accuse || (sous.s2 != null && sous.s2 !== sous.s)) : sous.s != null && sous.arme != null && (!o.accuse || sous.l != null);
    z.innerHTML = `<h1 class="t">${o.titre}</h1><p class="t">${esc(o.texte)}</p><h3>${deux && !o.accuse ? 'Première personne' : 'Qui ?'}</h3>${choix('s', 's', garde)}${deux && !o.accuse ? `<h3>Deuxième personne</h3>${choix('s', 's2', (i) => libre(i) && i !== sous.s)}` : ''}${deux ? '' : `<h3>Avec quelle arme ?</h3>${choix('a', 'arme')}`}${!deux && o.accuse ? `<h3>Dans quelle pièce ?</h3>${choix('l', 'l')}` : ''}<button class="gros" ${pret ? '' : 'disabled'}>${o.bouton}</button>${o.retour ? '<button class="lien">Revenir</button>' : ''}`;
    brancherChoix(z); $('.gros', z).onclick = () => o.envoi({ s: sous.s, s2: sous.s2, arme: sous.arme, l: sous.l }); const r = $('.lien', z); if (r) r.onclick = () => { sous = {}; rendre(); };
  }
  function attendre(z) {
    const t = d.tour != null ? S(d.tour) : null, l = d.notes.filter((n) => !n.prive).slice(-3).reverse();
    z.innerHTML = `<div class="eq-tour">${t ? `${rond(t.i)}<div><p>${t.i === d.moi ? 'C’est ton tour' : 'Au tour de'}</p><h1>${esc(t.nom)}</h1></div>` : '<div><h1>Regarde la télé</h1></div>'}</div>
      ${l.length ? `<h3>Ce qu’on vient d’apprendre</h3><ul class="eq-journal">${l.map(ligne).join('')}</ul>` : ''}
      ${d.pouvoirs.anonyme ? '<button class="second eq-mot">Écrire un mot anonyme</button><p class="petit">Il s’affichera sur la télé. Personne ne saura qu’il vient de toi. Une seule fois.</p>' : ''}`;
    const b = $('.eq-mot', z); if (b) b.onclick = ecrire;
  }
  function ecrire() {
    const v = document.createElement('div'); v.className = 'voile eq-ecrire'; const s = d.e.sieges.filter((x) => x.i !== d.moi && !x.demasque), h = s[Math.floor(Math.random() * s.length)], p = A().pieces[Math.floor(Math.random() * 9)];
    v.innerHTML = `<h2>Mot anonyme</h2><textarea id="mens" maxlength="90" rows="3" placeholder="J’ai tout vu…"></textarea><div class="eq-lieux">${[`${h.nom} ment depuis le début.`, `Allez voir ${p.dans}.`, 'Le coupable me regarde en ce moment.'].map((x) => `<button>${esc(x)}</button>`).join('')}</div><button class="gros">L’afficher sur la télé</button><button class="annuler">Annuler</button>`;
    document.body.appendChild(v); const t = $('textarea', v); $$('.eq-lieux button', v).forEach((b) => { b.onclick = () => { t.value = b.textContent; }; });
    $('.annuler', v).onclick = () => v.remove(); $('.gros', v).onclick = () => { if (t.value.trim()) { env({ a: 'enq-anonyme', texte: t.value.trim() }); vibre(40); toast('Ton mot s’affichera avant le prochain tour.'); } v.remove(); };
  }
  const ligne = (n) => `<li class="${n.prive ? 'prive' : ''}"><small>${Math.floor(n.h / 60) % 24}h${String(n.h % 60).padStart(2, '0')}${n.prive ? ', rien que pour toi' : ''}</small>${n.titre ? `<b>${esc(n.titre)}</b> ` : ''}${esc(n.texte)}${n.prive || !n.cartes.length || n.cartes.length > 4 || /^(Premières|Un témoin|Le rapport|Une photo)/.test(n.texte) ? (n.prive ? '' : `<em>${n.cartes.map((c) => esc(nom(c.t + c.i))).join(', ')}</em>`) : ''}</li>`;
  function carnet(z) {
    const bloc = (titre, t, n) => `<h3>${titre}</h3><div class="eq-liste">${Array.from({ length: n }, (_, i) => { const k = savoir(t + i); return `<button data-c="${t}${i}" ${k.sur ? 'disabled' : ''} class="${k.m === 'x' ? 'hors' : k.m === '!' ? 'cible' : ''}">${t === 's' ? rond(i) : t === 'a' ? arme(A().armes[i].id) : icone(A().pieces[i].icone)}<span>${esc(nom(t + i))}${k.t ? `<small>${esc(k.t)}</small>` : ''}</span>${coche(k.m)}</button>`; }).join('')}</div>`;
    z.innerHTML = `<p class="petit">Le carnet barre tout seul ce que tu as vu. Touche une ligne pour ajouter ta marque : ✕, ? ou !</p>${bloc('Suspects', 's', d.e.sieges.length)}${bloc('Armes', 'a', 6)}${bloc('Pièces', 'l', 9)}<h3>Journal</h3><ul class="eq-journal">${[...d.notes].reverse().map(ligne).join('')}</ul>`;
    $$('[data-c]', z).forEach((b) => { b.onclick = () => { const c = b.dataset.c, v = { '': 'x', x: '?', '?': '!', '!': '' }[d.marques[c] || '']; if (v) d.marques[c] = v; else delete d.marques[c]; vibre(12); env({ a: 'enq-marque', c, v }); rendre(); }; });
  }
  const roleHtml = () => {
    const s = d.secret;
    if (!s.role) return '<h2>Tu es innocent</h2><p>Trouve qui a frappé, avec quelle arme et dans quelle pièce, avant minuit.</p>';
    if (s.demasque) return '<h2>Tu es démasqué</h2><p>À chaque tour, tu peux encore ralentir quelqu’un.</p>';
    return `<h2>Tu es coupable</h2><p>${s.role === 'coupable' ? `Tu as frappé avec ${esc(A().armes[s.arme].avec)}, ${esc(A().pieces[s.piece].dans)}. ` : 'Tu as aidé, sans savoir qui, ni comment. '}${s.allie ? 'Quelqu’un à cette table est ton allié. Tu ne sais pas qui, et lui non plus.' : 'Tu es seul sur ce coup.'} Reste caché jusqu’à minuit.</p>`;
  };
  // Premier secret : il faut garder le doigt appuyé, pour que le voisin ne lise rien.
  function decouvrir(z) {
    z.innerHTML = `<div class="centre eq-secret">${rond(d.moi)}<h1>${esc(S(d.moi).nom)}</h1><button class="eq-sceau"><span class="ferme">${icone('defendu')}<b>Garde le doigt appuyé</b>Cache ton écran aux autres</span><span class="lu">${roleHtml()}</span></button><button class="gros" ${sous.lu ? '' : 'disabled'}>J’ai compris</button></div>`;
    const b = $('.eq-sceau', z), g = $('.gros', z), ouvrir = (v) => (e) => { e.preventDefault(); b.classList.toggle('ouvert', v); if (v) { vibre(20); sous.lu = true; } else if (sous.lu) g.disabled = false; };
    b.onpointerdown = ouvrir(true); b.onpointerup = b.onpointercancel = b.onpointerleave = ouvrir(false); g.onclick = () => envoyer({ ok: true });
  }
  function secret(z) {
    const O = { loupe: ['Loupe', 'À ta prochaine question, chacun te montre toutes ses cartes concernées.'], passe: ['Passe-partout', 'Va une fois dans n’importe quelle pièce.'], oreille: ['Cornet acoustique', 'Tu verras les prochaines cartes montrées à un autre.'] }, objets = Object.keys(O).filter((k) => d.objets[k]);
    z.innerHTML = `<h3>Tes cartes, hors de cause</h3><div class="eq-cartes" data-n="${d.main.length}">${d.main.map((c) => carte(c)).join('')}</div>${objets.length ? `<h3>Tes objets</h3>${objets.map((k) => `<div class="recu">${icone(k === 'loupe' ? 'loupe' : k === 'passe' ? 'defendu' : 'blind')}<span><b>${O[k][0]}</b>${O[k][1]}</span></div>`).join('')}` : ''}
      <h3>Ton rôle</h3><div class="eq-role">${devoile ? roleHtml() + `${d.secret.role && !d.secret.demasque ? `<p>${d.pouvoirs.mensonge ? 'Il te reste un mensonge, à utiliser quand on te demande une carte.' : 'Tu as déjà menti.'}</p>${d.pouvoirs.coupure ? `<button class="second eq-coupure">${coupe === d.manche + 'c' ? 'Confirmer la coupure' : 'Couper le courant'}</button><p class="petit">La prochaine question restera sans réponse. Une seule fois, et personne ne saura que c’est toi.</p>` : '<p>Tu as déjà coupé le courant.</p>'}` : '<p>Tu ne peux ni mentir ni couper le courant.</p>'}<button class="lien">Cacher</button>` : '<button class="second eq-voir">Afficher mon rôle</button><p class="petit">Il se cache tout seul après 12 secondes.</p>'}</div>`;
    const v = $('.eq-voir', z); if (v) v.onclick = () => { devoile = true; coupe = ''; clearTimeout(cache); cache = setTimeout(() => { devoile = false; if (onglet === 'secret' && $('.eq-role')) rendre(); }, 12000); rendre(); };
    const l = $('.lien', z); if (l) l.onclick = () => { devoile = false; rendre(); };
    const c = $('.eq-coupure', z); if (c) c.onclick = () => { if (coupe !== d.manche + 'c') { coupe = d.manche + 'c'; rendre(); return; } coupe = ''; devoile = false; env({ a: 'enq-coupure' }); toast('Le courant sautera à la prochaine question.'); rendre(); };
  }
  E.enquete = (n, t) => { onglet = 'jouer'; cleAction = ''; sous = {}; avisVu = 0; devoile = false; enquete(n, t); return () => { document.body.classList.remove('en-enquete'); $$('.eq-ecrire').forEach((x) => x.remove()); }; };
  E.enquete.maj = enquete; E.enquete.photos = () => { if (d) rendre(); };
})();
