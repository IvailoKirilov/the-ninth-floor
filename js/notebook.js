/* ============================================================
   NOTEBOOK – the player's own pages (key N).
   Every page is a <textarea> for typing with a <canvas> on top for drawing.
   The same notebook opens in three places:
     - full size (key N),
     - beside a puzzle or a note, so you can copy and use it while solving,
     - as a small sheet in the corner of the screen ("keep in sight"),
       for the puzzles that are in the room itself.
   Drawings are kept as LINES (lists of points), not as pictures. That makes
   the eraser and "undo" easy, and the saved game stays small.
   ============================================================ */
const BOOK = { pages: 6, w: 400, h: 480, pens: { pen: '#26242c', red: '#a8281a' }, rubber: 11 };
const book = { page: 0, tool: 'pen', undo: [] };
const bookPage = i => (state.book[i] ||= { text: '', lines: [] });
const pageUsed = i => !!state.book[i] && (state.book[i].text.trim() !== '' || state.book[i].lines.length > 0);

/* ---------- drawing the lines of a page ---------- */
function drawPage(canvasEl, i) {
  const g = canvasEl.getContext('2d'), k = canvasEl.width / BOOK.w;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, BOOK.w, BOOK.h); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 2.6;
  for (const { c, p } of state.book[i]?.lines || []) {
    g.strokeStyle = BOOK.pens[c] || BOOK.pens.pen; g.beginPath(); g.moveTo(p[0], p[1]);
    if (p.length === 2) g.lineTo(p[0] + 0.1, p[1]);                                          // a single click is a dot
    for (let n = 2; n < p.length; n += 2) g.lineTo(p[n], p[n + 1]);
    g.stroke();
  }
}
/* Distance from a point to a piece of a line. The eraser removes every line it touches. */
function nearLine(p, x, y) {
  if (p.length === 2) return Math.hypot(p[0] - x, p[1] - y) < BOOK.rubber;
  for (let n = 0; n + 3 < p.length; n += 2) {
    const dx = p[n + 2] - p[n], dy = p[n + 3] - p[n + 1], k = clamp(((x - p[n]) * dx + (y - p[n + 1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    if (Math.hypot(p[n] + dx * k - x, p[n + 1] + dy * k - y) < BOOK.rubber) return true;
  }
  return false;
}

/* ---------- the notebook itself, inside any element ---------- */
function fillBook(where) {
  if (!state.told.includes('book')) { state.told.push('book'); if (!pageUsed(0)) bookPage(0).text = t('bookFirst') + '\n'; }        // opened for the first time: it stops glowing, one line is already there
  const tools = ['pen', 'red', 'rub', 'type'];
  where.innerHTML = `<div class="book"><h2>${t('bookT')}</h2>
    <div class="tools">${tools.map(k => `<button data-tool="${k}">${t('bk_' + k)}</button>`).join('')}<button data-act="undo">${t('bk_undo')}</button><button data-act="clear">${t('bk_clear')}</button></div>
    <div class="page"><textarea maxlength="600" spellcheck="false" aria-label="${t('bookT')}" placeholder="${t('bk_empty')}"></textarea><canvas width="${BOOK.w * 2}" height="${BOOK.h * 2}"></canvas></div>
    <div class="tools"><button data-act="back" aria-label="${t('bk_back')}">◄</button><b></b><button data-act="next" aria-label="${t('bk_next')}">►</button><button data-act="pin"></button></div></div>`;
  const root = where.querySelector('.book'), sheet = root.querySelector('canvas'), text = root.querySelector('textarea'), page = root.querySelector('.page');
  const redraw = () => drawPage(sheet, book.page);
  const show = () => {
    text.value = state.book[book.page]?.text || ''; page.dataset.tool = book.tool; redraw();
    for (const b of root.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === book.tool);
    root.querySelector('b').textContent = `${book.page + 1} / ${BOOK.pages}`;
    root.querySelector('[data-act=back]').disabled = book.page === 0; root.querySelector('[data-act=next]').disabled = book.page === BOOK.pages - 1;
    root.querySelector('[data-act=pin]').textContent = t(state.pin === book.page ? 'bk_unpin' : 'bk_pin');
  };
  const done = () => { save(); showPin(); };
  const remember = () => { book.undo.push({ page: book.page, lines: [...bookPage(book.page).lines], text: bookPage(book.page).text }); if (book.undo.length > 40) book.undo.shift(); };
  const undo = () => { const was = book.undo.pop(); if (!was) return; book.page = was.page; bookPage(was.page).lines = was.lines; if (was.cleared) bookPage(was.page).text = was.text; show(); done(); };

  // Delegation: one listener for all buttons of the notebook
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const { tool, act } = b.dataset;
    if (tool) book.tool = tool;
    if (act === 'back' || act === 'next') { book.page = clamp(book.page + (act === 'next' ? 1 : -1), 0, BOOK.pages - 1); Sound.paper(); }
    if (act === 'undo') undo();
    if (act === 'clear' && pageUsed(book.page)) { remember(); book.undo.at(-1).cleared = true; state.book[book.page] = { text: '', lines: [] }; Sound.paper(); done(); }
    if (act === 'pin') { state.pin = state.pin === book.page ? null : book.page; done(); }
    show(); if (tool === 'type') text.focus();
  });
  text.addEventListener('input', () => { bookPage(book.page).text = text.value; });
  text.addEventListener('change', done);
  root.addEventListener('keydown', e => { if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey) && e.target !== text) { e.preventDefault(); undo(); } });

  /* Drawing. setPointerCapture: the line goes on even when the mouse leaves the sheet for a moment. */
  let line = null, rubbing = false;
  const at = e => { const r = sheet.getBoundingClientRect(); return [Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * BOOK.w), Math.round(clamp((e.clientY - r.top) / r.height, 0, 1) * BOOK.h)]; };
  const rub = ([x, y]) => { const own = bookPage(book.page), left = own.lines.filter(l => !nearLine(l.p, x, y)); if (left.length !== own.lines.length) { own.lines = left; redraw(); } };
  sheet.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault(); sheet.setPointerCapture(e.pointerId); remember();
    if (book.tool === 'rub') { rubbing = true; rub(at(e)); return; }
    line = { c: book.tool, p: at(e) }; bookPage(book.page).lines.push(line); redraw();
  });
  sheet.addEventListener('pointermove', e => {
    if (rubbing) return rub(at(e)); if (!line) return;
    // The browser joins several movements into one event. getCoalescedEvents() gives them all back, so curves stay round.
    for (const one of e.getCoalescedEvents?.() || [e]) { const [x, y] = at(one), p = line.p; if (Math.hypot(x - p.at(-2), y - p.at(-1)) >= 2.5) p.push(x, y); }
    redraw();
  });
  const stop = () => {
    if (!line && !rubbing) return; if (line && once('s_pinTip')) root.querySelector('[data-act=pin]').classList.add('tip');
    line = null; rubbing = false; done();
  };
  sheet.addEventListener('pointerup', stop); sheet.addEventListener('lostpointercapture', stop);
  show();
}

