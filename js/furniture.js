/* ============================================================
   FURNITURE – the everyday things in the rooms, made with the
   tools from shapes.js. Each function builds one thing at the
   place it is given; world.js and details.js say where.
   ============================================================ */

/* ---------- living room ---------- */
function buildSofa(s) {
  chunk(s, 1.84, 0.24, 0.74, MAT.fabric, 0, 0.07, 0.01, 0.03);
  prism(s, [[-0.43, 0.08], [-0.27, 0.08], [-0.26, 0.6], [-0.25, 0.78], [-0.28, 0.84], [-0.34, 0.86], [-0.41, 0.84], [-0.45, 0.76]], 1.84, MAT.fabric);
  for (const q of [-1, 1]) {
    cushion(s, 0.83, 0.145, 0.66, MAT.fabric, q * 0.418, 0.3, 0.08);
    const b = cushion(s, 0.83, 0.13, 0.4, MAT.fabric, q * 0.418, 0.63, -0.255); b.rotation.x = Math.PI / 2 - 0.13;
    for (const [x, y] of [[-0.22, 0.69], [0, 0.69], [0.22, 0.69]]) knobAt(s, 0.015, 0.014, MAT.dark, q * 0.418 + x, y, -0.136, 6);
    // Rolled arm: a drawn front view, pulled backwards. A wooden disc closes the roll in front.
    const arm = [[-0.075, 0.05], [0.085, 0.05], [0.085, 0.47], [0.1, 0.53], [0.09, 0.6], [0.035, 0.645], [-0.035, 0.64], [-0.085, 0.59], [-0.085, 0.53], [-0.06, 0.48]].map(([x, y]) => [x * q, y]);
    cut(s, q > 0 ? arm : arm.reverse(), 0.84, MAT.fabric, q * 0.93, 0, 0, 0.018); knobAt(s, 0.05, 0.014, MAT.wood, q * 0.935, 0.57, 0.426, 9); knobAt(s, 0.018, 0.012, MAT.brass, q * 0.935, 0.57, 0.436, 7);
    for (const z of [-0.33, 0.33]) lathe(s, [[0.02, 0], [0.034, 0.018], [0.036, 0.04], [0.024, 0.055], [0.036, 0.075]], MAT.wood, q * 0.9, 0, z, 8);
  }
}
/* Table leg, turned on a lathe: h = height, k = thickness */
const turnedLeg = (p, h, k, mat, x, y, z) => lathe(p, [[0.5, 0], [0.62, 0.02], [0.62, 0.07], [0.45, 0.1], [0.7, 0.3], [0.95, 0.62], [0.6, 0.72], [0.95, 0.75], [0.95, 0.79], [0.7, 0.82], [1, 0.86], [1, 1]].map(([r, t]) => [r * k, t * h]), mat, x, y, z, 8);
function buildCoffeeTable(t) {
  loft(t, [[1.2, 0.56, 0, 0.06], [1.3, 0.66, 0.02, 0.09], [1.3, 0.66, 0.036, 0.09], [1.28, 0.64, 0.045, 0.08]], MAT.wood, 0, 0.405, 0);
  for (const z of [-0.21, 0.21]) chunk(t, 0.98, 0.05, 0.022, MAT.wood, 0, 0.36, z, 0.005); for (const x of [-0.49, 0.49]) chunk(t, 0.022, 0.05, 0.42, MAT.wood, x, 0.36, 0, 0.005);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const g = group(t, a * 0.58, 0, b * 0.27), l = lathe(g, [[0.013, 0], [0.018, 0.012], [0.016, 0.03], [0.026, 0.25], [0.033, 0.4], [0.03, 0.418]], MAT.wood, 0, 0, 0, 8); l.rotation.set(-b * 0.12, 0, a * 0.2); }
  loft(t, [[1.08, 0.5, 0, 0.04], [1.1, 0.52, 0.01, 0.04], [1.09, 0.51, 0.02, 0.04]], MAT.wood, 0, 0.15, 0);
}
/* One book, spine towards +z, standing on y = 0. sign = animal pressed in gold on the spine. */
function buildBook(p, w, h, d, mat, x, y, z, sign) {
  const b = group(p, x, y, z), f = d / 2;
  for (const s of [-1, 1]) box(b, 0.006, h, d - 0.012, mat, s * (w / 2 - 0.003), 0, -0.006); chunk(b, w - 0.013, h - 0.016, d - 0.02, MAT.paper, 0, 0.008, -0.006, 0.004);
  const back = h0 => [[-w / 2, -0.014], [w / 2, -0.014], [w / 2, 0], [w * 0.36, 0.01], [w * 0.13, 0.015], [-w * 0.13, 0.015], [-w * 0.36, 0.01], [-w / 2, 0]].map(([a, c]) => [a, h0, f + c - 0.006]); skin(b, [back(0), back(h)], mat, 0, 0, 0);
  for (const k of [0.1, 0.2, 0.86]) chunk(b, w * 0.86, 0.009, 0.012, mat, 0, h * k, f + 0.004, 0.003);
  if (sign) picture(b, w * 0.92, w * 0.92, bookSign(sign), 0, h * 0.62, f + 0.0115, { transparent: true, emissive: 0x3a2c10 }).castShadow = false; return b;
}
const bookSign = name => (TX['book-' + name] ||= makeTexture(64, 64, c => { icon(c, name, 32, 32, 62, '#c79a45'); }, 34, 34));
function buildTV(s) {
  // The box gets narrower towards the back, where the picture tube is
  loft(s, [[0.36, 0.3, 0, 0.08], [0.52, 0.42, 0.13, 0.08], [0.74, 0.57, 0.17, 0.06], [0.8, 0.62, 0.24, 0.035], [0.8, 0.62, 0.515, 0.035], [0.785, 0.605, 0.53, 0.03]], MAT.wood, 0, 0.31, -0.32, { lie: true });
  grille(s, 5, 0.3, 0.03, 0, 0.23, -0.315, MAT.black);
  cut(s, outline(0.6, 0.53, 0.05, 0.05), 0.035, MAT.black, -0.08, 0.045, 0.219, 0.01, [outline(0.49, 0.41, 0.06, 0.06).map(([x, y]) => [x, y + 0.06]).reverse()]);
  // The glass bulges, and its corners are round
  const geo = new THREE.PlaneGeometry(0.52, 0.44, 6, 6), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const a = q.getX(i) / 0.26, b = q.getY(i) / 0.22; q.setXYZ(i, q.getX(i) * (1 - 0.035 * b * b), q.getY(i) * (1 - 0.035 * a * a), 0.02 * (1 - (a * a + b * b) / 2)); }
  mesh(s, geo, material({ map: W.tvTexture, color: 0x000000, emissive: 0xffffff, emissiveMap: W.tvTexture, emissiveIntensity: 1.1 }), -0.08, 0.31, 0.213);
  grille(s, 6, 0.1, 0.017, 0.3, 0.07, 0.213); chunk(s, 0.12, 0.016, 0.008, MAT.brass, -0.08, 0.021, 0.212, 0.002);
  // It stands on four legs of its own, with the video recorder between them (the top of the cabinet is 0.16 lower)
  for (const z of [-0.13, 0.13]) chunk(s, 0.74, 0.024, 0.034, MAT.wood, 0, -0.02, z, 0.006); for (const a of [-1, 1]) for (const z of [-0.13, 0.13]) skin(s, [[0.011, -0.16, 0.38, 0.185], [0.014, -0.152, 0.378, 0.184], [0.022, -0.01, 0.335, 0.13]].map(([r, h, lx, lz]) => Array.from({ length: 7 }, (_, k) => { const q = k / 7 * 6.283; return [a * lx + Math.cos(q) * r, h, Math.sign(z) * lz + Math.sin(q) * r]; })), MAT.wood, 0, 0, 0);
  lathe(s, [[0.05, 0], [0.045, 0.015], [0.018, 0.03]], MAT.black, 0, 0.618, -0.05, 9); for (const a of [-1, 1]) { rod(s, 0.005, MAT.chrome, [a * 0.012, 0.64, -0.05], [a * 0.25, 1.07, -0.05], 5); ball(s, 0.011, MAT.chrome, a * 0.25, 1.07, -0.05, 6); }
}
function buildTVStand(t) {
  chunk(t, 1.05, 0.33, 0.5, MAT.wood, 0, 0.12, 0, 0.018);
  for (const s of [-1, 1]) {
    border(t, 0.46, 0.27, 0.022, MAT.dark, s * 0.25, 0.15, 0.252, 0.01); lathe(t, [[0.008, 0], [0.008, 0.012], [0.017, 0.02], [0.017, 0.028], [0.008, 0.034]], MAT.brass, s * 0.055, 0.285, 0.25, 8, { lie: true });
    for (const z of [-0.18, 0.18]) { const l = lathe(t, [[0.012, 0], [0.026, 0.13]], MAT.wood, s * 0.45, 0, z, 7); l.rotation.set(-Math.sign(z) * 0.12, 0, s * 0.14); }
  } box(t, 0.008, 0.29, 0.006, MAT.black, 0, 0.14, 0.25);
}
function buildRadio(r) {
  cut(r, outline(0.55, 0.265, 0.085, 0.012), 0.2, MAT.wood, 0, 0.015, 0, 0.012); for (const s of [-1, 1]) chunk(r, 0.05, 0.016, 0.16, MAT.black, s * 0.2, 0, 0, 0.004);
  cut(r, outline(0.29, 0.2, 0.055, 0.015), 0.012, MAT.fabric, -0.105, 0.046, 0.1, 0.003); for (let i = 0; i < 7; i++) chunk(r, 0.007, i % 6 ? 0.19 : 0.16, 0.012, MAT.brass, -0.105 + (i - 3) * 0.038, 0.05, 0.105, 0.003);
  cut(r, outline(0.17, 0.062, 0.02, 0.02), 0.012, MAT.bone, 0.15, 0.165, 0.1, 0.003); for (let i = 0; i < 6; i++) box(r, 0.003, 0.014, 0.003, MAT.black, 0.09 + i * 0.024, 0.172, 0.106); box(r, 0.004, 0.045, 0.004, MAT.red, 0.185, 0.174, 0.107);
  for (const x of [0.105, 0.195]) { lathe(r, [[0.032, 0], [0.034, 0.008], [0.026, 0.012], [0.024, 0.03], [0.018, 0.034]], MAT.bone, x, 0.09, 0.098, 10, { lie: true }); box(r, 0.004, 0.018, 0.003, MAT.black, x, 0.092, 0.132); }
  cut(r, [[-0.185, 0.262], [-0.14, 0.338], [0.14, 0.338], [0.185, 0.262], [0.158, 0.262], [0.125, 0.314], [-0.125, 0.314], [-0.158, 0.262]], 0.03, MAT.brass, 0, 0, 0, 0.005);      // handle: three straight pieces
}
/* Cup with a handle, vase, wine glass */
function buildCup(p, mat, x, y, z, turn = 0.6, k = 1) { const c = group(p, x, y, z, turn); c.scale.setScalar(k); lathe(c, [[0.021, 0], [0.024, 0.006], [0.036, 0.03], [0.038, 0.074], [0.041, 0.08], [0.036, 0.08], [0.033, 0.032], [0.02, 0.012]], mat, 0, 0, 0, 9); tube(c, 0.0048, mat, [[0.036, 0.064, 0], [0.056, 0.066, 0], [0.062, 0.046, 0], [0.05, 0.026, 0], [0.034, 0.026, 0]], 5, 2); return c; }
const buildGoblet = (p, mat, x, y, z) => lathe(p, [[0.028, 0], [0.026, 0.004], [0.005, 0.012], [0.005, 0.05], [0.022, 0.064], [0.032, 0.09], [0.03, 0.128], [0.027, 0.128], [0.027, 0.092], [0.01, 0.07]], mat, x, y, z, 9);
const buildGlass = (p, mat, x, y, z) => lathe(p, [[0.026, 0], [0.028, 0.005], [0.035, 0.095], [0.032, 0.095], [0.025, 0.01]], mat, x, y, z, 9);
const buildVase = (p, mat, x, y, z, k = 1) => lathe(p, [[0.045, 0], [0.05, 0.012], [0.04, 0.03], [0.075, 0.09], [0.08, 0.13], [0.05, 0.185], [0.03, 0.215], [0.034, 0.24], [0.052, 0.262], [0.044, 0.262], [0.024, 0.225]].map(([r, h]) => [r * k, h * k]), mat, x, y, z, 10);
/* room(angle) = how far a leaf may reach in that direction */
function buildPlant(p, room = () => 1) {
  lathe(p, [[0.085, 0], [0.1, 0.01], [0.135, 0.22], [0.16, 0.225], [0.162, 0.28], [0.142, 0.28], [0.134, 0.25]], MAT.enamel, 0, 0, 0, 10); lathe(p, [[0.13, 0], [0.09, 0.018], [0.04, 0.022]], MAT.dark, 0, 0.25, 0, 9); lathe(p, [[0.15, 0], [0.18, 0.02], [0.17, 0.02], [0.14, 0.008]], MAT.red, 0, 0, 0, 10);
  const stems = group(p, 0, 0.265, 0); for (let i = 0; i < 11; i++) { const long = 0.46 + rnd() * 0.36, wide = 0.075 + rnd() * 0.02, fall = 0.25 + rnd() * 0.75, a = i * 2.4; leaf(stems, long, wide, Math.min(fall, (room(a) - 0.05) / (long * 0.62)), MAT.leaf, a); }
}
function buildSlipper(p, mat, x, z, turn) {
  const s = group(p, x, 0, z, turn); loft(s, [[0.088, 0.25, 0, OVAL], [0.094, 0.26, 0.008, OVAL], [0.09, 0.255, 0.018, OVAL], [0.07, 0.23, 0.014, OVAL]], MAT.tan, 0, 0, 0);
  loft(s, [[0.098, 0.17, 0, OVAL, 0, 0.048], [0.098, 0.165, 0.02, OVAL, 0, 0.046], [0.084, 0.13, 0.042, OVAL, 0, 0.034], [0.05, 0.08, 0.055, OVAL, 0, 0.018]], mat, 0, 0.014, 0); ball(s, 0.012, MAT.bone, 0, 0.066, 0.035, 6);
}
/* Boot: heel and sole, a welt around them, the leather in one piece, toe cap, tongue, crossed laces, a loop to pull it on */
function buildBoot(p, x, z, turn) {
  const s = group(p, x, 0, z, turn), strap = (r, mat, points) => tube(s, r, mat, points, 4, 1);
  loft(s, [[0.074, 0.075, 0, 0.025], [0.08, 0.082, 0.026, 0.025]], MAT.dark, 0, 0, -0.083); loft(s, [[0.096, 0.16, 0, 0.045], [0.1, 0.165, 0.026, 0.045]], MAT.dark, 0, 0, 0.07); loft(s, [[0.102, 0.29, 0, 0.048], [0.106, 0.294, 0.006, 0.048], [0.102, 0.29, 0.012, 0.048]], MAT.tan, 0, 0.022, 0.012);
  loft(s, [[0.092, 0.272, 0, 0.045, 0, 0.012], [0.096, 0.268, 0.024, 0.046, 0, 0.01], [0.09, 0.236, 0.048, 0.044, 0, -0.006], [0.08, 0.176, 0.072, 0.038, 0, -0.034], [0.076, 0.13, 0.102, 0.036, 0, -0.056], [0.082, 0.122, 0.17, 0.038, 0, -0.06], [0.094, 0.134, 0.236, 0.044, 0, -0.062], [0.098, 0.138, 0.248, 0.046, 0, -0.062], [0.082, 0.12, 0.248, 0.04, 0, -0.062], [0.068, 0.096, 0.12, 0.034, 0, -0.058]], MAT.leather, 0, 0.032, 0);
  loft(s, [[0.1, 0.096, 0, 0.046], [0.103, 0.096, 0.026, 0.046], [0.094, 0.086, 0.05, 0.042, 0, -0.008]], MAT.soot, 0, 0.034, 0.107);
  const tongue = chunk(s, 0.046, 0.12, 0.01, MAT.soot, 0, 0.17, 0.004, 0.004); tongue.rotation.x = 0.12;
  for (let i = 0; i < 5; i++) { const y = 0.125 + i * 0.03, q = [0.034, 0.013, 0.007, 0.009, 0.013][i], q2 = [0.013, 0.007, 0.009, 0.013, 0.016][i]; for (const e of [-1, 1]) { rod(s, 0.0028, MAT.lightwood, [e * 0.022, y, q], [-e * 0.022, y + 0.026, q2], 4); box(s, 0.007, 0.007, 0.004, MAT.brass, e * 0.024, y - 0.003, q - 0.003); } }
  strap(0.003, MAT.lightwood, [[-0.02, 0.27, 0.018], [-0.045, 0.24, 0.03], [-0.03, 0.2, 0.026]]); strap(0.003, MAT.lightwood, [[0.02, 0.27, 0.018], [0.04, 0.22, 0.034], [0.05, 0.17, 0.024]]);
  strap(0.004, MAT.tan, [[-0.012, 0.262, -0.13], [-0.01, 0.3, -0.136], [0.01, 0.3, -0.136], [0.012, 0.262, -0.13]]);
}
/* Long winter coat on a hook (x, y = the hook). The cloth is one skin: narrow at the neck, wide shoulders, soft folds at the hem. */
function buildCoat(p, x, y, z) {
  const c = group(p, x, y, z), n = 20;
  const cloth = (rows, mat) => skin(c, rows.map(([h, w, d, fold = 0, ox = 0, oz = 0]) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, r = 1 + (k % 2 ? -fold : fold); return [ox + Math.cos(a) * w * r, h, oz + Math.sin(a) * d * r]; })), mat, 0, 0, 0);
  cloth([[-1.12, 0.225, 0.085, 0.11], [-1.1, 0.23, 0.088, 0.11], [-0.78, 0.2, 0.08, 0.07], [-0.46, 0.178, 0.074, 0.02], [-0.24, 0.188, 0.078], [-0.14, 0.19, 0.07], [-0.09, 0.15, 0.058], [-0.055, 0.075, 0.05]], MAT.felt);
  for (const s of [-1, 1]) {                             // sleeves hang a little forward, with a wide cuff and a button
    cloth([[-0.8, 0.044, 0.05, 0, s * 0.262, 0.03], [-0.62, 0.05, 0.056, 0.05, s * 0.256, 0.022], [-0.46, 0.053, 0.058, 0.07, s * 0.243, 0.01], [-0.26, 0.058, 0.064, 0, s * 0.212], [-0.15, 0.052, 0.058, 0, s * 0.178], [-0.1, 0.03, 0.04, 0, s * 0.14]], MAT.felt);
    cloth([[-0.8, 0.052, 0.058, 0, s * 0.262, 0.03], [-0.7, 0.056, 0.062, 0, s * 0.259, 0.026]], MAT.dark); knobAt(c, 0.009, 0.006, MAT.brass, s * 0.262, -0.76, 0.088, 6);
    const mirror = points => points.map(([a, b]) => [a * s, b]), flap = (points, y0, z0, lean) => { cut(group(c, 0, y0, z0), mirror(points), 0.012, MAT.dark, 0, 0, 0, 0.003).rotation.x = lean; };
    flap([[0.004, -0.34], [0.03, -0.32], [0.105, -0.1], [0.075, -0.075], [0.095, -0.045], [0.05, 0], [0.03, -0.01]], -0.05, 0.063, -0.06);            // lapel with its notch
    flap([[0.075, 0], [0.165, 0.015], [0.165, -0.035], [0.075, -0.05]], -0.6, 0.079, -0.04);                                                                // pocket
    for (let i = 0; i < 3; i++) knobAt(c, 0.0125, 0.008, MAT.brass, s * 0.042, -0.43 - i * 0.12, 0.081 + i * 0.003, 7);
  }
  loft(c, [[0.15, 0.11, 0, OVAL], [0.18, 0.135, 0.01, OVAL], [0.15, 0.11, 0.055, OVAL], [0.12, 0.08, 0.055, OVAL], [0.1, 0.06, 0.015, OVAL]], MAT.dark, 0, -0.08, 0);      // collar
  box(c, 0.006, 0.66, 0.006, MAT.black, 0.004, -1.1, 0.088).rotation.x = -0.02; tube(c, 0.004, MAT.black, [[-0.014, -0.035, -0.02], [-0.008, 0.01, -0.012], [0.008, 0.01, -0.012], [0.014, -0.035, -0.02]], 4, 1);
}
/* Cardboard box that somebody has already opened */
function buildCarton(p, w, h, d, x, y, z, turn, open) {
  const c = group(p, x, y, z, turn); if (!open) { chunk(c, w, h, d, MAT.card, 0, 0, 0, 0.006); box(c, 0.05, 0.002, d, MAT.paper, 0, h, 0); box(c, 0.05, h * 0.25, 0.002, MAT.paper, 0, h * 0.75, d / 2); return; }
  for (const s of [-1, 1]) { box(c, w, h, 0.008, MAT.card, 0, 0, s * d / 2); box(c, 0.008, h, d, MAT.card, s * w / 2, 0, 0); const a = group(c, 0, h, s * d / 2); box(a, w - 0.02, 0.006, d * 0.42, MAT.card, 0, 0, s * d * 0.21); a.rotation.x = s * 0.7; const b = group(c, s * w / 2, h, 0); box(b, w * 0.4, 0.006, d - 0.02, MAT.card, s * w * 0.2, 0, 0); b.rotation.z = -s * 0.95; }
  box(c, w - 0.02, 0.01, d - 0.02, MAT.dark, 0, h * 0.4, 0); for (let i = 0; i < 3; i++) chunk(c, w * 0.5, 0.03, d * 0.55, [MAT.red, MAT.paper, MAT.dark][i], 0.02 * i, h * 0.42 + i * 0.03, 0, 0.004).rotation.y = i * 0.5;
}
function buildSuitcase(p, w, h, d, x, y, z) { chunk(p, w, h, d, MAT.tan, x, y, z, 0.03); box(p, w + 0.004, 0.012, d + 0.004, MAT.dark, x, y + h * 0.58, z); for (const s of [-1, 1]) { chunk(p, 0.035, h + 0.008, d + 0.01, MAT.wood, x + s * w * 0.28, y - 0.002, z, 0.01); chunk(p, 0.03, 0.04, 0.014, MAT.brass, x + s * w * 0.28, y + h * 0.5, z + d / 2 + 0.006, 0.004); } tube(p, 0.009, MAT.wood, [[x - 0.06, y + h * 0.5, z + d / 2], [x - 0.05, y + h * 0.42, z + d / 2 + 0.03], [x + 0.05, y + h * 0.42, z + d / 2 + 0.03], [x + 0.06, y + h * 0.5, z + d / 2]], 5, 2); }
/* Radiator: n iron ribs with round ends */
function buildRadiator(w, n) {
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.1; prism(w, [[0.03, 0.03], [0.05, 0], [0.09, 0], [0.11, 0.03], [0.115, 0.25], [0.11, 0.47], [0.09, 0.5], [0.05, 0.5], [0.03, 0.47], [0.025, 0.25]], 0.062, MAT.enamel, x, -0.85, 0); prism(w, [[0.022, 0.06], [0.122, 0.06], [0.126, 0.25], [0.122, 0.44], [0.022, 0.44]], 0.018, MAT.enamel, x, -0.85, 0); }
  for (const y of [-0.8, -0.45]) { rod(w, 0.021, MAT.enamel, [-0.44, y, 0.07], [0.46, y, 0.07], 7); for (const x of [-0.25, 0.25]) box(w, 0.03, 0.03, 0.09, MAT.enamel, x, y - 0.015, 0.025); }
}
function buildPhoneTable(p) {
  lathe(p, [[0.2, 0], [0.245, 0.01], [0.25, 0.022], [0.24, 0.03]], MAT.wood, 0, 0.62, 0, 12); lathe(p, [[0.03, 0], [0.05, 0.02], [0.05, 0.06], [0.024, 0.09], [0.038, 0.2], [0.04, 0.27], [0.022, 0.36], [0.03, 0.38], [0.022, 0.4], [0.02, 0.5], [0.05, 0.57]], MAT.wood, 0, 0.055, 0, 8);
  for (let i = 0; i < 3; i++) { const f = group(p, 0, 0, 0, i * 2.094 + 0.5); prism(f, [[0.02, 0.09], [0.02, 0.15], [0.08, 0.13], [0.15, 0.06], [0.2, 0.025], [0.2, 0], [0.165, 0], [0.12, 0.03], [0.07, 0.08]], 0.026, MAT.wood); }
}
function buildTrain(t) {
  const wheels = (x, r) => { for (const s of [-1, 1]) lathe(t, [[r, 0], [r, 0.008], [r * 0.5, 0.011]], MAT.black, x, r, s * 0.034, 8, { lie: true }); };
  // Engine: boiler, chimney, dome, cab with a roof; then two wagons
  lathe(t, [[0.028, 0], [0.03, 0.005], [0.03, 0.085], [0.02, 0.095]], MAT.green, 0.028, 0.062, 0, 9).rotation.z = Math.PI / 2; chunk(t, 0.15, 0.014, 0.07, MAT.black, 0, 0.022, 0, 0.004); cut(t, [[0.022, 0], [0.066, 0], [0.066, 0.07], [0.022, 0.07]], 0.066, MAT.red, 0, 0.034, 0, 0.004); loft(t, [[0.06, 0.082, 0, 0.01], [0.056, 0.05, 0.012, 0.01]], MAT.black, 0.044, 0.103, 0);
  lathe(t, [[0.008, 0], [0.008, 0.02], [0.014, 0.032], [0.01, 0.032]], MAT.black, -0.045, 0.088, 0, 7); ball(t, 0.012, MAT.brass, -0.012, 0.092, 0, 7); wheels(-0.045, 0.02); wheels(0, 0.02); wheels(0.05, 0.026);
  for (const [i, m] of [[1, MAT.lightwood], [2, MAT.red]]) { const x = i * 0.17; loft(t, [[0.11, 0.05, 0, 0.004], [0.13, 0.078, 0.05, 0.004], [0.118, 0.066, 0.05, 0.004], [0.1, 0.045, 0.015, 0.004]], m, x, 0.03, 0); chunk(t, 0.12, 0.01, 0.05, MAT.black, x, 0.022, 0, 0.003); wheels(x - 0.04, 0.018); wheels(x + 0.04, 0.018); rod(t, 0.004, MAT.chrome, [x - 0.1, 0.028, 0], [x - 0.055, 0.028, 0], 4); }
}

