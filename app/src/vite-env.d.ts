/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Localnet `voting` package id — written by `scripts/publish.sh` into `.env.local`. */
  readonly VITE_LOCALNET_PACKAGE_ID?: string;
  /** Localnet shared `VotingRegistry` id — written by `scripts/publish.sh`. */
  readonly VITE_LOCALNET_REGISTRY_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
