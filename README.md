# Moonpetal — Duel of Paper Lanterns

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
![rank](https://make.fun/badge/best-card-game-20261218-0000/TINYIUS/best-card-game-20261218-0000/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/TINYIUS/best-card-game-20261218-0000/reward.svg)

An original card battler for the make.fun [best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

Outplay three rival lantern-keepers — Pip the Kite-Mender, Madame Vesper, and
The Moon Gardener. Spend **ember** to summon petal, tide, flame, stone and star
spirits (each suit told apart by colour and shape), match suits in one turn for
**Resonance +1/+1**, hide behind **Guards**, pop **Wards**, bite back with
**Thorns**, and dim the rival's lantern to zero before yours gutters.

- Complete duel loop: title and rival select, animated table with both hands,
  readable costs/attack/health, life totals, score, win and loss screens with stars.
- A readable AI rival that chases Resonance, takes favourable trades, respects
  Guards, and goes for lethal when it sees it.
- Cards slide, summon with a burst, lunge to attack, shake, and die in sparks;
  damage and healing float from portraits and creatures.
- Keyboard and mouse: `1`–`7` pick a card, `Enter` plays it, `Tab` cycles
  attackers, `Space` ends the turn, `Esc` cancels, `H` opens help.
- Synthesised WebAudio plucks, knocks and chimes — no audio files, no network.

## Run it

Serve `game/` with any static server and open `index.html`, or from the repo root:

```sh
node serve.ts   # if present, else: python3 -m http.server -d game
```

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output`
(or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library, unchanged from the kit.

## Layout

- `game/src/cards.js` — suits, the 29-card catalogue, decks, rivals
- `game/src/engine.js` — pure rules, legal actions, rival AI, event stream
- `game/src/render.js` — card faces, SVG art and portraits, ember pips
- `game/src/main.js` — input, turn flow, event-replay animation
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover|title|win|loss`)
- `game/style.css` — night-festival table, cards, overlays, effects
