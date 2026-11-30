# best-survival-game-20261130-2200

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/epanpai/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/epanpai/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall — Survive the Long Night.** A complete 2D survival game in static files, no library, no network: one clearing in a pine forest, a pond, and a day that turns. Chop trees for wood, mine rocks for stone, pick berries to eat — then raise a campfire and wooden walls before dusk, because at night the wolves come. The fire's light holds them back; your axe does the rest. Health and hunger, a four-slot inventory, a full day/night cycle with dawn, day, dusk and night, and synthesized WebAudio sound (chop, growl, fire crackle, dawn chime).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or serve `game/` from any static server. `WASD` / arrows move, click to chop, mine, pick and fight, `E` eats a berry, `R` eats meat, `F` builds a campfire (3 wood + 2 stone), `B` builds a wall (2 wood), `P` pauses, `M` mutes.

## How it plays

- **Gather:** click a tree (3 hits → 3 wood), a rock (3 hits → 2 stone) or a berry bush (1 hit → 3 berries). Fallen resources grow back.
- **Build:** a campfire costs 3 wood + 2 stone and its light keeps wolves at bay; a wall costs 2 wood and blocks them.
- **Survive:** hunger drains all day — eat berries or wolf meat. Starving hurts; a full belly slowly heals. Wolves spawn at night, circle the firelight and bite when close. Kill one for 2 meat. Dawn sends the survivors fleeing, and the next day begins.
- **Score:** days survived, resources gathered, walls and fires built, wolves driven off. Best run is kept in the browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=epanpai&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
