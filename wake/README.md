# Wakebound · The Singing Sea

Open /games/8.html over HTTP in a WebGL 2 browser. The game is self-contained. It needs no build step, third-party requests or API keys. Each origin keeps its own local save. An unfinished first-edition voyage is copied into the new save slot on first use. A completed first-edition save stays in its original slot. Trials and duels restart from the last saved open-water state after a reload.

## Taking the helm

Drag horizontally below the horizon to steer. Drag vertically to adjust the sheet when manual trim is enabled in the pause menu. The wind dial points downwind. Sail across the wind for speed, and tack to approach a mark upwind. A clean tack rewards the turn with extra momentum. On the chart, Set course sets a bearing. Pilot steers for you on open water until you take over.

Swipe left or right across the upper screen or tap a side station. This holds the heading and sheet. Tap a marked pearl to salvage it. Tap Helm or swipe again to face forward. Optional tilt is in the captain’s log. Desktop players can steer with the arrow keys, use Q, W and E to switch stations, and press Space for a gust or leap.

Complete a trial at each port to unlock its singer. Under the pull of a singer the ship rides a fast current. Dodge breakers, leap over walls and collect lights. A full song sends the singer to one side. Turn to that station and tap the gold ring. A precise hit does more damage. Time slows briefly when switching to the side, and a successful song returns the camera to the helm.

## Source and verification

- game.js owns the interface, input, story, saves and synthesized sound.
- tide.js simulates helm inertia, sail power, wind, wave height, the three trials and four singer encounters.
- world.js generates the chart and supplies story text.
- sea.js owns the camera, procedural models and effects. weather.js provides sky and water shaders.
- three.mjs is a minified subset of Three.js r180 bundled from three@0.180.0 using esbuild 0.25.5. See LICENSE-three.txt.

Run the deterministic simulation checks with Node 22 or later from the repository root.

    node wake/tests/voyage.mjs

On a phone, verify the first port, a trial, the side stations, resuming after backgrounding, motion permission and the drag fallback. Check that the target ring is visible on both sides. A full voyage ends at the crown once all three voices answer.
