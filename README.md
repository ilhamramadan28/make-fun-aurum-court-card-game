# Aurum Court — The Gilded Card Duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/ilhamramadan28/make-fun-aurum-court-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/ilhamramadan28/make-fun-aurum-court-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original card duel in plain static files. Four suits — ▲ Ember,
● Tide, ◆ Thorn, ★ Star, told apart by colour and shape — fight over a
gilded table against three rivals, from Madame Vesper the Doorkeeper to
Queen Auriga herself.

- **The turning Tide**: each round crowns one suit in fixed order; its
  allies gain **+2 Power**. Plan a hand around next round's trump.
- **Combos**: two cards of one suit in a turn sing **Harmony** (+4 shield);
  three rising costs **Cascade** into a free draw.
- **Readable rival**: the opponent's next intent (lethal, hex, Starfall,
  Tide strike, Bulwark…) is telegraphed on the table all through your turn.
  Read it, counter it.
- **21 cards, 5 keywords**: Swift, Ward, Bulwark, Drain, Bloom — plus
  Spark, Frost Hex, Starfall, Verdant Mend and the 8/8 Aurum Dragon.
- **Keyboard + mouse**: `1–7` play a card, click a ready ally then a foe
  (or the rival's portrait), `Space` ends the turn, `Esc` deselects.
  Synthesised WebAudio sound, drifting gold embers, no network requests,
  no build step.

Serve `game/` with any static server and open `index.html`.
`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the hand-in (game, screenshots,
dossier.json) to `out/`. Screenshot scenes: `?shot=table|title|win|loss`.

Source layout: `game/src/card-data.js` (suits, pool, rivals),
`deck-builder.js` (seeded decks), `duel-rules.js` (Tide, combos, combat),
`opponent-ai.js` (intent + rival turns), `render-table.js` (the table),
`effects-sound.js` (embers, floats, synth), `demo-scenes.js` (screenshots),
`main.js` (input and turn flow).

[make.fun](https://make.fun/?ref=wa8qfxzr)
