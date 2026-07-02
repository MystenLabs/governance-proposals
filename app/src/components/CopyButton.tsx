import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "../lib/utils";

/** Icon button that copies `value` to the clipboard with brief "copied" feedback. */
export function CopyButton({
  value,
  label = "Copy",
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      aria-label={label}
      title={copied ? "Copied!" : label}
      onClick={(e) => {
        // Safe to nest inside clickable rows: never trigger their navigation.
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className={cn(
        "inline-flex items-center justify-center text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-vote-yes" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
