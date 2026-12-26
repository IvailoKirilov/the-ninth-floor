/* ============================================================
   TEXTURES – painted with the 2D canvas when the game starts.
   There are no image files, so the game also runs by double-clicking
   index.html (no server needed).
   ============================================================ */
let seed = 9;                                  // seeded random = same dirt every time
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* ONE PIXEL SIZE FOR THE WHOLE GAME (texture pixels per metre)
   SURFACE – walls, floors, furniture.   PAINTED – pictures on the walls.   DETAIL – pictures and things you must read. */
const SURFACE = 64, PAINTED = 80, DETAIL = 128, TINY = 256;

/* Paints on a large canvas (easy to draw on), then shrinks it to exactly w x h real pixels
   and rounds the colours, so every texture has the same grain and the same kind of palette. */
function makeTexture(w, h, draw, realW = w, realH = h) {
  const big = document.createElement('canvas'), canvas = document.createElement('canvas');
  big.width = w; big.height = h; canvas.width = Math.max(2, Math.round(realW)); canvas.height = Math.max(2, Math.round(realH));
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;             // the shader in world.js keeps the pixels sharp
  tex.repaint = paint => {
    paint(big.getContext('2d', { willReadFrequently: true }), w, h);
    const g = canvas.getContext('2d', { willReadFrequently: true }), W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, W, H);
    const img = g.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      for (let c = 0; c < 3; c++) d[i + c] = Math.round(((d[i + c] - 110) * 1.12 + 110) / 11) * 11;
      d[i + 3] = d[i + 3] > 110 ? 255 : 0;        // no half-transparent edges
    }
    g.putImageData(img, 0, 0); tex.needsUpdate = true;
  };
  carved = null; tex.repaint(draw);
  if (carved) { tex.relief = reliefTexture(carved, canvas.width, canvas.height); tex.depth = carved.depth; carved = null; }
  return tex;
}
/* DEPTH. Called in the middle of a drawing: what is on the canvas NOW becomes the height map
   (bright = high, dark = deep), `depth` metres between the highest and the lowest point.
   With `base` the height map starts as one flat grey and is painted by hand instead.
   The shader in world.js then really carves the surface: see RELIEF. */
let carved = null;
function carve(g, depth, base) {
  const c = document.createElement('canvas'); c.width = g.canvas.width; c.height = g.canvas.height; const r = c.getContext('2d', { willReadFrequently: true });
  if (base) fill(r, c.width, c.height, base); else r.drawImage(g.canvas, 0, 0);
  carved = { canvas: c, depth }; return r;
}
function reliefTexture({ canvas }, W, H) {
  const s = document.createElement('canvas'); s.width = W; s.height = H; const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(canvas, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, v = new Float32Array(W * H); for (let i = 0; i < v.length; i++) v[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  const sorted = [...v].sort((a, b) => a - b), lo = sorted[Math.floor(v.length * 0.01)], hi = sorted[Math.floor(v.length * 0.98)] || 1, out = new Uint8Array(W * H);
  // Few height levels = small steps like carved blocks. Rows are flipped, because a canvas starts at the top.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[(H - 1 - y) * W + x] = Math.round(Math.min(1, Math.max(0, (v[y * W + x] - lo) / (hi - lo || 1))) * 6) / 6 * 255;
  const t = new THREE.DataTexture(out, W, H, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/* Texture that repeats every `metres` metres. */
const surface = (metres, w, h, draw) => { const t = makeTexture(w, h, draw, metres * SURFACE, metres * SURFACE * h / w); t.userData = { tile: metres }; return t; };

function fill(g, w, h, color) { g.fillStyle = color; g.fillRect(0, 0, w, h); }
function grain(g, w, h, amount) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}
function stains(g, w, h, n, color = '40,26,10', alpha = 0.22, size = 0.22) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = (0.3 + rnd() * 0.7) * size * w;
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {   // wrap around the edges
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, `rgba(${color},${alpha})`); gr.addColorStop(0.75, `rgba(${color},${alpha * 0.6})`); gr.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
}
function drips(g, w, h, n, color) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, len = h * (0.15 + rnd() * 0.5), y = rnd() * h * 0.3;
    const gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, `rgba(${color},.35)`); gr.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = gr; g.fillRect(x, y, 1 + rnd() * 4, len);
  }
}
/* Painted flashlight beam: cracked lens, dark spot, ragged edge. */
function beamTexture() {
  return makeTexture(256, 256, (g, w) => {
    fill(g, w, w, '#000');
    // Many thin, slightly crooked polygons: a gradual falloff that still has edges.
    for (let i = 0; i < 22; i++) {
      const k = i / 21, q = 122 - k * 104, v = 10 + 245 * k ** 1.45, turn = rnd() * 6; g.fillStyle = `rgb(${v},${v * 0.955},${v * 0.86})`;
      g.beginPath(); for (let a = 0; a < 13; a++) { const e = q * (1 - rnd() * 0.075), t2 = turn + a / 13 * 6.283; g.lineTo(128 + Math.cos(t2) * e, 128 + Math.sin(t2) * e * 0.95); } g.fill();
    }
    // A little dust on the glass
    for (const [x, y, rx, ry] of [[158, 150, 15, 9], [96, 104, 9, 13], [120, 176, 7, 5]]) { g.fillStyle = 'rgba(0,0,0,.13)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0.5, 0, 7); g.fill(); }
  }, 96, 96);
}
/* Icon from its SVG path (see ICONS in config.js). */
function icon(g, name, x, y, size, color) {
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24);
  g.fillStyle = color; g.fill(new Path2D(ICONS[name]), 'evenodd'); g.restore();
}