/* Drawer handle: two round plates and a hanging bow. Cupboard handle: a bent bar. */
function bail(p, x, y, z) { for (const s of [-1, 1]) lathe(p, [[0.014, 0], [0.012, 0.005], [0.006, 0.014]], MAT.brass, x + s * 0.055, y, z, 8, { lie: true }); tube(p, 0.0055, MAT.brass, [[x - 0.055, y, z + 0.012], [x - 0.05, y - 0.022, z + 0.018], [x - 0.022, y - 0.034, z + 0.02], [x + 0.022, y - 0.034, z + 0.02], [x + 0.05, y - 0.022, z + 0.018], [x + 0.055, y, z + 0.012]], 5, 2); }
function pull(p, x, y, z, w, up = false) { const at = (a, q) => (up ? [x, y + a, z + q] : [x + a, y, z + q]); tube(p, 0.006, MAT.chrome, [at(-w / 2, 0), at(-w * 0.42, 0.022), at(0, 0.028), at(w * 0.42, 0.022), at(w / 2, 0)], 5, 2); }

/* ---------- kitchen ---------- */
/* A board that is bent like a bow, seen from above: chair backs */
function bow(p, w, h, t, sag, mat, x, y, z) { const pts = q => { const f = [], b = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * 2 - 1; f.push([a * w / 2, q, sag * a * a]); b.unshift([a * w / 2, q, sag * a * a - t]); } return [...b.reverse(), ...f.reverse()]; }; return skin(p, [pts(0), pts(h * 0.12), pts(h * 0.88), pts(h)], mat, x, y, z); }
function buildChair(c) {
  loft(c, [[0.36, 0.35, 0, 0.05], [0.4, 0.39, 0.012, 0.06, 0, 0.005], [0.4, 0.39, 0.026, 0.06, 0, 0.005], [0.33, 0.32, 0.03, 0.06], [0.24, 0.23, 0.024, 0.08]], MAT.lightwood, 0, 0.44, 0);
  for (const s of [-1, 1]) {
    tube(c, 0.017, MAT.lightwood, [[s * 0.15, 0.455, -0.165], [s * 0.165, 0.7, -0.19], [s * 0.18, 0.95, -0.235]], 6, 2);
    lathe(c, [[0.012, 0], [0.016, 0.02], [0.021, 0.28], [0.014, 0.31], [0.022, 0.34], [0.017, 0.445]], MAT.lightwood, s * 0.155, 0, 0.145, 7).rotation.set(-0.06, 0, s * 0.05);
    lathe(c, [[0.012, 0], [0.018, 0.25], [0.017, 0.445]], MAT.lightwood, s * 0.15, 0, -0.17, 7).rotation.set(0.09, 0, s * 0.05); rod(c, 0.009, MAT.lightwood, [s * 0.16, 0.19, 0.13], [s * 0.157, 0.19, -0.15], 5);
  }
  rod(c, 0.009, MAT.lightwood, [-0.158, 0.25, 0.14], [0.158, 0.25, 0.14], 5); for (const [y, h, z] of [[0.86, 0.085, -0.225], [0.74, 0.05, -0.205], [0.63, 0.05, -0.19]]) bow(c, 0.35, h, 0.014, 0.022, MAT.lightwood, 0, y, z);
  cushion(c, 0.31, 0.035, 0.3, MAT.fabric, 0, 0.468, 0.015);
}
/* Hollow basin: outer size, where the hole is, how deep it goes */
function buildKitchenSink(s) {
  loft(s, [[0.55, 0.42, 0.036, 0.03], [0.56, 0.43, 0.044, 0.03], [0.55, 0.42, 0.052, 0.03], [0.47, 0.32, 0.05, 0.05, 0, 0.02], [0.45, 0.3, 0.036, 0.05, 0, 0.02], [0.41, 0.26, -0.1, 0.06, 0, 0.02], [0.33, 0.18, -0.118, 0.06, 0, 0.02]], MAT.enamel, 0, 0, 0);
  lathe(s, [[0.034, 0], [0.03, 0.005], [0.014, 0.002]], MAT.chrome, 0, -0.117, 0.02, 9); lathe(s, [[0.026, 0], [0.024, 0.012], [0.014, 0.03]], MAT.chrome, 0, 0.05, -0.178, 8);
  tube(s, 0.0115, MAT.chrome, [[0, 0.06, -0.178], [0, 0.2, -0.178], [0, 0.275, -0.15], [0, 0.29, -0.09], [0, 0.275, -0.025], [0, 0.24, 0]], 7, 3); lathe(s, [[0.014, 0], [0.015, 0.02]], MAT.chrome, 0, 0.222, 0.002, 7); for (const a of [-1, 1]) tapCross(s, a * 0.09, 0.05, -0.178, MAT.white);
}
function buildHood(g, x, y, z) {
  loft(g, [[0.68, 0.45, 0, 0.012], [0.68, 0.45, 0.05, 0.012], [0.27, 0.27, 0.24, 0.02, 0, -0.085], [0.25, 0.25, 0.27, 0.02, 0, -0.09], [0.25, 0.25, 0.98, 0.02, 0, -0.09]], MAT.metal, x, y, z);
  box(g, 0.66, 0.012, 0.01, MAT.chrome, x, y + 0.012, z + 0.228); box(g, 0.56, 0.006, 0.34, MAT.black, x, y - 0.003, z); for (const s of [-1, 1]) knobAt(g, 0.012, 0.012, MAT.black, x + 0.2 + s * 0.025, y + 0.032, z + 0.228, 7); for (const h of [0.45, 0.72]) loft(g, [[0.262, 0.262, 0, 0.02], [0.262, 0.262, 0.018, 0.02]], MAT.metal, x, y + h, z - 0.09);
}
function buildKettle(k) {
  lathe(k, [[0.085, 0], [0.1, 0.012], [0.104, 0.05], [0.09, 0.105], [0.062, 0.14], [0.056, 0.146]], MAT.enamel, 0, 0, 0, 11); lathe(k, [[0.06, 0], [0.058, 0.008], [0.025, 0.024], [0.01, 0.028], [0.016, 0.042], [0.008, 0.052]], MAT.black, 0, 0.144, 0, 9);
  const s = [[0.024, 0.085, 0.045], [0.019, 0.12, 0.075], [0.013, 0.145, 0.12], [0.012, 0.165, 0.142]].map(([r, x, y]) => Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.283; return [x - Math.cos(a) * r * 0.7, y + Math.cos(a) * r * 0.7, -Math.sin(a) * r]; })); skin(k, s, MAT.enamel, 0, 0, 0);
  tube(k, 0.008, MAT.black, [[0.07, 0.125, 0], [0.075, 0.2, 0], [0.03, 0.245, 0], [-0.03, 0.245, 0], [-0.075, 0.2, 0], [-0.07, 0.125, 0]], 5, 2);
}
function buildPot(p) {
  lathe(p, [[0.082, 0], [0.095, 0.01], [0.1, 0.05], [0.1, 0.112], [0.107, 0.116], [0.107, 0.122]], MAT.red, 0, 0, 0, 12); lathe(p, [[0.107, 0], [0.104, 0.008], [0.06, 0.028], [0.02, 0.034]], MAT.red, 0, 0.122, 0, 12); lathe(p, [[0.008, 0], [0.007, 0.012], [0.018, 0.02], [0.016, 0.03]], MAT.black, 0, 0.154, 0, 8);
  for (const s of [-1, 1]) tube(p, 0.006, MAT.black, [[s * 0.096, 0.085, -0.035], [s * 0.13, 0.09, -0.028], [s * 0.13, 0.09, 0.028], [s * 0.096, 0.085, 0.035]], 5, 2);
}
function buildBread(g, x, y, z) {
  const loaf = (w, h, d, m, at) => skin(g, [[w * 0.8, h * 0.72, -d / 2], [w, h * 0.95, -d / 2 + 0.02], [w, h, 0], [w, h * 0.95, d / 2 - 0.02], [w * 0.8, h * 0.72, d / 2]].map(([a, b, q]) => [[-0.42, 0], [-0.5, 0.25], [-0.52, 0.6], [-0.35, 0.92], [0, 1], [0.35, 0.92], [0.52, 0.6], [0.5, 0.25], [0.42, 0]].map(([u, v]) => [q, v * b, u * a]).reverse()), m, at, y, z);
  loaf(0.11, 0.085, 0.17, MAT.lightwood, x); for (let i = 0; i < 3; i++) box(g, 0.012, 0.004, 0.06, MAT.wood, x - 0.045 + i * 0.045, y + 0.082, z).rotation.y = 0.5;
  prism(g, [[-0.045, 0], [-0.053, 0.02], [-0.055, 0.05], [-0.036, 0.077], [0, 0.083], [0.036, 0.077], [0.055, 0.05], [0.053, 0.02], [0.045, 0]], 0.014, MAT.bone, x + 0.115, y, z).rotation.z = -0.25;
}
/* Jar for preserves: shoulder and neck. Its lid is a separate piece, because one of them comes off. */
function buildJar(j, mat, lidMat = MAT.metal) {
  lathe(j, [[0.056, 0], [0.064, 0.012], [0.064, 0.135], [0.048, 0.168], [0.048, 0.192]], mat, 0, 0.004, 0, 10); lathe(j, [[0.0675, 0], [0.0675, 0.06]], MAT.glass, 0, 0.045, 0, 10, { caps: false });
  return lathe(j, [[0.054, -0.0125], [0.056, -0.008], [0.056, 0.004], [0.05, 0.011], [0.03, 0.0125]], lidMat, 0, 0.2075, 0, 10);
}

