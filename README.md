[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/suchonamehzabin8-maker/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/suchonamehzabin8-maker/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Bloomstead — Grow a Garden, Beat the Season

A complete gardening game that plays offline in a desktop browser. Tend
24 beds through Spring, Summer and Autumn (8 days each, 75-second days):
plant four crops across five growth stages, carry water from the well in
your can, pull weeds, squash aphids, and harvest ripe crops to earn 150
coins before Autumn ends.

## How to play

- Pick a tool (Seeds, Water, Harvest, Hoe), then click a bed — or walk
  with WASD/arrows and press Space.
- Crops only grow at dawn, and only in moist soil: water today, growth
  tonight. Soil moisture carries between days.
- Weeds and aphids stall growth until you hoe them out.
- Ripe crops sparkle and show RIPE — harvest them for coins. In-season
  crops grow faster and pay 25% more, so plan what to plant each season:
  Carrots are quick, Pumpkins are slow but rich, Tomatoes love Summer,
  Sunberries shine in Spring and Autumn.
- Spend coins on seeds and on three upgrades: Big Can ($30), Sprinkler
  ($60, waters every bed a little each dawn) and Scarecrow ($40, fewer
  pests). Refill the watering can at the well.
- Earn 150 coins by the end of Autumn (day 24) to win the season and
  earn your grade.

## Controls

- WASD / arrow keys — walk the gardener
- Mouse — click beds, tools, seed rows, shop items and the well
- 1–4 — pick a tool · Space — use the tool on the highlighted bed
- Q / E — cycle seed · B — buy the picked seed · R — refill at the well
- P — pause · M — mute · Enter — start / play again

## Run it

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080. The hand-in program is `main.ts` (Node 22):
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` into `out/` and writes `dossier.json`.

## Layout

- `game/src/crops.js` — the crop catalogue and seasonal economics
- `game/src/garden.js` — beds, calendar, tools, threats, shop rules
- `game/src/render.js` — canvas drawing: sky, beds, plants, HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — WebAudio pluck melody and gardening sounds
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=play`)
- `game/src/main.js` — boot, screens and the game loop

Original idea, art, sounds and names. MIT licensed.
