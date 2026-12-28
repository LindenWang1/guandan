import { CARD_COUNT, cardPoses, cardTimes, type Pose } from "./formations";

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** The opening scroll stretch in which a shuffle still shows, fading out as the deck starts to move. */
const SHUFFLE_FADES_BY = 0.04;

/** How far each card jumps when the resting ribbon is shuffled by hand: every other card up, the rest down. */
function shuffleOffset(index: number) {
  const side = index % 2 ? 1 : -1;
  return { x: side * 14, y: side * (52 + (index % 5) * 7), rotate: side * (8 + (index % 3) * 3) };
}

const TRACKS = Array.from({ length: CARD_COUNT }, (_, index) => ({
  times: cardTimes(index),
  poses: cardPoses(index),
  shuffle: shuffleOffset(index),
}));

const blend = (from: number, to: number, amount: number) => from + (to - from) * amount;

function blendPoses(from: Pose, to: Pose, amount: number): Pose {
  return {
    x: blend(from.x, to.x, amount),
    y: blend(from.y, to.y, amount),
    z: blend(from.z, to.z, amount),
    rotate: blend(from.rotate, to.rotate, amount),
    rotateY: blend(from.rotateY, to.rotateY, amount),
    scale: blend(from.scale, to.scale, amount),
  };
}

/** Where one card sits at a scroll position, before any shuffle. */
export function poseAt(index: number, progress: number): Pose {
  const { times, poses } = TRACKS[index];
  const next = times.findIndex((time) => progress < time);
  if (next === -1) return poses[poses.length - 1];
  if (next === 0) return poses[0];
  const amount = (progress - times[next - 1]) / (times[next] - times[next - 1]);
  return blendPoses(poses[next - 1], poses[next], easeInOut(amount));
}

const px = (value: number) => `${value.toFixed(2)}px`;
const deg = (value: number) => `${value.toFixed(2)}deg`;

/** The CSS transform for one card, with a shuffle of the given strength laid over its resting place. */
export function cardTransform(index: number, progress: number, shuffleStrength = 0) {
  const pose = poseAt(index, progress);
  const { shuffle } = TRACKS[index];
  const strength = shuffleStrength * Math.max(0, 1 - progress / SHUFFLE_FADES_BY);
  const x = px(pose.x + shuffle.x * strength);
  const y = px(pose.y + shuffle.y * strength);
  const turn = deg(pose.rotate + shuffle.rotate * strength);
  return `translate3d(${x}, ${y}, ${px(pose.z)}) scale(${pose.scale.toFixed(3)}) rotate(${turn}) rotateY(${deg(pose.rotateY)})`;
}

/** Which side faces the viewer, worked out from the angle so it never depends on 3D flattening. */
export function showsFront(index: number, progress: number) {
  const turn = ((poseAt(index, progress).rotateY % 360) + 360) % 360;
  return turn < 90 || turn > 270;
}
