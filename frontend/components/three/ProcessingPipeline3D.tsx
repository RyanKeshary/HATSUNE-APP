"use client";

import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { cn } from "@/lib/utils";

export interface PipelineStageInfo {
  id: string;
  index: number;
  title: string;
  shortLabel: string;
  description: string;
  details: string;
}

export const PIPELINE_STAGES: PipelineStageInfo[] = [
  {
    id: "muscle",
    index: 0,
    title: "Facial Muscle Activity",
    shortLabel: "01. MUSCLE",
    description: "Silent articulation recruits masseter, perioral, and zygomatic motor units.",
    details: "Motor unit action potentials (MUAPs) propagate along muscle fibers during silent speech.",
  },
  {
    id: "acquisition",
    index: 1,
    title: "EMG Acquisition",
    shortLabel: "02. ACQUIRE",
    description: "4-channel sEMG capture at 1000 Hz via synthetic generator or future ESP32 ADC.",
    details: "Common SignalPacket structure normalizes synthetic and future serial hardware streams.",
  },
  {
    id: "filtering",
    index: 2,
    title: "Signal Filtering",
    shortLabel: "03. FILTER",
    description: "Baseline removal, 20–450 Hz Butterworth bandpass, and 50 Hz notch.",
    details: "Suppresses DC drift, motion artifacts, and powerline hum before feature extraction.",
  },
  {
    id: "features",
    index: 3,
    title: "Feature Extraction",
    shortLabel: "04. FEATURES",
    description: "Computes MAV, RMS, Variance, Waveform Length, and Zero Crossings.",
    details: "Produces a 28-element time-domain + temporal-split feature vector per window.",
  },
  {
    id: "ml",
    index: 4,
    title: "ML Classification",
    shortLabel: "05. CLASSIFY",
    description: "Random Forest & SVM pipelines output calibrated class probabilities.",
    details: "Trained on stratified splits via Scikit-learn and persisted with Joblib.",
  },
  {
    id: "output",
    index: 5,
    title: "Communication Output",
    shortLabel: "06. OUTPUT",
    description: "Confidence-gated confirmation, phrase builder, and multilingual TTS.",
    details: "Supports English, Hindi, and Marathi speech synthesis without altering user intent.",
  },
];

function PulseOrb({
  isSimulating,
  reducedMotion,
  onStageActive,
}: {
  isSimulating: boolean;
  reducedMotion: boolean;
  onStageActive: (idx: number) => void;
}) {
  const orbRef = useRef<THREE.Mesh>(null);
  const lastStage = useRef(-1);

  useFrame(({ clock }) => {
    if (!orbRef.current) return;
    if (!isSimulating || reducedMotion) {
      orbRef.current.visible = false;
      return;
    }
    orbRef.current.visible = true;
    const t = (clock.getElapsedTime() * 0.45) % 1;
    const x = -5 + t * 10;
    orbRef.current.position.set(x, Math.sin(t * Math.PI * 2) * 0.12, 0.2);
    const stageIdx = Math.min(5, Math.floor(t * 6));
    if (stageIdx !== lastStage.current) {
      lastStage.current = stageIdx;
      onStageActive(stageIdx);
    }
  });

  return (
    <mesh ref={orbRef}>
      <sphereGeometry args={[0.16, 16, 16]} />
      <meshStandardMaterial
        color="#00D5F2"
        emissive="#00D5F2"
        emissiveIntensity={1.6}
      />
    </mesh>
  );
}

interface ProcessingPipeline3DProps {
  isSimulating?: boolean;
  reducedMotion?: boolean;
  lowPower?: boolean;
}

