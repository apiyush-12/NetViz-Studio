import type {
  QuicConfig,
  QuicCongestionState,
  QuicMigrationState,
  QuicStream,
  QuicScenarioId,
} from "./quic.types";

// ---------------------------------------------------------------------------
// Default Configuration
// ---------------------------------------------------------------------------

export const defaultQuicConfig: QuicConfig = {
  scenarioId: "quic_1rtt_handshake",
  version: "QUICv1",
  congestionAlgorithm: "Cubic",
  maxStreams: 100,
  zeroRttEnabled: false,
  connectionMigrationEnabled: true,
  alpnProtocol: "h3",
  initialMaxData: 1_048_576,          // 1 MB
  initialMaxStreamDataBidi: 262_144,  // 256 KB
  initialRttMs: 50,
  showHolComparison: false,
};

// ---------------------------------------------------------------------------
// Connection IDs
// ---------------------------------------------------------------------------

export const DEFAULT_CLIENT_CID = "c1a2b3c4d5e6f7a8";
export const DEFAULT_SERVER_CID = "s9b8c7d6e5f4a3b2";
export const MIGRATED_CLIENT_CID = "m1e2d3c4b5a6f7e8";

// ---------------------------------------------------------------------------
// Default Streams
// ---------------------------------------------------------------------------

export const DEFAULT_STREAMS: QuicStream[] = [
  {
    streamId: 0,
    direction: "client_bidi",
    state: "idle",
    label: "HTTP/3 Control Stream",
    bytesSent: 0,
    bytesReceived: 0,
    maxStreamData: 262_144,
    priority: 255,
    fin: false,
    colorKey: "cyan",
  },
  {
    streamId: 4,
    direction: "client_bidi",
    state: "idle",
    label: "GET /index.html",
    bytesSent: 0,
    bytesReceived: 0,
    maxStreamData: 262_144,
    priority: 200,
    fin: false,
    colorKey: "emerald",
  },
  {
    streamId: 8,
    direction: "client_bidi",
    state: "idle",
    label: "GET /style.css",
    bytesSent: 0,
    bytesReceived: 0,
    maxStreamData: 262_144,
    priority: 180,
    fin: false,
    colorKey: "purple",
  },
  {
    streamId: 12,
    direction: "client_bidi",
    state: "idle",
    label: "GET /app.js",
    bytesSent: 0,
    bytesReceived: 0,
    maxStreamData: 262_144,
    priority: 160,
    fin: false,
    colorKey: "amber",
  },
  {
    streamId: 16,
    direction: "client_bidi",
    state: "idle",
    label: "GET /hero.webp",
    bytesSent: 0,
    bytesReceived: 0,
    maxStreamData: 262_144,
    priority: 100,
    fin: false,
    colorKey: "rose",
  },
];

// ---------------------------------------------------------------------------
// Default Congestion State
// ---------------------------------------------------------------------------

export const DEFAULT_CONGESTION: QuicCongestionState = {
  algorithm: "Cubic",
  cwnd: 14_720,       // 10 × MTU (1472 bytes)
  ssthresh: 2_147_483_647,
  bytesInFlight: 0,
  smoothedRtt: 50_000, // 50 ms in μs
  rttVariance: 25_000,
  minRtt: 40_000,
  phase: "slow_start",
  packetsLost: 0,
  packetsAcked: 0,
};

// ---------------------------------------------------------------------------
// Default Migration State
// ---------------------------------------------------------------------------

export const DEFAULT_MIGRATION: QuicMigrationState = {
  isActive: false,
  previousPath: null,
  currentPath: {
    localIp: "192.168.1.42",
    localPort: 54321,
    remoteIp: "104.26.10.78",
    remotePort: 443,
  },
  validationStatus: "none",
};

// ---------------------------------------------------------------------------
// Scenarios
// ---------------------------------------------------------------------------

export interface QuicScenario {
  id: QuicScenarioId;
  name: string;
  description: string;
  version: QuicConfig["version"];
  icon: string;
}

export const QUIC_SCENARIOS: Record<QuicScenarioId, QuicScenario> = {
  quic_1rtt_handshake: {
    id: "quic_1rtt_handshake",
    name: "Full 1-RTT Handshake",
    description: "Standard QUIC handshake with integrated TLS 1.3 — Initial, Handshake, and 1-RTT packets.",
    version: "QUICv1",
    icon: "🤝",
  },
  quic_0rtt_resumption: {
    id: "quic_0rtt_resumption",
    name: "0-RTT PSK Resumption",
    description: "Resumption with Pre-Shared Key — client sends early application data in the first flight.",
    version: "QUICv1",
    icon: "⚡",
  },
  quic_stream_multiplexing: {
    id: "quic_stream_multiplexing",
    name: "Stream Multiplexing (HTTP/3)",
    description: "Multiple parallel HTTP/3 requests over independent QUIC streams — no head-of-line blocking.",
    version: "QUICv1",
    icon: "🔀",
  },
  quic_connection_migration: {
    id: "quic_connection_migration",
    name: "Connection Migration",
    description: "Client changes network (Wi-Fi → Cellular). QUIC uses Connection IDs to survive IP changes.",
    version: "QUICv1",
    icon: "📱",
  },
  quic_hol_blocking_comparison: {
    id: "quic_hol_blocking_comparison",
    name: "HoL Blocking: QUIC vs TCP",
    description: "Compare how TCP suffers head-of-line blocking while QUIC streams are independent.",
    version: "QUICv1",
    icon: "🆚",
  },
  quic_congestion_control: {
    id: "quic_congestion_control",
    name: "Congestion Control (Cubic/BBR)",
    description: "Visualize congestion window growth, slow start, and recovery with Cubic or BBR algorithms.",
    version: "QUICv1",
    icon: "📊",
  },
};