const TX = {};
function createTextures() {
  TX.wallpaper = surface(1.25, 256, 256, (g, w, h) => {
    const r = carve(g, 0.009, '#808080');                             // thick embossed paper
    fill(g, w, h, '#8a7445');
    for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(70,48,20,.28)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(200,175,110,.12)'; g.fillRect(x + 12, 0, 8, h); r.fillStyle = '#383838'; r.fillRect(x, 0, 4, h); }
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 64 + (y % 2 ? 48 : 16), cy = y * 64 + 32;
      g.fillStyle = 'rgba(92,46,22,.62)';
      r.fillStyle = '#d8d8d8'; r.strokeStyle = '#b8b8b8'; r.lineWidth = 4;
      for (let a = 0; a < 6; a++) for (const q of [g, r]) { q.beginPath(); q.ellipse(cx + Math.cos(a * 1.047) * 8, cy + Math.sin(a * 1.047) * 8, 7, 4, a * 1.047, 0, 7); q.fill(); }
      r.fillStyle = '#ffffff'; r.beginPath(); r.arc(cx, cy, 5, 0, 7); r.fill(); r.beginPath(); r.moveTo(cx, cy + 12); r.quadraticCurveTo(cx + 9, cy + 22, cx, cy + 32); r.stroke();
      g.fillStyle = 'rgba(200,160,80,.7)'; g.beginPath(); g.arc(cx, cy, 4, 0, 7); g.fill();
      g.strokeStyle = 'rgba(60,66,30,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy + 12); g.quadraticCurveTo(cx + 9, cy + 22, cx, cy + 32); g.stroke();
    }
    stains(g, w, h, 9); drips(g, w, h, 12, '40,25,10'); grain(g, w, h, 26);
  });
  TX.parquet = surface(1.5, 256, 256, (g, w, h) => {
    const c = ['#5d3c1f', '#6b4726', '#513319', '#63421f'], r = carve(g, 0.011, '#000000');
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let i = 0; i < 4; i++) {
      g.fillStyle = c[Math.floor(rnd() * 4)];
      const X = x * 64, Y = y * 64, v = (x + y) % 2;
      v ? g.fillRect(X + i * 16, Y, 15, 63) : g.fillRect(X, Y + i * 16, 63, 15);
      const tall = 175 + Math.floor(rnd() * 80); r.fillStyle = `rgb(${tall},${tall},${tall})`; v ? r.fillRect(X + i * 16 + 1, Y + 1, 13, 61) : r.fillRect(X + 1, Y + i * 16 + 1, 61, 13);
    }
    g.globalCompositeOperation = 'destination-over'; fill(g, w, h, '#1d1007'); g.globalCompositeOperation = 'source-over';
    stains(g, w, h, 8, '15,8,2', 0.3); grain(g, w, h, 22);
  });
  TX.ceiling = surface(2, 128, 128, (g, w, h) => { const r = carve(g, 0.012, '#c0c0c0'); stains(r, w, h, 12, '0,0,0', 0.2, 0.1); fill(g, w, h, '#837c69'); r.strokeStyle = '#000'; g.strokeStyle = 'rgba(40,32,20,.55)'; for (let i = 0; i < 2; i++) { let x = rnd() * w, y = rnd() * h; for (const q of [g, r]) { q.lineWidth = q === r ? 2 : 1; q.beginPath(); q.moveTo(x, y); } for (let k = 0; k < 9; k++) { x += rnd() * 12 - 2; y += rnd() * 12 - 6; g.lineTo(x, y); r.lineTo(x, y); } g.stroke(); r.stroke(); } stains(g, w, h, 5, '70,50,20', 0.3); grain(g, w, h, 18); });
  TX.concrete = surface(2, 128, 128, (g, w, h) => { fill(g, w, h, '#5d5b55'); stains(g, w, h, 8, '20,20,18', 0.3); const r = carve(g, 0.016); for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, q = 1 + rnd() * 3; r.fillStyle = '#202020'; r.fillRect(x, y, q, q); g.fillStyle = 'rgba(20,18,14,.5)'; g.fillRect(x, y, q, q); } grain(g, w, h, 34); });
  TX.wood = surface(1, 128, 128, (g, w, h) => {
    fill(g, w, h, '#5a3116');
    for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(${rnd() > 0.5 ? '25,10,2' : '140,84,42'},${0.12 + rnd() * 0.25})`; g.lineWidth = 1 + rnd() * 2; const y = rnd() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y + rnd() * 9 - 4, 88, y + rnd() * 9 - 4, w, y); g.stroke(); }
    carve(g, 0.004); grain(g, w, h, 16);
  });
  // Old grey boards, sawn roughly: long grain, a few knots and cracks
  TX.board = surface(1, 128, 128, (g, w, h) => {
    fill(g, w, h, '#6f6656');
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${rnd() > 0.45 ? '30,24,18' : '160,148,124'},${0.1 + rnd() * 0.22})`; g.fillRect(rnd() * w - 20, Math.floor(rnd() * h), 20 + rnd() * 80, 1 + rnd() * 2); }
    for (let i = 0; i < 6; i++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = '#3a3025'; g.beginPath(); g.ellipse(x, y, 5, 2.5, 0, 0, 7); g.fill(); g.fillStyle = '#221a13'; g.fillRect(x - 1, y - 1, 3, 2); }
    carve(g, 0.004); grain(g, w, h, 16);
  });
  TX.lightwood = surface(1, 128, 128, (g, w, h) => {
    fill(g, w, h, '#8d6d43');
    for (let i = 0; i < 36; i++) { g.fillStyle = `rgba(60,34,12,${0.06 + rnd() * 0.16})`; g.fillRect(rnd() * w, 0, 1 + rnd() * 2, h); }
    carve(g, 0.004); stains(g, w, h, 4); grain(g, w, h, 16);
  });
  TX.doorpaint = surface(1.25, 128, 128, (g, w, h) => { fill(g, w, h, '#8f8871'); stains(g, w, h, 6, '60,40,16', 0.3); drips(g, w, h, 8, '50,34,14'); grain(g, w, h, 18); });
  TX.tiles = surface(1.25, 256, 256, (g, w, h) => {
    fill(g, w, h, '#2e342f'); const r = carve(g, 0.012, '#000000');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = rnd() * 16; g.fillStyle = `rgb(${116 + v},${134 + v},${122 + v})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); const tall = 190 + Math.floor(rnd() * 65); r.fillStyle = `rgb(${tall},${tall},${tall})`; r.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
      if (rnd() > 0.86) { const cx = x * 32 + (rnd() > 0.5 ? 0 : 32), cy = y * 32 + (rnd() > 0.5 ? 0 : 32), q = 9 + rnd() * 9; for (const [k, col] of [[r, '#3a3a3a'], [g, '#5b5546']]) { k.save(); k.beginPath(); k.rect(x * 32 + 1, y * 32 + 1, 30, 30); k.clip(); k.fillStyle = col; k.beginPath(); k.moveTo(cx - q, cy); k.lineTo(cx, cy - q); k.lineTo(cx + q, cy); k.lineTo(cx, cy + q); k.fill(); k.restore(); } }
      g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(x * 32 + 3, y * 32 + 3, 12, 2);
      if (rnd() > 0.93) { g.strokeStyle = 'rgba(20,24,20,.7)'; g.beginPath(); g.moveTo(x * 32 + rnd() * 30, y * 32); g.lineTo(x * 32 + rnd() * 30, y * 32 + 30); g.stroke(); }
    }
    stains(g, w, h, 8, '56,44,14', 0.28); drips(g, w, h, 12, '66,40,12'); grain(g, w, h, 12);
  });
  TX.lino = surface(2, 256, 256, (g, w, h) => {
    const r = carve(g, 0.006, '#e0e0e0'); stains(r, w, h, 8, '0,0,0', 0.35, 0.1); r.fillStyle = '#000'; for (let i = 0; i < 8; i++) { r.fillRect(i * 32 - 1, 0, 2, h); r.fillRect(0, i * 32 - 1, w, 2); }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#7d745c' : '#4a2b22'; g.fillRect(x * 32, y * 32, 32, 32); }
    stains(g, w, h, 10, '14,10,5', 0.34); grain(g, w, h, 20);
  });
  // Landing: green oil paint below, dirty whitewash above. One tile = the whole wall height.
  // Staircase of a panel block: whitewash above, thick green oil paint below, cracks, and paint that came off in flakes
  TX.landing = surface(2.6, 512, 512, (g, w, h) => {
    const edge = Math.round(h * 0.46), dirt = (y0, y1, c, a) => { const f = g.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, `rgba(${c},0)`); f.addColorStop(1, `rgba(${c},${a})`); g.fillStyle = f; g.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0)); };
    fill(g, w, h, '#a19c84'); g.fillStyle = '#40604c'; g.fillRect(0, edge, w, h - edge);
    // the brush: short strokes in all directions above, long vertical ones below
    for (let i = 0; i < 420; i++) { const x = rnd() * w, y = rnd() * edge, q = rnd() * 3.1, l = 14 + rnd() * 34; g.strokeStyle = `rgba(${rnd() > 0.5 ? '190,184,160' : '118,110,88'},${0.1 + rnd() * 0.14})`; g.lineWidth = 3 + rnd() * 5; for (const o of [-w, 0, w]) { g.beginPath(); g.moveTo(x + o, y); g.lineTo(x + o + Math.cos(q) * l, Math.min(edge - 4, y + Math.sin(q) * l)); g.stroke(); } }
    for (let i = 0; i < 230; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '92,128,100' : '26,44,34'},${0.08 + rnd() * 0.16})`; g.fillRect(rnd() * w, edge + rnd() * (h - edge) * 0.8, 3 + rnd() * 4, 40 + rnd() * 160); }
    dirt(edge * 0.5, 0, '40,34,22', 0.4); dirt(h * 0.76, h, '14,16,12', 0.6);                      // soot under the ceiling, dirt from shoes near the floor
    const r = carve(g, 0.014, '#b8b8b8'); r.fillStyle = '#d8d8d8'; r.fillRect(0, edge, w, h - edge); r.fillStyle = '#fff'; r.fillRect(0, edge - 4, w, 12);
    for (let i = 0; i < 160; i++) { r.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.16)'; r.fillRect(rnd() * w, rnd() * edge, 6 + rnd() * 18, 4 + rnd() * 10); }
    g.fillStyle = '#22352a'; g.fillRect(0, edge - 4, w, 5); g.fillStyle = '#6d8a72'; g.fillRect(0, edge + 1, w, 4); g.fillStyle = '#2b4435'; g.fillRect(0, edge + 5, w, 3);      // painted edge: dark line, light on its rim
    // Flakes: a ragged hole through the paint. Light rim on the lower side, shadow on the upper side, old plaster inside
    const flake = (x, y, size, wide, inside) => {
      const n = 11, pts = Array.from({ length: n }, (_, k) => { const q = k / n * 6.283, z = size * (0.55 + rnd() * 0.6); return [Math.cos(q) * z * wide, Math.sin(q) * z]; });
      for (const o of [-w, 0, w]) { const path = (c, dx, dy, k = 1) => { c.beginPath(); pts.forEach(([p, q], i) => c[i ? 'lineTo' : 'moveTo'](x + o + p * k + dx, y + q * k + dy)); c.closePath(); c.fill(); };
        g.fillStyle = '#c9c3a6'; path(g, 1, 3.5); g.fillStyle = '#18201a'; path(g, 0, -2); g.fillStyle = inside; path(g, 0, 1.5, 0.94); r.fillStyle = '#303030'; path(r, 0, 0); }
    };
    for (const [x, y, z, k] of [[60, 0.9, 17, 1.5], [96, 0.95, 11, 1.7], [205, 0.8, 9, 1.2], [330, 0.93, 21, 1.6], [372, 0.88, 9, 1], [455, 0.97, 13, 2]]) flake(x, h * y, z, k, '#7f7864');
    for (const [x, z] of [[402, 11], [424, 6], [498, 9]]) flake(x, edge + 9, z, 1.8, '#8d8670'); flake(418, edge * 0.3, 13, 1.4, '#6e675a'); flake(438, edge * 0.4, 6, 1, '#6e675a');
    // Cracks: they start at a corner of something and split on the way. Only between x = 370 and 512: the chalk drawing (a clue) hangs on the rest
    const crack = (x, y, dir, n) => { for (let i = 0; i < n; i++) { const X = x + Math.cos(dir) * 13, Y = y + Math.sin(dir) * 13; for (const o of [-w, 0, w]) { for (const [ctx, c, d, l] of [[g, 'rgba(214,206,178,.5)', 2.5, 2], [g, '#2c261c', 0, 2], [r, '#202020', 0, 4]]) { ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(x + o + d, y + d); ctx.lineTo(X + o + d, Y + d); ctx.stroke(); } } if (i === Math.floor(n / 2) && n > 5) crack(X, Y, dir + 0.9, Math.floor(n / 2)); x = X; y = Y; dir += (rnd() - 0.5) * 0.9; } };
    crack(418, edge * 0.36, 1.5, 7); crack(486, 10, 1.7, 6); crack(330, h * 0.92, -1.9, 5);
    for (const [x, y, l, k] of [[70, 0, 150, 5], [82, 0, 90, 3], [398, 0, 190, 6], [205, edge + 8, 120, 4]]) { const f = g.createLinearGradient(0, y, 0, y + l); f.addColorStop(0, 'rgba(52,38,18,.55)'); f.addColorStop(1, 'rgba(52,38,18,0)'); g.fillStyle = f; g.fillRect(x, y, k, l); }      // water ran down here
    for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(18,22,18,${0.3 + rnd() * 0.3})`; g.lineWidth = 2 + rnd() * 2; const x = rnd() * w, y = h * (0.62 + rnd() * 0.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + rnd() * 34, y + rnd() * 14 - 7); g.stroke(); }      // scratches from furniture
    grain(g, w, h, 16);
  });
  TX.brick = surface(1, 256, 256, (g, w, h) => {
    fill(g, w, h, '#6b665a'); const r = carve(g, 0.03, '#000000'); stains(r, w, h, 8, '90,90,90', 0.5, 0.1);
    for (let y = 0; y < 12; y++) for (let x = -1; x < 5; x++) { const X = x * 64 + (y % 2) * 32, Y = y * 21.33, v = rnd() * 26, tall = 170 + Math.floor(rnd() * 85); g.fillStyle = `rgb(${112 + v},${58 + v * 0.6},${40 + v * 0.4})`; g.fillRect(X + 2, Y + 2, 60, 17.5); r.fillStyle = `rgb(${tall},${tall},${tall})`; r.fillRect(X + 3, Y + 3, 58, 15.5); }
    stains(g, w, h, 8, '20,14,8', 0.35); grain(g, w, h, 26);
  });
  TX.terrazzo = surface(1.5, 128, 128, (g, w, h) => { fill(g, w, h, '#57534b'); for (let i = 0; i < 420; i++) { g.fillStyle = ['#7c776a', '#38352f', '#8d8371', '#4a3a30'][i % 4]; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } carve(g, 0.005); stains(g, w, h, 5, '15,12,8', 0.35); });
  // Painted steel: scratches, and rust that eats in from small points instead of round stains
  const steel = (g, w, h, paint, light, spots) => {
    fill(g, w, h, paint); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? light : '10,14,14'},${0.05 + rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 12 + rnd() * 60); }
    const r = carve(g, 0.005, '#d0d0d0');
    for (let i = 0; i < spots; i++) {
      const x = rnd() * w, y = rnd() * h, size = 4 + rnd() * 12, wrap = (c, X, Y, p, q) => { for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) c.fillRect(Math.round(X + ox), Math.round(Y + oy), p, q); };
      for (let k = 0; k < 60; k++) { const q = rnd() * 6.283, far = Math.pow(rnd(), 1.6) * size, X = x + Math.cos(q) * far * 1.3, Y = y + Math.sin(q) * far; g.fillStyle = far < size * 0.3 ? '#2f1a10' : far < size * 0.65 ? '#5d3118' : 'rgba(112,66,34,.75)'; wrap(g, X, Y, 2 + rnd() * 2, 2 + rnd() * 2); if (far < size * 0.65) { r.fillStyle = '#5a5a5a'; wrap(r, X, Y, 3, 3); } }
      if (size > 8) for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(86,46,20,${0.2 + rnd() * 0.25})`; wrap(g, x + (rnd() - 0.5) * size, y, 1 + rnd() * 2, 10 + rnd() * 26); }
    }
    for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${light},.4)`; g.lineWidth = 1; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 26 - 6, y + rnd() * 16 - 8); g.stroke(); }
    grain(g, w, h, 14);
  };
  TX.metal = surface(1, 128, 128, (g, w, h) => steel(g, w, h, '#69726e', '170,180,172', 7));
  // The water pipes: plain old steel with soft rust stains and long drips. A fixed seed = always the same stains; afterwards the seed goes on as before
  const was = seed; seed = 1710905256;
  TX.pipe = surface(1, 128, 128, (g, w, h) => { fill(g, w, h, '#68706c'); stains(g, w, h, 7, '90,46,18', 0.36, 0.16); carve(g, 0.004); drips(g, w, h, 8, '92,44,14'); grain(g, w, h, 20); });
  seed = was;
  /* A ceiling of its own for every room. (The same seed trick, so nothing else in the game moves.) */
  { const keep = seed; seed = 4711; paintCeilings(); seed = keep; }
  TX.safe = surface(1, 128, 128, (g, w, h) => { steel(g, w, h, '#33443f', '128,150,138', 4); for (let i = 0; i < 260; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(130,152,140,.13)' : 'rgba(0,0,0,.16)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); } });      // hammered paint
  // The same wood as TX.wood, but the grain runs up: for doors and posts
  TX.woodUp = surface(1, 128, 128, (g, w, h) => {
    fill(g, w, h, '#5e3519'); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${rnd() > 0.45 ? '26,10,2' : '150,92,48'},${0.12 + rnd() * 0.24})`; g.lineWidth = 1 + rnd() * 2; const x = rnd() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rnd() * 10 - 5, 40, x + rnd() * 10 - 5, 88, x, h); g.stroke(); }
    for (let i = 0; i < 3; i++) { const x = rnd() * w, y = rnd() * h; for (const [k, col] of [[9, 'rgba(26,10,2,.35)'], [5.5, 'rgba(150,92,48,.4)'], [3, '#2a1206']]) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, k * 0.55, k, 0, 0, 7); g.fill(); } }
    carve(g, 0.004); grain(g, w, h, 14);
  });
  TX.enamel = surface(1, 128, 128, (g, w, h) => { fill(g, w, h, '#b4ad95'); stains(g, w, h, 5, '110,70,24', 0.25, 0.18); drips(g, w, h, 9, '100,60,22'); grain(g, w, h, 12); });
  TX.fabric = surface(0.5, 64, 64, (g, w, h) => { fill(g, w, h, '#5f3327'); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) if ((x + y) % 8) { g.fillStyle = 'rgba(22,9,6,.4)'; g.fillRect(x, y, 3, 3); } carve(g, 0.008); stains(g, w, h, 4, '15,6,3', 0.35); grain(g, w, h, 20); });
  TX.curtain = surface(0.75, 64, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 0.55 + Math.sin(x / 64 * Math.PI * 8) * 0.35; g.fillStyle = `rgb(${120 * v},${104 * v},${70 * v})`; g.fillRect(x, 0, 1, h); } grain(g, w, h, 18); });
  // Old window curtain: bleached by the light, moth holes, a stained and frayed lower edge (one tile = the whole curtain)
  TX.rag = surface(1.9, 512, 512, (g, w, h) => {
    for (let x = 0; x < w; x += 2) { const v = 0.6 + Math.sin(x / w * Math.PI * 34) * 0.2 + Math.sin(x * 0.021) * 0.12; g.fillStyle = `rgb(${158 * v},${134 * v},${94 * v})`; g.fillRect(x, 0, 2, h); }
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(205,190,150,${0.05 + rnd() * 0.1})`; g.fillRect(rnd() * w, h * 0.25, 6 + rnd() * 26, h); }
    stains(g, w, h, 9, '34,22,10', 0.4, 0.12); const wet = g.createLinearGradient(0, h * 0.02, 0, h * 0.25); wet.addColorStop(0, 'rgba(24,17,9,0)'); wet.addColorStop(1, 'rgba(24,17,9,.75)'); g.fillStyle = wet; g.fillRect(0, h * 0.02, w, h * 0.23);
    grain(g, w, h, 16);
    for (let i = 0; i < 30; i++) {
      const x = rnd() * w, y = rnd() * h, q = 5 + rnd() ** 2 * 17, edge = Array.from({ length: 9 }, (_, k) => [Math.cos(k * 0.7), Math.sin(k * 0.7), 0.55 + rnd() * 0.6]);
      for (const [mode, color, size] of [['source-atop', 'rgba(196,178,132,.55)', q + 5], ['destination-out', '#000', q]]) { g.globalCompositeOperation = mode; g.fillStyle = color; g.beginPath(); for (const [a, b, d] of edge) g.lineTo(x + a * d * size * 0.7, y + b * d * size); g.fill(); }      // a pale frayed rim, then the hole
    }
    g.globalCompositeOperation = 'source-over';
  });
  // Shower curtain: yellowed plastic with mould that climbs up from the hem (one tile = the whole curtain)
  TX.shower = surface(2.2, 512, 512, (g, w, h) => {
    fill(g, w, h, '#8f8a6d'); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '178,172,140' : '88,80,54'},.12)`; g.fillRect(rnd() * w, 0, 2 + rnd() * 9, h); }
    const wet = g.createLinearGradient(0, h, 0, h * 0.45); wet.addColorStop(0, 'rgba(38,36,20,.8)'); wet.addColorStop(1, 'rgba(38,36,20,0)'); g.fillStyle = wet; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const y = h * (0.88 - rnd() ** 2 * 0.55); g.fillStyle = `rgba(20,24,14,${0.2 + rnd() * 0.45})`; g.beginPath(); g.arc(rnd() * w, y, 1 + rnd() * 4, 0, 7); g.fill(); } stains(g, w, h, 7, '96,58,20', 0.25, 0.1); grain(g, w, h, 10);
  });
  TX.cork = surface(0.4, 256, 256, (g, w, h) => { fill(g, w, h, '#86603a'); for (let i = 0; i < 900; i++) { g.fillStyle = ['#5c3d22', '#a57a4c', '#6f4c2c', '#94693f'][i % 4]; const q = 2 + rnd() * 5; g.fillRect(rnd() * w, rnd() * h, q, q * 0.7); } stains(g, w, h, 4, '30,16,6', 0.35); });
  TX.laminate = surface(1, 128, 128, (g, w, h) => { fill(g, w, h, '#5b2f1c'); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(20,6,2,${rnd() * 0.24})`; g.fillRect(rnd() * w, 0, 1 + rnd() * 3, h); } for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(205,170,120,.32)'; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + rnd() * 26 - 13, y + rnd() * 34); g.stroke(); } grain(g, w, h, 14); });
  // Lift cabin: steel kick plate, walnut boards, steel strip, yellowed plastic above. One tile = the whole wall.
  TX.cabin = surface(2.3, 512, 512, (g, w, h) => {
    const m = h / 2.3, y = metres => h - metres * m, seam = w / 4;
    fill(g, w, h, '#86867a'); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '52,48,38' : '186,186,170'},${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * y(1.33), 1 + rnd() * 26, 1); }
    for (let b = 0; b < 8; b++) {                                      // boards, each with its own shade and grain
      const x = b * w / 8, tone = [0, 9, -6, 5, -9, 3, 8, -3][b]; g.fillStyle = `rgb(${74 + tone},${57 + tone * 0.8},${42 + tone * 0.6})`; g.fillRect(x, y(1.28), w / 8, y(0.17) - y(1.28));
      for (let i = 0; i < 13; i++) { const px = x + 3 + rnd() * (w / 8 - 8), bend = rnd() * 7 - 3; g.strokeStyle = `rgba(${rnd() > 0.35 ? '30,14,5' : '150,102,60'},${0.16 + rnd() * 0.24})`; g.lineWidth = 1 + rnd() * 1.5; g.beginPath(); g.moveTo(px, y(1.28)); g.bezierCurveTo(px + bend, y(0.7), px - bend, y(0.4), px + bend * 0.4, y(0.17)); g.stroke(); }
    }
    const r = carve(g, 0.012, '#d8d8d8'); r.fillStyle = '#000'; for (let b = 0; b < 8; b++) r.fillRect(b * w / 8 - 1, y(1.28), 3, y(0.17) - y(1.28)); for (let s = 0; s < 4; s++) r.fillRect(s * seam - 1, 0, 3, y(1.33));
    g.fillStyle = 'rgba(24,12,5,.6)'; for (let b = 0; b < 8; b++) g.fillRect(b * w / 8, y(1.28), 2, y(0.17) - y(1.28)); g.fillStyle = 'rgba(60,42,18,.6)'; for (let s = 0; s < 4; s++) g.fillRect(s * seam, 0, 2, y(1.33));
    const steel = (from, to) => { r.fillStyle = '#fff'; r.fillRect(0, y(to), w, (to - from) * m); g.fillStyle = '#7b807c'; g.fillRect(0, y(to), w, (to - from) * m); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '30,32,30' : '190,196,190'},.12)`; g.fillRect(rnd() * w, y(to) + rnd() * (to - from) * m, 20 + rnd() * 60, 1); } g.fillStyle = 'rgba(210,214,206,.55)'; g.fillRect(0, y(to), w, 2); g.fillStyle = 'rgba(14,12,10,.7)'; g.fillRect(0, y(from) - 2, w, 3); };
    steel(0, 0.17); steel(1.28, 1.34); for (let s = 0; s < 8; s++) for (const q of [0.03, 0.14, 1.31]) { g.fillStyle = '#2a2824'; g.fillRect(s * w / 8 + 14, y(q) - 1, 4, 4); }
    // Years of use: scratches at hand height, soot above, dirt below, hearts and initials
    for (let i = 0; i < 26; i++) { const x = rnd() * w, q = y(0.25 + rnd() * 1.2); g.strokeStyle = `rgba(222,206,168,${0.12 + rnd() * 0.2})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, q); g.lineTo(x + rnd() * 34 - 17, q + rnd() * 20 - 6); g.stroke(); }
    for (let s = 0; s < 4; s++) for (const e of [10, seam - 14]) for (const q of [1.42, 2.2]) { g.fillStyle = '#37342c'; g.fillRect(s * seam + e, y(q), 4, 4); g.fillStyle = '#c9c6b4'; g.fillRect(s * seam + e, y(q), 2, 1); }      // screws
    g.fillStyle = 'rgba(214,190,146,.6)'; g.font = '24px "Bad Script", cursive'; g.fillText('М + П', 40, y(1.12)); g.fillText('1987', 330, y(1.05));
    stains(g, w, h, 4, '60,38,12', 0.16, 0.12); drips(g, w, h, 7, '70,44,16'); const low = g.createLinearGradient(0, y(0.5), 0, h); low.addColorStop(0, 'rgba(12,8,4,0)'); low.addColorStop(1, 'rgba(12,8,4,.55)'); fill(g, w, h, low); grain(g, w, h, 5);
  });
  // Sliding doors: ribbed steel, scratched where hands and trolleys touched it
  TX.liftDoor = surface(1, 256, 256, (g, w, h) => {
    const r = carve(g, 0.02, '#a0a0a0'); fill(g, w, h, '#5d6260');
    for (let i = 0; i < 16; i++) { const x = i * 16; g.fillStyle = '#767b77'; g.fillRect(x + 3, 0, 9, h); g.fillStyle = '#9aa09a'; g.fillRect(x + 3, 0, 1, h); g.fillStyle = '#343836'; g.fillRect(x + 13, 0, 2, h); r.fillStyle = '#fff'; r.fillRect(x + 3, 0, 9, h); r.fillStyle = '#000'; r.fillRect(x + 13, 0, 2, h); }
    for (let i = 0; i < 34; i++) { const x = rnd() * w, y = rnd() * h; g.strokeStyle = `rgba(${rnd() > 0.4 ? '205,210,202' : '30,30,28'},${0.15 + rnd() * 0.25})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 40 - 20, y + rnd() * 22); g.stroke(); }
    drips(g, w, h, 6, '92,50,20'); grain(g, w, h, 9);
  });
  TX.cabinTop = surface(1, 128, 128, (g, w, h) => { fill(g, w, h, '#74746a'); const r = carve(g, 0.006, '#ddd'); for (const [f, q] of [[g, 'rgba(20,16,8,.6)'], [r, '#000']]) { f.fillStyle = q; f.fillRect(0, 0, w, 2); f.fillRect(0, 0, 2, h); } stains(g, w, h, 3, '40,26,10', 0.2, 0.2); grain(g, w, h, 6); });
  // Traditional geometric rug (Chiprovtsi style)
  TX.rug = makeTexture(192, 256, (g, w, h) => {
    fill(g, w, h, '#4b1613'); g.fillStyle = '#17120f'; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = '#6c1f18'; g.fillRect(22, 22, w - 44, h - 44);
    const dia = (x, y, r, c) => { g.fillStyle = c; for (let i = -r; i <= r; i += 4) g.fillRect(x - (r - Math.abs(i)), y + i, 2 * (r - Math.abs(i)), 4); };
    for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { const X = 46 + x * 50, Y = 50 + y * 52; dia(X, Y, 24, '#b08a45'); dia(X, Y, 18, '#1f2c33'); dia(X, Y, 11, '#a5532a'); dia(X, Y, 5, '#d0b377'); }
    for (let i = 14; i < h - 14; i += 12) { g.fillStyle = '#b08a45'; g.fillRect(13, i, 6, 6); g.fillRect(w - 19, i, 6, 6); }
    { const r = carve(g, 0.012); for (let y = 0; y < h; y += 4) { r.fillStyle = 'rgba(0,0,0,.45)'; r.fillRect(0, y, w, 1.5); } }                        // woven rows
    stains(g, w, h, 5, '10,5,3', 0.32); grain(g, w, h, 24);
  }, 1.7 * SURFACE, 2.3 * SURFACE);
  // Machine-woven wall carpet: a stag by a lake at dusk, in few flat colours
  TX.tapestry = makeTexture(232, 180, (g, w, h) => {
    const q = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
    ['#7a4a26', '#8f5c2c', '#a87436', '#b98d49', '#8d8152', '#5c6b52'].forEach((c, i) => q(c, 0, i * 15, w, 16)); q('#1f3436', 0, 88, w, 92);
    g.fillStyle = '#d8b368'; g.beginPath(); g.arc(166, 46, 17, 0, 7); g.fill();
    const pine = (x, y, s, c) => { g.fillStyle = c; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x, y - s * (1 - i * 0.18)); g.lineTo(x + s * (0.13 + i * 0.07), y - s * (0.62 - i * 0.2)); g.lineTo(x - s * (0.13 + i * 0.07), y - s * (0.62 - i * 0.2)); g.fill(); } g.fillRect(x - 2, y - 6, 4, 8); };
    for (let i = 0; i < 17; i++) pine(10 + i * 14, 92 + (i * 5 % 4), 26 + (i * 13 % 17), '#2c4238'); for (const [x, s] of [[24, 74], [50, 58], [208, 80]]) pine(x, 124, s, '#142420');
    for (let i = 0; i < 9; i++) q('#7d7a4c', 132 + (i * 29 % 60), 98 + i * 5, 16 + (i * 7 % 20), 2);                        // the moon on the water
    g.fillStyle = '#3a3f24'; g.beginPath(); g.moveTo(0, 126); g.quadraticCurveTo(80, 112, 150, 138); g.quadraticCurveTo(200, 152, w, 146); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    // The stag
    g.fillStyle = '#6b3a1c'; g.beginPath(); g.ellipse(98, 108, 27, 13, -0.06, 0, 7); g.fill(); for (const [x, y, a, b] of [[76, 112, 6, 30], [84, 114, 5, 26], [112, 112, 5, 30], [119, 110, 5, 28]]) g.fillRect(x, y, a, b);
    g.beginPath(); g.moveTo(112, 104); g.lineTo(122, 74); g.lineTo(133, 76); g.lineTo(126, 110); g.fill(); g.beginPath(); g.ellipse(134, 74, 12, 6.5, 0.25, 0, 7); g.fill(); g.fillStyle = '#b98d49'; g.beginPath(); g.ellipse(96, 116, 17, 5, 0, 0, 7); g.fill(); q('#12100c', 135, 71, 2, 2); q('#12100c', 144, 76, 3, 3);
    g.strokeStyle = '#351a0d'; g.lineWidth = 3; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(127, 69); g.quadraticCurveTo(127 + s * 9, 58, 126 + s * 16, 42); for (const k of [0.35, 0.62]) { g.moveTo(127 + s * 12 * k, 69 - 24 * k); g.lineTo(127 + s * (12 * k + 11), 69 - 24 * k - 9); } g.stroke(); }
    for (let i = 0; i < 40; i++) q(['#59612f', '#7d7a4c', '#232a18'][i % 3], (i * 47) % w, 140 + (i * 31) % 36, 2, 5);
    // Border
    g.strokeStyle = '#5a1a16'; g.lineWidth = 22; g.strokeRect(0, 0, w, h); g.strokeStyle = '#c09a50'; g.lineWidth = 2; g.strokeRect(12, 12, w - 24, h - 24); for (let i = 8; i < w; i += 12) { q('#c09a50', i, 4, 5, 4); q('#c09a50', i, h - 8, 5, 4); } for (let i = 8; i < h; i += 12) { q('#c09a50', 4, i, 4, 5); q('#c09a50', w - 8, i, 4, 5); }
    for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, y, w, 1); } stains(g, w, h, 5, '12,8,4', 0.3); grain(g, w, h, 16);
  }, 1.45 * SURFACE, 1.12 * SURFACE);
  TX.brick = surface(1, 256, 256, (g, w, h) => {
    fill(g, w, h, '#8b8577');
    for (let y = 0; y < 14; y++) for (let x = -1; x < 5; x++) { const v = rnd() * 34 - 12; g.fillStyle = `rgb(${118 + v},${58 + v * 0.7},${42 + v * 0.5})`; g.fillRect(x * 56 + (y % 2) * 28 + rnd() * 3, y * 18.3 + rnd() * 2.5, 50 + rnd() * 3, 14); }
    stains(g, w, h, 7, '20,14,10', 0.3); drips(g, w, h, 9, '150,145,130'); grain(g, w, h, 30);
  });
  TX.plain = surface(1, 128, 128, (g, w, h) => { fill(g, w, h, '#d6d6d6'); stains(g, w, h, 9, '60,50,40', 0.3, 0.16); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '30,25,20'},.22)`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 10, 2); } grain(g, w, h, 60); });
  TX.gingham = surface(0.4, 64, 64, (g, w, h) => { fill(g, w, h, '#c9c0a6'); g.fillStyle = 'rgba(122,30,22,.42)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 16, 0, 8, h); g.fillRect(0, i * 16, w, 8); } stains(g, w, h, 5, '60,40,20', 0.3); grain(g, w, h, 24); });
  TX.cloth = surface(0.5, 64, 64, (g, w, h) => { fill(g, w, h, '#c8c8c8'); for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 2); } carve(g, 0.005); stains(g, w, h, 4, '20,15,10', 0.4); grain(g, w, h, 60); });
}

/* Living room: old plaster with a painted square and a border. Kitchen: varnished boards. Bathroom: paint that peels off above the steam.
   Landing: slabs of raw concrete, with the marks of the planks they were poured on. */
function paintCeilings() {
  const crack = (g, r, x, y, dir, n) => { for (let i = 0; i < n; i++) { const X = x + Math.cos(dir) * 11, Y = y + Math.sin(dir) * 11; for (const [c, color, wide] of [[g, 'rgba(34,26,16,.75)', 1.6], [r, '#202020', 3]]) { c.strokeStyle = color; c.lineWidth = wide; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); } x = X; y = Y; dir += (rnd() - 0.5) * 1.1; } };
  const blob = (c, x, y, size, color) => { c.fillStyle = color; c.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, q = size * (0.55 + rnd() * 0.6); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
  /* A picture that must fit one room: the texture starts at x = 0, z = 0 of the building, so the drawing is moved to where the room is. */
  const moveTo = (dx, dy, ...list) => { for (const { canvas: c } of list) { const copy = document.createElement('canvas'), q = c.getContext('2d'); copy.width = c.width; copy.height = c.height; copy.getContext('2d').drawImage(c, 0, 0); for (const x of [dx - c.width, dx]) for (const y of [dy - c.height, dy]) q.drawImage(copy, x, y); } };
  // One picture for the whole ceiling, 6 x 5 metres: the frame follows the walls, the rose sits above the lamp
  TX.ceilLiving = surface(6, 768, 768, (g, w, H6) => {
    const h = 640, top = 64; fill(g, w, H6, '#857a5e'); g.save(); g.translate(0, top); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '150,138,108' : '92,80,56'},.14)`; g.fillRect(rnd() * w, rnd() * h, 10 + rnd() * 40, 4 + rnd() * 9); }
    const r = carve(g, 0.03, '#9a9a9a'); r.save(); r.translate(0, top); const rail = (d, t, light, high) => { g.lineWidth = t; r.lineWidth = t; g.strokeStyle = light; r.strokeStyle = high; for (const c of [g, r]) c.strokeRect(d, d, w - 2 * d, h - 2 * d); };
    rail(52, 22, '#6a4a30', '#8a8a8a'); rail(70, 10, '#a89a72', '#ffffff'); rail(76, 3, '#4a3d28', '#404040'); rail(36, 6, '#a89a72', '#ffffff');
    for (const [x, y] of [[70, 70], [w - 70, 70], [70, h - 70], [w - 70, h - 70]]) { blob(g, x, y, 1, '#a89a72'); for (const [c, color] of [[g, '#a89a72'], [r, '#ffffff']]) { c.fillStyle = color; c.beginPath(); c.moveTo(x - 22, y); c.lineTo(x, y - 22); c.lineTo(x + 22, y); c.lineTo(x, y + 22); c.fill(); } }
    for (let k = 0; k < 12; k++) for (const [c, color, dark] of [[g, '#a89a72', '#5c4e33'], [r, '#ffffff', '#505050']]) { c.save(); c.translate(w / 2, h / 2); c.rotate(k * Math.PI / 6); c.fillStyle = dark; c.beginPath(); c.ellipse(52, 0, 28, 14, 0, 0, 7); c.fill(); c.fillStyle = color; c.beginPath(); c.ellipse(50, 0, 24, 10, 0, 0, 7); c.fill(); c.restore(); }
    for (const [c, color] of [[g, '#a89a72'], [r, '#ffffff']]) { c.strokeStyle = color; c.lineWidth = 9; c.beginPath(); c.arc(w / 2, h / 2, 92, 0, 7); c.stroke(); }
    for (let i = 0; i < 5; i++) crack(g, r, w * (0.15 + rnd() * 0.7), h * (0.15 + rnd() * 0.7), rnd() * 6, 8); stains(g, w, h, 6, '70,46,16', 0.3); g.restore(); r.restore(); moveTo(w / 2, H6 / 2, g, r); grain(g, w, H6, 14);
  });
  TX.ceilKitchen = surface(1.6, 256, 256, (g, w, h) => {
    const r = carve(g, 0.016, '#000000');
    for (let i = 0; i < 16; i++) { const x = i * 16, v = rnd() * 16; g.fillStyle = `rgb(${124 + v},${118 + v},${92 + v})`; g.fillRect(x, 0, 16, h); g.fillStyle = '#3a3424'; g.fillRect(x, 0, 3, h); r.fillStyle = '#e8e8e8'; r.fillRect(x + 3, 0, 13, h); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(70,54,24,.3)'; g.fillRect(x + 4 + rnd() * 10, rnd() * h, 1.5, 20 + rnd() * 70); } const y = (i * 97) % h; g.fillStyle = '#3a3424'; g.fillRect(x, y, 16, 3); r.fillStyle = '#000'; r.fillRect(x, y, 16, 3); }
    stains(g, w, h, 6, '74,48,12', 0.32); grain(g, w, h, 12);
  });
  TX.ceilBath = surface(2.6, 384, 384, (g, w, h) => {
    fill(g, w, h, '#93998a'); stains(g, w, h, 5, '60,66,40', 0.25); const r = carve(g, 0.018, '#f0f0f0');
    for (let i = 0; i < 9; i++) { const x = 40 + rnd() * (w - 80), y = 40 + rnd() * (h - 80), size = 16 + rnd() * 34; seed += 1; const s = seed; blob(g, x + 2, y + 3, size * 1.12, '#b7bba8'); seed = s; blob(g, x, y, size, '#565248'); seed = s; blob(r, x, y, size, '#303030'); }      // peeled off: light rim, grey plaster under it
    for (let i = 0; i < 340; i++) { const corner = i % 4, far = Math.pow(rnd(), 2) * 130, a = rnd() * 1.57, x = Math.cos(a) * far, y = Math.sin(a) * far; g.fillStyle = `rgba(22,28,16,${0.25 + rnd() * 0.4})`; g.fillRect(corner % 2 ? w - x : x, corner > 1 ? h - y : y, 3 + rnd() * 5, 3 + rnd() * 5); }      // mould grows from the corners
    for (let i = 0; i < 3; i++) crack(g, r, rnd() * w, rnd() * h, rnd() * 6, 7); moveTo(w * 0.769, h * 0.962, g, r); grain(g, w, h, 14);
  });
  TX.ceilLanding = surface(2.5, 384, 384, (g, w, h) => {
    fill(g, w, h, '#5f5d56'); const r = carve(g, 0.022, '#b0b0b0');
    for (let i = 0; i < 12; i++) { const v = Math.floor(rnd() * 26); g.fillStyle = `rgba(${70 + v},${68 + v},${60 + v},.75)`; g.fillRect(0, i * 32, w, 30); r.fillStyle = `rgb(${165 + v * 2},${165 + v * 2},${165 + v * 2})`; r.fillRect(0, i * 32, w, 30); g.fillStyle = 'rgba(20,18,14,.4)'; g.fillRect(0, i * 32 + 30, w, 2); }      // planks
    for (const c of [g, r]) { c.fillStyle = c === g ? '#1c1a16' : '#000'; c.fillRect(0, 0, 7, h); c.fillRect(0, 0, w, 7); } g.fillStyle = 'rgba(150,146,130,.4)'; g.fillRect(7, 0, 3, h); g.fillRect(0, 7, w, 3);                            // joint between two slabs
    for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h, q = 2 + rnd() * 6; r.fillStyle = '#202020'; r.fillRect(x, y, q, q); g.fillStyle = 'rgba(20,18,14,.6)'; g.fillRect(x, y, q, q); }
    for (const [x, y] of [[90, 250], [270, 120]]) { blob(g, x, y, 34, '#38332b'); blob(r, x, y, 30, '#000'); for (let k = -1; k < 2; k++) { g.fillStyle = '#6b3a1c'; g.fillRect(x - 28, y + k * 12, 56, 3); r.fillStyle = '#909090'; r.fillRect(x - 28, y + k * 12, 56, 4); } }                                               // iron bars show where the concrete fell off
    stains(g, w, h, 7, '20,18,12', 0.3); grain(g, w, h, 20);
  });
  // Floors. Bathroom: light eight-sided tiles with small dark squares between their corners. Landing: slabs of terrazzo between strips of brass
  TX.floorBath = surface(1.5, 384, 384, (g, w, h) => {
    fill(g, w, h, '#2b2c28'); const r = carve(g, 0.008, '#000000');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const X = x * 48, Y = y * 48, v = rnd() * 22, c = 14, tone = rnd() > 0.93 ? `rgb(${70 + v},${72 + v},${64 + v})` : `rgb(${110 + v},${115 + v},${102 + v})`;
      for (const [q, color] of [[g, tone], [r, '#e0e0e0']]) { q.fillStyle = color; q.beginPath(); for (const [a, b] of [[c, 2], [46 - c, 2], [46, c], [46, 46 - c], [46 - c, 46], [c, 46], [2, 46 - c], [2, c]]) q.lineTo(X + a, Y + b); q.fill(); }
    }
    for (let y = 0; y <= 8; y++) for (let x = 0; x <= 8; x++) for (const [q, color] of [[g, '#5b2a22'], [r, '#c8c8c8']]) { q.fillStyle = color; q.beginPath(); q.moveTo(x * 48 - 10, y * 48); q.lineTo(x * 48, y * 48 - 10); q.lineTo(x * 48 + 10, y * 48); q.lineTo(x * 48, y * 48 + 10); q.fill(); }
    stains(g, w, h, 7, '40,30,14', 0.34); grain(g, w, h, 12);
  });
  TX.floorLanding = surface(2, 512, 512, (g, w, h) => {
    const field = (x, y, color) => { g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.fillStyle = color; g.fillRect(x, y, 256, 256); for (let i = 0; i < 620; i++) { const a = x + rnd() * 256, b = y + rnd() * 256, q = 3 + rnd() * 6; g.fillStyle = ['#857f6d', '#2f2c27', '#9a917c', '#6b3f30', '#4c5a50'][i % 5]; g.beginPath(); g.moveTo(a, b); g.lineTo(a + q, b + q * 0.3); g.lineTo(a + q * 0.7, b + q); g.lineTo(a - q * 0.2, b + q * 0.7); g.fill(); } g.restore(); };
    field(0, 0, '#5a564b'); field(256, 256, '#5a564b'); field(256, 0, '#4a3b34'); field(0, 256, '#4a3b34');
    const r = carve(g, 0.009, '#d8d8d8'); for (const at of [0, 256]) for (const [c, dark, light] of [[g, '#1f1b14', '#8a6f38'], [r, '#000000', '#ffffff']]) { c.fillStyle = dark; c.fillRect(at, 0, 14, h); c.fillRect(0, at, w, 14); c.fillStyle = light; c.fillRect(at + 4, 0, 7, h); c.fillRect(0, at + 4, w, 7); }
    crack(g, r, 60, 40, 0.7, 13); crack(g, r, 330, 480, -1.2, 10); for (const [x, y, z] of [[262, 250, 26], [120, 170, 15], [420, 340, 19]]) { blob(g, x, y, z, '#5d5546'); blob(r, x, y, z * 0.9, '#666'); }      // broken places
    stains(g, w, h, 8, '30,24,15', 0.17); grain(g, w, h, 10);
  });
}

