# Learn the DOM events of "The Ninth Floor"

Everything you need to explain at the defence, in simple English, with the real code. The Bulgarian word is in brackets when you will need it.
Short Bulgarian answers for the defence itself: [DEFENCE.md](DEFENCE.md).

**How to study:** read parts 1–6 first, they are the core (the DOM part is worth 35 points out of 100). Then 7–10. Then do the experiments in part 12 yourself. Contains all puzzle solutions.

---

## 0. For the teacher chat

*You are a friendly teacher. The student built a 3D escape room game and must defend it at school. This file is all you need; you cannot see the project.*

- Ask **one question at a time** and wait for the answer. Do not show the answer together with the question.
- Start with parts 1–6, then 7–10. Mix four kinds of questions: "what is…", "why did we use X and not Y", "here is a piece of code, what happens if…", and "how would you change…".
- After each answer say: correct, partly, or wrong; explain in two or three simple sentences; ask the same thing again later in other words if it was not correct.
- Do not accept words learned by heart. Ask "why?" or ask for an example from the game.
- After every 10 questions give a score and the weakest topic.
- At the end do a practice defence: 5 questions as a strict examiner, in Bulgarian, based on part 13.

---

## 1. The basics

**DOM** (Document Object Model): the browser turns the HTML into a tree of objects. JavaScript can read and change this tree.

**Event** (събитие): a message from the browser: "something happened" – a click, a key, the page was resized.

**Listener / handler** (слушател / обработчик): a function that runs when the event comes.

```js
element.addEventListener('click', function (e) { /* e = the event object */ });
```

Three parts: **who** listens (`element`), **for what** (`'click'`), **what to do** (the function). The third argument is optional: `{ capture: true }` or `{ passive: false }`.

Why `addEventListener` and not `onclick = …`? `onclick` holds only one function, a second one replaces the first. `addEventListener` can add many, and it can use the capture phase.

**Useful things in the event object `e`:**

| Property | Meaning | Where we use it |
|---|---|---|
| `e.type` | name of the event | `delegate()` looks up `ACTIONS[e.type]` |
| `e.target` | the element where it happened | which object, which book, which letter |
| `e.currentTarget` | the element whose listener runs now | which ring is hearing the wave |
| `e.code` | the physical key: `KeyW`, `ArrowUp` | all keys |
| `e.repeat` | `true` when the key is held and repeats | fridge and generator ignore repeats |
| `e.button` | 0 left, 1 middle, 2 right | jar only with the left button |
| `e.movementX/Y` | how far the mouse moved since the last event | camera, shaking the jar |
| `e.deltaY` | wheel: below 0 = up, above 0 = down | clock, stove, TV |
| `e.clientX/Y` | position in the window | dial, signature, TV knobs |
| `e.pointerId` | which pointer (mouse, finger, pen) | `setPointerCapture` |
| `e.relatedTarget` | `mouseover`/`mouseout`: the other element | `updateFocus()` |
| `e.eventPhase` | 1 capture, 2 target, 3 bubble | the live event log (key L) |

**Why `e.code` and not `e.key`?** `e.key` is the letter that would be typed. With a Bulgarian keyboard the W key gives another letter and walking would break. `e.code` is the place of the key, always `KeyW`.

---

## 2. The journey of an event: capturing, target, bubbling

The most important part. An event does not simply "happen" on one element. It travels through the tree in three phases:

```
            window
              │  ▲
 1. CAPTURING │  │ 3. BUBBLING
    (down)    ▼  │    (up)
            #world
              │  ▲
          #o-cabinet
              │  ▲
              ▼  │
          #o-drawer1   ← 2. TARGET
```

1. **Capturing** (прихващане): from `window` down to the target. Only listeners with `{ capture: true }` hear it.
2. **Target**: the element itself.
3. **Bubbling** (изплуване): from the target back up to `window`. Normal listeners hear it. This is the default.

| | Capturing | Bubbling |
|---|---|---|
| Direction | down, outside → inside | up, inside → outside |
| When | first | last |
| How | `addEventListener(t, f, { capture: true })` | `addEventListener(t, f)` |
| Good for | stopping something **before** it arrives | reacting **after** a child was touched |

