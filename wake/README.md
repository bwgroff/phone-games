# Wakebound · The Singing Sea

Open /games/8.html over HTTP in a WebGL 2 browser. The game is self-contained. It needs no build step, third-party requests or API keys. Each origin keeps its own local save. An unfinished first-edition voyage is copied into the new save slot on first use. A completed first-edition save stays in its original slot. Trials and duels restart from the last saved open-water state after a reload.

## Taking the helm

Drag horizontally on the lower screen to steer. Wind, momentum and the angle of the sail affect your speed. You can drive through a headwind. Sail across the wind to go faster. A clean tack gives you a boost. Manual trim is optional. On the chart, Steer myself marks a target. Auto-sail steers to it until you drag to take over.

Swipe across the upper screen or tap a side station to lock your heading and trim. Tap a marked pearl to salvage it. Tap Helm or swipe again to face forward. Enable tilt in the captain’s log. On desktop use the arrow keys, Q/W/E to switch stations and Space for a gust.

## Fighting dragons

Complete each port’s trial to unlock its dragon. In battle the camera looks down and stays aligned with north. Drag toward your desired heading. Hold Fire to shoot light at the dragon in range. Release to cool down. Steer away from red paths and circles. Dash grants brief protection. Strike while the dragon recovers for bonus damage. Sail across the gold boundary to escape. Keyboard controls are arrows, F and Space. Dragon practice runs separately from your save.

## Source and verification

- game.js owns the interface, input, story, saves and synthesized sound.
- tide.js simulates helm inertia, sail power, wind, wave height, the three trials and four dragon encounters.
- world.js generates the chart and supplies story text.
- sea.js owns the camera, procedural models and effects. weather.js provides sky and water shaders.
- three.mjs is a minified subset of Three.js r180 bundled from three@0.180.0 using esbuild 0.25.5. See LICENSE-three.txt.

Run the deterministic simulation checks with Node 22 or later from the repository root.

    node wake/tests/voyage.mjs

On a phone, verify the first port, a trial, the side stations, resuming after backgrounding, motion permission and the drag fallback. Check steering while holding Fire. Free three dragons and defeat the Undertide to reach the city.
