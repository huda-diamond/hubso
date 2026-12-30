// The Hubso mark: the AI symbol (✦) with its soft glow. The same mark is used everywhere:
// the menu, the input box, Hubso's answers and the footer.
// active = the glow turns faster (while the AI works or you type). All motion stops with reduced motion.
import { SparkleIcon } from "./icons";

export function HubsoMark({ size = 36, active = false, animated }: { size?: number; active?: boolean; animated?: boolean }) {
  const fast = active || animated;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden>
      <span className={`ai-orb absolute inset-0 rounded-full ${fast ? "ai-orb-fast opacity-95" : "opacity-60"}`} />
      <span className="relative grid h-[82%] w-[82%] place-items-center rounded-full bg-[#0a0a12] ring-1 ring-indigo-400/60">
        <SparkleIcon className={`h-[55%] w-[55%] transition-colors duration-300 ${fast ? "text-white" : "text-indigo-100"}`} />
      </span>
    </span>
  );
}
