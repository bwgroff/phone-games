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

Version 4 uses 94 by 75 tiles. Seeds reproduce within a generator version. The generator samples continuous terrain beyond all possible coasts, measures its extent and fits it uniformly into the grid. A minimum three-tile band of open ocean protects each edge. The generator retries the whole plan if sampling introduces an outlying islet in this band. The biome array records climate and form records relief or drainage. Temperature follows latitude and elevation. Rainfall varies with the prevailing wind, distance inland and mountain barriers. River reaches near raised shelves are marked as canyons. Plateaus carry a road building penalty. The cliffs array contains blocked tile pairs. Ramps mark walkable shelf crossings. Small rock patches remain traversable. The ranges array lists each mountain pass including its two entrances. The passes array contains just the cut mountain cells. Canyon bridges are a subset of bridges.

Ports and cities favor fresh water and farmland. Villages cluster within nine tiles of a city or port. Remote outposts favor natural resources and need nearby water or farmland. Town rank is city, port, village or outpost. The resources field contains nearby terrain scores. Kind and name are provisional author hints. The campaign author decides economic relationships, goods, prices and consequences. Sites are reachable off-road candidates for an author to select or ignore. The atlas reports straight-line distance, including across water. Batches up to twelve worlds include embedded previews. Other seeds render locally on demand. The start index is the first harbor. No quests, chapter gates, dungeon interiors or simulated prices are attached. Existing campaigns keep their own maps.

Validation checks ocean access, contiguous routes, town connectivity by road or ferry, bridge orientation, river drainage and site reachability. Inspect the rendered maps separately for art overlap and travel variety.

## Checking travel

Use Plan route in the atlas to test a journey. WorldGen.access(plan) returns a function mapping any tile index to its allowed destinations. Each ferry adds one connection between its terminals. WorldGen.route(plan, start, end) uses breadth-first search on this graph, counting a ferry as one move. Terrain inspection still gives straight-line distance. The live campaign has a separate movement engine.

River branches follow the drainage field. The generator rejects branches that cover a landmark or road, or isolate an existing site. The renderer interpolates around the channel cells and keeps bridge anchors fixed. Use rows for crossing rules. Terrain records the underlying mountain even where a pass opens in rows. The regional buildings in the atlas are map symbols only.
