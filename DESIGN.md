# PHASE SHIFT — Game Design Document

## 1. Pitch
A 2D puzzle-platformer set on **Station Lyre**, a research station that now exists twice.
You carry the only working *phase harness* and can flip between the two overlapping
versions of the station at will. Every wall, floor, spike, door and plate belongs to
one layer, the other, or both. The puzzle is never "where do I go", it's
**"which version of this room do I need to be in, and when?"**

## 2. Tech decision: JavaScript (Canvas 2D) over Godot
| Concern | JavaScript | Godot + pixel art |
|---|---|---|
| Two-layer collision / laser tracing | Tiny custom engine, exact control | Physics layers work, but swapping layers mid-step and keeping momentum fights the built-in solver |
| Art pipeline | Procedural pixel art at 480×270, no asset tooling needed | Needs sprite sheets and a tileset authored in an editor |
| Distribution | Open `index.html`, share a link, runs on any device | Export templates per platform; web export is heavy (~30 MB) |
| Iteration | Levels are ASCII text; edit, refresh | Scene editor is nicer for big hand-built levels |

The core mechanic is a grid with two collision masks, and the game ships with 34
hand-authored rooms (26 in the story, 8 hidden). A small custom JS engine fits that better and starts with no
friction. Godot would be worth it for a large, art-heavy, console-bound version later.
The level format (ASCII + legend) ports to a Godot TileMap easily if needed.

## 3. Narrative

### Setting
A research station runs a test of its experimental power core at 3:14 one night. The core
breaks, and now there are **two copies of the station** stacked in the same place:

- **The amber side** (PRIME in code): the real station. Damaged, rusty, leaking. Seven crew are
  asleep in the sleep pods, waiting for rescue.
- **The blue side** (ECHO in code): a perfect copy. Clean, shiny, humming, and empty.

### Characters
Two voices talk to the player, and the game makes it obvious which is which:

| | VESTA | ECHO |
|---|---|---|
| Who | The real station's computer | The copy's computer, "born an hour ago" |
| Colour | Amber | Blue |
| Dialogue box | Left side, amber frame | Right side, blue frame |
| Face | Old cracked amber screen | Round smiling blue face |
| Voice blip | Low square wave | High sine chirp |
| Personality | Tired, honest, plain-spoken | Cheerful, eager, says things that aren't true |

**Ren** (you) wears the test suit, the only thing that can switch sides. Ren's lines use a white
box with a helmet face.

### Arc (told in room intros and story logs)
1. **Rooms 1–3:** Ren wakes. VESTA and ECHO introduce themselves and the two sides. Both want
   Ren at the CORE.
2. **Rooms 4–7:** ECHO claims the crew left. VESTA says the escape ships are still docked. A
   crew note says seven people are in the sleep pods. ECHO slips ("You always do!").
3. **Rooms 8–10:** Logs reveal that every switch makes the copy stronger and the real side
   weaker. VESTA admits it and asks Ren to keep going. A deleted note from ECHO shows what it
   really wants.
4. **Room 11, The Core:** the choice seems to arrive. As Ren reaches for the amber crystal,
   it flickers blue and vanishes: ECHO has watched Ren switch sides all game and has learned to
   do it once itself. It pulls the crystal to its side, where it is only a copy, and deletes it.
   The pedestal stays empty ("THE AMBER CRYSTAL IS GONE."). Weak VESTA tells Ren to touch the
   blue crystal anyway and promises to guide them to an old backup core.
5. **Act 2, "Fading" (rooms 12–19):** the copy is taking over. It keeps pulling Ren to the
   blue side (the blue pull meter), VESTA fades (dimmed face), and the seven sleepers in their
   pods fade with the amber side unless Ren carries them to lifts that drop them to the
   shielded backup core. In Dead Weight the only heavy thing near a button is a sleep pod:
   leaving it there is the easy way, and that sleeper is lost.
