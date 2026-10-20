"use client";

import React, { useRef, useEffect } from "react";
import {
  Zap,
  ArrowRight,
  ArrowLeft,
  Server,
  Laptop,
  Radio,
} from "lucide-react";
import { Badge } from "@/components/ui";
import type {
  QuicSimulationStepState,
  QuicPacketType,
  QuicConnectionPhase,
} from "@/features/protocols/quic/quic.types";

interface QuicConnectionDiagramProps {
  steps: QuicSimulationStepState[];
  currentStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
}

export function QuicConnectionDiagram({
  steps,
  currentStepIndex,
  onSelectStep,
}: QuicConnectionDiagramProps) {
  const currentStep = steps[currentStepIndex] || steps[0];
  const activeStepRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to active step smoothly
  useEffect(() => {
    if (activeStepRef.current && scrollContainerRef.current) {
      activeStepRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [currentStepIndex]);

  const getPacketTypeStyle = (type?: QuicPacketType) => {
    switch (type) {
      case "Initial":
        return {
          bg: "bg-blue-500/15",
          border: "border-blue-500/40",
          text: "text-blue-300",
          badgeBg: "bg-blue-500/20 text-blue-300 border-blue-500/30",
        };
      case "0-RTT":
        return {
          bg: "bg-amber-500/15",
          border: "border-amber-500/40",
          text: "text-amber-300",
          badgeBg: "bg-amber-500/20 text-amber-300 border-amber-500/30",
        };
      case "Handshake":
        return {
          bg: "bg-purple-500/15",
          border: "border-purple-500/40",
          text: "text-purple-300",
          badgeBg: "bg-purple-500/20 text-purple-300 border-purple-500/30",
        };
      case "1-RTT":
        return {
          bg: "bg-emerald-500/15",
          border: "border-emerald-500/40",
          text: "text-emerald-300",
          badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
        };
      case "Retry":
        return {
          bg: "bg-rose-500/15",
          border: "border-rose-500/40",
          text: "text-rose-300",
          badgeBg: "bg-rose-500/20 text-rose-300 border-rose-500/30",
        };
      default:
        return {
          bg: "bg-slate-500/15",
          border: "border-slate-500/40",
          text: "text-slate-300",
          badgeBg: "bg-slate-500/20 text-slate-300 border-slate-500/30",
        };
    }
  };

  const getPhaseBadge = (phase: QuicConnectionPhase) => {
    switch (phase) {
      case "initial":
        return <Badge variant="outline" className="bg-blue-500/15 text-blue-300 border-blue-500/30 text-[10px]">Initial Handshake</Badge>;
      case "zero_rtt":
        return <Badge variant="outline" className="bg-amber-500/15 text-amber-300 border-amber-500/30 text-[10px]">0-RTT Early Data</Badge>;
      case "handshake":
        return <Badge variant="outline" className="bg-purple-500/15 text-purple-300 border-purple-500/30 text-[10px]">Crypto Handshake</Badge>;
      case "established":
        return <Badge variant="outline" className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 text-[10px]">1-RTT Established</Badge>;
      case "closing":
      case "draining":
        return <Badge variant="outline" className="bg-rose-500/15 text-rose-300 border-rose-500/30 text-[10px]">Closing</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px]">Idle</Badge>;
    }
  };

  return (
    <div className="relative w-full rounded-xl border border-border bg-slate-950/95 overflow-hidden select-none flex flex-col shadow-inner">
      {/* Top Header & Legend */}
      <div className="p-3 border-b border-border/70 bg-slate-900/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Zap className="h-4 w-4" />
          </div>
          <div>
            <span className="font-bold text-slate-100 flex items-center gap-1.5">
              QUIC Handshake & Packet Flight Ladder
              <Badge variant="outline" className="font-mono text-[9px] text-cyan-400 border-cyan-500/30">
                {currentStep?.rttLabel || "1-RTT"}
              </Badge>
            </span>
            <span className="text-[11px] text-slate-400">
              Interactive flight timing, packet type classification, and frame flow (RFC 9000)
            </span>
          </div>
        </div>

        {/* Packet Legend */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-300">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            Initial
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            0-RTT
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/20 text-[10px] text-purple-300">
            <span className="h-2 w-2 rounded-full bg-purple-400" />
            Handshake
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            1-RTT
          </div>
        </div>
      </div>

      {/* Migration Notice Banner if path validation is in progress */}
      {currentStep?.migration?.isActive && (
        <div className="px-4 py-2 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent border-b border-amber-500/30 flex items-center justify-between text-xs text-amber-300">
          <div className="flex items-center gap-2">
            <Radio className="h-3.5 w-3.5 animate-pulse text-amber-400" />
            <span className="font-semibold">Connection Migration Active:</span>
            <span className="font-mono text-[11px] text-amber-200">
              {currentStep.migration.previousPath?.localIp}:{currentStep.migration.previousPath?.localPort} → {currentStep.migration.currentPath.localIp}:{currentStep.migration.currentPath.localPort}
            </span>
          </div>
          <Badge variant="outline" className="font-mono text-[9px] bg-amber-500/20 text-amber-200 border-amber-500/40">
            Status: {currentStep.migration.validationStatus.toUpperCase()}
          </Badge>
        </div>
      )}

      {/* Endpoint Pillars Header */}
      <div className="grid grid-cols-2 px-6 py-3 border-b border-border/50 bg-slate-900/40 text-xs">
        {/* Client Pillar */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 shadow-sm">
            <Laptop className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              QUIC Client
              {getPhaseBadge(currentStep?.clientState?.connectionPhase || "initial")}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {currentStep?.migration?.isActive ? currentStep.migration.currentPath.localIp : "192.168.1.42"}:54321 &bull; CID:{" "}
              <span className="text-cyan-400">{currentStep?.clientState?.connectionId?.slice(0, 8) || "c1a2b3c4"}…</span>
            </span>
          </div>
        </div>

        {/* Server Pillar */}
        <div className="flex items-center justify-end gap-3 text-right">
          <div className="flex flex-col items-end">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              {getPhaseBadge(currentStep?.serverState?.connectionPhase || "initial")}
              QUIC Server
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              104.26.10.78:443 (UDP) &bull; CID:{" "}
              <span className="text-emerald-400">{currentStep?.serverState?.connectionId?.slice(0, 8) || "s9b8c7d6"}…</span>
            </span>
          </div>
          <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shadow-sm">
            <Server className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Ladder Sequence Steps Body */}
      <div
        ref={scrollContainerRef}
        className="relative p-4 overflow-y-auto max-h-[460px] flex flex-col gap-2.5 bg-slate-950/60 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent"
      >
        {/* Background Vertical Guideline Pillars */}
        <div className="absolute inset-y-0 left-12 w-0.5 bg-slate-800/60 pointer-events-none" />
        <div className="absolute inset-y-0 right-12 w-0.5 bg-slate-800/60 pointer-events-none" />

        {steps.map((step, idx) => {
          const isActive = idx === currentStepIndex;
          const isClientToServer = step.from === "Client";
          const pkt = step.activePacket;
          const style = getPacketTypeStyle(pkt?.header.packetType);

          return (
            <div
              key={idx}
              ref={isActive ? activeStepRef : null}
              onClick={() => onSelectStep(idx)}
              className={`relative group cursor-pointer transition-all duration-200 rounded-lg p-2.5 border ${
                isActive
                  ? `${style.bg} ${style.border} shadow-lg shadow-cyan-950/40 ring-1 ring-cyan-500/40`
                  : "bg-slate-900/40 border-slate-800/60 hover:bg-slate-900/80 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                {/* Step Index & Flight info */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span
                    className={`h-6 w-6 rounded-full flex items-center justify-center font-mono text-[10px] font-bold ${
                      isActive
                        ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30"
                        : "bg-slate-800 text-slate-300 group-hover:bg-slate-700"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <Badge variant="outline" className="font-mono text-[9px] text-slate-400 border-slate-700">
                    Flight {step.flight} &bull; {step.rttLabel}
                  </Badge>
                </div>

                {/* Arrow Representation */}
                <div className="flex-1 flex items-center justify-center px-4">
                  {isClientToServer ? (
                    <div className="w-full flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                      <div className="flex-1 h-0.5 bg-gradient-to-r from-cyan-400 to-cyan-500 relative">
                        <ArrowRight className="h-3.5 w-3.5 text-cyan-400 absolute -right-1 -top-1.5" />
                      </div>
                      <div className="h-1.5 w-1.5 rounded-full bg-cyan-400/50" />
                    </div>
                  ) : (
                    <div className="w-full flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-400/50" />
                      <div className="flex-1 h-0.5 bg-gradient-to-l from-emerald-400 to-emerald-500 relative">
                        <ArrowLeft className="h-3.5 w-3.5 text-emerald-400 absolute -left-1 -top-1.5" />
                      </div>
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    </div>
                  )}
                </div>

                {/* Packet Type & Details */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {pkt && (
                    <Badge variant="outline" className={`font-mono text-[10px] font-semibold ${style.badgeBg}`}>
                      {pkt.header.packetType} [PN:{pkt.header.packetNumber}]
                    </Badge>
                  )}
                  <Badge
                    variant="outline"
                    className="font-mono text-[9px] text-slate-400 border-slate-800"
                  >
                    {pkt ? `${pkt.totalLength}B` : "Internal"}
                  </Badge>
                </div>
              </div>

              {/* Title, description & frame tags */}
              <div className="mt-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`font-semibold ${isActive ? "text-slate-100" : "text-slate-300"}`}>
                    {step.title}
                  </span>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    &bull; {step.description}
                  </span>
                </div>

                {/* Frames Breakdown Badges */}
                {pkt && pkt.frames.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {pkt.frames.slice(0, 3).map((f, fIdx) => (
                      <span
                        key={fIdx}
                        className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-slate-800 text-cyan-300 border border-slate-700"
                      >
                        {f.type}
                        {f.streamId !== undefined ? `#${f.streamId}` : ""}
                      </span>
                    ))}
                    {pkt.frames.length > 3 && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-slate-800/80 text-slate-400">
                        +{pkt.frames.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
