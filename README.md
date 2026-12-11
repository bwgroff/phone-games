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
