import { useEffect, useMemo, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { ExternalLink, ImageOff } from "lucide-react";
import { cn } from "../lib/utils";
import { parseSafeUrl, type SafeUrl } from "../lib/urls";
import { Button } from "./ui/button";

// react-markdown never renders raw HTML, so this is safe for untrusted, on-chain
// authored descriptions. We map every element to theme tokens instead of pulling in
// a typography plugin (keeps light/dark in sync automatically).
//
// Only http(s) URLs are actionable (javascript:/data:/relative render inert). Links
// may point anywhere, but opening one first pops a confirmation showing the real
// destination — so friendly link text can't hide where it goes (anti-phishing).
// Images are stricter: they only load from an allowlisted host (see lib/urls), since
// an image fetches on render and could be a tracking pixel.
//
// The `a` renderer is injected per-instance (see `Markdown` below) so a click can open
// the shared confirmation dialog.
const baseComponents: Components = {
  h1: ({ node: _n, ...p }) => <h2 className="mb-2 mt-5 text-base font-semibold first:mt-0" {...p} />,
  h2: ({ node: _n, ...p }) => <h3 className="mb-2 mt-4 text-sm font-semibold first:mt-0" {...p} />,
  h3: ({ node: _n, ...p }) => <h4 className="mb-1 mt-3 text-sm font-medium first:mt-0" {...p} />,
  h4: ({ node: _n, ...p }) => <h5 className="mb-1 mt-3 text-sm font-medium first:mt-0" {...p} />,
  p: ({ node: _n, ...p }) => <p className="my-2 leading-relaxed first:mt-0 last:mb-0" {...p} />,
  img: ({ node: _n, src, alt }) => {
    const url = parseSafeUrl(typeof src === "string" ? src : undefined);
    if (url?.allowed) {
      return (
        <img
          src={url.href}
          alt={alt ?? ""}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="my-3 max-h-96 rounded-sm border"
        />
      );
    }
    // Blocked image: never fetch from an untrusted host (tracking pixels, etc.).
    return (
      <span className="my-1 inline-flex items-center gap-1.5 rounded-sm border border-dashed px-2 py-1 text-xs text-muted-foreground">
        <ImageOff className="h-3.5 w-3.5 shrink-0" />
        {alt ? `Image hidden: ${alt}` : "Image hidden"}
        {url && <span>· {url.host}</span>}
      </span>
    );
  },
  ul: ({ node: _n, ...p }) => <ul className="my-2 list-disc space-y-1 pl-5" {...p} />,
  ol: ({ node: _n, ...p }) => <ol className="my-2 list-decimal space-y-1 pl-5" {...p} />,
  li: ({ node: _n, ...p }) => <li className="leading-relaxed marker:text-muted-foreground" {...p} />,
  blockquote: ({ node: _n, ...p }) => (
    <blockquote className="my-3 border-l-2 pl-3 italic text-muted-foreground" {...p} />
  ),
  hr: ({ node: _n, ...p }) => <hr className="my-4" {...p} />,
  pre: ({ node: _n, ...p }) => (
    <pre className="my-3 overflow-x-auto rounded-sm border bg-secondary/60 p-3 text-xs" {...p} />
  ),
  code: ({ node: _n, className, children, ...p }) => {
    const block = (className ?? "").includes("language-");
    return block ? (
      <code className={cn("font-mono", className)} {...p}>
        {children}
      </code>
    ) : (
      <code className="rounded-sm bg-secondary px-1 py-0.5 font-mono text-[0.85em]" {...p}>
        {children}
      </code>
    );
  },
  table: ({ node: _n, ...p }) => (
    <div className="my-3 overflow-x-auto">
      <table className="w-full border-collapse text-xs" {...p} />
    </div>
  ),
  th: ({ node: _n, ...p }) => <th className="border px-2 py-1 text-left font-medium" {...p} />,
  td: ({ node: _n, ...p }) => <td className="border px-2 py-1" {...p} />,
};

export function Markdown({ children, className }: { children: string; className?: string }) {
  const [pending, setPending] = useState<SafeUrl | null>(null);

  const components = useMemo<Components>(
    () => ({
      ...baseComponents,
      a: ({ node: _n, href, children: linkChildren }) => {
        const url = parseSafeUrl(href);
        // Non-http(s) URLs (javascript:, data:, relative, anchors) are never actionable.
        if (!url) return <span>{linkChildren}</span>;
        return (
          <a
            className="text-sui underline-offset-2 hover:underline"
            href={url.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            title={url.href}
            onClick={(e) => {
              // Intercept and confirm the destination before leaving the app.
              e.preventDefault();
              setPending(url);
            }}
          >
            {linkChildren}
          </a>
        );
      },
    }),
    [],
  );

  return (
    <div className={cn("wrap-break-word text-sm text-foreground/90", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
      <LinkWarningDialog url={pending} onClose={() => setPending(null)} />
    </div>
  );
}

// Confirmation shown before following any external link. The tab is opened from the
// dialog's own button click, so it stays within a user gesture (no popup blocking).
function LinkWarningDialog({ url, onClose }: { url: SafeUrl | null; onClose: () => void }) {
  useEffect(() => {
    if (!url) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [url, onClose]);

  if (!url) return null;

  const proceed = () => {
    window.open(url.href, "_blank", "noopener,noreferrer");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-warning-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border bg-card p-5 text-card-foreground shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
            <ExternalLink className="h-4 w-4" />
          </span>
          <div className="min-w-0 space-y-1">
            <h2 id="link-warning-title" className="text-sm font-semibold">
              Open external link?
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Proposal descriptions are untrusted. Only continue if you recognize and trust
              where this link goes.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <p className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
            Destination
          </p>
          <div className="max-h-28 overflow-y-auto rounded-sm border bg-secondary/40 px-3 py-2">
            <span className="break-all font-mono text-xs text-foreground">{url.href}</span>
          </div>
          <p className="text-[0.7rem] text-muted-foreground">Opens in a new tab.</p>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" autoFocus onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={proceed}>Open link</Button>
        </div>
      </div>
    </div>
  );
}
