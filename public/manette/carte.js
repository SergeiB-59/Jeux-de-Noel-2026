// Carte du monde tactile : glisser, pincer pour zoomer, toucher pour poser le drapeau.
window.CarteTactile = (hote, surPose) => {
  const c = document.createElement('canvas'); hote.appendChild(c);
  const x = c.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  let l = 0, h = 0, k = 1, ox = 0, oy = 0, drapeau = null, terres, front, relief = null, demande = 0, kMin = 0.1;
  const charger = () => { terres = new Path2D(CARTE.terres); front = new Path2D(CARTE.frontieres); cadrer(); };
  const im = new Image(); im.onload = () => { relief = im; dessiner(); }; im.src = '/commun/monde.jpg';
  if (window.CARTE) charger(); else { const s = document.createElement('script'); s.src = '/commun/carte.js'; s.onload = charger; document.head.appendChild(s); }
  function cadrer() {
    l = hote.clientWidth; h = hote.clientHeight; if (!l || !window.CARTE) return;
    c.width = l * dpr; c.height = h * dpr; kMin = Math.max(l / 3600, h / CARTE.h * 0.62);
    k = kMin; ox = l / 2 - 1900 * k; oy = h / 2 - 600 * k; borner(); dessiner();
  }
  function borner() {
    k = Math.max(kMin, Math.min(6, k)); const w = 3600 * k, v = CARTE.h * k;
    ox = Math.min(0, Math.max(l - w, ox)); oy = v < h ? (h - v) / 2 : Math.min(0, Math.max(h - v, oy));
  }
  function dessiner() {
    if (demande) return;
    demande = requestAnimationFrame(() => {
      demande = 0; if (!terres) return;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#1c456e'; x.fillRect(0, 0, l, h);
      x.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
      if (relief) x.drawImage(relief, 0, 0, 3600, CARTE.h); else { x.fillStyle = '#c9b88f'; x.fill(terres, 'evenodd'); }
      x.strokeStyle = 'rgba(255,243,210,.6)'; x.lineWidth = 1.1 / k; x.stroke(terres); x.strokeStyle = 'rgba(255,243,210,.5)'; x.lineWidth = 0.8 / k; x.stroke(front);
      if (drapeau) {
        x.setTransform(dpr, 0, 0, dpr, dpr * (ox + drapeau.x * k), dpr * (oy + drapeau.y * k));
        x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(0, 0, 9, 4, 0, 0, 7); x.fill();
        x.strokeStyle = '#23304a'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -46); x.stroke();
        x.fillStyle = '#d8402f'; x.beginPath(); x.moveTo(1, -46); x.lineTo(32, -36); x.lineTo(1, -25); x.fill();
      }
    });
  }
  const doigts = new Map(); let bouge = 0, ecart = 0;
  const zoomer = (f, px, py) => { const k0 = k; k = Math.max(kMin, Math.min(6, k * f)); ox = px - ((px - ox) * k) / k0; oy = py - ((py - oy) * k) / k0; borner(); dessiner(); };
  const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); doigts.set(e.pointerId, pos(e)); if (doigts.size === 1) bouge = 0; else { bouge = 99; ecart = 0; } });
  c.addEventListener('pointermove', (e) => {
    const a = doigts.get(e.pointerId); if (!a) return; const p = pos(e);
    if (doigts.size === 1) { bouge += Math.hypot(p.x - a.x, p.y - a.y); if (bouge > 8) { ox += p.x - a.x; oy += p.y - a.y; borner(); dessiner(); } }
    doigts.set(e.pointerId, p);
    if (doigts.size === 2) { const [u, v] = [...doigts.values()], d = Math.hypot(u.x - v.x, u.y - v.y); if (ecart) zoomer(d / ecart, (u.x + v.x) / 2, (u.y + v.y) / 2); ecart = d; }
  });
  const fin = (e) => {
    const p = doigts.get(e.pointerId); doigts.delete(e.pointerId); ecart = 0;
    if (p && !doigts.size && bouge <= 8 && e.type === 'pointerup') {
      drapeau = { x: (p.x - ox) / k, y: (p.y - oy) / k }; dessiner();
      surPose(84 - drapeau.y / 10, drapeau.x / 10 - 180);
    }
  };
  c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  c.addEventListener('wheel', (e) => { e.preventDefault(); const p = pos(e); zoomer(e.deltaY < 0 ? 1.25 : 0.8, p.x, p.y); }, { passive: false });
  const ob = new ResizeObserver(() => { if (hote.clientWidth !== l || hote.clientHeight !== h) cadrer(); }); ob.observe(hote);
  return { zoom: (f) => zoomer(f, l / 2, h / 2), detruire: () => ob.disconnect() };
};