/* ---- Pictures that depend on CONFIG (these are the clues) ---- */

/* Portrait: a man whose head is a birdcage with a clock inside. */
function drawPortrait(g, w, h, awake) {
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#39443f'); sky.addColorStop(0.55, '#8d7b4f'); sky.addColorStop(0.62, '#2b3530'); sky.addColorStop(1, '#12100c');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1b211c'; for (let i = 0; i < 16; i++) { const x = i * w / 15, b = h * 0.6; g.beginPath(); g.moveTo(x - 14, b); g.lineTo(x, b - 26 - (i * 37 % 34)); g.lineTo(x + 14, b); g.fill(); }
  g.fillStyle = 'rgba(190,165,100,.2)'; for (let i = 0; i < 9; i++) g.fillRect(12 + i * 23 % w, h * (0.64 + i * 0.03), 44, 2);
  const cx = w / 2, cy = h * 0.36, r = w * 0.24;
  g.fillStyle = '#17130f'; g.beginPath(); g.moveTo(w * 0.1, h); g.quadraticCurveTo(w * 0.12, h * 0.64, cx - 20, h * 0.6); g.lineTo(cx + 20, h * 0.6); g.quadraticCurveTo(w * 0.88, h * 0.64, w * 0.9, h); g.fill();
  g.fillStyle = '#b9ac8c'; g.beginPath(); g.moveTo(cx - 16, h * 0.6); g.lineTo(cx, h * 0.82); g.lineTo(cx + 16, h * 0.6); g.fill(); g.fillStyle = '#5e1712'; g.fillRect(cx - 4, h * 0.62, 8, h * 0.2);
  g.fillStyle = awake ? '#e0cf9a' : '#a4966c'; g.beginPath(); g.arc(cx, cy, r * 0.74, 0, 7); g.fill();
  g.fillStyle = '#17130f'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 3 ? 2 : 4; g.fillRect(cx + Math.sin(a) * r * 0.62 - q / 2, cy - Math.cos(a) * r * 0.62 - q / 2, q, q); }
  if (awake) {
    const { h: hh, m } = CONFIG.fallTime; g.strokeStyle = '#7d1610'; g.lineCap = 'round';
    for (const [a, len, lw] of [[(hh % 12 + m / 60) * Math.PI / 6, 0.32, 7], [m * Math.PI / 30, 0.55, 4]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * r * len, cy - Math.cos(a) * r * len); g.stroke(); }
  }
  g.strokeStyle = '#6d5a34'; g.lineWidth = 3;
  for (const k of [0.45, 0.8, 1]) { g.beginPath(); g.ellipse(cx, cy, r * k, r * 1.08, 0, 0, 7); g.stroke(); }
  g.fillStyle = '#6d5a34'; g.fillRect(cx - r, cy + r * 0.98, r * 2, 8); g.beginPath(); g.arc(cx, cy - r * 1.18, 8, 0, 7); g.lineWidth = 3; g.stroke();
}

