/** The back of a Guandan card: a cinnabar lattice framed in paper, with the 掼 seal at its heart. */
export function CardBack({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`card-back block rounded-card p-[5px] shadow-card ${className}`}>
      <span className="card-back-lattice relative flex size-full items-center justify-center rounded-chip">
        <span className="flex size-[42%] items-center justify-center rounded-full bg-card-face font-han text-lead font-black text-accent">
          掼
        </span>
      </span>
    </span>
  );
}