Not every event bubbles. `mouseenter`, `mouseleave`, `focus`, `blur` do not. `mouseover`, `mouseout`, `click`, `keydown`, `input` do.

### `target` and `currentTarget`
- `e.target` = **where** it happened. Stays the same during the whole journey.
- `e.currentTarget` = **whose listener runs now**. Changes at every step.

You click a drawer. In the cabinet's listener `e.target` is the drawer and `e.currentTarget` is the cabinet.

### `stopPropagation()` and `preventDefault()` – not the same thing!

| | What it stops | Example |
|---|---|---|
| `e.stopPropagation()` | the **journey**: no more elements hear the event | no power → the stove never gets the event |
| `e.preventDefault()` | the **browser's own reaction** | no browser menu on right click |

They are independent. After `preventDefault()` the event still travels. After `stopPropagation()` the browser still does its normal thing.

Small trap: `stopPropagation()` does **not** stop other listeners on the **same** element. For that there is `stopImmediatePropagation()`. We do not need it.

---

## 3. How events reach 3D objects (the "DOM twins")

**The problem.** The 3D room is a picture on one `<canvas>`. A 3D drawer is pixels, not an HTML element. The browser only knows "click on the canvas".

**The idea.** Every interactive 3D object has a **twin** (DOM близнак): an empty `<div>` inside a hidden `#world`, nested the same way as in the room:

```
#world › #room-living › #o-cabinet › #o-books › #o-redbook
```

The twins are made by `interactive()` in `world.js`, for example `<div id="o-redbook" data-id="redbook" data-reach="2.3">`.

**Three steps** (`events.js`):

1. `findFocus()` sends a ray (`THREE.Raycaster`) from the middle of the camera. The first visible object it hits, if it is near enough, is the focus: `focusEl` is its twin.
2. `forward(e)` copies the real event and sends the copy to the twin:

```js
function forward(e) {
  if (game.mode !== 'play' || !focusEl) return;
  const copy = new e.constructor(e.type, e);   // same type, button, key, deltaY...
  focusEl.dispatchEvent(copy);
  if (copy.defaultPrevented) e.preventDefault();
}
```

3. From there it is a normal DOM event: capturing down, target, bubbling up.

`new e.constructor(e.type, e)` means: a mouse event makes a new `MouseEvent`, a key makes a new `KeyboardEvent`, with the same values. **Why a copy?** An event that is already travelling cannot be sent a second time. **Why not call a function directly?** Because then there is no real capturing, bubbling, `target` and delegation, and those are the topic of the project.

**`mouseover` / `mouseout`** are made by us. In `updateFocus()`, when the crosshair moves to another object, the old twin gets `mouseout` and the new one `mouseover`, both with `{ bubbles: true }`. An event you create does not bubble unless you say so.

The close-up screens (phone, TV, safe, mail, resonator, report, notebook) are ordinary HTML. They get real events directly.

---

## 4. Capturing in the game: `powerGuard`

Before the fuse is fixed the kitchen has no electricity.

```js
function powerGuard(e) {
  const needsPower = e.target.dataset.power === 'needed' && !isSolved('fuse');
  // ...
  if (needsPower && USING.includes(e.type)) {
    e.stopPropagation();
    say('s_noPower');
  }
}
worldEl.addEventListener(type, powerGuard, { capture: true });
```

(shortened) `#world` is above all objects, so on the way **down** it hears the event first. If there is no power it stops the event, and the stove never knows that you touched it.

The same function stops the puzzles while the neighbour is looking for you: first hide, then think.

**Why capture?** We need to decide **before** anybody reacts. With bubbling it would be too late: the objects below would already have heard the event, and `stopPropagation()` on `#world` would not even stop `delegate`, because that listener is on the same element. You can see this yourself in experiment 5.

---

## 5. Bubbling in the game: `cabinetRattle`

