import { describe, it, expect } from "vitest";
import {
  simulateQuicTransaction,
  generateQuicSimulationBridge,
} from "@/features/protocols/quic/quic.simulator";
import {
  evolveCongestion,
  initiateMigration,
  completeMigration,
} from "@/features/protocols/quic/quic-engine";
import {
  defaultQuicConfig,
  DEFAULT_CONGESTION,
  DEFAULT_MIGRATION,
} from "@/features/protocols/quic/quic.defaults";

describe("QUIC Protocol Simulation Engine (RFC 9000 & 9001)", () => {
  it("should generate a complete 1-RTT QUIC handshake", () => {
    const outcome = simulateQuicTransaction({
      scenarioId: "quic_1rtt_handshake",
      version: "QUICv1",
      congestionAlgorithm: "Cubic",
    });

    expect(outcome.isConnectionSuccess).toBe(true);
    expect(outcome.steps.length).toBeGreaterThanOrEqual(5);

    // Initial packets should be present
    const packetTypes = outcome.steps
      .filter((s) => s.activePacket)
      .map((s) => s.activePacket!.header.packetType);
    expect(packetTypes).toContain("Initial");
    expect(packetTypes).toContain("Handshake");
    expect(packetTypes).toContain("1-RTT");

    // Crypto frame carried in Initial flight
    const initialStep = outcome.steps.find((s) => s.activePacket?.header.packetType === "Initial");
    expect(initialStep).toBeDefined();
    expect(initialStep!.activePacket?.frames.some((f) => f.type === "CRYPTO")).toBe(true);
  });

  it("should simulate 0-RTT early data resumption", () => {
    const outcome = simulateQuicTransaction({
      scenarioId: "quic_0rtt_resumption",
      zeroRttEnabled: true,
    });

    expect(outcome.isConnectionSuccess).toBe(true);
    const zeroRttStep = outcome.steps.find((s) => s.activePacket?.header.packetType === "0-RTT");
    expect(zeroRttStep).toBeDefined();
    expect(zeroRttStep!.phase).toBe("zero_rtt");
  });

  it("should simulate parallel stream multiplexing for HTTP/3", () => {
    const outcome = simulateQuicTransaction({
      scenarioId: "quic_stream_multiplexing",
      maxStreams: 100,
    });

    expect(outcome.isConnectionSuccess).toBe(true);
    expect(outcome.finalStreams.length).toBeGreaterThanOrEqual(3);

    // Verify stream IDs (0, 4, 8, etc.)
    const streamIds = outcome.finalStreams.map((s) => s.streamId);
    expect(streamIds).toContain(0);
    expect(streamIds).toContain(4);
    expect(streamIds).toContain(8);
  });

  it("should simulate connection migration when client changes IP", () => {
    const outcome = simulateQuicTransaction({
      scenarioId: "quic_connection_migration",
      connectionMigrationEnabled: true,
    });

    expect(outcome.isConnectionSuccess).toBe(true);
    // PATH_CHALLENGE frame must be present during migration
    const pathChallengeStep = outcome.steps.find((s) =>
      s.activePacket?.frames.some((f) => f.type === "PATH_CHALLENGE")
    );
    expect(pathChallengeStep).toBeDefined();

    // PATH_RESPONSE must follow
    const pathResponseStep = outcome.steps.find((s) =>
      s.activePacket?.frames.some((f) => f.type === "PATH_RESPONSE")
    );
    expect(pathResponseStep).toBeDefined();
  });

  it("should simulate HoL blocking comparison scenario", () => {
    const outcome = simulateQuicTransaction({
      scenarioId: "quic_hol_blocking_comparison",
      showHolComparison: true,
    });

    expect(outcome.isConnectionSuccess).toBe(true);
    expect(outcome.steps.length).toBeGreaterThan(0);
  });

  it("should evolve congestion window correctly on ACK and loss", () => {
    let state = { ...DEFAULT_CONGESTION };
    const initialCwnd = state.cwnd;

    // ACK in slow start should increase cwnd
    state = evolveCongestion(state, "ack");
    expect(state.cwnd).toBeGreaterThan(initialCwnd);
    expect(state.packetsAcked).toBe(1);

    // Loss should trigger recovery phase and reduce cwnd to ssthresh
    state = evolveCongestion(state, "loss");
    expect(state.phase).toBe("recovery");
    expect(state.packetsLost).toBe(1);
    expect(state.cwnd).toBe(state.ssthresh);
  });

  it("should handle migration state lifecycle", () => {
    const initial = { ...DEFAULT_MIGRATION };
    const migrating = initiateMigration(initial, "10.0.0.5", 60123);

    expect(migrating.isActive).toBe(true);
    expect(migrating.validationStatus).toBe("pending");
    expect(migrating.currentPath.localIp).toBe("10.0.0.5");
    expect(migrating.pathChallengeData).toBeDefined();

    const completed = completeMigration(migrating);
    expect(completed.validationStatus).toBe("validated");
    expect(completed.pathResponseData).toBe(migrating.pathChallengeData);
  });

  it("should produce a valid SimulationResult via the bridge", () => {
    const bridge = generateQuicSimulationBridge(
      { nodes: [], edges: [] },
      defaultQuicConfig as unknown as Record<string, unknown>
    );

    expect(bridge.events.length).toBeGreaterThan(0);
    expect(bridge.packets.length).toBeGreaterThan(0);
    expect(bridge.events[0].protocol).toBe("quic");
  });
});
