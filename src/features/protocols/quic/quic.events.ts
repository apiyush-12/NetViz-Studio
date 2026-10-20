/**
 * QUIC Simulation Events — Generates step-by-step QuicSimulationStepState[]
 * for each scenario: 1-RTT handshake, 0-RTT, stream mux, migration, HoL, congestion.
 */

import type {
  QuicConfig,
  QuicSimulationStepState,
  QuicSimulationOutcome,
  QuicCongestionState,
  QuicConnectionPhase,
} from "./quic.types";
import {
  DEFAULT_CLIENT_CID,
  DEFAULT_SERVER_CID,
  MIGRATED_CLIENT_CID,
  DEFAULT_STREAMS,
  DEFAULT_CONGESTION,
  DEFAULT_MIGRATION,
} from "./quic.defaults";
import {
  buildLongHeader,
  buildShortHeader,
  buildFrame,
  buildPacket,
  buildCryptoClientHello,
  buildCryptoServerHello,
  buildCryptoHandshakeFinished,
  openStream,
  updateStreamBytes,
  closeStream,
  evolveCongestion,
  initiateMigration,
  completeMigration,
} from "./quic-engine";

// ---------------------------------------------------------------------------
// Helper to build a step
// ---------------------------------------------------------------------------

function step(
  idx: number,
  title: string,
  description: string,
  from: "Client" | "Server",
  to: "Client" | "Server",
  flight: number,
  rttLabel: string,
  phase: QuicConnectionPhase,
  overrides: Partial<QuicSimulationStepState> = {}
): QuicSimulationStepState {
  return {
    stepIndex: idx,
    title,
    description,
    flight,
    rttLabel,
    from,
    to,
    phase,
    streams: overrides.streams ?? [],
    congestion: overrides.congestion ?? { ...DEFAULT_CONGESTION },
    migration: overrides.migration ?? { ...DEFAULT_MIGRATION },
    clientState: overrides.clientState ?? {
      connectionPhase: phase,
      connectionId: DEFAULT_CLIENT_CID,
      encryptionLevel: "initial",
    },
    serverState: overrides.serverState ?? {
      connectionPhase: phase,
      connectionId: DEFAULT_SERVER_CID,
      encryptionLevel: "initial",
    },
    cliOutputs: overrides.cliOutputs ?? [],
    eventExplanation: overrides.eventExplanation ?? {
      beginner: description,
      advanced: description,
    },
    activePacket: overrides.activePacket,
    activePacketId: overrides.activePacketId,
  };
}

// ---------------------------------------------------------------------------
// 1-RTT Full Handshake
// ---------------------------------------------------------------------------

