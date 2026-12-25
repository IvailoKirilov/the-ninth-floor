/* ============================================================
   AUDIO – recorded sounds (sounds.js), played with the Web Audio API.
   A sound that belongs to an object is heard from its direction.
   If a recording cannot be decoded, a simple generated tone plays instead.
   ============================================================ */
const Sound = {
  ctx: null, master: null, level: 0.7, buffers: {}, loops: {},
  at: null,                 // 3D point of the object being used (set in events.js)

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.level; this.master.connect(c.destination);
    for (const [name, text] of Object.entries(SOUND_DATA)) {
      const bytes = Uint8Array.from(atob(text), ch => ch.charCodeAt(0));
      c.decodeAudioData(bytes.buffer).then(b => { this.buffers[name] = b; if (LOOPS[name] !== undefined) this.loop(name, LOOPS[name]); }).catch(() => {});
    }
  },
  setLevel(v) { this.level = v; if (this.master) this.master.gain.value = v; },

  play(name, { vol = 0.5, rate = 1, delay = 0, vary = 0.04, at = this.at } = {}) {
    if (!this.ctx) return;
    const b = this.buffers[name]; if (!b) { this.tone(140, 0.12, { vol: 0.15, delay }); return; }
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); g.gain.value = vol;
    s.connect(g); this.route(g, at); s.start(c.currentTime + delay);
  },
  route(node, at) {
    if (!at) { node.connect(this.master); return; }
    const p = this.ctx.createPanner(); p.panningModel = 'equalpower'; p.refDistance = 1.6; p.rolloffFactor = 0.9;
    p.positionX.value = at.x; p.positionY.value = at.y; p.positionZ.value = at.z;
    node.connect(p).connect(this.master);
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
    o.connect(g).connect(this.master); o.start(t0); o.stop(t0 + dur + 0.05);
  },

  step() { const r = currentRoom(); this.play(r === 'living' ? 'stepWood' : ['landing', 'lift', 'stairs', 'flat38'].includes(r) ? 'stepConcrete' : 'stepTile', { vol: 0.11, vary: 0.14, at: null }); },
  click() { this.play('key', { vol: 0.35 }); },
  switch() { this.play('lightswitch', { vol: 0.7 }); },
  thud() { this.play('thud', { vol: 0.4 }); },
  locked() { this.play('locked', { vol: 0.6 }); },
  drawer() { this.play('drawer', { vol: 0.7 }); },
  creak() { this.play('creak', { vol: 0.6 }); },
  door() { this.play('doorOpen', { vol: 0.6 }); this.play('creak', { vol: 0.5, delay: 0.4, rate: 0.8 }); },
  metal() { this.play('metal', { vol: 0.5 }); },
  paper() { this.play('paper', { vol: 0.6 }); },
  place() { this.play('place', { vol: 0.7 }); },
  /* Success and failure keep one short recognisable signature. */
  good() { [147, 220, 262].forEach((f, i) => this.tone(f, 2.2, { type: 'triangle', vol: 0.07, delay: 0.25 + i * 0.2 })); },
  bad() { this.play('buzz', { vol: 0.35, rate: 0.55 }); },
  chime(i) { this.tone([174, 220, 277, 370][i - 1], 1.4, { type: 'triangle', vol: 0.24 }); this.play('pipe', { vol: 0.12, rate: [0.7, 0.9, 1.1, 1.5][i - 1], vary: 0 }); },
  ratchet() { this.play('key', { vol: 0.25, rate: 0.8 }); },
  static() { this.play('static', { vol: 0.12 }); },
  spark() { this.play('spark', { vol: 0.6 }); },
  knock() { this.play('knock', { vol: 0.8, at: null }); },
  scare() { this.play('scare', { vol: 0.55, at: null, vary: 0 }); this.play('breath', { vol: 0.5, at: null }); },
  voice() { this.play('whisper', { vol: 0.6, rate: 0.85 }); },
  liftMove() { this.play('liftMove', { vol: 0.6, at: null }); },
};
/* Background loops and their starting strength. hum = kitchen lamp, static = television. */
const LOOPS = { room: 0, drone: 0.06, hum: 0, static: 0 };
/* Slower = lower. 'below' removes everything above that frequency (the hiss of the ventilation). */
const LOOP_TONE = { room: { rate: 0.5, below: 170 }, drone: { rate: 0.75, below: 240 }, hum: { below: 900 } };
