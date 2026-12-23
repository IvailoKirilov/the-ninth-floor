/* ============================================================
   DETAILS – small things that make the rooms look lived in,
   hiding places and red herrings.
   Rule for red herrings: never needed, never punished, and always
   a small answer when you try them.
   ============================================================ */
/* Pipe or cable between two points. */
function rod(parent, r, mat, a, b, sides = 5) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B), m = cyl(parent, r, r, len, mat, 0, 0, 0, sides);
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return m;
}
const cable = (parent, mat, ...points) => { for (let i = 1; i < points.length; i++) rod(parent, 0.008, mat, points[i - 1], points[i], 4); };
/* Strip under the ceiling, all around the room. */
function cornice(g, x0, z0, x1, z1, mat, s = 0.09) { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const z of [z0 + s / 2, z1 - s / 2]) box(g, w, s, s, mat, cx, H - s, z); for (const x of [x0 + s / 2, x1 - s / 2]) box(g, s, s, d, mat, x, H - s, cz); }
function cobweb(g, x, y, z, ry, size = 0.4) { const geo = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 3; i++) { const a = i / 3 * size, b = (i + 0.35) / 3 * size + 0.04; p.push(a, 0, 0, b, 0, 0, 0, -a, 0, b, 0, 0, 0, -b, 0, 0, -a, 0); } geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals(); geo.setAttribute('uv', new THREE.Float32BufferAttribute(p.filter((_, i) => i % 3 < 2), 2)); const m = mesh(g, geo, MAT.web, x, y, z); m.rotation.y = ry; m.castShadow = false; m.raycast = () => {}; }
function socket(g, x, y, z, ry) { const s = group(g, x, y, z, ry); box(s, 0.09, 0.09, 0.015, MAT.white, 0, 0, 0); for (const k of [-1, 1]) box(s, 0.012, 0.012, 0.004, MAT.black, k * 0.018, 0.04, 0.008); }
/* Torn wallpaper / plaster: a crooked patch and a hanging strip. */
function tear(g, x, y, z, ry, w, h, mat) { const s = group(g, x, y, z, ry), shape = new THREE.Shape(); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, q = i % 2 ? 0.45 + rnd() * 0.3 : 0.75 + rnd() * 0.35; shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w / 2 * q, Math.sin(a) * h / 2 * q); } const m = mesh(s, new THREE.ShapeGeometry(shape), mat, 0, 0, 0.004); m.castShadow = false; }
function photoFrame(g, x, y, z, ry, w, h, draw) { const f = group(g, x, y, z, ry); box(f, w + 0.05, h + 0.05, 0.02, MAT.wood, 0, 0, 0); picture(f, w, h, makeTexture(96, Math.round(96 * h / w), draw, w * DETAIL, h * DETAIL), 0, h / 2 + 0.025, 0.012); return f; }
const family = names => (c, w, h) => { fill(c, w, h, '#8f825f'); fill(c, w, h * 0.7, '#a89a72'); names.forEach((n, i) => { const x = w * (i + 1) / (names.length + 1); c.fillStyle = '#1c1712'; c.beginPath(); c.ellipse(x, h, w * 0.14, h * 0.45, 0, 0, 7); c.fill(); icon(c, n, x, h * 0.42, w * 0.32, '#1c1712'); }); stains(c, w, h, 3); };
function wheel(g, x, y, z) { mesh(g, new THREE.TorusGeometry(0.31, 0.017, 4, 14), MAT.black, x, y, z); for (let i = 0; i < 4; i++) box(g, 0.6, 0.006, 0.006, MAT.chrome, x, y - 0.003, z).rotation.z = i * Math.PI / 4; }
function bottle(g, x, y, z, mat, k = 1) { cyl(g, 0.035 * k, 0.035 * k, 0.17 * k, mat, x, y, z, 7); cyl(g, 0.012 * k, 0.03 * k, 0.08 * k, mat, x, y + 0.17 * k, z, 7); }
/* Wardrobe or metal locker with slats, big enough to hide in. */
function closet(parent, id, roomId, x, z, ry, w, h, d, mat, trim) {
  const c = group(parent, x, 0, z, ry); interactive(id, roomId, c); box(c, w, h, 0.03, mat, 0, 0, -d / 2); for (const s of [-1, 1]) box(c, 0.03, h, d, mat, s * w / 2, 0, 0); box(c, w + 0.06, 0.05, d + 0.05, mat, 0, h, 0); box(c, w, 0.08, d, mat, 0, 0, 0);
  for (const s of [-1, 1]) { box(c, w / 2 - 0.02, h - 0.12, 0.03, mat, s * w / 4, 0.1, d / 2); for (let i = 0; i < 5; i++) box(c, w / 2 - 0.14, 0.02, 0.02, MAT.dark, s * w / 4, h - 0.55 + i * 0.06, d / 2 + 0.012); box(c, 0.02, 0.14, 0.03, trim, s * 0.045, h * 0.45, d / 2 + 0.03); }
  return c;
}
function birdcage(parent, x, y, z) {
  const cage = group(parent, x, y, z);
  for (const [cy, r] of [[0, 0.155], [0.2, 0.155], [0.31, 0.1]]) mesh(cage, new THREE.TorusGeometry(r, 0.008, 4, 12), MAT.brass, 0, cy, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, cx = Math.cos(a) * 0.155, cz = Math.sin(a) * 0.155; cyl(cage, 0.005, 0.005, 0.2, MAT.brass, cx, 0, cz, 4); cyl(cage, 0.005, 0.005, 0.2, MAT.brass, cx * 0.62, 0.18, cz * 0.62, 4).rotation.set(-cz * 5.2, 0, cx * 5.2); }
  cyl(cage, 0.16, 0.16, 0.02, MAT.brass, 0, -0.02, 0, 12); cyl(cage, 0.02, 0.02, 0.05, MAT.brass, 0, 0.37, 0, 6); return cage;
}

