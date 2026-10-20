import { z } from "zod";

export const quicConfigSchema = z.object({
  scenarioId: z.enum([
    "quic_1rtt_handshake",
    "quic_0rtt_resumption",
    "quic_stream_multiplexing",
    "quic_connection_migration",
    "quic_hol_blocking_comparison",
    "quic_congestion_control",
  ]),
  version: z.enum(["QUICv1", "QUICv2"]).default("QUICv1"),
  congestionAlgorithm: z.enum(["NewReno", "Cubic", "BBR"]).default("Cubic"),
  maxStreams: z.number().min(1).max(256).default(100),
  zeroRttEnabled: z.boolean().default(false),
  connectionMigrationEnabled: z.boolean().default(true),
  alpnProtocol: z.enum(["h3", "h3-29", "hq-interop"]).default("h3"),
  initialMaxData: z.number().min(1024).default(1048576),       // 1 MB
  initialMaxStreamDataBidi: z.number().min(1024).default(262144), // 256 KB
  initialRttMs: z.number().min(1).max(1000).default(50),
  showHolComparison: z.boolean().default(false),
});

export type QuicConfigSchema = z.infer<typeof quicConfigSchema>;
