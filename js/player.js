/* ============================================================
   PLAYER – first-person movement, camera, collisions.
   ============================================================ */
const player = {
  x: 1.2, z: -0.7, yaw: 2.6, pitch: -0.12, vx: 0, vz: 0,
  keys: new Set(),        // physical keys that are down right now
  flashOn: true, lookLocked: false, bob: 0, sens: 1,
};
const EYE = 1.62, RADIUS = 0.23;

/* mousemove -> camera. movementX/Y = how far the mouse moved since the last event. */
function lookWithMouse(e) {
  if (player.lookLocked) return;
  if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;   // known browser glitch: one event with a huge jump
  const k = 0.0021 * player.sens;
  player.yaw -= e.movementX * k;
  player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * k, -1.45, 1.45);
}

/* Circle against rectangles: push the player out of every rectangle he touches. */
function collide() {
  for (const c of colliders) {
    if (!c.on) continue;
    const nx = THREE.MathUtils.clamp(player.x, c.x0, c.x1), nz = THREE.MathUtils.clamp(player.z, c.z0, c.z1);
    const dx = player.x - nx, dz = player.z - nz, d = Math.hypot(dx, dz);
    if (d >= RADIUS) continue;
    if (d > 0.0001) { player.x = nx + dx / d * RADIUS; player.z = nz + dz / d * RADIUS; continue; }
    // The centre is already inside: leave through the nearest side.
    const out = [[player.x - c.x0, -1, 0], [c.x1 - player.x, 1, 0], [player.z - c.z0, 0, -1], [c.z1 - player.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
    player.x += out[1] * (out[0] + RADIUS); player.z += out[2] * (out[0] + RADIUS);
  }
}

function updatePlayer(dt) {
  if (game.ride) { camera.position.set(RIDE.x, EYE, RIDE.z); camera.rotation.set(player.pitch, player.yaw, 0); return; }      // in the lift you only look (intro.js)
  if (game.hidden) {                               // in a hiding place: you can only turn your head a little
    const h = game.hidden, lim = THREE.MathUtils.clamp; player.yaw = lim(player.yaw, h.yaw - 0.55, h.yaw + 0.55); player.pitch = lim(player.pitch, -0.4, 0.4);
    camera.position.set(h.cam[0], h.cam[1] + Math.sin(performance.now() * 0.002) * (game.breath ? 0 : 0.006), h.cam[2]); camera.rotation.set(player.pitch, player.yaw, 0); return;
  }
  const k = player.keys, down = c => (k.has(c) ? 1 : 0);
  let f = down('KeyW') - down('KeyS'), s = down('KeyD') - down('KeyA');
  const len = Math.hypot(f, s) || 1, speed = down('ShiftLeft') || down('ShiftRight') ? 3.1 : 1.9;
  f /= len; s /= len;
  // Direction relative to where the camera looks
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  const tx = (-sin * f + cos * s) * speed, tz = (-cos * f - sin * s) * speed;
  const smooth = 1 - Math.exp(-dt * 10);          // speed changes gradually = smooth movement
  player.vx += (tx - player.vx) * smooth; player.vz += (tz - player.vz) * smooth;
  // Small steps, so fast movement can never jump over a thin wall
  const steps = Math.ceil(Math.hypot(player.vx, player.vz) * dt / 0.1) || 1;
  for (let i = 0; i < steps; i++) { player.x += player.vx * dt / steps; player.z += player.vz * dt / steps; collide(); }

  const v = Math.hypot(player.vx, player.vz), before = Math.floor(player.bob / Math.PI);
  player.bob += v * dt * 4.2;
  if (v > 0.6 && Math.floor(player.bob / Math.PI) !== before) Sound.step();
  camera.position.set(player.x, EYE + Math.sin(player.bob * 2) * 0.012 * Math.min(v, 2), player.z);
  camera.rotation.set(player.pitch, player.yaw, Math.sin(player.bob) * 0.003 * v);
}

function currentRoom() {
  if (player.z < -2.6) return 'lift';
  if (player.z > 2.6) return 'bath';
  return player.x < 3.1 ? 'living' : player.x < 7.3 ? 'kitchen' : 'landing';
}
