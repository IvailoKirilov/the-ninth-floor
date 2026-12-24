# Version 9

| Your point | Verdict | What was done |
|---|---|---|
| The mailbox is solid behind its door | Agree. The case was one block. | The case is now built around box 9, so there is a real empty box with a back, sides and two old leaflets on the bottom. |
| Resonator: numbers hard to read, buttons unclear | Agree. | Every ring carries its number on a dark plate, and dark gaps separate the rings. The ring under the mouse lights up. The choices are now large buttons in three numbered steps: direction (with a drawing of inward and outward), felt, touch a ring. The chosen button is yellow, and the wave you are playing now has a yellow frame. |
| Texture of the lift | Agree. Walls, ceiling and the flat door shared one red wood texture. | Own materials: walnut boards below, a steel strip with screws, yellowed plastic panels above, a steel kick plate, and ribbed steel sliding doors. Also metal corners, a frame around the lamp, narrow windows in the doors and a floor display above them. |
| Television: too much empty space | Agree. | The picture fills the front, and the knobs stand on their own narrow plate, as on the model. Everything scales with the window. |
| New beginning | Done as proposed. | See below. |

## The new beginning (`js/intro.js`)

About half a minute. You only look around; **E** skips it. It plays for a new game, not for "Continue".

1. Night, in the lift, on the way home: 4, 5, 6, 7. In the mirror you see yourself, with a face.
2. The light flickers and somebody breathes behind you. Three people stand there in the mirror. Turn around: nobody.
3. Eight, your floor. The lift does not stop. The display shows 9, and the building has only eight floors.
4. The doors open to darkness. You wake up in the flat.

It explains the one thing a new player needs (you live in a building with eight floors, and this is the ninth) and shows how to look around. It does not say who the three are. On a second play it means more: they are the same three, and after the ride every mirror shows you with a cage for a head.

## Later fixes

- **Clock:** the wheel works the same in every browser, up is forward, the view stands still while you hold R, and only letting go of R is an answer.
- **Resonator:** the rings are called A, B, C, D (А, Б, В, Г), because the numbers in the chalk drawing mean the order. The three waves are lamps with the rings you played next to them, not something that looks like a button. "Start again" clears a slip without punishment. Every ring lights up under the mouse and when it sounds.
- **Felt:** a ring with felt is now silent, and so are the rings after it. Before, the ring with the felt still sounded. In the chalk drawing the third wave is therefore only the two inner rings.
