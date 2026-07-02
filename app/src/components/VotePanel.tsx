import { ConnectButton } from "@mysten/dapp-kit-react/ui";
import { useCurrentAccount } from "@mysten/dapp-kit-react";
import { ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { ValidatorPtb } from "./ValidatorPtb";
import {
  VOTE_KINDS,
  VOTE_META,
  isVotingOpen,
  type ParsedProposal,
  type Phase,
  type Standing,
  type ValidatorMeta,
  type VoteKind,
} from "../lib/governance";
import { ACTIVATION_FEE_MIST } from "../config";
import { formatSui } from "../lib/format";
import { Address } from "./Address";
import { cn } from "../lib/utils";
import { useDeployment, useOwnedStakedSui, useVotingStakes } from "../hooks/queries";
import {
  useActivateProposal,
  useFinalizeProposal,
  useRemoveStakerVote,
  useUnwrapStake,
  useVoteAsStaker,
  useVoteAsValidator,
  useWithdrawFee,
  useWrapStake,
} from "../hooks/mutations";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 border-t pt-4 first:border-t-0 first:pt-0">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </div>
  );
}

function VoteButtons({
  current,
  disabled,
  onVote,
}: {
  current?: VoteKind | null;
  disabled?: boolean;
  onVote: (vote: VoteKind) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {VOTE_KINDS.map((kind) => (
        <Button
          key={kind}
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => onVote(kind)}
          className={cn(current === kind && "ring-2 ring-ring")}
        >
          <span className={cn("h-2 w-2 rounded-full", VOTE_META[kind].dot)} />
          {VOTE_META[kind].label}
        </Button>
      ))}
    </div>
  );
}

function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p className="text-xs text-destructive-foreground">
      {error instanceof Error ? error.message : "Something went wrong"}
    </p>
  );
}

