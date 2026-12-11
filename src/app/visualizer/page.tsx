"use client";

import { useEffect, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/layout/app-sidebar";
import { SimulationCanvas } from "@/components/simulation/simulation-canvas";
import { SimulationControls } from "@/components/simulation/simulation-controls";
import { EventTimeline } from "@/components/simulation/event-timeline";
import { ExplanationPanel } from "@/components/simulation/explanation-panel";
import { PacketInspector } from "@/components/simulation/packet-inspector";
import { TcpStatePanel, UdpComparisonPanel, StatisticsPanel } from "@/components/simulation/statistics-panel";
import { ProtocolSelector, ProtocolConfigForm } from "@/components/protocols/protocol-config-form";
import { useSimulationStore } from "@/features/simulation/simulation-store";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { Tabs } from "@/components/ui";
import dynamic from "next/dynamic";

// Each protocol visualizer is code-split: only the selected one is downloaded.
const loading = () => <div className="p-6 text-sm text-muted-foreground">Loading visualizer…</div>;
const OspfVisualizer = dynamic(() => import("@/components/protocols/ospf/ospf-visualizer").then((m) => m.OspfVisualizer), { loading });
const BgpVisualizer = dynamic(() => import("@/components/protocols/bgp/bgp-visualizer").then((m) => m.BgpVisualizer), { loading });
const DhcpVisualizer = dynamic(() => import("@/components/protocols/dhcp/dhcp-visualizer").then((m) => m.DhcpVisualizer), { loading });
const DnsVisualizer = dynamic(() => import("@/components/protocols/dns/dns-visualizer").then((m) => m.DnsVisualizer), { loading });
const NatVisualizer = dynamic(() => import("@/components/protocols/nat/nat-visualizer").then((m) => m.NatVisualizer), { loading });
const Ipv4Visualizer = dynamic(() => import("@/components/protocols/ipv4/ipv4-visualizer").then((m) => m.Ipv4Visualizer), { loading });
const Ipv6Visualizer = dynamic(() => import("@/components/protocols/ipv6/ipv6-visualizer").then((m) => m.Ipv6Visualizer), { loading });
const StpVisualizer = dynamic(() => import("@/components/protocols/stp/stp-visualizer").then((m) => m.StpVisualizer), { loading });
const ArpVisualizer = dynamic(() => import("@/components/protocols/arp/arp-visualizer").then((m) => m.ArpVisualizer), { loading });
const VlanVisualizer = dynamic(() => import("@/components/protocols/vlan/vlan-visualizer").then((m) => m.VlanVisualizer), { loading });
const MplsVisualizer = dynamic(() => import("@/components/protocols/mpls/mpls-visualizer").then((m) => m.MplsVisualizer), { loading });
const IcmpVisualizer = dynamic(() => import("@/components/protocols/icmp/icmp-visualizer").then((m) => m.IcmpVisualizer), { loading });
const RipVisualizer = dynamic(() => import("@/components/protocols/rip/rip-visualizer").then((m) => m.RipVisualizer), { loading });
const IsisVisualizer = dynamic(() => import("@/components/protocols/isis/isis-visualizer").then((m) => m.IsisVisualizer), { loading });
const TlsVisualizer = dynamic(() => import("@/components/protocols/tls/tls-visualizer").then((m) => m.TlsVisualizer), { loading });
const QuicVisualizer = dynamic(() => import("@/components/protocols/quic/quic-visualizer").then((m) => m.QuicVisualizer), { loading });

function VisualizerContent() {
  const searchParams = useSearchParams();
  const protocolId = useSimulationStore((s) => s.protocolId);
  const loadProtocol = useSimulationStore((s) => s.loadProtocol);
  const [rightTab, setRightTab] = useState("explain");

  useKeyboardShortcuts();

  useEffect(() => {
    const param = searchParams.get("protocol") ?? "tcp";
    loadProtocol(param);
  }, [searchParams, loadProtocol]);

  // The simulation engine is a module-level singleton; stop its timer when leaving the page.
  useEffect(() => () => useSimulationStore.getState().pause(), []);

  if (protocolId === "ospf") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "ospf"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <OspfVisualizer />
      </div>
    );
  }

  if (protocolId === "bgp") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "bgp"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <BgpVisualizer />
      </div>
    );
  }

  if (protocolId === "dhcp") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "dhcp"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <DhcpVisualizer />
      </div>
    );
  }

  if (protocolId === "dns") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "dns"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <DnsVisualizer />
      </div>
    );
  }

  if (protocolId === "nat") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "nat"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <NatVisualizer />
      </div>
    );
  }

  if (protocolId === "ipv4") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "ipv4"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <Ipv4Visualizer />
      </div>
    );
  }

  if (protocolId === "ipv6") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "ipv6"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <Ipv6Visualizer />
      </div>
    );
  }

  if (protocolId === "stp") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "stp"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <StpVisualizer />
      </div>
    );
  }

  if (protocolId === "arp") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "arp"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <ArpVisualizer />
      </div>
    );
  }

  if (protocolId === "vlan") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "vlan"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <VlanVisualizer />
      </div>
    );
  }

  if (protocolId === "mpls") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "mpls"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <MplsVisualizer />
      </div>
    );
  }

  if (protocolId === "icmp") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "icmp"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <IcmpVisualizer />
      </div>
    );
  }

  if (protocolId === "rip") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "rip"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <RipVisualizer />
      </div>
    );
  }

  if (protocolId === "isis") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "isis"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <IsisVisualizer />
      </div>
    );
  }

  if (protocolId === "tls") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "tls"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <TlsVisualizer />
      </div>
    );
  }

  if (protocolId === "quic") {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border space-y-3">
          <div className="w-48">
            <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
            <ProtocolSelector
              value={protocolId ?? "quic"}
              onChange={(id) => loadProtocol(id)}
            />
          </div>
        </div>
        <QuicVisualizer />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-border space-y-3">
        <div className="w-48">
          <label className="text-xs text-muted-foreground mb-1 block">Protocol</label>
          <ProtocolSelector
            value={protocolId ?? "tcp"}
            onChange={(id) => loadProtocol(id)}
          />
        </div>
        <ProtocolConfigForm />
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-3 p-3 min-h-0">
        <div className="flex flex-col gap-3 min-h-0">
          <SimulationCanvas />
          <SimulationControls />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <TcpStatePanel />
            <UdpComparisonPanel />
            <StatisticsPanel />
          </div>
          <EventTimeline />
        </div>

        <div className="flex flex-col gap-3 min-h-0 lg:max-h-[calc(100vh-8rem)]">
          <Tabs
            value={rightTab}
            onValueChange={setRightTab}
            tabs={[
              { id: "explain", label: "Explanation" },
              { id: "inspect", label: "Inspector" },
            ]}
          />
          {rightTab === "explain" ? <ExplanationPanel /> : <PacketInspector />}
        </div>
      </div>
    </div>
  );
}

export default function VisualizerPage() {
  return (
    <>
      <AppHeader
        title="Protocol Visualizer"
        description="Interactive simulation workspace for network protocols"
      />
      <Suspense fallback={<div className="p-6 text-muted-foreground">Loading visualizer...</div>}>
        <VisualizerContent />
      </Suspense>
    </>
  );
}
