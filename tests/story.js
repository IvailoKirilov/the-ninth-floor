/* Part 4: five optional memories, and every sentence exists in both languages. */
require('./lib').start().then(async ({ p, ok, js, wait, load, reload, aim, click, close, said, shot, finish }) => {
  // Every key the game can ask for has two texts.
  const missing = await js(() => {
    const need = [...Object.keys(PUZZLES).flatMap(id => ['p_' + id, 'h_' + id, 'n1_' + id]), ...MEMORIES.flatMap(m => ['t_' + m, 'b_' + m]), ...Object.values(PUZZLES).flatMap(q => (q.gives || []).flatMap(g => ['i_' + g, 'd_' + g])),
      ...[...document.querySelectorAll('#world [data-id]')].map(e => e.dataset.id).filter(i => !/^knob-/.test(i)).map(i => 'o_' + i), ...[...document.querySelectorAll('[data-t]')].map(e => e.dataset.t)];
    return [...new Set(need)].filter(k => !TEXT[k]).concat(Object.keys(TEXT).filter(k => TEXT[k].length !== 2 || !TEXT[k][0] || !TEXT[k][1]));
  });
  ok(!missing.length, 'every text in two languages ' + missing);
  const count = () => js(() => MEMORIES.filter(remembers).length), left = async () => { await p.keyboard.press('Tab'); const text = await p.textContent('.left'); await close(); return text.match(/(\d) \/ 5/)[1]; };

  await load('bmirror', { notes: ['letter'] }); ok(await left() === '0', 'journal: 0 / 5'); await wait(200);
  // During a hunt the wardrobe is only a hiding place.
  await js(() => startHunt()); await aim('wardrobe', 1.86, -1.3); await click(); ok(await js(() => !!game.hidden) && await count() === 0, 'hunt: the wardrobe hides you, no memory');
  await js(() => { game.hunt = null; hideNeighbour(); leaveHiding(); }); await wait(300);
  await aim('wardrobe', 1.86, -1.3); await click(); ok(await count() === 1 && /1 \/ 5/.test(await said()) && /Nurse Dove|сестра Гълъбова/.test(await p.textContent('#panel')), 'calm: a memory, ' + await said()); await shot('p4_note'); await close();
  await click(); ok(await js(() => !!game.hidden), 'second click: you can hide there'); await click();

  await aim('cupboard', 4.6, -1.4); await click(); ok(await count() === 1, 'first knock: nothing'); await click(); await wait(1500); await shot('p4_card'); await p.waitForSelector('.note.fishcard'); ok(await count() === 2, 'second knock: a card'); await close();
  await aim('cistern', 5.6, 3.8); await click(); await wait(500); await js(() => { player.pitch -= 0.1; }); await shot('p4_pills'); await p.waitForSelector('.note.pills'); ok(await count() === 3, 'pill bottle in the cistern'); await close();
  await click(); ok(/Rust|Ръжда/.test(await said()), 'after that the cistern is only a cistern');

  await load('rings', { notes: ['letter', 'coat', 'fishcard', 'pills'] });
  await aim('firebox', 11.2, -1.7); await click(); ok(await count() === 3, 'the alarm comes first'); await wait(3000); await shot('p4_request'); await aim('firebox', 11.2, -1.7); await click(); ok(await count() === 4, 'then the request'); await close();
  await aim('locker', 8.7, -0.7); await click(); ok(await count() === 5, 'the jacket'); await close(); ok(await left() === '5', 'journal: 5 / 5');
  await p.keyboard.press('Tab'); ok(await js(() => [...document.querySelectorAll('#noteList h3')].every(h => h.nextElementSibling.getBoundingClientRect().top >= h.getBoundingClientRect().bottom)), 'journal: the buttons are under their headings'); await shot('p4_journal'); await p.click('#noteList [data-note=jacket]'); ok(/3:38/.test(await p.textContent('#panel')), 'a memory can be read again from the journal'); await close();
  await reload(); ok(await js(() => allMemories()), 'all five after reload');
  await aim('mirror', 10, -3.2); await click(); ok(/three of them|Трима са/.test(await said()), 'lift mirror, first time: ' + await said()); await click(); await wait(200); await aim('mirror', 10, -3.2); await click(); ok(/Five places|Пет места/.test(await said()), 'lift mirror, second time: the clue');
  await wait(2500); ok(await js(() => reflections.some(r => r !== glass.view && r.mat.uniforms.lean.value > 0.9 && r.mat.uniforms.veil.value > 0.9)), 'leaning in: the three are clear, and you stand in front of them'); await shot('p4_mirror');
  await finish();
}).catch(e => { console.log('CRASH', e.stack.slice(0, 600)); process.exit(1); });
