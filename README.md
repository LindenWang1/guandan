# Guandan Site

The website for [Guandan](https://github.com/LindenWang1/guandan), the four-player partnership card game from Jiangsu, playable free in your browser at [lindenwang1.github.io/guandan](https://lindenwang1.github.io/guandan/). The site explains the game in English at `/` and Simplified Chinese at `/zh`, with four trick puzzles, a hand you can play against the real AI, a combinations explorer, a level-climbing demo, the AI ladder results, a live view inside the game's first neural network, screenshots of the full game and a short FAQ.

Two more pages sit beside it in both languages. `/endgames` has thirty face-up endgames with exactly one winning lead, and `/rules` is the whole rulebook on one printable page.

## Running it

You need Node 22.13 or newer and pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm lint       # ESLint, including a cyclomatic complexity limit of 10
pnpm test       # rules, puzzles, copy, fonts, openings, endgames, network and table tests
pnpm build      # production build, which also type-checks
```

## Deploying

The site is a standard Next.js app and deploys to Vercel with no extra settings. Set `NEXT_PUBLIC_SITE_URL` to the public address (for example `https://guandan.example.com`) so share links, the sitemap and language alternates use it. On Vercel the production domain is picked up automatically when the variable is unset.

The share images are drawn at build time from fonts kept in this repo. The Latin web fonts still come from Google Fonts during a build, so builds need network access.

Every push to `main` and every pull request runs the lint, the tests and a build through `.github/workflows/checks.yml`.

## Where things live

- `src/i18n/en.ts` and `src/i18n/zh.ts` hold every word of copy. Change text there, not in components.
- `src/app/fonts` holds Chinese fonts cut down to the characters the site uses. Run `node scripts/subset-fonts.mjs` after changing any Chinese text or anything in `src/i18n/share.json`; a test fails if a character is missing.
- `src/i18n/share.json` holds the words on the share images, and `src/app/share-art.jpg` is the picture behind them.
- `public/table` holds the lacquer table in three felt colors, copied from the game. `public/art` holds the cracked egg, modeled and rendered in Blender.
- `public/shots` holds screenshots of the game in each language.
- `src/app/globals.css` defines the color, type, radius and shadow tokens.
- `src/components/ui` holds the shared building blocks: `Button`, `Section`, `TextLink`, `ToggleButton` and `FeltSurface`.
- `src/components/sections` has one file per section of the page.
- `src/engine` is a copy of the game's rules and AI players, with type definitions beside it: Neural in the `refined-*.js` files, and in the `neural-*.js` files the first Neural AI, which the game no longer uses and the network section takes apart. Refresh it with `node scripts/sync-engine.mjs ../guandan-repo` and leave the JavaScript files unedited. When the game repo sits beside this one, a test checks that the two still match.
- `src/lib/openings.json` holds the mid-hand positions you can take over, found by `scripts/find-openings.mjs`.
- `src/lib/endgames.json` holds the thirty endgames. `node scripts/find-endgames.mjs <seed> <seconds>` searches for more, and `src/lib/endgameSolver.ts` plays them perfectly. A test solves every one and checks that its difficulty label is true.
- `src/lib` has the card rules used by the puzzle and explorer, the AI ladder figures (`ladder.ts`, from `ai/arena.mjs` in the game repo) and Chinese phrase splitting.

## License

MIT, like the game.
