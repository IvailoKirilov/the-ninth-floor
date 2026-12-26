/* ============================================================
   OVERLAYS – close-up panels made of ordinary HTML.
   Here the DOM events are 100% native: forms, sliders, drag & drop,
   pointer dragging, nested elements.
   ============================================================ */
const overlay = $('overlay'), panel = $('panel');
let overlayCleanup = null;
const SOLVING = ['tv', 'phone', 'safe', 'mail', 'rings', 'report'];
const svgIcon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[name]}"/></svg>`;

function openOverlay(kind, html) {
  if (game.mode !== 'play' && game.mode !== 'overlay') return false;
  game.mode = 'overlay'; player.keys.clear(); releaseJar(); updateFocus();
  game.peek = false; overlay.classList.remove('aside');                      // both only for the notebook in the bathroom
  overlayCleanup = null; $('side').hidden = true; $('side').innerHTML = '';
  // While solving a puzzle, every note found so far stays within reach.
  // They wait behind ONE button, so that they can never cover the panel, however many there are.
  const what = kind.split(' ')[0], solving = SOLVING.includes(what), notes = solving && state.notes.length;
  $('strip').innerHTML = solving || what === 'note' ? `${notes ? `<div id="stripList" hidden>${state.notes.map(n => `<button data-note="${n}">${t('t_' + n)}</button>`).join('')}</div><button data-toggle>${t('cluesT')} (${state.notes.length})</button>` : ''}<button data-book>${t('bookT')} (N)</button>` : '';
  panel.className = kind; panel.innerHTML = html; overlay.hidden = false;
  document.exitPointerLock?.(); updateHud(); return true;
}
function closeOverlay() {
  if (game.mode !== 'overlay') return;
  overlayCleanup?.(); overlayCleanup = null; overlay.hidden = true; panel.innerHTML = ''; game.mode = 'play'; game.peek = false; grabMouse(); updateHud();
  if (panel.classList.contains('letter')) once('s_myBook');                  // the welcome note was read: now the notebook beside it glows
  save();
}
/* Close only when the dark background itself was clicked:
   target = what was clicked, currentTarget = where the listener is. */
// Not while solving: there a missed click must not throw the player out of the puzzle.
overlay.addEventListener('click', e => { if ((e.target === e.currentTarget && ![...SOLVING, 'notebook'].includes(panel.classList[0])) || e.target.closest('.close')) closeOverlay(); });
overlay.addEventListener('contextmenu', e => e.preventDefault());

$('strip').addEventListener('click', e => {
  if (e.target.closest('[data-book]')) return toggleBook();
  if (e.target.closest('[data-toggle]')) { $('stripList').hidden = !$('stripList').hidden; Sound.paper(); return; }
  const key = e.target.closest('[data-note]')?.dataset.note, side = $('side'); if (!key) return;
  const same = !side.hidden && side.dataset.key === key; side.hidden = same; side.dataset.key = key; $('stripList').hidden = true; if (!same) { fillNote(side, key); Sound.paper(); }
});

/* ---------- notes ---------- */
function noteBody(key) {
  if (key === 'ridelog') {
    // Who gets in on this floor? Empty floors say so too, so every line has a text.
    const text = (f, i) => { const who = ANSWERS.boarding.find(n => CONFIG.tenants[n].floor === f); return t(i === 0 ? 'rideStart' : i === CONFIG.smudged ? 'rideSmudge' : f === 9 ? 'ride9' : f === 0 ? 'ride0' : who ? 'ride_' + who : 'rideNone'); };
    const rows = CONFIG.ride.map((f, i) => `<li><b class="${i === CONFIG.smudged ? 'smudge' : ''}">${i === CONFIG.smudged ? '?' : f}</b><span>${text(f, i)}</span></li>`);
    return `<ol class="ride">${rows.join('')}</ol><p>${t('b_ridelog')}</p>`;
  }
  // What the tape showed: written down once it has been seen
  if (key === 'screen') return `<ul class="ride">${Object.keys(CONFIG.tenants).map(n => `<li><b>${CONFIG.tenants[n].floor}</b><span>${t('n_' + n)}</span></li>`).join('')}</ul><p>${t('b_screen')}</p>`;
  if (DRAWN[key]) return `<canvas width="${DRAWN[key][1]}" height="${DRAWN[key][2]}"></canvas><p>${t('b_' + key)}</p>`;
  return `<p>${t('b_' + key).replace(/(\d\. .*?)<br>/g, '<span class="item">$1</span>')}</p>`;      // numbered lines: the second row starts under the first word
}
/* Notes that are pictures: [draw function, width, height] */
const DRAWN = { chalk: [(g, w, h) => drawChalk(g, w, h, true), 900, 476], tapebox: [drawTapebox, 520, 340], calendar: [drawCalendar, 300, 420], cabin: [drawCabin, 640, 400] };
function fillNote(where, key) {
  where.innerHTML = `<h2>${t('t_' + key)}</h2>${noteBody(key)}`;
  if (DRAWN[key]) { const [draw, w, h] = DRAWN[key]; draw(where.querySelector('canvas').getContext('2d'), w, h); }
}
function openNote(key) {
  if (!openOverlay('note ' + key, '')) return;
  fillNote(panel, key); panel.insertAdjacentHTML('beforeend', `<button class="close">${t('close')}</button>`);
  if (MEMORIES.includes(key) && !remembers(key)) say(`${t('memT')}: ${MEMORIES.filter(remembers).length + 1} / ${MEMORIES.length}`, true);
  addNote(key);
}

