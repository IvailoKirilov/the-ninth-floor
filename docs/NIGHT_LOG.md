# Night log

Written on the branch `night`, which was merged into `main` after it was tested.

## Overview

| Step | State |
|---|---|
| Part 3: half-finished work is kept, the notebook | done |
| Part 4: the story, five memories | done |
| Part 6: endings 1 and 2 | done |
| Part 5: key 38, stairs, bricks, flat 38, the call | done, full version |
| Part 6: ending 3 | done |
| Documentation and `DEFENCE.md` | done |
| Tag `part-2-ok` on GitHub | **not done**, see below |

The decisions made for you are listed under each part. "How to test" and "Not sure" are at the end.

## Not done: the tag on GitHub
The tag `part-2-ok` (commit `627d670`) could not be pushed: GitHub answered 403 to the tag, although pushing branches works. To make it yourself:

    git fetch && git tag part-2-ok 627d670 && git push origin part-2-ok

## Part 3: half-finished work and the notebook
Done.

Decisions:
- `WIP` in `js/state.js` is the list of what is kept. To keep one more thing, add its name there.
- The save is written after every click, right click and wheel step on an object, on `change`, on `drop`, at the end of a drawn line and when a panel closes. Not on mouse movement.
- Following the rule "visible = kept", three more things are kept that the table did not name: the hands of the clock, the figures already in the hollows and the running hot tap.
- The fridge says one line when it forgets the arrows, so that the player knows why.
- Closing the resonator right after the third wave: the three waves are checked when it is opened again.
- "Continue" is now shown as soon as there is any save, also with nothing solved.
- "Start over" used to bring the old save back while the page was reloading. Fixed.

## Part 4: the story
Done.

Decisions:
- A memory opens once, by itself. After that the object behaves as before and the memory is read from the journal. If he is coming (hunt), nothing opens: the wardrobe and the locker only hide you.
- So the first calm click on the wardrobe or the locker shows the memory, the second one hides you.
- The false key of rust in the cistern is still there, on the second click.
- The fire hose: the first click is the alarm (as before) and a sheet of paper slides out; the second click reads it. The line after the alarm says so.
- Every memory is a normal note, so the final list of notes also offers it beside a puzzle.
- The journal shows the count at the top. The request mentions floors 3, 5 and 6, which also helps with the smudged floor (3) in the lift log.
- All notes, memories and endings are in one marked block of `js/text.js` ("THE STORY").

## Part 6: endings 1 and 2
Done.

Decisions:
- "The same lie": nothing in the form was changed between the two submits. If the player changes anything, the cabin says "THIS IS NOT THE TRUTH" once more. Reason: "Yes" is already chosen when the form opens, so a player who only corrects another field must not get ending 2 by accident.
- Wrong hour, count or passenger are mistakes as before, also together with the lie. Only the lie itself gives no strike.
- Ending 2: the real living room is turned and placed in front of the lift, so nothing had to be modelled twice.
- In mirrors the little door of the cage on your head now stands open. In ending 2 it shuts.
- Found endings are stored under `ninth-floor-endings`. "Play again" and "Start over" do not delete them.

## Part 5: the stairs and flat 38
Done in full (not the smaller version).

Decisions:
- The key under the doormat is its own small optional puzzle (`mat38`). That way it is saved, stolen and taken back exactly like every other item, without extra code.
- Height: `floorAt(x, z)` says how high the floor is. It is 0 everywhere except on the stairs and in flat 38. `player.y` follows it softly.
- The bricks need all five memories AND the three figures in the lift. If only the figures are missing, there is an extra sentence that says so.
- Looking away from the bricks starts the three knocks again. Each knock says the name of a neighbour.
- Letting go of the receiver too early says "Cut off. It is ringing again." No strike.
- The H hint talks about the optional path only on the stairs and in flat 38, so nobody is sent there by accident.
- He never comes to flat 38. A hunt that starts on the stairs leaves enough time to run to the locker (tested with real keys).
- Flat 38 uses the bathroom's lamp, moved. The two rooms can never be seen together, and one lamp less is faster.

## Part 6: ending 3
Done.

Decisions:
- Condition: the truth ("No") and the call in flat 38 answered. The lie after the call is still ending 2.
- The three are the same figures as in the first ride. Here their eyes are pale instead of red, because this is the kind ending. They look at you; the mirror does not show them.
- ~~Every floor uses the same landing.~~ Changed after your test, see below: every floor in endings 1 and 3 has its own look.
- At the end the light is orange (evening), not white (morning), and somebody knocks.

