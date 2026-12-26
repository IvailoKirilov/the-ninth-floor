/* ============================================================
   EVENTS – how DOM events reach 3D objects.

   3D meshes are pixels, not HTML elements, so the browser cannot send
   them events. Solution: every interactive mesh has a "DOM twin" (<div>)
   in #world, nested the same way as in the room:

     #world > #room-living > #o-cabinet > #o-books > #o-redbook   (and nine other books beside it)

   1. A ray from the middle of the camera finds the mesh we look at.
   2. The real browser event on the canvas is COPIED and dispatched on the twin.
   3. From there everything is normal DOM: capturing goes down the tree,
      target, then bubbling goes up. event.target is the object.
   ============================================================ */
const $ = id => document.getElementById(id);
const canvas = $('view'), worldEl = $('world');
let focusDistance = 4;  // how far away is the thing in the crosshair
const focusPoint = new THREE.Vector3();               // where exactly the ray hits it
let focusEl = null;                                   // DOM twin of the object in the crosshair

/* ---------- 1. what are we looking at? ---------- */
const ray = new THREE.Raycaster(), CENTRE = new THREE.Vector2(0, 0);
function findFocus() {
  ray.setFromCamera(CENTRE, camera); ray.far = 4;
  const rooms = ROOMS.map(r => W[r]).filter(r => r.visible);
  focusDistance = 4;
  for (const hit of ray.intersectObjects(rooms, true)) {
    let el = null, shown = true;
    for (let o = hit.object; o; o = o.parent) { if (!o.visible) shown = false; el ||= o.userData.el; }
    if (!shown) continue;
    focusDistance = hit.distance; focusPoint.copy(hit.point);                             // hidden things do not block the view
    return el && hit.distance <= Number(el.dataset.reach) ? el : null;
  }
  return null;
}
let focusTurn = false;
function updateFocus() {
  // Looking for the object under the crosshair is slow, and 30 times a second is enough.
  if (game.mode === 'play' && !game.hidden && !game.busy && (focusTurn = !focusTurn)) return;
  const el = game.mode === 'play' && !game.hidden && !game.busy ? findFocus() : null;
  if (el === focusEl) return;
  const old = focusEl; focusEl = el;
  // mouseover / mouseout bubble (mouseenter / mouseleave do not), so delegation works.
  old?.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: el }));
  el?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: old }));
}

/* ---------- 2. real event -> copy on the DOM twin ---------- */
function forward(e) {
  if (game.mode !== 'play' || !focusEl) return;
  const copy = new e.constructor(e.type, e);          // same type, button, key, deltaY...
  focusEl.dispatchEvent(copy);
  if (copy.defaultPrevented) e.preventDefault();
}

/* ---------- 3. listeners on the world tree ---------- */
const WORLD_EVENTS = ['click', 'dblclick', 'contextmenu', 'mousedown', 'mouseup', 'wheel', 'keydown', 'keyup', 'mouseover', 'mouseout'];

/* CAPTURING: #world hears the event BEFORE the object does, on the way down.
   Two reasons to stop it here, so it never arrives:
   1. the object needs electricity and there is none;
   2. the neighbour is coming (hunt.js): now you hide, not solve puzzles. */
const PUZZLE_OF = { clock: 'clock', phone: 'phone', oven: 'stove', 'knob-bird': 'stove', 'knob-fish': 'stove', 'knob-deer': 'stove', fridge: 'fridge', safe: 'safe', mail: 'mail', rings: 'rings', vcr: 'tv', tv: 'tv', bmirror: 'bmirror', valve1: 'pipes', valve2: 'pipes', valve3: 'pipes', valve4: 'pipes', slot0: 'offerings', slot1: 'offerings', slot2: 'offerings', slot3: 'offerings', slot4: 'offerings', board: 'report', bricks: 'wall38', receiver: 'call38' };
const USING = ['click', 'dblclick', 'contextmenu', 'mousedown', 'wheel', 'keydown'];
function powerGuard(e) {
  logEvent(e, 'capture');
  const needsPower = e.target.dataset.power === 'needed' && !isSolved('fuse');
  if (USING.includes(e.type) && game.hunt && PUZZLE_OF[e.target.dataset.id]) {
    e.stopPropagation(); logNote('stopPropagation() – ' + t('s_deaf'));
    if (e.type !== 'keydown') say('s_deaf');
    return;
  }
  if (needsPower && USING.includes(e.type)) {
    e.stopPropagation();
    logNote('stopPropagation() – ' + t('s_noPower'));
    if (e.type !== 'keydown' || e.code.startsWith('Arrow')) say('s_noPower');
  }
}

