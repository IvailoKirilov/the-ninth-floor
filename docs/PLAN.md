# Plan: The Ninth Floor

## Decisions
| Question | Decision | Why |
|---|---|---|
| Graphics | Low poly shapes with realistic proportions, dirt, light and shadow | Fits Mouthwashing and KLETKA, runs on school laptops, looks deliberate. Realistic models would need large files and would clash with each other. "Clear" mode in the menu removes the pixel look if the teacher prefers it. |
| Story or puzzles | Both: puzzles first, with a thin story told by the objects | See below |
| Rooms | Three rooms + the lift | Each has its own mood and ends with a locked door |
| Technology | Three.js + plain JavaScript | No install or server; every line can be explained |

**Why a light story:** it gives each puzzle a reason and ties the ending together, and it supports the originality marks (10 points). Long dialogue or cutscenes would take time from events and puzzle logic (50 points).

## What each inspiration contributes
- **Mouthwashing:** retro low poly, guilt, a truth you avoid
- **Resident Evil 7:** decayed home, flashlight, tape, dinner table
- **KLETKA:** panel block and a living lift that must be fed
- **Rusty Lake:** surreal calm, animals, object puzzles that reuse clues

## Puzzle flow
```
LIVING ROOM  portrait > clock > drawer > TV > phone > [door]      red book > DOVE
KITCHEN      jar > fuse > stove > CARP
                        > fridge > crank
                        > safe (darkness) > key > [door]
LANDING      mail > STAG + report        crank > resonator > [lift]
LIFT         DOVE + CARP + STAG in boarding order > honest report > EXIT
```

## Stages
| Stage | Result | Status |
|---|---|---|
| 1. Concept | story, rooms, puzzle graph | done |
| 2. Base | movement, camera, collisions | done |
| 3. Events | DOM twins, capture, bubble, delegation | done |
| 4. Rooms | models, textures, light, sound | done |
| 5. Puzzles | 17 puzzles, state, save | done |
| 6. Finale | ending, restart | done |
| 7. Automated test | every puzzle solved with simulated mouse and keyboard | done |
| 8. Human playtest | 2–3 friends play without help; note where they get stuck, adjust hints in `text.js` | **you** |
| 9. Understanding | read `events.js`, `actions.js`, `state.js`; practise the changes in `DEFENCE.md` | **you** |
| 10. Rehearsal | 5-minute demo on the school computer | **you** |

## If you want to add more
A puzzle needs four small pieces: an entry in `PUZZLES` (state.js), an object with `interactive()` (world.js), an action (actions.js) and an effect (effects.js), plus its texts (`p_` and `h_`).
