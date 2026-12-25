/* The endings. Each one goes through the final report, and "Play again" works after it.
   node tests/endings.js en-US 1   (the number of the ending; 0 = nobody can skip the report) */
require('./lib').start().then(async ({ p, ok, js, wait, solved, load, aim, click, close, said, report, shot, finish }) => {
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
    await report('no', { time: '0815' }); ok(!await solved('report') && await js(() => game.strikes.report) === 1, 'wrong hour is a mistake: ' + await msg());
    await report('no', { count: '4' }); ok(!await solved('report') && await js(() => game.strikes.report) === 1, 'the newspaper: ' + await msg());
    await report('yes', { last: 'deer' }); ok(!await solved('report'), 'wrong passenger with a lie is still a mistake'); ok(await js(() => game.strikes.report) === 2 && !await p.isVisible('#repForm'), 'the second mistake throws you out');
    ok(await js(() => game.mode === 'play' && !seenEndings().length), 'no ending'); await finish();
  }
  if (n === '1') {
    await load('offerings', { notes: ['letter'], seconds: 1520, events: 211, hints: 2 }); ok(await js(() => !MEMORIES.some(remembers)), '0 / 5 memories');
    await open(); await report('no'); ok(await solved('report'), 'the truth'); await atTheEnd(/You got out|Излязохте/, 1);
  }
  if (n === '2') {
    await js(() => addEnding(1)); await load('offerings'); await open();
    await report('yes'); ok(!await solved('report') && /TRUTH|ИСТИНАТА/.test(await msg()) && await js(() => !game.strikes.report), 'first lie: ' + await msg() + ' No strike.');
    await report('yes', { count: '2' }); ok(!await solved('report') && await js(() => game.strikes.report) === 1, 'something changed: not the same lie');
    await report('yes'); ok(!await solved('report'), 'so it is asked again'); await close(); await open(); await p.click('.btns [type=submit]'); await wait(300); ok(await solved('report'), 'the same lie twice is accepted');
    for (let i = 0; i < 60 && !await js(() => game.flat37); i++) await wait(1000); await wait(3600); await shot('end2_room'); await wait(7600); await shot('end2_mirror');
    ok(await js(() => game.flat37 && Math.abs(W.selfParts.leaf.rotation.y) < 0.05), 'flat 37, and the cage is shut'); await atTheEnd(/Signed|Подписано/, 2);
  }
  await finish();
}).catch(e => { console.log('CRASH', e.stack.slice(0, 600)); process.exit(1); });
