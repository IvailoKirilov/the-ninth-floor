/* How the game feels: figures arrive in the dark, texts write themselves, no two sounds are the same.
   node tests/feel.js en-US 1   (1 = lights and figures, 2 = text, 3 = sound) */
require('./lib').start(100).then(async ({ p, ok, js, wait, load, said, shot, finish }) => {
  const part = process.argv[3] || '1';
  if (part === '1') {
    /* Start something that brings him, and write down the light of every frame until he has been there for a while. */
    const watch = what => js(what => new Promise(done => {
      const log = [], was = updateWorld; hideNeighbour(); game.blackout = 0; game.flick = null;
      updateWorld = (dt, time) => { was(dt, time); const lamp = { living: W.lampLight, kitchen: W.kitchenLight, bath: W.bathLight, landing: W.landingLight }[currentRoom()]; log.push([lamp.intensity, W.neighbour.visible]); if (log.length > 110) { updateWorld = was; done(log); } };
      setTimeout(what, 160);
    }), what);
    const check = (log, name) => {
      const full = log[3][0], came = log.findIndex(([, him]) => him), before = log.slice(0, came).map(([l]) => l / full); let flips = 0;
      for (let i = 1; i < log.length; i++) if (log[i][0] / full < 0.4 && log[i - 1][0] / full >= 0.4) flips++;
      ok(came > 0 && Math.min(...before) < 0.2 && flips >= 2 && log[came][0] / full < 0.15, `${name}: the lights go out ${flips} times, he comes when it is dark (${Math.round(log[came]?.[0] / full * 100)}%)`);
      ok(Math.max(...log.slice(-30).map(([l]) => l)) / full > 0.6, 'then the light is back');      // the lamp also sinks by itself now and then
    };
    await load('fuse'); await js(() => { player.flashOn = false; [player.x, player.z] = [1, 1]; });
    check(await watch('punish()'), 'after a mistake');
    await load('mail'); await js(() => { [player.x, player.z] = [9, 0]; }); check(await watch('pullLever()'), 'the fire alarm');
    // The first ride: the three appear in the mirror the same way
    await load('fuse'); ok(await js(() => { let came = 0; flicker(() => came++); for (let i = 0; i < 90; i++) flickerLight(0.02); return came === 1 && !game.flick; }), 'show() is called exactly once');
    // A hunt that starts in the middle of a flicker: the first figure must not come any more
    ok(await js(() => { punish(); startHunt('noise'); return !game.flick; }), 'a hunt cancels a waiting figure');
    await js(() => { game.hunt.left = 0.2; }); await p.waitForFunction(() => W.neighbour.visible, null, { timeout: 8000 }); await p.waitForFunction(() => !game.hunt && !game.busy, null, { timeout: 8000 }); await wait(900);
    ok(await js(() => !W.neighbour.visible && !player.lookLocked && !game.flick), 'caught: he is there, then he is gone');
  } else if (part === '2') {
    const letters = () => js(() => [...document.querySelectorAll('#say .ch')].map(c => +getComputedStyle(c).opacity));
    await load('fuse'); await js(() => say('s_huntNoise')); const size = await js(() => $('say').offsetWidth + 'x' + $('say').offsetHeight), full = await js(() => { const d = document.createElement('p'); d.innerHTML = t('s_huntNoise'); return d.textContent; });
    ok(await said() === full, 'the whole sentence is there at once (for a screen reader)');
    ok(await js(() => { const box = $('say'), look = () => { const c = getComputedStyle(box); return c.backgroundImage + c.backgroundColor + c.clipPath; }, on = look(); box.classList.remove('on'); const same = look() === on && !/^none.*(transparent|, 0\))/.test(on); box.classList.add('on'); return same; }), 'the box keeps its look while it fades, so box and text go together');
    await wait(350); const mid = await letters(); await shot('typing'); ok(mid[0] === 1 && mid.at(-1) === 0, `after 0.35 s: ${mid.filter(o => o > 0.5).length} of ${mid.length} letters can be seen`);
    ok(size === await js(() => $('say').offsetWidth + 'x' + $('say').offsetHeight), 'the box does not grow: ' + size);
    await js(() => say('s_huntNoise')); ok((await letters())[0] === 1, 'the same line again does not start over');
    await wait(1900); ok((await letters()).every(o => o === 1), 'all of it can be read after two seconds');
    // Every line of the game, in this language: nothing gets lost, nothing takes too long
    const bad = await js(() => { const box = document.createElement('p'), other = document.createElement('p'), wrong = []; for (const key in TEXT) { if (!/^(s|r|h|n1)_/.test(key)) continue; typeOut(box, t(key)); other.innerHTML = t(key); if (box.textContent !== other.textContent || box.querySelectorAll('kbd').length !== other.querySelectorAll('kbd').length || Math.max(0, ...[...box.querySelectorAll('.ch')].map(c => parseInt(c.style.animationDelay))) > 1800) wrong.push(key); } return wrong; });
    ok(!bad.length, 'every line keeps its words and keys, and is written in under 2 seconds ' + bad);
  } else {
    await load('fuse'); await p.waitForFunction(() => Object.keys(Sound.buffers).length === Object.keys(SOUND_DATA).length, null, { timeout: 20000 }); ok(true, 'all recordings can be decoded');
    const r = await js(() => {
      const heard = [], make = Sound.ctx.createBufferSource.bind(Sound.ctx); Sound.ctx.createBufferSource = () => { const s = make(), start = s.start.bind(s); s.start = t => { heard.push([Object.keys(Sound.buffers).find(k => Sound.buffers[k] === s.buffer), +s.playbackRate.value.toFixed(3)]); start(t); }; return s; };
      const take = (n, f) => { heard.length = 0; for (let i = 0; i < n; i++) f(); return heard.slice(); }, out = {};
      for (const [room, x, z] of [['living', 0, 0], ['kitchen', 5, 0], ['bath', 6, 4], ['landing', 9, 0]]) { player.x = x; player.z = z; out[room] = take(60, () => Sound.step(1.9)); }
      out.note = take(5, () => Sound.chime(2)); out.paper = take(20, () => Sound.paper()); return out;
    });
    for (const room of ['living', 'kitchen', 'bath', 'landing']) {
      const steps = r[room].filter(([n]) => n.startsWith('step')), kinds = new Set(steps.map(s => s[0])), rates = new Set(steps.map(s => s[1]));
      ok(kinds.size >= 5 && rates.size > 30 && steps.every((s, i) => !i || s[0] !== steps[i - 1][0]), `${room}: ${kinds.size} recordings, never the same twice in a row, ${rates.size} different pitches in ${steps.length} steps`);
    }
    ok(r.living.some(([n]) => n.startsWith('floorCreak')) && !r.kitchen.some(([n]) => n.startsWith('floorCreak')), 'only the wooden floor creaks'); ok(new Set(r.paper.map(s => s[0])).size === 4, 'four kinds of paper');
    ok(new Set(r.note.map(String)).size === 1, 'but a musical note is always the same');
  }
  await finish();
});
