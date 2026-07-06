import { THRESHOLDS, VOTE_DURATION_MS } from "../config";

/* ----------------------------- Parsed on-chain shapes ---------------------- */
// These mirror the BCS structs emitted by `@mysten/codegen` (see src/contracts).

export type VoteKind = "Yes" | "No" | "NoWithVeto" | "Abstain";
export type ResultKind = "Pending" | "Passed" | "NotPassed" | "Vetoed";

interface Enum<T extends string> {
  $kind: T;
}
interface VecMap<K, V> {
  contents: { key: K; value: V }[];
}

export interface ParsedValidatorVote {
  vote: Enum<VoteKind> | null;
  total_staker_votes: VecMap<Enum<VoteKind>, string>;
}

export interface ParsedProposal {
  id: string;
  title: string;
  description: string;
  validator_votes: VecMap<string, ParsedValidatorVote>;
  proposer: string;
  active_data: {
    result: Enum<ResultKind>;
    end_timestamp_ms: string;
    fee: { value: string };
  } | null;
}

export interface ParsedProgress {
  yes: string;
  no: string;
  abstain: string;
  no_with_veto: string;
  total_stake: string;
}

/* --------------------------------- Vote metadata --------------------------- */

/** Display order matches the on-chain options (Cosmos-style). */
export const VOTE_KINDS: VoteKind[] = ["Yes", "No", "NoWithVeto", "Abstain"];

export const VOTE_META: Record<
  VoteKind,
  { label: string; bar: string; text: string; dot: string; chip: string }
> = {
  Yes: {
    label: "Yes",
    bar: "bg-vote-yes",
    text: "text-vote-yes",
    dot: "bg-vote-yes",
    chip: "bg-vote-yes/15 text-vote-yes",
  },
  No: {
    label: "No",
    bar: "bg-vote-no",
    text: "text-vote-no",
    dot: "bg-vote-no",
    chip: "bg-vote-no/15 text-vote-no",
  },
  NoWithVeto: {
    label: "No with Veto",
    bar: "bg-vote-veto",
    text: "text-vote-veto",
    dot: "bg-vote-veto",
    chip: "bg-vote-veto/15 text-vote-veto",
  },
  Abstain: {
    label: "Abstain",
    bar: "bg-vote-abstain",
    text: "text-vote-abstain",
    dot: "bg-vote-abstain",
    chip: "bg-vote-abstain/15 text-vote-abstain",
  },
};

export function progressAmount(p: ParsedProgress, kind: VoteKind): bigint {
  switch (kind) {
    case "Yes":
      return BigInt(p.yes);
    case "No":
      return BigInt(p.no);
    case "NoWithVeto":
      return BigInt(p.no_with_veto);
    case "Abstain":
      return BigInt(p.abstain);
  }
}

/* --------------------------------- Phase / status -------------------------- */

export type Phase =
  | { kind: "pre-vote" }
  | { kind: "active"; endMs: number; startMs: number }
  | { kind: "ended"; endMs: number; startMs: number }
  | { kind: "finalized"; result: ResultKind; endMs: number; startMs: number };

export function getPhase(proposal: ParsedProposal, now = Date.now()): Phase {
  const data = proposal.active_data;
  if (!data) return { kind: "pre-vote" };
  const endMs = Number(data.end_timestamp_ms);
  const startMs = endMs - VOTE_DURATION_MS;
  if (data.result.$kind !== "Pending") {
    return { kind: "finalized", result: data.result.$kind, endMs, startMs };
  }
  return now < endMs
    ? { kind: "active", endMs, startMs }
    : { kind: "ended", endMs, startMs };
}

/** Whether new votes can still be cast (`proposal::is_voting_enabled`). */
export function isVotingOpen(phase: Phase): boolean {
  return phase.kind === "pre-vote" || phase.kind === "active";
}

/** List priority: live/actionable proposals first, finished next, drafts last. */
export function phaseRank(phase: Phase): number {
  switch (phase.kind) {
    case "active":
      return 0;
    case "ended":
      return 1;
    case "finalized":
      return 2;
    case "pre-vote":
      return 3;
  }
}

