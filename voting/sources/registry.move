module voting::registry;

use sui::balance::Balance;
use sui::clock::Clock;
use sui::sui::SUI;
use sui::table_vec::{Self, TableVec};
use voting::proposal::Proposal;

/// 1 day in MS, so we can derive other dates.
const DAY_MS: u64 = 24 * 60 * 60 * 1000;

const VOTE_DURATION_MS: u64 = 14 * DAY_MS;

public struct VotingRegistry has key {
    id: UID,
    /// Tracking the activated proposal IDs.
    /// This does not include proposals that have not been promoted to the active state.
    /// To get a proposal in here, a fee has to be withheld.
    proposals: TableVec<ID>,
}

fun init(ctx: &mut TxContext) {
    transfer::share_object(VotingRegistry {
        id: object::new(ctx),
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
    let end_timestamp_ms = clock.timestamp_ms() + VOTE_DURATION_MS;
    proposal.activate(fee, end_timestamp_ms, ctx);
}

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}