/* Chalk: three groups of circles, one for each wave.
   White LETTER at the lower right = which ring. Yellow NUMBER in a circle = when it sounds. Small x = silent.
   The resonator on the screen (openRings) uses the same places and colours, so the two pictures can be compared. */
function drawChalk(g, w, h, background) {
  const white = 'rgba(236,230,208,.95)', yellow = '#ffcb4d', R = w * 0.171, step = R / 4;
  if (background) { fill(g, w, h, '#2c3d33'); stains(g, w, h, 5, '10,14,10', 0.35); } else g.clearRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = 'butt';
  // Wipe a small round place clean, so that signs do not touch the ring behind them
  const wipe = (x, y, r) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); if (background) fill(g, w, h, '#2c3d33'); else g.clearRect(0, 0, w, h); g.restore(); };
  const number = (n, x, y) => {
    wipe(x, y, step * 0.47); g.strokeStyle = g.fillStyle = yellow; g.lineWidth = 3; g.beginPath(); g.arc(x, y, step * 0.4, 0, 7); g.stroke();
    g.font = `bold ${Math.round(step * 0.68)}px "PT Mono", monospace`; g.fillText(n, x, y + 1);
  };
  CONFIG.waves.forEach((wave, i) => {
    const cx = w * (i * 2 + 1) / 6, cy = h * 0.345;
    for (let ring = 1; ring <= 4; ring++) {
      const r = step * (5 - ring) - step * 0.3, order = wave.indexOf(ring), silent = order < 0, top = cy - (ring === 4 ? 0 : r);
      // A silent ring is dashed and about 70% as bright. On the wall it cannot be half transparent: makeTexture() erases that.
      g.strokeStyle = silent ? (background ? 'rgba(230,226,208,.7)' : '#cdc9b4') : white; g.lineWidth = silent ? 5 : 4; g.setLineDash(silent ? [12, 10] : []);
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.setLineDash([]);
      if (silent) { const s = step * 0.2; wipe(cx, top, step * 0.36); g.lineWidth = 5; g.beginPath(); g.moveTo(cx - s, top - s); g.lineTo(cx + s, top + s); g.moveTo(cx + s, top - s); g.lineTo(cx - s, top + s); g.stroke(); }
      else number(order + 1, cx, top);
      const at = (ring === 4 ? r + step * 0.28 : r) * Math.SQRT1_2;                       // lower right, on the ring itself
      wipe(cx + at, cy + at, step * 0.38); g.fillStyle = white; g.font = `bold ${Math.round(step * 0.74)}px "PT Mono", monospace`; g.fillText(t('ringNames')[ring - 1], cx + at, cy + at + 1);
    }
    g.fillStyle = white; g.font = `${Math.round(step * 1.2)}px "PT Mono", monospace`; g.fillText('I'.repeat(i + 1), cx, h * 0.755);
  });
  // One line that says what the numbers mean:  1 2 3 = order
  const text = '= ' + t('chalkOrder'); g.font = `${Math.round(step * 1.05)}px "Bad Script", cursive`;
  const wide = g.measureText(text).width, x0 = w / 2 - (wide + step * 3.6) / 2, y = h * 0.92;
  g.fillStyle = white; g.textAlign = 'left'; g.fillText(text, x0 + step * 3.6, y); g.textAlign = 'center';
  for (let n = 1; n <= 3; n++) number(n, x0 + step * (n - 0.5) * 1.1, y);
}

