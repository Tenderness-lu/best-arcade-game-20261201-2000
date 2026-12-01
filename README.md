# Mothlight — Night Garden Harvest

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Tenderness-lu/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Tenderness-lu/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

You are a star-moth in a night garden. Pollen orbs drift down through the dark — catch them, but catch the **same colour in a row**: every consecutive catch of one colour raises your combo multiplier, up to x8. A different colour resets it. Ember orbs are worth 50 points, but they fall fast and always beside thorn-spores. Thorns cost a life (and your combo). Once a wave, a golden **moonbloom** opens somewhere in the garden: fly through it to clear every thorn on screen and gain a life. Waves last 25 seconds and keep getting faster and thicker.

## Run it

```sh
python3 -m http.server --directory game 8000
```

Then open http://localhost:8000 in a desktop browser. No network needed — everything is local, sounds are synthesised with WebAudio.

## Controls

- **WASD / arrow keys** — steer the moth
- **Hold the mouse button** — fly toward the pointer (click also starts / restarts)
- **P / Esc** — pause · **M** — mute · **Space / Enter** — start

## The screen

Score at the top centre, lives (hearts) top left, wave number top right, combo meter under the score. Game over shows your final score, best score, pollen caught, best chain and embers collected.

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning and colours
- `game/src/random.js` — seeded RNG
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/input.js` — keyboard + mouse
- `game/src/world.js` — rules: moth, orbs, thorns, waves, combo
- `game/src/render.js` — the night garden, the moth, HUD and panels
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|wave|end&seed=N`)
- `game/src/main.js` — boot and the game loop

---

<sub>Entered on [make.fun](https://make.fun/?ref=1faehxbc&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
