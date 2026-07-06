module voting::proposal;

use std::string::String;
use sui::balance::Balance;
use sui::clock::Clock;
use sui::event;
use sui::sui::SUI;
use sui::vec_map::{Self, VecMap};
use sui_system::sui_system::{SuiSystemState, active_validator_addresses};
use voting::vote_option::VoteOption;
use voting::vote_progress::{Self, VoteProgress};
use voting::voting_result::{Self, VotingResult};
use voting::voting_stake::VotingStake;

/// Tries to vote as a non-active validator!
#[error(code = 1)]
const ENotActiveValidator: vector<u8> = b"You are not an active validator.";
/// Tries to vote before (or after) the limits
#[error(code = 2)]
const EVotingNotOpen: vector<u8> = b"Voting is not open for this proposal.";
/// Tries to finalize while `end_timestamp_ms` has not been reached.
#[error(code = 3)]
const EVotingStillOpen: vector<u8> = b"Voting is still open for this proposal.";
/// Tries to finalize while the vote has already been finalized.
#[error(code = 4)]
const EVotingAlreadyFinalized: vector<u8> = b"The vote has already been finalized.";
/// Tries to vote twice.
#[error(code = 5)]
const EVoteAlreadyCast: vector<u8> = b"You have already cast your vote for this proposal.";
/// Tries to finalize while the vote is still in the pre-vote phase.
#[error(code = 6)]
const ECannotFinalizePreVoteProposal: vector<u8> = b"The vote is still in the pre-vote phase.";
/// Tries to activate a proposal that is already active.
#[error(code = 7)]
const EProposalAlreadyActive: vector<u8> = b"The proposal is already active.";
/// Tries to withdraw the fee but is not the proposer.
#[error(code = 8)]
const ENotProposer: vector<u8> = b"You are not the proposer of this proposal.";
/// Tries to withdraw the fee but the proposal has not passed.
#[error(code = 9)]
const EFeeNotWithdrawable: vector<u8> = b"The proposal has not passed.";
/// Tries to create a proposal with an empty title.
#[error(code = 10)]
const ETitleEmpty: vector<u8> = b"The proposal title must not be empty.";
/// Tries to create a proposal with a title over `MAX_TITLE_LEN` bytes.
#[error(code = 11)]
const ETitleTooLong: vector<u8> = b"The proposal title is too long.";

/// Maximum byte length of a proposal title.
const MAX_TITLE_LEN: u64 = 128;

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

/// The `Proposal` object, which holds an individual vote.
public struct Proposal has key {
    id: UID,
    /// Short, single-line human-readable title shown in lists and headers.
    title: String,
    /// Visual description, explain what the proposal is about
    description: String,
    /// For each validator, we store the vote (if it is cast)
    /// and the `staker_votes`, which is the total of votes
    validator_votes: VecMap<address, ValidatorVote>,
    /// The proposer of this voting
    proposer: address,
    /// The proposal data: When a proposal gets active, the data changes.
    active_data: Option<ActiveProposalData>,
}

public struct ActiveProposalData has store {
    result: VotingResult,
    end_timestamp_ms: u64,
    /// The bond associated with the proposal.
    fee: Balance<SUI>,
}

public struct ValidatorVoted has copy, drop, store {
    voting_id: ID,
    validator_address: address,
    vote: VoteOption,
}

/// Create a new proposal in the pre-vote state.
entry fun create_and_share(title: String, description: String, ctx: &mut TxContext) {
    let title_len = title.length();
    assert!(title_len > 0, ETitleEmpty);
    assert!(title_len <= MAX_TITLE_LEN, ETitleTooLong);
    transfer::share_object(Proposal {
        id: object::new(ctx),
        title,
        description,
        validator_votes: vec_map::empty(),
        proposer: ctx.sender(),
        active_data: option::none(),
    });
}

