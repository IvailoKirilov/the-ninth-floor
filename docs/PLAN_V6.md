# Version 6

| Your point | Verdict | What was done |
|---|---|---|
| The mirror should reflect the player | Agree, best idea of the round. | Both mirrors now show the real room, live, from a second camera behind the glass. You are in it, and you wear the birdcage. When you lean into the lift mirror you fade, so only the three residents of the clue remain. |
| Flip the hand icon | Agree. | Done: thumb on the correct side. |
| Real 3D textures | Agree. | Wallpaper, parquet, tiles, concrete, wood, fabric and metal have a height map. The shader looks *into* the surface, so gaps are deep and hide each other when seen from the side. The low poly shapes did not change. Also real frames on the cupboards and broken plaster with bricks behind it. |
| More red herrings / harder puzzles | Agree, in moderation. | New puzzle step: the fuse box (three breakers that add up to the fuse, then the lever). The report asks who got in last. False leads: the newspaper (four people, a phone number), a key under the doormat, 6 + 10 on the breakers. Each one gives an answer and none costs a mistake. |
| Every puzzle needs a clue | Agree. | All 19 are listed with their clue in DOCUMENTATION.md. Four were too weak and were improved (below). |
| Let an agent play as a new player | Useful: it found a bug that my own tests had missed. | See below. |
| Icons | Not touched. | |

## The playtest

An AI agent played with only screenshots, a keyboard and a mouse. It did not see the code, the solutions or the documentation.

**Run 1, from the start.** It solved 16 of 19 puzzles in 15 min 50 s of game time and was then stopped by a bug. It used hints on the pipes and on the mail (the mail only because of the bug).

**Run 2, on the repaired version, from just before the pipes.** It finished the last four puzzles with no hints in 3 min 38 s.

**What the times do not say.** The clock stood still while the agent was reading and thinking, and in run 2 it already knew the rooms. A person will need clearly longer. Only a real person can tell how long. The agent could not hear anything.

| Found | Fixed |
|---|---|
| The note buttons covered "Deliver" in the mail puzzle, so the game could not be finished in a small window | All notes sit behind one "Notes" button. A script checked every button in every window at three window sizes |
| Messages were drawn behind open windows | They are on top, at the bottom |
| Pipes: "backwards" of what? | The steam note mentions the knocking, the pipe that knocks jumps and its wheel grows, a line shows how many are still missing |
| "Rusted" appeared after a correct turn | Only after a short click |
| Resonator: which ring is 1? does the felt silence it? | Numbers on the rings, clearer text, a mistake turns the lamps red inside the panel |
| Floors were only on the TV | Saved as a note, "From the tape" |
| A click beside the panel closed the puzzle | Not while solving |
| Figures changed their number keys | Every figure keeps its number |
| Solved clock and lift panel still showed instructions | Removed |
| You could walk into the jar shelf | Solid now |

**Left as it is:** the writing "бях тук" on the landing stays Bulgarian in the English version. It is a Bulgarian building.
