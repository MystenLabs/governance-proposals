module voting::voting;

use std::string::String;
use sui::clock::Clock;
use sui::event;
use sui::vec_map::{Self, VecMap};
use sui_system::sui_system::{SuiSystemState, active_validator_addresses};
use voting::registry::VotingConfig;
use voting::vote_option::VoteOption;
use voting::voting_power::VotingStake;

/// Tries to vote as a non-active validator!
const ENotActiveValidator: u64 = 1;
/// Tries to vote before (or after) the limits
const EVotingNotOpen: u64 = 2;
/// Tries to finalize while `end_timestamp_ms` has not been reached.
const EVotingStillOpen: u64 = 4;
/// Tries to finalize while the vote has already been finalized.
const EVotingAlreadyFinalized: u64 = 5;
/// Tries to execute a voting that has not passed.
const EVotingNotPassed: u64 = 6;
/// Tries to vote twice.
const EVoteAlreadyCast: u64 = 7;
/// Tries to finalize while the vote has not been active.
const EVotingNotActive: u64 = 8;

const ECannotClearVoteIfActive: u64 = 8;

public struct VoteDuration has drop, store {
    /// The timestamp at which the vote has officially started.
    start_timestamp_ms: u64,
    /// The timestamp at which "early" finish can be made.
    minimum_duration_timestamp_ms: u64,
    /// The "end of voting" timestamp (2 weeks after starting)
    end_timestamp_ms: u64,
}

/// A validator's vote consists of two pieces:
/// 1. The `explicit` vote that the validator has voted for
/// 2. The `staker_votes` count, which is deducted from the validator's power when calculating
/// the outcome.
public struct ValidatorVote has drop, store {
    // The selection of the validator.
    vote: Option<VoteOption>,
    // The explicit casts for a given validator.
    // We store the "explicit" votes (per option), to allow individual stakers to vote
    // for different options than their validator.
    total_staker_votes: VecMap<VoteOption, u64>,
}

/// The `Voting` object, which holds an individdual vote.
public struct Voting has key {
    id: UID,
    /// The `sequence_num` of the vote. It's our internal identifier for a vote.
    sequence_no: u64,
    /// Hold the status of the vote:
    /// - PreVote: The vote has not started yet.
    /// - Active: The vote is active.
    /// - Finalized: The vote has been finalized (a decision has been made.).
    status: VotingStatus,
    /// Result of the vote:
    /// - Pending: The vote is still pending.
    /// - Passed: The vote has passed.
    /// - NotPassed: The vote has not passed.
    result: VotingResult,
    /// Visual description, like what a SIP would contain.
    description: String,
    /// Information about the duration of the vote (start, early finish, end)
    duration: VoteDuration,
    /// For each validator, we store the vote (if it is cast)
    /// and the `staker_votes`, which is the total of votes
    validator_votes: VecMap<address, ValidatorVote>,
}

public enum VotingStatus has copy, drop, store {
    PreVote,
    Active,
    Finalized,
}

public enum VotingResult has copy, drop, store {
    Pending,
    Passed,
    NotPassed,
}

public struct ValidatorVoted has copy, drop, store {
    voting_id: ID,
    sequence_no: u64,
    validator_address: address,
    vote: VoteOption,
}

/// A validator can vote in favour of an outcome.
public fun vote_as_validator(
    voting: &mut Voting,
    system_state: &mut SuiSystemState,
    config: &VotingConfig,
    vote: VoteOption,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    config.assert_valid_version();
    assert!(voting.is_open_for_voting(clock), EVotingNotOpen);

    let validator_address = ctx.sender();

    assert!(
        system_state.active_validator_addresses().contains(&validator_address),
        ENotActiveValidator,
    );

    let validator_vote = voting.validator_vote_mut(validator_address);

    // TODO: Do we wanna allow vote switching for validators?
    assert!(validator_vote.vote.is_none(), EVoteAlreadyCast);

    validator_vote.vote = option::some(vote);

    event::emit(ValidatorVoted {
        voting_id: voting.id.to_inner(),
        sequence_no: voting.sequence_no,
        validator_address,
        vote,
    });
}

