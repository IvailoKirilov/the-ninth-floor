/* ============================================================
   MODELS – features on the big objects: seams, handles, screws,
   grilles. Few polygons, but the parts a real object would have.
   Also: the shaft outside the window and the walled-up stairs.
   ============================================================ */
const partOf = id => { let o; scene.traverse(q => { if (q.userData.el?.dataset.id === id) o = q; }); return o; };
const knobAt = (p, r, d, mat, x, y, z, n = 8) => { const c = cyl(p, r, r, d, mat, x, y - d / 2, z, n); c.rotation.x = Math.PI / 2; return c; };      // round thing that faces +z
function bolts(p, w, h, y0, z, mat = MAT.black) { for (const x of [-w / 2, w / 2]) for (const y of [y0, y0 + h]) knobAt(p, 0.011, 0.01, mat, x, y, z, 6); }
function grille(p, n, w, step, x, y, z, mat = MAT.black) { for (let i = 0; i < n; i++) box(p, w, 0.008, 0.006, mat, x, y + i * step, z); }
/* A solid with a drawn side view: points are [z, y], w = width along x. */
function prism(parent, points, w, mat, x = 0, y = 0, z = 0) {
  const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))), geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }), uv = geo.attributes.uv, s = mat.userData.tile;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / s, uv.getY(i) / s); geo.rotateY(-Math.PI / 2); geo.translate(w / 2, 0, 0); return mesh(parent, geo, mat, x, y, z);
}
/* Telephone: the dial lies ON the sloping front, the handset lies IN the cradle. */
function buildPhone(p) {
  prism(p, [[-0.1, 0], [0.105, 0], [0.105, 0.034], [-0.005, 0.105], [-0.1, 0.105]], 0.19, MAT.red); box(p, 0.2, 0.012, 0.215, MAT.black, 0, 0, 0.0025);
  const dial = group(p, 0, 0.0695, 0.05); dial.rotation.x = Math.atan2(0.071, 0.11);             // the slope of the front
  cyl(dial, 0.056, 0.058, 0.008, MAT.white, 0, 0, 0, 14); cyl(dial, 0.026, 0.026, 0.005, MAT.black, 0, 0.008, 0, 10); cyl(dial, 0.019, 0.019, 0.003, MAT.paper, 0, 0.013, 0, 8);
  for (let i = 0; i < 10; i++) { const a = 0.75 + i * 0.5; cyl(dial, 0.0085, 0.0085, 0.002, MAT.black, Math.sin(a) * 0.041, 0.0075, Math.cos(a) * 0.041, 6); } box(dial, 0.006, 0.01, 0.022, MAT.chrome, 0.038, 0.006, 0.043).rotation.y = 0.7;
  for (const s of [-1, 1]) for (const z of [-0.084, -0.026]) box(p, 0.022, 0.05, 0.012, MAT.red, s * 0.055, 0.103, z); box(p, 0.13, 0.014, 0.05, MAT.black, 0, 0.103, -0.055);
  const h = W.handset = group(p, 0, 0.122, -0.055); box(h, 0.2, 0.026, 0.036, MAT.red, 0, 0.016, 0);
  for (const s of [-1, 1]) { cyl(h, 0.031, 0.034, 0.034, MAT.red, s * 0.113, -0.008, 0, 9); cyl(h, 0.027, 0.027, 0.004, MAT.black, s * 0.113, -0.012, 0, 9); }
  // The curly cord hangs from the handset, runs beside the body and goes in at the back
  let last = null; for (let i = 0; i <= 44; i++) { const k = i / 44, a = i * 1.35, q = [-0.125 - Math.sin(k * Math.PI) * 0.035 + k * 0.03 + Math.cos(a) * 0.007, -0.012 - Math.sin(k * Math.PI / 2) * 0.1 + Math.sin(a) * 0.004, k * -0.02 + Math.sin(a) * 0.007]; if (last) rod(h, 0.0028, MAT.black, last, q, 3); last = q; }
}
function border(p, w, h, t, mat, x, y, z, d = 0.012) { for (const s of [-1, 1]) { box(p, t, h, d, mat, x + s * (w - t) / 2, y, z); box(p, w, t, d, mat, x, s > 0 ? y + h - t : y, z); } }
/* Tap handle with four arms */
function tapCross(p, x, y, z, mat, r = 0.035) { cyl(p, 0.01, 0.013, 0.04, MAT.chrome, x, y, z, 6); for (const a of [0, Math.PI / 2]) box(p, r * 2, 0.014, 0.014, mat, x, y + 0.04, z).rotation.y = a; }

