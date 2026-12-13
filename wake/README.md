# Wakebound · The Singing Sea

Open /games/8.html over HTTP in a WebGL 2 browser. The game is self-contained. It needs no build step, third-party requests or API keys. Each origin keeps its own local save. An unfinished first-edition voyage is copied into the new save slot on first use. A completed first-edition save stays in its original slot. Trials and duels restart from the last saved open-water state after a reload.

## Taking the helm

Choose Set up motion and allow motion access. Hold the phone at your preferred angle and face forward. Test the live readout, then face forward again and tap Center & play. Pause to recalibrate. In combat, Center resets the forward direction immediately.

| View | Steer left | Steer right | Faster | Slower |
| --- | --- | --- | --- | --- |
| Helm | Twist left | Twist right | Tip forward | Tip back |
| Port | Tip forward | Tip back | Twist right | Twist left |
| Starboard | Tip back | Tip forward | Twist left | Twist right |

Turn your whole phone toward either side to look over the rail. The rudder and throttle follow the ship’s axes. Return to the center to face the bow. On the chart, Steer myself marks a target. Auto-sail steers to it until you take over. When motion is off, drag low to steer and swipe high to lock the heading and look over a rail.

## Dragon races

Try Dragon practice without changing your voyage. When a dragon draws alongside, turn toward it. Use smaller turns to pan the sight and slight tilts to adjust its height. Hold Fire to send pulses through the sight. Release to cool the light cannon. Larger movements change course and speed. When the dragon roars it commits to a collision point. Change speed or course to evade, then look to the opposite side.

Without sensors, switch stations with the buttons or Q/W/E. Drag at the helm to steer and adjust speed, or drag at a side station to aim. The arrow keys steer and change speed. F or Space fires in battle.

## Source and verification

- game.js owns the interface, input, story, saves and synthesized sound.
- tide.js simulates helm inertia, sail power, wind, wave height, the three trials and four dragon encounters.
- world.js generates the chart and supplies story text.
- sea.js owns the camera, procedural models and effects. weather.js provides sky and water shaders.
- three.mjs is a minified subset of Three.js r180 bundled from three@0.180.0 using esbuild 0.25.5. See LICENSE-three.txt.

Run the deterministic simulation checks with Node 22 or later from the repository root.

    node wake/tests/voyage.mjs

On a phone, verify the first port, a trial, the side stations, resuming after backgrounding, motion permission and the drag fallback. Check steering while holding Fire. Free three dragons and defeat the Undertide to reach the city.
