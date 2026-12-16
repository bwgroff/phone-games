# The Hollow Bell · Campaign authoring

Before drafting a new plot, read [Campaign lessons](CAMPAIGN-LESSONS.md). It includes a drafting checklist, the revision history of *The Gods of Summer*, open questions and a handoff template. Update the notes when story decisions change.

Open games/9.html?campaign=years to play Borrowed Years. The title link switches between this authored adventure and the original randomized one. Each origin has a separate localStorage slot for each campaign version. The original uses hollow2-save.

## Rebuild from the repository root

Use Node 18 or later. There are no npm dependencies. Only run author source and the test runner from a trusted checkout.

    node hollow-bell/tools/build.cjs years
    node hollow-bell/tools/build.cjs years --check
    node hollow-bell/tools/check.cjs years --inspect
    node hollow-bell/tools/check.cjs years
    node hollow-bell/tools/check.cjs years --combat

Edit campaigns/years.cjs and commit it together with the generated years.js. Build expands the roads and inclusive room rectangles. It checks duplicate event IDs, gate references, supported commands and side quest operations. Only the generated data wrapper loads in the browser. No API key or model is required. The shared runner in campaign.js applies the data to the maps created by reach.js, binds actors and objects, and advances to the first eligible unfinished story beat.

## Authoring conventions

- A beat names a unique completion flag, map, target, objective, hint and ordered scene actions. A lead is a town’s main contact. Other positions are [x,y] measured from the top left. A when flag selects a route. Choice options set a permanent flag. Save after the whole scene, with a checkpoint before required fights. Put durable rewards after the fight so retry cannot duplicate them.
- Town slots currently use the three Reach layouts and their service doors. Supply local dialogue and lead states. Extra sites have a symbol, world coordinate, entrance and return square. Keep roads aligned with the overworld rendering. The flooded nave uses an existing template. The other two floors compile from rooms, terrain overrides, gates, loot and enemy pools. Encounter tables, equipment effects, sprites, tiles and music come from the shared engine.
- Optional lines have private step counters. Reuse the same actor in a line for return visits. Give each line a unique unsellable relic. Keep actors and quest flags separate across lines. An optional line may become inaccessible through a main-story change. Keep required progression independent of all optional outcomes.
- The player opens the local atlas by tapping the current objective. Gold marks the story, cyan a side story. Inns and forges use I and F. S marks save points. Town exits are south.

## What is tested

The route runner takes both town choices and both endings. It moves along real paths, operates doors, interacts with actors, saves and reloads, checks the opposite Mint passage is closed and revisits reward NPCs. Two paths include all four optional stories. In combat mode it instead walks the four main routes with deterministic auto battles and uses standard potions below 55% HP. Boss arrivals are enemy ID, first hero level and aggregate HP percent. Inventory use in combat is separate from the field potion counter. No purchasing, training, manual minigames or optional equipment are modeled.

## Next authoring pass

This pilot is tied to the three town slots, world size and a two-choice story test fixture. For another campaign, add its generated data script and title link, review the map bindings and provide a decision matrix in the runner. Test gates before and after each story transition. Validate on touch screens and time human play before targeting a particular runtime. The next milestone is a second authored adventure using the same commands with different terrain, town placement and cast.
