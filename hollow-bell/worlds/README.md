# World atlas

Run from the repository root on Node 20+. The first argument is the first unsigned 32-bit seed. The second is the number of consecutive worlds.

    node hollow-bell/tools/worlds.cjs 4101 10

This runs the generator twice per seed, checks equality and validates the geography. Each line gives the seed, zero-based generation attempt, stream count, town count, bridge count, ferry count, road segment lengths in tiles, and candidate site count. A failed settlement plan triggers a deterministic retry within that seed. The batch stops on a failed invariant or an exhausted seed.

To also render a batch, install @napi-rs/canvas and supply an output directory.

    npm install --no-save --package-lock=false @napi-rs/canvas
    node hollow-bell/tools/worlds.cjs 4101 10 /tmp/worlds

Open the resulting World-Atlas.html in a browser. It embeds the atlas renderer and land artwork and can generate additional seeds offline. The tools read the stamp and atlas definitions from reach.js, so rerun a rendered batch if those functions move. The source atlas.html is a build template.

## What the author gets

Each seed has a PNG and a JSON plan. Coordinates are zero-based. Index i is y times width plus x. The illustration has an extra strip of water at the bottom. Terrain records natural cover before the roads and landmarks in rows. Streams run downstream. Roads can join an earlier road. Ferries run from town to town through ocean berths. Each route includes both endpoints.

Town specializations use nearby terrain and the other settlements' exports. Resources are local scores, not inventory. Imports suggest trade opportunities. Sites are reachable off-road candidates for an author to select or ignore. The start index is the first harbor. No quests, chapter gates, dungeon interiors or simulated prices are attached. Existing campaigns keep their own maps.

Validation checks ocean access, contiguous routes, town connectivity by road or ferry, bridge orientation, river drainage and site reachability. Inspect the rendered maps separately for art overlap and travel variety.
