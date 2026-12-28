// Acts out each gesture: a throw across the table, what it does where it lands
// and what it leaves behind. Everything is timed from one start, so a gesture
// is a list of animations with delays. The art is modelled in
// tools/render-props.py. Under reduced motion the gift just fades in and out.
import { reducedMotion } from "./table-motion.js";

const SETTLE = "cubic-bezier(0.2, 0, 0, 1)",
  FALL = "cubic-bezier(0.45, 0, 0.9, 0.55)";
const between = (low, high) => low + Math.random() * (high - low);
const times = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const px = (x, y) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;

const propSize = () =>
  Math.max(64, Math.min(112, Math.min(innerWidth, innerHeight) * 0.135));

function createStage({ from, to }) {
  const layer = document.createElement("div");
  layer.className = "gesture-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const size = propSize();
  return {
    layer,
    size,
    from,
    to,
    // Things poured or tipped come from the side with more room.
    side: to.x > innerWidth / 2 ? -1 : 1,
    // `class` names a drawn shape; anything else is a prop from the art folder.
    add(prop, { at = to, scale = 1, shape = "prop-art" } = {}) {
      const el = document.createElement("i");
      el.className = `flying-prop ${shape}`;
      el.dataset.prop = prop;
      el.style.left = `${at.x}px`;
      el.style.top = `${at.y}px`;
      el.style.setProperty("--size", `${size * scale}px`);
      layer.append(el);
      return el;
    },
  };
}
// Props are invisible except while one of their animations runs.
const act = (el, frames, delay, duration, easing = "linear") =>
  el.animate(frames, { delay, duration, easing });

// An arc through the air, drawn at its landing point. It swells at the top, as
// if it came up toward you.
const ARC_STEPS = 16;
function arcFrames(from, to, { lift, spin = 0, swell = 0.45, start = 0.55 }) {
  return times(ARC_STEPS + 1, (i) => {
    const t = i / ARC_STEPS,
      height = 4 * t * (1 - t);
    return {
      translate: px(
        (from.x - to.x) * (1 - t),
        (from.y - to.y) * (1 - t) - lift * height,
      ),
      rotate: `${(spin * t).toFixed(1)}deg`,
      scale: (start + (1 - start) * t + swell * height).toFixed(3),
      opacity: Math.min(1, t * 9),
    };
  });
}
const liftOf = ({ from, to }) =>
  40 + Math.hypot(from.x - to.x, from.y - to.y) * 0.24;

// Drops and crumbs thrown out from a point, falling as they go.
const FALL_STEPS = 8;
function scatter(stage, prop, options) {
  const { count, delay, reach, scale, shape, at, up = 0.5, turn = 0 } = options;
  times(count, (i) => {
    const angle = (i / count) * Math.PI * 2 + between(-0.25, 0.25),
      speed = reach * between(0.45, 1.05),
      dx = Math.cos(angle) * speed,
      dy = Math.sin(angle) * speed * 0.75 - reach * up,
      spin = between(-turn, turn);
    const el = stage.add(prop, {
      at,
      shape,
      scale: scale * between(0.6, 1.25),
    });
    const frames = times(FALL_STEPS + 1, (step) => {
      const t = step / FALL_STEPS;
      return {
        translate: px(dx * t, dy * t + reach * 1.5 * t * t),
        rotate: `${spin * t}deg`,
        scale: 1 - 0.55 * t * t,
        opacity: t < 0.6 ? 1 : (1 - t) / 0.4,
      };
    });
    act(el, frames, delay, between(520, 860));
  });
}
function shove(struck, delay, strength) {
  if (!struck?.offsetWidth) return;
  struck.animate(
    {
      transform: [0, 1, -0.6, 0.35, -0.15, 0].map(
        (k) =>
          `translate(${k * strength}px, ${Math.abs(k) * strength * 0.5}px)`,
      ),
    },
    { delay, duration: 420, easing: "ease-out", composite: "add" },
  );
}