function detailLiving() {
  const g = W.living, R = 'room-living';
  cornice(g, -3, -2.5, 3, 2.5, MAT.plaster); cobweb(g, -2.99, 2.5, 2.48, Math.PI / 2 + 0.7, 0.5); cobweb(g, 2.95, 2.5, -2.45, -2.4, 0.45);
  closet(g, 'wardrobe', R, 1.86, -2.2, 0, 0.92, 2, 0.54, MAT.wood, MAT.brass); block(1.38, -2.5, 2.34, -1.93); box(g, 0.5, 0.18, 0.4, MAT.lightwood, 1.8, 2.06, -2.22); box(g, 0.3, 0.12, 0.3, MAT.fabric, 1.75, 2.24, -2.22);
  // Birdcage on a stand: usually empty
  const c = group(g, -2.68, 0, -0.48); interactive('cage', R, c); block(-2.9, -0.7, -2.46, -0.26); cyl(c, 0.17, 0.2, 0.03, MAT.black, 0, 0, 0, 8); cyl(c, 0.014, 0.014, 1.12, MAT.brass, 0, 0, 0, 6); W.stolen = group(birdcage(c, 0, 1.14, 0), 0, 0.03, 0, FACE.east); box(c, 0.36, 0.5, 0.36, MAT.hidden, 0, 1.08, 0);
  // Red herring: a floorboard that does not sit well
  const b = group(g, 1.55, 0.004, 0.75, 0.05); interactive('plank', R, b); W.plank = box(b, 0.62, 0.016, 0.15, MAT.lightwood, 0, 0, 0); for (const s of [-1, 1]) box(b, 0.014, 0.005, 0.014, MAT.black, s * 0.27, 0.016, 0); box(b, 0.66, 0.1, 0.3, MAT.hidden, 0, 0, 0);
  // Family photographs above the television, one of them turned to the wall
  photoFrame(g, 2.985, 1.62, -1.3, FACE.west, 0.24, 0.3, family(['bird'])); photoFrame(g, 2.985, 1.78, -0.85, FACE.west, 0.34, 0.25, family(['fish', 'fish'])).rotation.z = 0.05; const back = group(g, 2.985, 1.5, -0.42, FACE.west); box(back, 0.24, 0.3, 0.02, MAT.lightwood, 0, 0, 0); box(back, 0.02, 0.28, 0.015, MAT.dark, 0, 0.01, 0.012);
  // Coat rack by the door
  const rack = group(g, 2.97, 1.62, 0.4, FACE.west); box(rack, 0.7, 0.09, 0.03, MAT.wood, 0, 0, 0); for (const x of [-0.25, 0, 0.25]) box(rack, 0.02, 0.05, 0.07, MAT.brass, x, 0.02, 0.04); cyl(rack, 0.1, 0.2, 0.95, MAT.coat, -0.22, -0.94, 0.12, 7).scale.z = 0.5; for (const s of [-1, 1]) { const sl = cyl(rack, 0.055, 0.045, 0.62, MAT.coat, -0.22 + s * 0.16, -0.7, 0.12, 6); sl.rotation.z = s * 0.12; } box(rack, 0.17, 0.05, 0.05, MAT.dark, -0.22, -0.03, 0.12); for (let i = 0; i < 4; i++) ball(rack, 0.012, MAT.brass, -0.2, -0.25 - i * 0.15, 0.185 + i * 0.012, 5);
  const hat = group(rack, 0.22, 0.02, 0.09); hat.rotation.x = 1.15; cyl(hat, 0.15, 0.15, 0.012, MAT.coat, 0, 0, 0, 10); cyl(hat, 0.08, 0.095, 0.1, MAT.coat, 0, 0.01, 0, 10); cyl(hat, 0.098, 0.098, 0.022, MAT.red, 0, 0.012, 0, 10);
  for (const [x, r] of [[0.28, 0.2], [0.52, -0.3]]) { const s = group(g, 2.8, 0, x, FACE.west + r); box(s, 0.1, 0.06, 0.28, MAT.black, 0, 0, 0); box(s, 0.09, 0.07, 0.1, MAT.black, 0, 0.05, -0.08); }
  // Chandelier arms around the ball, sockets, cables, torn wallpaper
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; rod(g, 0.01, MAT.brass, [0, 2.2, 0], [Math.cos(a) * 0.32, 2.1, Math.sin(a) * 0.32]); cyl(g, 0.055, 0.035, 0.1, i === 2 ? MAT.black : MAT.white, Math.cos(a) * 0.32, 2.1, Math.sin(a) * 0.32, 6); }
  socket(g, -2.2, 0.28, -2.49, 0); cable(g, MAT.black, [-2.45, 0.02, -2.2], [-2.3, 0.02, -2.42], [-2.2, 0.3, -2.48]); socket(g, 2.99, 0.3, -0.2, FACE.west); cable(g, MAT.black, [2.95, 0.33, -0.2], [2.93, 0.02, -0.3], [2.9, 0.02, -0.5]); cable(g, MAT.black, [-2.7, 0.66, 2.2], [-2.92, 0.1, 2.3], [-2.95, 0.02, 1.5], [-2.95, 0.02, 1.1]);
  tear(g, -2.99, 2.05, -0.55, FACE.east, 0.5, 0.45, MAT.plaster); tear(g, 1.1, 2.1, 2.49, FACE.north, 0.42, 0.5, MAT.plaster); 
  // On the floor: papers, a toy train
  for (const [x, z, r] of [[-1.5, -0.9, 0.3], [-1.75, -0.6, 1.2], [0.9, 1.35, 2], [-0.9, 0.2, 0.7]]) box(g, 0.2, 0.004, 0.28, MAT.paper, x, 0.014, z).rotation.y = r;
  const tr = group(g, -1.7, 0.012, 0.55, 0.7); for (let i = 0; i < 3; i++) { box(tr, 0.13, 0.07, 0.08, [MAT.red, MAT.green, MAT.lightwood][i], i * 0.17, 0.025, 0); for (const x of [-0.04, 0.04]) cyl(tr, 0.02, 0.02, 0.1, MAT.black, i * 0.17 + x, -0.03, 0, 6).rotation.x = Math.PI / 2; } cyl(tr, 0.015, 0.02, 0.05, MAT.black, -0.03, 0.09, 0, 6);
  // Sofa: blanket, pillow. Table: cup, matches. Cabinet: figures
  box(g, 0.55, 0.03, 0.75, MAT.green, -0.62, 0.55, 1.98).rotation.y = 0.1; box(g, 0.55, 0.42, 0.03, MAT.green, -0.62, 0.13, 1.6).rotation.y = 0.05; const pil = box(g, 0.42, 0.13, 0.3, MAT.lightwood, 0.62, 0.56, 2.08); pil.rotation.set(-0.5, 0.2, 0);
  cyl(g, 0.045, 0.035, 0.08, MAT.white, 0.36, 0.44, 0.82, 8); box(g, 0.05, 0.012, 0.035, MAT.red, 0.28, 0.44, 0.6).rotation.y = 0.6; cyl(g, 0.05, 0.07, 0.1, MAT.red, 0.35, 1.48, -2.24, 7); ball(g, 0.05, MAT.white, 0.2, 1.5, -2.2, 6); for (let i = 0; i < 4; i++) box(g, 0.22, 0.03, 0.16, [MAT.red, MAT.dark, MAT.green, MAT.paper][i], 1.02, 2.31 + i * 0.03, -2.25).rotation.y = i * 0.2 - 0.3;
}

