# Version 3.7: A Livelier Table

## The Deal, Plays and Your Hand in Motion

- **Dealing from the table.** A new hand now starts with a small deck in the
  middle of the felt. Card backs stream out to Jade, Lotus and River, whose
  counts tick up from 0 to 27, while your own cards fly from the deck into
  your hand in a shuffled order. The deal takes about 1.4 seconds, and the AI
  waits for it to finish before its first move. It only plays for a hand you
  watch being dealt: reloading the page, joining a room mid-hand or resuming
  a saved game shows the table as it is.
- **Plays arrive from where they came from.** Your cards leave from their own
  places in your hand, and the rest of the hand closes up behind them. Other
  players' cards fly in from their seats.
- **Bombs land harder.** A bomb's cards overshoot slightly as they land, and
  a gold ring spreads out beneath them.
- **The hand glides.** Changing the sort, stacking by rank or playing cards
  slides each card to its new place instead of jumping.
- **The last play of a hand stays on the table.** The play that ends a hand
  used to be replaced by the results at once, so nobody saw it. It now lands
  face up with who won underneath, and See Results moves on to the levels and
  the Deal Next Hand button.
- **Reduced motion.** With the system's reduced-motion setting on, none of
  this runs: cards appear in place and counts show their final value.

## Picking Cards

- **Drag to select.** Press on a card and sweep sideways across its
  neighbours to select several at once. Starting on a selected card deselects
  instead. Undo puts back the whole sweep in one step. On touch screens a
  sideways drag selects and a vertical drag still scrolls the page. The tip
  above the hand now mentions it, in English and Chinese.

## Cards

- **Card stock.** Cards have a warmer paper face, a fine inner frame line and
  a softer, deeper shadow.
- **Court cards.** J, Q and K carry a framed emblem: a sword, a lotus (the
  flower already drawn on the felt) and a crown. In the overlapped hand,
  where only a strip of each card shows, the emblem sits where other cards
  show their suit, without its frame.
- **Jokers.** Jokers show a jester's mask. The big joker has a filled star
  and the small joker an open one, so they no longer differ by colour alone.
- **Wild cards.** The level card of hearts is tinted gold everywhere, not
  only in Stack by Rank, and keeps its W tag.
- **Hover.** Cards lift on hover only with a mouse, so a tap on a phone no
  longer leaves a card stuck halfway up.

## Emotes

- **Fixed: the emote wheel overlapped itself.** Two sets of positioning rules
  fought each other, so Surprised landed in the middle of the wheel and
  Confused sat on top of Oops. The wheel now places its emotes evenly around
  the ring, however many there are.
- **Fixed: the wheel could open off-screen.** When the Emotes button sat near
  the left edge (narrower laptop windows), half the wheel was cut off. It now
  slides inward to stay in view and still grows out of the button.
- **Icons instead of emoji.** Each emote is a Phosphor face or gesture,
  coloured by mood: gold for Happy and Nice Play, green for Thanks and Good
  Luck, amber for Surprised, Confused and Oops, coral for Angry. The emote
  names, their Chinese labels and what online rooms send are unchanged.
- **Bubbles beside the seat.** Emote bubbles now appear beside your seat and
  the side seats rather than above them, so your own emote no longer covers
  the combination on the table.
- **AI players react in practice.** Now and then a partner cheers a bomb or a
  player going out, an opponent who was bombed looks surprised, a partner
  bombed by their own teammate looks puzzled, and your partner may wish you
  luck as a hand is dealt. A reaction still waiting when the hand changes, or
  whose play is taken back, is dropped.

## Smaller Fixes

- **Played cards are redrawn only when the trick changes.** Before, every
  refresh rewrote the cards on the table, which would cut a new play's
  animation short in online rooms.
- **Emotes label on phones.** The Emotes button keeps its visible label on
  narrow screens, so it always has a name for screen readers.

## For Developers

- New modules: `table-motion.js` (the deal, plays flying in, the bomb impact
  and the hand glide), `card-swipe.js` (drag to select), `table-reactions.js`
  (when practice AI players emote), `card-art.js` (court and joker artwork)
  and `emote-icons.js` (the emote faces). Artwork is inlined Phosphor (MIT).
- Animations use the individual `translate`, `rotate` and `scale` properties,
  so they never fight the `transform` a selected or hovered card already
  has. Their easing curves come from the `--ease-out` and `--ease-settle`
  tokens in `style.css`, shared with the CSS animations.
- `table-reactions.test.mjs` adds 5 tests. 129 tests, all passing; ESLint
  (complexity at most 10) and the Prettier check pass.
