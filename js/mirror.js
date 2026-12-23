/* ============================================================
   MIRROR + STEAM
   The puzzle happens on the glass itself: the camera leans in and the
   mouse moves your hand over the mirror. No window opens.
   The glass is a canvas: reflection, red word, steam, hand.
   ============================================================ */
const GLASS = { w: 288, h: 372 };
const glass = { cells: new Set(), hand: { x: 170, y: 250 }, down: false, drawn: -1, time: 0 };
const newCanvas = () => { const c = document.createElement('canvas'); c.width = GLASS.w; c.height = GLASS.h; return c; };

function createMirror(parent) {
  glass.canvas = newCanvas(); glass.base = newCanvas(); glass.mist = newCanvas(); glass.wiped = newCanvas(); glass.drops = newCanvas(); drawDrops(glass.drops.getContext('2d')); drawReflection(glass.base.getContext('2d'));
  glass.tex = new THREE.CanvasTexture(glass.canvas); glass.tex.colorSpace = THREE.SRGBColorSpace;
  glass.mat = material({ map: glass.tex, color: 0x24241f, emissive: 0xffffff, emissiveMap: glass.tex, emissiveIntensity: 0.3, shiny: 0 });
  W.look.bmirror = mesh(parent, new THREE.PlaneGeometry(0.55, 0.71), glass.mat, 0, 0.36, 0.012); W.look.bmirror.castShadow = false; drawGlass();
}
/* What you see in it: the bathroom behind you, and yourself. Look at the head. */
function drawReflection(g) {
  const { w, h } = GLASS; fill(g, w, h, '#4a4032');
  for (let y = 0; y < 14; y++) for (let x = 0; x < 11; x++) { const v = 58 + rnd() * 16; g.fillStyle = `rgb(${v + 10},${v},${v - 16})`; g.fillRect(x * 28 + 1, y * 28 + 1, 26, 26); }
  g.fillStyle = '#6d6652'; g.fillRect(176, 60, 96, 312); g.fillStyle = '#7f8f78'; g.fillRect(186, 72, 78, 300); g.fillStyle = '#9fb096'; g.fillRect(186, 72, 78, 70); g.fillStyle = '#5a4a30'; g.fillRect(200, 250, 64, 10); g.fillRect(206, 260, 5, 112);   // the open door, the lit kitchen
  g.fillStyle = '#5c4d31'; g.fillRect(0, 40, 52, 332); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#3e331f' : '#75633f'; g.fillRect(i * 9, 40, 6, 332); }                                                                                      // shower curtain
  const body = new Path2D('M42 372 C44 300 70 268 112 256 L122 236 L166 236 L176 256 C218 268 244 300 246 372 Z'); g.fillStyle = '#14110e'; g.fill(body);
  g.fillStyle = '#bdb49b'; g.beginPath(); g.moveTo(126, 250); g.lineTo(162, 250); g.lineTo(144, 330); g.fill(); g.fillStyle = '#7d1d16'; g.beginPath(); g.moveTo(139, 256); g.lineTo(149, 256); g.lineTo(152, 306); g.lineTo(144, 322); g.lineTo(136, 306); g.fill();
  g.strokeStyle = '#2f281f'; g.lineWidth = 5; g.beginPath(); g.moveTo(122, 250); g.lineTo(100, 290); g.lineTo(140, 352); g.moveTo(166, 250); g.lineTo(188, 290); g.lineTo(148, 352); g.stroke();
  g.fillStyle = 'rgba(10,8,6,.45)'; g.beginPath(); g.moveTo(96, 236); g.lineTo(96, 150); g.quadraticCurveTo(144, 70, 192, 150); g.lineTo(192, 236); g.fill();
  g.strokeStyle = '#0d0a07'; g.lineWidth = 5; for (let i = 0; i <= 6; i++) { const x = 96 + i * 16; g.beginPath(); g.moveTo(x, 236); g.lineTo(x, 152); g.quadraticCurveTo(x + (144 - x) * 0.3, 112, 144, 100); g.stroke(); }
  g.lineWidth = 7; for (const y of [236, 194, 152]) { g.beginPath(); g.moveTo(93, y); g.lineTo(195, y); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.arc(144, 90, 9, 0, 7); g.stroke();
  const shine = g.createLinearGradient(0, 0, w, h); shine.addColorStop(0, 'rgba(210,220,205,.2)'); shine.addColorStop(0.3, 'rgba(210,220,205,.03)'); shine.addColorStop(0.55, 'rgba(210,220,205,.12)'); shine.addColorStop(0.62, 'rgba(0,0,0,0)'); shine.addColorStop(1, 'rgba(0,0,0,.3)'); fill(g, w, h, shine);
  for (let i = 0; i < 46; i++) { const e = rnd() > 0.5; g.fillStyle = `rgba(20,14,8,${0.25 + rnd() * 0.5})`; g.beginPath(); g.ellipse(e ? (rnd() > 0.5 ? rnd() * 14 : w - rnd() * 14) : rnd() * w, e ? rnd() * h : (rnd() > 0.5 ? rnd() * 12 : h - rnd() * 12), 1 + rnd() * 7, 1 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); }   // blind spots at the edges
  g.strokeStyle = 'rgba(215,222,208,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w, 34); g.lineTo(232, 52); g.lineTo(214, 48); g.moveTo(232, 52); g.lineTo(226, 84); g.stroke();                                       // crack
}
/* Drops that ran down through the steam: thin tracks with a bead at the end */
function drawDrops(g) {
  g.lineCap = 'round';
  for (let i = 0; i < 17; i++) { let x = 12 + rnd() * (GLASS.w - 24), y = rnd() * 220; const end = y + 30 + rnd() * 130, size = 1.2 + rnd() * 1.8; g.strokeStyle = `rgba(0,0,0,${0.3 + rnd() * 0.35})`; g.lineWidth = size; g.beginPath(); g.moveTo(x, y); while ((y += 7) < end) { x += (rnd() - 0.5) * 2.4; g.lineTo(x, y); } g.stroke(); g.fillStyle = 'rgba(0,0,0,.65)'; g.beginPath(); g.ellipse(x, y, size, size * 1.6, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(0,0,0,${0.12 + rnd() * 0.3})`; g.beginPath(); g.arc(rnd() * GLASS.w, rnd() * GLASS.h, 0.7 + rnd() * 1.5, 0, 7); g.fill(); }
}
function drawGlass() {
  const g = glass.canvas.getContext('2d'), m = glass.mist.getContext('2d'), { w, h } = GLASS, s = game.steam;
  g.drawImage(glass.base, 0, 0);
  if (s > 0.02) {
    // Red word, written the wrong way round. It only holds on to steam.
    g.save(); g.globalAlpha = THREE.MathUtils.clamp(s * 1.6 - 0.5, 0, 1); g.translate(w, 0); g.scale(-1, 1); g.fillStyle = '#c0241a'; g.font = '56px "Bad Script", cursive'; g.textAlign = 'center'; g.fillText(t('backwards'), w / 2, 214, w - 24); g.restore();
    // Steam climbs from the sink upwards, without a hard edge, minus everything you wiped off
    const front = h * (1 - s * 1.7), fog = m.createLinearGradient(0, front, 0, front + h * 0.7), thick = Math.min(1, s * 1.15);
    for (let i = 0; i <= 6; i++) { const k = i / 6; fog.addColorStop(k, `rgba(${150 + k * 22},${158 + k * 20},${148 + k * 20},${thick * 0.97 * k * k * (3 - 2 * k)})`); }
    m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, w, h); fill(m, w, h, fog); m.globalCompositeOperation = 'destination-out'; m.globalAlpha = Math.max(0, s * 2 - 1); m.drawImage(glass.drops, 0, 0); m.globalAlpha = 1; m.drawImage(glass.wiped, 0, 0); g.drawImage(glass.mist, 0, 0);
  }
  if (game.mode === 'inspect' && game.look?.id === 'bmirror') drawHand(g, glass.hand, glass.down);
  glass.tex.needsUpdate = true;
}
/* Your palm on the glass, drawn like an ink sketch */
function drawHand(g, { x, y }, down) {
  g.save(); g.translate(x, y); g.rotate(-0.25); g.scale(down ? 1 : 1.08, down ? 1 : 1.08); g.lineJoin = g.lineCap = 'round';
  const p = new Path2D('M-17 26 C-22 8 -20 -2 -18 -12 L-18 -36 C-18 -43 -9 -43 -9 -36 L-8 -46 C-8 -53 1 -53 1 -46 L2 -44 C3 -51 11 -50 11 -43 L12 -34 C14 -40 21 -38 20 -31 L18 -6 L27 -16 C32 -21 38 -15 34 -10 L20 14 C17 20 16 22 15 28 Z');
  g.fillStyle = down ? 'rgba(206,178,146,.95)' : 'rgba(206,178,146,.72)'; g.fill(p); g.strokeStyle = '#17110c'; g.lineWidth = 3; g.stroke(p); g.lineWidth = 1.6;
  g.beginPath(); for (const [a, b, c, d] of [[-9, -34, -9, -12], [1, -40, 1, -13], [11, -34, 10, -12], [-12, 4, 10, -2], [-10, 12, 4, 8]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); g.restore();
}
/* Redraw only when something changed (at most 25 times a second). */
function updateMirror(dt) {
  if ((glass.time += dt) < 0.04) return; glass.time = 0;
  const near = game.mode === 'inspect' && game.look?.id === 'bmirror', key = near ? glass.hand.x * 1e4 + glass.hand.y + game.steam + glass.down : -1 - Math.round(game.steam * 50);
  glass.mat.emissiveIntensity = (game.light ? 0.34 : 0.05) + (near ? 0.2 : 0);
  if (key !== glass.drawn) { glass.drawn = key; drawGlass(); }
}
function openBathMirror() {
  glass.down = false; glass.hand = { x: 190, y: 290 }; inspect('bmirror', isSolved('bmirror') ? 's_bmirror' : game.steam < 0.5 ? 'fogCold' : 'fogHelp');
}
const atMirror = () => game.mode === 'inspect' && game.look.id === 'bmirror';
function pressGlass(down) { if (!atMirror()) return; glass.down = down; if (down) { wipeGlass(glass.hand, glass.hand); Sound.play('squeak', { vol: 0.12, rate: 1.3 }); } }
/* pointermove: the mouse is captured, so we add up the movement ourselves. */
function moveHand(e) {
  if (!atMirror() || Math.hypot(e.movementX, e.movementY) > 220) return;   // not here, or a glitch of the mouse driver
  const from = { ...glass.hand }, k = 0.62 * player.sens, lim = THREE.MathUtils.clamp; glass.hand = { x: lim(from.x + e.movementX * k, 6, GLASS.w - 6), y: lim(from.y + e.movementY * k, 6, GLASS.h - 6) };
  if (glass.down) wipeGlass(from, glass.hand);
}
function wipeGlass(a, b) {
  if (game.steam < 0.45) return;                                          // nothing to wipe without steam
  const g = glass.wiped.getContext('2d'); g.lineCap = 'round';
  for (const [size, alpha] of [[58, 0.25], [46, 0.5], [34, 1]]) { g.lineWidth = size; g.strokeStyle = `rgba(0,0,0,${alpha})`; g.beginPath(); g.moveTo(a.x, a.y - 8); g.lineTo(b.x + 0.1, b.y - 8); g.stroke(); }   // soft edge
  for (let i = 0; i <= 8; i++) { const x = a.x + (b.x - a.x) * i / 8, y = a.y + (b.y - a.y) * i / 8 - 8; if (Math.abs(y - 200) < 44) glass.cells.add(Math.floor(x / (GLASS.w / 10))); }
  if (glass.cells.size >= 8 && canSolve('bmirror')) solve('bmirror');
}
function resetGlass() { glass.cells.clear(); glass.wiped.getContext('2d').clearRect(0, 0, GLASS.w, GLASS.h); glass.drawn = 0; }

/* ---------- steam: soft clouds that are born small, grow, turn and fade ---------- */
function createSteam(g) {
  const puff = newCanvas(), c = puff.getContext('2d'); puff.width = puff.height = 128;
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = rnd() * 30, r = 16 + rnd() * 20, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.17)'); q.addColorStop(0.5, 'rgba(255,255,255,.07)'); q.addColorStop(1, 'rgba(255,255,255,0)'); fill(c, 128, 128, q); }
  const tex = new THREE.CanvasTexture(puff);
  const cloud = () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false })); m.raycast = () => {}; m.visible = false; g.add(m); return m; };
  W.steam = Array.from({ length: 18 }, cloud); W.haze = Array.from({ length: 5 }, cloud);
}
function updateSteam(dt, time) {
  const bell = k => Math.sin(Math.PI * k) ** 1.6, light = 0.1 + 0.6 * Math.min(1, W.bathLight.intensity / 4.5), close = atMirror() ? 0.25 : 1;
  game.flow += ((game.hot ? 1 : 0) - game.flow) * Math.min(1, dt * 0.9);                       // the cloud builds up and thins out slowly
  const any = game.flow > 0.01 || game.steam > 0.02; if (!any && !W.steam[0].visible && !W.haze[0].visible) return;
  W.steam.forEach((p, i) => {
    const n = W.steam.length, life = time * 0.17 + i / n, k = life % 1, a = Math.floor(life) * 2.4 + i * 1.7; p.visible = game.flow > 0.01;
    p.position.set(6.25 + Math.sin(a) * (0.05 + 0.3 * k) + Math.sin(time * 0.6 + i) * 0.05 * k, 0.9 + 1.35 * k ** 0.85, 4.96 - 0.42 * k + Math.cos(a) * 0.12 * k);
    p.scale.setScalar(0.16 + 0.85 * k); p.material.rotation = a + time * 0.12 * (i % 2 ? 1 : -1); p.material.opacity = bell(k) * 0.27 * game.flow * close; p.material.color.setRGB(0.86 * light, 0.88 * light, 0.82 * light);
  });
  W.haze.forEach((p, i) => { p.visible = game.steam > 0.02; p.position.set(6 + Math.sin(time * 0.07 + i * 1.3) * 0.8, 2.05 + Math.sin(time * 0.11 + i) * 0.12, 4.1 + Math.cos(time * 0.06 + i * 1.3) * 0.75); p.scale.set(2.1, 0.9, 1); p.material.opacity = 0.3 * game.steam * close; p.material.color.setRGB(0.8 * light, 0.82 * light, 0.76 * light); });
}