function detailKitchen() {
  const g = W.kitchen, R = 'room-kitchen';
  cornice(g, 3.2, -2.5, 7.2, 2.5, MAT.plaster, 0.06); cobweb(g, 7.17, 2.53, -2.46, -2.4, 0.5); cobweb(g, 3.24, 2.53, 2.46, 0.8, 0.4);
  const ut = group(g, 5.35, 0, -0.15); interactive('undertable', R, ut); box(ut, 1.36, 0.5, 0.94, MAT.hidden, 0, 0.02, 0.02);
  for (const x of [-0.71, 0.71]) box(g, 0.012, 0.2, 0.84, MAT.cloth2, 5.35 + x, 0.55, -0.15); box(g, 1.43, 0.16, 0.012, MAT.cloth2, 5.35, 0.6, -0.58);
  // Boiler switch (outside the bathroom, as in every panel flat)
  const bs = group(g, 7.02, 1.2, 2.49, FACE.north); interactive('bswitch', R, bs, { power: true }); box(bs, 0.13, 0.17, 0.025, MAT.white, 0, 0, 0); W.boilerKey = box(bs, 0.05, 0.07, 0.025, MAT.red, 0, 0.03, 0.015); W.switchLamp = box(bs, 0.025, 0.02, 0.01, material({ color: 0x220000, emissive: 0xff3010, emissiveIntensity: 0 }), 0, 0.13, 0.013); box(bs, 0.24, 0.28, 0.05, MAT.hidden, 0, -0.05, 0);
  // Red herrings: stopped clock, knocking cupboard
  const ck = group(g, 7.18, 1.95, 0.6, FACE.west); interactive('kclock', R, ck, { reach: 3.4 }); cyl(ck, 0.15, 0.15, 0.04, MAT.red, 0, -0.02, 0.02, 10).rotation.x = Math.PI / 2;
  const face = makeTexture(64, 64, (c, w) => { fill(c, w, w, '#cfc39c'); c.strokeStyle = c.fillStyle = '#1a130d'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillRect(32 + Math.sin(a) * 26 - 2, 32 - Math.cos(a) * 26 - 2, 4, 4); } const { h, m } = CONFIG.decoys.clock; for (const [a, l, lw] of [[(h + m / 60) * Math.PI / 6, 13, 6], [m * Math.PI / 30, 22, 3]]) { c.lineWidth = lw; c.beginPath(); c.moveTo(32, 32); c.lineTo(32 + Math.sin(a) * l, 32 - Math.cos(a) * l); c.stroke(); } }, 0.26 * DETAIL, 0.26 * DETAIL);
  mesh(ck, new THREE.CircleGeometry(0.13, 10), material({ map: face, emissive: 0x1c180f }), 0, 0, 0.045);
  const cb = group(g, 4.55, 1.5, -2.15); interactive('cupboard', R, cb); box(cb, 1.3, 0.65, 0.08, MAT.hidden, 0, 0, 0);
  // Pipes, gas meter, hood hooks
  rod(g, 0.022, MAT.metal, [6.08, 0, -2.44], [6.08, 2.6, -2.44], 6); rod(g, 0.016, MAT.brass, [6.08, 1.38, -2.44], [5.9, 1.38, -2.44]); rod(g, 0.03, MAT.metal, [3.28, 2.42, -2.42], [3.28, 2.42, 0.9], 6); for (const z of [-1.5, 0.4]) box(g, 0.1, 0.05, 0.03, MAT.black, 3.25, 2.4, z);
  // Counter: kettle, board with knife and bread, jars (the pot is on the stove, models.js)
  const ket = group(g, 6.95, 0.9, -2.15, 0.6); cyl(ket, 0.075, 0.1, 0.15, MAT.enamel, 0, 0, 0, 8); cyl(ket, 0.02, 0.075, 0.03, MAT.enamel, 0, 0.15, 0, 8); rod(ket, 0.014, MAT.enamel, [0.08, 0.06, 0], [0.17, 0.15, 0]); mesh(ket, new THREE.TorusGeometry(0.075, 0.009, 4, 8, Math.PI), MAT.black, 0, 0.17, 0);
  box(g, 0.16, 0.004, 0.025, MAT.chrome, 5.13, 0.92, -2.08); box(g, 0.09, 0.016, 0.022, MAT.wood, 5.25, 0.92, -2.08); const br = cyl(g, 0.05, 0.05, 0.2, MAT.lightwood, 5.12, 0.865, -2.19, 7); br.rotation.set(0, 0, Math.PI / 2); br.scale.z = 1.25; cyl(g, 0.05, 0.05, 0.02, MAT.bone, 5.25, 0.955, -2.19, 7).rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) cyl(g, 0.03, 0.03, 0.075, [MAT.red, MAT.lightwood, MAT.green][i % 3], 6.3 + i * 0.075, 2.16, -2.3, 6); rod(g, 0.006, MAT.chrome, [6.12, 1.42, -2.46], [7.15, 1.42, -2.46]); for (let i = 0; i < 4; i++) { const x = 6.3 + i * 0.2; box(g, 0.012, 0.2, 0.008, MAT.chrome, x, 1.2, -2.45); i % 2 ? cyl(g, 0.035, 0.035, 0.012, MAT.chrome, x, 1.17, -2.45, 7).rotation.x = Math.PI / 2 : box(g, 0.05, 0.08, 0.008, MAT.chrome, x, 1.13, -2.45); }
  for (let i = 0; i < 6; i++) ball(g, 0.035, MAT.white, 3.98 + (i % 2) * 0.03, 1.42 - i * 0.055, -2.44, 5); box(W.oven, 0.2, 0.34, 0.012, MAT.fabric, 0.12, 0.15, 0.06);
  // Crate with bottles, rubbish bag, magnets, broken tiles
  const cr = group(g, 6.88, 0, -1.55, 0.08); block(6.62, -1.75, 7.2, -1.32); for (const s of [-1, 1]) { box(cr, 0.46, 0.24, 0.02, MAT.lightwood, 0, 0, s * 0.16); box(cr, 0.02, 0.24, 0.32, MAT.lightwood, s * 0.22, 0, 0); } for (let i = 0; i < 6; i++) bottle(cr, -0.14 + (i % 3) * 0.14, 0.01, i < 3 ? -0.07 : 0.07, i % 2 ? MAT.green : MAT.brine, 1.25);
  for (const [x, y, m] of [[0.12, 1.32, 'red'], [0.5, 1.42, 'green'], [0.15, 0.95, 'brass']]) box(W.fridgeDoor, 0.04, 0.04, 0.012, MAT[m], x, y, 0.04).rotation.z = x; box(W.fridgeDoor, 0.13, 0.17, 0.004, MAT.paper, 0.13, 1.15, 0.038).rotation.z = -0.06;
  const hb = W.look.plates = mesh(g, new THREE.PlaneGeometry(1.3, 0.6), MAT.hidden, 5.35, 0.79, -0.15); hb.rotation.x = -Math.PI / 2; hb.raycast = () => {};   // only tells the camera where to look
}