/* --------------------------------- Outcome / standing ---------------------- */

export type Standing = "pass" | "veto" | "fail" | "pending";

/**
 * The outcome the contract would assign right now, derived purely from the
 * `progress` tally + the on-chain thresholds — no re-tallying of raw votes.
 */
export function getStanding(p: ParsedProgress): {
  standing: Standing;
  canFinalizeEarly: boolean;
} {
  const total = BigInt(p.total_stake);
  const yes = BigInt(p.yes);
  const veto = BigInt(p.no_with_veto);
  const against = BigInt(p.no) + BigInt(p.abstain) + veto;

  const passed = yes * BigInt(THRESHOLDS.pass.den) > total * BigInt(THRESHOLDS.pass.num);
  const vetoed = veto * BigInt(THRESHOLDS.veto.den) > total * BigInt(THRESHOLDS.veto.num);
  const failed = against * BigInt(THRESHOLDS.fail.den) > total * BigInt(THRESHOLDS.fail.num);

  const standing: Standing = vetoed ? "veto" : passed ? "pass" : failed ? "fail" : "pending";
  return { standing, canFinalizeEarly: passed || vetoed || failed };
}

/** A single label describing where the proposal stands, for badges/headers. */
export function statusLabel(
  phase: Phase,
  standing: Standing | null,
): { label: string; tone: "yes" | "no" | "veto" | "neutral" | "info" } {
  if (phase.kind === "finalized") {
    switch (phase.result) {
      case "Passed":
        return { label: "Passed", tone: "yes" };
      case "Vetoed":
        return { label: "Vetoed", tone: "veto" };
      default:
        return { label: "Not passed", tone: "no" };
    }
  }
  if (phase.kind === "pre-vote") return { label: "Pre-vote", tone: "info" };
  if (phase.kind === "ended") return { label: "Awaiting finalization", tone: "neutral" };
  // active — colour by current standing
  switch (standing) {
    case "pass":
      return { label: "Active · Passing", tone: "yes" };
    case "veto":
      return { label: "Active · Vetoing", tone: "veto" };
    case "fail":
      return { label: "Active · Failing", tone: "no" };
    default:
      return { label: "Active", tone: "info" };
  }
}

/* --------------------------------- Validator rows -------------------------- */

export interface ValidatorMeta {
  address: string;
  name: string;
  imageUrl?: string;
  stake: bigint;
  votingPower: bigint;
}

export interface StakerOverride {
  kind: VoteKind;
  amount: bigint;
}

export interface ValidatorRow {
  meta: ValidatorMeta;
  /** The validator's own selection (carries `ownWeight`), or null if not cast. */
  vote: VoteKind | null;
  /** stake minus the stake their delegators voted with independently. */
  ownWeight: bigint;
  /** Delegators who voted independently of (often against) their validator. */
  stakerOverrides: StakerOverride[];
  hasActivity: boolean;
}

export function buildValidatorRows(
  proposal: ParsedProposal,
  validators: ValidatorMeta[],
): ValidatorRow[] {
  const byAddress = new Map(
    proposal.validator_votes.contents.map((e) => [e.key, e.value] as const),
  );

  return validators.map((meta) => {
    const v = byAddress.get(meta.address);
    const stakerOverrides: StakerOverride[] = (v?.total_staker_votes.contents ?? [])
      .map((e) => ({ kind: e.key.$kind, amount: BigInt(e.value) }))
      .filter((s) => s.amount > 0n);
    const stakerTotal = stakerOverrides.reduce((acc, s) => acc + s.amount, 0n);
    const vote = v?.vote?.$kind ?? null;
    const ownWeight = meta.stake > stakerTotal ? meta.stake - stakerTotal : 0n;
    return {
      meta,
      vote,
      ownWeight,
      stakerOverrides,
      hasActivity: vote !== null || stakerOverrides.length > 0,
    };
  });
}