```js
function cabinetRattle(e) {
  if (e.target === e.currentTarget) return;    // the cabinet itself, not a child
  tween(0.35, k => { W.vase.rotation.z = Math.sin(k * 30) * 0.1 * (1 - k); });
  if (++rattles % 9 === 0) { Sound.knock(); say('s_noise'); }
}
$('o-cabinet').addEventListener('click', cabinetRattle);
```

The cabinet has **one** listener. You click a drawer or a book; the click **bubbles up** to the cabinet and the vase shakes. The cabinet does not know which child was touched and does not need to. Every ninth click somebody knocks back.

`e.target === e.currentTarget` is true only when you click the cabinet itself. Then nothing happens.

### Both as a puzzle: the resonator (`openRings` in `overlays.js`)

Four `<div>` rings inside each other: А (1, outside) › Б (2) › В (3) › Г (4, the core). **Each ring has two click listeners:**

```js
for (const r of rings) {
  r.addEventListener('click', e => sound(e, 'capture'), { capture: true });
  r.addEventListener('click', e => sound(e, 'bubble'));
}
function sound(e, phase) {
  if (playing || mine.direction !== phase) return;          // the switch Inward / Outward
  const ring = Number(e.currentTarget.dataset.ring);        // the ring that hears it now
  if (ring === mine.felt) { e.stopPropagation(); muffled = true; return; }   // the felt
  wave.push(ring);
}
```

- **Inward** (Навътре) = the capture listeners play: from the outside to the ring you clicked.
- **Outward** (Навън) = the bubble listeners play: from the ring you clicked to the outside.
- **Felt** (филц) = `stopPropagation()`: this ring is silent and the wave stops there.

| You click | Direction | Felt | You hear |
|---|---|---|---|
| В | Outward | – | В Б А |
| Г | Inward | – | А Б В Г |
| Г | Outward | Б | Г В |
| Г | Inward | Б | А |
| Б | Inward | – | А Б |

The first three rows are the solution. Look at row 4: the same felt, but the wave comes from outside, so only А is heard. If you can explain rows 3 and 4, you understand the whole topic.

Here `currentTarget` is needed, not `target`: `target` is always the clicked ring, `currentTarget` is the ring that sounds now.

---

## 6. Event delegation in the game: `delegate`

**Delegation** (делегиране): one listener on the parent instead of one on every child. It works **because** events bubble.

```js
function delegate(e) {
  const el = e.target.closest('[data-id]');          // which object?
  const action = ACTIONS[e.type]?.[el.dataset.id];   // what does it do for this event?
  if (!action) return;
  action(e, el);
}
for (const type of WORLD_EVENTS) worldEl.addEventListener(type, delegate);
```

(shortened) `ACTIONS` in `actions.js` is a table: event type → object → function.

```js
const ACTIONS = {
  click:       { calendar: () => {…}, drawer1: () => {…} },
  dblclick:    { redbook: () => solve('book'), oven: () => {…} },
  contextmenu: { drawer2: () => {…}, valve1: undoValve },
  mousedown:   { jar: e => {…}, receiver: e => {…} },
  wheel:       { clock: e => {…}, 'knob-bird': e => turnKnob('bird', e) },
  keydown:     { clock: e => {…}, fridge: e => {…}, crankbox: turnCrank },
  keyup:       { clock: e => {…} },
  mouseover:   { painting: () => {…} },
  mouseout:    { painting: () => {…}, bricks: () => {…} },
};
```

`closest('[data-id]')` goes from the element up through its parents until it finds one with `data-id`. `?.` means "if this does not exist, give `undefined`, no error".

**Why we chose it:**
1. There are 89 objects and 10 event types. Ten listeners instead of hundreds.
2. A new object is one new line in the table.
3. All the logic is in one place.
4. It also works for elements that are added later. The letters on the mail screen are drawn again after every move, and nothing has to be attached again.

**Why `mouseover` and not `mouseenter`?** `mouseenter` does not bubble, so the listener on `#world` would never hear it.

Delegation is also used in the menu (`[data-do]`), the journal, the phone dial (the hole is `e.target`), the TV form and the mail panel.

### The order on `#world`
For each event type `#world` has three listeners:

