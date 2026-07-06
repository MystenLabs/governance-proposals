/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/
import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import { type Transaction, type TransactionArgument } from '@mysten/sui/transactions';
import * as vote_option from './vote_option.js';
import * as vec_map from './deps/sui/vec_map.js';
import * as voting_result from './voting_result.js';
import * as balance from './deps/sui/balance.js';
const $moduleName = '@local-pkg/voting::proposal';
export const ValidatorVote = new MoveStruct({ name: `${$moduleName}::ValidatorVote`, fields: {
        vote: bcs.option(vote_option.VoteOption),
        total_staker_votes: vec_map.VecMap(vote_option.VoteOption, bcs.u64())
    } });
export const ActiveProposalData = new MoveStruct({ name: `${$moduleName}::ActiveProposalData`, fields: {
        result: voting_result.VotingResult,
        end_timestamp_ms: bcs.u64(),
        /** The bond associated with the proposal. */
        fee: balance.Balance
    } });
export const Proposal = new MoveStruct({ name: `${$moduleName}::Proposal`, fields: {
        id: bcs.Address,
        /** Short, single-line human-readable title shown in lists and headers. */
        title: bcs.string(),
        /** Visual description, explain what the proposal is about */
        description: bcs.string(),
        /**
         * For each validator, we store the vote (if it is cast) and the `staker_votes`,
         * which is the total of votes
         */
        validator_votes: vec_map.VecMap(bcs.Address, ValidatorVote),
        /** The proposer of this voting */
        proposer: bcs.Address,
        /** The proposal data: When a proposal gets active, the data changes. */
        active_data: bcs.option(ActiveProposalData)
    } });
export const ValidatorVoted = new MoveStruct({ name: `${$moduleName}::ValidatorVoted`, fields: {
        voting_id: bcs.Address,
        validator_address: bcs.Address,
        vote: vote_option.VoteOption
    } });
export interface CreateAndShareArguments {
    title: RawTransactionArgument<string>;
    description: RawTransactionArgument<string>;
}
export interface CreateAndShareOptions {
    package?: string;
    arguments: CreateAndShareArguments | [
        title: RawTransactionArgument<string>,
        description: RawTransactionArgument<string>
    ];
}
/** Create a new proposal in the pre-vote state. */
export function createAndShare(options: CreateAndShareOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        '0x1::string::String',
        '0x1::string::String'
    ] satisfies (string | null)[];
    const parameterNames = ["title", "description"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'proposal',
        function: 'create_and_share',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface WithdrawFeeArguments {
    proposal: RawTransactionArgument<string>;
}
export interface WithdrawFeeOptions {
    package?: string;
    arguments: WithdrawFeeArguments | [
        proposal: RawTransactionArgument<string>
    ];
}
/** Withdraw the fee from a passed proposal. Only the proposer can call this. */
export function withdrawFee(options: WithdrawFeeOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["proposal"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'proposal',
        function: 'withdraw_fee',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface ProposerArguments {
    proposal: RawTransactionArgument<string>;
}
export interface ProposerOptions {
    package?: string;
    arguments: ProposerArguments | [
        proposal: RawTransactionArgument<string>
    ];
}
export function proposer(options: ProposerOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["proposal"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'proposal',
        function: 'proposer',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface VoteAsValidatorArguments {
    proposal: RawTransactionArgument<string>;
    vote: TransactionArgument;
}
export interface VoteAsValidatorOptions {
    package?: string;
    arguments: VoteAsValidatorArguments | [
        proposal: RawTransactionArgument<string>,
        vote: TransactionArgument
    ];
}
/** A validator can vote in favour of an outcome. */
export function voteAsValidator(options: VoteAsValidatorOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null,
        '0x3::sui_system::SuiSystemState',
        null,
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["proposal", "vote"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'proposal',
        function: 'vote_as_validator',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface VoteAsStakerArguments {
    proposal: RawTransactionArgument<string>;
    stake: RawTransactionArgument<string>;
    vote: TransactionArgument;
}
export interface VoteAsStakerOptions {
    package?: string;
    arguments: VoteAsStakerArguments | [
        proposal: RawTransactionArgument<string>,
        stake: RawTransactionArgument<string>,
        vote: TransactionArgument
    ];
}
/** Allow a `staker` to vote using their `VotingStake` object. */
export function voteAsStaker(options: VoteAsStakerOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null,
        null,
        null,
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["proposal", "stake", "vote"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'proposal',
        function: 'vote_as_staker',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface RemoveStakerVoteArguments {
    proposal: RawTransactionArgument<string>;
    stake: RawTransactionArgument<string>;
}
export interface RemoveStakerVoteOptions {
    package?: string;
    arguments: RemoveStakerVoteArguments | [
        proposal: RawTransactionArgument<string>,
        stake: RawTransactionArgument<string>
    ];
}
/**
 * Removes a staker's vote.
 *
 * 1.  If the vote is finalized, we only clear the `VotingStake` object
 * 2.  If the vote is not finalized, we update the counters in the proposal system.
 */
export function removeStakerVote(options: RemoveStakerVoteOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["proposal", "stake"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'proposal',
        function: 'remove_staker_vote',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface ProgressArguments {
    proposal: RawTransactionArgument<string>;
}
export interface ProgressOptions {
    package?: string;
    arguments: ProgressArguments | [
        proposal: RawTransactionArgument<string>
    ];
}
/**
 * Compute the current vote tallies by aggregating all validator and staker votes.
 * For each active validator:
 *
 * - Staker votes are counted individually per option
 * - The validator's own vote (if cast) carries the remaining weight
 *   (validator_stake - staker_votes)
 */
export function progress(options: ProgressOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null,
        '0x3::sui_system::SuiSystemState'
    ] satisfies (string | null)[];
    const parameterNames = ["proposal"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'proposal',
        function: 'progress',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface FinalizeArguments {
    proposal: RawTransactionArgument<string>;
}
export interface FinalizeOptions {
    package?: string;
    arguments: FinalizeArguments | [
        proposal: RawTransactionArgument<string>
    ];
}
/**
 * Finalize the vote: The vote can be finalized iff:
 *
 * 1.  The vote is not in the pre-vote phase
 * 2.  The vote is not already finalized
 * 3.  Either the end timestamp has been reached, OR we have hit one of the
 *     following conditions: a. We have hit 2/3 yes votes (passed early) b. We have
 *     hit 1/3 no with veto (vetoed early) c. We have hit 1/2 no, abstain, or no
 *     with veto votes (failed early)
 *
 * Result (vetoed takes priority over passing):
 *
 * - `Vetoed` if no-with-veto > 1/3 of total stake
 * - `Passed` if yes > 2/3 of total stake
 * - `NotPassed` otherwise
 *
 * The "fee" can only be returned to the proposer if the vote was finalized as
 * `Passed`
 */
export function finalize(options: FinalizeOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null,
        '0x3::sui_system::SuiSystemState',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["proposal"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'proposal',
        function: 'finalize',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}