function generate1RttHandshake(config: QuicConfig): QuicSimulationStepState[] {
  const steps: QuicSimulationStepState[] = [];
  let streams = DEFAULT_STREAMS.map((s) => ({ ...s }));
  let congestion = { ...DEFAULT_CONGESTION, algorithm: config.congestionAlgorithm };

  // Step 0: Client Initial (CRYPTO[ClientHello] + PADDING)
  const clientHelloData = buildCryptoClientHello();
  const initPkt = buildPacket(
    buildLongHeader("Initial", 0, 1200),
    [
      buildFrame("CRYPTO", { length: 256, cryptoOffset: 0, cryptoData: clientHelloData, description: "CRYPTO frame carrying TLS 1.3 ClientHello with QUIC transport parameters" }),
      buildFrame("PADDING", { length: 944, description: "PADDING to meet 1200-byte minimum Initial packet size" }),
    ],
    "initial"
  );
  steps.push(step(0,
    "Client Initial: CRYPTO[ClientHello] + PADDING",
    "Client sends Initial packet with TLS 1.3 ClientHello inside a CRYPTO frame. Padded to 1200 bytes minimum to prevent amplification attacks.",
    "Client", "Server", 1, "0 RTT", "initial", {
      activePacket: initPkt,
      activePacketId: "quic-pkt-0",
      congestion,
      streams,
      cliOutputs: [
        { text: "$ quic connect api.example.com:443 --alpn h3", type: "command" },
        { text: "[QUIC] Generating Initial keys from DCID", type: "info" },
        { text: "[QUIC] Sending Initial[0]: CRYPTO(ClientHello, 256B) + PADDING(944B)", type: "info" },
        { text: "[TLS]  ClientHello: supported_versions=QUICv1, key_share=x25519", type: "info" },
      ],
      clientState: { connectionPhase: "initial", connectionId: DEFAULT_CLIENT_CID, encryptionLevel: "initial" },
      serverState: { connectionPhase: "initial", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "initial" },
      eventExplanation: {
        beginner: "The client starts by sending a 'hello' message inside a special QUIC Initial packet. It includes supported TLS versions and key exchange material. The packet is padded to at least 1200 bytes to prevent a type of attack called 'amplification'.",
        advanced: "Client Initial packet (PN=0) carries a CRYPTO frame containing TLS 1.3 ClientHello with QUIC transport parameters extension (max_idle_timeout, initial_max_data, initial_max_stream_data_bidi_local). PADDING frame ensures the UDP datagram meets the 1200-byte anti-amplification minimum per RFC 9000 §14.1.",
        securityNote: "The 1200-byte minimum prevents amplification attacks where an attacker spoofs a small Initial to trigger large server responses.",
      },
    }
  ));

  // Step 1: Server Initial (CRYPTO[ServerHello]) + Handshake (CRYPTO[EE,Cert,CV,Fin])
  const serverHelloData = buildCryptoServerHello();
  const serverInitPkt = buildPacket(
    buildLongHeader("Initial", 0, 180),
    [
      buildFrame("CRYPTO", { length: 180, cryptoOffset: 0, cryptoData: serverHelloData, description: "CRYPTO frame carrying TLS 1.3 ServerHello" }),
      buildFrame("ACK", { length: 8, ackRanges: [{ start: 0, end: 0 }], description: "ACK for client's Initial packet (PN 0)" }),
    ],
    "initial",
    true // coalesced
  );
  steps.push(step(1,
    "Server Initial + Handshake: CRYPTO[ServerHello, EE, Cert, CV, Fin]",
    "Server responds with Initial (ServerHello) coalesced with Handshake packet (EncryptedExtensions, Certificate, CertificateVerify, Finished) — all in one UDP datagram.",
    "Server", "Client", 2, "0.5 RTT", "handshake", {
      activePacket: serverInitPkt,
      activePacketId: "quic-pkt-1",
      congestion: evolveCongestion(congestion, "ack"),
      streams,
      cliOutputs: [
        { text: "[QUIC] Received Initial[0] from client, deriving Initial keys", type: "info" },
        { text: "[QUIC] Sending coalesced: Initial[0] + Handshake[0]", type: "info" },
        { text: "[TLS]  ServerHello: cipher=TLS_AES_128_GCM_SHA256, key_share=x25519", type: "info" },
        { text: "[TLS]  EncryptedExtensions + Certificate + CertVerify + Finished", type: "success" },
        { text: "[QUIC] Handshake keys derived, Initial keys discarded", type: "success" },
      ],
      clientState: { connectionPhase: "handshake", connectionId: DEFAULT_CLIENT_CID, encryptionLevel: "handshake" },
      serverState: { connectionPhase: "handshake", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "handshake" },
      eventExplanation: {
        beginner: "The server replies with its own hello and all its TLS authentication messages (certificate, proof of ownership). QUIC coalesces multiple packets into one UDP datagram to save round trips.",
        advanced: "Server coalesces Initial[0] (ServerHello + ACK) and Handshake[0] (EncryptedExtensions, Certificate, CertificateVerify, Finished) into a single UDP datagram. Client can now derive handshake and 1-RTT keys after processing. Initial keys are discarded per RFC 9001 §4.9.1.",
      },
    }
  ));

  // Step 2: Client Handshake (CRYPTO[Finished]) + ACK
  congestion = evolveCongestion(congestion, "ack");
  const clientFinPkt = buildPacket(
    buildLongHeader("Handshake", 0, 64),
    [
      buildFrame("CRYPTO", { length: 36, cryptoOffset: 0, cryptoData: buildCryptoHandshakeFinished(), description: "CRYPTO frame with TLS Finished (client verify data)" }),
      buildFrame("ACK", { length: 8, ackRanges: [{ start: 0, end: 0 }], description: "ACK for server's Handshake packet" }),
    ],
    "handshake"
  );
  steps.push(step(2,
    "Client Handshake: CRYPTO[Finished] + ACK",
    "Client completes TLS handshake with Finished message. 1-RTT keys are now available — the QUIC handshake is complete.",
    "Client", "Server", 3, "1.0 RTT", "handshake", {
      activePacket: clientFinPkt,
      activePacketId: "quic-pkt-2",
      congestion,
      streams,
      cliOutputs: [
        { text: "[QUIC] Handshake confirmed — 1-RTT keys ready", type: "success" },
        { text: "[QUIC] Sending Handshake[0]: CRYPTO(Finished) + ACK", type: "info" },
        { text: "[TLS]  Finished: verify_data=9f2a…c4e1", type: "success" },
        { text: "[QUIC] Connection established in 1-RTT!", level: "success", type: "success" },
      ],
      clientState: { connectionPhase: "established", connectionId: DEFAULT_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "handshake", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "handshake" },
      eventExplanation: {
        beginner: "The client confirms the handshake with its own 'Finished' message. Both sides now have the same encryption keys and can start sending data. The handshake took exactly 1 round trip!",
        advanced: "Client sends Handshake[0] with CRYPTO (TLS Finished containing HMAC verify_data). After this, client derives 1-RTT Application keys. Handshake keys can be discarded. The QUIC handshake completes in 1-RTT vs TCP+TLS 1.3's 2-RTT.",
      },
    }
  ));

  // Step 3: Server HANDSHAKE_DONE + NEW_CONNECTION_ID
  congestion = evolveCongestion(congestion, "ack");
  const serverDonePkt = buildPacket(
    buildShortHeader(0, 42),
    [
      buildFrame("HANDSHAKE_DONE", { length: 1, description: "Signals the client that the server has confirmed the handshake" }),
      buildFrame("NEW_CONNECTION_ID", { length: 30, connectionId: "b1c2d3e4f5a6b7c8", description: "Server provides a new Connection ID for future use / migration" }),
      buildFrame("ACK", { length: 8, ackRanges: [{ start: 0, end: 0 }], description: "ACK for client's Handshake packet" }),
    ],
    "application"
  );
  steps.push(step(3,
    "Server 1-RTT: HANDSHAKE_DONE + NEW_CONNECTION_ID",
    "Server sends HANDSHAKE_DONE to confirm handshake, provides new Connection IDs for migration, and promotes to 1-RTT application encryption.",
    "Server", "Client", 4, "1.0 RTT", "established", {
      activePacket: serverDonePkt,
      activePacketId: "quic-pkt-3",
      congestion,
      streams,
      cliOutputs: [
        { text: "[QUIC] Received client Finished — handshake confirmed", type: "success" },
        { text: "[QUIC] Sending 1-RTT[0]: HANDSHAKE_DONE + NEW_CONNECTION_ID", type: "info" },
        { text: "[QUIC] Connection fully established: 1-RTT application data ready", level: "success", type: "success" },
      ],
      clientState: { connectionPhase: "established", connectionId: DEFAULT_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "established", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "application" },
      eventExplanation: {
        beginner: "The server confirms everything is ready with a HANDSHAKE_DONE frame. It also gives the client spare Connection IDs to use if it needs to migrate to a new network later.",
        advanced: "Server sends 1-RTT Short Header packet with HANDSHAKE_DONE (RFC 9000 §19.20) confirming handshake. NEW_CONNECTION_ID provides additional CIDs for connection migration. Only the server sends HANDSHAKE_DONE; after receiving it, client can discard handshake keys.",
      },
    }
  ));

  // Step 4: Client opens Stream 0 (HTTP/3 control) + Stream 4 (GET /index.html)
  streams = openStream(streams, 0);
  streams = openStream(streams, 4);
  streams = updateStreamBytes(streams, 4, 128, 0);
  congestion = evolveCongestion(congestion, "ack");
  const streamPkt = buildPacket(
    buildShortHeader(1, 180),
    [
      buildFrame("STREAM", { length: 42, streamId: 0, offset: 0, data: "485454502f33", description: "Stream 0: HTTP/3 SETTINGS frame (control stream)" }),
      buildFrame("STREAM", { length: 128, streamId: 4, offset: 0, data: "474554202f696e6465782e68746d6c", description: "Stream 4: HTTP/3 HEADERS (GET /index.html)" }),
    ],
    "application"
  );
  steps.push(step(4,
    "Client 1-RTT: STREAM[0] Control + STREAM[4] GET /index.html",
    "Client opens HTTP/3 control stream (Stream 0) and sends the first request (GET /index.html) on Stream 4 — both multiplexed in a single packet.",
    "Client", "Server", 5, "1.0 RTT", "established", {
      activePacket: streamPkt,
      activePacketId: "quic-pkt-4",
      congestion,
      streams,
      cliOutputs: [
        { text: "[H3]   Opening control stream (Stream 0)", type: "info" },
        { text: "[H3]   Sending HEADERS on Stream 4: GET /index.html", type: "info" },
        { text: "[QUIC] 1-RTT[1]: STREAM(0, 42B) + STREAM(4, 128B)", type: "info" },
      ],
      clientState: { connectionPhase: "established", connectionId: DEFAULT_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "established", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "application" },
      eventExplanation: {
        beginner: "Now that the connection is secure, the client starts making HTTP/3 requests! It opens a control stream for settings and sends its first web page request — all in the same packet.",
        advanced: "Client sends 1-RTT[1] with two STREAM frames: Stream 0 (control, carrying HTTP/3 SETTINGS) and Stream 4 (bidirectional, carrying HEADERS with :method=GET :path=/index.html). Multiple streams in one packet = zero extra round trips.",
      },
    }
  ));

  // Step 5: Server responds — STREAM[4] response headers + data
  streams = updateStreamBytes(streams, 4, 0, 4096);
  congestion = evolveCongestion(congestion, "ack");
  congestion = evolveCongestion(congestion, "ack");
  const responsePkt = buildPacket(
    buildShortHeader(1, 4200),
    [
      buildFrame("STREAM", { length: 4096, streamId: 4, offset: 0, data: "3c68746d6c3e", description: "Stream 4: HTTP/3 HEADERS (:status 200) + DATA (HTML body)" }),
      buildFrame("ACK", { length: 8, ackRanges: [{ start: 0, end: 1 }], description: "ACK for client's 1-RTT packets" }),
      buildFrame("MAX_DATA", { length: 8, maxData: 2_097_152, description: "Connection-level flow control update: max_data=2MB" }),
    ],
    "application"
  );
  steps.push(step(5,
    "Server 1-RTT: STREAM[4] Response (200 OK + HTML Body)",
    "Server responds on Stream 4 with HTTP/3 HEADERS (:status 200) and DATA frames containing the HTML body. Also updates connection flow control.",
    "Server", "Client", 6, "1.5 RTT", "established", {
      activePacket: responsePkt,
      activePacketId: "quic-pkt-5",
      congestion,
      streams,
      cliOutputs: [
        { text: "[H3]   Stream 4: Sending HEADERS (:status 200 OK)", type: "success" },
        { text: "[H3]   Stream 4: Sending DATA (4096 bytes HTML)", type: "info" },
        { text: "[QUIC] 1-RTT[1]: STREAM(4, 4096B) + ACK + MAX_DATA(2MB)", type: "info" },
      ],
      clientState: { connectionPhase: "established", connectionId: DEFAULT_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "established", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "application" },
      eventExplanation: {
        beginner: "The server sends back the web page! The HTML content flows on the same stream as the request. The server also tells the client it can send more data overall (flow control).",
        advanced: "Server responds on Stream 4 with HEADERS (:status=200) + DATA (4096B HTML). MAX_DATA frame increases connection-level flow control to 2MB. Each stream has independent flow control, preventing one slow stream from blocking others.",
      },
    }
  ));

  // Step 6: Client opens Streams 8 & 12 (CSS + JS) simultaneously
  streams = openStream(streams, 8);
  streams = openStream(streams, 12);
  streams = updateStreamBytes(streams, 8, 96, 0);
  streams = updateStreamBytes(streams, 12, 96, 0);
  congestion = evolveCongestion(congestion, "ack");
  const multiStreamPkt = buildPacket(
    buildShortHeader(2, 260),
    [
      buildFrame("STREAM", { length: 96, streamId: 8, offset: 0, description: "Stream 8: HTTP/3 HEADERS (GET /style.css)" }),
      buildFrame("STREAM", { length: 96, streamId: 12, offset: 0, description: "Stream 12: HTTP/3 HEADERS (GET /app.js)" }),
      buildFrame("ACK", { length: 8, ackRanges: [{ start: 0, end: 1 }], description: "ACK for server responses" }),
    ],
    "application"
  );
  steps.push(step(6,
    "Client 1-RTT: STREAM[8] GET /style.css + STREAM[12] GET /app.js",
    "Client opens two more streams simultaneously for CSS and JavaScript — demonstrating QUIC's stream multiplexing with zero head-of-line blocking.",
    "Client", "Server", 7, "1.5 RTT", "established", {
      activePacket: multiStreamPkt,
      activePacketId: "quic-pkt-6",
      congestion,
      streams,
      cliOutputs: [
        { text: "[H3]   Opening Stream 8: GET /style.css", type: "info" },
        { text: "[H3]   Opening Stream 12: GET /app.js", type: "info" },
        { text: "[QUIC] 1-RTT[2]: STREAM(8, 96B) + STREAM(12, 96B) + ACK", type: "info" },
        { text: "[QUIC] 3 concurrent streams active — no HoL blocking!", level: "success", type: "success" },
      ],
      clientState: { connectionPhase: "established", connectionId: DEFAULT_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "established", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "application" },
      eventExplanation: {
        beginner: "The client requests two more files at the same time — CSS and JavaScript. Unlike TCP, where losing one packet blocks everything, each QUIC stream is independent. If CSS data is delayed, JavaScript can still arrive!",
        advanced: "Client multiplexes Streams 8 and 12 in a single 1-RTT packet. QUIC provides stream-level loss recovery: a lost STREAM frame on Stream 8 triggers retransmission only for that stream, while Streams 4 and 12 continue unblocked — eliminating TCP's HoL blocking problem.",
        securityNote: "All streams share the same 1-RTT encryption context but have independent flow control and loss recovery.",
      },
    }
  ));

  // Step 7: Server responds with CSS + JS data on parallel streams
  streams = updateStreamBytes(streams, 8, 0, 8192);
  streams = updateStreamBytes(streams, 12, 0, 16384);
  streams = closeStream(streams, 4);
  streams = closeStream(streams, 8);
  congestion = evolveCongestion(congestion, "ack");
  congestion = evolveCongestion(congestion, "ack");
  const parallelResponsePkt = buildPacket(
    buildShortHeader(2, 24700),
    [
      buildFrame("STREAM", { length: 8192, streamId: 8, offset: 0, description: "Stream 8: HTTP/3 DATA (style.css 8KB) [FIN]" }),
      buildFrame("STREAM", { length: 16384, streamId: 12, offset: 0, description: "Stream 12: HTTP/3 DATA (app.js 16KB, partial)" }),
      buildFrame("ACK", { length: 8, ackRanges: [{ start: 0, end: 2 }], description: "ACK range covering all client packets" }),
    ],
    "application"
  );
  steps.push(step(7,
    "Server 1-RTT: STREAM[8] style.css (FIN) + STREAM[12] app.js (partial)",
    "Server sends CSS (complete, FIN) and first chunk of JavaScript on parallel streams. Stream 4 (HTML) and Stream 8 (CSS) are now closed.",
    "Server", "Client", 8, "2.0 RTT", "established", {
      activePacket: parallelResponsePkt,
      activePacketId: "quic-pkt-7",
      congestion,
      streams,
      cliOutputs: [
        { text: "[H3]   Stream 8: DATA complete (8KB CSS) — FIN", type: "success" },
        { text: "[H3]   Stream 12: DATA partial (16KB of app.js)", type: "info" },
        { text: "[QUIC] Stream 4 closed (HTML complete), Stream 8 closed (CSS complete)", type: "success" },
        { text: "[QUIC] Congestion window: " + congestion.cwnd + " bytes (slow start)", type: "info" },
      ],
      clientState: { connectionPhase: "established", connectionId: DEFAULT_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "established", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "application" },
      eventExplanation: {
        beginner: "The server sends back the CSS file (complete!) and part of the JavaScript file. In TCP, these would have to wait in line. In QUIC, they arrive independently.",
        advanced: "Server sends Stream 8 with FIN bit set (CSS fully delivered, stream transitions to half_closed_remote). Stream 12 carries partial JS data. Congestion control grows cwnd in slow start, doubling per RTT. Independent stream closure means Stream 4 and 8 resources are freed immediately.",
      },
    }
  ));

  // Step 8: Client ACKs + Connection established summary
  congestion = evolveCongestion(congestion, "ack");
  const finalAckPkt = buildPacket(
    buildShortHeader(3, 24),
    [
      buildFrame("ACK", { length: 16, ackRanges: [{ start: 0, end: 2 }], description: "ACK for all server 1-RTT packets" }),
    ],
    "application"
  );
  steps.push(step(8,
    "Client 1-RTT: ACK — Connection Active, Streams Flowing",
    "Client acknowledges all server data. HTTP/3 streams are flowing — multiple resources loaded in parallel over a single QUIC connection.",
    "Client", "Server", 9, "2.0 RTT", "established", {
      activePacket: finalAckPkt,
      activePacketId: "quic-pkt-8",
      congestion,
      streams,
      cliOutputs: [
        { text: "[QUIC] Sending ACK for server 1-RTT packets", type: "info" },
        { text: "[QUIC] Connection summary:", level: "success", type: "success" },
        { text: "  → Handshake: 1-RTT (vs 2-3 RTT for TCP+TLS)", level: "success", type: "info" },
        { text: "  → Active streams: " + streams.filter(s => s.state === "open").length, type: "info" },
        { text: "  → Total data: " + streams.reduce((s, st) => s + st.bytesSent + st.bytesReceived, 0) + " bytes", type: "info" },
        { text: "  → Congestion: " + congestion.phase + " (cwnd=" + congestion.cwnd + ")", type: "info" },
      ],
      clientState: { connectionPhase: "established", connectionId: DEFAULT_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "established", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "application" },
      eventExplanation: {
        beginner: "Everything is working! The web page's HTML, CSS, and JavaScript are all being delivered simultaneously over one secure QUIC connection. This is much faster than traditional TCP.",
        advanced: "Connection is fully established with active HTTP/3 multiplexing. QUIC achieved in 1-RTT what TCP+TLS 1.3 needs 2-3 RTTs for (TCP SYN+ACK, TLS handshake). Stream-level independence eliminates HoL blocking that affects HTTP/2 over TCP.",
      },
    }
  ));

  return steps;
}