/* ---------- THE NEIGHBOUR ---------- */
function createNeighbour() {
  const g = W.neighbour = new THREE.Group(); scene.add(g); g.visible = false; W.limbs = { legs: [], knees: [], arms: [] };
  const lapel = material({ color: 0x4a4034, map: TX.cloth }), shirt = MAT.white;
  for (const s of [-1, 1]) {
    // Leg: hip and knee are joints, so he can walk (hunt.js -> poseNeighbour)
    const leg = group(g, s * 0.1, 0.87, 0), knee = group(leg, 0, -0.43, 0); W.limbs.legs.push(leg); W.limbs.knees.push(knee);
    loft(leg, [[0.13, 0.14, -0.45, OVAL], [0.16, 0.17, -0.2, OVAL], [0.17, 0.18, 0, OVAL]], MAT.dark, 0, 0, 0, { round: 2 }); loft(knee, [[0.15, 0.17, -0.385, OVAL, 0, 0.01], [0.115, 0.13, -0.3, OVAL], [0.135, 0.15, -0.1, OVAL], [0.14, 0.15, 0.03, OVAL]], MAT.dark, 0, 0, 0, { round: 2 });      // the trousers are a little too wide at the bottom
    prism(knee, [[-0.085, 0.012], [0.19, 0.012], [0.195, 0.035], [0.16, 0.055], [0.08, 0.065], [0.045, 0.1], [-0.075, 0.1], [-0.09, 0.05]], 0.095, MAT.black, 0, -0.44, 0.01); prism(knee, [[-0.09, 0], [0.2, 0], [0.2, 0.014], [-0.02, 0.014], [-0.03, 0.02], [-0.09, 0.02]], 0.104, MAT.dark, 0, -0.442, 0.01);
    // Arm: shoulder, elbow, cuff, and a hand with fingers that are too long
    const arm = group(g, s * 0.24, 1.41, 0); arm.rotation.z = s * 0.1; W.limbs.arms.push(arm); loft(arm, [[0.125, 0.135, -0.37, OVAL], [0.14, 0.155, -0.18, OVAL], [0.155, 0.18, -0.02, OVAL], [0.13, 0.15, 0.04, OVAL, -s * 0.02], [0.05, 0.07, 0.07, OVAL, -s * 0.05]], MAT.coat, 0, 0, 0);
    const fore = group(arm, 0, -0.35, 0); fore.rotation.x = -0.22; loft(fore, [[0.115, 0.13, -0.32, OVAL], [0.105, 0.12, -0.2, OVAL], [0.125, 0.14, 0.02, OVAL]], MAT.coat, 0, 0, 0); loft(fore, [[0.12, 0.136, -0.32, OVAL], [0.12, 0.136, -0.265, OVAL]], lapel, 0, 0, 0); cyl(fore, 0.036, 0.036, 0.03, shirt, 0, -0.345, 0, 6);
    loft(fore, [[0.022, 0.07, -0.445, 0.01], [0.036, 0.086, -0.42, 0.012], [0.034, 0.066, -0.36, 0.012], [0.034, 0.05, -0.335, 0.012]], MAT.skin, 0, 0, 0.003, { round: 2 });
    for (let i = 0; i < 4; i++) { const z = -0.03 + i * 0.022, long = 0.062 - Math.abs(i - 1.4) * 0.007, bend = -s * 0.012; rod(fore, 0.0085, MAT.skin, [0, -0.435, z], [bend * 0.3, -0.44 - long, z * 1.12], 4); rod(fore, 0.007, MAT.skin, [bend * 0.3, -0.438 - long, z * 1.12], [bend * 1.6, -0.44 - long * 2, z * 1.12 + 0.003], 4); }
    rod(fore, 0.01, MAT.skin, [0, -0.38, 0.034], [-s * 0.01, -0.425, 0.062], 4); rod(fore, 0.008, MAT.skin, [-s * 0.01, -0.424, 0.062], [-s * 0.018, -0.47, 0.066], 4);
  }
  // Long coat in one piece: wide hem, waist, shoulders. Open over a shirt and a tie
  loft(g, [[0.6, 0.52, 0.52, OVAL], [0.56, 0.49, 0.6, OVAL], [0.43, 0.4, 0.97, OVAL], [0.47, 0.42, 1.2, OVAL], [0.48, 0.38, 1.36, OVAL], [0.38, 0.27, 1.45, OVAL], [0.16, 0.16, 1.52, OVAL]], MAT.coat, 0, 0, 0, { round: 4 });
  loft(g, [[0.445, 0.415, 0.945, OVAL], [0.44, 0.41, 0.99, OVAL]], MAT.dark, 0, 0, 0, { round: 4 }); border(g, 0.06, 0.056, 0.01, MAT.brass, 0, 0.94, 0.212, 0.01);
  const front = group(g, 0, 1.09, 0.206); front.rotation.x = -0.09; cut(front, [[0, 0], [0.085, 0.33], [0.05, 0.37], [-0.05, 0.37], [-0.085, 0.33]], 0.02, shirt, 0, 0, 0); cut(front, [[0, 0.03], [0.026, 0.07], [0.013, 0.31], [-0.013, 0.31], [-0.026, 0.07]], 0.012, MAT.tie, 0, 0, 0.015, 0.003); cut(front, [[-0.014, 0.3], [0.014, 0.3], [0.024, 0.345], [-0.024, 0.345]], 0.02, MAT.tie, 0, 0, 0.018, 0.004);
  for (const s of [-1, 1]) {
    cut(front, [[0, -0.02], [0.1, 0.33], [0.155, 0.3], [0.125, 0.255], [0.16, 0.24], [0.035, -0.02]].map(([x, y]) => [x * s, y]), 0.014, lapel, 0, 0, 0.012, 0.003);                      // lapel with its notch
    cut(front, [[0.045, 0.385], [0.1, 0.33], [0.15, 0.345], [0.09, 0.42]].map(([x, y]) => [x * s, y]), 0.016, lapel, 0, 0, 0.0, 0.003);                                                     // collar
    const flap = group(g, s * 0.15, 0.8, 0.198); flap.rotation.set(-0.12, s * 0.5, 0); cut(flap, [[-0.06, 0], [-0.05, -0.008], [0.05, -0.008], [0.06, 0], [0.06, 0.036], [-0.06, 0.036]], 0.014, lapel, 0, 0, 0, 0.003);
  }
  for (const [y, z] of [[1.045, 0.213], [0.88, 0.222], [0.75, 0.24]]) knobAt(g, 0.014, 0.012, MAT.brass, 0.045, y, z, 7);
  box(g, 0.012, 0.36, 0.01, MAT.dark, 0, 0.56, 0.243).rotation.x = -0.12; box(g, 0.05, 0.09, 0.006, MAT.paper, -0.155, 0.82, 0.2).rotation.set(-0.1, -0.5, 0.12);
  cyl(g, 0.055, 0.06, 0.06, MAT.skin, 0, 1.5, 0, 7);
  const cage = W.cageHead = birdcage(g, 0, 1.56, 0);
  mesh(cage, new THREE.TorusGeometry(0.035, 0.007, 4, 9), MAT.brass, 0, 0.45, 0); border(cage, 0.1, 0.14, 0.01, MAT.brass, 0, 0.03, 0.158, 0.01); box(cage, 0.02, 0.02, 0.02, MAT.black, 0.055, 0.09, 0.165); rod(cage, 0.006, MAT.brass, [-0.14, 0.045, 0], [0.14, 0.045, 0], 4);
  const leaf = W.cageLeaf = group(cage, -0.048, 0.035, 0.166); border(leaf, 0.094, 0.13, 0.008, MAT.brass, 0.047, 0, 0, 0.008); for (const x of [0.03, 0.062]) rod(leaf, 0.004, MAT.brass, [x, 0, 0], [x, 0.13, 0], 4);       // its little door
  W.cageBird = boneFigure(cage, 'bird', 0, 0.02, 0, 0.17); glowFigure(W.cageBird);
  createSelf();                                                         // mirror.js
}