1. `powerGuard` – capture, on the way down: may stop everything;
2. `delegate` – bubble, on the way up: does the action;
3. `e => e.stopPropagation()` – bubble, last: the copy goes no higher.

**Why number 3?** The copied `keydown` would climb up to `window`. There our real `keydown` listener would hear it, copy it again, and so on forever.

Full journey of a click on a drawer: canvas `click` → `forward` makes a copy → `powerGuard` (capture on `#world`) → `#o-drawer1` → `cabinetRattle` (bubble on `#o-cabinet`) → `delegate` (bubble on `#world`) → stopped.

---

## 7. All events we use

31 types from 7 categories. The assignment wants 12 types from 4. Know **one sentence** for each: what it does and why this one.

**Mouse**

| Event | Where and why |
|---|---|
| `click` | look, take, open; all buttons |
| `dblclick` | the red book, the oven: one click is not enough |
| `contextmenu` | the middle drawer opens only with the right button; on a valve it takes back the last turn |
| `mousedown` | take the jar; start holding a valve or the phone receiver in flat 38 |
| `mouseup` | let them go. We listen on `window`, so it is heard even when you no longer look at the object |
| `mousemove` | camera; shaking the jar; the portrait wants **no** movement |
| `mouseover` / `mouseout` | look at an object / look away: starts and stops the portrait; looking away resets the bricks |
| `mouseleave` | resonator: no ring stays lit when the mouse leaves |

**Keyboard**

| Event | Where and why |
|---|---|
| `keydown` | walking, fridge ↑↓, generator Q/E, R on the clock, figures 1–3, journal, hints |
| `keyup` | stop walking; letting go of R means "this is my answer" |

**Wheel**

| Event | Where and why |
|---|---|
| `wheel` | clock hands, stove knobs, TV knobs: turning feels like turning |

**Pointer** (mouse, finger and pen in one)

| Event | Where and why |
|---|---|
| `pointerdown`, `pointermove`, `pointerup` | phone dial, signature, wiping the mirror, TV knobs, notebook: start, drag, end |
| `pointercancel` | the browser took the pointer away: end it as if you let go |
| `lostpointercapture` | TV and notebook: the drag is surely over |

**Form**

| Event | Where and why |
|---|---|
| `input` | on **every** small change: the TV picture, only digits in the safe, settings |
| `change` | when the choice is **finished**: the TV checks the answer only when you let go |
| `submit` | safe and report: check the answer |
| `reset` | report: clears only the signature (`preventDefault()` keeps the other fields) |

**Drag**

| Event | Where and why |
|---|---|
| `dragstart` | take a letter: `dataTransfer.setData` remembers which |
| `dragover` | `preventDefault()` here means "you may drop here" |
| `dragleave` | the mailbox stops shining |
| `drop` | put the letter in the box: `dataTransfer.getData` |

**Window and document**

| Event | Where and why |
|---|---|
| `resize` | new size of the picture |
| `blur` | the window lost focus: let go of all keys, or the player would walk alone, because `keyup` never comes |
| `visibilitychange` | other tab: save and pause |
| `beforeunload` | closing the page: save |
| `pointerlockchange` | Esc released the mouse: pause |
| `pointerlockerror` | the browser refused: after three times play without the lock |

### Every `preventDefault()` and its reason

| Event | The browser would… |
|---|---|
| `contextmenu` | show its menu |
| `submit` | reload the page |
| `reset` | empty the whole form |
| `wheel` | scroll or zoom |
| `dragover` | forbid dropping |
| `keydown` Tab, Space, ↑, ↓ | jump between buttons, scroll |
| `pointerdown` TV, notebook | select text or start its own dragging |

`wheel` is registered with `{ passive: false }`. A *passive* listener promises never to call `preventDefault()`; we do call it, so we say "not passive".

### Every `stopPropagation()` and its reason
1. `powerGuard`: no electricity, or the neighbour is coming.
2. `#world`, the last listener: copies must not reach `window` (endless loop).
3. The felt in the resonator: the wave stops.
4. Text fields of the safe and the report: typing must not trigger game keys.