export function ProcessingPipeline3D({
  isSimulating = true,
  reducedMotion = false,
  lowPower = false,
}: ProcessingPipeline3DProps) {
  const [selectedStage, setSelectedStage] = useState<PipelineStageInfo>(
    PIPELINE_STAGES[0]
  );
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [mode2D, setMode2D] = useState<boolean>(lowPower);

  const nodePositions = useMemo<Array<[number, number, number]>>(
    () => PIPELINE_STAGES.map((_, i) => [-5 + i * 2, 0, 0]),
    []
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-neuro-muted">
          Click any pipeline stage to inspect technical details
        </span>
        <button
          type="button"
          onClick={() => setMode2D((v) => !v)}
          className="rounded-md border border-white/10 bg-navy-900 px-2.5 py-1 text-xs font-mono text-neuro-muted hover:border-cyan-400/40 hover:text-cyan-400"
        >
          {mode2D ? "Switch to 3D Network" : "2D Schematic"}
        </button>
      </div>

      {!mode2D ? (
        <div className="h-[210px] w-full overflow-hidden border-2 border-[#0B0E14] bg-[#080D18]">
          <Canvas camera={{ position: [0, 0.8, 7.2], fov: 40 }} dpr={[1, 1.5]}>
            <ambientLight intensity={0.75} />
            <directionalLight position={[4, 6, 5]} intensity={1.0} />

            {/* Connection spine */}
            <Line
              points={nodePositions}
              color="#438CFF"
              lineWidth={2}
              transparent
              opacity={0.55}
            />

            {PIPELINE_STAGES.map((stage, i) => {
              const isSelected = selectedStage.id === stage.id;
              const isActive = isSimulating && activeStageIdx === i;
              return (
                <group key={stage.id} position={nodePositions[i]}>
                  <mesh
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedStage(stage);
                    }}
                    onPointerOver={() => {
                      document.body.style.cursor = "pointer";
                    }}
                    onPointerOut={() => {
                      document.body.style.cursor = "auto";
                    }}
                  >
                    {i % 2 === 0 ? (
                      <octahedronGeometry args={[0.42, 0]} />
                    ) : (
                      <boxGeometry args={[0.66, 0.66, 0.66]} />
                    )}
                    <meshStandardMaterial
                      color={isSelected || isActive ? "#00D5F2" : "#1E2E47"}
                      emissive={isActive ? "#00D5F2" : isSelected ? "#438CFF" : "#080D18"}
                      emissiveIntensity={isActive ? 1.1 : isSelected ? 0.6 : 0.1}
                      roughness={0.3}
                      metalness={0.35}
                    />
                  </mesh>
                </group>
              );
            })}

            <PulseOrb
              isSimulating={isSimulating}
              reducedMotion={reducedMotion}
              onStageActive={setActiveStageIdx}
            />

            <OrbitControls enablePan={false} enableZoom={false} />
          </Canvas>
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-6">
          {PIPELINE_STAGES.map((stage, i) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => setSelectedStage(stage)}
              className={cn(
                "rounded-lg border p-3 text-left transition",
                selectedStage.id === stage.id
                  ? "border-cyan-400/50 bg-cyan-400/10"
                  : isSimulating && activeStageIdx === i
                    ? "border-electric-500/50 bg-navy-800"
                    : "border-white/10 bg-navy-900 hover:border-white/25"
              )}
            >
              <span className="text-[10px] font-mono text-cyan-400">
                {stage.shortLabel}
              </span>
              <p className="mt-1 text-xs font-semibold text-neuro-white">
                {stage.title}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Selected stage detail bar */}
      <div className="rounded-lg border border-white/10 bg-navy-900/80 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono text-cyan-400">
            {selectedStage.shortLabel} — {selectedStage.title}
          </span>
          <span className="text-[11px] font-mono text-neuro-muted">
            {isSimulating ? "Signal Pulse Active" : "Idle"}
          </span>
        </div>
        <p className="mt-1 text-xs text-neuro-white">{selectedStage.description}</p>
        <p className="mt-1 text-xs text-neuro-muted">{selectedStage.details}</p>
      </div>
    </div>
  );
}
