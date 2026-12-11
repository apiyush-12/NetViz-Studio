"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Copy text and expose a short-lived "copied" flag for button feedback.
 *
 * - `key` lets one component track several copy buttons (`copiedKey === "x"`).
 * - The reset timer is cleared on unmount and on rapid repeat clicks.
 * - Clipboard failures (insecure origin, denied permission) resolve to `false`
 *   instead of throwing an unhandled rejection.
 */
export function useCopyToClipboard(resetMs = 2000) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = useCallback(
    async (text: string, key = "default"): Promise<boolean> => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        return false;
      }
      setCopiedKey(key);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopiedKey(null), resetMs);
      return true;
    },
    [resetMs],
  );

  return { copiedKey, copy };
}