## After your test: five fixes
1. **Ending 2.** The "wall" in the lift was the open kitchen door, which moves together with the living room. It is hidden in this ending.
2. **Floor number.** The number on the screen (`#counter`) is removed. Only the sign above the doors counts.
3. **Lift mirror.** The three stand higher in the picture, with all five plates visible. You stand in front of them, lower. When you lean in, your reflection stays.
4. **Journal.** "Notes" and "Memories" are on their own lines.
5. **Back to the lift.** `saveBeforeReport()` in `js/state.js`. After closing the browser, the button is in the menu, in the place of "Continue". If the game already has the call in flat 38, "No" gives ending 3 again, not ending 1, because the call cannot be undone.

## After your second test: three fixes
1. **Windows in the lift doors.** They stood too low and off the middle, and looked like lamps. Now each door has one dark window in its middle, with a frame on both sides. During the ride a soft light slides through it (`drawPass` in `world.js`, `passLight` in `intro.js`).
2. **Other floors.** New file `js/floors.js`. Ending 1 opens on the entrance hall in the morning. In ending 3 the lift stops at floor 7 (Mr. Carp), 4 (Mr. Stag) and 2 (Mrs. Dove). Each floor has other walls, another floor covering and a name on the door, and each of them goes in through that door. At 0 it is a winter evening.
3. **The three figures.** Mr. Stag has antlers, Mrs. Dove has wings and a nurse's cap, Mr. Carp has a hat and carries a carp. You see this in the mirror of the first ride and in ending 3. The figures painted in the lift mirror get their signs only after the figures puzzle is solved. Before that they stay alike on purpose, or the mirror would give the answer away.

## After your third test: four fixes
1. **The hour in the final form.** `3:40`, `03:40`, `340`, `0340`, `3.40` and `15:40` are all right. Something that is not a time of day (`34:0`, `3:4`, empty) gives a line, never a mistake (`readTime` in `overlays.js`).
2. **Edited save.** The comment in `state.js` said that it cannot skip puzzles. It can, and the comment and the docs now say so.
3. **Mistakes are saved.** A reload does not clear them. If you reload while the neighbour is coming, he still comes.
4. **Bathroom.** The boiler needs 4 seconds, not 12. The mirror is full of steam after 2.5 seconds, not 6.

## After your fourth test: three fixes
1. **Middle drawer.** It slides shut after the tape is taken. A click opens it again for a moment.
2. **Hints.** The texts no longer name a key, a click or an answer. The first H is a free nudge. H again within 10 seconds gives a clue, and the neighbour hears it: the second clue makes the lights fail, the third brings him. A clue you paid for can be read again for free.
3. **One hunt for everybody.** 6 seconds after the pipes are solved he comes, with 20 seconds to hide. The shower curtain is one step away. A reload does not skip it.

## After your fifth test: four improvements
1. **Sounds.** 20 new recordings. Every floor has 5 or 6 different steps, never the same one twice in a row, each with its own pitch, loudness and length. The wooden floor creaks now and then. Every room has its own echo. The neighbour walks heavier and his cage rattles.
2. **Edges.** About 90 places where two surfaces were in exactly the same plane and flickered (cabinet, doors, lift frame, fridge, stove, corners). None of the visible ones with different materials is left. The doors have real raised panels.
3. **Text.** Lines write themselves letter by letter. The box has its full size from the start.
4. **Dark figures.** The lights go off, on, off and half on, then it is dark for a third of a second. He, or the three, arrive in that dark.

## After your sixth test: a list of small fixes and better models
1. **Text box.** The frame and the background belong to the box itself now, not only to its "on" state, so box and text fade out together in one second.
2. **Note on the table.** The real sentences are painted on the paper (`drawLetter`), in the chosen language.
3. **Loose floorboard.** Two slats of the parquet with the same piece of texture as the floor. A dark gap and four small nails give them away.
4. **Generator.** First a click puts the crank in, then Q and E turn it. The thing that stuck out was the axle of the crank: it stood 4 cm beside the arm.
5. **Doors.** Kitchen, bathroom, front door and the gate: a click shuts them, a click opens them, and the save remembers it. A door is solid at every angle (`collideDoors`) and pushes you gently when it swings.
6. **Kitchen.** Boards are nailed over the upper cupboard, the tablecloth is one piece, the sink drips faster, the safe has a new model and its own paint.
7. **Landing.** New wall and steel textures, new resonator, locker (with an open padlock: you can hide in it), and fire hose. The door mat lies across the door.
8. **Living room.** New wardrobe, simpler radio handle, quieter television.

