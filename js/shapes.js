/* ============================================================
   SHAPES – tools for models that are more than boxes.
   Low poly means FEW faces, not only square ones. Every tool below
   makes one closed skin from a short list of numbers:

     lathe   a side view that is turned around: cups, vases, legs, jars
     loft    rounded rectangles stacked on top of each other: sinks, bath, toilet
     chunk   a box with cut corners: catches the light like a real object
     cushion a box filled with something soft
     cut     a flat drawing with thickness, like a shape cut out of wood
     tube    a bent pipe through a few points: taps, handles
     leaf    a bent, folded strip
   Like box(): x, z = centre, y = BOTTOM.
   ============================================================ */

/* The texture is laid on every face by real size, looking along the axis the face points to. */
function faceUV(geo, mat) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, uv = [], s = mat.userData.tile;
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)), X = p.getX(i) / s, Y = p.getY(i) / s, Z = p.getZ(i) / s;
    if (b >= a && b >= c) uv.push(X, Z); else if (a >= c) uv.push(Z, Y); else uv.push(X, Y);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
/* Rings of points (all with the same number of points) are connected with faces; the first and the last ring are closed.
   Going up on the outside and then down on the inside makes a hollow thing, e.g. a cup.
   lie = true lays the shape down: what was "up" now points to +z. */