// ---------------------------------------------------------------------------
// 0-RTT Resumption
// ---------------------------------------------------------------------------

function generate0RttResumption(config: QuicConfig): QuicSimulationStepState[] {
  const baseSteps = generate1RttHandshake(config);

  // Insert 0-RTT early data after ClientHello
  const earlyStep = step(1,
    "Client 0-RTT: Early Data — STREAM[4] GET /index.html",
    "Client sends application data immediately in a 0-RTT packet using the Pre-Shared Key from a previous connection — no handshake wait!",
    "Client", "Server", 1, "0 RTT", "zero_rtt", {
      activePacket: buildPacket(
        buildLongHeader("0-RTT", 0, 180),
        [
          buildFrame("STREAM", { length: 128, streamId: 4, offset: 0, description: "Stream 4: HTTP/3 HEADERS (GET /index.html) — 0-RTT early data" }),
        ],
        "zero_rtt"
      ),
      activePacketId: "quic-pkt-0rtt",
      streams: openStream(DEFAULT_STREAMS.map(s => ({ ...s })), 4),
      congestion: { ...DEFAULT_CONGESTION, algorithm: config.congestionAlgorithm },
      cliOutputs: [
        { text: "[QUIC] PSK available from previous session — sending 0-RTT!", type: "success" },
        { text: "[QUIC] Sending 0-RTT[0]: STREAM(4, GET /index.html)", type: "info" },
        { text: "[TLS]  Using PSK identity: session_ticket_2026_abc123", type: "info" },
        { text: "⚡ Application data sent BEFORE handshake completes!", level: "success", type: "success" },
      ],
      eventExplanation: {
        beginner: "This is the magic of 0-RTT! Because the client has visited this server before, it has a saved 'ticket' that lets it send data immediately — without waiting for the handshake. The web request goes out in the very first packet!",
        advanced: "Client sends a 0-RTT Long Header packet using the PSK-derived early_data keys from a previous session's NewSessionTicket. The STREAM frame carries HTTP/3 HEADERS immediately. WARNING: 0-RTT data is vulnerable to replay attacks — servers must implement anti-replay per RFC 9001 §9.2.",
        securityNote: "0-RTT data is NOT forward-secret and can be replayed. Only safe for idempotent requests (GET, not POST).",
      },
    }
  );

  // Re-index remaining steps
  const reindexed = baseSteps.slice(1).map((s, i) => ({
    ...s,
    stepIndex: i + 2,
  }));

  return [baseSteps[0], earlyStep, ...reindexed];
}