function detailBath() {
  const g = W.bath, R = 'room-bath';
  cornice(g, 4.6, 2.7, 7.2, 5.3, MAT.concrete, 0.05); cobweb(g, 4.64, 2.53, 5.26, 0.8, 0.45);
  const cu = group(g, 5.4, 0, 4.78); interactive('curtain', R, cu); box(cu, 0.06, 1.75, 1, MAT.hidden, 0, 0.35, 0); box(g, 0.02, 1.7, 0.22, MAT.curtain, 5.37, 0.35, 3.62);
  // Boiler above the tub, with a lamp and pipes
  const bo = group(g, 4.92, 1.78, 3.95); interactive('boiler', R, bo); const tank = cyl(bo, 0.24, 0.24, 0.95, MAT.enamel, 0, 0, 0, 10); tank.rotation.x = Math.PI / 2; tank.position.y = 0; for (const s of [-1, 1]) { const cap = cyl(bo, 0.16, 0.24, 0.06, MAT.enamel, 0, -0.03, s * 0.5, 10); cap.rotation.x = s * Math.PI / 2; } W.boilerLamp = box(bo, 0.012, 0.05, 0.05, material({ color: 0x220000, emissive: 0xff3010, emissiveIntensity: 0 }), 0.24, -0.05, 0.25); box(bo, 0.01, 0.14, 0.22, MAT.black, 0.232, -0.1, 0.25);
  rod(g, 0.014, MAT.brass, [4.66, 1.7, 4.4], [4.66, 0.68, 4.4], 6); rod(g, 0.014, MAT.brass, [4.66, 0.68, 4.4], [4.66, 0.68, 5.26], 6); rod(g, 0.014, MAT.brass, [4.66, 0.68, 5.26], [6.22, 0.68, 5.26], 6);
  // Two taps on the sink: red = hot, blue = cold
  for (const [id, x, m] of [['taphot', 6.38, MAT.red], ['tapcold', 6.12, MAT.blue]]) { const tp = group(g, x, 0.86, 5.16, FACE.north); interactive(id, R, tp); cyl(tp, 0.016, 0.02, 0.07, MAT.chrome, 0, 0, 0, 6); W[id] = group(tp, 0, 0.075, 0); for (const a of [0, Math.PI / 2]) box(W[id], 0.09, 0.018, 0.018, m, 0, 0, 0).rotation.y = a; box(tp, 0.15, 0.17, 0.15, MAT.hidden, 0, -0.01, 0); }
  W.stream = cyl(g, 0.009, 0.012, 0.12, MAT.water, 6.25, 0.85, 4.94, 5); W.stream.visible = false; createSteam(g);
  // Toilet with a cistern (red herring)
  const wc = group(g, 5.52, 0, 2.95); interactive('cistern', R, wc); block(5.3, 2.7, 5.76, 3.3); cyl(wc, 0.18, 0.12, 0.38, MAT.enamel, 0, 0, 0.1, 9); cyl(wc, 0.19, 0.19, 0.035, MAT.black, 0, 0.38, 0.1, 9); box(wc, 0.42, 0.32, 0.17, MAT.enamel, 0, 0.62, -0.15); W.cisternLid = box(wc, 0.45, 0.035, 0.2, MAT.enamel, 0, 0.94, -0.15); rod(wc, 0.02, MAT.enamel, [0, 0.4, -0.12], [0, 0.65, -0.12], 6);
  const pr = cyl(g, 0.055, 0.055, 0.1, MAT.white, 5.14, 0.7, 2.79, 8); pr.rotation.z = Math.PI / 2; box(g, 0.1, 0.14, 0.004, MAT.white, 5.14, 0.62, 2.845); box(g, 0.16, 0.02, 0.09, MAT.chrome, 5.14, 0.82, 2.745);
  // Shelf, bottles, cup, towel rail, laundry basket, tile damage
  box(g, 0.6, 0.02, 0.12, MAT.glass, 6.25, 1.115, 5.22); cyl(g, 0.035, 0.03, 0.09, MAT.red, 6.05, 1.14, 5.21, 7); for (const [x, m] of [[6.02, 'white'], [6.07, 'green']]) rod(g, 0.006, MAT[m], [x, 1.16, 5.2], [x + 0.02, 1.32, 5.2], 4); bottle(g, 6.48, 1.14, 5.21, MAT.green, 0.6); bottle(g, 6.4, 1.14, 5.21, MAT.brine, 0.5);
  for (let i = 0; i < 4; i++) bottle(g, 4.72, 0.56, 3.62 + i * 0.12, [MAT.white, MAT.red, MAT.green, MAT.brine][i], 0.7);
  rod(g, 0.01, MAT.chrome, [4.63, 1.75, 5.0], [5.36, 1.75, 5.0]); box(g, 0.3, 0.6, 0.02, MAT.cloth2, 5.0, 1.15, 5.0); const bk = group(g, 6.98, 0, 2.88); cyl(bk, 0.17, 0.13, 0.42, MAT.lightwood, 0, 0, 0, 8); box(bk, 0.25, 0.08, 0.2, MAT.fabric, 0, 0.4, 0).rotation.y = 0.6; block(6.86, 2.7, 7.2, 3.05);
}

