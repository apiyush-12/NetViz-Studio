"use client";

import React from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkPublishableKey, isClerkConfigured } from "@/lib/clerk-config";

// Re-exported for existing imports.
export { isClerkConfigured };

export function ClerkAuthProvider({ children }: { children: React.ReactNode }) {
  if (isClerkConfigured && clerkPublishableKey) {
    return <ClerkProvider publishableKey={clerkPublishableKey}>{children}</ClerkProvider>;
  }

  return <>{children}</>;
}
