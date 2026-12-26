/* ============================================================
   WORLD – scene, lights, rooms, furniture.
   Every interactive 3D object also gets a hidden HTML element
   ("DOM twin") inside <div id="world">. See events.js for why.
   ============================================================ */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040403);
scene.fog = new THREE.FogExp2(0x070605, 0.1);
const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.05, 30);
camera.rotation.order = 'YXZ';
scene.add(camera);

const W = { doors: {} };              // references to things that move or change
const colliders = [];      // rectangles the player cannot enter

/* ---------- materials ---------- */
/* Four changes to the standard Three.js material:
   1. SHARP, STABLE PIXELS – texture pixels stay hard-edged squares, but their borders are
      blended over one screen pixel, so nothing crawls when the camera moves.
   2. LIGHT PER TEXTURE PIXEL – light and shadow are calculated in the middle of each texture
      pixel, so the edge of a light is made of the same squares as the surface.
   3. LIGHT IN STEPS – brightness is rounded to a few levels, with a checker pattern between
      them. The pattern sits on the surface, not on the screen, so it does not slide.
   4. RELIEF – surfaces with a height map are not flat. For every pixel the shader walks along the
      line of sight INTO the surface until it hits something, so the gaps between tiles are really
      deep, near edges hide what is behind them, and all of it shifts when you walk past. */
const PIXEL_GLSL = `
  uniform float uSteps;
  #ifdef MIXED
    varying float vGloss;
  #endif
  #ifdef RELIEF
    uniform sampler2D uRelief; uniform float uDepth;
  #endif
  vec2 rUv = vec2(0.);                            // where the eye really hits the carved surface
  vec4 sharpTex(sampler2D m, vec2 uv, vec2 flatUv) {
    vec2 size = vec2(textureSize(m, 0)), u = uv * size, c = floor(u - .5) + .5, w = max(fwidth(flatUv * size), vec2(1e-4));
    vec2 f = clamp((u - c - .5) / w + .5, 0., 1.);
    return textureGrad(m, (c + f) / size, dFdx(flatUv), dFdy(flatUv));
  }
  float bayer4(vec2 p) { p = mod(p, 4.); vec4 r = p.y < 1. ? vec4(0,8,2,10) : p.y < 2. ? vec4(12,4,14,6) : p.y < 3. ? vec4(3,11,1,9) : vec4(15,7,13,5); return ((p.x < 1. ? r.x : p.x < 2. ? r.y : p.x < 3. ? r.z : r.w) + .5) / 16.; }
  vec2 toTexel;                                   // from this screen pixel to the middle of its texture pixel
  vec3 onTexel(vec3 v) { vec3 d = dFdx(v) * toTexel.x + dFdy(v) * toTexel.y; return v + d * min(1., .04 / max(length(d), 1e-5)); }
  vec4 onTexel(vec4 v) { return v + dFdx(v) * toTexel.x + dFdy(v) * toTexel.y; }
`;
const steps = { value: 7 };
function material(options = {}) {
  const { shiny = 0, map = TX.plain, mixed = false, ...rest } = options;
  const m = new THREE.MeshPhongMaterial({ map, shininess: shiny ? 40 : 4, specular: shiny ? new THREE.Color(shiny, shiny, shiny).multiplyScalar(0.45) : 0x030303, flatShading: true, ...rest });
  m.userData.tile = map?.userData?.tile || 1;
  if (map?.relief) m.defines = { ...m.defines, RELIEF: '' };
  if (mixed) m.defines = { ...m.defines, MIXED: '' };             // colour and gloss per vertex, see mergeStatic()
  m.onBeforeCompile = s => {
    s.uniforms.uSteps = steps; if (map?.relief) { s.uniforms.uRelief = { value: map.relief }; s.uniforms.uDepth = { value: map.depth }; }
    s.vertexShader = s.vertexShader.replace('void main() {', `#ifdef MIXED
      attribute float gloss; varying float vGloss;
      #endif
      void main() {
      #ifdef MIXED
        vGloss = gloss;
      #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
#ifdef MIXED
 if (vGloss > .001) { material.specularColor = vec3(vGloss * .45); material.specularShininess = 40.; }
#endif
`)
      .replace('void main() {', PIXEL_GLSL + `void main() {
        toTexel = vec2(0.);
        #ifdef USE_MAP
          rUv = vMapUv;
          #ifdef RELIEF
            // Position and texture change per screen pixel -> how the texture moves along any direction in space
            vec3 P = -vViewPosition, p1 = dFdx(P), p2 = dFdy(P), Nf = normalize(cross(p1, p2)), eye = normalize(P); vec2 u1 = dFdx(vMapUv), u2 = dFdy(vMapUv);
            vec3 r1 = cross(p2, Nf), r2 = cross(Nf, p1); float det0 = dot(p1, r1), into = max(-dot(eye, Nf), .3), near = 1. - smoothstep(3.5, 6.5, length(P)), high = 1.; vec2 slope = vec2(0.);
            if (abs(det0) > 1e-12 && near > 0.) {
              vec3 along = (eye - Nf * dot(eye, Nf)) / into; vec2 walk = (u1 * dot(along, r1) + u2 * dot(along, r2)) / det0 * uDepth * near;
              // Seen straight on, the ray hardly moves sideways: 6 steps show the same as 14.
              float k = 0., before = 0., n = into > .85 ? 6. : into > .6 ? 9. : 14.;
              for (int i = 0; i < 14; i++) { high = textureLod(uRelief, vMapUv + walk * k, 0.).r; if (k >= 1. - high || float(i) >= n) break; before = k; k += 1. / n; }
              for (int i = 0; i < 4; i++) { float mid = (before + k) * .5; if (mid >= 1. - textureLod(uRelief, vMapUv + walk * mid, 0.).r) k = mid; else before = mid; }
              rUv = vMapUv + walk * min(k, 1.); high = textureLod(uRelief, rUv, 0.).r;
              vec2 cell = 1. / vec2(textureSize(uRelief, 0));
              slope = vec2(textureLod(uRelief, rUv + vec2(cell.x, 0.), 0.).r - textureLod(uRelief, rUv - vec2(cell.x, 0.), 0.).r, textureLod(uRelief, rUv + vec2(0., cell.y), 0.).r - textureLod(uRelief, rUv - vec2(0., cell.y), 0.).r) / (2. * cell) * uDepth * near;
            }
          #endif
          vec2 tuv = rUv * vec2(textureSize(map, 0)), gx = dFdx(vMapUv) * vec2(textureSize(map, 0)), gy = dFdy(vMapUv) * vec2(textureSize(map, 0)), dd = floor(tuv) + .5 - tuv; float det = gx.x * gy.y - gx.y * gy.x;
          if (abs(det) > 1e-7) toTexel = clamp(vec2(dd.x * gy.y - dd.y * gy.x, dd.y * gx.x - dd.x * gx.y) / det, -60., 60.);
        #endif`)
      .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'sharpTex(map, rUv, vMapUv)') + `
#ifdef RELIEF
 diffuseColor.rgb *= mix(1., mix(.42, 1.06, high), near);   // little light reaches the gaps
#endif
`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef RELIEF
 if (abs(det0) > 1e-12) { vec3 tilt = (r1 * dot(slope, u1) + r2 * dot(slope, u2)) / det0; float len = length(tilt); normal = normalize(normal - tilt * min(1., 1.2 / max(len, 1e-4)) * faceDirection); }
#endif
`)
      .replace('#include <emissivemap_fragment>', THREE.ShaderChunk.emissivemap_fragment.replace('texture2D( emissiveMap, vEmissiveMapUv )', 'sharpTex(emissiveMap, vEmissiveMapUv, vEmissiveMapUv)'))
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin
        .replace(/(getPointLightInfo|getSpotLightInfo)\([^;]*;/g, '$& directLight.visible = directLight.visible && dot(geometryNormal, directLight.direction) > 0.;')   // a surface that faces away gets nothing from this lamp: skip its shadow and its light
        .replace(/RE_Direct\(/g, 'if (directLight.visible) RE_Direct(')
        .replace('- vViewPosition', '- onTexel(vViewPosition)').replace(/vSpotLightCoord\[ i \]/g, 'onTexel(vSpotLightCoord[ i ])').replace(/vPointShadowCoord\[ i \]/g, 'onTexel(vPointShadowCoord[ i ])'))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { vec3 lum = vec3(.3, .59, .11); float lit = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, lum) / max(dot(diffuseColor.rgb, lum), .004);
          float level = sqrt(max(lit, 0.) * 3.2) * uSteps, d = .5;
          #ifdef USE_MAP
            d = bayer4(floor(rUv * vec2(textureSize(map, 0))));
          #endif
          level = min(floor(level + mix(.5, d, .6)), uSteps * 1.5); float k = level * level / (uSteps * uSteps * 3.2) / max(lit, 1e-4);
          reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; }`);
  };
  return m;
}
const MAT = {};
function createMaterials() {
  const add = (name, map, extra) => { MAT[name] = material({ map: TX[map], ...extra }); };
  add('wallpaper', 'wallpaper'); add('parquet', 'parquet', { shiny: 0.13 }); add('ceiling', 'ceiling'); add('ceilLiving', 'ceilLiving'); add('ceilKitchen', 'ceilKitchen', { shiny: 0.16 }); add('ceilBath', 'ceilBath'); add('ceilLanding', 'ceilLanding'); add('floorBath', 'floorBath', { shiny: 0.3 }); add('floorLanding', 'floorLanding', { shiny: 0.2 }); add('concrete', 'concrete'); add('slat', 'parquet', { shiny: 0.13 }); MAT.slat.color.setRGB(1.75, 1.6, 1.35);      // the loose slats: the same wood, but lighter
  add('wood', 'wood', { shiny: 0.14 }); add('lightwood', 'lightwood', { shiny: 0.06 }); add('door', 'doorpaint', { shiny: 0.1 });
  add('tiles', 'tiles', { shiny: 0.28 }); add('lino', 'lino', { shiny: 0.12 }); add('landing', 'landing', { shiny: 0.12 }); add('terrazzo', 'terrazzo', { shiny: 0.15 });
  add('cabin', 'cabin', { shiny: 0.16 }); add('liftDoor', 'liftDoor', { shiny: 0.3 }); add('cabinTop', 'cabinTop', { shiny: 0.1 });
  add('brick', 'brick', { color: 0xa89c90 }); add('metal', 'metal', { shiny: 0.3 }); add('pipe', 'pipe', { shiny: 0.3 }); add('enamel', 'enamel', { shiny: 0.35 }); add('fabric', 'fabric'); add('curtain', 'curtain', { side: THREE.DoubleSide }); add('laminate', 'laminate', { shiny: 0.2 }); add('rag', 'rag', { side: THREE.DoubleSide, alphaTest: 0.5 }); add('shower', 'shower', { side: THREE.DoubleSide, shiny: 0.25 }); add('cork', 'cork'); add('hem', 'plain', { color: 0x5a1a14 });
  const tint = (name, color, extra) => { const m = MAT[name] = material({ color, ...extra }); if (!extra || Object.keys(extra).join() === 'shiny') m.userData.tint = extra?.shiny || 0; };      // plain colours can share one material
  MAT.mixed = material({ vertexColors: true, mixed: true });
  tint('black', 0x1b1916, { shiny: 0.3 }); tint('dark', 0x2c251f); tint('brass', 0xb58a3c, { shiny: 0.6 }); tint('chrome', 0xa9aeab, { shiny: 0.8 }); tint('bone', 0xe6dab5, { shiny: 0.2 });
  tint('white', 0xd2ccb6, { shiny: 0.25 }); tint('red', 0x97241c, { shiny: 0.25 }); tint('paper', 0xd6c89f); tint('green', 0x3c5542); tint('coat', 0x2b2620, { map: TX.cloth }); tint('skin', 0x94806a);
  tint('water', 0xa8b8b0, { transparent: true, opacity: 0.6, shiny: 0.8 }); tint('wine', 0x6b221b); tint('moss', 0x39492f); tint('tan', 0x6a4a2b); tint('ink', 0x323c47); tint('card', 0x8b6c48); tint('tape', 0xb3a26a); tint('soot', 0x100f0e, { shiny: 0 }); tint('tie', 0x4a0d0a, { shiny: 0 }); tint('felt', 0x37312b); tint('leather', 0x2c211a, { shiny: 0 }); tint('riderEye', 0xb01e10, { emissive: 0x8a1408 }); tint('gilt', 0x6e5a34, { shiny: 0.3 });      // book covers, old gold
  tint('canvas', 0xa08c68); tint('rust', 0x4a2412); MAT.safe = material({ map: TX.safe, shiny: 0.3 }); MAT.woodUp = material({ map: TX.woodUp, shiny: 0.14 }); MAT.locker = material({ map: TX.metal, color: 0xb4cad6, shiny: 0.25 });
  tint('leaf', 0x3a4d25, { side: THREE.DoubleSide }); tint('glass', 0x9db0a4, { transparent: true, opacity: 0.16, shiny: 0.9 });
  tint('brine', 0x7d8238, { transparent: true, opacity: 0.6, shiny: 0.6 }); tint('hidden', 0, { visible: false });
}