/* DELEGATION: one listener per event type on #world serves ALL objects.
   event.target = the object, event.currentTarget = #world.
   The table ACTIONS (actions.js) says what each object does for each type. */
function delegate(e) {
  const el = e.target.closest('[data-id]');
  const action = ACTIONS[e.type]?.[el.dataset.id];
  logEvent(e, action ? 'delegated ✓' : 'delegated');
  if (!action) return;
  state.events++;
  if (e.type === 'click' && !state.seen.includes(el.dataset.id)) state.seen.push(el.dataset.id);   // now show its controls
  Sound.at = focusPoint.clone(); action(e, el); Sound.at = null;                                   // sound comes from the object
  if (['click', 'contextmenu', 'wheel'].includes(e.type)) save();                                   // half-finished work goes into the save (state.js, WIP)
}

/* BUBBLING: the cabinet itself does not care which drawer or book was touched.
   Every click on a child bubbles up to it and makes the whole thing rattle. */
let rattles = 0;
function cabinetRattle(e) {
  logEvent(e, 'bubble');
  if (e.target === e.currentTarget) return;           // the cabinet itself, not a child
  tween(0.35, k => { W.vase.rotation.z = Math.sin(k * 30) * 0.1 * (1 - k); });
  if (++rattles % 9 === 0) { Sound.knock(); say('s_noise'); }
}

function setupWorldEvents() {
  for (const type of WORLD_EVENTS) {
    worldEl.addEventListener(type, powerGuard, { capture: true });
    worldEl.addEventListener(type, delegate);
  }
  $('o-cabinet').addEventListener('click', cabinetRattle);
  // The copied events live only inside #world. Without this they would climb to
  // window, where the real keydown listener would copy them again, forever.
  for (const type of WORLD_EVENTS) worldEl.addEventListener(type, e => e.stopPropagation());

  for (const type of ['dblclick', 'mousedown', 'mouseup']) canvas.addEventListener(type, forward);
  canvas.addEventListener('click', e => {
    if (!hasMouse()) { Sound.start(); grabMouse(); return; } if (game.mode === 'ride') return;
    if (game.mode === 'inspect') { if (!atMirror()) endInspect(); } else if (game.hidden) leaveHiding(); else if (e.button === 0) forward(e);
  });
  /* Right click. While the mouse is captured (Pointer Lock) Chrome does not send
     'contextmenu' at all, so if none came by the time the button is released, we create it. */
  let menuSeen = false;
  canvas.addEventListener('contextmenu', e => { e.preventDefault(); menuSeen = true; forward(e); });   // no browser menu
  canvas.addEventListener('mousedown', e => { if (e.button === 2) menuSeen = false; }, { capture: true });
  canvas.addEventListener('mouseup', e => {
    if (e.button === 2 && hasMouse()) setTimeout(() => { if (!menuSeen) forward(new MouseEvent('contextmenu', e)); }, 40);
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); forward(e); }, { passive: false }); // no page scroll/zoom
}

