# NEON VOID

![Competition badge](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![Rank badge](https://make.fun/badge/best-arcade-game-20261201-2000/helloESA/neon-void-arcade/rank.svg)
![Reward badge](https://make.fun/badge/best-arcade-game-20261201-2000/helloESA/neon-void-arcade/reward.svg)

NEON VOID is a fixed-screen neon space shooter, entered in
[Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000)
on make.fun. A lone ship holds the lower field against a swaying drone
formation and the divers that break off and swoop at it. Chain kills to
raise the combo multiplier up to x5, catch falling cores for a spread
shot or a one-hit shield, and survive wave after faster wave.

## Play it

```
node serve.mjs
```

Then open http://localhost:8080 in a desktop browser. The game is plain
static files under `game/` — no build step and no network request.

## Controls

- **Arrows / WASD** — move
- **Space / mouse click** — fire
- **Enter** — start, and retry instantly after game over
- **P / Esc** — pause

## How it is put together

- `game/src/config.js` — field geometry, palette, tuning, wave table
- `game/src/random.js` — a seeded mulberry32 generator; a seed replays a game
- `game/src/world.js` — the whole simulation: formation, divers, bullets,
  collisions, combo, power-ups, waves, lives
- `game/src/render.js` — canvas drawing: sprites, HUD, banners, screens
- `game/src/input.js` — keyboard and mouse state
- `game/src/shots.js` — the staged `?shot=` scenes behind the screenshots
- `game/src/main.js` — the fixed-step (1/60) loop that wires it together

The simulation steps at a fixed 60 steps a second, decoupled from the
render rate, and every sprite is a canvas path — there are no image,
sound or font assets.

## Hand-in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` there with the kit's dossier builder
(`vendor/makefun-game.ts`).

## License

MIT — see `LICENSE`.