/* ---------- controls (key K, menu, journal) ---------- */
function controlsHTML() {
  const rows = [['W A S D', 'c_move'], ['Shift', 'c_run'], ['k_mouse', 'c_look'], ['k_lmb', 'c_lmb'], ['k_lmbHold', 'c_hold'], ['k_dbl', 'c_dbl'], ['k_rmb', 'c_rmb'], ['k_wheel', 'c_wheel'], ['R', 'c_r'], ['Q  E', 'c_qe'], ['↑ ↓', 'c_arrows'], ['1 2 3', 'c_pick'], ['k_space', 'c_space'], ['F', 'c_flash'], ['Tab', 'c_tab'], ['H', 'c_hint'], ['N', 'c_book'], ['K', 'c_controls'], ['L', 'c_log'], ['Esc', 'c_esc']];
  return `<dl class="keysheet">${rows.map(([k, c]) => `<div><dt><kbd>${t(k)}</kbd></dt><dd>${t(c)}</dd></div>`).join('')}</dl>`;
}
function openControls() { openOverlay('sheet', `<h2>${t('controlsTitle')}</h2>${controlsHTML()}<button class="close">${t('close')}</button>`); }

/* ---------- journal (Tab) ---------- */
function openJournal() {
  const buttons = list => list.map(n => `<button data-note="${n}">${t('t_' + n)}</button>`).join('');
  const ids = Object.keys(PUZZLES).filter(id => !PUZZLES[id].optional || isSolved(id)), done = MAIN.filter(isSolved).length, left = MAIN.length - done;       // optional ones appear only once found
  const rooms = ROOMS.filter(r => ids.some(id => PUZZLES[id].room === r));
  openOverlay('journal', `<h2>${t('journal')}</h2><p class="left">${t('solvedN')}: <b>${done} / ${MAIN.length}</b>. ${t('leftT')}: <b>${left}</b>. ${t('memT')}: <b>${MEMORIES.filter(remembers).length} / ${MEMORIES.length}</b></p>
    <div class="cols"><div>${rooms.map(r => `<h3>${t(r)}</h3><ul>${ids.filter(i => PUZZLES[i].room === r).map(i => `<li class="${isSolved(i) ? 'done' : ''}">${isSolved(i) || canSolve(i) ? t('p_' + i) : '…'}</li>`).join('')}</ul>`).join('')}</div>
    <div><h3>${t('itemsT')}</h3>${inventory().length ? `<ul class="items">${inventory().map(i => `<li>${itemIcon(i)}<span>${t('i_' + i)}<small>${t('d_' + i)}</small></span></li>`).join('')}</ul>` : `<p>${t('noItems')}</p>`}
    <div id="noteList"><h3>${t('cluesT')}</h3>${buttons(state.notes.filter(n => !MEMORIES.includes(n))) || `<p>${t('noClues')}</p>`}${MEMORIES.some(remembers) ? `<h3>${t('memT')}</h3>` : ''}${buttons(MEMORIES.filter(remembers))}</div></div></div><button class="ghost" id="toBook">${t('bookT')}</button><button class="ghost" id="toKeys">${t('controlsTitle')}</button><button class="close">${t('close')}</button>`);
  $('toBook').addEventListener('click', openBook); $('toKeys').addEventListener('click', openControls);
  // Delegation: one listener for all note buttons, however many there are.
  $('noteList')?.addEventListener('click', e => { const b = e.target.closest('[data-note]'); if (b) openNote(b.dataset.note); });
}

