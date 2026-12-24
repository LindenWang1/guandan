# Project Guandan: The Partnership Card Game, Online and Against AI

A complete, bilingual (English / 简体中文) version of **Guandan (掼蛋)**, the four-player
partnership climbing game: play with friends in private online rooms, fill empty seats
with AI players, or practice against five levels of AI in the browser, one of them a
neural network that taught itself the game by self-play.

*Linden Wang · Fall 2026*

**Play Now (Practice vs. AI):** https://lindenwang1.github.io/guandan/

![The opening screen: a moon window with plum branches and lanterns, and the word Guandan standing behind a lacquer table](docs/screenshots/v4-opening.webp)

![A hand in progress: each seat has its own token, and the cards that cannot answer the play are dimmed](docs/screenshots/v4-table.webp)

## Results: The AI Ladder

Every AI level beats the one below it, and the self-play network (Neural) sits between
Hard and Expert. Win rates come from `ai/arena.mjs`: 1,000 hands
per pairing, and every deal is replayed with the teams swapped, so neither side gets
luckier cards.

| Matchup | Higher level wins | Net levels gained per hand |
| --- | --- | --- |
| Expert vs Neural | **68.5%** | +0.96 |
| Expert vs Hard | **70.9%** | +1.12 |
| Expert vs Medium | **88.1%** | +2.19 |
| Expert vs Beginner | **96.3%** | +2.68 |
| Neural vs Hard | 56.9% | +0.44 |
| Neural vs Medium | 79.3% | +1.57 |
| Neural vs Beginner | 90.5% | +2.28 |
| Hard vs Medium | 73.8% | +1.33 |
| Hard vs Beginner | 85.2% | +2.02 |
| Medium vs Beginner | 70.4% | +1.23 |

Reproduce any row exactly: `node ai/arena.mjs expert hard 500` (level names: `easy` = Beginner,
`normal` = Medium, `hard`, `expert`, `neural`).

## The Game

Two teams of two, partners sitting opposite. Each player gets 27 cards from two decks.
Lead any combination (single, pair, triple, full house, straight, tube, plate) and
the others must beat it with the same shape or a bomb. The first team to empty both
hands climbs levels, 2 → A, and a team wins the match by winning at Ace. The level card
of hearts is wild. The full rules are in the game under **How to Play**.

## What's in It

- **AI Practice.** You plus three AI players, entirely in the browser. Saves progress,
  pauses when the tab is hidden, and keeps statistics. Choose the AI pace (2 seconds a
  move by default), give your partner a different level from the opponents and, if you
  like, turn on Take Back to undo your last move.
- **Daily Deal.** One hand a day dealt from the date, so everyone gets the same cards
  against three Expert players, the way duplicate deals work in tournament play. Your
  first finish of the day counts, and Copy Result shares it. Your practice match waits
  while you play it.
- **Hand Review.** After a practice hand, see which of your turns decided it. Expert
  looks at each turn, and where it would have played something else, both choices are
  played out many times with the cards you couldn't place dealt at random. Every result
  comes with its margin of error, and a difference too small to trust is called too close.
- **Learn to Play.** A nine-lesson interactive tutorial with real cards: combinations,
  beating the table, runs, wild cards, bombs, tribute and levels, checked by the same
  rules engine the game uses. At the table, tap the name of a play to see what beats it,
  and Hint tells you why it suggests a move.
- **Online 2v2.** Private rooms with an 8-character code or invite link. The server
  checks every move, and each player only ever receives their own hand. Reloading reconnects to
  your seat, and if someone leaves, an AI plays on in their place. Spectator links, emotes, a turn timer and a running scoreboard are included.
- **AI Players in Online Rooms.** The host can put a Beginner, Medium, Hard or Expert AI
  in any open seat, so one to three people can still play a full table.
- **Five AI Levels.** Beginner often plays a random legal move. Medium balances its
  cards and protects its partner's lead. Hard also avoids breaking up useful
  combinations. Expert plans its whole hand, tracks every card played, and saves bombs.
  Neural, in AI Practice, is a neural network that learned by playing itself; it beats
  Hard and loses to Expert.
- **Your Hand, Your Way.** Sort by rank (either direction), suit, or bombs first; stack
  cards by rank (竖排理牌); or let Auto-Group (一键理牌) set aside bombs, straight flushes
  and runs. Find Bomb and Find Straight Flush pick them out one tap at a time.
- **Built for the Table.** English/Chinese toggle per player, tribute tags beside each
  seat, a card counter (记牌器) showing which ranks are still out, hints, keyboard
  shortcuts, sound cues, three table themes, a dealing animation, and place medals. The table and a full hand fit on one laptop screen.
  Reduced-motion settings are respected.

![Hand Review: every turn of a hand marked against Expert, with one turn laid out](docs/screenshots/v3.10-hand-review.png)

![Online lobby with AI players in open seats](docs/screenshots/v3-online-lobby-ai.png)

## Why It's Built This Way

- **One Rules Engine Everywhere.** `dist/engine.js` decides what is legal for the
  practice game, the online server and the AI alike, so they can never disagree.
- **The Server Is the Referee.** Online, the browser only sends "play these cards".
  `server/rooms.js` validates the move, versions every change, and rejects duplicates
  and stale actions. Each request returns only the asking player's own hand.
- **AI That Does Not Cheat.** Every AI sees only what a person would: its own hand,
  the card counts, and the cards already played. A test hides other hands and checks
  that every decision stays the same.
