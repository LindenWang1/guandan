# Version 3.8: Daily Deal, Card Counter and Partner Difficulty

Three features that players of the big Guandan apps ask for, built in and
free.

## Daily Deal

- **One hand a day, the same for everyone.** Today's Deal on the welcome
  table deals a hand from the date. Every player gets the same cards, the
  same seats and the same opening lead, against three Expert players. It is
  the idea behind duplicate deals in tournament Guandan: everyone plays
  identical cards, so how you finish says something about how you played.
- **Your first finish counts.** The result shows where you and your partner
  finished and how many levels the winning team climbed. Only your first
  finish of the day is kept. Play the deal again and the table reminds you
  of the result that counts.
- **Share it.** Copy Result puts a one-line summary on the clipboard, with
  both places, the level swing and a link to the game. If the browser
  refuses the clipboard, the line appears in a box to copy by hand.
- **A fair deal.** Take Back is off during the Daily Deal, and your AI
  difficulty settings don't apply: all three AI players are Expert. Back to
  Practice returns to the welcome table without touching your practice
  statistics. A Daily Deal left half-played resumes like any practice game.

## Card Counter

- **Still Out (记牌器).** The top of Played Cards now shows how many of each
  rank you haven't seen yet this hand: not in your hand, not handed over by
  you in tribute and not played. Ranks run in playing strength, so the level
  rank sits just below the jokers and is outlined in gold. Ranks that are
  all accounted for fade out, and a line underneath counts the wild hearts
  still out.
- **Screen readers** hear each rank's full name and count, such as "Small
  Joker: 2 left", in English or Chinese.

## Partner Difficulty

- **Set your partner on their own.** Settings has a new Partner Difficulty
  choice, from Same as Opponents (the default) through Beginner to Neural.
  Pick a stronger partner while you learn, or give yourself tougher
  opponents. The Neural AI loads if either setting uses it.

## For Developers

- New modules: `card-counter.js` (the unseen-card count and its markup) and
  `daily-deal.js` (the date key, a seeded generator, the outcome, the share
  line and the record of first finishes).
- `Game` has a `daily` field, the date of a Daily Deal or null. Saved games
  keep it only if it is a real date key.
- `practiceLevel` in `preferences.js` decides each practice seat's level.
- `card-counter.test.mjs` adds 6 tests, `daily-deal.test.mjs` adds 9 and
  `practice-options.test.mjs` adds 1. 145 tests, all passing; ESLint
  (complexity at most 10) and the Prettier check pass.
