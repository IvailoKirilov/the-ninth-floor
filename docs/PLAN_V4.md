# Development plan, version 4

Based on the third playtest. Contains puzzle spoilers. **Status: built.**

| Feedback | Verdict after checking | Decision |
|---|---|---|
| The birdcage man stays on screen too long | Agree. | Each scare lasts 0.5 to 1.1 seconds, counted only while the player can really see him (view and walls are checked), with an 8-second upper limit. During the hunt he stands and leaves faster. Values: `ghostSeconds` in `config.js`. |
| More features on models, not more polygons | Agree. | Knobs, hinges, screws, grilles, handles, buttons, lapels, pedals: parts that explain what a thing is. |
| Smoke needs a smooth transition | Agree. | Steam is made of soft clouds that rise from the tap, spread under the ceiling and fade in and out. |
| Mirror: better UI, or like the painting | Like the painting. | No window any more. The camera leans in and the player wipes the real glass with a drawn hand. |
| Do not add too many things; odd positions | Agree. | No new clutter. The pot moved to the burner no puzzle uses. Plates, bread, toilet paper, towel, coat and pipe were moved to where they belong. |
| Scale | Agree. | Books, plates, bicycle and keys resized to real measurements. |
| Staircase should go to a wall | Agree. | Steps climb to a half-landing with a bricked-up doorway. |
| Depth outside the window | Agree. | A real 3D lift shaft, 2.6 m deep, with doors, cables, a counterweight and lit windows sliding past. |
| UI: a mix of this and Bad Dream: Coma | Agree. | Low-poly paper and metal, now with uneven black pen lines, hatching, handwriting and one red. |

**Also changed:** parts that never move are joined into larger meshes (`mergeStatic`), because the added features had made the living room about a third heavier to draw than version 3. It is now lighter than version 3.
