# Development plan, version 5

Based on the fourth playtest. Contains puzzle spoilers. **Status: built.**

| Feedback | Verdict after checking | Decision |
|---|---|---|
| TV picture does not change gradually | Agree, a real bug. The noise jumped to full strength 2 points away from the right value, and anything further showed only snow. | Each slider has its own fault that fades out little by little: torn lines, rolling picture, contrast. Snow shows all three together. A click sounds when a slider reaches its place. |
| Slightly off should still count | Agree. | Accepted range is now 9 points to each side (was 6). |
| He should disappear faster | Agree. | Scares last 0.35 to 0.8 seconds. |
| Hiding should not be an overlay | Agree. | The overlay is deleted. Wardrobe and locker have real slats, the table a real cloth, the bath a real curtain with a gap. They stay still when the player looks around. |
| Slower, low-fps walk | Agree. | Legs, knees and arms are joints. Pose and position change 6 times a second, speed 1.05 m/s (was 1.9). |
| Coffee table looks small | Right. The table had a normal size, but the sofa seat was 55 cm high (a real one is about 45). | Sofa lowered to 46 cm, table enlarged to 130 x 66 cm. Every interactive object was measured; the kitchen chairs were too narrow and low and are now 40 cm wide and 94 cm high. |
| Same rug on wall and floor | Agree. | The wall has a woven carpet with a stag, on a brass rail with fringe. |
| Dove icon unclear | Agree. The three animals were flat cut-outs. | They are carved 3D figures now, the same ones in the inventory, the lift, the cage and his head. |
| Footsteps loud | Agree. | About a third of the old volume. |
| Floorboard floats after use | Agree. | It is lifted, turned and laid beside the hole. The hole shows the nails and the ticket. The jar lid now also ends on the jar instead of vanishing, and the red book stays half pulled out. |
| Floating things in kitchen and bathroom | Agree. | A script checked all 1,500 parts for contact with a wall, the floor or another object. It found 45 loose groups (boiler, utensil rail, bath shelf, bottles, bicycle parts, safe bolts and more). All are attached; only the falling water drop is meant to float. |

**Also fixed:** the clock's shadow looked like a black hole in the wallpaper; paint chips on the landing looked like loose tiles.
