"use client";

import React from "react";
import {
  Activity,
  Gauge,
  TrendingUp,
  Clock,
  Zap,
  BarChart3,
  Cpu,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, Badge } from "@/components/ui";
import type { QuicCongestionState } from "@/features/protocols/quic/quic.types";

interface QuicCongestionViewProps {
  congestion: QuicCongestionState;
}

export function QuicCongestionView({ congestion }: QuicCongestionViewProps) {
  const mtu = 1472;
  const cwndPackets = Math.round(congestion.cwnd / mtu);
  const ssthreshPackets =
    congestion.ssthresh > 100_000
      ? "∞ (Initial)"
      : `${Math.round(congestion.ssthresh / mtu)} pkts`;

  const getPhaseBadge = (phase: QuicCongestionState["phase"]) => {
    switch (phase) {
      case "slow_start":
        return {
          label: "Slow Start (Exponential)",
          className: "bg-blue-500/20 text-blue-300 border-blue-500/30",
        };
      case "congestion_avoidance":
        return {
          label: "Congestion Avoidance (Linear/Cubic)",
          className: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
        };
      case "recovery":
        return {
          label: "Fast Recovery (Loss Detected)",
          className: "bg-rose-500/20 text-rose-300 border-rose-500/30",
        };
      case "probe_bw":
        return {
          label: "ProbeBW (BBR Bandwidth Probing)",
          className: "bg-purple-500/20 text-purple-300 border-purple-500/30",
        };
      case "probe_rtt":
        return {
          label: "ProbeRTT (BBR Min RTT Probing)",
          className: "bg-amber-500/20 text-amber-300 border-amber-500/30",
        };
      default:
        return {
          label: phase,
          className: "bg-slate-800 text-slate-300",
        };
    }
  };

  const phaseStyle = getPhaseBadge(congestion.phase);

  // Meter percentage: bytesInFlight relative to cwnd
  const inFlightPct = Math.min(
    100,
    congestion.cwnd > 0
      ? Math.round((congestion.bytesInFlight / congestion.cwnd) * 100)
      : 0
  );

  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="py-3 px-4 border-b border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                QUIC Congestion Control & RTT Tracker
                <Badge variant="outline" className="font-mono text-[10px] text-emerald-300 border-emerald-500/30">
                  {congestion.algorithm} (RFC 9002)
                </Badge>
              </CardTitle>
              <div className="text-[11px] text-muted-foreground font-mono">
                Phase: <span className="text-slate-200 font-semibold">{congestion.phase.replace("_", " ").toUpperCase()}</span> &bull; Smoothed RTT: {(congestion.smoothedRtt / 1000).toFixed(1)} ms
              </div>
            </div>
          </div>

          <Badge variant="default" className={`font-mono text-[10px] ${phaseStyle.className}`}>
            {phaseStyle.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
            <span className="text-muted-foreground text-[10px] flex items-center gap-1">
              <Gauge className="h-3 w-3 text-cyan-400" />
              Congestion Window (cwnd)
            </span>
            <div className="text-base font-bold font-mono text-cyan-300">
              {(congestion.cwnd / 1024).toFixed(1)} KB
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">
              ~{cwndPackets} MTU packets
            </span>
          </div>

          <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
            <span className="text-muted-foreground text-[10px] flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-amber-400" />
              Slow Start Threshold
            </span>
            <div className="text-base font-bold font-mono text-amber-300">
              {ssthreshPackets}
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">
              ssthresh limit
            </span>
          </div>

          <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
            <span className="text-muted-foreground text-[10px] flex items-center gap-1">
              <Clock className="h-3 w-3 text-purple-400" />
              Min RTT / Variance
            </span>
            <div className="text-base font-bold font-mono text-purple-300">
              {(congestion.minRtt / 1000).toFixed(1)} ms
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">
              Var: &plusmn;{(congestion.rttVariance / 1000).toFixed(1)} ms
            </span>
          </div>

          <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
            <span className="text-muted-foreground text-[10px] flex items-center gap-1">
              <BarChart3 className="h-3 w-3 text-emerald-400" />
              ACKs / Loss Counter
            </span>
            <div className="text-base font-bold font-mono text-emerald-300">
              {congestion.packetsAcked} <span className="text-slate-400 text-xs">ack</span> /{" "}
              <span className={congestion.packetsLost > 0 ? "text-rose-400" : "text-slate-400"}>
                {congestion.packetsLost}
              </span>{" "}
              <span className="text-slate-400 text-xs">loss</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">
              Loss rate: {congestion.packetsAcked > 0 ? ((congestion.packetsLost / (congestion.packetsAcked + congestion.packetsLost)) * 100).toFixed(1) : 0}%
            </span>
          </div>
        </div>

        {/* Visual In-Flight Meter */}
        <div className="p-3.5 rounded-lg border border-border/70 bg-slate-950/60 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-200 font-semibold flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-cyan-400" />
              Pipe Capacity Utilization (Bytes in Flight vs cwnd)
            </span>
            <span className="font-mono text-[11px] text-cyan-300">
              {congestion.bytesInFlight}B / {congestion.cwnd}B ({inFlightPct}%)
            </span>
          </div>

          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                inFlightPct > 80 ? "bg-amber-500" : "bg-cyan-500"
              }`}
              style={{ width: `${Math.max(3, inFlightPct)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
            <span>0 Bytes</span>
            <span>Current In-Flight: {congestion.bytesInFlight}B</span>
            <span>Max cwnd: {(congestion.cwnd / 1024).toFixed(1)} KB</span>
          </div>
        </div>

        {/* Educational Algorithm Note */}
        <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs space-y-1.5">
          <div className="font-semibold text-slate-200 flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-emerald-400" />
            {congestion.algorithm === "BBR"
              ? "BBR (Bottleneck Bandwidth & Round-trip propagation time)"
              : congestion.algorithm === "Cubic"
              ? "CUBIC Congestion Control (RFC 8312 & RFC 9002)"
              : "NewReno Congestion Control"}
          </div>
          <p className="text-muted-foreground text-[11px] leading-relaxed">
            {congestion.algorithm === "BBR"
              ? "BBR does not treat packet loss as a primary indicator of congestion. Instead, it periodically probes maximum delivery rate (ProbeBW) and minimum round-trip time (ProbeRTT) to maintain optimal throughput without filling bufferbloat queues."
              : congestion.algorithm === "Cubic"
              ? "CUBIC replaces linear TCP AIMD growth with a cubic function centered on the window size where the last congestion event occurred. It achieves high throughput across high-bandwidth, high-latency links."
              : "NewReno uses classic AIMD (Additive Increase / Multiplicative Decrease) with Fast Retransmit and Fast Recovery based on RFC 6582."}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
