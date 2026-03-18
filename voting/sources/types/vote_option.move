module voting::vote_option;

/// A list of valid options for a vote.
public enum VoteOption has copy, drop, store {
    Yes,
    No,
    Abstain,
    NoWithVeto,
}

public fun new_yes_vote(): VoteOption {
    VoteOption::Yes
}

public fun new_no_vote(): VoteOption {
    VoteOption::No
}

public fun new_abstain_vote(): VoteOption {
    VoteOption::Abstain
}

public fun new_no_with_veto_vote(): VoteOption {
    VoteOption::NoWithVeto
}

public fun is_yes(vote: &VoteOption): bool {
    *vote == VoteOption::Yes
}

public fun is_no(vote: &VoteOption): bool {
    *vote == VoteOption::No
}

public fun is_abstain(vote: &VoteOption): bool {
    *vote == VoteOption::Abstain
}

public fun is_no_with_veto(vote: &VoteOption): bool {
    *vote == VoteOption::NoWithVeto
}
