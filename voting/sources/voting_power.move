module voting::voting_power;

use sui::vec_map::{Self, VecMap};
use sui_system::staking_pool::StakedSui;
use sui_system::sui_system::SuiSystemState;
use voting::vote_option::VoteOption;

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

/// `VotingStake` allows a staker to wrap their `StakedSui` object, in order to vote for
/// governance proposals.
public struct VotingStake has key, store {
    id: UID,
    // Store the list of votes this
    votes: VecMap<u64, VoteOption>,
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
    assert!(staked_sui.activation_epoch() >= ctx.epoch(), ENotActivated);
    let validator_address = system_state.validator_address_by_pool_id(&staked_sui.pool_id());

    VotingStake {
        id: object::new(ctx),
        votes: vec_map::empty(),
        staked_sui,
        validator_address,
    }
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

public fun vote(stake: &VotingStake, sequence_no: u64): VoteOption {
    assert!(stake.votes.contains(&sequence_no), EVoteNotCast);
    *stake.votes.get(&sequence_no)
}

public(package) fun add_vote(stake: &mut VotingStake, sequence_no: u64, vote: VoteOption) {
    assert!(!stake.votes.contains(&sequence_no), EVoteAlreadyCast);
    stake.votes.insert(sequence_no, vote);
}

public(package) fun remove_vote(stake: &mut VotingStake, sequence_no: u64): VoteOption {
    assert!(stake.votes.contains(&sequence_no), EVoteNotCast);
    let (_, vote) = stake.votes.remove(&sequence_no);
    vote
}

public(package) fun staked_sui(voting_stake: &VotingStake): &StakedSui {
    &voting_stake.staked_sui
}
