/* The endings. Each one goes through the final report, and "Play again" works after it.
   node tests/endings.js en-US 1   (the number of the ending; 0 = nobody can skip the report) */
require('./lib').start().then(async ({ p, ok, js, wait, solved, load, aim, click, close, said, report, shot, finish, ORDER }) => {
  const n = process.argv[3] || '1', MEM = ['coat', 'fishcard', 'pills', 'request', 'jacket'];
  const open = async () => { await aim('board', 10, -3.4); await click(); await p.waitForSelector('#repForm'); }, msg = () => p.textContent('#repMsg');
  const atTheEnd = async (title, found) => {
    await p.waitForSelector('#end:not([hidden])', { timeout: 90000 }); await wait(1500); await shot('end' + n);
    ok(title.test(await p.textContent('#endT')), 'title: ' + await p.textContent('#endT')); ok(new RegExp(` ${n} \\S+ \\d$`).test(await p.textContent('#endN')), await p.textContent('#endN'));
    const list = await p.locator('#endings li').allTextContents(); ok(list.filter(x => x !== '???').length === found, 'list: ' + list.join(', '));
    ok((await p.textContent('#endB')).length > 60 && await p.locator('#stats dd').count() === 3, 'text and statistics');
    await p.click('#again'); await p.waitForFunction(() => !document.getElementById('loading') && !game.started);
    ok(await js(() => !loadSave() && !state.solved.length) && !await p.isVisible('[data-do=continue]'), 'play again: a clean game'); ok(await js(i => seenEndings().includes(i), Number(n)), 'the ending is remembered');
    await p.click('[data-do=new]'); await wait(600); ok(await js(() => game.mode === 'ride'), 'and a new game starts');
  };

  if (n === '0') {
    await load('rings', { notes: MEM }); ok(!await js(() => solve('report')), 'no report without the figures'); await aim('board', 10, -3.4); await click(); ok(!await p.isVisible('#repForm'), 'the form does not open: ' + await said());
    await load('offerings'); await open(); await p.click('.btns [type=submit]'); ok(!await solved('report'), 'no signature: ' + await msg());
    for (const [typed, shown] of [['3:40', '3:40'], ['03:40', '03:40'], ['340', '3:40'], ['0340', '03:40'], ['3.40', '3:40'], ['15:40', '15:40']]) {
      await p.fill('#repTime', ''); await p.type('#repTime', typed); await p.press('#repTime', 'Tab'); const v = await p.inputValue('#repTime'); ok(v === shown && await js(v => { const [h, m] = readTime(v); return h % 12 === CONFIG.fallTime.h && m === CONFIG.fallTime.m; }, v), `typed ${typed} -> ${v}`);
    }
    for (const time of ['34:0', '3:4', '27:40', '']) { await report('no', { time }); ok(!await solved('report') && await js(() => !game.strikes.report) && /12:05/.test(await msg()), `"${time}" is not a time: no strike. ` + await msg()); }
    await report('no', { time: '0815' }); ok(!await solved('report') && await js(() => game.strikes.report) === 1, 'wrong hour is a mistake: ' + await msg());
    await report('no', { count: '4' }); ok(!await solved('report') && await js(() => game.strikes.report) === 1, 'the newspaper: ' + await msg());
    await report('yes', { last: 'deer' }); ok(!await solved('report'), 'wrong passenger with a lie is still a mistake'); ok(await js(() => game.strikes.report) === 2 && !await p.isVisible('#repForm'), 'the second mistake throws you out');
    ok(await js(() => game.mode === 'play' && !seenEndings().length), 'no ending'); await finish();
  }
  // What is outside the lift: the floor with this number and nothing of the ninth
  const outside = floor => js(f => W.floors[f].visible && Object.values(W.floors).filter(g => g.visible).length === 1 && !landingParts().length, floor);
  if (n === '1') {
    await load('offerings', { notes: ['letter'], seconds: 1520, events: 211, hints: 2 }); ok(await js(() => !MEMORIES.some(remembers)), '0 / 5 memories');
    await open(); await report('no', { time: '3:40' }); ok(await solved('report'), 'the truth, with the hour typed as 3:40'); await p.waitForFunction(() => game.falling && lightInWindow(), null, { timeout: 40000 }); ok(true, 'light in the windows of the doors');
    await p.waitForFunction(() => W.floors[0].visible, null, { timeout: 60000 }); ok(await outside(0), 'the doors open on the ground floor, not on the ninth'); await wait(2600); await shot('end1_ground'); await atTheEnd(/You got out|Излязохте/, 1);
  }
  if (n === '2') {
    await js(() => addEnding(1)); await load('offerings'); await open();
    await report('yes'); ok(!await solved('report') && /TRUTH|ИСТИНАТА/.test(await msg()) && await js(() => !game.strikes.report), 'first lie: ' + await msg() + ' No strike.');
    await report('yes', { count: '2' }); ok(!await solved('report') && await js(() => game.strikes.report) === 1, 'something changed: not the same lie');
    await report('yes'); ok(!await solved('report'), 'so it is asked again'); await close(); await open(); await p.click('.btns [type=submit]'); await wait(300); ok(await solved('report'), 'the same lie twice is accepted');
    for (let i = 0; i < 60 && !await js(() => game.flat37); i++) await wait(1000);
    const inside = await js(() => { let n = 0; scene.updateMatrixWorld(true); W.living.traverseVisible(o => { if (!o.isMesh) return; const v = new THREE.Vector3(), q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).z < -2.7) n++; }); return n; }); ok(inside === 0, 'nothing of the living room reaches into the lift'); await wait(3600); await shot('end2_room'); await wait(7600); await shot('end2_mirror');
    ok(await js(() => game.flat37 && Math.abs(W.selfParts.leaf.rotation.y) < 0.05), 'flat 37, and the cage is shut'); await atTheEnd(/Signed|Подписано/, 2);
  }
  if (n === '3') {
    const ALL = [...ORDER, 'mat38', 'stairs', 'wall38'].filter(i => i !== 'report');
    await js(() => { addEnding(1); addEnding(2); }); await load('offerings', { solved: ALL, notes: MEM }); await open(); await close(); ok(await js(() => allMemories() && !isSolved('call38')), '5 / 5 memories, not answered yet');
    await js(() => { player.x = 11.9; player.z = 7; player.y = floorAt(11.9, 7); }); await wait(400); await aim('receiver', 11.9, 7); await p.mouse.down(); await p.waitForFunction(() => isSolved('call38'), null, { timeout: 40000 }); await p.mouse.up(); ok(!await solved('report'), 'the call does not skip the report');
    await js(() => { player.x = 10; player.z = -3.4; player.y = 0; }); await wait(400); await open(); await report('no', { time: '0815' }); ok(!await solved('report') && await js(() => game.strikes.report) === 1, 'wrong hour is still a mistake');
    await report('no'); ok(await solved('report') && await js(() => game.ending) === 3, 'the truth after the call');
    await p.waitForFunction(() => W.riders.visible, null, { timeout: 40000 }); await wait(1500); await shot('end3_ride'); const stops = [];
    for (const [who, floor] of [['fish', 7], ['deer', 4], ['bird', 2]]) {
      await p.waitForFunction(w => Math.cos(W.rider[w].rotation.y) > 0.9 && W.rider[w].position.z > -2.2, who, { timeout: 60000, polling: 50 }); await shot('end3_' + who); ok(await js(() => Number(W.floorTexture.userData.text)) === floor, `${who} gets out on ${floor}`); ok(await outside(floor), 'and it is their own floor');
      await p.waitForFunction(w => !W.rider[w].visible, who, { timeout: 30000 });
    }
    ok(await js(() => Object.values(W.rider).every(r => !r.visible)), 'nobody is left in the lift'); await p.waitForFunction(() => W.floors[0].visible, null, { timeout: 60000 }); ok(await outside(0), 'the ground floor in the evening'); await atTheEnd(/You picked up|Вдигнахте/, 3);
    // Signing the lie after the call still gives ending 2, never 3
    await load('offerings', { solved: [...ALL, 'call38'], notes: MEM }); await open(); await report('yes'); await p.click('.btns [type=submit]'); await wait(300); ok(await solved('report') && await js(() => game.ending) === 2, 'the lie after the call is still the lie');
  }
  await finish();
}).catch(e => { console.log('CRASH', e.stack.slice(0, 600)); process.exit(1); });
