import { formatTimeLeft } from "../lib/format";
import { useNow } from "../hooks/useNow";

/** Live "time remaining" label that ticks every second. */
export function Countdown({ endMs, className }: { endMs: number; className?: string }) {
  const now = useNow(1000);
  return <span className={className}>{formatTimeLeft(endMs, now)}</span>;
}