export function VotePanel({
  proposalId,
  proposal,
  phase,
  canFinalizeEarly,
  validators,
}: {
  proposalId: string;
  proposal: ParsedProposal;
  phase: Phase;
  standing: Standing | null;
  canFinalizeEarly: boolean;
  validators: ValidatorMeta[];
}) {
  const account = useCurrentAccount();
  const { deployment } = useDeployment();
  const votingStakes = useVotingStakes();
  const ownedStakes = useOwnedStakedSui();

  const voteValidator = useVoteAsValidator(proposalId);
  const voteStaker = useVoteAsStaker(proposalId);
  const removeStaker = useRemoveStakerVote(proposalId);
  const unwrap = useUnwrapStake();
  const activate = useActivateProposal(proposalId);
  const finalizeTx = useFinalizeProposal(proposalId);
  const withdraw = useWithdrawFee(proposalId);
  const wrap = useWrapStake();

  const open = isVotingOpen(phase);

  if (!account) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Participate</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Connect your wallet to vote or manage this proposal.
            </p>
            <ConnectButton />
          </div>
          {open && deployment && (
            <Section title="Vote as a validator without a web wallet">
              <ValidatorPtb
                proposalId={proposalId}
                packageId={deployment.packageId}
                proposal={proposal}
                validators={validators}
              />
            </Section>
          )}
        </CardContent>
      </Card>
    );
  }

  const isProposer = account.address === proposal.proposer;
  const myValidatorVote =
    proposal.validator_votes.contents.find((e) => e.key === account.address)?.value.vote
      ?.$kind ?? null;
  const isValidator = validators.some((v) => v.address === account.address);

  // VotingStakes already wrapped, and raw StakedSui that could still be wrapped.
  const stakes = votingStakes.data ?? [];
  const wrappable = ownedStakes.data ?? [];

  const canFinalize = phase.kind === "ended" || (phase.kind === "active" && canFinalizeEarly);
  const showWithdraw = phase.kind === "finalized" && phase.result === "Passed" && isProposer;
  const stakeBusy = voteStaker.isPending || removeStaker.isPending || unwrap.isPending;

  const showValidatorVote = open && isValidator;
  const showStakes = stakes.length > 0;
  const showWrap = open && wrappable.length > 0;
  const showNoEligibility =
    open && !isValidator && stakes.length === 0 && wrappable.length === 0;
  const showPtb = open && !!deployment;
  const showActivate = phase.kind === "pre-vote" && isProposer;

  // Nothing actionable for this account on this proposal — skip the empty card.
  if (
    !showValidatorVote &&
    !showStakes &&
    !showWrap &&
    !showNoEligibility &&
    !showPtb &&
    !showActivate &&
    !canFinalize &&
    !showWithdraw
  ) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Participate</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {showValidatorVote && (
          <Section title="Vote as validator">
            {myValidatorVote ? (
              <p className="text-sm text-muted-foreground">
                You voted{" "}
                <span className={VOTE_META[myValidatorVote].text}>
                  {VOTE_META[myValidatorVote].label}
                </span>
                . Validators can’t change their vote.
              </p>
            ) : (
              <>
                <VoteButtons
                  disabled={voteValidator.isPending}
                  onVote={(vote) => voteValidator.mutate(vote)}
                />
                <ErrorNote error={voteValidator.error} />
              </>
            )}
          </Section>
        )}

        {showStakes && (
          <Section title="Your voting stakes">
            <div className="space-y-3">
              {stakes.map((s) => {
                const current = s.votedOptions[proposalId] ?? null;
                const proposalIds = Object.keys(s.votedOptions);
                return (
                  <div key={s.id} className="space-y-2 rounded-lg border p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        {formatSui(s.principal)} ·
                        <Address value={s.validatorAddress} />
                      </span>
                      {current && (
                        <span
                          className={cn(
                            "rounded-sm px-1.5 py-0.5 font-medium",
                            VOTE_META[current].chip,
                          )}
                        >
                          {VOTE_META[current].label}
                        </span>
                      )}
                    </div>

                    {open && !current && (
                      <VoteButtons
                        disabled={stakeBusy}
                        onVote={(vote) => voteStaker.mutate({ stakeId: s.id, vote })}
                      />
                    )}

                    <div className="flex items-center justify-between gap-2">
                      {open && current ? (
                        <button
                          className="text-xs text-destructive-foreground hover:underline disabled:opacity-50"
                          disabled={stakeBusy}
                          onClick={() => removeStaker.mutate(s.id)}
                        >
                          Remove vote
                        </button>
                      ) : (
                        <span />
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={stakeBusy}
                        loading={unwrap.isPending && unwrap.variables?.stakeId === s.id}
                        onClick={() => unwrap.mutate({ stakeId: s.id, proposalIds })}
                      >
                        Unwrap
                      </Button>
                    </div>

                    {proposalIds.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Unwrapping will remove all votes across all proposals you&apos;ve voted for.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <ErrorNote error={voteStaker.error || removeStaker.error || unwrap.error} />
          </Section>
        )}

        {showWrap && (
          <Section title="Stake → voting power">
            <p className="text-xs text-muted-foreground">
              Wrap a StakedSui object into a VotingStake to vote independently of your
              validator.
            </p>
            <div className="space-y-2">
              {wrappable.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                >
                  <span>{formatSui(s.principal)}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={wrap.isPending}
                    loading={wrap.isPending && wrap.variables === s.id}
                    onClick={() => wrap.mutate(s.id)}
                  >
                    Convert
                  </Button>
                </div>
              ))}
            </div>
            <ErrorNote error={wrap.error} />
          </Section>
        )}

        {showNoEligibility && (
          <p className="text-sm text-muted-foreground">
            Only active validators and their stakers can vote. Stake some SUI to a
            validator to participate.
          </p>
        )}

        {open && deployment && (
          <details className="group border-t pt-4">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
              Vote as a validator without a web wallet
              <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="pt-3">
              <ValidatorPtb
                proposalId={proposalId}
                packageId={deployment.packageId}
                proposal={proposal}
                validators={validators}
              />
            </div>
          </details>
        )}

        {showActivate && (
          <Section title="Activate proposal">
            <p className="text-xs text-muted-foreground">
              Locks a {formatSui(ACTIVATION_FEE_MIST, { compact: false })} bond and starts
              the 14-day voting window. Refunded only if the proposal passes.
            </p>
            <Button loading={activate.isPending} onClick={() => activate.mutate()}>
              Activate
            </Button>
            <ErrorNote error={activate.error} />
          </Section>
        )}

        {canFinalize && (
          <Section title="Finalize">
            <p className="text-xs text-muted-foreground">
              {phase.kind === "ended"
                ? "The voting window has ended. Anyone can finalize the result."
                : "An early-resolution threshold has been reached. Finalize now."}
            </p>
            <Button
              variant="secondary"
              loading={finalizeTx.isPending}
              onClick={() => finalizeTx.mutate()}
            >
              Finalize result
            </Button>
            <ErrorNote error={finalizeTx.error} />
          </Section>
        )}

        {showWithdraw && (
          <Section title="Withdraw bond">
            <p className="text-xs text-muted-foreground">
              This proposal passed — reclaim your{" "}
              {formatSui(ACTIVATION_FEE_MIST, { compact: false })} bond.
            </p>
            <Button loading={withdraw.isPending} onClick={() => withdraw.mutate()}>
              Withdraw fee
            </Button>
            <ErrorNote error={withdraw.error} />
          </Section>
        )}
      </CardContent>
    </Card>
  );
}