/* ---------- television: input = while turning, change = when released ---------- */
/* A knob goes round 270 degrees: value 0 = down left, 50 = up, 100 = down right. */
const knobAngle = v => (v / 100 - 0.5) * 270, TV_START = { tracking: 12, hold: 84, contrast: 22 };
const dialSVG = v => `<svg viewBox="-50 -50 100 100" aria-hidden="true">${Array.from({ length: 11 }, (_, i) => `<rect class="tick" x="-1" y="-49" width="${i % 5 ? 2 : 3}" height="${i % 5 ? 6 : 10}" transform="rotate(${knobAngle(i * 10)})"/>`).join('')}<g class="turn" transform="rotate(${knobAngle(v)})"><polygon class="rim" points="13,-32 32,-13 32,13 13,32 -13,32 -32,13 -32,-13 -13,-32"/><polygon class="top" points="10,-25 25,-10 25,10 10,25 -10,25 -25,10 -25,-10 -10,-25"/><rect class="mark" x="-3" y="-31" width="6" height="24"/></g></svg>`;
/* The three brass knobs of the 3D television stand the same way as the ones in the window. */
function showTVKnobs() { const now = { ...TV_START, ...game.tvKnobs }; Object.keys(TV_START).forEach((k, i) => { W.tvKnobs[i].rotation.z = -knobAngle(now[k]) * Math.PI / 180; }); }
function openTV() {
  const start = TV_START, done = isSolved('tv'), cur = {};
  for (const k in start) cur[k] = done ? CONFIG.tv[k] : (game.tvKnobs?.[k] ?? start[k]);
  if (!openOverlay('tv', `<h2>${t('tvT')}</h2><div class="set"><canvas id="screen" width="320" height="220"></canvas><form id="tuner">${Object.keys(start).map(k => `<label><span>${t(k)}</span><input type="range" name="${k}" min="0" max="100" value="${cur[k]}" ${done ? 'disabled' : ''}>${dialSVG(cur[k])}</label>`).join('')}</form></div><p id="tvMsg">${t(done ? 'tvDone' : 'tvHelp')}</p><button class="close">${t('close')}</button>`)) return;
  const g = $('screen').getContext('2d'), form = $('tuner');
  // How far is each knob from its place? 0 = inside the accepted range.
  const off = k => { const d = cur[k] - CONFIG.tv[k]; return Math.sign(d) * Math.max(0, Math.abs(d) - CONFIG.tv.tolerance); }, all = () => Object.keys(start).map(off);
  // Every small movement redraws the picture. The event bubbles from the knob to the form.
  form.addEventListener('input', e => {
    const k = e.target.name, was = off(k); cur[k] = Number(e.target.value); game.tvKnobs = { ...cur }; showTVKnobs();
    e.target.nextElementSibling.querySelector('.turn').setAttribute('transform', `rotate(${knobAngle(cur[k])})`);
    if (was !== 0 && off(k) === 0) Sound.click();                    // the knob "catches" the signal
  });
  // Only letting go counts as an answer.
  form.addEventListener('change', () => { save(); if (all().every(d => d === 0) && solve('tv')) { for (const i of form.elements) i.disabled = true; typeOut($('tvMsg'), t('tvDone')); } });
  /* HTML has no round control. Under every knob there is a real <input type="range">: it gives us the keyboard,
     its value and its events. We only teach it to be turned: hold the knob and go round it, or use the wheel. */
  const set = (input, v) => { v = clamp(v, 0, 100); if (v === Number(input.value)) return; input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); };
  const release = input => input.dispatchEvent(new Event('change', { bubbles: true }));
  let hand = null;                                                   // which knob is held, the last angle, the exact value
  const angleTo = e => { const r = hand.svg.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
  form.addEventListener('pointerdown', e => {
    const svg = e.target.closest('svg'), input = svg?.previousElementSibling; if (!svg || input.disabled || e.button !== 0) return;
    e.preventDefault(); form.setPointerCapture(e.pointerId); input.focus({ focusVisible: false }); hand = { svg, input, v: Number(input.value) }; hand.last = angleTo(e); svg.classList.add('held');
  });
  form.addEventListener('pointermove', e => {
    if (!hand) return;
    const now = angleTo(e), step = ((now - hand.last + 540) % 360) - 180; hand.last = now;      // the shorter way round
    hand.v = clamp(hand.v + step / 2.7, 0, 100); set(hand.input, Math.round(hand.v));
  });
  form.addEventListener('lostpointercapture', () => { if (!hand) return; const { input, svg } = hand; hand = null; svg.classList.remove('held'); release(input); });
  form.addEventListener('click', e => e.preventDefault());
  let rest = 0; form.addEventListener('wheel', e => {
    const input = e.target.closest('label')?.querySelector('input'); if (!input || input.disabled) return;
    e.preventDefault(); set(input, Number(input.value) + (e.deltaY < 0 ? 2 : -2)); clearTimeout(rest); rest = setTimeout(() => release(input), 350);
  }, { passive: false });
  const view = { roll: 0 }, timer = setInterval(() => drawTV(g, 320, 220, all(), view), 60);
  overlayCleanup = () => { clearInterval(timer); clearTimeout(rest); game.tvNoise = 0; };
}
/* Each knob has its own fault, and each fault fades out little by little:
   tracking = the lines are torn sideways, hold = the picture rolls, contrast = too dark or too bright.
   The snow shows how far all three are together. */
