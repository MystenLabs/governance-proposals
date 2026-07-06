const SUI = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const SUI_COMPACT = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

function toSui(mist: bigint | string | number): number {
  return Number(BigInt(mist)) / 1e9;
}

/** Render a MIST amount as SUI (compact by default, e.g. `6.83B`). */
export function formatSui(
  mist: bigint | string | number,
  { compact = true }: { compact?: boolean } = {},
): string {
  const sui = toSui(mist);
  return `${(compact ? SUI_COMPACT : SUI).format(sui)} SUI`;
}

/** `0x1234…cdef` */
export function shortAddress(address: string, lead = 6, tail = 4): string {
  if (address.length <= lead + tail + 2) return address;
  return `${address.slice(0, lead)}…${address.slice(-tail)}`;
}

/** A ratio in `[0, 1]` rendered as a percentage. */
export function formatPercent(ratio: number, digits = 1): string {
  if (!Number.isFinite(ratio)) return "0%";
  return `${(ratio * 100).toFixed(digits)}%`;
}

export function ratio(part: bigint, total: bigint): number {
  if (total === 0n) return 0;
  return Number(part) / Number(total);
}

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * Human "time remaining", counted down to the minute (and seconds within the
 * last hour), e.g. `3d 4h 12m left`, `5m 09s left`, or `Ended`. Pass a live
 * `now` (see `useNow`) to make it tick.
 */
export function formatTimeLeft(endMs: number, now = Date.now()): string {
  const diff = endMs - now;
  if (diff <= 0) return "Ended";
  const d = Math.floor(diff / 86_400_000);
  const h = Math.floor((diff % 86_400_000) / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1_000);
  if (d > 0) return `${d}d ${h}h ${m}m left`;
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m ${String(s).padStart(2, "0")}s left`;
}
