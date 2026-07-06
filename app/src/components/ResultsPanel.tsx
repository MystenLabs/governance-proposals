import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
  VOTE_KINDS,
  VOTE_META,
  progressAmount,
  type ParsedProgress,
  type Standing,
} from "../lib/governance";
import { THRESHOLDS } from "../config";
import { formatPercent, formatSui, ratio } from "../lib/format";
import { cn } from "../lib/utils";

const STANDING_NOTE: Record<Standing, string> = {
  pass: "Passing — Yes is above the 2/3 threshold.",
  veto: "Vetoing — No with Veto is above the 1/3 threshold.",
  fail: "Failing — No / Abstain / Veto is above the 1/2 threshold.",
  pending: "No threshold reached yet.",
};

const PASS_PCT = (THRESHOLDS.pass.num / THRESHOLDS.pass.den) * 100;

export function ResultsPanel({
  progress,
  standing,
}: {
  progress: ParsedProgress;
  standing: Standing;
}) {
  const total = BigInt(progress.total_stake);
  const voted = VOTE_KINDS.reduce((acc, k) => acc + progressAmount(progress, k), 0n);
  const participation = ratio(voted, total);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>Results</CardTitle>
        <span className="text-xs text-muted-foreground">{STANDING_NOTE[standing]}</span>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Stacked participation bar with a 2/3 pass marker. */}
        <div>
          <div className="relative h-3 w-full overflow-hidden rounded-sm bg-muted">
            <div className="flex h-full w-full">
              {VOTE_KINDS.map((k) => {
                const pct = ratio(progressAmount(progress, k), total) * 100;
                return (
                  <div
                    key={k}
                    className={cn("h-full", VOTE_META[k].bar)}
                    style={{ width: `${pct}%` }}
                  />
                );
              })}
            </div>
            <div
              className="absolute top-[-2px] h-[calc(100%+4px)] w-0.5 bg-foreground/70"
              style={{ left: `${PASS_PCT}%` }}
              title="2/3 pass threshold"
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>{formatPercent(participation)} of stake voted</span>
            <span>{formatSui(total)} total stake</span>
          </div>
        </div>

        {/* Per-option breakdown. */}
        <div className="space-y-3">
          {VOTE_KINDS.map((k) => {
            const amount = progressAmount(progress, k);
            const pct = ratio(amount, total);
            const meta = VOTE_META[k];
            return (
              <div key={k}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className={cn("h-2.5 w-2.5 rounded-full", meta.dot)} />
                    {meta.label}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    <span className="text-foreground">{formatSui(amount)}</span>{" "}
                    · {formatPercent(pct)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-sm bg-muted">
                  <div
                    className={cn("h-full", meta.bar)}
                    style={{ width: `${Math.max(pct * 100, 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
