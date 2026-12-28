/** Where a card sits in a held hand: fanned on a shallow arc around the middle. */
export function fanPose(index: number, count: number) {
  const fromMiddle = index - (count - 1) / 2;
  return { rotate: fromMiddle * 2.6, y: fromMiddle * fromMiddle * 1.4 };
}

/** Played cards land a little askew, the way they do when tossed onto felt. */
export const tossAngle = (index: number, count: number) => (index - (count - 1) / 2) * 5 + ((index * 7) % 5) - 2;
