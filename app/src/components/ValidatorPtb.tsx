import { useMemo, useState } from "react";
import { useCurrentClient } from "@mysten/dapp-kit-react";
import { useQuery } from "@tanstack/react-query";
import { Transaction } from "@mysten/sui/transactions";
import { isValidSuiAddress, normalizeSuiAddress, toBase64 } from "@mysten/sui/utils";
import { ExternalLink, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { CopyButton } from "./CopyButton";
import { cn } from "../lib/utils";
import { shortAddress } from "../lib/format";
import { addValidatorVote } from "../lib/tx";
import {
  VOTE_KINDS,
  VOTE_META,
  type ParsedProposal,
  type ValidatorMeta,
  type VoteKind,
} from "../lib/governance";

const SAGAT_SIGN_URL = "https://sagat.mystenlabs.com/tools/sign";

/** `vote_option` constructor that mints each `VoteOption` variant. */
const VOTE_FN: Record<VoteKind, string> = {
  Yes: "new_yes_vote",
  No: "new_no_vote",
  NoWithVeto: "new_no_with_veto_vote",
  Abstain: "new_abstain_vote",
};

const ADDRESS_PLACEHOLDER = "<YOUR_VALIDATOR_ADDRESS>";

/**
 * The CLI twin of `addValidatorVote`: mint the VoteOption, then
 * `vote_as_validator(proposal, system_state, vote, clock)`. `0x5`/`0x6` are the
 * well-known SuiSystemState/Clock objects the SDK injects automatically; the CLI
 * needs them spelled out. `--sender` pins the validator address (the tx sender is
 * the on-chain voter). Serialized unsigned by default so it can be signed offline
 * or with a multisig; gas budget is left to the CLI's auto-estimation.
 */
function buildCommand(packageId: string, proposalId: string, vote: VoteKind, sender: string) {
  return [
    "sui client ptb \\",
    `  --move-call ${packageId}::vote_option::${VOTE_FN[vote]} \\`,
    "  --assign vote \\",
    `  --move-call ${packageId}::proposal::vote_as_validator @${proposalId} @0x5 vote @0x6 \\`,
    `  --sender @${sender} \\`,
    "  --serialize-unsigned-transaction",
  ].join("\n");
}

export function ValidatorPtb({
  proposalId,
  packageId,
  proposal,
  validators,
}: {
  proposalId: string;
  packageId: string;
  proposal: ParsedProposal;
  validators: ValidatorMeta[];
}) {
  const client = useCurrentClient();
  const [vote, setVote] = useState<VoteKind | null>(null);
  const [address, setAddress] = useState("");

  const trimmed = address.trim();
  const valid = isValidSuiAddress(trimmed);
  const normalized = valid ? normalizeSuiAddress(trimmed) : "";

  const status = useMemo(() => {
    if (!trimmed) return null;
    if (!valid) return { ok: false, text: "Not a valid Sui address." };
    const validator = validators.find((v) => v.address === normalized);
    if (!validator) {
      return { ok: false, text: "Not in the active validator set — the call would abort." };
    }
    const existing =
      proposal.validator_votes.contents.find((e) => e.key === normalized)?.value.vote?.$kind ??
      null;
    if (existing) {
      return {
        ok: false,
        text: `${validator.name} already voted ${VOTE_META[existing].label}; validators can't change their vote.`,
      };
    }
    return { ok: true, text: `Voting as ${validator.name}.` };
  }, [trimmed, valid, normalized, validators, proposal]);

  // Build the exact same call as the wallet path, but with the validator pinned
  // as sender, so they can sign + execute it in the browser via Sagat.
  const bytesQuery = useQuery({
    queryKey: ["validatorVoteBytes", proposalId, vote, normalized],
    enabled: Boolean(vote && status?.ok),
    queryFn: async () => {
      const tx = new Transaction();
      tx.setSender(normalized);
      addValidatorVote(tx, proposalId, vote!, packageId);
      return toBase64(await tx.build({ client }));
    },
  });

  const command = vote
    ? buildCommand(packageId, proposalId, vote, normalized || ADDRESS_PLACEHOLDER)
    : null;

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Pick an option and paste your validator address to prepare the vote — sign it
        in the browser with the Sagat signer, or run it from your validator host with
        the Sui CLI.
      </p>

      <div className="grid grid-cols-2 gap-2">
        {VOTE_KINDS.map((k) => (
          <Button
            key={k}
            variant="outline"
            size="sm"
            onClick={() => setVote(k)}
            className={cn(vote === k && "ring-2 ring-ring")}
          >
            <span className={cn("h-2 w-2 rounded-full", VOTE_META[k].dot)} />
            {VOTE_META[k].label}
          </Button>
        ))}
      </div>

      <div className="space-y-1">
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="0x… your validator address"
          spellCheck={false}
          className="h-9 w-full rounded-lg border bg-background px-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {status && (
          <p className={cn("text-xs", status.ok ? "text-vote-yes" : "text-destructive-foreground")}>
            {status.text}
          </p>
        )}
      </div>

      {vote && status?.ok && (
        <div className="space-y-2">
          <p className="text-xs font-medium">Sign in your browser</p>
          <p className="text-xs text-muted-foreground">
            Copy these bytes, then approve with the wallet for{" "}
            <span className="font-mono">{shortAddress(normalized)}</span> in the Sagat
            signer.
          </p>
          {bytesQuery.data ? (
            <div className="relative">
              <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-all rounded-sm border bg-secondary/60 p-3 pr-11 text-xs leading-relaxed">
                <code>{bytesQuery.data}</code>
              </pre>
              <CopyButton
                value={bytesQuery.data}
                label="Copy transaction bytes"
                className="absolute right-2 top-2 h-7 w-7 rounded-sm border bg-background"
              />
            </div>
          ) : bytesQuery.error ? (
            <p className="text-xs text-destructive-foreground">
              Couldn’t build the transaction: {bytesQuery.error.message}
            </p>
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Building transaction…
            </div>
          )}
          <a
            href={SAGAT_SIGN_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center justify-center gap-2 rounded-lg border bg-transparent px-3 text-xs font-medium transition-colors hover:bg-secondary/60"
          >
            Sign/execute the bytes
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      {command && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium">Run from your validator host</p>
          <p className="text-xs text-muted-foreground">
            Serializes an unsigned transaction to sign offline or with a multisig —
            remove the{" "}
            <code className="rounded-sm bg-secondary px-1 py-0.5 font-mono">
              --serialize-unsigned-transaction
            </code>{" "}
            line to sign and run it directly.
          </p>
          <div className="relative">
            <pre className="overflow-x-auto rounded-sm border bg-secondary/60 p-3 pr-11 text-xs leading-relaxed">
              <code>{command}</code>
            </pre>
            <CopyButton
              value={command}
              label="Copy command"
              className="absolute right-2 top-2 h-7 w-7 rounded-sm border bg-background"
            />
          </div>
        </div>
      )}
    </div>
  );
}
