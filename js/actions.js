/* ============================================================
   ACTIONS – what each 3D object does for each event type.
   ACTIONS[event type][object id] = function
   The delegated listener in events.js looks functions up here.
   ============================================================ */
const readNote = key => () => { Sound.paper(); openNote(key); };
const speak = (key, sound) => () => { sound?.(); say(key); };

/* All the wrong books share one function; the listener on #world tells them apart by event.target. */
const forOtherBooks = action => Object.fromEntries(CONFIG.books.map((_, i) => ['book' + i, action]));
function wrongBook(e) { const b = W.books[e.target.dataset.id]; move(b.position, 'z', 0.05, 0.15); setTimeout(() => move(b.position, 'z', 0, 0.25), 260); Sound.click(); say(isSolved('book') ? 's_bookDone' : 's_bookWrong'); }

const ACTIONS = {
  /* ---------------- simple clicks ---------------- */
  click: {
    letter: readNote('letter'), notebook: () => openBook(), recipe: readNote('recipe'), notice: readNote('notice'),
    ridelog: readNote('ridelog'),
    // Pictures: the camera leans in, no window (hunt.js -> inspect)
    calendar: () => { inspect('calendar', 'b_calendar'); addNote('calendar'); },
    chalk: () => { inspect('chalk'); addNote('chalk'); },
    painting: () => (isSolved('painting') ? inspect('painting') : say('s_paintMove')),
    clock: () => say(isSolved('clock') ? 's_clock' : 's_clockHold'),
    drawer1: () => { slideDrawer('drawer1'); say('s_drawer1'); setTimeout(readNote('photo'), 500); },
    drawer2: () => { if (isSolved('drawer')) return slideDrawer('drawer2'); Sound.locked(); jiggle(W.drawer2); say('s_drawer2'); },      // empty now, but it still opens
    drawer3: () => { slideDrawer('drawer3'); say('s_drawer3'); setTimeout(readNote('torn'), 600); },
    books: () => say('s_books'), ...forOtherBooks(() => { Sound.paper(); say('s_book1'); }),
    redbook: () => { if (!isSolved('book')) { Sound.click(); say('s_book1'); } },
    radio: () => { Sound.static(); Sound.voice(); say('s_radio'); },
    window: speak('s_window', () => Sound.creak()),
    vcr: insertTape,
    tv: () => { if (game.tapeIn) openTV(); else { Sound.static(); say('s_tvOff'); } },
    phone: () => openPhone(),
    kdoor: () => { if (isSolved('phone')) swingDoor('kdoor'); else { Sound.locked(); jiggle(W.kdoor); say('s_kdoor'); } },
    jar: () => { if (!isSolved('jar')) say('s_jarClick'); },
    jars: () => say('s_jars'),
    plates: () => inspect('plates', 's_plates'),
    fusebox: () => (isSolved('fuse') ? say('s_fuseDone') : insertFuse()), mainlever: pullMain, loadcard: readNote('loadcard'),
    ...Object.fromEntries(CONFIG.fuse.switches.map((_, i) => ['breaker' + i, () => flipBreaker(i)])),
    news: readNote('news'), doormat: liftMat,
    switch: toggleLight,
    stove: () => say('s_stove'), 'knob-bird': () => say('s_stove'), 'knob-fish': () => say('s_stove'), 'knob-deer': () => say('s_stove'),
    oven: () => { if (!isSolved('stove')) { Sound.metal(); say('s_ovenShut'); } },
    fridge: () => { if (!isSolved('fridge')) say('s_fridge'); },
    safe: () => { if (!isSolved('safe')) openSafe(); },
    sink: speak('s_sink', () => Sound.play('drip')),
    fdoor: () => { if (isSolved('frontdoor')) swingDoor('fdoor'); else if (!solve('frontdoor')) { Sound.locked(); say('s_fdoor'); } },
    mail: () => openMail(),
    crankbox: placeCrank,
    rings: () => (isSolved('crank') ? openRings() : (Sound.thud(), say('s_ringsOff'))),
    liftdoor: () => { if (!isSolved('rings')) { Sound.metal(); say('s_liftShut'); } },
    gate: () => { if (isSolved('stairs')) return swingDoor('gate'); if (solve('stairs')) return; Sound.play('gate', { vol: 0.35 }); say('s_gate'); },
    bricks: knockBricks, receiver: () => { if (isSolved('call38')) say('s_called'); },
    mirror: () => { inspect('mirror'); if (!once('s_three')) say('b_cabin'); addNote('cabin'); },
    // Hiding places. In two of them there is a memory (hunt.js).
    wardrobe: () => enterHiding('wardrobe'), undertable: () => enterHiding('undertable'), curtain: () => enterHiding('curtain'), locker: () => enterHiding('locker'),
    // Hot water: switch outside -> boiler -> red tap -> steam
    bswitch: toggleBoiler, boiler: () => say(game.heat >= 1 ? 's_boilerHot' : game.boiler ? 's_boilerWarm' : 's_boilerOff'), taphot: openHotTap, tapcold: () => { Sound.play('squeak', { vol: 0.4 }); Sound.play('drip', { delay: 0.4 }); say('s_cold'); },
    // Red herrings and the cage
    cage: takeBack, plank: liftPlank, kclock: () => say('s_kclock'), cupboard: knockCupboard, cistern: openCistern, firebox: pullLever,
    bdoor: openBathDoor, tub: () => say(isSolved('pipes') ? 's_tubEmpty' : 's_tub'), bmirror: () => openBathMirror(),
    valve1: valveClick, valve2: valveClick, valve3: valveClick, valve4: valveClick,
    slot0: () => useSlot(0), slot1: () => useSlot(1), slot2: () => useSlot(2), slot3: () => useSlot(3), slot4: () => useSlot(4),
    board: () => (canSolve('report') ? openReport() : say(isSolved('offerings') ? 's_needStamp' : 's_board')),
  },

  /* ---------------- double click ---------------- */
  dblclick: {
    redbook: () => solve('book'), ...forOtherBooks(wrongBook),
    // Combination: wheel on three knobs FIRST, then a double click on the oven.
    oven: () => {
      if (isSolved('stove')) return;
      const right = Object.keys(game.knobs).every(n => game.knobs[n] === ANSWERS.bones[n]);
      if (!answer('stove', right, 's_ovenBad')) jiggle(W.oven);
    },
  },

  /* ---------------- right click ---------------- */
  contextmenu: {
    drawer2: () => {
      if (isSolved('drawer')) return;
      if (!solve('drawer')) { Sound.locked(); jiggle(W.drawer2); say('s_drawer2key'); }
    },
    valve1: undoValve, valve2: undoValve, valve3: undoValve, valve4: undoValve,
  },

  /* ---------------- hold the mouse button on the jar... ---------------- */
  mousedown: {
    jar: e => { if (e.button === 0 && canSolve('jar')) { game.shake = { count: 0, dir: 0, path: 0 }; player.lookLocked = true; Sound.play('jar', { vol: 0.6 }); } },
    receiver: e => { if (e.button === 0) pickUp(); },
    valve1: () => holdValve(1), valve2: () => holdValve(2), valve3: () => holdValve(3), valve4: () => holdValve(4),
  },

  /* ---------------- wheel ---------------- */
  wheel: {
    clock: e => { if (game.clockHeld) turnClock(wheelSteps(e)); else say(isSolved('clock') ? 's_clock' : 's_clockHold'); },
    'knob-bird': e => turnKnob('bird', e), 'knob-fish': e => turnKnob('fish', e), 'knob-deer': e => turnKnob('deer', e),
  },

  /* ---------------- keyboard while looking at an object ---------------- */
  keydown: {
    clock: e => {
      if (isSolved('clock')) return;
      if (e.code === 'KeyR') holdClock(true);
      if (game.clockHeld && e.code === 'ArrowUp') turnClock(1);
      if (game.clockHeld && e.code === 'ArrowDown') turnClock(-1);
    },
    fridge: e => {
      if (e.repeat || isSolved('fridge') || !['ArrowUp', 'ArrowDown'].includes(e.code)) return;
      game.arrows.push(e.code);
      Sound.tone(e.code === 'ArrowUp' ? 330 : 220, 0.25, { type: 'triangle' });
      say(game.arrows.map(a => (a === 'ArrowUp' ? '↑' : '↓')).join(' '), true);
      if (game.arrows.length < ANSWERS.arrows.length) return;
      const right = game.arrows.every((a, i) => a === ANSWERS.arrows[i]);
      game.arrows = [];
      if (!answer('fridge', right, 's_fridgeBad')) jiggle(W.fridgeDoor);
    },
    crankbox: turnCrank,
  },
  keyup: {
    // Letting go of R = "this is my answer".
    clock: e => { if (e.code === 'KeyR' && game.clockHeld) { holdClock(false); checkClock(); } },
  },

  /* ---------------- looking at / looking away ---------------- */
  mouseover: {
    jar: () => rattleJar(0.5),
    painting: () => { if (!isSolved('painting')) game.gaze = 0.001; },
  },
  mouseout: {
    fridge: () => { if (game.arrows.length) { game.arrows = []; say('s_fridgeForgot'); } },              // nothing on the door shows the arrows, so they reset
    valve1: () => releaseValve(), valve2: () => releaseValve(), valve3: () => releaseValve(), valve4: () => releaseValve(),
    painting: () => { game.gaze = 0; }, bricks: () => { game.wallKnocks = 0; }, receiver: () => hangUp(), clock: () => holdClock(false) },          // looking away is not an answer, the hands just stay
};