function drawTV(g, w, h, [tracking, hold, contrast], view) {
  const snow = 1 - Math.exp(-(Math.abs(tracking) + Math.abs(hold) + Math.abs(contrast)) / 105); game.tvNoise = snow;
  view.roll = hold ? view.roll + hold * 0.55 : view.roll * 0.7;                                   // rolls slower and slower, then settles
  fill(g, w, h, '#0c1210'); g.save(); g.translate(0, ((view.roll % h) + h) % h);
  for (const oy of [0, -h]) {
    g.save(); g.translate(0, oy); fill(g, w, h, '#46524a'); g.fillStyle = '#2a332d'; g.fillRect(0, h * 0.78, w, h * 0.22); g.fillStyle = '#5a675d'; for (let i = 0; i < 4; i++) g.fillRect(i * w / 3 - 2, 0, 4, h * 0.78);
    CONFIG.tvOrder.forEach((n, i) => {
      const x = w * (i * 2 + 1) / 6; g.fillStyle = '#10130f'; g.beginPath(); g.ellipse(x, h * 0.92, 34, 68, 0, 0, 7); g.fill(); icon(g, n, x, h * 0.42, 74, '#10130f');
      g.fillStyle = '#e8edcf'; g.font = '15px "PT Mono", monospace'; g.textAlign = 'center'; g.fillText(t('floor'), x, h * 0.78); g.font = 'bold 34px "PT Mono", monospace'; g.fillText(CONFIG.tenants[n].floor, x, h * 0.94);
    });
    g.fillStyle = '#060908'; g.fillRect(0, h - 7, w, 7); g.restore();                             // the black bar between two pictures
  }
  g.restore();
  if (contrast) { g.fillStyle = contrast > 0 ? '#e6ecdc' : '#020302'; g.globalAlpha = 0.62 * (1 - Math.exp(-Math.abs(contrast) / 16)); g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  const img = g.getImageData(0, 0, w, h), d = img.data, out = new Uint8ClampedArray(d), time = performance.now(), tear = Math.abs(tracking), grain = 20 + snow * 150, white = snow * 0.6;
  for (let y = 0; y < h; y++) {
    const band = Math.sin(y * 0.045 + time * 0.0016), shift = Math.round(Math.sin(y * 0.11 + time * 0.008) * tear * 0.7 + (band > 0.35 ? tear * 1.5 * band : 0) + (Math.random() - 0.5) * tear * 0.5), line = y % 3 ? 1 : 0.76;
    for (let x = 0; x < w; x++) { const s = (y * w + ((x + shift) % w + w) % w) * 4, i = (y * w + x) * 4, r = Math.random(), n = (r - 0.5) * grain, k = Math.random() < white ? 0.75 : 0; for (let c = 0; c < 3; c++) out[i + c] = (d[s + c] * (1 - k) + r * 190 * k + n) * line; }
  }
  img.data.set(out); g.putImageData(img, 0, 0);
}

/* ---------- rotary phone: pointerdown -> pointermove -> pointerup ---------- */
function openPhone() {
  const holes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => { const a = (60 - i * 30) * Math.PI / 180, x = 150 + Math.sin(a) * 98, y = 150 - Math.cos(a) * 98; return { d, x, y, travel: 60 + i * 30 }; });
  if (!openOverlay('phone', `<h2>${t('o_phone')}</h2><svg id="dial" viewBox="0 0 300 300"><path d="${polyPath(150, 150, 148, 14)}" class="base"/>${wedges(150, 150, 148, 14)}${holes.map(h => `<text x="${h.x}" y="${h.y + 8}">${h.d}</text>`).join('')}<g id="wheel"><path fill-rule="evenodd" class="disc" d="${polyPath(150, 150, 134, 14)}${holes.map(h => polyPath(h.x, h.y, 23, 7)).join('')}"/>${holes.map(h => `<path data-d="${h.d}" d="${polyPath(h.x, h.y, 23, 7)}" class="hole"/>`).join('')}</g><path d="${polyPath(150, 150, 52, 9)}" class="hub"/>${wedges(150, 150, 52, 9)}<text x="150" y="158" class="num">37</text><path class="stop" d="M284 236l-58-36 6-10 60 32z"/></svg><output id="dialled">– – – –</output><p>${t('phoneHelp')}</p><button class="close">${t('close')}</button>`)) return;
  Sound.tone(425, 1.2, { vol: 0.06 }); W.handset.visible = false;
  const dial = $('dial'), wheel = $('wheel'); let grab = null, number = '', timer = 0;
  const angle = e => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180 / Math.PI; };
  const turn = a => { wheel.style.transform = `rotate(${a}deg)`; };
  // Delegation again: one listener on the dial, the hole is event.target.
  dial.addEventListener('pointerdown', e => {
    const d = e.target.dataset.d; if (d === undefined || timer) return;
    dial.setPointerCapture(e.pointerId);                       // keep getting events outside the dial
    grab = { d, last: angle(e), turned: 0, travel: holes.find(h => h.d === Number(d)).travel };
  });
  dial.addEventListener('pointermove', e => {
    if (!grab) return;
    const a = angle(e), step = ((a - grab.last + 540) % 360) - 180; grab.last = a;
    const was = Math.floor(grab.turned / 15); grab.turned = Math.min(grab.travel, Math.max(0, grab.turned + step)); if (Math.floor(grab.turned / 15) !== was) Sound.ratchet(); turn(grab.turned);
  });
  const release = () => {
    if (!grab) return; const { d, turned, travel } = grab; grab = null; Sound.play('dial', { vol: 0.5, rate: 1.2 });
    timer = setInterval(() => {}, 1e6); const t0 = performance.now(), back = () => { const k = Math.min(1, (performance.now() - t0) / (turned * 3 + 60)); turn(turned * (1 - k)); if (k < 1) requestAnimationFrame(back); else { clearInterval(timer); timer = 0; if (turned > travel - 10) add(d); } }; back();
  };
  dial.addEventListener('pointerup', release); dial.addEventListener('pointercancel', release);
  const add = d => {
    number += d; Sound.click(); $('dialled').textContent = [0, 1, 2, 3].map(i => number[i] ?? '–').join(' ');
    if (number.length < 4) return;
    const right = number === ANSWERS.phone, odd = { [CONFIG.decoys.phone]: 's_decoyPhone', [CONFIG.decoys.advert]: 's_decoyAdvert' }[number]; number = ''; timer = -1;
    setTimeout(() => { if (game.mode !== 'overlay' || !panel.classList.contains('phone')) return; Sound.voice(); if (right && canSolve('phone')) { closeOverlay(); solve('phone'); } else if (right && !isSolved('phone')) { timer = 0; $('dialled').textContent = '– – – –'; answer('phone', true); } else { timer = 0; $('dialled').textContent = '– – – –'; if (odd) say(odd); else if (isSolved('phone')) say('s_phoneBad'); else wrong('phone', 's_phoneBad'); } }, 700);
  };
  overlayCleanup = () => { W.handset.visible = true; };
}

