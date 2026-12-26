/* Is the game fair? Nothing hides a clue, a hint never gives the solution, and everybody meets the neighbour once.
   node tests/fair.js en-US 1   (1 = drawers, 2 = hints, 3 = the hunt after the pipes) */
require('./lib').start().then(async ({ p, ok, js, wait, solved, load, reload, aim, click, close, said, shot, finish }) => {
  const part = process.argv[3] || '1';
  if (part === '1') {
    /* How much of the bottom drawer can be clicked: look at 60 points of its front from 5 places */
    const seen = () => js(() => {
      const ray = new THREE.Raycaster(), from = new THREE.Vector3(), to = new THREE.Vector3(); let hit = 0, all = 0; scene.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(W.drawer3), z = b.max.z;
      for (const x of [-1.6, -1.2, -0.8, -0.4, 0]) for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) {
        from.set(x, EYE, -1.0); to.set(b.min.x + (b.max.x - b.min.x) * (i + 0.5) / 10, b.min.y + (b.max.y - b.min.y) * (j + 0.5) / 6, z).sub(from).normalize(); ray.set(from, to); ray.camera = camera; all++;
        let o = ray.intersectObjects(scene.children, true).find(h => h.object.material.visible !== false)?.object; while (o && o !== W.drawer3) o = o.parent; if (o) hit++;
      }
      return hit / all;
    });
    /* Look at the front of a drawer, where its handle is */
    const front = async id => { await js(id => { const b = new THREE.Box3().setFromObject(W[id]), z = b.max.z; player.x = -1; player.z = -1.1; player.vx = player.vz = 0; const x = (b.min.x + b.max.x) / 2; player.yaw = Math.atan2(player.x - x, player.z - z); player.pitch = Math.atan2((b.min.y + b.max.y) / 2 - EYE, Math.hypot(player.x - x, player.z - z)); }, id); ok(await p.waitForFunction(i => focusEl?.dataset.id === i, id, { timeout: 3000 }).then(() => true, () => false), 'looking at ' + id); };
    await load('clock'); const before = await seen(); await front('drawer2'); await click({ button: 'right' }); ok(await solved('drawer'), 'the middle drawer opens'); await wait(700); const open = await seen();
    await p.waitForFunction(() => W.drawer2.position.z === 0, null, { timeout: 8000 }); ok(await js(() => !W.tapeMesh.visible && has('tape')), 'it shuts itself after the tape is taken'); const after = await seen();
    ok(open < before && after === before, `bottom drawer, clickable: ${Math.round(before * 100)}% before, ${Math.round(open * 100)}% while open, ${Math.round(after * 100)}% after`);
    await front('drawer3'); await click(); await wait(1000); ok(/heaviest|тежкият/.test(await p.textContent('#panel')), 'the torn note can be read'); await close();
    await wait(1500); await front('drawer2'); await click(); await wait(800); ok(await js(() => W.drawer2.position.z > 0.2), 'the empty drawer can be opened again'); await p.waitForFunction(() => W.drawer2.position.z === 0, null, { timeout: 8000 });
    await load('drawer'); ok(await js(() => W.drawer2.position.z) === 0, 'shut also after a reload');
  }
  if (part === '2') {
    const bad = await js(() => Object.keys(PUZZLES).flatMap(id => ['n1_', 'h_'].flatMap(k => TEXT[k + id].filter(s => /click|button|press |wheel|hold |mouse|клик|бутон|натисн|колелц|задръж|мишка|\d{2}/i.test(s)).map(s => k + id + ': ' + s)))); ok(!bad.length, 'no hint names a key, a click or a number: ' + (bad.join(' | ') || 'none'));
    const H = async () => { await p.keyboard.press('KeyH'); await wait(150); return said(); }, text = id => js(id => t(id).replace(/<[^>]*>/g, ''), id), n = () => js(() => [state.hints, game.strikes.hint || 0].join());
    await load('drawer', { notes: ['letter'] }); let s = await H(); ok(s.startsWith(await text('n1_tv')) && s.includes(await text('s_askMore')) && await n() === '1,0', 'the first H is free and says what the second one costs: ' + s);
    await js(() => { nudge.until = 0; }); await H(); ok(await n() === '1,0', 'later the same nudge again, still free'); s = await H(); ok(s === await text('h_tv') && await n() === '2,1', 'the second H right after it: a clue, and he heard it: ' + s);
    await H(); await H(); ok(await n() === '2,1', 'reading it again is free'); await reload(); ok(await H() === await text('h_tv') && await n() === '2,1', 'also after a reload');
    const ask = async id => { await load(id, { notes: ['letter'], wip: { strikes: { hint: await js(() => game.strikes.hint) } } }); await H(); return H(); };
    s = await ask('tv'); const came = await p.waitForFunction(() => W.neighbour.visible, null, { timeout: 4000, polling: 20 }).then(() => true, () => false);
    ok(s === await text('h_phone'), 'second clue: you can read it'); ok(came && await js(() => !game.hunt), 'the lights fail and he stands there'); await ask('phone'); ok(await js(() => game.hunt?.id === 'hint'), 'third clue: he comes');
    ok(await H() === await text('s_huntHelp'), 'H while he is coming: ' + await said()); await js(() => { game.hunt.left = 0.2; }); await p.waitForFunction(() => !game.hunt && !game.busy, null, { timeout: 20000 }); ok(await n() === '2,0', 'paid');
  }
  if (part === '3') {
    await load('bmirror', { notes: ['letter'] }); const drain = () => js(() => { [player.x, player.z] = [6.2, 3.8]; return solve('pipes'); }); await drain(); ok(await js(() => !game.hunt), 'the water drains, first you see the stamp');
    await p.waitForFunction(() => game.hunt, null, { timeout: 25000, polling: 50 }); ok(await js(() => game.hunt.id === 'noise' && game.hunt.left > 18 && has('stamp')), 'then he comes, without any mistake: ' + await said());
    await reload(); ok(await js(() => game.hunt?.id === 'noise'), 'a reload does not skip it');
    await aim('curtain', 6.1, 4.6); await click(); ok(await js(() => !!game.hidden), 'hide behind the curtain, one step away'); await p.waitForFunction(() => game.hunt.phase === 'standing', null, { timeout: 40000, polling: 50 }); await p.keyboard.down('Space'); await shot('fair_hunt');
    await p.waitForFunction(() => !game.hunt, null, { timeout: 30000, polling: 50 }); await p.keyboard.up('Space'); ok(await js(() => !game.busy && has('stamp') && !state.stolen), 'survived: ' + await said());
    await reload(); await wait(1000); ok(await js(() => !game.hunt && !game.strikes.noise), 'only once');
    await load('bmirror'); await drain(); await load('pipes'); await wait(7500); ok(await js(() => !game.hunt), 'an older save after the pipes gets no surprise');
  }
  await finish();
}).catch(e => { console.log('CRASH', e.stack.slice(0, 600)); process.exit(1); });
