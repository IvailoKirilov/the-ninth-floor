/* The button "Back to the lift" on the end screen.
   node tests/back.js en-US 1   (1 = after ending 1, on to the memories, flat 38 and ending 3; 2 = ending 2, close the whole browser, and back) */
const { start } = require('./lib'), part = process.argv[3] || '1', fs = require('fs');
const profile = part === '2' ? fs.mkdtempSync(require('os').tmpdir() + '/ninth-') : null;
/* The films are tested in endings.js. Here they run six times faster. */
const fast = () => { const slow = updateTweens; updateTweens = dt => slow(dt * 6); };
const theEnd = async ({ p, wait }) => { await p.waitForSelector('#end:not([hidden])', { timeout: 60000 }); await wait(300); };
const inTheLift = async ({ p, ok, js, aim, click }, what) => {
  const s = await js(() => ({ mode: game.mode, room: currentRoom(), report: isSolved('report'), can: canSolve('report'), n: MAIN.filter(isSolved).length, count: game.report })); ok(s.mode === 'play' && s.room === 'lift' && !s.report && s.can && s.n === 18, `${what}: in the lift, 18 / 19, the report is not sent`);
  await p.mouse.move(450, 310); if (!await js(() => hasMouse())) await click(); await aim('board', 10, -3.4); await click(); await p.waitForSelector('#repForm');
  ok(await p.inputValue('#repTime') === '' && await p.inputValue('#repCount') === '0' && await js(() => !game.report.lines.length && !game.report.lied && document.querySelector('[name=checked]:checked').value === 'yes'), 'the form is empty');
};

start(280, profile).then(async T => {
  const { p, ok, js, wait, solved, load, aim, click, close, said, report, shot, ready, finish, quit } = T;
  if (part === '1') {
    const back = async () => { await p.click('#back'); await p.waitForFunction(() => !document.getElementById('loading') && game.mode === 'play'); await ready(); await wait(300); await js(fast); };
    await load('offerings', { notes: ['letter'], seconds: 700, hints: 2 }); await js(fast); await aim('board', 10, -3.4); await click(); await p.waitForSelector('#repForm'); await report('no'); await theEnd(T);
    ok(await js(() => game.ending) === 1 && await p.isVisible('#back') && await p.isVisible('#again'), 'ending 1, two buttons: ' + (await p.textContent('#back')) + ', ' + (await p.textContent('#again'))); await shot('back_end');
    await back(); await inTheLift(T, 'back'); await close(); ok(await js(() => state.hints === 2 && state.seconds >= 700 && state.notes.includes('letter')), 'time, hints and notes are kept');
    // The five memories, the key, the gate, the bricks and the call: everything with real clicks
    for (const [id, x, z, clicks] of [['wardrobe', 1.86, -1.3, 1], ['cupboard', 4.6, -1.4, 2], ['cistern', 5.6, 3.8, 1], ['firebox', 11.2, -1.7, 2], ['locker', 8.7, -0.7, 1]]) {
      const before = await js(() => state.notes.length); for (let i = 0; i < clicks; i++) { await aim(id, x, z); await click(); if (id === 'firebox' && !i) await wait(3000); } await p.waitForFunction(n => state.notes.length > n && game.mode === 'overlay', before, { timeout: 8000 }); await close();
    }
    ok(await js(() => allMemories()), 'the five memories'); await aim('doormat', 8.3, 1.1); await click(); await aim('gate', 11.7, 1.6); await click(); ok(await solved('stairs'), 'key 38 and the gate');
    await js(() => { player.yaw = Math.PI; player.pitch = 0; player.x = 11.7; player.z = 2.2; }); await wait(1200); await p.keyboard.down('KeyW'); await p.waitForFunction(() => player.z > 5.8, null, { timeout: 20000 }); await p.keyboard.up('KeyW'); await wait(400);
    for (let i = 0; i < 3; i++) await click(); ok(await solved('wall38'), 'up the stairs and three knocks'); await p.waitForFunction(() => !W.bricks.visible); await wait(500);
    await js(() => { player.x = 11.9; player.z = 7; }); await wait(300); await aim('receiver', 11.9, 7); await p.mouse.down(); await p.waitForFunction(() => isSolved('call38'), null, { timeout: 25000 }); await p.mouse.up(); ok(true, 'the call in flat 38');
    await js(() => { player.x = 10; player.z = -3.4; player.y = 0; }); await wait(300); await aim('board', 10, -3.4); await click(); await p.waitForSelector('#repForm'); await report('no'); await theEnd(T); ok(await js(() => game.ending) === 3 && await js(() => seenEndings().length) === 2, 'ending 3');
    await back(); ok(await js(() => isSolved('call38') && allMemories() && !W.bricks.visible), 'back again: the memories and flat 38 are kept'); await inTheLift(T, 'back'); await report('yes'); await p.click('.btns [type=submit]'); await theEnd(T); ok(await js(() => game.ending) === 2 && await js(() => seenEndings().length) === 3, 'and ending 2 from the same game');
    await p.click('#again'); await p.waitForFunction(() => !document.getElementById('loading') && !game.started); ok(await js(() => !loadSave()) && !await p.isVisible('[data-do=continue]') && await js(() => seenEndings().length) === 3, '"Play again" still starts from nothing'); await finish();
  }
  // Close the browser on the end screen, then open it again
  await load('offerings', { notes: ['letter', 'coat'] }); await js(fast); await aim('board', 10, -3.4); await click(); await p.waitForSelector('#repForm'); await report('yes'); await p.click('.btns [type=submit]'); await theEnd(T); ok(await js(() => game.ending) === 2, 'ending 2'); const bad = await quit();
  const U = await start(200, profile); ok(true, 'the browser was closed and opened again');
  U.ok(/^(Back to the lift|Обратно в асансьора)$/.test(await U.p.textContent('[data-do=continue]')), 'the menu offers: ' + await U.p.textContent('[data-do=continue]')); await U.shot('back_menu'); await U.p.click('[data-do=continue]'); await U.wait(900); await inTheLift(U, 'after opening the browser'); await U.close();
  U.ok(await U.js(() => remembers('coat')), 'the memory is kept'); await U.p.reload(); await U.ready(); U.ok(/^(Continue|Продължи)/.test(await U.p.textContent('[data-do=continue]')), 'once you play on, the menu says: ' + await U.p.textContent('[data-do=continue]'));
  if (bad) U.ok(false, 'problems before the browser was closed'); fs.rmSync(profile, { recursive: true, force: true }); await U.finish();
}).catch(e => { console.log('CRASH', e.stack.slice(0, 600)); process.exit(1); });
