"use client";

import { useEffect, Suspense, useState } from "react";
import { useParams } from "next/navigation";
import { AppHeader } from "@/components/layout/app-sidebar";
import { SimulationCanvas } from "@/components/simulation/simulation-canvas";
import { SimulationControls } from "@/components/simulation/simulation-controls";
import { EventTimeline } from "@/components/simulation/event-timeline";
import { ExplanationPanel } from "@/components/simulation/explanation-panel";
import { PacketInspector } from "@/components/simulation/packet-inspector";
import { TcpStatePanel, UdpComparisonPanel, StatisticsPanel } from "@/components/simulation/statistics-panel";
import { ProtocolConfigForm } from "@/components/protocols/protocol-config-form";
import { useSimulationStore } from "@/features/simulation/simulation-store";
import { getProtocol } from "@/features/protocols/registry";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { Tabs, Badge } from "@/components/ui";
import Link from "next/link";
import { OspfVisualizer } from "@/components/protocols/ospf/ospf-visualizer";
import { BgpVisualizer } from "@/components/protocols/bgp/bgp-visualizer";
import { DhcpVisualizer } from "@/components/protocols/dhcp/dhcp-visualizer";
import { DnsVisualizer } from "@/components/protocols/dns/dns-visualizer";
import { HttpVisualizer } from "@/components/protocols/http/http-visualizer";
import { NatVisualizer } from "@/components/protocols/nat/nat-visualizer";
import { Ipv4Visualizer } from "@/components/protocols/ipv4/ipv4-visualizer";
import { Ipv6Visualizer } from "@/components/protocols/ipv6/ipv6-visualizer";
import { StpVisualizer } from "@/components/protocols/stp/stp-visualizer";
import { ArpVisualizer } from "@/components/protocols/arp/arp-visualizer";
import { VlanVisualizer } from "@/components/protocols/vlan/vlan-visualizer";
import { MplsVisualizer } from "@/components/protocols/mpls/mpls-visualizer";
import { IcmpVisualizer } from "@/components/protocols/icmp/icmp-visualizer";
import { RipVisualizer } from "@/components/protocols/rip/rip-visualizer";
import { IsisVisualizer } from "@/components/protocols/isis/isis-visualizer";
import { TlsVisualizer } from "@/components/protocols/tls/tls-visualizer";
import { QuicVisualizer } from "@/components/protocols/quic/quic-visualizer";

function ProtocolDetailContent() {
  const params = useParams();
  const protocolId = params.protocolId as string;
  const protocol = getProtocol(protocolId);
  const loadProtocol = useSimulationStore((s) => s.loadProtocol);
  const [rightTab, setRightTab] = useState("explain");

  useKeyboardShortcuts();

  useEffect(() => {
    if (protocol?.status !== "planned") {
      loadProtocol(protocolId);
    }
  }, [protocolId, loadProtocol, protocol?.status]);

  if (!protocol) {
    return <div className="p-6">Protocol not found.</div>;
  }

  if (protocol.status === "planned") {
    return (
      <div className="p-6 text-center space-y-4">
        <h2 className="text-xl font-semibold">{protocol.name}</h2>
        <Badge variant="outline">Planned for future phase</Badge>
        <p className="text-muted-foreground max-w-md mx-auto">{protocol.summary}</p>
        <Link href="/protocols" className="text-primary hover:underline text-sm">
          ← Back to protocol library
        </Link>
      </div>
    );
  }

  if (protocolId === "ospf") {
    return <OspfVisualizer />;
  }

  if (protocolId === "bgp") {
    return <BgpVisualizer />;
  }

  if (protocolId === "dhcp") {
    return <DhcpVisualizer />;
  }

  if (protocolId === "dns") {
    return <DnsVisualizer />;
  }

  if (protocolId === "http" || protocolId === "https") {
    return <HttpVisualizer />;
  }

  if (protocolId === "nat") {
    return <NatVisualizer />;
  }

  if (protocolId === "ipv4") {
    return <Ipv4Visualizer />;
  }

  if (protocolId === "ipv6") {
    return <Ipv6Visualizer />;
  }

  if (protocolId === "stp") {
    return <StpVisualizer />;
  }

  if (protocolId === "arp") {
    return <ArpVisualizer />;
  }

  if (protocolId === "vlan") {
    return <VlanVisualizer />;
  }

  if (protocolId === "mpls") {
    return <MplsVisualizer />;
  }

  if (protocolId === "icmp") {
    return <IcmpVisualizer />;
  }

  if (protocolId === "rip") {
    return <RipVisualizer />;
  }

  if (protocolId === "isis") {
    return <IsisVisualizer />;
  }

  if (protocolId === "tls") {
    return <TlsVisualizer />;
  }

  if (protocolId === "quic") {
    return <QuicVisualizer />;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-border">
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
        <div className="flex flex-col gap-3 min-h-0">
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

function ProtocolPageHeader() {
  const params = useParams();
  const protocol = getProtocol(params.protocolId as string);
  return (
    <AppHeader
      title={protocol?.name ?? "Protocol"}
      description={protocol?.summary}
    />
  );
}

export default function ProtocolDetailPage() {
  return (
    <>
      <ProtocolPageHeader />
      <Suspense fallback={<div className="p-6 text-muted-foreground">Loading...</div>}>
        <ProtocolDetailContent />
      </Suspense>
    </>
  );
}
