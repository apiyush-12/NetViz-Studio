/**
 * Single source of truth for "is Clerk usable?".
 *
 * Shared by the edge middleware and the client auth provider so both agree on
 * whether to enforce authentication or fall back to guest mode. Placeholder keys
 * copied from `.env.example` are treated as "not configured".
 */
const PLACEHOLDER_MARKERS = ["your_clerk_publishable_key", "netviz.local"];

export function isValidClerkPublishableKey(key: string | undefined): key is string {
  return (
    typeof key === "string" &&
    /^pk_(test|live)_/.test(key) &&
    !PLACEHOLDER_MARKERS.some((marker) => key.includes(marker))
  );
}

// `process.env.NEXT_PUBLIC_*` must be referenced literally so Next.js inlines it in client bundles.
export const clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export const isClerkConfigured = isValidClerkPublishableKey(clerkPublishableKey);
