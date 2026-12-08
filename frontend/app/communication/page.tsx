"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Check,
  Cpu,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { MLThoughtProcess } from "@/components/ml/MLThoughtProcess";
import { LazySignalWaveform3D } from "@/components/three/LazyScenes";
import { hatsuneApi } from "@/lib/api";
import { useAppStore } from "@/stores/appStore";
import type { PredictionResponse, SimulationResponse } from "@/types/api";

const TTS_LOCALE: Record<"en" | "hi" | "mr", string> = {
  en: "en-US",
  hi: "hi-IN",
  mr: "mr-IN",
};

export default function CommunicationPage() {
  const { language, setLanguage, reducedMotion } = useAppStore();
  const [sourceType, setSourceType] = useState<string>("synthetic_emg");
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [targetWord, setTargetWord] = useState("HELLO");
  const [simPacket, setSimPacket] = useState<SimulationResponse | null>(null);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [confirmedWords, setConfirmedWords] = useState<string[]>([]);
  const [sentence, setSentence] = useState("");
  const [suggestedPhrase, setSuggestedPhrase] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: modelStatus } = useQuery({
    queryKey: ["model-status"],
    queryFn: hatsuneApi.getModelStatus,
  });
  const { data: vocab } = useQuery({
    queryKey: ["vocabulary"],
    queryFn: hatsuneApi.getVocabulary,
  });

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startSessionMutation = useMutation({
    mutationFn: () =>
      hatsuneApi.createCommSession({
        source_type: sourceType,
        language,
      }),
    onSuccess: (res) => {
      setSessionId(res.session_id);
      setErrorMsg(null);
    },
    onError: (err) =>
      setErrorMsg(err instanceof Error ? err.message : "Failed to start session"),
  });

  const endSession = async () => {
    stopSimulation();
    if (sessionId) {
      await hatsuneApi.endCommSession(sessionId, sentence).catch(() => {});
      setSessionId(null);
    }
  };

  const runSingleStep = async (wordToSimulate: string) => {
    setErrorMsg(null);
    try {
      const sim = await hatsuneApi.generateSimulation({
        word: wordToSimulate,
        duration_sec: 1.0,
        noise_level: 0.08,
      });
      setSimPacket(sim);

      const pred = await hatsuneApi.predict({
        samples: sim.samples,
        sample_rate: sim.sample_rate,
        source_type: "synthetic_emg",
        is_simulated: true,
        communication_session_id: sessionId,
      });
      setPrediction(pred);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Inference error");
      setIsSimulating(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const startSimulation = async () => {
    if (sourceType !== "synthetic_emg") {
      setErrorMsg(
        "Selected source is unavailable. Switch to Synthetic sEMG for simulation."
      );
      return;
    }
    if (!sessionId) {
      try {
        const res = await hatsuneApi.createCommSession({
          source_type: sourceType,
          language,
        });
        setSessionId(res.session_id);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to start session"
        );
        return;
      }
    }
    setIsSimulating(true);
    await runSingleStep(targetWord);
  };

  const stopSimulation = () => {
    setIsSimulating(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleConfirm = async (chosenWord?: string) => {
    if (!prediction) return;
    const wordToUse = chosenWord || prediction.predicted_word;
    try {
      await hatsuneApi.sendPredictionFeedback({
        prediction_id: prediction.prediction_id,
        status: "confirmed",
        communication_session_id: sessionId,
      });
      const updated = [...confirmedWords, wordToUse];
      setConfirmedWords(updated);
      setSentence((prev) => `${prev} ${wordToUse}`.trim());

      const phraseRes = await hatsuneApi.buildPhrase({
        words: updated,
        language,
      });
      setSuggestedPhrase(phraseRes.suggested_phrase);
      setPrediction(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to confirm");
    }
  };

  const handleReject = async () => {
    if (!prediction) return;
    try {
      await hatsuneApi.sendPredictionFeedback({
        prediction_id: prediction.prediction_id,
        status: "rejected",
        communication_session_id: sessionId,
      });
      setPrediction(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to reject");
    }
  };

  const handleSpeak = () => {
    const textToSpeak = sentence.trim() || suggestedPhrase.trim();
    if (!textToSpeak) {
      setTtsStatus("Nothing to speak yet.");
      return;
    }
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setTtsStatus("Browser SpeechSynthesis API is not supported here.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = TTS_LOCALE[language];
    utterance.rate = 0.95;
    setTtsStatus(`Speaking (${TTS_LOCALE[language]})...`);
    utterance.onend = () => setTtsStatus(null);
    utterance.onerror = () => setTtsStatus("Speech playback failed.");
    window.speechSynthesis.speak(utterance);
  };

  const handleClear = () => {
    setConfirmedWords([]);
    setSentence("");
    setSuggestedPhrase("");
    setPrediction(null);
    setTtsStatus(null);
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Assistive Output"
        title="Live Communication"
        description="Confidence-gated silent articulation decoding, user-confirmed sentence construction, and multilingual speech output."
        badge={sessionId ? `Session #${sessionId} Active` : "Session Idle"}
      />

      {!modelStatus?.has_active_model && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neuro-orange/40 bg-neuro-orange/10 p-4 text-xs text-neuro-orange">
          <span>
            No trained ML model is active. Train Random Forest or SVM first to
            decode simulated signals.
          </span>
          <Link
            href="/training"
            className="inline-flex items-center gap-1.5 rounded-md bg-neuro-orange px-3 py-1.5 font-semibold text-navy-950"
          >
            <Cpu className="h-3.5 w-3.5" />
            <span>Train Model Now</span>
          </Link>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 rounded-lg border border-neuro-orange/40 bg-neuro-orange/10 p-3 text-xs text-neuro-orange">
          {errorMsg}
        </div>
      )}

      {/* Session & Source Controls */}
      <div className="mb-6 neuro-panel p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-mono text-neuro-muted">
            Source:
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              className="ml-2 rounded-md border border-white/15 bg-navy-900 px-2.5 py-1.5 text-xs text-neuro-white"
            >
              <option value="synthetic_emg">
                Synthetic sEMG (Simulated)
              </option>
              <option value="serial_emg" disabled>
                Real EMG Hardware (Not Connected)
              </option>
              <option value="eeg_experimental" disabled>
                EEG (Experimental / Unavailable)
              </option>
            </select>
          </label>

          <label className="text-xs font-mono text-neuro-muted">
            Articulation Target:
            <select
              value={targetWord}
              onChange={(e) => setTargetWord(e.target.value)}
              className="ml-2 rounded-md border border-white/15 bg-navy-900 px-2.5 py-1.5 text-xs text-neuro-white"
            >
              {(vocab?.items ?? []).map((v) => (
                <option key={v.id} value={v.word}>
                  {v.word}
                </option>
              ))}
              <option value="NEED">NEED (Phrase Demo)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!sessionId ? (
            <button
              type="button"
              onClick={() => startSessionMutation.mutate()}
              className="rounded-md border border-white/15 bg-navy-900 px-3 py-1.5 text-xs font-mono text-neuro-white hover:border-cyan-400/40"
            >
              Start Session
            </button>
          ) : (
            <button
              type="button"
              onClick={endSession}
              className="rounded-md border border-neuro-orange/40 bg-neuro-orange/10 px-3 py-1.5 text-xs font-mono text-neuro-orange"
            >
              End Session
            </button>
          )}

          {!isSimulating ? (
            <button
              type="button"
              onClick={startSimulation}
              disabled={!modelStatus?.has_active_model}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-3.5 py-1.5 text-xs font-semibold text-navy-950 hover:bg-cyan-500 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Simulate &amp; Predict</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => runSingleStep(targetWord)}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-3 py-1.5 text-xs font-semibold text-navy-950"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Next Signal</span>
              </button>
              <button
                type="button"
                onClick={stopSimulation}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-navy-900 px-3 py-1.5 text-xs font-mono text-neuro-white"
              >
                <Square className="h-3.5 w-3.5 text-neuro-orange" />
                <span>Stop</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Communication Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Recognised Word + Confidence + Confirm/Reject */}
        <div className="lg:col-span-5 neuro-panel-elevated p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                Recognised Word
              </span>
              <span className="rounded bg-navy-900 px-2 py-0.5 text-[11px] font-mono text-neuro-muted">
                {prediction?.is_simulated ? "SIMULATED INPUT" : "READY"}
              </span>
            </div>

            {prediction ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-cyan-400/30 bg-navy-950 p-6 text-center">
                  <p className="text-4xl font-semibold tracking-wider text-neuro-white">
                    {prediction.predicted_word}
                  </p>
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-neuro-muted">Confidence</span>
                      <span className="text-cyan-400">
                        {(prediction.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-navy-800">
                      <div
                        className="h-full bg-cyan-400 transition-all"
                        style={{ width: `${prediction.confidence * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {prediction.alternatives.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono text-neuro-muted">
                      Alternatives (click to accept instead):
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {prediction.alternatives.map((alt) => (
                        <button
                          key={alt.word}
                          type="button"
                          onClick={() => handleConfirm(alt.word)}
                          className="rounded-md border border-white/10 bg-navy-900 px-2.5 py-1 text-xs font-mono text-neuro-white hover:border-cyan-400/40"
                        >
                          {alt.word} ({(alt.confidence * 100).toFixed(0)}%)
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleConfirm()}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 py-3 text-sm font-semibold text-navy-950 hover:bg-cyan-500"
                  >
                    <Check className="h-4 w-4" />
                    <span>Confirm</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReject}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-neuro-orange/40 bg-neuro-orange/10 py-3 text-sm font-semibold text-neuro-orange hover:bg-neuro-orange/20"
                  >
                    <X className="h-4 w-4" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-navy-950 p-10 text-center text-xs text-neuro-muted">
                Click &ldquo;Simulate &amp; Predict&rdquo; to decode an incoming
                sEMG signal window.
              </div>
            )}
          </div>

          <div className="pt-2">
            <LazySignalWaveform3D
              samples={simPacket?.samples?.[1] ?? []}
              channelName="orbicularis_oris"
              isSimulated
              reducedMotion={reducedMotion}
            />
          </div>
        </div>

        {/* Right: Sentence Construction + Phrase Builder + Multilingual TTS */}
        <div className="lg:col-span-7 neuro-panel p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-neuro-white">
              Sentence Construction &amp; Speech Output
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-neuro-muted">
                Language:
              </span>
              {(["en", "hi", "mr"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={async () => {
                    setLanguage(lang);
                    if (confirmedWords.length > 0) {
                      const res = await hatsuneApi.buildPhrase({
                        words: confirmedWords,
                        language: lang,
                      });
                      setSuggestedPhrase(res.suggested_phrase);
                    }
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-mono uppercase transition ${
                    language === lang
                      ? "bg-cyan-400 text-navy-950 font-semibold"
                      : "border border-white/10 bg-navy-900 text-neuro-muted hover:text-neuro-white"
                  }`}
                >
                  {lang === "en" ? "English" : lang === "hi" ? "Hindi" : "Marathi"}
                </button>
              ))}
            </div>
          </div>

          {confirmedWords.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {confirmedWords.map((w, idx) => (
                <span
                  key={`${w}-${idx}`}
                  className="rounded border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-xs font-mono text-cyan-400"
                >
                  {w}
                </span>
              ))}
            </div>
          )}

          <textarea
            value={sentence}
            onChange={(e) => setSentence(e.target.value)}
            rows={4}
            placeholder="Confirmed words appear here. You may edit the sentence freely before speaking..."
            className="w-full rounded-lg border border-white/15 bg-navy-950 p-4 text-base text-neuro-white placeholder:text-neuro-muted/60 focus:border-cyan-400/50 focus:outline-none"
          />

          {suggestedPhrase && (
            <div className="rounded-lg border border-electric-500/30 bg-electric-500/10 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-electric-500">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Context-Aware Phrase Suggestion (Editable)</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSentence(suggestedPhrase)}
                  className="rounded bg-electric-500 px-2.5 py-1 text-xs font-semibold text-navy-950 hover:bg-electric-600"
                >
                  Approve &amp; Use Phrase
                </button>
              </div>
              <p className="text-sm text-neuro-white">{suggestedPhrase}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSpeak}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-cyan-500"
              >
                <Volume2 className="h-4 w-4" />
                <span>Speak Sentence</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-navy-900 px-4 py-2.5 text-sm font-medium text-neuro-muted hover:text-neuro-white"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Clear</span>
              </button>
            </div>
            {ttsStatus && (
              <span className="text-xs font-mono text-cyan-400">
                {ttsStatus}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ML Inference Trace ("Thought Process") */}
      <div className="mt-6">
        <MLThoughtProcess prediction={prediction} />
      </div>
    </AppShell>
  );
}
