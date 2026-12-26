/* Things that must not go through each other, and sounds that tell you what happened.
   node tests/world.js en-US */
require('./lib').start(100).then(async ({ p, ok, js, wait, load, aim, click, finish }) => {
  await load('mail', { notes: ['letter'] });
  // Smallest box around an object, in metres of the room
  const size = path => js(path => { const o = path.startsWith('o-') ? null : eval(path); let found = o; if (!o) scene.traverse(c => { if (c.userData.el?.id === path) found = c; }); found.updateWorldMatrix(true, true); const all = new THREE.Box3(), one = new THREE.Box3(); found.traverse(m => { if (m.geometry && m.material.visible !== false) all.union(one.setFromBufferAttribute(m.geometry.attributes.position.clone().applyMatrix4(m.matrixWorld))); }); return [all.min.toArray(), all.max.toArray()]; }, path);
  const cm = v => (v * 100).toFixed(1) + ' cm';

  // The bicycle is joined with the room, so build it once more in the same place and measure that one
  const bike = await js(() => { const g = new THREE.Group(); scene.add(g); const b = buildBicycle(g, 12.043, 0.55), box = new THREE.Box3().setFromObject(b, true); scene.remove(g); return [box.min.toArray(), box.max.toArray()]; });
  ok(12.4 - bike[1][0] >= 0 && 12.4 - bike[1][0] < 0.01, `the bicycle touches the wall and does not go into it (${cm(12.4 - bike[1][0])})`);
  ok(bike[1][2] < 1.5, 'the open gate does not hit the bicycle');
  const door = await size('W.fridgeDoor'); ok(door[0][0] > 3.2, `the open fridge door stays out of the wall (${cm(door[0][0] - 3.2)})`);
  const panel = await size('o-fusebox'), card = await size('o-loadcard'), clock = await size('o-kclock'), last = await js(() => { const all = []; scene.traverse(m => { if (W.glow.includes(m.material)) all.push(m.position.z + 0.18); }); return Math.max(...all); });
  ok(panel[0][2] - last > 0.02 && card[0][2] - panel[1][2] > 0.01 && clock[0][1] - card[1][1] > 0.01, `digits, panel, card and clock do not touch (${cm(panel[0][2] - last)}, ${cm(card[0][2] - panel[1][2])}, ${cm(clock[0][1] - card[1][1])})`);
  const plant = await js(() => { const box = new THREE.Box3(); W.living.traverse(m => { if (m.material === MAT.leaf) box.expandByObject(m, true); }); return box.max.toArray(); }); ok(plant[0] < 3 && plant[2] < 2.5, `the leaves stop before the walls (${cm(3 - plant[0])}, ${cm(2.5 - plant[2])})`);
  const mat = await js(() => new THREE.Box3().setFromObject(W.doormat, true).min.x); ok(mat > 7.43, `the doormat lies clear of the threshold (${cm(mat - 7.42)})`);
  const wheel = await js(() => { const g = new THREE.Group(), p = group(g, 0, 0, 2.5, Math.PI); buildPulley(p); const b = new THREE.Box3().setFromObject(g, true); return [b.min.y, 2.5 - b.max.z]; }); ok(wheel.every(v => Math.abs(v) < 0.006), `the wheel stands on the floor and leans on the wall (${wheel.map(cm)})`);

  // Sounds: write down the name of everything that plays
  await js(() => { window.HEARD = []; const play = Sound.play; Sound.play = function (name, ...rest) { HEARD.push(name); return play.call(this, name, ...rest); }; });
  const heard = async () => { const list = await js(() => HEARD.splice(0).join()); return list; };
  await aim('cabdoors', 0.8, -1.1); await heard(); await click(); await wait(200); const a = await heard(); ok(/locked/.test(a), `the cupboard is locked, and you hear it (${a})`);
  await js(() => { Sound.at = null; slideDrawer('drawer2'); }); await wait(300); const open = await heard(); await wait(2600); const shut = await heard(); ok(/drawer/.test(open) && /drawer/.test(shut) && /place/.test(shut), `a drawer: "${open}" when it opens, "${shut}" when it shuts`);
  await js(() => ringPhone(0.4)); await wait(100); const ring = await heard(); ok(ring === 'ring' && await js(() => 'ring' in SOUND_DATA), `the red telephone rings with a real bell (${ring})`);
  // Water in the bathroom: falls down, runs, and stops from the top
  await load('frontdoor', { notes: ['letter'] }); const jet = () => js(() => { const { from, to, wide } = W.stream.userData; return { from, to, wide, seen: W.stream.visible }; });
  await js(() => { game.heat = 1; openHotTap(); }); const falls = await p.waitForFunction(() => W.stream.userData.to > 0 && W.stream.userData.to < 1, null, { timeout: 4000 }).then(() => true, () => false); await p.waitForFunction(() => W.stream.userData.to === 1); ok(falls && (await jet()).seen, 'the water falls down first, then it runs');
  await js(() => openHotTap()); ok((await jet()).seen, 'the tap shuts: the water is not gone at once'); ok(await p.waitForFunction(() => !W.stream.visible, null, { timeout: 8000 }).then(() => true, () => false), 'and then it stops');
  finish();
});