/// Withdraw the fee from a passed proposal. Only the proposer can call this.
public fun withdraw_fee(proposal: &mut Proposal, ctx: &mut TxContext): Balance<SUI> {
    assert!(proposal.proposer == ctx.sender(), ENotProposer);
    assert!(
        proposal.active_data.is_some_and!(|data| data.result == voting_result::passed()),
        EFeeNotWithdrawable,
    );
    proposal.active_data.borrow_mut().fee.withdraw_all()
}

public fun proposer(proposal: &Proposal): address {
    proposal.proposer
}

/// A validator can vote in favour of an outcome.
public fun vote_as_validator(
    proposal: &mut Proposal,
    system_state: &mut SuiSystemState,
    vote: VoteOption,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(proposal.is_voting_enabled(clock), EVotingNotOpen);
    let validator_address = ctx.sender();

    assert!(
        system_state.active_validator_addresses().contains(&validator_address),
        ENotActiveValidator,
    );

    let validator_vote = proposal.validator_vote_mut(validator_address);

    // TODO: Do we wanna allow vote switching?
    assert!(validator_vote.vote.is_none(), EVoteAlreadyCast);

    validator_vote.vote = option::some(vote);

    event::emit(ValidatorVoted {
        voting_id: proposal.id.to_inner(),
        validator_address,
        vote,
    });
}

