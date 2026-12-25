/* ============================================================
   MIRROR + STEAM
   The puzzle happens on the glass itself: the camera leans in and the
   mouse moves your hand over the mirror. No window opens.
   The glass is a canvas (marks, red word, steam, hand) over a real reflection.
   ============================================================ */
const GLASS = { w: 288, h: 372 };
const glass = { cells: new Set(), hand: { x: 170, y: 250 }, down: false, drawn: -1, time: 0 };
const newCanvas = () => { const c = document.createElement('canvas'); c.width = GLASS.w; c.height = GLASS.h; return c; };

function createMirror(parent) {
  glass.canvas = newCanvas(); glass.base = newCanvas(); glass.mist = newCanvas(); glass.wiped = newCanvas(); glass.drops = newCanvas(); drawDrops(glass.drops.getContext('2d')); drawMarks(glass.base.getContext('2d'));
  glass.tex = new THREE.CanvasTexture(glass.canvas); glass.tex.colorSpace = THREE.SRGBColorSpace;
  glass.view = reflect(parent, 0.55, 0.71, glass.tex, 0, 0.36, 0.012); W.look.bmirror = glass.view.mesh; drawGlass();
}
/* Marks ON the glass: shine, blind spots, a crack. Everything else you see is the real room. */
function drawMarks(g) {
  const { w, h } = GLASS, shine = g.createLinearGradient(0, 0, w, h); shine.addColorStop(0, 'rgba(210,220,205,.16)'); shine.addColorStop(0.3, 'rgba(210,220,205,.02)'); shine.addColorStop(0.55, 'rgba(210,220,205,.09)'); shine.addColorStop(0.62, 'rgba(0,0,0,0)'); shine.addColorStop(1, 'rgba(0,0,0,.3)'); fill(g, w, h, shine);
  for (let i = 0; i < 46; i++) { const e = rnd() > 0.5; g.fillStyle = `rgba(20,14,8,${0.25 + rnd() * 0.5})`; g.beginPath(); g.ellipse(e ? (rnd() > 0.5 ? rnd() * 14 : w - rnd() * 14) : rnd() * w, e ? rnd() * h : (rnd() > 0.5 ? rnd() * 12 : h - rnd() * 12), 1 + rnd() * 7, 1 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); }   // blind spots at the edges
  g.strokeStyle = 'rgba(215,222,208,.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w, 34); g.lineTo(232, 52); g.lineTo(214, 48); g.moveTo(232, 52); g.lineTo(226, 84); g.stroke();                                       // crack
}

/* ---------- REAL REFLECTION ----------
   A mirror shows what an eye BEHIND the glass would see through it, as if it were a window.
   So we put a second camera at the mirrored position of the eye, let it look straight out
   through the frame, and draw the room again into a small picture (reflection -> target). */
