module voting::voting_stake;

use sui::vec_map::{Self, VecMap};
use sui_system::staking_pool::StakedSui;
use sui_system::sui_system::SuiSystemState;
use voting::vote_option::VoteOption;

/// Each staker can actively vote for up to 100 different proposals.
const MAX_VOTES: u64 = 100;

// Votes are not empty so the voting stake cannot be deleted.
#[error(code = 0)]
const EVotesNotEmpty: vector<u8> =
    b"You need to remove / clean up all your votes before deleting this object.";
#[error(code = 1)]
const ENotActivated: vector<u8> =
    b"You need to wait until your staked SUI is activated before creating a voting stake.";
#[error(code = 2)]
const EVoteAlreadyCast: vector<u8> = b"You have already cast your vote for this proposal.";
#[error(code = 3)]
const EVoteNotCast: vector<u8> = b"You have not casted a vote for this proposal.";
#[error(code = 4)]
const EVoteLimitReached: vector<u8> =
    b"You have reached the maximum number of votes. Clean up your finalized votes before casting a new one.";

/// `VotingStake` wraps a `StakedSui` so a staker can vote on governance proposals.
/// `key`-only (no `store`) keeps it account-bound: it can't be shared or transferred away.
public struct VotingStake has key {
    id: UID,
    // Store the list of votes this
    votes: VecMap<ID, VoteOption>,
    // Store the staked sui so we cannot "cancel" our vote.
    staked_sui: StakedSui,
    // Store the validator address so we can avoid "pool_id" complexity
    // on the voting side.
    validator_address: address,
}

/// Convert a `StakedSui` into a `VotingStake` object,
/// to allow participation in governance votes.
public fun new(
    system_state: &mut SuiSystemState,
    staked_sui: StakedSui,
    ctx: &mut TxContext,
): VotingStake {
    assert!(ctx.epoch() >= staked_sui.activation_epoch(), ENotActivated);
    let validator_address = system_state.validator_address_by_pool_id(&staked_sui.pool_id());

    VotingStake {
        id: object::new(ctx),
        votes: vec_map::empty(),
        staked_sui,
        validator_address,
    }
}

/// Persist a `VotingStake` in the caller's own account.
public fun keep(voting_stake: VotingStake, ctx: &TxContext) {
    transfer::transfer(voting_stake, ctx.sender());
}

/// Destroy the `VotingStake` object, getting back the `StakedSui`
public fun destroy(voting_stake: VotingStake): StakedSui {
    let VotingStake { id, votes, staked_sui, .. } = voting_stake;
    id.delete();
    assert!(votes.is_empty(), EVotesNotEmpty);
    staked_sui
}

public fun validator_address(voting_stake: &VotingStake): address {
    voting_stake.validator_address
}

public fun get_vote_for_proposal(stake: &VotingStake, proposal_id: ID): VoteOption {
    assert!(stake.votes.contains(&proposal_id), EVoteNotCast);
    *stake.votes.get(&proposal_id)
}

public(package) fun add_vote(stake: &mut VotingStake, proposal_id: ID, vote: VoteOption) {
    assert!(stake.votes.length() < MAX_VOTES, EVoteLimitReached);
    assert!(!stake.votes.contains(&proposal_id), EVoteAlreadyCast);
    stake.votes.insert(proposal_id, vote);
}

public(package) fun remove_vote(stake: &mut VotingStake, proposal_id: ID): VoteOption {
    assert!(stake.votes.contains(&proposal_id), EVoteNotCast);
    let (_, vote) = stake.votes.remove(&proposal_id);
    vote
}

public(package) fun staked_sui(voting_stake: &VotingStake): &StakedSui {
    &voting_stake.staked_sui
}
