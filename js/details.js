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
/* Cable along a wall or ceiling: from corner to corner, with a clamp every 'every' metres. Between two clamps it hangs down a little. */
function wire(parent, corners, { r = 0.007, mat = MAT.black, every = 0.45, sag = 0.012 } = {}) {
  const pts = [corners[0]], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  for (let c = 1; c < corners.length; c++) {
    const a = corners[c - 1], b = corners[c], len = Math.hypot(...a.map((v, i) => b[i] - v)), n = Math.max(1, Math.round(len / every)), flat = Math.abs(a[1] - b[1]) < 0.05, soft = 0.03 / len;
    if (c > 1) pts.push(mix(a, b, soft));
    for (let i = 0; i < n; i++) { const m = mix(a, b, (i + 0.5) / n); if (flat) m[1] -= sag * (0.6 + (i * 5 % 3) * 0.3); pts.push(m); if (i + 1 < n) { const q = mix(a, b, (i + 1) / n); pts.push(q); box(parent, r * 2 + 0.01, r * 2 + 0.008, r * 2 + 0.01, MAT.dark, q[0], q[1] - r - 0.004, q[2]); } }
    if (c + 1 < corners.length) pts.push(mix(a, b, 1 - soft)); else pts.push(b);
  }
  return tube(parent, r, mat, pts, 5, 2);
}
/* A cable that lies or hangs loose: only the points it goes through */
const flex = (parent, mat, points, r = 0.0065) => tube(parent, r, mat, points, 5, 3);
/* Junction box on a wall, with a lid and two screws */
function junction(g, x, y, z, ry, w = 0.09) { const b = group(g, x, y, z, ry); chunk(b, w, w, 0.034, MAT.bone, 0, 0, 0.017, 0.006); for (const s of [-1, 1]) knobAt(b, 0.005, 0.003, MAT.black, s * w * 0.32, w / 2 + s * w * 0.32, 0.035, 6); }
/* Strip under the ceiling, all around the room. */
function cornice(g, x0, z0, x1, z1, mat, s = 0.09) { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const z of [z0 + s / 2, z1 - s / 2]) box(g, w, s, s, mat, cx, H - s, z); for (const x of [x0 + s / 2, x1 - s / 2]) box(g, s, s, d, mat, x, H - s, cz); }
function cobweb(g, x, y, z, ry, size = 0.4) { const geo = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 3; i++) { const a = i / 3 * size, b = (i + 0.35) / 3 * size + 0.04; p.push(a, 0, 0, b, 0, 0, 0, -a, 0, b, 0, 0, 0, -b, 0, 0, -a, 0); } geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals(); geo.setAttribute('uv', new THREE.Float32BufferAttribute(p.filter((_, i) => i % 3 < 2), 2)); const m = mesh(g, geo, MAT.web, x, y, z); m.rotation.y = ry; m.castShadow = false; m.raycast = () => {}; }
/* Socket: plate, round hollow, two holes. plug = with a plug in it (the cable starts 5 cm in front of the wall, 4.5 cm above y) */
function socket(g, x, y, z, ry, plug = true) { const s = group(g, x, y, z, ry); chunk(s, 0.09, 0.09, 0.014, MAT.white, 0, 0, 0, 0.004); lathe(s, [[0.034, 0], [0.034, 0.004], [0.029, 0.004], [0.027, 0]], MAT.bone, 0, 0.045, 0.006, 10, { lie: true }); if (plug) lathe(s, [[0.024, 0], [0.026, 0.008], [0.02, 0.026], [0.011, 0.034], [0.008, 0.046]], MAT.black, 0, 0.045, 0.006, 8, { lie: true }); else for (const k of [-1, 1]) box(s, 0.008, 0.008, 0.003, MAT.black, k * 0.012, 0.041, 0.009); }
/* Torn wallpaper / plaster: a crooked patch and a hanging strip. With MAT.brick it is a hole down to the bricks. */
function tear(g, x, y, z, ry, w, h, mat) { const s = group(g, x, y, z, ry), shape = new THREE.Shape(); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, q = i % 2 ? 0.45 + rnd() * 0.3 : 0.75 + rnd() * 0.35; shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w / 2 * q, Math.sin(a) * h / 2 * q); } const m = mesh(s, new THREE.ShapeGeometry(shape), mat, 0, 0, 0.004); m.castShadow = false; }
/* Plaster fallen off down to the bricks: a broken edge first, then the hole. */
function brickHole(g, x, y, z, ry, w, h) {
  const s = group(g, x, y, z, ry), ring = Array.from({ length: 19 }, (_, i) => { const a = i / 19 * 6.283, q = 0.78 + rnd() * 0.24; return [Math.cos(a) * q, Math.sin(a) * q * (Math.sin(a) < 0 ? 1.1 : 0.9)]; });
  for (const [k, mat, at, dx, dy] of [[1.07, MAT.plaster, 0.003, 0.012, -0.012], [1, MAT.dark, 0.005, 0, 0.016], [1, MAT.brick, 0.007, 0, 0]]) { const shape = new THREE.Shape(); ring.forEach(([a, b], i) => shape[i ? 'lineTo' : 'moveTo'](a * w / 2 * (k + (i * 7 % 5) * dx), b * h / 2 * (k + (i * 3 % 4) * dx))); const m = mesh(s, new THREE.ShapeGeometry(shape), mat, 0, dy, at); m.castShadow = false; }
}
function photoFrame(g, x, y, z, ry, w, h, draw) { const f = group(g, x, y, z, ry); moulding(f, w, h, 0.028, MAT.wood, 0, 0.025, -0.008, 0.03); picture(f, w, h, makeTexture(96, Math.round(96 * h / w), draw, w * PAINTED, h * PAINTED), 0, h / 2 + 0.025, 0.012); return f; }
const family = names => (c, w, h) => { fill(c, w, h, '#8f825f'); fill(c, w, h * 0.7, '#a89a72'); names.forEach((n, i) => { const x = w * (i + 1) / (names.length + 1); c.fillStyle = '#1c1712'; c.beginPath(); c.ellipse(x, h, w * 0.14, h * 0.45, 0, 0, 7); c.fill(); icon(c, n, x, h * 0.42, w * 0.32, '#1c1712'); }); stains(c, w, h, 3); };
function wheel(g, x, y, z) {
  mesh(g, new THREE.TorusGeometry(0.31, 0.018, 4, 16), MAT.soot, x, y, z); mesh(g, new THREE.TorusGeometry(0.287, 0.008, 4, 16), MAT.chrome, x, y, z); knobAt(g, 0.022, 0.08, MAT.chrome, x, y, z, 6);
  for (let i = 0; i < 6; i++) box(g, 0.57, 0.005, 0.005, MAT.chrome, x, y - 0.0025, z + (i % 2 ? 0.012 : -0.012)).rotation.z = i * Math.PI / 6;
}
/* An old bicycle with mudguards. It leans: the left handle and nothing else touches the wall, so it does not stand by itself.
   Local x = forward, z = away from the wall. */
