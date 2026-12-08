"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { hatsuneApi } from "@/lib/api";
import { useAppStore } from "@/stores/appStore";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const {
    language,
    setLanguage,
    reducedMotion,
    setReducedMotion,
    performanceMode,
    setPerformanceMode,
    signalSource,
    setSignalSource,
  } = useAppStore();

  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const { data: settingsData } = useQuery({
    queryKey: ["settings"],
    queryFn: hatsuneApi.getSettings,
  });

  const { data: modelStatus } = useQuery({
    queryKey: ["model-status"],
    queryFn: hatsuneApi.getModelStatus,
  });

  useEffect(() => {
    if (settingsData?.settings) {
      const s = settingsData.settings;
      if (s.preferred_language === "en" || s.preferred_language === "hi" || s.preferred_language === "mr") {
        setLanguage(s.preferred_language);
      }
      if (typeof s.reduced_motion === "boolean") {
        setReducedMotion(s.reduced_motion);
      }
      if (s.performance_mode === "standard" || s.performance_mode === "low_power") {
        setPerformanceMode(s.performance_mode);
      }
    }
  }, [settingsData, setLanguage, setReducedMotion, setPerformanceMode]);

  const saveMutation = useMutation({
    mutationFn: () =>
      hatsuneApi.updateSettings({
        preferred_language: language,
        reduced_motion: reducedMotion,
        performance_mode: performanceMode,
        signal_source: signalSource,
      }),
    onSuccess: () => {
      setStatusMsg("Settings saved to database.");
      queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (err) => {
      setStatusMsg(
        err instanceof Error ? err.message : "Failed to save settings."
      );
    },
  });

  const resetMutation = useMutation({
    mutationFn: hatsuneApi.resetUserData,
    onSuccess: () => {
      setStatusMsg(
        "All user predictions, sessions, calibration samples, and model records have been deleted."
      );
      queryClient.invalidateQueries();
    },
    onError: (err) => {
      setStatusMsg(
        err instanceof Error ? err.message : "Failed to reset user data."
      );
    },
  });

  const handleExportAll = async () => {
    try {
      const [vocab, history, analytics] = await Promise.all([
        hatsuneApi.getVocabulary(),
        hatsuneApi.getHistory(200),
        hatsuneApi.getAnalyticsSummary(),
      ]);
      const blob = new Blob(
        [JSON.stringify({ vocab, history, analytics }, null, 2)],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "hatsune_full_export.json";
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg("Full data export downloaded.");
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : "Failed to export data."
      );
    }
  };

  const handleDeleteData = () => {
    if (
      window.confirm(
        "Delete all recorded predictions, communication sessions, calibration samples, and trained model history? Default vocabulary will be preserved."
      )
    ) {
      resetMutation.mutate();
    }
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Platform Configuration"
        title="Settings & Data Controls"
        description="Configure language, accessibility, 3D rendering quality, signal source defaults, and data management."
      />

      {statusMsg && (
        <div className="mb-6 rounded-lg border border-cyan-400/30 bg-cyan-400/10 p-3 text-xs font-mono text-cyan-400">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="neuro-panel p-6 space-y-5">
          <h2 className="text-sm font-semibold text-neuro-white">
            Preferences &amp; Accessibility
          </h2>

          <div className="space-y-1.5">
            <label className="block text-xs text-neuro-muted">
              Default Output Language
            </label>
            <select
              value={language}
              onChange={(e) =>
                setLanguage(e.target.value as "en" | "hi" | "mr")
              }
              className="w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
            >
              <option value="en">English (en-US)</option>
              <option value="hi">Hindi (hi-IN)</option>
              <option value="mr">Marathi (mr-IN)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-neuro-muted">
              3D Performance Mode
            </label>
            <select
              value={performanceMode}
              onChange={(e) =>
                setPerformanceMode(
                  e.target.value as "standard" | "low_power"
                )
              }
              className="w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
            >
              <option value="standard">Standard Interactive 3D</option>
              <option value="low_power">Low-Power / 2D Fallback</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-neuro-white">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Reduced motion (disable 3D pulse &amp; waveform drift)</span>
          </label>

          <div className="space-y-1.5">
            <label className="block text-xs text-neuro-muted">
              Signal Source Preference
            </label>
            <select
              value={signalSource}
              onChange={(e) =>
                setSignalSource(
                  e.target.value as
                    | "synthetic_emg"
                    | "serial_emg"
                    | "eeg_experimental"
                )
              }
              className="w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
            >
              <option value="synthetic_emg">Synthetic sEMG (Simulated)</option>
              <option value="serial_emg" disabled>
                Serial EMG Hardware (Not Connected)
              </option>
              <option value="eeg_experimental" disabled>
                EEG Experimental (Unavailable)
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-navy-950 hover:bg-cyan-500"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Settings</span>
          </button>
        </div>

        <div className="space-y-6">
          <div className="neuro-panel p-6 space-y-4">
            <h2 className="text-sm font-semibold text-neuro-white">
              Data &amp; Model Management
            </h2>
            <p className="text-xs text-neuro-muted">
              Active Model:{" "}
              <span className="font-mono text-cyan-400">
                {modelStatus?.active_model?.name ?? "None"}
              </span>
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExportAll}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-navy-900 px-4 py-2.5 text-xs font-medium text-neuro-white hover:border-cyan-400/40"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export All Data (JSON)</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteData}
                disabled={resetMutation.isPending}
                className="inline-flex items-center gap-2 rounded-lg border border-neuro-orange/40 bg-neuro-orange/10 px-4 py-2.5 text-xs font-semibold text-neuro-orange hover:bg-neuro-orange/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Stored User Data</span>
              </button>
            </div>
          </div>

          <div className="neuro-panel p-6 space-y-2 text-xs text-neuro-muted">
            <h2 className="text-sm font-semibold text-neuro-white">
              Application Information
            </h2>
            <p>
              HATSUNE — Human Adaptive Technology for Speech and Neural
              Expression.
            </p>
            <p className="font-mono text-[11px]">
              Architecture: Next.js App Router + Three.js/R3F + FastAPI +
              Scikit-learn + SQLite
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
