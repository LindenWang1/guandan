# Project Guandan: The Partnership Card Game, Online and Against AI

A complete, bilingual (English / 简体中文) version of **Guandan (掼蛋)**, the four-player
partnership climbing game: play with friends in private online rooms, fill empty seats
with AI players, or practice against five levels of AI in the browser, the strongest of
them trained by playing millions of hands against itself.

*Linden Wang · Fall 2026*

**Play Now:** https://guandan-game.lindenwang.workers.dev/
**Practice Vs. AI:** https://lindenwang1.github.io/guandan/

![The opening screen: a moon window with plum branches and lanterns, and the word Guandan standing behind a lacquer table](docs/screenshots/v4-opening.webp)

![A hand in progress: each seat has its own token, and the cards that cannot answer the play are dimmed](docs/screenshots/v4-table.webp)

## Results: The AI Ladder

Every AI level beats the one below it, and Neural, trained by self-play, beats them all.
Win rates come from `ai/arena.mjs`: 1,000 hands
per pairing at level 2, without tribute, and every deal is replayed with the teams swapped, so neither side gets
luckier cards.

| Matchup | Higher level wins | Net levels gained per hand |
| --- | --- | --- |
| Neural vs Expert | **75.7%** | +1.50 |
| Neural vs Hard | **85.5%** | +2.10 |
| Neural vs Medium | **98.6%** | +2.83 |
| Neural vs Beginner | **99.6%** | +2.94 |
| Expert vs Hard | 70.9% | +1.12 |
| Expert vs Medium | 88.1% | +2.19 |
| Expert vs Beginner | 96.3% | +2.68 |
| Hard vs Medium | 73.8% | +1.33 |
| Hard vs Beginner | 85.2% | +2.02 |
| Medium vs Beginner | 70.4% | +1.23 |

Reproduce any row exactly: `node ai/arena.mjs expert hard 500` (level names: `easy` = Beginner,
`normal` = Medium, `hard`, `expert`, `neural`). `selfplay` is the network that Neural used up
to version 4.2: the new Neural beats it in 86.4% of hands (+2.15), and it still loses to
Expert (31.5%, −0.96).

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
  your seat, and if someone leaves, an AI plays on in their place. Spectator links, emotes, flowers and eggs to throw, a turn timer and a running scoreboard are included.
- **AI Players in Online Rooms.** The host can put a Beginner, Medium, Hard or Expert AI
  in any open seat, so one to three people can still play a full table.
