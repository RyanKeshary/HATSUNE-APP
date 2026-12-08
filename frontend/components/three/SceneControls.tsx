"use client";

import React from "react";
import { RotateCcw, Eye, Box } from "lucide-react";
import { cn } from "@/lib/utils";

interface SceneControlsProps {
  visualMode: "anatomical" | "simplified";
  onToggleVisualMode: () => void;
  renderMode: "3d" | "2d";
  onToggleRenderMode: () => void;
  onResetCamera?: () => void;
}

export function SceneControls({
  visualMode,
  onToggleVisualMode,
  renderMode,
  onToggleRenderMode,
  onResetCamera,
}: SceneControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onToggleVisualMode}
        className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-navy-900 px-2.5 py-1.5 text-xs font-mono text-neuro-muted transition hover:border-cyan-400/40 hover:text-cyan-400"
      >
        <Eye className="h-3.5 w-3.5" />
        <span>
          {visualMode === "anatomical" ? "Anatomical Mode" : "Simplified Mode"}
        </span>
      </button>

      <button
        type="button"
        onClick={onToggleRenderMode}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-mono transition",
          renderMode === "2d"
            ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-400"
            : "border-white/10 bg-navy-900 text-neuro-muted hover:border-cyan-400/40 hover:text-cyan-400"
        )}
      >
        <Box className="h-3.5 w-3.5" />
        <span>{renderMode === "3d" ? "3D View" : "2D Fallback"}</span>
      </button>

      {renderMode === "3d" && onResetCamera && (
        <button
          type="button"
          onClick={onResetCamera}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-navy-900 px-2.5 py-1.5 text-xs font-mono text-neuro-muted transition hover:border-cyan-400/40 hover:text-cyan-400"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Camera</span>
        </button>
      )}
    </div>
  );
}