function buildBicycle(parent, x, z) {
  // It leans on the wall with the luggage rack and one handle. For that the wheel is turned to the wall and the back stands a little closer than the front.
  const b = group(parent, x, 0, z, FACE.west - 0.21), rear = [-0.47, 0.33], pedal = [-0.05, 0.3], front = [0.53, 0.33]; b.rotation.order = 'YXZ'; b.rotation.x = -0.2;
  // Everything that turns with the handlebar is in "steer". It turns around the head tube, from (0.375, 0.65) up to (0.32, 0.84).
  const head = group(b, 0.375, 0.65, 0), steer = group(head, -0.375, -0.65, 0); head.quaternion.setFromAxisAngle(new THREE.Vector3(-0.055, 0.19, 0).normalize(), 0.42);
  const pipe = (r, p, q, mat = MAT.green, to = b) => rod(to, r, mat, p, q, 6), at = ([px, py], side) => [px, py, side];
  wheel(b, ...rear, 0); wheel(steer, ...front, 0);
  // Frame: saddle tube, two long tubes, the short head tube, and forks around both wheels
  pipe(0.016, at(pedal, 0), [-0.2, 0.76, 0]); pipe(0.015, [-0.185, 0.71, 0], [0.33, 0.78, 0]); pipe(0.018, at(pedal, 0), [0.365, 0.68, 0]); pipe(0.022, [0.375, 0.65, 0], [0.32, 0.84, 0]);
  for (const s of [-1, 1]) { pipe(0.009, at(rear, s * 0.045), at(pedal, s * 0.03)); pipe(0.008, at(rear, s * 0.045), [-0.18, 0.69, s * 0.018]); tube(steer, 0.011, MAT.green, [at(front, s * 0.045), [0.42, 0.55, s * 0.045], [0.375, 0.66, s * 0.03]], 5, 2); }
  for (const [to, [cx, cy], from, long] of [[b, rear, 0.35, 2.75], [steer, front, 0.75, 1.9]]) { const guard = mesh(to, new THREE.TorusGeometry(0.345, 0.028, 4, 9, long), MAT.green, cx, cy, 0); guard.rotation.z = from; }
  // Saddle on a post, luggage rack
  pipe(0.011, [-0.2, 0.75, 0], [-0.215, 0.84, 0], MAT.chrome); loft(b, [[0.2, 0.1, 0, 0.04], [0.27, 0.16, 0.02, 0.05, -0.01], [0.27, 0.15, 0.045, 0.05, -0.01], [0.2, 0.08, 0.06, 0.04, -0.01]], MAT.black, -0.22, 0.84, 0); chunk(b, 0.12, 0.035, 0.05, MAT.black, -0.07, 0.852, 0, 0.012); for (const s of [-1, 1]) cyl(b, 0.014, 0.014, 0.04, MAT.chrome, -0.29, 0.805, s * 0.045, 6);
  for (const s of [-0.05, 0, 0.05]) pipe(0.006, [-0.78, 0.71, s], [-0.24, 0.71, s], MAT.chrome); for (const q of [-0.76, -0.5, -0.27]) pipe(0.006, [q, 0.71, -0.05], [q, 0.71, 0.05], MAT.chrome); for (const s of [-1, 1]) pipe(0.006, at(rear, s * 0.05), [-0.68, 0.71, s * 0.05], MAT.chrome);
  // Chain wheel, guard over the chain, pedals
  lathe(b, [[0.085, 0], [0.085, 0.006], [0.03, 0.01]], MAT.chrome, ...pedal, 0.034, 12, { lie: true }); cut(b, [[-0.52, 0.29], [-0.5, 0.375], [-0.1, 0.405], [0.02, 0.38], [0.06, 0.31], [0.03, 0.31], [0, 0.35], [-0.1, 0.375], [-0.46, 0.345], [-0.47, 0.29]], 0.008, MAT.green, 0, 0, 0.055);
  pipe(0.01, at(pedal, -0.06), at(pedal, 0.07), MAT.chrome); for (const [s, a, c] of [[1, 0.09, -0.14], [-1, -0.09, 0.14]]) { const px = pedal[0] + a, py = pedal[1] + c; pipe(0.009, at(pedal, s * 0.068), [px, py, s * 0.068], MAT.chrome); chunk(b, 0.09, 0.022, 0.07, MAT.black, px, py - 0.011, s * 0.108, 0.005); }
  // Handlebar bent backwards, grips, bell, lamp
  pipe(0.012, [0.32, 0.83, 0], [0.305, 0.93, 0], MAT.chrome, steer); tube(steer, 0.011, MAT.chrome, [[0.13, 0.93, -0.25], [0.26, 0.96, -0.23], [0.32, 0.94, -0.09], [0.32, 0.94, 0.09], [0.26, 0.96, 0.23], [0.13, 0.93, 0.25]], 5, 2);
  for (const s of [-1, 1]) { pipe(0.018, [0.1, 0.925, s * 0.25], [0.21, 0.95, s * 0.243], MAT.black, steer); pipe(0.005, [0.29, 0.93, s * 0.2], [0.17, 0.905, s * 0.24], MAT.chrome, steer); } lathe(steer, [[0.026, 0], [0.026, 0.012], [0.012, 0.026]], MAT.chrome, 0.3, 0.955, 0.14, 7);
  const lamp = lathe(steer, [[0.02, 0], [0.045, 0.035], [0.048, 0.06], [0.04, 0.06], [0.02, 0.045]], MAT.chrome, 0.35, 0.8, 0, 8); lamp.rotation.z = -Math.PI / 2; pipe(0.009, [0.33, 0.8, 0], [0.37, 0.8, 0], MAT.black, steer);
  return b;
}
/* ---------- what the lift technician left on the landing ---------- */
function buildRopeDrum(p) {
  for (const y of [0, 0.36]) lathe(p, [[0.21, 0], [0.215, 0.006], [0.215, 0.026], [0.205, 0.032]], MAT.lightwood, 0, y, 0, 12); cyl(p, 0.035, 0.035, 0.004, MAT.black, 0, 0.3915, 0, 8); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; screwHead(p, Math.cos(a) * 0.13, 0.392, Math.sin(a) * 0.13); }
  const rope = []; for (let i = 0; i < 9; i++) rope.push([0.15 - (i % 2) * 0.004, 0.034 + i * 0.036], [0.166 - (i % 3) * 0.004, 0.052 + i * 0.036]); rope.push([0.15, 0.358]); lathe(p, rope, MAT.metal, 0, 0, 0, 12);      // the turns of the rope
  tube(p, 0.013, MAT.metal, [[0.12, 0.22, 0.12], [0.2, 0.2, 0.13], [0.27, 0.1, 0.1], [0.3, 0.02, 0.02], [0.36, 0.014, -0.06]], 5, 3); for (const [a, b] of [[0.02, 0.02], [-0.02, 0.035], [0.035, -0.004], [0, 0.05]]) rod(p, 0.0035, MAT.chrome, [0.36, 0.014, -0.06], [0.42 + b * 0.4, 0.012 + b, -0.1 + a], 4);      // torn, not cut
}
function buildToolbox(p) {
  chunk(p, 0.44, 0.15, 0.2, MAT.ink, 0, 0, 0, 0.01); prism(p, [[-0.102, 0], [0.102, 0], [0.102, 0.02], [0.05, 0.07], [-0.05, 0.07], [-0.102, 0.02]], 0.446, MAT.ink, 0, 0.152, 0); for (const s of [-1, 1]) { chunk(p, 0.034, 0.05, 0.012, MAT.chrome, s * 0.13, 0.125, 0.104, 0.003); box(p, 0.02, 0.03, 0.014, MAT.black, s * 0.07, 0.22, 0); }
  tube(p, 0.008, MAT.black, [[-0.07, 0.235, 0], [-0.065, 0.268, 0], [0.065, 0.268, 0], [0.07, 0.235, 0]], 5, 2);
  const wrench = group(p, 0.06, 0.012, 0.19, 0.5); cut(wrench, [[-0.12, -0.012], [0.09, -0.01], [0.115, -0.026], [0.15, -0.022], [0.128, -0.006], [0.128, 0.006], [0.15, 0.022], [0.115, 0.026], [0.09, 0.01], [-0.12, 0.012], [-0.135, 0]], 0.01, MAT.chrome, 0, 0, 0, 0.002).rotation.x = -Math.PI / 2;
}
/* Cast-iron wheel with a groove for the rope. p stands at the foot of the wall: the wheel leans, its lower edge on the floor and its upper edge on the wall. */
function buildPulley(p) {
  const lean = 0.27, R = 0.26, half = 0.03, w = group(p, 0, R * Math.cos(lean) + half * Math.sin(lean) - 0.0045, R * Math.sin(lean) + half * Math.cos(lean)); w.rotation.x = -lean;
  lathe(w, [[0.215, -0.03], [0.26, -0.03], [0.26, -0.018], [0.235, 0], [0.26, 0.018], [0.26, 0.03], [0.215, 0.03], [0.215, -0.03]], MAT.metal, 0, 0, 0, 16, { lie: true, caps: false }); lathe(w, [[0.05, -0.036], [0.055, -0.03], [0.055, 0.03], [0.05, 0.036], [0.026, 0.036], [0.026, 0.02]], MAT.metal, 0, 0, 0, 10, { lie: true }); cyl(w, 0.022, 0.022, 0.006, MAT.black, 0, -0.003, 0.024, 8).rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3; rod(w, 0.017, MAT.metal, [Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0], [Math.cos(a) * 0.225, Math.sin(a) * 0.225, 0], 5); }
}
/* What people drop while they wait for a lift that does not come: cigarette ends, a packet, caps, paper balls, an empty bottle */
function buildTrash(g) {
  const butt = (x, z, turn, bent) => { const b = group(g, x, 0.01, z, turn); b.scale.setScalar(1.6); const lie = (r, long, mat, at) => { const m = cyl(b, r, r, long, mat, 0, 0, 0, 6); m.rotation.z = Math.PI / 2; m.position.set(at, 0, 0); return m; }; lie(0.006, 0.022, MAT.gilt, 0); const p = lie(0.0056, bent ? 0.014 : 0.024, MAT.white, bent ? 0.018 : 0.023); if (bent) { p.rotation.y = 0.5; p.position.z = -0.003; } lie(0.005, 0.006, MAT.soot, bent ? 0.027 : 0.038).position.z = bent ? -0.008 : 0; };
  for (const [x, z, a, b] of [[10.24, 2.27, 0.4, 0], [10.33, 2.16, 2.2, 1], [10.13, 2.2, 4, 1], [10.4, 2.33, 1.2, 0], [10.84, -2.16, 0.9, 0], [10.93, -2.27, 3.1, 1], [10.76, -2.3, 5.2, 0], [11.02, -2.1, 1.9, 1], [9.22, -2.2, 0.2, 0], [9.32, -2.3, 2.7, 1], [11.45, 2.2, 5.6, 1], [8.16, 0.35, 1, 0]]) { butt(x, z, a, b); }
  const ball = (x, z, r, mat) => { const geo = new THREE.IcosahedronGeometry(r, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.78 + 0.32 * Math.abs(Math.sin(p.getX(i) * 910 + p.getY(i) * 570 + p.getZ(i) * 730)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k); } mesh(g, faceUV(geo, mat), mat, x, r * 0.72, z).rotation.y = x * 7; };
  ball(9.05, 2.3, 0.06, MAT.paper); ball(11.2, -2.27, 0.05, MAT.white); ball(8.3, 2.33, 0.065, MAT.paper); ball(12.1, -2.2, 0.055, MAT.paper);
  const packet = group(g, 11.02, 0.016, -2.02, 0.7); packet.scale.setScalar(1.35); loft(packet, [[0.054, 0.08, 0, 0.003], [0.058, 0.086, 0.008, 0.003], [0.05, 0.08, 0.017, 0.003]], MAT.red, 0, -0.01, 0, { round: 2 }); box(packet, 0.05, 0.002, 0.026, MAT.white, 0, 0.007, 0.024); 
  for (const [x, z] of [[8.92, 2.2], [10.5, 2.1], [9.4, -2.14]]) lathe(g, [[0.016, 0], [0.013, 0.006], [0.004, 0.007]], x > 10 ? MAT.brass : MAT.red, x, 0.001, z, 8);
  const empty = group(g, 8.72, 0.036, 2.3, 0.5); empty.rotation.z = Math.PI / 2; bottle(empty, 0, 0, 0, MAT.green, 1.05);
  // A trodden tin can, and a page of a newspaper that somebody walked over
  const can = group(g, 9.28, 0.034, -2.08, 0.9); can.rotation.z = Math.PI / 2; can.scale.set(0.8, 1, 1.1); lathe(can, [[0.03, 0], [0.036, 0.004], [0.034, 0.03], [0.026, 0.06], [0.034, 0.088], [0.036, 0.112], [0.03, 0.116]], MAT.red, 0, 0, 0, 9); for (const y of [-0.001, 0.115]) lathe(can, [[0.031, 0], [0.031, 0.002]], MAT.chrome, 0, y, 0, 9);
  const news = makeTexture(280, 200, (c, w, h) => { fill(c, w, h, '#a39a7e'); c.fillStyle = 'rgba(30,24,16,.7)'; c.fillRect(14, 14, 170, 16); for (let i = 0; i < 15; i++) for (const x of [14, 102, 190]) if (x > 100 || i > 7) c.fillRect(x, 42 + i * 10, 60 + (i * 29 % 17), 4); c.fillStyle = '#4a4436'; c.fillRect(14, 42, 76, 72); stains(c, w, h, 6, '30,20,8', 0.4); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(w, h); c.lineTo(w - 90, h); c.lineTo(w - 62, h - 26); c.lineTo(w - 48, h - 20); c.lineTo(w - 18, h - 62); c.lineTo(w, h - 70); c.fill(); c.globalCompositeOperation = 'source-over'; }, 0.42 * DETAIL, 0.3 * DETAIL);
  const page = picture(g, 0.42, 0.3, news, 8.95, 0.004, 0.75, { alphaTest: 0.5 }); page.rotation.set(-Math.PI / 2, 0, 0.6);
}
/* A drawing on the wall. He has a cage for a head and arms that are too long; the three beside him are small. */
function drawCageMan(c, w) {
  const line = (points, wide = 7) => { c.lineWidth = wide; c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
  c.strokeStyle = c.fillStyle = '#1c1613'; c.lineCap = c.lineJoin = 'round';
  c.lineWidth = 6; c.beginPath(); c.arc(70, 52, 32, Math.PI, 0); c.lineTo(103, 98); c.lineTo(38, 98); c.closePath(); c.stroke(); for (const x of [54, 70, 87]) line([[x, 26], [x + 1, 98]], 4); line([[70, 20], [70, 8]], 5);
  c.beginPath(); c.moveTo(48, 104); c.lineTo(94, 103); c.lineTo(108, 215); c.lineTo(34, 218); c.closePath(); c.fill(); line([[50, 112], [24, 170], [20, 246], [12, 262]]); line([[20, 246], [26, 264]], 5); line([[92, 112], [116, 172], [120, 248], [112, 266]]); line([[120, 248], [128, 264]], 5); line([[56, 216], [54, 300], [42, 304]], 8); line([[84, 216], [88, 300], [100, 304]], 8);
  for (const [x, top] of [[142, 222], [166, 208], [191, 228]]) { c.beginPath(); c.arc(x, top, 8, 0, 7); c.fill(); line([[x, top + 8], [x, 276]], 6); line([[x - 11, top + 34], [x, top + 16], [x + 11, top + 34]], 4); line([[x - 8, 302], [x, 276], [x + 8, 302]], 5); }
  c.fillStyle = '#7d1610'; for (const x of [62, 78]) { c.beginPath(); c.arc(x, 62, 5, 0, 7); c.fill(); }
}
function bottle(g, x, y, z, mat, k = 1) { lathe(g, [[0.031, 0], [0.035, 0.006], [0.035, 0.14], [0.03, 0.16], [0.014, 0.19], [0.012, 0.232], [0.016, 0.234], [0.016, 0.25]].map(([r, h]) => [r * k, h * k]), mat, x, y, z, 8); }
/* What the wardrobe and the locker share: a hollow body and two doors with real gaps to look out through, from y = 1.2 to 1.8.
   front = where the doors are, tilt = how much the slats lean. */
function closet(parent, id, roomId, x, z, ry, w, h, d, mat, tilt) {
  const c = group(parent, x, 0, z, ry), f = d / 2, y0 = 0.1, y1 = h - 0.02, a = 1.2, b = 1.8, leaf = w / 2 - 0.02, post = 0.055; interactive(id, roomId, c);
  box(c, w, h, 0.03, mat, 0, 0, -f); for (const s of [-1, 1]) box(c, 0.03, h, d, mat, s * w / 2, 0, 0); box(c, w, 0.03, d, mat, 0, h - 0.03, 0); box(c, w, 0.08, d, mat, 0, 0, 0);
  for (const s of [-1, 1]) {
    const cx = s * w / 4; box(c, leaf, a - y0, 0.03, mat, cx, y0, f); box(c, leaf, y1 - b, 0.03, mat, cx, b, f); for (const e of [-1, 1]) box(c, post, b - a, 0.03, mat, cx + e * (leaf - post) / 2, a, f);
    for (let y = a + 0.045; y < b - 0.02; y += 0.085) box(c, leaf - post * 1.4, 0.012, 0.036, mat, cx, y, f).rotation.x = tilt;
  }
  box(c, w, h, d, MAT.hidden, 0, 0, 0); return c;
}
/* Old wooden wardrobe: feet, plinth, turned columns, raised panels, a cornice with a carved crest. */
function buildWardrobe(parent, roomId, x, z) {
  const w = 0.92, h = 1.94, d = 0.54, f = d / 2, mat = MAT.woodUp, c = closet(parent, 'wardrobe', roomId, x, z, 0, w, h, d, mat, 0.5);
  loft(c, [[w + 0.05, d + 0.05, 0, 0.01], [w + 0.05, d + 0.05, 0.07, 0.01], [w + 0.02, d + 0.02, 0.095, 0.01]], MAT.wood, 0, 0, 0, { round: 2 });
  loft(c, [[w, d, 0, 0.004], [w + 0.03, d + 0.03, 0.015, 0.004], [w + 0.03, d + 0.03, 0.03, 0.004], [w + 0.1, d + 0.08, 0.075, 0.004], [w + 0.1, d + 0.08, 0.1, 0.004]], MAT.wood, 0, h, 0, { round: 2 });
  const crest = [[-0.4, 0], [0.4, 0], [0.4, 0.035], [0.3, 0.05], [0.24, 0.03], [0.16, 0.065], [0.07, 0.115], [-0.07, 0.115], [-0.16, 0.065], [-0.24, 0.03], [-0.3, 0.05], [-0.4, 0.035]]; cut(c, crest, 0.03, MAT.wood, 0, h + 0.1, f + 0.015, 0.006); lathe(c, [[0.036, 0], [0.036, 0.006], [0.022, 0.014], [0.012, 0.018]], MAT.wood, 0, h + 0.158, f + 0.03, 8, { lie: true });
  for (const s of [-1, 1]) {
    lathe(c, [[0.03, 0.095], [0.03, 0.15], [0.018, 0.17], [0.022, 0.2], [0.02, 0.9], [0.028, 0.93], [0.028, 0.96], [0.02, 0.99], [0.018, 1.72], [0.028, 1.75], [0.03, 1.79], [0.03, h]], MAT.wood, s * (w / 2 - 0.002), 0, f + 0.012, 8);      // column on the corner
    const cx = s * w / 4; loft(group(c, cx, 0.62, f + 0.014), [[0.33, 0.84, 0, 0.01], [0.33, 0.84, 0.008, 0.01], [0.29, 0.8, 0.012, 0.01], [0.27, 0.78, 0.004, 0.01], [0.25, 0.76, 0.004, 0.01], [0.2, 0.71, 0.016, 0.01]], mat, 0, 0, 0, { round: 2, lie: true });      // frame, groove, raised middle
    border(c, 0.36, 0.64, 0.022, MAT.wood, cx, 1.18, f + 0.02, 0.014);
    lathe(c, [[0.018, 0], [0.018, 0.004], [0.007, 0.008], [0.008, 0.02], [0.019, 0.028], [0.016, 0.038], [0.006, 0.042]], MAT.brass, s * 0.055, 1.1, f + 0.015, 8, { lie: true });
  }
  box(c, 0.022, h - 0.12, 0.012, MAT.wood, 0.004, 0.1, f + 0.02); cut(c, outline(0.024, 0.05, 0.012, 0.008, 1), 0.004, MAT.brass, 0.055, 1.01, f + 0.017); box(c, 0.005, 0.014, 0.004, MAT.black, 0.055, 1.022, f + 0.0185);
  return c;
}
/* Steel locker: sloping top, pressed panels, louvres, hinges, and a hasp with a big padlock that somebody left open. */
function buildLocker(parent, roomId, x, z, ry) {
  const w = 0.8, h = 1.88, d = 0.5, f = d / 2, mat = MAT.locker, c = closet(parent, 'locker', roomId, x, z, ry, w, h, d, mat, 0.35);
  prism(c, [[-f - 0.02, 0], [f + 0.03, 0], [f + 0.03, 0.03], [-f - 0.02, 0.11]], w + 0.05, mat, 0, h, 0);
  box(c, w - 0.04, 0.07, 0.012, MAT.black, 0, 0.012, f + 0.004);                                     // dark gap under the doors
  for (const s of [-1, 1]) {
    const cx = s * w / 4; for (const [y, tall] of [[0.52, 0.4], [1, 0]]) if (tall) loft(group(c, cx, y + tall / 2, f + 0.014), [[0.3, tall, 0, 0.02], [0.27, tall - 0.03, 0.012, 0.02]], mat, 0, 0, 0, { round: 2, lie: true });      // pressed panel
    for (let i = 0; i < 3; i++) { const y = 0.2 + i * 0.078; prism(c, [[0, 0], [0.02, 0.004], [0.02, 0.012], [0, 0.034]], 0.22, mat, cx, y, f + 0.014); box(c, 0.21, 0.006, 0.004, MAT.black, cx, y - 0.005, f + 0.015); }      // louvres
    border(c, 0.36, 0.64, 0.018, mat, cx, 1.18, f + 0.018, 0.012);
    for (const y of [0.24, 1, 1.66]) { cyl(c, 0.011, 0.011, 0.1, MAT.chrome, s * (w / 2 + 0.003), y, f + 0.02, 5); }
  }
  // Card holder, handle, hasp and padlock
  box(c, 0.12, 0.062, 0.004, MAT.black, -0.2, 1.05, f + 0.017); box(c, 0.105, 0.046, 0.004, MAT.paper, -0.2, 1.058, f + 0.02);
  chunk(c, 0.045, 0.15, 0.008, MAT.black, 0.085, 0.86, f + 0.019, 0.003); tube(c, 0.009, MAT.chrome, [[0.085, 0.885, f + 0.02], [0.085, 0.9, f + 0.05], [0.085, 0.97, f + 0.05], [0.085, 0.985, f + 0.02]], 4, 1);
  for (const k of [-0.1, 0.07]) chunk(c, 0.055, 0.07, 0.008, MAT.chrome, k, 1.065, f + 0.02, 0.003); chunk(c, 0.17, 0.04, 0.008, MAT.chrome, -0.02, 1.08, f + 0.03, 0.003); for (const bx of [-0.115, 0.085]) box(c, 0.01, 0.01, 0.004, MAT.black, bx, 1.094, f + 0.026);
  tube(c, 0.006, MAT.chrome, [[0.045, 1.115, f + 0.03], [0.045, 1.115, f + 0.055], [0.045, 1.085, f + 0.055], [0.045, 1.085, f + 0.03]], 4, 1);      // the staple the lock hangs on
  const lock = group(c, 0.045, 0.965, f + 0.05); lock.rotation.z = -0.16; loft(lock, [[0.09, 0.034, 0, 0.012], [0.1, 0.042, 0.012, 0.014], [0.1, 0.042, 0.066, 0.014], [0.086, 0.034, 0.078, 0.012]], MAT.brass, 0.012, 0, 0, { round: 2 }); knobAt(lock, 0.009, 0.004, MAT.black, 0.012, 0.03, 0.022, 6); box(lock, 0.005, 0.016, 0.004, MAT.black, 0.012, 0.01, 0.022);
  tube(lock, 0.0085, MAT.chrome, [[0.042, 0.07, 0], [0.042, 0.135, 0], [0.012, 0.165, 0], [-0.02, 0.135, 0], [-0.02, 0.105, 0]], 5, 1);                // open: one leg is out of the body
  return c;
}
/* One piece of cloth over a table: a flat top and four sides that hang from its edge, so the squares run on without a seam.
   The front hangs unevenly: high in the middle, that is what you look out under when you hide. y = the top of the table. */
function tableCloth(parent, x, y, z, w, d, mat) {
  const pos = [], uv = [], s = mat.userData.tile, FRONT = [0.27, 0.24, 0.18, 0.14, 0.15, 0.22, 0.28], BACK = 0.2, ROWS = 3;
  const quad = (a, b, c, e) => { for (const q of [a, b, c, a, c, e]) { pos.push(...q.p); uv.push(q.u / s, q.v / s); } };
  const low = t => { const k = t * (FRONT.length - 1), i = Math.min(FRONT.length - 2, Math.floor(k)); return FRONT[i] + (FRONT[i + 1] - FRONT[i]) * (k - i); };
  const at = (u, v, dy = 0) => ({ p: [u, dy, v], u: x + u, v: z + v }), W2 = w / 2, D2 = d / 2;
  quad(at(-W2, -D2), at(-W2, D2), at(W2, D2), at(W2, -D2));
  // [length along x, along z, direction outwards x, z, how far it hangs at t, number of folds]
  for (const [ax, az, nx, nz, drop, n] of [[1, 0, 0, 1, low, 24], [1, 0, 0, -1, () => BACK, 24], [0, 1, 1, 0, t => BACK + (low(1) - BACK) * t, 14], [0, 1, -1, 0, t => BACK + (low(0) - BACK) * t, 14]]) {
    const point = (i, r) => {
      const t = i / n, down = drop(t) * r / ROWS, corner = i === 0 ? -1 : i === n ? 1 : 0, out = r / ROWS * (corner ? 0.03 : 0.018 + 0.012 * Math.sin(i * 1.9));      // folds; at a corner both sides meet in the same point
      const a = (t - 0.5) * (ax ? w : d), e = ax ? D2 : W2;
      return { p: [ax ? a + corner * out : nx * (e + out), -down, az ? a + corner * out : nz * (e + out)], u: x + (ax ? a : nx * (e + down)), v: z + (az ? a : nz * (e + down)) };
    };
    for (let i = 0; i < n; i++) for (let r = 0; r < ROWS; r++) { const q = [point(i, r), point(i, r + 1), point(i + 1, r + 1), point(i + 1, r)]; quad(...(nx + nz * 1 > 0 === !!ax ? q : q.reverse())); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  const m = mesh(parent, geo, mat, x, y, z); m.raycast = () => {}; return m;
}
function birdcage(parent, x, y, z) {
  const cage = group(parent, x, y, z);
  for (const [cy, r] of [[0, 0.155], [0.2, 0.155], [0.31, 0.1]]) mesh(cage, new THREE.TorusGeometry(r, 0.008, 4, 12), MAT.brass, 0, cy, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, cx = Math.cos(a) * 0.155, cz = Math.sin(a) * 0.155; cyl(cage, 0.005, 0.005, 0.2, MAT.brass, cx, 0, cz, 4); cyl(cage, 0.005, 0.005, 0.2, MAT.brass, cx * 0.62, 0.18, cz * 0.62, 4).rotation.set(-cz * 5.2, 0, cx * 5.2); }
  cyl(cage, 0.16, 0.16, 0.02, MAT.brass, 0, -0.02, 0, 12); cyl(cage, 0.02, 0.1, 0.06, MAT.brass, 0, 0.31, 0, 10); cyl(cage, 0.02, 0.02, 0.05, MAT.brass, 0, 0.37, 0, 6); return cage;
}

function detailLiving() {
  const g = W.living, R = 'room-living';
  cornice(g, -3, -2.5, 3, 2.5, MAT.plaster); cobweb(g, -2.99, 2.5, 2.48, Math.PI / 2 + 0.7, 0.5); cobweb(g, 2.95, 2.5, -2.45, -2.4, 0.45);
  buildWardrobe(g, R, 1.86, -2.2); block(1.38, -2.5, 2.34, -1.93); buildSuitcase(g, 0.56, 0.18, 0.4, 1.84, 2.04, -2.23); lathe(g, [[0.15, 0], [0.155, 0.004], [0.155, 0.1], [0.165, 0.1], [0.165, 0.14], [0.155, 0.148]], MAT.tan, 1.8, 2.22, -2.23, 12);
  // Birdcage on a stand: usually empty
  const c = group(g, -2.68, 0, -0.48); interactive('cage', R, c); block(-2.9, -0.7, -2.46, -0.26); lathe(c, [[0.2, 0], [0.205, 0.012], [0.17, 0.028], [0.07, 0.045], [0.025, 0.08]], MAT.black, 0, 0, 0, 10); lathe(c, [[0.014, 0.06], [0.014, 0.52], [0.024, 0.54], [0.024, 0.57], [0.014, 0.59], [0.014, 1.06], [0.05, 1.12]], MAT.brass, 0, 0, 0, 7); W.stolen = group(birdcage(c, 0, 1.14, 0), 0, 0.03, 0, FACE.east); box(c, 0.36, 0.5, 0.36, MAT.hidden, 0, 1.08, 0);
  // Red herring: two loose slats of the parquet. They lie exactly on the pattern of the floor (one square = 0.375 m, one slat = 0.094 m), but their wood is lighter, and there is a dark gap around them.
  const bx = 1.6875, bz = 0.5625, b = group(g, bx, 0.002, bz); interactive('plank', R, b); box(b, 0.44, 0.1, 0.28, MAT.hidden, 0, 0, 0);
  const hole = makeTexture(160, 80, (c, w, h) => { fill(c, w, h, '#050302'); c.fillStyle = '#2a1a10'; c.fillRect(0, 0, w, 7); c.fillStyle = '#160d07'; c.fillRect(0, 7, w, 4); for (const x of [0, w - 5]) { c.fillStyle = '#1d120a'; c.fillRect(x, 0, 5, h); } c.save(); c.translate(62, 47); c.scale(1.5, 1.5); c.rotate(-0.12); c.fillStyle = '#b9a878'; c.fillRect(-20, -9, 40, 18); c.fillStyle = '#7d1610'; c.fillRect(-20, -9, 40, 3); c.fillStyle = '#1a130d'; c.font = 'bold 11px "PT Mono", monospace'; c.textAlign = 'center'; c.fillText(CONFIG.decoys.phone, 0, 6); c.restore(); c.strokeStyle = '#8d8a80'; c.lineWidth = 2; for (const [x, y, q] of [[112, 34, 0.4], [122, 58, -0.5], [136, 44, 1.2]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(q) * 13, y + Math.sin(q) * 7); c.stroke(); } }, 0.38 * TINY, 0.19 * TINY);
  const h0 = picture(b, 0.392, 0.206, hole, 0, 0.002, 0, { emissive: 0x181410, emissiveMap: hole }); h0.rotation.x = -Math.PI / 2;
  W.plank = group(b, 0, 0.004, 0); const slats = box(W.plank, 0.368, 0.01, 0.183, MAT.slat, 0, 0, 0), uv = slats.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + bx / 1.5, uv.getY(i) + bz / 1.5);      // the same piece of the texture as the floor around it
  W.plank.rotation.z = 0.035; for (const q of [-1, 1]) for (const e of [-1, 1]) box(W.plank, 0.008, 0.002, 0.008, MAT.black, q * 0.165, 0.0095, e * 0.045);
  // Family photographs above the television, one of them turned to the wall
  photoFrame(g, 2.985, 1.62, -1.3, FACE.west, 0.24, 0.3, family(['bird'])); photoFrame(g, 2.985, 1.78, -0.85, FACE.west, 0.34, 0.25, family(['fish', 'fish'])).rotation.z = 0.05; const back = group(g, 2.985, 1.5, -0.42, FACE.west); box(back, 0.24, 0.3, 0.02, MAT.lightwood, 0, 0, 0); box(back, 0.02, 0.28, 0.015, MAT.dark, 0, 0.01, 0.012);
  // Coat rack by the door
  const rack = group(g, 2.985, 1.62, 0.4, FACE.west); chunk(rack, 0.7, 0.09, 0.03, MAT.wood, 0, 0, 0, 0.008); for (const x of [-0.25, 0, 0.25]) { chunk(rack, 0.03, 0.06, 0.008, MAT.brass, x, 0.015, 0.018, 0.003); tube(rack, 0.006, MAT.brass, [[x, 0.03, 0.02], [x, 0.018, 0.05], [x, 0.03, 0.08], [x, 0.058, 0.088]], 5, 2); } buildCoat(rack, -0.25, 0.03, 0.09);
  const hat = group(rack, 0.22, 0.02, 0.09); hat.rotation.x = 1.15; loft(hat, [[0.2, 0.24, 0.004, OVAL], [0.29, 0.33, 0.012, OVAL], [0.3, 0.34, 0.018, OVAL], [0.19, 0.22, 0.01, OVAL], [0.175, 0.205, 0.07, OVAL], [0.15, 0.18, 0.115, OVAL], [0.07, 0.12, 0.095, OVAL]], MAT.felt, 0, 0, 0); loft(hat, [[0.2, 0.23, 0, OVAL], [0.194, 0.224, 0.024, OVAL]], MAT.red, 0, 0.012, 0, { caps: false });
  for (const [x, r] of [[0.28, 0.2], [0.52, -0.3]]) buildBoot(g, 2.8, x, FACE.west + r);
  // Chandelier arms around the ball, sockets, cables, torn wallpaper
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; rod(g, 0.01, MAT.brass, [0, 2.2, 0], [Math.cos(a) * 0.32, 2.1, Math.sin(a) * 0.32]); lathe(g, [[0.02, 0], [0.036, 0.012], [0.05, 0.05], [0.056, 0.09], [0.07, 0.11], [0.062, 0.11], [0.04, 0.045]], i === 2 ? MAT.black : MAT.white, Math.cos(a) * 0.32, 2.1, Math.sin(a) * 0.32, 8); }
  // Cables: the lamp and the television hang from sockets, the telephone from a box above the skirting board
  socket(g, -2.2, 0.28, -2.493, 0); flex(g, MAT.black, [[-2.2, 0.325, -2.44], [-2.2, 0.31, -2.41], [-2.206, 0.18, -2.43], [-2.215, 0.05, -2.42], [-2.25, 0.008, -2.37], [-2.36, 0.007, -2.29], [-2.43, 0.007, -2.35], [-2.5, 0.007, -2.27], [-2.53, 0.015, -2.13]]);
  socket(g, 2.993, 0.3, -0.2, FACE.west); flex(g, MAT.black, [[2.94, 0.345, -0.2], [2.91, 0.33, -0.2], [2.925, 0.19, -0.206], [2.92, 0.05, -0.23], [2.89, 0.008, -0.29], [2.8, 0.007, -0.37], [2.83, 0.007, -0.46], [2.91, 0.007, -0.5], [2.92, 0.015, -0.64]]);
  flex(g, MAT.black, [[-2.73, 0.68, 2.19], [-2.83, 0.665, 2.23], [-2.9, 0.6, 2.24], [-2.93, 0.35, 2.19], [-2.965, 0.13, 2.1], [-2.978, 0.105, 2]], 0.005); wire(g, [[-2.978, 0.105, 2], [-2.978, 0.105, 1.45], [-2.984, 0.2, 1.42]], { r: 0.005, every: 0.27, sag: 0.004 }); junction(g, -2.998, 0.19, 1.42, FACE.east, 0.07);
  tear(g, -2.996, 2.05, -0.55, FACE.east, 0.5, 0.45, MAT.plaster); tear(g, 1.1, 2.1, 2.496, FACE.north, 0.42, 0.5, MAT.plaster); 
  // On the floor: papers, a toy train
  for (const [x, z, r] of [[-1.5, -0.9, 0.3], [-1.75, -0.6, 1.2], [0.9, 1.35, 2], [-0.9, 0.2, 0.7]]) box(g, 0.2, 0.004, 0.28, MAT.paper, x, 0.014, z).rotation.y = r;
  buildTrain(group(g, -1.7, 0.012, 0.55, 0.7));
  // Sofa: blanket, pillow. Table: cup, matches. Cabinet: figures
  prism(g, [[2.18, 0.459], [1.805, 0.4605], [1.71, 0.449], [1.665, 0.43], [1.632, 0.392], [1.63, 0.34], [1.632, 0.14], [1.622, 0.14], [1.618, 0.34], [1.62, 0.398], [1.656, 0.441], [1.705, 0.461], [1.805, 0.473], [2.18, 0.471]], 0.46, MAT.green, -0.55, 0, 0); for (const [y, z] of [[0.15, 1.62], [0.2, 1.619]]) box(g, 0.46, 0.02, 0.004, MAT.paper, -0.55, y, z); for (let i = 0; i < 12; i++) box(g, 0.012, 0.035, 0.008, MAT.paper, -0.765 + i * 0.039, 0.108, 1.637); const pil = group(g, 0.55, 0.625, 2.12); pil.rotation.set(-1.12, 0.12, 0); cushion(pil, 0.44, 0.13, 0.34, MAT.tan, 0, -0.065, 0);
  buildCup(g, MAT.white, 0.44, 0.45, 0.97, 0.8); box(g, 0.05, 0.012, 0.035, MAT.red, -0.24, 0.45, 0.95).rotation.y = 0.6; buildVase(g, MAT.red, 0.275, 1.45, -2.24, 0.5); buildCup(g, MAT.white, 0.16, 1.45, -2.2, 2.2); for (let i = 0; i < 3; i++) { const b = group(g, 0.75, 2.109 + i * 0.036, -2.25, i * 0.35 - 0.3); b.rotation.z = Math.PI / 2; buildBook(b, 0.034, 0.23 - i * 0.02, 0.16, [MAT.wine, MAT.ink, MAT.moss][i], 0, -0.115, 0); }
}

function detailKitchen() {
  const g = W.kitchen, R = 'room-kitchen';
  cornice(g, 3.2, -2.5, 7.2, 2.5, MAT.plaster, 0.06); cobweb(g, 7.17, 2.53, -2.46, -2.4, 0.5); cobweb(g, 3.205, 2.535, 2.495, 0.8, 0.4);
  const ut = group(g, 5.35, 0, -0.15); interactive('undertable', R, ut); box(ut, 1.36, 0.5, 0.94, MAT.hidden, 0, 0.02, 0.02);
  tableCloth(g, 5.35, 0.7625, -0.15, 1.424, 0.864, MAT.cloth2);
  // Boiler switch (outside the bathroom, as in every panel flat)
  const bs = group(g, 7.02, 1.2, 2.49, FACE.north); interactive('bswitch', R, bs, { power: true }); box(bs, 0.13, 0.17, 0.025, MAT.white, 0, 0, 0); W.boilerKey = box(bs, 0.05, 0.07, 0.025, MAT.red, 0, 0.03, 0.015); W.switchLamp = box(bs, 0.025, 0.02, 0.01, material({ color: 0x220000, emissive: 0xff3010, emissiveIntensity: 0 }), 0, 0.13, 0.013); box(bs, 0.24, 0.28, 0.05, MAT.hidden, 0, -0.05, 0);
  // Cables on the wall: from the fuse box to the lamp, up through the ceiling, and from the boiler switch
  for (const [i, mat] of [MAT.black, MAT.bone, MAT.black].entries()) { const z = -0.17 + i * 0.07; lathe(g, [[0.02, 0], [0.02, 0.012], [0.013, 0.016], [0.011, 0.034]], MAT.black, 7.183, 1.888, z, 7); if (i < 2) wire(g, [[7.185, 1.91, z], [7.185, 2.55, z]], { mat, every: 0.2 }); else wire(g, [[7.185, 1.91, z], [7.185, 2.5, z], [7.13, 2.585, z], [5.98, 2.585, z], [5.72, 2.578, 0.2]], { mat, every: 0.38, sag: 0.006 }); }
  wire(g, [[7.02, 1.37, 2.488], [7.02, 2.55, 2.488]], { mat: MAT.bone, every: 0.3 });
  // Red herrings: stopped clock, knocking cupboard
  const ck = group(g, 7.198, 1.95, 0.6, FACE.west); interactive('kclock', R, ck, { reach: 3.4 }); cyl(ck, 0.15, 0.15, 0.04, MAT.red, 0, -0.02, 0.02, 10).rotation.x = Math.PI / 2;
  const face = makeTexture(64, 64, (c, w) => { fill(c, w, w, '#cfc39c'); c.strokeStyle = c.fillStyle = '#1a130d'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillRect(32 + Math.sin(a) * 26 - 2, 32 - Math.cos(a) * 26 - 2, 4, 4); } const { h, m } = CONFIG.decoys.clock; for (const [a, l, lw] of [[(h + m / 60) * Math.PI / 6, 13, 6], [m * Math.PI / 30, 22, 3]]) { c.lineWidth = lw; c.beginPath(); c.moveTo(32, 32); c.lineTo(32 + Math.sin(a) * l, 32 - Math.cos(a) * l); c.stroke(); } }, 0.26 * DETAIL, 0.26 * DETAIL);
  mesh(ck, new THREE.CircleGeometry(0.13, 10), material({ map: face, emissive: 0x1c180f }), 0, 0, 0.045);
  const cb = group(g, 4.55, 1.5, -2.15); interactive('cupboard', R, cb); box(cb, 1.3, 0.65, 0.12, MAT.hidden, 0, 0, 0.02);
  // Three rough boards nailed right across both doors. Every nail has a big head and a little rust under it.
  for (const [x, y, len, tall, turn, z] of [[0.035, 0.44, 1.02, 0.09, -0.06, 0.034], [0.01, 0.2, 1.06, 0.095, 0.045, 0.034], [0.045, 0.315, 0.7, 0.08, 0.5, 0.056]]) {
    const plank = group(cb, x, y, z); plank.rotation.z = turn; const a = len / 2, q = tall / 2;
    cut(plank, [[-a, -q], [a - 0.02, -q], [a, -q * 0.2], [a - 0.03, q * 0.3], [a - 0.005, q], [-a + 0.025, q], [-a + 0.01, q * 0.1]], 0.02, MAT.board, 0, 0, 0, 0.004);
    for (const e of len > 1 ? [-a + 0.07, -0.1, 0.1, a - 0.07] : [-a + 0.06, a - 0.06]) for (const s of [-1, 1]) { box(plank, 0.01, 0.022, 0.002, MAT.rust, e + 0.003, s * q * 0.5 - 0.027, 0.0096); knobAt(plank, 0.01, 0.008, MAT.black, e, s * q * 0.5, 0.013, 6); }
  }
  W.fishCard = group(g, 4.35, 1.5, -2.07); W.fishCard.visible = false; box(W.fishCard, 0.13, 0.18, 0.004, MAT.white, 0, -0.18, 0); picture(W.fishCard, 0.1, 0.1, makeTexture(64, 64, c => icon(c, 'fish', 32, 32, 56, '#7d1610'), 0.1 * TINY, 0.1 * TINY), 0, -0.08, 0.004, { transparent: true });
  // Pipes, gas meter, hood hooks
  rod(g, 0.02, MAT.metal, [6.105, 0, -2.44], [6.105, 2.6, -2.44], 6); cyl(g, 0.034, 0.034, 0.012, MAT.metal, 6.105, 0.9, -2.44, 8); rod(g, 0.03, MAT.metal, [3.28, 2.42, -2.42], [3.28, 2.42, 0.9], 6); for (const z of [-1.5, 0.4]) box(g, 0.1, 0.05, 0.03, MAT.black, 3.25, 2.4, z);
  // Counter: kettle, board with knife and bread, jars (the pot is on the stove, models.js)
  const ket = group(g, 6.95, 0.9, -2.15, 0.6); buildKettle(ket);
  box(g, 0.16, 0.004, 0.025, MAT.chrome, 5.13, 0.92, -2.08); box(g, 0.09, 0.016, 0.022, MAT.wood, 5.25, 0.92, -2.08); buildBread(g, 5.13, 0.92, -2.18);
  for (let i = 0; i < 5; i++) lathe(g, [[0.028, 0], [0.031, 0.004], [0.031, 0.056], [0.034, 0.058], [0.034, 0.068], [0.012, 0.074], [0.01, 0.084]], [MAT.red, MAT.tan, MAT.green][i % 3], 6.3 + i * 0.078, 2.15, -2.3, 8); rod(g, 0.006, MAT.chrome, [6.12, 1.42, -2.46], [7.15, 1.42, -2.46]); for (const x of [6.16, 6.63, 7.1]) box(g, 0.025, 0.05, 0.045, MAT.chrome, x, 1.4, -2.48); for (let i = 0; i < 4; i++) { const x = 6.3 + i * 0.2; mesh(g, new THREE.TorusGeometry(0.014, 0.004, 4, 8), MAT.chrome, x, 1.411, -2.455).rotation.y = Math.PI / 2; box(g, 0.012, 0.2, 0.008, MAT.chrome, x, 1.2, -2.455); i % 2 ? cyl(g, 0.035, 0.035, 0.012, MAT.chrome, x, 1.17, -2.45, 7).rotation.x = Math.PI / 2 : box(g, 0.05, 0.08, 0.008, MAT.chrome, x, 1.13, -2.455); }
  rod(g, 0.004, MAT.lightwood, [4.05, 1.49, -2.47], [4.05, 1.12, -2.46], 4); box(g, 0.012, 0.012, 0.05, MAT.black, 4.05, 1.485, -2.48); for (let i = 0; i < 6; i++) ball(g, 0.032, MAT.bone, 4.05 + (i % 2 ? 0.018 : -0.018), 1.42 - i * 0.055, -2.455, 5); box(W.oven, 0.2, 0.34, 0.012, MAT.fabric, 0.12, 0.15, 0.06);
  // Crate with bottles, rubbish bag, magnets, broken tiles
  const cr = group(g, 6.88, 0, -1.55, 0.08); block(6.62, -1.75, 7.2, -1.32); for (const s of [-1, 1]) { box(cr, 0.46, 0.24, 0.02, MAT.lightwood, 0, 0, s * 0.16); box(cr, 0.02, 0.24, 0.32, MAT.lightwood, s * 0.22, 0, 0); } for (let i = 0; i < 6; i++) bottle(cr, -0.14 + (i % 3) * 0.14, 0.01, i < 3 ? -0.07 : 0.07, i % 2 ? MAT.green : MAT.brine, 1.25);
  for (const [x, y, m] of [[0.12, 1.32, 'red'], [0.5, 1.42, 'green'], [0.15, 0.95, 'brass']]) box(W.fridgeDoor, 0.04, 0.04, 0.012, MAT[m], x, y, 0.04).rotation.z = x; box(W.fridgeDoor, 0.13, 0.17, 0.004, MAT.paper, 0.13, 1.15, 0.038).rotation.z = -0.06;
  const hb = W.look.plates = mesh(g, new THREE.PlaneGeometry(1.3, 0.6), MAT.hidden, 5.35, 0.79, -0.15); hb.rotation.x = -Math.PI / 2; hb.raycast = () => {};   // only tells the camera where to look
}

