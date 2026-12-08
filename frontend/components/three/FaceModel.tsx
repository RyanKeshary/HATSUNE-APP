"use client";

import React, { useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  MUSCLE_REGIONS,
  type MuscleRegionId,
} from "@/components/three/muscleData";
import { MuscleRegion } from "@/components/three/MuscleRegion";
import { SceneControls } from "@/components/three/SceneControls";
import { cn } from "@/lib/utils";

interface FaceModelProps {
  selectedMuscle: MuscleRegionId;
  onSelectMuscle: (id: MuscleRegionId) => void;
  channelActivity: Record<string, number>;
  reducedMotion?: boolean;
  lowPower?: boolean;
}

/**
 * Low-poly, flat-shaded stylized Miku-inspired character bust
 * with flared twin-tails, angled bangs, expressive anime eyes, tie/sleeves,
 * gentle closed smile, and 5 aligned interactive sEMG facial muscle pads.
 */
function LowPolyMikuBust({
  visualMode,
}: {
  visualMode: "anatomical" | "simplified";
}) {
  const isSimplified = visualMode === "simplified";

  return (
    <group position={[0, 0.15, 0]}>
      {/* Faceted Chibi/Anime Head */}
      <mesh position={[0, 0.12, 0]} scale={[1.02, 0.88, 0.88]}>
        <icosahedronGeometry args={[0.88, 1]} />
        <meshStandardMaterial
          color="#EFE0D8"
          roughness={0.7}
          metalness={0.02}
          flatShading
          wireframe={isSimplified}
        />
      </mesh>

      {/* Tapered Jaw / Chin */}
      <mesh position={[0, -0.26, 0.12]} scale={[0.82, 0.52, 0.72]}>
        <icosahedronGeometry args={[0.76, 1]} />
        <meshStandardMaterial
          color="#EAD7CD"
          roughness={0.72}
          flatShading
          wireframe={isSimplified}
        />
      </mesh>

      {/* Expressive Anime Eyes + Dark Lash Bars + Brows */}
      {[-0.31, 0.31].map((x, idx) => (
        <group key={`eye-${idx}`} position={[x, 0.05, 0.72]}>
          <mesh position={[0, 0.13, 0.02]} rotation={[0, 0, idx === 0 ? -0.08 : 0.08]}>
            <boxGeometry args={[0.28, 0.045, 0.05]} />
            <meshStandardMaterial color="#111827" flatShading />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[0, 0, idx === 0 ? -0.14 : 0.14]}>
            <boxGeometry args={[0.24, 0.022, 0.04]} />
            <meshStandardMaterial color="#1E293B" flatShading />
          </mesh>
          <mesh position={[0, 0.01, -0.01]}>
            <boxGeometry args={[0.24, 0.2, 0.04]} />
            <meshStandardMaterial color="#F8FAFC" flatShading />
          </mesh>
          <mesh position={[0, 0.0, 0.015]}>
            <boxGeometry args={[0.15, 0.17, 0.04]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#00D5F2"
              emissiveIntensity={0.35}
              flatShading
            />
          </mesh>
          <mesh position={[0, -0.01, 0.03]}>
            <boxGeometry args={[0.07, 0.09, 0.03]} />
            <meshStandardMaterial color="#0F172A" flatShading />
          </mesh>
          <mesh position={[0.04, 0.04, 0.04]}>
            <boxGeometry args={[0.04, 0.04, 0.02]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.7} />
          </mesh>
        </group>
      ))}

      {/* Clean Closed Smile Line */}
      <mesh position={[0, -0.22, 0.76]} rotation={[0.1, 0, Math.PI]} scale={[1.1, 0.5, 0.4]}>
        <torusGeometry args={[0.07, 0.01, 6, 16, Math.PI * 0.7]} />
        <meshBasicMaterial color="#6B3A44" />
      </mesh>

      {/* Low-Poly Hair Crown */}
      <mesh position={[0, 0.36, -0.08]} scale={[1.12, 0.92, 1.02]}>
        <icosahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial
          color="#7DD3FC"
          roughness={0.55}
          flatShading
          wireframe={isSimplified}
        />
      </mesh>

      {/* Chunky Angled Bangs */}
      {[
        { pos: [-0.52, 0.38, 0.62], rot: [0.22, -0.3, 0.28], scale: [0.34, 0.56, 0.22] },
        { pos: [-0.18, 0.44, 0.74], rot: [0.18, -0.1, 0.12], scale: [0.32, 0.62, 0.22] },
        { pos: [0.18, 0.44, 0.74], rot: [0.18, 0.1, -0.12], scale: [0.32, 0.62, 0.22] },
        { pos: [0.52, 0.38, 0.62], rot: [0.22, 0.3, -0.28], scale: [0.34, 0.56, 0.22] },
        { pos: [0.02, 0.34, 0.78], rot: [0.15, 0, 0.08], scale: [0.22, 0.55, 0.18] },
      ].map((b, idx) => (
        <mesh
          key={`bang-${idx}`}
          position={b.pos as [number, number, number]}
          rotation={b.rot as [number, number, number]}
          scale={b.scale as [number, number, number]}
        >
          <coneGeometry args={[0.58, 1.1, 4]} />
          <meshStandardMaterial
            color="#8BE0FF"
            roughness={0.5}
            flatShading
            wireframe={isSimplified}
          />
        </mesh>
      ))}

      {/* Iconic Low-Poly Flared Twin-Tails */}
      {[-1, 1].map((side) => (
        <group key={`twintail-${side}`}>
          <mesh
            position={[side * 1.12, 0.42, -0.12]}
            rotation={[0, 0, side * -0.82]}
          >
            <cylinderGeometry args={[0.16, 0.26, 0.72, 5]} />
            <meshStandardMaterial
              color="#67C9F0"
              roughness={0.52}
              flatShading
              wireframe={isSimplified}
            />
          </mesh>
          <mesh
            position={[side * 1.48, -0.22, -0.14]}
            rotation={[0.05, 0, side * -0.12]}
          >
            <cylinderGeometry args={[0.24, 0.32, 0.95, 5]} />
            <meshStandardMaterial
              color="#55BBE6"
              roughness={0.52}
              flatShading
              wireframe={isSimplified}
            />
          </mesh>
          <mesh
            position={[side * 1.62, -0.95, -0.16]}
            rotation={[0.08, 0, side * 0.14]}
          >
            <cylinderGeometry args={[0.31, 0.48, 0.78, 5]} />
            <meshStandardMaterial
              color="#3FA9D8"
              roughness={0.55}
              flatShading
              wireframe={isSimplified}
            />
          </mesh>
        </group>
      ))}

      {/* Low-Poly Torso, Sleeveless Top & Cyan Tie */}
      <mesh position={[0, -0.98, -0.02]}>
        <cylinderGeometry args={[0.34, 0.56, 0.76, 6]} />
        <meshStandardMaterial color="#D1D5DB" roughness={0.65} flatShading />
      </mesh>
      <mesh position={[0, -0.98, 0.39]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.14, 0.54, 0.06]} />
        <meshStandardMaterial color="#67C9F0" roughness={0.45} flatShading />
      </mesh>
      {[-1, 1].map((side) => (
        <group
          key={`arm-${side}`}
          position={[side * 0.62, -0.84, 0]}
          rotation={[0, 0, side * 0.55]}
        >
          <mesh>
            <cylinderGeometry args={[0.12, 0.16, 0.54, 5]} />
            <meshStandardMaterial color="#374151" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.165, 0.175, 0.14, 5]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.5} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function FaceModel({
  selectedMuscle,
  onSelectMuscle,
  channelActivity,
  reducedMotion = false,
  lowPower = false,
}: FaceModelProps) {
  const [visualMode, setVisualMode] = React.useState<"anatomical" | "simplified">(
    "anatomical"
  );
  const [renderMode, setRenderMode] = React.useState<"3d" | "2d">(
    lowPower ? "2d" : "3d"
  );
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const handleResetCamera = () => {
    controlsRef.current?.reset();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono text-neuro-muted">
          Tap any facial muscle sensor pad to inspect its sEMG channel
        </span>
        <SceneControls
          visualMode={visualMode}
          onToggleVisualMode={() =>
            setVisualMode((m) => (m === "anatomical" ? "simplified" : "anatomical"))
          }
          renderMode={renderMode}
          onToggleRenderMode={() =>
            setRenderMode((m) => (m === "3d" ? "2d" : "3d"))
          }
          onResetCamera={handleResetCamera}
        />
      </div>

      {renderMode === "3d" ? (
        <div className="relative h-[360px] w-full overflow-hidden border-2 border-[#0B0E14] bg-[#080D18]">
          <Canvas
            dpr={lowPower ? [1, 1] : [1, 1.5]}
            camera={{ position: [0, 0.05, 4.1], fov: 40 }}
          >
            <ambientLight intensity={1.0} />
            <directionalLight position={[3, 4, 5]} intensity={1.2} color="#FFFFFF" />
            <directionalLight position={[-3, 1, 3]} intensity={0.6} color="#7DD3FC" />

            <LowPolyMikuBust visualMode={visualMode} />

            {MUSCLE_REGIONS.map((region) => (
              <MuscleRegion
                key={region.id}
                region={region}
                selected={selectedMuscle === region.id}
                activityLevel={channelActivity[region.channelKey] ?? 0}
                visualMode={visualMode}
                reducedMotion={reducedMotion}
                onSelect={onSelectMuscle}
              />
            ))}

            <OrbitControls
              ref={controlsRef}
              enablePan={false}
              minDistance={2.4}
              maxDistance={6.0}
              enableDamping={!reducedMotion}
            />
          </Canvas>
          <div className="pointer-events-none absolute bottom-2.5 left-3 rounded bg-[#FAF9F6]/90 px-2 py-1 text-[10px] font-mono text-[#0B0E14]">
            Drag to rotate · Scroll to zoom · Click muscle pads
          </div>
        </div>
      ) : (
        <div className="grid gap-2.5 rounded-lg border border-white/10 bg-navy-950 p-4 sm:grid-cols-2">
          {MUSCLE_REGIONS.map((region) => {
            const act = channelActivity[region.channelKey] ?? 0;
            const active = selectedMuscle === region.id;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => onSelectMuscle(region.id)}
                className={cn(
                  "flex flex-col items-start rounded-lg border p-3 text-left transition",
                  active
                    ? "border-cyan-400/50 bg-cyan-400/10"
                    : "border-white/10 bg-navy-900 hover:border-white/25"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-xs font-semibold text-neuro-white">
                    {region.label}
                  </span>
                  <span className="font-mono text-[11px] text-cyan-400">
                    {(act * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-navy-800">
                  <div
                    className="h-full bg-cyan-400 transition-all"
                    style={{ width: `${Math.min(100, act * 100)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
