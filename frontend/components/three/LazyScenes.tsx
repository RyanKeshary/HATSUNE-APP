"use client";

import dynamic from "next/dynamic";

export const LazyFaceModel = dynamic(
  () => import("@/components/three/FaceModel").then((m) => m.FaceModel),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] items-center justify-center border-2 border-[#0B0E14] bg-[#080D18] text-xs font-mono text-[#8996AA]">
        Initializing 3D Facial Muscle Visualisation...
      </div>
    ),
  }
);

export const LazyProcessingPipeline3D = dynamic(
  () =>
    import("@/components/three/ProcessingPipeline3D").then(
      (m) => m.ProcessingPipeline3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[210px] items-center justify-center border-2 border-[#0B0E14] bg-[#080D18] text-xs font-mono text-[#8996AA]">
        Initializing 3D Biosignal Pipeline...
      </div>
    ),
  }
);

export const LazySignalWaveform3D = dynamic(
  () =>
    import("@/components/three/SignalWaveform3D").then(
      (m) => m.SignalWaveform3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[220px] items-center justify-center border-2 border-[#0B0E14] bg-[#080D18] text-xs font-mono text-[#8996AA]">
        Initializing 3D Waveform Environment...
      </div>
    ),
  }
);

export const LazyComicMini3D = dynamic(
  () => import("@/components/three/ComicMini3D").then((m) => m.ComicMini3D),
  { ssr: false }
);
