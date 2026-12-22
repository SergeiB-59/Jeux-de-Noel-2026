// Éditeur de questions personnelles : tout passe par la même connexion que le jeu.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const NIV = ['', 'Facile', 'Moyen', 'Difficile'], TEINTES = ['#b8443a', '#2f7a5c', '#2f74a8', '#a8641e', '#7a4a8c', '#3c5a7a'];
  let etat = null, theme = null, modifiee = null, ws, attendu = null, minuteur;

  const avis = (texte, non) => { const a = $('#avis'); a.textContent = texte; a.className = 'vu' + (non ? ' non' : ''); clearTimeout(minuteur); minuteur = setTimeout(() => { a.className = non ? 'non' : ''; }, non ? 6000 : 2600); };
  const env = (o, succes) => { if (!ws || ws.readyState !== 1) { avis('Le jeu ne répond pas. Vérifie que la fenêtre du jeu est ouverte.', true); return; } attendu = succes || null; ws.send(JSON.stringify(o)); };
  const siennes = (id) => etat.ajouts[id] || [];
  const actuel = () => etat.themes.find((t) => t.id === theme);

  function connecter() {
    ws = new WebSocket(`ws://${location.host}`);
    ws.onopen = () => ws.send(JSON.stringify({ a: 'ed-lire' }));
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data); if (m.t !== 'editeur') return;
      const avant = etat ? new Set(etat.themes.map((t) => t.id)) : null, premier = !etat;
      etat = { ...m, themes: [...m.perso, ...m.themes] };
      const neuf = avant && etat.themes.find((t) => !avant.has(t.id)); if (neuf) theme = neuf.id;
      if (!actuel()) theme = etat.themes[0].id;
      const s = attendu; attendu = null;
      if (m.erreur) avis(m.erreur, true); else if (s) { avis(s.texte); if (s.puis) s.puis(); }
      menu(); if (premier || s || neuf || m.erreur) page(!!m.erreur);
    };
    ws.onclose = () => { if (etat) avis('Connexion perdue. Nouvel essai…', true); setTimeout(connecter, 1500); };
  }

  function menu() {
    const l = [...etat.themes].sort((a, b) => !!b.perso - !!a.perso);
    $('#themes').innerHTML = l.map((t) => `<button data-t="${t.id}" class="${t.id === theme ? 'on' : ''}"><span class="picto" style="--t:${t.couleur}">${icone(t.id)}</span>${esc(t.nom)}${siennes(t.id).length ? `<b>${siennes(t.id).length}</b>` : ''}</button>`).join('');
    $$('[data-t]').forEach((b) => { b.onclick = () => { theme = b.dataset.t; modifiee = null; menu(); page(); window.scrollTo(0, 0); }; });
  }

  function formTheme(t) {
    $('#page').innerHTML = `<form class="bloc" id="ft"><h2>${t ? 'Modifier le thème' : 'Nouveau thème'}</h2><br><label>Nom du thème<input name="nom" maxlength="24" required placeholder="La famille, notre village…" value="${esc(t ? t.nom : '')}"></label><label>Couleur<input type="color" name="couleur" value="${t ? t.couleur : TEINTES[etat.themes.length % TEINTES.length]}"></label><div class="actions"><button class="plein">${t ? 'Enregistrer' : 'Créer le thème'}</button><button type="button" class="leger" data-non>Annuler</button></div></form>`;
    $('#ft [name=nom]').focus(); $('[data-non]').onclick = () => page();
    $('#ft').onsubmit = (e) => { e.preventDefault(); const f = new FormData(e.target); env({ a: 'ed-theme', id: t ? t.id : undefined, nom: f.get('nom'), couleur: f.get('couleur') }, { texte: t ? 'Thème enregistré' : 'Thème créé. Ajoute-lui au moins 4 questions.' }); };
  }

  // Une ligne collée : niveau | question | bonne réponse | 3 mauvaises | anecdote. Le niveau est facultatif.
  function lireLignes(texte) {
    const bonnes = [], ratees = [];
    texte.split(/\r?\n/).forEach((ligne, i) => {
      if (!ligne.trim()) return;
      let c = ligne.split(ligne.includes('\t') ? '\t' : ligne.includes('|') ? '|' : ';').map((x) => x.trim()), niv = 2;
      if (/^[123]$/.test(c[0])) niv = +c.shift();
      const x = { niv, q: c[0], b: c[1], f: c.slice(2, 5), info: c[5] || '' };
      if (x.q && x.b && x.f.length === 3 && x.f.every(Boolean)) bonnes.push(x); else ratees.push(i + 1);
    });
    return { bonnes, ratees };
  }

  function page(garder) {
    const t = actuel(), l = siennes(t.id), m = modifiee;
    if (garder && $('#fq')) return; // une erreur ne vide pas ce qui vient d'être tapé
    if (garder && $('#ft')) return;
    $('#page').innerHTML = `<div class="tete"><span class="picto" style="--t:${t.couleur}">${icone(t.id)}</span><h2>${esc(t.nom)}</h2>${t.perso ? '<div class="fin"><button class="leger" data-renommer>Modifier le thème</button><button class="leger" data-suppr-theme>Supprimer le thème</button></div>' : ''}</div>
      <p class="note">${t.perso ? (l.length < 4 ? `Encore ${4 - l.length} question${4 - l.length > 1 ? 's' : ''} avant de pouvoir jouer avec ce thème.` : 'Ce thème peut être choisi dans le salon, avec « Je choisis ».') : 'Tes questions s’ajoutent à celles du jeu pour ce thème.'}</p>
      <form class="bloc" id="fq"><h3>${m ? 'Modifier la question' : 'Ajouter une question'}</h3><label>Question<input name="q" maxlength="180" required value="${esc(m ? m.q : '')}" placeholder="En quelle année papi et mamie se sont-ils mariés ?"></label>
      <div class="deux"><label class="bonne">Bonne réponse<input name="b" maxlength="60" required value="${esc(m ? m.b : '')}"></label>${[0, 1, 2].map((i) => `<label>Mauvaise réponse ${i + 1}<input name="f${i}" maxlength="60" required value="${esc(m ? m.f[i] : '')}"></label>`).join('')}
      <label>Difficulté<select name="niv">${[1, 2, 3].map((n) => `<option value="${n}" ${(m ? m.niv : 2) === n ? 'selected' : ''}>${NIV[n]}</option>`).join('')}</select></label><label>Anecdote affichée après (facultatif)<input name="info" maxlength="200" value="${esc(m ? m.info : '')}"></label></div>
      <div class="actions"><button class="plein">${m ? 'Enregistrer' : 'Ajouter la question'}</button>${m ? '<button type="button" class="leger" data-non>Annuler</button>' : ''}</div></form>
      <details class="bloc"><summary>Ajouter beaucoup de questions d’un coup</summary><p>Colle une question par ligne, ou un tableau copié depuis Excel. Le chiffre du début est la difficulté, de 1 à 3.</p><code>1 | Quel est le plat préféré de Léo ? | La raclette | Les lasagnes | Le couscous | Les crêpes</code><textarea id="lot" aria-label="Questions à ajouter, une par ligne"></textarea><br><button class="plein" id="coller">Ajouter ces questions</button></details>
      <h3>${l.length ? `${l.length} question${l.length > 1 ? 's' : ''} à toi` : 'Aucune question à toi dans ce thème pour l’instant'}</h3>
      <ul class="liste">${l.map((x, i) => `<li><div><p>${esc(x.q)}</p><small>${NIV[x.niv]} · <b>${esc(x.b)}</b> · ${x.f.map(esc).join(' · ')}</small></div><button class="leger" data-mod="${i}">Modifier</button><button class="leger" data-sup="${i}">Supprimer</button></li>`).join('')}</ul>`;
    $('#fq').onsubmit = (e) => {
      e.preventDefault(); const f = new FormData(e.target), v = (k) => f.get(k).trim(), rep = [v('b'), v('f0'), v('f1'), v('f2')];
      if (new Set(rep.map((x) => x.toLowerCase())).size < 4) { avis('Les quatre réponses doivent être différentes.', true); return; }
      const q = { q: v('q'), b: rep[0], f: rep.slice(1), niv: +f.get('niv'), info: v('info') }; if (m) q.remplace = m.q;
      env({ a: 'ed-ajout', theme: t.id, questions: [q] }, { texte: m ? 'Question enregistrée' : 'Question ajoutée', puis: () => { modifiee = null; setTimeout(() => $('#fq [name=q]')?.focus(), 0); } });
    };
    const non = $('#fq [data-non]'); if (non) non.onclick = () => { modifiee = null; page(); };
    $('#coller').onclick = () => {
      const { bonnes, ratees } = lireLignes($('#lot').value);
      if (!bonnes.length) { avis('Aucune question reconnue. Sépare la question et les réponses avec le signe |.', true); return; }
      env({ a: 'ed-ajout', theme: t.id, questions: bonnes }, { texte: `${bonnes.length} question${bonnes.length > 1 ? 's' : ''} ajoutée${bonnes.length > 1 ? 's' : ''}${ratees.length ? `. Lignes ignorées : ${ratees.join(', ')}` : ''}` });
    };
    $$('[data-mod]').forEach((b) => { b.onclick = () => { modifiee = l[+b.dataset.mod]; page(); $('#fq').scrollIntoView({ block: 'center' }); }; });
    // Deux appuis pour supprimer, sans fenêtre de confirmation.
    const sur = (b, faire) => { b.onclick = () => { if (b.dataset.sur) return faire(); b.dataset.sur = 1; const a = b.textContent; b.textContent = 'Vraiment supprimer ?'; setTimeout(() => { b.textContent = a; delete b.dataset.sur; }, 3000); }; };
    $$('[data-sup]').forEach((b) => sur(b, () => env({ a: 'ed-suppr', theme: t.id, q: l[+b.dataset.sup].q }, { texte: 'Question supprimée' })));
    if (t.perso) { $('[data-renommer]').onclick = () => formTheme(t); sur($('[data-suppr-theme]'), () => env({ a: 'ed-theme-suppr', id: t.id }, { texte: 'Thème supprimé' })); }
  }

  $('#nouveau').onclick = () => { if (etat) formTheme(null); };
  connecter();
})();