function detailBath() {
  const g = W.bath, R = 'room-bath';
  cornice(g, 4.6, 2.7, 7.2, 5.3, MAT.concrete, 0.05); cobweb(g, 4.605, 2.545, 5.295, 0.8, 0.45);
  const cu = group(g, 5.4, 0, 4.78); interactive('curtain', R, cu); box(cu, 0.06, 1.75, 1, MAT.hidden, 0, 0.35, 0);
  // One shower curtain, pushed to the side of the taps. You hide behind it and look out past its edge.
  drape(group(g, 5.432, 0, 0, FACE.west), [[0.3, 4.36, 5.2, 0.06], [0.33, 4.35, 5.2, 0.06], [0.9, 4.33, 5.205, 0.065], [1.5, 4.3, 5.21, 0.06], [2.0, 4.285, 5.215, 0.055], [2.07, 4.285, 5.215, 0.045]], 10, MAT.shower, 0, 0, 0, (k, row) => (row ? 0 : Math.sin(k * 23) * 0.014));
  // Boiler above the tub, with a lamp and pipes
  const bo = group(g, 4.92, 1.78, 3.95); interactive('boiler', R, bo); const tank = cyl(bo, 0.24, 0.24, 0.95, MAT.enamel, 0, 0, 0, 10); tank.rotation.x = Math.PI / 2; tank.position.y = 0; for (const s of [-1, 1]) { const cap = cyl(bo, 0.16, 0.24, 0.06, MAT.enamel, 0, -0.03, s * 0.5, 10); cap.rotation.x = s * Math.PI / 2; } W.boilerLamp = box(bo, 0.012, 0.05, 0.05, material({ color: 0x220000, emissive: 0xff3010, emissiveIntensity: 0 }), 0.24, -0.05, 0.25); box(bo, 0.01, 0.14, 0.22, MAT.black, 0.232, -0.1, 0.25);
  for (const z of [-0.33, 0.33]) box(bo, 0.12, 0.3, 0.05, MAT.metal, -0.26, -0.15, z); rod(g, 0.014, MAT.brass, [4.86, 1.6, 4.4], [4.66, 1.46, 4.4], 6); rod(g, 0.014, MAT.brass, [4.66, 1.46, 4.4], [4.66, 0.68, 4.4], 6); rod(g, 0.014, MAT.brass, [4.66, 0.68, 4.4], [4.66, 0.68, 5.26], 6); rod(g, 0.014, MAT.brass, [4.66, 0.68, 5.26], [6.22, 0.68, 5.26], 6);
  // Two taps on the sink: red = hot, blue = cold
  for (const [id, x, m] of [['taphot', 6.38, MAT.red], ['tapcold', 6.12, MAT.blue]]) { const tp = group(g, x, 0.86, 5.2, FACE.north); interactive(id, R, tp); lathe(tp, [[0.024, -0.004], [0.022, 0.012], [0.013, 0.026], [0.013, 0.06], [0.018, 0.07]], MAT.chrome, 0, 0, 0, 8); W[id] = group(tp, 0, 0.075, 0); for (const a of [0, Math.PI / 2]) loft(W[id], [[0.014, 0.014, -0.045, 0.004], [0.02, 0.02, -0.036, 0.006], [0.013, 0.013, -0.012, 0.004], [0.013, 0.013, 0.012, 0.004], [0.02, 0.02, 0.036, 0.006], [0.014, 0.014, 0.045, 0.004]], m, 0, 0.007, 0, { lie: true, round: 2 }).rotation.y = a; box(tp, 0.15, 0.17, 0.15, MAT.hidden, 0, -0.01, 0); }
  createSteam(g);
  // Toilet with a cistern (red herring)
  const wc = group(g, 5.52, 0, 2.95); interactive('cistern', R, wc); block(5.3, 2.7, 5.76, 3.3); buildToilet(wc); loft(wc, [[0.36, 0.14, 0, 0.03], [0.41, 0.165, 0.05, 0.035], [0.42, 0.17, 0.32, 0.035]], MAT.enamel, 0, 0.62, -0.15); W.cisternLid = loft(wc, [[0.43, 0.18, 0, 0.035], [0.45, 0.2, 0.012, 0.04], [0.45, 0.2, 0.024, 0.04], [0.4, 0.15, 0.036, 0.04]], MAT.enamel, 0, 0.94, -0.15); rod(wc, 0.02, MAT.enamel, [0, 0.4, -0.12], [0, 0.65, -0.12], 6);
  W.pills = group(wc, -0.14, 0.94, -0.15); W.pills.visible = false; lathe(W.pills, [[0.026, 0], [0.028, 0.004], [0.028, 0.07], [0.018, 0.08], [0.018, 0.086]], MAT.red, 0, 0, 0, 9); cyl(W.pills, 0.021, 0.021, 0.022, MAT.white, 0, 0.086, 0, 9); cyl(W.pills, 0.0285, 0.0285, 0.04, MAT.paper, 0, 0.018, 0, 9);      // seen when the lid is off
  const pr = cyl(g, 0.055, 0.055, 0.1, MAT.white, 5.14, 0.7, 2.79, 8); pr.rotation.z = Math.PI / 2; box(g, 0.1, 0.14, 0.004, MAT.white, 5.14, 0.62, 2.845); box(g, 0.16, 0.02, 0.1, MAT.chrome, 5.14, 0.82, 2.75); for (const q of [-0.07, 0.07]) box(g, 0.008, 0.08, 0.02, MAT.chrome, 5.14 + q, 0.745, 2.79); rod(g, 0.006, MAT.chrome, [5.07, 0.75, 2.79], [5.21, 0.75, 2.79], 5);
  // Shelf, bottles, cup, towel rail, laundry basket, tile damage
  box(g, 0.6, 0.02, 0.12, MAT.glass, 6.25, 1.115, 5.22); for (const x of [6.0, 6.5]) { box(g, 0.015, 0.015, 0.13, MAT.chrome, x, 1.1, 5.235); box(g, 0.02, 0.06, 0.012, MAT.chrome, x, 1.07, 5.294); } buildGlass(g, MAT.red, 6.05, 1.135, 5.21); for (const [x, m] of [[6.02, 'white'], [6.07, 'green']]) rod(g, 0.006, MAT[m], [x, 1.16, 5.2], [x + 0.02, 1.32, 5.2], 4); bottle(g, 6.48, 1.14, 5.21, MAT.green, 0.6); bottle(g, 6.4, 1.14, 5.21, MAT.brine, 0.5);
  for (let i = 0; i < 4; i++) bottle(g, 4.632, 0.607, 3.74 + i * 0.1, [MAT.white, MAT.red, MAT.green, MAT.brine][i], 0.7);
   const bk = group(g, 6.98, 0, 2.88); buildBucket(bk, MAT.lightwood, 0.17, 0.42, 0, 0, 0); cushion(bk, 0.27, 0.13, 0.25, MAT.fabric, 0, 0.33, 0).rotation.y = 0.6; cushion(bk, 0.16, 0.08, 0.13, MAT.curtain, 0.03, 0.42, 0.02).rotation.y = 1.4; block(6.86, 2.7, 7.2, 3.05);
}