/// Allow a `staker` to vote using their `VotingStake` object.
public fun vote_as_staker(
    proposal: &mut Proposal,
    stake: &mut VotingStake,
    vote: VoteOption,
    clock: &Clock,
    _ctx: &mut TxContext,
) {
    assert!(proposal.is_voting_enabled(clock), EVotingNotOpen);

    // Add the vote to the `VotingStake`'s data. Aborts if already voted for this seq number.
    stake.add_vote(proposal.id.to_inner(), vote);

    // update the staking's validator
    let validator_vote = proposal.validator_vote_mut(stake.validator_address());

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
/// 2. If the vote is not finalized, we update the counters in the proposal system.
public fun remove_staker_vote(proposal: &mut Proposal, stake: &mut VotingStake) {
    // TODO: do we wanna allow this regardless of whether it's active (so allowing stakers to change
    let selected_option = stake.remove_vote(proposal.id.to_inner());

    // If the vote is finalized, we can return early (safe return).
    if (proposal.is_finalized()) return;

    let staker_vote = stake.staked_sui().amount();
    let validator_vote = proposal.validator_vote_mut(stake.validator_address());

    // Deduct the "votes" from the validator's staker votes.
    *validator_vote.total_staker_votes.get_mut(&selected_option) =
        *validator_vote.total_staker_votes.get(&selected_option) - staker_vote;
}

/// Compute the current vote tallies by aggregating all validator and staker votes.
/// For each active validator:
/// - Staker votes are counted individually per option
/// - The validator's own vote (if cast) carries the remaining weight (validator_stake - staker_votes)
public fun progress(proposal: &Proposal, system_state: &mut SuiSystemState): VoteProgress {
    let mut yes_stakes = 0;
    let mut no_stakes = 0;
    let mut abstain_stakes = 0;
    let mut no_with_veto_stakes = 0;

    let active_validator_set = system_state.active_validator_addresses();
    let mut validators_total_stake = 0;

    active_validator_set.do!(|validator| {
        let validator_stake = system_state.active_validator_stake_amount(validator);
        validators_total_stake = validators_total_stake + validator_stake;

        if (!proposal.validator_votes.contains(&validator)) return;
        let validator_vote = &proposal.validator_votes[&validator];

        let (options, stakes) = (*&validator_vote.total_staker_votes).into_keys_values();
        let mut total_explicit_stake = 0;

        options.zip_do!(stakes, |option, stake| {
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

        if (validator_vote.vote.is_some()) {
            let vote = *validator_vote.vote.borrow();
            let remaining = validator_stake - total_explicit_stake;
            if (vote.is_yes()) {
                yes_stakes = yes_stakes + remaining;
            } else if (vote.is_no()) {
                no_stakes = no_stakes + remaining;
            } else if (vote.is_abstain()) {
                abstain_stakes = abstain_stakes + remaining;
            } else if (vote.is_no_with_veto()) {
                no_with_veto_stakes = no_with_veto_stakes + remaining;
            }
        }
    });

    vote_progress::new(
        yes_stakes,
        no_stakes,
        abstain_stakes,
        no_with_veto_stakes,
        validators_total_stake,
    )
}

/// Finalize the vote:
/// The vote can be finalized iff:
/// 1. The vote is not in the pre-vote phase
/// 2. The vote is not already finalized
/// 3. Either the end timestamp has been reached, OR we have hit one of the following conditions:
///    a. We have hit 2/3 yes votes (passed early)
///    b. We have hit 1/3 no with veto (vetoed early)
///    c. We have hit 1/2 no, abstain, or no with veto votes (failed early)
///
/// Result (vetoed takes priority over passing):
/// - `Vetoed`    if no-with-veto > 1/3 of total stake
/// - `Passed`    if yes > 2/3 of total stake
/// - `NotPassed` otherwise
///
/// The "fee" can only be returned to the proposer if the vote was finalized as `Passed`
public fun finalize(proposal: &mut Proposal, system_state: &mut SuiSystemState, clock: &Clock) {
    assert!(!proposal.is_pre_vote(), ECannotFinalizePreVoteProposal);
    assert!(!proposal.is_finalized(), EVotingAlreadyFinalized);

    let progress = proposal.progress(system_state);
    let total_stake = progress.total_stake() as u128;

    let passed = (progress.yes() as u128) * 3 > total_stake * 2;
    let vetoed = (progress.no_with_veto() as u128) * 3 > total_stake;
    let failed =
        ((progress.no() + progress.abstain() + progress.no_with_veto()) as u128) * 2 > total_stake;

    let active_data = proposal.active_data.borrow_mut();
    let duration_reached = clock.timestamp_ms() >= active_data.end_timestamp_ms;

    assert!(duration_reached || passed || vetoed || failed, EVotingStillOpen);

    active_data.result = if (vetoed) {
        voting_result::vetoed()
    } else if (passed) {
        voting_result::passed()
    } else {
        voting_result::not_passed()
    };
}

/// Promote a pre-vote proposal into an active one.
/// The fee is collected at activation time as spam protection.
public(package) fun activate(
    proposal: &mut Proposal,
    fee: Balance<SUI>,
    end_timestamp_ms: u64,
    ctx: &TxContext,
) {
    assert!(proposal.is_pre_vote(), EProposalAlreadyActive);
    assert!(proposal.proposer == ctx.sender(), ENotProposer);

    proposal
        .active_data
        .fill(ActiveProposalData {
            fee,
            result: voting_result::pending(),
            end_timestamp_ms,
        });
}

/// Get mutably the `ValidatorVote` for a given validator address.
/// If the entry does not exist, it gets created implicitly.
fun validator_vote_mut(proposal: &mut Proposal, validator_address: address): &mut ValidatorVote {
    if (!proposal.validator_votes.contains(&validator_address)) {
        proposal
            .validator_votes
            .insert(
                validator_address,
                ValidatorVote { vote: option::none(), total_staker_votes: vec_map::empty() },
            );
    };
    proposal.validator_votes.get_mut(&validator_address)
}

/// Voting is enabled:
/// 1. If we're on pre-vote phase
/// 2. If we're on active phase and (a) there is no result yet and (b) the end timestamp has not passed
fun is_voting_enabled(proposal: &Proposal, clock: &Clock): bool {
    proposal.active_data.is_none() 
    || 
    (proposal.active_data.is_some_and!(|data| data.result == voting_result::pending() && data.end_timestamp_ms > clock.timestamp_ms()))
}

fun is_pre_vote(proposal: &Proposal): bool {
    proposal.active_data.is_none()
}

/// Voting is finalized only if the result is not pending yet.
fun is_finalized(proposal: &Proposal): bool {
    proposal.active_data.is_some_and!(|data| {
        data.result != voting_result::pending()
    })
}

#[test_only]
public fun result(proposal: &Proposal): VotingResult {
    proposal.active_data.borrow().result
}
