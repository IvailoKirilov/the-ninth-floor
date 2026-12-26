/* ============================================================
   AUDIO – recorded sounds (sounds.js), played with the Web Audio API.
   A sound that belongs to an object is heard from its direction.
   If a recording cannot be decoded, a simple generated tone plays instead.

   Nothing sounds the same twice:
     1. variants: stepWood, stepWood2, stepWood3 … are different recordings of one sound; play() takes any but the last one
     2. vary: every time a little higher or lower, louder or softer, brighter or duller
     3. shorten: the end is cut off at a random place
     4. echo: the same sound rings longer in the stairwell than in the living room
   ============================================================ */
const Sound = {
  ctx: null, master: null, out: null, echo: null, level: 0.7, buffers: {}, loops: {}, last: {}, foot: 1, untilCreak: 6,
  at: null,                 // 3D point of the object being used (set in events.js)

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.level; this.master.connect(c.destination);
    this.buildEcho();
    for (const [name, text] of Object.entries(SOUND_DATA)) {
      const bytes = Uint8Array.from(atob(text), ch => ch.charCodeAt(0));
      c.decodeAudioData(bytes.buffer).then(b => { this.buffers[name] = b; if (LOOPS[name] !== undefined) this.loop(name, LOOPS[name]); }).catch(() => {});
    }
  },
  setLevel(v) { this.level = v; if (this.master) this.master.gain.value = v; },

  /* Echo = the sound goes through a second of fading noise. How much of it you hear depends on the room (listen). */
  buildEcho() {
    const c = this.ctx, long = Math.round(c.sampleRate * 1.3), tail = c.createBuffer(2, long, c.sampleRate), room = c.createConvolver();
    for (const side of [0, 1]) { const d = tail.getChannelData(side); for (let i = 0; i < long; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / long) ** 3; }
    this.out = c.createGain(); this.out.connect(this.master); this.echo = c.createGain(); this.echo.gain.value = 0; room.buffer = tail;
    this.out.connect(room).connect(this.echo).connect(this.master);
  },
  /* One of the recordings of this sound, but not the one that played last. */
  pick(name) {
    const others = Object.keys(this.buffers).filter(k => k.replace(/\d+$/, '') === name && k !== this.last[name]);
    return this.last[name] = others[Math.floor(Math.random() * others.length)] || name;
  },
  play(name, { vol = 0.5, rate = 1, delay = 0, vary = 0.05, shorten = 0, at = this.at } = {}) {
    if (!this.ctx) return;
    const b = this.buffers[vary ? this.pick(name) : name], any = size => 1 + (Math.random() * 2 - 1) * size;          // vary: 0 = always exactly the same (musical notes)
    if (!b) { this.tone(140, 0.12, { vol: 0.15, delay }); return; }
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), dull = c.createBiquadFilter(), t0 = c.currentTime + delay;
    s.buffer = b; s.playbackRate.value = rate * any(vary); g.gain.value = vol * any(vary * 2); dull.type = 'lowpass'; dull.frequency.value = vary ? 5000 + Math.random() * 13000 : 20000;
    s.connect(dull).connect(g); this.route(g, at); s.start(t0);
    if (shorten) { const end = t0 + b.duration / s.playbackRate.value * (1 - Math.random() * shorten); g.gain.setTargetAtTime(0, end - 0.09, 0.025); s.stop(end + 0.05); }
  },
  route(node, at) {
    if (!at) { node.connect(this.out); return; }
    const p = this.ctx.createPanner(); p.panningModel = 'equalpower'; p.refDistance = 1.6; p.rolloffFactor = 0.9;
    p.positionX.value = at.x; p.positionY.value = at.y; p.positionZ.value = at.z;
    node.connect(p).connect(this.out);
  },
  /* Endless background sound; fade() changes its strength. */
  loop(name, vol) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    const { rate = 1, below = 20000 } = LOOP_TONE[name] || {}, low = this.ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = below;
    s.buffer = this.buffers[name]; s.loop = true; s.playbackRate.value = rate; g.gain.value = vol; s.connect(low).connect(g).connect(this.master); s.start(); this.loops[name] = g;
  },
  fade(name, vol) { this.loops[name]?.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.4); },
  /* Ears = camera. Called every frame. */
  listen(cam) {
    const r = currentRoom(); if (this.echo && this.room !== r) { this.room = r; this.echo.gain.setTargetAtTime(ECHO[r], this.ctx.currentTime, 0.3); }
    const l = this.ctx?.listener; if (!l?.positionX) return;
    const p = cam.position, f = cam.getWorldDirection(this.dir ||= new THREE.Vector3());
    l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z;
  },

  /* Generated tone: used for musical puzzle notes and as a backup. */
  tone(freq, dur = 0.3, { type = 'sine', vol = 0.2, to = freq, delay = 0 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t0 = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0); o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.out); o.start(t0); o.stop(t0 + dur + 0.05);
  },

  /* Left and right foot sound a little different; running is louder and shorter. Now and then a wooden floor creaks. */
  step(speed = 1.9) {
    const r = currentRoom(), run = speed > 2.4, wood = r === 'living' || r === 'flat38'; this.foot = -this.foot;
    this.play(wood ? 'stepWood' : ['landing', 'lift', 'stairs'].includes(r) ? 'stepConcrete' : 'stepTile', { vol: (run ? 0.15 : 0.1) * (wood ? 1 : 1.3), rate: (run ? 1.08 : 1) * (1 + this.foot * 0.04), vary: 0.1, shorten: run ? 0.5 : 0.3, at: null });
    if (wood && --this.untilCreak < 0) { this.untilCreak = 5 + Math.random() * 12; this.play('floorCreak', { vol: 0.07, vary: 0.15, delay: 0.06, at: null }); }
  },
  /* The neighbour: slow, deep, and the empty cage on his head rattles. */
  hisStep(vol, at) { this.play('stepConcrete', { vol, rate: 0.55, vary: 0.08, at }); if (Math.random() < 0.4) this.play('key', { vol: vol * 0.16, rate: 0.6, vary: 0.2, delay: 0.12, at }); },
  click() { this.play('key', { vol: 0.35 }); },
  switch() { this.play('lightswitch', { vol: 0.7 }); },
  thud() { this.play('thud', { vol: 0.4 }); },
  locked() { this.play('locked', { vol: 0.6 }); },
  drawer(at) { this.play('drawer', { vol: 0.7, at }); },
  drawerShut(at) { this.play('drawer', { vol: 0.45, rate: 1.15, at }); this.play('place', { vol: 0.4, rate: 0.8, delay: 0.5, at }); },      // it slides back, then wood meets wood
  creak() { this.play('creak', { vol: 0.6 }); },
  door() { this.play('doorOpen', { vol: 0.6 }); this.play('creak', { vol: 0.5, delay: 0.4, rate: 0.8 }); },      // only when a door opens for the first time
  /* A door you open and close yourself: hinges, and a small click of the latch when it shuts. No slam. */
  hinge(shuts, iron) { this.play(iron ? 'squeak' : 'creak', { vol: iron ? 0.3 : 0.4, vary: 0.12 }); if (shuts) this.play('key', { vol: 0.3, rate: 0.7, delay: 0.85 }); },
  dull() { this.play('place', { vol: 0.22, rate: 0.6 }); },
  metal() { this.play('metal', { vol: 0.5 }); },
  paper() { this.play('paper', { vol: 0.6 }); },
  place() { this.play('place', { vol: 0.7 }); },
  /* Success and failure keep one short recognisable signature. */
  good() { [147, 220, 262].forEach((f, i) => this.tone(f, 2.2, { type: 'triangle', vol: 0.07, delay: 0.25 + i * 0.2 })); },
  bad() { this.play('buzz', { vol: 0.35, rate: 0.55 }); },
  chime(i) { this.tone([174, 220, 277, 370][i - 1], 1.4, { type: 'triangle', vol: 0.24 }); this.play('pipe', { vol: 0.12, rate: [0.7, 0.9, 1.1, 1.5][i - 1], vary: 0 }); },
  ratchet() { this.play('key', { vol: 0.25, rate: 0.8 }); },
  static() { this.play('static', { vol: 0.08 }); },
  spark() { this.play('spark', { vol: 0.6 }); },
  ring(vol, at) { this.play('ring', { vol, at, vary: 0.01 }); },
  knock() { this.play('knock', { vol: 0.8, at: null }); },
  scare() { this.play('scare', { vol: 0.55, at: null, vary: 0 }); this.play('breath', { vol: 0.5, at: null }); },
  voice() { this.play('whisper', { vol: 0.6, rate: 0.85 }); },
  liftMove() { this.play('liftMove', { vol: 0.6, at: null }); },
};
/* How much echo every room has: soft furniture swallows it, bare tiles and concrete throw it back. */
const ECHO = { living: 0.12, kitchen: 0.3, flat38: 0.25, lift: 0.4, bath: 0.8, landing: 0.9, stairs: 1.3 };
/* Background loops and their starting strength. hum = kitchen lamp, static = television, tap = running water. */
const LOOPS = { room: 0, drone: 0.06, hum: 0, static: 0, tap: 0 }, TAP_VOLUME = 0.3;
/* Slower = lower. 'below' removes everything above that frequency (the hiss of the ventilation). */
const LOOP_TONE = { room: { rate: 0.5, below: 170 }, drone: { rate: 0.75, below: 240 }, hum: { below: 900 } };