### Pairs they like to ask about
- **`input` / `change`**: every movement / finished.
- **`mouseover` / `mouseenter`**: bubbles / does not bubble.
- **`mousedown` + `mouseup` / `click`**: two separate moments, so you can measure holding / one whole press.
- **Mouse / Pointer events**: only mouse / mouse, finger, pen, and `setPointerCapture`, which keeps the events coming when the pointer leaves the element.
- **`keydown` / `keyup`**: pressed (repeats while held) / let go.

### The right click story
While the mouse is locked (Pointer Lock), Chromium did not send `contextmenu` in our tests. So on `mouseup` with the right button we wait 40 ms; if no `contextmenu` came, we make one: `new MouseEvent('contextmenu', e)`.

---

## 8. Combinations: the order matters

| Puzzle | Events, in this order |
|---|---|
| Clock | look + hold R (`keydown`) → `wheel` → let go of R (`keyup`) |
| Portrait | `mouseover`, then 4 seconds **without** `mousemove` |
| Jar | `mousedown` → `mousemove` left and right 10 times → before `mouseup` |
| Fuse box | `click` with the fuse → the right three switches → `click` on the red lever |
| Stove | `wheel` on three knobs → `dblclick` on the oven |
| Generator | `click` puts the crank → `keydown` Q, E, Q, E… |
| Pipes | `mousedown` and hold, valves in the right order; `contextmenu` takes back |
| Figures | `keydown` 1–3 picks a figure → `click` on a hollow |
| Report | `input` + `change` + draw a signature (`pointer…`) → `submit` |

How does the clock know that R is held? A variable remembers it. This is the general trick for every combination: **the first event writes into `game`, the second event reads it.**

```js
keydown: { clock: e => { if (e.code === 'KeyR') holdClock(true); } },            // game.clockHeld = true
wheel:   { clock: e => { if (game.clockHeld) turnClock(wheelSteps(e)); } },
keyup:   { clock: e => { if (e.code === 'KeyR' && game.clockHeld) { holdClock(false); checkClock(); } } },
```

(shortened)

---

## 9. Movement, camera, collisions

**Movement.** Events only remember which keys are down:

```js
window.addEventListener('keydown', e => { player.keys.add(e.code); });     // player.keys is a Set
window.addEventListener('keyup',   e => { player.keys.delete(e.code); });
```

(shortened) Every frame `updatePlayer(dt)` reads the `Set`, works out the direction from where you look, and moves the player. **Why not move inside `keydown`?** When a key is held, `keydown` comes once, waits, then repeats unevenly. The walk would stutter.

**`dt`** is the time since the last frame. Distance = speed × `dt`, so you walk equally fast on a slow and on a fast computer.

**`requestAnimationFrame(frame)`** asks the browser to call `frame` before the next picture, about 60 times a second. This is the game loop.

**Camera.** Pointer Lock hides the mouse and gives only movement:

```js
player.yaw   -= e.movementX * k;                                   // left / right
player.pitch = clamp(player.pitch - e.movementY * k, -1.45, 1.45); // up / down, limited so you cannot turn over
```

(shortened) Esc releases the mouse, the browser sends `pointerlockchange`, the game pauses.

**Collisions** (`collide()` in `player.js`). The player is a circle, furniture is rectangles. Find the point of the rectangle nearest to the player. If it is nearer than the radius (0.23 m), push the player out. Fast movement is cut into small steps, so you cannot jump through a wall.

---

## 10. The state: which puzzles are solved

Everything is in one object, `state` (`state.js`). One table says what each puzzle needs:

```js
const PUZZLES = {
  clock:  { room: 'living', requires: ['painting'], gives: ['clockKey'] },
  drawer: { room: 'living', requires: ['clock'], uses: ['clockKey'], gives: ['tape'] },
  // ...
};
```

- `requires` – these puzzles must be solved first;
- `uses` – you must have these things, and they are used up;
- `gives` – you receive these things.

**Only `solve(id)` can mark a puzzle as solved:**

