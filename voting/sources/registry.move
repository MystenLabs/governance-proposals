module voting::registry;

use sui::balance::Balance;
use sui::clock::Clock;
use sui::sui::SUI;
use sui::table_vec::{Self, TableVec};
use voting::proposal::Proposal;

/// 1 day in MS, so we can derive other dates.
const DAY_MS: u64 = 24 * 60 * 60 * 1000;

public struct VotingRegistry has key {
    id: UID,
    vote_duration_ms: u64,
    /// Tracking the activated proposal IDs.
    /// This does not include proposals that have not been promoted
    /// to the active state.
    /// To get a proposal in here, a fee has to be locked.
    proposals: TableVec<ID>,
}

fun init(ctx: &mut TxContext) {
    transfer::share_object(VotingRegistry {
        id: object::new(ctx),
        vote_duration_ms: 14 * DAY_MS,
        proposals: table_vec::empty(ctx),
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
    registry.proposals.push_back(object::id(proposal));
    let end_timestamp_ms = clock.timestamp_ms() + registry.vote_duration_ms;
    proposal.activate(fee, end_timestamp_ms, ctx);
}

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}