/* ---------- BONE FIGURES (unit height, looking along +x) ---------- */
const FIGURINE = {
  bird(g, m, eye) {
    cyl(g, 0.2, 0.24, 0.07, m, 0, 0, 0, 9); for (const s of [-1, 1]) rod(g, 0.022, m, [0.02, 0.06, s * 0.05], [-0.02, 0.3, s * 0.06], 5);
    const body = ball(g, 0.25, m, -0.03, 0.48, 0, 10); body.scale.set(1.3, 0.92, 0.8); body.rotation.z = 0.35;                       // breast up, back sloping to the tail
    ball(g, 0.14, m, 0.25, 0.77, 0, 9); const neck = cyl(g, 0.1, 0.17, 0.2, m, 0.17, 0.56, 0, 8); neck.rotation.z = -0.35;
    const beak = cyl(g, 0.004, 0.05, 0.16, eye, 0.44, 0.67, 0, 6); beak.rotation.z = -1.75; for (const s of [-1, 1]) ball(g, 0.024, eye, 0.31, 0.81, s * 0.115, 5);
    const tail = box(g, 0.42, 0.045, 0.17, m, -0.45, 0.28, 0); tail.rotation.z = 0.42; const tip = box(g, 0.2, 0.035, 0.24, m, -0.6, 0.21, 0); tip.rotation.z = 0.42;
    for (const s of [-1, 1]) { const w = ball(g, 0.2, m, -0.1, 0.5, s * 0.17, 8); w.scale.set(1.45, 0.72, 0.36); w.rotation.z = 0.42; for (let i = 0; i < 3; i++) rod(g, 0.013, eye, [-0.28 + i * 0.05, 0.4 + i * 0.055, s * 0.235], [-0.04 + i * 0.05, 0.47 + i * 0.05, s * 0.25], 4); }
  },
  fish(g, m, eye) {
    cyl(g, 0.2, 0.24, 0.07, m, 0, 0, 0, 9); cyl(g, 0.035, 0.05, 0.26, m, 0, 0.05, 0, 6);
    const body = ball(g, 0.27, m, 0.05, 0.52, 0, 10); body.scale.set(1.5, 0.88, 0.5); const back = cyl(g, 0.06, 0.18, 0.3, m, -0.33, 0.37, 0, 7); back.rotation.z = Math.PI / 2; back.scale.z = 0.5;
    const fin = pts => { const sh = new THREE.Shape(); pts.forEach((p, i) => sh[i ? 'lineTo' : 'moveTo'](p[0], p[1])); mesh(g, new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), m, 0, 0, -0.025); };
    fin([[-0.44, 0.54], [-0.72, 0.84], [-0.62, 0.53], [-0.72, 0.22], [-0.44, 0.48]]); fin([[-0.2, 0.68], [-0.1, 0.93], [0.16, 0.86], [0.22, 0.7]]); fin([[-0.02, 0.32], [-0.18, 0.16], [0.1, 0.3]]);
    for (const s of [-1, 1]) { ball(g, 0.034, eye, 0.32, 0.58, s * 0.09, 6); const gill = mesh(g, new THREE.TorusGeometry(0.13, 0.013, 4, 8, 2.2), eye, 0.15, 0.53, s * 0.122); gill.rotation.z = -1.1 + Math.PI / 2 * 0; for (let i = 0; i < 2; i++) rod(g, 0.011, eye, [-0.08 - i * 0.13, 0.62, s * 0.12], [-0.12 - i * 0.13, 0.44, s * 0.115], 4); }
    box(g, 0.07, 0.016, 0.1, eye, 0.42, 0.48, 0);
  },
  deer(g, m, eye) {
    cyl(g, 0.2, 0.24, 0.07, m, 0, 0, 0, 9); const chest = cyl(g, 0.13, 0.2, 0.3, m, -0.04, 0.06, 0, 8); chest.rotation.z = -0.12; const neck = cyl(g, 0.09, 0.14, 0.24, m, 0.02, 0.27, 0, 8); neck.rotation.z = -0.25;
    const head = ball(g, 0.12, m, 0.09, 0.53, 0, 9); head.scale.set(1.2, 0.95, 0.85); const nose = cyl(g, 0.05, 0.095, 0.22, m, 0.22, 0.38, 0, 8); nose.rotation.z = -1.95; ball(g, 0.036, eye, 0.325, 0.445, 0, 6);
    for (const s of [-1, 1]) {
      ball(g, 0.022, eye, 0.15, 0.565, s * 0.085, 5); const ear = ball(g, 0.075, m, 0.0, 0.6, s * 0.15, 6); ear.scale.set(0.5, 0.45, 1.3); ear.rotation.x = -s * 0.35;
      rod(g, 0.026, m, [0.03, 0.61, s * 0.05], [-0.09, 0.78, s * 0.17], 5); rod(g, 0.022, m, [-0.09, 0.78, s * 0.17], [-0.04, 1.0, s * 0.27], 5); rod(g, 0.018, m, [-0.03, 0.69, s * 0.11], [0.13, 0.84, s * 0.15], 5); rod(g, 0.018, m, [-0.09, 0.79, s * 0.175], [-0.23, 0.95, s * 0.2], 5); rod(g, 0.016, m, [-0.065, 0.89, s * 0.22], [0.1, 1.0, s * 0.26], 5);
    }
  },
};
function glowFigure(g) { const m = g.children[0].material; m.emissive.set(0xffb648); m.emissiveIntensity = 0.5; }

/* Wall carpet with a stag, hung from a brass rail: every grandmother had one. */
function buildTapestry(parent, x, y, z) {
  const t = group(parent, x, y, z, FACE.north), w = 1.45, h = 1.12;
  picture(t, w, h, TX.tapestry, 0, -h / 2 - 0.03, 0.012); rod(t, 0.013, MAT.brass, [-w / 2 - 0.07, 0, 0.03], [w / 2 + 0.07, 0, 0.03], 7);
  for (const s of [-1, 1]) { ball(t, 0.024, MAT.brass, s * (w / 2 + 0.08), 0, 0.03, 7); box(t, 0.02, 0.03, 0.05, MAT.brass, s * (w / 2 - 0.1), -0.015, 0.012); }
  for (let i = 0; i < 9; i++) box(t, 0.028, 0.05, 0.006, MAT.lightwood, (i - 4) * (w - 0.06) / 8, -0.04, 0.018);
  for (let i = 0; i < 36; i++) box(t, 0.012, 0.055 + (i % 3) * 0.008, 0.005, MAT.lightwood, (i - 17.5) * w / 36, -h - 0.09 - (i % 3) * 0.008, 0.012);
}

