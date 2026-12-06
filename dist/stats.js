// Practice-mode match record only. Online matches are social, not scored here.
// Storage is injected (see i18n.js's installLanguageToggle for the same pattern)
// so the pure logic below is testable without a browser, and so a blocked or
// full localStorage degrades to an in-memory session instead of throwing.

const DEFAULT = { matches: 0, wins: 0, streak: 0, bestStreak: 0 };

const isCount = (n) => Number.isInteger(n) && n >= 0;
// Each number must fit inside the ones it counts: wins within matches, and
// both streaks within wins, the best streak at least the current one.
const consistentStats = (s) =>
  [s.matches, s.wins, s.streak, s.bestStreak].every(isCount) &&
  s.wins <= s.matches &&
  s.streak <= s.wins &&
  s.bestStreak >= s.streak &&
  s.bestStreak <= s.wins;

export function parseStats(raw) {
  try {
    const s = JSON.parse(raw);
    if (s && typeof s === "object" && consistentStats(s)) return s;
  } catch {}
  return { ...DEFAULT };
}

export function recordMatch(stats, won) {
  const matches = stats.matches + 1;
  const wins = stats.wins + (won ? 1 : 0);
  const streak = won ? stats.streak + 1 : 0;
  return {
    matches,
    wins,
    streak,
    bestStreak: Math.max(stats.bestStreak, streak),
  };
}

const KEY = "guandan-practice-stats";

export function practiceStats(storage) {
  let current;
  try {
    current = parseStats(storage?.getItem(KEY));
  } catch {
    current = { ...DEFAULT };
  }
  return {
    get() {
      return { ...current };
    },
    record(won) {
      current = recordMatch(current, won);
      try {
        storage?.setItem(KEY, JSON.stringify(current));
      } catch {
        /* Keep the in-memory result. */
      }
      return { ...current };
    },
  };
}