// ---------------------------------------------------------------------------
// Stream Multiplexing (HTTP/3)
// ---------------------------------------------------------------------------

function generateStreamMultiplexing(config: QuicConfig): QuicSimulationStepState[] {
  // Reuse handshake steps 0-3, then expand with more streams
  const handshake = generate1RttHandshake(config).slice(0, 4);

  let streams = DEFAULT_STREAMS.map(s => ({ ...s }));
  let congestion = { ...DEFAULT_CONGESTION, algorithm: config.congestionAlgorithm };

  // Open all 5 streams simultaneously
  streams = openStream(streams, 0);
  streams = openStream(streams, 4);
  streams = openStream(streams, 8);
  streams = openStream(streams, 12);
  streams = openStream(streams, 16);
  streams = updateStreamBytes(streams, 4, 128, 0);
  streams = updateStreamBytes(streams, 8, 96, 0);
  streams = updateStreamBytes(streams, 12, 96, 0);
  streams = updateStreamBytes(streams, 16, 80, 0);

  const muxStep1 = step(4,
    "Client: 5 Parallel Streams — HTTP/3 Page Load",
    "Client opens all HTTP/3 streams simultaneously: control, HTML, CSS, JS, and image — all multiplexed in QUIC without head-of-line blocking.",
    "Client", "Server", 5, "1.0 RTT", "established", {
      activePacket: buildPacket(
        buildShortHeader(1, 480),
        [
          buildFrame("STREAM", { length: 42, streamId: 0, description: "Stream 0: HTTP/3 Control (SETTINGS)" }),
          buildFrame("STREAM", { length: 128, streamId: 4, description: "Stream 4: GET /index.html" }),
          buildFrame("STREAM", { length: 96, streamId: 8, description: "Stream 8: GET /style.css" }),
          buildFrame("STREAM", { length: 96, streamId: 12, description: "Stream 12: GET /app.js" }),
          buildFrame("STREAM", { length: 80, streamId: 16, description: "Stream 16: GET /hero.webp" }),
        ],
        "application"
      ),
      activePacketId: "quic-pkt-mux-1",
      congestion: evolveCongestion(congestion, "ack"),
      streams,
      cliOutputs: [
        { text: "[H3]   Opening 5 concurrent streams", type: "info" },
        { text: "[QUIC] Stream 0 (Control), 4 (HTML), 8 (CSS), 12 (JS), 16 (Image)", type: "info" },
        { text: "[QUIC] All streams independent — zero HoL blocking!", level: "success", type: "success" },
      ],
      eventExplanation: {
        beginner: "Unlike HTTP/1.1 (one request at a time) or HTTP/2 over TCP (all share one stream), QUIC lets each request be its own independent stream. If one gets delayed, the others keep going!",
        advanced: "Client-initiated bidirectional streams (IDs 0, 4, 8, 12, 16) opened simultaneously. Each stream has independent flow control (MAX_STREAM_DATA) and loss recovery. A packet loss affecting Stream 8 frames only stalls Stream 8 — Streams 4, 12, 16 continue unblocked.",
      },
    }
  );

  // Server responds on all streams
  streams = updateStreamBytes(streams, 4, 0, 4096);
  streams = updateStreamBytes(streams, 8, 0, 8192);
  streams = updateStreamBytes(streams, 12, 0, 16384);
  streams = updateStreamBytes(streams, 16, 0, 65536);
  congestion = evolveCongestion(congestion, "ack");
  congestion = evolveCongestion(congestion, "ack");
  congestion = evolveCongestion(congestion, "ack");

  const muxStep2 = step(5,
    "Server: Parallel Responses on All Streams",
    "Server sends responses on all streams simultaneously — HTML, CSS, JS, and image data flowing in parallel.",
    "Server", "Client", 6, "1.5 RTT", "established", {
      activePacket: buildPacket(
        buildShortHeader(1, 94200),
        [
          buildFrame("STREAM", { length: 4096, streamId: 4, description: "Stream 4: HTML (4KB) [FIN]" }),
          buildFrame("STREAM", { length: 8192, streamId: 8, description: "Stream 8: CSS (8KB) [FIN]" }),
          buildFrame("STREAM", { length: 16384, streamId: 12, description: "Stream 12: JS (16KB, partial)" }),
          buildFrame("STREAM", { length: 65536, streamId: 16, description: "Stream 16: Image (64KB, partial)" }),
        ],
        "application"
      ),
      activePacketId: "quic-pkt-mux-2",
      congestion,
      streams,
      cliOutputs: [
        { text: "[H3]   Stream 4: 200 OK + 4KB HTML [FIN] ✓", type: "success" },
        { text: "[H3]   Stream 8: 200 OK + 8KB CSS [FIN] ✓", type: "success" },
        { text: "[H3]   Stream 12: 200 OK + 16KB JS (partial)", type: "info" },
        { text: "[H3]   Stream 16: 200 OK + 64KB Image (partial)", type: "info" },
        { text: "[QUIC] 4 streams receiving in parallel — page load optimized!", level: "success", type: "success" },
      ],
      eventExplanation: {
        beginner: "All four resources are downloading at the same time! The HTML and CSS are already complete. The larger JavaScript and image files are still being downloaded but that doesn't block anything.",
        advanced: "Server multiplexes responses across all streams. HTML and CSS set FIN (complete). JS and Image are partial (multi-packet). Stream prioritization can be applied via HTTP/3 PRIORITY_UPDATE frames. No head-of-line blocking means a dropped packet on Stream 16 (image) doesn't stall Stream 12 (JS).",
      },
    }
  );

  // Stream 12 completes, Stream 16 continues
  streams = closeStream(streams, 4);
  streams = closeStream(streams, 8);
  streams = closeStream(streams, 12);
  streams = updateStreamBytes(streams, 16, 0, 32768);

  const muxStep3 = step(6,
    "Server: Stream[12] JS Complete + Stream[16] Image Continues",
    "JavaScript download finishes. Image stream continues independently — demonstrating per-stream progress.",
    "Server", "Client", 7, "2.0 RTT", "established", {
      activePacket: buildPacket(
        buildShortHeader(2, 49200),
        [
          buildFrame("STREAM", { length: 16384, streamId: 12, description: "Stream 12: JS remainder (16KB) [FIN]" }),
          buildFrame("STREAM", { length: 32768, streamId: 16, description: "Stream 16: Image data (32KB, continuing)" }),
        ],
        "application"
      ),
      activePacketId: "quic-pkt-mux-3",
      congestion: evolveCongestion(congestion, "ack"),
      streams,
      cliOutputs: [
        { text: "[H3]   Stream 12: JS complete (32KB total) [FIN] ✓", type: "success" },
        { text: "[H3]   Stream 16: Image still loading (96KB of 128KB)", type: "info" },
        { text: "[QUIC] 3 streams closed, 2 active", type: "info" },
      ],
      eventExplanation: {
        beginner: "The JavaScript file is now fully downloaded. The large image is still coming in — but it's on its own stream so it doesn't slow down anything else. The page can already start rendering!",
        advanced: "Stream 12 completes (FIN set). Stream 16 continues with image data. The browser can begin DOM parsing and JS execution while the image loads — demonstrating QUIC's stream independence enabling progressive rendering.",
      },
    }
  );

  return [...handshake, muxStep1, muxStep2, muxStep3];
}