## After your seventh test: sounds, papers, rooms and models
1. **Door sound.** The bang (`thud`) is gone from every door you open and shut yourself: now it is a soft hinge and the click of the latch (`Sound.hinge`). The bang is left for the lift and the loose floor slats.
2. **Papers.** Every paper in the rooms shows its real sentences, with fewer pixels than in its window (new file `js/papers.js`). `writeText` makes the letters smaller until everything fits. A change of language paints them again.
3. **Text in the windows.** The handwriting font has digits that hang below the line. Digits, full stops and quotation marks now come from another font (`unicode-range` in style.css). The line under a heading is as long as the heading, and numbered lines are indented.
4. **Ceilings.** Living room: plaster with a rose and a frame. Kitchen: boards. Bathroom: peeling paint and mould. Landing: concrete slabs with planks and rusty iron.
5. **Floors.** Bathroom: eight-sided tiles with small dark squares. Landing: terrazzo slabs with brass strips and cracks.
6. **Bathroom pipes** have the old texture again. **Portrait and photos** have larger pixels.
7. **Kitchen cupboard.** The boards are shorter and thinner and stay inside its edge.
8. **Fewer faces, same look:** fire hose, resonator and safe about 37% fewer, locker 16% fewer.
9. **Better models:** mailboxes, bicycle (it leans, and only the handle touches the wall), wall clock, the man with the birdcage, the three dark figures.

## After your eighth test: things that did not fit
1. **Bicycle.** The wall had been measured wrong, so nothing touched it. Now the wheel is turned to the wall, and the bicycle leans on it with the luggage rack and one handle.
2. **Clipping.** The electrical panel stands clear of the shelf, and the fridge door opens to 86 degrees and stays out of the wall. `tests/world.js` measures both, and the bicycle.
3. **Doorways.** A wooden or steel threshold covers every line where two floors meet; the lift has a sill with two grooves. The gate has a steel frame, hinges and a lock plate.
4. **Living room.** Curtains in folds, tied to the side (`drape` in shapes.js), on a rod with brackets in the wall. Lighter loose slats. Television on its own legs. One suitcase less. New coat and boots.
5. **Landing.** Tins, bucket and flower pot are gone. In their place: a drum of steel rope with a torn end, a toolbox and a pulley, left by the lift technician. The fire hose hangs beside the mailboxes. The writing on the wall is now a drawing of the man with the cage. The mat lies crooked and has a light edge.
6. **Generator.** The arm of the crank sits on the front end of its shaft.
7. **Papers** are held by pins, spring clips and torn tape. **Electrical panel:** porcelain fuses, wires, copper rail, hinges.
8. **Sounds.** A real telephone bell, a drawer that shuts, and a locked cupboard that rattles.
9. **Resonator window.** Round discs, letters on one line, three numbered steps on one dark plate. All its rules are now in one place at the end of style.css.

## After your ninth test: closer to the walls
1. **Kitchen.** The electrical panel hangs on the opposite wall, beside the digits that shine in the dark (they stand closer together). Its card is nailed through cracked tiles. There is food in the fridge.
2. **Water in the bathroom.** The jet is a tube that is bent again in every frame (`moveStream` in furniture.js). It falls when you open the tap, runs with small waves, rings and drops, and stops from the top. The sound is a recording of a real tap that repeats without a gap and gets quieter as you walk away.
3. **Curtains.** `drape` now makes the shower curtain too: one piece instead of three. The window curtains have holes, stains and a torn hem, and one of them lost three rings.
4. **Cables.** `wire` runs along a wall with a clamp every few centimetres and hangs a little between them; `flex` lies loose on the floor. Sockets have plugs.
5. **Landing.** The frame of the gate goes around the edge of the opening with one finger of air. The wheel touches the floor and the wall. The mat has a dark red edge and lies away from the threshold. Dark spots on the floor are lighter. Cigarette ends, a packet, a tin, paper and a bottle lie around.
6. **Boards.** The notice hangs on cork in a wooden frame, the report on a board with steel corners.
7. **Living room.** Narrow digits on the clock with equal space between them. The leaves of the plant stop before the walls.
8. `tests/world.js` measures all these distances and checks the water.