/* ---------- PUZZLE: portrait (time + no mousemove) ---------- */
function gazeMoved(e) {
  if (game.gaze && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) { if (game.gaze > 1.2) say('s_paintMove'); game.gaze = 0.001; }
}
function updateGaze(dt) {
  if (!game.gaze || !focusEl) return;
  const before = Math.floor(game.gaze); game.gaze += dt;
  if (Math.floor(game.gaze) > before) Sound.tone(70, 0.2, { vol: 0.35, to: 45 });     // he counts
  if (game.gaze >= CONFIG.gazeSeconds) { game.gaze = 0; solve('painting'); }
}

/* ---------- PUZZLE: clock (hold R + wheel, then release R) ---------- */
/* While you hold the hands your view stands still, so it cannot slip off the clock. */
function holdClock(on) { if (on === game.clockHeld) return; game.clockHeld = player.lookLocked = on; }
/* Up = forward, like the arrow keys. Browsers count the wheel in pixels (0) or in lines (1, Firefox),
   and one notch is 100 to 130 pixels. So: everything to pixels, and one notch is never more than 2 steps. */
function wheelSteps(e) { return clamp(-e.deltaY * (e.deltaMode ? 34 : 1) / 50, -2, 2); }
function turnClock(steps) {
  if (isSolved('clock')) return;
  game.clockRest += steps; const whole = Math.trunc(game.clockRest); game.clockRest -= whole;
  if (!whole) return;
  game.minutes = (game.minutes + whole * 5 + 720) % 720;                             // 5 minutes per step
  Sound.ratchet();
}
/* game.minutes is where the hands should be; every frame they move closer to it, the shorter way round. */
function updateClock(dt) {
  const left = ((game.minutes - game.handsAt + 1080) % 720 + 720) % 720 - 360; if (!left) return;
  setHands(Math.abs(left) < 0.2 ? game.minutes : game.handsAt + left * Math.min(1, dt * (game.clockHeld ? 14 : 4)));
}
function setHands(min) { game.handsAt = min; W.minuteHand.rotation.z = -min / 60 * Math.PI * 2; W.hourHand.rotation.z = -min / 720 * Math.PI * 2; }
function checkClock() {
  if (isSolved('clock') || game.minutes === 0) return;
  const target = (CONFIG.fallTime.h % 12) * 60 + CONFIG.fallTime.m;
  const right = Math.abs(game.minutes - target) <= 5, odd = CONFIG.decoys.clock;
  if (game.minutes === (odd.h % 12) * 60 + odd.m) { Sound.voice(); say('s_decoyClock'); }
  else if (answer('clock', right, 's_clockLocked') || right) return;                  // right but too early: the hands stay where they are
  game.minutes = game.clockRest = 0;                                                  // the hands slide back
}

