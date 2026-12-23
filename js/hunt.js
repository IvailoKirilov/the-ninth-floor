/* ============================================================
   HUNT – the price of guessing, and looking closely at things.
   1. Third wrong answer on one mechanism -> the neighbour comes.
   2. Click a hiding place. When he stops in front of it, hold Space.
   3. If he finds you: you wake up in the living room and one item
      is missing. He keeps it in his birdcage.
   ============================================================ */
/* cam = your eyes, from = where he enters, at = where he stops, out = where you step out. */
const HIDING = {
  wardrobe:   { cam: [1.86, 1.5, -1.9],   yaw: Math.PI,      from: [2.85, 1.4],  at: [1.86, -0.95], out: [1.86, -1.5], look: 'slats' },
  undertable: { cam: [5.35, 0.45, 0.2],   yaw: Math.PI,      from: [3.6, 1.45],  at: [5.35, 1.05],  out: [5.35, 0.62], look: 'low' },
  curtain:    { cam: [5.43, 1.5, 4.72],   yaw: -Math.PI / 2, from: [6.4, 3.05],  at: [6.35, 4.3],   out: [5.75, 4.3],  look: 'cloth' },
  locker:     { cam: [7.99, 1.5, -0.7],   yaw: -Math.PI / 2, from: [11.7, 2.1],  at: [8.95, -0.62], out: [8.35, -0.7], look: 'slats' },
};

function startHunt() {
  hideNeighbour(); game.hunt = { phase: 'coming', left: CONFIG.hideSeconds, step: 0, stand: 0 };
  game.blackout = 1; Sound.scare(); Sound.voice(); say('s_hunt');
}

function enterHiding(id) {
  if (game.hidden) return;
  game.hidden = HIDING[id]; game.breath = false; player.yaw = game.hidden.yaw; player.pitch = 0; player.keys.clear(); player.vx = player.vz = 0;
  player.flashWas = player.flashOn; player.flashOn = false; $('hide').className = game.hidden.look; Sound.creak(); updateHud();
  say(game.hunt ? 's_hidden' : 's_hidePractice');
}
function leaveHiding() {
  if (!game.hidden) return;
  [player.x, player.z] = game.hidden.out; player.flashOn = player.flashWas; game.hidden = null; $('hide').className = ''; Sound.creak(); updateHud();
}

/* Is he really in view? In front of the camera and not behind a wall. */
const seeRay = new THREE.Raycaster();
function seesNeighbour() {
  const n = W.neighbour.position, to = new THREE.Vector3(n.x, 1.35, n.z).sub(camera.position), far = to.length(); to.normalize();
  if (to.dot(camera.getWorldDirection(new THREE.Vector3())) < 0.72) return false;
  seeRay.set(camera.position, to); seeRay.far = far; seeRay.camera = camera;
  const hit = seeRay.intersectObjects(scene.children, true).find(h => h.object.material.visible && !h.object.material.transparent);
  if (!hit) return true; let o = hit.object; while (o && o !== W.neighbour) o = o.parent; return !!o;
}
/* A scare is short: the clock only runs while the player sees him, then the light blinks and he is gone. */
function updateGhost(dt) {
  const limit = CONFIG.ghostSeconds[game.ghost]; if (!limit || !W.neighbour.visible || game.mode !== 'play') return;
  if (seesNeighbour()) game.ghostSeen += dt; game.ghostTime += dt;
  if (game.ghostSeen > limit || game.ghostTime > 8) hideNeighbour();
}

/* He walks in a straight line. Returns true when he has arrived. */
function walkNeighbour([x, z], dt) {
  const n = W.neighbour.position, dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz);
  if (d < 0.05) return true;
  const s = Math.min(d, dt * 1.9); n.x += dx / d * s; n.z += dz / d * s; W.neighbour.rotation.y = Math.atan2(dx, dz); stepSound(dt, 0.42, n);
  n.y = Math.abs(Math.sin(performance.now() * 0.005)) * 0.03; return false;
}
function stepSound(dt, every, at) { const h = game.hunt; if ((h.step += dt) < every) return; h.step = 0; Sound.play('stepConcrete', { vol: 0.9, rate: 0.55, at }); }

