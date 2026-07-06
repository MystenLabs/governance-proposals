# Establish Sui on-chain governance

## Summary

This proposal ratifies an on-chain governance process for the Sui validator set, to be used for **emergencies and one-time, out-of-protocol actions**. Approving it does two things:

1. **Adopts the scope and rules below** as the network's shared understanding of *when* and *how* on-chain votes are run.
2. **Exercises the voting mechanism end-to-end**, so validators and stakers are familiar with the flow *before* it is needed in a real emergency.

A **Yes** vote means: _"I accept this framework as the way Sui runs emergency and out-of-protocol on-chain votes."_

## Scope — what this governance is, and isn't

- **In scope:** one-time, out-of-protocol actions; emergencies; incident response.
- **Out of scope:** technical designs and protocol evolution — these remain with the **SIP process**.

On-chain governance and SIPs are complementary. SIPs decide how the protocol *evolves*; on-chain governance authorizes *irregular, time-sensitive actions* the protocol should not have to wait on. This boundary is part of what is being ratified.

## The process being ratified

1. **Anyone can propose.** Proposals begin in a **pre-vote** phase. The proposer promotes a proposal to the **vote** phase when ready, which locks a **1,000 SUI bond** as a light anti-spam gate (refunded if the proposal passes).
2. **A vote must reach 2/3 stake-weight approval within 2 weeks**, or it is rejected. The 2/3 threshold matches consensus.
3. **Attention is earned, not owed.** Validators are not obligated to review every proposal. It is the **proposer's responsibility** to rally the community. Low-stakes proposals are expected to struggle to find voters — this is an intended equilibrium, not a bug.
4. **Pre-vote signaling carries over.** Validators and stakers may signal support during pre-vote; those votes carry into the vote phase automatically if the proposal is advanced.
5. **A passing vote is not a mandate.** It is a strong, urgent signal that the community wants the proposed action taken without delay — but it is non-binding and does not execute on-chain automatically. Implementation remains at the discretion of those in a position to act.

## Voting rules

Votes are weighted by active validator stake. A vote resolves as soon as any threshold below is crossed (early resolution), or when the 2-week window ends.

- **Pass** — Yes > **2/3** of total active validator stake.
- **Veto** — No-With-Veto > **1/3** of total stake. Veto takes priority over Pass.
- **Reject (early)** — No + Abstain + No-With-Veto > **1/2** of total stake.

The four options are **Yes**, **No**, **Abstain**, and **No With Veto**. `No` is a plain rejection; `No With Veto` is a stronger signal that the proposal is spam or harmful and should not have been raised.

## Staker autonomy

- A validator's vote is the **default** for all of its stakers.
- A staker may vote **independently** — before their validator votes (the preference is preserved if the validator votes later), or **against** their validator after the fact.
- **Voting never requires unstaking.**

## What approving this proposal does

- Adopts the scope, process, and voting rules above as the network's governance baseline for emergency and out-of-protocol actions.
- Serves as the validator set's **first end-to-end run** of the voting flow, so the mechanism is familiar before it is relied upon under pressure.

## What it does not do

- It does **not** change or replace the SIP process.
- It does **not** alter any protocol parameter or authorize any specific action beyond adopting this framework.