/* ---------- PUZZLE: tape ---------- */
function insertTape() {
  if (game.tapeIn) return openTV();
  if (!has('tape')) return say('s_vcrNone');
  game.tapeIn = true; Sound.place(); Sound.static(); say('s_vcr'); addNote('tapebox');
}

/* ---------- PUZZLE: jar (mousedown + shaking mousemove, before mouseup) ---------- */
const JAR_LID_Y = 0.2075, SWING = 15;          // SWING = how many pixels to one side count as one shake
/* A fast mouse sends many tiny events (1-2 px), a slow one a few big ones. So we do not look at one event: we add them up.
   "path" slides between -SWING/2 and +SWING/2. Reaching the other end means the hand has changed direction. */
function shakeJar(e) {
  const s = game.shake; if (!s) return;
  const end = SWING / 2; s.path = THREE.MathUtils.clamp(s.path + e.movementX, -end, end);
  W.jar.rotation.z = s.path / end * 0.3;
  const dir = Math.abs(s.path) === end ? Math.sign(s.path) : 0;
  if (!dir || dir === s.dir) return;
  s.dir = dir; if (s.count % 4 === 3) Sound.play('jar', { vol: 0.6, vary: 0.2 });
  W.jarLid.position.y = JAR_LID_Y + s.count * 0.0035;                                  // the lid visibly climbs
  if (++s.count >= CONFIG.shakesNeeded) { releaseJar(); solve('jar'); }
}
/* The clue: metal knocks on the glass. Loud when you look at the jar, quiet every 6-8 seconds while you stand near it. */
function rattleJar(vol) {
  const now = performance.now(); if (isSolved('jar') || game.shake || now - (game.rattled || -1e4) < 1000) return; game.rattled = now;
  const at = W.jar.getWorldPosition(new THREE.Vector3()); Sound.play('jar', { vol, vary: 0.2, at }); game.jarTime = 6 + Math.random() * 2;
  tween(0.6, k => { if (!game.shake) W.jar.rotation.z = Math.sin(k * 22) * 0.09 * (1 - k); });
  tween(1.1, k => { W.fuseMesh.material.emissiveIntensity = 0.35 + 1.3 * Math.sin(k * Math.PI); });                    // the fuse glints inside
}
function updateJar(dt) {
  if (isSolved('jar') || game.mode !== 'play' || game.hunt) return;
  const at = W.jar.getWorldPosition(new THREE.Vector3()); if (Math.hypot(at.x - player.x, at.z - player.z) > 2 || currentRoom() !== 'kitchen') return;
  game.jarTime -= dt; if (game.jarTime <= 0) rattleJar(0.18);
}
function releaseJar() { if (!game.shake) return; game.shake = null; player.lookLocked = false; W.jar.rotation.z = 0; if (!isSolved('jar')) W.jarLid.position.y = JAR_LID_Y; }