// ---------------------------------------------------------------------------
// Connection Migration
// ---------------------------------------------------------------------------

function generateConnectionMigration(config: QuicConfig): QuicSimulationStepState[] {
  const handshake = generate1RttHandshake(config).slice(0, 5);
  let streams = handshake[4].streams.map(s => ({ ...s }));
  const congestion = handshake[4].congestion;

  // Step 5: Client changes network (Wi-Fi → Cellular)
  const migration = initiateMigration(DEFAULT_MIGRATION, "10.0.0.88", 61234);
  const pathChallengePkt = buildPacket(
    buildShortHeader(3, 32, MIGRATED_CLIENT_CID),
    [
      buildFrame("PATH_CHALLENGE", { length: 9, pathData: migration.pathChallengeData, description: "PATH_CHALLENGE: server must echo this 8-byte token to validate new path" }),
      buildFrame("PING", { length: 1, description: "PING to elicit ACK and measure new path RTT" }),
    ],
    "application"
  );

  const migrationStep1 = step(5,
    "Client: Network Change (Wi-Fi → Cellular) — PATH_CHALLENGE",
    "Client's IP address changes (moved to cellular network). QUIC sends PATH_CHALLENGE from the new address to validate the path. Connection survives because QUIC uses Connection IDs, not IP+Port tuples!",
    "Client", "Server", 6, "2.0 RTT", "established", {
      activePacket: pathChallengePkt,
      activePacketId: "quic-pkt-mig-1",
      congestion,
      streams,
      migration,
      cliOutputs: [
        { text: "⚠️  Network change detected: Wi-Fi → Cellular", level: "warning", type: "warning" },
        { text: "[QUIC] IP changed: 192.168.1.42 → 10.0.0.88", type: "warning" },
        { text: "[QUIC] Sending PATH_CHALLENGE on new path", type: "info" },
        { text: "[QUIC] Connection survives — using Connection ID routing!", level: "success", type: "success" },
      ],
      clientState: { connectionPhase: "established", connectionId: MIGRATED_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "established", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "application" },
      eventExplanation: {
        beginner: "The user moved from Wi-Fi to cellular! In TCP, this would kill the connection and force a full reconnect. But QUIC uses Connection IDs instead of IP addresses to identify connections, so it just validates the new path and keeps going.",
        advanced: "Client's 4-tuple changed (new local IP/port). QUIC initiates path validation per RFC 9000 §8.2: sends PATH_CHALLENGE with random 8-byte token from the new address. Server must respond with PATH_RESPONSE containing the same token. Connection state (streams, keys) is preserved across migration.",
        securityNote: "PATH_CHALLENGE prevents off-path attacks where an attacker could redirect traffic by spoofing a migration.",
      },
    }
  );

  // Step 6: Server responds with PATH_RESPONSE
  const completedMigration = completeMigration(migration);
  const pathResponsePkt = buildPacket(
    buildShortHeader(3, 24),
    [
      buildFrame("PATH_RESPONSE", { length: 9, pathData: migration.pathChallengeData, description: "PATH_RESPONSE: echoes the PATH_CHALLENGE token — new path validated" }),
      buildFrame("ACK", { length: 8, ackRanges: [{ start: 3, end: 3 }], description: "ACK for PATH_CHALLENGE packet" }),
    ],
    "application"
  );

  const migrationStep2 = step(6,
    "Server: PATH_RESPONSE — New Path Validated ✓",
    "Server echoes the PATH_CHALLENGE token back as PATH_RESPONSE. The new network path is now validated and all traffic continues seamlessly.",
    "Server", "Client", 7, "2.5 RTT", "established", {
      activePacket: pathResponsePkt,
      activePacketId: "quic-pkt-mig-2",
      congestion: evolveCongestion(congestion, "rtt_update"),
      streams,
      migration: completedMigration,
      cliOutputs: [
        { text: "[QUIC] Received PATH_CHALLENGE from new client address", type: "info" },
        { text: "[QUIC] Sending PATH_RESPONSE to validate new path", type: "info" },
        { text: "[QUIC] Path validated! Migration complete ✓", level: "success", type: "success" },
        { text: "[QUIC] Connection migrated: 192.168.1.42:54321 → 10.0.0.88:61234", type: "success" },
      ],
      clientState: { connectionPhase: "established", connectionId: MIGRATED_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "established", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "application" },
      eventExplanation: {
        beginner: "The server confirms the new path works by echoing back the challenge token. The connection is now fully migrated to cellular — no data was lost, no reconnection needed!",
        advanced: "Server echoes the 8-byte PATH_CHALLENGE data in PATH_RESPONSE. New path is validated. Congestion controller is reset for the new path (new RTT estimation). Server may also probe the old path to detect NAT rebinding vs true migration. Per RFC 9000 §9.4, cwnd is reset to initial window on new path.",
      },
    }
  );

  // Step 7: Data continues on new path
  streams = updateStreamBytes(streams, 4, 0, 2048);
  const continuePkt = buildPacket(
    buildShortHeader(4, 2100, MIGRATED_CLIENT_CID),
    [
      buildFrame("STREAM", { length: 2048, streamId: 4, description: "Stream 4: Data continues on new path — seamless!" }),
      buildFrame("ACK", { length: 8, ackRanges: [{ start: 3, end: 3 }], description: "ACK for PATH_RESPONSE" }),
    ],
    "application"
  );

  const migrationStep3 = step(7,
    "Client: Data Continues on New Path — Migration Complete",
    "Application data flows seamlessly on the new cellular path. The user experiences zero interruption despite changing networks.",
    "Client", "Server", 8, "2.5 RTT", "established", {
      activePacket: continuePkt,
      activePacketId: "quic-pkt-mig-3",
      congestion: evolveCongestion(congestion, "ack"),
      streams,
      migration: completedMigration,
      cliOutputs: [
        { text: "[H3]   Stream 4: Sending data on new path", type: "info" },
        { text: "[QUIC] Traffic flowing on cellular (10.0.0.88:61234)", type: "success" },
        { text: "[QUIC] Migration invisible to application layer!", level: "success", type: "success" },
      ],
      clientState: { connectionPhase: "established", connectionId: MIGRATED_CLIENT_CID, encryptionLevel: "application" },
      serverState: { connectionPhase: "established", connectionId: DEFAULT_SERVER_CID, encryptionLevel: "application" },
      eventExplanation: {
        beginner: "Data is now flowing on the new network as if nothing happened. The user never noticed the switch — their video call, download, or web page load continues without interruption. This is one of QUIC's superpowers!",
        advanced: "Application-layer data continues on the migrated path. Connection migration is transparent to HTTP/3 — no session renegotiation, no TCP RST, no TLS re-handshake. QUIC's use of Connection IDs for demultiplexing (instead of 5-tuple) makes this possible.",
      },
    }
  );

  return [...handshake, migrationStep1, migrationStep2, migrationStep3];
}

