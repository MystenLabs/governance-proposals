import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentAccount, useCurrentClient, useDAppKit } from "@mysten/dapp-kit-react";
import { Transaction } from "@mysten/sui/transactions";
import {
  createAndShare,
  finalize,
  removeStakerVote,
  voteAsStaker,
  withdrawFee,
} from "../contracts/voting/proposal";
import { activateProposal } from "../contracts/voting/registry";
import { _new as newVotingStake, destroy, keep } from "../contracts/voting/voting_stake";
import { ACTIVATION_FEE_MIST } from "../config";
import { useDeployment } from "./queries";
import { VOTE_BUILDER, addValidatorVote } from "../lib/tx";
import type { VoteKind } from "../lib/governance";

const SUI = "0x2::sui::SUI";

/** Build → sign → execute → wait, returning the executed transaction (with effects). */
function useRunner() {
  const dAppKit = useDAppKit();
  const client = useCurrentClient();

  return async (build: (tx: Transaction) => void) => {
    const tx = new Transaction();
    build(tx);
    const result = await dAppKit.signAndExecuteTransaction({ transaction: tx });
    if (result.$kind === "FailedTransaction") throw new Error("Transaction failed");
    const final = await client.waitForTransaction({
      result,
      include: { effects: true, objectTypes: true },
    });
    if (final.$kind === "FailedTransaction") {
      throw new Error("Transaction failed on-chain");
    }
    return final.Transaction;
  };
}

/** Invalidate every governance read so the UI reflects the new chain state. */
function useInvalidateGovernance() {
  const qc = useQueryClient();
  return () =>
    ["proposal", "progress", "registry", "votingStakes", "stakedSui"].forEach(
      (key) => qc.invalidateQueries({ queryKey: [key] }),
    );
}

export function useCreateProposal() {
  const run = useRunner();
  const invalidate = useInvalidateGovernance();
  return useMutation({
    mutationFn: async ({ title, description }: { title: string; description: string }) => {
      const tx = await run((tx) =>
        tx.add(createAndShare({ arguments: { title, description } })),
      );
      const created = tx.effects?.changedObjects?.find(
        (o) =>
          o.idOperation === "Created" &&
          tx.objectTypes?.[o.objectId]?.endsWith("::proposal::Proposal"),
      );
      if (!created) throw new Error("Could not locate created proposal");
      return created.objectId;
    },
    onSuccess: invalidate,
  });
}

export function useVoteAsValidator(proposalId: string) {
  const run = useRunner();
  const invalidate = useInvalidateGovernance();
  const { deployment } = useDeployment();
  return useMutation({
    mutationFn: (vote: VoteKind) =>
      run((tx) => addValidatorVote(tx, proposalId, vote, deployment!.packageId)),
    onSuccess: invalidate,
  });
}

export function useVoteAsStaker(proposalId: string) {
  const run = useRunner();
  const invalidate = useInvalidateGovernance();
  return useMutation({
    mutationFn: ({ stakeId, vote }: { stakeId: string; vote: VoteKind }) =>
      run((tx) => {
        const option = tx.add(VOTE_BUILDER[vote]());
        tx.add(
          voteAsStaker({
            arguments: { proposal: proposalId, stake: stakeId, vote: option },
          }),
        );
      }),
    onSuccess: invalidate,
  });
}

export function useRemoveStakerVote(proposalId: string) {
  const run = useRunner();
  const invalidate = useInvalidateGovernance();
  return useMutation({
    mutationFn: (stakeId: string) =>
      run((tx) =>
        tx.add(removeStakerVote({ arguments: { proposal: proposalId, stake: stakeId } })),
      ),
    onSuccess: invalidate,
  });
}

export function useActivateProposal(proposalId: string) {
  const run = useRunner();
  const invalidate = useInvalidateGovernance();
  const { deployment } = useDeployment();
  return useMutation({
    mutationFn: () =>
      run((tx) => {
        const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(ACTIVATION_FEE_MIST)]);
        const fee = tx.moveCall({
          target: "0x2::coin::into_balance",
          typeArguments: [SUI],
          arguments: [coin],
        });
        tx.add(
          activateProposal({
            arguments: { registry: deployment!.registryId, proposal: proposalId, fee },
          }),
        );
      }),
    onSuccess: invalidate,
  });
}

export function useFinalizeProposal(proposalId: string) {
  const run = useRunner();
  const invalidate = useInvalidateGovernance();
  return useMutation({
    mutationFn: () => run((tx) => tx.add(finalize({ arguments: { proposal: proposalId } }))),
    onSuccess: invalidate,
  });
}

export function useWithdrawFee(proposalId: string) {
  const run = useRunner();
  const invalidate = useInvalidateGovernance();
  const account = useCurrentAccount();
  return useMutation({
    mutationFn: () =>
      run((tx) => {
        const balance = tx.add(withdrawFee({ arguments: { proposal: proposalId } }));
        const coin = tx.moveCall({
          target: "0x2::coin::from_balance",
          typeArguments: [SUI],
          arguments: [balance],
        });
        tx.transferObjects([coin], account!.address);
      }),
    onSuccess: invalidate,
  });
}

export function useWrapStake() {
  const run = useRunner();
  const invalidate = useInvalidateGovernance();
  return useMutation({
    // `VotingStake` is `key`-only, so `keep` persists it instead of `transferObjects`.
    mutationFn: (stakedSuiId: string) =>
      run((tx) => {
        const stake = tx.add(newVotingStake({ arguments: { stakedSui: stakedSuiId } }));
        tx.add(keep({ arguments: { votingStake: stake } }));
      }),
    onSuccess: invalidate,
  });
}

export function useUnwrapStake() {
  const run = useRunner();
  const invalidate = useInvalidateGovernance();
  const account = useCurrentAccount();
  return useMutation({
    // A stake can only be destroyed once its votes are cleared, so remove any
    // outstanding votes and unwrap atomically in a single transaction.
    mutationFn: ({ stakeId, proposalIds }: { stakeId: string; proposalIds: string[] }) =>
      run((tx) => {
        for (const proposal of proposalIds) {
          tx.add(removeStakerVote({ arguments: { proposal, stake: stakeId } }));
        }
        const staked = tx.add(destroy({ arguments: { votingStake: stakeId } }));
        tx.transferObjects([staked], account!.address);
      }),
    onSuccess: invalidate,
  });
}
