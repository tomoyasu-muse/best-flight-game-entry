# Aurora Skyways — Island Flight Game

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/tomoyasu-muse/best-flight-game-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/tomoyasu-muse/best-flight-game-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

An original flight game for the [make.fun bounty "Make the best flight game"](https://make.fun/bounty/best-flight-game-20261126-0057): fly a small island-hopping aircraft over a dusk island chain, thread golden target rings, watch your fuel, and bring her home to Runway 27.

## The game

A chase-view (or cockpit-view, press **V**) pseudo-3D flight game, drawn on one Canvas 2D with no libraries and no network requests — every file it loads lives under `game/`, and its sounds are synthesized with the Web Audio API.

- **Terrain you can read:** a dusk sky with a low sun, a glittering sea, nine procedurally built islands (beaches, grass, rock, snow peaks, trees), drifting clouds and a distant ridge.
- **The aircraft in frame:** a built-looking plane with swept wings, lit cockpit glass, navigation lights and engine glow — or, in cockpit view, a glareshield, windscreen pillars and the nose.
- **A runway and rings ahead:** golden target rings weave down the course with a pulsing chevron over the next one; the runway island's strip has centre dashes, threshold bars and a windsock.
- **Lit instruments and HUD:** altitude, speed and heading on the top HUD and compass strip, plus an artificial horizon, altimeter, airspeed, heading and throttle dials, fuel and damage gauges, and a next-target readout on the bottom panel.

## Three sorties

1. **Ring Run** — fly all 10 golden rings. Fast, clean lines earn time bonuses.
2. **Island Landing** — clear 6 rings, then land on Runway 27: slow, level and sinking gently.
3. **Storm Rescue** — 8 rings on a low tank (62% fuel), then land before the tanks run dry.

Fuel burns with throttle (faster on boost), a stall below ~105 kt drops the nose, brushing a ridge costs damage, and hitting terrain or the sea ends the flight. Landings are judged on speed, roll, pitch and descent rate.

## Controls

| Input | Action |
| --- | --- |
| W / S or ↑ / ↓ | Pitch up / down |
| A / D or ← / → | Bank left / right (turns the heading) |
| Shift / E | Throttle up |
| Ctrl / Q | Throttle down |
| Space (hold) | Boost |
| Mouse | Steer toward the pointer |
| V | Chase / cockpit view |
| P / Esc | Pause |
| R | Restart sortie |
| 1 / 2 / 3 | Choose a sortie (title screen) |
| M | Mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` from any static server — it plays with no network request.

Screenshot scenes (deterministic, used for `screenshots/`): `?shot=start`, `?shot=play`, `?shot=cockpit`, `?shot=land`, `?shot=over`, each with `&seed=N` and `&mission=0|1|2`.

## How the entry is handed in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
