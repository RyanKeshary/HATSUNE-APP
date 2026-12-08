"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Cpu, Play } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { hatsuneApi } from "@/lib/api";
import type { TrainResponse } from "@/types/api";

export default function TrainingPage() {
  const queryClient = useQueryClient();
  const [samplesPerClass, setSamplesPerClass] = useState(24);
  const [noiseLevel, setNoiseLevel] = useState(0.08);
  const [seed, setSeed] = useState(42);
  const [includeCalibration, setIncludeCalibration] = useState(true);
  const [trainResult, setTrainResult] = useState<TrainResponse | null>(null);

  const { data: modelStatus } = useQuery({
    queryKey: ["model-status"],
    queryFn: hatsuneApi.getModelStatus,
  });
  const { data: metricsHistory } = useQuery({
    queryKey: ["model-metrics"],
    queryFn: hatsuneApi.getModelMetrics,
  });

  const trainMutation = useMutation({
    mutationFn: () =>
      hatsuneApi.trainModel({
        algorithms: ["random_forest", "svm"],
        samples_per_class: samplesPerClass,
        noise_level: noiseLevel,
        seed,
        include_calibration: includeCalibration,
      }),
    onSuccess: (res) => {
      setTrainResult(res);
      queryClient.invalidateQueries({ queryKey: ["model-status"] });
      queryClient.invalidateQueries({ queryKey: ["model-metrics"] });
    },
  });

  const activateMutation = useMutation({
    mutationFn: (id: number) => hatsuneApi.activateModel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["model-status"] });
    },
  });

  return (
    <AppShell>
      <PageHeader
        eyebrow="Machine Learning Pipeline"
        title="Model Training & Evaluation"
        description="Train and compare Random Forest and Support Vector Machine classifiers using stratified splits and Joblib persistence."
        badge="Synthetic Dataset Evaluation"
      />

      <div className="mb-6 flex items-start gap-3 rounded-lg border border-neuro-orange/35 bg-neuro-orange/10 p-4 text-xs text-neuro-orange">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          All metrics below are computed on synthetic sEMG datasets (plus any
          simulated calibration samples). Synthetic accuracy must not be
          presented as proof of real-world biological EMG performance.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Training Configuration */}
        <div className="lg:col-span-4 neuro-panel p-5 space-y-4">
          <h2 className="text-sm font-semibold text-neuro-white">
            Training Configuration
          </h2>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-neuro-muted">Samples per Class</span>
              <span className="font-mono text-cyan-400">{samplesPerClass}</span>
            </div>
            <input
              type="range"
              min={10}
              max={60}
              step={2}
              value={samplesPerClass}
              onChange={(e) => setSamplesPerClass(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-neuro-muted">Dataset Noise</span>
              <span className="font-mono text-cyan-400">
                {noiseLevel.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.02}
              max={0.3}
              step={0.01}
              value={noiseLevel}
              onChange={(e) => setNoiseLevel(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <label className="block text-xs text-neuro-muted">
              Deterministic Seed
            </label>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-white/15 bg-navy-900 px-3 py-1.5 text-xs font-mono text-neuro-white"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-neuro-white">
            <input
              type="checkbox"
              checked={includeCalibration}
              onChange={(e) => setIncludeCalibration(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Include saved calibration samples</span>
          </label>

          <button
            type="button"
            onClick={() => trainMutation.mutate()}
            disabled={trainMutation.isPending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-navy-950 hover:bg-cyan-500 disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" />
            <span>
              {trainMutation.isPending
                ? "Training RF & SVM..."
                : "Train & Evaluate Models"}
            </span>
          </button>

          {trainMutation.isError && (
            <p className="text-xs text-neuro-orange">
              {trainMutation.error instanceof Error
                ? trainMutation.error.message
                : "Training failed."}
            </p>
          )}

          {/* Active Model Status */}
          <div className="border-t border-white/10 pt-4 space-y-2">
            <span className="text-xs font-mono uppercase text-neuro-muted">
              Active Model
            </span>
            {modelStatus?.active_model ? (
              <div className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 p-3 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-cyan-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{modelStatus.active_model.name}</span>
                </div>
                <p className="font-mono text-[11px] text-neuro-muted">
                  Algorithm: {modelStatus.active_model.algorithm.toUpperCase()}
                </p>
                <p className="font-mono text-[11px] text-neuro-muted">
                  Classes: {modelStatus.active_model.classes.join(", ")}
                </p>
              </div>
            ) : (
              <p className="text-xs text-neuro-muted">No active model yet.</p>
            )}
          </div>
        </div>

        {/* Evaluation Results & Model Comparison */}
        <div className="lg:col-span-8 space-y-6">
          {trainResult ? (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                {trainResult.models.map((m) => (
                  <div key={m.model_id} className="neuro-panel-elevated p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-mono uppercase text-cyan-400">
                          {m.algorithm.replace("_", " ")}
                        </span>
                        <h3 className="text-sm font-semibold text-neuro-white">
                          {m.model_name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => activateMutation.mutate(m.model_id)}
                        disabled={activateMutation.isPending}
                        className="rounded border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-mono text-cyan-400 hover:bg-cyan-400/20 disabled:opacity-50"
                      >
                        {modelStatus?.active_model?.id === m.model_id
                          ? "Active"
                          : "Activate"}
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center">
                      {[
                        { label: "Acc", val: m.metrics.accuracy },
                        { label: "Prec", val: m.metrics.precision },
                        { label: "Rec", val: m.metrics.recall },
                        { label: "F1", val: m.metrics.f1_score },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded bg-navy-900 p-2"
                        >
                          <span className="block text-[10px] font-mono text-neuro-muted">
                            {stat.label}
                          </span>
                          <span className="text-sm font-mono font-semibold text-neuro-white">
                            {(stat.val * 100).toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Confusion Matrix */}
                    <div>
                      <p className="mb-1.5 text-[11px] font-mono text-neuro-muted">
                        Confusion Matrix (Test Split:{" "}
                        {trainResult.dataset.test_samples} samples)
                      </p>
                      <div className="overflow-x-auto">
                        <table className="w-full text-center text-[11px] font-mono">
                          <thead>
                            <tr>
                              <th className="p-1 text-left text-neuro-muted">
                                True \ Pred
                              </th>
                              {m.metrics.labels.map((lbl) => (
                                <th key={lbl} className="p-1 text-cyan-400">
                                  {lbl.slice(0, 4)}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {m.metrics.confusion_matrix.map((row, rIdx) => (
                              <tr key={m.metrics.labels[rIdx]}>
                                <td className="p-1 text-left text-neuro-muted">
                                  {m.metrics.labels[rIdx]}
                                </td>
                                {row.map((val, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`p-1 rounded ${
                                      rIdx === cIdx && val > 0
                                        ? "bg-cyan-400/20 text-cyan-400 font-semibold"
                                        : val > 0
                                          ? "bg-neuro-orange/20 text-neuro-orange"
                                          : "text-neuro-muted/60"
                                    }`}
                                  >
                                    {val}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="neuro-panel p-8 text-center space-y-2">
              <Cpu className="mx-auto h-7 w-7 text-cyan-400" />
              <p className="text-sm font-medium text-neuro-white">
                Ready to Train Classification Models
              </p>
              <p className="text-xs text-neuro-muted">
                Click &ldquo;Train &amp; Evaluate Models&rdquo; to build
                stratified Random Forest and SVM pipelines and persist them via
                Joblib.
              </p>
            </div>
          )}

          {/* Training History Table */}
          {metricsHistory && metricsHistory.sessions.length > 0 && (
            <div className="neuro-panel p-5 space-y-3">
              <h2 className="text-sm font-semibold text-neuro-white">
                Recent Training Runs (Synthetic Data)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="border-b border-white/10 text-neuro-muted">
                    <tr>
                      <th className="py-2">Algorithm</th>
                      <th className="py-2">Samples</th>
                      <th className="py-2">Accuracy</th>
                      <th className="py-2">Precision</th>
                      <th className="py-2">Recall</th>
                      <th className="py-2">F1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {metricsHistory.sessions.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2 text-cyan-400 uppercase">
                          {s.algorithm}
                        </td>
                        <td className="py-2">{s.sample_count}</td>
                        <td className="py-2">{(s.accuracy * 100).toFixed(1)}%</td>
                        <td className="py-2">
                          {(s.precision * 100).toFixed(1)}%
                        </td>
                        <td className="py-2">{(s.recall * 100).toFixed(1)}%</td>
                        <td className="py-2">{(s.f1_score * 100).toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