/* ---------- small building blocks ---------- */
function mesh(parent, geometry, mat, x, y, z) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = !mat.transparent && mat.visible !== false;
  parent.add(m);
  return m;
}
/* Box: x,z = centre, y = BOTTOM. The texture is repeated by real size in metres.
   Two boxes that end in exactly the same plane would flicker into each other (the graphics card cannot tell which one is in front).
   So every new box is a hair bigger than the one before it, at most half a millimetre: then one of them always wins. */
let boxes = 0;
function box(parent, w, h, d, mat, x, y, z, worldUV = false) {
  const hair = (boxes++ % 13) * 0.00008, geo = new THREE.BoxGeometry(w + hair, h + hair, d + hair), p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, s = mat.userData.tile;
  const [ox, oy, oz] = worldUV ? [x, y + h / 2, z] : [0, h / 2, 0];
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i) + ox, Y = p.getY(i) + oy, Z = p.getZ(i) + oz;
    if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, Z / s, Y / s); else if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, X / s, Z / s); else uv.setXY(i, X / s, Y / s);
  }
  return mesh(parent, geo, mat, x, y + h / 2, z);
}
/* Round shapes: stretch the texture to real size, so its pixels match the boxes. */
function realUV(geo, around, high, mat) { const uv = geo.attributes.uv, s = mat.userData.tile; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around / s, uv.getY(i) * high / s); return geo; }
const cyl = (parent, r1, r2, h, mat, x, y, z, sides = 10) => mesh(parent, realUV(new THREE.CylinderGeometry(r1, r2, h, sides), Math.PI * (r1 + r2), Math.max(h, r1), mat), mat, x, y + h / 2, z);
const ball = (parent, r, mat, x, y, z, seg = 8) => mesh(parent, realUV(new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2)), 6.28 * r, 3.14 * r, mat), mat, x, y, z);
/* Flat picture facing +z (own texture, no repeating). */
function picture(parent, w, h, tex, x, y, z, extra = {}) { return mesh(parent, new THREE.PlaneGeometry(w, h), material({ map: tex, ...extra }), x, y, z); }
function group(parent, x, y, z, ry = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; }
const FACE = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };   // direction a wall object looks at
function block(x0, z0, x1, z1) { const c = { x0, z0, x1, z1, on: true }; colliders.push(c); return c; }
function solidBox(parent, w, h, d, mat, x, y, z) { block(x - w / 2, z - d / 2, x + w / 2, z + d / 2); return box(parent, w, h, d, mat, x, y, z); }

/* ---------- interactive objects ---------- */
/* Creates the DOM twin of a 3D object. Nesting in the DOM = nesting in the room,
   e.g.  #world > #room-living > #o-cabinet > #o-drawer2                        */
function interactive(id, parentId, object3D, { reach = CONFIG.reach, power = false } = {}) {
  const el = document.createElement('div');
  el.id = 'o-' + id; el.dataset.id = id; el.dataset.reach = reach;
  if (power) el.dataset.power = 'needed';
  document.getElementById(parentId).append(el);
  object3D.userData.el = el;
  return el;
}

/* ---------- room shell ---------- */
const H = 2.6;
function room(name, x0, z0, x1, z1, mats, openings = {}) {
  const g = W[name] = new THREE.Group(); scene.add(g);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, T = 0.1;
  box(g, w + 0.2, 0.1, d + 0.2, mats.floor, cx, -0.1, cz, true); box(g, w + 0.2, 0.1, d + 0.2, mats.ceiling, cx, H, cz, true);
  const side = (horizontal, fixed, a0, a1, holes = []) => {
    const part = (a, b, y, h, solid) => {
      if (b - a < 0.01 || h < 0.01) return;
      const m = (a + b) / 2, l = b - a;
      if (horizontal) box(g, l, h, T, mats.wall, m, y, fixed, true); else box(g, T, h, l, mats.wall, fixed, y, m, true);
      if (!solid) return;
      horizontal ? block(a, fixed - T / 2, b, fixed + T / 2) : block(fixed - T / 2, a, fixed + T / 2, b);
      if (mats.skirting) horizontal ? box(g, l, 0.09, 0.13, mats.skirting, m, 0, fixed) : box(g, 0.13, 0.09, l, mats.skirting, fixed, 0, m);
    };
    let at = a0;
    for (const [a, b, top, sill = 0] of holes) { part(at, a, 0, H, true); part(a, b, 0, sill, true); part(a, b, top, H - top, false); at = b; }
    part(at, a1, 0, H, true);
  };
  side(true, z0 - T / 2, x0 - T, x1 + T, openings.n); side(true, z1 + T / 2, x0 - T, x1 + T, openings.s);
  side(false, x0 - T / 2, z0, z1, openings.w); side(false, x1 + T / 2, z0, z1, openings.e);
  return g;
}
function doorway(parent, x, mat, sill = MAT.wood) {      // frame around a door in an x = const wall, z 0.95 – 1.85
  box(parent, 0.26, 2.14, 0.07, mat, x, 0, 0.92); box(parent, 0.26, 2.14, 0.07, mat, x, 0, 1.88); box(parent, 0.26, 0.08, 1.03, mat, x, 2.08, 1.4);
  loft(parent, [[0.24, 0.9, 0, 0], [0.24, 0.9, 0.004, 0], [0.17, 0.9, 0.018, 0]], sill, x, 0, 1.4, { round: 2 }); for (const z of [1.02, 1.4, 1.78]) for (const s of [-1, 1]) screwHead(parent, x + s * 0.06, 0.018, z);      // threshold: covers the line where two floors meet
}
function doorLeaf(parent, x, mat) {
  const g = group(parent, x, 0, 0.955);
  box(g, 0.05, 2.05, 0.89, mat, 0, 0.03, 0.445);                       // 3 cm of air below it, for the door mat
  for (const s of [-1, 1]) { for (const y of [0.2, 1.15]) loft(group(g, s * 0.024, y + 0.375, 0.445, s * Math.PI / 2), [[0.62, 0.75, 0, 0], [0.54, 0.67, 0.012, 0]], mat, 0, 0, 0, { round: 2, lie: true }); }      // raised panels with sloping edges
  doorHandle(g);
  return g;
}

/* Bone animal figure on a small foot, size = height. Built in models.js. */
function boneFigure(parent, name, x, y, z, size) {
  const g = group(parent, x, y, z); FIGURINE[name](g, material({ map: TX.plain, color: 0xe2d3a6, emissive: 0x2a2416, shiny: 0.25 }), MAT.black); g.scale.setScalar(size); return g;
}

/* The neighbour himself is built in models.js. */
function showNeighbour(x, z, lookX, lookZ) { const n = W.neighbour; game.ghostSeen = game.ghostTime = 0; poseNeighbour(null); n.visible = x !== null; if (x !== null) { n.position.set(x, 0, z); n.rotation.y = Math.atan2(lookX - x, lookZ - z); } }

