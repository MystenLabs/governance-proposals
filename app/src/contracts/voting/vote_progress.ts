/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/
import { MoveStruct, normalizeMoveArguments } from '../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import { type Transaction, type TransactionArgument } from '@mysten/sui/transactions';
const $moduleName = '@local-pkg/voting::vote_progress';
export const VoteProgress = new MoveStruct({ name: `${$moduleName}::VoteProgress`, fields: {
        yes: bcs.u64(),
        no: bcs.u64(),
        abstain: bcs.u64(),
        no_with_veto: bcs.u64(),
        /** The total stake of all active validators (the denominator for threshold checks). */
        total_stake: bcs.u64()
    } });
export interface YesArguments {
    self: TransactionArgument;
}
export interface YesOptions {
    package?: string;
    arguments: YesArguments | [
        self: TransactionArgument
    ];
}
export function yes(options: YesOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["self"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_progress',
        function: 'yes',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface NoArguments {
    self: TransactionArgument;
}
export interface NoOptions {
    package?: string;
    arguments: NoArguments | [
        self: TransactionArgument
    ];
}
export function no(options: NoOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["self"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_progress',
        function: 'no',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface AbstainArguments {
    self: TransactionArgument;
}
export interface AbstainOptions {
    package?: string;
    arguments: AbstainArguments | [
        self: TransactionArgument
    ];
}
export function abstain(options: AbstainOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["self"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_progress',
        function: 'abstain',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface NoWithVetoArguments {
    self: TransactionArgument;
}
export interface NoWithVetoOptions {
    package?: string;
    arguments: NoWithVetoArguments | [
        self: TransactionArgument
    ];
}
export function noWithVeto(options: NoWithVetoOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["self"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_progress',
        function: 'no_with_veto',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface TotalStakeArguments {
    self: TransactionArgument;
}
export interface TotalStakeOptions {
    package?: string;
    arguments: TotalStakeArguments | [
        self: TransactionArgument
    ];
}
export function totalStake(options: TotalStakeOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["self"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'vote_progress',
        function: 'total_stake',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}