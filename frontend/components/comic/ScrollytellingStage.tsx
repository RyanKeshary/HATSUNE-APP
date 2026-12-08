"use client";

import React from "react";
import { motion, MotionValue, useTransform } from "framer-motion";

interface ScrollytellingStageProps {
  scrollYProgress: MotionValue<number>;
}

/**
 * Continuous sticky backdrop where a single shared visual object
 * morphs seamlessly across the 6 scrollytelling beats:
 * Silence Core -> 4-Node sEMG Constellation -> Signal Waveform Bars -> Convergence Ring.
 */
export function ScrollytellingStage({
  scrollYProgress,
}: ScrollytellingStageProps) {
  // Beat 1 (0..0.2): Central orb moves from right -> center, expands & turns cyan
  const orbScale = useTransform(
    scrollYProgress,
    [0, 0.12, 0.25, 0.45, 0.75, 1],
    [1, 1.35, 0.75, 0.35, 0.9, 1.25]
  );
  const orbX = useTransform(
    scrollYProgress,
    [0, 0.18, 0.4, 0.65, 0.85, 1],
    ["22vw", "0vw", "-24vw", "20vw", "-12vw", "0vw"]
  );
  const orbY = useTransform(
    scrollYProgress,
    [0, 0.25, 0.5, 0.75, 1],
    ["4vh", "-6vh", "8vh", "-4vh", "0vh"]
  );
  const orbRotate = useTransform(scrollYProgress, [0, 1], [0, 360]);
  const orbOpacity = useTransform(
    scrollYProgress,
    [0, 0.32, 0.42, 0.55, 0.88, 1],
    [0.95, 0.9, 0.22, 0.85, 0.85, 0.4]
  );

  // Beat 2 (0.14..0.38): 4 sEMG constellation nodes split outward from the core
  const nodeSpread = useTransform(
    scrollYProgress,
    [0.08, 0.22, 0.36, 0.5],
    [0, 88, 120, 24]
  );
  const nodeOpacity = useTransform(
    scrollYProgress,
    [0.1, 0.18, 0.34, 0.44],
    [0, 1, 1, 0]
  );

  // Beat 4 (0.48..0.72): Waveform ribbon stretches horizontally
  const waveScaleX = useTransform(
    scrollYProgress,
    [0.45, 0.58, 0.74, 0.84],
    [0.2, 1.15, 0.95, 0.3]
  );
  const waveOpacity = useTransform(
    scrollYProgress,
    [0.45, 0.55, 0.72, 0.82],
    [0, 0.9, 0.9, 0]
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
    >
      {/* Morphing Core Object */}
      <motion.div
        style={{
          scale: orbScale,
          x: orbX,
          y: orbY,
          opacity: orbOpacity,
        }}
        className="relative flex items-center justify-center"
      >
        <motion.div
          style={{ rotate: orbRotate }}
          className="h-56 w-56 sm:h-72 sm:w-72 rounded-full border-2 border-dashed border-[#0B0E14]/35 flex items-center justify-center"
        >
          <div className="h-36 w-36 sm:h-44 sm:w-44 rounded-full border-2 border-[#0B0E14] bg-[#00D5F2]/20 shadow-[0_0_60px_rgba(0,213,242,0.28)] flex items-center justify-center">
            <div className="h-14 w-14 rotate-45 border-2 border-[#0B0E14] bg-[#00D5F2]" />
          </div>
        </motion.div>

        {/* 4 Splitting sEMG Channel Nodes */}
        <motion.div
          style={{ opacity: nodeOpacity }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {[
            { label: "MASSETER", dx: -1, dy: -0.7 },
            { label: "ORBICULARIS", dx: 1, dy: -0.7 },
            { label: "ZYGOMATICUS", dx: -1, dy: 0.7 },
            { label: "TEMPORALIS", dx: 1, dy: 0.7 },
          ].map((n) => (
            <ChannelOrbitalNode
              key={n.label}
              label={n.label}
              dx={n.dx}
              dy={n.dy}
              spread={nodeSpread}
            />
          ))}
        </motion.div>

        {/* Stretching Signal Conditioning Ribbon */}
        <motion.div
          style={{ scaleX: waveScaleX, opacity: waveOpacity }}
          className="absolute flex items-center gap-1.5"
        >
          {[22, 48, 84, 38, 96, 62, 28, 76, 92, 44, 24].map((h, i) => (
            <div
              key={i}
              style={{ height: `${h}px` }}
              className="w-2.5 border border-[#0B0E14] bg-[#00D5F2]"
            />
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}

function ChannelOrbitalNode({
  label,
  dx,
  dy,
  spread,
}: {
  label: string;
  dx: number;
  dy: number;
  spread: MotionValue<number>;
}) {
  const x = useTransform(spread, (s) => s * dx);
  const y = useTransform(spread, (s) => s * dy);

  return (
    <motion.div
      style={{ x, y }}
      className="absolute border-[1.5px] border-[#0B0E14] bg-[#FAF9F6] px-2.5 py-1 font-mono text-[10px] font-bold text-[#0B0E14] shadow-[3px_3px_0px_#00D5F2]"
    >
      {label}
    </motion.div>
  );
}
