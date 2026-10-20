"use client";

import React, { useState } from "react";
import {
  GitFork,
  AlertTriangle,
  Layers,
  Zap,
  ShieldCheck,
  Ban,
  FileCode,
  Image as ImageIcon,
  Cpu,
  FileText,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, Badge } from "@/components/ui";
import type { QuicStream } from "@/features/protocols/quic/quic.types";

interface QuicStreamMultiplexerProps {
  streams: QuicStream[];
  initialMaxData?: number;
}

export function QuicStreamMultiplexer({
  streams,
  initialMaxData = 1_048_576,
}: QuicStreamMultiplexerProps) {
  const [simulatedLossStreamId, setSimulatedLossStreamId] = useState<number | null>(4); // stream 4 dropped by default in HoL demo
  const [activeView, setActiveView] = useState<"streams" | "hol_comparison">("streams");

  const getStreamIcon = (label: string) => {
    if (label.includes("Control")) return <Cpu className="h-3.5 w-3.5 text-cyan-400" />;
    if (label.includes(".html")) return <FileCode className="h-3.5 w-3.5 text-emerald-400" />;
    if (label.includes(".css")) return <FileText className="h-3.5 w-3.5 text-purple-400" />;
    if (label.includes(".js")) return <Zap className="h-3.5 w-3.5 text-amber-400" />;
    if (label.includes(".webp") || label.includes("image")) return <ImageIcon className="h-3.5 w-3.5 text-rose-400" />;
    return <Layers className="h-3.5 w-3.5 text-blue-400" />;
  };

  const getStreamColorClass = (colorKey: string) => {
    switch (colorKey) {
      case "cyan":
        return {
          bar: "bg-cyan-500",
          text: "text-cyan-400",
          badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
        };
      case "emerald":
        return {
          bar: "bg-emerald-500",
          text: "text-emerald-400",
          badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        };
      case "purple":
        return {
          bar: "bg-purple-500",
          text: "text-purple-400",
          badge: "bg-purple-500/15 text-purple-300 border-purple-500/30",
        };
      case "amber":
        return {
          bar: "bg-amber-500",
          text: "text-amber-400",
          badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        };
      case "rose":
        return {
          bar: "bg-rose-500",
          text: "text-rose-400",
          badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
        };
      default:
        return {
          bar: "bg-blue-500",
          text: "text-blue-400",
          badge: "bg-blue-500/15 text-blue-300 border-blue-500/30",
        };
    }
  };

  const totalBytesTransferred = streams.reduce(
    (acc, s) => acc + s.bytesSent + s.bytesReceived,
    0
  );

  return (
    <Card className="border-border bg-card shadow-sm overflow-hidden">
      <CardHeader className="py-3 px-4 border-b border-border/60 bg-muted/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <GitFork className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                QUIC Stream Multiplexer
                <Badge variant="outline" className="text-[10px] font-mono text-cyan-300 border-cyan-500/30">
                  {streams.filter((s) => s.state !== "idle").length} Active Streams
                </Badge>
              </CardTitle>
              <div className="text-[11px] text-muted-foreground font-mono">
                Total payload: {(totalBytesTransferred / 1024).toFixed(1)} KB &bull; Flow control limit: {(initialMaxData / 1024).toFixed(0)} KB
              </div>
            </div>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-900/60 border border-slate-800 text-xs">
            <button
              onClick={() => setActiveView("streams")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                activeView === "streams"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Parallel Streams
            </button>
            <button
              onClick={() => setActiveView("hol_comparison")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                activeView === "hol_comparison"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              HoL Blocking Lab
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {activeView === "streams" ? (
          <div className="space-y-3">
            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <span>Streams share single UDP socket with zero head-of-line blocking:</span>
              <span className="font-mono text-[10px]">Max Stream Data: 256 KB</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {streams.map((stream) => {
                const color = getStreamColorClass(stream.colorKey);
                const progressPct = Math.min(
                  100,
                  Math.round(((stream.bytesSent + stream.bytesReceived) / (stream.maxStreamData || 262144)) * 100)
                );

                return (
                  <div
                    key={stream.streamId}
                    className="p-2.5 rounded-lg border border-border/70 bg-slate-950/40 hover:bg-slate-950/70 transition-all flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        {getStreamIcon(stream.label)}
                        <span className="font-semibold text-xs text-slate-200">
                          {stream.label}
                        </span>
                        <Badge variant="outline" className={`font-mono text-[9px] ${color.badge}`}>
                          Stream #{stream.streamId} ({stream.direction === "client_bidi" ? "Client Bidi" : stream.direction})
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`font-mono text-[9px] ${
                            stream.state === "open"
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                              : stream.state === "closed"
                              ? "bg-slate-500/15 text-slate-400 border-slate-700"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {stream.state.toUpperCase()} {stream.fin ? "(FIN)" : ""}
                        </Badge>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          Priority: {stream.priority}
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar & Byte Stats */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                        <span>
                          Tx: {(stream.bytesSent / 1024).toFixed(1)} KB &bull; Rx: {(stream.bytesReceived / 1024).toFixed(1)} KB
                        </span>
                        <span>{progressPct}% delivered</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 rounded-full ${color.bar}`}
                          style={{ width: `${Math.max(4, progressPct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Head of Line Blocking Comparison Lab */
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-amber-200">
                <AlertTriangle className="h-4 w-4" />
                Head-of-Line (HoL) Blocking: QUIC vs TCP+TLS
              </div>
              <p className="text-amber-300/90 text-[11px] leading-relaxed">
                In TCP (HTTP/2), a single lost packet stops the kernel from delivering ANY subsequent bytes to the application across all streams. In QUIC (HTTP/3), packets belong to independent stream queues—unaffected streams continue rendering instantly!
              </p>
            </div>

            {/* Interactive Stream Selector for Simulated Drop */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-muted-foreground">Simulate packet drop on:</span>
              {streams.map((s) => (
                <button
                  key={s.streamId}
                  onClick={() => setSimulatedLossStreamId(s.streamId)}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-all ${
                    simulatedLossStreamId === s.streamId
                      ? "bg-rose-500/25 text-rose-300 border border-rose-500/50 shadow-sm"
                      : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Stream #{s.streamId} ({s.label.split(" ")[1] || s.label})
                </button>
              ))}
            </div>

            {/* Side by Side Comparison Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* QUIC Column */}
              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-950/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    HTTP/3 over QUIC
                  </span>
                  <Badge variant="outline" className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[9px] font-mono">
                    NO HoL BLOCKING
                  </Badge>
                </div>

                <div className="space-y-2">
                  {streams.map((stream) => {
                    const isDropped = stream.streamId === simulatedLossStreamId;
                    return (
                      <div
                        key={stream.streamId}
                        className={`p-2 rounded-md border text-xs flex items-center justify-between ${
                          isDropped
                            ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
                            : "bg-emerald-500/10 border-emerald-500/20 text-emerald-200"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[11px]">#{stream.streamId}</span>
                          <span className="text-[11px] truncate max-w-[140px]">{stream.label}</span>
                        </div>
                        {isDropped ? (
                          <Badge variant="outline" className="bg-rose-500/20 text-rose-300 border-rose-500/40 text-[9px] font-mono">
                            Paused (Retransmitting)
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-[9px] font-mono">
                            ✓ Flowing Active
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="text-[11px] text-emerald-400/90 font-mono">
                  Result: Only Stream #{simulatedLossStreamId} experiences delay. All other streams render smoothly without waiting!
                </div>
              </div>

              {/* TCP Column */}
              <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-950/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-rose-300 flex items-center gap-1.5">
                    <Ban className="h-4 w-4 text-rose-400" />
                    HTTP/2 over TCP
                  </span>
                  <Badge variant="outline" className="bg-rose-500/20 text-rose-300 border-rose-500/30 text-[9px] font-mono">
                    HoL BLOCKED
                  </Badge>
                </div>

                <div className="space-y-2">
                  {streams.map((stream) => {
                    const isDropped = stream.streamId === simulatedLossStreamId;
                    return (
                      <div
                        key={stream.streamId}
                        className="p-2 rounded-md border text-xs flex items-center justify-between bg-rose-500/10 border-rose-500/30 text-rose-300"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[11px]">#{stream.streamId}</span>
                          <span className="text-[11px] truncate max-w-[140px]">{stream.label}</span>
                        </div>
                        <Badge variant="outline" className="bg-rose-500/25 text-rose-200 border-rose-500/40 text-[9px] font-mono">
                          {isDropped ? "Packet Lost" : "Blocked by Kernel Queue"}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
                <div className="text-[11px] text-rose-300/90 font-mono">
                  Result: ALL streams stalled until TCP sequence gap for Stream #{simulatedLossStreamId} is retransmitted!
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
