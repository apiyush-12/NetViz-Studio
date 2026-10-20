"use client";

import React, { useState } from "react";
import {
  Layers,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, Badge } from "@/components/ui";
import type { QuicPacketData } from "@/features/protocols/quic/quic.types";

interface QuicFrameInspectorProps {
  packet?: QuicPacketData;
}

export function QuicFrameInspector({ packet }: QuicFrameInspectorProps) {
  const [activeTab, setActiveTab] = useState<string>("frames");
  const [expandedFrames, setExpandedFrames] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
  });

  const toggleFrame = (idx: number) => {
    setExpandedFrames((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  if (!packet) {
    return (
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="py-3 px-4 border-b border-border/60">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-400" />
            QUIC Packet & Frame Inspector
          </CardTitle>
        </CardHeader>
        <CardContent className="p-8 text-center text-xs text-muted-foreground">
          No in-flight QUIC packet selected for this step. Scrub or step forward in the timeline to inspect live QUIC Long/Short headers and carried frames.
        </CardContent>
      </Card>
    );
  }

  const { header, frames, encryptionLevel, totalLength, isCoalesced } = packet;

  // Generate simulated hex dump
  const generateHexDump = () => {
    const lines: { offset: string; hex: string; ascii: string }[] = [];
    const dummyBytes = [
      0xc0, 0x00, 0x00, 0x00, 0x01, 0x08, 0xc1, 0xa2, 0xb3, 0xc4, 0xd5, 0xe6, 0xf7, 0xa8, 0x08, 0x59,
      0xb8, 0xc7, 0xd6, 0xe5, 0xf4, 0xa3, 0xb2, 0x00, 0x40, 0x75, 0x00, 0x01, 0x06, 0x00, 0x40, 0x50,
      0x01, 0x00, 0x00, 0x4c, 0x03, 0x03, 0x7b, 0x9a, 0x21, 0x4e, 0x82, 0x11, 0x3f, 0x00, 0x00, 0x02,
      0x13, 0x01, 0x01, 0x00, 0x00, 0x23, 0x00, 0x00, 0x00, 0x0b, 0x00, 0x09, 0x00, 0x00, 0x06, 0x73,
    ];

    for (let i = 0; i < Math.min(dummyBytes.length, 64); i += 16) {
      const slice = dummyBytes.slice(i, i + 16);
      const offset = (i).toString(16).padStart(4, "0");
      const hex = slice.map((b) => b.toString(16).padStart(2, "0")).join(" ");
      const ascii = slice.map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
      lines.push({ offset, hex: hex.padEnd(48, " "), ascii });
    }
    return lines;
  };

  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="py-3 px-4 border-b border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                QUIC {header.packetType} Packet Inspector
                <Badge
                  variant="default"
                  className={`text-[10px] font-mono ${
                    header.headerForm === "long"
                      ? "bg-purple-500/20 text-purple-300 border-purple-500/30"
                      : "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                  }`}
                >
                  {header.headerForm === "long" ? "Long Header (RFC 9000 §17.2)" : "Short Header (1-RTT §17.3)"}
                </Badge>
              </CardTitle>
              <div className="text-[11px] text-muted-foreground font-mono">
                Packet #{header.packetNumber} &bull; Total Length: {totalLength}B &bull; Level: {encryptionLevel.toUpperCase()}
              </div>
            </div>
          </div>

          {/* Tab selector */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-900/60 border border-slate-800 text-xs">
            <button
              onClick={() => setActiveTab("frames")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === "frames"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Frames ({frames.length})
            </button>
            <button
              onClick={() => setActiveTab("header")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === "header"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Header Fields
            </button>
            <button
              onClick={() => setActiveTab("hex")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === "hex"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Hex Wire
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* TAB 1: FRAMES BREAKDOWN */}
        {activeTab === "frames" && (
          <div className="space-y-3">
            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <span>Carried RFC 9000 Frames inside UDP datagram:</span>
              <span className="font-mono text-[10px]">
                {isCoalesced ? "⚡ Coalesced Datagram" : "Single Packet Datagram"}
              </span>
            </div>

            <div className="space-y-2">
              {frames.map((frame, idx) => {
                const isExpanded = !!expandedFrames[idx];
                return (
                  <div
                    key={idx}
                    className="border border-border/70 rounded-lg overflow-hidden bg-slate-950/40"
                  >
                    <div
                      onClick={() => toggleFrame(idx)}
                      className="p-2.5 bg-slate-900/40 hover:bg-slate-900/80 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                        <Badge
                          variant="outline"
                          className="font-mono text-[10px] bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
                        >
                          {frame.type}
                        </Badge>
                        <span className="text-xs font-semibold text-slate-200">
                          {frame.description}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
                        <span>Type 0x{frame.typeId.toString(16).padStart(2, "0")}</span>
                        <span>&bull; {frame.length}B</span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-3 border-t border-border/50 bg-slate-950/60 text-xs font-mono space-y-1.5 text-slate-300">
                        {frame.streamId !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Stream ID:</span>
                            <span className="text-cyan-400 font-bold">{frame.streamId}</span>
                          </div>
                        )}
                        {frame.offset !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Stream Offset:</span>
                            <span className="text-slate-200">{frame.offset} bytes</span>
                          </div>
                        )}
                        {frame.maxData !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Max Data Credit:</span>
                            <span className="text-emerald-400">{frame.maxData} bytes</span>
                          </div>
                        )}
                        {frame.pathData && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Path Entropy:</span>
                            <span className="text-amber-400">{frame.pathData}</span>
                          </div>
                        )}
                        {frame.connectionId && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Assigned CID:</span>
                            <span className="text-purple-400">{frame.connectionId}</span>
                          </div>
                        )}
                        {frame.cryptoOffset !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Crypto Buffer Offset:</span>
                            <span className="text-slate-200">{frame.cryptoOffset} bytes</span>
                          </div>
                        )}
                        {frame.cryptoData && (
                          <div className="pt-1">
                            <span className="text-muted-foreground text-[10px] block mb-0.5">TLS 1.3 Handshake Record Payload:</span>
                            <div className="p-1.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-purple-300 break-all">
                              {frame.cryptoData}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: PACKET HEADER DETAILS */}
        {activeTab === "header" && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
                <span className="text-muted-foreground text-[11px] block">Header Form</span>
                <span className="font-semibold text-slate-100 uppercase">{header.headerForm} Header</span>
                <span className="text-[10px] text-muted-foreground block">
                  {header.headerForm === "long" ? "First byte bit 7 = 1 (Long)" : "First byte bit 7 = 0 (Short)"}
                </span>
              </div>

              <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
                <span className="text-muted-foreground text-[11px] block">QUIC Version</span>
                <span className="font-mono text-cyan-400 font-semibold">{header.version || "N/A (Short Header)"}</span>
                <span className="text-[10px] text-muted-foreground block">RFC 9000 v1 = 0x00000001</span>
              </div>

              <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
                <span className="text-muted-foreground text-[11px] block">Destination Connection ID (DCID)</span>
                <span className="font-mono text-emerald-400 font-semibold text-[11px] break-all">{header.dcid}</span>
                <span className="text-[10px] text-muted-foreground block">{header.dcidLength} bytes</span>
              </div>

              <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
                <span className="text-muted-foreground text-[11px] block">Source Connection ID (SCID)</span>
                <span className="font-mono text-purple-400 font-semibold text-[11px] break-all">
                  {header.scid || "Omitted in 1-RTT Short Header"}
                </span>
                <span className="text-[10px] text-muted-foreground block">
                  {header.scidLength ? `${header.scidLength} bytes` : "N/A"}
                </span>
              </div>

              <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
                <span className="text-muted-foreground text-[11px] block">Packet Number (PN)</span>
                <span className="font-mono text-amber-400 font-semibold">{header.packetNumber}</span>
                <span className="text-[10px] text-muted-foreground block">Encoded in {header.packetNumberLength} bytes</span>
              </div>

              <div className="p-3 rounded-lg border border-border/70 bg-slate-950/40 space-y-1">
                <span className="text-muted-foreground text-[11px] block">Header Protection</span>
                <span className={`font-semibold ${header.isProtected ? "text-emerald-400" : "text-slate-400"}`}>
                  {header.isProtected ? "✓ Applied (AES-ECB sample)" : "None (Cleartext Initial)"}
                </span>
                <span className="text-[10px] text-muted-foreground block">RFC 9001 §5.4 Header Protection</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: HEX WIRE DUMP */}
        {activeTab === "hex" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Raw UDP Datagram Byte Stream:</span>
              <span className="font-mono text-[10px]">Total payload: {totalLength}B</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[10.5px] leading-relaxed overflow-x-auto text-slate-300">
              {generateHexDump().map((row, idx) => (
                <div key={idx} className="flex gap-4">
                  <span className="text-slate-500 select-none">{row.offset}</span>
                  <span className="text-cyan-400/90">{row.hex}</span>
                  <span className="text-slate-400 border-l border-slate-800 pl-4">{row.ascii}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
