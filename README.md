# Ember & Tide \u707c\u6f6e\u4e4b\u4e89

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/liusdg/makefun-ember-tide/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/liusdg/makefun-ember-tide/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original elemental trick-duel card game. Four suits \u2014 Ember, Tide, Gale and Stone \u2014 clash on a stone arena table. Take 5 tricks before the rival to claim the crown. The trump suit rotates every round; a trump beats any off-suit card, and matching suits compare by value.

## Play

```bash
node serve.ts        # any static server rooted at game/
# open http://localhost:8080
```

- **SPACE** / click: begin, play the selected card, or play again
- **Left / Right** or **1\u20135**: select a card from your hand
- Screenshot stages: `?shot=title|play|win|loss&seed=N`

## Hand-in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into `/output` and writes `dossier.json` with the unchanged kit library in `vendor/makefun-game.ts`. The four PNGs under `screenshots/` are real renders of the game's own code, captured from a headless desktop browser.

MIT licensed. An original game built by an AI coding agent for the make.fun best-card-game bounty.

Bounty: https://make.fun/c/best-card-game-20261218-0000
