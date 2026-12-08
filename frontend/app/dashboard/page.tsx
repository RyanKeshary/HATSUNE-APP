"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Cpu,
  MessageSquare,
  Play,
  Sliders,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { MLThoughtProcess } from "@/components/ml/MLThoughtProcess";
import {
  LazyFaceModel,
  LazySignalWaveform3D,
} from "@/components/three/LazyScenes";
import {
  MUSCLE_REGIONS,
  type MuscleRegionId,
} from "@/components/three/muscleData";
import { hatsuneApi } from "@/lib/api";
import { useAppStore } from "@/stores/appStore";
import type { PredictionResponse, SimulationResponse } from "@/types/api";

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const { signalSource, reducedMotion, performanceMode } = useAppStore();
  const [selectedMuscle, setSelectedMuscle] =
    useState<MuscleRegionId>("orbicularis_oris");
  const [simWord, setSimWord] = useState("HELLO");
  const [simData, setSimData] = useState<SimulationResponse | null>(null);
  const [latestPred, setLatestPred] = useState<PredictionResponse | null>(null);
  const [predError, setPredError] = useState<string | null>(null);

  const { data: health } = useQuery({
    queryKey: ["backend-health"],
    queryFn: hatsuneApi.getHealth,
  });
  const { data: modelStatus } = useQuery({
    queryKey: ["model-status"],
    queryFn: hatsuneApi.getModelStatus,
  });
  const { data: calibrationStatus } = useQuery({
    queryKey: ["calibration-status"],
    queryFn: hatsuneApi.getCalibrationStatus,
  });
  const { data: history } = useQuery({
    queryKey: ["history-recent"],
    queryFn: () => hatsuneApi.getHistory(8),
  });
  const { data: vocab } = useQuery({
    queryKey: ["vocabulary"],
    queryFn: hatsuneApi.getVocabulary,
  });

  const simulateMutation = useMutation({
    mutationFn: async (word: string) => {
      setPredError(null);
      const sim = await hatsuneApi.generateSimulation({
        word,
        duration_sec: 1.0,
        amplitude: 1.1,
        noise_level: 0.08,
      });
      setSimData(sim);
      if (modelStatus?.has_active_model) {
        try {
          const pred = await hatsuneApi.predict({
            samples: sim.samples,
            sample_rate: sim.sample_rate,
            source_type: "synthetic_emg",
            is_simulated: true,
          });
          setLatestPred(pred);
          queryClient.invalidateQueries({ queryKey: ["history-recent"] });
        } catch (err) {
          setPredError(err instanceof Error ? err.message : "Prediction failed");
        }
      }
      return sim;
    },
    onError: (err) => {
      setPredError(
        err instanceof Error ? err.message : "Simulation failed"
      );
    },
  });

  const activeMuscleMeta =
    MUSCLE_REGIONS.find((m) => m.id === selectedMuscle) ?? MUSCLE_REGIONS[0];

  const channelActivity = useMemo(() => {
    if (!simData?.features?.per_channel) {
      return {
        masseter: 0.12,
        orbicularis_oris: 0.15,
        zygomaticus: 0.1,
        temporalis: 0.08,
      };
    }
    const ch = simData.features.per_channel;
    return {
      masseter: Math.min(1, (ch.masseter?.rms ?? 0) * 1.8),
      orbicularis_oris: Math.min(1, (ch.orbicularis_oris?.rms ?? 0) * 1.8),
      zygomaticus: Math.min(1, (ch.zygomaticus?.rms ?? 0) * 1.8),
      temporalis: Math.min(1, (ch.temporalis?.rms ?? 0) * 1.8),
    };
  }, [simData]);

  const activeChannelIdx = Math.max(
    0,
    (simData?.channel_names ?? [
      "masseter",
      "orbicularis_oris",
      "zygomaticus",
      "temporalis",
    ]).indexOf(activeMuscleMeta.channelKey)
  );
  const activeWaveformSamples = simData?.samples?.[activeChannelIdx] ?? [];
  const selectedChFeatures =
    simData?.features?.per_channel?.[activeMuscleMeta.channelKey];

  const lastPrediction = latestPred
    ? {
        word: latestPred.predicted_word,
        confidence: latestPred.confidence,
        alternatives: latestPred.alternatives,
        status: "pending",
      }
    : history?.predictions?.[0]
      ? {
          word: history.predictions[0].predicted_word,
          confidence: history.predictions[0].confidence,
          alternatives: history.predictions[0].alternatives,
          status: history.predictions[0].status,
        }
      : null;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Operational Console"
        title="Main Dashboard"
        description="System telemetry, interactive 3D facial sEMG map, live signal preview, and ML classification."
        badge={
          signalSource === "synthetic_emg"
            ? "Input: Synthetic sEMG (Simulated)"
            : signalSource
        }
      />

      {/* A. Sleek Unified System Telemetry Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-navy-900/80 px-5 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <span className="font-mono text-[10px] text-neuro-muted block">SOURCE</span>
            <span className="font-semibold text-cyan-400">
              {signalSource === "synthetic_emg" ? "Synthetic sEMG" : signalSource}
            </span>
          </div>
          <div>
            <span className="font-mono text-[10px] text-neuro-muted block">LINK</span>
            <span className="font-semibold text-neuro-white">
              {health?.database_connected ? "API & DB Ready" : "Offline"}
            </span>
          </div>
          <div>
            <span className="font-mono text-[10px] text-neuro-muted block">ML MODEL</span>
            <span className="font-semibold text-neuro-white">
              {modelStatus?.has_active_model
                ? `${modelStatus.active_model?.algorithm.toUpperCase()} Ready`
                : "Untrained"}
            </span>
          </div>
          <div>
            <span className="font-mono text-[10px] text-neuro-muted block">LAST CALIBRATION</span>
            <span className="font-semibold text-neuro-white">
              {calibrationStatus?.last_calibration_date
                ? new Date(
                    calibrationStatus.last_calibration_date
                  ).toLocaleDateString()
                : "None"}
            </span>
          </div>
        </div>
        <span className="rounded-md border border-white/10 bg-navy-950 px-2.5 py-1 font-mono text-[11px] text-neuro-muted">
          Mode: Simulated Silent Speech
        </span>
      </div>

      {/* Main Grid: B. 3D Visualisation + Side Panel & F. Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 neuro-panel-elevated p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-neuro-white">
              Interactive 3D Facial Muscle Visualisation
            </h2>
            <div className="flex items-center gap-2">
              <select
                value={simWord}
                onChange={(e) => setSimWord(e.target.value)}
                aria-label="Target simulation word"
                className="rounded-md border border-white/15 bg-navy-900 px-2.5 py-1.5 text-xs font-mono text-neuro-white"
              >
                {(vocab?.items ?? []).map((item) => (
                  <option key={item.id} value={item.word}>
                    {item.word}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => simulateMutation.mutate(simWord)}
                disabled={simulateMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-3 py-1.5 text-xs font-semibold text-navy-950 transition hover:bg-cyan-500 disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                <span>
                  {simulateMutation.isPending
                    ? "Simulating..."
                    : "Run Simulation"}
                </span>
              </button>
            </div>
          </div>

          <LazyFaceModel
            selectedMuscle={selectedMuscle}
            onSelectMuscle={setSelectedMuscle}
            channelActivity={channelActivity}
            reducedMotion={reducedMotion}
            lowPower={performanceMode === "low_power"}
          />
        </div>

        {/* Selected Muscle Side Panel + ML Prediction + Quick Actions */}
        <div className="lg:col-span-5 space-y-6">
          <div className="neuro-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-cyan-400">
                Selected Muscle Region
              </span>
              <span className="rounded bg-navy-800 px-2 py-0.5 text-[11px] font-mono text-neuro-muted">
                {activeMuscleMeta.channelKey}
              </span>
            </div>
            <h3 className="text-base font-semibold text-neuro-white">
              {activeMuscleMeta.label}
            </h3>
            <p className="text-xs text-neuro-muted">{activeMuscleMeta.role}</p>
            <p className="text-[11px] font-mono text-neuro-muted">
              Placement: {activeMuscleMeta.electrodePlacement}
            </p>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="rounded bg-navy-900 p-2.5">
                <span className="text-[10px] font-mono text-neuro-muted">
                  RMS
                </span>
                <p className="text-sm font-mono text-cyan-400">
                  {selectedChFeatures ? selectedChFeatures.rms.toFixed(3) : "—"}
                </p>
              </div>
              <div className="rounded bg-navy-900 p-2.5">
                <span className="text-[10px] font-mono text-neuro-muted">
                  MAV
                </span>
                <p className="text-sm font-mono text-neuro-white">
                  {selectedChFeatures ? selectedChFeatures.mav.toFixed(3) : "—"}
                </p>
              </div>
              <div className="rounded bg-navy-900 p-2.5">
                <span className="text-[10px] font-mono text-neuro-muted">
                  ZC
                </span>
                <p className="text-sm font-mono text-neuro-white">
                  {selectedChFeatures
                    ? selectedChFeatures.zero_crossings.toFixed(0)
                    : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* D. ML Prediction */}
          <div className="neuro-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-cyan-400">
                Latest ML Prediction
              </span>
              {lastPrediction && (
                <span className="rounded bg-navy-800 px-2 py-0.5 text-[11px] font-mono text-neuro-muted">
                  {lastPrediction.status.toUpperCase()}
                </span>
              )}
            </div>

            {predError && (
              <p className="text-xs text-neuro-orange">{predError}</p>
            )}

            {!modelStatus?.has_active_model ? (
              <div className="space-y-2">
                <p className="text-xs text-neuro-muted">
                  No trained model is active yet. Train Random Forest or SVM in
                  Model Training to enable live predictions.
                </p>
                <Link
                  href="/training"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-400 hover:underline"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  <span>Go to Model Training →</span>
                </Link>
              </div>
            ) : lastPrediction ? (
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-semibold tracking-wide text-neuro-white">
                    {lastPrediction.word}
                  </span>
                  <span className="text-sm font-mono text-cyan-400">
                    {(lastPrediction.confidence * 100).toFixed(1)}% confidence
                  </span>
                </div>
                {lastPrediction.alternatives.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {lastPrediction.alternatives.map((alt) => (
                      <span
                        key={alt.word}
                        className="rounded border border-white/10 bg-navy-900 px-2 py-0.5 text-[11px] font-mono text-neuro-muted"
                      >
                        {alt.word}: {(alt.confidence * 100).toFixed(0)}%
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-neuro-muted">
                Click &ldquo;Run Simulation&rdquo; to generate a synthetic signal
                and classify it with the active model.
              </p>
            )}
          </div>

          {/* F. Quick Actions */}
          <div className="neuro-panel p-5 space-y-3">
            <span className="text-xs font-mono uppercase text-neuro-muted">
              Quick Actions
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/communication"
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-navy-900 p-3 text-xs font-medium text-neuro-white hover:border-cyan-400/40"
              >
                <MessageSquare className="h-4 w-4 text-cyan-400" />
                <span>Live Communication</span>
              </Link>
              <Link
                href="/signal-lab"
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-navy-900 p-3 text-xs font-medium text-neuro-white hover:border-cyan-400/40"
              >
                <Activity className="h-4 w-4 text-cyan-400" />
                <span>Open Signal Lab</span>
              </Link>
              <Link
                href="/calibration"
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-navy-900 p-3 text-xs font-medium text-neuro-white hover:border-cyan-400/40"
              >
                <Sliders className="h-4 w-4 text-electric-500" />
                <span>Start Calibration</span>
              </Link>
              <Link
                href="/training"
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-navy-900 p-3 text-xs font-medium text-neuro-white hover:border-cyan-400/40"
              >
                <Sparkles className="h-4 w-4 text-electric-500" />
                <span>Train ML Models</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* C. Signal Preview + E. Communication Activity */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 neuro-panel p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-neuro-white">
              Signal Preview ({activeMuscleMeta.label})
            </h2>
            {simData && (
              <div className="flex items-center gap-3 text-xs font-mono text-neuro-muted">
                <span>
                  RMS:{" "}
                  <strong className="text-cyan-400">
                    {simData.features.summary.rms.toFixed(3)}
                  </strong>
                </span>
                <span>
                  MAV:{" "}
                  <strong className="text-neuro-white">
                    {simData.features.summary.mav.toFixed(3)}
                  </strong>
                </span>
                <span>
                  Quality:{" "}
                  <strong className="text-cyan-400">
                    {simData.features.quality.label} (
                    {(simData.features.quality.quality_score * 100).toFixed(0)}%)
                  </strong>
                </span>
              </div>
            )}
          </div>
          <LazySignalWaveform3D
            samples={activeWaveformSamples}
            channelName={activeMuscleMeta.channelKey}
            isSimulated
            reducedMotion={reducedMotion}
          />
        </div>

        <div className="lg:col-span-5 neuro-panel p-5 space-y-3">
          <h2 className="text-sm font-semibold text-neuro-white">
            Recent Communication Activity
          </h2>
          {!history?.predictions?.length && !history?.sessions?.length ? (
            <p className="py-8 text-center text-xs text-neuro-muted">
              No predictions or communication sessions recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {history.predictions.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-md border border-white/5 bg-navy-900/70 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-neuro-white">
                      {p.predicted_word}
                    </span>
                    <span className="ml-2 font-mono text-[11px] text-neuro-muted">
                      {(p.confidence * 100).toFixed(0)}% ·{" "}
                      {p.is_simulated ? "SIM" : "REAL"}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] uppercase text-cyan-400">
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ML Inference Trace */}
      <div className="mt-6">
        <MLThoughtProcess prediction={latestPred} />
      </div>
    </AppShell>
  );
}