/* ---------- bathroom ---------- */
function buildTub(t) {
  loft(t, [[0.5, 1.4, 0.11, 0.2], [0.66, 1.66, 0.2, 0.27], [0.72, 1.76, 0.5, 0.29], [0.75, 1.79, 0.575, 0.3], [0.76, 1.8, 0.592, 0.3], [0.75, 1.79, 0.608, 0.3], [0.65, 1.69, 0.608, 0.27], [0.62, 1.65, 0.585, 0.26], [0.57, 1.56, 0.3, 0.24], [0.48, 1.4, 0.18, 0.2], [0.36, 1.2, 0.165, 0.15]], MAT.enamel, 0, 0, 0, { round: 4 });
  for (const s of [-1, 1]) for (const z of [-0.62, 0.62]) { lathe(t, [[0.03, 0], [0.036, 0.015], [0.03, 0.035], [0.018, 0.05], [0.03, 0.09], [0.045, 0.14]], MAT.black, s * 0.22, 0, z, 7); }
  W.water = loft(t, [[0.585, 1.59, 0, 0.24], [0.59, 1.6, 0.012, 0.245]], material({ color: 0x14120c, shiny: 0.9 }), 0, 0.478, 0, { round: 4 });
}
function buildBathSink(s) {
  lathe(s, [[0.13, 0], [0.135, 0.02], [0.1, 0.06], [0.07, 0.2], [0.065, 0.45], [0.085, 0.62], [0.12, 0.7]], MAT.enamel, 0, 0, -0.02, 10);
  loft(s, [[0.24, 0.2, 0.68, 0.07], [0.42, 0.34, 0.735, 0.1], [0.53, 0.43, 0.8, 0.1], [0.56, 0.45, 0.835, 0.1], [0.55, 0.44, 0.858, 0.1], [0.46, 0.29, 0.858, 0.1, 0, 0.055], [0.43, 0.26, 0.84, 0.1, 0, 0.055], [0.36, 0.2, 0.77, 0.09, 0, 0.055], [0.2, 0.1, 0.748, 0.05, 0, 0.055]], MAT.enamel, 0, 0, 0);
  lathe(s, [[0.024, 0], [0.021, 0.004], [0.01, 0.001]], MAT.chrome, 0, 0.748, 0.055, 8); lathe(s, [[0.026, 0], [0.024, 0.014], [0.015, 0.03]], MAT.chrome, 0, 0.857, -0.15, 8);
  tube(s, 0.012, MAT.chrome, [[0, 0.87, -0.15], [0, 0.95, -0.148], [0, 0.99, -0.11], [0, 0.985, -0.03], [0, 0.95, 0.03]], 7, 3); lathe(s, [[0.0145, 0], [0.0155, 0.018]], MAT.chrome, 0, 0.932, 0.032, 7);
  loft(s, [[0.07, 0.05, 0, 0.02], [0.085, 0.062, 0.012, 0.025], [0.07, 0.05, 0.012, 0.02], [0.06, 0.04, 0.006, 0.02]], MAT.chrome, 0.215, 0.857, -0.16); loft(s, [[0.044, 0.026, 0, 0.012], [0.052, 0.032, 0.009, 0.014], [0.04, 0.022, 0.02, 0.01]], MAT.white, 0.215, 0.864, -0.16);
}
/* Water from the bathroom tap. The jet is a tube of 9 rings that is bent again in every frame (moveStream):
   it is wide at the spout, thinner further down, and small waves run along it. Where it lands: waves in the basin and drops. */
