/**
 * Card positions for the scroll story. Every formation places the same 40 cards on a
 * 1000 × 680 stage whose origin is the stage centre. rotateY 180 shows the card back.
 */
export type Pose = { x: number; y: number; rotate: number; rotateY: number; z: number; scale: number };

export const CARD_COUNT = 40;
export const HAND_SIZE = 27;

const TAU = Math.PI * 2;
const degrees = (radians: number) => (radians * 180) / Math.PI;

/** Small, repeatable jitter so the cards look placed by hand rather than by machine. */
const jitter = (index: number, salt: number) => Math.sin(index * 12.9898 + salt * 78.233) * 0.5;

const round = (value: number) => Math.round(value * 100) / 100;

/** Values are rounded so server and browser render identical transforms. */
function pose(partial: Partial<Pose>): Pose {
  const full = { x: 0, y: 0, rotate: 0, rotateY: 0, z: 0, scale: 1, ...partial };
  return Object.fromEntries(Object.entries(full).map(([key, value]) => [key, round(value)])) as Pose;
}

const RIBBON = { width: 830, centreY: 128, wave: 30 };

/** The whole deck spread face up in one long wave, the way a dealer shows it is complete. */
export function ribbon(index: number): Pose {
  const along = index / (CARD_COUNT - 1);
  const slope = (RIBBON.wave * TAU * Math.cos(along * TAU)) / RIBBON.width;
  return pose({
    x: (along - 0.5) * RIBBON.width,
    y: RIBBON.centreY + RIBBON.wave * Math.sin(along * TAU),
    rotate: degrees(Math.atan(slope)) + jitter(index, 1) * 3,
    z: index * 0.3,
    scale: 1.12,
  });
}

const EGG = { width: 190, height: 238, taper: 0.17, centreY: -6 };

export function egg(index: number): Pose {
  const t = (index / CARD_COUNT) * TAU;
  const narrowing = 1 - EGG.taper * Math.cos(t);
  const x = EGG.width * Math.sin(t) * narrowing;
  const y = EGG.centreY - EGG.height * Math.cos(t);
  const dx = EGG.width * (Math.cos(t) * narrowing + EGG.taper * Math.sin(t) * Math.sin(t));
  const dy = EGG.height * Math.sin(t);
  return pose({ x, y, rotate: degrees(Math.atan2(dy, dx)), rotateY: 0, z: index * 0.2 });
}

const FAN = { radius: 900, spread: 2.55, topY: -20 };

export function fan(index: number): Pose {
  if (index >= HAND_SIZE) {
    const rest = index - HAND_SIZE;
    return pose({ x: rest * 0.4, y: -200 - rest * 0.6, rotate: 90 + jitter(index, 4) * 4, rotateY: 180, z: rest, scale: 0.86 });
  }
  const angle = (index - (HAND_SIZE - 1) / 2) * FAN.spread;
  const radians = (angle * Math.PI) / 180;
  return pose({
    x: FAN.radius * Math.sin(radians),
    y: FAN.topY + FAN.radius * (1 - Math.cos(radians)),
    rotate: angle,
    rotateY: 0,
    z: index * 0.3,
  });
}

type Seat = { x: number; y: number; angle: number; faceUp: boolean };

/** Dealt round the table one card at a time: south (you), east, north (partner), west. */
export const SEATS: Seat[] = [
  { x: 0, y: 250, angle: 0, faceUp: true },
  { x: 390, y: 0, angle: -90, faceUp: false },
  { x: 0, y: -250, angle: 180, faceUp: false },
  { x: -390, y: 0, angle: 90, faceUp: false },
];

export function table(index: number): Pose {
  const seat = SEATS[index % SEATS.length];
  const slot = Math.floor(index / SEATS.length) - 4.5;
  const along = (seat.angle * Math.PI) / 180;
  return pose({
    x: seat.x + Math.cos(along) * slot * 24,
    y: seat.y + Math.sin(along) * slot * 24,
    rotate: seat.angle + slot * 3,
    rotateY: seat.faceUp ? 0 : 180,
    z: slot + 5,
  });
}

const FRAME = { width: 330, height: 150, squareness: 6 };

function framePoint(t: number) {
  const exponent = 2 / FRAME.squareness;
  const signedPower = (value: number) => Math.sign(value) * Math.abs(value) ** exponent;
  return { x: FRAME.width * signedPower(Math.cos(t)), y: FRAME.height * signedPower(Math.sin(t)) };
}

const SAMPLES = 720;

/** The frame outline sampled finely, with running length, so cards can sit at equal spacing. */
const FRAME_PATH = (() => {
  const points = Array.from({ length: SAMPLES + 1 }, (_, step) => framePoint((step / SAMPLES) * TAU));
  let travelled = 0;
  return points.map((point, step) => {
    if (step > 0) travelled += Math.hypot(point.x - points[step - 1].x, point.y - points[step - 1].y);
    return { ...point, travelled };
  });
})();

function frameStepAt(fraction: number) {
  const target = fraction * FRAME_PATH[SAMPLES].travelled;
  const step = FRAME_PATH.findIndex((point) => point.travelled >= target);
  return Math.min(Math.max(step, 0), SAMPLES - 1);
}

/** Cards shingled evenly round a rounded rectangle: the frame of the Play button. */
export function frame(index: number): Pose {
  const step = frameStepAt(index / CARD_COUNT);
  const here = FRAME_PATH[step];
  const ahead = FRAME_PATH[step + 1];
  return pose({ x: here.x, y: here.y, rotate: degrees(Math.atan2(ahead.y - here.y, ahead.x - here.x)), rotateY: 0, z: index * 0.2 });
}

/** Scroll progress at which each formation is reached, and the formation held there. */
export const TIMELINE: { at: number; formation: (index: number) => Pose }[] = [
  { at: 0, formation: ribbon },
  { at: 0.05, formation: ribbon },
  { at: 0.2, formation: egg },
  { at: 0.31, formation: egg },
  { at: 0.41, formation: fan },
  { at: 0.52, formation: fan },
  { at: 0.62, formation: table },
  { at: 0.75, formation: table },
  { at: 0.86, formation: frame },
  { at: 1, formation: frame },
];

const CASCADE = 0.028;

/** Each card leaves a beat after the one before it, so formations pour rather than snap. */
export function cardTimes(index: number) {
  const delay = (index / CARD_COUNT) * CASCADE;
  return TIMELINE.map((step, position) => (position === 0 || position === TIMELINE.length - 1 ? step.at : step.at + delay));
}

export const cardPoses = (index: number) => TIMELINE.map((step) => step.formation(index));

/** Which caption belongs to a scroll position. */
export const STAGE_BREAKS = [0.12, 0.35, 0.57, 0.8];
export const stageAt = (progress: number) => STAGE_BREAKS.filter((value) => progress >= value).length;
