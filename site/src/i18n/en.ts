import { BIG_JOKER, type Card, isWild, rankLabel, SMALL_JOKER, type Suit } from "@/lib/cards";
import type { Combo } from "@/lib/combos";
import type { SeatId } from "@/lib/finish";
import { PLAY_URL } from "@/lib/ladder";

const SUIT_NAMES: Record<Suit, string> = { spades: "spades", hearts: "hearts", clubs: "clubs", diamonds: "diamonds", joker: "joker" };

const JOKER_NAMES: Record<number, string> = { [SMALL_JOKER]: "Small Joker", [BIG_JOKER]: "Big Joker" };

const rankName = (rank: number) => JOKER_NAMES[rank] ?? rankLabel(rank);
const SPOKEN_RANKS: Record<number, string> = { 11: "Jack", 12: "Queen", 13: "King", 14: "Ace" };
const spokenRank = (rank: number) => SPOKEN_RANKS[rank] ?? rankLabel(rank);
const plural = (rank: number) => `${rankName(rank)}s`;

function cardName(card: Card, level?: number) {
  if (card.suit === "joker") return rankName(card.rank);
  const name = `${spokenRank(card.rank)} of ${SUIT_NAMES[card.suit]}`;
  return level !== undefined && isWild(card, level) ? `${name}, wild` : name;
}

const COMBO_NAMES: Record<Combo["kind"], (combo: Combo) => string> = {
  single: (combo) => `Single ${rankName(combo.rank ?? 0)}`,
  pair: (combo) => `Pair of ${plural(combo.rank ?? 0)}`,
  triple: (combo) => `Three ${plural(combo.rank ?? 0)}`,
  fullHouse: (combo) => `Full house, three ${plural(combo.rank ?? 0)}`,
  straight: (combo) => `Straight ${rankLabel(combo.low ?? 0)} to ${rankLabel(combo.high ?? 0)}`,
  tube: (combo) => `Tube ${rankLabel(combo.low ?? 0)} to ${rankLabel(combo.high ?? 0)}`,
  plate: (combo) => `Plate ${rankLabel(combo.low ?? 0)} to ${rankLabel(combo.high ?? 0)}`,
  bomb: (combo) => `${combo.size}-card bomb of ${plural(combo.rank ?? 0)}`,
  straightFlush: (combo) => `Straight flush to ${rankLabel(combo.high ?? 0)}`,
  jokerBomb: () => "Four-joker bomb",
};

/** A combination as it reads mid-sentence: "a pair of 8s", "three Ks", "an 8-card bomb of 5s". */
function comboPhrase(combo: Combo) {
  const name = COMBO_NAMES[combo.kind](combo);
  const phrase = name[0].toLowerCase() + name.slice(1);
  if (combo.kind === "triple") return phrase;
  return `${phrase.startsWith("8") ? "an" : "a"} ${phrase}`;
}

const PLAYER_NAMES: Record<SeatId, string> = { you: "You", right: "River", partner: "Jade", left: "Lotus" };
const signedLevels = (levels: number) => `${levels < 0 ? "−" : "+"}${Math.abs(levels).toFixed(2)}`;

const SEAT_NAMES: Record<SeatId, string> = { you: "You", right: "Right", partner: "Partner", left: "Left" };
const SEAT_OBJECTS: Record<SeatId, string> = { you: "you", right: "Right", partner: "your partner", left: "Left" };
const SEAT_POSSESSIVES: Record<SeatId, string> = { you: "your", right: "Right’s", partner: "your partner’s", left: "Left’s" };
const LEVEL_WORDS: Record<number, string> = { 1: "one level", 2: "two levels", 3: "three levels" };