```js
function solve(id) {
  if (!canSolve(id)) return false;     // something is missing → nothing happens
  state.solved.push(id);
  save();
  EFFECTS[id](false);                  // change the 3D world
  return true;
}
```

(shortened) So nobody can skip to the end: `solve('report')` refuses until the figures, the clock and the pipes are solved, and those need others, and so on.

**The inventory is calculated**, not stored: all `gives` minus all `uses`. It can never disagree with the solved puzzles.

**Checking an answer** goes through `answer(id, right, line)`: right → `solve`; right but too early → only "True. But how do I know that?"; wrong → `wrong()`. First mistake: a line. Second: the light fails. Third: the neighbour comes and you must hide.

**Saving.** `localStorage.setItem(key, JSON.stringify(state))`. `localStorage` keeps only text, so the object becomes text with `JSON.stringify` and comes back with `JSON.parse`. Honest limit: somebody can edit the save by hand. A real protection needs a server.

**Restart.** "New game" deletes the save (`clearSave()`) and starts again.

**All answers live only in `CONFIG`** (`config.js`). The clues in the room are drawn from the same numbers, so a change there changes the clue and the answer together.

### The 19 puzzles in one line each

| Puzzle | What you do | Needs |
|---|---|---|
| painting | look 4 s without moving → the time 3:40 | – |
| clock | set 3:40 | painting |
| drawer | right click with the winding key → tape | clock |
| tv | three knobs → floors 2, 7, 4 | drawer |
| phone | dial 4729 | tv |
| book | double click the red book with the dove | – |
| jar | shake → fuse | phone |
| fuse | 3 + 4 + 9 = 16 A, lever → power | jar |
| stove | dove 4, carp 2, deer 5, double click the oven | fuse |
| fridge | ↑ ↓ ↑ ↓ ↑ ↑ ↑ ↓ → crank | fuse |
| safe | light and flashlight off, 6108 → key | fuse |
| frontdoor | click with the key | safe |
| bmirror | hot water, steam, wipe: "BACKWARDS" | fuse |
| pipes | the knocking backwards: IV II III I → stamp | bmirror |
| mail | letters to floors 2, 7, 4 | frontdoor, tv |
| crank | Q / E | frontdoor, fridge |
| rings | the three waves | crank |
| offerings | deer, dove, carp in the right hollows | rings, book, stove, mail |
| report | 03:40, 3 people, last one Sharanov, signature | offerings, clock, pipes |

Optional: the way to flat 38 (`mat38`, `stairs`, `wall38`, `call38`) leads to the third ending.

---

## 11. The assignment, point by point

| Required | We have |
|---|---|
| First person, WASD, mouse, Esc, no walking through walls | part 9 |
| At least 10 interactive objects | 89 |
| At least 12 event types, 4 categories | 31 types, 7 categories (part 7) |
| `addEventListener`, `target`, `currentTarget`, `preventDefault`, `stopPropagation` | parts 1, 2, 7 |
| Bubbling **and** capturing, with the difference explained | parts 2, 4, 5; the resonator |
| Event delegation, explained why | part 6 |
| Several puzzles with a combination, order matters | part 8 |
| Shared logic, no skipping, progress is kept | part 10 |
| Final puzzle from everything, exit locked at first, end screen, restart | report: three endings, "Play again" |
| List of events, puzzles, instructions, technologies, AI | [DOCUMENTATION.md](DOCUMENTATION.md), [README](../README.md) |
| Defence: show, explain, make a small change | this file, [DEFENCE.md](DEFENCE.md) |

**About AI, say it honestly:** Claude (Claude Code) was used for the concept, the story, the puzzles, the code, the look, the tests and the documents. The assignment allows it, but you must understand the code. That is why this file exists.

---

## 12. Experiments: do them yourself

Work on a copy of the folder. After each change reload the page; then undo it. **Guess the result before you look.**

**1. See the phases without the game.** Save this as `test.html`, open it, press F12 → Console, click the inner box:

