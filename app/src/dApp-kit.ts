import { createDAppKit } from "@mysten/dapp-kit-react";
import { SuiGrpcClient } from "@mysten/sui/grpc";
import {
  DEPLOYMENTS,
  DEFAULT_NETWORK,
  GRPC_URLS,
  PACKAGE_ALIAS,
  type Network,
} from "./config";

// Only expose networks the package has actually been deployed to.
const networks = Object.keys(DEPLOYMENTS) as [Network, ...Network[]];

export const dAppKit = createDAppKit({
  enableBurnerWallet: import.meta.env.DEV,
  networks,
  defaultNetwork: DEFAULT_NETWORK,
  createClient(network) {
    const deployment = DEPLOYMENTS[network as Network];
    return new SuiGrpcClient({
      network,
      baseUrl: GRPC_URLS[network as Network],
      // Resolves the `@local-pkg/voting` name used by the generated bindings to
      // the real on-chain package id, so call helpers stay address-free.
      mvr: deployment
        ? { overrides: { packages: { [PACKAGE_ALIAS]: deployment.packageId } } }
        : undefined,
    });
  },
});

// Global type registration so the hooks infer the correct client/network.
declare module "@mysten/dapp-kit-react" {
  interface Register {
    dAppKit: typeof dAppKit;
  }
}
