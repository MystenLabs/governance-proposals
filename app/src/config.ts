export type Network = "mainnet" | "testnet" | "devnet" | "localnet";

export const GRPC_URLS: Record<Network, string> = {
  mainnet: "https://fullnode.mainnet.sui.io:443",
  testnet: "https://fullnode.testnet.sui.io:443",
  devnet: "https://fullnode.devnet.sui.io:443",
  localnet: "http://127.0.0.1:9000",
};

/**
 * MVR-style name used by the generated bindings (`src/contracts`). It is resolved
 * to the on-chain address at runtime via the gRPC client's `mvr.overrides`
 * (see `dApp-kit.ts`), so generated call helpers never need a hardcoded address.
 */
export const PACKAGE_ALIAS = "@local-pkg/voting";

type Deployment = { packageId: string; registryId: string };

/**
 * Localnet ids change on every fresh genesis, so they are injected at build time
 * from a gitignored `app/.env.local` (written by `scripts/publish.sh`) rather than
 * committed. Localnet only appears as a selectable network when both are present.
 */
const localnet: Deployment | undefined =
  import.meta.env.VITE_LOCALNET_PACKAGE_ID && import.meta.env.VITE_LOCALNET_REGISTRY_ID
    ? {
        packageId: import.meta.env.VITE_LOCALNET_PACKAGE_ID,
        registryId: import.meta.env.VITE_LOCALNET_REGISTRY_ID,
      }
    : undefined;

/** Deployed `voting` package + its shared `VotingRegistry`, per network. */
export const DEPLOYMENTS: Partial<Record<Network, Deployment>> = {
  testnet: {
    packageId:
      "0xffde959c12dd400fe899406882c173493e0792399e39732e4fccb48b9644cb00",
    registryId:
      "0xc9bed90b366e90927f071941848219a8e44c6de9832eb3dc23e9153ea9fed48c",
  },
  ...(localnet && { localnet }),
};

/** Prefer localnet when it's configured — you're clearly developing against it. */
export const DEFAULT_NETWORK: Network = localnet ? "localnet" : "testnet";

export const MIST_PER_SUI = 1_000_000_000n;
/** Spam-protection bond locked on activation (`registry::ACTIVATION_FEE`). */
export const ACTIVATION_FEE_MIST = 1_000n * MIST_PER_SUI;
/** Active voting window (`registry::VOTE_DURATION_MS`). */
export const VOTE_DURATION_MS = 14 * 24 * 60 * 60 * 1000;

/** Outcome thresholds, mirrored from `proposal::finalize` (stake-weighted). */
export const THRESHOLDS = {
  /** Passes when `yes > 2/3` of total stake. */
  pass: { num: 2, den: 3 },
  /** Vetoed when `no_with_veto > 1/3` of total stake. */
  veto: { num: 1, den: 3 },
  /** Fails early when `no + abstain + no_with_veto > 1/2` of total stake. */
  fail: { num: 1, den: 2 },
} as const;
