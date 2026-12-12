# Wakebound

Open /games/8.html over HTTP. The game is self-contained and uses WebGL 2. No build step, third-party requests or API keys. Progress is saved locally per origin under wakebound-1. A battle interrupted by a reload starts over from the last saved voyage state.

- game.js owns the interface, helm, encounters, persistence and synthesized audio.
- world.js owns seeded placement, encounters, note matching, damage and rewards. The seed determines island layout. Battle tiles roll independently.
- sea.js owns the camera, procedural models, animated creatures and shaders.
- three.mjs is a minified subset of Three.js r180, bundled from three@0.180.0 using esbuild 0.25.5. See LICENSE-three.txt.

## Playing

Use Chart to pick a destination. Tap Sail here to helm automatically or drag sideways to take control. Optional tilt is in the captain’s log. At a harbor, Dock to repair. Connect contiguous notes of one color, including diagonals, and release to play. Wild stars bridge gaps. Trace back a step to undo it. An eight-note chorus can cancel a heavy hit. The first song unlocks flight.

## Smoke check

Start a fresh sea, let the ship reach its first port, dock, recruit and follow the selected course. Open Help in battle, resume and check a chain and its turn result. After a victory, check the chart, take flight and reload. Confirm the song and companion persisted. The central encounter opens after three songs. Recruiting all three crew members unlocks another ending.
