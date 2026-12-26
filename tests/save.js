/* Part 3: half-finished work is kept when you leave and after a reload; the notebook introduces itself.
   node tests/save.js en-US 1   (parts 1, 2, 3, 4) */
require('./lib').start().then(async ({ p, ok, js, wait, solved, load, reload, aim, click, close, said, report, shot, finish, MID }) => {
  const same = async (what, read, mouse) => { const a = JSON.stringify(await js(read)); await reload(mouse); const b = JSON.stringify(await js(read)); ok(a === b, `${what} after reload: ${b}`); };

  const PART = process.argv[3] || '1';
  if (PART === '1') {
  // ---- a new game: the notebook
  await p.click('[data-do=new]'); await wait(500); await p.keyboard.press('KeyE'); await wait(1700); await p.mouse.move(...MID);
  ok(!await p.isVisible('#keys'), 'no key chips before the note');
  await aim('letter', 0.1, -0.5); await click(); await close();
  ok(/notebook|Тетрадката/.test(await said()) && await p.isVisible('#keys'), 'after the note: ' + await said());
  await wait(500); ok(await js(() => W.notebook.material.emissiveIntensity > 0), 'the notebook glows'); await js(() => { player.pitch = -0.85; player.yaw = 2.9; }); await shot('p3_table');
  await aim('notebook', -0.18, -0.5); await click(); ok(/This time|Този път/.test(await p.inputValue('#panel textarea')), 'clicking it opens it, with one line inside'); await shot('p3_book');
  const b = await p.locator('#panel .page canvas').boundingBox(); await p.mouse.move(b.x + 80, b.y + 150); await p.mouse.down(); await p.mouse.move(b.x + 180, b.y + 190, { steps: 6 }); await p.mouse.up();
  ok(/Keep in sight|Дръж пред очите/.test(await said()) && await p.isVisible('.tip'), 'first drawing points at "Keep in sight"');
  await p.click('.close'); await wait(300); ok(await js(() => W.notebook.material.emissiveIntensity === 0), 'no glow any more'); await shot('p3_hud');
  await js(() => solve('painting')); await p.waitForFunction(() => /write that down|запиша/.test($('say').textContent), null, { timeout: 20000 }).then(() => ok(true, 'after the portrait: write it down'), () => ok(false, 'after the portrait'));
  await js(() => { player.x = 1.4; player.z = 1.3; player.yaw = 1; player.pitch = 0.2; save(); }); await same('position', () => [player.x, player.z, player.yaw, player.pitch].map(v => v.toFixed(2)), false);
  const turned = (ms, x, y) => js(([ms, x, y]) => { const was = [player.yaw, player.pitch], e = new MouseEvent('mousemove', { movementX: x, movementY: y }); Object.defineProperty(e, 'timeStamp', { value: game.lockTime + ms }); lookWithMouse(e); const did = player.yaw !== was[0] || player.pitch !== was[1]; [player.yaw, player.pitch] = was; return did; }, [ms, x, y]);
  ok(!await turned(300, -124, -295) && await turned(300, 12, 5) && await turned(1500, -124, -295), 'the jump of the mouse after "Continue" does not turn the camera, your own movement does');

  const turn = ago => js(ago => { const yaw = player.yaw; game.lockTime = performance.now() - ago; canvas.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: 90, movementY: 0 })); return Math.abs(player.yaw - yaw) > 0.01; }, ago);
  ok(!await turn(0) && await turn(1000), 'the jump when the game catches the mouse does not turn the camera, your own hand does');

  // ---- living room: hands, tape, television
  await aim('clock', -1.6, -1.2); await p.keyboard.down('KeyR'); for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, -100); await wait(30); } await js(() => { player.pitch = -1; }); await wait(200); await p.keyboard.up('KeyR');
  ok(await js(() => game.minutes) > 0, 'clock hands stay when you look away'); await wait(1500); await same('clock hands', () => [game.minutes, +W.minuteHand.rotation.z.toFixed(3)]);
  await load('drawer'); await aim('tv', 1.5, -1); await js(() => insertTape()); await aim('tv', 1.5, -1); await click();
  await p.locator('#tuner [name=hold]').evaluate(i => { i.value = 55; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
  await close(); await aim('tv', 1.5, -1); await click(); ok(await p.inputValue('#tuner [name=hold]') === '55', 'TV knobs kept on leave'); await close();
  await same('tape and TV knobs', () => [game.tapeIn, game.tvKnobs, W.tvKnobs.map(k => +k.rotation.z.toFixed(2))]);
  await aim('phone', -1.9, 1.5); await click(); await close(); await aim('phone', -1.9, 1.5); await click(); ok((await p.textContent('#dialled')) === '– – – –', 'phone starts empty'); await close();

  }
  if (PART === '2') {
  // ---- kitchen: fuse box, stove, fridge, safe, boiler, bathroom door
  await load('jar'); await js(() => { insertFuse(); }); await aim('breaker2', 6.35, 0); await click(); await same('fuse box', () => [game.fuseIn, game.breakers, W.breakers.map(b => b.rotation.x), W.flags[2].material.color.getHex()]);
  await load('fuse'); await aim('knob-bird', 5.7, -1.2); for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, 100); await wait(160); } await same('stove', () => [game.knobs, +W.knobs.bird.rotation.z.toFixed(2)]);
  await aim('fridge', 3.75, -1); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowDown'); ok(await js(() => game.arrows.length) === 2, 'two arrows'); await js(() => { player.yaw += 2; }); await wait(300); ok(await js(() => game.arrows.length) === 0, 'looking away: ' + await said());
  await aim('bswitch', 6.9, 1.7); await click(); await aim('bdoor', 6.3, 1.6); await click(); await p.waitForFunction(() => game.heat > 0.03 && W.bdoor.rotation.y < -0.2); await same('boiler and bathroom door', () => [game.boiler, game.bathOpen, W.bdoor.rotation.y < -0.1, W.boilerKey.rotation.x, game.heat > 0.02]);
  await js(() => { game.heat = 1; }); await aim('taphot', 6.3, 4.4); await click(); await wait(300); await same('hot tap', () => [game.hot, W.stream.visible, game.heat, currentRoom()]);

  // ---- bathroom: two valves of four
  // Hold until the game says the wheel has turned: on a slow computer the game's clock runs slower than the real one.
  const holdUntilTurned = async n => { await p.mouse.down(); await p.waitForFunction(n => game.turned.includes(n) || state.solved.includes('pipes'), n, { timeout: 8000 }).catch(() => {}); await p.mouse.up(); };
  await load('bmirror'); for (const n of [4, 2]) { await aim('valve' + n, 6.2, 3.2 + (n - 1) * 0.42); await holdUntilTurned(n); } await wait(300);
  ok((await js(() => game.turned.join())) === '4,2', 'two valves turned'); await same('valves', () => [game.turned, W.valves.map(v => [+v.userData.wheel.rotation.z.toFixed(2), v.userData.turn || 0])]);
  for (const n of [3, 1]) { await aim('valve' + n, 6.2, 3.2 + (n - 1) * 0.42); await holdUntilTurned(n); } await wait(300); ok(await solved('pipes'), 'and the last two finish the puzzle');

  }
  if (PART === '3') {
  // ---- landing: mail, resonator
  await load('pipes'); await aim('mail', 11.3, -0.6); await click(); await p.dragAndDrop('.env[data-to=bird]', '.mbox[data-floor="2"]'); await p.dragAndDrop('.env[data-to=fox]', '.mbox[data-floor="6"]'); await close(); await aim('mail', 11.3, -0.6); await click();
  ok(await p.locator('.mbox .env').count() === 2, 'letters kept on leave'); await close(); await same('letters', () => game.mail);
  await load('mail'); await aim('crankbox', 8.55, -1.4); await click(); await wait(200); await same('the crank stays in the generator', () => [game.crankIn, W.crankHandle.visible]);
  await load('crank'); await aim('rings', 11.3, -1.5); await click(); await wait(200);
  const touch = async (n, dir, felt) => { await p.check(`[name=dir][value=${dir}]`); await p.check(`[name=felt][value="${felt}"]`); const b = await p.locator(`.ring[data-ring="${n}"]`).boundingBox(); await p.mouse.click(b.x + b.width / 2, n === 4 ? b.y + b.height / 2 : b.y + b.height * 0.06); };
  await touch(3, 'bubble', 0); await wait(1500); await touch(4, 'capture', 2); await wait(100); await close(); await aim('rings', 11.3, -1.5); await click();
  const panel = () => js(() => [$('waves').innerText.replace(/\s+/g, ' '), $('ringForm').dir.value, $('ringForm').felt.value, game.rings.played]);
  const a = JSON.stringify(await panel()); ok(/capture","2/.test(a) && (await js(() => game.rings.played.length)) === 2, 'resonator kept on leave, even in the middle of a wave: ' + a); await close(); await reload(); await aim('rings', 11.3, -1.5); await click(); ok(JSON.stringify(await panel()) === a, 'resonator after reload'); await shot('p3_rings');
  await p.click('#again3'); ok(await js(() => !game.rings.played.length), '"Start again" still works'); await touch(3, 'bubble', 0); await wait(1500); await touch(4, 'capture', 0); await wait(1700); await touch(4, 'bubble', 2); await wait(80); await close(); await aim('rings', 11.3, -1.5); await click(); await wait(1500); ok(await solved('rings'), 'closed right after the third wave: it still counts');

  // ---- lift: figures and the report
  await load('rings'); await aim('slot1', 9.8, -3.55); await p.keyboard.press('Digit3'); await click(); await same('figure in a hollow', () => [game.slots, W.slots[1].userData.fig !== undefined, inventory().length]);
  await load('offerings'); await aim('board', 10, -3.4); await click(); await p.type('#repTime', '03'); await p.selectOption('#repCount', '2'); await p.check('[value=no]');
  const s = await p.locator('#sign').boundingBox(); await p.mouse.move(s.x + 40, s.y + 40); await p.mouse.down(); await p.mouse.move(s.x + 200, s.y + 60, { steps: 5 }); await p.mouse.up(); await close(); await aim('board', 10, -3.4); await click();
  const form = () => js(() => [$('repTime').value, $('repCount').value, $('repForm').checked.value, game.report.lines]); const f = JSON.stringify(await form()); ok(f.startsWith('["03","2","no",[[['), 'report kept on leave: ' + f.slice(0, 40)); await close(); await reload(); await aim('board', 10, -3.4); await click(); ok(JSON.stringify(await form()) === f, 'report after reload'); await shot('p3_report');
  await p.click('[type=reset]'); ok(await js(() => !game.report.lines.length && $('repTime').value === '03'), '"Clear" clears only the signature'); await close();

  }
  if (PART === '4') {
  // ---- saves made before this version
  for (const last of ['painting', 'tv', 'fuse', 'bmirror', 'offerings']) { await load(last); ok(await js(() => state.solved.length > 0 && game.mode === 'play' && isOpen(currentRoom())), 'old save loads: ' + last); }
  await load('phone', { notes: ['letter', 'photo'], seconds: 300, hints: 2, events: 90, book: [{ text: 'mine', lines: [] }], pin: 0, seen: [], stolen: null }); ok(await p.isVisible('#pin') && await js(() => state.seconds >= 300 && bookPage(0).text === 'mine'), 'old notebook and time are still there');
  await load('painting', { at: [10, -3.5, 0, 0] }); ok(await js(() => currentRoom() === 'living'), 'an edited position cannot jump into the lift');
  // ---- mistakes: a reload does not wash them away
  await load('bmirror'); const strikes = () => js(() => game.strikes.mail || 0), wrongMail = () => js(() => wrong('mail', 's_mailBad'));
  await wrongMail(); await reload(); ok(await strikes() === 1, 'one mistake after reload'); await wrongMail(); await reload(); ok(await strikes() === 2 && await js(() => !game.hunt), 'two mistakes after reload, he is not here yet');
  await wrongMail(); ok(await js(() => !!game.hunt), 'the third one brings him'); await reload(); ok(await js(() => game.hunt?.phase === 'coming' && game.hunt.left > 5), 'a reload does not send him away');
  await js(() => { game.hunt.left = 0.2; }); await p.waitForFunction(() => !game.hunt && !game.busy, null, { timeout: 20000 }); await reload(); ok(await strikes() === 0 && await js(() => !game.hunt), 'after the hunt you start from zero, also after a reload');
  await wrongMail(); await load('mail', { wip: { strikes: { mail: 1 } } }); ok(await js(() => solve('crank') && game.strikes.crank === 0 && game.strikes.mail === 1), 'only the solved puzzle is cleared');
  }
  await finish();
}).catch(e => { console.log('CRASH', e.stack.slice(0, 600)); process.exit(1); });
