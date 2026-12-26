/* ============================================================
   MAIN – game modes, HUD, menu, rendering loop.
   ============================================================ */
const freshGame = () => ({
  mode: 'menu',            // menu | play | inspect | overlay | pause | ending | end
  started: false, busy: false, lockFails: 0, log: false,
  gaze: 0, clockHeld: false, clockRest: 0, minutes: 0, handsAt: 0, tapeIn: false, shake: null,
  knobs: { bird: 0, fish: 0, deer: 0 }, knobTime: 0, arrows: [], light: false,
  charge: 0, lastCrank: '', crankAngle: 0, slots: [null, null, null, null, null], held: null, fuseIn: false, crankIn: false, breakers: CONFIG.fuse.switches.map(() => false), mail: {}, cabinOn: false,
  strikes: {}, lockTime: 0, hunt: null, noiseIn: 0, hidden: null, air: 1, look: null, boiler: false, heat: 0, hot: false, steam: 0, flow: 0, bathOpen: false, shut: [], breath: false, valve: null, turned: [],
  rings: { direction: 'capture', felt: 0, played: [] }, report: { time: '', count: '0', last: 'bird', checked: 'yes', lines: [], lied: false }, ending: 1, falling: false, flat37: false,
  quiet: 30, wallKnocks: 0, call: null, ringTime: 0, knockTime: 0, jarTime: 3,
  ghost: null, ghostSpot: 0, ghostTime: 0, ghostSeen: 0, blackout: 0, flick: null, quake: 0,
});
const game = freshGame();

/* Words that are painted in the room: they change with the language. */
function paintWords() { W.chalkTexture.repaint(drawWallChalk); for (const [texture, draw] of papers) texture.repaint(draw); }

/* ---------- HUD ---------- */
let sayTimer = 0, sayText = '';
/* Text that writes itself, letter by letter. The whole sentence is there from the start, only invisible, so the box does not grow
   and no word jumps to the next line. Every letter gets its own delay; the fading itself is done by CSS (.ch).
   longest = a long text is written faster, so it is never slower than this (milliseconds). */
