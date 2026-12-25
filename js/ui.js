/* ============================================================
   UI – low-poly paper cut-outs, drawn over with ink.
   1. sheet():  a mesh of flat triangles, some of them hatched with a pen.
   2. frame():  crooked ink outline for buttons, notes and panels.
   3. scrawl(): the black scribble around the screen.
   4. Pictures of the items are rendered from small 3D models.
   ============================================================ */
const INK = '#17120e';
/* Gives a painted canvas to CSS. A short blob: address keeps style changes fast; where blobs are not allowed, use a data: address. */
function cssImage(name, c) {
  const use = url => document.documentElement.style.setProperty(name, `url("${url}")`), plain = () => use(c.toDataURL());
  c.toBlob(b => { if (!b) return plain(); const url = URL.createObjectURL(b), test = new Image(); test.onload = () => use(url); test.onerror = plain; test.src = url; });
}
const sketchPad = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
/* A line drawn by an unsteady hand: thick and thin, never quite straight. */
function penLine(g, x0, y0, x1, y1, width, wobble = 1.4) {
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / 14)); let px = x0, py = y0; g.lineCap = 'round';
  for (let i = 1; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k + (rnd() - 0.5) * wobble * 2, y = y0 + (y1 - y0) * k + (rnd() - 0.5) * wobble * 2; g.lineWidth = width * (0.55 + rnd() * 0.75); g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); px = x; py = y; }
}
function sheet(name, [r, g, b], contrast, { cell = 74, ink = 0.3, hatch = 0.2, blots = 5 } = {}) {
  const cols = 8, rows = 6, w = cols * cell, h = rows * cell, [c, x] = sketchPad(w, h);
  const jit = Array.from({ length: cols * rows }, () => [(rnd() - 0.5) * cell * 0.8, (rnd() - 0.5) * cell * 0.8, rnd()]), marks = [];
  const pt = (i, j) => { const q = jit[(j + rows) % rows * cols + (i + cols) % cols]; return [i * cell + q[0], j * cell + q[1], q[2]]; };
  const tri = (a, b2, c2, inside) => {                            // brightness = how the triangle is tilted
    const k = 1 + ((a[2] - c2[2]) * 0.7 + (b2[2] - a[2]) * 0.5) * contrast; x.fillStyle = x.strokeStyle = `rgb(${[r, g, b].map(v => Math.min(255, v * k) | 0)})`; x.lineWidth = 1;
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b2[0], b2[1]); x.lineTo(c2[0], c2[1]); x.closePath(); x.fill(); x.stroke();
    if (inside && k < 1 - contrast * 0.14 && a[2] * 97 % 1 < hatch) marks.push([a, b2, c2]);
  };
  for (let j = -1; j <= rows; j++) for (let i = -1; i <= cols; i++) { const A = pt(i, j), B = pt(i + 1, j), C = pt(i, j + 1), D = pt(i + 1, j + 1), n = i > 0 && j > 0 && i < cols - 2 && j < rows - 2; (i + j) % 2 ? (tri(A, B, C, n), tri(D, C, B, n)) : (tri(B, D, A, n), tri(C, A, D, n)); }
  x.strokeStyle = INK;
  for (const [a, b2, c2] of marks) { x.save(); x.globalAlpha = ink; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b2[0], b2[1]); x.lineTo(c2[0], c2[1]); x.closePath(); x.clip(); const [cx, cy] = [(a[0] + b2[0] + c2[0]) / 3, (a[1] + b2[1] + c2[1]) / 3]; for (let q = -cell; q < cell; q += 6 + rnd() * 2) penLine(x, cx + q - 30, cy - 50, cx + q + 24, cy + 50, 1.1, 0.8); x.restore(); }
  for (let i = 0; i < blots; i++) { const X = cell + rnd() * (w - 2 * cell), Y = cell + rnd() * (h - 2 * cell), q = 12 + rnd() * 34; x.globalAlpha = 0.05 + rnd() * 0.06; x.fillStyle = INK; x.beginPath(); for (let a = 0; a < 9; a++) x.lineTo(X + Math.cos(a * 0.7) * q * (0.7 + rnd() * 0.5), Y + Math.sin(a * 0.7) * q * (0.7 + rnd() * 0.5)); x.fill(); x.globalAlpha = 0.5; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(X + (rnd() - 0.5) * 80, Y + (rnd() - 0.5) * 80, 0.6 + rnd() * 1.3, 0, 7); x.fill(); } }
  cssImage('--f-' + name, c);
}
/* Outline as a 9-slice image (CSS border-image). The corners follow the cut corners in style.css. */
function frame9(name, points, size, width, color = INK) {
  const [c, g] = sketchPad(size, size); g.strokeStyle = color;
  for (let pass = 0; pass < 2; pass++) points.forEach((p, i) => { const q = points[(i + 1) % points.length], dx = (q[0] - p[0]) * 0.03, dy = (q[1] - p[1]) * 0.03; g.globalAlpha = pass ? 0.65 : 1; penLine(g, p[0] - dx + pass * 2, p[1] - dy + pass * 2, q[0] + dx + pass * 2, q[1] + dy + pass * 2, pass ? width * 0.5 : width, pass ? 1.8 : 1); });
  cssImage(name, c);
}
function scrawl(name, w, h, side) {
  const [c, g] = sketchPad(w, h); g.strokeStyle = '#0a0806';
  const n = side ? 150 : 260; for (let i = 0; i < n; i++) {
    const p = i / n, deep = (side ? 0.42 : 0.1) * (0.35 + rnd() * 0.65); g.globalAlpha = 0.35 + rnd() * 0.45; g.lineWidth = 2 + rnd() * 5; g.lineCap = 'round';
    const a = side ? [-10, p * h, w * deep, p * h + (rnd() - 0.7) * 90] : [[p * 4 * w, -5, (p * 4 - 0.04 + rnd() * 0.08) * w, h * deep], [w + 5, (p * 4 - 1) * h, w * (1 - deep * 0.7), (p * 4 - 1 + (rnd() - 0.5) * 0.1) * h], [(p * 4 - 2) * w, h + 5, (p * 4 - 2 + (rnd() - 0.5) * 0.08) * w, h * (1 - deep)], [-5, (p * 4 - 3) * h, w * deep * 0.7, (p * 4 - 3 + (rnd() - 0.5) * 0.1) * h]][Math.min(3, Math.floor(p * 4))];
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + a[2]) / 2 + (rnd() - 0.5) * 30, (a[1] + a[3]) / 2 + (rnd() - 0.5) * 30, a[2], a[3]); g.stroke();
  }
  cssImage(name, c);
}
function paintUi() {
  sheet('paper', [204, 196, 175], 0.1, { cell: 92, hatch: 0.35, ink: 0.16, blots: 9 }); sheet('bone', [182, 173, 150], 0.22, { hatch: 0.5, ink: 0.24 }); sheet('rust', [146, 42, 30], 0.34, { hatch: 0.5, ink: 0.4 });
  sheet('enamel', [70, 82, 72], 0.4, { hatch: 0.5, ink: 0.45 }); sheet('metal', [104, 109, 103], 0.28, { cell: 90, hatch: 0.5, ink: 0.4, blots: 9 }); sheet('wood', [98, 66, 45], 0.34, { cell: 84, hatch: 0.6, ink: 0.45, blots: 8 }); sheet('dark', [30, 27, 24], 0.5, { hatch: 0.6, ink: 0.7 });
  // Corners = the polygons --cut and --cutbig in style.css, moved 3 px inwards
  frame9('--line', [[13, 3], [111, 3], [117, 14], [117, 111], [105, 117], [8, 117], [3, 107], [3, 9]], 120, 2.6); frame9('--linepale', [[13, 3], [111, 3], [117, 14], [117, 111], [105, 117], [8, 117], [3, 107], [3, 9]], 120, 2.2, '#b9b09a');
  frame9('--linebig', [[28, 9], [182, 9], [191, 32], [191, 178], [167, 191], [22, 191], [9, 170], [9, 21]], 200, 3.4);
  scrawl('--scrawl', 1280, 800, false); scrawl('--scrawlside', 1280, 800, true);
}