/* ---------- PUZZLE: stove ---------- */
function turnKnob(name, e) {
  if (isSolved('stove')) return;
  const now = performance.now(); if (now - game.knobTime < 90) return; game.knobTime = now;   // trackpads send many events
  const v = game.knobs[name] = (game.knobs[name] + (e.deltaY > 0 ? 1 : -1) + 7) % 7;
  showKnob(name); Sound.ratchet(); say(`${t('a_' + name)}: ${v}`, true);
}
function showKnob(name) {
  const v = game.knobs[name]; W.knobs[name].rotation.z = -v * 0.75;
  W.burners[Object.keys(W.knobs).indexOf(name)].emissiveIntensity = v * 0.35;
}

/* ---------- PUZZLE: fuse box (fuse + the right switches FIRST, then the big lever) ---------- */
const fuseIn = () => game.fuseIn && has('fuse');
function insertFuse() {
  if (fuseIn()) return say('s_fuseIn');
  if (!has('fuse')) { Sound.spark(); return say('s_fuseNone'); }
  game.fuseIn = true; Sound.place(); say('s_fuseIn'); updateHud();
}
/* The little window above each switch: bright green = on, dark red = off. */
function showBreaker(i, now) {
  const m = W.flags[i].material, on = game.breakers[i]; move(W.breakers[i].rotation, 'x', on ? -0.8 : 0.8, 0.12, now);
  m.color.set(on ? 0x2f8f3a : 0x4a120c); m.emissive.set(on ? 0x2fd044 : 0x2a0503);
}
function flipBreaker(i) {
  if (isSolved('fuse')) return say('s_fuseDone');
  game.breakers[i] = !game.breakers[i]; showBreaker(i);
  Sound.switch(); const on = CONFIG.fuse.switches.filter((_, k) => game.breakers[k]); say(on.length ? `${on.join(' + ')} A` : '0 A', true);        // what is on. The sum is the player's job.
}
function pullMain() {
  if (isSolved('fuse')) return say('s_fuseDone');
  if (!fuseIn()) { Sound.metal(); return insertFuse(); }
  tween(0.5, k => { W.mainLever.rotation.x = Math.sin(k * Math.PI) * 0.8; }); Sound.metal();
  if (game.breakers.every((on, i) => on === ANSWERS.breakers[i])) return answer('fuse', true);
  const { switches, amps, up } = CONFIG.fuse, on = switches.filter((_, i) => game.breakers[i]), sum = on.reduce((a, b) => a + b, 0);
  if (!on.length) return say('s_fuseZero');
  Sound.spark(); if (sum === amps && on.length !== up) return say('s_decoyFuse');
  wrong('fuse', sum > amps ? 's_fuseHigh' : 's_fuseLow');
}

/* ---------- light switch ---------- */
function toggleLight() {
  Sound.switch();
  if (!isSolved('fuse')) return say('s_switchDark');
  game.light = !game.light; W.switchKey.rotation.x = game.light ? 0 : 0.5;
  if (game.light) { if (game.ghost === 'dark') hideNeighbour(); return; }
  say(player.flashOn ? 's_flashGlow' : 's_lightOff');
  if (!isSolved('safe')) flicker(() => { if (game.light) return; game.ghost = 'dark'; showNeighbour(6.75, -1.6, 4.5, 1.6); });
}
const kitchenIsDark = () => isSolved('fuse') && !game.light && !player.flashOn;

/* ---------- PUZZLE: generator (Q, E, Q, E... before the charge drains) ---------- */
const crankIn = () => game.crankIn && has('crank');
function placeCrank() {
  if (isSolved('crank')) return;
  if (!canSolve('crank')) return say('s_crankNone');
  if (!crankIn()) { game.crankIn = true; Sound.place(); updateHud(); save(); }
  say('s_crankHow');
}
function turnCrank(e) {
  if (e.repeat || !['KeyQ', 'KeyE'].includes(e.code) || isSolved('crank')) return;
  if (!crankIn()) return say(canSolve('crank') ? 's_crankFirst' : 's_crankNone');
  if (e.code === game.lastCrank) return;                                              // must alternate
  game.lastCrank = e.code; game.charge += 1 / CONFIG.crankTurns; game.crankAngle -= Math.PI; Sound.play('crank', { vol: 0.6, rate: 0.8 + game.charge * 0.5 });
  if (game.charge > 0.25 && game.charge < 0.33) say('s_crankSlow');
  if (game.charge >= 1) { solve('crank'); return; }
  const spots = [[0.75, 8.6, -0.35], [0.5, 8.5, 0.6], [0.25, 8, 1.4]];
  const spot = spots.find(s => game.charge >= s[0]);
  if (spot && game.ghostSpot !== spot[0]) { game.ghostSpot = spot[0]; flicker(() => { if (isSolved('crank')) return; game.ghost = 'crank'; showNeighbour(spot[1], spot[2], player.x, player.z); }); }
}

