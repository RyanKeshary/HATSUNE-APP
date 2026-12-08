"use client";

import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import { Pause, Play } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line as RechartLine,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

interface SignalWaveform3DProps {
  /** Array of signal samples for the active channel(s) */
  samples: number[];
  channelName?: string;
  isSimulated?: boolean;
  reducedMotion?: boolean;
}

function WaveformRibbon({
  samples,
  ampScale,
  timeScale,
  playing,
  reducedMotion,
}: {
  samples: number[];
  ampScale: number;
  timeScale: number;
  playing: boolean;
  reducedMotion: boolean;
}) {
  const offsetRef = useRef(0);
  const [tick, setTick] = useState(0);

  useFrame((_, delta) => {
    if (playing && !reducedMotion && samples.length > 0) {
      offsetRef.current = (offsetRef.current + delta * 35) % samples.length;
      setTick((t) => (t + 1) % 10000);
    }
  });

  const points = useMemo<Array<[number, number, number]>>(() => {
    void tick;
    const count = Math.min(180, Math.max(32, Math.floor(140 / timeScale)));
    const len = samples.length;
    if (len === 0) {
      return Array.from({ length: count }, (_, i) => [
        -3 + (i / (count - 1)) * 6,
        0,
        0,
      ]);
    }
    const shift = Math.floor(offsetRef.current);
    return Array.from({ length: count }, (_, i) => {
      const sampleIdx = (shift + Math.floor((i / count) * len)) % len;
      const val = samples[sampleIdx] ?? 0;
      const x = -3.2 + (i / (count - 1)) * 6.4;
      const y = Math.max(-1.6, Math.min(1.6, val * ampScale * 0.9));
      return [x, y, 0];
    });
  }, [samples, ampScale, timeScale, tick]);

  const peak = useMemo(() => {
    if (samples.length === 0) return 0;
    return Math.max(...samples.map((v) => Math.abs(v)));
  }, [samples]);

  const color = peak > 1.8 ? "#FF9C57" : peak > 0.6 ? "#00D5F2" : "#438CFF";

  return (
    <group>
      <Line points={points} color={color} lineWidth={2.4} />
      <Line
        points={[
          [-3.2, 0, -0.05],
          [3.2, 0, -0.05],
        ]}
        color="#1E2E47"
        lineWidth={1}
      />
    </group>
  );
}

export function SignalWaveform3D({
  samples,
  channelName = "masseter",
  isSimulated = true,
  reducedMotion = false,
}: SignalWaveform3DProps) {
  const [mode, setMode] = useState<"3d" | "2d">("3d");
  const [playing, setPlaying] = useState(true);
  const [ampScale, setAmpScale] = useState(1.0);
  const [timeScale, setTimeScale] = useState(1.0);

  const chartData = useMemo(() => {
    const step = Math.max(1, Math.floor(samples.length / 180));
    const sliced = samples.filter((_, i) => i % step === 0);
    return sliced.map((v, idx) => ({
      idx,
      value: Number((v * ampScale).toFixed(4)),
    }));
  }, [samples, ampScale]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-navy-900 px-2.5 py-1 text-xs font-mono text-neuro-white hover:border-cyan-400/40"
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5 text-cyan-400" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-cyan-400" />
                <span>Play</span>
              </>
            )}
          </button>

          <span className="rounded bg-navy-900 px-2 py-1 text-[11px] font-mono text-neuro-muted">
            CH: {channelName} · {isSimulated ? "SIMULATED" : "HARDWARE"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-neuro-muted">
          <label className="flex items-center gap-1.5">
            <span>Amp</span>
            <input
              type="range"
              min={0.4}
              max={2.5}
              step={0.1}
              value={ampScale}
              onChange={(e) => setAmpScale(Number(e.target.value))}
              className="w-20 accent-cyan-400"
            />
          </label>
          <label className="flex items-center gap-1.5">
            <span>Time</span>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={timeScale}
              onChange={(e) => setTimeScale(Number(e.target.value))}
              className="w-20 accent-cyan-400"
            />
          </label>
          <button
            type="button"
            onClick={() => setMode((m) => (m === "3d" ? "2d" : "3d"))}
            className="rounded-md border border-white/10 bg-navy-900 px-2.5 py-1 text-xs text-cyan-400 hover:border-cyan-400/40"
          >
            {mode === "3d" ? "2D Inspect" : "3D Ribbon"}
          </button>
        </div>
      </div>

      {mode === "3d" ? (
        <div className="h-[220px] w-full overflow-hidden border-2 border-[#0B0E14] bg-[#080D18]">
          <Canvas camera={{ position: [0, 0.35, 4.6], fov: 42 }} dpr={[1, 1.5]}>
            <ambientLight intensity={0.8} />
            <WaveformRibbon
              samples={samples}
              ampScale={ampScale}
              timeScale={timeScale}
              playing={playing}
              reducedMotion={reducedMotion}
            />
            <OrbitControls enablePan={false} minDistance={2.5} maxDistance={7} />
          </Canvas>
        </div>
      ) : (
        <div className="h-[220px] w-full rounded-lg border border-white/10 bg-navy-950 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <XAxis dataKey="idx" hide />
              <YAxis stroke="#8996AA" fontSize={10} width={36} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#101827",
                  borderColor: "rgba(0,213,242,0.3)",
                  fontSize: "12px",
                }}
              />
              <RechartLine
                type="monotone"
                dataKey="value"
                stroke="#00D5F2"
                strokeWidth={1.75}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
