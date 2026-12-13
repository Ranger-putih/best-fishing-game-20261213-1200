# Pasar Ikan Subuh — Dawn Market Fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Ranger-putih/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Ranger-putih/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game set on an Indonesian harbour dock at dawn.
You are the fisherman who must fill the basket before the morning
market closes at 11:30: cast past the boats where the red snapper
(kakap merah) and stingray (pari) live, hook on the **!**, reel with
careful tension so the line does not snap, then sell everything at
Bu Sari's stall and upgrade your bait, rod and basket for the next,
harder day.

## How to play

- **Mouse aim + hold click / SPACE** — charge the cast, release to throw.
  Wind pushes your bobber; far water holds expensive fish.
- **Click / SPACE on the !** — hook the fish before it spits the bait.
- **Hold / release** — reel in while keeping tension in the green zone.
  When the fish surges, let go or the line snaps.
- **B** — Toko Bu Sari: sell the basket (**S**), buy upgrades (**1–3**)
- **H** help · **M** sound · **↑↓** aim · **R** next day after closing

## What is in the game

- A complete day loop, 04:30 → 11:30, with a rising sun, a daily
  rupiah target, star rating and escalating next days (money and
  upgrades carry over)
- 7 species with zones, weights and market prices: lele dumbo, nila
  merah, bandeng, kembung, kakap merah, pari kembang — and the odd
  sepatu boot
- Cast power + wind physics, fish shadows that gather under the
  bobber, nibble telegraphs, a timed hook window, and a tension
  reel minigame with fish surges
- A live market panel: catch counter, basket capacity, species log
  with weight and value, basket value, sold total and day total
- A shop with three 3-level upgrades (shrimp bait, carbon rod,
  bigger basket), synthesized WebAudio sound, zero network requests

## Run it

Static files, no build step: serve `game/` with any static server
(`node serve.ts`, then http://localhost:8080) and open it in a
desktop browser. `node main.ts` writes the make.fun hand-in
(`game/`, `screenshots/`, `dossier.json`) to `/output` or
`$MAKEFUN_OUTPUT_DIR`.

## Source layout

One job per file under `game/src/`: `config` (constants/palette),
`fish-data` (species/zones/prices), `world` (state + fishing loop),
`render` (harbour scene + market panel), `input` (keyboard/mouse),
`shop` (sell/upgrades), `audio` (synth sfx), `shots` (screenshot
presets), `main` (boot/loop).
