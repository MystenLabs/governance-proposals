import { cn } from "../lib/utils";

export type Tone = "yes" | "no" | "veto" | "neutral" | "info";

const TONES: Record<Tone, string> = {
  yes: "bg-vote-yes/15 text-vote-yes border-vote-yes/30",
  no: "bg-vote-no/15 text-vote-no border-vote-no/30",
  veto: "bg-vote-veto/15 text-vote-veto border-vote-veto/30",
  neutral: "bg-secondary text-muted-foreground border-border",
  info: "bg-sui/15 text-sui border-sui/40",
};

export function StatusBadge({ label, tone }: { label: string; tone: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONES[tone],
      )}
    >
      {label}
    </span>
  );
}
