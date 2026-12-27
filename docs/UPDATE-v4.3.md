# Version 4.3: A Stronger Neural AI

Neural is now the strongest level. It plays Expert's way, with numbers tuned by
self-play and a small network that adjusts each choice. It was made in
[LindenWang1/guandan-model](https://github.com/LindenWang1/guandan-model), where
it won 842 of 1,000 matches against DanZero, a published Guandan AI.

## On the Ladder

In the arena, 1,000 hands per pairing at level 2, without tribute, with every
deal replayed with the teams swapped:

| Neural against | Wins | Net levels per hand |
| --- | --- | --- |
| Expert | 75.7% | +1.50 |
| The Neural of version 4.2 | 86.4% | +2.15 |
| Hard | 85.5% | +2.10 |
| Medium | 98.6% | +2.83 |
| Beginner | 99.6% | +2.94 |

## What You Will Notice

- **Neural is much harder to beat,** and a much stronger partner. If you already
  play against Neural, the new one takes over on its next turn.
- **Your partner may play over you.** The other levels always let a winning
  partner keep the trick. Neural sometimes takes it to get the lead.
- **Tribute returns are planned.** After a tribute, Neural hands back the card
  its plan can best spare. The other practice levels still return their lowest.
- **It loads faster the first time.** Its numbers are 50 KB instead of 927 KB.
- The old network's file is cleared from the copy kept for offline play.
- If the new numbers cannot load, Expert plays instead of Hard. With Neural as your
  practice level, an online room's AI picker now starts at Expert.

Every other level, the Daily Deal, Hint and Hand Review play as before.

## Under the Hood

- The original runs as compiled code. The game has the same player in plain
  JavaScript, so it works in any browser the game does and under the online
  server's security rules. The two chose the same cards in 1.9 million decisions
  over 24,000 hands, and a test replays 37 hands of the original.
- `Game.deal()` takes an optional `chooseReturn`, which decides the cards AI
  players return in practice. Without it they return their lowest, as before.
- The first Neural AI stays in the repository for the arena (`selfplay`) and the
  website. The game no longer loads it.