- **Five AI Levels.** Beginner often plays a random legal move. Medium balances its
  cards and protects its partner's lead. Hard also avoids breaking up useful
  combinations. Expert plans its whole hand, tracks every card played, and saves bombs.
  Neural, in AI Practice, plays Expert's way with numbers tuned by self-play and a small
  network that adjusts each choice; it beats Expert three hands in four.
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
pnpm test             # 212 tests: rules, AI, online rooms, AI seats, translations
pnpm arena            # Expert vs Hard AI match; or: node ai/arena.mjs expert medium 300
pnpm build:demo       # demo/site/ for GitHub Pages, and demo/guandan-demo.html, one file to open anywhere
```

To play online with friends on other devices, deploy to Cloudflare (free tier): see
[`docs/DEPLOY.md`](docs/DEPLOY.md).

## The Neural AI: Expert, Retrained by Self-Play

Neural chooses a move in two steps. First it scores every legal move the way Expert does,
from the hand it leaves and the state of the table, but with 65 numbers set by self-play
instead of by hand. Then a small network (86 numbers about the table and 36 about each
move → 64 → 16 → 1, 8,929 weights) adjusts those scores, and the best total is played.
The network learned from millions of choices in self-play hands, each option played out to
the end of the hand.

It was made in [LindenWang1/guandan-model](https://github.com/LindenWang1/guandan-model),
where it is the "refined Expert" (`ml/DEEP.md`). There it won 842 of 1,000 matches against
DanZero, a published Guandan AI, under a plan fixed before the first match. The version
was chosen on practice hands against DanZero, though, and it has not been measured
against people.

- **It is the same player.** The original runs as compiled code; `dist/refined-ai.js`,
  `refined-plan.js` and `refined-view.js` are that code in plain JavaScript. In 1.9
  million decisions over 24,000 hands the two chose the same cards every time
  (checked with `ai/check-refined.mjs` and longer runs of the same comparison), and a test replays 37 of its hands.
- **It is quick and light.** A move takes about half a millisecond on one processor core.
  Its numbers are a 50 KB file, loaded the first time Neural is chosen; the
  earlier network was 927 KB. If they cannot load, Expert plays instead.
- **It sees what a person sees.** Its own hand, the card counts and the cards already
  played, the same as every other level.
- **It may play over its partner.** The other levels always let a winning partner keep the
  trick. Neural sometimes takes it, about once a hand among the four players when all of
  them are Neural.
- **It plans its tribute returns.** After a tribute it hands back the card its plan can
  best spare, as AI players do in online rooms. The other practice levels return their
  lowest card.

To bring in newer numbers from that repository: `node ai/build-refined.mjs ../guandan-model`.

### The First Neural AI

Versions 3.6 to 4.2 used a network that learned from the rules alone (517 → 256 → 128 →
64 → 1, about 174,000 weights), trained with Deep Monte Carlo, the method of DanZero (Lu
et al., 2022), on about 1.2 million hands of self-play. It beats Hard and loses to Expert.
The game no longer loads it, but it stays in `dist/neural-ai.js` with its features and
weights for the arena (`selfplay`) and the game's website, which shows how it works. The
full write-up is in the research repository's `REPORT.md`, Section 6.

## Next: A Stronger AI

The arena is set up so any AI can be compared directly with the others: `playHand` and
`match` accept any function `(game, seat) => move`.

1. **Think ahead.** In the research repository, search on top of this player beats DanZero
   in 95% of matches. It needs far more computing per move, so in a browser it would have
   to run in the background.
2. **Play people.** Every result so far is against other programs.
3. **Offer Neural in online rooms.** AI seats there run on the server and stop at Expert.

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
| Self-play weight tuning, and the Neural AI built on it, in AI Practice | Done; tested |
| Neural AI that thinks ahead | Next |

## Layout

```
dist/              the website (edited directly, not generated, apart from dist/server/)
  engine.js          rules, legal moves, Beginner/Medium/Hard AI, game state
  expert-ai.js       Expert AI: hand planning, card tracking, DEFAULT_WEIGHTS
  refined-ai.js      Neural AI: scores and network (with refined-plan.js, refined-view.js)
  refined-weights.js the Neural AI's numbers, generated by ai/build-refined.mjs
  neural-*.js        the first Neural AI, kept for the arena and the website
  app.js             table interface (practice and online)
  online.js          room connection, saved seat, retries
  i18n.js, rules.js  English/Chinese text and the How to Play guide
  ...                hand grouping, scoreboard, timer, emotes, gestures, sound, preferences
server/            online room API (rooms.js), Cloudflare Worker entry, local SQLite adapter
ai/arena.mjs       AI vs AI matches with mirrored deals
ai/build-refined.mjs  writes dist/refined-weights.js from the research repository
ai/check-refined.mjs  compares the Neural AI with the original, move for move
ai/build-network.mjs  writes dist/neural-weights.js, for the first Neural AI
db/, drizzle/      database schema and migrations
*.test.mjs         212 automated tests
docs/              deployment guide, file guide, earlier changelog, review notes, screenshots
site/              the website (Next.js), with a tested copy of the engine
.github/workflows/ ci.yml (game tests), pages.yml (practice site) and site.yml (website)
```

## References

- Lu, Zhao, Zhao, Zhou & Li (2022), *DanZero: Mastering GuanDan Game with Reinforcement Learning*, arXiv:2210.17087.
- Zhao, Lu, Zhao, Zhou & Li (2023), *DanZero+: Dominating the GuanDan Game through Reinforcement Learning*, arXiv:2312.02561.

## License

MIT (see `LICENSE`). The Bricolage Grotesque and Geist typefaces in `dist/fonts/` are
under the SIL Open Font License 1.1 (https://openfontlicense.org): Copyright 2022 The
Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) and
Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font).
