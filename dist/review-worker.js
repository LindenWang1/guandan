// Works through a Hand Review away from the page, so the table stays smooth.
import { reviewHand } from "./hand-review.js";

const PROGRESS_STEP = 0.02;
self.onmessage = ({ data }) => {
  const work = reviewHand(data);
  let reported = 0;
  let step = work.next();
  for (; !step.done; step = work.next())
    if (step.value >= reported + PROGRESS_STEP) {
      reported = step.value;
      self.postMessage({ progress: reported });
    }
  self.postMessage({ review: step.value });
};
