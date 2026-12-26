/* Part 5: the stairs, walked with real keys; the bricks; flat 38; the call.
   node tests/stairs.js en-US 1   (1 = gate and stairs, 2 = bricks, flat 38, call, 3 = the monster) */
require('./lib').start().then(async ({ p, ok, js, wait, solved, load, reload, aim, click, close, said, report, shot, finish, ORDER }) => {
  const part = process.argv[3] || '1', MEM = ['coat', 'fishcard', 'pills', 'request', 'jacket'], UP = Math.PI, DOWN = 0;
  const stand = (x, z, yaw) => js(([x, z, yaw]) => { player.x = x; player.z = z; player.y = floorAt(x, z); player.vx = player.vz = 0; player.yaw = yaw; player.pitch = 0; }, [x, z, yaw]), at = () => js(() => ({ x: player.x, y: player.y, z: player.z, room: currentRoom() }));
  /* Hold keys down until `there` is true (or time is up). Watches every frame: the biggest jump of the eyes and how far from the walls. */
  const walk = async (keys, there, max = 9000) => {
    await js(() => { window.TRACK = { jump: 0, x0: 99, x1: 0, last: camera.position.y, off: 0 }; if (!window.OLD) { window.OLD = updatePlayer; updatePlayer = dt => { OLD(dt); const q = TRACK, y = camera.position.y; q.jump = Math.max(q.jump, Math.abs(y - q.last) / Math.max(dt, 0.012) * 0.016); q.last = y; q.off = Math.max(q.off, Math.abs(player.y - floorAt(player.x, player.z))); if (player.z > 2.8) { q.x0 = Math.min(q.x0, player.x); q.x1 = Math.max(q.x1, player.x); } }; } });
    for (const k of keys) await p.keyboard.down(k); const good = await p.waitForFunction(there, null, { timeout: max, polling: 30 }).then(() => true, () => false); for (const k of keys) await p.keyboard.up(k); await wait(500);
    return { good, ...await js(() => TRACK), ...await at() };
  };
  const smooth = r => r.jump < 0.07 && r.off < 0.36 && (r.x1 === 0 || (r.x0 > 11.3 && r.x1 < 12)), show = r => `y ${r.y.toFixed(2)}, z ${r.z.toFixed(2)}, biggest jump ${(r.jump * 100).toFixed(1)} cm, x ${r.x0.toFixed(2)}–${r.x1.toFixed(2)}`;

  if (part === '1') {
    await load('frontdoor', { notes: ['letter'] }); await stand(11.7, 1.8, UP); let r = await walk(['KeyW'], () => player.z > 2.6, 2500); ok(!r.good && r.z < 2.4, 'the shut gate stops you: ' + r.z.toFixed(2)); await shot('p5_gate');
    await click(); ok(!await solved('stairs') && /padlock|катинар/.test(await said()), 'no key: ' + await said());
    await aim('doormat', 8.3, 1.1); await click(); ok(await js(() => has('key38')) && /38/.test(await p.textContent('#inv')), 'the key under the doormat is a real item: ' + await said()); await shot('p5_key');
    await reload(); ok(await js(() => has('key38')), 'still there after reload'); await aim('doormat', 8.3, 1.1); await click(); ok(await js(() => inventory().filter(i => i === 'key38').length) === 1, 'only one key: ' + await said());
    await p.keyboard.press('Tab'); ok(/12 \/ 19|11 \/ 19/.test(await p.textContent('.left')) && /key to nowhere|Ключ за никъде/.test(await p.textContent('.journal')) && !/bricked-up|Зазиданата/.test(await p.textContent('.journal')), 'journal: not counted, listed only when found. ' + (await p.textContent('.left')).slice(0, 20)); await close();
    await aim('gate', 11.7, 1.6); await click(); ok(await solved('stairs') && !await js(() => has('key38')), 'the gate opens: ' + await said()); await wait(1800); await stand(11.6, 1.5, UP); await shot('p5_open');

    r = await walk(['KeyW'], () => player.z > 5.9); ok(r.good && smooth(r) && Math.abs(r.y - 1.53) < 0.01 && r.room === 'stairs', 'up: ' + show(r)); await shot('p5_top');
    await click(); ok(/remember everything|спомням всичко/.test(await said()), 'bricks: ' + await said()); r = await walk(['KeyW', 'ShiftLeft'], () => player.z > 6.2, 1500); ok(!r.good, 'nobody walks through the bricks');
    await js(() => { player.yaw = 0; }); await shot('p5_down'); r = await walk(['KeyW'], () => player.z < 2.3); ok(r.good && smooth(r) && r.y < 0.01 && r.room === 'landing', 'down: ' + show(r));
    await stand(11.7, 2.2, UP); r = await walk(['KeyW', 'ShiftLeft'], () => player.z > 5.9); ok(r.good && smooth(r), 'up with Shift: ' + show(r)); r = await walk(['KeyS', 'ShiftLeft'], () => player.z < 2.3); ok(r.good && smooth(r) && r.y < 0.01, 'backwards down with Shift: ' + show(r));
    // Along both edges, pressed against the wall and the handrail, stopping on every third step
    for (const side of ['KeyA', 'KeyD']) { await stand(11.7, 3, UP); await walk([side], () => false, 700); r = await walk(['KeyW', side], () => player.z > 5.9); ok(r.good && smooth(r), `along the ${side === 'KeyA' ? 'handrail' : 'wall'}: ` + show(r)); await js(() => { player.yaw = 0; }); r = await walk(['KeyW', side], () => player.z < 2.3); ok(r.good && smooth(r), 'and down the other edge: ' + show(r)); }
    await stand(11.7, 2.2, UP); for (const z of [3.2, 4, 4.9]) { r = await walk(['KeyW'], `player.z > ${z}`); ok(await p.waitForFunction(() => Math.abs(player.y - floorAt(player.x, player.z)) < 0.01 && Math.hypot(player.vx, player.vz) < 0.01, null, { timeout: 5000 }).then(() => true, () => false), `stop on a step: y ${(await at()).y.toFixed(2)}`); }
    await js(() => save()); await reload(false); r = await at(); ok(r.room === 'stairs' && r.y > 0.8, 'reload on the stairs: y ' + r.y.toFixed(2)); ok(await js(() => { player.y = 0; return true; }) && (await wait(500), (await at()).y > 0.8), 'height comes back by itself');
    // The bathroom has the same z as the stairs
    await js(() => { game.bathOpen = true; }); await stand(6, 4, 0); ok((await at()).room === 'bath' && (await at()).y === 0, 'the bathroom is still the bathroom');
  }

  if (part === '2') {
    const opened = [...ORDER.slice(0, 12), 'bmirror', 'pipes', 'mail', 'crank', 'rings', 'mat38', 'stairs'];
    await load('offerings', { solved: opened, notes: MEM }); await stand(11.7, 5.8, UP); await wait(200); await click(); ok(/in the lift|в асансьора/.test(await said()), 'figures first: ' + await said());
    await load('offerings', { solved: [...opened, 'offerings'], notes: MEM.slice(0, 4) }); await stand(11.7, 5.8, UP); await wait(200); await click(); await click(); await click(); ok(!await solved('wall38') && /remember everything|спомням всичко/.test(await said()), '4 / 5 memories: the bricks stay');
    await load('offerings', { solved: [...opened, 'offerings'], notes: MEM }); await stand(11.7, 5.8, UP); await wait(200); await click(); const first = await said(); await click(); ok(/Stag|Еленков/.test(first) && /Dove|Гълъбова/.test(await said()), 'one knock for each: ' + first + ' ' + await said());
    await js(() => { player.yaw = 0; }); await wait(300); ok(await js(() => game.wallKnocks) === 0, 'looking away starts again'); await js(() => { player.yaw = Math.PI; }); await wait(300);
    for (let i = 0; i < 3; i++) await click(); ok(await solved('wall38'), 'three knocks'); ok(await js(() => W.bricks.visible && W.wallBlock.on), 'then three knocks answer'); await p.waitForFunction(() => !W.bricks.visible); ok(true, 'and the bricks are gone: ' + await said()); await wait(1200); await shot('p5_wall');
    let r = await walk(['KeyW'], () => player.z > 6.75); ok(r.good && r.room === 'flat38' && Math.abs(r.y - 1.53) < 0.01, 'walk into flat 38: ' + show(r)); await shot('p5_flat');
    r = await walk(['KeyW', 'ShiftLeft'], () => player.z > 8.2, 1500); ok(!r.good, 'its walls hold: z ' + r.z.toFixed(2)); for (const k of ['KeyA', 'KeyD']) { r = await walk([k, 'ShiftLeft'], () => player.x < 10.8 || player.x > 12.6, 1200); ok(!r.good, `x ${r.x.toFixed(2)}`); }
    await js(() => { startHunt(); }); ok(await js(() => !game.hunt), 'he does not come to flat 38'); await js(() => save()); await reload(); ok((await at()).room === 'flat38', 'reload in flat 38');
    const receiver = () => aim('receiver', 11.9, 7.0); await receiver(); await shot('p5_phone'); await p.mouse.down(); await wait(2500); ok(await js(() => !!game.call) && /Kovachev|Ковачев/.test(await said()), 'hold: ' + await said()); await shot('p5_call'); await p.mouse.up(); await wait(200); ok(await js(() => !game.call) && !await solved('call38'), 'let go early');
    ok(/Cut off|Прекъсна/.test(await said()), 'and it says so: ' + await said());
    await receiver(); await p.mouse.down(); await p.waitForFunction(() => game.call?.line === 2, null, { timeout: 20000 }); await wait(100); ok(/Do not get in|Не се качвайте/.test(await said()), await said()); ok(!await solved('call38'), 'not yet'); await p.waitForFunction(() => isSolved('call38'), null, { timeout: 15000 }); await p.mouse.up(); ok(true, 'eight seconds: the call is answered');
    ok(!await solved('report') && await js(() => game.mode === 'play'), 'the report is still waiting'); await p.keyboard.press('Tab'); ok(/18 \/ 19/.test(await p.textContent('.left')), 'journal: still x / 19'); await shot('p5_journal'); await close();
    await stand(11.7, 6.9, DOWN); r = await walk(['KeyW', 'ShiftLeft'], () => player.z < 2.2); ok(r.good && smooth(r) && r.y < 0.01, 'out of the flat and down again: ' + show(r)); await reload(); ok(await js(() => isSolved('call38') && !W.bricks.visible && W.gate.rotation.y === GATE_OPEN), 'all of it after reload');
  }

  if (part === '3') {
    await load('frontdoor', { solved: [...ORDER.slice(0, 12), 'mat38'], notes: MEM }); await js(() => { startHunt(); game.hunt.left = 0.4; }); await p.waitForFunction(() => state.stolen && !game.busy, null, { timeout: 15000 });
    ok(await js(() => state.stolen) === 'key38', 'he takes key 38'); await aim('gate', 11.7, 1.6); await click(); ok(!await solved('stairs'), 'the gate stays shut without it'); await p.keyboard.press('KeyH'); ok(/birdcage|клетка/.test(await said()), 'hint: ' + await said());
    await reload(); await aim('cage', -1.7, -0.4); await shot('p5_cage'); await click(); ok(await js(() => has('key38')), 'taken back from the cage'); await aim('gate', 11.7, 1.6); await click(); ok(await solved('stairs'), 'and the gate opens');
    // A hunt that starts when you are at the top of the stairs: run down to the locker with real keys.
    // The hunt runs on the clock of the game, which is slower than real time when the computer is slow: so the waits here are long, and what counts is hunt.left
    await js(() => { remember('jacket'); }); await stand(11.7, 5.8, DOWN); await js(() => startHunt()); const t = Date.now(); let r = await walk(['KeyW', 'ShiftLeft'], () => player.z < 1.6, 40000); ok(r.good, 'down the stairs during a hunt');
    await js(() => { player.yaw = Math.atan2(player.x - 8.45, player.z + 0.6); }); await walk(['KeyW', 'ShiftLeft'], () => player.x < 8.75, 40000); await js(() => { player.yaw = Math.atan2(player.x - 7.67, player.z + 0.7); player.pitch = -0.2; }); await wait(250); await click();
    ok(await js(() => !!game.hidden && !!game.hunt), `in the locker, ${await js(() => (game.hunt?.left || 0).toFixed(1))} s before he comes in (${((Date.now() - t) / 1000).toFixed(1)} s of real time)`);
    await js(() => { leaveHiding(); }); await p.waitForFunction(() => !game.hunt && !game.busy, null, { timeout: 60000 });
    await stand(11.7, 5.8, DOWN); await js(() => { startHunt(); game.hunt.left = 0.3; }); await p.waitForFunction(() => !game.hunt && !game.busy, null, { timeout: 60000 }); r = await at(); ok(r.room === 'living' && r.y === 0, 'caught on the stairs: you wake up on the floor of the living room');
  }
  await finish();
}).catch(e => { console.log('CRASH', e.stack.slice(0, 600)); process.exit(1); });