/* ---------- LIVING ROOM ---------- */
function buildLiving() {
  const g = room('living', -3, -2.5, 3, 2.5, { floor: MAT.parquet, ceiling: MAT.ceilLiving, wall: MAT.wallpaper, skirting: MAT.wood }, { e: [[0.95, 1.85, 2.1]], w: [[-0.1, 1.1, 2.1, 0.95]] });
  const R = 'room-living';
  const rug = picture(g, 1.7, 2.3, TX.rug, 0, 0.012, 0.1); rug.rotation.set(-Math.PI / 2, 0, Math.PI / 2);

  // Cabinet with drawers, books and glass
  const cab = group(g, -0.1, 0, -2.27), c = MAT.wood; interactive('cabinet', R, cab); block(-1.5, -2.5, 1.3, -2.03);
  box(cab, 2.78, 2.04, 0.03, MAT.dark, 0, 0, -0.205);
  for (const x of [-1.385, -0.5, 0.45, 1.385]) box(cab, 0.03, 2.05, 0.45, c, x, 0, 0);
  for (const y of [0.04, 0.82, 1.42]) box(cab, 2.76, 0.03, 0.44, c, 0, y, 0);                      // shelves, between the sides
  box(cab, 2.76, 0.05, 0.4, MAT.dark, 0, 0, 0); prism(cab, [[-0.225, 0], [0.225, 0], [0.235, 0.012], [0.24, 0.03], [0.265, 0.045], [0.27, 0.06], [-0.225, 0.06]], 2.86, c, 0, 2.03, 0);
  [['drawer1', 0.58], ['drawer2', 0.33], ['drawer3', 0.08]].forEach(([id, y]) => {
    const d = W[id] = group(cab, -0.94, y, 0); interactive(id, 'o-cabinet', d);
    loft(d, [[0.84, 0.225, 0, 0.004], [0.84, 0.225, 0.02, 0.004], [0.8, 0.185, 0.032, 0.004]], MAT.lightwood, 0, 0.1125, 0.21, { lie: true, round: 2 }); box(d, 0.8, 0.02, 0.42, c, 0, 0.02, 0.01); for (const s of [-1, 1]) { box(d, 0.02, 0.15, 0.4, c, s * 0.39, 0.02, 0); box(d, 0.03, 0.02, 0.4, MAT.dark, s * 0.415, 0.08, 0); }
    bail(d, 0, 0.115, 0.24); if (id === 'drawer2') cyl(d, 0.014, 0.014, 0.01, MAT.black, 0.3, 0.11, 0.24, 8).rotation.x = Math.PI / 2;
  });
  const tape = W.tapeMesh = group(W.drawer2, 0.05, 0.04, 0.08); box(tape, 0.19, 0.03, 0.11, MAT.black, 0, 0, 0); box(tape, 0.12, 0.004, 0.06, MAT.paper, 0, 0.03, 0);
  const doors = W.cabDoors = group(cab, 0.92, 0.44, 0.21); interactive('cabdoors', 'o-cabinet', doors);      // locked: they only rattle. The group stands on the wide door.
  for (const x of [-0.26, 0.21]) { box(doors, 0.45, 0.74, 0.025, MAT.lightwood, x - 0.92, -0.37, 0); const kx = x + (x < 0 ? 0.19 : -0.19); lathe(doors, [[0.009, 0], [0.009, 0.02], [0.018, 0.03], [0.018, 0.038], [0.01, 0.046]], MAT.brass, kx - 0.92, 0, 0.025, 8, { lie: true }); }
  box(doors, 0.9, 0.74, 0.025, MAT.lightwood, 0, -0.37, 0); box(doors, 1.86, 0.76, 0.02, MAT.hidden, -0.475, -0.38, 0.02);
  // Books: every spine has a colour and somebody's sign. Only one is red AND signed by Mrs. Dove.
  const books = group(cab, -1.35, 0.85, 0.05); interactive('books', 'o-cabinet', books); W.books = {}; let bx = 0.01;
  CONFIG.books.forEach(([w, h, color, sign], i) => {
    const mine = color === 'wine' && sign === 'bird', b = buildBook(books, w, h, 0.2 - (i % 3) * 0.012, MAT[color], bx + w / 2, 0, (i % 3) * 0.006, sign); bx += w + 0.003;
    if (i === CONFIG.books.length - 1) { b.rotation.z = 0.12; b.position.x += 0.04; }                  // the last one leans on the others
    interactive(mine ? 'redbook' : 'book' + i, 'o-books', b); if (mine) W.redbook = b; else W.books['book' + i] = b;
  });
  W.boneBird = boneFigure(cab, 'bird', -0.88, 0.86, 0.02, 0.2); W.boneBird.visible = false;
  const radio = group(cab, 0, 0.85, 0.05); interactive('radio', 'o-cabinet', radio);
  buildRadio(radio);
  for (let i = 0; i < 5; i++) { buildCup(cab, MAT.white, 0.62 + i * 0.15, 0.85, 0, 0.3 + i * 0.5); buildGoblet(cab, MAT.glass, 0.62 + i * 0.15, 1.45, 0); }
  box(cab, 0.9, 0.58, 0.008, MAT.glass, 0.92, 0.84, 0.2);
  let ux = -1.35; for (let i = 0; i < 8; i++) { const w = 0.04 + rnd() * 0.035; buildBook(cab, w, 0.2 + rnd() * 0.16, 0.19, MAT[['tan', 'ink', 'moss', 'dark'][i % 4]], ux + w / 2, 1.45, 0); ux += w + 0.004; }
  W.vase = buildVase(cab, MAT.enamel, -0.05, 1.45, 0); lathe(cab, [[0.06, 0], [0.05, 0.012], [0.015, 0.03], [0.022, 0.08], [0.012, 0.15], [0.03, 0.17], [0.03, 0.18]], MAT.brass, -0.3, 2.09, 0, 9);

  // Television and VCR
  const tv = group(g, 2.72, 0, -1, FACE.west); block(2.42, -1.55, 3, -0.45);
  buildTVStand(tv);
  const vcr = W.vcr = group(tv, 0, 0.45, 0.07); interactive('vcr', R, vcr); chunk(vcr, 0.5, 0.1, 0.36, MAT.black, 0, 0, 0, 0.007); box(vcr, 0.2, 0.03, 0.01, MAT.dark, -0.1, 0.045, 0.18);
  W.vcrLed = box(vcr, 0.07, 0.02, 0.01, material({ color: 0x220000, emissive: 0xff2a12, emissiveIntensity: 1.4 }), 0.15, 0.05, 0.18);
  const set = group(tv, 0, 0.61, 0); interactive('tv', R, set);
  W.tvTexture = makeTexture(64, 48, (c, w, h) => fill(c, w, h, '#111')); buildTV(set);
  W.tvKnobs = [0.46, 0.34, 0.22].map(y => { const k = group(set, 0.3, y, 0.21); cyl(k, 0.03, 0.03, 0.03, MAT.brass, 0, -0.015, 0.015, 8).rotation.x = Math.PI / 2; box(k, 0.008, 0.026, 0.008, MAT.black, 0, 0.002, 0.032); return k; });

  // Sofa, table with the note
  const sofa = group(g, 0, 0, 2.05, FACE.north); block(-1, 1.68, 1, 2.5);
  buildSofa(sofa);
  const table = group(g, 0, 0, 0.72); block(-0.63, 0.39, 0.63, 1.05); buildCoffeeTable(table);
  const letter = group(table, 0.1, 0.452, 0, 0.25); interactive('letter', R, letter); box(letter, 0.21, 0.004, 0.29, MAT.paper, 0, 0, 0);
  const flat = group(letter, 0, 0.0055, 0); flat.rotation.x = -Math.PI / 2; hangPaper(flat, 0.21, 0.29, drawNote('letter'), 0, -0.145, 0, { curl: 0 }); box(letter, 0.34, 0.12, 0.42, MAT.hidden, 0, 0, 0);
  // Your notebook with a pencil on it. It glows softly after the note is closed (main.js).
  const nb = group(table, -0.18, 0.451, 0.03, -0.18); interactive('notebook', R, nb); box(nb, 0.142, 0.012, 0.196, MAT.paper, 0.002, 0.003, 0);
  box(nb, 0.15, 0.003, 0.205, MAT.ink, 0, 0, 0); W.notebook = box(nb, 0.15, 0.003, 0.205, material({ color: 0x232a3a, emissive: 0xffc36a, emissiveIntensity: 0 }), 0, 0.015, 0); box(nb, 0.09, 0.001, 0.045, MAT.paper, 0.01, 0.018, -0.04);
  for (let i = 0; i < 7; i++) box(nb, 0.012, 0.021, 0.006, MAT.chrome, -0.074, 0, -0.084 + i * 0.028); rod(nb, 0.0045, MAT.lightwood, [-0.02, 0.0225, 0.08], [0.05, 0.0225, -0.01], 6); rod(nb, 0.0046, MAT.black, [0.05, 0.0225, -0.01], [0.055, 0.0225, -0.0165], 6);
  box(nb, 0.19, 0.12, 0.26, MAT.hidden, 0, 0, 0);
  lathe(table, [[0.05, 0], [0.066, 0.008], [0.072, 0.03], [0.06, 0.03], [0.048, 0.01]], MAT.glass, -0.36, 0.45, 0.05, 9); for (let i = 0; i < 4; i++) { const f = cyl(table, 0.006, 0.006, 0.05, MAT.white, -0.37 + i * 0.015, 0.465, 0.04 + i * 0.012, 5); f.rotation.set(1.3, i * 1.7, 0); }

  const news = group(table, 0.44, 0.45, -0.06, -0.3); interactive('news', R, news); box(news, 0.27, 0.008, 0.2, MAT.paper, 0, 0, 0); const page = group(news, 0, 0.009, 0); page.rotation.set(-Math.PI / 2, 0, Math.PI); hangPaper(page, 0.27, 0.2, drawNews, 0, -0.1, 0, { curl: 0 }); box(news, 0.27, 0.05, 0.22, MAT.hidden, 0, 0, 0);

  // Portrait and wall rug above the sofa
  const pic = group(g, 0, 1.3, 2.488, FACE.north); interactive('painting', R, pic, { reach: 4 });
  W.portrait = makeTexture(256, 320, (c, w, h) => drawPortrait(c, w, h, false), 0.72 * PAINTED, 0.9 * PAINTED);
  W.look = { painting: null }; W.look.painting = picture(pic, 0.72, 0.9, W.portrait, 0, 0.45, 0.02); moulding(pic, 0.72, 0.9, 0.065, MAT.wood, 0, 0, -0.008, 0.055); moulding(pic, 0.7, 0.88, 0.028, MAT.gilt, 0, 0.01, 0.0, 0.036);
  buildTapestry(g, -1.85, 2.2, 2.49);

  // Clock on the west wall
  const cl = group(g, -2.94, 1.35, -1.25, FACE.east); interactive('clock', R, cl);
  box(cl, 0.36, 0.95, 0.13, MAT.wood, 0, -0.35, 0); box(cl, 0.24, 0.42, 0.01, MAT.black, 0, -0.3, 0.065);
  loft(cl, [[0.36, 0.14, 0, 0.004], [0.42, 0.18, 0.03, 0.004], [0.42, 0.18, 0.045, 0.004], [0.46, 0.21, 0.075, 0.004], [0.46, 0.21, 0.09, 0.004]], MAT.wood, 0, 0.575, 0.01, { round: 2 });                                                        // cornice
  loft(cl, [[0.2, 0.08, -0.13, 0.01], [0.3, 0.13, -0.08, 0.01], [0.32, 0.14, -0.06, 0.01], [0.42, 0.18, -0.02, 0.004], [0.42, 0.18, 0, 0.004]], MAT.wood, 0, -0.35, 0.01, { round: 2 }); ball(cl, 0.028, MAT.brass, 0, -0.5, 0.01, 6);      // the lower end
  cut(cl, [[-0.21, 0], [0.21, 0], [0.21, 0.03], [0.13, 0.05], [0.09, 0.11], [0.045, 0.09], [0.03, 0.06], [-0.03, 0.06], [-0.045, 0.09], [-0.09, 0.11], [-0.13, 0.05], [-0.21, 0.03]], 0.035, MAT.wood, 0, 0.665, 0.07, 0.006);          // carved top, open in the middle
  lathe(cl, [[0.016, 0], [0.022, 0.012], [0.012, 0.024], [0.026, 0.05], [0.02, 0.075], [0.006, 0.105]], MAT.brass, 0, 0.72, 0.07, 7);
  // Face: a ring of minutes, a longer mark every five
  const face = makeTexture(256, 256, (c, w) => {
    fill(c, w, w, '#c9bb8d'); const glow = c.createRadialGradient(128, 128, 60, 128, 128, 128); glow.addColorStop(0, 'rgba(110,70,20,0)'); glow.addColorStop(1, 'rgba(110,70,20,.4)'); c.fillStyle = glow; c.fillRect(0, 0, w, w); c.strokeStyle = c.fillStyle = '#17120c'; c.lineWidth = 3; c.beginPath(); c.arc(128, 128, 108, 0, 7); c.stroke();
    for (let i = 0; i < 60; i++) { c.save(); c.translate(128, 128); c.rotate(i * Math.PI / 30); c.fillRect(i % 5 ? -1.5 : -3.5, -120, i % 5 ? 3 : 7, 12); c.restore(); }
    c.font = '38px "Oranienbaum", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 1.4; for (let i = 1; i <= 12; i++) { const x = 128 + Math.sin(i * Math.PI / 6) * 84, y = 131 - Math.cos(i * Math.PI / 6) * 84; c.fillText(i, x, y); c.strokeText(i, x, y); }      // narrow digits: 10, 11 and 12 have as much air as the others
    c.strokeStyle = '#7d5a24'; c.lineWidth = 3; c.beginPath(); c.arc(128, 128, 46, 0, 7); c.stroke(); c.font = '26px "PT Mono", monospace'; c.fillStyle = '#7d1610'; c.fillText('R', 128, 180); stains(c, w, w, 4);
  }, 0.31 * TINY, 0.31 * TINY);
  mesh(cl, new THREE.CircleGeometry(0.155, 20), material({ map: face, emissive: 0x4a4128, emissiveMap: face }), 0, 0.33, 0.071); lathe(cl, [[0.172, 0], [0.172, 0.012], [0.164, 0.026], [0.156, 0.024], [0.15, 0.006]], MAT.brass, 0, 0.33, 0.064, 18, { lie: true, caps: false });
  const ink = material({ color: 0x0b0806, shiny: 0 }), hand = (z, points) => { const h = group(cl, 0, 0.33, z); cut(h, points, 0.003, ink, 0, 0, 0); return h; };          // spade-shaped hands, so you never mix them up
  W.hourHand = hand(0.078, [[-0.005, -0.016], [0.005, -0.016], [0.006, 0.045], [0.016, 0.058], [0.0, 0.088], [-0.016, 0.058], [-0.006, 0.045]]); W.minuteHand = hand(0.084, [[-0.005, -0.03], [0.005, -0.03], [0.006, 0.09], [0, 0.128], [-0.006, 0.09]]); knobAt(W.minuteHand, 0.013, 0.006, MAT.brass, 0, 0, 0.003, 8);
  W.pendulum = group(cl, 0, 0.1, 0.075); box(W.pendulum, 0.01, 0.29, 0.004, MAT.brass, 0, -0.29, 0); lathe(W.pendulum, [[0.05, 0], [0.05, 0.004], [0.042, 0.007], [0.02, 0.009]], MAT.brass, 0, -0.3, -0.002, 12, { lie: true });
  W.clockDoor = group(cl, -0.13, -0.32, 0.09); box(W.clockDoor, 0.24, 0.44, 0.004, MAT.glass, 0.13, 0.01, 0); cut(W.clockDoor, [[0, 0], [0.26, 0], [0.26, 0.46], [0, 0.46]], 0.018, MAT.wood, 0, 0, 0, 0.004, [[[0.024, 0.024], [0.024, 0.38], [0.07, 0.426], [0.19, 0.426], [0.236, 0.38], [0.236, 0.024]]]); knobAt(W.clockDoor, 0.008, 0.012, MAT.brass, 0.248, 0.22, 0.014, 6);

  // Window that looks into the lift shaft
  const win = group(g, -2.98, 0.95, 0.5, FACE.east); interactive('window', R, win);
  buildShaft(g); box(win, 1.2, 1.15, 0.03, MAT.hidden, 0, 0, 0); box(win, 1.2, 1.15, 0.006, MAT.glass, 0, 0, 0); for (const x of [-0.6, 0, 0.6]) box(win, 0.06, 1.2, 0.06, MAT.white, x, 0, 0.02); for (const y of [-0.03, 1.145]) box(win, 1.26, 0.06, 0.1, MAT.white, 0, y, 0.02);
  // Curtains on rings, tied to the side. The rod rests on two brackets that are screwed to the wall (the wall is 2 cm behind the window's zero).
  rod(win, 0.012, MAT.brass, [-0.95, 1.36, 0.12], [0.95, 1.36, 0.12], 7);
  for (const s of [-1, 1]) {
    lathe(win, [[0.034, 0], [0.034, 0.008], [0.02, 0.014], [0.009, 0.018], [0.009, 0.13]], MAT.brass, s * 0.91, 1.336, -0.02, 8, { lie: true }); tube(win, 0.007, MAT.brass, [[s * 0.91, 1.345, 0.09], [s * 0.91, 1.335, 0.12], [s * 0.91, 1.352, 0.138]], 5, 2); lathe(win, [[0.012, 0], [0.026, 0.02], [0.02, 0.042], [0.006, 0.056]], MAT.brass, s * 0.95, 1.36, 0.12, 8).rotation.z = -s * Math.PI / 2;
    // Nobody has washed them for years. One is still tied, with a torn hem; the other lost its cord and three rings.
    const rag = i => (Math.sin(i * 91.7 + s * 5) * 437.5 % 1 + 1) % 1 * 0.055;
    if (s < 0) drape(win, [[-0.4, -0.87, -0.5, 0.06], [-0.36, -0.87, -0.5, 0.06], [0, -0.865, -0.56, 0.045], [0.22, -0.86, -0.655, 0.03], [0.3, -0.86, -0.69, 0.025], [0.38, -0.86, -0.655, 0.03], [0.6, -0.865, -0.55, 0.045], [1, -0.87, -0.45, 0.05], [1.3, -0.875, -0.42, 0.05], [1.33, -0.875, -0.42, 0.04]], 7, MAT.rag, 0, 0, 0.09, (k, row) => (row === 0 ? -rag(k) + (Math.abs(k - 0.72) < 0.08 ? 0.16 : 0) : row === 1 && Math.abs(k - 0.72) < 0.08 ? 0.14 : 0));
    else drape(win, [[-0.43, 0.4, 0.88, 0.065], [-0.38, 0.4, 0.88, 0.065], [0, 0.375, 0.87, 0.055], [0.5, 0.36, 0.865, 0.06], [1, 0.38, 0.87, 0.05], [1.3, 0.42, 0.875, 0.05], [1.33, 0.42, 0.875, 0.04]], 7, MAT.rag, 0, 0, 0.09, (k, row) => (row === 0 ? -rag(k) : row > 3 ? -Math.max(0, 0.36 - k) * [0.25, 0.5, 0.52][row - 4] : 0));
    if (s < 0) { loft(win, [[0.185, 0.05, 0, OVAL], [0.195, 0.056, 0.015, OVAL], [0.185, 0.05, 0.03, OVAL]], MAT.gilt, s * 0.775, 0.285, 0.1); tube(win, 0.006, MAT.gilt, [[s * 0.865, 0.3, 0.09], [s * 0.9, 0.31, 0.03], [s * 0.905, 0.32, -0.015]], 5, 2); } else tube(win, 0.006, MAT.gilt, [[0.92, 0.33, -0.01], [0.925, 0.3, 0.012], [0.92, 0.12, 0.008], [0.93, 0.02, 0.012]], 5, 2);
    for (let i = 0; i < 7; i++) mesh(win, new THREE.TorusGeometry(0.02, 0.0035, 4, 8), MAT.brass, s * (0.45 + i * 0.066), 1.35, 0.12).rotation.y = Math.PI / 2;
  }
  buildRadiator(win, 9); block(-3, 0, -2.84, 1);

  // Telephone in the corner
  const ph = group(g, -2.62, 0, 2.1, FACE.east + 0.6); block(-3, 1.8, -2.32, 2.5); buildPhoneTable(ph);
  const phone = W.phone = group(ph, 0, 0.65, 0); interactive('phone', R, phone);
  buildPhone(phone);                                                    // models.js
  // Floor lamp, ceiling lamp, plant
  const lamp = group(g, -2.6, 0, -2.1); lathe(lamp, [[0.16, 0], [0.165, 0.01], [0.15, 0.024], [0.07, 0.036], [0.03, 0.06], [0.02, 0.1], [0.013, 0.13], [0.013, 0.6], [0.024, 0.62], [0.024, 0.65], [0.012, 0.67], [0.012, 1.5]], MAT.brass, 0, 0, 0, 10); const shade = cyl(lamp, 0.13, 0.24, 0.27, material({ color: 0xb58a4a, emissive: 0xe08a2e, emissiveIntensity: 0.75, side: THREE.DoubleSide }), 0, 1.42, 0, 10); shade.castShadow = false; block(-2.8, -2.3, -2.4, -1.9); W.shade = shade.material;
  cyl(g, 0.006, 0.006, 0.45, MAT.black, 0, 2.15, 0, 4); lathe(g, [[0.008, 0], [0.02, 0.02], [0.012, 0.035], [0.055, 0.07], [0.065, 0.1], [0.045, 0.135], [0.02, 0.15], [0.012, 0.19]], MAT.brass, 0, 2.06, 0, 9);
  const plant = group(g, 2.66, 0, 2.18); buildPlant(plant, a => Math.min(0.27 / Math.max(0.01, Math.sin(a)), 0.25 / Math.max(0.01, Math.cos(a)))); block(2.46, 1.98, 3, 2.5);      // the leaves stop before the two walls

  // Clutter: newspapers, slippers, boxes, a fallen chair cushion
  for (const [z, turn] of [[1.66, 1.25], [1.83, 1.5]]) buildSlipper(g, MAT.fabric, 1.33, z, turn);
  buildCarton(g, 0.45, 0.35, 0.4, 1.65, 0, 2.2, 0, false); buildCarton(g, 0.36, 0.24, 0.32, 1.65, 0.35, 2.2, 0.25, true); block(1.4, 1.98, 1.9, 2.5);
  doorway(g, 3.1, MAT.door); W.kdoor = doorLeaf(g, 3.1, MAT.door); interactive('kdoor', R, W.kdoor); W.doors.kdoor = { leaf: W.kdoor, x: 3.1, z: 0.955, turn: 0, long: 0.89, shut: 0, open: 1.75 };
}
/* ---------- KITCHEN ---------- */
function buildKitchen() {
  const g = room('kitchen', 3.2, -2.5, 7.2, 2.5, { floor: MAT.lino, ceiling: MAT.ceilKitchen, wall: MAT.tiles, skirting: MAT.dark }, { w: [[0.95, 1.85, 2.1]], e: [[0.95, 1.85, 2.1]], s: [[5.95, 6.85, 2.1]] });
  const R = 'room-kitchen';
  // Fridge
  const fr = group(g, 3.6, 0, -2.14); interactive('fridge', R, fr, { power: true }); block(3.2, -2.5, 3.95, -1.8);
  box(fr, 0.68, 1.62, 0.04, MAT.enamel, 0, 0.04, -0.3); for (const s of [-1, 1]) box(fr, 0.04, 1.62, 0.62, MAT.enamel, s * 0.318, 0.04, 0); for (const y of [0.04, 0.55, 1.1, 1.62]) box(fr, 0.66, 0.04, 0.6, MAT.enamel, 0, y, 0);
  fillFridge(fr);
  W.crankMesh = group(fr, 0, 1.14, 0.12); buildCrank(W.crankMesh); W.crankMesh.scale.setScalar(1.1);
  W.fridgeDoor = group(fr, -0.33, 0, 0.32); loft(W.fridgeDoor, [[0.68, 1.6, 0, 0.03], [0.68, 1.6, 0.045, 0.03], [0.66, 1.58, 0.063, 0.035], [0.62, 1.54, 0.07, 0.04]], MAT.enamel, 0.33, 0.85, -0.035, { lie: true });
  tube(W.fridgeDoor, 0.011, MAT.chrome, [[0.6, 0.98, 0.03], [0.6, 0.99, 0.07], [0.6, 1.06, 0.08], [0.6, 1.24, 0.08], [0.6, 1.31, 0.07], [0.6, 1.32, 0.03]], 6, 2);
  const arrows = makeTexture(64, 96, (c, w, h) => { fill(c, w, h, '#b4ad95'); c.fillStyle = '#8d1b13'; c.beginPath(); c.moveTo(32, 6); c.lineTo(56, 40); c.lineTo(8, 40); c.fill(); c.fillStyle = '#1b2a33'; c.beginPath(); c.moveTo(32, 90); c.lineTo(56, 56); c.lineTo(8, 56); c.fill(); }, 0.2 * DETAIL, 0.3 * DETAIL); picture(W.fridgeDoor, 0.2, 0.3, arrows, 0.33, 1.18, 0.04);

  // Counters, sink, upper cupboards
  const counter = (x0, x1) => { const w = x1 - x0, x = (x0 + x1) / 2; block(x0, -2.5, x1, -1.9); 
    if (x0 > 5) { box(g, w, 0.8, 0.55, MAT.lightwood, x, 0.05, -2.22); chunk(g, w, 0.05, 0.62, MAT.metal, x, 0.85, -2.2, 0.01); }
    else {                                                                // the sink is a real hole in the worktop, so the cupboard under it is hollow too
      box(g, w, 0.68, 0.55, MAT.lightwood, x, 0.05, -2.22); box(g, w, 0.12, 0.02, MAT.lightwood, x, 0.73, -1.955); for (const s of [x0, x1]) box(g, 0.02, 0.12, 0.54, MAT.lightwood, s + (s === x0 ? 0.01 : -0.01), 0.73, -2.22);
      box(g, 4.35 - x0, 0.05, 0.62, MAT.metal, (4.35 + x0) / 2, 0.85, -2.2); box(g, x1 - 4.85, 0.05, 0.62, MAT.metal, (4.85 + x1) / 2, 0.85, -2.2); box(g, 0.5, 0.05, 0.11, MAT.metal, 4.6, 0.85, -1.945); box(g, 0.5, 0.05, 0.14, MAT.metal, 4.6, 0.85, -2.44);
    }
     const n = Math.round(w / 0.5); for (let i = 0; i < n; i++) { const cx = x0 + (i + 0.5) * w / n; box(g, w / n - 0.03, 0.72, 0.02, MAT.lightwood, cx, 0.09, -1.94); pull(g, cx, 0.7, -1.908, 0.12); } };
  counter(3.98, 5.38); counter(6.02, 7.2);
  const sink = group(g, 4.6, 0.86, -2.2); interactive('sink', R, sink); buildKitchenSink(sink); W.drop = lathe(sink, [[0.002, 0.022], [0.008, 0.006], [0.005, 0]].reverse(), material({ color: 0x6b2a10, emissive: 0x3a1206 }), 0, 0.2, 0.002, 6);
  for (const [x, w] of [[4.575, 1.25], [6.68, 1.04]]) { box(g, w, 0.65, 0.32, MAT.lightwood, x, 1.5, -2.34); for (const s of [-1, 1]) { box(g, w / 2 - 0.03, 0.6, 0.02, MAT.lightwood, x + s * w / 4, 1.525, -2.17); pull(g, x + s * 0.05, 1.61, -2.146, 0.1, true); } }
  for (let i = 0; i < 3; i++) buildCup(g, MAT.white, 6.35 + i * 0.16, 0.9, -2.3, 0.4 + i * 0.9, 1.15); chunk(g, 0.32, 0.02, 0.2, MAT.wood, 5.16, 0.9, -2.15, 0.006);

  // Stove: burners, three knobs with animals, oven
  const st = group(g, 5.7, 0, -2.2); interactive('stove', R, st, { power: true }); block(5.38, -2.5, 6.02, -1.88);
  box(st, 0.6, 0.72, 0.03, MAT.enamel, 0, 0.12, -0.27); for (const s of [-1, 1]) box(st, 0.03, 0.72, 0.56, MAT.enamel, s * 0.282, 0.12, 0); box(st, 0.6, 0.12, 0.58, MAT.enamel, 0, 0, 0); box(st, 0.56, 0.02, 0.5, MAT.black, 0, 0.3, 0);
  loft(st, [[0.6, 0.6, 0, 0.008], [0.6, 0.6, 0.16, 0.008], [0.585, 0.585, 0.18, 0.012]], MAT.enamel, 0, 0.7, 0); for (const [x, z] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]]) { cyl(st, 0.1, 0.1, 0.015, MAT.black, x, 0.88, z, 12); }
  W.burners = []; W.knobs = {};
  ['bird', 'fish', 'deer'].forEach((n, i) => {
    const x = (i - 1) * 0.18, k = group(st, x, 0.76, 0.3); interactive('knob-' + n, 'o-stove', k, { power: true });
    const spin = W.knobs[n] = new THREE.Group(); k.add(spin); spin.position.z = 0.02; const body = cyl(spin, 0.03, 0.036, 0.035, MAT.black, 0, 0, 0, 10); body.rotation.x = Math.PI / 2; body.position.set(0, 0, 0); box(spin, 0.008, 0.028, 0.005, MAT.red, 0, 0.002, 0.018); box(k, 0.15, 0.17, 0.06, MAT.hidden, 0, -0.06, 0.02);
    const plate = makeTexture(48, 48, (c, w, h) => { fill(c, w, h, '#b4ad95'); icon(c, n, 24, 24, 44, '#2a1a10'); }, 16, 16); picture(k, 0.055, 0.055, plate, 0, 0.069, 0.002);
    const glow = material({ color: 0x120806, emissive: 0xff3a0c, emissiveIntensity: 0 }); cyl(st, 0.075, 0.075, 0.006, glow, [-0.14, 0.14, -0.14][i], 0.895, [-0.13, -0.13, 0.13][i], 12); W.burners.push(glow);
  });
  const oven = W.oven = group(st, 0, 0.13, 0.29); interactive('oven', 'o-stove', oven, { power: true }); chunk(oven, 0.56, 0.54, 0.035, MAT.enamel, 0, 0, 0, 0.008); box(oven, 0.38, 0.26, 0.01, MAT.black, 0, 0.14, 0.018); rod(oven, 0.012, MAT.chrome, [-0.21, 0.482, 0.05], [0.21, 0.482, 0.05], 7);
  W.boneFish = boneFigure(st, 'fish', 0, 0.33, 0.08, 0.26);
  buildHood(g, 5.7, 1.62, -2.27);
  const rec = group(g, 5.7, 1.12, -2.497); interactive('recipe', R, rec); hangPaper(rec, 0.27, 0.37, drawNote('recipe'), 0, 0, 0.004, { tape: true });

  // Table for three
  const tb = group(g, 5.35, 0, -0.15); interactive('plates', R, tb); block(4.65, -0.57, 6.05, 0.27);
  box(tb, 1.4, 0.04, 0.84, MAT.lightwood, 0, 0.72, 0); for (const x of [-0.62, 0.62]) for (const z of [-0.34, 0.34]) turnedLeg(tb, 0.72, 0.034, MAT.lightwood, x, 0, z);
  Object.keys(CONFIG.tenants).forEach((n, i) => {
    const x = [-0.45, 0, 0.45][i];
    const tex = makeTexture(160, 160, c => drawPlate(c, n), 0.31 * TINY, 0.31 * TINY);
    cyl(tb, 0.138, 0.09, 0.02, MAT.white, x, 0.76, -0.17, 14); const p = mesh(tb, new THREE.CircleGeometry(0.142, 18), material({ map: tex, emissive: 0x2a2519, emissiveMap: tex }), x, 0.783, -0.17); p.rotation.x = -Math.PI / 2;
    box(tb, 0.014, 0.004, 0.1, MAT.chrome, x + 0.175, 0.762, -0.12); box(tb, 0.02, 0.004, 0.1, MAT.chrome, x + 0.175, 0.762, -0.22); box(tb, 0.008, 0.004, 0.13, MAT.chrome, x - 0.175, 0.762, -0.12); for (const q of [-1, 0, 1]) box(tb, 0.005, 0.004, 0.05, MAT.chrome, x - 0.175 + q * 0.009, 0.762, -0.205);
    const ch = group(g, 5.35 + x * 1.06, 0, -0.74 + (i === 1 ? -0.03 : 0), (i - 1) * 0.15); buildChair(ch);
  });
  block(4.7, -0.93, 6, -0.55);
  lathe(tb, [[0.03, 0], [0.034, 0.01], [0.042, 0.12], [0.039, 0.12], [0.03, 0.014]], MAT.glass, -0.2, 0.7625, 0.14, 9); cyl(tb, 0.012, 0.012, 0.12, MAT.bone, 0.05, 0.78, 0.16, 6); lathe(tb, [[0.05, 0], [0.052, 0.006], [0.036, 0.008], [0.016, 0.012], [0.018, 0.03], [0.013, 0.03]], MAT.brass, 0.05, 0.7625, 0.16, 9);

  // South wall: switch, safe, lift log, jars
  const sw = W.switch = group(g, 3.55, 1.15, 2.49, FACE.north); interactive('switch', R, sw); box(sw, 0.1, 0.1, 0.02, MAT.white, 0, 0, 0); W.switchKey = box(sw, 0.04, 0.05, 0.02, MAT.bone, 0, 0.025, 0.012); box(sw, 0.2, 0.2, 0.05, MAT.hidden, 0, -0.05, 0);
  // Safe: a steel box with a thick flange, set into the wall. On the door: keypad, spoked wheel, label.
  const safe = group(g, 4.5, 1.05, 2.42, FACE.north); interactive('safe', R, safe); box(safe, 0.5, 0.5, 0.02, MAT.black, 0, 0, -0.07); for (const s of [-1, 1]) { box(safe, 0.03, 0.5, 0.17, MAT.safe, s * 0.253, 0, 0.005); box(safe, 0.53, 0.03, 0.17, MAT.safe, 0, s > 0 ? 0.492 : -0.022, 0.005); }
  for (const s of [-1, 1]) { chunk(safe, 0.055, 0.6, 0.05, MAT.safe, s * 0.272, -0.052, 0.1, 0.01); chunk(safe, 0.49, 0.053, 0.048, MAT.safe, 0, s > 0 ? 0.495 : -0.051, 0.1, 0.01); }
  for (const y of [0.05, 0.36]) { cyl(safe, 0.02, 0.02, 0.09, MAT.chrome, -0.262, y, 0.135, 6); cyl(safe, 0.013, 0.013, 0.11, MAT.black, -0.262, y - 0.01, 0.135, 5); }
  W.safeDoor = group(safe, -0.24, 0, 0.11); chunk(W.safeDoor, 0.478, 0.48, 0.05, MAT.safe, 0.241, 0.005, 0, 0.014); loft(group(W.safeDoor, 0.241, 0.245, 0.024), [[0.42, 0.42, 0, 0.02], [0.4, 0.4, 0.01, 0.02]], MAT.safe, 0, 0, 0, { round: 2, lie: true });      // a raised panel with sloping edges
  chunk(W.safeDoor, 0.17, 0.18, 0.014, MAT.black, 0.155, 0.145, 0.038, 0.005); for (let i = 0; i < 9; i++) box(W.safeDoor, 0.041, 0.041, 0.016, MAT.bone, 0.105 + (i % 3) * 0.05, 0.1635 + Math.floor(i / 3) * 0.05, 0.048);
  picture(W.safeDoor, 0.15, 0.15, makeTexture(150, 150, c => { c.font = 'bold 30px "PT Mono", monospace'; c.fillStyle = '#1b1210'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 9; i++) c.fillText(i + 1, 25 + (i % 3) * 50, 26 + Math.floor(i / 3) * 50); }, 0.15 * TINY, 0.15 * TINY), 0.155, 0.234, 0.0568, { transparent: true });
  const wheelAt = group(W.safeDoor, 0.355, 0.235, 0.034); lathe(wheelAt, [[0.05, 0], [0.05, 0.008], [0.026, 0.016], [0.022, 0.05], [0.014, 0.056]], MAT.chrome, 0, 0, 0, 8, { lie: true }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, x = Math.cos(a), y = Math.sin(a); rod(wheelAt, 0.0075, MAT.chrome, [x * 0.015, y * 0.015, 0.042], [x * 0.072, y * 0.072, 0.05], 5); ball(wheelAt, 0.015, MAT.black, x * 0.078, y * 0.078, 0.051, 5); }
  hangPaper(W.safeDoor, 0.17, 0.075, drawSticker, 0.241, 0.354, 0.0356, { curl: 0 });
  W.keyMesh = group(safe, 0, 0.022, 0.09); W.keyMesh.rotation.x = -Math.PI / 2; W.keyMesh.scale.setScalar(0.75); box(W.keyMesh, 0.02, 0.14, 0.01, MAT.brass, 0, 0, 0); cyl(W.keyMesh, 0.035, 0.035, 0.01, MAT.brass, 0, 0.14, 0, 8).rotation.x = Math.PI / 2;
  const log = group(g, 5.35, 1.2, 2.485, FACE.north); interactive('ridelog', R, log); hangPaper(log, 0.34, 0.48, drawNote('ridelog'), 0, 0, 0.005); bulldogClip(log, 0.13, 0, 0.462, 0.0);
  const sh = group(g, 3.34, 1.12, 0.27, FACE.east); interactive('jars', R, sh); block(3.15, -0.26, 3.42, 0.8); box(sh, 1.05, 0.03, 0.26, MAT.wood, 0, 0, 0); box(sh, 1.05, 0.03, 0.26, MAT.wood, 0, 0.42, 0); for (const s of [-1, 1]) box(sh, 0.03, 0.75, 0.24, MAT.wood, s * 0.52, 0, 0);
  const jar = (p, x, y, mat) => { const j = group(p, x, y, 0); return [j, buildJar(j, mat)]; };
  for (let i = 0; i < 6; i++) if (i !== 3) jar(sh, -0.42 + i * 0.165, 0.03, i % 2 ? MAT.red : MAT.green); for (let i = 0; i < 4; i++) jar(sh, -0.38 + i * 0.24, 0.45, i % 2 ? MAT.green : MAT.lightwood);
  const [j, lid] = jar(sh, -0.42 + 3 * 0.165, 0.03, MAT.brine); W.jar = j; W.jarLid = lid; interactive('jar', 'o-jars', j); W.fuseMesh = cyl(j, 0.018, 0.018, 0.07, material({ color: 0xd8a040, emissive: 0xffb040, emissiveIntensity: 0.35, shiny: 0.8 }), 0.004, 0.03, 0.008, 6); W.fuseMesh.rotation.z = 0.7;

  const cal = group(g, 4.0, 1.25, 2.497, FACE.north); interactive('calendar', R, cal); W.look.calendar = picture(cal, 0.3, 0.42, makeTexture(300, 420, drawCalendar, 0.3 * TINY, 0.42 * TINY), 0, 0.21, 0.005);
  // Bathroom door (hinges on the left, opens inwards)
  const frame = group(g, 5, 0, 2.6, Math.PI / 2); doorway(frame, 0, MAT.door, MAT.metal); W.bdoor = doorLeaf(frame, 0, MAT.door); interactive('bdoor', R, W.bdoor); W.doors.bdoor = { leaf: W.bdoor, x: 5.955, z: 2.6, turn: Math.PI / 2, long: 0.89, shut: 0, open: -1.7 };

  // Fuse box on the east wall, beside the digits that shine in the dark
  const fb = group(g, 7.18, 1.25, -0.05, FACE.west); interactive('fusebox', R, fb); chunk(fb, 0.54, 0.64, 0.08, MAT.metal, 0, 0, 0, 0.012); box(fb, 0.46, 0.56, 0.02, MAT.black, 0, 0.04, 0.035); border(fb, 0.48, 0.58, 0.016, MAT.metal, 0, 0.03, 0.05, 0.022);
  for (const y of [0.12, 0.5]) { cyl(fb, 0.011, 0.011, 0.06, MAT.chrome, 0.272, y - 0.03, 0.044, 6); chunk(fb, 0.03, 0.05, 0.008, MAT.metal, 0.255, y - 0.025, 0.043, 0.002); }      // hinges of a door that somebody took off
  // Three porcelain fuses in brass sockets, wires to the switches, a copper rail under them
  for (let i = 0; i < 3; i++) { const x = -0.1 + i * 0.1; lathe(fb, [[0.042, 0], [0.042, 0.01], [0.034, 0.016], [0.026, 0.016], [0.024, 0.004]], MAT.brass, x, 0.525, 0.044, 10, { lie: true }); const c = lathe(fb, [[0.026, 0], [0.034, 0.012], [0.036, 0.026], [0.03, 0.032], [0.027, 0.046], [0.016, 0.05]], MAT.white, x, 0.525, 0.05, 10, { lie: true }); if (i === 1) { c.visible = false; W.fuseSlot = c; }
    for (const s of [-1, 1]) tube(fb, 0.0045, [MAT.red, MAT.ink, MAT.canvas][i], [[x + s * 0.02, 0.492, 0.05], [x + s * 0.03, 0.465, 0.06], [-0.148 + i * 0.148 + s * 0.037, 0.45, 0.058], [-0.148 + i * 0.148 + s * 0.037, 0.42, 0.05]], 4, 2); }
  box(fb, 0.43, 0.012, 0.008, MAT.brass, 0, 0.196, 0.047); for (let i = 0; i < 6; i++) knobAt(fb, 0.006, 0.004, MAT.chrome, -0.185 + i * 0.074, 0.202, 0.052, 6);
  W.fuseLed = lathe(fb, [[0.016, 0], [0.016, 0.01], [0.008, 0.018]], material({ color: 0x220000, emissive: 0xff2010, emissiveIntensity: 2 }), 0.19, 0.525, 0.046, 8, { lie: true });
  // Six switches with their amperes, the big lever below them, and the electrician's card on the wall
  W.flags = []; W.breakers = CONFIG.fuse.switches.map((amps, i) => {
    // White lever in a black slot: whatever half stays black is the half it does NOT point to. Above it a flag, green = on.
    const b = group(fb, -0.185 + i * 0.074, 0.26, 0.045); interactive('breaker' + i, 'o-fusebox', b); box(b, 0.062, 0.135, 0.02, MAT.dark, 0, 0, 0); box(b, 0.034, 0.106, 0.004, MAT.black, 0, 0.014, 0.0115); box(b, 0.072, 0.2, 0.07, MAT.hidden, 0, -0.05, 0.03);
    picture(b, 0.058, 0.044, makeTexture(64, 48, (c, w, h) => { fill(c, w, h, '#c9bb8d'); c.fillStyle = '#1a0d08'; c.font = 'bold 42px "PT Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(amps, w / 2, h / 2 + 2); }, 0.058 * TINY * 1.6, 0.044 * TINY * 1.6), 0, -0.032, 0.004, { emissive: 0x2a2618 });
    box(b, 0.044, 0.026, 0.012, MAT.black, 0, 0.139, 0.002); W.flags.push(box(b, 0.038, 0.02, 0.006, material({ color: 0x4a120c, emissive: 0x2a0503 }), 0, 0.142, 0.009));
    const key = group(b, 0, 0.067, 0.012); box(key, 0.022, 0.02, 0.05, MAT.white, 0, -0.01, 0.02); box(key, 0.028, 0.026, 0.012, MAT.white, 0, -0.013, 0.046); key.rotation.x = 0.8; return key;
  });
  const ml = group(fb, 0, 0.09, 0.045); interactive('mainlever', 'o-fusebox', ml); chunk(ml, 0.3, 0.09, 0.02, MAT.metal, 0, 0, 0, 0.006); for (const s of [-1, 1]) { box(ml, 0.026, 0.07, 0.004, MAT.black, s * 0.08, 0.01, 0.011); knobAt(ml, 0.007, 0.004, MAT.chrome, s * 0.135, 0.045, 0.012, 6); } W.mainLever = group(ml, 0, 0.045, 0.03); loft(group(W.mainLever, 0, 0, 0.022, Math.PI / 2), [[0.022, 0.022, -0.105, OVAL], [0.032, 0.032, -0.095, OVAL], [0.028, 0.028, 0, OVAL], [0.032, 0.032, 0.095, OVAL], [0.022, 0.022, 0.105, OVAL]], MAT.red, 0, 0, 0, { lie: true }); for (const s of [-1, 1]) chunk(W.mainLever, 0.014, 0.022, 0.046, MAT.chrome, s * 0.08, -0.011, -0.004, 0.003); box(ml, 0.3, 0.12, 0.08, MAT.hidden, 0, -0.01, 0.02);
  const card = group(g, 7.195, 1.4, 0.45, FACE.west); interactive('loadcard', R, card); hangPaper(card, 0.24, 0.32, drawNote('loadcard'), 0, -0.02, 0.004); for (const s of [-1, 1]) { nail(card, s * 0.108, 0.288, 0.005, s * 0.3); tileCrack(card, s * 0.108, 0.288, -0.004, s); }      // a pin does not go into a tile

  // Digits painted with phosphor: visible only in full darkness
  W.glow = [];
  CONFIG.wallOrder.forEach((symbol, i) => {
    const digit = CONFIG.safeCode[CONFIG.safeSymbols.indexOf(symbol)];
    const tex = makeTexture(64, 128, c => { c.font = '66px "Oranienbaum", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#9dffc0'; c.fillText(digit, 32, 38); icon(c, symbol, 32, 98, 46, '#4fae78'); }, 0.36 * DETAIL, 0.72 * DETAIL);
    const p = mesh(g, new THREE.PlaneGeometry(0.36, 0.72), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, fog: false, depthWrite: false }), 7.19, 1.65 - (i % 2) * 0.25, -1.62 + i * 0.36); p.rotation.y = FACE.west; W.glow.push(p.material);
  });
  // Ceiling tube
  W.tube = material({ color: 0x777770, emissive: 0xdfe8d0, emissiveIntensity: 0 }); box(g, 1.1, 0.05, 0.12, MAT.white, 5.2, 2.55, 0.2); box(g, 1, 0.04, 0.05, W.tube, 5.2, 2.51, 0.2);
  doorway(g, 7.3, MAT.door, MAT.metal); W.fdoor = doorLeaf(g, 7.3, MAT.laminate); interactive('fdoor', R, W.fdoor); W.doors.fdoor = { leaf: W.fdoor, x: 7.3, z: 0.955, turn: 0, long: 0.89, shut: 0, open: 1.75 };
  box(W.fdoor, 0.02, 0.1, 0.2, MAT.brass, 0.03, 1.55, 0.445);
}
const MAT_X = 7.62, MAT_MOVED = 8.02;                                  // where the doormat lies, and where you push it to
function buildCrank(g) { box(g, 0.24, 0.025, 0.03, MAT.chrome, 0, 0, 0); const a = cyl(g, 0.014, 0.014, 0.08, MAT.chrome, -0.11, -0.028, -0.032, 6); a.rotation.x = Math.PI / 2; const b = cyl(g, 0.02, 0.02, 0.1, MAT.wood, 0.11, -0.038, 0.06, 6); b.rotation.x = Math.PI / 2; }

