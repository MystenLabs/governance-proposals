#[test_only, allow(unused_variable, unused_mut_ref, unused_use, dead_code, lint(share_owned))]
module voting::voting_tests;

use sui_system::test_runner::{Self, TestRunner};
use voting::proposal::{Self, Proposal};
use voting::registry::activation_fee;
use voting::test_helpers;
use voting::vote_option;
use voting::voting_result;
use voting::voting_stake;

const FOURTEEN_DAYS_MS: u64 = 14 * 24 * 60 * 60 * 1000;

fun pass_proposal(runner: &mut TestRunner, proposal: &mut Proposal, clock: &mut sui::clock::Clock) {
    let validators = runner.genesis_validator_addresses();
    let mut i = 0;
    while (i < validators.length()) {
        runner.set_sender(validators[i]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_yes_vote(), clock, ctx);
        });
        i = i + 1;
    };
    clock.increment_for_testing(FOURTEEN_DAYS_MS);
    runner.system_tx!(|system, _ctx| {
        proposal.finalize(system, clock);
    });
}

#[test]
fun proposal_lifecycle() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        assert!(proposal.proposer() == test_helpers::proposer());

        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );
        assert!(proposal.result() == voting_result::pending());

        pass_proposal(runner, proposal, clock);
        assert!(proposal.result() == voting_result::passed());

        runner.set_sender(test_helpers::proposer());
        let fee = proposal.withdraw_fee(runner.ctx());
        assert!(fee.value() == activation_fee() * 1_000_000_000);
        fee.destroy_for_testing();
    });
}

#[test, expected_failure(abort_code = proposal::EProposalAlreadyActive)]
fun activate_already_active_aborts() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );
        abort
    });
}

#[test, expected_failure(abort_code = proposal::ENotProposer)]
fun activate_non_proposer_aborts() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        let validators = runner.genesis_validator_addresses();
        runner.set_sender(validators[0]);
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );
        abort
    });
}

#[test, expected_failure(abort_code = proposal::EFeeNotWithdrawable)]
fun withdraw_fee_not_passed_aborts() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );
        test_runner::destroy(proposal.withdraw_fee(runner.ctx()));
        abort
    });
}

#[test, expected_failure(abort_code = proposal::ENotProposer)]
fun withdraw_fee_non_proposer_aborts() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );
        pass_proposal(runner, proposal, clock);

        let validators = runner.genesis_validator_addresses();
        runner.set_sender(validators[0]);
        test_runner::destroy(proposal.withdraw_fee(runner.ctx()));
        abort
    });
}

#[test]
fun validator_voting() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );

        let validators = runner.genesis_validator_addresses();
        let mist = 1_000_000_000;

        runner.set_sender(validators[0]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_yes_vote(), clock, ctx);
        });

        runner.set_sender(validators[1]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_no_vote(), clock, ctx);
        });

        runner.system_tx!(|system, _ctx| {
            let p = proposal.progress(system);
            assert!(p.yes() == 100 * mist);
            assert!(p.no() == 100 * mist);
            assert!(p.abstain() == 0);
            assert!(p.no_with_veto() == 0);
            assert!(p.total_stake() == 300 * mist);
        });

        assert!(proposal.result() == voting_result::pending());
    });
}

#[test, expected_failure(abort_code = proposal::EVoteAlreadyCast)]
fun validator_double_vote_aborts() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );

        let validators = runner.genesis_validator_addresses();
        runner.set_sender(validators[0]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_yes_vote(), clock, ctx);
        });
        runner.set_sender(validators[0]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_no_vote(), clock, ctx);
        });
        abort
    });
}

#[test, expected_failure(abort_code = proposal::ENotActiveValidator)]
fun non_validator_vote_aborts() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );

        runner.set_sender(test_helpers::proposer());
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_yes_vote(), clock, ctx);
        });
        abort
    });
}

#[test, expected_failure(abort_code = proposal::EVotingNotOpen)]
fun vote_after_expiry_aborts() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );
        clock.increment_for_testing(FOURTEEN_DAYS_MS);

        let validators = runner.genesis_validator_addresses();
        runner.set_sender(validators[0]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_yes_vote(), clock, ctx);
        });
        abort
    });
}

