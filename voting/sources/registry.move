module voting::registry;

#[error(code = 0)]
const EInvalidVersion: vector<u8> =
    b"This version of the package is no longer supported. Please use the latest version.";

/// The version of the system.id
const VERSION: u64 = 1;
/// 1 day in MS, so we can derive other dates.
const DAY_MS: u64 = 24 * 60 * 60 * 1000;



public struct VotingRegistry has key {
    id: UID,
    // stores the total vote sequence numbers (and used to generate next vote)
    vote_sequence_no: u64,
}

/// A "global" read-only object used from votes to:
/// 1. version-gate the contract
/// 2. keep a global set of constants that are configurable from the system
public struct VotingConfig has key {
    id: UID,
    version: u64,
    minimum_duration_timestamp_ms: u64,
    vote_duration_timestamp_ms: u64,
}

public fun assert_valid_version(config: &VotingConfig) {
    assert!(config.version == VERSION, EInvalidVersion);
}
