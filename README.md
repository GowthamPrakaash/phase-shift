# Phase Shift

A retro 2D puzzle-platformer about a space station that exists twice. Switch between the
real, broken **amber side** and the perfect **blue side** to walk through walls, ride water,
and turn deadly lasers into bridges. Three acts, 26 rooms, 8 hidden rooms and three endings.
See [DESIGN.md](DESIGN.md) for the story, mechanics and level design.

## Play
Open `index.html` in a browser. There is no build step and nothing to install.

For a local server instead (needed for some browsers' file:// rules, and for offline play):

```bash
python3 tools/serve.py 8642
```

Then visit http://localhost:8642.

**Controls:** arrows/A/D move · W/Space jump · **Shift/K switch sides** · E/J pick up / put down ·
F/L throw · Esc pause · M sound

**Gamepad:** D-pad or left stick move · A jump · B or a shoulder button switch sides · X pick up /
put down · Y throw · Start pause.

**On phones and tablets:** play in landscape. On-screen buttons sit in panels beside the level
(← → on the left; JUMP, SWITCH, GRAB, THROW and PAUSE on the right), and menus and dialogue
are tapped directly. Touch mode turns on automatically; force it with `?touch=1` or `?touch=0`.
Settings has a large-text option for small screens. Over http(s) the game can be added to the
home screen and plays offline after the first visit.

**Colour key:** grey blocks are on both sides, amber blocks only on the amber side, blue
blocks only on the blue side. Blocks from the other side are drawn as dotted outlines.
Doors opened by buttons or targets are neutral steel: they exist on both sides.

## Project layout
| File | Purpose |
|---|---|
| `index.html` | Page, meta tags, script order, service worker registration |
| `src/config.js` | Version, constants, physics tuning, the fixed colour palette |
| `src/input.js` | Keyboard and gamepad |
| `src/audio.js` | Synthesized sound effects (WebAudio) |
| `src/music.js` | Step-sequencer music; amber and blue arrangements crossfade on every switch |
| `src/levels/common.js` | Level helpers (`L`, `ACT`, `BONUS`) and the side constants |
| `src/levels/act1.js` `act2.js` `act3.js` | The 26 story rooms as ASCII maps, with their story text |
| `src/levels/bonus.js` | The 8 hidden rooms and ECHO's lost notes |
| `src/levels/endings.js` | Ending text |
| `src/save.js` | Progress and settings in localStorage (save format v2, with migration) |
| `src/world.js` | Level parsing, tile legend, collision |
| `src/lasers.js` | Per-layer beam tracing (lethal on the amber side, solid hard light on the blue side) |
| `src/entities.js` | Ren, boxes, sleep pods and the copy: switching, carrying, throwing, fluids |
| `src/font.js` | 5×7 and 3×5 bitmap fonts used for all text |
| `src/sprites.js` | Ren and the copy, posed every frame |
| `src/touch.js` | Touch buttons in side panels, tap handling, portrait warning |
| `src/render.js` | Pixel art at 480×270, scaled crisply to the screen with an HD light layer on top |
| `src/game.js` | States, dialogue, HUD, menus, rooms list, settings, endings, credits, main loop |
| `manifest.webmanifest`, `sw.js` | Install to home screen and offline play |
| `icons/`, `share.png` | App icons and the link-preview image (made by `tools/make-art.js`) |
| `tools/sim.js` | Headless harness that runs the real game code in Node |
| `tools/solutions.js` | Scripted playthroughs proving every room, ending and hidden-room entrance works |
| `tools/check-layout.js` | Lint: markers never cover anything; signs and logs stand on ground and are passed on the route |
| `tools/make-art.js` | Draws the icons and link-preview image from the game's own font and sprite |
| `tools/serve.py` | Local dev server with caching off |
| `tools/stamp-url.js`, `vercel.json` | Deploy step: writes the site's full address into the link-preview tags |

## Verify every room is solvable
Plays all 26 story rooms, the 8 hidden rooms, all three endings and the route into every
cracked panel:

```bash
node tools/sim.js tools/solutions.js
```

## Check layout (markers cover nothing, signs/logs grounded and reachable)
```bash
node tools/check-layout.js
```

## Remake the icons and link-preview image
```bash
node tools/make-art.js
```

## Deploying
Vercel deploys `main`. Its only build step (`vercel.json`) is `node tools/stamp-url.js`, which
writes the site's main address into the link-preview tags in `index.html` (`og:image`,
`twitter:image`, `og:url`), because preview bots need a full address and don't run scripts. The
address comes from Vercel (`VERCEL_PROJECT_PRODUCTION_URL`) on every deploy, so nothing is
hardcoded: after changing the domain, redeploy. Every domain shows the same preview, loaded from
the main one. To host elsewhere, run it with `SITE_URL=https://your.site node tools/stamp-url.js`
before uploading. Locally it isn't needed.