export const en = {
  locale: "en",
  meta: {
    title: "Guandan: the partnership card game, free in your browser",
    description:
      "Play Guandan (掼蛋) in your browser against five levels of AI, the strongest of them tuned by playing against itself, or host private rooms for your friends.",
  },
  switchLanguage: { label: "中文", lang: "zh-Hans", locale: "zh" },
  playUrl: PLAY_URL,
  header: {
    skip: "Skip to content",
    brand: "Guandan",
    sectionsLabel: "Sections",
    nav: [
      { to: "#try", label: "Learn" },
      { to: "#hand", label: "Play a hand" },
      { to: "/endgames", label: "Endgames" },
      { to: "/rules", label: "Rules" },
      { to: "#ai", label: "The AI" },
      { to: "#together", label: "Play together" },
    ],
    pages: [
      { to: "/", label: "Home" },
      { to: "/endgames", label: "Endgames" },
      { to: "/rules", label: "Rules" },
    ],
    footerLabel: "Pages",
    playHand: "Play a hand",
    source: "Source code on GitHub",
    openMenu: "Open sections menu",
    closeMenu: "Close sections menu",
  },
  playMenu: {
    trigger: "Play now",
    label: "More ways to play",
    practice: { label: "Practice against the AI", detail: "Five levels, from Beginner to Neural" },
    room: { label: "Host private rooms", detail: "Run your own free server, then share a code" },
    source: { label: "Read the source", detail: "Rules, AI and server on GitHub" },
  },
  rules: {
    trigger: "How to play",
    title: "How to play",
    close: "Close how to play",
    intro: "These are the rules you need for a first game, and you’ll pick up the finer points by playing.",
    shortcutBefore: "Press",
    shortcutAfter: "anywhere to open this again.",
    items: [
      {
        title: "The table",
        body: "Four players in two teams, with partners sitting opposite. Play runs counterclockwise, and each player gets 27 cards from two shuffled decks.",
      },
      {
        title: "Your turn",
        body: "Beat the cards on the table with the same shape, only higher, play a bomb, or pass. Once everyone else passes, the table clears and the last player to play leads again. If that player has run out of cards, their partner leads.",
      },
      {
        title: "Levels and wild cards",
        body: "Each team climbs from 2 to Ace, and a hand is played at the level of the team that won the last one. That level’s rank sits above the Ace, and both of its hearts are wild: they can stand in for any card except a joker.",
      },
      {
        title: "Climbing",
        body: "A hand ends once both players on one team are out of cards. The team of the player who went out first moves up: three levels if partners finish first and second, two for first and third, one for first and fourth. To take the match you have to win a hand at your own Ace with your partner finishing second or third, and a team that misses three times goes back to 2.",
      },
      {
        title: "Tribute",
        body: "Before the next hand, last place gives the winner their highest card that isn’t wild and gets back a card of 10 or lower. If one team took first and second, both losers pay. Tribute is skipped when the players who owe it hold both Big Jokers.",
      },
    ],
    practice: "Play a practice game",
    full: "Read the full rules",
  },
  cards: {
    name: cardName,
    wild: "Wild",
    wildShort: "W",
    joker: "Joker",
    combo: (combo: Combo) => COMBO_NAMES[combo.kind](combo),
  },
  story: {
    heading: "Guandan, the partnership card game",
    headline: "Guandan",
    captions: [
      {
        title: "The partnership card game, dealt in your browser",
        body: "Four players, two teams, two decks. Practice against five levels of AI for free, with nothing to install.",
      },
      {
        title: "掼蛋 reads, literally, as “throw eggs”",
        body: "It started in Jiangsu and has spread across much of China, where you’ll find people playing it in parks and on their phones.",
      },
      {
        title: "Two decks, 108 cards, 27 in your hand",
        body: "That’s a big hand, and half the game is learning to see the shapes hiding in it.",
      },
      {
        title: "Two teams, and your partner sits across from you",
        body: "Play runs counterclockwise. You win or lose together, so feeding your partner the lead matters as much as playing your own cards.",
      },
      {
        title: "Your seat is ready",
        body: "Practice runs entirely in your browser and picks up where you left off.",
      },
    ],
    seats: { you: "You", partner: "Partner", opponent: "Opponent" },
    keepScrolling: "Tap the cards to shuffle, or scroll to deal",
    tryPuzzle: "Try a quick puzzle",
    tryFirst: "Or warm up with a puzzle first",
    cta: "Play against the AI",
  },
  hero: {
    fanLabel: "A fanned hand of nine cards with the two of hearts glowing as the wild card",
    body: "Guandan is the four-player partnership card game from Jiangsu, and now it’s in your browser. Practice against five levels of AI for free, with nothing to install.",
    footnote: "It’s free and open source, and plays in English or 简体中文.",
  },
  puzzle: {
    title: "Learn it in four quick puzzles",
    intro:
      "Each one is built around a rule you’ll use in every hand. We’re playing at level 2, so the two of hearts is wild.",
    progress: (hand: number, total: number) => `Puzzle ${hand} of ${total}`,
    played: (name: string) => `${name} played`,
    youPlayed: "You played",
    yourHand: "Your hand",
    idle: "Tap cards in your hand to choose a play.",
    notCombo: "That isn’t a combination yet. Keep picking.",
    beats: (combo: Combo) => `${COMBO_NAMES[combo.kind](combo)}. That beats the table.`,
    loses: (combo: Combo) => `${COMBO_NAMES[combo.kind](combo)}, but it doesn’t beat the table.`,
    playedLesson: (lesson: string) => `Played. ${lesson}`,
    clear: "Clear",
    hint: "Hint",
    play: "Play cards",
    next: "Next puzzle",
    again: "Start again",
    hands: [
      {
        prompt: "River led a pair of 8s. Beat it with a higher pair.",
        lesson:
          "You have to answer with the same shape, only higher. Your 9 plus the wild two would also have worked, but wild cards are worth saving for harder spots.",
        wildLesson:
          "That beats it, because a wild card can fill in for the other half of a pair. Your two jacks would have won without it, though, and wild cards are worth saving for harder spots.",
      },
      {
        prompt: "Lotus played a straight from 5 to 9. You’re missing an 8, though.",
        lesson:
          "The two of hearts is wild at level 2, so it stood in for the missing 8. Wild cards can be anything except a joker.",
      },
      {
        prompt: "River played a full house of queens. You can’t build a bigger one, so look for something stronger.",
        lesson:
          "Four of a kind is a bomb, and a bomb beats any ordinary combination. Bombs are precious, so most players hold them until the hand turns.",
      },
      {
        prompt: "Lotus answered with four kings. Your threes look small, but count them again.",
        lesson:
          "Between bombs, more cards beats a higher rank, so five threes (with the wild) beat four kings. Choosing when to spend a bomb is a big part of playing well.",
      },
    ],
  },
  shapes: {
    title: "The ten shapes you can play",
    intro:
      "Whoever leads picks the shape. Everyone after has to play the same shape, only higher, or drop a bomb. Pick a shape to see it.",
    tablist: "Combinations",
    items: {
      single: { name: "Single", description: "One card. The level rank outranks the Ace, and only the jokers sit above it." },
      pair: {
        name: "Pair",
        description: "Two of the same rank. Jokers pair only with their twin, so a Small and a Big Joker never make a pair.",
      },
      triple: { name: "Triple", description: "Three of the same rank. Handy for getting rid of mid-sized cards quickly." },
      "full-house": { name: "Full house", description: "A triple plus a pair. It’s ranked by the triple, so the pair can be anything." },
      straight: {
        name: "Straight",
        description: "Five ranks in a row. Aces play low or high, but runs never wrap around from King to 2.",
      },
      tube: { name: "Tube", description: "Three pairs in a row. The lowest possible tube is A A 2 2 3 3." },
      plate: {
        name: "Plate",
        description: "Two triples in a row, sometimes called a steel plate. Rare, and a great way to shed six cards at once.",
      },
      bomb: { name: "Bomb", description: "Four or more of a kind beats anything ordinary. Among bombs, more cards wins before rank does." },
      "straight-flush": {
        name: "Straight flush",
        description: "Five in a row of one suit. It beats every five-card bomb and loses to six of a kind.",
      },
      jokers: {
        name: "Four jokers",
        description: "All four jokers together. Nothing in the game beats it, which is why everyone watches the jokers.",
      },
    },
    ladderTitle: "The bomb ladder",
    ladderIntro: "When bombs collide, climb the steps. Each one beats everything to its left.",
    ladder: [
      "4 of a kind",
      "5 of a kind",
      "Straight flush",
      "6 of a kind",
      "7 of a kind",
      "8 of a kind",
      "9 of a kind",
      "10 of a kind",
      "Four jokers",
    ],
    cardCount: (count: number) => `${count} cards`,
  },
  climb: {
    title: "Go out first, and bring your partner with you",
    intro:
      "A hand ends once both players on one team are out of cards. The team of the player who went out first climbs, and how far depends on where the partner finishes. Tap the players in the order they go out.",
    seatName: (seat: SeatId) => SEAT_NAMES[seat],
    places: ["1st", "2nd", "3rd", "4th"],
    seatLabel: (seat: SeatId, team: string, place: string | null) => `${SEAT_NAMES[seat]}, ${team}, ${place ?? "still holding cards"}`,
    prompts: ["Tap whoever goes out first.", "Who goes out second?", "And who’s third?"],
    yourTeam: "Your team",
    theirTeam: "Their team",
    result: (yours: boolean, levels: number) =>
      yours ? `Your team climbs ${LEVEL_WORDS[levels]}` : `They climb ${LEVEL_WORDS[levels]}`,
    reasons: {
      3: "Partners went out first and second, the best finish there is.",
      2: "The winner’s partner went out third.",
      1: "The winner’s partner went out last, so the win is worth a single level.",
    } as Record<number, string>,
    guide: { 3: "The winner’s partner is second", 2: "The winner’s partner is third", 1: "The winner’s partner is last" } as Record<number, string>,
    move: (fromRank: string, toRank: string) => `From ${fromRank} to ${toRank}`,
    tribute: (bothPay: boolean, first: SeatId, last: SeatId) =>
      bothPay
        ? "Tribute next hand: both losers hand over their highest card that isn’t wild, and each gets back a card of 10 or lower."
        : `Tribute next hand: ${SEAT_POSSESSIVES[last]} highest card that isn’t wild goes to ${SEAT_OBJECTS[first]}, and a card of 10 or lower comes back.`,
    skipTribute: (bothPay: boolean, last: SeatId) =>
      bothPay
        ? "If the two losers hold both Big Jokers between them, there’s no tribute."
        : `If ${SEAT_OBJECTS[last]} ${last === "you" ? "hold" : "holds"} both Big Jokers, there’s no tribute.`,
    reset: "Start over",
    tableLabel: "The four seats, in finishing order",
    waiting: "The result shows up here once one team is out.",
    handOver: "Hand over",
    track: "Levels run from 2 up to Ace",
  },
  ai: {
    title: "Five AI levels, each stronger than the last",
    intro:
      "We put each level against every other for 1,000 hands at level 2, without tribute, and replayed every deal with the teams swapped so nobody gets luckier cards. Hover or tap a square to see a matchup.",
    levels: {
      expert: { name: "Expert", summary: "Plans its whole hand, tracks every card played and saves bombs for the moment that counts." },
      neural: {
        name: "Neural",
        summary: "Expert, retuned by self-play, with a small neural network adjusting its choices. It may play over its partner.",
      },
      hard: { name: "Hard", summary: "Balances its cards, protects its partner’s lead and avoids breaking up useful combinations." },
      medium: { name: "Medium", summary: "Balances its cards and protects its partner’s lead." },
      beginner: { name: "Beginner", summary: "Often plays a random legal move. A gentle place to start." },
    },
    versus: (name: string) => `vs ${name}`,
    cellLabel: (row: string, column: string, winRate: number) => `${row} against ${column}: wins ${winRate}% of hands`,
    legend: "Share of hands the row wins against the column",
    dotsLabel: (wins: number) => `${wins} of 1,000 hands won, drawn as 100 dots of 10 hands`,
    dotsNote: "Each dot is 10 hands. The filled part is what the stronger side won.",
    against: (row: string, column: string) => `${row} against ${column}`,
    detailBefore: (name: string) => `of 1,000 hands won by ${name}, climbing `,
    detailAfter: " more levels per hand on average.",
  },
  hand: {
    title: "Now play a real hand",
    intro:
      "Four Expert AIs played the opening of this hand. You step into the front seat with about ten cards left, and the game’s own AI plays your partner and both opponents at the level you pick.",
    levelLabel: "AI level",
    feltLabel: "Table color",
    felts: { jade: "Jade", midnight: "Midnight", plum: "Plum" },
    players: PLAYER_NAMES,
    partner: "Your partner",
    opponent: "Opponent",
    cardsLeft: (count: number) => `${count} ${count === 1 ? "card" : "cards"}`,
    seatLabel: (seat: SeatId, count: number) => `${PLAYER_NAMES[seat]}, ${count} ${count === 1 ? "card" : "cards"} left`,
    pass: "Pass",
    hint: "Hint",
    play: "Play cards",
    yourHand: "Your hand",
    yourLead: "The table is clear, so lead any shape you like.",
    answer: (seat: SeatId, combo: Combo) => `${PLAYER_NAMES[seat]} played ${comboPhrase(combo)}. Beat it, or pass.`,
    partnerLeads: "Jade is on your team and winning this trick, so passing is often the right call.",
    cannotBeat: "Nothing in your hand beats that, so pass this one.",
    notAPlay: "Those cards don’t work here yet.",
    ready: (combo: Combo) => `${COMBO_NAMES[combo.kind](combo)}, ready to play.`,
    expertPasses: "Expert would pass here.",
    moved: (seat: SeatId, combo: Combo | null) =>
      combo ? `${PLAYER_NAMES[seat]} played ${comboPhrase(combo)}.` : `${PLAYER_NAMES[seat]} passed.`,
    thinking: (seat: SeatId) => `${PLAYER_NAMES[seat]} is choosing.`,
    youAreOut: "You’re out of cards. Jade plays on for the team.",
    neuralAgrees: "Neural would have made the same move.",
    neuralDiffers: (favorite: Combo | null) =>
      favorite ? `Neural would have played ${comboPhrase(favorite)}.` : "Neural would have passed.",
    agreement: (matched: number, asked: number) =>
      `You and Neural chose the same move ${matched} out of ${asked} ${asked === 1 ? "time" : "times"}.`,
    expertStandsIn: "Neural didn’t load, so Expert is playing instead. Pick Neural again, or reload the page, to try once more.",
    next: "Deal another hand",
    fullGame: "Play the full game",
  },
  neural: {
    title: "Inside a network that taught itself Guandan",
    intro:
      "This is the game’s first Neural AI, the one that played up to version 4.2. It started out knowing only the rules. It scores every legal move, passing included, and learned which scores to trust by playing itself over and over. It’s running on this page right now, reading your turn at the table above.",
    diagramLabel: (move: string, levels: number) =>
      `The network’s 966 units lighting up as it scores ${move}, ending at ${signedLevels(levels)} levels`,
    movesTitle: "What it makes of your cards",
    movesNote:
      "This is your latest turn at the table above. Each score is how many levels the network expects your team to gain on the hand, so a minus means it expects to lose.",
    yourHand: "Your hand",
    toBeat: "To beat",
    pass: "Pass",
    pick: "Its pick",
    score: signedLevels,
    levels: "levels",
    onlyPass: "Your partner is winning this trick, and the network always lets a partner keep the lead.",
    nothingBeats: "Nothing in your hand beats this trick, so passing is the only move to score.",
    onlyFinish: "This play empties your hand, so the network takes it without weighing anything else.",
    moreMoves: (count: number) => `Show all ${count} moves`,
    legend: "Brighter dots are more active. Gold lines add to the next dot and red lines take away from it.",
    loading: "Waking up the network",
    failed: "The network didn’t load.",
    reload: "Reload the page",
    trainingTitle: "How it was trained",
    facts: [
      { value: "1.2 million", label: "hands of self-play" },
      { value: "174,000", label: "weights, small enough to run in your browser" },
      { value: "56.9%", label: "of hands won against Hard" },
      { value: "3,560", label: "decisions cross-checked against the training code" },
    ],
    body: "It uses Deep Monte Carlo, the same method as the DanZero research project. DanZero trained for 30 days on 160 CPUs and a GPU, while this network took about 8 hours on a few CPU cores. It beats Hard but loses to Expert by about a level per hand.",
    successorTitle: "What plays as Neural now",
    successor:
      "Since version 4.3, Neural starts from Expert’s way of scoring a move instead. Games against Expert and its own earlier versions set the 65 numbers in that score, and a small network of 8,929 weights, trained by self-play, adjusts it. It wins 86.4% of hands against the network above. In our research it also won 842 of 1,000 full matches against DanZero. We did choose the version on practice hands against DanZero, and it hasn’t been measured against people.",
    link: "Read the research on GitHub",
  },
  together: {
    title: "Get your regular table back together",
    intro:
      "Host your own copy of the game on a free Cloudflare account, and you can open a private room, send the code to three friends and play from wherever everyone is. Short a player or two? The host can drop a Beginner, Medium, Hard or Expert AI into any open seat.",
    seats: { partner: "partner", left: "left", right: "right" } as Record<string, string>,
    addAi: (seat: string) => `Add AI to ${seat} seat`,
    changeLevel: (level: string, seat: string) => `${level} AI in the ${seat} seat. Change level`,
    removeAi: (seat: string) => `Remove AI from the ${seat} seat`,
    yourPartner: "Your partner",
    opponent: "Opponent",
    roomCode: "Room code",
    roomCodeLabel: (code: string) => `Room code ${code.split("").join(" ")}`,
    host: "You, the host",
    partnersOpposite: "Partners sit opposite",
    full: "Table’s full. In a real room, you’d deal the first hand from here.",
    open: (count: number) =>
      `${count} open ${count === 1 ? "seat" : "seats"}. Friends with the invite link can take them, or add an AI.`,
    tryIt: "Try it: add, change or remove the AI players.",
    features: [
      "Share an 8-character code or an invite link, no accounts needed.",
      "The server checks every move, and each player only ever receives their own hand.",
      "Lost your connection? Reloading drops you right back in your seat, and if someone leaves for good, an AI plays on in their place.",
      "Spectator links, emotes, a turn timer and a running scoreboard come along too.",
    ],
    lobbyAlt:
      "The online lobby: the host and a Hard AI partner on Team A, two open seats on Team B, and a room code to share",
  },
  table: {
    title: "The table waiting for you",
    intro: "This is the full game, mid-hand. Everything fits on one laptop screen, and the same table folds down to fit your phone.",
    shotAlt:
      "The game on a laptop: a lacquer table with a carved gold rim, a straight flush with a wild two of hearts beating five 5s, and a hand of 22 cards along the bottom",
    phoneAlt: "The same hand on a phone, with the cards in two rows below a tall table",
    reviewTitle: "See which turns decided a hand",
    review:
      "Hand Review goes back over a finished hand and compares each of your turns with what Expert would have done. Where you differed, it plays both choices out many times and tells you which one was worth more, or that it’s too close to call.",
    reviewAlt: "Hand Review: every turn of a finished hand marked against Expert, with one turn laid out card by card",
    dailyTitle: "One deal a day, the same for everyone",
    daily:
      "Today’s Deal gives every player the same cards, with Expert AIs in the other three seats. Your first finish of the day is the one that counts, and you can copy the result to compare with a friend.",
    detailsTitle: "Help when you want it",
    details:
      "Hints explain why a move is a good idea, and a card counter shows which ranks are still out. In practice you can slow the AI down, pick a stronger partner or take back your last move.",
    sorterTitle: "Sort your hand the way you like it",
    sorterIntro:
      "Two decks make for a big hand. Try sorting this one by rank or suit, pulling the bombs to the front, or stacking it by rank the way many players do at a real table.",
    sortModes: { dealt: "As dealt", rank: "By rank", suit: "By suit", bombs: "Bombs first", stack: "Stack by rank" },
    sortLabel: "Sort your hand",
    sorterLabel: (mode: string) => `A hand of 16 cards, sorted ${mode.toLowerCase()}`,
  },
  faq: {
    title: "Questions people ask before their first hand",
    items: [
      {
        question: "Is it really free?",
        answer: "Yes. Guandan is free to play and open source under the MIT license, so you can read every line of it on GitHub.",
      },
      {
        question: "Do I need an account?",
        answer: "No. Practice saves to your browser, and on a hosted server a private room only needs the 8-character code your host shares.",
      },
      {
        question: "Does it work on my phone?",
        answer:
          "Yes. The table is built for phones as well as laptops, down to narrow 320-pixel screens, and you can sweep across cards to pick several at once.",
      },
      {
        question: "I’ve never played. Where should I start?",
        answer:
          "Try the four puzzles near the top of this page, then play the hand right after them. It starts on Medium, and you can switch to Beginner. The nine-lesson tutorial inside the game will make the rest click.",
      },
      {
        question: "Can I play in Chinese?",
        answer:
          "Yes. The game switches between English and Simplified Chinese, and each player at a table picks their own. This page has a Chinese version too.",
      },
      {
        question: "Can I host it myself?",
        answer:
          "Yes. The repository includes a step-by-step guide for running your own copy on Cloudflare’s free tier, database for online rooms included.",
      },
    ],
  },
  endgames: {
    meta: {
      title: "Guandan endgames: thirty puzzles with one winning lead",
      description:
        "Thirty Guandan endgame puzzles with every card face up. Each has exactly one winning lead, checked by playing out every line, and some of them fool the game’s Expert AI.",
    },
    title: "Endgames with one way to win",
    intro:
      "Every card is face up and you lead. Get yourself or Jade out of cards before River or Lotus does. Only one lead works, and the other three players never make a mistake.",
    levelNote: "We’re playing at level 2, so the two of hearts is wild.",
    puzzle: (id: number) => `Puzzle ${id}`,
    today: "Today’s puzzle",
    todayShort: "Today",
    solved: "Solved",
    progress: (count: number, total: number) => `${count} of ${total} solved`,
    tileLabel: (id: number, solved: boolean, today: boolean) =>
      [`Puzzle ${id}`, today && "today’s puzzle", solved && "solved"].filter(Boolean).join(", "),
    openHand: (seat: SeatId) => `${PLAYER_NAMES[seat]}’s cards, face up`,
    toBeat: (seat: SeatId) => `${PLAYER_NAMES[seat]} played`,
    clear: "The table is clear",
    yourLead: "Your lead. Any shape will do.",
    partnerLeads: "Jade is winning this trick. You can leave it alone or play over it.",
    hintPass: "Passing is what wins here.",
    won: { you: "You’re out first, so your team wins.", partner: "Jade is out first, so your team wins." },
    afterMove: (moved: string, message: string) => `${moved} ${message}`,
    lost: (moved: string) => `${moved} From here, the other team can always go out first.`,
    takeBack: "Take that back",
    restart: "Start over",
    next: "Next puzzle",
    copyLink: "Copy a link to this puzzle",
    copied: "Link copied.",
    copyFailed: "The link couldn’t be copied. You can copy it from the address bar instead.",
    pickerTitle: "Pick a puzzle",
    pickerIntro: "The order runs from gentle to hard. Solved puzzles turn face up, and your progress stays in this browser.",
    tiers: {
      warmUp: { name: "Warm-up", note: "Medium, Hard and Expert all find the winning lead." },
      tricky: { name: "Tricky", note: "At least one of Medium, Hard and Expert leads the wrong cards." },
      stumpsExpert: {
        name: "Harder than Expert",
        note: "Medium, Hard, Expert and even Neural all lead the wrong cards. They only see their own hand, though, and you can see everyone’s.",
      },
    },
    teaserTitle: "Think you can read the table better than Expert?",
    teaserBody: "Here’s an endgame with every card face up. You lead, and exactly one lead wins. Our Expert AI, which only sees its own cards, picks a different one.",
    teaserLink: "Solve this one",
    teaserAll: "See all thirty",
  },
  rulesPage: {
    meta: {
      title: "Guandan rules: how to play, every combination and scoring",
      description:
        "The rules of Guandan (掼蛋) on one page: the deal, all ten combinations, which bomb beats which, wild cards, climbing levels and tribute. Free to print.",
    },
    title: "The rules of Guandan",
    intro: "Everything you need at the table is on this page. Print it for a real game, or keep it open next to an online one.",
    print: "Print the rules",
    contents: "On this page",
    basics: "How a hand works",
    shapes: "What you can play",
    shapesIntro: "Whoever leads picks the shape. Everyone after plays the same shape, only higher, or a bomb. These examples are at level 2.",
    bombs: "Which bomb wins",
    bombsIntro: "The list runs from weakest to strongest. Between two bombs of the same kind, the higher rank wins.",
    ranks: "Card order",
    ranksBody: (level: string) =>
      `From low to high: 2 3 4 5 6 7 8 9 10 J Q K A, then the current level’s rank, then the Small Joker and the Big Joker. At level ${level}, that puts the ${level}s above the Aces. In straights, tubes and plates every card goes back to its usual place.`,
    scoring: "How far you climb",
    scoringColumns: { result: "Where the winner’s partner finishes", levels: "Levels gained" },
    details: "The finer points",
    detailItems: [
      {
        title: "Who leads",
        body: "A random player leads the first hand. After that, whoever paid tribute leads. If two players paid, it’s the one who gave the higher card, and if the cards tie, the first of them counterclockwise from the winner. When tribute is skipped, the winner of the last hand leads.",
      },
      {
        title: "Paying and returning",
        body: "When both losers pay, first place takes the higher card and second place takes the other. Whoever receives a tribute gives back a card of 10 or lower, or any other card if they hold nothing that low.",
      },
      {
        title: "Winning at Ace",
        body: "Climbing stops at Ace, and only a hand played at your own Ace can win you the match. If the other team won the last hand, you’re playing at their level, so you have to win one back first. A miss is losing at your own Ace, or winning with your partner last. Misses add up, even across separate visits to Ace, and the third sends you back to 2. You also go straight back to 2 if you lose at your own Ace and the first player out finished on a play made only of aces.",
      },
    ],
    practice: "Practice what you’ve read",
  },
  final: {
    title: "Deal yourself in. The AI is always up for another hand.",
    body: "There’s a nine-lesson tutorial inside if you’d like to learn properly first, and your progress and stats stay in your browser.",
    play: "Play against the AI",
    server: "Run your own server",
    credit: "Project Guandan by Linden Wang, 2026. MIT licensed.",
    research: "AI research builds on DanZero (Lu et al., 2022) and DanZero+ (Zhao et al., 2023).",
  },
  eggs: {
    fourJokers: "Four jokers. Nothing in the game beats that.",
    allWild: "Every card on the page is wild now. Enter the code again to put them back.",
    allNormal: "The cards are back to normal.",
    consoleHint: "Psst. Tap the seal in the top corner four times.",
  },
  toast: { dismiss: "Dismiss" },
  suggestion: {
    lang: "zh-Hans",
    message: "这个页面有简体中文版。",
    accept: "切换到中文",
  },
};

export type Copy = typeof en;
