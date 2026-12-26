/* ============================================================
   PAPERS – every note in the rooms is really written: the same sentences
   as in its window, in the chosen language, only with fewer pixels.
   ============================================================ */
const PAPER_PIXELS = 420, PEN = '#1a0f08', RED_PEN = '#8c1f12';          // PAPER_PIXELS = texture pixels per metre
const papers = [];                                                       // [texture, draw function]: painted again when the language changes

/* Writes text into a rectangle. The letters become smaller until everything fits.
   html = a sentence from TEXT: <br> = new line, <em> = red, <b> = heading. */
function writeText(g, html, x, y, w, h, size, font = '"Bad Script", cursive') {
  let red = false, big = false;                                          // they can go on in the next line
  const lines = html.split('<br>').map(line => {                         // a line = words, a word = pieces [text, red?, heading?]
    const words = [[]];
    for (const part of line.split(/(<[^>]+>|\s+)/)) {
      if (/^<\/?em/.test(part)) red = part === '<em>'; else if (/^<\/?b>/.test(part)) big = part === '<b>';
      else if (/^\s+$/.test(part)) words.push([]); else if (part && part[0] !== '<') words.at(-1).push([part, red, big]);
    }
    return words.filter(word => word.length);
  });
  const style = big => { g.font = `${big ? 'bold ' : ''}${size * (big ? 1.25 : 1)}px ${font}`; };
  const pass = draw => {                                                 // draw = false: only measure how high it becomes
    let Y = y;
    for (const words of lines) {
      if (!words.length) { Y += size * 0.55; continue; }
      let X = x; Y += size * 1.12;
      for (const word of words) {
        const wide = word.reduce((sum, [text, , big]) => { style(big); return sum + g.measureText(text).width; }, 0);
        if (X > x && X + wide > x + w) { X = x; Y += size * 1.12; }
        for (const [text, red, big] of word) { style(big); if (draw) { g.fillStyle = g.strokeStyle = red ? RED_PEN : PEN; g.lineWidth = size * 0.055; g.fillText(text, X, Y); g.strokeText(text, X, Y); } X += g.measureText(text).width; }
        X += size * 0.3;
      }
    }
    return Y - y;
  };
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  while (size > 8 && pass(false) > h) size *= 0.96;
  pass(true);
}
/* An old sheet: darker towards the edges, folded once, one corner missing. */
function paintSheet(g, w, h, color = '#d6c89f') {
  fill(g, w, h, color); stains(g, w, h, 3, '90,60,20', 0.16);
  const edge = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) / 2); edge.addColorStop(0, 'rgba(90,58,20,0)'); edge.addColorStop(1, 'rgba(90,58,20,.42)'); g.fillStyle = edge; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(70,45,15,.25)'; g.fillRect(0, h * 0.5, w, h * 0.008); g.fillStyle = 'rgba(255,245,210,.3)'; g.fillRect(0, h * 0.508, w, h * 0.008);
  const c = Math.min(w, h) * 0.12; g.clearRect(w - c, h - c, c, c); g.fillStyle = color; g.fillRect(w - c, h - c, c, c); g.fillStyle = '#a8986c'; g.beginPath(); g.moveTo(w - c, h); g.lineTo(w - c, h - c); g.lineTo(w, h - c); g.fill();      // the corner is folded over ...
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(w - c, h); g.lineTo(w, h); g.lineTo(w, h - c); g.fill(); g.globalCompositeOperation = 'source-over';                                                            // ... so behind it there is nothing
}
/* The sentences of a note without the HTML around them (the list of the last ride becomes lines). */
const plainNote = key => noteBody(key).replace(/<b class="[^"]*">(.*?)<\/b><span>/g, '$1.  ').replace(/<\/li>|<\/ol>|<\/span>(?!<\/li>)/g, '<br>').replace(/<(?!br|em|\/em|b>|\/b>)[^>]*>/g, '');
const drawNote = key => (g, w, h) => {
  paintSheet(g, w, h); const m = w * 0.08;
  writeText(g, t('t_' + key), m, h * 0.03, w - 2 * m, h * 0.1, h * 0.095, '"Amatic SC", Neucha, cursive'); g.fillStyle = PEN; g.fillRect(m, h * 0.145, w - 2 * m, h * 0.006);
  writeText(g, plainNote(key), m, h * 0.155, w - 2 * m, h * 0.78, h * 0.085);
};
/* The sticker on the safe: no heading, one sentence */
function drawSticker(g, w, h) { paintSheet(g, w, h, '#cfc08d'); writeText(g, t('b_safe'), w * 0.07, h * 0.04, w * 0.86, h * 0.86, h * 0.3); }
/* The report in the cabin: the questions with empty lines behind them */
function drawBlank(g, w, h) {
  paintSheet(g, w, h, '#d9d2b8'); const m = w * 0.09;
  writeText(g, t('repT'), m, h * 0.09, w - 2 * m, h * 0.17, h * 0.08, '"Amatic SC", Neucha, cursive');
  [t('repLift'), t('repTime'), t('repCount'), t('repLast'), t('repChecked'), t('repSign')].forEach((text, i) => { const y = h * (0.27 + i * 0.108); writeText(g, text, m, y, w - 2 * m, h * 0.075, h * 0.052); g.fillStyle = 'rgba(26,15,8,.55)'; g.fillRect(m, y + h * 0.09, w - 2 * m, h * 0.005); });
}
/* Newspaper: headline, a photograph of the block with the broken lift, two columns */
function drawNews(g, w, h) {
  const [head, , ...rest] = t('b_news').split('<br>'); fill(g, w, h, '#bdb59a'); stains(g, w, h, 4, '90,60,20', 0.2);
  g.fillStyle = PEN; g.fillRect(w * 0.04, h * 0.05, w * 0.92, h * 0.012); writeText(g, head.replace(/<[^>]+>/g, ''), w * 0.05, h * 0.05, w * 0.9, h * 0.2, h * 0.15, '"Oranienbaum", serif'); g.fillRect(w * 0.04, h * 0.27, w * 0.92, h * 0.012);
  g.fillStyle = '#6a6350'; g.fillRect(w * 0.05, h * 0.33, w * 0.36, h * 0.6); g.fillStyle = '#26211a'; g.fillRect(w * 0.12, h * 0.4, w * 0.22, h * 0.53); g.fillStyle = '#b3aa8c'; for (let i = 0; i < 24; i++) if (i % 4 !== 2) g.fillRect(w * (0.135 + (i % 4) * 0.052), h * (0.44 + Math.floor(i / 4) * 0.078), w * 0.034, h * 0.045);
  g.fillStyle = '#7d1610'; g.fillRect(w * 0.243, h * 0.4, w * 0.026, h * 0.53);                      // the shaft
  writeText(g, rest.join('<br>'), w * 0.45, h * 0.3, w * 0.5, h * 0.64, h * 0.09, '"Oranienbaum", serif');
}
/* Puts a paper in the room. y = its lower edge. It hangs from the top, so the lower part comes a little off the wall. */
function hangPaper(parent, w, h, draw, x, y, z, { curl = 0.014, tape = false } = {}) {
  const was = seed, tex = makeTexture(Math.round(w * 3000), Math.round(h * 3000), draw, w * PAPER_PIXELS, h * PAPER_PIXELS), geo = new THREE.PlaneGeometry(w, h, 1, 4), p = geo.attributes.position; papers.push([tex, draw]); seed = was;
  for (let i = 0; i < p.count; i++) p.setZ(i, curl * (0.5 - p.getY(i) / h) ** 2); geo.computeVertexNormals();
  const m = mesh(parent, geo, material({ map: tex, emissive: 0x3a3322, emissiveMap: tex, alphaTest: 0.5 }), x, y + h / 2, z);
  if (tape) for (const s of [-1, 1]) { const a = w * 0.13; cut(parent, [[-a, -0.011], [a, -0.012], [a - 0.005, -0.006], [a + 0.001, 0], [a - 0.004, 0.005], [a, 0.011], [-a, 0.012], [-a + 0.005, 0.005], [-a - 0.001, 0], [-a + 0.004, -0.006]], 0.0015, MAT.tape, x + s * w * 0.4, y + h - 0.012, z + 0.002).rotation.z = s * -0.6; }      // torn at both ends
  return m;
}
/* What holds a paper on the wall. A pin: point, foot, neck, head; it leans down a little, as if pushed in by hand. */
function pushPin(parent, x, y, z, mat = MAT.red) { const p = group(parent, x, y, z); p.rotation.set(-0.3, x < 0 ? 0.2 : -0.2, 0); lathe(p, [[0.0015, -0.006], [0.0015, 0.004], [0.0125, 0.004], [0.0125, 0.008], [0.006, 0.012], [0.0055, 0.022], [0.0105, 0.027], [0.0105, 0.031], [0.006, 0.033]], mat, 0, 0, 0, 8, { lie: true }); }
/* A steel spring clip that hangs on a nail: folded jaws, the spring on top, two wings bent back. y = the edge of the jaws. */
function bulldogClip(parent, w, x, y, z) {
  const c = group(parent, x, y, z); prism(c, [[0, 0], [0.006, 0], [0.02, 0.03], [0.02, 0.036], [0.011, 0.046], [0, 0.046]], w, MAT.chrome); rod(c, 0.005, MAT.metal, [-w / 2 - 0.004, 0.044, 0.009], [w / 2 + 0.004, 0.044, 0.009], 6); chunk(c, w + 0.006, 0.006, 0.006, MAT.chrome, 0, 0, 0.007, 0.002);
  cut(c, [[-w * 0.24, 0], [w * 0.24, 0], [w * 0.17, 0.05], [w * 0.08, 0.062], [-w * 0.08, 0.062], [-w * 0.17, 0.05]], 0.004, MAT.chrome, 0, 0.046, 0.006, 0, [[[-0.007, 0.036], [-0.007, 0.05], [0.007, 0.05], [0.007, 0.036]]]); knobAt(c, 0.008, 0.012, MAT.black, 0, 0.093, 0.006, 6);
}
