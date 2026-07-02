/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/
import { MoveEnum, normalizeMoveArguments } from '../utils/index.js';
import { type Transaction, type TransactionArgument } from '@mysten/sui/transactions';
const $moduleName = '@local-pkg/voting::vote_option';
/** A list of valid options for a vote. */
export const VoteOption = new MoveEnum({ name: `${$moduleName}::VoteOption`, fields: {
        Yes: null,
        No: null,
        Abstain: null,
        NoWithVeto: null
    } });
export interface NewYesVoteOptions {
    package?: string;
    arguments?: [
    ];
}
export function newYesVote(options: NewYesVoteOptions = {}) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_option',
        function: 'new_yes_vote',
    });
}
export interface NewNoVoteOptions {
    package?: string;
    arguments?: [
    ];
}
export function newNoVote(options: NewNoVoteOptions = {}) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_option',
        function: 'new_no_vote',
    });
}
export interface NewAbstainVoteOptions {
    package?: string;
    arguments?: [
    ];
}
export function newAbstainVote(options: NewAbstainVoteOptions = {}) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_option',
        function: 'new_abstain_vote',
    });
}
export interface NewNoWithVetoVoteOptions {
    package?: string;
    arguments?: [
    ];
}
export function newNoWithVetoVote(options: NewNoWithVetoVoteOptions = {}) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_option',
        function: 'new_no_with_veto_vote',
    });
}
export interface IsYesArguments {
    vote: TransactionArgument;
}
export interface IsYesOptions {
    package?: string;
    arguments: IsYesArguments | [
        vote: TransactionArgument
    ];
}
export function isYes(options: IsYesOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["vote"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_option',
        function: 'is_yes',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface IsNoArguments {
    vote: TransactionArgument;
}
export interface IsNoOptions {
    package?: string;
    arguments: IsNoArguments | [
        vote: TransactionArgument
    ];
}
export function isNo(options: IsNoOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["vote"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_option',
        function: 'is_no',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface IsAbstainArguments {
    vote: TransactionArgument;
}
export interface IsAbstainOptions {
    package?: string;
    arguments: IsAbstainArguments | [
        vote: TransactionArgument
    ];
}
export function isAbstain(options: IsAbstainOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["vote"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_option',
        function: 'is_abstain',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface IsNoWithVetoArguments {
    vote: TransactionArgument;
}
export interface IsNoWithVetoOptions {
    package?: string;
    arguments: IsNoWithVetoArguments | [
        vote: TransactionArgument
    ];
}
export function isNoWithVeto(options: IsNoWithVetoOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["vote"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_option',
        function: 'is_no_with_veto',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}