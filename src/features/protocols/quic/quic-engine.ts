/**
 * QUIC Engine — Connection state machine, packet construction,
 * stream multiplexing, congestion control, and connection migration.
 */

import type {
  QuicPacketData,
  QuicPacketHeader,
  QuicFrame,
  QuicStream,
  QuicCongestionState,
  QuicMigrationState,
  QuicPacketType,
  QuicFrameType,
} from "./quic.types";
import {
  DEFAULT_CLIENT_CID,
  DEFAULT_SERVER_CID,
} from "./quic.defaults";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function randomHex(bytes: number): string {
  return Array.from({ length: bytes }, (_, i) =>
    ((i * 0x3f + 0xa7) & 0xff).toString(16).padStart(2, "0")
  ).join("");
}

const FRAME_TYPE_IDS: Record<QuicFrameType, number> = {
  PADDING: 0x00,
  PING: 0x01,
  ACK: 0x02,
  RESET_STREAM: 0x04,
  STOP_SENDING: 0x05,
  CRYPTO: 0x06,
  NEW_TOKEN: 0x07,
  STREAM: 0x08,
  MAX_DATA: 0x10,
  MAX_STREAM_DATA: 0x11,
  MAX_STREAMS: 0x12,
  DATA_BLOCKED: 0x14,
  STREAM_DATA_BLOCKED: 0x15,
  STREAMS_BLOCKED: 0x16,
  NEW_CONNECTION_ID: 0x18,
  RETIRE_CONNECTION_ID: 0x19,
  PATH_CHALLENGE: 0x1a,
  PATH_RESPONSE: 0x1b,
  CONNECTION_CLOSE: 0x1c,
  HANDSHAKE_DONE: 0x1e,
};

// ---------------------------------------------------------------------------
// Packet Construction
// ---------------------------------------------------------------------------

export function buildLongHeader(
  packetType: QuicPacketType,
  pn: number,
  payloadLength: number,
  opts?: { token?: string }
): QuicPacketHeader {
  return {
    headerForm: "long",
    packetType,
    version: "0x00000001",
    dcid: packetType === "Initial" && pn === 0 ? DEFAULT_SERVER_CID : DEFAULT_CLIENT_CID,
    dcidLength: 8,
    scid: pn === 0 ? DEFAULT_CLIENT_CID : DEFAULT_SERVER_CID,
    scidLength: 8,
    packetNumber: pn,
    packetNumberLength: 2,
    tokenLength: opts?.token ? opts.token.length / 2 : 0,
    token: opts?.token,
    payloadLength,
    isProtected: packetType !== "Initial",
  };
}

export function buildShortHeader(
  pn: number,
  payloadLength: number,
  dcid: string = DEFAULT_SERVER_CID
): QuicPacketHeader {
  return {
    headerForm: "short",
    packetType: "1-RTT",
    dcid,
    dcidLength: 8,
    packetNumber: pn,
    packetNumberLength: 2,
    payloadLength,
    isProtected: true,
  };
}

export function buildFrame(
  type: QuicFrameType,
  overrides: Partial<QuicFrame> = {}
): QuicFrame {
  return {
    type,
    typeId: FRAME_TYPE_IDS[type],
    length: overrides.length ?? 0,
    description: overrides.description ?? `${type} frame`,
    ...overrides,
  };
}

export function buildPacket(
  header: QuicPacketHeader,
  frames: QuicFrame[],
  encryptionLevel: QuicPacketData["encryptionLevel"],
  isCoalesced = false
): QuicPacketData {
  const totalLength = frames.reduce((s, f) => s + f.length, 0) + 20; // header overhead
  return { header, frames, totalLength, encryptionLevel, isCoalesced };
}

// ---------------------------------------------------------------------------
// Stream Management
// ---------------------------------------------------------------------------

export function openStream(
  streams: QuicStream[],
  streamId: number
): QuicStream[] {
  return streams.map((s) =>
    s.streamId === streamId ? { ...s, state: "open" } : s
  );
}

export function updateStreamBytes(
  streams: QuicStream[],
  streamId: number,
  sent: number,
  received: number
): QuicStream[] {
  return streams.map((s) =>
    s.streamId === streamId
      ? {
          ...s,
          bytesSent: s.bytesSent + sent,
          bytesReceived: s.bytesReceived + received,
        }
      : s
  );
}

export function closeStream(
  streams: QuicStream[],
  streamId: number
): QuicStream[] {
  return streams.map((s) =>
    s.streamId === streamId ? { ...s, state: "closed", fin: true } : s
  );
}

// ---------------------------------------------------------------------------
// Congestion Control
// ---------------------------------------------------------------------------

export function evolveCongestion(
  state: QuicCongestionState,
  event: "ack" | "loss" | "rtt_update",
  acked?: number
): QuicCongestionState {
  const mtu = 1472;
  const next = { ...state };

  if (event === "ack") {
    next.packetsAcked += 1;
    const ackedBytes = acked ?? mtu;

    if (next.phase === "slow_start") {
      next.cwnd += ackedBytes;
      if (next.cwnd >= next.ssthresh) {
        next.phase = "congestion_avoidance";
      }
    } else if (next.phase === "congestion_avoidance") {
      // Cubic-style: cwnd += MSS * MSS / cwnd
      next.cwnd += Math.floor((mtu * mtu) / next.cwnd);
    } else if (next.phase === "recovery") {
      // Remain in recovery until all lost packets are retransmitted
    } else if (next.phase === "probe_bw") {
      // BBR: maintain pacing rate
      next.pacing_rate = Math.floor(next.cwnd / (next.smoothedRtt / 1_000_000));
    }

    next.bytesInFlight = Math.max(0, next.bytesInFlight - ackedBytes);
  }

  if (event === "loss") {
    next.packetsLost += 1;
    next.ssthresh = Math.max(Math.floor(next.cwnd / 2), 2 * mtu);
    next.cwnd = next.ssthresh;
    next.phase = state.algorithm === "BBR" ? "probe_rtt" : "recovery";
  }

  if (event === "rtt_update") {
    // Simplified RTT smoothing
    next.smoothedRtt = Math.floor(next.smoothedRtt * 0.875 + next.minRtt * 0.125);
    next.rttVariance = Math.floor(next.rttVariance * 0.75 + Math.abs(next.smoothedRtt - next.minRtt) * 0.25);
  }

  return next;
}

// ---------------------------------------------------------------------------
// Connection Migration
// ---------------------------------------------------------------------------

export function initiateMigration(
  current: QuicMigrationState,
  newIp: string,
  newPort: number
): QuicMigrationState {
  return {
    isActive: true,
    previousPath: { ...current.currentPath },
    currentPath: {
      ...current.currentPath,
      localIp: newIp,
      localPort: newPort,
    },
    pathChallengeData: randomHex(8),
    validationStatus: "pending",
  };
}

export function completeMigration(
  state: QuicMigrationState
): QuicMigrationState {
  return {
    ...state,
    pathResponseData: state.pathChallengeData,
    validationStatus: "validated",
  };
}

// ---------------------------------------------------------------------------
// CRYPTO frame content (TLS 1.3 handshake messages inside QUIC)
// ---------------------------------------------------------------------------

export function buildCryptoClientHello(): string {
  // Simulated TLS 1.3 ClientHello carried in CRYPTO frame
  return randomHex(128);
}

export function buildCryptoServerHello(): string {
  return randomHex(96);
}

export function buildCryptoHandshakeFinished(): string {
  return randomHex(32);
}
