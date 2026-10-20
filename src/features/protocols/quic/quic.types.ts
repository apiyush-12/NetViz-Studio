/**
 * QUIC Protocol (RFC 9000 / RFC 9001)
 * Core Domain Types & Data Models
 *
 * QUIC is a multiplexed transport protocol built on UDP with integrated
 * TLS 1.3 encryption, stream-level flow control, and connection migration.
 */

// ---------------------------------------------------------------------------
// Enums & Literal Unions
// ---------------------------------------------------------------------------

export type QuicVersion = "QUICv1" | "QUICv2";

/** QUIC packet types — Long Header types + Short Header (1-RTT) */
export type QuicPacketType =
  | "Initial"
  | "0-RTT"
  | "Handshake"
  | "Retry"
  | "1-RTT";

/** RFC 9000 §19 — Frame types carried inside QUIC packets */
export type QuicFrameType =
  | "PADDING"
  | "PING"
  | "ACK"
  | "RESET_STREAM"
  | "STOP_SENDING"
  | "CRYPTO"
  | "NEW_TOKEN"
  | "STREAM"
  | "MAX_DATA"
  | "MAX_STREAM_DATA"
  | "MAX_STREAMS"
  | "DATA_BLOCKED"
  | "STREAM_DATA_BLOCKED"
  | "STREAMS_BLOCKED"
  | "NEW_CONNECTION_ID"
  | "RETIRE_CONNECTION_ID"
  | "PATH_CHALLENGE"
  | "PATH_RESPONSE"
  | "CONNECTION_CLOSE"
  | "HANDSHAKE_DONE";

/** Stream directionality */
export type QuicStreamDirection =
  | "client_bidi"     // Client-initiated bidirectional (0, 4, 8, …)
  | "server_bidi"     // Server-initiated bidirectional (1, 5, 9, …)
  | "client_uni"      // Client-initiated unidirectional (2, 6, 10, …)
  | "server_uni";     // Server-initiated unidirectional (3, 7, 11, …)

export type QuicStreamState =
  | "idle"
  | "open"
  | "half_closed_local"
  | "half_closed_remote"
  | "closed"
  | "reset";

export type QuicConnectionPhase =
  | "initial"
  | "handshake"
  | "zero_rtt"
  | "established"
  | "closing"
  | "draining"
  | "closed";

export type QuicCongestionAlgorithm = "NewReno" | "Cubic" | "BBR";

export type QuicScenarioId =
  | "quic_1rtt_handshake"
  | "quic_0rtt_resumption"
  | "quic_stream_multiplexing"
  | "quic_connection_migration"
  | "quic_hol_blocking_comparison"
  | "quic_congestion_control";

// ---------------------------------------------------------------------------
// Data Structures
// ---------------------------------------------------------------------------

/** A single QUIC frame inside a packet */
export interface QuicFrame {
  type: QuicFrameType;
  typeId: number;
  length: number;
  streamId?: number;
  offset?: number;
  data?: string;          // hex payload excerpt
  maxData?: number;
  errorCode?: number;
  reasonPhrase?: string;
  ackRanges?: { start: number; end: number }[];
  pathData?: string;      // 8-byte PATH_CHALLENGE/RESPONSE
  connectionId?: string;
  cryptoOffset?: number;
  cryptoData?: string;    // TLS handshake data carried in CRYPTO frame
  description: string;
}

/** QUIC Packet Header — Long or Short */
export interface QuicPacketHeader {
  headerForm: "long" | "short";
  packetType: QuicPacketType;
  version?: string;         // 0x00000001 for QUICv1
  dcid: string;             // Destination Connection ID (hex)
  dcidLength: number;
  scid?: string;            // Source Connection ID (Long header only)
  scidLength?: number;
  packetNumber: number;
  packetNumberLength: number; // 1-4 bytes
  tokenLength?: number;      // Initial packets only
  token?: string;
  payloadLength: number;
  isProtected: boolean;      // Header protection applied
}

