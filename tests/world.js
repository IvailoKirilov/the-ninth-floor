/* Things that must not go through each other, and sounds that tell you what happened.
   node tests/world.js en-US */
require('./lib').start(100).then(async ({ ok, js, wait, load, aim, click, finish }) => {
  await load('mail', { notes: ['letter'] });
  // Smallest box around an object, in metres of the room
  const size = path => js(path => { const o = path.startsWith('o-') ? null : eval(path); let found = o; if (!o) scene.traverse(c => { if (c.userData.el?.id === path) found = c; }); found.updateWorldMatrix(true, true); const all = new THREE.Box3(), one = new THREE.Box3(); found.traverse(m => { if (m.geometry && m.material.visible !== false) all.union(one.setFromBufferAttribute(m.geometry.attributes.position.clone().applyMatrix4(m.matrixWorld))); }); return [all.min.toArray(), all.max.toArray()]; }, path);
  const cm = v => (v * 100).toFixed(1) + ' cm';

  // The bicycle is joined with the room, so build it once more in the same place and measure that one
  const bike = await js(() => { const g = new THREE.Group(); scene.add(g); const b = buildBicycle(g, 12.043, 0.55), box = new THREE.Box3().setFromObject(b, true); scene.remove(g); return [box.min.toArray(), box.max.toArray()]; });
  ok(12.4 - bike[1][0] >= 0 && 12.4 - bike[1][0] < 0.01, `the bicycle touches the wall and does not go into it (${cm(12.4 - bike[1][0])})`);
  ok(bike[1][2] < 1.5, 'the open gate does not hit the bicycle');
  const door = await size('W.fridgeDoor'); ok(door[0][0] > 3.2, `the open fridge door stays out of the wall (${cm(door[0][0] - 3.2)})`);
  const panel = await size('o-fusebox'), shelf = await size('o-jars'), card = await size('o-loadcard'); ok(shelf[0][2] - panel[1][2] > 0.02 && panel[0][2] - card[1][2] > 0.01, `panel, shelf and card do not touch (${cm(shelf[0][2] - panel[1][2])}, ${cm(panel[0][2] - card[1][2])})`);

  // Sounds: write down the name of everything that plays
  await js(() => { window.HEARD = []; const play = Sound.play; Sound.play = function (name, ...rest) { HEARD.push(name); return play.call(this, name, ...rest); }; });
  const heard = async () => { const list = await js(() => HEARD.splice(0).join()); return list; };
  await aim('cabdoors', 0.8, -1.1); await heard(); await click(); await wait(200); const a = await heard(); ok(/locked/.test(a), `the cupboard is locked, and you hear it (${a})`);
  await js(() => { Sound.at = null; slideDrawer('drawer2'); }); await wait(300); const open = await heard(); await wait(2600); const shut = await heard(); ok(/drawer/.test(open) && /drawer/.test(shut) && /place/.test(shut), `a drawer: "${open}" when it opens, "${shut}" when it shuts`);
  await js(() => ringPhone(0.4)); await wait(100); const ring = await heard(); ok(ring === 'ring' && await js(() => 'ring' in SOUND_DATA), `the red telephone rings with a real bell (${ring})`);
  finish();
});
