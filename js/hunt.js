/* ============================================================
   HUNT – the price of guessing, and looking closely at things.
   1. Third wrong answer on one mechanism -> the neighbour comes.
      Also once for everybody: the pipes in the bathroom are loud.
   2. Click a hiding place. When he stops in front of it, hold Space.
   3. If he finds you: you wake up in the living room and one item
      is missing. He keeps it in his birdcage.
   ============================================================ */
/* cam = your eyes, from = where he enters, at = where he stops, out = where you step out.
   What you look through (slats, table cloth, shower curtain) is real geometry in the room. */
const HIDING = {
  wardrobe:   { cam: [1.65, 1.5, -2.24],  yaw: Math.PI,      from: [2.85, 1.4],  at: [1.7, -1.0],   out: [1.86, -1.5] },
  undertable: { cam: [5.35, 0.42, -0.12], yaw: Math.PI,      from: [3.6, 1.45],  at: [5.35, 1.12],  out: [5.35, 0.62] },
  curtain:    { cam: [5.06, 1.55, 4.42],  yaw: -Math.PI / 2 + 0.4, from: [6.4, 3.05],  at: [6.1, 4.0],   out: [5.75, 4.3] },
  locker:     { cam: [7.62, 1.5, -0.5],   yaw: -Math.PI / 2, from: [11.7, 2.1],  at: [8.8, -0.52],  out: [8.35, -0.7] },
};

/* id = the puzzle with the third mistake, or 'hint' (third clue), or 'noise' (the water in the bathroom) */
function startHunt(id) {
  if (currentRoom() === 'flat38') return;                                 // he does not come here
  const time = id === 'noise' ? CONFIG.noise.hideSeconds : CONFIG.hideSeconds;
  hideNeighbour(); game.flick = null; game.hunt = { id, phase: 'coming', time, left: time, step: 0, stand: 0 };
  game.blackout = 1; Sound.scare(); Sound.voice(); say(id === 'noise' ? 's_huntNoise' : 's_hunt');
}

/* Survived or caught: the mistakes are paid for, counting starts again. */
function endHunt() { if (game.hunt.id) game.strikes[game.hunt.id] = 0; game.hunt = null; save(); }

/* A short blink while you climb in or out. */
function blink() { $('dark').classList.add('on'); setTimeout(() => { if (!game.busy) $('dark').classList.remove('on'); }, 170); }
const MEMORY_IN = { wardrobe: 'coat', locker: 'jacket' };
function enterHiding(id) {
  if (game.hidden) return;
  if (MEMORY_IN[id] && remember(MEMORY_IN[id])) return Sound.creak();       // first calm visit: you find something. Next time you can hide.
  game.hidden = HIDING[id]; game.breath = false; player.yaw = game.hidden.yaw; player.pitch = 0; player.keys.clear(); player.vx = player.vz = 0;
  player.flashWas = player.flashOn; player.flashOn = false; blink(); Sound.creak(); updateHud();
  say(game.hunt ? 's_hidden' : 's_hidePractice');
}
function leaveHiding() {
  if (!game.hidden) return;
  [player.x, player.z] = game.hidden.out; player.flashOn = player.flashWas; game.hidden = null; blink(); Sound.creak(); updateHud();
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
  if (game.ghostSeen > limit || game.ghostTime > 5) hideNeighbour();
}

/* He walks in a straight line, like a puppet filmed one picture at a time: his place and his
   pose change only HIS_FPS times a second. Returns true when he has arrived. */
const HIS_FPS = 6, HIS_SPEED = 1.05, WALK = [[0.42, 0.1, 0.03], [0.12, 0.5, 0.0], [-0.34, 0.08, 0.03], [0.0, 0.75, 0.0]];   // hip, knee, body height
function poseNeighbour(step) {
  const L = W.limbs; if (step === null) { for (const s of [0, 1]) { L.legs[s].rotation.x = L.knees[s].rotation.x = L.arms[s].rotation.x = 0; } W.neighbour.position.y = 0; W.neighbour.rotation.z = 0; return; }
  for (const s of [0, 1]) { const [hip, knee] = WALK[(step + s * 2) % 4]; L.legs[s].rotation.x = -hip; L.knees[s].rotation.x = knee; L.arms[s].rotation.x = hip * 0.7; }
  W.neighbour.position.y = -WALK[step % 4][2]; W.neighbour.rotation.z = [0.035, 0, -0.035, 0][step % 4];
}
function walkNeighbour([x, z], dt) {
  const n = W.neighbour.position, dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz), h = game.hunt;
  if (d < 0.05) { poseNeighbour(null); return true; }
  if ((h.frame = (h.frame || 0) + dt) < 1 / HIS_FPS) return false;
  h.frame = 0; h.pose = (h.pose || 0) + 1; const s = Math.min(d, HIS_SPEED / HIS_FPS); n.x += dx / d * s; n.z += dz / d * s;
  W.neighbour.rotation.y = Math.atan2(dx, dz); poseNeighbour(h.pose); if (h.pose % 2 === 0) Sound.hisStep(0.8, n); return false;
}

