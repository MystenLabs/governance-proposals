import { useQuery } from "@tanstack/react-query";
import {
  useCurrentAccount,
  useCurrentClient,
  useCurrentNetwork,
} from "@mysten/dapp-kit-react";
import { Transaction } from "@mysten/sui/transactions";
import { Proposal, progress } from "../contracts/voting/proposal";
import { VoteProgress } from "../contracts/voting/vote_progress";
import { VotingRegistry } from "../contracts/voting/registry";
import { VotingStake } from "../contracts/voting/voting_stake";
import { StakedSui } from "../contracts/voting/deps/sui_system/staking_pool";
import { DEPLOYMENTS, type Network } from "../config";
import type {
  ParsedProgress,
  ParsedProposal,
  ValidatorMeta,
  VoteKind,
} from "../lib/governance";

// `progress` is a view: simulated with checks disabled, so any sender works.
const VIEW_SENDER =
  "0x0000000000000000000000000000000000000000000000000000000000000000";

export function useDeployment() {
  const network = useCurrentNetwork() as Network;
  return { network, deployment: DEPLOYMENTS[network] };
}

export function useRegistryProposalIds() {
  const client = useCurrentClient();
  const { network, deployment } = useDeployment();
  return useQuery({
    queryKey: ["registry", network],
    enabled: !!deployment,
    queryFn: async () => {
      const reg = await VotingRegistry.get({
        client,
        objectId: deployment!.registryId,
      });
      // Newest first.
      return [...(reg.json.proposals as string[])].reverse();
    },
  });
}

type GrpcClient = ReturnType<typeof useCurrentClient>;

/** Shared so a single proposal can be fetched via `useProposal` or batched via `useQueries`. */
export function proposalQueryOptions(client: GrpcClient, id: string) {
  return {
    queryKey: ["proposal", id],
    queryFn: async () => {
      const res = await Proposal.get({ client, objectId: id });
      return res.json as ParsedProposal;
    },
  };
}

export function useProposal(id?: string) {
  const client = useCurrentClient();
  return useQuery({ ...proposalQueryOptions(client, id!), enabled: !!id });
}

export function useProgress(id?: string) {
  const client = useCurrentClient();
  const account = useCurrentAccount();
  const { deployment } = useDeployment();
  return useQuery({
    queryKey: ["progress", id],
    enabled: !!id && !!deployment,
    refetchInterval: 5_000,
    queryFn: async () => {
      const tx = new Transaction();
      tx.setSender(account?.address ?? VIEW_SENDER);
      tx.add(progress({ arguments: { proposal: id! } }));
      const sim = await client.simulateTransaction({
        transaction: tx,
        include: { commandResults: true },
        checksEnabled: false,
      });
      const bytes = sim.commandResults?.[0]?.returnValues?.[0]?.bcs;
      if (!bytes) throw new Error("progress() returned no value");
      return VoteProgress.parse(bytes) as ParsedProgress;
    },
  });
}

export function useValidators() {
  const client = useCurrentClient();
  const { network } = useDeployment();
  return useQuery({
    queryKey: ["validators", network],
    staleTime: 60_000,
    queryFn: async (): Promise<ValidatorMeta[]> => {
      const { response } = await client.ledgerService.getEpoch({
        readMask: { paths: ["system_state.validators"] },
      });
      const active =
        response.epoch?.systemState?.validators?.activeValidators ?? [];
      return active
        .filter((v) => v.address)
        .map((v) => ({
          address: v.address!,
          name: v.name || v.address!,
          imageUrl: v.imageUrl || undefined,
          stake: v.stakingPool?.suiBalance ?? 0n,
          votingPower: v.votingPower ?? 0n,
        }));
    },
  });
}

export interface OwnedVotingStake {
  id: string;
  validatorAddress: string;
  principal: bigint;
  votedOptions: Record<string, VoteKind>;
}

export function useVotingStakes() {
  const client = useCurrentClient();
  const account = useCurrentAccount();
  const { deployment } = useDeployment();
  return useQuery({
    queryKey: ["votingStakes", account?.address],
    enabled: !!account && !!deployment,
    queryFn: async (): Promise<OwnedVotingStake[]> => {
      const { objects } = await client.listOwnedObjects({
        owner: account!.address,
        type: `${deployment!.packageId}::voting_stake::VotingStake`,
        include: { content: true },
      });
      return objects.map((o) => {
        const vs = VotingStake.parse(o.content!);
        return {
          id: o.objectId,
          validatorAddress: vs.validator_address,
          principal: BigInt(vs.staked_sui.principal.value),
          votedOptions: Object.fromEntries(
            vs.votes.contents.map((e) => [e.key, e.value.$kind as VoteKind]),
          ),
        };
      });
    },
  });
}

export interface OwnedStake {
  id: string;
  poolId: string;
  principal: bigint;
}

export function useOwnedStakedSui() {
  const client = useCurrentClient();
  const account = useCurrentAccount();
  return useQuery({
    queryKey: ["stakedSui", account?.address],
    enabled: !!account,
    queryFn: async (): Promise<OwnedStake[]> => {
      const { objects } = await client.listOwnedObjects({
        owner: account!.address,
        type: "0x3::staking_pool::StakedSui",
        include: { content: true },
      });
      return objects.map((o) => {
        const s = StakedSui.parse(o.content!);
        return { id: o.objectId, poolId: s.pool_id, principal: BigInt(s.principal.value) };
      });
    },
  });
}