function typeOut(box, html, longest = 1700) {
  box.innerHTML = html; let n = 0;
  const step = Math.min(26, longest / box.textContent.length), later = el => { el.classList.add('ch'); el.style.animationDelay = `${Math.round(n * step)}ms`; };
  const write = node => { for (const c of [...node.childNodes]) {
    if (c.nodeName === 'KBD') { later(c); n += 3; }                       // a key is one thing: it appears whole
    else if (c.nodeType !== Node.TEXT_NODE) write(c);
    else c.replaceWith(...[...c.data].map(ch => { const s = document.createElement('span'); s.textContent = ch; later(s); n++; return s; }));
  } };
  write(box);
}
function say(key, raw = false) {
  const text = raw ? key : t(key); if (text !== sayText || !$('say').classList.contains('on')) typeOut($('say'), sayText = text); $('say').classList.add('on');      // the same line again is not written again
  clearTimeout(sayTimer); sayTimer = setTimeout(() => $('say').classList.remove('on'), 2200 + text.length * 60);
}
function showItems(items) {
  updateHud(); if (!items.length) return;
  $('got').innerHTML = items.map(i => `<div>${itemIcon(i)}<span>${t('got')}<b>${t('i_' + i)}</b></span></div>`).join('');
  $('got').classList.add('on'); setTimeout(() => $('got').classList.remove('on'), 4200);
}
function updateHud() {
  document.body.dataset.mode = game.mode; document.body.dataset.hidden = game.hidden ? 1 : 0;
  $('keys').classList.toggle('on', state.notes.includes('letter'));
  $('clickme').hidden = !(['play', 'ride'].includes(game.mode) && !hasMouse());
    $('inv').innerHTML = inventory().filter(i => (!game.slots.includes(i) || isSolved('offerings')) && !(i === 'fuse' && game.fuseIn) && !(i === 'crank' && game.crankIn)).map(i => { const fig = FIGURES.includes(i); return `<li class="${game.held === i ? 'held' : ''}" title="${t('i_' + i)}">${itemIcon(i)}${fig ? `<kbd>${FIGURES.indexOf(i) + 1}</kbd>` : ''}<span>${t('i_' + i)}</span></li>`; }).join('');
}
let shownPrompt = '', shownGaze = -1;          // the page is touched only when something changed
function updateLabel() {
  const id = focusEl?.dataset.id; $('cross').classList.toggle('on', !!focusEl);
  let text = '';
  if (id) text = id.startsWith('knob-') ? `${t('a_' + id.slice(5))}: ${game.knobs[id.slice(5)]}` : id.startsWith('breaker') ? `${CONFIG.fuse.switches[id.slice(7)]} A: ${t(game.breakers[id.slice(7)] ? 'swOn' : 'swOff')}` : t('o_' + id);
  const h = game.hunt, keyHint = (k, u) => `<span><kbd>${t(k)}</kbd>${t(u)}</span>`;
  const keys = game.mode === 'inspect' ? (atMirror() ? (game.steam < 0.45 || isSolved('bmirror') ? '' : keyHint('k_lmbHold', 'u_wipe')) + keyHint('k_e', 'u_back') : keyHint('k_lmb', 'u_back')) : game.hidden ? (h?.phase === 'walking' || h?.phase === 'standing' ? keyHint('k_spaceHold', 'u_breath') : keyHint('k_lmb', 'u_out')) : id ? promptFor(id) : '';
  if (keys !== shownPrompt) { shownPrompt = keys; $('prompt').innerHTML = keys; }
  if ($('label').textContent !== text) $('label').textContent = text;
  // The ring shows looking time at the portrait, or the air you have left.
  // It moves in 24 notches: that is 24 repaints instead of one per frame.
  const ring = Math.ceil((game.hidden && game.air < 1 ? game.air : game.gaze / CONFIG.gazeSeconds) * 24) / 24;
  if (ring !== shownGaze) { shownGaze = ring; $('gaze').hidden = !ring; $('gaze').style.setProperty('--k', ring); }
}

/* ---------- menu, pause, end ---------- */
function setSetting(e) {
  const { name, value } = e.target;
  if (name === 'sens') player.sens = Number(value);
  if (name === 'volume') Sound.setLevel(Number(value));
  if (name === 'gfx') { gfx = value; steps.value = gfx === 'retro' ? 7 : 16; resize(); }
  if (name === 'lang') { lang = value; applyLanguage(); updateHud(); $('controls').innerHTML = controlsHTML(); shownPrompt = ''; paintWords(); }
  try { localStorage.setItem('ninth-floor-settings', JSON.stringify({ sens: player.sens, volume: Sound.level, gfx, lang })); } catch { /* ignore */ }
}
function loadSettings() {
  let s = {}; try { s = JSON.parse(localStorage.getItem('ninth-floor-settings')) || {}; } catch { /* ignore */ }
  const f = $('settings'); if (s.lang) lang = s.lang;
  f.lang.value = lang; if (s.sens) f.sens.value = s.sens; if (s.volume !== undefined) f.volume.value = s.volume; if (s.gfx) f.gfx.value = s.gfx;
  for (const el of [f.sens, f.volume]) setSetting({ target: el }); setSetting({ target: { name: 'gfx', value: f.gfx.value } }); applyLanguage(); $('controls').innerHTML = controlsHTML(); paintWords();
}
const BACK_KEY = 'ninth-floor-back';
function setupMenu() {
  const f = $('settings');
  f.addEventListener('input', setSetting);
  f.addEventListener('submit', e => e.preventDefault());
  $('menu').addEventListener('click', e => {                    // delegation for the menu buttons
    const action = e.target.closest('[data-do]')?.dataset.do; if (!action) return;
    Sound.start();
    if (action === 'controls') { $('controls').hidden = !$('controls').hidden; return; }
    if (action === 'new') { clearSave(); if (game.started) { game.started = false; return location.reload(); } startGame(null); }     // not started = autosave() stays quiet
    if (action === 'continue') startGame(loadSave());
    if (action === 'resume') { game.mode = 'play'; showMenu(false); grabMouse(); updateHud(); }
  });
  $('skip').addEventListener('click', endRide);
  $('again').addEventListener('click', () => { clearSave(); location.reload(); });
  // The world of the ending is thrown away with a reload; this mark tells the new page to skip the menu (see the end of this file).
  $('back').addEventListener('click', () => { try { sessionStorage.setItem(BACK_KEY, '1'); } catch { /* storage may be blocked */ } location.reload(); });
}
function showMenu(on) {
  $('menu').hidden = !on; $('menuTitle').dataset.t = game.started ? 'paused' : 'title'; $('menu').classList.toggle('paused', game.started);
  const show = (name, v) => { $('menu').querySelector(`[data-do=${name}]`).hidden = !v; };
  show('resume', game.started); show('continue', !game.started && !!loadSave()); $('menu').querySelector('[data-do=continue]').dataset.t = loadSave()?.back ? 'backLift' : 'cont'; show('new', true);
  $('menu').querySelector('[data-do=new]').dataset.t = game.started ? 'restart' : 'newGame'; applyLanguage();
}
function pauseGame() { game.mode = 'pause'; player.keys.clear(); game.breath = false; releaseJar(); updateFocus(); showMenu(true); updateHud(); }