/* ---------- BATHROOM ---------- */
function buildBath() {
  const old = material({ map: TX.tiles, color: 0xe0b3a0, shiny: 0.25 });
  const g = room('bath', 4.6, 2.7, 7.2, 5.3, { floor: MAT.floorBath, ceiling: MAT.ceilBath, wall: old }, { n: [[5.95, 6.85, 2.1]] });
  const R = 'room-bath';
  // Bathtub full of black water
  const tub = group(g, 4.98, 0, 4.3); interactive('tub', R, tub); block(4.6, 3.4, 5.36, 5.2);
  buildTub(tub);
  W.stampMesh = group(tub, 0.05, 0.17, -0.3); chunk(W.stampMesh, 0.13, 0.03, 0.08, MAT.red, 0, 0, 0, 0.006); lathe(W.stampMesh, [[0.034, 0], [0.02, 0.02], [0.014, 0.05], [0.026, 0.075], [0.024, 0.095], [0.01, 0.105]], MAT.wood, 0, 0.03, 0, 8); W.stampMesh.visible = false;
  cyl(tub, 0.015, 0.015, 0.7, MAT.chrome, -0.2, 0.605, -0.845, 7); lathe(tub, [[0.03, 0], [0.026, 0.012], [0.016, 0.02]], MAT.chrome, -0.2, 0.606, -0.845, 8); box(tub, 0.14, 0.03, 0.03, MAT.chrome, -0.14, 0.85, -0.845);
  cyl(g, 0.012, 0.012, 2, MAT.chrome, 5.38, 1.1, 4.3, 5).rotation.x = Math.PI / 2;
  // Sink and mirror
  const sk = group(g, 6.25, 0, 5.06, FACE.north); block(5.95, 4.85, 6.55, 5.3); buildBathSink(sk); W.stream = buildStream(sk); W.stream.visible = false;
  const mir = group(g, 6.25, 1.2, 5.28, FACE.north); interactive('bmirror', R, mir); W.bmirror = mir; box(mir, 0.56, 0.72, 0.02, MAT.dark, 0, 0, 0);
  moulding(mir, 0.54, 0.7, 0.045, MAT.gilt, 0, 0.01, -0.008, 0.045);
  createMirror(mir);                                                    // the glass itself: mirror.js
  // Four valves on four pipes
  W.valves = [];
  for (let i = 0; i < 4; i++) {
    const v = group(g, 7.12, 1.05, 3.2 + i * 0.42, FACE.west); interactive('valve' + (i + 1), R, v); cyl(v, 0.03, 0.03, 2.6, MAT.pipe, 0, -1.05, 0, 7); cyl(v, 0.045, 0.045, 0.09, MAT.pipe, 0, -0.045, 0, 7);
    const wheel = group(v, 0, 0, 0.09); mesh(wheel, new THREE.TorusGeometry(0.085, 0.014, 5, 10), MAT.red, 0, 0, 0); for (const a of [0, Math.PI / 2]) box(wheel, 0.16, 0.016, 0.012, MAT.red, 0, -0.008, 0).rotation.z = a; cyl(v, 0.014, 0.014, 0.1, MAT.metal, 0, -0.05, 0.05, 5).rotation.x = Math.PI / 2;
    const tex = makeTexture(96, 128, c => drawValvePlate(c, i + 1, 0), 0.15 * TINY, 0.2 * TINY); v.userData.plate = picture(v, 0.15, 0.2, tex, 0, 0.27, 0.0365, { emissive: 0, emissiveMap: tex }).material; box(v, 0.158, 0.208, 0.007, MAT.metal, 0, 0.166, 0.032); for (const y of [0.2, 0.31]) cyl(v, 0.036, 0.036, 0.03, MAT.black, 0, y, 0, 8); box(v, 0.3, 0.3, 0.12, MAT.hidden, 0, -0.15, 0.06);
    v.userData.wheel = wheel; v.userData.tex = tex; W.valves.push(v);
  }
  block(7.05, 3.05, 7.2, 4.65);
  const rust = material({ color: 0x8a5228 }); W.rust = [];                // crumbs that fall from the pipe that knocks (updatePipes)
  for (let i = 0; i < 12; i++) { const m = box(g, 0.014, 0.014, 0.014, rust, 0, 0, 0); m.visible = m.castShadow = false; W.rust.push(m); }
  // Small things
  bucketHandle(buildBucket(g, MAT.metal, 0.14, 0.26, 6.9, 0, 4.95), 0.14, 0.26, 1.2); block(6.72, 4.8, 7.2, 5.3); box(g, 0.3, 0.46, 0.012, MAT.fabric, 5.67, 0.98, 5.255); box(g, 0.3, 0.3, 0.012, MAT.fabric, 5.67, 1.14, 5.215); box(g, 0.3, 0.014, 0.05, MAT.fabric, 5.67, 1.435, 5.235); cyl(g, 0.009, 0.009, 0.4, MAT.chrome, 5.67, 1.225, 5.235, 6).rotation.z = Math.PI / 2; for (const x of [5.48, 5.86]) box(g, 0.02, 0.03, 0.07, MAT.chrome, x, 1.41, 5.265);
  W.bathBulb = material({ color: 0x665f50, emissive: 0xe8e0b0, emissiveIntensity: 0 }); ball(g, 0.055, W.bathBulb, 6, 2.47, 4, 7).castShadow = false; cyl(g, 0.05, 0.03, 0.09, MAT.white, 6, 2.51, 4, 8);
}

