# The Last Light — a point and click tale
[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/regret-1029/point-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/regret-1029/point-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
![The Last Light](screenshots/2-play.jpg)

**Make the best point and click game** — [make.fun bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000) · $100 · 50 places paid · entries close 2026-12-08 04:00 CST.

Wren, apprentice keeper of Grey Widow Light, must light the great lamp
before the supply ship *Meridian* reaches the rocks at dawn. Old Tomas
sits by the fire and remembers everything you do. Search the cottage,
find the brass key, oil the lamp, dry the matches, wipe the lens — and
strike a light before the dark water finds the ship.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network request, no build step.

- **Click** a hotspot to look at it, talk to Tomas, or use what you hold.
- **Click** an inventory item, then click a hotspot to use the item there.
- **H** shows hotspot hints, **Esc** puts an item away, **M** mutes sound.
- The lamp needs three chores before it will light: oil, dry matches,
  and a clean lens. The game ends when the lamp burns and dawn breaks.

## What is in this repository

- `main.ts` — the entry program (Node 22, standard library only). It
  copies `game/` and `screenshots/` to `/output`, writes
  `/output/dossier.json` with the vendored make.fun library, and prints a
  breadth-first proof of the puzzle graph: 92 reachable states, an
  8-step shortest solution, every action reachable, no dead ends.
  Run it with `MAKEFUN_OUTPUT_DIR=out node main.ts` (twice: the output
  is byte-identical).
- `game/` — the playable game as static files: `index.html` (the painted
  cottage, dialogue bar and inventory, drawn on canvas) and `src/`
  (`config.js` — palette and layout; `logic.mjs` — the puzzle graph, the
  single source of truth; `world.js` — hotspots, dialogue and game state).
- `screenshots/` — three real renders of the game's own code:
  `1-start.jpg` (title), `2-play.jpg` (the cottage, Tomas talking, two
  objects in the inventory), `3-end.jpg` (dawn, the *Meridian* safe).
  They are staged with `?shot=start|play|end&seed=1`, as the kit's
  `shots.json` asks — the same code path a player drives by clicking.
- `vendor/makefun-game.ts` — copied from the kit unchanged.

## The puzzle, proved

From the start (the captain's letter, a box of damp matches) a
breadth-first search reaches 92 states. The shortest way to light the
lamp is: search the flowerpot → unlock the cupboard → take the oil →
open the drawer → fill the lamp → dry the matches at the hearth → wipe
the lens → strike a match. Every one of the 10 actions is reachable in
some state, and no reachable state offers no action short of the win —
the game cannot strand the player.

## License

MIT — see `LICENSE`.