// ---------------------------------------------------------------------------
// HoL Blocking Comparison
// ---------------------------------------------------------------------------

function generateHolBlockingComparison(config: QuicConfig): QuicSimulationStepState[] {
  const handshake = generate1RttHandshake(config).slice(0, 4);
  let streams = DEFAULT_STREAMS.map(s => ({ ...s }));
  const congestion = { ...DEFAULT_CONGESTION, algorithm: config.congestionAlgorithm };

  streams = openStream(streams, 4);
  streams = openStream(streams, 8);
  streams = openStream(streams, 12);

  const holStep1 = step(4,
    "Packet Loss on Stream 8 — TCP vs QUIC Comparison",
    "A packet carrying Stream 8 (CSS) data is lost. In TCP: ALL streams block. In QUIC: only Stream 8 waits for retransmission; Streams 4 and 12 continue!",
    "Server", "Client", 5, "1.5 RTT", "established", {
      activePacket: buildPacket(
        buildShortHeader(1, 200),
        [
          buildFrame("STREAM", { length: 4096, streamId: 4, description: "Stream 4: HTML data — ✓ delivered" }),
          buildFrame("STREAM", { length: 0, streamId: 8, description: "Stream 8: CSS data — ✗ LOST (packet dropped)" }),
          buildFrame("STREAM", { length: 8192, streamId: 12, description: "Stream 12: JS data — ✓ delivered" }),
        ],
        "application"
      ),
      activePacketId: "quic-pkt-hol-1",
      congestion: evolveCongestion(congestion, "loss"),
      streams,
      cliOutputs: [
        { text: "❌ Packet loss detected on Stream 8 (CSS)", level: "error", type: "error" },
        { text: "", type: "info" },
        { text: "TCP+HTTP/2 behavior:", type: "info" },
        { text: "  ❌ Stream 4 (HTML): BLOCKED waiting for retransmit", level: "error", type: "error" },
        { text: "  ❌ Stream 8 (CSS):  BLOCKED (lost packet)", level: "error", type: "error" },
        { text: "  ❌ Stream 12 (JS):  BLOCKED waiting for retransmit", level: "error", type: "error" },
        { text: "", type: "info" },
        { text: "QUIC+HTTP/3 behavior:", type: "info" },
        { text: "  ✅ Stream 4 (HTML): DELIVERED — not affected!", level: "success", type: "success" },
        { text: "  ⏳ Stream 8 (CSS):  Waiting for retransmission", level: "warning", type: "warning" },
        { text: "  ✅ Stream 12 (JS):  DELIVERED — not affected!", level: "success", type: "success" },
      ],
      eventExplanation: {
        beginner: "A packet got lost! In TCP (used by HTTP/2), this blocks EVERYTHING — even data for other files that arrived fine. In QUIC, only the CSS stream is affected. HTML and JavaScript continue without waiting!",
        advanced: "TCP provides a single byte stream — any gap in sequence numbers blocks all data behind it (head-of-line blocking). QUIC's per-stream loss detection means only the affected stream's reassembly buffer stalls. Streams 4 and 12 can deliver data to the application immediately. This is the fundamental advantage of QUIC's stream multiplexing.",
      },
    }
  );

  // Retransmission
  streams = updateStreamBytes(streams, 8, 0, 4096);
  const holStep2 = step(5,
    "Stream 8 Retransmission — Other Streams Unaffected",
    "The lost CSS data is retransmitted on Stream 8. Meanwhile, Streams 4 and 12 already delivered their data to the application.",
    "Server", "Client", 6, "2.0 RTT", "established", {
      activePacket: buildPacket(
        buildShortHeader(2, 4200),
        [
          buildFrame("STREAM", { length: 4096, streamId: 8, description: "Stream 8: CSS data retransmitted — ✓ recovered" }),
          buildFrame("ACK", { length: 8, ackRanges: [{ start: 0, end: 1 }], description: "ACK" }),
        ],
        "application"
      ),
      activePacketId: "quic-pkt-hol-2",
      congestion: evolveCongestion(evolveCongestion(congestion, "loss"), "ack"),
      streams,
      cliOutputs: [
        { text: "[QUIC] Retransmitting lost Stream 8 data", type: "info" },
        { text: "[QUIC] Stream 8 recovered — CSS delivered ✓", level: "success", type: "success" },
        { text: "[QUIC] Streams 4 & 12 were NEVER blocked!", level: "success", type: "success" },
      ],
      eventExplanation: {
        beginner: "The CSS data has been resent and now Stream 8 is caught up. The key point: while waiting for the CSS retransmission, the HTML and JavaScript were already being used by the browser. No wasted time!",
        advanced: "Lost STREAM frame retransmitted with same stream ID and offset. ACK frame confirms delivery. In the time it took to retransmit (1 RTT), Streams 4 and 12 data was already consumed by the application. Net effect: 1 RTT stall on 1 stream vs 1 RTT stall on ALL streams with TCP.",
      },
    }
  );

  return [...handshake, holStep1, holStep2];
}

