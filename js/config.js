/* ============================================================
   CONFIG – all puzzle solutions live here, in ONE place.
   The clues in the world (painting, TV picture, plates, glowing
   digits, chalk drawing...) are DRAWN from these values, so if you
   change a number here, the clue and the answer change together.
   ============================================================ */
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const CONFIG = {
  // The time the lift fell. Painting shows it, clock and final report need it.
  fallTime: { h: 3, m: 40 },

  // The three neighbours and the floor each one lived on.
  tenants: { bird: { floor: 2 }, fish: { floor: 7 }, deer: { floor: 4 } },
  // Letters for people who never lived here. They must stay on the pile.
  strangers: ['wolf', 'fox'],

  // TV: order on the screen. The slider positions (0-100) are drawn on the tape box.
  tvOrder: ['bird', 'fish', 'deer'],
  // Books in the cabinet: [width, height, colour of the cover, sign on the spine]. The right one is 'wine' with the bird.
  books: [[0.072, 0.31, 'moss', 'fish'], [0.066, 0.285, 'wine', 'deer'], [0.078, 0.33, 'tan', 'cage'], [0.07, 0.3, 'moss', 'bird'], [0.066, 0.295, 'ink', 'deer'], [0.074, 0.32, 'wine', 'fish'], [0.07, 0.305, 'wine', 'bird'], [0.066, 0.29, 'tan', 'fish'], [0.072, 0.315, 'ink', 'bird'], [0.066, 0.28, 'moss', 'deer']],
  tv: { tracking: 70, hold: 30, contrast: 60, tolerance: 9 },

  // Phone: heaviest first, the flying one last, then your own floor  -> 4 7 2 9
  phoneOrder: ['deer', 'fish', 'bird'], ownFloor: 9,

  // Fuse box: exactly `up` switches must be on, and together they must take exactly `amps`.
  fuse: { amps: 16, up: 3, switches: [6, 3, 10, 4, 5, 9] },

  // Dinner: only the dove's plate has bones. The recipe text gives the other two:
  // carp = dove / 2,  stag = carp + 3
  doveBones: 4, stagExtra: 3,

  // Last ride of the lift, floor by floor. One number is smudged in the log.
  // Fridge -> direction of every move.   Lift -> order in which the neighbours got in.
  ride: [1, 4, 3, 5, 2, 6, 7, 9, 0], smudged: 3,

  // Safe: each glowing digit has a symbol. The calendar gives the order of the symbols.
  safeCode: '6108', safeSymbols: ['deer', 'bird', 'cage', 'fish'], wallOrder: ['bird', 'fish', 'cage', 'deer'],

  // Bathroom pipes: they knock in this order, every pipe once. The mirror says "backwards".
  knocks: [1, 3, 2, 4],

  // Resonator: three waves. 1 = outer ring, 4 = core.
  waves: [[3, 2, 1], [1, 2, 3, 4], [4, 3]],

  // Lift panel: which of the 5 hollows are used (0 = first). The mirror shows them reversed.
  hollows: [0, 2, 3],

  // Guessing: the wrong answer with this number brings the neighbour. You have hideSeconds to hide.
  strikes: 3, hideSeconds: 14,
  // Everybody meets him once: the water in the bathroom makes a noise. after = seconds until he comes; more time to hide, because it may be the first time.
  noise: { after: 6, hideSeconds: 20 },

  // Scares: how many seconds the neighbour stays once the player has SEEN him. Then the light blinks and he is gone.
  ghostSeconds: { door: 0.8, strike: 0.4, dark: 0.5, crank: 0.35 },

  // Bathroom: seconds until the water is hot, and then until the mirror is full of steam.
  boilerSeconds: 4, steamSeconds: 2.5,

  // Red herrings: false answers with their own reaction. They never count as mistakes.
  decoys: { phone: '3157', advert: '2479', clock: { h: 8, m: 15 }, safe: '1987', count: 4 },

  gazeSeconds: 4,      // how long to look at the painting without moving
  shakesNeeded: 10,    // changes of direction while shaking the jar
  crankTurns: 16,      // Q/E alternations
  reach: 2.3,          // how far the player's hand reaches (metres)
};