/// Allow a `staker` to vote using their `VotingStake` object.
public fun vote_as_staker(
    voting: &mut Voting,
    config: &VotingConfig,
    stake: &mut VotingStake,
    vote: VoteOption,
    clock: &Clock,
    _ctx: &mut TxContext,
) {
    config.assert_valid_version();
    assert!(voting.is_open_for_voting(clock), EVotingNotOpen);

    // Add the vote to the `VotingStake`'s data. Aborts if already voted for this seq number.
    stake.add_vote(voting.sequence_no, vote);

    // update the staking's validator
    let validator_vote = voting.validator_vote_mut(stake.validator_address());

    //  update the validator's staker votes.
    if (!validator_vote.total_staker_votes.contains(&vote)) {
        validator_vote.total_staker_votes.insert(vote, stake.staked_sui().amount());
    } else {
        let current_votes = validator_vote.total_staker_votes.get_mut(&vote);
        *current_votes = *current_votes + stake.staked_sui().amount();
    };
}

/// Removes a staker's vote.
/// 1. If the vote is finalized, we only clear the `VotingStake` object
/// 2. If the vote is not finalized, we update the counters in the voting system.
public fun remove_staker_vote(voting: &mut Voting, stake: &mut VotingStake) {
    // TODO: do we wanna allow this regardless of whether it's active (so allowing stakers to change
    // their vote OR even leave the voting process?)
    assert!(voting.status != VotingStatus::Active, ECannotClearVoteIfActive);
    let selected_option = stake.remove_vote(voting.sequence_no);

    // If the vote is finalized, we can return early.
    if (voting.status == VotingStatus::Finalized) return;

    let staker_vote = stake.staked_sui().amount();
    let validator_vote = voting.validator_vote_mut(stake.validator_address());

    // Deduct the "votes" from the validator's staker votes.
    *validator_vote.total_staker_votes.get_mut(&selected_option) =
        *validator_vote.total_staker_votes.get(&selected_option) - staker_vote;
}

/// Finalize the vote (either early or in the end)
public fun finalize(
    voting: &mut Voting,
    system_state: &mut SuiSystemState,
    config: &VotingConfig,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(voting.status == VotingStatus::Active, EVotingNotActive);
    voting.status = VotingStatus::Finalized;

    let mut yes_stakes = 0;
    let mut no_stakes = 0;
    let mut abstain_stakes = 0;
    let mut no_with_veto_stakes = 0;

    let active_validator_set = system_state.active_validator_addresses();
    let mut validators_total_stake = 0;

    // collect data from all validators
    active_validator_set.do!(|validator| {
        // TODO: This has to be exposed from sui_system!
        let validator_stake = system_state.validator_stake_amount(validator);
        // Collect the total stake of all active validators
        validators_total_stake = validators_total_stake + validator_stake;

        // Collect the votes for each validator
        let validator_vote = voting.validator_vote_mut(validator);

        // Collect the votes for each validator
        let (option, stake) = (*&validator_vote.total_staker_votes).into_keys_values();

        let total_explicit_stake = 0;

        option.zip_do!(stake, |option, stake| {
            total_explicit_stake = total_explicit_stake + stake;
            if (option.is_yes()) {
                yes_stakes = yes_stakes + stake;
            } else if (option.is_no()) {
                no_stakes = no_stakes + stake;
            } else if (option.is_abstain()) {
                abstain_stakes = abstain_stakes + stake;
            } else if (option.is_no_with_veto()) {
                no_with_veto_stakes = no_with_veto_stakes + stake;
            }
        });

        // If the validator has voted, we are adding the remaining weight
        // to the chosen vote.
        if (validator_vote.vote.is_some()) {
            let validator_vote = *validator_vote.vote.borrow();
            if (validator_vote.is_yes()) {
                yes_stakes = yes_stakes + (validator_stake - total_explicit_stake);
            } else if (validator_vote.is_no()) {
                no_stakes = no_stakes + (validator_stake - total_explicit_stake);
            } else if (validator_vote.is_abstain()) {
                abstain_stakes = abstain_stakes + (validator_stake - total_explicit_stake);
            } else if (validator_vote.is_no_with_veto()) {
                no_with_veto_stakes =
                    no_with_veto_stakes + (validator_stake - total_explicit_stake);
            }
        }
    });
}

