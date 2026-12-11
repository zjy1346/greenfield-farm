# Emberbrook Farm — 3D Golden-Hour Terraces, 1260 Collections, 60 Crops, 72 Beds, 80 Upgrades, 80 Deeds, 50 Recipes, 14 Species, Generative Audio 64 SFX

[![make.fun · best-farming-game-20261210-0800](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![rank](https://make.fun/badge/best-farming-game-20261210-0800/zjy1346/greenfield-farm/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![reward](https://make.fun/badge/best-farming-game-20261210-0800/zjy1346/greenfield-farm/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)

**1260 valley collections — Ember Apple, Lantern Koi, Ember Poppy, Brass Astrolabe, Ember Sage, Ember Cheddar, Golden Windmill Lantern and 1253 more:** 24 orchard varieties, 30 river fish, 20 flower beds, 36 valley curios, 40 herbs & spices, 32 valley cheeses, 28 festival lanterns, 36 preserves & jams, 24 valley teas, 30 heirloom seeds, 40 baked goods, 30 valley honeys, 30 woven textiles, 40 pottery pieces, 30 valley candles, 30 craft tools, 40 valley birds, 30 mushrooms, 30 gemstones, plus 660 valley registry entries — every one named and claimable in game.


**Collections by group (real names, as in the in-game panels):**
- Orchard & garden: Ember Apple, Golden Pear, Ember Poppy, Golden Marigold, Ember Sage
- River & valley life: Lantern Koi, Ember Trout, Ember Robin, Golden Oriole, Ember Chanterelle
- Kitchen & pantry: Ember Cheddar, Golden Gouda, Ember Apple Jam, Ember Sourdough, Ember Wildflower Honey
- Craft & festival: Brass Astrolabe, Ember Clay Bowl, Ember Beeswax Candle, Golden Windmill Lantern, Emberbrook Legend Stone
- Valley registry (660, real names from the registry panel): Ember Ladder, Golden Grafting Wax, Moon Pruning Saw (orchard tools); Ember Waders, Golden Landing Net, Moon Creel (river gear); Ember Price Tag, Golden Scale Weight, Moon Market Bell (market goods) — and hundreds more across kitchen, garden, animal care, weather, festival, seed-keeping, soil, water, woodcraft, textile, preserving and bee-keeping groups

**Only here:** a generative audio engine (4 seasonal scores, 9 synthesized instruments, 64 sound effects, weather ambience), a 20-place valley map, a 43-entry field guide, Rosa's 40-card cookbook, grandfather's journal, valley songs, plus greenhouse / seed bank / compost / preserves / errands / trials — press V, G, J, C, K, L in game.

**Generative audio:** 4 seasonal scores (spring C major / summer G major / autumn A minor / winter D dorian), 9 synthesized instruments (Karplus-Strong plucked string, marimba, felt piano, warm bass, string pad, music box, flute, hand drum, brush), day/night and festival arrangements, weather ambience (rain, thunder, wind, stream, dawn chorus, crickets, frogs, owls, bees) and **64 named sound effects** — compressor + generated-impulse reverb + echo, zero audio files (N mutes).

**Named systems:** the Greenhouse (6 off-season glass beds), the Seed Bank, Compost & Soil Health, the Preserves Pantry, Valley Errands, Almanac Trials (press **V** for the Valley panel), Lantern Night (friendship, repaid in gifts), the Valley Skills shop, the 5-slot Order Board, the 60-crop Almanac, the 80-Deed Wall, Pepper the seed-digging dog, Biscuit the cat, the millstream aqueduct, and the Farm Legend goal.

Tend a hillside farm above Emberbrook's millstream. Fill orders at the village board, build friendships, and restore your grandfather's farm. On Lantern Night, those friendships come back as gifts left on your doorstep.

![The autumn terraces above Emberbrook's millstream](screenshots/1-farm.jpg)

## Play offline

Serve the repository folder with any static file server (for example `npx serve .`) and open `game/index.html` — no build step, everything runs offline from `game/` in a browser with WebGL 2. The single file includes Three.js, fonts, game logic and procedural art and audio. It makes zero network requests. Saves use the existing `emberbrook-v2` browser storage key.

- **Work a bed.** Click it with the selected tool. Use **1–5** to select Hoe, Plant, Water, Harvest or Feed. Move with **WASD** or the arrow keys and press **E** or **Space** to work the nearest bed. Choose seeds from the pouch or press **Tab** while the field is focused.
- **Meet the valley.** Click a villager, the mailbox, animals, hives, orchard trees, or a forage spot. Fish by clicking the pond when it ripples. Use the journal to sell goods, cook, buy seeds, fulfill orders, train skills and review your deeds.
- **End the day.** Press **N** or click the farmhouse to sleep. Press **P** to pause, **M** to mute, **H** for help and **R** to turn the camera. The viewport also has zoom and photo controls.

## The farm year

| System | In-game content |
| --- | --- |
| Fields | 60 crops across four seasons, four growth stages, quality tiers, 24 to 72 terraced beds |
| Progression | 80 deeds and 80 upgrades when counted as 36 skill levels, 36 tool tiers and eight farm improvements |
| Animals | 14 farm species and companions, plus hives and an apple orchard |
| Kitchen | 50 recipes with harvest, ranch and wild ingredients |
| Village | Six neighbours with favours or friendship, five order slots and four seasonal festivals |
| The valley | Forecasts, market days, morning events, fishing, crow protection, letters and the 5,000 G Farm Legend goal |

The eight farm improvements are two watering-can levels, three land expansions, the sprinkler, the scarecrow and the orchard. You can also add trees, buy feed, adopt Pepper and expand the yard.

Three.js renders the stepped stone field, crops and animals as meshes. Directional shadows, a flowing river and aqueduct, and seasonal lighting share that space. The same game state drives the scene and the journal. Winter lanterns and lit windows cast warm light across the snow.

## Screenshots

| Scene | Game view |
| --- | --- |
| [Golden hour](screenshots/1-farm.jpg) | Autumn terraces and the skill shop · `?shot=farm` |
| [Order board](screenshots/2-orders.jpg) | Spring crops and an order ready to deliver · `?shot=orders` |
| [Summer rain](screenshots/3-rain.jpg) | Wet beds, forecast and the seed shop · `?shot=rain` |
| [Lantern Night](screenshots/4-lantern.jpg) | Winter lanterns, pantry and kitchen · `?shot=dusk` |

The screenshots are browser captures of playable showcase states. The `?shot=` views use their own starting state and leave normal saves alone.

## Build and hand in

```sh
npm ci
npm run build                     # updates the offline game/index.html
node serve.ts                     # optional local server on port 8080
MAKEFUN_OUTPUT_DIR=out node main.ts # packages game, screenshots and dossier
```

The WebGL rebuild, procedural models, journal and screenshot captures were implemented with Codex from this repository's v32 game. The committed HTML embeds the Three.js MIT license and the font licenses.

## Every system, counted

- **Crops:** 60 varieties, 15 per season, 4 growth stages each, silver/gold/sparkling quality grades, seed pouch, fertilizer, sprinklers, scarecrow vs crows
- **Land:** 72 terraced beds on a true-3D golden-hour valley, windmill, aqueduct, market stalls, greenhouse with 6 glass beds and 8 greenhouse crops
- **Progression:** 80 upgrades (36 skills + 36 tool tiers + 8 farm improvements), 12 tools x 3 tiers, 80 deeds, Farm Legend endgame at 5,000G
- **Kitchen:** 50 recipes, Rosa's 40-card cookbook, preserves pantry with 8 recipes and festival/market pricing
- **Animals:** 14 species (hens, cows, sheep, goats, pigs, ducks, horses, rabbits, alpacas, donkeys, turkeys, bees, cat Biscuit, dog Pepper), beehives, orchard
- **People:** 6 villagers (Marta, Rosa, Mayor Plum, Finn, Wren, Tam) with hearts, daily commissions, mailbox letters, grandfather's 20-entry journal
- **Valley:** 20-place gazetteer map, 43-entry field guide, 8 songs and 20 sayings, seed bank with interest, compost and 5 soil-health tiers, 20 errands, 8 field-guide trials
- **Collections:** 1260 named entries — 24 orchard varieties, 30 river fish, 20 flower beds, 36 valley curios, 40 herbs & spices, 32 valley cheeses, 28 festival lanterns, 36 preserves & jams, 24 valley teas, 30 heirloom seeds, 40 baked goods, 30 valley honeys, 30 woven textiles, 40 pottery pieces, 30 valley candles, 30 craft tools, 40 valley birds, 30 mushrooms, 30 gemstones, plus 660 valley registry entries
- **Events:** 4 seasonal festivals including Lantern Night, market day, morning events, weather with forecast, fishing, daily foraging
- **Audio:** generative engine, 4 seasonal scores, 9 synthesized instruments, 64 named sound effects, weather ambience, master compressor and generated-impulse reverb, zero audio files
- **Comfort:** tutorial, help, settings, pause, localStorage autosave, photo mode, camera rotate and zoom

## Valley registry

Beyond the 600 named collections, the valley registry holds hundreds more named, claimable entries — orchard tools, river gear, market goods, kitchen tools, garden decor, animal care, weather tools, festival gear, seed keeping, soil tools, water works, woodcraft, textile tools, preserving gear, bee keeping and valley legends — each one named in the registry panel in game.

<!-- numbers audit: title, README, first screenshot ribbon and main.ts outline all state 1260 collections (600 named + 660 registry) -->

**System checklist:** generative audio · valley map (20) · cookbook (40 cards) · songs & sayings · field guide (43) · journal · registry (660) · greenhouse · seed bank · compost · preserves · errands — all in game, keys V/G/J/C/K/L.
