module voting::registry;

use sui::balance::Balance;
use sui::clock::Clock;
use sui::sui::SUI;
use voting::proposal::Proposal;

#[error(code = 1)]
const EFeeNotValid: vector<u8> = b"The fee is not valid. 1000 SUI is required.";

const DAY_MS: u64 = 24 * 60 * 60 * 1000;
const VOTE_DURATION_MS: u64 = 14 * DAY_MS;
const ACTIVATION_FEE: u64 = 1_000 * MIST_PER_SUI;
const MIST_PER_SUI: u64 = 1_000_000_000;

public struct VotingRegistry has key {
    id: UID,
    /// Tracking the activated proposal IDs.
    ///
    /// This can hold up to a max of 7500 proposals, which is more than enough for the lifetime of the contract, given that
    /// it costs 1.000 SUI / proposal minimum. This is an intentional trade-off to gain RPC simplicity.
    ///
    /// This does not include proposals that have not been promoted to the active state.
    /// To get a proposal in here, a fee has to be withheld.
    proposals: vector<ID>,
}

fun init(ctx: &mut TxContext) {
    transfer::share_object(VotingRegistry {
        id: object::new(ctx),
        proposals: vector[],
    });
}

/// Promote a pre-vote proposal into an active one.
/// The fee is collected at activation time as spam protection.
/// Only the original proposer can activate their proposal.
public fun activate_proposal(
    registry: &mut VotingRegistry,
    proposal: &mut Proposal,
    fee: Balance<SUI>,
    clock: &Clock,
    ctx: &TxContext,
) {
    assert!(fee.value() == ACTIVATION_FEE, EFeeNotValid);
    registry.proposals.push_back(object::id(proposal));
    let end_timestamp_ms = clock.timestamp_ms() + VOTE_DURATION_MS;
    proposal.activate(fee, end_timestamp_ms, ctx);
}

#[test_only]
public fun activation_fee(): u64 {
    ACTIVATION_FEE / 1_000_000_000
}

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}