const reflections = [], LEAN_DOWN = 0.33;                            // metres: how much lower you are in the lift mirror while leaning in
function reflect(parent, w, h, overlay, x, y, z, veil = 1) {
  const pic = new THREE.WebGLRenderTarget(Math.round(w * TINY), Math.round(h * TINY), { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const mat = new THREE.ShaderMaterial({
    uniforms: { pic: { value: pic.texture }, over: { value: overlay }, glow: { value: 0.3 }, veil: { value: veil }, lean: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D pic, over; uniform float glow, veil, lean;
      void main(){ vec3 room = texture2D(pic, vec2(1. - v.x, v.y)).rgb * vec3(.78, .84, .78) + .0015; vec4 on = texture2D(over, v);
        float me = lean * (1. - smoothstep(.34, .41, v.y));                // lean in: below the plates the paint is thin, there you see yourself
        gl_FragColor = vec4(mix(room, on.rgb * glow, on.a * veil * (1. - me)), 1.); }`,
  });
  const glassMesh = mesh(parent, new THREE.PlaneGeometry(w, h), mat, x, y, z); glassMesh.castShadow = glassMesh.receiveShadow = false;
  const r = { pic, mat, mesh: glassMesh, w, h, cam: new THREE.PerspectiveCamera(), time: 0 }; reflections.push(r); return r;
}
const MV = { at: new THREE.Vector3(), out: new THREE.Vector3(), q: new THREE.Quaternion(), eye: new THREE.Vector3(), dir: new THREE.Vector3(), local: new THREE.Vector3() };
function updateReflections(dt) {
  if (!['play', 'inspect', 'ride', 'ending'].includes(game.mode) || game.hidden) return;
  for (const r of reflections) {
    if (r !== glass.view) { const u = r.mat.uniforms.veil, close = game.mode === 'inspect' && game.look.id === 'mirror'; u.value += ((close ? 0.98 : 0.55) - u.value) * Math.min(1, dt * 2.5); if (game.ride || game.mode === 'ending') u.value = 0;       // lean in, and the three behind you become clear...
      const l = r.mat.uniforms.lean; l.value += ((close ? 1 : 0) - l.value) * Math.min(1, dt * 2.5); }                                   // ...and you stand lower, in front of them
    if ((r.time += dt) < 0.045) continue; r.time = 0;
    const { at, out, q, eye, dir, local } = MV; r.mesh.getWorldPosition(at); r.mesh.getWorldQuaternion(q); out.set(0, 0, 1).applyQuaternion(q); eye.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(dir);
    let up = r.mesh, shown = true; while (up) { shown &&= up.visible; up = up.parent; }
    const away = local.copy(eye).sub(at).dot(out);
    if (!shown || away < 0.05 || eye.distanceTo(at) > 4.5 || dir.dot(local.copy(at).sub(eye).normalize()) < 0.2) continue;      // nobody is looking into it
    // Where the eye is, measured along the mirror; then an off-centre "window" view from behind the glass
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q), sx = -local.copy(eye).sub(at).dot(side), sy = eye.y - at.y, cam = r.cam, k = (away + 0.014) / away;       // start drawing just in front of the frame
    cam.position.copy(eye).addScaledVector(out, -2 * away); cam.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)); cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective((-r.w / 2 - sx) * k, (r.w / 2 - sx) * k, (r.h / 2 - sy) * k, (-r.h / 2 - sy) * k, away * k, 14); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    poseSelf(eye, dir, r === glass.view);
    W.self.position.y -= r.mat.uniforms.lean.value * LEAN_DOWN;
    // The light of your torch that comes back from the glass onto you: the lift lamp is lent for a moment
    const lamp = W.cabinLight, was = [lamp.position.clone(), lamp.intensity], lend = r === glass.view; if (lend) { lamp.position.copy(at).addScaledVector(out, 0.3); lamp.position.y += 0.35; lamp.intensity = player.flashOn ? 1.5 : game.light ? 0.5 : 0; lamp.updateMatrixWorld(); }
    W.self.visible = true;
    const real = W.riders.visible; W.riders.visible = !!game.ride?.guests;       // in the first ride they exist only here, in ending 3 only outside the mirror
    r.mesh.visible = false; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(r.pic); renderer.render(scene, cam); renderer.setRenderTarget(null);
    W.self.visible = false; W.riders.visible = real; r.mesh.visible = true; renderer.shadowMap.autoUpdate = true; if (lend) { lamp.position.copy(was[0]); lamp.intensity = was[1]; lamp.updateMatrixWorld(); }
  }
}
const CAGE_OPEN = -2.1;                                             // the little door of the cage: his is shut, yours is open... for now
/* Your own body. It exists only in mirrors, and it moves with you: you turn, nod, walk, reach out. */
function createSelf() {
  const copy = new Map(), me = W.self = W.neighbour.clone(), a = [], b = []; W.neighbour.traverse(o => a.push(o)); me.traverse(o => b.push(o)); a.forEach((o, i) => copy.set(o, b[i]));
  W.selfParts = { head: copy.get(W.cageHead), leaf: copy.get(W.cageLeaf), legs: W.limbs.legs.map(o => copy.get(o)), knees: W.limbs.knees.map(o => copy.get(o)), arms: W.limbs.arms.map(o => copy.get(o)) };
  W.selfParts.leaf.rotation.y = CAGE_OPEN; me.scale.setScalar(0.92); me.visible = false; scene.add(me);
}
function poseSelf(eye, dir, canReach) {
  const me = W.self, { head, legs, knees, arms } = W.selfParts, swing = Math.sin(player.bob) * 0.45 * Math.min(1, Math.hypot(player.vx, player.vz)), nod = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
  me.position.set(eye.x, eye.y - 1.74 * 0.92, eye.z); me.rotation.y = Math.atan2(dir.x, dir.z); head.rotation.set(-nod * 0.55, 0, Math.sin(player.bob) * 0.02); W.faceHead.rotation.copy(head.rotation);
  legs.forEach((l, i) => { l.rotation.x = i ? swing : -swing; knees[i].rotation.x = Math.max(0, i ? swing : -swing) * 0.9; }); arms.forEach((l, i) => { l.rotation.set(i ? -swing * 0.7 : swing * 0.7, 0, (i ? 1 : -1) * 0.1); });
  if (canReach && atMirror() && game.look.k > 0.5) {               // your right hand goes where the palm is on the glass
    me.updateMatrixWorld(); const p = new THREE.Vector3((glass.hand.x / GLASS.w - 0.5) * glass.view.w, (0.5 - glass.hand.y / GLASS.h) * glass.view.h, 0.02); glass.view.mesh.localToWorld(p); me.worldToLocal(p).sub(arms[0].position).normalize();
    arms[0].quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), p);
  }
}
/* Drops that ran down through the steam: thin tracks with a bead at the end */
function drawDrops(g) {
  g.lineCap = 'round';
  for (let i = 0; i < 17; i++) { let x = 12 + rnd() * (GLASS.w - 24), y = rnd() * 220; const end = y + 30 + rnd() * 130, size = 1.2 + rnd() * 1.8; g.strokeStyle = `rgba(0,0,0,${0.3 + rnd() * 0.35})`; g.lineWidth = size; g.beginPath(); g.moveTo(x, y); while ((y += 7) < end) { x += (rnd() - 0.5) * 2.4; g.lineTo(x, y); } g.stroke(); g.fillStyle = 'rgba(0,0,0,.65)'; g.beginPath(); g.ellipse(x, y, size, size * 1.6, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(0,0,0,${0.12 + rnd() * 0.3})`; g.beginPath(); g.arc(rnd() * GLASS.w, rnd() * GLASS.h, 0.7 + rnd() * 1.5, 0, 7); g.fill(); }
}
/* Under the word: a pipe with a valve, drawn with the same red finger. It says WHAT is backwards. */
function drawValveSign(g, x, y) {
  g.strokeStyle = '#c0241a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
  for (const s of [-1, 1]) { g.moveTo(x + s * 68, y + 34); g.lineTo(x + s * 67, y + 58); g.moveTo(x - 76, y + 46 + s * 9); g.lineTo(x + 76, y + 45 + s * 9); }   // the pipe
  g.moveTo(x, y + 34); g.lineTo(x, y + 20); g.moveTo(x + 24, y - 3); g.arc(x, y - 3, 23, 0, 6.4);                                                             // stem and wheel
  for (const a of [0.8, 2.37]) { g.moveTo(x - Math.cos(a) * 22, y - 3 - Math.sin(a) * 22); g.lineTo(x + Math.cos(a) * 22, y - 3 + Math.sin(a) * 22); }        // spokes
  g.stroke();
}
function drawGlass() {
  const g = glass.canvas.getContext('2d'), m = glass.mist.getContext('2d'), { w, h } = GLASS, s = game.steam;
  g.clearRect(0, 0, w, h); g.drawImage(glass.base, 0, 0);
  if (s > 0.02) {
    // Red word, written the wrong way round. It only holds on to steam.
    g.save(); g.globalAlpha = THREE.MathUtils.clamp(s * 1.6 - 0.5, 0, 1); g.translate(w, 0); g.scale(-1, 1); g.fillStyle = '#c0241a'; g.font = '56px "Bad Script", cursive'; g.textAlign = 'center'; g.fillText(t('backwards'), w / 2, 214, w - 24); drawValveSign(g, w / 2, 272); g.restore();
    // Steam climbs from the sink upwards, without a hard edge, minus everything you wiped off
    const front = h * (1 - s * 1.7), fog = m.createLinearGradient(0, front, 0, front + h * 0.7), thick = Math.min(1, s * 1.15);
    for (let i = 0; i <= 6; i++) { const k = i / 6; fog.addColorStop(k, `rgba(${150 + k * 22},${158 + k * 20},${148 + k * 20},${thick * 0.97 * k * k * (3 - 2 * k)})`); }
    m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, w, h); fill(m, w, h, fog); m.globalCompositeOperation = 'destination-out'; m.globalAlpha = Math.max(0, s * 2 - 1); m.drawImage(glass.drops, 0, 0); m.globalAlpha = 1; m.drawImage(glass.wiped, 0, 0); g.drawImage(glass.mist, 0, 0);
  }
  if (game.mode === 'inspect' && game.look?.id === 'bmirror') drawHand(g, glass.hand, glass.down);
  glass.tex.needsUpdate = true;
}
/* Your right hand on the glass (thumb on the left), drawn like an ink sketch */
function drawHand(g, { x, y }, down) {
  g.save(); g.translate(x, y); g.rotate(0.25); g.scale(down ? -1 : -1.08, down ? 1 : 1.08); g.lineJoin = g.lineCap = 'round';
  const p = new Path2D('M-17 26 C-22 8 -20 -2 -18 -12 L-18 -36 C-18 -43 -9 -43 -9 -36 L-8 -46 C-8 -53 1 -53 1 -46 L2 -44 C3 -51 11 -50 11 -43 L12 -34 C14 -40 21 -38 20 -31 L18 -6 L27 -16 C32 -21 38 -15 34 -10 L20 14 C17 20 16 22 15 28 Z');
  g.fillStyle = down ? 'rgba(206,178,146,.95)' : 'rgba(206,178,146,.72)'; g.fill(p); g.strokeStyle = '#17110c'; g.lineWidth = 3; g.stroke(p); g.lineWidth = 1.6;
  g.beginPath(); for (const [a, b, c, d] of [[-9, -34, -9, -12], [1, -40, 1, -13], [11, -34, 10, -12], [-12, 4, 10, -2], [-10, 12, 4, 8]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); g.restore();
}
/* Redraw only when something changed (at most 25 times a second). */
function updateMirror(dt) {
  if ((glass.time += dt) < 0.04) return; glass.time = 0;
  const near = game.mode === 'inspect' && game.look?.id === 'bmirror', key = near ? glass.hand.x * 1e4 + glass.hand.y + game.steam + glass.down : -1 - Math.round(game.steam * 50);
  glass.view.mat.uniforms.glow.value = (game.light ? 0.3 : player.flashOn ? 0.12 : 0.02) + (near && (game.light || player.flashOn) ? 0.2 : 0);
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
/* Solved: the steam thins out softly and uncovers the whole word and the valve under it. */
function clearGlass() {
  const g = glass.wiped.getContext('2d'), soft = g.createLinearGradient(0, 120, 0, 360);
  [[0, 0], [0.18, 1], [0.86, 1], [1, 0]].forEach(([at, a]) => soft.addColorStop(at, `rgba(0,0,0,${a})`));
  tween(2, k => { g.save(); g.globalAlpha = k * k * 0.2; g.fillStyle = soft; g.fillRect(0, 120, GLASS.w, 240); g.restore(); drawGlass(); });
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