/* ---------- safe: a form (input, submit, preventDefault) ---------- */
function openSafe() {
  if (!openOverlay('safe' + (kitchenIsDark() ? ' dark' : ''), `<p class="sticker">${t('b_safe')}</p><form id="safeForm"><label for="code">${t('safeT')}</label><input id="code" inputmode="numeric" autocomplete="off" maxlength="4"><button>${t('open')}</button></form><p id="safeMsg"></p><button class="close">${t('close')}</button>`)) return;
  const code = $('code'); code.focus();
  code.addEventListener('input', () => { code.value = code.value.replace(/\D/g, ''); Sound.click(); });   // digits only
  code.addEventListener('keydown', e => { if (e.code === 'Escape') closeOverlay(); e.stopPropagation(); });  // typing must not trigger game keys
  $('safeForm').addEventListener('submit', e => {
    e.preventDefault();                                          // a form normally reloads the page
    const right = code.value === CONFIG.safeCode;
    if (right && kitchenIsDark() && canSolve('safe')) { closeOverlay(); solve('safe'); hideNeighbour(true); return; }
    const odd = code.value === CONFIG.decoys.safe;
    if (isSolved('fuse') && !right && !odd) wrong('safe', 's_safeBad'); else Sound.bad();
    if (game.mode !== 'overlay') return;                         // thrown out for guessing
    panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake'); code.select();
    typeOut($('safeMsg'), t(!isSolved('fuse') ? 's_noPower' : right ? 's_safeLight' : odd ? 's_decoySafe' : 's_safeBad'));
  });
}

/* ---------- mailboxes: drag & drop ----------
   game.mail remembers where each letter is: { bird: 2, wolf: null... } (null = on the pile).
   Nothing is checked until the player presses the button, so single letters cannot be guessed. */
