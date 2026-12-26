/* ============================================================
   FLOORS – what you see outside the lift in endings 1 and 3.
   Every neighbour has a floor of their own, and floor 0 is the way out.
   All of them stand in the same place, before the lift, and are hidden.
   showFloor(7) puts the ninth floor away and shows the seventh.
   ============================================================ */
const HALL = { x0: 8.4, x1: 11.6, z0: -2.45 };

function buildFloors() {
  W.floors = {}; W.homeDoor = {}; W.homeSign = {};
  const look = {                                      // walls, floor and front door of each neighbour
    fish: { wall: material({ map: TX.concrete, color: 0x7fb6d8 }), floor: MAT.terrazzo, door: material({ map: TX.doorpaint, color: 0xd8c9a0 }) },
    deer: { wall: material({ map: TX.wallpaper, color: 0xd8b48a }), floor: MAT.parquet, door: MAT.wood },
    bird: { wall: MAT.tiles, floor: MAT.lino, door: material({ map: TX.plain, color: 0xb9b6a6 }) },
  };
  for (const who in look) buildHome(who, look[who]);
  buildEntrance();
  for (const n in W.floors) W.floors[n].traverse(o => { o.raycast = () => {}; });
}
/* Floor, ceiling, bulb and walls. The far wall, at z1, has a hole in the middle: w wide and h high. */
function hall(z1, wall, floor, w, h) {
  const { x0, x1, z0 } = HALL, g = new THREE.Group(); scene.add(g); g.visible = false;
  box(g, x1 - x0, 0.1, z1 - z0, floor, 10, -0.1, (z0 + z1) / 2, true); box(g, x1 - x0, 0.1, z1 - z0, MAT.concrete, 10, H, (z0 + z1) / 2, true);
  for (const x of [x0 - 0.05, x1 + 0.05]) box(g, 0.1, H, z1 - z0, wall, x, 0, (z0 + z1) / 2, true);
  for (const s of [-1, 1]) { const side = (x1 - x0 - w) / 2; box(g, side, H, 0.1, wall, 10 + s * (w + side) / 2, 0, z1 + 0.05, true); box(g, 0.07, h, 0.16, MAT.dark, 10 + s * (w / 2 + 0.03), 0, z1 + 0.03); }
  box(g, w, H - h, 0.1, wall, 10, h, z1 + 0.05, true); box(g, w + 0.13, 0.07, 0.16, MAT.dark, 10, h, z1 + 0.03);
  cyl(g, 0.01, 0.01, 0.3, MAT.black, 10, 2.3, -0.6, 4); ball(g, 0.05, W.bulb, 10, 2.27, -0.6, 7).castShadow = false;
  return g;
}
/* A small plate. The words are painted in showFloor(), because the player can change the language. */
function plate(g, w, h, x, y, z) { box(g, w + 0.03, h + 0.03, 0.012, MAT.brass, x, y - h / 2 - 0.015, z + 0.006); const tex = makeTexture(256, Math.round(256 * h / w), () => {}, w * TINY, h * TINY); picture(g, w, h, tex, x, y, z - 0.004, { emissive: 0x14100a }).rotation.y = Math.PI; return tex; }
function paintPlate(tex, text) { tex.repaint((c, w, h) => { fill(c, w, h, '#d9cda6'); c.fillStyle = '#2a1a10'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${h * 0.8}px "PT Mono", monospace`; c.fillText(text, w / 2, h * 0.54, w * 0.92); }); }

function buildHome(who, { wall, floor, door }) {
  const n = CONFIG.tenants[who].floor, z = 1.3, g = W.floors[n] = hall(z, wall, floor, 0.9, 2.1);
  // The front door, and a warm little room behind it. The group stands at the hinge.
  const d = W.homeDoor[n] = group(g, 10.44, 0, z + 0.05); box(d, 0.88, 2.08, 0.05, door, -0.44, 0, 0); for (const y of [0.2, 1.15]) chunk(d, 0.62, 0.75, 0.02, door, -0.44, y, -0.03, 0.008); ball(d, 0.028, MAT.brass, -0.8, 1, -0.06, 7);
  const warm = material({ map: TX.wallpaper, emissive: 0x8a4a18 }); box(g, 2, H, 0.05, warm, 10, 0, z + 1.3); for (const s of [-1, 1]) box(g, 0.05, H, 1.2, warm, 10 + s * 0.8, 0, z + 0.7); box(g, 2, 0.05, 1.3, MAT.parquet, 10, -0.05, z + 0.7); box(g, 2, 0.05, 1.3, warm, 10, 2.3, z + 0.7);
  W.homeSign[n] = [plate(d, 0.56, 0.15, -0.44, 1.56, -0.05), plate(g, 0.26, 0.26, 9.2, 1.75, z - 0.01)];
  loft(g, [[0.8, 0.45, 0, 0.03], [0.78, 0.43, 0.018, 0.03]], who === 'fish' ? MAT.ink : who === 'deer' ? MAT.moss : MAT.white, 10, 0, z - 0.32);
  if (who === 'fish') { bucketHandle(buildBucket(group(g, 10.95, 0, 0.95), MAT.enamel, 0.16, 0.34, 0, 0, 0), 0.16, 0.34, 0.9); rod(g, 0.012, MAT.lightwood, [11.3, 0, 0.8], [11.05, 2.2, 1.25], 5); }      // ready to go fishing
  if (who === 'deer') { chunk(g, 0.34, 0.2, 0.03, MAT.wood, 10, 2.28, z - 0.02); antlers(group(g, 10, 0.72, z - 0.06), 1); const c = group(g, 11.1, 0, 0.9, Math.PI * 0.9); buildChair(c); }      // a chair to rest on the way
  if (who === 'bird') { redCross(group(g, 10.85, 1.65, z - 0.012), 0.24); buildPlant(group(g, 10.95, 0, 0.95)); }
}
/* Floor 0: the glass front door of the block. */
function buildEntrance() {
  const z = 1.9, g = W.floors[0] = hall(z, material({ map: TX.landing, color: 0xf2dcb8 }), MAT.lino, 1.8, 2.15);
  W.outside = makeTexture(360, 430, () => {}, 1.8 * SURFACE * 1.5, 2.15 * SURFACE * 1.5); picture(g, 1.8, 2.15, W.outside, 10, 1.075, z + 0.09, { color: 0, emissive: 0xffffff, emissiveMap: W.outside, emissiveIntensity: 1.1 }).rotation.y = Math.PI;
  for (const s of [-1, 1]) { for (const x of [0.03, 0.87]) box(g, 0.06, 2.15, 0.05, MAT.metal, 10 + s * x, 0, z + 0.05); for (const y of [0, 0.9, 2.09]) box(g, 0.86, 0.07, 0.05, MAT.metal, 10 + s * 0.45, y, z + 0.05); rod(g, 0.014, MAT.brass, [10 + s * 0.1, 0.98, z - 0.02], [10 + s * 0.1, 1.35, z - 0.02], 6); }
  W.homeSign[0] = [plate(g, 0.8, 0.22, 10, 2.4, z - 0.01), plate(g, 0.26, 0.26, 8.72, 1.75, z - 0.01)];
  // Letter boxes for eight floors, not nine, and a plant that somebody waters
  for (let i = 0; i < 8; i++) { const y = 1.62 - Math.floor(i / 2) * 0.24, q = -0.7 + (i % 2) * 0.36; box(g, 0.08, 0.22, 0.34, MAT.green, HALL.x1 - 0.04, y, q); box(g, 0.01, 0.015, 0.2, MAT.black, HALL.x1 - 0.083, y + 0.16, q); }
  buildPlant(group(g, 8.75, 0, 1.55)); loft(g, [[1.5, 0.7, 0, 0.03], [1.48, 0.68, 0.015, 0.03]], MAT.felt, 10, 0, z - 0.45);
}
/* The street behind the glass: morning in ending 1, a winter evening in ending 3 */
function paintStreet(evening) {
  W.outside.repaint((c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.8); for (const [at, colour] of evening ? [[0, '#1d2440'], [0.6, '#5a4152'], [1, '#c9763a']] : [[0, '#a9c4d6'], [0.6, '#e6dcc0'], [1, '#ffe9b0']]) sky.addColorStop(at, colour); fill(c, w, h, sky);
    for (const [x, y, bw] of [[-0.05, 0.36, 0.42], [0.62, 0.26, 0.5]]) {
      c.fillStyle = evening ? '#20202c' : '#94968f'; c.fillRect(x * w, y * h, bw * w, h);
      for (let i = 0; i < 24; i++) { c.fillStyle = evening ? (i * 7 % 5 < 3 ? '#ffc15a' : '#14141c') : '#6d7678'; c.fillRect((x + 0.05 + (i % 4) * bw / 4.4) * w, (y + 0.04 + Math.floor(i / 4) * 0.075) * h, w * 0.055, h * 0.04); }
    }
    c.fillStyle = evening ? '#6f7488' : '#8b9468'; c.fillRect(0, h * 0.8, w, h * 0.2); c.fillStyle = evening ? '#9298aa' : '#c3b995'; c.beginPath(); c.moveTo(w * 0.42, h * 0.8); c.lineTo(w * 0.58, h * 0.8); c.lineTo(w * 0.85, h); c.lineTo(w * 0.15, h); c.fill();
    if (evening) { c.fillStyle = '#e8ebf2'; for (let i = 0; i < 70; i++) c.fillRect(rnd() * w, rnd() * h, 4, 4); }                                  // snow
  });
}
function showFloor(n, evening = false) {
  for (const o of landingParts()) o.visible = false;
  for (const i in W.floors) W.floors[i].visible = Number(i) === n;
  const who = Object.keys(CONFIG.tenants).find(i => CONFIG.tenants[i].floor === n);
  paintPlate(W.homeSign[n][0], who ? t('n_' + who) : t('exitSign')); paintPlate(W.homeSign[n][1], String(n));
  if (n === 0) { paintStreet(evening); W.landingLight.color.set(evening ? 0xffb060 : 0xfff0d0); }
  refreshShadows();
}

/* ---------- the three neighbours: one clear sign for each ----------
   They stay dark, but you can tell them apart by their outline. The same three signs are painted in the lift mirror (drawCabin). */
function antlers(g, k) {                               // on a head at height 1.62; k = how big
  for (const s of [-1, 1]) {
    const p = (x, y, z = 0) => [s * x * k, 1.62 + y * k, z * k];
    tube(g, 0.016 * k, MAT.bone, [p(0.05, 0.1), p(0.15, 0.16), p(0.25, 0.25), p(0.27, 0.4)], 5, 2);
    for (const [a, b] of [[p(0.13, 0.15), p(0.11, 0.29, 0.03)], [p(0.21, 0.21), p(0.18, 0.36, 0.03)], [p(0.26, 0.29), p(0.36, 0.36, 0.02)]]) rod(g, 0.011 * k, MAT.bone, a, b, 5);
  }
}
function redCross(g, size) { box(g, size, size, 0.01, MAT.white, 0, -size / 2, 0); box(g, size * 0.7, size * 0.22, 0.02, MAT.red, 0, -size * 0.11, 0); box(g, size * 0.22, size * 0.7, 0.02, MAT.red, 0, -size * 0.35, 0); }
const SIGNS = {
  deer(g) { antlers(g, 1); },
  bird(g) {                                            // folded wings and the cap of a nurse
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) { const f = cut(g, [[0, 0], [0.05, -0.08], [0.045, -0.62 + i * 0.07], [0, -0.7 + i * 0.07], [-0.045, -0.6 + i * 0.07], [-0.05, -0.08]], 0.014, MAT.bone, s * (0.36 - i * 0.045), 1.44 - i * 0.012, -0.15 - i * 0.008); f.rotation.z = s * (0.16 - i * 0.02); }      // long feathers, side by side
      tube(g, 0.045, MAT.bone, [[s * 0.1, 1.3, -0.14], [s * 0.2, 1.47, -0.15], [s * 0.32, 1.5, -0.15], [s * 0.39, 1.38, -0.15]], 6, 2);
    }
    loft(g, [[0.2, 0.2, 0, OVAL], [0.25, 0.21, 0.09, OVAL], [0.2, 0.16, 0.11, OVAL]], MAT.white, 0, 1.7, 0); box(g, 0.075, 0.024, 0.02, MAT.red, 0, 1.738, 0.105); box(g, 0.024, 0.075, 0.02, MAT.red, 0, 1.712, 0.105);
  },
  fish(g) {                                            // a hat, and the carp for Nikulden in his arms
    lathe(g, [[0.21, 0], [0.215, 0.012], [0.12, 0.03], [0.115, 0.11], [0.09, 0.13]], MAT.tan, 0, 1.7, 0, 10);
    const f = group(g, 0, 1.12, 0.24); f.rotation.z = 0.12; loft(f, [[0.02, 0.02, -0.27, OVAL], [0.1, 0.07, -0.17, OVAL], [0.17, 0.1, 0, OVAL], [0.13, 0.09, 0.16, OVAL], [0.05, 0.05, 0.26, OVAL]], MAT.chrome, 0, 0, 0).rotation.z = -Math.PI / 2;
    cut(f, [[-0.25, 0], [-0.4, 0.12], [-0.36, 0], [-0.4, -0.12]], 0.02, MAT.chrome, 0, 0, 0); cut(f, [[-0.1, 0.07], [-0.02, 0.15], [0.1, 0.12], [0.1, 0.06]], 0.015, MAT.chrome, 0, 0, 0); ball(f, 0.013, MAT.black, 0.19, 0.02, 0.045, 6);
    for (const s of [-1, 1]) tube(g, 0.045, MAT.black, [[s * 0.21, 1.33, 0], [s * 0.27, 1.12, 0.1], [s * 0.13, 1.04, 0.25]], 6, 2);
  },
};
