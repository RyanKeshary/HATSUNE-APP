"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { CaptionBox } from "@/components/comic/InkedPanel";
import {
  LazyComicMini3D,
  LazyFaceModel,
  LazyProcessingPipeline3D,
} from "@/components/three/LazyScenes";
import {
  MUSCLE_REGIONS,
  type MuscleRegionId,
} from "@/components/three/muscleData";
import { hatsuneApi } from "@/lib/api";
import { useAppStore } from "@/stores/appStore";

const CHAPTERS = [
  { id: 0, numeral: "I", title: "The Silent World" },
  { id: 1, numeral: "II", title: "How sEMG Works" },
  { id: 2, numeral: "III", title: "3D Specimen" },
  { id: 3, numeral: "IV", title: "Signal Conditioning" },
  { id: 4, numeral: "V", title: "Experimental EEG" },
  { id: 5, numeral: "VI", title: "ML Inference" },
  { id: 6, numeral: "VII", title: "Calibration" },
  { id: 7, numeral: "VIII", title: "Multilingual Voice" },
  { id: 8, numeral: "IX", title: "Enter The Lab" },
];

export default function HomePage() {
  const { reducedMotion, performanceMode } = useAppStore();
  const [selectedMuscle, setSelectedMuscle] =
    useState<MuscleRegionId>("orbicularis_oris");
  const [chapter, setChapter] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });
  const inkProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const idx = Math.min(
      CHAPTERS.length - 1,
      Math.max(0, Math.floor(latest * CHAPTERS.length))
    );
    if (idx !== chapter) {
      setChapter(idx);
    }
  });

  const scrollToChapter = (idx: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = stageRef.current.offsetHeight - window.innerHeight;
    const targetY = docTop + ((idx + 0.12) / CHAPTERS.length) * scrollable;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const { data: simPreview } = useQuery({
    queryKey: ["home-preview-sim"],
    queryFn: () => hatsuneApi.generateSimulation({ word: "HELLO", seed: 42 }),
  });

  const channelActivity = useMemo(() => {
    if (!simPreview?.features?.per_channel) {
      return {
        masseter: 0.4,
        orbicularis_oris: 0.78,
        zygomaticus: 0.56,
        temporalis: 0.3,
      };
    }
    const ch = simPreview.features.per_channel;
    return {
      masseter: Math.min(1, (ch.masseter?.rms ?? 0) * 1.8),
      orbicularis_oris: Math.min(1, (ch.orbicularis_oris?.rms ?? 0) * 1.8),
      zygomaticus: Math.min(1, (ch.zygomaticus?.rms ?? 0) * 1.8),
      temporalis: Math.min(1, (ch.temporalis?.rms ?? 0) * 1.8),
    };
  }, [simPreview]);

  const activeMuscleMeta =
    MUSCLE_REGIONS.find((m) => m.id === selectedMuscle) ?? MUSCLE_REGIONS[0];

  return (
    <div className="bg-[#F5F3EE] text-[#0B0E14] neuro-grid selection:bg-[#00D5F2] selection:text-[#0B0E14]">
      {/* Scroll Ink Progress Bar */}
      <motion.div
        style={{ scaleX: inkProgress, transformOrigin: "0% 50%" }}
        className="fixed top-0 left-0 right-0 z-50 h-1 bg-[#0B0E14]"
      />

      {/* Minimal Reference-Inspired Corner Header */}
      <header className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-5 py-3.5 sm:px-10 bg-[#F5F3EE]/90 backdrop-blur-sm border-b border-[#0B0E14]/15">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.25em] uppercase text-[#0B0E14]"
        >
          <span className="inline-block h-2.5 w-2.5 bg-[#00D5F2] border border-[#0B0E14]" />
          <span>HATSUNE</span>
        </Link>

        <nav className="flex items-center border-[1.5px] border-[#0B0E14] bg-[#FAF9F6] text-[11px] font-mono uppercase tracking-wider shadow-[3px_3px_0px_#0B0E14]">
          <Link
            href="/dashboard"
            className="px-3 py-1.5 hover:bg-[#0B0E14] hover:text-[#F5F3EE] transition-colors"
          >
            Dashboard
          </Link>
          <Link
            href="/signal-lab"
            className="hidden sm:inline-block border-l border-[#0B0E14] px-3 py-1.5 hover:bg-[#0B0E14] hover:text-[#F5F3EE] transition-colors"
          >
            Signal Lab
          </Link>
          <Link
            href="/communication"
            className="border-l border-[#0B0E14] bg-[#00D5F2] px-3 py-1.5 font-bold text-[#0B0E14] hover:bg-[#0B0E14] hover:text-[#00D5F2] transition-colors"
          >
            Enter
          </Link>
        </nav>
      </header>

      {/* Clickable Chapter Rail */}
      <aside
        aria-label="Graphic Novel Chapters"
        className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col items-end gap-2"
      >
        {CHAPTERS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => scrollToChapter(ch.id)}
            title={`${ch.numeral}. ${ch.title}`}
            className="group flex items-center gap-2"
          >
            <span
              className={`hidden md:inline font-mono text-[10px] uppercase tracking-wider transition-opacity ${
                chapter === ch.id
                  ? "opacity-100 font-bold text-[#0B0E14]"
                  : "opacity-0 group-hover:opacity-80 text-[#475569]"
              }`}
            >
              {ch.numeral}
            </span>
            <span
              className={`block transition-all border border-[#0B0E14] ${
                chapter === ch.id
                  ? "h-3 w-6 bg-[#00D5F2] shadow-[2px_2px_0px_#0B0E14]"
                  : "h-2.5 w-2.5 bg-[#FAF9F6] hover:bg-[#0B0E14]"
              }`}
            />
          </button>
        ))}
      </aside>

      {/* Full-Screen Sticky Panel-Wise Scroll Stage */}
      <div ref={stageRef} className="relative h-[850vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden pt-16 pb-6 px-4 sm:px-10 flex items-center justify-center">
          <div className="relative h-full w-full max-w-6xl">
            <AnimatePresence mode="wait">
              {/* CHAPTER I: EDITORIAL OPENING SPLASH */}
              {chapter === 0 && (
                <motion.section
                  key="ch-0"
                  initial={{ clipPath: "inset(100% 0% 0% 0%)", opacity: 0.4 }}
                  animate={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
                  exit={{ clipPath: "inset(0% 0% 100% 0%)", opacity: 0.25 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full grid gap-5 md:grid-cols-12 items-stretch"
                >
                  <div className="md:col-span-7 border-2 border-[#0B0E14] bg-[#FAF9F6] shadow-[8px_8px_0px_#0B0E14] p-7 sm:p-10 flex flex-col justify-between">
                    <CaptionBox
                      text="Chapter I — In a world built on spoken sound, silent articulation goes unheard."
                      className="max-w-sm"
                    />
                    <div className="space-y-4 my-auto py-4">
                      <span className="inline-block border border-[#0B0E14] bg-[#00D5F2] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-widest">
                        Biosignal Communication Platform
                      </span>
                      <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-[#0B0E14]">
                        HATSUNE
                      </h1>
                      <p className="max-w-md text-sm leading-relaxed text-[#334155]">
                        Human Adaptive Technology for Speech &amp; Neural
                        Expression. Translating facial surface electromyography
                        (sEMG) into structured, confidence-gated communication.
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#0B0E14]/15 pt-4 font-mono text-xs text-[#475569]">
                      <span>SCROLL TO TURN PAGE</span>
                      <div className="inline-flex items-center gap-2 bg-[#0B0E14] text-[#00D5F2] px-3 py-1.5">
                        <span>Chapter I / IX</span>
                        <ChevronDown className="h-4 w-4 animate-bounce" />
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-5 grid gap-5 grid-rows-2">
                    <motion.div
                      initial={{ x: 60, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ duration: 0.45, delay: 0.1 }}
                      className="border-2 border-[#0B0E14] bg-[#0B0E14] text-[#F4F7FC] shadow-[6px_6px_0px_#00D5F2] p-5 flex flex-col justify-between"
                    >
                      <span className="font-mono text-[11px] uppercase tracking-widest text-[#00D5F2]">
                        01 · Acoustic Silence
                      </span>
                      <LazyComicMini3D variant="silence" className="h-28 w-full my-1" />
                      <div>
                        <p className="text-xl font-bold">0 dB Vocal Output</p>
                        <p className="mt-0.5 text-xs text-[#8996AA]">
                          When vocal cords cannot phonate, everyday speech stops.
                        </p>
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ x: 60, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ duration: 0.45, delay: 0.2 }}
                      className="border-2 border-[#0B0E14] bg-[#00D5F2] text-[#0B0E14] shadow-[6px_6px_0px_#0B0E14] p-5 flex flex-col justify-between"
                    >
                      <span className="font-mono text-[11px] font-bold uppercase tracking-widest">
                        02 · Bioelectric Pulse
                      </span>
                      <LazyComicMini3D
                        variant="bioelectric"
                        className="h-28 w-full my-1"
                      />
                      <div>
                        <p className="text-xl font-bold">100% Neuromuscular Intent</p>
                        <p className="mt-0.5 text-xs text-[#0B0E14]/85">
                          Facial muscles still fire measurable micro-volt
                          patterns during silent articulation.
                        </p>
                      </div>
                    </motion.div>
                  </div>
                </motion.section>
              )}

              {/* CHAPTER II: HOW FACIAL sEMG WORKS */}
              {chapter === 1 && (
                <motion.section
                  key="ch-1"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="h-full w-full grid gap-5 md:grid-cols-12 items-stretch"
                >
                  <motion.div
                    initial={{ x: -80, clipPath: "inset(0 100% 0 0)" }}
                    animate={{ x: 0, clipPath: "inset(0 0% 0 0)" }}
                    exit={{ x: -60, opacity: 0 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className="md:col-span-5 border-2 border-[#0B0E14] bg-[#FAF9F6] shadow-[6px_6px_0px_#0B0E14] p-6 sm:p-8 flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <span className="font-mono text-[11px] uppercase tracking-widest text-[#475569]">
                        Chapter II · Primary Signal (sEMG)
                      </span>
                      <CaptionBox text="Silent speech fires neural commands down facial motor nerves to four target muscle groups." />
                      <p className="text-sm leading-relaxed text-[#334155]">
                        Each articulated phoneme recruits a distinct spatial
                        pattern across the jaw, lips, cheeks, and temples.
                        Surface electrodes detect these Motor Unit Action
                        Potentials (MUAPs) non-invasively at{" "}
                        <strong>1000 Hz</strong>.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 font-mono text-[11px] pt-4">
                      {[
                        "CH1 · Masseter",
                        "CH2 · Orbicularis Oris",
                        "CH3 · Zygomaticus",
                        "CH4 · Temporalis",
                      ].map((ch) => (
                        <div
                          key={ch}
                          className="border border-[#0B0E14] bg-[#F5F3EE] px-2.5 py-2 font-semibold"
                        >
                          {ch}
                        </div>
                      ))}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ x: 80, clipPath: "inset(0 0 0 100%)" }}
                    animate={{ x: 0, clipPath: "inset(0 0 0 0%)" }}
                    exit={{ x: 60, opacity: 0 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="md:col-span-7 grid gap-4 sm:grid-cols-2 grid-rows-2"
                  >
                    {[
                      {
                        step: "01 · CORTEX",
                        title: "Motor Command",
                        desc: "Speech motor areas issue silent articulation timing.",
                        style: "bg-[#0B0E14] text-[#F4F7FC]",
                        variant: "cortex" as const,
                      },
                      {
                        step: "02 · NERVE",
                        title: "MUAP Propagation",
                        desc: "Action potentials travel down facial cranial nerves.",
                        style: "bg-[#101827] text-[#F4F7FC]",
                        variant: "nerve" as const,
                      },
                      {
                        step: "03 · MUSCLE",
                        title: "Fiber Depolarization",
                        desc: "Targeted facial muscles contract in micro-volt bursts.",
                        style: "bg-[#FAF9F6] text-[#0B0E14]",
                        variant: "muscle" as const,
                      },
                      {
                        step: "04 · ELECTRODE",
                        title: "Differential sEMG",
                        desc: "Surface pads capture clean 4-channel voltage waveforms.",
                        style: "bg-[#00D5F2] text-[#0B0E14]",
                        variant: "electrode" as const,
                      },
                    ].map((card, i) => (
                      <motion.div
                        key={card.step}
                        initial={{ y: 24, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.08 * i, duration: 0.4 }}
                        className={`border-2 border-[#0B0E14] ${card.style} p-4 shadow-[5px_5px_0px_#0B0E14] flex flex-col justify-between`}
                      >
                        <span className="font-mono text-[11px] uppercase tracking-widest opacity-80">
                          {card.step}
                        </span>
                        <LazyComicMini3D
                          variant={card.variant}
                          className="h-24 w-full my-1"
                        />
                        <div>
                          <h3 className="text-base font-bold">{card.title}</h3>
                          <p className="mt-0.5 text-xs opacity-85">{card.desc}</p>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                </motion.section>
              )}

              {/* CHAPTER III: INTERACTIVE 3D HATSUNE SPECIMEN */}
              {chapter === 2 && (
                <motion.section
                  key="ch-2"
                  initial={{ scale: 0.92, clipPath: "inset(6% 6% 6% 6%)" }}
                  animate={{ scale: 1, clipPath: "inset(0% 0% 0% 0%)" }}
                  exit={{ scale: 1.04, opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full border-2 border-[#0B0E14] bg-[#080D18] text-[#F4F7FC] shadow-[8px_8px_0px_#0B0E14] p-5 sm:p-8 flex flex-col justify-center"
                >
                  <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-7">
                      <LazyFaceModel
                        selectedMuscle={selectedMuscle}
                        onSelectMuscle={setSelectedMuscle}
                        channelActivity={channelActivity}
                        reducedMotion={reducedMotion}
                        lowPower={performanceMode === "low_power"}
                      />
                    </div>
                    <div className="lg:col-span-5 space-y-4">
                      <span className="font-mono text-[11px] uppercase tracking-widest text-[#00D5F2]">
                        Chapter III · Interactive 3D Specimen
                      </span>
                      <CaptionBox
                        text="Tap any facial sensor pad on the 3D model to inspect its muscle role and sEMG channel."
                        className="w-full"
                      />
                      <div className="border border-white/15 bg-[#101827] p-4 space-y-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[#00D5F2]">
                          Selected Sensor Region
                        </span>
                        <h2 className="text-xl font-semibold text-[#F4F7FC]">
                          {activeMuscleMeta.label}
                        </h2>
                        <p className="text-xs leading-relaxed text-[#8996AA]">
                          {activeMuscleMeta.role}
                        </p>
                        <p className="pt-1 text-[11px] font-mono text-[#00D5F2]">
                          {activeMuscleMeta.electrodePlacement}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.section>
              )}

              {/* CHAPTER IV: SIGNAL CONDITIONING */}
              {chapter === 3 && (
                <motion.section
                  key="ch-3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full w-full grid gap-5 grid-rows-12"
                >
                  <motion.div
                    initial={{ y: -50 }}
                    animate={{ y: 0 }}
                    exit={{ y: -40, opacity: 0 }}
                    transition={{ duration: 0.45 }}
                    className="row-span-7 border-2 border-[#0B0E14] bg-[#FAF9F6] shadow-[6px_6px_0px_#0B0E14] p-6 sm:p-8 flex flex-col justify-between"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="font-mono text-[11px] uppercase tracking-widest text-[#475569]">
                        Chapter IV · Signal Conditioning
                      </span>
                      <Link
                        href="/signal-lab"
                        className="border border-[#0B0E14] bg-[#00D5F2] px-3 py-1 font-mono text-xs font-bold uppercase shadow-[2px_2px_0px_#0B0E14]"
                      >
                        Open Signal Lab →
                      </Link>
                    </div>
                    <CaptionBox
                      text="Raw biosignals carry baseline drift and 50 Hz mains hum. Digital filtering isolates the true muscular envelope."
                      className="max-w-2xl"
                    />
                    <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1.5 items-end h-28 pt-2">
                      {[12, 14, 18, 42, 78, 96, 65, 34, 22, 54, 88, 72, 30, 16, 14, 12].map(
                        (h, idx) => (
                          <motion.div
                            key={idx}
                            initial={{ height: "12%" }}
                            animate={{ height: `${h}%` }}
                            transition={{ duration: 0.5, delay: idx * 0.03 }}
                            className={`w-full border border-[#0B0E14] ${
                              h > 50 ? "bg-[#00D5F2]" : "bg-[#0B0E14]"
                            }`}
                          />
                        )
                      )}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ y: 50 }}
                    animate={{ y: 0 }}
                    exit={{ y: 40, opacity: 0 }}
                    transition={{ duration: 0.45 }}
                    className="row-span-5 grid gap-4 sm:grid-cols-4"
                  >
                    {[
                      { k: "01", t: "DC Removal", d: "Subtracts mean baseline offset per channel." },
                      { k: "02", t: "20–450 Hz Bandpass", d: "4th-order Butterworth isolates sEMG band." },
                      { k: "03", t: "50 Hz Notch", d: "Suppresses mains powerline interference." },
                      { k: "04", t: "MAV · RMS · WL · ZC", d: "Extracts 28 time-domain features per window." },
                    ].map((card) => (
                      <div
                        key={card.k}
                        className="border-2 border-[#0B0E14] bg-[#0B0E14] text-[#F4F7FC] p-5 shadow-[4px_4px_0px_#00D5F2] flex flex-col justify-between"
                      >
                        <span className="font-mono text-xs text-[#00D5F2]">
                          STAGE {card.k}
                        </span>
                        <div>
                          <h3 className="text-base font-bold">{card.t}</h3>
                          <p className="mt-1 text-xs text-[#8996AA]">{card.d}</p>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                </motion.section>
              )}

              {/* CHAPTER V: EXPERIMENTAL EEG */}
              {chapter === 4 && (
                <motion.section
                  key="ch-4"
                  initial={{ x: 90, clipPath: "inset(0 0 0 100%)" }}
                  animate={{ x: 0, clipPath: "inset(0 0 0 0%)" }}
                  exit={{ x: -90, opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full grid gap-5 md:grid-cols-12 items-stretch"
                >
                  <div className="md:col-span-6 border-2 border-[#0B0E14] bg-[#0B0E14] text-[#F4F7FC] shadow-[6px_6px_0px_#00D5F2] p-6 sm:p-8 flex flex-col justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-[#00D5F2]">
                      Chapter V · Experimental EEG Montage
                    </span>
                    <div className="grid grid-cols-3 gap-3 my-auto py-4 font-mono text-xs">
                      {[
                        { node: "F3", band: "Frontal Left" },
                        { node: "Fz", band: "Midline" },
                        { node: "F4", band: "Frontal Right" },
                        { node: "C3", band: "Motor Left" },
                        { node: "Cz", band: "Central" },
                        { node: "C4", band: "Motor Right" },
                        { node: "P3", band: "Parietal Left" },
                        { node: "Pz", band: "Posterior" },
                        { node: "P4", band: "Parietal Right" },
                      ].map((n, idx) => (
                        <motion.div
                          key={n.node}
                          animate={{
                            borderColor: [
                              "rgba(255,255,255,0.15)",
                              "rgba(0,213,242,0.8)",
                              "rgba(255,255,255,0.15)",
                            ],
                          }}
                          transition={{
                            duration: 2.2,
                            delay: idx * 0.15,
                            repeat: Infinity,
                          }}
                          className="border bg-[#101827] p-3 text-center"
                        >
                          <span className="block text-sm font-bold text-[#00D5F2]">
                            {n.node}
                          </span>
                          <span className="text-[10px] text-[#8996AA]">
                            {n.band}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                    <span className="font-mono text-[11px] text-[#FF9C57]">
                      10–20 SCALP PROTOCOL · EXPERIMENTAL EXTENSION
                    </span>
                  </div>

                  <div className="md:col-span-6 border-2 border-[#0B0E14] bg-[#FAF9F6] shadow-[6px_6px_0px_#0B0E14] p-6 sm:p-8 flex flex-col justify-between">
                    <div className="space-y-4">
                      <CaptionBox text="EEG is architected strictly for predefined imagined-speech task protocols—never unrestricted thought decoding." />
                      <h2 className="text-2xl font-bold">
                        Multimodal Readiness Without Hype
                      </h2>
                      <p className="text-sm leading-relaxed text-[#334155]">
                        While sEMG measures concrete facial muscle activation,
                        scalp EEG records macroscopic cortical oscillations.
                        HATSUNE includes an abstract{" "}
                        <code className="bg-[#0B0E14] text-[#00D5F2] px-1.5 py-0.5 font-mono text-xs">
                          EEGSource
                        </code>{" "}
                        interface so researchers can explore cue-locked
                        imagined-speech tasks in future hardware studies.
                      </p>
                    </div>
                    <div className="border-t border-[#0B0E14]/15 pt-4 font-mono text-xs text-[#475569]">
                      STATUS: EXPERIMENTAL PLACEHOLDER · HARDWARE REQUIRED
                    </div>
                  </div>
                </motion.section>
              )}

              {/* CHAPTER VI: 3D BIOSIGNAL PIPELINE */}
              {chapter === 5 && (
                <motion.section
                  key="ch-5"
                  initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
                  animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                  exit={{ clipPath: "inset(100% 0% 0% 0%)" }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full border-2 border-[#0B0E14] bg-[#080D18] text-[#F4F7FC] shadow-[8px_8px_0px_#0B0E14] p-6 sm:p-8 flex flex-col justify-center space-y-4"
                >
                  <span className="font-mono text-[11px] uppercase tracking-widest text-[#00D5F2]">
                    Chapter VI · Transparent ML Inference
                  </span>
                  <CaptionBox text="From muscle pulse to probability score—nothing is a black box. Every prediction exposes its reasoning trace." />
                  <LazyProcessingPipeline3D
                    isSimulating
                    reducedMotion={reducedMotion}
                    lowPower={performanceMode === "low_power"}
                  />
                </motion.section>
              )}

              {/* CHAPTER VII: CALIBRATION */}
              {chapter === 6 && (
                <motion.section
                  key="ch-6"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full w-full grid gap-5 md:grid-cols-3"
                >
                  {[
                    {
                      step: "01 · COLLECT",
                      title: "Personal Samples",
                      body: "Record or simulate per-word articulation bursts with quality scoring.",
                      bg: "bg-[#FAF9F6] text-[#0B0E14]",
                    },
                    {
                      step: "02 · SEPARATE",
                      title: "Simulated vs Real",
                      body: "Every sample is tagged with its origin so synthetic data is never mistaken for clinical EMG.",
                      bg: "bg-[#0B0E14] text-[#F4F7FC]",
                    },
                    {
                      step: "03 · RETRAIN",
                      title: "Stratified Update",
                      body: "Random Forest & SVM pipelines retrain without data leakage and persist via Joblib.",
                      bg: "bg-[#00D5F2] text-[#0B0E14]",
                    },
                  ].map((col, idx) => (
                    <motion.div
                      key={col.step}
                      initial={{ y: idx % 2 === 0 ? 60 : -60, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: idx % 2 === 0 ? -40 : 40, opacity: 0 }}
                      transition={{ duration: 0.45, delay: idx * 0.08 }}
                      className={`border-2 border-[#0B0E14] ${col.bg} p-6 shadow-[6px_6px_0px_#0B0E14] flex flex-col justify-between`}
                    >
                      <span className="font-mono text-xs uppercase tracking-widest">
                        Chapter VII · {col.step}
                      </span>
                      <div className="space-y-3">
                        <h3 className="text-2xl font-bold">{col.title}</h3>
                        <p className="text-sm leading-relaxed opacity-85">
                          {col.body}
                        </p>
                      </div>
                      <Link
                        href="/calibration"
                        className="font-mono text-xs font-bold uppercase underline underline-offset-4"
                      >
                        Open Calibration →
                      </Link>
                    </motion.div>
                  ))}
                </motion.section>
              )}

              {/* CHAPTER VIII: MULTILINGUAL VOICE */}
              {chapter === 7 && (
                <motion.section
                  key="ch-7"
                  initial={{ scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.04, opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className="h-full w-full border-2 border-[#0B0E14] bg-[#FAF9F6] shadow-[8px_8px_0px_#0B0E14] p-6 sm:p-10 flex flex-col justify-center space-y-8"
                >
                  <div className="space-y-2">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-[#475569]">
                      Chapter VIII · Multilingual Voice Output
                    </span>
                    <CaptionBox
                      text="Confirmed words assemble into editable phrases—never silently overriding user intent—and speak aloud in three languages."
                      className="max-w-2xl"
                    />
                  </div>

                  <div className="grid gap-5 md:grid-cols-3">
                    {[
                      {
                        lang: "ENGLISH (en-US)",
                        phrase: "I need some water, please.",
                        dark: true,
                      },
                      {
                        lang: "HINDI (hi-IN)",
                        phrase: "कृपया मुझे थोड़ा पानी चाहिए।",
                        dark: false,
                      },
                      {
                        lang: "MARATHI (mr-IN)",
                        phrase: "कृपया मला थोडे पाणी हवे आहे.",
                        dark: false,
                      },
                    ].map((card, i) => (
                      <motion.div
                        key={card.lang}
                        initial={{ y: 36, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.12 * i, duration: 0.4 }}
                        className={`border-2 border-[#0B0E14] p-6 shadow-[5px_5px_0px_#0B0E14] ${
                          card.dark
                            ? "bg-[#0B0E14] text-[#F4F7FC]"
                            : "bg-[#F5F3EE] text-[#0B0E14]"
                        }`}
                      >
                        <span className="font-mono text-[11px] text-[#00D5F2]">
                          {card.lang}
                        </span>
                        <p className="mt-3 text-lg font-medium">{card.phrase}</p>
                      </motion.div>
                    ))}
                  </div>
                </motion.section>
              )}

              {/* CHAPTER IX: FINALE */}
              {chapter === 8 && (
                <motion.section
                  key="ch-8"
                  initial={{ clipPath: "inset(0% 50% 0% 50%)", opacity: 0.5 }}
                  animate={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full border-2 border-[#0B0E14] bg-[#FAF9F6] shadow-[8px_8px_0px_#0B0E14] p-8 sm:p-12 flex flex-col items-center justify-center text-center space-y-6"
                >
                  <CaptionBox text="Chapter IX — Voice Restored" />
                  <h2 className="text-4xl sm:text-5xl font-bold tracking-tight">
                    Step inside the HATSUNE Platform.
                  </h2>
                  <p className="max-w-xl text-sm text-[#475569]">
                    Train Random Forest &amp; SVM models, inspect the live ML
                    inference trace, and test silent communication end-to-end.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-2 border-2 border-[#0B0E14] bg-[#00D5F2] px-7 py-3.5 text-sm font-bold uppercase tracking-wider text-[#0B0E14] shadow-[5px_5px_0px_#0B0E14] transition hover:-translate-y-0.5"
                    >
                      <span>Open Dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/communication"
                      className="inline-flex items-center gap-2 border-2 border-[#0B0E14] bg-[#FAF9F6] px-7 py-3.5 text-sm font-bold uppercase tracking-wider text-[#0B0E14] shadow-[5px_5px_0px_#0B0E14] transition hover:bg-[#0B0E14] hover:text-[#F5F3EE]"
                    >
                      <span>Live Communication</span>
                    </Link>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