/* ---------- LANDING + LIFT ---------- */
const drawWallChalk = (c, w, h) => drawChalk(c, w, h, false);            // it has letters and a word, so main.js draws it again when the language changes
function buildLanding() {
  const g = room('landing', 7.4, -2.5, 12.4, 2.5, { floor: MAT.floorLanding, ceiling: MAT.ceilLanding, wall: MAT.landing }, { w: [[0.95, 1.85, 2.1]], n: [[9.5, 10.5, 2.05]], s: [[11.2, 12.2, 2.2]] });
  const R = 'room-landing';
  const sign = (text, size, color, px = 28) => makeTexture(128, 128, c => { c.font = `${size}px "Oranienbaum", serif`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 64, 66); }, px, px);
  const nine = picture(g, 0.9, 0.9, sign('9', 120, '#6d1a12', 0.9 * SURFACE), 12.39, 1.75, 1.45, { transparent: true }); nine.rotation.y = FACE.west;
  // Lift doors
  const ld = group(g, 10, 0, -2.6); interactive('liftdoor', R, ld);
  W.liftL = box(ld, 0.52, 2.05, 0.04, MAT.liftDoor, -0.25, 0, 0); W.liftR = box(ld, 0.52, 2.05, 0.04, MAT.liftDoor, 0.25, 0, 0.0); W.liftBlock = block(9.5, -2.65, 10.5, -2.55);
  // A narrow window in the middle of each door. Inside, the light of the floors slides past it (passLight in intro.js)
  W.passTexture = makeTexture(16, 128, () => {}, 0.1 * TINY, 0.6 * TINY * 0.5); drawPass(null);
  const pane = material({ color: 0x0b0907 }), lit = material({ color: 0x0b0907, emissive: 0xffffff, emissiveMap: W.passTexture, emissiveIntensity: 1.1 });
  for (const m of [W.liftL, W.liftR]) for (const s of [-1, 1]) {        // s = 1: outside, -1: inside the cabin
    box(m, 0.14, 0.64, 0.006, MAT.metal, 0, 0.03, s * 0.021); mesh(m, new THREE.PlaneGeometry(0.1, 0.6), s < 0 ? lit : pane, 0, 0.35, s * 0.0255).rotation.y = s < 0 ? Math.PI : 0;
  }
  for (const s of [-1, 1]) { box(g, 0.1, 2.1, 0.125, MAT.dark, 10 + s * 0.55, 0, -2.5125); box(g, 0.1, 2.1, 0.06, MAT.dark, 10 + s * 0.55, 0, -2.66); } box(g, 1.2, 0.125, 0.24, MAT.dark, 10, 2.045, -2.57);      // the doors slide between the two posts
  W.floorTexture = makeTexture(64, 32, () => {}); drawFloor('-'); picture(g, 0.34, 0.17, W.floorTexture, 10, 2.32, -2.483, { color: 0, emissive: 0xffffff, emissiveMap: W.floorTexture, emissiveIntensity: 1.5 }); box(g, 0.42, 0.24, 0.03, MAT.black, 10, 2.2, -2.5);
  // Generator (left)
  const cb = group(g, 8.55, 0.85, -2.4, 0); interactive('crankbox', R, cb); chunk(cb, 0.55, 0.65, 0.22, MAT.metal, 0, 0, 0, 0.016); box(cb, 0.4, 0.1, 0.006, MAT.black, 0, 0.5, 0.11); border(cb, 0.42, 0.12, 0.014, MAT.chrome, 0, 0.49, 0.114, 0.012); W.gauge = group(cb, -0.18, 0.525, 0.1145); box(W.gauge, 0.36, 0.05, 0.003, material({ color: 0x100a00, emissive: 0xffa21a, emissiveIntensity: 1.3 }), 0.18, 0, 0); W.gauge.visible = false;
  lathe(cb, [[0.075, 0], [0.075, 0.01], [0.062, 0.018], [0.04, 0.02], [0.034, 0.032], [0.022, 0.032], [0.02, 0.008]], MAT.brass, 0, 0.225, 0.108, 10, { lie: true }); box(cb, 0.034, 0.034, 0.004, MAT.black, 0, 0.208, 0.118);      // the socket: a brass ring with a square hole
  const qe = makeTexture(128, 32, (c, w, h) => { fill(c, w, h, '#68706c'); c.font = 'bold 26px "PT Mono", monospace'; c.fillStyle = '#1a0d08'; c.textAlign = 'center'; c.fillText('Q  ↻  E', 64, 25); }, 0.34 * TINY, 0.085 * TINY); picture(cb, 0.34, 0.085, qe, 0, 0.42, 0.112);
  W.crankHandle = group(cb, 0, 0.225, 0.2); const h2 = group(W.crankHandle, 0.11, 0, 0); buildCrank(h2); W.crankHandle.visible = false;
  // Resonator (right)
  // A steel case with a deep round dish; the four rings climb towards the middle like the skin of a loudspeaker. Insulators and cables on top.
  const rs = group(g, 11.35, 1.1, -2.44, 0); interactive('rings', R, rs); chunk(rs, 0.62, 0.74, 0.1, MAT.metal, 0, 0, 0, 0.018); W.ringMeshes = [];
  lathe(rs, [[0.296, 0], [0.296, 0.012], [0.284, 0.026], [0.27, 0.026], [0.262, 0.004]], MAT.black, 0, 0.42, 0.048, 16, { lie: true }); for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; box(rs, 0.013, 0.013, 0.006, MAT.chrome, Math.cos(a) * 0.277, 0.4135 + Math.sin(a) * 0.277, 0.075); }
  for (let i = 1; i <= 4; i++) {
    const m = material({ color: 0x7a5f30, emissive: 0xffa030, emissiveIntensity: 0, shiny: 0.5 }), r = 0.29 - i * 0.058, up = 0.008 + i * 0.011; W.ringMeshes.push(m);
    if (i === 4) lathe(rs, [[0.044, 0], [0.044, up], [0.034, up + 0.012], [0.012, up + 0.02]], m, 0, 0.42, 0.053, 8, { lie: true });
    else lathe(rs, [[r + 0.017, 0], [r + 0.017, up - 0.002], [r + 0.005, up + 0.01], [r - 0.02, up + 0.004], [r - 0.02, 0]], m, 0, 0.42, 0.053, 16, { lie: true, caps: false });      // open at the back, or four discs would lie in one plane
  }
  for (let i = 0; i < 3; i++) box(rs, 0.15, 0.007, 0.005, MAT.black, -0.17, 0.045 + i * 0.022, 0.05); for (const x of [0.06, 0.13, 0.2]) { lathe(rs, [[0.024, 0], [0.024, 0.006], [0.017, 0.01], [0.013, 0.028]], MAT.black, x, 0.067, 0.049, 6, { lie: true }); box(rs, 0.004, 0.014, 0.003, MAT.bone, x, 0.066, 0.078); }
  for (const x of [-0.2, 0, 0.2]) { lathe(rs, [[0.035, 0], [0.022, 0.016], [0.034, 0.032], [0.02, 0.046], [0.028, 0.06], [0.01, 0.074]], MAT.bone, x, 0.738, 0, 7); tube(rs, 0.008, MAT.black, [[x, 0.8, 0], [x, 0.9, -0.01], [x * 0.4, 1.02, -0.03], [x * 0.4, 1.32, -0.03]], 4, 1); }
  for (const s of [-1, 1]) tube(rs, 0.01, MAT.chrome, [[s * 0.308, 0.3, 0], [s * 0.35, 0.32, 0], [s * 0.35, 0.5, 0], [s * 0.308, 0.52, 0]], 4, 1);
  // Mailboxes 1–9
  const mb = group(g, 12.32, 1, -0.6, FACE.west); interactive('mail', R, mb); mailCase(mb); prism(mb, [[-0.07, 0], [0.095, 0], [0.095, 0.012], [-0.07, 0.05]], 1.03, MAT.metal, 0, 0.795, 0); W.box9 = null;
  chunk(mb, 1.05, 0.035, 0.18, MAT.metal, 0, -0.035, 0.012, 0.01); for (const s of [-1, 1]) chunk(mb, 0.03, 0.8, 0.024, MAT.metal, s * 0.485, 0, 0.08, 0.007);      // ledge below, rounded posts at the sides
  for (let i = 0; i < 9; i++) mailDoor(mb, i, -0.32 + (i % 3) * 0.32, 0.54 - Math.floor(i / 3) * 0.25, sign(String(i + 1), 110, i === 8 ? '#c33a26' : '#d8cda8'));
  // Drawings and notice on the south wall
  const ch = group(g, 8.75, 1.05, 2.497, FACE.north); interactive('chalk', R, ch); W.chalkTexture = makeTexture(900, 476, drawWallChalk, 1.7 * TINY, 0.9 * TINY); W.look.chalk = picture(ch, 1.7, 0.9, W.chalkTexture, 0, 0.335, 0.002, { transparent: true, emissive: 0x6a6656, emissiveMap: W.chalkTexture });
  const no = group(g, 10.4, 1.25, 2.485, FACE.north); interactive('notice', R, no); hangPaper(no, 0.4, 0.54, drawNote('notice'), 0, 0, 0.007); for (const s of [-1, 1]) pushPin(no, s * 0.175, 0.518, 0.01); pushPin(no, -0.172, 0.022, 0.01, MAT.brass); noticeBoard(no, 0.52, 0.66, -0.06);
  // Stairs behind a gate, and flat 38 (models.js)
  buildStairs(g);
  cyl(g, 0.01, 0.01, 0.3, MAT.black, 10, 2.3, 0.3, 4); W.bulb = material({ color: 0x665533, emissive: 0xffd9a0, emissiveIntensity: 1.2 }); ball(g, 0.05, W.bulb, 10, 2.27, 0.3, 7).castShadow = false;
  // Left behind by the lift technician: a drum of steel rope with a torn end, and a toolbox
  buildRopeDrum(group(g, 7.86, 0, -2.06, 0.5)); block(7.6, -2.3, 8.12, -1.8); buildToolbox(group(g, 8.42, 0, -2.3, 0.12)); block(8.16, -2.5, 8.7, -2.16);
  // The mat lies a little crooked, a hand away from the threshold. A dark red edge goes around it.
  W.doormat = group(g, MAT_X, 0.003, 1.4, 0.13); interactive('doormat', R, W.doormat); loft(W.doormat, [[0.46, 0.77, 0, 0.03], [0.46, 0.77, 0.013, 0.03], [0.44, 0.75, 0.018, 0.03]], MAT.hem, 0.225, 0, 0); loft(W.doormat, [[0.385, 0.695, 0, 0.02], [0.385, 0.695, 0.008, 0.02], [0.365, 0.675, 0.012, 0.02]], MAT.fabric, 0.225, 0.013, 0);      // the long side lies along the door
  W.wrongKey = group(g, 7.82, 0.006, 1.42, 0.5); box(W.wrongKey, 0.09, 0.006, 0.014, MAT.brass, 0, 0, 0); cyl(W.wrongKey, 0.022, 0.022, 0.006, MAT.brass, -0.055, 0, 0, 8); box(W.wrongKey, 0.016, 0.006, 0.026, MAT.brass, 0.034, 0, 0.012); W.wrongKey.visible = false;

  // Cabin
  const c = W.lift = new THREE.Group(); scene.add(c); const L = 'room-lift', z0 = -4.4, z1 = -2.72;
  box(c, 1.7, 0.1, 1.8, MAT.lino, 10, -0.1, -3.56, true); box(c, 1.7, 0.1, 1.8, MAT.cabinTop, 10, 2.25, -3.56);
  box(c, 0.1, 2.3, 1.8, MAT.cabin, 9.15, 0, -3.56); box(c, 0.1, 2.3, 1.8, MAT.cabin, 10.85, 0, -3.56); box(c, 1.7, 2.3, 0.1, MAT.cabin, 10, 0, z0 - 0.05); for (const s of [-1, 1]) box(c, 0.36, 2.3, 0.06, MAT.cabin, 10 + s * 0.67, 0, z1 + 0.02);
  box(c, 1, 0.005, 0.24, MAT.metal, 10, 0, -2.61); for (const z of [-2.57, -2.63]) box(c, 1, 0.002, 0.012, MAT.black, 10, 0.0045, z);      // steel sill with two grooves for the doors
  cabinTrim(c, z0, z1);
  block(9.1, -4.5, 9.2, -2.6); block(10.8, -4.5, 10.9, -2.6); block(9.1, -4.5, 10.9, -4.4); block(9.1, -2.75, 9.5, -2.6); block(10.5, -2.75, 10.9, -2.6);
  const mir = group(c, 9.21, 1.05, -3.55, FACE.east); interactive('mirror', L, mir); box(mir, 0.7, 0.9, 0.01, material({ color: 0x2b322f, shiny: 1 }), 0, 0, 0); const inside = W.mirrorTexture = makeTexture(640, 800, drawLiftMirror, 0.66 * TINY, 0.85 * TINY); const seen = reflect(mir, 0.66, 0.85, inside, 0, 0.45, 0.007, 0.6); seen.mat.uniforms.glow.value = 0.6; W.look.mirror = seen.mesh;   // you, and the three who are still there box(mir, 0.76, 0.03, 0.02, MAT.chrome, 0, -0.02, 0); box(mir, 0.76, 0.03, 0.02, MAT.chrome, 0, 0.9, 0);
  const pan = group(c, 10.79, 0.95, -3.55, FACE.west); box(pan, 0.8, 0.75, 0.03, MAT.metal, 0, 0, 0); W.slots = [];
  const grin = makeTexture(128, 32, (q, w, h) => { fill(q, w, h, '#0a0605'); q.fillStyle = '#8d8a78'; for (let i = 0; i < 12; i++) q.fillRect(i * 11, i % 2 ? 3 : 7, 8, i % 2 ? 26 : 20); }, 0.6 * DETAIL, 0.15 * DETAIL); picture(pan, 0.6, 0.15, grin, 0, 0.6, 0.02);
  for (let i = 0; i < 5; i++) { const s = group(pan, -0.31 + i * 0.155, 0.2, 0.02); interactive('slot' + i, L, s); box(s, 0.135, 0.24, 0.02, MAT.dark, 0, 0, 0); box(s, 0.125, 0.012, 0.07, MAT.metal, 0, 0.04, 0.04); picture(s, 0.09, 0.09, sign(['I', 'II', 'III', 'IV', 'V'][i], 90, '#3a1a10'), 0, -0.07, -0.002, { transparent: true }); W.slots.push(s); }
  const bd = group(c, 10, 1.05, -4.38, 0); interactive('board', L, bd); clipboard(bd, 0.36, 0.5); hangPaper(bd, 0.3, 0.42, drawBlank, 0, 0.03, 0.013); bulldogClip(bd, 0.11, 0, 0.432, 0.012);
  W.cabinLamp = material({ color: 0x555544, emissive: 0xffc878, emissiveIntensity: 0 }); box(c, 0.6, 0.03, 0.6, W.cabinLamp, 10, 2.21, -3.55);
}
/* Painted over the real reflection */
function drawLiftMirror(c, w, h) { fill(c, w, h, '#241109'); c.save(); c.translate(0, 80); drawCabin(c, w, 400); c.restore(); c.fillStyle = '#15100c'; c.fillRect(0, 470, w, 330); }
/* One little door: bent edges, hinges, a slot under a flap, a number, a name card in a frame, a lock */
function mailDoor(mb, i, x, y, number) {
  const d = group(mb, x - 0.14, y, 0.08); if (i === 8) W.box9 = d; if (i === 3) d.rotation.y = -0.05;                  // the fourth one does not close any more
  chunk(d, 0.28, 0.21, 0.02, MAT.green, 0.14, 0, 0, 0.006); border(d, 0.262, 0.192, 0.012, MAT.green, 0.14, 0.009, 0.0115, 0.006); for (const h of [0.035, 0.15]) cyl(d, 0.006, 0.006, 0.03, MAT.chrome, 0.002, h, 0.012, 5);
  box(d, 0.17, 0.022, 0.002, MAT.black, 0.14, 0.148, 0.0105); prism(d, [[0, 0], [0.014, -0.012], [0.018, -0.01], [0.006, 0.022], [0, 0.022]], 0.18, MAT.metal, 0.14, 0.162, 0.01);      // the flap hangs a little open
  picture(d, 0.11, 0.11, number, 0.14, 0.088, 0.0118, { transparent: true });
  border(d, 0.084, 0.034, 0.005, MAT.chrome, 0.066, 0.016, 0.013, 0.005); box(d, 0.074, 0.024, 0.002, MAT.paper, 0.066, 0.021, 0.0115); if (i % 4 !== 2) box(d, 0.03 + (i * 7 % 4) * 0.008, 0.004, 0.001, MAT.dark, 0.06, 0.031, 0.0128);
  lathe(d, [[0.015, 0], [0.015, 0.004], [0.01, 0.008], [0.009, 0.005]], MAT.brass, 0.25, 0.085, 0.01, 7, { lie: true }); box(d, 0.003, 0.012, 0.002, MAT.black, 0.25, 0.079, 0.0165);
}
/* Mailboxes: a real case around box 9, so there is an empty box behind its door */
function mailCase(mb) {
  for (const [x0, x1, y0, y1] of [[-0.5, 0.185, 0, 0.8], [0.455, 0.5, 0, 0.8], [0.185, 0.455, 0.245, 0.8], [0.185, 0.455, 0, 0.045]]) box(mb, x1 - x0, y1 - y0, 0.14, MAT.metal, (x0 + x1) / 2, y0, 0);
  box(mb, 0.29, 0.22, 0.008, MAT.metal, 0.32, 0.035, -0.064); box(mb, 0.27, 0.003, 0.125, MAT.metal, 0.32, 0.045, 0); box(mb, 0.27, 0.003, 0.125, MAT.dark, 0.32, 0.242, 0); for (const x of [0.1865, 0.4535]) box(mb, 0.003, 0.2, 0.125, MAT.metal, x, 0.045, 0);
  const old = box(mb, 0.15, 0.003, 0.09, MAT.paper, 0.335, 0.049, 0.0); old.rotation.y = 0.35; box(mb, 0.13, 0.003, 0.08, MAT.card, 0.31, 0.052, -0.01).rotation.y = -0.3;      // two leaflets nobody wanted
}
/* Metal strips in the corners, lamp frame, and the floor display above the doors */
function cabinTrim(c, z0, z1) {
  for (const x of [9.212, 10.788]) for (const z of [z0 + 0.012, z1 - 0.022]) chunk(c, 0.024, 2.25, 0.024, MAT.chrome, x, 0, z, 0.007);
  for (const s of [-1, 1]) { chunk(c, 0.7, 0.045, 0.04, MAT.chrome, 10, 2.205, -3.55 + s * 0.32, 0.01); chunk(c, 0.04, 0.045, 0.6, MAT.chrome, 10 + s * 0.32, 2.205, -3.55, 0.01); }
  box(c, 1, 0.27, 0.06, MAT.cabinTop, 10, 1.98, z1 + 0.02); chunk(c, 0.4, 0.2, 0.03, MAT.black, 10, 2.015, z1 - 0.02, 0.008);
  picture(c, 0.32, 0.16, W.floorTexture, 10, 2.115, z1 - 0.037, { color: 0, emissive: 0xffffff, emissiveMap: W.floorTexture, emissiveIntensity: 1.5 }).rotation.y = Math.PI;
}
/* The light in the windows of the doors. at = its middle: 0 = top of the window, 1 = bottom, null = dark */
function drawPass(at) {
  W.passAt = at; W.passTexture.repaint((g, w, h) => {
    fill(g, w, h, '#0b0705'); if (at === null) return;
    const glow = g.createLinearGradient(0, (at - 0.32) * h, 0, (at + 0.32) * h); glow.addColorStop(0, '#0b0705'); glow.addColorStop(0.5, '#ffd796'); glow.addColorStop(1, '#0b0705'); fill(g, w, h, glow);
  });
}
function drawFloor(text) {
  W.floorTexture.userData.text = String(text);                         // for the tests
  const g = W.floorTexture.image.getContext('2d'); fill(g, 64, 32, '#0c0402'); g.fillStyle = '#ff4a1c'; g.font = 'bold 28px "PT Mono", monospace'; g.textAlign = 'center'; g.fillText(text, 32, 26); W.floorTexture.needsUpdate = true;
}

