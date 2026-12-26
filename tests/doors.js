/* Doors: they are solid at every angle, can be shut and opened again, and stay that way in the save.
   node tests/doors.js en-US 1   (1 = kitchen and front door, 2 = bathroom door and gate) */
require('./lib').start(150).then(async ({ p, ok, js, wait, load, reload, aim, click, finish, ORDER }) => {
  const part = process.argv[3] || '1';
  const listen = () => js(() => { window.HEARD = []; const play = Sound.play; if (!Sound.spied) { Sound.spied = true; Sound.play = function (name, ...rest) { HEARD.push(name); return play.call(this, name, ...rest); }; } });
  const all = [...ORDER.slice(0, 12), 'bmirror', 'pipes', 'mail', 'crank', 'rings', 'mat38', 'stairs'];
  await load('rings', { solved: all, notes: ['letter'], wip: { bathOpen: true, shut: [], strikes: {} } });
  /* Walk in a straight line for some metres, through the real collide(). Gives back where you end. */
  const walk = (from, to) => js(([from, to]) => { [player.x, player.z] = from; const n = 60; for (let i = 0; i < n; i++) { player.x += (to[0] - from[0]) / n; player.z += (to[1] - from[1]) / n; collide(); } return [player.x, player.z]; }, [from, to]);
  /* The door is a wall: nobody may stand closer to the leaf than this. */
  const gap = id => js(id => { const d = W.doors[id], a = d.turn + d.leaf.rotation.y; let best = 9; for (let k = 0; k <= 40; k++) best = Math.min(best, Math.hypot(player.x - d.x - Math.sin(a) * d.long * k / 40, player.z - d.z - Math.cos(a) * d.long * k / 40)); return best; }, id);
  const inWall = () => js(() => colliders.some(c => c.on && player.x > c.x0 && player.x < c.x1 && player.z > c.z0 && player.z < c.z1));
  const still = id => p.waitForFunction(id => { const d = W.doors[id]; return Math.abs(d.leaf.rotation.y - (game.shut.includes(id) ? d.shut : d.open)) < 0.001; }, id);
  // [id, one side, other side, stand here to click it when open, across the open leaf: from, to]
  for (const [id, a, b, look, x1, x2] of [
    ['kdoor', [2.3, 1.42], [4.3, 1.42], [4.3, 1.5], [3.65, 1.5], [3.65, 0.2]],
    ['fdoor', [6.5, 1.42], [8.6, 1.42], [8.6, 1.5], [7.85, 1.5], [7.85, 0.2]],
    ['bdoor', [6.42, 1.9], [6.42, 3.5], [6.5, 3.6], [6.4, 3.05], [5.2, 3.05]],
    ['gate', [11.7, 1.7], [11.7, 2.95], [11.5, 1.2], [11.6, 2.1], [12.38, 2.1]]].filter(([id]) => /[kf]door/.test(id) === (part === '1'))) {
    const near = (r, to) => Math.hypot(r[0] - to[0], r[1] - to[1]) < 0.12;
    ok(near(await walk(a, b), b) && near(await walk(b, a), a), `${id}: open, you walk through both ways`);
    const r = await walk(x1, x2); ok(!near(r, x2) && await gap(id) > 0.24 && !await inWall(), `${id}: not through the open door itself (${r.map(v => v.toFixed(2))})`);
    await aim(id, ...look); ok(/close|затвори/.test(await p.textContent('#prompt')), 'prompt: ' + await p.textContent('#prompt')); await listen(); await click(); await still(id); const heard = await js(() => HEARD.join()); ok(/creak|squeak/.test(heard) && !/thud|gate|doorOpen/.test(heard), `${id}: shuts without a slam (${heard})`);
    ok(await gap(id) > 0.24 && !await inWall(), `${id}: shut, and it did not swing through you`);
    ok(!near(await walk(a, b), b) && !near(await walk(b, a), a), `${id}: shut, you cannot pass`);
    for (const side of [a, b]) {                                             // stand right in its way, from both sides
      await js(([id, s]) => { [player.x, player.z] = s; if (game.shut.includes(id)) swingDoor(id); }, [id, side]); await still(id);
      const mid = [(a[0] + b[0]) / 2 + (side === a ? -0.1 : 0.1) * (b[0] - a[0] ? 1 : 0), (a[1] + b[1]) / 2]; await js(([id, m]) => { [player.x, player.z] = m; swingDoor(id); }, [id, mid]); await still(id); await wait(150);
      ok(await gap(id) > 0.24 && !await inWall(), `${id}: it pushes you out of the doorway`);
    }
    await reload(); ok(await js(id => game.shut.includes(id) && W.doors[id].leaf.rotation.y === W.doors[id].shut, id), `${id}: still shut after a reload`);
    await aim(id, ...a); ok(/open|отвори/.test(await p.textContent('#prompt')), 'prompt: ' + await p.textContent('#prompt')); await click(); await still(id); ok(await js(id => !game.shut.includes(id), id), `${id}: opened again from the other side`);
  }
  if (part === '1') {                                                         // the papers in the rooms: real sentences, painted again in the other language
    const looks = () => js(() => papers.map(([texture]) => texture.image.toDataURL())), before = await looks();
    await js(() => { lang = lang === 'en' ? 'bg' : 'en'; paintWords(); }); const after = await looks(); ok(before.length === 8 && before.every((picture, i) => picture !== after[i]), `${before.length} papers change with the language`);
  }
  if (part === '2') {                                                         // locked is not the same as shut
    await load('jar'); await aim('bdoor', 6.4, 1.6); ok(/use|използвай/.test(await p.textContent('#prompt')), 'a locked door says: ' + await p.textContent('#prompt')); await click(); await wait(300); ok(await js(() => !game.bathOpen && !game.shut.length && W.bdoor.rotation.y === 0), 'and it stays locked');
  }
  finish();
});
