/* ============================================================
   EFFECTS – how the 3D world changes when a puzzle is solved.
   now = false : just solved -> animate + sound + line
   now = true  : loading a save -> jump straight to the result
   ============================================================ */
const tweens = [];
/* step(k) is called every frame with k from 0 to 1. */
function tween(seconds, step, done) { tweens.push({ time: 0, seconds, step, done }); }
function updateTweens(dt) {
  for (const w of [...tweens]) {
    w.time += dt; const k = Math.min(1, w.time / w.seconds); w.step(k);
    if (k === 1) { tweens.splice(tweens.indexOf(w), 1); w.done?.(); }
  }
}
const ease = k => k * k * (3 - 2 * k);
function move(vector, axis, to, seconds, now) {
  if (now) { vector[axis] = to; refreshShadows(); return; }
  const from = vector[axis];
  tween(seconds, k => { vector[axis] = from + (to - from) * ease(k); refreshShadows(); });
}
function jiggle(o) { const x = o.position.x; tween(0.3, k => { o.position.x = x + Math.sin(k * 40) * 0.006 * (1 - k); }, () => { o.position.x = x; }); }
/* Opens and slides shut by itself, so it never hides the drawer below. */
function slideDrawer(id) {
  const z = W[id].position; if (z.z > 0) return;
  Sound.drawer(); move(z, 'z', 0.27, 0.7); setTimeout(() => move(z, 'z', 0, 0.6), 1600);
}
/* Show a found object for a moment, then the player takes it. */
function take(o, now) { if (now) { o.visible = false; return; } o.visible = true; setTimeout(() => { o.visible = false; }, 1900); }
function success(line, sound) { sound?.(); Sound.good(); say(line); }

function hideNeighbour(scare = false) {
  if (!W.neighbour.visible) return;
  W.neighbour.visible = false; game.ghost = null; game.blackout = 0.25; if (scare) Sound.scare();
}

