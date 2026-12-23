# Version 3.9: The Full-Screen Table and Hand Review

The table now fills the window, and a finished hand can show you which turns
decided it.

## The Table

- **A real table.** The boxes around the game are gone. You sit at a rendered
  lacquer table with a brass key-pattern rim, and the other players hold fans
  of cards that thin out as they play. Jade, Midnight and Plum each have
  their own felt.
- **Bigger cards.** The current play lies large in the middle of the felt,
  with the play it beat dimmed behind it.
- **Your hand on the front edge.** All 27 cards sit in one row on a computer
  and two on a phone, with every action in a single bar underneath.
- **One menu.** New Game, Room Details, Scoreboard, Hand History, How to
  Play, Settings, the turn timer and sound are together under Menu.
- **Every screen.** Phones and upright tablets get a taller table. A phone
  held sideways gets a compact layout that keeps your hand in view.

## Hand Review

- **Find the turns that decided a hand.** After a practice hand, choose
  Review This Hand. Expert looks at each of your turns, and where it would
  have played something else, both choices are played out many times.
- **Fair to you.** The cards you could not see are dealt at random in every
  replay, so a turn is judged on what you knew when you played it.
- **What you see.** Each turn is marked as the same as Expert, about even,
  better than Expert, or costly, with the difference in levels. The review
  opens on your costliest turn and shows your hand at that moment.

## For Developers

- New modules: `hand-review.js` (the replay and comparison),
  `hand-review-ui.js` (the dialog) and `table.css` (the table and every
  screen size). `style.css` is about a quarter of its former size.
- `engine.js` records whether each play led a trick, which the replay needs.
- `tools/render-table.py` renders the table pictures.
- The typefaces are served with the site, so Google Fonts is no longer
  contacted. The Worker, the local server and the single-file demo now handle
  images and fonts.
- `hand-review.test.mjs` adds 6 tests. 151 tests, all passing; ESLint
  (complexity at most 10) and the Prettier check pass.
