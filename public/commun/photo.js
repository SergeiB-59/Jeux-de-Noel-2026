// Choix et recadrage d'une photo, sur le téléphone comme sur le PC. Renvoie un petit JPEG carré.
window.choisirPhoto = (suite, surErreur) => {
  const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.style.display = 'none'; document.body.appendChild(f);
  f.onchange = () => { const x = f.files[0]; f.remove(); if (x) charger(x); };
  f.click();
  function charger(fichier) {
    const url = URL.createObjectURL(fichier), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(url); surErreur('Cette image ne peut pas être lue. Essaie avec une photo JPEG ou PNG.'); };
    im.onload = () => recadrer(im, url); im.src = url;
  }
  function recadrer(im, url) {
    const v = document.createElement('div'); v.className = 'recadre';
    v.innerHTML = '<div><h2>Cadre ta photo</h2><p>Fais-la glisser, et règle la taille.</p><canvas width="480" height="480"></canvas><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Taille de la photo"><div class="r-boutons"><button data-non>Annuler</button><button data-oui>Garder</button></div></div>';
    document.body.appendChild(v);
    const c = v.querySelector('canvas'), x = c.getContext('2d'), N = 480, mini = N / Math.min(im.naturalWidth, im.naturalHeight), doigts = new Map();
    let z = 1, cx = im.naturalWidth / 2, cy = im.naturalHeight * (im.naturalHeight > im.naturalWidth ? 0.42 : 0.5), ecart = 0;
    const r = v.querySelector('input');
    const cadrer = () => { const m = N / 2 / (mini * z); cx = Math.max(m, Math.min(im.naturalWidth - m, cx)); cy = Math.max(m, Math.min(im.naturalHeight - m, cy)); };
    const tracer = (g, n) => { const e = (mini * z * n) / N; g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.drawImage(im, n / 2 - cx * e, n / 2 - cy * e, im.naturalWidth * e, im.naturalHeight * e); };
    const dessiner = () => { cadrer(); tracer(x, N); x.fillStyle = 'rgba(13,28,51,.62)'; x.beginPath(); x.rect(0, 0, N, N); x.moveTo(N - 4, N / 2); x.arc(N / 2, N / 2, N / 2 - 4, 0, Math.PI * 2, true); x.fill(); };
    const zoomer = (k) => { z = Math.max(1, Math.min(4, k)); r.value = z; dessiner(); };
    const distance = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    r.oninput = () => zoomer(+r.value);
    c.onwheel = (e) => { e.preventDefault(); zoomer(z * (e.deltaY < 0 ? 1.08 : 0.93)); };
    c.onpointerdown = (e) => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (doigts.size === 2) ecart = distance(); };
    c.onpointermove = (e) => {
      const p = doigts.get(e.pointerId); if (!p) return; const k = N / c.getBoundingClientRect().width / (mini * z) / doigts.size;
      cx -= (e.clientX - p.x) * k; cy -= (e.clientY - p.y) * k; p.x = e.clientX; p.y = e.clientY;
      if (doigts.size === 2) { const n = distance(); if (ecart) zoomer((z * n) / ecart); ecart = n; } dessiner();
    };
    c.onpointerup = c.onpointercancel = (e) => { doigts.delete(e.pointerId); };
    const fermer = () => { v.remove(); URL.revokeObjectURL(url); };
    v.querySelector('[data-non]').onclick = fermer;
    v.querySelector('[data-oui]').onclick = () => { const s = document.createElement('canvas'); s.width = s.height = 256; const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; tracer(g, 256); const d = s.toDataURL('image/jpeg', 0.84); fermer(); suite(d); };
    dessiner();
  }
};
