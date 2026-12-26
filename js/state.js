/* ============================================================
   STATE – one shared source of truth for the whole game.
   Every puzzle says what it REQUIRES, what it GIVES and what it USES.
   In the game only solve() marks a puzzle as solved, and it refuses when
   the requirements are missing. So a player cannot skip a puzzle.
   Somebody who edits the save by hand can, see loadSave().
   ============================================================ */
const PUZZLES = {
  // Living room
  painting:  { room: 'living',  requires: [] },
  clock:     { room: 'living',  requires: ['painting'], gives: ['clockKey'] },
  drawer:    { room: 'living',  requires: ['clock'],    uses: ['clockKey'], gives: ['tape'] },
  tv:        { room: 'living',  requires: ['drawer'],   uses: ['tape'] },
  phone:     { room: 'living',  requires: ['tv'] },
  book:      { room: 'living',  requires: [],           gives: ['bird'] },
  // Kitchen
  jar:       { room: 'kitchen', requires: ['phone'],    gives: ['fuse'] },
  fuse:      { room: 'kitchen', requires: ['jar'],      uses: ['fuse'] },
  stove:     { room: 'kitchen', requires: ['fuse'],     gives: ['fish'] },
  fridge:    { room: 'kitchen', requires: ['fuse'],     gives: ['crank'] },
  safe:      { room: 'kitchen', requires: ['fuse'],     gives: ['flatKey'] },
  frontdoor: { room: 'kitchen', requires: ['safe'],     uses: ['flatKey'] },
  // Bathroom
  bmirror:   { room: 'bath',    requires: ['fuse'] },
  pipes:     { room: 'bath',    requires: ['bmirror'],  gives: ['stamp'] },
  // Landing
  mail:      { room: 'landing', requires: ['frontdoor', 'tv'],     gives: ['deer', 'report'] },
  crank:     { room: 'landing', requires: ['frontdoor', 'fridge'], uses: ['crank'] },
  rings:     { room: 'landing', requires: ['crank'] },
  // Lift = finale: needs something from every room
  offerings: { room: 'lift',    requires: ['rings', 'book', 'stove', 'mail'], uses: ['bird', 'fish', 'deer'] },
  report:    { room: 'lift',    requires: ['offerings', 'clock', 'pipes'], uses: ['report', 'stamp'] },
  // The way to flat 38. Optional: the game can be finished without it, so it is not counted in "x / 19".
  mat38:     { room: 'landing', optional: true, requires: ['frontdoor'],          gives: ['key38'] },
  stairs:    { room: 'landing', optional: true, requires: ['frontdoor'],          uses: ['key38'] },
  wall38:    { room: 'stairs',  optional: true, requires: ['stairs', 'offerings'], memories: true },      // and all five memories
  call38:    { room: 'flat38',  optional: true, requires: ['wall38'] },
};
const MAIN = Object.keys(PUZZLES).filter(id => !PUZZLES[id].optional);

const SAVE_KEY = 'ninth-floor-save-2';
const freshState = () => ({ solved: [], notes: [], seen: [], stolen: null, seconds: 0, hints: 0, asked: {}, events: 0, book: [], pin: null, told: [], wip: null, at: null, back: false });
let state = freshState();

/* Half-finished work. The rule: if you can see your progress on the object, it is kept. If you cannot see it, it resets.
   These parts of `game` are copied into state.wip with every save, and back into `game` by startGame() (main.js).
   Not here, so they reset: the number on the phone, the code of the safe, the arrows of the fridge.
   The strikes are here so that a reload does not wash your mistakes away. */
const WIP = ['minutes', 'tapeIn', 'tvKnobs', 'fuseIn', 'crankIn', 'breakers', 'knobs', 'boiler', 'heat', 'hot', 'steam', 'bathOpen', 'shut', 'turned', 'mail', 'rings', 'slots', 'report', 'strikes'];

/* Five optional memories. They are ordinary notes; the journal counts them apart (0 / 5). */
const MEMORIES = ['coat', 'fishcard', 'pills', 'request', 'jacket'];
const remembers = id => state.notes.includes(id);
const allMemories = () => MEMORIES.every(remembers);