function openMail() {
  if (isSolved('mail')) return say('s_mail');
  const people = ['fish', 'wolf', 'bird', 'fox', 'deer'], where = game.mail;
  if (!openOverlay('mail', `<div id="letters"></div><div id="boxes"></div><p id="mailMsg">${t('mailHelp')}</p><button id="deliver">${t('deliver')}</button><button class="close">${t('close')}</button>`)) return;
  const envelope = n => `<div class="env" draggable="true" data-to="${n}">${t('n_' + n)}</div>`;
  const draw = () => {
    $('letters').innerHTML = people.filter(n => !where[n]).map(envelope).join('');
    $('boxes').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(f => `<div class="mbox" data-floor="${f}"><b>${f}</b>${people.filter(n => where[n] === f).map(envelope).join('')}</div>`).join('');
  };
  draw();
  // Delegation: the whole panel listens, event.target.closest() finds the letter or the box.
  const start = e => { const env = e.target.closest('.env'); if (!env) return; e.dataTransfer.setData('text/plain', env.dataset.to); e.dataTransfer.effectAllowed = 'move'; Sound.paper(); };
  const area = panel, place = e => e.target.closest('.mbox, #letters');
  const over = e => { const p = place(e); for (const m of $('boxes').children) m.classList.toggle('over', m === p); if (p) e.preventDefault(); };   // preventDefault = "you may drop here"
  const leave = e => place(e)?.classList.remove('over');
  const drop = e => { const p = place(e), who = e.dataTransfer.getData('text/plain'); if (!p || !people.includes(who)) return; e.preventDefault(); where[who] = Number(p.dataset.floor) || null; Sound.paper(); draw(); save(); };
  area.addEventListener('dragstart', start); area.addEventListener('dragover', over); area.addEventListener('dragleave', leave); area.addEventListener('drop', drop);
  overlayCleanup = () => { area.removeEventListener('dragstart', start); area.removeEventListener('dragover', over); area.removeEventListener('dragleave', leave); area.removeEventListener('drop', drop); };
  $('deliver').addEventListener('click', () => {
    const right = people.every(n => (where[n] || null) === (CONFIG.tenants[n]?.floor || null));
    if (right && canSolve('mail')) { closeOverlay(); solve('mail'); return; }
    if (right) { say('s_mailNo'); return; }
    wrong('mail', 's_mailBad');
  });
}

/* ---------- RESONATOR: the puzzle IS capturing and bubbling ----------
   Four rings are nested <div>s: ring1 > ring2 > ring3 > ring4.
   Each ring has TWO click listeners:
     capture listener – runs on the way DOWN  (outer -> clicked ring)
     bubble  listener – runs on the way UP    (clicked ring -> outer)
   The switch "Inward / Outward" decides which of the two makes sound.
   The felt calls event.stopPropagation(), so the wave dies at that ring. */
