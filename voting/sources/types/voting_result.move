module voting::voting_result;

public enum VotingResult has copy, drop, store {
    Pending,
    Passed,
    NotPassed,
    Vetoed,
}

public(package) fun pending(): VotingResult { VotingResult::Pending }
public(package) fun passed(): VotingResult { VotingResult::Passed }
public(package) fun not_passed(): VotingResult { VotingResult::NotPassed }
public(package) fun vetoed(): VotingResult { VotingResult::Vetoed }
