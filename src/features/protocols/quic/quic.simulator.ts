import type {
  SimulationResult,
  TopologyDefinition,
  SimulationEvent,
  Packet,
} from "@/features/simulation/simulation-types";
import type { QuicConfig, QuicSimulationOutcome } from "./quic.types";
import { defaultQuicConfig } from "./quic.defaults";
import { generateQuicSimulation } from "./quic.events";
import { quicConfigSchema } from "./quic.schema";
import { validateQuicConfig } from "./quic.validators";

export function simulateQuicTransaction(
  rawConfig: Record<string, unknown> = {}
): QuicSimulationOutcome {
  const parsed = quicConfigSchema.safeParse({
    ...defaultQuicConfig,
    ...rawConfig,
  });
  const config: QuicConfig = parsed.success
    ? (parsed.data as QuicConfig)
    : defaultQuicConfig;
  return generateQuicSimulation(config);
}

export function generateQuicSimulationBridge(
  _topology: TopologyDefinition,
  rawConfig: Record<string, unknown>
): SimulationResult {
  const parsed = quicConfigSchema.safeParse({
    ...defaultQuicConfig,
    ...rawConfig,
  });
  const config: QuicConfig = parsed.success
    ? (parsed.data as QuicConfig)
    : defaultQuicConfig;
  const outcome = generateQuicSimulation(config);
  const validationIssues = validateQuicConfig(config);

  const events: SimulationEvent[] = outcome.steps.map((step, idx) => ({
    id: `quic-evt-${idx}`,
    timestamp: idx * 1000,
    sequenceNumber: idx + 1,
    type:
      step.phase === "initial" || step.phase === "handshake"
        ? "handshake-step"
        : step.activePacket?.frames.some((f) => f.type === "PATH_CHALLENGE" || f.type === "PATH_RESPONSE")
        ? "state-change"
        : "packet-sent",
    sourceNodeId: step.from.toLowerCase(),
    destinationNodeId: step.to.toLowerCase(),
    protocol: "quic",
    title: step.title,
    description: step.description,
    status: "completed",
    severity:
      step.phase === "closing" || step.phase === "draining"
        ? "warning"
        : step.phase === "established"
        ? "success"
        : "info",
    metadata: {
      flight: step.flight,
      rttLabel: step.rttLabel,
      phase: step.phase,
      cliOutputs: step.cliOutputs,
      eventExplanation: step.eventExplanation,
      streamCount: step.streams.filter((s) => s.state === "open").length,
    },
  }));

  const packets: Packet[] = outcome.steps
    .filter((s) => s.activePacket)
    .map((step, idx) => ({
      id: `quic-pkt-${idx}`,
      protocol: "quic",
      label: step.title,
      source: step.from.toLowerCase(),
      destination: step.to.toLowerCase(),
      size: step.activePacket!.totalLength,
      status: "delivered" as const,
      colorKey:
        step.phase === "established"
          ? "emerald"
          : step.phase === "handshake"
          ? "purple"
          : step.phase === "zero_rtt"
          ? "amber"
          : "blue",
      createdAt: idx * 1000,
      headers: {
        ethernet: {
          dstMac: "00:1A:2B:3C:4D:5E",
          srcMac: "00:11:22:33:44:55",
        },
        ipv4: {
          version: 4,
          srcIp: step.from === "Client" ? "192.168.1.42" : "104.26.10.78",
          dstIp: step.from === "Client" ? "104.26.10.78" : "192.168.1.42",
          protocol: "UDP",
          ttl: 64,
        },
        udp: {
          srcPort: step.from === "Client" ? 54321 : 443,
          dstPort: step.from === "Client" ? 443 : 54321,
        },
        application: {
          protocol: "QUIC",
          version: config.version,
          packetType: step.activePacket!.header.packetType,
          headerForm: step.activePacket!.header.headerForm,
          dcid: step.activePacket!.header.dcid,
          packetNumber: step.activePacket!.header.packetNumber,
          frameCount: step.activePacket!.frames.length,
          totalLength: step.activePacket!.totalLength,
        },
      },
      payload: JSON.stringify(step.activePacket!.frames.map((f) => f.type)),
    }));

  return {
    events,
    packets,
    initialState: {
      steps: outcome.steps,
      config,
      validationIssues,
      streams: outcome.finalStreams,
      congestion: outcome.finalCongestion,
      migration: outcome.finalMigration,
      totalRtt: outcome.totalRtt,
      isSuccess: outcome.isConnectionSuccess,
    },
  };
}
