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
function slideDrawer(id, stay = 1600) {
  const z = W[id].position; if (z.z > 0) return;
  Sound.drawer(); move(z, 'z', 0.27, 0.7); setTimeout(() => move(z, 'z', 0, 0.6), stay);
}
/* Show a found object for a moment, then the player takes it. */
function take(o, now) { if (now) { o.visible = false; return; } o.visible = true; setTimeout(() => { o.visible = false; }, 1900); }
function success(line, sound) { sound?.(); Sound.good(); say(line); }

/* How every dark figure arrives: the lights go off, on, off, half on, and then it is dark for a third of a second.
   In that dark show() is called, and when the light comes back, somebody is standing there. [until this second, how much light] */
const FLICKER = [[0.08, 0.04], [0.2, 1], [0.28, 0.04], [0.42, 0.5], [0.72, 0.02], [0.8, 0.9], [0.87, 0.04], [1.05, 0.7]], ARRIVES = 0.56;
function flicker(show) { game.flick = { time: 0, show }; Sound.play('spark', { vol: 0.3, vary: 0.12, shorten: 0.4, at: null }); }
/* Called every frame; gives back the strength of all lights, 0 – 1. */
function flickerLight(dt) {
  const f = game.flick; if (!f) return 1;
  f.time += dt; if (f.show && f.time > ARRIVES) { const show = f.show; f.show = null; show(); }
  const now = FLICKER.find(([until]) => f.time < until); if (!now) { game.flick = null; return 1; } return now[1];
}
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
  // Opens, shows the tape, and slides shut when the tape is taken: open, it would hide the bottom drawer with the phone order.
  drawer(now) { if (!now) slideDrawer('drawer2', 2300); take(W.tapeMesh, now); if (now) state.notes.includes('tapebox') || state.notes.push('tapebox'); if (!now) success('s_drawer'); },
  tv(now) { game.tapeIn = true; W.vcrLed.material.emissive.set(0x35ff50); addNote('screen'); game.tvKnobs = { tracking: CONFIG.tv.tracking, hold: CONFIG.tv.hold, contrast: CONFIG.tv.contrast }; showTVKnobs(); if (!now) success('s_tv'); },
  phone(now) {
    move(W.kdoor.rotation, 'y', 1.75, 1.8, now); W.kdoorBlock.on = false;
    if (now) return;
    success('s_phone', () => { Sound.voice(); Sound.door(); }); flicker(() => { game.ghost = 'door'; showNeighbour(6.3, 1.45, -2, 1.45); });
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
    game.strikes.noise = CONFIG.strikes; game.noiseIn = CONFIG.noise.after; save();      // he heard it: the one hunt nobody can miss (hunt.js). Saved like three mistakes, so a reload does not skip it
    success('s_pipes', () => Sound.play('drain', { vol: 0.9 })); move(W.water.position, 'y', 0.18, 2.6); setTimeout(() => { W.water.visible = false; Sound.play('drain', { vol: 0.7, rate: 0.7 }); take(W.stampMesh); }, 2700);
  },
  mail(now) { move(W.box9.rotation, 'y', -2.15, 1, now); if (!now) success('s_mail', () => Sound.metal()); },
  crank(now) {
    game.crankIn = true; game.charge = 1; W.gauge.visible = true; W.gauge.scale.x = 1; drawFloor('0'); W.ringMeshes.forEach(m => { m.emissiveIntensity = 0.25; });
    if (!now) { hideNeighbour(true); success('s_crank'); }
  },
  rings(now) {
    const open = () => { drawFloor('9'); W.liftBlock.on = false; game.cabinOn = true; move(W.liftL.position, 'x', -0.7, 1.8, now); move(W.liftR.position, 'x', 0.7, 1.8, now); };
    if (now) return open();
    success('s_rings', () => Sound.liftMove(5)); let f = -1;
    tween(4.5, k => { const n = Math.floor(k * 9); if (n !== f) { f = n; drawFloor(n); } }, () => { Sound.play('liftOpen', { vol: 0.7, at: new THREE.Vector3(10, 1, -2.6) }); open(); });
  },
  offerings(now) {
    game.slots = [...ANSWERS.slots]; drawSlots(); W.mirrorTexture.repaint(drawLiftMirror);      // now the mirror shows who is who
    if (!now) { game.quake = 1; success('s_slots', () => Sound.liftMove(2)); }
  },
  report(now) { if (!now) startEnding(); },
  // ----- optional: the way to flat 38 -----
  mat38(now) {
    take(W.wrongKey, now); W.doormat.position.x = 7.43; if (now) return; W.doormat.position.x = 7.63;
    say('s_doormat'); Sound.paper(); tween(1, k => { W.doormat.rotation.z = Math.sin(k * Math.PI) * 0.35; W.doormat.position.x = 7.63 - 0.2 * ease(k); refreshShadows(); }, () => { W.doormat.rotation.z = 0; });
  },
  stairs(now) {
    W.padlock.visible = false; W.gateBlock.on = false; W.gateOpen.on = true; move(W.gate.rotation, 'y', GATE_OPEN, 1.6, now);
    if (!now) success('s_gateOpen', () => { Sound.metal(); Sound.play('gate', { vol: 0.6 }); });
  },
  wall38(now) {
    const gone = () => { W.bricks.visible = false; W.wallBlock.on = false; refreshShadows(); };
    if (now) return gone();
    game.busy = true; for (const d of [1, 1.6, 2.2]) Sound.play('knock', { vol: 0.9, rate: 0.7, delay: d, at: W.bricks.getWorldPosition(new THREE.Vector3()) });       // three knocks answer
    tween(3.1, () => {}, () => { game.blackout = 0.7; gone(); game.busy = false; Sound.scare(); say('s_wallOpen'); });
  },
  call38(now) { if (!now) { Sound.good(); setTimeout(() => say('s_called'), 2500); } },
};

