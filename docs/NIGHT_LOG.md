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