// Something thrown that bursts, sticks for a moment, then slides away.
const THROW = 640;
function splatter(stage, struck, { prop, crumbs }) {
  act(
    stage.add(prop, { scale: 0.78 }),
    arcFrames(stage.from, stage.to, {
      lift: liftOf(stage),
      spin: between(480, 660) * -stage.side,
    }),
    0,
    THROW,
    "cubic-bezier(0.35, 0.1, 0.75, 0.9)",
  );
  const lean = `${between(-9, 9).toFixed(1)}deg`;
  const stuck = { translate: "0 0", rotate: lean, opacity: 1 };
  act(
    stage.add(`${prop}-splat`, { scale: 1.32 }),
    [
      { ...stuck, scale: 0.3 },
      { ...stuck, scale: 1.16, offset: 0.045 },
      { ...stuck, scale: 0.97, offset: 0.09 },
      { ...stuck, scale: 1, offset: 0.13 },
      { ...stuck, scale: 1, offset: 0.62, easing: FALL },
      { translate: "0 34px", rotate: lean, scale: "0.95 1.1", opacity: 0 },
    ],
    THROW,
    2400,
  );
  scatter(stage, crumbs, {
    count: 14,
    delay: THROW,
    reach: stage.size * 1.05,
    scale: 0.13,
    shape: "crumb",
  });
  shove(struck, THROW, 9 * -stage.side);
  return { landsIn: THROW, lasts: THROW + 2400 };
}

function water(stage, struck) {
  const { size, side, to } = stage;
  const held = { x: to.x + side * size * 0.95, y: to.y - size * 0.5 };
  const arrive = 520,
    tip = 260,
    lands = arrive + tip * 0.75;
  const tipped = `${-112 * side}deg`;
  const pail = stage.add("pail", { at: held });
  act(
    pail,
    arcFrames(stage.from, held, { lift: liftOf(stage) * 0.7, swell: 0.2 }),
    0,
    arrive,
    "ease-out",
  );
  act(
    pail,
    [
      { rotate: "0deg", scale: 1, opacity: 1 },
      { rotate: `${16 * side}deg`, scale: 1.05, opacity: 1, offset: 0.12 },
      { rotate: tipped, scale: 1, opacity: 1, offset: 0.3 },
      { rotate: tipped, scale: 1, opacity: 1, offset: 0.68 },
      {
        rotate: tipped,
        translate: px(side * 24, -26),
        scale: 0.85,
        opacity: 0,
      },
    ],
    arrive,
    1000,
    "ease-in-out",
  );
  // The sheet of water leaving the pail.
  times(9, (i) =>
    act(
      stage.add("drop", { at: held, scale: between(0.2, 0.36) }),
      [
        {
          translate: px(-side * size * 0.3, 0),
          rotate: `${70 * side}deg`,
          scale: 0.6,
          opacity: 0.9,
        },
        {
          translate: px(
            to.x - held.x + between(-0.3, 0.3) * size,
            to.y - held.y + between(-0.3, 0.3) * size,
          ),
          rotate: `${40 * side}deg`,
          scale: 1.2,
          opacity: 1,
        },
      ],
      arrive + tip * 0.45 + i * 16,
      190,
      "ease-in",
    ),
  );
  times(2, (i) => {
    const lean = between(0, 360);
    act(
      stage.add("splash", { scale: 1.75 - i * 0.45 }),
      [
        { rotate: `${lean}deg`, scale: 0.25, opacity: 1 },
        {
          rotate: `${lean + 5}deg`,
          scale: 1,
          opacity: 1,
          offset: 0.24,
          easing: SETTLE,
        },
        { rotate: `${lean + 9}deg`, scale: 1.1, opacity: 0.85, offset: 0.55 },
        { rotate: `${lean + 12}deg`, scale: 1.2, opacity: 0 },
      ],
      lands + i * 130,
      900,
    );
  });
  scatter(stage, "drop", {
    count: 20,
    delay: lands,
    reach: size * 1.35,
    scale: 0.2,
    up: 0.75,
    turn: 40,
  });
  // A last few drips run off.
  times(6, (i) =>
    act(
      stage.add("drop", { scale: 0.17 }),
      [
        {
          translate: px((i - 2.5) * size * 0.2, size * 0.1),
          scale: 0.3,
          opacity: 0,
        },
        {
          translate: px((i - 2.5) * size * 0.2, size * 0.16),
          scale: 1,
          opacity: 1,
          offset: 0.4,
          easing: FALL,
        },
        {
          translate: px((i - 2.5) * size * 0.2, size * 0.95),
          scale: 0.9,
          opacity: 0,
        },
      ],
      lands + 480 + i * 110 + between(0, 80),
      820,
    ),
  );
  shove(struck, lands, 7 * -side);
  return { landsIn: lands, lasts: lands + 2100 };
}

function glow(stage, delay, duration) {
  act(
    stage.add("", { scale: 2.3, shape: "gesture-glow" }),
    [
      { scale: 0.3, rotate: "0deg", opacity: 0 },
      { scale: 1, rotate: "14deg", opacity: 1, offset: 0.22 },
      { scale: 1.06, rotate: "34deg", opacity: 0.9, offset: 0.65 },
      { scale: 1.15, rotate: "50deg", opacity: 0 },
    ],
    delay,
    duration,
  );
}

