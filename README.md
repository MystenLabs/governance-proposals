# Governance Proposals

## Mainnet deployment

- **Package:** [`0x3ae90cc3c46ada2e298de5c18d2dd731bac6622ddebc7c9dd903f732dbc96dc2`](https://suiscan.xyz/mainnet/object/0x3ae90cc3c46ada2e298de5c18d2dd731bac6622ddebc7c9dd903f732dbc96dc2)
- **Registry:** [`0x02d845287a58928fe3aa34ccf780d6a6d5bf630b0c3b486828fa926488ac7365`](https://suiscan.xyz/mainnet/object/0x02d845287a58928fe3aa34ccf780d6a6d5bf630b0c3b486828fa926488ac7365)
- **Immutable:** the upgrade capability was destroyed in tx [`8USNSTqeS9RqKQhfC1WhxGdi54GCJ2jc6ojaZNeYDuSb`](https://suiscan.xyz/mainnet/tx/8USNSTqeS9RqKQhfC1WhxGdi54GCJ2jc6ojaZNeYDuSb) — the package can no longer be upgraded.

An on-chain governance package that enables stake-weighted voting by validators and their delegators, designed for emergency situations on the Sui network.

This is **not** meant to replace the existing SIP process. It is a dedicated mechanism for responding to unexpected, time-sensitive situations where the validator set needs to reach consensus quickly.

_The design is inspired by [Cosmos's on-chain governance](https://docs.cosmos.network/hub/latest/governance/process)_

## Overview

The system implements a two-phase proposal lifecycle with stake-weighted voting. Votes are weighted by the amount of staked SUI, and both validators and individual stakers can participate. The voting options are: **Yes**, **No**, **Abstain**, and **No With Veto**.

## Proposal Lifecycle

### 1. Creation (Pre-Vote Phase)

Anyone can create a proposal with a text description. The proposal starts in a **pre-vote** phase — no fee is required at this point. During pre-vote, validators and stakers can already cast votes, allowing the proposer to gauge interest and build support before committing funds.

### 2. Activation

When the proposer is ready, they activate the proposal by locking a **1,000 SUI** fee. This starts a **14-day** voting window. Only the original proposer can activate their proposal. The fee acts as spam protection — it is only returned if the proposal passes.

### 3. Voting

During both the pre-vote phase and the active voting window, participants can cast votes:

- **Validators** vote directly. Their vote carries the weight of their total stake, minus any stake that their delegators have voted with independently.
- **Stakers** (delegators) can vote independently of their validator by wrapping their `StakedSui` into a `VotingStake` object. Their vote is weighted by the amount of SUI they have staked. This stake is subtracted from their validator's voting power for that option, so there is no double-counting.

Stakers can remove and re-cast their vote while the proposal is still active. Validators cannot change their vote once cast.

### 4. Finalization

A proposal can be finalized once any of the following conditions are met:

- The **14-day** voting window has elapsed, OR
- An **early resolution** threshold has been reached (see below)

The result is determined by stake weight:

| Result | Condition |
|---|---|
| **Vetoed** | No With Veto > 1/3 of total active validator stake |
| **Passed** | Yes > 2/3 of total active validator stake (and not vetoed) |
| **Not Passed** | Everything else |

Veto takes priority — a proposal can be vetoed even if it has enough Yes votes to pass.

#### Early Resolution

The vote can be finalized before the 14-day window ends if:

- **Early pass**: Yes > 2/3 of total stake
- **Early veto**: No With Veto > 1/3 of total stake
- **Early fail**: No + Abstain + No With Veto > 1/2 of total stake

### 5. Fee Recovery

If the proposal **passes**, the proposer can withdraw their 1,000 SUI fee. If the proposal does not pass or is vetoed, the fee is **not** returned.

## Voting Weight Mechanics

Voting power is derived from the active validator set's stake distribution at the time `progress` or `finalize` is called. For each active validator:

1. Each staker's vote is counted individually, weighted by their staked SUI amount.
2. The validator's own vote (if cast) carries the **remaining** weight: their total stake minus the sum of all their stakers' individual votes.

This means stakers can vote differently from their validator without any double-counting.

## Modules

| Module | Purpose |
|---|---|
| `registry` | Singleton that tracks activated proposals and enforces the activation fee |
| `proposal` | Core logic: creation, voting, progress tallying, finalization, fee withdrawal |
| `voting_stake` | Wraps `StakedSui` to let delegators vote independently (up to 100 active votes per object) |
| `vote_option` | Enum: `Yes`, `No`, `Abstain`, `NoWithVeto` |
| `vote_progress` | Aggregated tally struct returned by `proposal::progress` |
| `voting_result` | Enum: `Pending`, `Passed`, `NotPassed`, `Vetoed` |
