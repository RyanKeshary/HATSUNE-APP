"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type Mini3DVariant =
  | "silence"
  | "bioelectric"
  | "cortex"
  | "nerve"
  | "muscle"
  | "electrode";

function MiniSceneContent({ variant }: { variant: Mini3DVariant }) {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const muscleGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = t * 0.65;
      groupRef.current.rotation.x = Math.sin(t * 0.45) * 0.2;
    }
    if (pulseRef.current) {
      if (variant === "nerve") {
        pulseRef.current.position.x = -0.95 + ((t * 1.15) % 1.9);
      } else if (variant === "bioelectric" || variant === "electrode") {
        const s = 1 + Math.sin(t * 5) * 0.14;
        pulseRef.current.scale.setScalar(s);
      }
    }
    if (muscleGroupRef.current && variant === "muscle") {
      const s = 1 + Math.sin(t * 4) * 0.1;
      muscleGroupRef.current.scale.set(1 / s, s, s);
    }
  });

  if (variant === "silence") {
    return (
      <group ref={groupRef}>
        <mesh rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.85, 0.055, 14, 40]} />
          <meshStandardMaterial
            color="#94A3B8"
            emissive="#64748B"
            emissiveIntensity={0.35}
            roughness={0.3}
          />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.48, 0]} />
          <meshStandardMaterial
            color="#E2E8F0"
            emissive="#94A3B8"
            emissiveIntensity={0.25}
            wireframe
          />
        </mesh>
      </group>
    );
  }

  if (variant === "bioelectric") {
    return (
      <group ref={groupRef}>
        <mesh ref={pulseRef}>
          <icosahedronGeometry args={[0.56, 1]} />
          <meshStandardMaterial
            color="#0B0E14"
            flatShading
            roughness={0.3}
          />
        </mesh>
        <mesh rotation={[0.5, 0.3, 0]}>
          <torusGeometry args={[0.88, 0.055, 12, 36]} />
          <meshStandardMaterial color="#FAF9F6" emissive="#FAF9F6" emissiveIntensity={0.25} />
        </mesh>
      </group>
    );
  }

  if (variant === "cortex") {
    return (
      <group ref={groupRef}>
        <mesh>
          <icosahedronGeometry args={[0.68, 1]} />
          <meshStandardMaterial
            color="#60A5FA"
            emissive="#3B82F6"
            emissiveIntensity={0.35}
            wireframe
          />
        </mesh>
        {[
          [0.52, 0.36, 0.22],
          [-0.5, 0.28, -0.32],
          [0.12, -0.52, 0.42],
          [-0.28, -0.36, -0.46],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]}>
            <sphereGeometry args={[0.13, 14, 14]} />
            <meshStandardMaterial
              color="#00D5F2"
              emissive="#00D5F2"
              emissiveIntensity={1.0}
            />
          </mesh>
        ))}
      </group>
    );
  }

  if (variant === "nerve") {
    return (
      <group ref={groupRef}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 2.1, 16]} />
          <meshStandardMaterial
            color="#60A5FA"
            emissive="#2563EB"
            emissiveIntensity={0.4}
            roughness={0.35}
          />
        </mesh>
        <mesh ref={pulseRef}>
          <sphereGeometry args={[0.25, 18, 18]} />
          <meshStandardMaterial
            color="#00D5F2"
            emissive="#00D5F2"
            emissiveIntensity={1.2}
          />
        </mesh>
      </group>
    );
  }

  if (variant === "muscle") {
    return (
      <group ref={groupRef}>
        <group ref={muscleGroupRef}>
          {[-0.3, 0, 0.3].map((y, idx) => (
            <mesh key={idx} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.14, 0.95, 8, 16]} />
              <meshStandardMaterial color="#0B0E14" flatShading roughness={0.35} />
            </mesh>
          ))}
        </group>
      </group>
    );
  }

  // electrode
  return (
    <group ref={groupRef}>
      <mesh ref={pulseRef} rotation={[Math.PI / 2.6, 0, 0]}>
        <cylinderGeometry args={[0.66, 0.66, 0.18, 6]} />
        <meshStandardMaterial color="#0B0E14" flatShading metalness={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 2.6, 0, 0]} position={[0, 0.25, 0]}>
        <torusGeometry args={[0.84, 0.055, 10, 30]} />
        <meshStandardMaterial color="#FAF9F6" emissive="#FAF9F6" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

export function ComicMini3D({
  variant,
  className = "h-28 w-full",
}: {
  variant: Mini3DVariant;
  className?: string;
}) {
  return (
    <div className={className}>
      <Canvas camera={{ position: [0, 0.15, 2.05], fov: 44 }} dpr={[1, 1.5]}>
        <ambientLight intensity={1.2} />
        <directionalLight position={[3, 4, 5]} intensity={1.3} color="#FFFFFF" />
        <MiniSceneContent variant={variant} />
      </Canvas>
    </div>
  );
}
