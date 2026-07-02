/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/
import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import { type Transaction, type TransactionArgument } from '@mysten/sui/transactions';
const $moduleName = '@local-pkg/voting::registry';
export const VotingRegistry = new MoveStruct({ name: `${$moduleName}::VotingRegistry`, fields: {
        id: bcs.Address,
        /**
         * Tracking the activated proposal IDs.
         *
         * This can hold up to a max of 7500 proposals, which is more than enough for the
         * lifetime of the contract, given that it costs 1.000 SUI / proposal minimum. This
         * is an intentional trade-off to gain RPC simplicity.
         *
         * This does not include proposals that have not been promoted to the active state.
         * To get a proposal in here, a fee has to be withheld.
         */
        proposals: bcs.vector(bcs.Address)
    } });
export interface ActivateProposalArguments {
    registry: RawTransactionArgument<string>;
    proposal: RawTransactionArgument<string>;
    fee: TransactionArgument;
}
export interface ActivateProposalOptions {
    package?: string;
    arguments: ActivateProposalArguments | [
        registry: RawTransactionArgument<string>,
        proposal: RawTransactionArgument<string>,
        fee: TransactionArgument
    ];
}
/**
 * Promote a pre-vote proposal into an active one. The fee is collected at
 * activation time as spam protection. Only the original proposer can activate
 * their proposal.
 */
export function activateProposal(options: ActivateProposalOptions) {
    const packageAddress = options.package ?? '@local-pkg/voting';
    const argumentsTypes = [
        null,
        null,
        null,
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["registry", "proposal", "fee"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'registry',
        function: 'activate_proposal',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}