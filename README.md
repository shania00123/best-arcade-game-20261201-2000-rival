# Void Harvest — Arena Arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/shania00123/best-arcade-game-20261201-2000-rival/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/shania00123/best-arcade-game-20261201-2000-rival/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Void Harvest is an original twin-stick arena arcade game that runs in a desktop browser from static files, with no network request. Pilot the harvester ship through ten waves of void creatures, dash through danger, collect the gems they drop, and draft one of three upgrades after every wave you clear.

Ten waves, six creature kinds, three lives:

- **Chasers** — relentless triangles that hunt your ship.
- **Darts** — fast zig-zag hunters that punish standing still.
- **Spitters** — ranged creatures that keep their distance and shoot.
- **Splitters** — diamond shells that burst into two fast chasers when killed, so a close kill trades one threat for two.
- **Tanks** — slow spiked hexagons with deep hulls.
- **Void Leviathans** — radial-burst bosses guarding waves 5 and 10, with a boss health bar.

You fly with three lives counted in the corner: lose your hull and you respawn at centre with brief invulnerability; lose the last life and the run ends.

Every wave is a build decision: clear it and draft Heavy Bolts, a Rapid Cycler, a Twin Cannon, Lance Rounds that pierce, Ion Thrusters, a Reinforced Hull, a Phase Coil for faster dashes, or a Gem Magnet — then face a harder wave with the ship you chose. Kills chain a combo that decays in three seconds and resets when you are hit, gems magnetise to your ship, and the dash grants brief invulnerability, so positioning and timing decide the run. A persistent best score, screen shake, particles, floating score text and procedural WebAudio effects complete the cabinet.

How to play: **WASD or arrow keys** move, **mouse** aims, **hold mouse or Space** fires, **Shift** dashes, **1–3 or click** picks an upgrade, **P** pause, **R** restart, **M** mute.

The game is original, written for this bounty in plain JavaScript and canvas — no libraries, no downloaded assets, no network calls. Screenshots in `screenshots/` are real renders of the game's own code, staged by `game/src/shots.js` (`?shot=cover|draft|action|end&seed=20261201`) and rasterised by `tools/record-shots.mjs` + `tools/render-shots.py`.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