#[test]
fun staker_vote_remove_revote() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );

        let validators = runner.genesis_validator_addresses();
        let staker = @0x20;
        let proposal_id = object::id(proposal);
        let mist = 1_000_000_000;

        runner.set_sender(staker);
        let staked_sui = runner.stake_with_and_take(validators[0], 10);
        runner.advance_epoch(option::none()).destroy_for_testing();

        let mut voting_stake;
        runner.system_tx!(|system, ctx| {
            voting_stake = voting_stake::new(system, staked_sui, ctx);
        });

        proposal.vote_as_staker(&mut voting_stake, vote_option::new_no_vote(), clock, runner.ctx());
        assert!(voting_stake.get_vote_for_proposal(proposal_id).is_no());
        runner.system_tx!(|system, _ctx| {
            let p = proposal.progress(system);
            assert!(p.no() == 10 * mist);
            assert!(p.yes() == 0);
        });

        proposal.remove_staker_vote(&mut voting_stake);
        runner.system_tx!(|system, _ctx| {
            let p = proposal.progress(system);
            assert!(p.no() == 0);
            assert!(p.yes() == 0);
        });

        proposal.vote_as_staker(
            &mut voting_stake,
            vote_option::new_yes_vote(),
            clock,
            runner.ctx(),
        );
        assert!(voting_stake.get_vote_for_proposal(proposal_id).is_yes());
        runner.system_tx!(|system, _ctx| {
            let p = proposal.progress(system);
            assert!(p.yes() == 10 * mist);
            assert!(p.no() == 0);
        });

        proposal.remove_staker_vote(&mut voting_stake);
        test_runner::destroy(voting_stake.destroy());
    });
}

#[test]
fun remove_staker_vote_after_finalization() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );

        let validators = runner.genesis_validator_addresses();
        let staker = @0x20;
        let mist = 1_000_000_000;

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
        pass_proposal(runner, proposal, clock);
        assert!(proposal.result() == voting_result::passed());

        runner.system_tx!(|system, _ctx| {
            let p = proposal.progress(system);
            assert!(p.yes() == 310 * mist);
        });

        proposal.remove_staker_vote(&mut voting_stake);

        runner.system_tx!(|system, _ctx| {
            let p = proposal.progress(system);
            assert!(p.yes() == 310 * mist);
        });

        test_runner::destroy(voting_stake.destroy());
    });
}

#[test]
fun multi_staker_same_validator() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );

        let validators = runner.genesis_validator_addresses();
        let staker_a = @0x20;
        let staker_b = @0x30;
        let mist = 1_000_000_000;

        runner.set_sender(staker_a);
        let staked_a = runner.stake_with_and_take(validators[0], 10);
        runner.set_sender(staker_b);
        let staked_b = runner.stake_with_and_take(validators[0], 20);
        runner.advance_epoch(option::none()).destroy_for_testing();

        let mut vs_a;
        runner.set_sender(staker_a);
        runner.system_tx!(|system, ctx| {
            vs_a = voting_stake::new(system, staked_a, ctx);
        });

        let mut vs_b;
        runner.set_sender(staker_b);
        runner.system_tx!(|system, ctx| {
            vs_b = voting_stake::new(system, staked_b, ctx);
        });

        proposal.vote_as_staker(&mut vs_a, vote_option::new_abstain_vote(), clock, runner.ctx());
        proposal.vote_as_staker(
            &mut vs_b,
            vote_option::new_no_with_veto_vote(),
            clock,
            runner.ctx(),
        );

        runner.system_tx!(|system, _ctx| {
            let p = proposal.progress(system);
            assert!(p.abstain() == 10 * mist);
            assert!(p.no_with_veto() == 20 * mist);
            assert!(p.yes() == 0);
            assert!(p.no() == 0);
        });

        runner.set_sender(validators[0]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_yes_vote(), clock, ctx);
        });

        runner.system_tx!(|system, _ctx| {
            let p = proposal.progress(system);
            assert!(p.abstain() == 10 * mist);
            assert!(p.no_with_veto() == 20 * mist);
            assert!(p.yes() == 100 * mist);
        });

        proposal.remove_staker_vote(&mut vs_a);
        proposal.remove_staker_vote(&mut vs_b);
        test_runner::destroy(vs_a.destroy());
        test_runner::destroy(vs_b.destroy());
    });
}