/* ---------- PUZZLE: three figures (number key FIRST, then click a hollow) ---------- */
const FIGURES = ['bird', 'fish', 'deer'];
function pickFigure(n) {
  const fig = FIGURES[n];                                                              // every figure keeps its own number
  if (has(fig) && !game.slots.includes(fig) && !isSolved('offerings')) { game.held = fig; Sound.click(); updateHud(); }
}
function useSlot(i) {
  if (isSolved('offerings')) return;
  if (game.slots[i]) { game.slots[i] = null; Sound.click(); }
  else if (game.held) { game.slots[i] = game.held; game.held = null; Sound.place(); }
  else return say(inventory().some(x => FIGURES.includes(x)) ? 's_slotPick' : 's_slotNone');
  drawSlots(); updateHud();
  if (game.slots.filter(Boolean).length < 3) return;                                   // two hollows stay empty
  const right = game.slots.every((s, n) => s === ANSWERS.slots[n]); if (right) return answer('offerings', true);
  game.busy = true;
  setTimeout(() => { game.busy = false; game.slots = [null, null, null, null, null]; drawSlots(); updateHud(); game.quake = 0.6; answer('offerings', false, 's_slotBad'); }, 700);
}
function drawSlots() {
  W.slots.forEach((s, i) => { if (s.userData.fig) { s.remove(s.userData.fig); s.userData.fig = null; } if (game.slots[i]) s.userData.fig = boneFigure(s, game.slots[i], 0, 0.052, 0.043, 0.15); });
}

/* ---------- keys that work everywhere ---------- */
function globalKey(e) {
  switch (e.code) {
    case 'KeyF': player.flashOn = !player.flashOn; Sound.click(); if (kitchenIsDark() && currentRoom() === 'kitchen') say('s_lightOff'); break;
    case 'Tab': case 'KeyJ': openJournal(); break;
    case 'KeyH': showHint(); break;
    case 'KeyK': openControls(); break;
    case 'KeyN': openBook(); break;
    case 'KeyL': game.log = !game.log; $('log').hidden = !game.log; break;
    case 'Digit1': case 'Digit2': case 'Digit3': pickFigure(Number(e.code.slice(-1)) - 1); break;
  }
}
/* Hints never name a key, a click or an answer: they only point at what you have not connected yet.
   First H: a nudge, free. H again within 10 seconds: a clue. All clues together count as mistakes on one mechanism called 'hint'
   (wrong() in state.js), so the third one brings the neighbour. A clue you paid for can be read again for free. */
let nudge = { id: null, until: 0 };
function showHint() {
  // Optional puzzles give a hint only on the stairs and in flat 38, where there is nothing else to do.
  const here = currentRoom(), open = Object.keys(PUZZLES).filter(id => canSolve(id) && (!PUZZLES[id].optional || PUZZLES[id].room === here && here !== 'landing')), id = open.find(p => PUZZLES[p].room === here) || open[0];
  if (game.hunt) return say('s_huntHelp');
  if (state.stolen) return say('h_stolen');
  if (!id) return say('s_noHint');
  const asked = state.asked[id] || 0, again = nudge.id === id && performance.now() < nudge.until; nudge = { id, until: performance.now() + 10000 };
  if (asked === 2) return say('h_' + id);                                 // paid already
  if (!again) { if (!asked) { state.asked[id] = 1; state.hints++; save(); } return say(t('n1_' + id) + t('s_askMore'), true); }
  state.asked[id] = 2; state.hints++; wrong('hint', 'h_' + id); if (!game.hunt) say('h_' + id);
}

/* ---------- doors that are not locked any more: a click shuts them, another click opens them ---------- */
const UNLOCKED = { kdoor: () => isSolved('phone'), bdoor: () => game.bathOpen, fdoor: () => isSolved('frontdoor'), gate: () => isSolved('stairs') };
function swingDoor(id) {
  const d = W.doors[id], wasShut = game.shut.includes(id), to = wasShut ? d.open : d.shut;
  if (Math.abs(d.leaf.rotation.y - (wasShut ? d.shut : d.open)) > 0.01) return;                 // it is still moving
  game.shut = wasShut ? game.shut.filter(x => x !== id) : [...game.shut, id]; save();
  if (id === 'gate') Sound.play('gate', { vol: 0.5 }); else if (wasShut) Sound.door(); else { Sound.creak(); Sound.play('thud', { vol: 0.5, rate: 1.2, delay: 0.75 }); }
  move(d.leaf.rotation, 'y', to, 0.9);
}

/* ---------- bathroom door ---------- */
function openBathDoor() {
  if (game.bathOpen) return swingDoor('bdoor');
  if (!isSolved('fuse')) { Sound.locked(); return say('s_bdoor'); }
  game.bathOpen = true; Sound.door(); move(W.bdoor.rotation, 'y', W.doors.bdoor.open, 1.4);
}

