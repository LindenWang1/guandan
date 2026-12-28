// The sounds of the table, made on the spot: cards snapping onto felt, a
// knuckle on wood for a pass, plucked strings for your turn. No downloads and
// no background music. Each cue is a list of voices; times are in seconds and
// levels run from 0 to 1.

const PENTATONIC = [293.66, 329.63, 392, 440, 523.25, 587.33, 783.99];
const pluck = (note, at, level) => ({
  voice: "pluck",
  hz: PENTATONIC[note],
  at,
  level,
});
const snap = (at, level, hz = 2600) => ({
  voice: "noise",
  hz,
  at,
  level,
  length: 0.05,
});
const thump = (at, level, from, to, length) => ({
  voice: "thump",
  at,
  level,
  from,
  to,
  length,
});
const knock = (at, level) => [
  thump(at, level, 310, 170, 0.07),
  { ...snap(at, level * 0.35, 900), length: 0.025 },
];
const tock = (at, level, hz) => thump(at, level, hz, hz * 0.8, 0.06);
const riffle = Array.from({ length: 27 }, (_, i) =>
  snap(i * 0.036, 0.24 + (i % 3) * 0.06, 2200 + ((i * 7) % 5) * 260),
);

export const cues = Object.freeze({
  select: [{ ...snap(0, 0.22, 3400), length: 0.022 }],
  card: [snap(0, 0.42), thump(0.004, 0.3, 190, 90, 0.09)],
  pass: [...knock(0, 0.3), ...knock(0.13, 0.22)],
  turn: [pluck(3, 0, 0.3), pluck(5, 0.11, 0.26)],
  deal: riffle,
  bomb: [
    snap(0, 0.6, 1500),
    thump(0, 0.95, 150, 34, 0.75),
    { voice: "noise", hz: 240, at: 0.02, level: 0.7, length: 0.6 },
    pluck(0, 0.1, 0.24),
    pluck(4, 0.16, 0.2),
  ],
  // A wooden clapper: someone is running low, then on their last cards.
  low: [tock(0, 0.26, 760), tock(0.14, 0.2, 760)],
  last: [0, 0.1, 0.2].map((at) => tock(at, 0.32, 1020)),
  loss: [2, 1, 0].map((note, i) => pluck(note, i * 0.22, 0.26)),
  // Things sent across the table: the throw, then how each one lands.
  throw: [
    { voice: "noise", hz: 700, at: 0, level: 0.12, length: 0.16 },
    { voice: "noise", hz: 1500, at: 0.1, level: 0.14, length: 0.22 },
  ],
  splat: [
    snap(0, 0.5, 1900),
    thump(0, 0.55, 240, 60, 0.14),
    { voice: "noise", hz: 480, at: 0.015, level: 0.5, length: 0.2 },
    { voice: "noise", hz: 900, at: 0.09, level: 0.16, length: 0.14 },
  ],
  splash: [
    { voice: "noise", hz: 1100, at: 0, level: 0.55, length: 0.42 },
    { voice: "noise", hz: 3200, at: 0.05, level: 0.3, length: 0.6 },
    ...[0.42, 0.58, 0.71, 0.9].map((at, i) =>
      thump(at, 0.13, 620 + i * 130, 1050 + i * 160, 0.05),
    ),
  ],
  gift: [2, 4, 6].map((note, i) => pluck(note, i * 0.08, 0.26)),
  pour: Array.from({ length: 15 }, (_, i) =>
    thump(
      i * 0.068,
      0.1,
      380 + i * 26,
      560 + ((i * 5) % 4) * 60 + i * 26,
      0.06,
    ),
  ),
  win: [0, 2, 3, 4, 5, 6].map((note, i) => pluck(note, i * 0.1, 0.32)),
});

// Leaves room for a bomb and a win to ring out together without clipping.
const HEADROOM = 0.55;
const NOISE_SECONDS = 1;
const PLUCK_SECONDS = 1.4;
// Noise and plucked strings are worked out once for each audio context.
const buffers = new WeakMap();
function cached(audio, key, make) {
  if (!buffers.has(audio)) buffers.set(audio, new Map());
  const made = buffers.get(audio);
  if (!made.has(key)) made.set(key, make());
  return made.get(key);
}
function bufferOf(audio, seconds, fill) {
  const length = Math.floor(audio.sampleRate * seconds);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  fill(buffer.getChannelData(0));
  return buffer;
}
const whiteNoise = (audio) =>
  cached(audio, "noise", () =>
    bufferOf(audio, NOISE_SECONDS, (data) => {
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }),
  );
// A burst of noise circling a short delay settles into a plucked string.
const string = (audio, hz) =>
  cached(audio, hz, () =>
    bufferOf(audio, PLUCK_SECONDS, (data) => {
      const period = Math.round(audio.sampleRate / hz);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const fresh = i < period;
        const now = fresh ? Math.random() * 2 - 1 : data[i - period];
        data[i] = fresh ? (now + last) / 2 : 0.996 * (0.5 * now + 0.5 * last);
        last = fresh ? now : data[i - period];
      }
    }),
  );

function playBuffer(audio, buffer, start, length) {
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.start(start);
  source.stop(start + length);
  return source;
}
// Each voice returns the nodes from its source to its last filter.
const VOICES = {
  pluck: (audio, { hz }, start) => [
    playBuffer(audio, string(audio, hz), start, PLUCK_SECONDS),
  ],
  noise: (audio, { hz, length }, start) => {
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 0.8;
    return [playBuffer(audio, whiteNoise(audio), start, length + 0.02), filter];
  },
  thump: (audio, { from, to, length }, start) => {
    const oscillator = audio.createOscillator();
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
    return [oscillator];
  },
};
function sing(audio, note, start, volume) {
  const nodes = VOICES[note.voice](audio, note, start);
  const gain = audio.createGain();
  const length = note.length ?? PLUCK_SECONDS;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(note.level * volume, start + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  const chain = [...nodes, gain];
  chain.reduce((from, to) => (from.connect(to), to));
  gain.connect(audio.destination);
  nodes[0].onended = () => chain.forEach((node) => node.disconnect());
}
export function playCue(audio, kind, volume = 50, delay = 0) {
  if (audio?.state !== "running" || !(volume > 0)) return false;
  const notes = Object.hasOwn(cues, kind) && cues[kind];
  if (!notes) return false;
  for (const note of notes)
    sing(
      audio,
      note,
      audio.currentTime + delay + note.at,
      (HEADROOM * Math.min(100, volume)) / 100,
    );
  return true;
}