## After your tenth test
1. **Right curtain.** The window ledge comes 19 cm out of the wall and the curtain hung only 9 cm in front of it. Below the window it now hangs beside the ledge. `tests/world.js` checks that no edge of the cloth is inside it.
2. **Cracks in the tiles** are drawn: crooked steps that fork and get thinner, dark grey with a pale broken edge, and a chip around the nail (`tileCrack` in papers.js).
3. **Kitchen.** The shelf with the jars hangs nearer to the middle of its wall. No copper rail under the numbers of the panel. The safe is made of plain boxes.
4. **Landing.** The drawing of the man with the cage is on the wall with the locker. The doormat lies 6 cm from the threshold.
5. **Found by the tests: the view could turn by itself after "Continue".** The browser moves the mouse to the middle when the game catches it, and on a slow computer that jump came too late to be ignored. `lookWithMouse()` in player.js now ignores big jumps in the first second.

## How to test

Open `index.html` from the branch `night`. To jump ahead, open the game, press F12, choose Console, paste one of these lines and press Enter. The page reloads; click "Continue". It replaces the save in this browser.

**A. On the landing, nothing optional done yet** (key 38, gate, stairs, memories, hiding):

    game.started = false; localStorage.setItem(SAVE_KEY, JSON.stringify({ solved: MAIN.slice(0, 12), notes: ['letter'] })); location.reload()

**B. Only the report is left, no memories** (endings 1 and 2):

    game.started = false; localStorage.setItem(SAVE_KEY, JSON.stringify({ solved: MAIN.filter(id => id !== 'report') })); location.reload()

**C. Only the report is left, all five memories** (stairs, bricks, flat 38, ending 3):

    game.started = false; localStorage.setItem(SAVE_KEY, JSON.stringify({ solved: MAIN.filter(id => id !== 'report'), notes: MEMORIES })); location.reload()

1. **Part 3.** Turn two valves, put two letters in the boxes, or flip two breakers. Press F5 and "Continue": all of it is still there. The notebook lies on the coffee table and glows at the start.
2. **Part 4.** Start with A. Click the wardrobe and the locker on the landing, knock on the nailed cupboard, open the cistern, pull the fire hose lever twice. Press Tab: "Memories: 5 / 5".
3. **Ending 1.** Start with B. In the lift open the report: 03:40, 3 people, last Mr. Carp, cable checked: **No**, sign, submit.
4. **Ending 2.** Start with B. The same, but **Yes**. The cabin says it is not the truth. Submit again without changing anything.
5. **Part 5.** Start with C. Click the doormat at the front door of flat 37, then the gate. Walk up and down, also with Shift and along the walls. Click the bricks three times without looking away. Hold the left button on the receiver for 8 seconds; try once to let go early.
6. **Ending 3.** Go on from 5 and send the report with **No**.
7. **The stolen key.** Start with A, take key 38, make three mistakes at the mailboxes and let him catch you. If he took the key, it is in the birdcage in the living room.

**Automatic tests:** `tests/run.sh` (needs Node.js and Playwright, takes about 15 minutes), or one group: `tests/run.sh stairs`. The groups are `texts`, `playthrough`, `save`, `story`, `fair`, `feel`, `doors`, `endings`, `back`, `stairs`.

## Not sure
- **How it feels.** The tests use real keys and a real mouse, but no person has played this version. Please walk the stairs yourself and see if the camera is pleasant.
- **Sound.** I cannot hear. The ringing in flat 38 is made from a short recording that is already in the game, played fast. Check that it sounds like a telephone and is not too loud.
- **Speed.** The test machine has no graphics card, so I cannot say how many frames per second you will get. Two small rooms were added; they are not drawn when you cannot see them.
- **Browsers.** Only Chromium was tested tonight, not Firefox or Edge.
- **One long game.** The tests play the game in parts that continue from a save. Nobody has played it from the first ride to an ending in one go.
- **Test times.** The test machine is slow. A few times tonight a test failed only because of time. Those were corrected in the test, not in the game. If one fails for you, run it again alone first.
- **Ending 2 by accident.** "Yes" is chosen when the form opens. A player who submits twice without reading gets ending 2. I left it so, because that is what the character did in 1987.