/* ---------- hot water for the mirror ---------- */
function toggleBoiler() {
  Sound.switch(); game.boiler = !game.boiler; W.boilerKey.rotation.x = game.boiler ? 0.35 : 0; if (!game.boiler) game.heat = 0; say(game.boiler ? 's_boilerOn' : 's_boilerCut');
}
function openHotTap() {
  Sound.play('squeak', { vol: 0.5 }); tween(0.5, k => { W.taphot.rotation.y = k * 2.4 * (game.hot ? 1 : -1); });
  if (game.hot) { game.hot = false; W.stream.visible = false; return say('s_tapShut'); }
  if (game.heat < 1) { Sound.play('drip', { delay: 0.4 }); return say(game.boiler ? 's_warming' : 's_noHot'); }
  game.hot = true; W.stream.visible = true; Sound.play('drain', { vol: 0.35, rate: 1.25 }); say('s_hot');
}
function updateWater(dt, time) {
  const was = game.heat; if (game.boiler) game.heat = Math.min(1, game.heat + dt / CONFIG.boilerSeconds);
  if (was < 1 && game.heat === 1 && currentRoom() !== 'living') Sound.switch();                   // the thermostat clicks
  W.switchLamp.material.emissiveIntensity = game.boiler ? 1.6 : 0; W.boilerLamp.material.emissiveIntensity = game.boiler && game.heat < 1 ? 1.6 : 0;
  game.steam = THREE.MathUtils.clamp(game.steam + (game.hot ? dt / CONFIG.steamSeconds : -dt / 90), 0, 1);
  updateSteam(dt, time); updateMirror(dt);                            // mirror.js
}

/* ---------- red herrings: always an answer, never a punishment ---------- */
function liftPlank() {
  if (game.plank) return say('s_plank'); game.plank = true; Sound.creak(); say('s_plank');
  // Lifted at one end, turned, and put down on the floor beside the hole
  const p = W.plank.position, q = W.plank.rotation; tween(1.3, k => { const up = Math.sin(Math.min(1, k * 1.05) * Math.PI), e = ease(k); p.y = 0.004 + up * 0.16; q.z = 0.035 * (1 - e) + up * 0.35; p.z = -0.26 * e; p.x = 0.05 * e; q.y = 0.28 * e; refreshShadows(); }, () => { p.y = 0.004; q.z = 0; Sound.play('thud', { vol: 0.35, rate: 1.5 }); });
}
/* A memory opens once, on a calm visit. After that it is in the journal. False = already read, or he is coming. */
function remember(id) { if (remembers(id) || game.hunt) return false; openNote(id); return true; }
function knockCupboard() {
  if (game.card && remember('fishcard')) return;
  Sound.play('knock', { vol: 0.5 }); game.knocks = (game.knocks || 0) + 1; if (game.knocks % 2) return say('s_cupboard');
  setTimeout(() => {
    Sound.play('knock', { vol: 0.9, rate: 0.7, at: new THREE.Vector3(4.55, 1.8, -2.4) }); say('s_cupboardBack'); if (remembers('fishcard') || game.card) return;
    game.card = true; W.fishCard.visible = true; Sound.paper(); tween(0.9, k => { W.fishCard.position.y = 1.5 - 0.57 * k * k; W.fishCard.rotation.z = Math.sin(k * 9) * 0.3 * (1 - k); W.fishCard.rotation.x = -k * 1.5; });     // a card slides out under the door
    setTimeout(() => remember('fishcard'), 1700);
  }, 900);
}
function openCistern() {
  if (!game.cistern) { game.cistern = true; W.pills.visible = true; Sound.metal(); move(W.cisternLid.position, 'x', 0.16, 0.6); move(W.cisternLid.rotation, 'y', 0.35, 0.6); }
  if (remembers('pills') || game.hunt) return say('s_cistern'); setTimeout(() => remember('pills'), 800);
}
function liftMat() {
  if (!solve('mat38')) return say('s_matEmpty');
}
function pullLever() {
  if (game.lever || remembers('request')) { if (!remember('request')) say('s_firebox2'); return; }
  game.lever = true; W.request.visible = true; move(W.request.position, 'y', -0.13, 0.7); Sound.metal(); move(W.fireLever.rotation, 'x', 0.9, 0.3); [0, 0.35, 0.7, 1.05].forEach(d => Sound.play('buzz', { vol: 0.3, delay: d })); say('s_firebox');
  if (!game.hunt) flicker(() => { game.ghost = 'strike'; showNeighbour(11.7, 2.1, player.x, player.z); });
}