/* Plate above a valve: the Roman numeral, and in chalk: which turn it was (1, 2, 3...). 0 = not turned. */
function drawValvePlate(c, n, turn) {
  fill(c, 96, 128, '#b4ad95'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3a120d'; c.font = 'bold 58px "Oranienbaum", serif'; c.fillText(['I', 'II', 'III', 'IV'][n - 1], 48, 36);
  c.fillStyle = '#3d4a42'; c.fillRect(6, 68, 84, 54);                      // a dark strip to write on
  if (turn) { c.fillStyle = '#f4efdc'; c.font = 'bold 50px "PT Mono", monospace'; c.fillText(turn, 48, 97); }
}

/* Plate: animal on the rim. Only the dove's plate still has bones. */
function drawPlate(c, name) {
  const bones = name === 'bird' ? CONFIG.doveBones : 0, disc = (r, color) => { c.fillStyle = color; c.beginPath(); c.arc(80, 80, r, 0, 7); c.fill(); };
  disc(79, '#d4cbaf'); disc(73, '#5a1a14'); disc(69, '#d4cbaf'); disc(52, '#bdb292');
  c.fillStyle = 'rgba(80,30,10,.35)'; c.beginPath(); c.ellipse(82, 84, 40, 32, 0.4, 0, 7); c.fill(); icon(c, name, 80, 133, 38, '#3a120d');
  for (let b = 0; b < bones; b++) {
    c.save(); c.translate(80 + (b - (bones - 1) / 2) * 23, 70); c.rotate(b % 2 ? 0.12 : -0.12);
    for (const [grow, color] of [[2, '#241509'], [0, '#fff8dd']]) {        // outline first, bone on top
      c.fillStyle = color; c.fillRect(-4 - grow, -20, 8 + grow * 2, 40);
      for (const s of [-1, 1]) for (const q of [-1, 1]) { c.beginPath(); c.arc(q * 4, s * 20, 5 + grow, 0, 7); c.fill(); }
    }
    c.restore();
  }
}

/* Tape box: three scales with a mark = where the TV sliders must be. */
function drawTapebox(g, w, h) {
  fill(g, w, h, '#1c1a17'); g.fillStyle = '#c8b98c'; g.fillRect(w * 0.04, h * 0.07, w * 0.92, h * 0.86);
  g.fillStyle = '#7d1610'; g.fillRect(w * 0.04, h * 0.07, w * 0.92, h * 0.13); g.fillStyle = '#f0e6c4'; g.font = `${h * 0.08}px "PT Mono", monospace`; g.textAlign = 'left'; g.fillText('VHS  1987', w * 0.08, h * 0.165);
  // Three knobs, drawn like the ones on the television. The red arrow is the answer.
  ['tracking', 'hold', 'contrast'].forEach((k, i) => {
    const x = w * (0.2 + i * 0.3), y = h * 0.53, r = h * 0.165, turn = (v, draw) => { g.save(); g.translate(x, y); g.rotate((v / 100 - 0.5) * 1.5 * Math.PI); draw(); g.restore(); };
    g.fillStyle = '#2a1a0e'; for (let n = 0; n <= 10; n++) turn(n * 10, () => g.fillRect(-1.5, -r, 3, n % 5 ? r * 0.16 : r * 0.28));
    g.beginPath(); for (let n = 0; n < 8; n++) g.lineTo(x + Math.cos((n + 0.5) * Math.PI / 4) * r * 0.62, y + Math.sin((n + 0.5) * Math.PI / 4) * r * 0.62); g.closePath(); g.fillStyle = '#8a6a30'; g.fill(); g.strokeStyle = '#2a1a0e'; g.lineWidth = 3; g.stroke();
    turn(CONFIG.tv[k], () => { g.fillStyle = '#b3231a'; g.fillRect(-4, -r * 0.62, 8, r * 0.45); g.beginPath(); g.moveTo(0, -r * 1.02); g.lineTo(-10, -r * 1.02 - 20); g.lineTo(10, -r * 1.02 - 20); g.fill(); });
    g.fillStyle = '#2a1a0e'; g.textAlign = 'center'; g.fillText(['I', 'II', 'III'][i], x, h * 0.86); g.textAlign = 'left';
  });
}
/* Calendar: order of the four symbols (Monday, Tuesday...). */
function drawCalendar(g, w, h) {
  fill(g, w, h, '#d3c59b'); g.fillStyle = '#7d1610'; g.fillRect(0, 0, w, h * 0.16); g.fillStyle = '#f0e6c4'; g.font = `${h * 0.1}px "Oranienbaum", serif`; g.textAlign = 'center'; g.fillText('1987', w / 2, h * 0.12);
  CONFIG.safeSymbols.forEach((s, i) => { const y = h * (0.27 + i * 0.2); g.fillStyle = 'rgba(42,26,14,.35)'; g.fillRect(w * 0.06, y + h * 0.095, w * 0.88, 3); g.fillStyle = '#2a1a0e'; g.font = `${h * 0.1}px "Oranienbaum", serif`; g.fillText(i + 1, w * 0.22, y + h * 0.045); icon(g, s, w * 0.62, y, h * 0.15, '#2a1a0e'); });
}
/* What the lift mirror shows: five places, three of them taken. Left and right are swapped. */
/* The same three signs as in 3D (SIGNS in floors.js): antlers, wings with a cap, a hat with a carp. x = middle of the figure, h = height of the picture */
const drawSign = {
  deer(g, x, h) {
    g.strokeStyle = '#d8c796'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
    for (const s of [-1, 1]) for (const [a, b, c, d] of [[8, 0.2, 26, 0.15], [26, 0.15, 34, 0.05], [18, 0.17, 16, 0.08], [31, 0.09, 44, 0.05]]) { g.moveTo(x + s * a, h * b); g.lineTo(x + s * c, h * d); } g.stroke();
  },
  bird(g, x, h) {
    g.fillStyle = '#cfcab6'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + s * 28, h * 0.42); g.lineTo(x + s * (60 - i * 8), h * (0.42 + i * 0.03)); g.lineTo(x + s * (54 - i * 8), h * (0.76 - i * 0.07)); g.lineTo(x + s * 34, h * 0.6); g.fill(); }
    g.fillRect(x - 24, h * 0.17, 48, h * 0.06); g.fillStyle = '#a8321f'; g.fillRect(x - 9, h * 0.193, 18, 5); g.fillRect(x - 3, h * 0.177, 6, h * 0.045);
  },
  fish(g, x, h) {
    g.fillStyle = '#7c5a34'; g.fillRect(x - 46, h * 0.215, 92, 7); g.fillRect(x - 24, h * 0.15, 48, h * 0.07);
    g.fillStyle = '#a9b0ac'; g.beginPath(); g.ellipse(x + 4, h * 0.6, 42, 15, -0.12, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 32, h * 0.61); g.lineTo(x - 60, h * 0.56); g.lineTo(x - 56, h * 0.67); g.fill(); g.fillStyle = '#111'; g.fillRect(x + 28, h * 0.575, 5, 5);
  },
};
function drawCabin(g, w, h) {
  fill(g, w, h, '#2e2115'); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(10,6,2,${(i * 7 % 5) / 14})`; g.fillRect(i * w / 40, 0, w / 60, h); }
  g.fillStyle = '#15100c'; g.fillRect(0, h * 0.82, w, h * 0.18); g.fillStyle = 'rgba(255,200,120,.16)'; g.beginPath(); g.moveTo(w * 0.3, 0); g.lineTo(w * 0.7, 0); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  for (let i = 0; i < 5; i++) {
    const x = w * (i + 0.5) / 5, taken = CONFIG.hollows.includes(4 - i);
    g.fillStyle = '#c9b88a'; g.beginPath(); g.ellipse(x, h * 0.9, w * 0.07, h * 0.03, 0, 0, 7); g.fill(); if (!taken) continue;
    g.fillStyle = '#0a0807'; g.beginPath(); g.moveTo(x - w * 0.075, h * 0.9); g.lineTo(x - w * 0.07, h * 0.42); g.quadraticCurveTo(x, h * 0.32, x + w * 0.07, h * 0.42); g.lineTo(x + w * 0.075, h * 0.9); g.fill(); g.beginPath(); g.ellipse(x, h * 0.28, w * 0.04, h * 0.085, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(160,20,10,.8)'; g.fillRect(x - w * 0.018, h * 0.27, w * 0.01, 4); g.fillRect(x + w * 0.01, h * 0.27, w * 0.01, 4);
    if (isSolved('offerings')) drawSign[ANSWERS.slots[4 - i]](g, x, h);           // who is who is shown only after the puzzle: before, it would give the answer away
  }
}