/* ---------- lights ---------- */
function createLights() {
  W.ambient = new THREE.HemisphereLight(0x8a8f86, 0x3a2a1c, 0.34); scene.add(W.ambient);
  const point = (name, color, x, y, z, dist, shadow) => { const l = W[name] = new THREE.PointLight(color, 0, dist, 1.7); l.position.set(x, y, z); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.004; l.shadow.autoUpdate = false; } scene.add(l); };
  point('lampLight', 0xffa04a, -2.6, 1.55, -2.1, 9, true);
  point('tvLight', 0x7fa6c8, 2.1, 0.95, -1, 4.5, false);
  point('kitchenLight', 0xd6e4c4, 5.2, 2.35, 0.2, 8, true);
  point('landingLight', 0xffc888, 10, 2.15, 0.3, 9, true);
  point('cabinLight', 0xffb765, 10, 2, -3.5, 5, false);
  point('bathLight', 0xf0d8a0, 6, 2.3, 4, 5, false);
  W.lampLight.intensity = 9; W.tvLight.intensity = 1.2; W.landingLight.intensity = 7;
  const f = W.flash = new THREE.SpotLight(0xffedc4, 0, 13, 0.64, 0.05, 1.5); f.map = beamTexture(); f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.bias = -0.002; f.shadow.camera.near = 0.15;
  f.position.set(0.18, -0.16, 0.05); f.target.position.set(0, 0, -3); camera.add(f, f.target);
}
/* Room lights cast "frozen" shadows (cheap). Call this when something has moved. */
function refreshShadows() { for (const n of ['lampLight', 'kitchenLight', 'landingLight']) W[n].shadow.needsUpdate = true; }

function buildWorld() { createTextures(); createMaterials(); buildLiving(); buildKitchen(); buildBath(); buildLanding(); buildDetails(); createNeighbour(); buildRide(); buildFloors(); createLights(); mergeStatic(); W.self.traverse(o => { o.raycast = () => {}; }); refreshShadows(); }