/* ---------- where it opens ---------- */
function openBook() {
  if (!openOverlay('notebook', '')) return;
  if (currentRoom() === 'bath') { overlay.classList.add('aside'); if (!isSolved('pipes') && !game.hidden && !game.hunt) lookAtPipes(); }
  fillBook(panel); panel.insertAdjacentHTML('beforeend', `<button class="close">${t('close')}</button>`); Sound.paper();
}
/* In the bathroom the notebook stands at the right side. The camera steps back until all four pipes fit in the free part on the left. */
function lookAtPipes() {
  const free = panel.getBoundingClientRect().left / innerWidth, half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect;      // half = how much the camera sees to one side, 1 m away
  const dist = clamp(1.7 / (2 * half * free), 1.2, 1.6), mid = (W.valves[0].position.z + W.valves[3].position.z) / 2;
  const to = new THREE.Vector3(7.12 - dist, 1.4, mid + (1 - free) * half * dist), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
  game.look = { k: 0, p0: camera.position.clone(), q0: camera.quaternion.clone(), p1: to, q1: turn, dist, id: 'pipes' }; game.peek = true;             // updateInspect() (hunt.js) moves the camera
}
/* Is the notebook on the screen now, full size or beside something? */
const bookOpen = () => game.mode === 'overlay' && (panel.classList.contains('notebook') || (!$('side').hidden && $('side').dataset.key === 'book'));
/* Beside the puzzle: the same place where the found notes open. */
function toggleBook() {
  const side = $('side'), same = !side.hidden && side.dataset.key === 'book'; side.hidden = same; side.dataset.key = 'book';
  if ($('stripList')) $('stripList').hidden = true;
  if (!same) { fillBook(side); Sound.paper(); }
}
/* The small sheet in the corner while walking around. */
function showPin() {
  const pin = $('pin'), i = state.pin; pin.hidden = i === null || !pageUsed(i); if (pin.hidden) return;
  drawPage(pin.querySelector('canvas'), i); pin.querySelector('p').textContent = state.book[i].text;
}
