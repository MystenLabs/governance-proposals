import type { ReactNode } from "react";
import { ConnectButton } from "@mysten/dapp-kit-react/ui";
import { useCurrentNetwork } from "@mysten/dapp-kit-react";
import { Link } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../lib/theme";
import { dAppKit } from "../dApp-kit";

export function Layout({ children }: { children: ReactNode }) {
  const network = useCurrentNetwork();
  const { theme, toggle } = useTheme();
  const networks = dAppKit.networks;
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="text-left">
            <span className="block text-sm font-semibold leading-tight">
              Governance Proposals
            </span>
            <span className="block text-xs text-muted-foreground">
              Sui emergency governance
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            {networks.length > 1 ? (
              <select
                value={network}
                onChange={(e) => dAppKit.switchNetwork(e.target.value as typeof network)}
                aria-label="Network"
                className="hidden h-9 cursor-pointer rounded-sm border bg-background px-2.5 text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:inline-block"
              >
                {networks.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            ) : (
              <span className="hidden rounded-sm border px-2.5 py-0.5 text-xs text-muted-foreground sm:inline">
                {network}
              </span>
            )}
            <button
              onClick={toggle}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-sm border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <ConnectButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