/* Values calculated from the config – never typed by hand. */
const ANSWERS = {
  phone: CONFIG.phoneOrder.map(n => CONFIG.tenants[n].floor).join('') + CONFIG.ownFloor,
  bones: { bird: CONFIG.doveBones, fish: CONFIG.doveBones / 2, deer: CONFIG.doveBones / 2 + CONFIG.stagExtra },
  arrows: CONFIG.ride.slice(1).map((f, i) => (f > CONFIG.ride[i] ? 'ArrowUp' : 'ArrowDown')),
  boarding: CONFIG.ride.map(f => Object.keys(CONFIG.tenants).find(n => CONFIG.tenants[n].floor === f)).filter(Boolean),
  valves: [...CONFIG.knocks].reverse(),
  // The set of switches that fits (found by trying all of them, so CONFIG.fuse can be changed freely)
  breakers: Array.from({ length: 2 ** CONFIG.fuse.switches.length }, (_, n) => CONFIG.fuse.switches.map((a, i) => !!(n >> i & 1))).find(set => set.filter(Boolean).length === CONFIG.fuse.up && CONFIG.fuse.switches.reduce((s, a, i) => s + (set[i] ? a : 0), 0) === CONFIG.fuse.amps),
};
ANSWERS.slots = [0, 1, 2, 3, 4].map(i => ANSWERS.boarding[CONFIG.hollows.indexOf(i)] || null);

/* Icons (24x24 SVG paths). Used in the HTML *and* drawn on canvas textures. */
const ICONS = {
  bird: 'M2 14c3-1 5-6 9-7 1-3 5-4 7-2l4 1.500-3.500 1c0 5-3 9-8 9.500l-1 4h-1.200l.2-4c-2 0-4.500-1-6.500-3z',
  fish: 'M2 12c4-6 11-7 15-2l5-4c-1 4-1 8 0 12l-5-4c-4 5-11 4-15-2z',
  deer: 'M12 23l-2.500-4-1-5-4.500-2.500 4.500.2c-1-2-4.500-2.500-5.500-6.700l.6-3 1.200 2.800 2 1-.6-4 1-.8 1.300 5 1.700 3h3.600l1.700-3 1.300-5 1 .8-.6 4 2-1 1.200-2.800.6 3c-1 4.200-4.500 4.700-5.500 6.700l4.500-.2-4.500 2.500-1 5z',
  cage: 'M11 1h2v3a8 8 0 0 1 7 8v8h1v2H3v-2h1v-8a8 8 0 0 1 7-8zM6 12v8h2v-8zm4-1v9h1.500v-9zm3 0v9h1.500v-9zm3 1v8h2v-8z',
  stamp: 'M9 2h6v4l-1.500 6H19v5H5v-5h5.500L9 6zM4 19h16v3H4z',
  clockKey: 'M7 3a5 5 0 0 1 4 8l0 0 1 1 8 8v2h-3v-2h-2v-2h-2l-3.500-4A5 5 0 1 1 7 3zm0 3a2 2 0 1 0 .01 0z',
  tape: 'M2 6h20v12H2zM7.500 9a3 3 0 1 0 .01 0zM16.500 9a3 3 0 1 0 .01 0z',
  fuse: 'M9 2h6v4H9zM8 7h8v10H8zM9 18h6v4H9z',
  crank: 'M3 9h4v-3h3v9h8v-4h3v10h-3v-3H7v-6H3z',
  flatKey: 'M6 8a4 4 0 1 1-.01 8A4 4 0 0 1 6 8zm4 3h12v5h-2v-2.500h-2V16h-2v-2.500h-6z',
  report: 'M5 2h10l4 4v16H5zM8 9h8v1.500H8zM8 13h8v1.500H8zM8 17h5v1.500H8z',
};
ANSWERS.lastIn = ANSWERS.boarding.at(-1);