function detailLanding() {
  const g = W.landing, R = 'room-landing';
  closet(g, 'locker', R, 7.67, -0.7, FACE.east, 0.8, 1.95, 0.5, MAT.metal, MAT.black); block(7.4, -1.12, 7.95, -0.28); box(g, 0.012, 0.16, 0.24, MAT.red, 7.945, 1.62, -0.7);
  // Fire-hose box (red herring)
  const fh = group(g, 9.88, 1.05, 2.44, FACE.north); interactive('firebox', R, fh); box(fh, 0.42, 0.55, 0.1, MAT.red, 0, 0, 0); box(fh, 0.33, 0.36, 0.01, MAT.black, 0, 0.13, 0.05); mesh(fh, new THREE.TorusGeometry(0.1, 0.03, 5, 9), MAT.lightwood, 0, 0.31, 0.05); W.fireLever = box(fh, 0.05, 0.12, 0.03, MAT.white, 0.13, 0.02, 0.06);
  // Pipes and cables under the ceiling, meters
  for (const [z, r, m] of [[2.38, 0.045, 'metal'], [2.25, 0.03, 'metal'], [-2.4, 0.03, 'red']]) rod(g, r, MAT[m], [7.42, 2.44, z], [12.38, 2.44, z], 6); for (const x of [8.2, 9.8, 11.4]) box(g, 0.03, 0.14, 0.26, MAT.black, x, 2.4, 2.32); rod(g, 0.045, MAT.metal, [7.46, 0, 2.4], [7.46, 2.44, 2.4], 6); cable(g, MAT.black, [10, 2.55, 0.3], [9, 2.57, -1], [8.6, 2.57, -2.45]);
  const me = group(g, 9.13, 1.35, -2.46); box(me, 0.36, 0.5, 0.06, MAT.dark, 0, 0, 0); for (let i = 0; i < 2; i++) { box(me, 0.13, 0.2, 0.05, MAT.black, -0.08 + i * 0.16, 0.2, 0.04); cyl(me, 0.045, 0.045, 0.02, MAT.white, -0.08 + i * 0.16, 0.32, 0.07, 8).rotation.x = Math.PI / 2; box(me, 0.09, 0.025, 0.01, MAT.paper, -0.08 + i * 0.16, 0.22, 0.068); }
  // Bicycle under the painted nine, pram wheel, flower pot, tins, leaflets
  const bi = group(g, 12.2, 0, 0.72, FACE.west); bi.rotation.z = 0; block(12.02, 0.0, 12.4, 1.5); wheel(bi, -0.45, 0.31, 0); wheel(bi, 0.5, 0.31, 0); for (const [a, b] of [[[-0.45, 0.31, 0], [-0.05, 0.3, 0]], [[-0.45, 0.31, 0], [-0.18, 0.72, 0]], [[-0.18, 0.72, 0], [-0.05, 0.3, 0]], [[-0.18, 0.72, 0], [0.36, 0.74, 0]], [[-0.05, 0.3, 0], [0.36, 0.7, 0]], [[0.5, 0.31, 0], [0.33, 0.9, 0]], [[0.33, 0.9, -0.2], [0.33, 0.9, 0.2]]]) rod(bi, 0.014, MAT.green, a, b, 5); box(bi, 0.2, 0.045, 0.12, MAT.black, -0.21, 0.75, 0); box(bi, 0.1, 0.04, 0.05, MAT.black, -0.08, 0.755, 0); cyl(bi, 0.075, 0.075, 0.012, MAT.chrome, -0.05, 0.294, 0.03, 10).rotation.x = Math.PI / 2; rod(bi, 0.008, MAT.chrome, [-0.05, 0.3, 0.05], [0.04, 0.17, 0.05]); rod(bi, 0.008, MAT.chrome, [-0.05, 0.3, -0.05], [-0.14, 0.43, -0.05]); for (const [x, y, z] of [[0.04, 0.16, 0.09], [-0.14, 0.42, -0.09]]) box(bi, 0.08, 0.02, 0.07, MAT.black, x, y, z); for (const z of [-0.23, 0.23]) rod(bi, 0.018, MAT.black, [0.33, 0.9, z - 0.05], [0.33, 0.9, z + 0.05]); knobAt(bi, 0.05, 0.06, MAT.chrome, 0.4, 0.82, 0, 8).rotation.set(0, 0, Math.PI / 2); rod(bi, 0.007, MAT.dark, [-0.45, 0.35, 0.03], [-0.05, 0.37, 0.03]); rod(bi, 0.007, MAT.dark, [-0.45, 0.27, 0.03], [-0.05, 0.23, 0.03]); box(bi, 0.3, 0.012, 0.12, MAT.black, -0.5, 0.66, 0);
  const po = group(g, 10.85, 0, 2.25); cyl(po, 0.14, 0.1, 0.24, MAT.red, 0, 0, 0, 7); for (let i = 0; i < 5; i++) rod(po, 0.008, MAT.dark, [0, 0.22, 0], [Math.cos(i * 1.3) * 0.16, 0.42 + rnd() * 0.25, Math.sin(i * 1.3) * 0.14], 4); block(10.68, 2.08, 11.02, 2.5);
  for (const [x, z] of [[9.2, 2.3], [9.32, 2.36], [11.9, -2.3]]) cyl(g, 0.035, 0.035, 0.1, MAT.metal, x, 0, z, 7); for (let i = 0; i < 7; i++) box(g, 0.15, 0.003, 0.21, i % 3 ? MAT.paper : MAT.white, 11.7 + rnd() * 0.45, 0.003 + i * 0.002, -1 + rnd() * 1).rotation.y = rnd() * 6;
  cobweb(g, 12.36, 2.5, -2.46, -2.4, 0.5);
  const gr = picture(g, 0.9, 0.45, makeTexture(180, 90, c => { c.fillStyle = c.strokeStyle = '#201a18'; c.font = '44px "Bad Script", cursive'; c.fillText('бях тук', 10, 58); c.lineWidth = 5; c.beginPath(); c.moveTo(8, 78); c.lineTo(168, 70); c.stroke(); }, 0.9 * DETAIL, 0.45 * DETAIL), 12.388, 1.7, -1.75, { transparent: true }); gr.rotation.y = FACE.west;
  // Lift cabin: handrail, worn floor, sticker
  const c = W.lift; rod(c, 0.018, MAT.chrome, [9.35, 0.92, -4.34], [10.65, 0.92, -4.34], 6); box(c, 0.9, 0.004, 0.8, MAT.dark, 10, 0.001, -3.4); for (let i = 0; i < 5; i++) box(c, 0.05, 0.003, 0.05, MAT.white, 9.4 + rnd() * 1.1, 0.004, -4.2 + rnd() * 1).rotation.y = rnd() * 5; rod(c, 0.012, MAT.black, [9.26, 0, -4.35], [9.26, 2.25, -4.35], 5);
}
function buildDetails() {
  const tint = (n, color, extra) => { MAT[n] = material({ color, ...extra }); };
  tint('plaster', 0x8d8468); tint('cloth2', 0x8c7f66, { map: TX.cloth, side: THREE.DoubleSide }); tint('blue', 0x2b4a72, { shiny: 0.3 }); tint('water', 0xa8b8b0, { transparent: true, opacity: 0.6, shiny: 0.8 }); tint('web', 0x9a9a90, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  detailLiving(); detailKitchen(); detailBath(); detailLanding();
  featuresLiving(); featuresKitchen(); featuresBath(); featuresLanding();
}