/* ---------- OPTIONAL: the bricks in front of flat 38 (three knocks, one for every neighbour) ---------- */
function knockBricks() {
  if (!allMemories()) { Sound.thud(); return say('s_wall'); }
  if (!canSolve('wall38')) { Sound.thud(); return say('s_wallLater'); }
  Sound.play('knock', { vol: 0.8 }); say(t('n_' + ANSWERS.boarding[game.wallKnocks]) + '…', true);                  // looking away starts the count again (mouseout)
  if (++game.wallKnocks === ANSWERS.boarding.length) solve('wall38');
}
/* ---------- OPTIONAL: the call (mousedown on the receiver, hold it, mouseup too early cuts the line) ---------- */
const CALL = { seconds: 8, lines: [[0.6, 'call1'], [4.6, 'call2']] };
function ringPhone(vol) { const at = W.phone38.getWorldPosition(new THREE.Vector3()); for (let i = 0; i < 12; i++) Sound.play('pop', { vol: vol * (i % 2 ? 0.7 : 1), rate: i % 2 ? 2.6 : 3.1, delay: i * 0.07 + (i > 5 ? 0.35 : 0), vary: 0, at }); tween(1.1, k => { if (!game.call) W.receiver.rotation.z = Math.sin(k * 60) * 0.05 * (1 - k); }); }
function pickUp() {
  if (!canSolve('call38')) return;
  game.call = { time: 0, line: 0 }; player.lookLocked = true; player.keys.clear(); Sound.click(); W.receiver.position.y = 0.3; W.receiver.rotation.z = 0.5;
}
function hangUp() {
  if (!game.call) return; game.call = null; player.lookLocked = false; W.receiver.position.y = 0.122; W.receiver.rotation.z = 0; Sound.place();
  if (!isSolved('call38')) { game.ringTime = 1; say('s_cut'); }                                        // no punishment: it just rings again
}
function updateCall(dt) {
  const c = game.call; if (!c) return; if (game.mode !== 'play') return hangUp(); c.time += dt;
  const next = CALL.lines[c.line]; if (next && c.time > next[0]) { c.line++; Sound.voice(); say(next[1]); }
  if (c.time > CALL.seconds) { solve('call38'); hangUp(); }
}

/* ---------- PUZZLE: pipes (press and HOLD a valve; order matters) ---------- */
const KNOCK = 1, SILENCE = 3, TURNED = -Math.PI * 1.25;     // seconds between two knocks, seconds between two rounds, how far a wheel goes
const isTurned = n => game.turned.includes(n);
function holdValve(n) {
  if (isSolved('pipes') || isTurned(n)) return;
  game.valve = { n, time: 0 }; Sound.play('squeak', { vol: 0.6 });
}
function releaseValve() {
  if (game.valve) { game.valve = null; showValves(); }                                 // let go too early: the wheel springs back
  if (game.valveTurned === Infinity) game.valveTurned = performance.now();
}
/* A click also arrives after a long hold. Only a short one means: the player does not know how it works yet. */
function valveClick(e, el) {
  if (performance.now() - (game.valveTurned || -1e4) < 700) return;
  say(isSolved('pipes') ? 's_valveDone' : isTurned(Number(el.dataset.id.slice(5))) ? 's_valveTurned' : 's_valve');
}
/* contextmenu on a turned valve: take back the last turn. The browser menu is stopped with preventDefault(). */
function undoValve(e, el) {
  e.preventDefault(); if (isSolved('pipes') || !isTurned(Number(el.dataset.id.slice(5)))) return;
  game.turned.pop(); game.knockTime = -2; Sound.play('squeak', { vol: 0.6 }); showValves(); sayTurns();
}
const sayTurns = () => say(ANSWERS.valves.map((_, i) => ['–', 'I', 'II', 'III', 'IV'][game.turned[i] || 0]).join(' · '), true);          // four places: how many are still missing
/* The room shows game.turned: a turned wheel stays turned, and its plate has the number of the turn in chalk. */
function showValves(now) {
  W.valves.forEach((v, i) => {
    const turn = game.turned.indexOf(i + 1) + 1, { wheel, tex } = v.userData;
    move(wheel.rotation, 'z', turn ? TURNED : 0, 0.3, now); wheel.position.z = turn ? 0.07 : 0.09;
    if (v.userData.turn !== turn) { v.userData.turn = turn; tex.repaint(c => drawValvePlate(c, i + 1, turn)); }
  });
}
function updatePipes(dt) {
  if (isSolved('pipes')) return;
  if (game.valve && game.mode !== 'play') releaseValve();   // nothing turns while a panel is open
  const v = game.valve;
  if (v) {                                            // turning
    v.time += dt; W.valves[v.n - 1].userData.wheel.rotation.z = TURNED * Math.min(1, v.time / 0.8);
    if (v.time < 0.8) return;
    game.valve = null; game.valveTurned = Infinity; game.turned.push(v.n); game.knockTime = -SILENCE; Sound.play('pipe', { vol: 0.5, at: W.valves[v.n - 1].position });
    showValves(true); sayTurns(); save();
    if (game.turned.length < ANSWERS.valves.length) return;
    if (answer('pipes', game.turned.join() === ANSWERS.valves.join(), 's_valveBad')) return;
    game.turned = []; showValves(); save(); return;           // all four spin back
  }
  if (currentRoom() !== 'bath' || (game.mode !== 'play' && !bookOpen())) return;        // with the notebook open they go on, so you can write the order down
  // The pipes repeat their knocking: one knock every second, then silence.
  const before = Math.floor(game.knockTime / KNOCK); game.knockTime += dt; const now = Math.floor(game.knockTime / KNOCK);
  if (now !== before && now >= 0 && now < CONFIG.knocks.length) {
    knock(CONFIG.knocks[now]);
    if (now === 0 && !game.heardPipes) { game.heardPipes = true; say('s_knocks'); }
  }
  if (game.knockTime > CONFIG.knocks.length * KNOCK + SILENCE) game.knockTime = -0.01;
}
/* One knock: sound, shaking pipe, glowing plate, rust that falls down. */
function knock(n) {
  const pipe = W.valves[n - 1], { wheel, plate } = pipe.userData; Sound.play('pipe', { vol: 0.8, rate: 0.7 + n * 0.15, vary: 0, at: pipe.position });
  tween(0.8, k => {
    pipe.position.x = 7.12 - Math.abs(Math.sin(k * 28)) * 0.06 * (1 - k); wheel.scale.setScalar(1 + 0.3 * (1 - k));
    plate.emissive.setRGB(1.5, 0.95, 0.35).multiplyScalar(1 - k * k);
  });
  const crumbs = W.rust.map(m => ({ m, x: pipe.position.x - 0.05 - Math.random() * 0.1, z: pipe.position.z + (Math.random() - 0.5) * 0.16, y: 1.1 + Math.random() * 0.9, late: Math.random() * 0.25 }));
  tween(0.9, k => { for (const { m, x, y, z, late } of crumbs) { const s = Math.max(0, k - late); m.position.set(x, Math.max(0.005, y - 4 * s * s), z); m.visible = k < 1; } });
}

