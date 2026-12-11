import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Protocol visualizer",
  description: "Step through packet-level simulations of networking protocols.",
};

export default function VisualizerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
