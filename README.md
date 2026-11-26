# Phase Shift

A retro 2D puzzle-platformer about a space station that exists twice. Switch between the
real, broken **amber side** and the perfect **blue side** to walk through walls, ride water,
and turn deadly lasers into bridges. See [DESIGN.md](DESIGN.md) for the narrative, mechanics and level design.

## Play
Open `index.html` in a browser. There is no build step and nothing to install.

For a local server instead (needed for some browsers' file:// rules):

```bash
python3 tools/serve.py 8642
```

Then visit http://localhost:8642.

**Controls:** arrows/A/D move · W/Space jump · **Shift/K switch sides** · E/J pick up / put down ·
F/L throw · Esc pause (resume, restart room, rooms, main menu) · M sound

**On phones and tablets:** play in landscape. On-screen buttons sit in panels beside the level
(← → on the left; JUMP, SWITCH, GRAB, THROW and PAUSE on the right), and menus and dialogue
are tapped directly. Touch mode turns on automatically; force it with `?touch=1` or `?touch=0`.

**Colour key:** grey blocks are on both sides, amber blocks only on the amber side, blue
blocks only on the blue side. Blocks from the other side are drawn as dotted outlines.
Doors opened by buttons or targets are neutral steel: they exist on both sides.

## Project layout
| File | Purpose |
|---|---|
| `src/config.js` | Constants, physics tuning, the fixed colour palette |
| `src/font.js` | 5×7 and 3×5 bitmap fonts used for all text |
| `src/touch.js` | Touch buttons in side panels, tap handling, portrait warning |
| `src/world.js` | Level parsing, tile legend, collision |
| `src/lasers.js` | Per-layer beam tracing (lethal in PRIME, solid hard light in ECHO) |
| `src/entities.js` | Player and crates: shifting, carrying, throwing, membranes, fluids |
| `src/render.js` | Retro pixel art at 480×270, scaled crisply to the screen with an HD light layer on top; speaker portraits |
| `src/game.js` | States, dialogue boxes, HUD, menus, main loop |
| `src/levels.js` | The 16 rooms (Act 1: 1–11, Act 2: 12–16) as ASCII maps, plus the story text and endings |
| `tools/sim.js` | Headless harness that runs the real game code in Node |
| `tools/solutions.js` | Scripted playthroughs proving every room is solvable |
| `tools/check-layout.js` | Lint: markers never cover anything; signs and logs stand on ground and are passed on the route |

## Verify every level is solvable
```bash
node tools/sim.js tools/solutions.js
```

## Check layout (markers cover nothing, signs/logs grounded and reachable)
```bash
node tools/check-layout.js
```
