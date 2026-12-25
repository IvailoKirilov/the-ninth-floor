/* Helpers for the automatic tests. A test drives the real game in a real browser, with real mouse and keyboard.
   Only drawing is switched off (it is slow without a graphics card), and most walking is replaced by a jump. */
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const ORDER = ['painting', 'clock', 'drawer', 'tv', 'phone', 'book', 'jar', 'fuse', 'stove', 'fridge', 'safe', 'frontdoor', 'bmirror', 'pipes', 'mail', 'crank', 'rings', 'offerings'];
const MID = [450, 310];

/* profile = a folder: then the browser keeps its storage there, as a real one does, and can be closed and opened again. */
async function start(max = 280, profile = null) {
  const clock = setTimeout(() => { console.log('TIMEOUT'); process.exit(1); }, max * 1000);
  const lang = process.argv[2] || 'en-US', options = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }, view = { viewport: { width: 900, height: 620 }, locale: lang };
  const browser = profile ? await chromium.launchPersistentContext(profile, { ...options, ...view }) : await chromium.launch(options), p = await browser.newPage(profile ? undefined : view); p.setDefaultTimeout(40000);
  let bad = 0; const t0 = Date.now();
  const ok = (good, what) => { console.log(((Date.now() - t0) / 1000).toFixed(1), (good ? 'ok   ' : 'FAIL ') + what); if (!good) bad++; };
  p.on('pageerror', e => ok(false, 'ERROR ' + e.stack.slice(0, 400)));
  await p.addInitScript(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16); });

  const ready = async () => {
    await p.waitForFunction(() => !document.getElementById('loading'));
    await p.evaluate(() => { window.DRAW = renderer.render.bind(renderer); renderer.render = () => {}; });
  };
  const js = (f, arg) => p.evaluate(f, arg), wait = ms => p.waitForTimeout(ms), solved = id => js(i => isSolved(i), id);
  /* Continue from a save. upTo = the last solved puzzle, extra = other parts of the save. */
  const load = async (upTo, extra = {}) => {
    const save = { solved: ORDER.slice(0, ORDER.indexOf(upTo) + 1), ...extra };
    await js(s => { game.started = false; localStorage.setItem(SAVE_KEY, JSON.stringify(s)); }, save); await reload();
  };
  /* What the player does: reload the page, press Continue. */
  const reload = async (mouse = true) => { await p.reload(); await ready(); await p.click('[data-do=continue]'); await wait(900); if (mouse) await p.mouse.move(...MID); };
  /* Stand at x, z and look at an object. */
  const aim = async (id, x, z) => {
    await js(([id, x, z]) => {
      player.x = x; player.z = z; player.vx = player.vz = 0; collide(); let o; scene.traverse(q => { if (q.userData.el?.dataset.id === id) o = q; });
      const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), dx = c.x - player.x, dz = c.z - player.z;
      player.yaw = Math.atan2(-dx, -dz); player.pitch = Math.atan2(c.y - EYE - (window.floorAt?.(player.x, player.z) || 0), Math.hypot(dx, dz));
    }, [id, x, z]);
    const got = await p.waitForFunction(i => focusEl?.dataset.id === i, id, { timeout: 3000 }).then(() => id, () => js(() => focusEl?.dataset.id));
    if (got !== id) ok(false, `aim at ${id}, but got ${got}`);
  };
  const click = async options => { await p.waitForFunction(() => game.mode !== 'play' || hasMouse(), null, { timeout: 3000 }).catch(() => {}); await p.mouse.click(...MID, options); await wait(250); };
  const close = async () => { await p.keyboard.press('KeyE'); await wait(250); };
  const said = () => p.textContent('#say');
  /* Fill in the final report and sign it. */
  const report = async (checked, facts = {}) => {
    const { time = '0340', count = '3', last = 'fish' } = facts;
    await p.fill('#repTime', ''); await p.type('#repTime', time); await p.selectOption('#repCount', count); await p.selectOption('#repLast', last); await p.check(`[name=checked][value=${checked}]`);
    await p.click('[type=reset]'); const b = await p.locator('#sign').boundingBox(); await p.mouse.move(b.x + 40, b.y + 50); await p.mouse.down();
    for (let i = 0; i < 10; i++) await p.mouse.move(b.x + 40 + i * 20, b.y + 50 + (i % 2 ? 22 : -22), { steps: 2 }); await p.mouse.up();
    await p.click('.btns [type=submit]'); await wait(300);
  };
  const shot = async name => { if (!process.env.SHOTS) return; await js(() => { renderer.render = DRAW; }); await wait(900); await p.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); await js(() => { renderer.render = () => {}; }); };
  const finish = async () => { console.log(bad ? `${bad} PROBLEMS` : 'ALL OK'); await browser.close(); process.exit(bad ? 1 : 0); };
  const quit = async () => { clearTimeout(clock); await browser.close(); return bad; };
  await p.goto(URL); await ready();
  return { p, ok, js, wait, solved, load, reload, aim, click, close, said, report, shot, finish, quit, ready, ORDER, MID };
}
module.exports = { start, URL };
