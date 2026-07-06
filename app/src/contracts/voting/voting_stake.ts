/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/
import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import { type Transaction } from '@mysten/sui/transactions';
import * as vec_map from './deps/sui/vec_map.js';
import * as vote_option from './vote_option.js';
import * as staking_pool from './deps/sui_system/staking_pool.js';
const $moduleName = '@local-pkg/voting::voting_stake';
export const VotingStake = new MoveStruct({ name: `${$moduleName}::VotingStake`, fields: {
        id: bcs.Address,
        votes: vec_map.VecMap(bcs.Address, vote_option.VoteOption),
        staked_sui: staking_pool.StakedSui,
        validator_address: bcs.Address
    } });
export interface NewArguments {
    stakedSui: RawTransactionArgument<string>;
}
export interface NewOptions {
    package?: string;
    arguments: NewArguments | [
        stakedSui: RawTransactionArgument<string>
    ];
}
/**
 * Convert a `StakedSui` into a `VotingStake` object, to allow participation in
 * governance votes.
 */
export function _new(options: NewOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        '0x3::sui_system::SuiSystemState',
        null
    ] satisfies (string | null)[];
    const parameterNames = ["stakedSui"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'voting_stake',
        function: 'new',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface KeepArguments {
    votingStake: RawTransactionArgument<string>;
}
export interface KeepOptions {
    package?: string;
    arguments: KeepArguments | [
        votingStake: RawTransactionArgument<string>
    ];
}
/** Persist a `VotingStake` in the caller's own account. */
export function keep(options: KeepOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["votingStake"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'voting_stake',
        function: 'keep',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface DestroyArguments {
    votingStake: RawTransactionArgument<string>;
}
export interface DestroyOptions {
    package?: string;
    arguments: DestroyArguments | [
        votingStake: RawTransactionArgument<string>
    ];
}
/** Destroy the `VotingStake` object, getting back the `StakedSui` */
export function destroy(options: DestroyOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["votingStake"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'voting_stake',
        function: 'destroy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface ValidatorAddressArguments {
    votingStake: RawTransactionArgument<string>;
}
export interface ValidatorAddressOptions {
    package?: string;
    arguments: ValidatorAddressArguments | [
        votingStake: RawTransactionArgument<string>
    ];
}
export function validatorAddress(options: ValidatorAddressOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["votingStake"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'voting_stake',
        function: 'validator_address',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface GetVoteForProposalArguments {
    stake: RawTransactionArgument<string>;
    proposalId: RawTransactionArgument<string>;
}
export interface GetVoteForProposalOptions {
    package?: string;
    arguments: GetVoteForProposalArguments | [
        stake: RawTransactionArgument<string>,
        proposalId: RawTransactionArgument<string>
    ];
}
export function getVoteForProposal(options: GetVoteForProposalOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null,
        '0x2::object::ID'
    ] satisfies (string | null)[];
    const parameterNames = ["stake", "proposalId"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'voting_stake',
        function: 'get_vote_for_proposal',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}