/* Two circles and arrows: towards the core or away from it */
const ringArrow = way => `<svg viewBox="0 0 60 40" aria-hidden="true"><circle cx="30" cy="20" r="17"/><circle class="core" cx="30" cy="20" r="4"/>${[0, 180].map(a => `<path transform="rotate(${a} 30 20)" d="${way === 'capture' ? 'M2 20H20M14 14l7 6-7 6' : 'M22 20H4M10 14l-7 6 7 6'}"/>`).join('')}</svg>`;
function openRings() {
  if (isSolved('rings')) return say('s_rings');
  const name = n => t('ringNames')[n - 1];                       // letters: the numbers in the chalk drawing mean the order
  if (!openOverlay('rings', `<h2>${t('o_rings')}</h2><div class="rs"><div class="ring" data-ring="1" data-name="${name(1)}"><i></i><div class="ring" data-ring="2" data-name="${name(2)}"><i></i><div class="ring" data-ring="3" data-name="${name(3)}"><i></i><div class="ring" data-ring="4" data-name="${name(4)}"><i></i></div></div></div></div>
    <form id="ringForm">
      <fieldset><legend><b>1</b>${t('direction')}</legend><div class="tiles two">${['capture', 'bubble'].map((v, i) => `<label class="tile"><input type="radio" name="dir" value="${v}" ${i ? '' : 'checked'}>${ringArrow(v)}<span>${t(i ? 'outward' : 'inward')}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend><b>2</b>${t('felt')}</legend><div class="tiles five">${[0, 1, 2, 3, 4].map(i => `<label class="tile ${i ? 'num' : ''}"><input type="radio" name="felt" value="${i}" ${i ? '' : 'checked'}><span>${i ? name(i) : t('none')}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend><b>3</b>${t('touchRing')}</legend></fieldset>
      <div class="heard"><span>${t('wavesT')}</span><button type="button" id="again3">${t('ringsAgain')}</button><div id="waves"></div></div></form></div><p id="ringMsg">${t('ringsHelp')}</p><button class="close">${t('close')}</button>`)) return;
  const rings = [...panel.querySelectorAll('.ring')], form = $('ringForm');
  const mine = game.rings, waves = $('waves');                   // mine = { direction, felt, played }: kept when you leave, and in the save
  let wave = [], playing = false, muffled = false;
  form.dir.value = mine.direction; form.felt.value = mine.felt;
  const lamps = () => { const step = mine.played.length; waves.innerHTML = CONFIG.waves.map((w, i) => `<span class="${i < step ? 'on' : i === step ? 'now' : ''}"><b>${'I'.repeat(i + 1)}</b>${mine.played[i] ? mine.played[i].map(name).join(' ') : '…'}</span>`).join(''); $('again3').disabled = !step; };
  // The order of the last wave, written on the rings like in the chalk drawing: a yellow number, or an x for a silent ring.
  // The <i> elements have pointer-events: none, so event.target is always a ring.
  const showOrder = heard => rings.forEach((r, i) => { const n = heard ? heard.indexOf(i + 1) : -1, mark = r.firstElementChild; mark.textContent = !heard ? '' : n < 0 ? '×' : n + 1; mark.className = n < 0 ? 'mute' : ''; });
  const busy = on => { playing = on; rings[0].classList.toggle('busy', on); };
  $('again3').addEventListener('click', () => { if (playing) return; mine.played = []; lamps(); showOrder(null); Sound.click(); save(); });
  const showFelt = () => rings.forEach(r => r.classList.toggle('felt', Number(r.dataset.ring) === mine.felt)); showFelt(); lamps(); showOrder(mine.played.at(-1));
  form.addEventListener('change', e => { if (e.target.name === 'dir') mine.direction = e.target.value; else mine.felt = Number(e.target.value); showFelt(); Sound.click(); save(); });

  function sound(e, phase) {
    if (playing || mine.direction !== phase) return;
    const ring = Number(e.currentTarget.dataset.ring);          // currentTarget = the ring that is hearing the event now
    logEvent(e, phase); state.events++;
    if (ring === mine.felt) { e.stopPropagation(); muffled = true; return; }      // the felt: this ring is silent, and the wave never reaches the next ones
    wave.push(ring);
  }
  // The ring under the mouse lights up: event.target is always the innermost one
  rings[0].addEventListener('mouseover', e => rings.forEach(r => r.classList.toggle('aim', r === e.target))); rings[0].addEventListener('mouseleave', () => rings.forEach(r => r.classList.remove('aim')));
  for (const r of rings) {
    r.addEventListener('click', e => sound(e, 'capture'), { capture: true });
    r.addEventListener('click', e => sound(e, 'bubble'));
  }
  // All listeners above run at once; play the result as a melody right after them.
  panel.querySelector('.rs').addEventListener('click', e => { if (e.target.closest('.ring')) queueMicrotask(play); }, { capture: true });
  function play() {
    if (playing) return; 
    setTimeout(() => {
      const soft = muffled; muffled = false; if (soft) setTimeout(() => Sound.dull(), wave.length * 260);
      if (!wave.length) return; const heard = wave; wave = []; busy(true); showOrder(null); mine.played.push(heard); save();
      heard.forEach((n, i) => setTimeout(() => { Sound.chime(n); const r = rings[n - 1]; r.classList.add('lit'); setTimeout(() => r.classList.remove('lit'), 420); }, i * 260));
      setTimeout(() => {
        busy(false); if (!waves.isConnected) return;               // the panel was closed; the wave is already in mine.played
        lamps(); showOrder(heard); if (mine.played.length === CONFIG.waves.length) check();
      }, heard.length * 260 + 250);
    }, 0);
  }
  // The lamps only say "heard". Right or wrong is known after all three waves.
  function check() {
    busy(true); setTimeout(() => {
      if (!waves.isConnected) return;
      const right = mine.played.every((w, i) => w.join() === CONFIG.waves[i].join()); mine.played = [];
      if (right && canSolve('rings')) { closeOverlay(); solve('rings'); return; }
      // Show the mistake inside the panel first, then count it
      Sound.bad(); waves.classList.add('bad'); typeOut($('ringMsg'), t('s_ringsBad'));
      setTimeout(() => { if (!waves.isConnected) return; busy(false); lamps(); showOrder(null); waves.classList.remove('bad'); typeOut($('ringMsg'), t('ringsHelp')); wrong('rings', 's_ringsBad'); }, 1500);
    }, 700);
  }
  if (mine.played.length === CONFIG.waves.length) check();       // closed right after the third wave: check it now
}

/* "3:40", "03:40", "340", "0340" and "15:40" are all fine. -> [hour, minutes], or null when it is not a time of day */
function readTime(text) {
  const found = /^(\d{1,2}):?(\d{2})$/.exec(text); if (!found) return null;
  const [h, m] = [Number(found[1]), Number(found[2])]; return h < 24 && m < 60 ? [h, m] : null;
}
/* ---------- FINAL FORM: input + change + pointer signature + submit ---------- */
function openReport() {
  if (!openOverlay('report', `<form id="repForm" novalidate><h2>${t('repT')}</h2><p>${t('repLift')}</p>
    <label class="row">${t('repTime')}<input id="repTime" inputmode="numeric" autocomplete="off" placeholder="00:00" maxlength="5"></label>
    <label class="row">${t('repCount')}<select id="repCount">${[0, 1, 2, 3, 4, 5].map(n => `<option>${n}</option>`).join('')}</select></label>
    <label class="row">${t('repLast')}<select id="repLast">${['bird', 'wolf', 'fish', 'deer'].map(n => `<option value="${n}">${t('n_' + n)}</option>`).join('')}</select></label>
    <fieldset class="row"><legend>${t('repChecked')}</legend><label><input type="radio" name="checked" value="yes" checked>${t('yes')}</label><label><input type="radio" name="checked" value="no">${t('no')}</label></fieldset>
    <div class="row sign"><span>${t('repSign')}</span><canvas id="sign" width="360" height="100"></canvas>${svgIcon('stamp', 'inkstamp')}</div><div class="btns"><button type="reset">${t('clearSign')}</button><button type="submit">${t('submit')}</button></div><p id="repMsg"></p></form><button class="close">${t('close')}</button>`)) return;
  const time = $('repTime'), form = $('repForm'), sign = $('sign'), g = sign.getContext('2d');
  const mine = game.report;        // mine = { time, count, last, checked, lines }: kept when you leave, and in the save
  time.value = mine.time; $('repCount').value = mine.count; $('repLast').value = mine.last; form.checked.value = mine.checked;
  // The signature is a list of lines, and every line is a list of points. So it can be saved and drawn again.
  let line = null; const honest = () => mine.checked === 'no';
  const ink = () => {                                              // how long all the lines are together
    let length = 0; for (const l of mine.lines) for (let i = 1; i < l.length; i++) length += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
    return length;
  };
  const draw = () => {
    g.clearRect(0, 0, 360, 100); g.strokeStyle = '#1c1a3c'; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round';
    for (const l of mine.lines) { g.beginPath(); l.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); }
    if (mine.lines.length) return;
    g.font = '15px "PT Mono", monospace'; g.fillStyle = 'rgba(40,20,10,.62)'; g.textAlign = 'center'; g.fillText(t('signHere'), 180, 56);
  }; draw();
  // While you type, only wrong signs are removed (a dot is as good as a colon). The colon is added when you leave the field.
  time.addEventListener('input', () => { const clean = time.value.replace(/[.,\s]/g, ':').replace(/[^\d:]/g, ''); if (clean !== time.value) time.value = clean; mine.lied = false; mine.time = clean; });
  time.addEventListener('change', () => { if (readTime(time.value)) mine.time = time.value = time.value.replace(/^(\d+):?(\d{2})$/, '$1:$2'); });
  for (const el of [time, $('repCount'), $('repLast')]) el.addEventListener('keydown', e => { if (e.code === 'Escape') closeOverlay(); e.stopPropagation(); });
  form.addEventListener('change', e => {
    mine.lied = false; mine.count = $('repCount').value; mine.last = $('repLast').value; mine.checked = form.checked.value; save();
    if (e.target.name === 'checked') { honest() ? Sound.tone(220, 1.5, { type: 'triangle' }) : Sound.bad(); }
  });
  const at = e => { const r = sign.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 360 / r.width), Math.round((e.clientY - r.top) * 100 / r.height)]; };
  sign.addEventListener('pointerdown', e => { sign.setPointerCapture(e.pointerId); line = [at(e)]; mine.lines.push(line); draw(); });
  sign.addEventListener('pointermove', e => { if (!line) return; const p = at(e), q = line.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 2) { line.push(p); draw(); } });
  sign.addEventListener('pointerup', () => { line = null; save(); });
  form.addEventListener('reset', e => { e.preventDefault(); mine.lines = []; draw(); save(); });
  form.addEventListener('submit', e => {
    e.preventDefault(); const { h, m } = CONFIG.fallTime, typed = readTime(time.value);
    if (ink() < 80) { Sound.bad(); typeOut($('repMsg'), t('s_noSign')); return; }
    if (!typed) { Sound.bad(); typeOut($('repMsg'), t('s_noTime')); time.focus(); return; }          // not a time at all: a typing mistake is not a wrong answer
    Sound.play('stamp', { vol: 0.8 });
    const facts = typed[0] % 12 === h % 12 && typed[1] === m && Number($('repCount').value) === Object.keys(CONFIG.tenants).length && $('repLast').value === ANSWERS.lastIn;
    if (!facts && Number($('repCount').value) === CONFIG.decoys.count) { Sound.voice(); typeOut($('repMsg'), t('s_decoyCount')); return; }   // believed the newspaper
    if (!facts || (!honest() && !mine.lied)) {                       // never says WHICH answer is wrong
      game.quake = 0.5; if (!honest()) game.blackout = 0.6; typeOut($('repMsg'), t('s_lie'));
      panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake');
      if (!facts) wrong('report', 's_lie'); else { mine.lied = true; Sound.voice(); save(); }                          // the lie itself is a choice, not a mistake: no strike
      return;
    }
    game.ending = !honest() ? 2 : isSolved('call38') ? 3 : 1; closeOverlay(); solve('report');                                                   // the same lie a second time is accepted
  });
}