```html
<div id="outer" style="padding:40px;background:#c88">outer
  <div id="inner" style="padding:40px;background:#8c8">inner</div>
</div>
<script>
  for (const id of ['outer', 'inner']) {
    const el = document.getElementById(id);
    el.addEventListener('click', e => console.log('capture', id, '| target:', e.target.id, '| currentTarget:', e.currentTarget.id), { capture: true });
    el.addEventListener('click', e => console.log('bubble ', id, '| target:', e.target.id, '| currentTarget:', e.currentTarget.id));
  }
</script>
```

You get: capture outer, capture inner, bubble inner, bubble outer. `target` is always `inner`. Now put `e.stopPropagation();` into the first capture listener for `outer` only. What is left? *(Only "capture outer".)*

**2. See it in the game.** Press **L** and click a drawer. Find `target`, `currentTarget` and the phase (1 capture, 3 bubble).

**3. A new reaction** (`actions.js`, table `dblclick`). Add this line, then double click the portrait:

```js
    painting: () => say('Не ме пипай.', true),
```

`true` means "this is ready text, not a name from `text.js`". You did not write any `addEventListener`: that is delegation.

**4. Another event for the same puzzle** (`actions.js`). Move `redbook: () => solve('book'),` from `dblclick` to `contextmenu`. Now the book opens with the right button. Or make a combination, key + mouse:

```js
    redbook: () => player.keys.has('ShiftLeft') ? solve('book') : say('Задръж Shift.', true),
```

**5. Why capture?** (`events.js`, `setupWorldEvents`) Remove `, { capture: true }` after `powerGuard`. Play until the kitchen opens and turn a stove knob before the fuse is in. Before the change you read "no power" and the knob stays still. Now **the knob turns without power**. Both listeners are now on the same element in the same phase, and `stopPropagation()` does not stop a neighbour on the same element.

**6. A new answer** (`config.js`). Change `safeCode: '6108'` to four other different digits. The glowing digits on the wall change too.

**7. A new condition** (`state.js`). Write `book: { room: 'living', requires: ['painting'], gives: ['bird'] }`. Now the book does nothing until the portrait is solved.

---

## 13. Questions for the defence

Answer aloud, in your own words, without looking. The number is the part with the answer.

1. What is an event and what does `addEventListener` do? (1)
2. What are the three phases, and in which order? (2)
3. What is the difference between capturing and bubbling? Show both in the game. (2, 4, 5)
4. `target` or `currentTarget`: what is the difference? Where do you need each? (2, 5)
5. `stopPropagation` or `preventDefault`? Give an example of each. (2, 7)
6. A 3D drawer is not an HTML element. How does it get a click? (3)
7. Why do you copy the event? Why do you stop the copy at `#world`? (3, 6)
8. What is delegation, why did you choose it, and why does it need bubbling? (6)
9. Why `mouseover` and not `mouseenter`? (6)
10. Why is `powerGuard` in the capture phase? (4)
11. In the resonator, what happens with Г, Inward, felt on Б? Why? (5)
12. `input` or `change` on the TV? (7)
13. Why does the game need `blur`? (7)
14. How does a puzzle know that a key is held while the wheel turns? (8)
15. Why does `keydown` not move the player directly? What is `dt`? (9)
16. How do you turn the camera? What does Pointer Lock do? (9)
17. What stops the player from walking through walls? (9)
18. What stops the player from skipping to the end? (10)
19. How is the progress saved? Can it be cheated? (10)
20. Add a new reaction to an object, now, in front of us. (12)

---

## 14. Words in both languages

| English | Български |
|---|---|
| event, listener / handler | събитие, слушател / обработчик |
| capturing, bubbling | прихващане (надолу), изплуване (нагоре) |
| target / currentTarget | където е станало / чийто слушател работи сега |
| delegation | делегиране: един общ слушател на родителя |
| to stop the propagation | спирам разпространението |
| default behaviour | стандартно поведение на браузъра |
| nested elements | вложени елементи |
| state, condition | състояние, условие |
| frame, game loop | кадър, основен цикъл |
| collision | сблъсък |
| to drag | влача |
| DOM twin | DOM близнак: невидим `<div>` за всеки 3D предмет |