const TOSS = 700;
function flowers(stage) {
  glow(stage, TOSS - 60, 2100);
  const bouquet = stage.add("flowers", { scale: 1.3 });
  act(
    bouquet,
    arcFrames(stage.from, stage.to, {
      lift: liftOf(stage),
      spin: 360 * -stage.side,
      swell: 0.2,
    }),
    0,
    TOSS,
    "cubic-bezier(0.3, 0.1, 0.5, 1)",
  );
  act(
    bouquet,
    [
      { scale: 1, rotate: "0deg", opacity: 1 },
      { scale: "1.12 0.9", rotate: "0deg", opacity: 1, offset: 0.05 },
      { scale: "0.95 1.07", rotate: "-5deg", opacity: 1, offset: 0.13 },
      { scale: 1, rotate: "4deg", opacity: 1, offset: 0.26 },
      { scale: 1, rotate: "-2deg", opacity: 1, offset: 0.45 },
      { scale: 1, rotate: "0deg", opacity: 1, offset: 0.78 },
      { scale: 0.96, rotate: "0deg", translate: "0 -14px", opacity: 0 },
    ],
    TOSS,
    2100,
    "ease-out",
  );
  times(20, (i) => petalFall(stage, TOSS + i * 55 + between(0, 60)));
  return { landsIn: TOSS, lasts: TOSS + 2900 };
}
const SWAYS = 6;
function petalFall(stage, delay) {
  const { size } = stage;
  const x = between(-1.25, 1.25) * size,
    sway = between(0.1, 0.24) * size,
    phase = between(0, Math.PI * 2),
    spin = between(-200, 200);
  const petal = stage.add("petal", { scale: between(0.13, 0.24) });
  const frames = times(SWAYS + 1, (i) => {
    const t = i / SWAYS;
    return {
      translate: px(
        x + Math.sin(phase + t * 7) * sway,
        size * (-1.25 + 2.35 * t),
      ),
      rotate: `${phase * 57 + spin * t}deg`,
      scale: `${(0.55 + 0.45 * Math.abs(Math.cos(phase + t * 6))).toFixed(2)} 1`,
      opacity: Math.min(1, t * 6, (1 - t) * 3.5),
    };
  });
  act(petal, frames, delay, between(1300, 1750));
}

function thumb(stage, struck) {
  glow(stage, TOSS * 0.85, 1900);
  const hand = stage.add("thumb", { scale: 1.3 });
  act(
    hand,
    arcFrames(stage.from, stage.to, { lift: liftOf(stage) * 0.6, swell: 0.35 }),
    0,
    TOSS,
    "cubic-bezier(0.3, 0.1, 0.5, 1)",
  );
  const lean = 13 * -stage.side;
  act(
    hand,
    [
      { scale: 1, rotate: "0deg", opacity: 1 },
      { scale: 0.86, rotate: `${-lean}deg`, opacity: 1, offset: 0.08 },
      { scale: 1.18, rotate: `${lean}deg`, opacity: 1, offset: 0.2 },
      { scale: 1, rotate: "0deg", opacity: 1, offset: 0.31 },
      { scale: 0.93, rotate: `${-lean / 2}deg`, opacity: 1, offset: 0.4 },
      { scale: 1.09, rotate: `${lean / 2}deg`, opacity: 1, offset: 0.5 },
      { scale: 1, rotate: "0deg", opacity: 1, offset: 0.6 },
      { scale: 1, rotate: "0deg", translate: "0 0", opacity: 1, offset: 0.82 },
      { scale: 1, rotate: "0deg", translate: "0 -18px", opacity: 0 },
    ],
    TOSS,
    1900,
    "ease-in-out",
  );
  scatter(stage, "spark", {
    count: 16,
    delay: TOSS + 260,
    reach: stage.size * 1.2,
    scale: 0.11,
    shape: "crumb",
  });
  shove(struck, TOSS, 4);
  return { landsIn: TOSS, lasts: TOSS + 1900 };
}

// Where the spout ends once the pot leans, from the pot's centre, in pot sizes.
const POT_LEAN = 38,
  SPOUT = { x: -0.44, y: 0.13 },
  TEA_LEVEL = -0.09;
