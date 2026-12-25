# Night log

Branch `night`. `main` and the online version are untouched.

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