function updateHunt(dt) {
  // Air: runs out while you hold your breath, comes back when you breathe.
  if (game.breath) { game.air -= dt / 7; if (game.air <= 0) { game.breath = false; Sound.play('breath', { vol: 0.6 }); } } else game.air = Math.min(1, game.air + dt / 3);
  const h = game.hunt; if (!h || game.mode !== 'play') return;
  const s = game.hidden;
  if (h.phase === 'coming') {
    if (s) h.left = Math.min(h.left, 2.4);                        // no need to wait when you are ready
    h.left -= dt; const near = 1 - h.left / CONFIG.hideSeconds;
    if ((h.step += dt) > 0.95 - near * 0.4) { h.step = 0; Sound.play('stepConcrete', { vol: 0.25 + near * 0.6, rate: 0.55, at: null }); }
    if (h.left > 0) return;
    if (!s) return caught();
    h.phase = 'walking'; showNeighbour(s.from[0], s.from[1], s.at[0], s.at[1]); game.ghost = 'hunt'; Sound.creak(); return;
  }
  if (!s) return caught();                                         // came out too early
  if (h.phase === 'walking') { if (walkNeighbour(s.at, dt)) { h.phase = 'standing'; W.neighbour.rotation.y = Math.atan2(s.cam[0] - s.at[0], s.cam[2] - s.at[1]); say('s_hold'); Sound.voice(); } return; }
  if (h.phase === 'standing') {
    h.stand += dt; if (h.stand > 1.8 && !game.breath) return caught();      // time to react
    if (h.stand > 3.4) { h.phase = 'leaving'; h.stand = 0; say('s_leaving'); } return;
  }
  if ((h.stand += dt) > 1.1 || walkNeighbour(s.from, dt)) { hideNeighbour(); game.hunt = null; say('s_huntOver'); }
}

/* He found you. One thing you carry goes into his cage. */
function caught() {
  if (game.hidden) leaveHiding();
  game.hunt = null; game.busy = true; game.ghost = 'caught'; player.keys.clear();
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); player.pitch = 0.02;
  showNeighbour(player.x + fx * 0.85, player.z + fz * 0.85, player.x, player.z); W.neighbour.position.y = 0; Sound.scare(); player.lookLocked = true;
  setTimeout(() => { $('dark').classList.add('on'); }, 420);   // one look, then black
  setTimeout(() => {
    const mine = inventory().filter(i => !game.slots.includes(i) && !(i === 'tape' && game.tapeIn));
    if (!state.stolen && mine.length) state.stolen = mine.at(-1);
    game.held = null; showStolen(); hideNeighbour(); save();
    [player.x, player.z, player.yaw, player.pitch] = [-1.3, 1.2, 0.95, -0.15]; player.lookLocked = false; game.busy = false; updateHud();
    $('dark').classList.remove('on'); say(state.stolen ? 's_caught' : 's_caughtNone');
  }, 1500);
}
function showStolen() {
  W.stolen.clear(); if (state.stolen) { const f = boneFigure(W.stolen, state.stolen, 0, 0, 0, 0.17); f.children.forEach(m => { m.material.emissive.set(0xffb648); m.material.emissiveIntensity = 0.5; }); }
}
function takeBack() {
  if (!state.stolen) return say('s_cage');
  const item = state.stolen; state.stolen = null; showStolen(); Sound.metal(); save(); showItems([item]); say('s_cageBack');
}

/* ---------- looking closely: the camera leans in, no window opens ---------- */
function inspect(id, line) {
  const m = W.look[id], q = m.geometry.parameters, w = q.width, h = q.height, tan = Math.tan(camera.fov * Math.PI / 360);
  const dist = Math.max(h / 2 / tan, w / 2 / tan / camera.aspect) * 1.2, at = m.getWorldPosition(new THREE.Vector3()), dir = new THREE.Vector3(0, 0, 1).applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion()));
  const helper = new THREE.PerspectiveCamera(); helper.position.copy(at).addScaledVector(dir, dist); helper.up.set(0, dir.y > 0.9 ? 0 : 1, dir.y > 0.9 ? -1 : 0); helper.lookAt(at);
  game.look = { k: 0, p0: camera.position.clone(), q0: camera.quaternion.clone(), p1: helper.position, q1: helper.quaternion, dist, id };
  game.mode = 'inspect'; player.keys.clear(); player.vx = player.vz = 0; updateFocus(); updateHud(); if (line) say(line);
}
function updateInspect(dt) { const l = game.look; l.k = Math.min(1, l.k + dt * 2.6); const k = ease(l.k); camera.position.lerpVectors(l.p0, l.p1, k); camera.quaternion.slerpQuaternions(l.q0, l.q1, k); focusDistance = l.dist; }
function endInspect() { if (game.mode === 'inspect') { game.mode = 'play'; glass.down = false; glass.drawn = 0; updateHud(); } }