function featuresLiving() {
  const g = W.living;
  // Video: flap, buttons (television, radio and sofa: furniture.js)
  const vcr = partOf('vcr'); for (let i = 0; i < 4; i++) box(vcr, 0.022, 0.012, 0.01, MAT.chrome, 0.06 + i * 0.035, 0.022, 0.18); box(vcr, 0.48, 0.004, 0.004, MAT.dark, 0, 0.082, 0.181);
  // Cabinet: frame of the glass door, panels, key
  const cab = partOf('cabinet'); border(cab, 0.9, 0.57, 0.03, MAT.wood, 0.92, 0.845, 0.21); box(cab, 0.012, 0.03, 0.02, MAT.brass, 0.52, 1.1, 0.225); for (const [x, w] of [[-0.26, 0.4], [0.21, 0.4], [0.92, 0.82]]) border(cab, w, 0.62, 0.025, MAT.wood, x, 0.13, 0.224, 0.008);
  // Floor lamp: rims, pull cord
  const la = group(g, -2.6, 0, -2.1); cyl(la, 0.243, 0.243, 0.014, MAT.brass, 0, 1.418, 0, 10); cyl(la, 0.133, 0.133, 0.014, MAT.brass, 0, 1.685, 0, 10); rod(la, 0.003, MAT.brass, [0.07, 1.45, 0.07], [0.07, 1.24, 0.07], 4); ball(la, 0.013, MAT.white, 0.07, 1.23, 0.07, 5);
  // Clock: two turned columns
  const cl = partOf('clock'); for (const s of [-1, 1]) lathe(cl, [[0.022, 0], [0.022, 0.03], [0.012, 0.045], [0.015, 0.3], [0.012, 0.72], [0.02, 0.74], [0.022, 0.8]], MAT.wood, s * 0.17, -0.3, 0.078, 7);
  // Radiator: pipes, valve. Window: sill, handle
  const w = group(g, -2.98, 0.95, 0.5, FACE.east); rod(w, 0.016, MAT.enamel, [0.5, -0.95, 0.06], [0.5, -0.45, 0.06], 6); rod(w, 0.016, MAT.enamel, [0.5, -0.45, 0.06], [0.44, -0.45, 0.06], 6); cyl(w, 0.03, 0.03, 0.03, MAT.red, 0.5, -0.46, 0.09, 8).rotation.x = Math.PI / 2;
  box(w, 0.96, 0.035, 0.2, MAT.white, 0, -0.06, 0.09); box(w, 0.025, 0.1, 0.03, MAT.brass, 0, 0.5, 0.065);
  // Coffee table: a magazine on the lower shelf
  const ta = group(g, 0, 0, 0.72); box(ta, 0.24, 0.02, 0.32, MAT.paper, -0.25, 0.17, 0).rotation.y = 0.2;
  cl.traverse(o => { o.castShadow = false; });                        // the lamp is so close that its shadow looked like a hole in the wall
}
function featuresKitchen() {
  const g = W.kitchen, fd = W.fridgeDoor;
  // Fridge: seal, hinges, maker's plate, grille below, feet
  border(fd, 0.68, 1.6, 0.016, MAT.dark, 0.33, 0.05, -0.036); for (const y of [0.12, 1.55]) box(fd, 0.05, 0.05, 0.09, MAT.chrome, 0.02, y, 0.002); box(fd, 0.14, 0.03, 0.008, MAT.chrome, 0.53, 1.53, 0.038);
  const fr = partOf('fridge'); grille(fr, 3, 0.56, 0.014, 0, 0.005, 0.31); for (const s of [-1, 1]) cyl(fr, 0.02, 0.025, 0.04, MAT.black, s * 0.28, 0, 0.26, 6);
  // Stove: rims, splash plate, window frame, handle mounts, drawer
  const st = partOf('stove'); for (const [x, z] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]]) { mesh(st, new THREE.TorusGeometry(0.103, 0.006, 4, 14), MAT.chrome, x, 0.893, z).rotation.x = Math.PI / 2; } box(st, 0.6, 0.1, 0.02, MAT.enamel, 0, 0.88, -0.29); box(st, 0.5, 0.012, 0.012, MAT.black, 0, 0.09, 0.295);
  border(W.oven, 0.4, 0.28, 0.02, MAT.chrome, 0, 0.13, 0.022, 0.008); for (const s of [-1, 1]) box(W.oven, 0.02, 0.03, 0.05, MAT.chrome, s * 0.18, 0.467, 0.022);
  // The pot stands on the one burner no knob belongs to.
  const pot = group(st, 0.14, 0.9, 0.13, 0.5); buildPot(pot);
  // Kitchen sink: taps, drain, draining board
  border(partOf('sink'), 0.57, 0.01, 0.01, MAT.chrome, 0, 0.042, 0.212);
  // Table apron, safe hinges and bolts, fuse-box labels
  const tb = partOf('plates'); for (const s of [-1, 1]) { box(tb, 1.24, 0.08, 0.025, MAT.lightwood, 0, 0.64, s * 0.36); box(tb, 0.025, 0.08, 0.68, MAT.lightwood, s * 0.63, 0.64, 0); }
  for (const x of [0.056, 0.426]) for (const y of [0.05, 0.42]) box(W.safeDoor, 0.018, 0.018, 0.01, MAT.chrome, x, y, 0.036);
  const fb = partOf('fusebox'); bolts(fb, 0.5, 0.6, 0.022, 0.045);
  // Raised frames on every cupboard door, and a bevelled edge on the worktops
  const frame = (p, w, h, x, y, z, m = MAT.lightwood) => { border(p, w, h, 0.05, m, x, y, z, 0.016); box(p, w - 0.13, h - 0.13, 0.008, m, x, y + 0.065, z); };
  for (const [x0, x1] of [[3.98, 5.38], [6.02, 7.2]]) { const w = x1 - x0, n = Math.round(w / 0.5); for (let i = 0; i < n; i++) frame(g, w / n - 0.04, 0.71, x0 + (i + 0.5) * w / n, 0.095, -1.924); box(g, w, 0.018, 0.02, MAT.chrome, (x0 + x1) / 2, 0.866, -1.885); }
  for (const [x, w] of [[4.575, 1.25], [6.68, 1.04]]) for (const s of [-1, 1]) frame(g, w / 2 - 0.04, 0.59, x + s * w / 4, 1.53, -2.154);
  const cab = partOf('cabinet'); for (const x of [-0.26, 0.21]) frame(cab, 0.43, 0.72, x, 0.08, 0.228); for (const x of [0.7, 1.14]) frame(cab, 0.43, 0.72, x, 0.08, 0.238);
}
function featuresBath() {
  const g = W.bath, tub = partOf('tub');
  // Tub: rolled rim, overflow, drain, taps, shower head with a hose
  knobAt(tub, 0.03, 0.02, MAT.chrome, 0, 0.44, -0.795, 9); cyl(tub, 0.03, 0.03, 0.006, MAT.black, 0, 0.166, -0.5, 9);
  tapCross(tub, -0.03, 0.606, -0.865, MAT.red); tapCross(tub, 0.09, 0.606, -0.865, MAT.blue);
  const sh = group(tub, 0.1, 0, -0.045); box(sh, 0.06, 0.03, 0.09, MAT.chrome, -0.18, 0.9, -0.78); lathe(sh, [[0.05, 0], [0.052, 0.006], [0.02, 0.03], [0.016, 0.045]], MAT.chrome, -0.18, 0.86, -0.74, 9);
  let p = [-0.3, 0.64, -0.8]; for (let i = 1; i <= 8; i++) { const k = i / 8, q = [-0.3 + Math.sin(k * 3.14) * 0.1 + k * 0.12, 0.64 + k * 0.27 - Math.sin(k * 3.14) * 0.12, -0.78]; rod(sh, 0.007, MAT.chrome, p, q, 5); p = q; }
  // Curtain rings
  for (let i = 0; i < 10; i++) mesh(g, new THREE.TorusGeometry(0.024, 0.004, 4, 8), MAT.chrome, 5.38, 2.088, 4.31 + i * 0.097);
  // Toilet: chain
  const wc = partOf('cistern'); rod(wc, 0.004, MAT.chrome, [0.18, 0.9, -0.05], [0.18, 0.6, -0.05], 4); cyl(wc, 0.012, 0.016, 0.06, MAT.wood, 0.18, 0.55, -0.05, 6);
  // Boiler: straps, thermometer
  const bo = partOf('boiler'); for (const z of [-0.33, 0.42]) mesh(bo, new THREE.TorusGeometry(0.243, 0.008, 4, 12), MAT.metal, 0, 0, z); const th = group(bo, 0.24, 0.02, -0.12, FACE.east); knobAt(th, 0.055, 0.02, MAT.chrome, 0, 0, 0, 10); knobAt(th, 0.045, 0.006, MAT.white, 0, 0, 0.012, 10); box(th, 0.005, 0.035, 0.004, MAT.red, 0, 0, 0.017).rotation.z = 0.7;
}
function featuresLanding() {
  const g = W.landing;
  bolts(partOf('rings'), 0.55, 0.67, 0.035, 0.052); bolts(partOf('crankbox'), 0.48, 0.58, 0.035, 0.112); grille(partOf('crankbox'), 4, 0.16, 0.02, 0.12, 0.05, 0.112);
  // Call button of the lift
  const cb = group(g, 10.77, 1.12, -2.485); box(cb, 0.11, 0.2, 0.02, MAT.chrome, 0, 0, 0); knobAt(cb, 0.026, 0.02, material({ color: 0x2a0503, emissive: 0xff3a14, emissiveIntensity: 0.7 }), 0, 0.12, 0.014, 9); box(cb, 0.05, 0.012, 0.004, MAT.black, 0, 0.045, 0.012); bolts(cb, 0.08, 0.17, 0.015, 0.01);
  // Front door: hinges, spy-hole, chain. Kitchen and bathroom doors: hinges, keyhole
  for (const d of [W.kdoor, W.bdoor, W.fdoor]) { for (const y of [0.25, 1.75]) cyl(d, 0.014, 0.014, 0.12, MAT.chrome, 0, y, -0.004, 6); for (const s of [-1, 1]) box(d, 0.004, 0.03, 0.012, MAT.black, s * 0.037, 0.965, 0.8); }
  const eye = cyl(W.fdoor, 0.016, 0.016, 0.07, MAT.brass, 0, 1.45, 0.445, 7); eye.rotation.z = Math.PI / 2; for (let i = 0; i < 7; i++) box(W.fdoor, 0.006, 0.022, 0.012, MAT.brass, -0.036, 1.28 - i * 0.02, 0.82 - Math.abs(i - 3) * 0.008).rotation.x = i % 2 ? 0.5 : -0.5;
  // Bare bulb: socket and wire basket
  cyl(g, 0.024, 0.02, 0.05, MAT.black, 10, 2.305, 0.3, 7); for (let i = 0; i < 5; i++) { const a = i * 1.257, q = Math.cos(a) * 0.075, u = Math.sin(a) * 0.075; rod(g, 0.003, MAT.black, [10 + q * 0.3, 2.35, 0.3 + u * 0.3], [10 + q, 2.29, 0.3 + u], 4); rod(g, 0.003, MAT.black, [10 + q, 2.29, 0.3 + u], [10 + q, 2.21, 0.3 + u], 4); rod(g, 0.003, MAT.black, [10 + q, 2.21, 0.3 + u], [10, 2.15, 0.3], 4); } for (const y of [2.29, 2.21]) mesh(g, new THREE.TorusGeometry(0.075, 0.003, 4, 10), MAT.black, 10, y, 0.3).rotation.x = Math.PI / 2;
}