6. **Room 19, Backup Core:** before Ren can touch it, ECHO steps out in a second body, a blue
   copy of Ren ("If you won't stay with me, I'll make a Ren who will"), and seals the core from
   the blue side.
7. **Act 3, "The Copy" (rooms 20–26):** the copy follows Ren down to ECHO's heart, the scared
   little part of ECHO that isn't copies. Ren tells it that being scared is fine and making
   everyone disappear is not, and ECHO lets go of the core.
8. **Room 26, The Choice:** nobody is pushing any more.
   - **Amber crystal:** the copy folds away. The station stays broken, and the sleepers Ren
     saved wake up (three versions: all seven, some, none).
   - **Blue crystal:** a perfect station. The copy walks beside Ren, and nobody else is left.
   - **Whole Again** (hidden): only there once all eight of ECHO's lost notes are found. Ren
     hands ECHO its own deleted notes ("If I could choose, I would choose to be whole"). VESTA
     and ECHO fold back into one computer, the station is real and warm, and the saved sleepers
     wake up.
9. **ECHO's lost notes:** one in each hidden room. Read in order they tell how ECHO went from
   a frightened half-computer to wanting a perfect, empty station.

## 4. Core mechanics
| Mechanic | Rule |
|---|---|
| **Phase shift** | Instantly swap layer. **Velocity is preserved.** It fails (red flash) if Ren, or a held crate, would end up inside a solid of the target layer. |
| **Ghost view** | The inactive layer is drawn as faint outlines, so you can always plan. |
| **Crates** | Each belongs to a layer. A **held** crate shifts with you. A thrown crate keeps its momentum. |
| **Phase membranes** | Shimmering vertical strips. Any *object* that passes through one flips to the other layer and keeps its momentum. This is how you get a crate somewhere you can't go yourself. |
| **Pressure plates / doors** | Plates and receptors each live in one layer. A crate in the right layer holds a plate down while you work elsewhere. Doors they open are neutral steel and block both sides (a door can still be given a `layer` in the legend if a room ever needs a one-sided one). |
| **Lasers** | Emitters exist in both layers. The beam is traced separately per layer (blocked by that layer's walls, doors and crates). In **PRIME** the beam is lethal. In **ECHO** the same beam is **hard light**: a solid bridge or wall. |
| **Coolant** | The same fluid volume behaves differently in each layer. In **PRIME** it is plain water: Ren and boxes both sink slowly (so you can walk the bottom). In **ECHO** it is dense **coolant**: everything shoots up from deep down, pops out once, then bobs to a stop on the surface. Ren can kick up off the surface, but only about 26px (a jump from solid ground is 45px), and a floating box carries whoever stands on it. |
| **Dampers** | Purple-hatched zones where the harness cannot shift. |
| **Blue pull** (Act 2) | `amberLimit` in a room: a meter fills while Ren is on the amber side and drains 3× faster on the blue side; it pauses in a damper. When full, Ren is forced to the blue side (a carried pod is dropped first). Being pulled inside a blue-only block is fatal. |
| **Sleep pods / lifts** (Act 2) | Pods are amber-only boxes holding crew (7 in total). Ren can't switch while carrying one, and pods can't be thrown or flipped by membranes. A pod resting on a green lift is saved; a pod that lands on spikes returns to its start. Each room keeps its best count, and the amber ending depends on the total. |
| **The copy** (Act 3) | `copy: { delay }` in a room (120 frames = 2 s, 90 in Last Light). A blue Ren that replays Ren's inputs (move, jump, pick up, put down, throw) `delay` frames later through its own physics, so it can't switch sides and gets stuck where Ren slipped through a blue wall. It presses blue buttons, carries blue boxes, and catches Ren if they touch while Ren is on the blue side (it is harmless until it first moves). If it dies it re-forms at its start. |
| **Cracked panels** | An exit with `bonus: 'bN'` in 8 story rooms (3 per act in Acts 1 and 2, 2 in Act 3), placed off the main route. It leads to a hidden room; finishing that room goes on to the room after its host. Found hidden rooms show in the rooms list as ★ rows. |
| **ECHO's lost notes** | A floating blue page in each hidden room (legend `note`). Touching it saves the note and shows ECHO'S LOST NOTE n/8. All 8 add the Whole Again path to The Choice. |
| **Blinking blocks** (Act 2) | `f` and `g` tiles: amber-only blocks that take turns being solid (`flicker: {on, off}`), flashing before they switch off. One lamp dot or two shows the group. A block never appears inside Ren or a box. |

### Combination tricks levels are built around
- **Lift-and-shift:** ride an Echo updraft, shift to Prime at its peak, and keep the upward
  speed to reach a Prime-only ledge.
- **Bridge-and-drop:** walk on an Echo hard-light beam, then shift to Prime to fall
  *through* it (the Prime beam is lethal, so time it after you clear the beam line).
- **Membrane throw:** throw a Prime crate through a membrane so it lands as an Echo crate
  on an Echo plate behind an Echo wall.
- **Beam blocking:** a Prime crate blocks the lethal Prime beam while the Echo beam stays
  a bridge.

## 5. Level list (as built)
Every room is proven solvable by a scripted playthrough (`node tools/sim.js tools/solutions.js`).
The first three rooms teach one idea each, with a sign right before it.

| # | Title | The puzzle |
|---|---|---|
| 1 | Wake Up | Walk, hop a few steps, switch to blue to pass an amber wall. |
| 2 | Two Sides | Starts on the blue side. Switch to amber through a blue wall, then back to blue to cross a blue floor over amber spikes. |
| 3 | Mind the Gap | Amber floor, then blue floor, with grey blocks to switch on. Coloured spikes. Walk through a blue pillar on the amber side. |
| 4 | Heavy Lifting | A blue button opens a door. Carry a box through a blue wall, switch with it and leave it on the button. |
| 5 | Shimmer | The button is in a no-switch zone behind spikes. Throw an amber box through the membrane so it lands blue. |
| 6 | Undertow | Sink in amber water to walk under a wall, rise in the blue updraft, switch at the top to land on an amber ledge. |
| 7 | Sink or Float | Boxes sink in amber water and float on blue coolant. Ren can't swim out of the coolant pit (the kick off the surface is only ~26px; the far bank is 32px up). Throw a box in on the blue side so it floats, kick up onto it and jump out. Then drop a box into the well on the amber side so it sinks onto the button at the bottom. |
| 8 | Bridge of Light | Walk the blue solid beam. Switch on grey ledges beside each blue pillar. |
| 9 | Eclipse | The door opens only when its target is dark. An amber box blocks the amber beam; the blue bridge stays up. |
| 10 | Static | Solid light catches blue boxes, amber boxes fall through. Throw on the amber side and the membrane flips the box onto the blue button. |
| 11 | The Core | A finale that combines earlier ideas, with no signs. Sink a box onto an underwater amber button to switch on the laser. Its blue beam is the bridge across the spike pit, but the same laser lights the target that keeps the core door shut. Carry a second box across, switch to amber on the landing and drop it into the slot so it blocks the amber beam (the blue bridge stays). Then ECHO steals the amber crystal, so the blue one is the only way on. |
| 12 | Pulled Under | Teaches the blue pull: amber stretches over a spike pit, too long to do back to back. Empty the meter on the blue side on grey rest spots. |
| 13 | Sleep Bay | Carry a 2-crew pod across amber floors; set it down on the grey spot to empty the meter, then take it on, up a step, to the lift. |
| 14 | Flicker | Blinking floors with grey islands; cross each while lit, rest the pod to empty the meter, jump the gaps in the mixed stretch. |
| 15 | Deep Water | Sink with a pod into amber water, through a tunnel that is solid on the blue side, set it on the lift inside, get out before the pull, rise in the blue coolant. |
| 16 | The Climb | Blinking steps on the amber side with one grey rest step; out of the top exit. |
| 17 | Cold Storage | Pods are amber glass, so a carried pod shields Ren from the amber laser fences. Two pods, one lift; come back over the top on the blue side. |
| 18 | Dead Weight | The only weight near the button is a pod. Leave it (easy, the sleeper is lost) or carry it over the wall against the pull to the lift (hard). |
| 19 | Backup Core | Drop floor by floor, switching sides to land clear of the spikes. ECHO makes the copy and seals the core. |
| 20 | Second Ren | Teaches the copy: cross a blue bridge and wait; the copy steps on the button behind Ren. |
| 21 | Follow Me | Two tracks: Ren on top, the copy below. Jump wherever the copy has to jump. |
| 22 | Heavy Hands | Pick up and put down so the copy carries a blue box to a button; jump so it hops the box and reaches the second button. |
| 23 | Mirror Hall | Slip through a blue wall so the copy is stuck on a button; a jump makes it hop off two seconds later, which opens a door that needs the button up. |
| 24 | ECHO's Heart | Fetch a box from across a blue bridge, wait for the copy to pass, carry the box back past it to the button. |
| 25 | Last Light | A tall climb with blinking steps while the copy follows 1.5 s behind; wait only on grey ledges on the amber side. |
| 26 | The Choice | Amber crystal on the amber side, blue crystal on the blue side, and the hidden third way. |

**Hidden rooms** (harder remixes, each with one of ECHO's notes):

| Panel in | Hidden room | The puzzle |
|---|---|---|
| 3 Mind the Gap (just left of the start) | Loose Tiles | Gaps too wide to walk: switch sides in mid-air. |
| 6 Undertow (bottom of the water) | Rip Current | Sink on the amber side, bob up on the blue side to clear each wall. |
| 9 Eclipse (up and left) | Blackout | Throw the box out of the beam so the target lights and the door opens. |
| 12 Pulled Under (past the exit: jump over it) | Riptide | A stronger pull: short amber runs, emptying the meter on each blue stretch. |
| 14 Flicker (just left of the start) | Strobe | Faster blinking; wait on grey islands for each stretch to light. |
| 17 Cold Storage (on the roof) | Cold Light | Carry a box overhead under the fences; put it down on grey to empty the meter. |
| 21 Follow Me (up and left) | Double Track | The copy carries a box over its wall and drops it on the first button; switch sides to cross amber spikes. |
| 23 Mirror Hall (above the floor between the doors) | Looking Glass | Jump so the copy hops onto the second button, then walk back and jump so it hops back onto the first one for the third door. |

## 6. Controls
- Move: A/D or ←/→. Jump: W, ↑ or Space.
- **Switch sides: Shift or K**
- Pick up / put down crate: E or J. Throw: F or L.
- Pause: Esc (resume, restart room, rooms list, settings, main menu). Mute: M.
- **Gamepad** (standard layout): D-pad or left stick move, A jump, B or a shoulder button
  switch, X pick up / put down, Y throw, Start pause. On-screen prompts follow the last device used.
- **Touch:** buttons in panels beside the level; menus and dialogue are tapped.
- The rooms list (title and pause menus) is grouped by act, scrolls, and shows best time,
  sleepers saved and found hidden rooms.
- **Settings:** music and sound volume, text size (large text for small phones), text speed,
  scanlines, reduce flashing, room timer, and (from the title) reset progress.

## 6b. Teaching
- **Plain words on screen:** amber side / blue side, switch, box, floor button, water, laser, solid beam, target, no-switch zone, crystal. Code names (PRIME, ECHO, plate, receptor, damper) stay in the code.
- **Colour key:** grey = both sides, amber = amber side only, blue = blue side only. Blocks from the other side are dotted outlines with a light dither.
- **Colour key everywhere:** spikes, buttons, doors, boxes, targets and beams use the same amber/blue/grey code as blocks.
- **Switch feedback:** if a switch is refused, a red bubble over Ren says why ("SOMETHING'S IN THE WAY" or "CAN'T SWITCH IN HERE").
- **Wires:** a grey cable runs under the floor from each button or laser target to the door it controls, and lights up with pulses toward the door while the door is open. Wires are neutral grey because a link works across sides; the button keeps its colour because that decides which side can press it.
- **Sign spacing:** signs and logs are spaced so Ren can't touch two at once (`tools/check-layout.js` enforces it); if two are ever in reach, the nearest one shows.
- **Wooden signs** explain what a new element does, the first time it appears, and nothing more: no step-by-step solutions, and no repeats of earlier rooms. Only rooms 1-3 name controls. Players work out the puzzles themselves.
- **Log terminals** carry the story. Both are read only while Ren is touching them, and the text shows at the top of the screen.
- **Markers** (tiny pixel-font tags with arrows) point out each new element the first time it appears. `tools/check-layout.js` guarantees they never cover blocks, objects, beams or each other, and they fade when Ren stands behind one.
- **Oxygen:** about 10 seconds under coolant in either layer, refilling four times as fast in air. A meter appears over Ren while it isn't full.

## 7. Art & audio direction
- **Retro look:** a fixed palette, checkerboard dithering instead of transparency, 1px dark
  outlines, bitmap sprites, and a 5×7 bitmap font for all text. Dialogue uses bordered
  boxes with 32×32 portraits and name tabs.
- **Resolution:** the world is drawn at 480×270 with 16px tiles, then scaled to the screen
  (whole-number scaling when the screen is big enough, so pixels stay perfectly square). The
  camera moves in sub-pixel steps for smooth scrolling.
- **HD layer:** soft glows (Ren's suit, lasers, exits, crystals, logs) are drawn at the screen's
  real resolution on top of the pixel art, plus a vignette and thin scanlines. This keeps the
  old-school pixels while the image still feels crisp on a modern or phone screen.
- **Amber side:** rusty brick blocks, warm brown background. **Blue side:** clean tech panels
  with diamonds, deep navy background with a grid. Grey riveted steel is on both sides.
- **Switching sides:** a dithered wipe in the new side's colour sweeps down the screen.
- **Ren** (`src/sprites.js`) is a station engineer in a round helmet, with a scarf in the
  colour of the side they're on. The head and body are drawn from rows of characters and the
  arms, legs and scarf are posed every frame (idle, run, jump, fall, land, push, swim, carry).
  The copy uses the same art in glitchy blues.
- **Sound effects** are synthesized with WebAudio, so no asset files are needed.
- **Music** (`src/music.js`) is a small step sequencer on the same audio context. Each track
  has an amber and a blue arrangement of the same tune; both play together and crossfade on
  every switch. Tracks: title, one per act, and the ending. Silence when ECHO steals the crystal.

## 8. Release
- **Version** is `PS.VERSION` in `src/config.js`, shown on the title screen and in the credits.
- **Credits** roll after every ending (and from the title menu), then stop on a summary of the
  player's station: sleepers saved, hidden rooms, notes and endings seen.
- **Install and offline:** `manifest.webmanifest` lets phones add the game to the home screen
  (fullscreen, landscape). `sw.js` saves every file on the first visit (the script list is read
  from `index.html`, so it never goes stale), then uses the network first and falls back to the
  saved copy offline.
- **Icons and link preview:** `node tools/make-art.js` draws `icons/*.png` and `share.png` with
  the game's own font and Ren sprite, so they always match the game.
  On deploy, `tools/stamp-url.js` writes the site's main address (from Vercel) into the preview
  tags, since preview bots need a full address; nothing is hardcoded.
- **Save format v2** (`src/save.js`): `{v, reached, finished, crew, notes, bonusFound, best,
  endings}` in one key and settings in another, so resetting progress keeps settings. Older
  saves are migrated.