/** A complete QUIC packet with header + frames */
export interface QuicPacketData {
  header: QuicPacketHeader;
  frames: QuicFrame[];
  totalLength: number;
  encryptionLevel: "initial" | "handshake" | "zero_rtt" | "application";
  isCoalesced: boolean;     // Multiple packets in single UDP datagram
}

/** A multiplexed QUIC stream */
export interface QuicStream {
  streamId: number;
  direction: QuicStreamDirection;
  state: QuicStreamState;
  label: string;            // e.g. "GET /index.html"
  bytesSent: number;
  bytesReceived: number;
  maxStreamData: number;    // Flow control limit
  priority: number;
  fin: boolean;             // FIN bit set — stream completed
  colorKey: string;
}

/** Congestion control state snapshot */
export interface QuicCongestionState {
  algorithm: QuicCongestionAlgorithm;
  cwnd: number;            // Congestion window (bytes)
  ssthresh: number;        // Slow start threshold
  bytesInFlight: number;
  pacing_rate?: number;    // bytes/sec (BBR)
  smoothedRtt: number;     // μs
  rttVariance: number;
  minRtt: number;
  phase: "slow_start" | "congestion_avoidance" | "recovery" | "probe_bw" | "probe_rtt";
  packetsLost: number;
  packetsAcked: number;
}

/** Connection migration state */
export interface QuicMigrationState {
  isActive: boolean;
  previousPath: { localIp: string; localPort: number; remoteIp: string; remotePort: number } | null;
  currentPath: { localIp: string; localPort: number; remoteIp: string; remotePort: number };
  pathChallengeData?: string;
  pathResponseData?: string;
  validationStatus: "none" | "pending" | "validated" | "failed";
}

/** QUIC endpoint node */
export interface QuicNode {
  id: string;
  name: string;
  role: "client" | "server";
  ipAddress: string;
  port: number;
  connectionId: string;
  status: QuicConnectionPhase;
}

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

export interface QuicConfig {
  scenarioId: QuicScenarioId;
  version: QuicVersion;
  congestionAlgorithm: QuicCongestionAlgorithm;
  maxStreams: number;
  zeroRttEnabled: boolean;
  connectionMigrationEnabled: boolean;
  alpnProtocol: "h3" | "h3-29" | "hq-interop";
  initialMaxData: number;           // bytes
  initialMaxStreamDataBidi: number; // bytes
  initialRttMs: number;
  showHolComparison: boolean;
}

// ---------------------------------------------------------------------------
// CLI / Terminal Output
// ---------------------------------------------------------------------------

export interface QuicCliLine {
  nodeId?: string;
  text: string;
  level?: "info" | "warning" | "error" | "success";
  type?: "command" | "info" | "success" | "warning" | "error";
}

// ---------------------------------------------------------------------------
// Simulation Step State
// ---------------------------------------------------------------------------

export interface QuicSimulationStepState {
  stepIndex: number;
  title: string;
  description: string;
  flight: number;
  rttLabel: string;
  from: "Client" | "Server";
  to: "Client" | "Server";
  phase: QuicConnectionPhase;
  activePacket?: QuicPacketData;
  activePacketId?: string;
  streams: QuicStream[];
  congestion: QuicCongestionState;
  migration: QuicMigrationState;
  clientState: {
    connectionPhase: QuicConnectionPhase;
    connectionId: string;
    encryptionLevel: string;
  };
  serverState: {
    connectionPhase: QuicConnectionPhase;
    connectionId: string;
    encryptionLevel: string;
  };
  cliOutputs: QuicCliLine[];
  eventExplanation: {
    beginner: string;
    advanced: string;
    securityNote?: string;
    fieldsChanged?: string[];
  };
}

// ---------------------------------------------------------------------------
// Simulation Outcome
// ---------------------------------------------------------------------------

export interface QuicSimulationOutcome {
  steps: QuicSimulationStepState[];
  finalStreams: QuicStream[];
  finalCongestion: QuicCongestionState;
  finalMigration: QuicMigrationState;
  totalRtt: number;
  isConnectionSuccess: boolean;
  totalDataTransferred: number;    // bytes
  activeStreamCount: number;
}
