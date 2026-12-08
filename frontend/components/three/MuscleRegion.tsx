"use client";

import React, { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { MuscleRegionMeta } from "@/components/three/muscleData";

interface MuscleRegionProps {
  region: MuscleRegionMeta;
  selected: boolean;
  activityLevel: number;
  visualMode: "anatomical" | "simplified";
  reducedMotion: boolean;
  onSelect: (id: MuscleRegionMeta["id"]) => void;
}

export function MuscleRegion({
  region,
  selected,
  activityLevel,
  visualMode,
  reducedMotion,
  onSelect,
}: MuscleRegionProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    if (reducedMotion) {
      groupRef.current.scale.setScalar(1);
      return;
    }
    const pulse =
      activityLevel > 0.03
        ? 1 + Math.sin(clock.getElapsedTime() * 7) * 0.09 * activityLevel
        : 1;
    groupRef.current.scale.setScalar(pulse);
  });

  const baseColor = selected
    ? "#00D5F2"
    : hovered
      ? "#38BDF8"
      : activityLevel > 0.45
        ? "#06B6D4"
        : "#1E3A5F";

  const emissiveColor = selected
    ? "#00D5F2"
    : hovered
      ? "#38BDF8"
      : activityLevel > 0.15
        ? "#00D5F2"
        : "#0B1628";

  const emissiveIntensity = selected
    ? 0.85 + activityLevel * 0.6
    : hovered
      ? 0.5
      : activityLevel * 0.8;

  return (
    <group ref={groupRef}>
      {region.positions.map((pos, idx) => {
        const mirrorRot: [number, number, number] = [
          region.rotation[0],
          idx === 1 ? -region.rotation[1] : region.rotation[1],
          idx === 1 ? -region.rotation[2] : region.rotation[2],
        ];
        return (
          <mesh
            key={`${region.id}-${idx}`}
            position={pos}
            scale={region.scale}
            rotation={mirrorRot}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(region.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(true);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHovered(false);
              document.body.style.cursor = "auto";
            }}
          >
            {visualMode === "anatomical" ? (
              <capsuleGeometry args={[0.5, 0.8, 10, 18]} />
            ) : (
              <boxGeometry args={[1, 1, 1]} />
            )}
            <meshStandardMaterial
              color={baseColor}
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
              roughness={0.28}
              metalness={0.35}
            />
          </mesh>
        );
      })}
    </group>
  );
}
