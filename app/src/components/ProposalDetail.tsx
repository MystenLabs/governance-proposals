import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { StatusBadge } from "./StatusBadge";
import { ResultsPanel } from "./ResultsPanel";
import { ValidatorTable } from "./ValidatorTable";
import { VotePanel } from "./VotePanel";
import { Markdown } from "./Markdown";
import { Countdown } from "./Countdown";
import { Address } from "./Address";
import { useProgress, useProposal, useValidators, useDeployment } from "../hooks/queries";
import { getPhase, getStanding, statusLabel } from "../lib/governance";
import { formatDate } from "../lib/format";
import { recordAccess } from "../lib/recent";

function ExplorerLink({ kind, id }: { kind: "object" | "account"; id: string }) {
  const { network } = useDeployment();
  return (
    <Address
      value={id}
      href={`https://suiscan.xyz/${network}/${kind}/${id}`}
      className="text-foreground"
    />
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="py-24 text-center text-sm text-muted-foreground">{children}</div>;
}

export function ProposalDetail({ id }: { id: string }) {
  const proposal = useProposal(id);
  const progress = useProgress(id);
  const validators = useValidators();

  // Only remember ids that actually resolve to a proposal, so a mistyped/random
  // object id never pollutes the "recently accessed" list.
  useEffect(() => {
    if (proposal.data) recordAccess(id);
  }, [id, proposal.data]);

  if (proposal.isPending) {
    return (
      <Centered>
        <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
        Loading proposal…
      </Centered>
    );
  }
  if (proposal.error || !proposal.data) {
    return (
      <Centered>
        This object isn’t a proposal, or doesn’t exist.
        <div className="mt-4">
          <Link to="/" className="text-sui hover:underline">
            ← Back to proposals
          </Link>
        </div>
      </Centered>
    );
  }

  const data = proposal.data;
  const title = data.title;
  const body = data.description;
  const phase = getPhase(data);
  const tally = progress.data ?? null;
  const standingInfo = tally ? getStanding(tally) : null;
  const status = statusLabel(phase, standingInfo?.standing ?? null);
  const totalStake = tally
    ? BigInt(tally.total_stake)
    : (validators.data ?? []).reduce((acc, v) => acc + v.stake, 0n);

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All proposals
      </Link>

      {/* Header */}
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-xl font-semibold leading-snug">{title}</h1>
            <StatusBadge label={status.label} tone={status.tone} />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
            <span>
              Proposer:{" "}
              <ExplorerLink kind="account" id={data.proposer} />
            </span>
            <span>
              Object: <ExplorerLink kind="object" id={id} />
            </span>
            {phase.kind === "active" && <Countdown endMs={phase.endMs} />}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {tally ? (
            <ResultsPanel progress={tally} standing={standingInfo!.standing} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Simulating progress…
                </div>
              </CardContent>
            </Card>
          )}

          {body && (
            <Card>
              <CardHeader>
                <CardTitle>Description</CardTitle>
              </CardHeader>
              <CardContent>
                <Markdown>{body}</Markdown>
              </CardContent>
            </Card>
          )}

          {validators.data ? (
            <ValidatorTable
              proposal={data}
              validators={validators.data}
              totalStake={totalStake}
            />
          ) : (
            <Card>
              <CardContent className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading validators…
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6 lg:sticky lg:top-20">
          <VotePanel
            proposalId={id}
            proposal={data}
            phase={phase}
            standing={standingInfo?.standing ?? null}
            canFinalizeEarly={standingInfo?.canFinalizeEarly ?? false}
            validators={validators.data ?? []}
          />
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {phase.kind === "pre-vote" ? (
                <p className="text-muted-foreground">
                  In pre-vote. Voting is open, but the 14-day window starts only on
                  activation.
                </p>
              ) : (
                <>
                  <Row label="Voting start" value={formatDate(phase.startMs)} />
                  <Row label="Voting end" value={formatDate(phase.endMs)} />
                  {phase.kind === "finalized" && (
                    <Row label="Result" value={status.label} />
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}
