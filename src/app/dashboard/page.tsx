import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { toProtocolSummary } from "@/components/protocols/protocol-card";
import { getAllProtocols } from "@/features/protocols/registry";
import { platformStats } from "@/data/protocol-catalog";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your NetViz Studio home: quick access to visualizers, labs, and learning progress.",
};

// Registry-derived data is computed on the server so the client bundle stays free of simulators.
export default function DashboardPage() {
  return (
    <DashboardView
      protocols={getAllProtocols().map(toProtocolSummary)}
      stats={{ protocolsTotal: platformStats.protocolsTotal, implemented: platformStats.implemented }}
    />
  );
}
