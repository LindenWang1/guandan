import { AnimatePresence, motion } from "motion/react";
import { Seal } from "../Seal";

/** The red "win" seal, stamped on the felt when your team takes it. */
export function WinningSeal({ shown }: { shown: boolean }) {
  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          initial={{ opacity: 0, scale: 1.6, rotate: -14 }}
          animate={{ opacity: 1, scale: 1, rotate: -6 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          transition={{ type: "spring", duration: 0.4, bounce: 0, delay: 0.5 }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <Seal characters="胜" size={132} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