const isSolved = id => state.solved.includes(id);
const canSolve = id => !isSolved(id) && PUZZLES[id].requires.every(isSolved) && (PUZZLES[id].uses || []).every(has) && (!PUZZLES[id].memories || allMemories());

/* The inventory is CALCULATED from the solved puzzles, so it can never be out of sync. */
function inventory() {
  const given = state.solved.flatMap(id => PUZZLES[id].gives || []);
  const used = state.solved.flatMap(id => PUZZLES[id].uses || []);
  return given.filter(item => !used.includes(item) && item !== state.stolen);     // stolen = in the birdcage (hunt.js)
}
const has = item => inventory().includes(item);

function solve(id) {
  if (!canSolve(id)) return false;
  state.solved.push(id);
  game.strikes[id] = 0;
  save();
  EFFECTS[id](false);                       // change the 3D world (effects.js)
  showItems(PUZZLES[id].gives || []);
  return true;
}

/* ---------- wrong answers ----------
   Guessing must cost something, more each time:
   1st mistake: only a line.  2nd: the lights fail and he shows himself.  3rd: he comes for you.
   The strikes are saved at once. The third one is paid only when the hunt is over (endHunt): if you reload before that, he comes again. */
function wrong(id, line) {
  const n = game.strikes[id] = (game.strikes[id] || 0) + 1; save(); Sound.bad();
  if (n < CONFIG.strikes - 1) { say(line); return; }
  closeOverlay();
  if (n < CONFIG.strikes) { punish(); say('s_strike'); return; }
  startHunt(id);
}

/* Every checked answer goes through here. Three cases:
   right -> solved;  right, but the clue has not been found yet -> a line, never a strike;  wrong -> strike. */
function answer(id, right, line) {
  if (right && solve(id)) return true;
  if (right && !isSolved(id)) say('s_early'); else wrong(id, line);
  return false;
}

function addNote(key) { if (!state.notes.includes(key)) { state.notes.push(key); save(); } }

/* A line that is said only once in the whole game. */
function once(key) { if (state.told.includes(key)) return false; state.told.push(key); say(key); return true; }

function save() {
  if (game.started) {
    state.wip = Object.fromEntries(WIP.map(key => [key, game[key]]));
    if (!game.ride && !game.hidden && !game.hunt) state.at = [player.x, player.z, player.yaw, player.pitch];     // where "Continue" puts you
  }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* storage may be blocked */ }
}
function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!data || !Array.isArray(data.solved)) return null;
    // Leave out unknown puzzles and puzzles whose requirements are missing, so that a damaged or old save cannot break the game.
    // This is NOT a protection: a save edited by hand is accepted when its list is complete and in the right order. The tests start this way.
    const ok = [];
    for (const id of data.solved)
      if (PUZZLES[id] && PUZZLES[id].requires.every(r => ok.includes(r))) ok.push(id);
    return { ...freshState(), ...data, solved: ok };        // an old save has no wip and no at: they stay null
  } catch { return null; }
}
/* The endings you have seen. They have their own key, so clearSave() does not delete them. */
const ENDINGS = [1, 2, 3], ENDINGS_KEY = 'ninth-floor-endings';
function seenEndings() { try { return JSON.parse(localStorage.getItem(ENDINGS_KEY)) || []; } catch { return []; } }
function addEnding(n) { try { localStorage.setItem(ENDINGS_KEY, JSON.stringify([...new Set([...seenEndings(), n])])); } catch { /* ignore */ } }
/* When an ending starts, the save goes one step back: everything as it was, but the report is not sent and its form is empty.
   So "Back to the lift" on the end screen, and "Continue" in the menu, both lead back to the lift. back = true changes the text of that menu button. */
function saveBeforeReport() {
  const before = { ...state, solved: state.solved.filter(id => id !== 'report'), wip: { ...state.wip, report: freshGame().report }, back: true };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(before)); } catch { /* storage may be blocked */ }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } }
