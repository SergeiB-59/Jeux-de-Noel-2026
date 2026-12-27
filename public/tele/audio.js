// Tout le son du jeu est synthétisé : clochettes, ambiances, bruitages. Plus la voix du présentateur.
window.Son = (() => {
  let ctx, sortie, busMusique, busFx, busVoix, echo;
  let musique = true, voixActive = true, ambiance = null, minuterie = null;
  const DEMI = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const freq = (n) => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return 440 * 2 ** ((DEMI[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12); };

  function demarrer() {
    if (ctx) { ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    sortie = ctx.createDynamicsCompressor(); sortie.connect(ctx.destination);
    busMusique = ctx.createGain(); busMusique.gain.value = 0.5; busMusique.connect(sortie);
    busFx = ctx.createGain(); busFx.gain.value = 0.9; busFx.connect(sortie);
    busVoix = ctx.createGain(); busVoix.gain.value = 1.3; busVoix.connect(sortie);
    // Petite réverbération de place enneigée
    echo = ctx.createConvolver();
    const n = ctx.sampleRate * 1.8, buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    echo.buffer = buf; const g = ctx.createGain(); g.gain.value = 0.22; echo.connect(g); g.connect(sortie);
    if (ambiance) { const a = ambiance; ambiance = null; jouerAmbiance(a); }
  }
  function osc(type, f, t, d, vol, bus = busFx, fin = null, attaque = 0.005) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.05); return [o, g];
  }
  function cloche(f, t, vol = 0.25, d = 1.4, bus = busFx) {
    const l = [[1, 1, d], [2.01, 0.45, d * 0.7], [3.02, 0.22, d * 0.45], [5.4, 0.1, d * 0.2]].flatMap(([m, v, dd]) => osc('sine', f * m, t, dd, vol * v, bus));
    if (echo) l.filter((_, i) => i % 2).slice(0, 1).forEach((g) => g.connect(echo));
    return l;
  }
  function bruit(t, d, vol, f1, f2, type = 'bandpass', bus = busFx) {
    const n = Math.ceil(ctx.sampleRate * d), b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + d);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t);
  }
  const FX = {
    valide: (t) => { cloche(1175, t, 0.12, 0.4); },
    arrivee: (t) => { [523, 659, 784, 1047].forEach((f, i) => cloche(f, t + i * 0.08, 0.18, 0.8)); },
    buzz: (t) => { osc('sawtooth', 190, t, 0.45, 0.3, busFx, 130); osc('square', 95, t, 0.45, 0.18); },
    bon: (t) => { [659, 784, 988, 1319].forEach((f, i) => cloche(f, t + i * 0.07, 0.25, 1.1)); },
    mauvais: (t) => { osc('triangle', 300, t, 0.3, 0.3, busFx, 200); osc('triangle', 210, t + 0.22, 0.55, 0.35, busFx, 90); },
    abri: (t) => { [784, 988, 1175].forEach((f, i) => cloche(f, t + i * 0.05, 0.18, 0.6)); },
    grossit: (t) => { osc('sine', 320, t, 0.14, 0.16, busFx, 620); },
    fond: (t) => { bruit(t, 0.35, 0.22, 900, 150, 'lowpass'); osc('triangle', 260, t, 0.3, 0.18, busFx, 90); },
    conteste: (t) => { osc('square', 330, t, 0.18, 0.15); },
    tic: (t) => { osc('square', 1500, t, 0.035, 0.07); },
    alerte: (t) => { osc('square', 880, t, 0.09, 0.12); },
    vlan: (t) => { bruit(t, 0.5, 0.5, 300, 2600); },
    porte: (t) => { bruit(t, 0.9, 0.25, 200, 900); osc('sawtooth', 70, t, 0.7, 0.12, busFx, 110); [392, 494, 587, 784].forEach((f, i) => cloche(f, t + 0.5 + i * 0.09, 0.22, 1.5)); },
    gong: (t) => { cloche(131, t, 0.6, 4); cloche(98, t, 0.4, 4); },
    tambour: (t) => { for (let i = 0; i < 46; i++) bruit(t + i * 0.055, 0.07, 0.05 + i * 0.004, 240, 160, 'lowpass'); },
    cymbale: (t) => { bruit(t, 1.6, 0.35, 7000, 4000, 'highpass'); [262, 330, 392, 523].forEach((f) => osc('sawtooth', f, t, 1.3, 0.09)); },
    tir: (t) => { bruit(t, 0.16, 0.25, 900, 2400); },
    touche: (t) => { bruit(t, 0.28, 0.6, 1400, 250, 'lowpass'); osc('sine', 170, t, 0.2, 0.4, busFx, 60); },
    poudre: (t) => { bruit(t, 0.2, 0.2, 1200, 500, 'lowpass'); },
    plouf: (t) => { bruit(t, 0.7, 0.5, 500, 150, 'lowpass'); osc('sine', 420, t, 0.4, 0.25, busFx, 90); },
    mort: (t) => { [440, 370, 311, 233].forEach((f, i) => osc('triangle', f, t + i * 0.13, 0.3, 0.25)); },
    vu: (t) => { osc('sawtooth', 160, t, 0.35, 0.35, busFx, 80); bruit(t, 0.2, 0.3, 800, 200, 'lowpass'); },
    tourne: (t) => { osc('sine', 500, t, 0.35, 0.3, busFx, 1000); },
    arriveeCourse: (t) => { [784, 1047, 1319].forEach((f, i) => cloche(f, t + i * 0.09, 0.3, 1)); },
    grille: (t) => { bruit(t, 0.4, 0.4, 3000, 200); osc('sawtooth', 120, t, 0.35, 0.3); },
    cadeau: (t) => { [880, 1175, 1480].forEach((f, i) => cloche(f, t + i * 0.06, 0.2, 0.7)); bruit(t, 0.4, 0.2, 600, 3000); },
    attrape_cadeau: (t) => { cloche(988, t, 0.2, 0.4); },
    attrape_etoile: (t) => { [1047, 1319, 1568, 2093].forEach((f, i) => cloche(f, t + i * 0.05, 0.22, 0.8)); },
    attrape_charbon: (t) => { osc('triangle', 150, t, 0.3, 0.45, busFx, 60); },
    indice: (t) => { cloche(784, t, 0.2, 0.9); cloche(1047, t + 0.1, 0.2, 0.9); },
    drapeau: (t) => { osc('triangle', 700, t, 0.12, 0.25, busFx, 250); },
    carte: (t) => { bruit(t, 0.1, 0.25, 2500, 900); },
    de: (t) => { for (let i = 0; i < 6; i++) bruit(t + i * 0.08, 0.05, 0.3, 2200 - i * 160, 700); },
    pas: (t) => { for (let i = 0; i < 4; i++) bruit(t + i * 0.24, 0.08, 0.28, 420, 130, 'lowpass'); },
    tambourin: (t) => { for (let i = 0; i < 9; i++) bruit(t + i * 0.24, 0.1, 0.12, 1200 + (i % 3) * 500, 500); },
    accuse: (t) => { [147, 175, 208].forEach((f) => osc('sawtooth', f, t, 1.8, 0.16)); osc('sine', 73, t, 2, 0.5); bruit(t, 0.4, 0.3, 500, 100, 'lowpass'); },
    mystere: (t) => { [587, 554, 415, 392].forEach((f, i) => cloche(f, t + i * 0.24, 0.2, 1.6)); },
    noir: (t) => { osc('sawtooth', 220, t, 1.1, 0.3, busFx, 28); bruit(t, 0.25, 0.4, 3000, 200); },
    evenement: (t) => { osc('triangle', 196, t, 0.9, 0.25, busFx, 392); cloche(784, t + 0.7, 0.25, 1.6); },
    compte: (t) => { cloche(196, t, 0.5, 1.2); osc('sine', 98, t, 0.4, 0.4); },
    feu: (t) => { for (let i = 0; i < 9; i++) { const d = t + i * 0.55 + (i % 3) * 0.13; osc('sine', 300, d, 0.4, 0.07, busFx, 1500); bruit(d + 0.42, 0.9, 0.38, 1400, 120, 'lowpass'); bruit(d + 0.6, 0.7, 0.07, 6000, 3000, 'highpass'); } },
    emote: (t) => { osc('sine', 600, t, 0.12, 0.1, busFx, 900); },
  };
  const joue = (n) => { if (ctx && FX[n]) FX[n](ctx.currentTime + 0.01); };
  const boule = (i) => { if (ctx) cloche([523, 659, 784, 1047][i], ctx.currentTime + 0.01, 0.4, 0.7); };

  // Extrait d'un vrai tube, lu en ligne. Sans réponse du réseau, la question est passée.
  let extrait = null;
  function preparerExtrait(url, surErreur) {
    if (extrait) extrait.pause();
    extrait = new Audio(); extrait.preload = 'auto'; extrait.src = url; const a = extrait; let signale = false;
    const rate = () => { if (signale || extrait !== a) return; signale = true; if (surErreur) surErreur(); };
    a.onerror = rate; setTimeout(() => { if (a.readyState < 2) rate(); }, 7000); // réseau trop lent : on passe au titre suivant
  }
  function jouerExtrait(depuis = null) {
    if (!extrait) return; const a = extrait;
    try { if (depuis != null && Math.abs(a.currentTime - depuis) > 1.5) a.currentTime = depuis; } catch {}
    a.volume = 0.15; clearInterval(a._f); a._f = setInterval(() => { a.volume = Math.min(0.9, a.volume + 0.08); if (a.volume >= 0.9) clearInterval(a._f); }, 60);
    a.play().catch(() => {});
  }
  function arreterExtrait() { if (extrait) { clearInterval(extrait._f); extrait.pause(); } }

  // Ambiances : petites boucles composées pour le jeu (accords + arpège + rythme)
  const ACC = {
    salon: { bpm: 108, temps: 3, acc: [['F3', 'A4', 'C5', 'F5'], ['D3', 'A4', 'D5', 'F5'], ['Bb2', 'Bb4', 'D5', 'F5'], ['C3', 'G4', 'C5', 'E5'], ['A2', 'A4', 'C5', 'E5'], ['Bb2', 'Bb4', 'D5', 'G5'], ['C3', 'Bb4', 'C5', 'E5'], ['F3', 'A4', 'C5', 'F5']] },
    choix: { bpm: 92, temps: 4, acc: [['D3', 'A4', 'D5', 'F5'], ['Bb2', 'Bb4', 'D5', 'F5'], ['G2', 'G4', 'Bb4', 'D5'], ['A2', 'A4', 'C#5', 'E5']] },
    reflexion: { bpm: 100, temps: 4, acc: [['D2', 'D4', 'F4', 'A4'], ['D2', 'D4', 'G4', 'Bb4'], ['C2', 'C4', 'E4', 'G4'], ['A2', 'C#4', 'E4', 'A4']], tic: true },
    action: { bpm: 152, temps: 4, acc: [['E2', 'E4', 'G4', 'B4'], ['C2', 'E4', 'G4', 'C5'], ['D2', 'D4', 'F#4', 'A4'], ['B2', 'D#4', 'F#4', 'B4']], rythme: true },
    finale: { bpm: 84, temps: 4, acc: [['D2', 'D4', 'F4', 'A4'], ['Bb2', 'D4', 'F4', 'Bb4'], ['G2', 'D4', 'G4', 'Bb4'], ['A2', 'C#4', 'E4', 'G4']], coeur: true },
    enquete: { bpm: 88, temps: 4, acc: [['D2', 'F4', 'A4', 'C5'], ['G2', 'F4', 'Bb4', 'D5'], ['E2', 'G4', 'Bb4', 'D5'], ['A2', 'G4', 'C#5', 'E5'], ['D2', 'F4', 'A4', 'E5'], ['Bb2', 'F4', 'A4', 'D5'], ['E2', 'E4', 'Bb4', 'D5'], ['A2', 'G4', 'C#5', 'F5']], jazz: true },
    fete: { bpm: 138, temps: 4, acc: [['G2', 'B4', 'D5', 'G5'], ['C3', 'C5', 'E5', 'G5'], ['D3', 'A4', 'D5', 'F#5'], ['G2', 'B4', 'D5', 'G5']], rythme: true },
  };
  let pas = 0, prochain = 0;
  function jouerAmbiance(nom) {
    if (nom === ambiance) return; ambiance = nom;
    clearInterval(minuterie); minuterie = null;
    if (!ctx || !nom || !ACC[nom]) return;
    const a = ACC[nom], croche = 30 / a.bpm; pas = 0; prochain = ctx.currentTime + 0.15;
    minuterie = setInterval(() => {
      if (prochain < ctx.currentTime - 0.5) prochain = ctx.currentTime + 0.05;
      while (prochain < ctx.currentTime + 0.25) { if (musique) note(a, pas, prochain); pas++; prochain += croche; }
    }, 60);
  }
  function note(a, k, t) {
    const parM = a.temps * 2, m = Math.floor(k / parM) % a.acc.length, c = k % parM, [b, ...h] = a.acc[m];
    if (a.jazz) { // contrebasse qui marche, balais et vibraphone : une ambiance de film noir
      const marche = [1, 1.2, 1.5, 1.335][(c / 2) % 4];
      if (c % 2 === 0) { osc('triangle', freq(b) * marche, t, 0.5, 0.34, busMusique, null, 0.012); bruit(t, 0.11, c % 4 ? 0.07 : 0.035, 5200, 3800, 'highpass', busMusique); }
      if (c % 4 === 3) bruit(t + 0.07, 0.05, 0.04, 6000, 5000, 'highpass', busMusique);
      if (c === 1 || (c === 6 && m % 2)) h.forEach((n) => cloche(freq(n), t, 0.045, 1.5, busMusique));
      if (m % 4 === 3 && c === 4) cloche(freq(h[2]) * 2, t, 0.05, 1.8, busMusique);
      return;
    }
    if (c === 0) { osc('triangle', freq(b), t, a.temps * 0.5, 0.2, busMusique, null, 0.02); h.forEach((n) => osc('sine', freq(n) / 2, t, (60 / a.bpm) * a.temps, 0.05, busMusique, null, 0.25)); }
    if (a.tic) { if (c % 2 === 0) osc('square', c % 4 ? 1100 : 1500, t, 0.025, 0.035, busMusique); if (c % 4 === 2) cloche(freq(h[(m + c) % 3]) * 2, t, 0.05, 0.9, busMusique); } else if (a.coeur) {
      if (c === 0 || c === 1) osc('sine', 62, t, 0.28, 0.55, busMusique, 38);
      if (c % 2 === 0) cloche(freq(h[(c / 2) % 3]), t, 0.08, 1.6, busMusique);
    } else cloche(freq(h[[0, 1, 2, 1, 0, 2, 1, 2][c % 8]]), t, a.rythme ? 0.07 : 0.1, 0.9, busMusique);
    if (a.rythme) {
      if (c % 4 === 0) osc('sine', 130, t, 0.18, 0.5, busMusique, 45);
      if (c % 4 === 2) bruit(t, 0.12, 0.16, 1800, 900, 'bandpass', busMusique);
      bruit(t, 0.04, 0.06, 9000, 8000, 'highpass', busMusique);
      if (c % 2) osc('triangle', freq(b) * 2, t, 0.13, 0.13, busMusique);
    }
  }

  // Présentateur : le serveur fabrique un vrai son, joué ici comme la musique, donc transmis à la télé avec la page.
  // S'il n'y arrive pas, la voix du navigateur prend le relais (elle sort alors sur le PC).
  let voix = null, sonVoix = null, tour = 0, serveurMuet = false;
  const choisirVoix = () => { const l = speechSynthesis.getVoices().filter((v) => /^fr/i.test(v.lang)); voix = l.find((v) => /natural|online/i.test(v.name)) || l.find((v) => /google/i.test(v.name)) || l.find((v) => /^fr[-_]FR/i.test(v.lang)) || l[0] || null; };
  if ('speechSynthesis' in window) { choisirVoix(); speechSynthesis.addEventListener('voiceschanged', choisirVoix); }
  const baisserMusique = () => busMusique.gain.setTargetAtTime(0.16, ctx.currentTime, 0.1), remonterMusique = () => busMusique.gain.setTargetAtTime(0.5, ctx.currentTime, 0.3);
  function couper() {
    tour++;
    if (sonVoix) { sonVoix.onended = null; try { sonVoix.stop(); } catch {} sonVoix = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }
  async function dire(texte) {
    if (!voixActive || !ctx) return;
    couper(); const moi = tour;
    const propre = texte.replace(/___/g, '… quelque chose…').replace(/[«»]/g, '');
    if (!serveurMuet) {
      try {
        const r = await fetch('/voix?t=' + encodeURIComponent(propre), { signal: AbortSignal.timeout(6500) });
        if (r.status === 501) serveurMuet = true;
        if (r.ok) {
          const son = await ctx.decodeAudioData(await r.arrayBuffer());
          if (moi !== tour) return;
          sonVoix = ctx.createBufferSource(); sonVoix.buffer = son; sonVoix.connect(busVoix);
          sonVoix.onended = () => { sonVoix = null; remonterMusique(); };
          baisserMusique(); sonVoix.start(); return;
        }
      } catch {}
      if (moi !== tour) return;
    }
    if (voix) direNavigateur(propre);
  }
  function direNavigateur(texte) {
    const u = new SpeechSynthesisUtterance(texte);
    u.voice = voix; u.lang = voix.lang; u.rate = 1.08; u.pitch = 1.02;
    baisserMusique(); u.onend = u.onerror = remonterMusique;
    speechSynthesis.speak(u);
  }
  const taire = () => { couper(); if (ctx) remonterMusique(); };
  return {
    demarrer, joue, boule, preparerExtrait, jouerExtrait, arreterExtrait, ambiance: jouerAmbiance, dire, taire,
    basculerMusique: () => (musique = !musique), basculerVoix: () => { voixActive = !voixActive; if (!voixActive) taire(); return voixActive; },
    voixDisponible: () => !!voix, pause: (p) => { if (extrait) { if (p) { extrait._r = !extrait.paused; extrait.pause(); } else if (extrait._r) extrait.play().catch(() => {}); } if (ctx) p ? ctx.suspend() : ctx.resume(); },
  };
})();
