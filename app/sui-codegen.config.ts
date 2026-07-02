import type { SuiCodegenConfig } from "@mysten/codegen";

const config: SuiCodegenConfig = {
  output: "./src/contracts",
  prune: true,
  packages: [
    {
      // Resolved to the on-chain address at runtime via the client's MVR
      // overrides (see `src/config.ts`).
      package: "@local-pkg/voting",
      path: "../voting",
    },
  ],
};

export default config;
