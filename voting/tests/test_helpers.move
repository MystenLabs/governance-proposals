#[test_only]
module voting::test_helpers;

use sui::clock::{Self, Clock};
use sui::test_scenario::return_shared;
use sui_system::test_runner::{Self, TestRunner};
use voting::proposal::{Self, Proposal};
use voting::registry::{Self, VotingRegistry};

const PROPOSER: address = @0x10;

/// 3 validators (100 SUI each), shared VotingRegistry, Proposal in pre-vote, Clock at 0.
public macro fun test_tx($f: |&mut TestRunner, &mut VotingRegistry, &mut Proposal, &mut Clock|) {
    let mut runner = test_runner::new().validators_count(3).validators_initial_stake(100).build();
    runner.advance_epoch(option::none()).destroy_for_testing();

    runner.set_sender(proposer());
    registry::init_for_testing(runner.ctx());

    let scenario = runner.scenario_mut();
    scenario.next_tx(proposer());
    proposal::create_and_share(
        b"Test proposal".to_string(),
        b"Test proposal body".to_string(),
        scenario.ctx(),
    );

    let scenario = runner.scenario_mut();
    scenario.next_tx(proposer());
    let mut registry = scenario.take_shared<VotingRegistry>();
    let mut proposal = scenario.take_shared<Proposal>();
    let mut clock = clock::create_for_testing(scenario.ctx());

    $f(&mut runner, &mut registry, &mut proposal, &mut clock);

    return_shared(registry);
    return_shared(proposal);
    clock.destroy_for_testing();
    runner.finish();
}

public fun proposer(): address { PROPOSER }