// ---------------------------------------------------------------------------
// Congestion Control
// ---------------------------------------------------------------------------

function generateCongestionControl(config: QuicConfig): QuicSimulationStepState[] {
  const handshake = generate1RttHandshake(config).slice(0, 4);
  const alg = config.congestionAlgorithm;
  let congestion: QuicCongestionState = {
    ...DEFAULT_CONGESTION,
    algorithm: alg,
    phase: "slow_start",
  };
  const streams = DEFAULT_STREAMS.map(s => ({ ...s }));

  // Slow start growth
  congestion = evolveCongestion(congestion, "ack", 1472);
  congestion = evolveCongestion(congestion, "ack", 1472);
  congestion = evolveCongestion(congestion, "ack", 1472);

  const ccStep1 = step(4,
    `${alg}: Slow Start — cwnd Growing Exponentially`,
    `Congestion window doubles each RTT in slow start. cwnd=${congestion.cwnd} bytes, allowing more data in flight.`,
    "Client", "Server", 5, "1.0 RTT", "established", {
      congestion,
      streams,
      cliOutputs: [
        { text: `[CC]   Algorithm: ${alg}`, type: "info" },
        { text: `[CC]   Phase: SLOW START`, type: "info" },
        { text: `[CC]   cwnd: ${congestion.cwnd} bytes`, type: "info" },
        { text: `[CC]   ssthresh: ${congestion.ssthresh} (unlimited)`, type: "info" },
        { text: `[CC]   Packets ACKed: ${congestion.packetsAcked}`, type: "success" },
      ],
      eventExplanation: {
        beginner: "QUIC starts cautiously, sending just a few packets. As each one is acknowledged, it doubles the sending rate — this is called 'slow start'. It's like testing how fast you can drive on an empty highway.",
        advanced: `${alg} slow start: cwnd increases by number of bytes acknowledged. Initial cwnd = 10×MTU (14720 bytes). After 3 ACKs, cwnd has grown to ${congestion.cwnd} bytes. Slow start continues until cwnd >= ssthresh or packet loss occurs.`,
      },
    }
  );

  // Hit ssthresh, enter congestion avoidance
  congestion = { ...congestion, ssthresh: congestion.cwnd, phase: "congestion_avoidance" };
  congestion = evolveCongestion(congestion, "ack", 1472);
  congestion = evolveCongestion(congestion, "ack", 1472);

  const ccStep2 = step(5,
    `${alg}: Congestion Avoidance — Linear Growth`,
    `cwnd reached ssthresh (${congestion.ssthresh}B). Now growing linearly — adding ~1 MSS per RTT instead of doubling.`,
    "Client", "Server", 6, "2.0 RTT", "established", {
      congestion,
      streams,
      cliOutputs: [
        { text: `[CC]   Phase transition: SLOW START → CONGESTION AVOIDANCE`, type: "warning" },
        { text: `[CC]   cwnd: ${congestion.cwnd} bytes (linear growth)`, type: "info" },
        { text: `[CC]   ssthresh: ${congestion.ssthresh} bytes`, type: "info" },
        { text: `[CC]   Growing by ~${Math.floor(1472 * 1472 / congestion.cwnd)} bytes per ACK`, type: "info" },
      ],
      eventExplanation: {
        beginner: "The connection hit its speed limit estimate. Now instead of doubling, it increases speed slowly — one small step at a time. This prevents flooding the network.",
        advanced: `${alg} congestion avoidance: cwnd increases by MSS²/cwnd per ACK (~${Math.floor(1472 * 1472 / congestion.cwnd)} bytes). This results in approximately 1 MSS increase per RTT. ${alg === "Cubic" ? "Cubic uses a cubic function W(t) = C(t-K)³ + Wmax for more aggressive probing." : alg === "BBR" ? "BBR models bottleneck bandwidth and RTprop to set pacing rate." : "NewReno follows classic AIMD."}`,
      },
    }
  );

  // Packet loss — enter recovery
  congestion = evolveCongestion(congestion, "loss");

  const ccStep3 = step(6,
    `${alg}: Packet Loss — Entering Recovery`,
    `Packet loss detected! cwnd halved to ${congestion.cwnd} bytes. Entering recovery phase to retransmit lost data.`,
    "Client", "Server", 7, "3.0 RTT", "established", {
      congestion,
      streams,
      cliOutputs: [
        { text: `❌ Packet loss detected!`, level: "error", type: "error" },
        { text: `[CC]   Phase: ${congestion.phase.toUpperCase()}`, type: "warning" },
        { text: `[CC]   cwnd halved: ${congestion.cwnd} bytes`, type: "warning" },
        { text: `[CC]   ssthresh set to: ${congestion.ssthresh} bytes`, type: "info" },
        { text: `[CC]   Packets lost: ${congestion.packetsLost}`, type: "error" },
      ],
      eventExplanation: {
        beginner: "Oh no, a packet was lost! This is the network's signal that it's congested. QUIC immediately slows down by cutting its sending rate in half, then carefully speeds up again.",
        advanced: `${alg} loss response: ssthresh = max(cwnd/2, 2×MSS) = ${congestion.ssthresh}. cwnd = ssthresh. ${alg === "Cubic" ? "Cubic records Wmax and uses cubic function for recovery." : alg === "BBR" ? "BBR enters PROBE_RTT to drain queue and re-estimate min RTT." : "NewReno enters fast recovery, exits after all lost packets are acknowledged."}`,
      },
    }
  );

  // Recovery — cwnd grows again
  congestion = evolveCongestion(congestion, "ack", 1472);
  congestion = evolveCongestion(congestion, "ack", 1472);
  congestion = { ...congestion, phase: "congestion_avoidance" };

  const ccStep4 = step(7,
    `${alg}: Recovery → Congestion Avoidance`,
    `Recovery complete. cwnd growing linearly again from ${congestion.cwnd} bytes. The connection has adapted to network capacity.`,
    "Client", "Server", 8, "4.0 RTT", "established", {
      congestion,
      streams,
      cliOutputs: [
        { text: `[CC]   Recovery complete — back to CONGESTION AVOIDANCE`, type: "success" },
        { text: `[CC]   cwnd: ${congestion.cwnd} bytes`, type: "info" },
        { text: `[CC]   Total packets: ACKed=${congestion.packetsAcked}, Lost=${congestion.packetsLost}`, type: "info" },
        { text: `[CC]   Smoothed RTT: ${(congestion.smoothedRtt / 1000).toFixed(1)}ms`, type: "info" },
      ],
      eventExplanation: {
        beginner: "The connection recovered from the packet loss and is slowly speeding up again. It learned from the congestion and is now being more careful about how fast it sends data.",
        advanced: `${alg} exits recovery after acknowledging all packets outstanding at the time of loss. cwnd resumes linear growth from new ssthresh. ${alg === "Cubic" ? "Cubic's concave region grows faster initially, then slows as it approaches Wmax." : alg === "BBR" ? "BBR cycles through PROBE_BW states to continually estimate bandwidth." : "NewReno resumes AIMD from the new ssthresh."}`,
      },
    }
  );

  return [...handshake, ccStep1, ccStep2, ccStep3, ccStep4];
}

