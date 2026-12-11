import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lab progress",
  description: "Review your completed labs, scores, and time spent.",
};

export default function LabProgressLayout({ children }: { children: React.ReactNode }) {
  return children;
}