const EFFECTS = {
  painting(now) {
    W.portrait.repaint((c, w, h) => drawPortrait(c, w, h, true));
    if (!now) { game.blackout = 0.2; success('s_paint', () => Sound.scare()); setTimeout(() => { if (once('s_writeIt')) save(); }, 6000); }
  },
  clock(now) {
    const { h, m } = CONFIG.fallTime; game.minutes = (h % 12) * 60 + m; setHands(game.minutes);
    move(W.clockDoor.rotation, 'y', -1.7, 1, now); if (!now) success('s_clock', () => Sound.creak());
  },
  drawer(now) { move(W.drawer2.position, 'z', 0.28, 0.9, now); take(W.tapeMesh, now); if (now) state.notes.includes('tapebox') || state.notes.push('tapebox'); if (!now) success('s_drawer', () => Sound.drawer()); },
  tv(now) { game.tapeIn = true; W.vcrLed.material.emissive.set(0x35ff50); addNote('screen'); game.tvKnobs = { tracking: CONFIG.tv.tracking, hold: CONFIG.tv.hold, contrast: CONFIG.tv.contrast }; showTVKnobs(); if (!now) success('s_tv'); },
  phone(now) {
    move(W.kdoor.rotation, 'y', 1.75, 1.8, now); W.kdoorBlock.on = false;
    if (now) return;
    success('s_phone', () => { Sound.voice(); Sound.door(); }); game.ghost = 'door'; showNeighbour(6.3, 1.45, -2, 1.45);
  },
  book(now) { move(W.redbook.position, 'z', 0.1, 0.5, now); if (!now) success('s_book', () => Sound.place()); },
  jar(now) {
    W.fuseMesh.visible = false;
    const L = W.jarLid, rest = () => { L.position.set(0.03, 0.217, 0.012); L.rotation.set(0.1, 0, -0.38); };   // it ends up askew on the open jar
    if (now) return rest();
    const y = L.position.y; tween(0.7, k => { L.position.y = y + Math.sin(k * Math.PI) * 0.22; L.rotation.x = k * 6.28; }, rest); success('s_jar', () => Sound.play('pop', { vol: 0.8 }));
  },
  fuse(now) { game.fuseIn = true; game.breakers = [...ANSWERS.breakers]; game.breakers.forEach((_, i) => showBreaker(i, now)); W.fuseLed.material.emissive.set(0x35ff50); game.light = true; if (!now) success('s_fuse', () => Sound.spark()); },
  stove(now) {
    for (const n in game.knobs) { game.knobs[n] = ANSWERS.bones[n]; showKnob(n); }
    move(W.oven.rotation, 'x', 1.45, 0.9, now); take(W.boneFish, now); if (!now) success('s_oven', () => Sound.play('oven', { vol: 0.7 }));
  },
  fridge(now) { move(W.fridgeDoor.rotation, 'y', -1.75, 1.1, now); take(W.crankMesh, now); if (!now) success('s_fridgeOk', () => Sound.play('fridge', { vol: 0.8 })); },
  safe(now) { move(W.safeDoor.rotation, 'y', -1.8, 1, now); take(W.keyMesh, now); if (!now) success('s_safe', () => Sound.metal()); },
  frontdoor(now) { move(W.fdoor.rotation, 'y', 1.75, 1.6, now); W.fdoorBlock.on = false; if (!now) success('s_fdoorOpen', () => { Sound.metal(); Sound.door(); }); },
  bmirror(now) { addNote('mirrored'); if (!now) clearGlass(); if (!now) success('s_bmirror', () => Sound.play('breath', { vol: 0.6 })); },
  pipes(now) {
    game.turned = [...ANSWERS.valves]; showValves(true);                    // they stay turned
    if (now) { W.water.visible = false; return; }
    success('s_pipes', () => Sound.play('drain', { vol: 0.9 })); move(W.water.position, 'y', 0.18, 2.6); setTimeout(() => { W.water.visible = false; Sound.play('drain', { vol: 0.7, rate: 0.7 }); take(W.stampMesh); }, 2700);
  },
  mail(now) { move(W.box9.rotation, 'y', -2.15, 1, now); if (!now) success('s_mail', () => Sound.metal()); },
  crank(now) {
    W.crankHandle.visible = true; game.charge = 1; W.gauge.scale.x = 1; drawFloor('0'); W.ringMeshes.forEach(m => { m.emissiveIntensity = 0.25; });
    if (!now) { hideNeighbour(true); success('s_crank'); }
  },
  rings(now) {
    const open = () => { drawFloor('9'); W.liftBlock.on = false; game.cabinOn = true; move(W.liftL.position, 'x', -0.7, 1.8, now); move(W.liftR.position, 'x', 0.7, 1.8, now); };
    if (now) return open();
    success('s_rings', () => Sound.liftMove(5)); let f = -1;
    tween(4.5, k => { const n = Math.floor(k * 9); if (n !== f) { f = n; drawFloor(n); } }, () => { Sound.play('liftOpen', { vol: 0.7, at: new THREE.Vector3(10, 1, -2.6) }); open(); });
  },
  offerings(now) {
    game.slots = [...ANSWERS.slots]; drawSlots();
    if (!now) { game.quake = 1; success('s_slots', () => Sound.liftMove(2)); }
  },
  report(now) { if (!now) startEnding(); },
};

/* ---------- the ride down ---------- */
function startEnding() {
  game.mode = 'ending'; document.exitPointerLock?.(); updateHud(); clearSave(); player.flashOn = false;
  const yaw0 = Math.atan2(Math.sin(player.yaw), Math.cos(player.yaw)), yaw1 = yaw0 < 0 ? -Math.PI : Math.PI, p0 = player.pitch, x0 = player.x, z0 = player.z;
  showNeighbour(10, -1.35, 10, -4); W.cageBird.visible = false;                         // the cage is empty now
  tween(2.4, k => { const e = ease(k); player.yaw = yaw0 + (yaw1 - yaw0) * e; player.pitch = p0 * (1 - e); player.x = x0 + (10 - x0) * e; player.z = z0 + (-3.75 - z0) * e; }, () => {
    tween(1.2, () => {}, () => {
      Sound.play('liftClose', { vol: 0.8 }); move(W.liftL.position, 'x', -0.25, 2); move(W.liftR.position, 'x', 0.25, 2);
      tween(2.6, () => {}, () => {
        W.neighbour.visible = false; $('counter').hidden = false; Sound.liftMove(9); let last = 10;
        tween(9, k => { game.quake = 0.25; const n = Math.max(0, 9 - Math.floor(k * 10)); if (n !== last) { last = n; $('counter').textContent = n; Sound.ratchet(); if (n % 3 === 0) game.blackout = 0.15; } }, () => {
          $('counter').hidden = true; game.quake = 0; Sound.good(); Sound.play('liftOpen', { vol: 0.7 }); $('white').classList.add('on');
          move(W.liftL.position, 'x', -0.7, 2.5); move(W.liftR.position, 'x', 0.7, 2.5); setTimeout(showEnd, 3200);
        });
      });
    });
  });
}