/// Get mutably the `ValidatorVote` for a given validator address.
/// If the entry does not exist, it gets created implicitly.
fun validator_vote_mut(voting: &mut Voting, validator_address: address): &mut ValidatorVote {
    if (!voting.validator_votes.contains(&validator_address)) {
        voting
            .validator_votes
            .insert(
                validator_address,
                ValidatorVote { vote: option::none(), total_staker_votes: vec_map::empty() },
            );
    };
    voting.validator_votes.get_mut(&validator_address)
}

// /// Finalize a vote
// public fun finalize(voting: &mut Voting, config: &VotingConfig, clock: &Clock, ctx: &TxContext) {
//     assert!(voting.status == VotingStatus::Active, EVotingNotActive);
//     assert!(voting.result == VotingResult::Pending, EVotingAlreadyFinalized);

//     let mut yes_stakes = 0;
//     let mut no_stakes = 0;
//     let mut abstain_stakes = 0;

//     let (addresses, finalized_stakes) = snapshot.finalized_stake().into_keys_values();

//     addresses.zip_do!(finalized_stakes, |addr, stake| {
//         if (voting.votes.contains(&addr)) {
//             let vote = voting.votes.get(&addr);

//             if (vote == yes_vote!()) {
//                 yes_stakes = yes_stakes + stake;
//             };

//             if (vote == no_vote!()) {
//                 no_stakes = no_stakes + stake;
//             };

//             if (vote == abstain_vote!()) {
//                 abstain_stakes = abstain_stakes + stake;
//             };
//         };
//     });

//     let total_stake = finalized_stakes.fold!(0, |acc, stake| acc + stake);

//     // Max a u64 can fit (with MIST) is 18B, but our fixed supply is 10B. Upcasting to keep it safe.
//     let participation_quorum_reached =
//         (((yes_stakes as u128) + (no_stakes as u128)) * 2) > total_stake as u128;

//     // Vote has pased if yes > no, and we have at least 50% participation between yes|no.
//     let passed = yes_stakes > no_stakes && participation_quorum_reached;

//     let participating_stakes = yes_stakes + no_stakes + abstain_stakes;
//     let non_participating_stakes = total_stake - participating_stakes;

//     let has_majority = yes_stakes > (no_stakes + non_participating_stakes);

//     // Vote can end early if we reached the minimum timestamp, we have 50% participation across yes/no &
//     // `non_participating_stakes` cannot change the narrative even if they voted NO.
//     let can_end_early =
//         voting.minimum_timestamp_reached(clock) && has_majority && participation_quorum_reached;

//     assert!(voting.is_completed(clock) || can_end_early, EVotingStillOpen);

//     voting.result = if (passed) {
//         VotingResult::Passed
//     } else {
//         VotingResult::NotPassed
//     };

// }

// public fun passed(voting: &GovernanceVoting): bool {
//     voting.result == VotingResult::Passed
// }

// public fun votes(voting: &GovernanceVoting): VecMap<address, String> {
//     voting.votes
// }

public fun is_open_for_voting(voting: &Voting, clock: &Clock): bool {
    let current_timestamp_ms = clock.timestamp_ms();

    current_timestamp_ms >= voting.duration.start_timestamp_ms && 
    current_timestamp_ms < voting.duration.end_timestamp_ms && 
    voting.result == VotingResult::Pending
}
