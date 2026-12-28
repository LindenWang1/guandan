const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
/** Punctuation that never starts a line, and punctuation that never ends one, in Chinese typesetting. */
const NO_BREAK_BEFORE = /[，。、：；！？）」』”’》]/;
const NO_BREAK_AFTER = /[“‘（《「『]$/;

const CJK_PUNCTUATION = /[，。、：；！？）」』”’》“‘（《「『]/;
const standsAlone = (char: string) => /\s/.test(char) || HAN.test(char) || CJK_PUNCTUATION.test(char);

function joinsPrevious(previous: string, char: string) {
  if (NO_BREAK_BEFORE.test(char) || NO_BREAK_AFTER.test(previous)) return true;
  return !standsAlone(char) && !standsAlone(previous.at(-1) ?? " ");
}

/** Splits text into characters, keeping Latin words whole and punctuation attached to its neighbor. */
function characterUnits(text: string): string[] {
  const result: string[] = [];
  for (const char of text) {
    const previous = result.at(-1);
    if (previous !== undefined && joinsPrevious(previous, char)) result[result.length - 1] = previous + char;
    else result.push(char);
  }
  return result;
}

/** A Chinese clause this short stays on one line; a longer one may break between words. */
const LONGEST_UNBROKEN_CLAUSE = 8;
const CLAUSE_END = /[，。、：；！？]$/;
const isHanUnit = (unit: string) => HAN.test(unit);
const hanLength = (text: string) => [...text].filter((char) => HAN.test(char)).length;

/** Suffixes and particles that belong to the word in front of them, such as the 级 in 专家级. */
const TRAILING_WORD = /^[级吗吧呢的了]$/;

function belongsToPrevious(previous: string, segment: string) {
  return NO_BREAK_BEFORE.test(segment) || NO_BREAK_AFTER.test(previous) || TRAILING_WORD.test(segment);
}

function wordsOf(clause: string): string[] {
  const segmenter = new Intl.Segmenter("zh", { granularity: "word" });
  return [...segmenter.segment(clause)].reduce<string[]>((words, { segment }) => {
    const previous = words.at(-1);
    if (previous !== undefined && belongsToPrevious(previous, segment)) words[words.length - 1] += segment;
    else words.push(segment);
    return words;
  }, []);
}

function breakClause(clause: string, byWord: boolean): string[] {
  return !byWord && hanLength(clause) <= LONGEST_UNBROKEN_CLAUSE ? [clause] : wordsOf(clause);
}

/**
 * Splits text into units that never break inside. Latin words stay whole. Chinese text, which has no
 * spaces, is grouped into clauses that end at punctuation, so a line never breaks mid-phrase. With
 * byWord, Chinese may break between any two words, for labels in narrow spaces.
 */
export function phraseUnits(text: string, { byWord = false } = {}): string[] {
  const groups: string[] = [];
  let clause = "";
  for (const unit of characterUnits(text)) {
    if (isHanUnit(unit)) clause += unit;
    else {
      if (clause) groups.push(...breakClause(clause, byWord));
      clause = "";
      groups.push(unit);
    }
    if (clause && CLAUSE_END.test(clause)) {
      groups.push(...breakClause(clause, byWord));
      clause = "";
    }
  }
  if (clause) groups.push(...breakClause(clause, byWord));
  return groups;
}

