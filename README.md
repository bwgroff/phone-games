# Tilt Arcade

Phone games played by tilting and shaking. Plain static files; no build step.

## Adding a game

1. Copy `template.html` to `games/<next number>.html` (no gaps; the menu stops at the first missing number).
2. Set `<title>`, the `description` meta (card subtitle) and `theme-color` (card background). Optionally draw card art in `<template id="card">` as a 160×110 SVG.
3. Write the game object and call `Arcade.run(game)`.
4. Commit. Netlify redeploys and the menu picks it up. `index.html` never changes.

## Engine (`tilt.js`)

Globals available to game code:

| Name | What it is |
|---|---|
| `W`, `H`, `ctx` | Canvas size in CSS px and its 2D context |
| `tilt()` | `{x, y}` from -1 to 1; +x = right side down, +y = bottom edge down. Zeroed at Start / Re-level |
| `live()`, `motionLive()` | Whether orientation / motion data is arriving |
| `hud(left, right)` | Text above the board |
| `overlay(title, body, button, fn)` | Modal; the button re-enables sensors, re-levels and calls `fn` |
| `best(key, score)` | Stores and returns a high score (localStorage) |
| `clamp`, `rnd`, `burst`, `stepParts`, `drawParts` | Small helpers and a particle system |

Game object: `{name, hint, reset(), update(dt), draw(), resize?(), shake?(), tap?()}`. `shake()` fires on a phone shake (or Space); `tap()` fires on a tap when no motion sensor is present. `G.running` pauses `update` when false.

Fallbacks when no sensors are available: drag on the board to tilt, arrow keys on desktop.

Motion sensors need HTTPS, and iPhone asks for permission on the Start tap. They are blocked inside sandboxed iframes, such as artifact viewers.

## Version and build tag

The menu shows `v<version> · build <commit> · <deploy time>`. Bump `arcade:version` in `index.html` by hand for each release. On each deploy, Netlify's build step (`netlify.toml`) stamps in the commit and build time. Pages that weren't built by Netlify (local copies, drag-and-drop deploys) show "local build".

## Skyshard (games/6.html)

A short 16-bit RPG that lives in `rpg/` and is loaded by `games/6.html`. It doesn't use `tilt.js`, so the menu finds it through its `arcade:game` meta tag.

| File | What it holds |
|---|---|
| `data.js` | Characters, Paths (talent forks), spells, Starshards, gear, enemies, formations, `DB.TUNE` balance knobs |
| `maptiles.js`, `maps.js` | Tile layouts (generated and connectivity-checked), NPCs, chests, triggers, the story script |
| `battle.js` | Turn timeline, elemental marks and reactions, telegraphed charges, signature commands, auto-battle AI |
| `mini.js` | Timed hits, rhythm songs, interval ear test, motion gestures, tilt balance (each with a touch fallback) |
| `field.js`, `menu.js`, `main.js` | Exploration and the event runner, menus and shops, the title/crawl/ending and main loop |
| `sprite3d.js` | Monster renderer: 3D primitives, lit and quantized to colour ramps with dithering and outlines |
| `pixels.js` | Hand-pixelled art as palette-letter grids: roofs, walls, windows, doors, trees, props, cliffs, stairs, mountains |
| `people.js` | 16×24 chibi character sprites with shading, four facings and battle poses |
| `gfx.js`, `audio.js` | Tiles, wall faces, tall props and battle backdrops, plus the chiptune sequencer and soundtrack |

Map features (set on a map in `maps.js`): `houses` turns groups of `W`/`D` cells into buildings (roof styles: red, blue, green, slate, night, temple); `links` makes a door enter an interior map built with `INSIDE(...)`; `night`, `warm` and `dusk` set the lighting; `glow` adds dungeon light (`cave`, `ruins`, `spire`); `ambient` adds butterflies or falling leaves; `amb` picks the background ambience (wind, birds, bell, drip, hearth); `ducks` puts ducks on a river. NPCs can `wander: n` tiles from home or stay `still`.

Testing hooks: `games/6.html?autotest` boots without the title screen and auto-advances dialogue. With `Game.autoBattle = true`, battles use the AI. `Battle.start(form, { sim: 1 })` runs a battle instantly with no rendering, which the balance simulator uses.
