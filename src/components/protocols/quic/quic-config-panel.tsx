"use client";

import React from "react";
import {
  Settings2,
  Sparkles,
  RotateCcw,
  Sliders,
  CheckCircle2,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, Button } from "@/components/ui";
import type {
  QuicConfig,
  QuicScenarioId,
  QuicVersion,
  QuicCongestionAlgorithm,
} from "@/features/protocols/quic/quic.types";
import {
  QUIC_SCENARIOS,
} from "@/features/protocols/quic/quic.defaults";

interface QuicConfigPanelProps {
  config: QuicConfig;
  onUpdateConfig: (updates: Partial<QuicConfig>) => void;
  onSelectScenario: (scenarioId: QuicScenarioId) => void;
  onResetDefaults: () => void;
}

export function QuicConfigPanel({
  config,
  onUpdateConfig,
  onSelectScenario,
  onResetDefaults,
}: QuicConfigPanelProps) {
  const scenarioList = Object.values(QUIC_SCENARIOS);

  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="py-3 px-4 border-b border-border/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Settings2 className="h-4 w-4" />
            </div>
            <CardTitle className="text-sm font-semibold text-foreground">
              QUIC Configuration & Scenarios
            </CardTitle>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onResetDefaults}
            className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Reset Defaults
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-5">
        {/* Scenario Presets Grid */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            Interactive Scenario Presets
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {scenarioList.map((scn) => {
              const isSelected = config.scenarioId === scn.id;
              return (
                <button
                  key={scn.id}
                  onClick={() => onSelectScenario(scn.id)}
                  className={`p-2.5 rounded-lg border text-left transition-all flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? "bg-cyan-500/15 border-cyan-500/50 shadow-sm shadow-cyan-950/40 ring-1 ring-cyan-500/30"
                      : "bg-slate-900/40 border-slate-800/80 hover:bg-slate-900/80 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-semibold text-xs text-slate-200 flex items-center gap-1.5">
                      <span>{scn.icon}</span>
                      {scn.name}
                    </span>
                    {isSelected && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400 flex-shrink-0" />
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                    {scn.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detailed Config Options */}
        <div className="pt-2 border-t border-border/60 space-y-4">
          <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <Sliders className="h-3.5 w-3.5 text-cyan-400" />
            Transport & Protocol Parameters (RFC 9000)
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* QUIC Version */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground">
                QUIC Version
              </label>
              <select
                value={config.version}
                onChange={(e) =>
                  onUpdateConfig({ version: e.target.value as QuicVersion })
                }
                className="w-full h-8 px-2.5 rounded-md bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="QUICv1">QUICv1 (RFC 9000 - 0x00000001)</option>
                <option value="QUICv2">QUICv2 (RFC 9369 - 0x6b3343cf)</option>
              </select>
            </div>

            {/* Congestion Algorithm */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground">
                Congestion Control Algorithm
              </label>
              <select
                value={config.congestionAlgorithm}
                onChange={(e) =>
                  onUpdateConfig({
                    congestionAlgorithm: e.target
                      .value as QuicCongestionAlgorithm,
                  })
                }
                className="w-full h-8 px-2.5 rounded-md bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="Cubic">CUBIC (RFC 8312 / Default)</option>
                <option value="BBR">BBR (Google BBR v2 / Model-based)</option>
                <option value="NewReno">NewReno (RFC 6582 / Classic AIMD)</option>
              </select>
            </div>

            {/* ALPN Protocol */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground">
                Application-Layer Protocol (ALPN)
              </label>
              <select
                value={config.alpnProtocol}
                onChange={(e) =>
                  onUpdateConfig({
                    alpnProtocol: e.target.value as QuicConfig["alpnProtocol"],
                  })
                }
                className="w-full h-8 px-2.5 rounded-md bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="h3">h3 (HTTP/3 RFC 9114)</option>
                <option value="h3-29">h3-29 (Draft 29 interoperability)</option>
                <option value="hq-interop">hq-interop (HTTP/0.9 over QUIC)</option>
              </select>
            </div>

            {/* 0-RTT PSK Resumption Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/70 bg-slate-950/40">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-200">0-RTT Resumption</span>
                <span className="text-[10px] text-muted-foreground">Pre-shared key early data</span>
              </div>
              <input
                type="checkbox"
                checked={config.zeroRttEnabled}
                onChange={(e) => onUpdateConfig({ zeroRttEnabled: e.target.checked })}
                className="h-4 w-4 rounded accent-cyan-500 cursor-pointer"
              />
            </div>

            {/* Connection Migration Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/70 bg-slate-950/40">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-200">Connection Migration</span>
                <span className="text-[10px] text-muted-foreground">Survive client IP changes</span>
              </div>
              <input
                type="checkbox"
                checked={config.connectionMigrationEnabled}
                onChange={(e) =>
                  onUpdateConfig({ connectionMigrationEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded accent-cyan-500 cursor-pointer"
              />
            </div>

            {/* Initial RTT Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>Initial RTT</span>
                <span className="font-mono text-cyan-400">{config.initialRttMs} ms</span>
              </div>
              <input
                type="range"
                min="10"
                max="300"
                step="5"
                value={config.initialRttMs}
                onChange={(e) =>
                  onUpdateConfig({ initialRttMs: Number(e.target.value) })
                }
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
