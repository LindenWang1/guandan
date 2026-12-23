// Runs a Hand Review in a worker, or in short slices on the page where a
// worker cannot start (the single-file demo).
import { reviewHand, reviewInput } from "./hand-review.js";

// Long enough to get through the work, short enough to keep the page smooth.
const SLICE_MS = 10;
const nextTask = () => new Promise((resolve) => setTimeout(resolve));

async function runInSlices(input, { onProgress, stopped }) {
  const work = reviewHand(input);
  let step = work.next();
  while (!step.done && !stopped()) {
    const pauseAt = performance.now() + SLICE_MS;
    while (!step.done && performance.now() < pauseAt) step = work.next();
    if (!step.done) onProgress(step.value);
    await nextTask();
  }
  return step.done ? step.value : null;
}
function runInWorker(worker, input, onProgress) {
  return new Promise((resolve, reject) => {
    worker.onerror = reject;
    worker.onmessage = ({ data }) =>
      data.review ? resolve(data.review) : onProgress(data.progress);
    worker.postMessage(input);
  });
}
function startWorker() {
  try {
    return new Worker(new URL("./review-worker.js", import.meta.url), {
      type: "module",
    });
  } catch {
    return null;
  }
}

// Starts at once. `done` resolves to the review, or to null once stopped.
export function startReview(game, onProgress = () => {}) {
  const input = reviewInput(game);
  const worker = startWorker();
  let isStopped = false,
    stopWaiting;
  const stoppedEarly = new Promise((resolve) => (stopWaiting = resolve));
  const slices = () =>
    runInSlices(input, { onProgress, stopped: () => isStopped });
  const work = worker
    ? runInWorker(worker, input, onProgress).catch(slices)
    : slices();
  const done = Promise.race([work, stoppedEarly]).finally(() =>
    worker?.terminate(),
  );
  const stop = () => {
    isStopped = true;
    stopWaiting(null);
  };
  return { done, stop };
}
