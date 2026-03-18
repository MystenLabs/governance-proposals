# Sui Emergency Governance

The goal of this package is to introduce a way of having a governance-based vote from validators.

This is reserved to be used only for real emergency situations, with a great example being the Cetus incident back in 2025.

This is not meant to replace the current SIP process, it's only a process for dealing with unexpected situations.



## Design

- Anyone can put up a proposal by locking <INSERT_AMOUNT> SUI.
- There's a `pre-vote` phase where the proposer can collect interest from people. During this phase anyone can vote (validators, delegated stakers), but they can also cancel their vote (get their funds back for staked cases) during pre-vote
- Once the proposer feels ready, they can put the proposal in `active` mode, which will enable a 2-week duration.
-- If the vote does not pass, the proposer loses their fee.