/* ---------- the endings ----------
   The report (overlays.js) chooses one: 1 = the truth, 2 = the lie, signed twice, 3 = the truth after the call in flat 38.
   await film(3) means: wait 3 seconds. The second argument is a step like in tween(). */
const film = (seconds, step = () => {}) => new Promise(done => tween(seconds, step, done));
/* The camera is led to x, z and turns to yaw, the shorter way round. */
function lead(x, z, yaw, seconds) {
  const from = { ...player }, turn = Math.atan2(Math.sin(yaw - from.yaw), Math.cos(yaw - from.yaw));
  return film(seconds, k => { const e = ease(k); player.x = from.x + (x - from.x) * e; player.z = from.z + (z - from.z) * e; player.yaw = from.yaw + turn * e; player.pitch = from.pitch * (1 - e); });
}
/* open = 0.7 or 0.25: how far from the middle each door stands */
function moveDoors(to, seconds) { Sound.play(to > 0.5 ? 'liftOpen' : 'liftClose', { vol: 0.8 }); move(W.liftL.position, 'x', -to, seconds); move(W.liftR.position, 'x', to, seconds); }
async function countFloors(floors) {
  game.falling = true;                                              // light slides past the windows in the doors (updateRide)
  for (const n of floors) { drawFloor(n); Sound.ratchet(); if (n % 3 === 0) game.blackout = 0.15; await film(0.9, () => { game.quake = 0.25; }); }
  game.falling = false; game.quake = 0;
}
async function startEnding() {
  game.mode = 'ending'; document.exitPointerLock?.(); updateHud(); saveBeforeReport(); addEnding(game.ending); player.flashOn = false;
  if (game.ending === 1) { showNeighbour(10, -1.35, 10, -4); W.cageBird.visible = false; }                        // he stands outside, and the cage is empty now
  await lead(10, game.ending === 3 ? -4.1 : -3.75, Math.PI, 2.4); await film(1.2);
  moveDoors(0.25, 2); await film(2.6);
  W.neighbour.visible = false; Sound.liftMove(9);
  if (game.ending === 2) await endInFlat37(); else if (game.ending === 3) await endWithTheThree(); else await endInTheMorning();
  showEnd();
}
/* Ending 1: the ground floor, daylight. */
async function endInTheMorning() {
  await countFloors([9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
  showFloor(0); Sound.good(); moveDoors(0.7, 2.5); await film(3); $('white').classList.add('on'); await lead(10, -0.9, Math.PI, 3.4);      // you look at it, then you walk out
}
/* Ending 3: the three ride down with you. The lift stops where each of them lives. */
async function endWithTheThree() {
  const places = { bird: 9.55, fish: 10, deer: 10.45 }, home = who => CONFIG.tenants[who].floor;
  for (const who in places) { const r = W.rider[who]; r.position.set(places[who], 0, -2.95); r.rotation.y = Math.atan2(player.x - places[who], player.z + 2.95); }       // between you and the doors, facing you
  MAT.riderEye.color.set(0xf3dcae);                                                                                          // this time their eyes are not red
  flicker(() => { W.riders.visible = true; Sound.play('breath', { vol: 0.4, at: null }); }); await film(2.4);
  let floor = 9;
  for (const who of Object.keys(places).sort((a, b) => home(b) - home(a))) {
    const down = []; while (floor > home(who)) down.push(--floor); await countFloors(down); showFloor(floor);
    say(t('n_' + who), true); moveDoors(0.7, 1.6); await film(1.8);
    const r = W.rider[who], x = r.position.x, turn = r.rotation.y, step = Math.PI * 9;                                                             // turns round, walks out
    move(W.homeDoor[floor].rotation, 'y', 1.5, 1.2); Sound.creak(); await film(0.9, k => { r.rotation.y = turn * (1 - ease(k)); });
    await film(3, k => { r.position.set(x + (10 - x) * Math.min(1, k * 3), Math.abs(Math.sin(k * step)) * 0.02, -2.95 + k * 4.7); });      // home, through their own door
    move(W.homeDoor[floor].rotation, 'y', 0, 0.8);
    moveDoors(0.25, 1.4); await film(1.6); r.visible = false;
  }
  await countFloors([1, 0]); showFloor(0, true); Sound.good(); moveDoors(0.7, 2.5); await film(3.2); $('white').classList.add('evening', 'on'); Sound.knock(); await lead(10, -0.9, Math.PI, 3.4);
}
/* Ending 2: the lift does not stop at 0. The doors open on the living room where the game began. */
async function endInFlat37() {
  await countFloors([9, 8, 7, 6, 5, 4, 3, 2, 1, 0, '−1', '−2', '−3']);
  Sound.thud(); game.flat37 = true; W.kdoor.visible = false;                              // the open kitchen door would reach into the lift
  for (const o of landingParts()) o.visible = false;
  // The whole room is turned and put in front of the lift, with its two lamps
  W.living.position.set(8.6, 0, 0.62); W.living.rotation.y = Math.PI / 2; W.lampLight.position.set(6.5, 1.55, 3.22); W.tvLight.position.set(7.6, 0.95, -1.48); refreshShadows();
  await film(0.8); moveDoors(0.7, 2.5); await film(4);
  await lead(9.98, -3.55, Math.PI / 2, 2);                                      // the mirror: the cage is on your head...
  await film(1); Sound.metal(); await film(0.5, k => { W.selfParts.leaf.rotation.y = CAGE_OPEN * (1 - ease(k)); }); await film(2.4);      // ...and its door shuts
  $('dark').classList.add('on'); await film(1);
}
