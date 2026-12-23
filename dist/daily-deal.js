// The Daily Deal: one hand a day, dealt from the date, so every player gets
// the same cards, the same seats and the same Expert players around them.
// Tournament Guandan uses the same idea (duplicate deals) to take the luck of
// the deal out of the comparison.
const KEY = "guandan-daily-v1";
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
export const DAILY_AI_LEVEL = "expert";
export const isDailyKey = (value) =>
  typeof value === "string" && DATE_KEY.test(value);

export function dailyKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// A small seeded generator (mulberry32), seeded from the date's characters.
export function seededRandom(key) {
  let seed = [...key].reduce(
    (h, ch) => Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0,
    2166136261,
  );
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Your seat is 0 and your partner's is 2. Levels won are positive for your
// team and negative when the opponents win.
export function dailyOutcome(result) {
  const yourPlace = result.order.indexOf(0) + 1;
  const partnerPlace = result.order.indexOf(2) + 1;
  const levels = result.winner === 0 ? result.delta : -result.delta;
  return { yourPlace, partnerPlace, levels };
}

const PLACE_NAMES = ["1st", "2nd", "3rd", "4th"];
export const placeName = (place) => PLACE_NAMES[place - 1];
export const levelsText = (levels) =>
  levels > 0
    ? `Your team went up ${levels} level${levels === 1 ? "" : "s"}.`
    : `The opponents went up ${-levels} level${levels === -1 ? "" : "s"}.`;

export function shareText(key, outcome, url) {
  const swing = outcome.levels > 0 ? `+${outcome.levels}` : `${outcome.levels}`;
  return `Guandan Daily Deal ${key}: I finished ${placeName(outcome.yourPlace)}, my partner ${placeName(outcome.partnerPlace)}, ${swing} levels. Same cards for everyone: ${url}`;
}

// Days in a row, up to and including `key`, that have a finished deal.
function streakEnding(key, finishes) {
  const day = new Date(`${key}T12:00:00`);
  let days = 0;
  while (finishes[dailyKey(day)]) {
    days++;
    day.setDate(day.getDate() - 1);
  }
  return days;
}

// Only the first finish of each day counts, the way a tournament deal does.
export function dailyRecord(storage) {
  const read = () => {
    try {
      const saved = JSON.parse(storage?.getItem(KEY) || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  };
  return {
    get: (key) => read()[key] || null,
    streak: (key) => streakEnding(key, read()),
    record(key, outcome) {
      const all = read();
      if (all[key]) return all[key];
      all[key] = outcome;
      try {
        storage?.setItem(KEY, JSON.stringify(all));
      } catch {}
      return outcome;
    },
  };
}
