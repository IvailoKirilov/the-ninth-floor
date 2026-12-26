/* ============================================================
   INTRO – the ride before the game (about 30 seconds, E skips it).
   You are in the lift, on the way home. You can only look around.
   Here you still have a face. Later, in every mirror, you do not.
   The ride is one small state machine: game.ride.step says where we are.
   ============================================================ */
const RIDE = { from: 4, perFloor: 2.6, x: 10, z: -3.55 };

/* Called once from buildWorld(). Everything here is visible only during the ride. */
function buildRide() {
  // Three people who stand behind you, but only in the mirror
  W.riders = new THREE.Group(); scene.add(W.riders); W.riders.visible = false;
  W.rider = {};                                                             // the same three people, by name: ending 3 needs them one by one
  for (const [who, x, z, h, wide] of [['fish', 10.35, -4.13, 1.62, 1], ['deer', 10.62, -3.36, 1.75, 1.15], ['bird', 10.58, -2.97, 1.52, 0.9]]) {
    const r = W.rider[who] = group(W.riders, x, 0, z, FACE.west), k = h / 1.75;
    const body = group(r, 0, 0, 0); body.scale.set(wide * k, k, k);
    // A dark coat down to the knees, trousers, shoes, sleeves with hands, and a head with a chin
    loft(body, [[0.46, 0.34, 0.4, OVAL], [0.43, 0.31, 0.55, OVAL], [0.35, 0.26, 0.98, OVAL], [0.42, 0.28, 1.2, OVAL], [0.46, 0.26, 1.33, OVAL], [0.36, 0.21, 1.42, OVAL], [0.13, 0.14, 1.48, OVAL], [0.11, 0.12, 1.53, OVAL]], MAT.soot, 0, 0, 0, { round: 4 });
    for (const s of [-1, 1]) {
      loft(body, [[0.13, 0.14, 0.04, OVAL], [0.15, 0.16, 0.5, OVAL]], MAT.soot, s * 0.1, 0, 0, { round: 2 }); prism(body, [[-0.08, 0], [0.17, 0], [0.17, 0.035], [0.06, 0.08], [-0.08, 0.08]], 0.09, MAT.dark, s * 0.1, 0, 0.01);
      cut(body, [[0, -0.02], [0.05, 0.33], [0.13, 0.29], [0.11, 0.24], [0.14, 0.22], [0.03, -0.02]].map(([a, b]) => [a * s, b]), 0.012, MAT.dark, 0, 1.12, 0.142, 0.003).rotation.x = -0.07;                                  // lapel
      if (who !== 'fish') { tube(body, 0.05, MAT.soot, [[s * 0.2, 1.36, 0], [s * 0.265, 1.12, 0.01], [s * 0.25, 0.86, 0.05]], 6, 2); loft(body, [[0.02, 0.05, 0, 0.01], [0.035, 0.07, 0.05, 0.01], [0.03, 0.05, 0.12, 0.01]], MAT.dark, s * 0.248, 0.72, 0.06, { round: 2 }); }
    }
    loft(r, [[0.07, 0.09, 1.49, OVAL, 0, 0.02], [0.13, 0.16, 1.54, OVAL, 0, 0.01], [0.16, 0.195, 1.63, OVAL], [0.16, 0.2, 1.7, OVAL], [0.1, 0.13, 1.76, OVAL]].map(([a, b, y, ...rest]) => [a, b, y * k, ...rest]), MAT.soot, 0, 0, 0, { round: 4 }); prism(r, [[0.08, 0], [0.122, 0.006], [0.088, 0.055]], 0.024, MAT.soot, 0, 1.58 * k, 0);
    for (const s of [-1, 1]) box(r, 0.013, 0.008, 0.006, MAT.riderEye, s * 0.036, 1.64 * k, 0.093);
    const sign = group(r, 0, 0, 0); sign.scale.setScalar(k); SIGNS[who](sign);          // antlers, wings or a carp (floors.js)
  }
  W.riders.traverse(o => { o.castShadow = false; o.raycast = () => {}; });
  // Your own head, the way you remember it
  const h = W.faceHead = group(W.self, 0, 1.56, 0); h.visible = false; h.rotation.order = 'YXZ';
  loft(h, [[0.09, 0.1, 0, OVAL, 0, 0.02], [0.13, 0.16, 0.05, OVAL, 0, 0.015], [0.155, 0.19, 0.13, OVAL], [0.15, 0.19, 0.2, OVAL], [0.09, 0.12, 0.255, OVAL]], MAT.skin, 0, 0, 0);
  loft(h, [[0.17, 0.12, 0.09, OVAL, 0, -0.05], [0.175, 0.16, 0.17, OVAL, 0, -0.03], [0.17, 0.205, 0.215, OVAL], [0.11, 0.14, 0.27, OVAL, 0, -0.005]], MAT.dark, 0, 0, 0);
  prism(h, [[0.085, 0.09], [0.118, 0.095], [0.09, 0.15]], 0.026, MAT.skin); for (const s of [-1, 1]) { box(h, 0.028, 0.01, 0.006, MAT.black, s * 0.036, 0.142, 0.089); box(h, 0.04, 0.007, 0.006, MAT.dark, s * 0.036, 0.163, 0.09); } box(h, 0.045, 0.006, 0.006, MAT.dark, 0, 0.06, 0.09);
}