/* ---------- punishment for guessing ---------- */
function punish() {
  const spots = { living: [[2.3, 0.2], [-2.2, -0.6], [1.7, -1.6]], kitchen: [[6.6, 0.8], [3.9, 1.9], [6.6, -1.4]], bath: [[6.4, 3.1], [5.7, 4.6]], landing: [[8, 1.4], [11.6, 1.6], [9.5, -1.6]], lift: [[10, -1.2]] }[currentRoom()] || [[11.6, 1.6]];
  const far = s => Math.hypot(s[0] - player.x, s[1] - player.z), spot = spots.filter(s => far(s) > 1).sort((a, b) => far(a) - far(b))[0] || spots[0];
  flicker(() => { game.ghost = 'strike'; showNeighbour(spot[0], spot[1], player.x, player.z); Sound.scare(); });
}

/* ---------- control prompts: [key, text] for objects that need more than a click ---------- */
const PROMPTS = {
  wardrobe: [['k_lmb', 'u_hide']], undertable: [['k_lmb', 'u_hide']], curtain: [['k_lmb', 'u_hide']], locker: [['k_lmb', 'u_hide']],
  jar: [['k_lmbHold', 'u_shake']], receiver: [['k_lmbHold', 'u_listen']], bricks: [['k_lmb', 'u_knock']], clock: [['R', 'u_hold'], ['k_wheel', 'u_hands'], ['R', 'u_release']],
  drawer2: [['k_lmb', 'u_pull'], ['k_rmb', 'u_pullOther']], redbook: [['k_lmb', 'u_read'], ['k_dbl', 'u_tug']],
  oven: [['k_dbl', 'u_openHard']], 'knob-bird': [['k_wheel', 'u_turn']], 'knob-fish': [['k_wheel', 'u_turn']], 'knob-deer': [['k_wheel', 'u_turn']],
  fridge: [['↑ ↓', 'u_direction']], crankbox: [['Q', 'u_left'], ['E', 'u_right']], painting: [['k_mouse', 'u_still']],
  slot0: [['1 2 3', 'u_pick'], ['k_lmb', 'u_place']], valve1: [['k_lmbHold', 'u_turn']],
};
for (const i of [1, 2, 3, 4]) PROMPTS['slot' + i] = PROMPTS.slot0;
for (const i of [2, 3, 4]) PROMPTS['valve' + i] = PROMPTS.valve1;
CONFIG.books.forEach((_, i) => { PROMPTS['book' + i] = PROMPTS.redbook; });
const DONE_WHEN = { receiver: 'call38', gate: 'stairs', jar: 'jar', clock: 'clock', drawer2: 'drawer', redbook: 'book', oven: 'stove', 'knob-bird': 'stove', 'knob-fish': 'stove', 'knob-deer': 'stove', fridge: 'fridge', crankbox: 'crank', painting: 'painting', valve1: 'pipes', valve2: 'pipes', valve3: 'pipes', valve4: 'pipes', slot0: 'offerings', slot1: 'offerings', slot2: 'offerings', slot3: 'offerings', slot4: 'offerings' };
function promptFor(id) {
  if (UNLOCKED[id]?.()) return `<span><kbd>${t('k_lmb')}</kbd>${t(game.shut.includes(id) ? 'u_open' : 'u_shut')}</span>`;
  if (isSolved(DONE_WHEN[id])) return '';
  if (id.startsWith('valve') && isTurned(Number(id.slice(5)))) return `<span><kbd>${t('k_rmb')}</kbd>${t('u_undo')}</span>`;
  if (id === 'crankbox' && !crankIn()) return `<span><kbd>${t('k_lmb')}</kbd>${t(canSolve('crank') ? 'u_place' : 'u_use')}</span>`;
  const list = PROMPTS[id] && (state.seen.includes(id) || HIDING[id] || ['jar', 'receiver', 'bricks'].includes(id) || id.startsWith('knob-')) ? PROMPTS[id] : [['k_lmb', 'u_use']];
  return list.map(([k, u]) => `<span><kbd>${t(k)}</kbd>${t(u)}</span>`).join('');
}