- **Expert Is Explainable.** It splits the hand into the fewest plays, uses played
  cards to find leads nobody can beat, saves bombs for when an opponent is close to
  finishing, and feeds a partner who is nearly out. Every tuning number is in
  `DEFAULT_WEIGHTS` in `dist/expert-ai.js`.
- **No Framework, No Build Step for the Site.** Plain HTML, CSS and JavaScript modules.
  esbuild is used only to bundle the Cloudflare Worker, the practice site and the single-file demo.

## Quick Start

Needs Node.js 24+ and pnpm 11.25.0 (`npm install -g pnpm@11.25.0`).

```bash
pnpm install --frozen-lockfile
pnpm start            # http://127.0.0.1:4174, with practice AND online rooms (local database)
pnpm test             # 179 tests: rules, AI, online rooms, AI seats, translations
pnpm arena            # Expert vs Hard AI match; or: node ai/arena.mjs expert medium 300
pnpm build:demo       # demo/site/ for GitHub Pages, and demo/guandan-demo.html, one file to open anywhere
```

To play online with friends on other devices, deploy to Cloudflare (free tier): see
[`docs/DEPLOY.md`](docs/DEPLOY.md).

## The Neural AI: Trained by Self-Play

Neural is a small network (517 → 256 → 128 → 64 → 1, about 174,000 weights) that scores
every legal move, passing included, and plays the highest score. It was trained with
Deep Monte Carlo, the method of DanZero (Lu et al., 2022), on about 1.2 million hands of
self-play: roughly 8 hours on a few CPU cores, against DanZero's 30 days on 160 CPUs and
a GPU. Training, evaluation and the full write-up are in
[LindenWang1/guandan-model](https://github.com/LindenWang1/guandan-model) (`REPORT.md`,
Section 6); the version here is that repository's `models/selfplay-phase6.json`.

- **It runs in the browser.** `dist/neural-ai.js` scores moves in plain JavaScript; the
  weights load the first time Neural is chosen, so other levels never download them.
  If they cannot load, Hard plays instead.
- **It sees what a person sees.** Its inputs are its own hand, the card counts, the
  cards already played, the level and the trick, the same information as every
  other level.
- **It follows the table's partner rule.** Like the other levels, it always lets a
  winning partner keep the trick, the rule it was trained with, and always plays a
  move that empties its hand. Earlier versions of the network bombed far more often
  than Expert, so expect a bomb-happy style.
- **It matches the trained network.** A test checks its scores against the training
  code's on a fixed position, and the move choices were also cross-checked on 3,560
  decisions in 40 full hands.

To swap in another network trained in that repository:
`node ai/build-network.mjs ../guandan-model/models/<file>.json`.

## Next: A Stronger AI

The arena is set up so any AI can be compared directly with the others: `playHand` and
`match` accept any function `(game, seat) => move`.

1. **Tune Expert's weights with self-play.** Search over `DEFAULT_WEIGHTS` (random
   search or CMA-ES) to maximize win rate against the current Expert.
2. **Train Neural longer, or against Expert.** It still loses to Expert by about one
   level per hand.

## Status

| Piece | State |
| --- | --- |
| Rules engine: all combinations, wild cards, bombs, tribute, levels to Ace | Done; tested |
| AI Practice with save/resume and statistics | Done |
| Online 2v2 rooms (Cloudflare Worker + D1), spectators, turn timer, scoreboard | Done; tested |
| AI players in online seats | Done; tested |
| Expert AI and Beginner / Medium / Hard / Expert tiers | Done; ladder measured |
| AI arena (`ai/arena.mjs`) | Done |
| GitHub Pages practice site, CI on every push | Done |
| One-screen table and tribute markers | Done; tested |
| Sort menu, Stack by Rank, Auto-Group, bomb finders | Done; tested |
| Take Back (optional, off by default) and AI pace in AI Practice | Done; tested |
| Interactive tutorial (English and Chinese) | Done; tested |
| Neural AI (self-play network) in AI Practice | Done; tested |
| Self-play weight tuning | Next |

## Layout

```
dist/              the website (edited directly, not generated, apart from dist/server/)
  engine.js          rules, legal moves, Beginner/Medium/Hard AI, game state
  expert-ai.js       Expert AI: hand planning, card tracking, DEFAULT_WEIGHTS
  neural-ai.js       Neural AI: runs the self-play network (features in neural-features.js)
  neural-weights.js  the network's weights, generated by ai/build-network.mjs
  app.js             table interface (practice and online)
  online.js          room connection, saved seat, retries
  i18n.js, rules.js  English/Chinese text and the How to Play guide
  ...                hand grouping, scoreboard, timer, emotes, sound, preferences
server/            online room API (rooms.js), Cloudflare Worker entry, local SQLite adapter
ai/arena.mjs       AI vs AI matches with mirrored deals
ai/build-network.mjs  writes dist/neural-weights.js from a trained network
db/, drizzle/      database schema and migrations
*.test.mjs         179 automated tests
docs/              deployment guide, file guide, earlier changelog, review notes, screenshots
.github/workflows/ ci.yml (tests) and pages.yml (practice site)
```

## References

- Lu, Zhao, Zhao, Zhou & Li (2022), *DanZero: Mastering GuanDan Game with Reinforcement Learning*, arXiv:2210.17087.
- Zhao, Lu, Zhao, Zhou & Li (2023), *DanZero+: Dominating the GuanDan Game through Reinforcement Learning*, arXiv:2312.02561.

## License

MIT (see `LICENSE`). The Bricolage Grotesque and Geist typefaces in `dist/fonts/` are
under the SIL Open Font License 1.1 (https://openfontlicense.org): Copyright 2022 The
Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) and
Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font).
