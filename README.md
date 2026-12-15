# the-twin-harbors

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Reyzz95/the-twin-harbors/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Reyzz95/the-twin-harbors/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**The Twin Harbors** is a spot-the-difference game in three hand-painted
scenes — dawn at a fish-market harbor, dusk at an alpine observatory village,
and a moonlit botanical glasshouse. Every picture is drawn twice from the
same procedural canvas code, with twelve hand-authored differences hiding in
the twin: a repainted boat, a vanished barrel, a clock telling a new time, a
frog that hopped off its lily pad. Click a difference on either picture and a
numbered gold ring marks it on both sides while the big counter ticks down.

Features:

- 3 detailed scenes × 12 differences, all code-drawn, zero image assets
- Click either panel to mark; found rings, checklist and remaining counter
- Relaxed and Timed (5:00) difficulties, mistake time penalties, score
- Limited hints that pulse a ring around an unfound difference
- A magnifier lens (M) that zooms the picture under your cursor
- Full keyboard play: arrows move the ring, Tab switches picture, Enter marks
- Stars, best times and campaign progress saved in localStorage
- Synthesized WebAudio ambience, chimes and win arpeggio — no samples
- Pause, help overlay, win/lose screens, next-scene flow
- Fully offline static files; no network requests, no libraries

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or hand the entry in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=4jw1320n&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
