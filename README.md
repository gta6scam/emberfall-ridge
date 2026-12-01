[![MakeFun Bounty](https://make.fun/badge/best-survival-game-20261130-2200)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/rank/gta6scam/emberfall-ridge)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/reward/gta6scam/emberfall-ridge)](https://make.fun/bounty/best-survival-game-20261130-2200)

# HOWLPEAK — Snow Mountain Survival

Survive **7 summit nights** on a high snowy ridge. By day the slope glitters
white and avalanches are frequent but visible; by night the temperature
crashes, a big moon rises, and snow leopards hunt.

**Gather:** pine logs, stone, ice crystals, mountain berries, goat meat.
**Craft chain:** log + stone → stone axe · crystal + log → ice lantern ·
stone windbreak → fur tent → rope bridge. The rope bridge crosses the ravine
into the rich crystal zone above — but every log burned in the campfire for
warmth is a log the bridge will never see. Choose.

**Active threats:** three snow leopards stalk and pounce (the ice lantern's
light scares them off), and periodic avalanches announce themselves with a
rumble — move sideways or be buried. At night, warmth falls fast without a
campfire, a fur tent, or a lantern.

## How to run

Open `game/index.html` in a browser — no network, no build step.

- **WASD / Arrow keys** — move
- **E** — gather / chop / hunt
- **F** — eat mountain berries
- **C** — craft menu, then **1–6** to craft
- **R** — restart after death or victory

Deterministic seeded world, fixed 60 Hz timestep, original WebAudio synth
(wind and cracking ice), system fonts only.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR`
(default `/output`) and writes `dossier.json` via the kit's
`vendor/makefun-game.ts` helper.
