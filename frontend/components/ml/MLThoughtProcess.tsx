"use client";

import React from "react";
import { BrainCircuit, CheckCircle2, Layers, ShieldAlert } from "lucide-react";
import type { PredictionResponse } from "@/types/api";

interface MLThoughtProcessProps {
  prediction: PredictionResponse | null;
}

export function MLThoughtProcess({ prediction }: MLThoughtProcessProps) {
  if (!prediction?.inference_trace) {
    return (
      <div className="neuro-panel p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-mono uppercase text-cyan-400">
          <BrainCircuit className="h-4 w-4" />
          <span>ML Inference Trace (Decision Process)</span>
        </div>
        <p className="text-xs text-neuro-muted">
          Run a prediction to inspect the model&apos;s step-by-step reasoning:
          signal conditioning, facial channel activation shares, and full class
          probability distribution.
        </p>
      </div>
    );
  }

  const trace = prediction.inference_trace;

  return (
    <div className="neuro-panel-elevated p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <BrainCircuit className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-neuro-white">
            ML Inference Trace — How &ldquo;{prediction.predicted_word}&rdquo; Was
            Decided
          </h3>
        </div>
        <span className="rounded bg-cyan-400/10 px-2.5 py-0.5 text-[11px] font-mono text-cyan-400">
          {prediction.algorithm.replace("_", " ").toUpperCase()} ·{" "}
          {trace.confidence_tier} Confidence (Margin +
          {(trace.decision_margin * 100).toFixed(1)}%)
        </span>
      </div>

      {/* Step-by-Step Reasoning Chain */}
      <div className="grid gap-2.5 sm:grid-cols-4">
        <div className="rounded-lg border border-white/10 bg-navy-950 p-3">
          <span className="text-[10px] font-mono text-cyan-400">
            1. CONDITIONING
          </span>
          <p className="mt-1 text-[11px] text-neuro-white">
            {trace.preprocessing_steps.length} DSP stages applied
          </p>
          <p className="mt-0.5 truncate text-[10px] font-mono text-neuro-muted">
            {trace.preprocessing_steps.join(", ")}
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-navy-950 p-3">
          <span className="text-[10px] font-mono text-cyan-400">
            2. LEAD MUSCLE
          </span>
          <p className="mt-1 text-[11px] text-neuro-white">
            {trace.channel_contributions[0]?.channel ?? "—"}
          </p>
          <p className="mt-0.5 text-[10px] font-mono text-neuro-muted">
            {trace.channel_contributions[0]
              ? `${(trace.channel_contributions[0].activation_share * 100).toFixed(0)}% RMS share`
              : "—"}
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-navy-950 p-3">
          <span className="text-[10px] font-mono text-cyan-400">
            3. TOP SCORE
          </span>
          <p className="mt-1 text-[11px] text-neuro-white">
            {prediction.predicted_word} (
            {(prediction.confidence * 100).toFixed(1)}%)
          </p>
          <p className="mt-0.5 text-[10px] font-mono text-neuro-muted">
            Quality: {prediction.signal_quality.label}
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-navy-950 p-3">
          <span className="text-[10px] font-mono text-cyan-400">
            4. CONFIDENCE GATE
          </span>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-neuro-white">
            {trace.confidence_tier === "Low" ? (
              <>
                <ShieldAlert className="h-3.5 w-3.5 text-neuro-orange" />
                <span>Review Suggested</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                <span>Ready for Confirm</span>
              </>
            )}
          </p>
          <p className="mt-0.5 text-[10px] font-mono text-neuro-muted">
            User confirmation required
          </p>
        </div>
      </div>

      {/* Decision Summary */}
      <div className="rounded-lg border border-electric-500/25 bg-navy-950/90 p-3.5 text-xs leading-relaxed text-neuro-white">
        <span className="mr-2 font-mono text-[11px] text-electric-500">
          REASONING:
        </span>
        {trace.decision_summary}
      </div>

      {/* Channel Activation & Class Probability Distribution */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-neuro-muted">
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            <span>Facial Channel Activation Share</span>
          </div>
          {trace.channel_contributions.map((ch) => (
            <div key={ch.channel} className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-neuro-white">{ch.channel}</span>
                <span className="text-cyan-400">
                  {(ch.activation_share * 100).toFixed(1)}% (RMS{" "}
                  {ch.rms.toFixed(2)})
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-950">
                <div
                  className="h-full bg-electric-500 transition-all"
                  style={{ width: `${ch.activation_share * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-mono uppercase text-neuro-muted">
            Class Probability Distribution
          </div>
          {trace.class_probabilities.map((cp, idx) => (
            <div key={cp.word} className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono">
                <span
                  className={
                    idx === 0
                      ? "font-semibold text-cyan-400"
                      : "text-neuro-muted"
                  }
                >
                  {cp.word}
                </span>
                <span className="text-neuro-white">
                  {(cp.probability * 100).toFixed(1)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-950">
                <div
                  className={`h-full transition-all ${
                    idx === 0 ? "bg-cyan-400" : "bg-navy-700"
                  }`}
                  style={{ width: `${cp.probability * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
