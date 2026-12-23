# Development plan, version 3

Based on the second playtest. Contains puzzle spoilers. **Status: built.**

| Feedback | Verdict after checking | Decision |
|---|---|---|
| Consequence for wrong answers | Agree. The 20-second lock was only waiting. | 1st mistake: a line. 2nd: lights fail, he appears. **3rd: he comes for you and you must hide.** |
| ...or being sent back a puzzle | Partly. Repeating a puzzle whose answer you know is busywork. | If he catches you, you wake in the living room and **he has taken one item**. It is in his birdcage. Same setback, but new play. |
| Flashlight dirt and gradient | Agree. | Soft falloff from centre to edge, faint dirt, no crack line. |
| Fan noise | Agree. The loop `room` is wide-band noise and never stops. | Pitch lowered, high part filtered out, slowly swells and fades. |
| More detail in rooms | Agree. | Detail pass in every room (`js/details.js`). |
| Red herrings | Agree, if they are fair: never needed, never punished, always a small payoff. | Loose floorboard with a phone number, stopped kitchen clock, toilet cistern, knocking cupboard, fire-hose box, birdcage. False answers they suggest have their own reaction. |
| UI should be low poly | Agree. | Faceted, bevelled panels and buttons, pixel font, inventory pictures rendered from real 3D models. |
| Not everything needs a menu | Agree. | Painting, plates, calendar, chalk and lift mirror: the camera leans in, no window. Text and puzzles you operate with a cursor keep a panel. |
| Mirror: breath or hot water | Hot water. A breath fogs a patch, steam fogs a whole mirror; and it can be discovered instead of told. | Boiler switch outside the bathroom, wait for the lamp, hot tap, steam, then wipe. Space becomes "hold your breath" while hiding. |
| Missing text at the fridge | Correct, a mistake from version 2: the lines about who got in were removed. | Every row of the lift log has text again; the smudge says it is a smudge. |