/* Everything on the landing except the doors of the lift */
const landingParts = () => W.landing.children.filter(o => o.visible && !o.getObjectById(W.liftL.id));
function startRide() {
  game.mode = 'ride'; game.ride = { step: 'climb', time: 0, floor: RIDE.from, seen: 0, looked: 0, guests: false, open: 0, hum: 0 };
  game.cabinOn = true; player.flashOn = false; player.keys.clear(); player.vx = player.vz = 0;
  [player.x, player.z, player.yaw, player.pitch] = [RIDE.x, RIDE.z, Math.PI, 0.1];
  // Outside the cabin there is nothing: only the doors stay
  W.living.visible = false; game.ride.hidden = landingParts(); for (const o of game.ride.hidden) o.visible = false;
  W.selfParts.head.visible = false; W.faceHead.visible = true;
  drawFloor(RIDE.from); $('ridekeys').hidden = false; updateHud(); setTimeout(() => game.ride && say('r_home'), 900);
}
const doorsAt = k => { W.liftL.position.x = -0.25 - 0.45 * k; W.liftR.position.x = 0.25 + 0.45 * k; };
/* Light of the landings that slides past the narrow windows in the doors. The next one comes when the last one is gone. */
function passLight(dt, speed) { let at = (W.passAt ?? -0.4) + dt * speed / 0.6; if (at > 2.2) at -= 2.6; if (at < -0.4) at += 2.6; drawPass(at); }
const lightInWindow = () => W.passAt !== null && W.passAt > -0.35 && W.passAt < 1.35;

function updateRide(dt) {
  if (game.mode === 'ending') return (game.falling || lightInWindow()) && passLight(dt, -1.1);      // the same light on the way down; the last one slides out
  const r = game.ride; if (!r || !hasMouse()) return;                 // mouse not caught yet: the ride waits
  r.time += dt; const next = step => { r.step = step; r.time = 0; }, moving = r.step !== 'stop' && r.step !== 'open';
  if (!moving && lightInWindow()) passLight(dt, 1.1);
  if (moving) { game.quake = 0.05; passLight(dt, 1.1); if ((r.hum -= dt) < 0) { r.hum = 3.8; Sound.play('liftMove', { vol: 0.32, rate: 0.9, at: null }); } }
  const floor = n => { r.floor = n; drawFloor(n); Sound.ratchet(); };

  if (r.step === 'climb' && r.time > RIDE.perFloor) {                  // 4, 5, 6, 7
    if (r.floor < 7) { floor(r.floor + 1); r.time = 0; }
    else { flicker(() => { r.guests = true; Sound.play('breath', { vol: 0.5, at: new THREE.Vector3(10.6, 1.5, -3.6) }); }); say('r_breath'); next('guests'); }
  } else if (r.step === 'guests') {
    // They stay until you have looked at them. Turn away or wait too long, and they are gone too.
    const facing = camera.getWorldDirection(new THREE.Vector3()).dot(new THREE.Vector3(9.21 - RIDE.x, 1.5 - EYE, -3.55 - RIDE.z).normalize());
    if (facing > 0.86) r.looked += dt; else if (r.looked > 0.5) r.looked = 9;
    if (r.looked < 1.7 && r.time < 8) return;
    flicker(() => { r.guests = false; }); r.seen = r.looked > 0; next('alone');
  } else if (r.step === 'alone' && r.time > 1.5) { say(r.seen ? 'r_gone' : 'r_nobody'); next('eight'); }
  else if (r.step === 'eight' && r.floor === 7 && r.time > 2.4) { floor(8); say('r_eight'); }
  else if (r.step === 'eight' && r.time > 5.6) { game.quake = 0.8; game.blackout = 0.5; Sound.play('metal', { vol: 0.5 }); next('past'); }
  else if (r.step === 'past') { if (r.time < 1.2) game.quake = Math.max(game.quake, 0.5); if (r.floor === 8 && r.time > 1.2) { floor(9); say('r_nine'); } if (r.time > 3.8) { Sound.play('thud', { vol: 0.6 }); next('stop'); } }
  else if (r.step === 'stop' && r.time > 1.1) { Sound.play('liftOpen', { vol: 0.7 }); next('open'); }
  else if (r.step === 'open') { doorsAt(ease(Math.min(1, r.time / 1.7))); if (r.time > 1.2) game.cabinOn = false; if (r.time > 2.7) endRide(); }
}

/* Used at the end of the ride and by the key E. */
function endRide() {
  const r = game.ride; if (!r) return; game.ride = null; game.busy = true; game.mode = 'play';
  $('dark').classList.add('on'); $('ridekeys').hidden = true; $('say').classList.remove('on');
  doorsAt(0); drawFloor('-'); game.cabinOn = false; game.quake = game.blackout = 0; game.flick = null; W.living.visible = true; for (const o of r.hidden) o.visible = true;
  W.selfParts.head.visible = true; W.faceHead.visible = false; drawPass(null);
  [player.x, player.z, player.yaw, player.pitch] = [1.2, -0.7, 2.6, -0.12]; player.flashOn = true; refreshShadows(); updateHud();
  setTimeout(() => { $('dark').classList.remove('on'); game.busy = false; }, 900); setTimeout(() => say('s_intro'), 1500);
}
