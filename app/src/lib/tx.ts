import type { Transaction } from "@mysten/sui/transactions";
import { SUI_CLOCK_OBJECT_ID, SUI_SYSTEM_STATE_OBJECT_ID } from "@mysten/sui/utils";
import {
  newAbstainVote,
  newNoVote,
  newNoWithVetoVote,
  newYesVote,
} from "../contracts/voting/vote_option";
import type { VoteKind } from "./governance";

/** `vote_option` constructor that mints each `VoteOption` variant. */
export const VOTE_BUILDER: Record<VoteKind, typeof newYesVote> = {
  Yes: newYesVote,
  No: newNoVote,
  NoWithVeto: newNoWithVetoVote,
  Abstain: newAbstainVote,
};

/**
 * Mint the chosen VoteOption and cast it via `vote_as_validator`, identically for
 * the wallet and browser (Sagat) build paths.
 *
 * We pass SuiSystemState (`0x5`) and Clock (`0x6`) as plain object refs and let
 * the client resolve their shared versions — exactly how the proposal object is
 * handled. The codegen binding instead injects `0x5` as an UnresolvedObject
 * pinned to a numeric `initialSharedVersion: 1`, which the gRPC client (it
 * reports versions as strings) then refuses to reconcile while building.
 */
export function addValidatorVote(
  tx: Transaction,
  proposalId: string,
  vote: VoteKind,
  packageId: string,
) {
  const option = tx.add(VOTE_BUILDER[vote]());
  tx.moveCall({
    target: `${packageId}::proposal::vote_as_validator`,
    arguments: [
      tx.object(proposalId),
      tx.object(SUI_SYSTEM_STATE_OBJECT_ID),
      option,
      tx.object(SUI_CLOCK_OBJECT_ID),
    ],
  });
}
