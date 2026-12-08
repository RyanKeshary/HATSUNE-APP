"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

interface InkedPanelProps {
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
  parallaxY?: number;
  parallaxX?: number;
}

/**
 * Continuous scroll-driven graphic novel panel with smooth parallax depth.
 * `containerClassName` controls grid placement (e.g. md:col-span-6) on the
 * non-moving outer wrapper so `useScroll` tracks true layout position.
 */
export function InkedPanel({
  children,
  className = "",
  containerClassName = "",
  parallaxY = 24,
  parallaxX = 0,
}: InkedPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [parallaxY, -parallaxY]);
  const x = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    [parallaxX, 0, -parallaxX * 0.4]
  );
  const scale = useTransform(
    scrollYProgress,
    [0, 0.35, 0.7, 1],
    [0.97, 1, 1, 0.98]
  );

  return (
    <div ref={ref} className={`relative ${containerClassName}`}>
      <motion.div
        style={{ y, x, scale }}
        className={`relative h-full border-2 border-[#0B0E14] bg-[#FAF9F6] text-[#0B0E14] shadow-[6px_6px_0px_#0B0E14] will-change-transform ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface CaptionBoxProps {
  text: string;
  className?: string;
}

export function CaptionBox({ text, className = "" }: CaptionBoxProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45 }}
      className={`border-[1.5px] border-[#0B0E14] bg-[#FAF9F6] px-3.5 py-2.5 text-[11px] font-mono uppercase leading-relaxed tracking-wider text-[#0B0E14] shadow-[3px_3px_0px_#0B0E14] ${className}`}
    >
      {text}
    </motion.div>
  );
}
