"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Download, Play, SlidersHorizontal } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { LazySignalWaveform3D } from "@/components/three/LazyScenes";
import { hatsuneApi } from "@/lib/api";
import { useAppStore } from "@/stores/appStore";
import type {
  FeaturesResponse,
  PreprocessResponse,
  SimulationResponse,
} from "@/types/api";

export default function SignalLabPage() {
  const { reducedMotion } = useAppStore();
  const [source, setSource] = useState("synthetic_emg");
  const [word, setWord] = useState("HELLO");
  const [noiseLevel, setNoiseLevel] = useState(0.08);
  const [amplitude, setAmplitude] = useState(1.0);
  const [durationSec, setDurationSec] = useState(1.0);
  const [selectedChannelIdx, setSelectedChannelIdx] = useState(0);

  // Preprocessing options
  const [baselineCorrection, setBaselineCorrection] = useState(true);
  const [bandpass, setBandpass] = useState(true);
  const [notch50hz, setNotch50hz] = useState(true);
  const [normalize, setNormalize] = useState(true);
  const [smoothWindow, setSmoothWindow] = useState(0);

  const [simResult, setSimResult] = useState<SimulationResponse | null>(null);
  const [prepResult, setPrepResult] = useState<PreprocessResponse | null>(null);
  const [featResult, setFeatResult] = useState<FeaturesResponse | null>(null);

  const { data: vocab } = useQuery({
    queryKey: ["vocabulary"],
    queryFn: hatsuneApi.getVocabulary,
  });

  const runPipelineMutation = useMutation({
    mutationFn: async () => {
      const sim = await hatsuneApi.generateSimulation({
        word,
        duration_sec: durationSec,
        amplitude,
        noise_level: noiseLevel,
        include_mains_hum: true,
      });
      const prep = await hatsuneApi.preprocessSignal({
        samples: sim.samples,
        sample_rate: sim.sample_rate,
        baseline_correction: baselineCorrection,
        bandpass,
        notch_50hz: notch50hz,
        normalize,
        smooth_window: smoothWindow,
      });
      const feats = await hatsuneApi.extractFeatures({
        samples: prep.processed_samples,
        channel_names: sim.channel_names,
      });
      setSimResult(sim);
      setPrepResult(prep);
      setFeatResult(feats);
    },
  });

  const comparisonData = useMemo(() => {
    if (!simResult || !prepResult) return [];
    const raw = simResult.samples[selectedChannelIdx] ?? [];
    const proc = prepResult.processed_samples[selectedChannelIdx] ?? [];
    const step = Math.max(1, Math.floor(raw.length / 200));
    return raw
      .filter((_, i) => i % step === 0)
      .map((v, idx) => ({
        sample: idx * step,
        raw: Number(v.toFixed(4)),
        filtered: Number((proc[idx * step] ?? 0).toFixed(4)),
      }));
  }, [simResult, prepResult, selectedChannelIdx]);

  const featureBarData = useMemo(() => {
    if (!featResult) return [];
    return Object.entries(featResult.per_channel).map(([ch, f]) => ({
      channel: ch,
      MAV: f.mav,
      RMS: f.rms,
      Variance: f.variance,
    }));
  }, [featResult]);

  const handleExportJson = () => {
    if (!simResult) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            is_simulated: true,
            word,
            simulation: simResult,
            preprocessing: prepResult,
            features: featResult,
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hatsune_signal_${word.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Signal Processing Workspace"
        title="Signal Lab"
        description="Explore synthetic sEMG generation, digital filtering, feature extraction, and signal quality diagnostics."
        badge="Simulated sEMG Research Sandbox"
      />

      {/* Controls */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 neuro-panel p-5 space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase text-neuro-muted">
              Signal Source
            </label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
            >
              <option value="synthetic_emg">Synthetic EMG (Available)</option>
              <option value="serial_emg" disabled>
                Real EMG Hardware (Future Integration)
              </option>
              <option value="eeg_experimental" disabled>
                EEG (Experimental / Unavailable)
              </option>
            </select>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4">
            <h2 className="text-xs font-mono uppercase text-cyan-400">
              Simulator Parameters
            </h2>
            <div>
              <label className="text-xs text-neuro-muted">Target Word</label>
              <select
                value={word}
                onChange={(e) => setWord(e.target.value)}
                className="mt-1 w-full rounded-md border border-white/15 bg-navy-900 px-3 py-2 text-xs text-neuro-white"
              >
                {(vocab?.items ?? []).map((v) => (
                  <option key={v.id} value={v.word}>
                    {v.word}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-neuro-muted">Noise Level</span>
                <span className="font-mono text-cyan-400">
                  {noiseLevel.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.01}
                max={0.4}
                step={0.01}
                value={noiseLevel}
                onChange={(e) => setNoiseLevel(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-neuro-muted">Amplitude Scale</span>
                <span className="font-mono text-cyan-400">
                  {amplitude.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={2.5}
                step={0.1}
                value={amplitude}
                onChange={(e) => setAmplitude(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-neuro-muted">Duration</span>
                <span className="font-mono text-cyan-400">
                  {durationSec.toFixed(1)} s
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={3.0}
                step={0.25}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>
          </div>

          <div className="space-y-2.5 border-t border-white/10 pt-4">
            <h2 className="flex items-center gap-1.5 text-xs font-mono uppercase text-cyan-400">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Preprocessing Pipeline</span>
            </h2>
            {[
              {
                label: "Baseline Correction (DC Removal)",
                checked: baselineCorrection,
                set: setBaselineCorrection,
              },
              {
                label: "Band-pass Filter (20–450 Hz)",
                checked: bandpass,
                set: setBandpass,
              },
              {
                label: "50 Hz Notch Filter",
                checked: notch50hz,
                set: setNotch50hz,
              },
              {
                label: "Z-Score Normalization",
                checked: normalize,
                set: setNormalize,
              },
            ].map((opt) => (
              <label
                key={opt.label}
                className="flex items-center gap-2 text-xs text-neuro-white"
              >
                <input
                  type="checkbox"
                  checked={opt.checked}
                  onChange={(e) => opt.set(e.target.checked)}
                  className="accent-cyan-400"
                />
                <span>{opt.label}</span>
              </label>
            ))}
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-neuro-muted">Smoothing Window</span>
                <span className="font-mono text-neuro-white">
                  {smoothWindow === 0 ? "Off" : `${smoothWindow} samples`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={15}
                step={1}
                value={smoothWindow}
                onChange={(e) => setSmoothWindow(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => runPipelineMutation.mutate()}
              disabled={runPipelineMutation.isPending}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-navy-950 hover:bg-cyan-500 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              <span>
                {runPipelineMutation.isPending
                  ? "Processing..."
                  : "Generate & Process"}
              </span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={!simResult}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-navy-900 px-3 py-2.5 text-xs text-neuro-white hover:border-cyan-400/40 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
          </div>
          {runPipelineMutation.isError && (
            <p className="text-xs text-neuro-orange">
              {runPipelineMutation.error instanceof Error
                ? runPipelineMutation.error.message
                : "Signal processing failed."}
            </p>
          )}
        </div>

        {/* Right: Waveforms + Features */}
        <div className="lg:col-span-8 space-y-6">
          <div className="neuro-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-neuro-white">
                Before &amp; After Waveform Inspection
              </h2>
              <div className="flex gap-1.5">
                {(
                  simResult?.channel_names ?? [
                    "masseter",
                    "orbicularis_oris",
                    "zygomaticus",
                    "temporalis",
                  ]
                ).map((ch, idx) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setSelectedChannelIdx(idx)}
                    className={`rounded px-2 py-1 text-[11px] font-mono ${
                      selectedChannelIdx === idx
                        ? "bg-cyan-400 text-navy-950 font-semibold"
                        : "bg-navy-900 text-neuro-muted"
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>

            {comparisonData.length === 0 ? (
              <div className="py-16 text-center text-xs text-neuro-muted">
                Click &ldquo;Generate &amp; Process&rdquo; to inspect raw vs.
                filtered sEMG waveforms.
              </div>
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparisonData}>
                    <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="sample" stroke="#8996AA" fontSize={10} />
                    <YAxis stroke="#8996AA" fontSize={10} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#101827",
                        borderColor: "rgba(0,213,242,0.3)",
                        fontSize: "12px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="raw"
                      name="Raw (Simulated)"
                      stroke="#8996AA"
                      strokeWidth={1.2}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="filtered"
                      name="Filtered"
                      stroke="#00D5F2"
                      strokeWidth={1.8}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {prepResult && (
              <p className="text-[11px] font-mono text-neuro-muted">
                Applied: {prepResult.applied_steps.join(" → ")} ·{" "}
                {prepResult.assumptions}
              </p>
            )}
          </div>

          <div className="neuro-panel p-5 space-y-3">
            <h2 className="text-sm font-semibold text-neuro-white">
              3D Signal Waveform Explorer
            </h2>
            <LazySignalWaveform3D
              samples={
                prepResult?.processed_samples?.[selectedChannelIdx] ??
                simResult?.samples?.[selectedChannelIdx] ??
                []
              }
              channelName={
                simResult?.channel_names?.[selectedChannelIdx] ?? "masseter"
              }
              isSimulated
              reducedMotion={reducedMotion}
            />
          </div>

          {featResult && (
            <div className="neuro-panel p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-neuro-white">
                  Extracted Time-Domain Features
                </h2>
                <span className="rounded bg-cyan-400/10 px-2.5 py-1 text-xs font-mono text-cyan-400">
                  Quality: {featResult.quality.label} (
                  {(featResult.quality.quality_score * 100).toFixed(0)}%)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="border-b border-white/10 text-neuro-muted">
                    <tr>
                      <th className="py-2">Channel</th>
                      <th className="py-2">MAV</th>
                      <th className="py-2">RMS</th>
                      <th className="py-2">Variance</th>
                      <th className="py-2">Waveform Len</th>
                      <th className="py-2">Zero Crossings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {Object.entries(featResult.per_channel).map(([ch, f]) => (
                      <tr key={ch}>
                        <td className="py-2 text-cyan-400">{ch}</td>
                        <td className="py-2">{f.mav.toFixed(4)}</td>
                        <td className="py-2">{f.rms.toFixed(4)}</td>
                        <td className="py-2">{f.variance.toFixed(4)}</td>
                        <td className="py-2">{f.waveform_length.toFixed(2)}</td>
                        <td className="py-2">{f.zero_crossings.toFixed(0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="h-[190px] w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={featureBarData}>
                    <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="channel" stroke="#8996AA" fontSize={11} />
                    <YAxis stroke="#8996AA" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#101827",
                        borderColor: "rgba(0,213,242,0.3)",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="MAV" fill="#438CFF" />
                    <Bar dataKey="RMS" fill="#00D5F2" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
