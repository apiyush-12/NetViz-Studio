"use client";

import React from "react";
import {
  HelpCircle,
  Code2,
  ShieldCheck,
  Terminal,
  Info,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, Badge } from "@/components/ui";
import type { QuicSimulationStepState } from "@/features/protocols/quic/quic.types";

interface QuicEventDetailsProps {
  currentStep: QuicSimulationStepState;
}

export function QuicEventDetails({ currentStep }: QuicEventDetailsProps) {
  const { eventExplanation, cliOutputs } = currentStep;

  return (
    <div className="space-y-4">
      {/* Educational Explanations Card */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="py-3 px-4 border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <HelpCircle className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-foreground">
                Step Analysis & Explanations
              </CardTitle>
              <div className="text-[11px] text-muted-foreground font-mono">
                {currentStep.title} &bull; Flight {currentStep.flight} ({currentStep.rttLabel})
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 space-y-4">
          {/* Beginner Explanation */}
          <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20 space-y-1.5">
            <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5" />
              What Happened Here (Beginner Summary)
            </div>
            <p className="text-xs text-cyan-200/90 leading-relaxed">
              {eventExplanation.beginner}
            </p>
          </div>

          {/* Advanced RFC Protocol Explanation */}
          <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1.5">
            <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Code2 className="h-3.5 w-3.5 text-purple-400" />
              RFC 9000 & RFC 9001 Protocol Internals
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-mono">
              {eventExplanation.advanced}
            </p>
          </div>

          {/* Security Note if present */}
          {eventExplanation.securityNote && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
              <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Security & Cryptography Note
              </div>
              <p className="text-xs text-emerald-200/90 leading-relaxed">
                {eventExplanation.securityNote}
              </p>
            </div>
          )}

          {/* Fields Changed Badges */}
          {eventExplanation.fieldsChanged && eventExplanation.fieldsChanged.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                State Transitions & Fields Modified:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {eventExplanation.fieldsChanged.map((field, idx) => (
                  <Badge
                    key={idx}
                    variant="outline"
                    className="font-mono text-[10px] bg-slate-900 text-cyan-300 border-slate-800"
                  >
                    ✓ {field}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Terminal / CLI Output Card */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="py-2.5 px-4 border-b border-border/60 bg-slate-950/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-slate-800 text-slate-400">
                <Terminal className="h-3.5 w-3.5" />
              </div>
              <CardTitle className="text-xs font-mono font-semibold text-slate-300">
                QUIC Terminal Log (quiche / curl --http3)
              </CardTitle>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-mono text-muted-foreground">LIVE TRACE</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-3 bg-slate-950 font-mono text-[11px] leading-relaxed max-h-[220px] overflow-y-auto space-y-1 text-slate-300">
          {cliOutputs.length > 0 ? (
            cliOutputs.map((line, idx) => {
              const level = line.level || line.type || "info";
              let textColor = "text-slate-300";
              if (level === "command") textColor = "text-cyan-400 font-semibold";
              if (level === "success") textColor = "text-emerald-400";
              if (level === "warning") textColor = "text-amber-400";
              if (level === "error") textColor = "text-rose-400";

              return (
                <div key={idx} className="flex gap-2 items-start">
                  <span className="text-slate-600 select-none">$</span>
                  <span className={`${textColor} break-all`}>{line.text}</span>
                </div>
              );
            })
          ) : (
            <div className="text-slate-500 italic">No console output recorded for this step.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
