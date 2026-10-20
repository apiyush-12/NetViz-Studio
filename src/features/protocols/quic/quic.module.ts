import type { ProtocolModule } from "@/features/protocols/shared/protocol-types";
import { defaultQuicConfig } from "./quic.defaults";
import { quicConfigSchema } from "./quic.schema";
import { generateQuicSimulationBridge } from "./quic.simulator";
import { QUIC_EXPLANATION_SECTIONS } from "./quic.explanations";

export const quicModule: ProtocolModule = {
  id: "quic",
  name: "QUIC (Quick UDP Internet Connections)",
  category: "transport",
  layer: "Transport (Layer 4)",
  summary:
    "QUIC (RFC 9000) — Multiplexed transport over UDP with integrated TLS 1.3, 1-RTT & 0-RTT handshakes, stream-level flow control, connection migration, and pluggable congestion control (Cubic/BBR).",
  status: "implemented",
  learningObjectives: [
    "Understand how QUIC integrates TLS 1.3 inside CRYPTO frames to achieve a 1-RTT handshake (vs TCP+TLS 2-3 RTT)",
    "Visualize stream multiplexing with independent loss recovery — eliminating TCP's head-of-line blocking",
    "Trace 0-RTT resumption with Pre-Shared Keys and understand replay attack risks",
    "Simulate connection migration using Connection IDs and PATH_CHALLENGE/RESPONSE validation",
    "Compare QUIC vs TCP head-of-line blocking with packet loss scenarios",
    "Analyze congestion control phases (Slow Start, Congestion Avoidance, Recovery) with Cubic and BBR",
  ],
  simplificationNotes: [
    "Simulates authentic QUIC Long and Short Header packet structures per RFC 9000 §17",
    "Models real frame types (CRYPTO, STREAM, ACK, PATH_CHALLENGE, HANDSHAKE_DONE) with realistic payloads",
    "Congestion control follows Cubic/BBR algorithms with simplified but accurate phase transitions",
  ],
  defaultTopology: {
    nodes: [
      { id: "client", type: "host", label: "Client (Browser / HTTP/3)", position: { x: 120, y: 180 } },
      { id: "server", type: "server", label: "Server (api.example.com:443)", position: { x: 620, y: 180 } },
    ],
    edges: [
      { id: "link-client-server", source: "client", target: "server" },
    ],
  },
  configurationSchema: quicConfigSchema,
  defaultConfiguration: defaultQuicConfig as unknown as Record<string, unknown>,
  generateSimulation: generateQuicSimulationBridge,
  packetFields: [
    {
      layer: "UDP Datagram",
      name: "Source/Destination Port",
      description: "QUIC runs over UDP, typically port 443. Source port is ephemeral.",
    },
    {
      layer: "QUIC Header",
      name: "Header Form",
      description: "1=Long Header (Initial, Handshake, 0-RTT, Retry), 0=Short Header (1-RTT application data)",
    },
    {
      layer: "QUIC Header",
      name: "Destination Connection ID",
      description: "Used for routing — allows connection migration across IP changes",
    },
    {
      layer: "QUIC Header",
      name: "Packet Number",
      description: "Monotonically increasing per packet number space. Protected by header encryption.",
    },
    {
      layer: "QUIC Frames",
      name: "Frame Type",
      description: "0x00=PADDING, 0x02=ACK, 0x06=CRYPTO, 0x08=STREAM, 0x1a=PATH_CHALLENGE, 0x1e=HANDSHAKE_DONE",
    },
    {
      layer: "QUIC Frames",
      name: "Stream ID",
      description: "Identifies multiplexed stream. Encoding: bit0=initiator (0=client), bit1=directionality (0=bidi)",
    },
  ],
  explanationSections: QUIC_EXPLANATION_SECTIONS,
};