// ---------------------------------------------------------------------------
// Main Entry Point
// ---------------------------------------------------------------------------

export function generateQuicSimulation(config: QuicConfig): QuicSimulationOutcome {
  let steps: QuicSimulationStepState[];

  switch (config.scenarioId) {
    case "quic_0rtt_resumption":
      steps = generate0RttResumption(config);
      break;
    case "quic_stream_multiplexing":
      steps = generateStreamMultiplexing(config);
      break;
    case "quic_connection_migration":
      steps = generateConnectionMigration(config);
      break;
    case "quic_hol_blocking_comparison":
      steps = generateHolBlockingComparison(config);
      break;
    case "quic_congestion_control":
      steps = generateCongestionControl(config);
      break;
    case "quic_1rtt_handshake":
    default:
      steps = generate1RttHandshake(config);
      break;
  }

  const lastStep = steps[steps.length - 1];
  const finalStreams = lastStep?.streams ?? [];
  const totalData = finalStreams.reduce((sum, s) => sum + s.bytesSent + s.bytesReceived, 0);

  return {
    steps,
    finalStreams,
    finalCongestion: lastStep?.congestion ?? DEFAULT_CONGESTION,
    finalMigration: lastStep?.migration ?? DEFAULT_MIGRATION,
    totalRtt: steps.length > 0 ? parseFloat(lastStep.rttLabel) || 1.0 : 0,
    isConnectionSuccess: lastStep?.phase === "established",
    totalDataTransferred: totalData,
    activeStreamCount: finalStreams.filter((s) => s.state === "open").length,
  };
}