function startGame(saved) {
  state = saved || freshState(); state.back = false; const at = state.at;
  Object.assign(game, state.wip, { started: true, mode: 'play' }); W.neighbour.visible = false;          // 1. the half-finished work
  for (const id of state.solved) EFFECTS[id](true);                                                       // 2. the solved puzzles, they win
  if (isSolved('bmirror')) game.bathOpen = true;
  showWork();                                                                                             // 3. the room shows all of it
  const spawn = isSolved('frontdoor') ? [8.3, 1.4, -1.7] : isSolved('phone') ? [4.1, 1.4, -1.6] : [1.2, -0.7, 2.6];
  [player.x, player.z, player.yaw, player.pitch] = at || [...spawn, -0.12];
  if (at && !isOpen(currentRoom())) [player.x, player.z] = spawn;                                         // only an edited save can stand behind a locked door
  player.y = floorAt(player.x, player.z); showPin(); showStolen(); showMenu(false); grabMouse(); updateHud(); refreshShadows();
  if (!saved) return startRide();                                                                         // a new game begins in the lift (intro.js)
  const unpaid = Object.keys(game.strikes).find(id => game.strikes[id] >= CONFIG.strikes);                // you reloaded while he was coming: he still is
  if (unpaid) startHunt(unpaid); else setTimeout(() => say('s_saved'), 700);
}
const isOpen = room => ({ kitchen: isSolved('phone'), bath: game.bathOpen, landing: isSolved('frontdoor'), lift: isSolved('rings'), stairs: isSolved('stairs'), flat38: isSolved('wall38') })[room] ?? true;
/* Draw everything that is half done: hands, knobs, switches, water, door, valves, figures. */
function showWork() {
  setHands(game.minutes); showTVKnobs(); showValves(true); drawSlots();
  for (const name in game.knobs) showKnob(name);
  game.breakers.forEach((_, i) => showBreaker(i, true));
  W.boilerKey.rotation.x = game.boiler ? 0.35 : 0; moveStream(0, 0, true); if (game.hot) W.taphot.rotation.y = -2.4;
  if (game.bathOpen) W.bdoor.rotation.y = W.doors.bdoor.open;
  for (const id of game.shut) W.doors[id].leaf.rotation.y = W.doors[id].shut;
}
function showEnd() {
  game.mode = 'end'; updateHud(); const s = Math.round(state.seconds);
  const n = game.ending, seen = seenEndings(); $('end').dataset.ending = n;
  $('endT').textContent = t(`end${n}T`); typeOut($('endB'), t(`end${n}B`), 6000); $('endN').textContent = `${t('endingN')} ${n} ${t('of')} ${ENDINGS.length}`;
  $('endings').innerHTML = ENDINGS.map(i => `<li class="${i === n ? 'now' : ''}">${seen.includes(i) ? t(`end${i}T`) : '???'}</li>`).join('');
  $('stats').innerHTML = [[t('endTime'), `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`], [t('endEvents'), state.events], [t('endHints'), state.hints]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('end').hidden = false; $('back').focus();
}

/* ---------- rendering: draw small, then enlarge (retro look) ---------- */
let gfx = 'retro';
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const target = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const post = new THREE.ShaderMaterial({
  uniforms: { img: { value: target.texture }, time: { value: 0 }, size: { value: new THREE.Vector2() }, dark: { value: 1 } }, depthTest: false,
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 v; uniform sampler2D img; uniform float time, dark; uniform vec2 size;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    void main(){
      vec2 c = v - .5; float r2 = dot(c, c);
      vec3 col = vec3(texture2D(img, v + c * r2 * .012).r, texture2D(img, v).g, texture2D(img, v - c * r2 * .012).b);
      col *= dark * 1.75; col = clamp((col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14), 0., 1.);   // film tone curve
      col = pow(col, vec3(1. / 2.2));
      col = mix(vec3(dot(col, vec3(.3, .59, .11))), col, .92) * (1. - r2 * 1.05);
      vec2 px = floor(v * size); col += (hash(px) - .5) * .028;
      gl_FragColor = vec4(col, 1.); }`,
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
/* The small picture is enlarged by a WHOLE number (2x, 3x, 4x...). With 2.4x some pixels would be
   wider than others, and they would seem to ripple whenever the camera moves. */
function resize() {
  const dpr = devicePixelRatio || 1, w = Math.round((innerWidth || 1280) * dpr), h = Math.round((innerHeight || 720) * dpr);
  const scale = Math.max(1, Math.round(h / (gfx === 'retro' ? 300 : 720))), rw = Math.ceil(w / scale), rh = Math.ceil(h / scale);
  camera.aspect = rw / rh; camera.updateProjectionMatrix();
  target.setSize(rw, rh); post.uniforms.size.value.set(rw, rh);
  renderer.setPixelRatio(1); renderer.setSize(rw * scale, rh * scale, false);
  canvas.style.width = rw * scale / dpr + 'px'; canvas.style.height = rh * scale / dpr + 'px';
}

/* ---------- draw only what can be seen ---------- */
/* Rooms are connected by doorways. A room is drawn only when every doorway on the way to it is in the
   picture. The boxes also hold the open door leaves, because they reach into the next room. */
const PORTALS = { 'living kitchen': [2.95, 0.8, 4.15, 2], 'kitchen bath': [5.8, 2.45, 7, 3.65], 'kitchen landing': [7.15, 0.8, 8.35, 2], 'landing lift': [9.1, -2.8, 10.9, -2.4], 'landing stairs': [11.1, 1.5, 12.4, 2.8], 'stairs flat38': [11.1, 6, 12.4, 6.4] };
for (const k in PORTALS) { const [x0, z0, x1, z1] = PORTALS[k]; PORTALS[k] = new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, k.includes('flat38') ? 3.8 : 2.35, z1)); }
const sight = new THREE.Frustum(), sightMatrix = new THREE.Matrix4(), ROOMS = ['living', 'kitchen', 'bath', 'landing', 'lift', 'stairs', 'flat38'];
let culled = [];
function cullRooms(from) {
  sight.setFromProjectionMatrix(sightMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const seen = new Set([from]), next = [from];
  while (next.length) { const at = next.pop(); for (const k in PORTALS) { const [a, b] = k.split(' '), to = at === a ? b : at === b ? a : null; if (to && !seen.has(to) && sight.intersectsBox(PORTALS[k])) { seen.add(to); next.push(to); } } }
  culled = ROOMS.filter(r => W[r].visible && !seen.has(r)); for (const r of culled) W[r].visible = false;
}
const uncull = () => { for (const r of culled) W[r].visible = true; };
/* Shadows: the lamps see the simple joined shapes (layer 1, mergeStatic) and also the rooms that you cannot see. */
const drawShadows = renderer.shadowMap.render.bind(renderer.shadowMap);
renderer.shadowMap.render = (lights, what, cam) => {
  if (what !== scene) return drawShadows(lights, what, cam);
  const mask = cam.layers.mask; cam.layers.enable(1); uncull(); drawShadows(lights, what, cam); for (const r of culled) W[r].visible = false; cam.layers.mask = mask;
};
let rest = 0;
function drawScene() {
  // Behind an open window the room is almost black: every third picture is enough there.
  if ((game.mode === 'overlay' || game.mode === 'pause') && ++rest % 3) return;
  W.flash.shadow.autoUpdate = W.flash.intensity > 0.02;                 // a torch that is off needs no shadows
  if (!game.flat37) cullRooms(game.mode === 'menu' ? 'living' : currentRoom());
  renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  uncull(); culled = [];
}

/* ---------- animation of the world ---------- */
let tvTime = 0;
function updateWorld(dt, time) {
  // A room is drawn as long as an open door leads to it, so nothing pops in or out.
  const r = game.mode === 'menu' ? 'living' : currentRoom();
  W.kitchen.visible = isSolved('phone'); W.bath.visible = game.bathOpen; W.landing.visible = W.lift.visible = isSolved('frontdoor') || !!game.ride;
  W.stairs.visible = isSolved('frontdoor') && !game.ride && !game.flat37; W.flat38.visible = isSolved('wall38') && W.stairs.visible;
  if (game.flat37) W.kitchen.visible = W.bath.visible = false;

  game.blackout = Math.max(0, game.blackout - dt); const lamps = flickerLight(dt), cut = lamps * (game.blackout > 0 && Math.sin(time * 70) > -0.6 ? 0.06 : game.hunt ? 0.42 + 0.12 * Math.sin(time * 5) : 1);   // lights sink while he is here
  const wave = 0.92 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23) * 0.03, dip = Math.sin(time * 0.7) > 0.985 ? 0.35 : 1, near = (o, x, speed = 8) => { o.intensity += (x - o.intensity) * Math.min(1, dt * (game.flick ? 80 : speed)); };
  near(W.lampLight, 9 * wave * cut, 20); W.shade.emissiveIntensity = 0.75 * wave * cut;
  near(W.tvLight, (game.tapeIn ? 2.6 : 1.3) * (0.7 + Math.random() * 0.5) * cut, 14);
  near(W.kitchenLight, game.light ? 8.5 * (Math.sin(time * 1.3) > 0.97 ? 0.5 : 1) * cut : 0, 16); W.tube.emissiveIntensity = game.light ? 1.6 * cut : 0;
  const up = r === 'stairs' || r === 'flat38';                                       // flat 38 borrows the lamp of the bathroom: nobody can see both
  W.bathLight.position.set(...(up ? [11.9, 3.55, 7.2] : [6, 2.3, 4])); W.redLamp.emissiveIntensity = isSolved('call38') ? 0.7 : 1.1 + 0.5 * Math.sin(time * 4);
  near(W.bathLight, up ? (isSolved('wall38') ? 3 * cut : 0) : game.light && game.bathOpen ? 4.5 * (Math.sin(time * 1.9) > 0.93 ? 0.3 : 1) * cut : 0, 16); W.bathBulb.emissiveIntensity = game.light ? 1.3 * cut : 0;
  near(W.landingLight, game.ride ? 0 : (isSolved('crank') ? 9 : 5) * wave * dip * cut, 16); W.bulb.emissiveIntensity = 1.3 * wave * dip * cut;
  near(W.cabinLight, game.cabinOn ? 4.2 * wave * cut : 0, 10); W.cabinLamp.emissiveIntensity = game.cabinOn ? 1.2 * cut : 0;
  near(W.flash, player.flashOn && game.mode !== 'menu' ? 13 * (game.hunt ? 0.8 * lamps : cut) * THREE.MathUtils.clamp((focusDistance / 2.6) ** 1.6, 0.1, 1) : 0, 14)   // dimmer up close, like an eye adapting;
  near(W.ambient, kitchenIsDark() && r === 'kitchen' ? 0.08 : 0.34 * (0.25 + 0.75 * lamps), 4);
  const glow = kitchenIsDark() ? 0.95 : 0; for (const m of W.glow) m.opacity += (glow - m.opacity) * Math.min(1, dt * (glow ? 1.4 : 8));

  W.notebook.material.emissiveIntensity = state.told.includes('s_myBook') && !state.told.includes('book') ? 0.35 + 0.25 * Math.sin(time * 3) : 0;      // "look, here I am", until it is opened
  updateClock(dt); if (!isSolved('clock')) W.pendulum.rotation.z = Math.sin(time * 3.1) * 0.14;
  W.fuseSlot.visible = isSolved('fuse') || fuseIn();
  const drip = (time * 1.4) % 1, fall = Math.max(0, drip - 0.45) / 0.55; W.drop.scale.setScalar(Math.min(1, 0.3 + drip * 1.6)); W.drop.position.y = 0.205 - fall * fall * 0.32;      // it grows on the tap, then falls into the basin
  if (!isSolved('crank')) { game.charge = Math.max(0, game.charge - dt * 0.03); W.gauge.visible = game.charge > 0.02; W.gauge.scale.x = Math.max(0.02, game.charge); if (game.charge === 0 && game.ghost === 'crank') { hideNeighbour(); game.ghostSpot = 0; } }
  W.crankHandle.visible = isSolved('crank') || crankIn(); W.crankHandle.rotation.z += (game.crankAngle - W.crankHandle.rotation.z) * Math.min(1, dt * 14);

  // The neighbour disappears when you come too close
  if (game.ghost === 'door' && Math.hypot(player.x - 6.3, player.z - 1.45) < 3) hideNeighbour(true);
  updateGhost(dt); updateShaft(time);
  updateJar(dt); updatePipes(dt); updateWater(dt, time); updateHunt(dt); updateCall(dt); updateSounds(dt, time, r);
  if (W.neighbour.visible) { W.cageHead.rotation.z = Math.sin(Math.floor(time * HIS_FPS) / HIS_FPS * 1.7) * 0.06; }

  if ((tvTime += dt) > 0.09 && W.living.visible) {
    tvTime = 0; const g = W.tvTexture.image.getContext('2d'), img = g.createImageData(64, 48);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 150 + 20; img.data[i] = v * 0.85; img.data[i + 1] = v; img.data[i + 2] = v * 1.05; img.data[i + 3] = 255; } g.putImageData(img, 0, 0);
    if (game.tapeIn) CONFIG.tvOrder.forEach((n, i) => icon(g, n, 11 + i * 21, 24, 20, isSolved('tv') ? '#050806' : 'rgba(5,8,6,.45)')); W.tvTexture.needsUpdate = true;
  }
}

/* Background sounds that depend on where you are. */
let soundTime = 0, lastTick = 0;
function updateSounds(dt, time, r) {
  const tick = Math.floor(time * 3.1 / Math.PI);
  if (tick !== lastTick) { lastTick = tick; if (!isSolved('clock') && game.mode === 'play' && r === 'living') Sound.play('tick', { vol: 0.5, rate: tick % 2 ? 1 : 0.9, vary: 0.01, at: W.clockDoor.getWorldPosition(new THREE.Vector3()) }); }
  if ((soundTime += dt) < 0.3) return; soundTime = 0;
  Sound.fade('static', r === 'living' && game.mode !== 'menu' ? 0.028 / Math.max(0.6, Math.hypot(player.x - 2.7, player.z + 1)) + (game.tvNoise || 0) * 0.1 : 0);
  // The building breathes: both low loops swell and fade, at different speeds, down to silence.
  Sound.fade('room', 0.2 * Math.max(0, Math.sin(time * 0.11)) ** 2); Sound.fade('drone', game.hunt ? 0.3 : 0.03 + 0.09 * Math.max(0, Math.sin(time * 0.067 + 1)));
  Sound.fade('tap', game.hot ? TAP_VOLUME * (r === 'bath' ? 1 : 0.35) / Math.max(1, Math.hypot(player.x - 6.25, player.z - 5)) : 0);      // running water: quieter with every step away from the sink
    if ((r === 'stairs' || r === 'flat38') && !isSolved('call38') && !game.call && (game.ringTime -= 0.3) < 0) { game.ringTime = 3.6; ringPhone(isSolved('wall38') ? 0.45 : 0.16); }
  // An old building is never quite silent: from time to time something settles, somewhere behind you.
  if (game.mode === 'play' && !game.hunt && r !== 'bath' && (game.quiet -= 0.3) < 0) {                  // not in the bathroom: there you must hear the pipes
    game.quiet = 25 + Math.random() * 35; const [name, rate] = [['floorCreak', 0.7], ['creak', 0.55], ['drip', 0.8]][Math.floor(Math.random() * 3)];
    Sound.play(name, { vol: 0.22, rate, vary: 0.15, at: new THREE.Vector3(player.x + Math.sin(player.yaw) * 3 + Math.random() * 2 - 1, player.y + 2.2, player.z + Math.cos(player.yaw) * 3 + Math.random() * 2 - 1) });
  }
  Sound.fade('hum', game.light ? (r === 'kitchen' ? 0.04 : r === 'bath' ? 0.02 : 0) : 0);
}

let last = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ms - last) / 1000 || 0.016), time = ms / 1000; last = ms;
  updateTweens(dt);
  if (game.mode === 'menu') { camera.position.set(0.9, 1.5, 1.35); camera.rotation.set(-0.05 + Math.sin(time * 0.3) * 0.01, 1.12 + Math.sin(time * 0.13) * 0.05, 0); }
  else { if (game.mode === 'play') state.seconds += dt; if (game.mode === 'inspect' || game.peek) updateInspect(dt); else if (game.mode !== 'pause') updatePlayer(dt); }
  if (game.quake > 0) { game.quake = Math.max(0, game.quake - dt); const q = Math.min(0.025, game.quake * 0.04); camera.position.x += (Math.random() - 0.5) * q; camera.position.y += (Math.random() - 0.5) * q; }
  updateRide(dt); camera.updateMatrixWorld(); Sound.listen(camera); updateFocus(); updateGaze(dt); updateLabel(); updateWorld(dt, time);
  updateReflections(dt);                                              // mirror.js
  post.uniforms.time.value = time % 10;
  drawScene();
}

/* ---------- start ---------- */
(async () => {
  // Fonts must be ready before they are drawn on canvas textures.
  await Promise.all(['PT Mono', 'Bad Script', 'Oranienbaum', 'Neucha', '700 Amatic SC'].map(f => document.fonts.load(f.replace(/^(700 )?(.*)$/, '$120px "$2"'), 'Аб9').catch(() => {})));
  paintUi(); buildWorld(); renderItems(); setupWorldEvents(); setupInputEvents(); setupMenu(); loadSettings(); resize(); showMenu(true); updateHud();
  showNeighbour(-1.75, -1.35, 0.9, 1.35);
  $('loading').remove(); requestAnimationFrame(frame);
  let back = null; try { back = sessionStorage.getItem(BACK_KEY); sessionStorage.removeItem(BACK_KEY); } catch { /* storage may be blocked */ }
  if (back && loadSave()) startGame(loadSave());                      // "Back to the lift"
})();