/* ---------- OUTSIDE THE WINDOW: a real shaft, 2.6 m deep ----------
   The floors slide upwards past the window and start again after one floor (P metres),
   so the movement never ends. Every floor that passes has the number 9. */
const SHAFT_P = 4;
function buildShaft(g) {
  const s = W.shaft = group(g, -3.1, 0, 0), wall = material({ map: TX.concrete, color: 0xa3b0a6, emissive: 0x4a5c52, emissiveMap: TX.concrete }), rust = material({ color: 0x6b4430, emissive: 0x1c100a }), beam = material({ map: TX.concrete, emissive: 0x2b3630, emissiveMap: TX.concrete }), door = material({ map: TX.metal, emissive: 0x3a4640, emissiveMap: TX.metal }), warm = material({ color: 0x1a1006, emissive: 0xffa844, emissiveIntensity: 1 }), cold = material({ color: 0x101a14, emissive: 0xa8d8b0, emissiveIntensity: 0.9 });
  const nine = makeTexture(64, 64, c => { c.font = '62px "Oranienbaum", serif'; c.fillStyle = '#c9bfa0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('9', 32, 34); }, 30, 30);
  W.shaftFloors = [];
  for (let k = -2; k <= 2; k++) {
    const f = group(s, 0, k * SHAFT_P, 0); W.shaftFloors.push(f);
    box(f, 0.1, SHAFT_P, 3.4, wall, -2.65, 0, 0.5); for (const z of [-1.2, 2.2]) box(f, 2.6, SHAFT_P, 0.1, wall, -1.3, 0, z);
    box(f, 0.2, 0.3, 3.3, beam, -2.52, 0, 0.5); for (const z of [-1.08, 2.08]) { box(f, 2.5, 0.3, 0.16, beam, -1.3, 0, z); box(f, 0.05, 0.1, 0.2, rust, -1.3, 1.9, z); }
    // Landing door with light in the crack, number, lamp
    box(f, 0.08, 2.15, 1.05, MAT.dark, -2.58, 0.3, 1.35); for (const q of [-1, 1]) box(f, 0.05, 2.0, 0.46, door, -2.53, 0.32, 1.35 + q * 0.245); box(f, 0.02, 1.9, 0.022, warm, -2.515, 0.35, 1.35); picture(f, 0.34, 0.34, nine, -2.59, 1.6, 0.55, { transparent: true, emissive: 0x4a4636, emissiveMap: nine }).rotation.y = FACE.east; box(f, 0.09, 0.08, 0.16, cold, -2.54, 2.62, 1.35);
    // Another flat's window. Somebody stands in it.
    const w = f.userData.window = group(f, -2.59, 1.05, -0.35, FACE.east); box(w, 0.78, 0.95, 0.01, warm, 0, 0, 0); for (const x of [-0.39, 0, 0.39]) box(w, 0.045, 0.98, 0.05, MAT.white, x, 0, 0.02); for (const y of [-0.02, 0.95]) box(w, 0.82, 0.045, 0.06, MAT.white, 0, y, 0.02);
    const him = f.userData.him = group(w, -0.17, 0, 0.012); cyl(him, 0.09, 0.15, 0.42, MAT.black, 0, 0, 0, 6).scale.z = 0.08; mesh(him, new THREE.CircleGeometry(0.075, 8), MAT.black, 0, 0.51, 0.003); box(him, 0.02, 0.06, 0.004, MAT.black, 0, 0.57, 0);
  }
  for (const z of [-0.95, 1.95]) rod(s, 0.03, MAT.metal, [-1.3, -9, z], [-1.3, 10, z], 4);
  W.shaftCables = group(s, -1.15, 0, 0.35); for (let i = 0; i < 4; i++) rod(W.shaftCables, 0.012, MAT.black, [0, -9, i * 0.07 - 0.1], [0, 10, i * 0.07 - 0.1], 4);
  W.counterweight = group(s, -2.15, 0, -0.75); box(W.counterweight, 0.2, 1.3, 0.5, rust, 0, 0, 0); for (let i = 0; i < 6; i++) box(W.counterweight, 0.21, 0.012, 0.51, MAT.black, 0, 0.15 + i * 0.2, 0); for (const z of [-0.1, 0.1]) rod(W.counterweight, 0.01, MAT.black, [0, 1.3, z], [0, 10, z], 4);
  s.traverse(m => { m.castShadow = false; m.raycast = () => {}; });
}
function updateShaft(time) {
  W.shaft.visible = player.x < 5 || game.mode === 'menu'; if (!W.shaft.visible) return;
  const way = time * 0.32, turn = Math.floor(way / SHAFT_P);
  W.shaftFloors.forEach((f, i) => { const floor = i - 2 - turn, m = ((floor % 5) + 5) % 5; f.position.y = (i - 2) * SHAFT_P + way % SHAFT_P; f.userData.window.visible = m < 3; f.userData.him.visible = m === 0; });
  W.counterweight.position.y = 7 - (time * 0.8) % 20; W.shaftCables.position.z = 0.35 + Math.sin(time * 7) * 0.004;
}

/* ---------- STAIRS that climb to a doorway somebody has walled up ---------- */
const GATE_OPEN = Math.PI / 2 + 0.06;
function buildStairs(landing) {
  // The gate turns around its right side, so its group stands at the hinge.
  const gt = W.gate = group(landing, 12.175, 0, 2.52, FACE.north); interactive('gate', 'room-landing', gt); const bars = group(gt, 0.475, 0, 0);
  // The leaf: a welded steel frame with thin bars inside it
  for (const x of [-0.452, 0.452]) box(bars, 0.036, 2.125, 0.036, MAT.black, x, 0.025, 0); for (const y of [0.025, 1.03, 2.114]) box(bars, 0.87, 0.036, 0.034, MAT.black, 0, y, 0); for (let i = 0; i < 7; i++) cyl(bars, 0.011, 0.011, 2.08, MAT.black, -0.339 + i * 0.113, 0.04, 0, 5);
  chunk(bars, 0.11, 0.2, 0.05, MAT.metal, 0.39, 0.95, 0, 0.008); box(bars, 0.94, 2.15, 0.03, MAT.hidden, 0, 0, 0);
  // The frame it hangs in goes all around the opening (x 11.2 – 12.2, 2.2 m high): a flat steel strip lies on the wall, and behind it a second one lines the edge.
  // Between frame and gate there is one finger of air on every side.
  for (const [x, s] of [[11.2, -1], [12.2, 1]]) { box(landing, 0.085, 2.27, 0.012, MAT.metal, x + s * 0.0275, 0, 2.494); box(landing, 0.012, 2.185, 0.2, MAT.metal, x - s * 0.006, 0, 2.6); for (const y of [0.25, 0.85, 1.45, 2.05]) lathe(landing, [[0.013, 0], [0.013, 0.005], [0.007, 0.009]], MAT.black, x + s * 0.045, y, 2.488, 6, { lie: true }).rotation.y = Math.PI; }
  box(landing, 0.97, 0.085, 0.012, MAT.metal, 11.7, 2.185, 2.494); box(landing, 0.976, 0.012, 0.2, MAT.metal, 11.7, 2.185, 2.6); loft(landing, [[0.976, 0.2, 0, 0], [0.976, 0.2, 0.004, 0], [0.976, 0.15, 0.014, 0]], MAT.metal, 11.7, 0, 2.6, { round: 2 }); box(landing, 0.03, 0.16, 0.03, MAT.metal, 11.227, 0.97, 2.55);      // the last one: the plate the lock closes against
  for (const y of [0.35, 1.75]) { cyl(gt, 0.014, 0.014, 0.12, MAT.metal, -0.002, y, 0.016, 7); }
  const lock = W.padlock = group(bars, 0.39, 0.87, 0.045); loft(lock, [[0.075, 0.03, 0, 0.012], [0.085, 0.036, 0.012, 0.014], [0.085, 0.036, 0.06, 0.014], [0.07, 0.03, 0.072, 0.012]], MAT.brass, 0, 0, 0); tube(lock, 0.007, MAT.chrome, [[-0.024, 0.065, 0], [-0.024, 0.11, 0], [0, 0.13, 0], [0.024, 0.11, 0], [0.024, 0.065, 0]], 5, 2); box(lock, 0.01, 0.022, 0.003, MAT.black, 0, 0.024, 0.018);
  W.doors.gate = { leaf: W.gate, x: 12.175, z: 2.52, turn: Math.PI / 2, long: 0.95, shut: FACE.north, open: GATE_OPEN };
  const g = W.stairs = new THREE.Group(); scene.add(g);
  const brick = material({ map: TX.brick, emissive: 0x6a4a38, emissiveMap: TX.brick }), n = 9, rise = 0.17, run = 0.28, z0 = 2.72, top = n * rise, zt = z0 + n * run, end = zt + 0.95;
  box(g, 1.3, 0.1, 0.27, MAT.terrazzo, 11.7, -0.1, 2.735, true);
  for (let i = 0; i < n; i++) { box(g, 1.2, (i + 1) * rise, run, MAT.terrazzo, 11.7, 0, z0 + (i + 0.5) * run); box(g, 1.2, 0.025, 0.03, MAT.lightwood, 11.7, (i + 1) * rise - 0.02, z0 + i * run - 0.008); }
  box(g, 1.2, top, 0.95, MAT.terrazzo, 11.7, 0, zt + 0.475);
  for (const x of [11.05, 12.35]) box(g, 0.1, 4.2, end - 2.6, MAT.landing, x, 0, (end + 2.6) / 2, true);
  block(10.9, 2.6, 11.2, end + 0.1); block(12.19, 2.6, 12.5, end + 0.1);                              // side walls (and the handrail)
  // End wall with a doorway in the middle; W.wallBlock = the bricks in it
  for (const [x, w, y, h] of [[11.125, 0.25, 0, 4.2], [12.275, 0.25, 0, 4.2], [11.7, 0.9, 0, top - 0.01], [11.7, 0.9, top + 2.06, 4.2 - top - 2.06]]) box(g, w, h, 0.1, MAT.landing, x, y, end + 0.05, true);
  block(10.9, end, 11.25, end + 0.1); block(12.15, end, 12.5, end + 0.1); W.wallBlock = block(11.25, end - 0.03, 12.15, end + 0.1);
  box(g, 1.4, 1.65, 0.1, MAT.concrete, 11.7, 2.55, 2.65); box(g, 1.4, 0.1, end - 2.6, MAT.concrete, 11.7, 4.2, (end + 2.6) / 2);
  // The doorway: frame, bricks, mortar pressed out between them, a bag of cement left behind
  const f = group(g, 11.7, top, end, FACE.north), d = W.bricks = group(g, 11.7, top, end, FACE.north); interactive('bricks', 'room-stairs', d); for (const s of [-1, 1]) box(f, 0.09, 2.06, 0.1, MAT.dark, s * 0.49, 0, 0.03); box(f, 1.07, 0.09, 0.1, MAT.dark, 0, 2.055, 0.03); box(d, 0.9, 2.06, 0.05, brick, 0, 0, 0.02); for (let i = 0; i < 9; i++) box(d, 0.05 + rnd() * 0.1, 0.02 + rnd() * 0.04, 0.03, MAT.concrete, -0.36 + rnd() * 0.72, 0.1 + rnd() * 1.8, 0.05);
  box(d, 0.34, 0.14, 0.24, MAT.paper, 0.3, 0, 0.32).rotation.y = 0.3; for (const [x, y] of [[-0.25, 0], [-0.18, 0.075]]) box(d, 0.22, 0.07, 0.11, brick, x, y, 0.3).rotation.y = x;
  rod(g, 0.022, MAT.wood, [12.22, 0.95, z0], [12.22, 0.95 + top, zt], 6); rod(g, 0.022, MAT.wood, [12.22, 0.95 + top, zt], [12.22, 0.95 + top, end], 6); for (let i = 1; i < n; i += 2) rod(g, 0.01, MAT.black, [12.22, (i + 1) * rise, z0 + (i + 0.5) * run], [12.22, 0.95 + (i + 0.5) * rise, z0 + (i + 0.5) * run], 4);
  buildFlat38(top, end + 0.1);
}
/* Flat 38: a room of 2 x 2 metres, a chair and a telephone. y = height of its floor, z = where it begins. */
function buildFlat38(y, z) {
  const g = W.flat38 = new THREE.Group(); scene.add(g); g.position.set(11.7, y, z); const R = 'room-flat38';
  box(g, 2.2, 0.1, 2.19, MAT.parquet, 0, -0.1, 1.005, true); box(g, 2.2, 0.1, 2.1, MAT.ceiling, 0, 2.4, 1.05, true);
  for (const s of [-1, 1]) { box(g, 0.1, 2.4, 2.1, MAT.wallpaper, s * 1.05, 0, 1.05, true); box(g, 0.6, 2.4, 0.04, MAT.wallpaper, s * 0.75, 0, 0.02, true); box(g, 0.02, 0.09, 2, MAT.wood, s * 0.99, 0, 1.02); }
  box(g, 0.9, 0.34, 0.04, MAT.wallpaper, 0, 2.06, 0.02, true); box(g, 2.2, 2.4, 0.1, MAT.wallpaper, 0, 0, 2.05, true); box(g, 2, 0.09, 0.02, MAT.wood, 0, 0, 1.99);
  block(10.5, z - 0.1, 10.7, z + 2.2); block(12.7, z - 0.1, 12.9, z + 2.2); block(10.5, z + 2, 12.9, z + 2.2); block(10.7, z - 0.1, 11.25, z + 0.04); block(12.15, z - 0.1, 12.7, z + 0.04);
  loft(g, [[0.9, 0.24, 0, 0], [0.9, 0.24, 0.004, 0], [0.9, 0.17, 0.018, 0]], MAT.wood, 0, 0, -0.06, { round: 2 });      // threshold
  buildChair(group(g, -0.5, 0, 1.45, 2.5)); block(10.98, z + 1.22, 11.42, z + 1.68);
  const table = group(g, 0.32, 0, 1.55); buildPhoneTable(table); block(11.8, z + 1.33, 12.24, z + 1.8);
  const p = W.phone38 = group(table, 0, 0.65, 0, FACE.north), home = W.handset; interactive('receiver', R, p); buildPhone(p); W.receiver = W.handset; W.handset = home; box(p, 0.34, 0.3, 0.3, MAT.hidden, 0, 0, 0);
  W.redLamp = material({ color: 0x661a10, emissive: 0xff5a2a, emissiveIntensity: 1 }); cyl(g, 0.006, 0.006, 0.3, MAT.black, 0.2, 2.1, 0.95, 4); ball(g, 0.05, W.redLamp, 0.2, 2.06, 0.95, 7).castShadow = false;
}

/* ---------- SPEED: join everything that never moves ----------
   Hundreds of small boxes with the same material become one mesh, so the graphics card
   gets a few large orders instead of thousands of small ones. An "anchor" stays separate:
   a room, an interactive object, or anything the code keeps a reference to (because it may move). */
function mergeStatic() {
  const anchors = new Set(), keep = v => { if (!v || typeof v !== 'object') return; if (v.isObject3D) { anchors.add(v); return; } if (Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype) Object.values(v).forEach(keep); };
  keep(W); scene.traverse(o => { if (o.userData.el) anchors.add(o); keep({ ...o.userData, el: null }); });
  scene.updateMatrixWorld(true);
  const shade = [false, true].map(two => new THREE.MeshBasicMaterial({ side: two ? THREE.DoubleSide : THREE.FrontSide }));
  /* Many shapes -> one shape, in the coordinates of the anchor. */
  const join = (pile, toLocal, look) => {
    const data = look ? { position: [], normal: [], uv: [] } : { position: [] }, colour = [], gloss = [], index = []; let base = 0;
    for (const m of pile) {
      const g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(toLocal, m.matrixWorld)), n = g.attributes.position.count;
      for (const k in data) for (const v of g.attributes[k].array) data[k].push(v);
      if (look === 'mixed') for (let i = 0; i < n; i++) { colour.push(...m.material.color.toArray()); gloss.push(m.material.userData.tint); }
      for (let i = 0; i < (g.index ? g.index.count : n); i++) index.push(base + (g.index ? g.index.getX(i) : i));
      base += n; g.dispose();
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(index); for (const k in data) geo.setAttribute(k, new THREE.Float32BufferAttribute(data[k], k === 'uv' ? 2 : 3));
    if (look === 'mixed') { geo.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3)); geo.setAttribute('gloss', new THREE.Float32BufferAttribute(gloss, 1)); }
    return geo;
  };
  for (const anchor of anchors) {
    if (anchor.isLight || anchor.isSprite) continue;
    const piles = new Map(), casts = [[], []], toLocal = anchor.matrixWorld.clone().invert();
    const walk = o => { for (const c of o.children) { if (anchors.has(c)) continue; if (c.isMesh && !c.children.length && c.material.visible && c.visible) {
      // Plain colours go into one pile whatever their colour: it is stored in the corners of the shape.
      const key = [c.material.userData.tint === undefined ? c.material.uuid : 'mixed', c.castShadow, c.receiveShadow, Object.hasOwn(c, 'raycast')].join(); piles.has(key) ? piles.get(key).push(c) : piles.set(key, [c]);
      if (c.castShadow) casts[c.material.side === THREE.DoubleSide ? 1 : 0].push(c);
    } else walk(c); } };
    walk(anchor);
    // For a shadow only the outline matters, so all materials become one shape that nobody but the lamps can see (layer 1).
    casts.forEach((pile, two) => { if (pile.length < 2) return; const one = new THREE.Mesh(join(pile, toLocal), shade[two]); one.castShadow = true; one.raycast = () => {}; one.layers.set(1); one.matrixAutoUpdate = false; anchor.add(one); for (const m of pile) m.userData.shaded = true; });
    for (const [key, pile] of piles) {
      const first = pile[0]; if (pile.length < 2) { if (first.userData.shaded) first.castShadow = false; continue; }
      const mixed = key.startsWith('mixed') && new Set(pile.map(m => m.material)).size > 1, one = new THREE.Mesh(join(pile, toLocal, mixed ? 'mixed' : 'own'), mixed ? MAT.mixed : first.material);
      one.castShadow = first.castShadow && !first.userData.shaded; one.receiveShadow = first.receiveShadow; one.matrixAutoUpdate = false; if (Object.hasOwn(first, 'raycast')) one.raycast = () => {};
      for (const m of pile) { m.parent.remove(m); m.geometry.dispose(); } anchor.add(one);
    }
  }
}
