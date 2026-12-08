"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { hatsuneApi } from "@/lib/api";

export default function CalibrationPage() {
  const queryClient = useQueryClient();
  const [selectedWord, setSelectedWord] = useState("HELLO");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const { data: calStatus, isLoading, isError, error } = useQuery({
    queryKey: ["calibration-status"],
    queryFn: hatsuneApi.getCalibrationStatus,
  });

  const addSampleMutation = useMutation({
    mutationFn: (word: string) =>
      hatsuneApi.addCalibrationSample({
        word,
        source_type: "synthetic_emg",
        is_simulated: true,
      }),
    onSuccess: (res) => {
      setFeedbackMsg(
        `Recorded simulated calibration sample #${res.sample_id} for ${res.word} (Quality: ${res.quality.label}).`
      );
      queryClient.invalidateQueries({ queryKey: ["calibration-status"] });
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
    onError: (err) => {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Failed to record calibration sample."
      );
    },
  });

  const deleteSampleMutation = useMutation({
    mutationFn: (id: number) => hatsuneApi.deleteCalibrationSample(id),
    onSuccess: () => {
      setFeedbackMsg("Calibration sample deleted.");
      queryClient.invalidateQueries({ queryKey: ["calibration-status"] });
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
    onError: (err) => {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Failed to delete calibration sample."
      );
    },
  });

  const retrainMutation = useMutation({
    mutationFn: () =>
      hatsuneApi.trainModel({
        algorithms: ["random_forest", "svm"],
        include_calibration: true,
      }),
    onSuccess: () => {
      setFeedbackMsg(
        "Model retrained with persisted calibration samples and activated."
      );
      queryClient.invalidateQueries({ queryKey: ["model-status"] });
    },
    onError: (err) => {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Failed to retrain model."
      );
    },
  });

  const activeWordStatus = calStatus?.words.find(
    (w) => w.word === selectedWord
  );
  const minRequired = calStatus?.recommended_min_samples_per_word ?? 5;

  return (
    <AppShell>
      <PageHeader
        eyebrow="User Adaptation"
        title="Personal Calibration"
        description="Collect per-word signal samples, verify sample quality, and update the classifier."
        badge="Simulated & Real Samples Strictly Separated"
      />

      <div className="mb-6 flex items-start gap-3 rounded-lg border border-neuro-orange/35 bg-neuro-orange/10 p-4 text-xs text-neuro-orange">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          Synthetic calibration simulates signal collection for software
          validation and is not equivalent to real biological sEMG calibration.
          Every sample is tagged with its origin.
        </span>
      </div>

      {feedbackMsg && (
        <div className="mb-4 rounded-lg border border-cyan-400/30 bg-cyan-400/10 p-3 text-xs font-mono text-cyan-400">
          {feedbackMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Word List & Progress */}
        <div className="lg:col-span-5 neuro-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neuro-white">
              Vocabulary Calibration Status
            </h2>
            <button
              type="button"
              onClick={() => retrainMutation.mutate()}
              disabled={retrainMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-md bg-electric-500 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-electric-600 disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>
                {retrainMutation.isPending ? "Updating..." : "Retrain Model"}
              </span>
            </button>
          </div>

          {isLoading ? (
            <p className="text-xs text-neuro-muted">Loading calibration data...</p>
          ) : isError ? (
            <p className="text-xs text-neuro-orange">
              {error instanceof Error ? error.message : "Failed to load calibration data."}
            </p>
          ) : (
            <div className="space-y-2">
              {(calStatus?.words ?? []).map((w) => {
                const pct = Math.min(100, (w.total_samples / minRequired) * 100);
                return (
                  <button
                    key={w.vocabulary_id}
                    type="button"
                    onClick={() => setSelectedWord(w.word)}
                    className={`w-full rounded-lg border p-3 text-left transition ${
                      selectedWord === w.word
                        ? "border-cyan-400/50 bg-cyan-400/10"
                        : "border-white/10 bg-navy-900 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-neuro-white">
                        {w.word}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        {w.calibrated ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                        ) : null}
                        {w.total_samples}/{minRequired} samples
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-navy-800">
                      <div
                        className="h-full bg-cyan-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Word Collection Workspace */}
        <div className="lg:col-span-7 neuro-panel-elevated p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-mono uppercase text-cyan-400">
                Target Articulation Class
              </span>
              <h2 className="text-2xl font-semibold text-neuro-white">
                {selectedWord}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => addSampleMutation.mutate(selectedWord)}
              disabled={addSampleMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-navy-950 hover:bg-cyan-500 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>
                {addSampleMutation.isPending
                  ? "Recording..."
                  : "Simulate & Save Sample"}
              </span>
            </button>
          </div>

          <div className="rounded-lg border border-white/10 bg-navy-950 p-4 text-xs text-neuro-muted space-y-1">
            <p className="font-semibold text-neuro-white">
              Calibration Instructions:
            </p>
            <p>
              Silently articulate &ldquo;{selectedWord}&rdquo; with natural
              facial muscle engagement for 1 second. Collect at least{" "}
              {minRequired} valid samples before retraining.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg border border-white/10 bg-navy-900 p-3">
              <span className="text-[10px] font-mono text-neuro-muted">
                SIMULATED SAMPLES
              </span>
              <p className="mt-1 text-lg font-mono text-cyan-400">
                {activeWordStatus?.simulated_samples ?? 0}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-navy-900 p-3">
              <span className="text-[10px] font-mono text-neuro-muted">
                REAL HARDWARE
              </span>
              <p className="mt-1 text-lg font-mono text-neuro-white">
                {activeWordStatus?.real_samples ?? 0}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-navy-900 p-3">
              <span className="text-[10px] font-mono text-neuro-muted">
                AVG QUALITY
              </span>
              <p className="mt-1 text-lg font-mono text-cyan-400">
                {activeWordStatus?.average_quality
                  ? `${(activeWordStatus.average_quality * 100).toFixed(0)}%`
                  : "—"}
              </p>
            </div>
          </div>

          {/* Recent Samples List */}
          <div className="space-y-2">
            <h3 className="text-xs font-mono uppercase text-neuro-muted">
              Recorded Samples for {selectedWord}
            </h3>
            {!activeWordStatus?.samples?.length ? (
              <p className="py-6 text-center text-xs text-neuro-muted">
                No calibration samples recorded for {selectedWord} yet.
              </p>
            ) : (
              <div className="space-y-2">
                {activeWordStatus.samples.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-md border border-white/10 bg-navy-900 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-neuro-white">
                        Sample #{s.id}
                      </span>
                      <span className="rounded bg-navy-800 px-2 py-0.5 text-[10px] font-mono text-cyan-400">
                        {s.is_simulated ? "SIMULATED" : "REAL HARDWARE"}
                      </span>
                      <span className="font-mono text-neuro-muted">
                        Quality: {(s.quality_score * 100).toFixed(0)}%
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSampleMutation.mutate(s.id)}
                      disabled={deleteSampleMutation.isPending}
                      aria-label={`Delete sample ${s.id}`}
                      className="text-neuro-muted hover:text-neuro-orange disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