function tea(stage) {
  const { size, side, to, from } = stage;
  const cupSize = 0.95,
    potSize = 1.35;
  const cupAt = { x: to.x, y: to.y + size * 0.2 };
  const potAt = {
    x: cupAt.x - side * SPOUT.x * potSize * size,
    y: cupAt.y - size * 1.0,
  };
  const spoutY = potAt.y + SPOUT.y * potSize * size,
    surfaceY = cupAt.y + TEA_LEVEL * cupSize * size;
  const slide = 560,
    pour = slide + 520,
    pouring = 1050,
    end = pour + pouring;
  const cup = stage.add("teacup", { at: cupAt, scale: cupSize });
  act(
    cup,
    arcFrames(from, cupAt, { lift: 18, swell: 0.08, start: 0.7 }),
    0,
    slide,
    SETTLE,
  );
  act(
    cup,
    [
      { translate: "0 0", scale: 1, opacity: 1 },
      { translate: "0 0", scale: 1, opacity: 1, offset: 0.86 },
      { translate: "0 -10px", scale: 0.97, opacity: 0 },
    ],
    slide,
    end - slide + 1000,
  );
  const upright = { scale: `${side} 1`, rotate: "0deg" },
    leaning = { scale: `${side} 1`, rotate: `${-POT_LEAN * side}deg` };
  const total = end - slide + 700;
  const share = (ms) => (ms - slide + 160) / total;
  act(
    stage.add("teapot", { at: potAt, scale: potSize }),
    [
      { ...upright, translate: px(side * 34, -20), opacity: 0 },
      {
        ...upright,
        translate: "0 0",
        opacity: 1,
        offset: share(slide + 140),
        easing: "ease-in-out",
      },
      { ...leaning, translate: "0 0", opacity: 1, offset: share(pour) },
      {
        ...leaning,
        translate: "0 0",
        opacity: 1,
        offset: share(end),
        easing: "ease-in-out",
      },
      { ...upright, translate: "0 0", opacity: 1, offset: share(end + 300) },
      { ...upright, translate: px(side * 26, -16), opacity: 0 },
    ],
    slide - 160,
    total,
  );
  const stream = stage.add("", {
    at: { x: cupAt.x, y: spoutY },
    shape: "tea-stream",
  });
  stream.style.height = `${surfaceY - spoutY}px`;
  act(
    stream,
    [
      { clipPath: "inset(0 0 100% 0)", opacity: 1 },
      { clipPath: "inset(0 0 0 0)", opacity: 1, offset: 0.13 },
      { clipPath: "inset(0 0 0 0)", opacity: 1, offset: 0.88 },
      { clipPath: "inset(100% 0 0 0)", opacity: 1 },
    ],
    pour - 30,
    pouring,
  );
  times(5, (i) => {
    const drift = between(-0.16, 0.16) * size;
    act(
      stage.add("", {
        at: { x: cupAt.x + (i - 2) * size * 0.12, y: surfaceY },
        shape: "tea-steam",
        scale: 0.42,
      }),
      [
        { translate: "0 0", scale: 0.5, opacity: 0 },
        {
          translate: px(drift, -size * 0.35),
          scale: 1,
          opacity: 0.9,
          offset: 0.4,
        },
        { translate: px(-drift, -size * 0.95), scale: 1.7, opacity: 0 },
      ],
      pour + 260 + i * 190,
      1500,
      "ease-out",
    );
  });
  return { landsIn: pour, lasts: end + 1300 };
}

const PLAYS = {
  egg: (stage, struck) =>
    splatter(stage, struck, { prop: "egg", crumbs: "shell" }),
  tomato: (stage, struck) =>
    splatter(stage, struck, { prop: "tomato", crumbs: "pulp" }),
  water,
  flowers,
  thumb,
  tea,
};
const STILL_LIFE = {
  egg: "egg-splat",
  tomato: "tomato-splat",
  water: "splash",
  flowers: "flowers",
  thumb: "thumb",
  tea: "teacup",
};
const LANDING_CUES = {
  egg: "splat",
  tomato: "splat",
  water: "splash",
  flowers: "gift",
  thumb: "gift",
  tea: "pour",
};
function fadeThrough(stage, id) {
  act(
    stage.add(STILL_LIFE[id], { scale: 1.3 }),
    [
      { opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { opacity: 1, offset: 0.8 },
      { opacity: 0 },
    ],
    0,
    1900,
  );
  return { landsIn: 0, lasts: 1900 };
}

// Returns how long until it lands, in milliseconds. A hidden page skips the
// show, since its animations would only start when you came back.
export function playGesture({ id, from, to, struck, cue }) {
  if (document.hidden) return 0;
  const stage = createStage({ from, to });
  const still = reducedMotion();
  const { landsIn, lasts } = still
    ? fadeThrough(stage, id)
    : PLAYS[id](stage, struck);
  if (!still) cue("throw");
  cue(LANDING_CUES[id], landsIn / 1000);
  setTimeout(() => stage.layer.remove(), lasts + 100);
  return landsIn;
}
