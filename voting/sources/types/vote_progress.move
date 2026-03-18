module voting::vote_progress;

/// Aggregated vote progress for a proposal
public struct VoteProgress has copy, drop, store {
    yes: u64,
    no: u64,
    abstain: u64,
    no_with_veto: u64,
    /// The total stake of all active validators (the denominator for threshold checks).
    total_stake: u64,
}

public(package) fun new(yes: u64, no: u64, abstain: u64, no_with_veto: u64, total_stake: u64): VoteProgress {
    VoteProgress { yes, no, abstain, no_with_veto, total_stake }
}

public fun yes(self: &VoteProgress): u64 { self.yes }
public fun no(self: &VoteProgress): u64 { self.no }
public fun abstain(self: &VoteProgress): u64 { self.abstain }
public fun no_with_veto(self: &VoteProgress): u64 { self.no_with_veto }
public fun total_stake(self: &VoteProgress): u64 { self.total_stake }
