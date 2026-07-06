import { ExternalLink } from "lucide-react";
import { shortAddress } from "../lib/format";
import { cn } from "../lib/utils";
import { CopyButton } from "./CopyButton";

/**
 * Shortened, copyable address. Pass `href` to also link the label out to an
 * explorer; the copy button is a sibling of the link (not nested in it), so it
 * stays valid and copies the full address regardless.
 */
export function Address({
  value,
  href,
  lead,
  tail,
  className,
}: {
  value: string;
  href?: string;
  lead?: number;
  tail?: number;
  className?: string;
}) {
  const label = shortAddress(value, lead, tail);
  return (
    <span className={cn("inline-flex items-center gap-1 font-mono", className)}>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 hover:text-sui"
        >
          {label}
          <ExternalLink className="h-3 w-3" />
        </a>
      ) : (
        <span>{label}</span>
      )}
      <CopyButton value={value} label="Copy address" />
    </span>
  );
}
