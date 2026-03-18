#[test_only, allow(unused_variable, unused_mut_ref, unused_use, dead_code, lint(share_owned))]
module voting::finalization_tests;

use sui_system::test_runner::{Self, TestRunner};
use voting::proposal::{Self, Proposal};
use voting::registry::activation_fee;
use voting::test_helpers;
use voting::vote_option;
use voting::voting_result;

const FOURTEEN_DAYS_MS: u64 = 14 * 24 * 60 * 60 * 1000;

#[test]
fun finalize_not_passed() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee() as u64),
            clock,
            runner.ctx(),
        );
        let validators = runner.genesis_validator_addresses();

        runner.set_sender(validators[0]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_yes_vote(), clock, ctx);
        });
        runner.set_sender(validators[1]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_no_vote(), clock, ctx);
        });
        runner.set_sender(validators[2]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_no_vote(), clock, ctx);
        });

        clock.increment_for_testing(FOURTEEN_DAYS_MS);
        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });

        assert!(proposal.result() == voting_result::not_passed());
    });
}

#[test]
fun finalize_vetoed() {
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
        runner.set_sender(validators[1]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_no_with_veto_vote(), clock, ctx);
        });
        runner.set_sender(validators[2]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_no_with_veto_vote(), clock, ctx);
        });

        clock.increment_for_testing(FOURTEEN_DAYS_MS);
        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });

        assert!(proposal.result() == voting_result::vetoed());
    });
}

#[test]
fun finalize_no_participation() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );

        clock.increment_for_testing(FOURTEEN_DAYS_MS);
        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });

        assert!(proposal.result() == voting_result::not_passed());
    });
}

#[test]
fun finalize_early_pass() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );
        let validators = runner.genesis_validator_addresses();

        let mut i = 0;
        while (i < validators.length()) {
            runner.set_sender(validators[i]);
            runner.system_tx!(|system, ctx| {
                proposal.vote_as_validator(system, vote_option::new_yes_vote(), clock, ctx);
            });
            i = i + 1;
        };

        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });

        assert!(proposal.result() == voting_result::passed());
    });
}

#[test]
fun finalize_early_veto() {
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
            proposal.vote_as_validator(system, vote_option::new_no_with_veto_vote(), clock, ctx);
        });
        runner.set_sender(validators[1]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_no_with_veto_vote(), clock, ctx);
        });

        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });

        assert!(proposal.result() == voting_result::vetoed());
    });
}

#[test]
fun finalize_early_fail() {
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
            proposal.vote_as_validator(system, vote_option::new_no_vote(), clock, ctx);
        });
        runner.set_sender(validators[1]);
        runner.system_tx!(|system, ctx| {
            proposal.vote_as_validator(system, vote_option::new_abstain_vote(), clock, ctx);
        });

        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });

        assert!(proposal.result() == voting_result::not_passed());
    });
}

#[test, expected_failure(abort_code = proposal::EVotingStillOpen)]
fun finalize_premature_aborts() {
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

        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });
        abort
    });
}

#[test, expected_failure(abort_code = proposal::ECannotFinalizePreVoteProposal)]
fun finalize_prevote_aborts() {
    test_helpers::test_tx!(|runner, _registry, proposal, clock| {
        clock.increment_for_testing(FOURTEEN_DAYS_MS);
        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });
        abort
    });
}

#[test, expected_failure(abort_code = proposal::EVotingAlreadyFinalized)]
fun finalize_twice_aborts() {
    test_helpers::test_tx!(|runner, registry, proposal, clock| {
        registry.activate_proposal(
            proposal,
            test_runner::mint(activation_fee()),
            clock,
            runner.ctx(),
        );

        clock.increment_for_testing(FOURTEEN_DAYS_MS);
        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });
        runner.system_tx!(|system, _ctx| {
            proposal.finalize(system, clock);
        });
        abort
    });
}
