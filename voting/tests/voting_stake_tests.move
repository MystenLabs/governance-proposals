#[test_only, allow(unused_variable, unused_mut_ref, unused_use, dead_code, lint(share_owned))]
module voting::voting_stake_tests;

use sui_system::test_runner::{Self, TestRunner};
use voting::proposal::{Self, Proposal};
use voting::registry::activation_fee;
use voting::test_helpers;
use voting::vote_option;
use voting::voting_stake;

#[test]
fun voting_stake_create_and_destroy() {
    test_helpers::test_tx!(|runner, _registry, _proposal, _clock| {
        let validators = runner.genesis_validator_addresses();
        let staker = @0x20;

        runner.set_sender(staker);
        let staked_sui = runner.stake_with_and_take(validators[0], 10);
        runner.advance_epoch(option::none()).destroy_for_testing();

        let voting_stake;
        runner.system_tx!(|system, ctx| {
            voting_stake = voting_stake::new(system, staked_sui, ctx);
        });

        assert!(voting_stake.validator_address() == validators[0]);
        test_runner::destroy(voting_stake.destroy());
    });
}

#[test, expected_failure(abort_code = voting_stake::ENotActivated)]
fun voting_stake_create_before_activation_aborts() {
    test_helpers::test_tx!(|runner, _registry, _proposal, _clock| {
        let validators = runner.genesis_validator_addresses();
        let staker = @0x20;

        runner.set_sender(staker);
        let staked_sui = runner.stake_with_and_take(validators[0], 10);

        runner.system_tx!(|system, ctx| {
            let vs = voting_stake::new(system, staked_sui, ctx);
            test_runner::destroy(vs.destroy());
        });
        abort
    });
}

#[test, expected_failure(abort_code = voting_stake::EVotesNotEmpty)]
fun voting_stake_destroy_with_votes_aborts() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );

        let validators = runner.genesis_validator_addresses();
        let staker = @0x20;

        runner.set_sender(staker);
        let staked_sui = runner.stake_with_and_take(validators[0], 10);
        runner.advance_epoch(option::none()).destroy_for_testing();

        let mut voting_stake;
        runner.system_tx!(|system, ctx| {
            voting_stake = voting_stake::new(system, staked_sui, ctx);
        });

        proposal.vote_as_staker(
            &mut voting_stake,
            vote_option::new_yes_vote(),
            clock,
            runner.ctx(),
        );
        test_runner::destroy(voting_stake.destroy());
        abort
    });
}

#[test, expected_failure(abort_code = voting_stake::EVoteNotCast)]
fun voting_stake_read_uncast_vote_aborts() {
    test_helpers::test_tx!(|runner, _registry, proposal, _clock| {
        let validators = runner.genesis_validator_addresses();
        let staker = @0x20;

        runner.set_sender(staker);
        let staked_sui = runner.stake_with_and_take(validators[0], 10);
        runner.advance_epoch(option::none()).destroy_for_testing();

        let voting_stake;
        runner.system_tx!(|system, ctx| {
            voting_stake = voting_stake::new(system, staked_sui, ctx);
        });

        voting_stake.get_vote_for_proposal(object::id(proposal));
        abort
    });
}
