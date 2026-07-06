// Security policy for links & images embedded in proposal descriptions.
//
// Descriptions are untrusted, on-chain authored Markdown, so any URL inside them
// is attacker-controlled: links can phish, and images can be tracking pixels (leak
// the viewer's IP) or hostile content. `parseSafeUrl` rejects any non-`http(s)` URL.
// Links may then point to any host but warn before opening (see components/Markdown);
// images are stricter and only load from an allowlisted host, because an image fetches
// on render.
//
// Tune this list to the domains your governance process trusts for inline images.
export const ALLOWED_HOSTS = [
  "github.com",
  "githubusercontent.com",
  "sui.io",
  "mystenlabs.com",
  "suiscan.xyz",
  "suivision.xyz",
] as const;

export interface SafeUrl {
  /** Normalized absolute URL. */
  href: string;
  /** Hostname only, e.g. `docs.sui.io`. */
  host: string;
  /** Whether `host` is on the allowlist (images only auto-load from allowlisted hosts). */
  allowed: boolean;
}

function hostAllowed(hostname: string): boolean {
  return ALLOWED_HOSTS.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
  );
}

/**
 * Parse a user-supplied URL. Returns `null` unless it is a well-formed `http`/`https`
 * URL — so `javascript:`, `data:`, relative and anchor links are all rejected. When
 * non-null, `allowed` reports whether the host is on the allowlist.
 */
export function parseSafeUrl(raw?: string | null): SafeUrl | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  return { href: url.href, host: url.hostname, allowed: hostAllowed(url.hostname) };
}