function skin(parent, rings, mat, x, y, z, { caps = true, lie = false } = {}) {
  const v = [], turn = ([a, b, c]) => (lie ? [a, -c, b] : [a, b, c]), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const face = (a, b, c) => { if (len(a, b) > 1e-5 && len(b, c) > 1e-5 && len(a, c) > 1e-5) v.push(...turn(a), ...turn(b), ...turn(c)); };
  for (let k = 0; k + 1 < rings.length; k++) rings[k].forEach((a, i) => { const j = (i + 1) % rings[k].length, a2 = rings[k][j], b = rings[k + 1][i], b2 = rings[k + 1][j]; face(a, b, b2); face(a, b2, a2); });
  if (caps) for (const [ring, up] of [[rings[0], false], [rings.at(-1), true]]) {
    const mid = [0, 1, 2].map(q => ring.reduce((t, o) => t + o[q], 0) / ring.length);
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; up ? face(mid, b, a) : face(mid, a, b); });
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return mesh(parent, faceUV(geo, mat), mat, x, y, z);
}
/* profile = [[radius, height], …] from the bottom up */
const lathe = (parent, profile, mat, x, y, z, sides = 10, opt) => skin(parent, profile.map(([r, h]) => Array.from({ length: sides }, (_, i) => { const a = (i + 0.5) / sides * Math.PI * 2; return [Math.cos(a) * r, h, Math.sin(a) * r]; })), mat, x, y, z, opt);
/* rings = [[width, depth, height, corner radius, shift x, shift z], …]; radius OVAL = an ellipse */
const OVAL = Infinity;
function loft(parent, rings, mat, x, y, z, opt = {}) {
  const n = opt.round || 3;
  return skin(parent, rings.map(([w, d, h, r = 0.01, ox = 0, oz = 0]) => {
    const rx = Math.min(r, w / 2), rz = Math.min(r, d / 2), pts = [];
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i < n; i++) { const a = (a0 + i / (r === OVAL ? n : n - 1)) * Math.PI / 2; pts.push([ox + sx * (w / 2 - rx) + Math.cos(a) * rx, h, oz + sz * (d / 2 - rz) + Math.sin(a) * rz]); }
    return pts;
  }), mat, x, y, z, opt);
}
const chunk = (parent, w, h, d, mat, x, y, z, c = 0.012) => { c = Math.min(c, w / 3, h / 3, d / 3); return loft(parent, [[w - 2 * c, d - 2 * c, 0, c], [w, d, c, c], [w, d, h - c, c], [w - 2 * c, d - 2 * c, h, c]], mat, x, y, z, { round: 2 }); };
const cushion = (parent, w, h, d, mat, x, y, z, opt) => loft(parent, [[w * 0.86, d * 0.84, 0, h * 0.5], [w, d, h * 0.3, h * 0.4], [w, d, h * 0.62, h * 0.4], [w * 0.9, d * 0.88, h * 0.92, h * 0.6], [w * 0.5, d * 0.5, h * 1.06, h]], mat, x, y, z, opt);
/* pts = [[x, y], …], looked at from the front; the middle of the thickness is at z. c = how much the edge is cut off. */
function cut(parent, pts, thick, mat, x, y, z, c = 0, holes = []) {
  const line = q => q.map(([a, b]) => new THREE.Vector2(a, b)), shape = new THREE.Shape(line(pts)); for (const h of holes) shape.holes.push(new THREE.Path(line(h)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thick - 2 * c, bevelEnabled: c > 0, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: 1, curveSegments: 1 }); geo.translate(0, 0, c - thick / 2);
  return mesh(parent, faceUV(geo, mat), mat, x, y, z);
}
/* Outline of a box with round corners, standing on y = 0. top / low = radius of the upper and lower corners */
function outline(w, h, top, low = 0, n = 3) {
  const p = [], arc = (cx, cy, r, a0) => { if (!r) return p.push([cx, cy]); for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  arc(w / 2 - top, h - top, top, 0); arc(-w / 2 + top, h - top, top, 1); arc(-w / 2 + low, low, low, 2); arc(w / 2 - low, low, low, 3); return p;
}
function tube(parent, r, mat, points, sides = 6, smooth = 3) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const m = mesh(parent, faceUV(new THREE.TubeGeometry(path, (points.length - 1) * smooth, r, sides), mat), mat, 0, 0, 0);
  for (const end of [0, -1]) ball(parent, r * 1.02, mat, ...points.at(end), sides); return m;
}
/* A leaf: narrow at both ends, folded in the middle, falling outwards (+z) */
function leaf(parent, length, width, fall, mat, ry) {
  const v = [], n = 6, row = k => { const a = fall * k * k, w = width * Math.sin(Math.PI * (0.12 + k * 0.88)) ** 0.7 / 2, y = length * k * (1 - fall * 0.28 * k), z = 0.03 + length * a * 0.62; return [[-w, y + w * 0.35, z], [0, y, z + w * 0.25], [w, y + w * 0.35, z]]; };
  for (let i = 0; i < n; i++) { const a = row(i / n), b = row((i + 1) / n); for (const q of [0, 1]) v.push(...a[q], ...a[q + 1], ...b[q + 1], ...a[q], ...b[q + 1], ...b[q]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = mesh(parent, faceUV(geo, mat), mat, 0, 0, 0); m.rotation.y = ry; return m;
}
/* Picture frame: four sloping pieces that meet in the corners. w, h = the picture, t = width of the wood */
function moulding(parent, w, h, t, mat, x, y, z, deep = 0.045) {
  const W1 = w + 2 * t, H1 = h + 2 * t, r = 0;
  return loft(parent, [[W1, H1, 0, r], [W1, H1, deep * 0.55, r], [W1 - t * 0.35, H1 - t * 0.35, deep, r], [W1 - t * 0.9, H1 - t * 0.9, deep, r], [w + t * 0.5, h + t * 0.5, deep * 0.5, r], [w, h, deep * 0.5, r], [w, h, 0, r]], mat, x, y + h / 2, z, { round: 2, lie: true, caps: false });
}
/* Head of a screw or a bolt that points up */
const screwHead = (p, x, y, z) => lathe(p, [[0.01, 0], [0.01, 0.002], [0.006, 0.004]], MAT.black, x, y, z, 6);
/* Cloth that hangs in folds: a thin sheet, bent like a zigzag. rows = [[height, from x, to x, depth of the folds], …] from the bottom up
   bend(k, row) = how much lower or higher the cloth is at k (0 = one side, 1 = the other): a torn edge, a missing ring. */
function drape(parent, rows, folds, mat, x, y, z, bend = () => 0) {
  const n = folds * 2, front = (h, a, b, deep) => Array.from({ length: n + 1 }, (_, i) => [a + (b - a) * i / n, h, i % 2 ? deep : 0]);
  const m = skin(parent, rows.map((r, k) => { const f = front(...r).map(([a, b, c], i) => [a, b + bend(i / n, k), c]); return [...f, ...f.map(([a, b, c]) => [a, b, c - 0.01]).reverse()].reverse(); }), mat, x, y, z);
  const p = m.geometry.attributes.position, uv = m.geometry.attributes.uv, tile = mat.userData.tile; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 1.3 / tile, p.getY(i) / tile);      // the pattern runs across the cloth, not into every fold
  return m;
}
