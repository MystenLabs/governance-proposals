import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
  VOTE_META,
  buildValidatorRows,
  type ParsedProposal,
  type ValidatorMeta,
  type ValidatorRow,
  type VoteKind,
} from "../lib/governance";
import { formatPercent, formatSui, ratio } from "../lib/format";
import { cn } from "../lib/utils";
import { Address } from "./Address";

function Avatar({ row }: { row: ValidatorRow }) {
  const { imageUrl, name } = row.meta;
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        className="h-8 w-8 shrink-0 rounded-full bg-secondary object-cover"
        onError={(e) => (e.currentTarget.style.visibility = "hidden")}
      />
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium uppercase text-muted-foreground">
      {name.replace(/^0x/, "").slice(0, 2)}
    </span>
  );
}

function VoteChip({ vote }: { vote: VoteKind | null }) {
  if (!vote) {
    return <span className="text-xs text-muted-foreground">Have not voted</span>;
  }
  return (
    <span
      className={cn(
        "inline-flex rounded-sm px-2 py-0.5 text-xs font-medium",
        VOTE_META[vote].chip,
      )}
    >
      {VOTE_META[vote].label}
    </span>
  );
}

export function ValidatorTable({
  proposal,
  validators,
  totalStake,
}: {
  proposal: ParsedProposal;
  validators: ValidatorMeta[];
  totalStake: bigint;
}) {
  const [query, setQuery] = useState("");

  const rows = useMemo(
    () => buildValidatorRows(proposal, validators),
    [proposal, validators],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = q
      ? rows.filter(
          (r) =>
            r.meta.name.toLowerCase().includes(q) ||
            r.meta.address.toLowerCase().includes(q),
        )
      : rows;
    // Voters first, then by stake weight.
    return [...matched].sort((a, b) => {
      if (a.hasActivity !== b.hasActivity) return a.hasActivity ? -1 : 1;
      return b.meta.stake > a.meta.stake ? 1 : -1;
    });
  }, [rows, query]);

  const votedCount = rows.filter((r) => r.hasActivity).length;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>Validators</CardTitle>
        <span className="text-xs text-muted-foreground">
          {votedCount} of {rows.length} participated
        </span>
      </CardHeader>
      <CardContent>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search validators…"
            className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="max-h-120 divide-y divide-border overflow-y-auto rounded-lg border">
          {filtered.map((row) => (
            <div key={row.meta.address} className="flex items-center gap-3 px-3 py-2.5">
              <Avatar row={row} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{row.meta.name}</div>
                <div className="text-xs text-muted-foreground">
                  <Address value={row.meta.address} />
                </div>
                {row.stakerOverrides.length > 0 && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-muted-foreground">delegators:</span>
                    {row.stakerOverrides.map((s) => (
                      <span
                        key={s.kind}
                        className={cn(
                          "rounded-sm px-1.5 py-0.5 font-medium",
                          VOTE_META[s.kind].chip,
                        )}
                      >
                        {formatSui(s.amount)} {VOTE_META[s.kind].label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <VoteChip vote={row.vote} />
                <span className="text-xs tabular-nums text-muted-foreground">
                  {formatSui(row.meta.stake)} · {formatPercent(ratio(row.meta.stake, totalStake))}
                </span>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="px-3 py-8 text-center text-sm text-muted-foreground">
              No validators match “{query}”.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
