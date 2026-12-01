# Version 3.5.1: Final Polish

## Repository Rename

- The repository is now `LindenWang1/guandan` (lowercase). The README's
  **Play Now** link points to the new GitHub Pages address,
  https://lindenwang1.github.io/guandan/ , and `package.json` is named
  `guandan` to match. Nothing else in the code depends on the repository name.

## Fixes

- **Finishing Order in Chinese.** The line under a finished hand
  ("1. River · 2. Lotus · 3. You · 4. Jade") stayed in English. It now reads
  头游 River · 二游 Lotus · 三游 你 · 末游 Jade. Covered by a new check in
  `i18n.test.mjs`.
- **Turn Timer Label on Phones.** On narrow screens the button showed only
  "Off", without saying what it controlled. It now keeps its *Turn Timer*
  label.
- **Tribute Tags on Narrow Screens.** Below 850 px wide, the tags beside the
  left and right seats covered the played cards and the trick text. They now
  sit above those seats, and on phones they move inside the seat as its last
  row. On phones a tag is also written compactly, +5♣ −2♣ for "Got 5♣
  Returned 2♣", so it no longer runs off the screen (screen readers still
  hear the words). Laptop and desktop tables are unchanged.
- **Early Taps Are Not Lost.** A button tapped in the moment before the game
  finished loading (Settings, Deal a Practice Hand, ...) did nothing. The
  page now remembers that tap and presses the button once the game is ready.
- **Chinese Seat Labels on Phones.** A seat label such as 正在出牌 could be
  squeezed into a column of single characters. Chinese labels now stay on one
  line; English ones still wrap between words.
- **Room Code Placeholder.** The wide letter spacing meant for room codes no
  longer stretches the placeholder text (most visible in Chinese).

## Small Additions

- **Keyboard Shortcuts in How to Play.** Enter, H, P and Esc, plus arrow keys
  between cards, were already supported but never mentioned in the game. How
  to Play now lists them, in English and Chinese.

## Housekeeping

- Removed unused imports in `dist/app.js` and two test files, and fixed a
  run-on sentence in `docs/FILES.md`.
- Still 110 tests, all passing.
