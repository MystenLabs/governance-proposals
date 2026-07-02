import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ConnectButton } from "@mysten/dapp-kit-react/ui";
import { useCurrentAccount } from "@mysten/dapp-kit-react";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Markdown } from "./Markdown";
import { useCreateProposal } from "../hooks/mutations";

const MAX_TITLE_LEN = 128;

export function NewProposal() {
  const account = useCurrentAccount();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [accepted, setAccepted] = useState(false);
  const create = useCreateProposal();
  const titleTrimmed = title.trim();
  const bodyTrimmed = description.trim();
  const canSubmit = titleTrimmed.length > 0 && accepted;

  const submit = () => {
    if (!canSubmit) return;
    create.mutate(
      { title: titleTrimmed, description: bodyTrimmed },
      { onSuccess: (id) => navigate(`/proposal/${id}`) },
    );
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All proposals
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>New proposal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Creates a shared, pre-vote proposal. Activating it later locks a bond and
            starts the 14-day voting window. The details field supports Markdown. For
            safety, links and images only render for a few trusted domains — everything
            else shows as plain text.
          </p>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <label htmlFor="proposal-title" className="text-sm font-medium">
                Title
              </label>
              <span className="text-xs text-muted-foreground">
                {titleTrimmed.length}/{MAX_TITLE_LEN}
              </span>
            </div>
            <input
              id="proposal-title"
              autoFocus
              value={title}
              maxLength={MAX_TITLE_LEN}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short, one-line summary"
              disabled={!account || create.isPending}
              className="w-full rounded-lg border bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proposal-body" className="text-sm font-medium">
              Details
            </label>
            <textarea
              id="proposal-body"
              rows={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={"What is broken, why it's urgent, and the proposed fix.\n\n- Supporting detail\n- Links to context"}
              disabled={!account || create.isPending}
              className="w-full resize-none rounded-lg border bg-background p-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            />
          </div>

          {(titleTrimmed || bodyTrimmed) && (
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-medium">Preview</h3>
                <span className="text-xs text-muted-foreground">
                  Exactly how voters will see it
                </span>
              </div>
              <div className="rounded-lg border bg-background p-4">
                <h2 className="wrap-break-word text-lg font-semibold leading-snug">
                  {titleTrimmed || (
                    <span className="text-muted-foreground">Untitled proposal</span>
                  )}
                </h2>
                {bodyTrimmed && <Markdown className="mt-3">{description}</Markdown>}
              </div>
            </div>
          )}

          <div className="space-y-2.5 rounded-lg border bg-secondary/30 p-3.5">
            <p className="text-xs font-medium">Governance terms</p>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li className="flex gap-2">
                <span aria-hidden>•</span>
                <span>
                  This process is only for{" "}
                  <span className="font-medium text-foreground">
                    emergencies and one-time, out-of-protocol actions
                  </span>{" "}
                  — protocol changes and features belong in a SIP.
                </span>
              </li>
              <li className="flex gap-2">
                <span aria-hidden>•</span>
                <span>
                  Rallying validators and the community to vote is{" "}
                  <span className="font-medium text-foreground">my responsibility</span> — not the
                  Foundation's, nor the validators'.
                </span>
              </li>
              <li className="flex gap-2">
                <span aria-hidden>•</span>
                <span>
                  A passing vote is{" "}
                  <span className="font-medium text-foreground">not a mandate</span> — it is a strong,
                  urgent signal that the network should act, not a binding obligation or automatic
                  on-chain execution.
                </span>
              </li>
              <li className="flex gap-2">
                <span aria-hidden>•</span>
                <span>
                  Activating the proposal locks a{" "}
                  <span className="font-medium text-foreground">1,000 SUI bond</span>, returned only
                  if it passes.
                </span>
              </li>
            </ul>
            <label className="flex cursor-pointer items-start gap-2.5 pt-0.5">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                disabled={!account || create.isPending}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-sui disabled:cursor-not-allowed"
              />
              <span className="text-xs font-medium">I understand and accept these terms.</span>
            </label>
          </div>

          {create.error && (
            <p className="text-xs text-destructive-foreground">
              {create.error instanceof Error ? create.error.message : "Failed to create"}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            {account ? (
              <>
                <Button variant="ghost" onClick={() => navigate("/")}>
                  Cancel
                </Button>
                <Button
                  loading={create.isPending}
                  disabled={!canSubmit}
                  onClick={submit}
                >
                  Create proposal
                </Button>
              </>
            ) : (
              <ConnectButton />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
