"use client";

import { useEffect, useState } from "react";
import { loadAllLabProgress } from "@/features/labs/lab-persistence";
import type { LabProgress } from "@/features/labs/lab-types";

const EMPTY: Record<string, LabProgress> = {};

/**
 * Hydration-safe access to saved lab progress.
 *
 * localStorage is unavailable during SSR, so reading it in the render body makes
 * the server HTML (no progress) differ from the first client render (saved
 * progress). This hook returns an empty map until mounted, then loads the real
 * data and stays in sync with changes made in other tabs.
 */
export function useAllLabProgress(userId?: string): Record<string, LabProgress> {
  const [progress, setProgress] = useState<Record<string, LabProgress>>(EMPTY);

  useEffect(() => {
    const load = () => setProgress(loadAllLabProgress(userId));
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, [userId]);

  return progress;
}
