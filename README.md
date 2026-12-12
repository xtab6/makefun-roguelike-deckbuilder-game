# makefun-roguelike-deckbuilder-game

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xtab6/makefun-roguelike-deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xtab6/makefun-roguelike-deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Glimmerdeep — a deep-sea roguelike deckbuilder. You are Marin, a lantern diver descending eight rooms through the trench to the Sunken Throne. Every turn you get 3 energy and a hand of 5 cards: harpoon the Gloom Angler, wrap yourself in kelp, flash your lantern to leave a Mawfish vulnerable, then read its intent — the number above its head is the hit coming next turn — and decide whether to block or swing. Win a room, pick one of three new cards; rest at a thermal vent to heal or sharpen a card; beat the Sunken King or the trench keeps you.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Or open `game/index.html` directly — the game is static files and needs no server or network.

## Controls

- Mouse — click a card, then click an enemy to play it on them; click a glowing room on the map; click End Turn
- Keys 1-7 — play a card from your hand
- E — end turn · Esc — cancel a selected card · M — mute · R — restart a run

## How it is built

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`
- `game/index.html` — the playable game, static files only
- `game/src/random.js` — seeded RNG (mulberry32) so staged screenshots are deterministic
- `game/src/cards.js` — the 16-card pool, starter deck, upgrades
- `game/src/enemies.js` — five trench creatures, their intents and encounters
- `game/src/runmap.js` — the 8-row branching room map
- `game/src/combat.js` — turn-based combat: energy, draw/discard, intents, Weak / Vulnerable / Strength
- `game/src/render.js` — canvas drawing: diver, creatures, cards, HUD, map
- `game/src/audio.js` — synthesised cues (WebAudio, no files)
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=combat|map|reward|boss`)
- `game/src/main.js` — screens, the run lifecycle, the game loop
- `screenshots/` — four real renders of the game's own code

---

<sub>Entered on [make.fun](https://make.fun/?ref=1mhjsanj&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