function updateHunt(dt) {
  // Air: runs out while you hold your breath, comes back when you breathe.
  if (game.breath) { game.air -= dt / 7; if (game.air <= 0) { game.breath = false; Sound.play('breath', { vol: 0.6 }); } } else game.air = Math.min(1, game.air + dt / 3);
  const h = game.hunt; if (game.mode !== 'play') return;
  if (!h) { if (game.strikes.noise && !game.busy && (game.noiseIn -= dt) < 0) startHunt('noise'); return; }
  const s = game.hidden;
  if (h.phase === 'coming') {
    if (s) h.left = Math.min(h.left, 2.4);                        // no need to wait when you are ready
    h.left -= dt; const near = 1 - h.left / h.time;
    if ((h.step += dt) > 0.95 - near * 0.4) { h.step = 0; Sound.hisStep(0.25 + near * 0.6, null); }
    if (h.left > 0) return;
    if (!s) return caught();
    h.phase = 'arriving'; flicker(() => { h.phase = 'walking'; showNeighbour(s.from[0], s.from[1], s.at[0], s.at[1]); game.ghost = 'hunt'; Sound.creak(); }); return;
  }
  if (!s) return caught();                                         // came out too early
  if (h.phase === 'arriving') return;                              // the lights flicker
  if (h.phase === 'walking') { if (walkNeighbour(s.at, dt)) { h.phase = 'standing'; W.neighbour.rotation.y = Math.atan2(s.cam[0] - s.at[0], s.cam[2] - s.at[1]); say('s_hold'); Sound.voice(); } return; }
  if (h.phase === 'standing') {
    h.stand += dt; if (h.stand > 1.8 && !game.breath) return caught();      // time to react
    if (h.stand > 3) { h.phase = 'leaving'; h.stand = 0; say('s_leaving'); } return;
  }
  if ((h.stand += dt) > 0.75 || walkNeighbour(s.from, dt)) { hideNeighbour(); endHunt(); say('s_huntOver'); }
}

/* He found you. One thing you carry goes into his cage. */
function caught() {
  if (game.hidden) leaveHiding();
  endHunt(); game.busy = true; game.ghost = 'caught'; player.keys.clear();
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); player.pitch = 0.02;
  player.lookLocked = true;
  flicker(() => {
    showNeighbour(player.x + fx * 0.85, player.z + fz * 0.85, player.x, player.z); W.neighbour.position.y = player.y; Sound.scare();
    setTimeout(() => { $('dark').classList.add('on'); }, 600);   // one look, then black
    setTimeout(carriedAway, 1400);
  });
}
function carriedAway() {
  const mine = inventory().filter(i => !game.slots.includes(i) && !(i === 'tape' && game.tapeIn));
  if (!state.stolen && mine.length) state.stolen = mine.at(-1); if (state.stolen === 'fuse') game.fuseIn = false; if (state.stolen === 'crank') game.crankIn = false;
  game.held = null; showStolen(); hideNeighbour();
  [player.x, player.y, player.z, player.yaw, player.pitch] = [-1.3, 0, 1.2, 0.95, -0.15]; player.lookLocked = false; game.busy = false; updateHud(); save();
  $('dark').classList.remove('on'); say(state.stolen ? 's_caught' : 's_caughtNone');
}
function showStolen() {
  W.stolen.clear(); if (!state.stolen) return;
  if (FIGURINE[state.stolen]) return glowFigure(boneFigure(W.stolen, state.stolen, 0, 0, 0, 0.18));
  const g = group(W.stolen, 0, 0.088, 0); g.scale.setScalar(0.17); ITEM_MODELS[state.stolen](g);                    // the same model as in the inventory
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
