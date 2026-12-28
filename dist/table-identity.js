// What a table calls its teams and players, and the token that marks each seat.
// Online the room keeps this for everyone; in practice it stays on this device.

export const TOKENS = {
  coin: "Bronze Coin",
  river: "Porcelain Waves",
  jade: "Jade Disc",
  lotus: "Red Lotus",
  moon: "Silver Moon",
  plum: "Plum Blossom",
  bamboo: "Green Bamboo",
  koi: "Golden Koi",
};
const TOKEN_IDS = Object.keys(TOKENS);
export const isToken = (id) => TOKEN_IDS.includes(id);
export const TEAM_NAME_LENGTH = 16;
export const PLAYER_NAME_LENGTH = 18;
const TEAM_IDEAS = {
  en: [
    "Jade Dragons",
    "Lucky Magpies",
    "Midnight Tea",
    "Moon Rabbits",
    "Paper Lanterns",
    "River Cranes",
    "Bamboo Bandits",
    "Red Envelopes",
    "Golden Koi",
    "Plum Rain",
  ],
  "zh-CN": [
    "玉龙队",
    "喜鹊队",
    "夜半茶",
    "月兔队",
    "红灯笼",
    "江鹤队",
    "竹林侠",
    "红包队",
    "锦鲤队",
    "梅雨队",
  ],
};
// A name neither team is using.
export function teamNameIdea(language, inUse) {
  const ideas = (TEAM_IDEAS[language] ?? TEAM_IDEAS.en).filter(
    (idea) => !inUse.includes(idea),
  );
  return ideas[Math.floor(Math.random() * ideas.length)];
}
const PRACTICE_PLAYERS = ["You", "River", "Jade", "Lotus"];
const KEY = "guandan-teams-v1";

// Control and invisible characters could disguise a name as another one.
export const plainName = (name) =>
  name
    .normalize("NFKC")
    .replace(/[\p{Cc}\p{Cf}]/gu, "")
    .trim();
const shortName = (name, longest) =>
  typeof name === "string"
    ? [...plainName(name)].slice(0, longest).join("").trim()
    : "";

// Every seat shows a token of its own. Choices come first; a seat whose usual
// token was chosen by someone else gets one nobody has.
export function seatTokens(chosen) {
  const tokens = chosen.map((id, seat) =>
    isToken(id) && chosen.indexOf(id) === seat ? id : null,
  );
  const isFree = (id) => !tokens.includes(id);
  tokens.forEach((id, seat) => {
    const usual = TOKEN_IDS[seat];
    tokens[seat] =
      id ?? (isFree(usual) ? usual : TOKEN_IDS.findLast((t) => isFree(t)));
  });
  return tokens;
}
// Taking a token from another seat gives that seat yours.
export const swapToken = (tokens, seat, id) =>
  tokens.map((token, i) => {
    if (i === seat) return id;
    return token === id ? tokens[seat] : token;
  });

function readSaved(storage) {
  try {
    return JSON.parse(storage?.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
const listOf = (value) => (Array.isArray(value) ? value : []);
const tidy = (saved) => ({
  teams: [0, 1].map((i) => shortName(listOf(saved.teams)[i], TEAM_NAME_LENGTH)),
  players: [0, 1, 2, 3].map((i) =>
    shortName(listOf(saved.players)[i], PLAYER_NAME_LENGTH),
  ),
  tokens: seatTokens([0, 1, 2, 3].map((i) => listOf(saved.tokens)[i])),
});

// Seats and teams are counted from the person looking: seat 0 and team 0 are
// theirs.
export function createTableIdentity({ storage, getRoom }) {
  let practice = tidy(readSaved(storage));
  function save(changes) {
    practice = tidy({ ...practice, ...changes });
    try {
      storage?.setItem(KEY, JSON.stringify(practice));
    } catch {
      // The names last until the page closes.
    }
  }
  const replaceAt = (list, index, value) =>
    list.map((item, i) => (i === index ? value : item));
  return {
    // Empty until someone names the team.
    teamName(team) {
      const room = getRoom();
      if (!room) return practice.teams[team];
      return room.teamNames?.[(team + room.seat) % 2] || "";
    },
    tokens() {
      const room = getRoom();
      if (!room) return practice.tokens;
      const tokens = seatTokens(room.members.map((m) => m?.token));
      return tokens.map((_, p) => tokens[(room.seat + p) % 4]);
    },
    usualPlayer: (p) => PRACTICE_PLAYERS[p],
    chosenPlayer: (p) => practice.players[p],
    seatPlayers(game) {
      game.names = PRACTICE_PLAYERS.map((name, p) =>
        p ? practice.players[p] || name : name,
      );
      return game;
    },
    renameTeam: (team, name) =>
      save({ teams: replaceAt(practice.teams, team, name) }),
    renamePlayer: (p, name) =>
      save({ players: replaceAt(practice.players, p, name) }),
    chooseToken: (p, id) => save({ tokens: swapToken(practice.tokens, p, id) }),
    // Returns what was there before, for restore() to put back.
    reset() {
      const before = practice;
      save({ teams: [], players: [], tokens: [] });
      return before;
    },
    restore: save,
  };
}
