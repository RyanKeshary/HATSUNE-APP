export type MuscleRegionId =
  | "masseter"
  | "orbicularis_oris"
  | "zygomaticus"
  | "temporalis"
  | "lower_facial";

export interface MuscleRegionMeta {
  id: MuscleRegionId;
  label: string;
  channelKey: string;
  role: string;
  electrodePlacement: string;
  positions: Array<[number, number, number]>;
  scale: [number, number, number];
  rotation: [number, number, number];
}

export const MUSCLE_REGIONS: MuscleRegionMeta[] = [
  {
    id: "masseter",
    label: "Masseter",
    channelKey: "masseter",
    role: "Primary mandibular elevator; captures jaw clenching and consonant onset.",
    electrodePlacement: "Bilateral mandibular angle (CH 1)",
    positions: [
      [-0.64, -0.14, 0.48],
      [0.64, -0.14, 0.48],
    ],
    scale: [0.11, 0.20, 0.07],
    rotation: [0.15, 0.42, 0.14],
  },
  {
    id: "orbicularis_oris",
    label: "Orbicularis Oris",
    channelKey: "orbicularis_oris",
    role: "Perioral sphincter; captures lip rounding, bilabials, and silent vowel shaping.",
    electrodePlacement: "Perioral lateral margins (CH 2)",
    positions: [
      [-0.19, -0.22, 0.75],
      [0.19, -0.22, 0.75],
    ],
    scale: [0.08, 0.06, 0.05],
    rotation: [0.12, 0.18, 0],
  },
  {
    id: "zygomaticus",
    label: "Zygomaticus Major",
    channelKey: "zygomaticus",
    role: "Draws oral commissure superolaterally; captures cheek-retraction phonemes.",
    electrodePlacement: "Zygomatic arch to corner of mouth (CH 3)",
    positions: [
      [-0.44, -0.02, 0.68],
      [0.44, -0.02, 0.68],
    ],
    scale: [0.14, 0.06, 0.05],
    rotation: [0.12, 0.35, -0.3],
  },
  {
    id: "temporalis",
    label: "Temporalis",
    channelKey: "temporalis",
    role: "Broad fan-shaped masticatory muscle; assists in mandibular stabilization.",
    electrodePlacement: "Anterior temporal fossa (CH 4)",
    positions: [
      [-0.78, 0.36, 0.28],
      [0.78, 0.36, 0.28],
    ],
    scale: [0.08, 0.19, 0.14],
    rotation: [0, 0.25, 0.08],
  },
  {
    id: "lower_facial",
    label: "Lower Facial (Mentalis / Depressor)",
    channelKey: "orbicularis_oris",
    role: "Chin and lower lip depressor complex; tracks submental articulation bursts.",
    electrodePlacement: "Submental / mentalis region (CH 2B)",
    positions: [[0, -0.40, 0.62]],
    scale: [0.16, 0.08, 0.06],
    rotation: [0.35, 0, 0],
  },
];