/* ---------- item models (about 1 unit high, centre at 0) ---------- */
const animal = name => g => { boneFigure(g, name, 0, -0.62, 0, 1.22); };
const ITEM_MODELS = {
  clockKey: g => { cyl(g, 0.09, 0.09, 0.7, MAT.brass, 0, -0.5, 0, 6); for (const s of [-1, 1]) mesh(g, new THREE.TorusGeometry(0.17, 0.065, 5, 8), MAT.brass, s * 0.2, 0.34, 0); },
  tape: g => { box(g, 1.1, 0.68, 0.2, MAT.black, 0, -0.34, 0); box(g, 0.75, 0.3, 0.03, MAT.paper, 0, 0, 0.1); for (const s of [-1, 1]) cyl(g, 0.11, 0.11, 0.04, MAT.white, s * 0.24, -0.2, 0.1, 6).rotation.x = Math.PI / 2; },
  fuse: g => { cyl(g, 0.2, 0.2, 0.55, MAT.white, 0, -0.28, 0, 7); for (const y of [-0.46, 0.27]) cyl(g, 0.23, 0.23, 0.18, MAT.brass, 0, y, 0, 7); },
  crank: g => { box(g, 0.95, 0.14, 0.14, MAT.chrome, 0, -0.07, 0); cyl(g, 0.07, 0.07, 0.36, MAT.chrome, -0.42, -0.4, 0, 6); cyl(g, 0.11, 0.11, 0.46, MAT.wood, 0.42, 0, 0, 6); },
  flatKey: g => { mesh(g, new THREE.TorusGeometry(0.2, 0.075, 5, 8), MAT.brass, 0, 0.32, 0); box(g, 0.12, 0.72, 0.09, MAT.brass, 0, -0.6, 0); box(g, 0.24, 0.1, 0.08, MAT.brass, 0.14, -0.58, 0); box(g, 0.18, 0.1, 0.08, MAT.brass, 0.12, -0.38, 0); },
  key38: g => { cyl(g, 0.22, 0.22, 0.09, MAT.brass, 0, 0.28, 0, 10).rotation.x = Math.PI / 2; box(g, 0.1, 0.78, 0.08, MAT.brass, 0, -0.6, 0.04); for (const y of [-0.58, -0.4, -0.22]) box(g, 0.15, 0.08, 0.07, MAT.brass, 0.1, y, 0.04); box(g, 0.3, 0.17, 0.02, MAT.paper, 0, 0.2, 0.1); },
  bird: animal('bird'), fish: animal('fish'), deer: animal('deer'),
  report: g => { box(g, 0.75, 1, 0.04, MAT.wood, 0, -0.5, -0.03); box(g, 0.64, 0.86, 0.03, MAT.paper, 0, -0.46, 0.01); box(g, 0.3, 0.1, 0.08, MAT.chrome, 0, 0.4, 0.02); for (let i = 0; i < 4; i++) box(g, 0.44 - i % 2 * 0.12, 0.04, 0.01, MAT.dark, -0.04 + i % 2 * -0.06, 0.2 - i * 0.15, 0.03); },
  stamp: g => { box(g, 0.75, 0.2, 0.5, MAT.red, 0, -0.5, 0); cyl(g, 0.11, 0.19, 0.42, MAT.wood, 0, -0.3, 0, 7); ball(g, 0.22, MAT.wood, 0, 0.26, 0, 7); },
};
const itemPictures = {};
function renderItems() {
  const size = 72, s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.78, 0.78, 0.78, -0.78, 0.1, 10), rt = new THREE.WebGLRenderTarget(size, size), pixels = new Uint8Array(size * size * 4);
  s.add(new THREE.HemisphereLight(0xb8c4c0, 0x4a3420, 1.5)); const sun = new THREE.DirectionalLight(0xffe0b0, 3.2); sun.position.set(-2, 3, 3); s.add(sun); cam.position.z = 4;
  const oldAlpha = renderer.getClearAlpha(); renderer.setClearAlpha(0);
  for (const [name, build] of Object.entries(ITEM_MODELS)) {
    const g = new THREE.Group(); build(g); g.rotation.set(0.28, -0.5, FIGURES.includes(name) ? 0 : -0.18); s.add(g);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, cam); renderer.readRenderTargetPixels(rt, 0, 0, size, size, pixels); s.remove(g);
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), img = x.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let i = 0; i < size * 4; i++) { const v = pixels[(size - 1 - y) * size * 4 + i]; img.data[y * size * 4 + i] = i % 4 === 3 ? (v > 100 ? 255 : 0) : Math.pow(v / 255, 1 / 2.2) * 255; }
    x.putImageData(img, 0, 0); itemPictures[name] = c.toDataURL();
  }
  renderer.setRenderTarget(null); renderer.setClearAlpha(oldAlpha); rt.dispose();
}
const itemIcon = name => `<img class="ico" src="${itemPictures[name]}" alt="">`;

/* Regular polygon as SVG path: low-poly circles for the telephone. */
const polyPath = (cx, cy, r, n, turn = 0) => 'M' + Array.from({ length: n }, (_, i) => { const a = (i + turn) / n * 2 * Math.PI; return `${(cx + Math.sin(a) * r).toFixed(1)} ${(cy - Math.cos(a) * r).toFixed(1)}`; }).join('L') + 'z';
/* The same polygon cut in wedges with different brightness. */
const wedges = (cx, cy, r, n) => Array.from({ length: n }, (_, i) => { const p = k => `${cx + Math.sin(k / n * 6.2832) * r} ${cy - Math.cos(k / n * 6.2832) * r}`; return `<path d="M${cx} ${cy}L${p(i)}L${p(i + 1)}z" fill="#000" opacity="${(0.16 + 0.15 * Math.sin((i + 0.5) / n * 6.2832 - 0.8)).toFixed(2)}" pointer-events="none"/>`; }).join('');
