"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Zap,
  ShieldCheck,
  RotateCcw,
  Layers,
  Activity,
  Settings2,
  HelpCircle,
} from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { SimulationControls } from "@/components/simulation/simulation-controls";
import { EventTimeline } from "@/components/simulation/event-timeline";
import { useSimulationStore } from "@/features/simulation/simulation-store";
import { QuicConnectionDiagram } from "./quic-connection-diagram";
import { QuicStreamMultiplexer } from "./quic-stream-multiplexer";
import { QuicFrameInspector } from "./quic-frame-inspector";
import { QuicCongestionView } from "./quic-congestion-view";
import { QuicEventDetails } from "./quic-event-details";
import { QuicConfigPanel } from "./quic-config-panel";
import type {
  QuicConfig,
  QuicScenarioId,
  QuicSimulationStepState,
  QuicPacketData,
} from "@/features/protocols/quic/quic.types";
import {
  defaultQuicConfig,
  QUIC_SCENARIOS,
} from "@/features/protocols/quic/quic.defaults";
import { simulateQuicTransaction } from "@/features/protocols/quic/quic.simulator";

export function QuicVisualizer() {
  const [config, setConfig] = useState<QuicConfig>(defaultQuicConfig);
  const [activeRightTab, setActiveRightTab] = useState<string>("inspector");

  const loadProtocol = useSimulationStore((s) => s.loadProtocol);
  const storeStep = useSimulationStore((s) => s.currentStep);
  const scrubTo = useSimulationStore((s) => s.scrubTo);

  // Sync simulation store when configuration changes
  useEffect(() => {
    loadProtocol("quic", config as unknown as Record<string, unknown>);
  }, [loadProtocol, config]);

  // Compute simulation outcome
  const outcome = useMemo(() => {
    return simulateQuicTransaction(config as unknown as Record<string, unknown>);
  }, [config]);

  const activeStepIndex =
    storeStep >= 0 && storeStep < outcome.steps.length ? storeStep : 0;
  const currentStepState: QuicSimulationStepState =
    outcome.steps[activeStepIndex] || outcome.steps[0];

  const activePacket: QuicPacketData | undefined = currentStepState?.activePacket;

  const handleUpdateConfig = (updates: Partial<QuicConfig>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
    scrubTo(0);
  };

  const handleResetDefaults = () => {
    setConfig(defaultQuicConfig);
    scrubTo(0);
  };

  const handleSelectScenario = (scenarioId: QuicScenarioId) => {
    let zeroRttEnabled = false;
    let showHolComparison = false;
    let congestionAlgorithm = config.congestionAlgorithm;

    if (scenarioId === "quic_0rtt_resumption") {
      zeroRttEnabled = true;
    } else if (scenarioId === "quic_hol_blocking_comparison") {
      showHolComparison = true;
    } else if (scenarioId === "quic_congestion_control") {
      congestionAlgorithm = "BBR";
    }

    setConfig((prev) => ({
      ...prev,
      scenarioId,
      zeroRttEnabled,
      showHolComparison,
      congestionAlgorithm,
    }));
    scrubTo(0);
  };

  return (
    <div className="flex flex-col gap-3 p-3 max-w-[1600px] mx-auto w-full">
      {/* Top Banner Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-sm">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-bold text-foreground">
                QUIC Protocol Studio ({config.version})
              </h1>
              <Badge
                variant="outline"
                className="bg-cyan-500/15 text-cyan-300 border-cyan-500/30 font-mono text-[10px]"
              >
                RFC 9000 & 9001
              </Badge>
              <Badge
                variant="outline"
                className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 font-mono text-[10px]"
              >
                ALPN: {config.alpnProtocol}
              </Badge>
              <Badge
                variant="outline"
                className="bg-purple-500/15 text-purple-300 border-purple-500/30 font-mono text-[10px]"
              >
                Congestion: {config.congestionAlgorithm}
              </Badge>
              {config.zeroRttEnabled && (
                <Badge
                  variant="outline"
                  className="bg-amber-500/15 text-amber-300 border-amber-500/30 font-mono text-[10px]"
                >
                  0-RTT Enabled
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Multiplexed transport protocol built on UDP with TLS 1.3 encryption, stream-level flow control, and connection migration.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={config.scenarioId}
            onChange={(e) => handleSelectScenario(e.target.value as QuicScenarioId)}
            className="h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 font-medium focus:outline-none focus:ring-1 focus:ring-cyan-500"
          >
            {Object.values(QUIC_SCENARIOS).map((scn) => (
              <option key={scn.id} value={scn.id}>
                {scn.icon} {scn.name}
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Reset
          </Button>
        </div>
      </div>

      {/* Metrics Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="p-2.5 rounded-xl border border-border/70 bg-card shadow-sm flex flex-col gap-1">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
            Connection Phase
          </span>
          <div className="text-sm font-bold font-mono text-cyan-400 capitalize">
            {currentStepState?.phase || "Established"}
          </div>
          <span className="text-[10px] text-muted-foreground">
            Flight #{currentStepState?.flight || 1} ({currentStepState?.rttLabel || "1-RTT"})
          </span>
        </div>

        <div className="p-2.5 rounded-xl border border-border/70 bg-card shadow-sm flex flex-col gap-1">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
            Active Streams
          </span>
          <div className="text-sm font-bold font-mono text-emerald-400">
            {currentStepState?.streams?.filter((s) => s.state === "open").length || 0} Open
          </div>
          <span className="text-[10px] text-muted-foreground">
            {currentStepState?.streams?.length || 0} Total Defined
          </span>
        </div>

        <div className="p-2.5 rounded-xl border border-border/70 bg-card shadow-sm flex flex-col gap-1">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
            Congestion Window
          </span>
          <div className="text-sm font-bold font-mono text-amber-400">
            {((currentStepState?.congestion?.cwnd || 14720) / 1024).toFixed(1)} KB
          </div>
          <span className="text-[10px] text-muted-foreground">
            Phase: {currentStepState?.congestion?.phase?.replace("_", " ") || "slow start"}
          </span>
        </div>

        <div className="p-2.5 rounded-xl border border-border/70 bg-card shadow-sm flex flex-col gap-1">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
            Network Migration
          </span>
          <div className="text-sm font-bold font-mono text-purple-400">
            {currentStepState?.migration?.isActive ? "Active (Validating)" : "Standard Path"}
          </div>
          <span className="text-[10px] text-muted-foreground">
            {currentStepState?.migration?.validationStatus === "validated" ? "Path Validated" : "Single 4-Tuple"}
          </span>
        </div>

        <div className="p-2.5 rounded-xl border border-border/70 bg-card shadow-sm flex flex-col gap-1 col-span-2 sm:col-span-1">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
            Handshake Status
          </span>
          <div className="text-sm font-bold font-mono text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            {outcome.isConnectionSuccess ? "100% Verified" : "In Progress"}
          </div>
          <span className="text-[10px] text-muted-foreground">
            Total Steps: {outcome.steps.length}
          </span>
        </div>
      </div>

      {/* Main 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[580px]">
        {/* Left Column (7 Columns): Handshake Sequence & Stream Multiplexer */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <QuicConnectionDiagram
            steps={outcome.steps}
            currentStepIndex={activeStepIndex}
            onSelectStep={(idx) => scrubTo(idx)}
          />

          <QuicStreamMultiplexer
            streams={currentStepState?.streams || []}
            initialMaxData={config.initialMaxData}
          />
        </div>

        {/* Right Column (5 Columns): Tabbed Panels */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Panel Tab Bar */}
          <div className="flex items-center justify-between p-1 rounded-xl bg-card border border-border">
            <div className="flex items-center gap-1 w-full">
              <button
                onClick={() => setActiveRightTab("inspector")}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                  activeRightTab === "inspector"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Frames
              </button>

              <button
                onClick={() => setActiveRightTab("details")}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                  activeRightTab === "details"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Explain
              </button>

              <button
                onClick={() => setActiveRightTab("congestion")}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                  activeRightTab === "congestion"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                Congestion
              </button>

              <button
                onClick={() => setActiveRightTab("config")}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                  activeRightTab === "config"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                }`}
              >
                <Settings2 className="h-3.5 w-3.5" />
                Config
              </button>
            </div>
          </div>

          {/* Active Tab Content */}
          <div className="flex-1">
            {activeRightTab === "inspector" && (
              <QuicFrameInspector packet={activePacket} />
            )}

            {activeRightTab === "details" && (
              <QuicEventDetails currentStep={currentStepState} />
            )}

            {activeRightTab === "congestion" && (
              <QuicCongestionView
                congestion={currentStepState?.congestion || outcome.finalCongestion}
              />
            )}

            {activeRightTab === "config" && (
              <QuicConfigPanel
                config={config}
                onUpdateConfig={handleUpdateConfig}
                onSelectScenario={handleSelectScenario}
                onResetDefaults={handleResetDefaults}
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Timeline & Controls */}
      <div className="flex flex-col gap-3 pt-2">
        <SimulationControls />
        <EventTimeline />
      </div>
    </div>
  );
}
