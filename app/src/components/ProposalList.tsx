import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCurrentClient } from "@mysten/dapp-kit-react";
import { useQueries } from "@tanstack/react-query";
import { ChevronRight, Plus, Search } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { StatusBadge } from "./StatusBadge";
import { Countdown } from "./Countdown";
import { proposalQueryOptions, useRegistryProposalIds } from "../hooks/queries";
import {
  getPhase,
  phaseRank,
  statusLabel,
  type ParsedProposal,
} from "../lib/governance";
import { shortAddress } from "../lib/format";
import { useRecentProposals } from "../lib/recent";

interface CardData {
  data?: ParsedProposal;
  pending: boolean;
}

function OpenById() {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const go = () => {
    const id = value.trim();
    if (/^0x[0-9a-fA-F]+$/.test(id)) navigate(`/proposal/${id}`);
  };
  return (
    <div className="relative w-full max-w-xs">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && go()}
        placeholder="Open by object ID…"
        className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </div>
  );
}

function RecentChip({ id, entry }: { id: string; entry?: CardData }) {
  const label = entry?.data ? entry.data.title : shortAddress(id);
  return (
    <Link
      to={`/proposal/${id}`}
      className="inline-flex max-w-64 items-center rounded-sm border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-sui/50 hover:text-foreground"
    >
      <span className="truncate">{label}</span>
    </Link>
  );
}

function ProposalCard({ id, entry }: { id: string; entry: CardData }) {
  if (entry.pending) {
    return <div className="h-18 animate-pulse rounded-xl border bg-card" />;
  }
  if (!entry.data) {
    return (
      <Link
        to={`/proposal/${id}`}
        className="flex w-full items-center justify-between rounded-xl border bg-card px-4 py-3 text-left text-sm text-muted-foreground hover:border-sui/40"
      >
        <span className="font-mono">{shortAddress(id)}</span>
        <span>unavailable</span>
      </Link>
    );
  }

  const phase = getPhase(entry.data);
  const status = statusLabel(phase, null);
  return (
    <Link
      to={`/proposal/${id}`}
      className="group flex w-full items-center gap-4 rounded-xl border bg-card px-4 py-3.5 text-left transition-colors hover:border-sui/50"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{entry.data.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {shortAddress(entry.data.proposer)}
          {phase.kind === "active" && (
            <>
              {" · "}
              <Countdown endMs={phase.endMs} />
            </>
          )}
        </p>
      </div>
      <StatusBadge label={status.label} tone={status.tone} />
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export function ProposalList() {
  const navigate = useNavigate();
  const client = useCurrentClient();
  const registry = useRegistryProposalIds();
  const recent = useRecentProposals();

  // Fetch the union so both the registry list and the recent chips have data.
  const allIds = useMemo(
    () => [...new Set([...(registry.data ?? []), ...recent])],
    [registry.data, recent],
  );
  const results = useQueries({
    queries: allIds.map((id) => proposalQueryOptions(client, id)),
  });
  const byId = useMemo(() => {
    const m = new Map<string, CardData>();
    allIds.forEach((id, i) =>
      m.set(id, { data: results[i]?.data, pending: results[i]?.isPending ?? true }),
    );
    return m;
  }, [allIds, results]);

  // Registry proposals, prioritised: active → awaiting finalization → finalized.
  const registryIds = useMemo(() => {
    return [...(registry.data ?? [])].sort((a, b) => {
      const da = byId.get(a)?.data;
      const db = byId.get(b)?.data;
      const ra = da ? phaseRank(getPhase(da)) : 99;
      const rb = db ? phaseRank(getPhase(db)) : 99;
      return ra - rb;
    });
  }, [registry.data, byId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Proposals</h1>
          <p className="text-sm text-muted-foreground">
            Validator-governed emergency proposals, with per-staker overrides.
          </p>
        </div>
        <Button onClick={() => navigate("/new")}>
          <Plus className="h-4 w-4" /> New proposal
        </Button>
      </div>

      <div className="flex justify-end">
        <OpenById />
      </div>

      {recent.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Recently accessed
          </h2>
          <div className="flex flex-wrap gap-2">
            {recent.slice(0, 8).map((id) => (
              <RecentChip key={id} id={id} entry={byId.get(id)} />
            ))}
          </div>
        </section>
      )}

      {registryIds.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            {registry.isPending
              ? "Loading proposals…"
              : "No active proposals yet. Create one, or open a known proposal by its object ID."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {registryIds.map((id) => (
            <ProposalCard key={id} id={id} entry={byId.get(id) ?? { pending: true }} />
          ))}
        </div>
      )}
    </div>
  );
}