function detailLanding() {
  brickHole(W.landing, 9.55, 2.05, 2.496, FACE.north, 0.85, 0.42); brickHole(W.landing, 12.396, 2.15, -1.75, FACE.west, 0.7, 0.42);
  const g = W.landing, R = 'room-landing';
  buildLocker(g, R, 7.67, -0.7, FACE.east); block(7.4, -1.12, 7.95, -0.28);
  // Fire-hose box (red herring)
  // An open steel box with a rolled canvas hose on a reel, brass nozzle, valve and a glass door; the lever is under the glass
  const fh = group(g, 12.34, 1.02, -1.75, FACE.west); interactive('firebox', R, fh); box(fh, 0.5, 0.62, 0.012, MAT.dark, 0, 0, -0.048); for (const s of [-1, 1]) { box(fh, 0.018, 0.62, 0.14, MAT.red, s * 0.25, 0, 0.018); box(fh, 0.5, 0.018, 0.14, MAT.red, 0, s > 0 ? 0.602 : 0, 0.018); }
  const door = [[-0.265, -0.008], [0.265, -0.008], [0.265, 0.628], [-0.265, 0.628]]; cut(fh, door, 0.022, MAT.red, 0, 0, 0.099, 0.006, [[[-0.205, 0.165], [-0.205, 0.575], [0.205, 0.575], [0.205, 0.165]]]); box(fh, 0.415, 0.415, 0.004, MAT.glass, 0, 0.162, 0.095);
  for (const [r, z] of [[0.165, 0], [0.128, 0.006], [0.092, 0.012]]) mesh(fh, new THREE.TorusGeometry(r, 0.021, 4, 10), MAT.canvas, -0.015, 0.365, z); lathe(fh, [[0.075, 0], [0.075, 0.01], [0.03, 0.02], [0.022, 0.05], [0.012, 0.054]], MAT.red, -0.015, 0.365, 0.01, 7, { lie: true }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; rod(fh, 0.006, MAT.chrome, [-0.015, 0.365, 0.04], [-0.015 + Math.cos(a) * 0.185, 0.365 + Math.sin(a) * 0.185, 0.034], 4); }
  tube(fh, 0.019, MAT.canvas, [[0.15, 0.36, 0.022], [0.165, 0.29, 0.04], [0.155, 0.24, 0.046]], 5, 1); lathe(fh, [[0.012, 0], [0.017, 0.05], [0.024, 0.056], [0.024, 0.08]], MAT.brass, 0.152, 0.17, 0.046, 6);      // the end of the hose with its nozzle
  cyl(fh, 0.017, 0.017, 0.12, MAT.metal, 0.17, 0.5, 0, 6); lathe(fh, [[0.01, 0], [0.01, 0.03], [0.037, 0.034], [0.03, 0.046]], MAT.red, 0.17, 0.52, 0.012, 6, { lie: true });      // valve
  chunk(fh, 0.022, 0.07, 0.022, MAT.chrome, 0.235, 0.34, 0.118, 0.005); for (const y of [0.08, 0.48]) cyl(fh, 0.011, 0.011, 0.07, MAT.chrome, -0.268, y, 0.1, 5);
  picture(fh, 0.16, 0.08, makeTexture(128, 64, c => { fill(c, 128, 64, '#d8d0b4'); c.strokeStyle = c.fillStyle = '#8d2018'; c.lineWidth = 6; c.strokeRect(3, 3, 122, 58); c.font = 'bold 44px "PT Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ПК', 64, 35); }, 0.16 * TINY, 0.08 * TINY), -0.1, 0.082, 0.1108);
  W.request = box(fh, 0.17, 0.2, 0.004, MAT.paper, -0.06, 0.02, 0.02); W.request.visible = false; W.fireLever = group(fh, 0.13, 0.05, 0.112); chunk(W.fireLever, 0.034, 0.09, 0.022, MAT.bone, 0, 0, 0.016, 0.006); chunk(fh, 0.07, 0.03, 0.02, MAT.black, 0.13, 0.036, 0.114, 0.005);
  // Pipes and cables under the ceiling, meters
  for (const [z, r, m] of [[2.38, 0.045, 'metal'], [2.25, 0.03, 'metal'], [-2.4, 0.03, 'red']]) rod(g, r, MAT[m], [7.42, 2.44, z], [12.38, 2.44, z], 6); for (const x of [8.2, 9.8, 11.4]) box(g, 0.03, 0.14, 0.26, MAT.black, x, 2.4, 2.32); rod(g, 0.045, MAT.metal, [7.46, 0, 2.4], [7.46, 2.44, 2.4], 6); for (const x of [7.6, 9.2, 10.9, 12.2]) box(g, 0.03, 0.075, 0.13, MAT.black, x, 2.4, -2.44); 
  // One line of cables: generator – meters – lamp. A second one goes from the lift to the resonator.
  wire(g, [[10, 2.592, 0.27], [10, 2.585, -2.3], [9.98, 2.52, -2.485], [9.26, 2.52, -2.485], [9.2, 1.84, -2.485]], { every: 0.5 }); lathe(g, [[0.05, 0], [0.05, 0.012], [0.03, 0.022]], MAT.black, 10, 2.578, 0.3, 8);
  for (let i = 0; i < 3; i++) { flex(g, [MAT.black, MAT.soot, MAT.black][i], [[8.4 + i * 0.08, 1.49, -2.44], [8.4 + i * 0.08, 1.6, -2.45], [8.47 + i * 0.07, 1.71 - i * 0.03, -2.47], [8.7, 1.725 - i * 0.05, -2.478], [8.86, 1.69 - i * 0.05, -2.478], [8.96, 1.7 - i * 0.05, -2.47]], 0.009); lathe(g, [[0.018, 0], [0.018, 0.01], [0.012, 0.024]], MAT.black, 8.4 + i * 0.08, 1.498, -2.44, 6); }
  for (const x of [8.7, 8.86]) box(g, 0.02, 0.14, 0.03, MAT.dark, x, 1.6, -2.485);
  junction(g, 11.35, 2.24, -2.498, 0, 0.13); wire(g, [[11.29, 2.31, -2.485], [10.22, 2.31, -2.485]], { every: 0.36 });
  const me = group(g, 9.13, 1.35, -2.46); box(me, 0.36, 0.5, 0.06, MAT.dark, 0, 0, 0); for (let i = 0; i < 2; i++) { box(me, 0.13, 0.2, 0.05, MAT.black, -0.08 + i * 0.16, 0.2, 0.04); cyl(me, 0.045, 0.045, 0.02, MAT.white, -0.08 + i * 0.16, 0.32, 0.07, 8).rotation.x = Math.PI / 2; box(me, 0.09, 0.025, 0.01, MAT.paper, -0.08 + i * 0.16, 0.22, 0.068); }
  // Bicycle under the painted nine, a wheel from the lift shaft, leaflets
  buildBicycle(g, 12.043, 0.55); block(11.82, -0.3, 12.4, 1.36);
  buildPulley(group(g, 10.72, 0, 2.5, Math.PI)); block(10.45, 2.2, 11, 2.5); buildTrash(g);
  for (let i = 0; i < 7; i++) box(g, 0.15, 0.003, 0.21, i % 3 ? MAT.paper : MAT.white, 11.7 + rnd() * 0.45, 0.003 + i * 0.002, -1 + rnd() * 1).rotation.y = rnd() * 6;
  cobweb(g, 12.36, 2.5, -2.46, -2.4, 0.5);
  // Somebody has drawn him with a burnt stick: the man with the cage, taller than the three beside him
  picture(g, 0.52, 0.78, makeTexture(208, 312, drawCageMan, 0.52 * DETAIL, 0.78 * DETAIL), 7.406, 1.42, 0.33, { transparent: true }).rotation.y = FACE.east;      // beside the locker
  // Lift cabin: handrail, worn floor, sticker
  const c = W.lift; rod(c, 0.018, MAT.chrome, [9.35, 0.92, -4.34], [10.65, 0.92, -4.34], 6); box(c, 0.9, 0.004, 0.8, MAT.dark, 10, 0.001, -3.4); for (const x of [9.45, 10.55]) box(c, 0.025, 0.05, 0.06, MAT.chrome, x, 0.895, -4.37);
}
function buildDetails() {
  const tint = (n, color, extra) => { MAT[n] = material({ color, ...extra }); };
  MAT.board = material({ map: TX.board });
  tint('plaster', 0x8d8468); tint('cloth2', 0xb5ab94, { map: TX.gingham, side: THREE.DoubleSide }); tint('blue', 0x2b4a72, { shiny: 0.3 }); tint('web', 0x9a9a90, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  detailLiving(); detailKitchen(); detailBath(); detailLanding();
  featuresLiving(); featuresKitchen(); featuresBath(); featuresLanding();
}