const JET = { top: 0.936, bottom: 0.755, rings: 9, sides: 6 };
function buildStream(s) {
  const w = group(s, 0, 0, 0), index = []; for (let j = 0; j + 1 < JET.rings; j++) for (let i = 0; i < JET.sides; i++) { const a = j * JET.sides + i, b = j * JET.sides + (i + 1) % JET.sides; index.push(a, a + JET.sides, b, b, a + JET.sides, b + JET.sides); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(JET.rings * JET.sides * 3), 3)); geo.setIndex(index); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 0.3);
  const jet = mesh(w, geo, material({ color: 0xc4d2cc, transparent: true, opacity: 0.72, shiny: 0.9, side: THREE.DoubleSide }), 0, 0, 0);
  const film = lathe(w, [[0.075, 0], [0.05, 0.004], [0.02, 0.005]], MAT.water, 0, 0.7495, 0.05, 10), waves = [0, 1, 2].map(() => lathe(w, [[0.05, 0], [0.047, 0.0045], [0.042, 0]], MAT.water, 0, 0.754, 0.046, 12, { caps: false })), drops = Array.from({ length: 10 }, () => ball(w, 0.0042, jet.material, 0, 0, 0, 5));
  w.traverse(m => { m.raycast = () => {}; }); w.userData = { jet, film, waves, drops, from: 0, to: 0, wide: 0 }; return w;
}
/* from – to = which part of the way down has water now. The first water falls down; when the tap shuts, the jet gets thin and its end falls after it. */
function moveStream(dt, time, now) {
  const s = W.stream.userData, open = game.hot; if (now) { s.from = 0; s.to = s.wide = open ? 1 : 0; } if (!open && !s.to) { W.stream.visible = false; return; } W.stream.visible = true;
  s.wide = THREE.MathUtils.clamp(s.wide + (open ? dt / 0.7 : -dt / 0.5), 0.3, 1);
  if (open) { s.from = 0; s.to = Math.min(1, s.to + dt * (1.2 + s.to * 5)); } else if (s.wide <= 0.3) { s.from += dt * (1.2 + s.from * 5); if (s.from >= 1) s.from = s.to = 0; }
  const p = s.jet.geometry.attributes.position, at = (t, k) => Math.sin(t * 34 - time * 31 + k) * 0.14 + Math.sin(t * 57 - time * 43 + k * 2) * 0.09;
  for (let j = 0; j < JET.rings; j++) { const t = s.from + (s.to - s.from) * j / (JET.rings - 1), y = JET.top + (JET.bottom - JET.top) * t, r = s.wide * (0.0115 - 0.0045 * Math.sqrt(t)), sway = t * 0.0022; for (let i = 0; i < JET.sides; i++) { const a = i / JET.sides * 6.283, q = r * (1 + at(t, i % 2)); p.setXYZ(j * JET.sides + i, Math.cos(a) * q + Math.sin(time * 23 + t * 9) * sway, y, 0.032 + t * 0.012 + Math.sin(a) * q + Math.cos(time * 19 + t * 7) * sway); } }
  p.needsUpdate = true; s.jet.geometry.computeVertexNormals();
  const lands = s.to === 1 && s.from < 1; s.film.visible = lands; s.film.scale.setScalar(s.wide * (1 + Math.sin(time * 17) * 0.05));
  s.waves.forEach((m, i) => { const k = (time * 1.9 + i / 3) % 1; m.visible = lands; m.scale.set(0.3 + k * 1.15, 1.3 - k, 0.3 + k * 1.15); });
  s.drops.forEach((m, i) => { const life = time * 3.4 + i * 0.37, k = life % 1, a = Math.floor(life) * 2.4 + i * 1.9, far = 0.022 + (i * 7 % 10) * 0.005; m.visible = lands && s.wide > 0.5; m.position.set(Math.cos(a) * far * k * 1.6, 0.757 + 4 * k * (1 - k) * (0.016 + (i * 3 % 10) * 0.0025), 0.044 + Math.sin(a) * far * k * 1.6); });
}
/* What is left in the fridge: jars, milk, a pot nobody has opened for a long time, sausage, eggs, a lemon with mould */
function fillFridge(fr) {
  buildJar(group(fr, -0.2, 0.59, 0.03), MAT.red); buildJar(group(fr, -0.06, 0.59, -0.1), MAT.brine); const pot = group(fr, 0.15, 0.59, -0.02, 0.4); pot.scale.setScalar(1.05); buildPot(pot);
  for (const [x, z, m] of [[-0.23, -0.05, 'white'], [-0.13, 0.03, 'white'], [-0.22, 0.12, 'green']]) bottle(fr, x, 0.08, z, MAT[m], 1.25);
  loft(fr, [[0.1, 0.1, 0, OVAL], [0.2, 0.19, 0.045, OVAL], [0.22, 0.21, 0.1, OVAL], [0.17, 0.16, 0.16, OVAL], [0.06, 0.06, 0.185, OVAL]], MAT.moss, 0.13, 0.08, 0.02); for (let i = 0; i < 5; i++) { const l = leaf(fr, 0.2, 0.15, 0.35, MAT.leaf, i * 1.26); l.position.set(0.13, 0.085, 0.02); }      // cabbage
  // Upper shelf, behind the crank: a carton of eggs with two missing, a sausage on a plate, a lemon
  const eggs = group(fr, 0.17, 1.14, -0.14, 0.1); loft(eggs, [[0.19, 0.13, 0, 0.01], [0.21, 0.15, 0.032, 0.01], [0.2, 0.14, 0.032, 0.01], [0.18, 0.12, 0.016, 0.01]], MAT.card, 0, 0, 0); for (let i = 0; i < 6; i++) if (i % 5) lathe(eggs, [[0.012, 0], [0.022, 0.014], [0.021, 0.03], [0.01, 0.046]], MAT.bone, -0.06 + (i % 3) * 0.06, 0.016, i < 3 ? -0.032 : 0.032, 8);
  lathe(fr, [[0.05, 0], [0.095, 0.01], [0.1, 0.016], [0.09, 0.013], [0.05, 0.005]], MAT.white, -0.17, 1.14, -0.13, 12); tube(fr, 0.021, MAT.wine, [[-0.24, 1.17, -0.13], [-0.19, 1.172, -0.105], [-0.13, 1.17, -0.115], [-0.1, 1.168, -0.16]], 7, 2); loft(fr, [[0.012, 0.012, 0, OVAL], [0.044, 0.04, 0.012, OVAL], [0.046, 0.042, 0.028, OVAL], [0.014, 0.014, 0.042, OVAL]], MAT.brine, -0.21, 1.153, -0.19);
}
function buildToilet(w) {
  loft(w, [[0.26, 0.36, 0, OVAL], [0.25, 0.35, 0.03, OVAL], [0.18, 0.27, 0.09, OVAL], [0.19, 0.28, 0.17, OVAL, 0, 0.005], [0.3, 0.38, 0.28, OVAL, 0, 0.02], [0.36, 0.45, 0.35, OVAL, 0, 0.03], [0.365, 0.455, 0.375, OVAL, 0, 0.03], [0.27, 0.35, 0.375, OVAL, 0, 0.035], [0.24, 0.31, 0.33, OVAL, 0, 0.03], [0.13, 0.18, 0.23, OVAL, 0, 0.02]], MAT.enamel, 0, 0, 0.1);
  loft(w, [[0.12, 0.17, 0, OVAL], [0.12, 0.17, 0.004, OVAL]], MAT.dark, 0, 0.232, 0.12);
  loft(w, [[0.37, 0.46, 0, OVAL, 0, 0.03], [0.375, 0.465, 0.012, OVAL, 0, 0.03], [0.35, 0.44, 0.024, OVAL, 0, 0.03], [0.24, 0.31, 0.024, OVAL, 0, 0.035], [0.23, 0.3, 0, OVAL, 0, 0.035]], MAT.black, 0, 0.376, 0.1, { caps: false });
  // The lid is open and leans on the cistern
  const lid = group(w, 0, 0.4, -0.075); loft(lid, [[0.35, 0.42, 0, OVAL, 0, 0.21], [0.36, 0.43, 0.01, OVAL, 0, 0.21], [0.33, 0.4, 0.02, OVAL, 0, 0.21]], MAT.black, 0, 0, 0); lid.rotation.x = -Math.PI / 2 + 0.06; for (const s of [-1, 1]) rod(w, 0.009, MAT.chrome, [s * 0.07 - 0.02, 0.398, -0.07], [s * 0.07 + 0.02, 0.398, -0.07], 6);
}
function buildBucket(p, mat, r, h, x, y, z, inside = MAT.dark) {
  const b = group(p, x, y, z); lathe(b, [[r * 0.72, 0], [r * 0.74, 0.012], [r * 0.96, h * 0.94], [r * 1.03, h * 0.95], [r * 1.03, h], [r * 0.95, h], [r * 0.72, 0.03]], mat, 0, 0, 0, 11); lathe(b, [[r * 0.8, 0], [r * 0.8, 0.004]], inside, 0, h * 0.3, 0, 10);
  for (const k of [0.3, 0.68]) lathe(b, [[r * (0.755 + k * 0.23), -0.006], [r * (0.775 + k * 0.23), 0], [r * (0.755 + k * 0.23), 0.006]], mat, 0, h * k, 0, 11, { caps: false }); return b;
}
const bucketHandle = (b, r, h, lean) => { const g = group(b, 0, h * 0.9, 0); tube(g, 0.005, MAT.chrome, [[-r, 0, 0], [-r * 0.85, r * 0.75, 0], [0, r * 1.1, 0], [r * 0.85, r * 0.75, 0], [r, 0, 0]], 5, 3); g.rotation.x = lean; for (const s of [-1, 1]) ball(b, 0.012, MAT.chrome, s * r, h * 0.9, 0, 6); };

/* ---------- doors ---------- */
/* Handle on both sides: plate and a lever that bends towards the hinge */
function doorHandle(g) { for (const s of [-1, 1]) { chunk(g, 0.012, 0.2, 0.05, MAT.brass, s * 0.03, 0.92, 0.8, 0.004); tube(g, 0.0095, MAT.brass, [[s * 0.03, 1.035, 0.8], [s * 0.07, 1.035, 0.798], [s * 0.078, 1.036, 0.77], [s * 0.076, 1.03, 0.69]], 6, 2); } }