/* ---------- keyboard, mouse look, window ---------- */
function setupInputEvents() {
  window.addEventListener('keydown', e => {
    if (e.target.matches('input:not([type=radio]):not([type=range]), select, textarea')) { if (e.code === 'Escape' && e.target.matches('textarea')) closeOverlay(); return; }
    if (game.mode === 'ride') { if (['KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); endRide(); } return; }
    if (game.mode === 'overlay') {                                                             // arrows keep moving sliders and radio buttons
      if (e.code === 'Tab') e.preventDefault(); if (e.repeat) return;
      if (['KeyE', 'Escape', 'Tab'].includes(e.code)) closeOverlay(); else if (e.code === 'KeyH') showHint();
      else if (e.code === 'KeyN') { if (panel.classList.contains('notebook')) closeOverlay(); else if ($('strip').querySelector('[data-book]')) toggleBook(); }
      return;
    }
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && game.mode !== 'menu' && game.mode !== 'pause') e.preventDefault();
    if (game.mode === 'inspect') { if (!e.repeat && !(atMirror() && e.code === 'Space')) { endInspect(); player.keys.add(e.code); } return; }
    if (game.mode !== 'play' || game.busy) return;
    if (e.code === 'Space' && !e.repeat && game.air > 0.1) game.breath = true;                 // hold your breath
    if (game.hidden) { if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE'].includes(e.code) && !e.repeat) leaveHiding(); return; }
    player.keys.add(e.code);
    if (!e.repeat) globalKey(e);
    if (game.mode === 'play') forward(e);
  });
  window.addEventListener('keyup', e => { player.keys.delete(e.code); if (e.code === 'Space') game.breath = false; forward(e); if (e.code === 'KeyR') holdClock(false); });

  document.addEventListener('mousemove', e => {
    if (!hasMouse()) return; if (game.mode === 'ride') return game.ride.time > 0.2 && lookWithMouse(e);      // the first event after catching the mouse can jump
    if (game.mode !== 'play') return;
    lookWithMouse(e); gazeMoved(e); shakeJar(e);
  });
  window.addEventListener('mouseup', () => { releaseJar(); releaseValve(); hangUp(); });
  // Bathroom mirror: hold the button and move your hand over the glass (mirror.js)
  canvas.addEventListener('pointerdown', e => { if (e.button === 0) pressGlass(true); });
  document.addEventListener('pointermove', moveHand);
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => pressGlass(false));

  document.addEventListener('pointerlockchange', () => {
    game.lockTime = performance.now();                                       // see lookWithMouse() in player.js
    const locked = document.pointerLockElement === canvas;
    logNote('pointerlockchange: ' + locked);
    if (locked) game.lockFails = 0;
    else if (game.mode === 'play' || game.mode === 'inspect') pauseGame();       // player pressed Esc
    updateHud();
  });
  document.addEventListener('pointerlockerror', () => { game.lockFails++; updateHud(); });
  window.addEventListener('blur', () => { player.keys.clear(); holdClock(false); game.breath = false; releaseJar(); releaseValve(); hangUp(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) return; autosave(); if (['play', 'inspect'].includes(game.mode)) pauseGame(); });
  window.addEventListener('beforeunload', autosave);
  window.addEventListener('resize', resize);
}

/* Never save from the menu: that would overwrite the real save with an empty one. */
function autosave() { if (game.started && !isSolved('report')) save(); }

/* ---------- pointer lock ---------- */
/* If the browser refuses Pointer Lock three times, play without it. */
const hasMouse = () => document.pointerLockElement === canvas || game.lockFails >= 3;
function grabMouse() {
  if (hasMouse()) return;
  try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { game.lockFails++; }
}

/* ---------- live event log (key L), made for the project defence ---------- */
const logLines = [];
function logEvent(e, phase) {
  if (!game.log) return;
  if (['mouseover', 'mouseout'].includes(e.type) && phase === 'capture') return;
  const path = e.composedPath().filter(n => n.id && n !== document).map(n => '#' + n.id).reverse();
  const from = path.indexOf('#world');
  logNote(`<b>${e.type}</b> <i>${phase}</i> phase ${e.eventPhase}<br>target <u>#${e.target.id || e.target.tagName}</u> currentTarget <u>#${e.currentTarget.id || e.currentTarget.tagName}</u>` + (phase === 'capture' && from >= 0 ? `<br>${path.slice(from).join(' › ')}` : ''));
}
function logNote(html) {
  if (!game.log) return;
  logLines.push(html); if (logLines.length > 9) logLines.shift();
  $('logLines').innerHTML = logLines.map(l => `<li>${l}</li>`).join('');
}
