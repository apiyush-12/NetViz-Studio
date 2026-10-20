import type { QuicConfig } from "./quic.types";

export interface QuicValidationIssue {
  field: string;
  message: string;
  severity: "warning" | "error";
}

export function validateQuicConfig(config: QuicConfig): QuicValidationIssue[] {
  const issues: QuicValidationIssue[] = [];

  if (config.zeroRttEnabled && config.scenarioId !== "quic_0rtt_resumption") {
    issues.push({
      field: "zeroRttEnabled",
      message: "0-RTT is enabled but scenario is not set to 0-RTT resumption. 0-RTT requires a previous session ticket.",
      severity: "warning",
    });
  }

  if (config.zeroRttEnabled) {
    issues.push({
      field: "zeroRttEnabled",
      message: "0-RTT early data is vulnerable to replay attacks. Only use for idempotent requests (GET, not POST).",
      severity: "warning",
    });
  }

  if (config.initialMaxData < config.initialMaxStreamDataBidi * config.maxStreams) {
    issues.push({
      field: "initialMaxData",
      message: `Connection-level flow control (${config.initialMaxData}B) may be a bottleneck for ${config.maxStreams} streams each with ${config.initialMaxStreamDataBidi}B limit.`,
      severity: "warning",
    });
  }

  if (config.congestionAlgorithm === "BBR" && config.initialRttMs > 200) {
    issues.push({
      field: "congestionAlgorithm",
      message: "BBR performs best on high-bandwidth, high-latency paths. Very high RTT may cause aggressive probing.",
      severity: "warning",
    });
  }

  if (config.maxStreams > 200) {
    issues.push({
      field: "maxStreams",
      message: "Very high max_streams value. Real servers typically limit to 100-256 concurrent streams.",
      severity: "warning",
    });
  }

  return issues;
}
